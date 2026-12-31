// کمکی: اجرای برنامه‌های ترمینالی (کلاود کد، کدکس و ...)
const { spawn } = require('child_process');
const q = s => '"' + String(s).replace(/"/g, '') + '"';
function run({ cmd, args = [], input, cwd, onChunk, signal, timeout = 600000 }) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { shell: true, cwd, windowsHide: true });
    let err = '';
    const kill = () => { if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/t', '/f']); else p.kill(); };
    signal && signal.addEventListener('abort', kill);
    const timer = setTimeout(kill, timeout);
    p.stdout.on('data', d => onChunk && onChunk(d.toString()));
    p.stderr.on('data', d => err += d);
    p.stdin.on('error', () => {});
    p.on('error', reject);
    p.on('close', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error(err.trim().slice(-500) || 'exit ' + code)); });
    p.stdin.end(input == null ? '' : input, 'utf8');
  });
}
function capture(cmd, args = [], ms = 8000) {
  return new Promise(res => {
    let out = '';
    const p = spawn(cmd, args, { shell: true, windowsHide: true });
    const t = setTimeout(() => { p.kill(); res({ ok: false, out }); }, ms);
    p.stdout.on('data', d => out += d);
    p.on('close', c => { clearTimeout(t); res({ ok: c === 0, out }); });
    p.on('error', () => { clearTimeout(t); res({ ok: false, out }); });
  });
}
const check = async cmd => { const r = await capture(cmd, ['--version']); return { ok: r.ok, detail: r.out.trim().split('\n')[0] }; };
module.exports = { run, check, capture, q };
