const cli = require('./_cli');
// مدل‌های پیشنهادی طبق راهنمای رسمی Codex؛ اگه ابزار خودش فهرست بده (codex debug models) همونو استفاده می‌کنیم.
const FALLBACK = ['gpt-5.5', 'gpt-5.4', 'gpt-5.3-codex', 'gpt-5.2-codex'];
module.exports = {
  id: 'codex', name: 'کدکس (ترمینال)',
  async status() { const r = await cli.check('codex'); return { ok: r.ok, detail: r.ok ? r.detail : 'نصب نیست' }; },
  async models() {
    try {
      const r = await cli.capture('codex', ['debug', 'models'], 10000);
      const j = JSON.parse(r.out), arr = Array.isArray(j) ? j : (j.models || []);
      const ids = arr.map(m => m.slug || m.id || m.name).filter(Boolean);
      if (ids.length) return ids.map(id => ({ id }));
    } catch {}
    return FALLBACK.map(id => ({ id }));
  },
  async run({ system, prompt, model, onChunk, signal, workdir }) {
    // امنیت: sandbox فقط روی پوشهٔ کار؛ هیچ‌وقت --yolo یا bypass استفاده نمی‌شه.
    const args = ['exec', '--skip-git-repo-check', '--sandbox', 'workspace-write', '--cd', cli.q(workdir)];
    if (model) args.push('--model', model);
    args.push('-');
    await cli.run({ cmd: 'codex', args, input: system + '\n\n' + prompt, cwd: workdir, onChunk, signal });
  }
};
