const http = require('http'), fs = require('fs'), path = require('path'), { exec } = require('child_process');
const connectors = require('./connectors');
const PORT = +process.env.PORT || 3000;
const DATA = path.join(__dirname, 'data'), WORK = path.join(DATA, 'workspace');
fs.mkdirSync(WORK, { recursive: true });
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const save = (f, v) => fs.writeFileSync(path.join(DATA, f), JSON.stringify(v, null, 2));
let state = load('state.json', { employees: [], chains: [] });
let history = load('history.json', []);
const MODEL_RE = /^[\w.\-:\/@+]{1,100}$/;
const clamp = (n, a, b, d) => Math.min(b, Math.max(a, Number.isFinite(+n) && +n ? +n : d));
const S = (v, n) => String(v ?? '').slice(0, n);
const cleanState = s => ({
  employees: (s.employees || []).map(e => ({ id: S(e.id, 40), name: S(e.name, 60), role: S(e.role, 2000), connector: S(e.connector, 40), model: S(e.model, 100) })),
  chains: (s.chains || []).map(c => ({ id: S(c.id, 40), name: S(c.name, 60), steps: (c.steps || []).map(x => ({ empId: S(x.empId, 40), instruction: S(x.instruction, 4000) })) }))
});
const body = req => new Promise(r => { let b = ''; req.on('data', d => b += d); req.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); });
const json = (res, v, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(v)); };
const parseJson = t => { const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b < a) return null; try { return JSON.parse(t.slice(a, b + 1)); } catch { return null; } };
const FA = '\nهمیشه به فارسی جواب بده، مگر اینکه کار چیز دیگه‌ای بخواد.';

let current = null; // فقط یک کار در لحظه

async function runJob(b, res) {
  if (current) return json(res, { error: 'یه کار در حال اجراست. اول متوقفش کن.' }, 409);
  const ac = new AbortController(); current = { ac };
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' });
  const send = o => { if (!res.writableEnded) res.write('data: ' + JSON.stringify(o) + '\n\n'); };
  res.on('close', () => { if (!res.writableEnded) ac.abort(); });
  const run = { id: Date.now().toString(36), mode: b.mode, title: '', startedAt: new Date().toISOString(), status: 'running', messages: [] };
  const emps = state.employees, byId = id => emps.find(e => e.id === id), settings = load('settings.json', {});
  const states = {};
  const setState = (id, s) => { states[id] = s; send({ type: 'emp', id, state: s }); };
  const newMsg = (from, to, o = {}) => { const m = { id: run.messages.length + 1, from, to, time: new Date().toISOString(), text: '', ...o }; run.messages.push(m); send({ type: 'msg', msg: { ...m } }); return m; };
  const addText = (m, t) => { m.text += t; send({ type: 'chunk', id: m.id, text: t }); };
  const say = (from, to, text, o) => addText(newMsg(from, to, o), text);
  const sys = t => say('سیستم', '', t, { kind: 'sys', side: 'center' });
  const need = id => { const e = byId(id); if (!e) throw new Error('یکی از کارمندهای انتخاب‌شده پیدا نشد (شاید حذف شده).'); return e; };

  async function ask(emp, prompt, { system, to = '', side, silent } = {}) {
    if (ac.signal.aborted) throw new Error('stopped');
    const c = connectors.get(emp.connector);
    if (!c) throw new Error(`نوع اتصال «${emp.name}» پیدا نشد.`);
    if (emp.model && !MODEL_RE.test(emp.model)) throw new Error(`اسم مدل «${emp.name}» مجاز نیست.`);
    setState(emp.id, 'working');
    const m = silent ? null : newMsg(emp.name, to, { side }); let text = '';
    try {
      await c.run({ system: (system || emp.role || '') + FA, prompt, model: emp.model, settings, workdir: WORK, signal: ac.signal,
        onChunk: t => { text += t; m && addText(m, t); } });
      setState(emp.id, 'done'); return text.trim();
    } catch (e) { setState(emp.id, ac.signal.aborted ? 'idle' : 'error'); if (ac.signal.aborted) throw new Error('stopped'); throw new Error(`«${emp.name}» خطا داد: ${e.message}`); }
  }

  try {
    if (b.mode === 'chain') {
      const steps = (b.steps || []).slice(0, 30); if (!steps.length) throw new Error('زنجیره قدمی نداره.');
      steps.forEach(s => need(s.empId)); run.title = 'زنجیره' + (b.name ? ': ' + S(b.name, 60) : '');
      if (b.input) say('شما', need(steps[0].empId).name, S(b.input, 8000), { kind: 'user' });
      let prev = '', prevName = '';
      for (let i = 0; i < steps.length; i++) {
        const e = need(steps[i].empId), nx = steps[i + 1] ? need(steps[i + 1].empId).name : 'شما';
        const prompt = (b.input ? `ورودی اولیه از کاربر:\n${b.input}\n\n` : '') + (prev ? `خروجی قدم قبل (از «${prevName}»):\n${prev}\n\n` : '') + `دستور تو:\n${steps[i].instruction}`;
        prev = await ask(e, prompt, { to: nx }); prevName = e.name;
      }
    } else if (b.mode === 'manager') {
      const mgr = need(b.managerId), goal = S(b.goal, 8000), max = clamp(b.maxSteps, 1, 12, 6);
      const workers = emps.filter(e => e.id !== mgr.id); if (!workers.length) throw new Error('برای حالت مدیر حداقل یه کارمند دیگه هم لازمه.');
      if (!goal.trim()) throw new Error('هدف رو بنویس.');
      run.title = 'مدیر: ' + goal.slice(0, 50); say('شما', mgr.name, goal, { kind: 'user' });
      const msys = (mgr.role || '') + `\nتو مدیر یه تیم هستی و خودت کار نمی‌کنی؛ کار رو به کارمندها می‌سپاری. کارمندها:\n` +
        workers.map(w => `- «${w.name}»: ${w.role || 'بدون توضیح'}`).join('\n') +
        `\nهر بار فقط و فقط یه JSON بده، بدون هیچ متن دیگه:\n{"action":"delegate","to":"اسم دقیق کارمند","instruction":"دستور"}\nیا وقتی هدف کامل شد:\n{"action":"finish","answer":"جواب نهایی برای کاربر"}`;
      const log = []; let finished = false;
      for (let step = 1; step <= max + 1 && !finished; step++) {
        const force = step > max;
        let d = null, extra = '';
        for (let t = 0; t < 2 && !d; t++) {
          const raw = await ask(mgr, `هدف: ${goal}\n\nتا الان:\n${log.join('\n\n') || '(هنوز کاری انجام نشده)'}\n\nمرحلهٔ ${Math.min(step, max)} از ${max}.` + (force ? '\nسقف مرحله‌ها تموم شد؛ الان باید action=finish بدی.' : '') + extra, { system: msys, silent: true });
          d = parseJson(raw); if (!d || !['delegate', 'finish'].includes(d.action)) { d = null; extra = '\nجواب قبلی‌ت JSON معتبر نبود. فقط JSON درست بده.'; }
        }
        if (!d) throw new Error('مدیر دو بار جواب ساختاریافته نداد؛ کار متوقف شد.');
        if (d.action === 'finish') { say(mgr.name, 'شما', S(d.answer, 20000), { side: 'right' }); finished = true; break; }
        if (force) throw new Error('مدیر بعد از سقف مرحله‌ها هم تموم نکرد.');
        const w = workers.find(x => x.name === String(d.to || '').trim());
        if (!w) { log.push(`(مدیر اسم نامعتبر داد: ${d.to})`); sys(`مدیر اسم «${d.to}» رو داد که تو تیم نیست.`); continue; }
        say(mgr.name, w.name, S(d.instruction, 4000));
        const out = await ask(w, `دستور مدیر («${mgr.name}»):\n${d.instruction}\n\nهدف کلی:\n${goal}`, { to: mgr.name });
        log.push(`مدیر به «${w.name}»: ${d.instruction}\nجواب «${w.name}»: ${out}`);
      }
    } else if (b.mode === 'dialogue') {
      const A = need(b.aId), B = need(b.bId), sum = need(b.sumId), topic = S(b.topic, 4000), rounds = clamp(b.rounds, 1, 6, 3);
      if (A.id === B.id) throw new Error('دو نفر گفتگو باید با هم فرق داشته باشن.'); if (!topic.trim()) throw new Error('موضوع رو بنویس.');
      run.title = 'گفتگو: ' + topic.slice(0, 50); say('شما', 'همه', topic, { kind: 'user' });
      const roles = { [A.id]: S(b.roleA, 300), [B.id]: S(b.roleB, 300) }, side = { [A.id]: 'right', [B.id]: 'left' }, tr = [];
      for (let r = 1; r <= rounds; r++) for (const [me, other] of [[A, B], [B, A]]) {
        // هر اجرا حافظه نداره؛ پس هر بار کل گفتگوی تا الان رو می‌فرستیم.
        const p = `موضوع گفتگو: ${topic}\n\nنقش تو در این گفتگو: ${roles[me.id] || '(آزاد)'}\n\nگفتگوی تا الان:\n${tr.join('\n\n') || '(هنوز کسی حرف نزده؛ تو شروع کن)'}\n\nنوبت توئه (دور ${r} از ${rounds}). فقط یه جواب کوتاه (حداکثر ۳ جمله) خطاب به «${other.name}» بنویس.`;
        tr.push(`${me.name}: ${await ask(me, p, { to: other.name, side: side[me.id], system: (me.role || '') + `\nنقش تو در این گفتگو: ${roles[me.id] || 'آزاد'}` })}`);
      }
      await ask(sum, `موضوع گفتگو: ${topic}\n\nگفتگوی کامل:\n${tr.join('\n\n')}\n\nیه جمع‌بندی کوتاه و مفید بنویس.`, { to: 'شما', side: 'center' });
    } else throw new Error('حالت نامعتبر.');
    run.status = 'done';
  } catch (e) {
    if (ac.signal.aborted || e.message === 'stopped') { run.status = 'stopped'; sys('کار متوقف شد.'); }
    else { run.status = 'error'; sys(e.message); }
  }
  for (const [id, s] of Object.entries(states)) if (s === 'working') setState(id, 'idle');
  history.unshift(run); history = history.slice(0, 100); save('history.json', history);
  send({ type: 'end', status: run.status }); current = null; res.end();
}

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
http.createServer(async (req, res) => {
  const host = (req.headers.host || '').split(':')[0];
  if (!['localhost', '127.0.0.1'].includes(host)) { res.writeHead(403); return res.end('forbidden'); }
  const u = new URL(req.url, 'http://x'), url = u.pathname;
  try {
    if (url.startsWith('/api/')) {
      if (req.method !== 'GET' && req.headers['x-panel'] !== '1') return json(res, { error: 'forbidden' }, 403);
      const settings = load('settings.json', {});
      if (url === '/api/connectors') return json(res, await Promise.all(connectors.list.map(async c => ({ id: c.id, name: c.name, needsKey: !!c.needsKey, ...(await c.status(settings)) }))));
      if (url === '/api/models') { const c = connectors.get(u.searchParams.get('connector')); let m = []; try { m = c ? await c.models(settings) : []; } catch {} return json(res, { models: m }); }
      if (url === '/api/state') { if (req.method === 'PUT') { state = cleanState(await body(req)); save('state.json', state); return json(res, { ok: true }); } return json(res, state); }
      if (url === '/api/settings' && req.method === 'PUT') { const b = await body(req); save('settings.json', { ...settings, openrouterKey: S(b.openrouterKey, 300) }); return json(res, { ok: true }); }
      if (url === '/api/history') { if (req.method === 'DELETE') { history = []; save('history.json', history); return json(res, { ok: true }); } return json(res, history); }
      if (url === '/api/run' && req.method === 'POST') return runJob(await body(req), res);
      if (url === '/api/stop' && req.method === 'POST') { current && current.ac.abort(); return json(res, { ok: true }); }
      return json(res, { error: 'not found' }, 404);
    }
    const file = path.join(__dirname, 'public', url === '/' ? 'index.html' : url);
    if (!file.startsWith(path.join(__dirname, 'public')) || !fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) { json(res, { error: e.message }, 500); }
}).listen(PORT, '127.0.0.1', () => {
  const link = 'http://localhost:' + PORT;
  console.log('پنل «تیم من» بالا اومد: ' + link);
  if (process.platform === 'win32') exec('start "" ' + link);
});
