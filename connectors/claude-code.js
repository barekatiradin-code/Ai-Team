const cli = require('./_cli');
// مدل‌ها طبق راهنمای رسمی Claude Code (بخش model aliases). اگه مدل دیگه‌ای خواستی، «نوشتن دستی» رو بزن.
const MODELS = ['sonnet', 'opus', 'haiku', 'opusplan', 'fable'];
module.exports = {
  id: 'claude-code', name: 'کلاود کد (ترمینال)',
  async status() { const r = await cli.check('claude'); return { ok: r.ok, detail: r.ok ? r.detail : 'نصب نیست' }; },
  async models() { return MODELS.map(id => ({ id })); },
  async run({ system, prompt, model, onChunk, signal, workdir }) {
    // امنیت: فقط داخل پوشهٔ کار (cwd) و بدون هیچ حالتی که تأییدها رو خاموش کنه.
    const args = ['-p']; if (model) args.push('--model', model);
    await cli.run({ cmd: 'claude', args, input: system + '\n\n' + prompt, cwd: workdir, onChunk, signal });
  }
};
