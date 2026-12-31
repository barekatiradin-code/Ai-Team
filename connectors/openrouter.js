const { listModels, streamChat } = require('./_openai');
const BASE = 'https://openrouter.ai/api/v1';
const key = s => s.openrouterKey || process.env.OPENROUTER_API_KEY || '';
module.exports = {
  id: 'openrouter', name: 'اوپن‌روتر (OpenRouter)', needsKey: true,
  async status(s) {
    if (!key(s)) return { ok: false, detail: 'کلید API وارد نشده' };
    try { await listModels(BASE, key(s)); return { ok: true, detail: 'وصل است' }; }
    catch { return { ok: false, detail: 'اتصال یا کلید مشکل دارد' }; }
  },
  async models(s) { return (await listModels(BASE, key(s))).map(id => ({ id })); },   // از آدرس /models
  async run({ system, prompt, model, onChunk, signal, settings }) {
    if (!model) throw new Error('برای اوپن‌روتر باید یه مدل انتخاب کنی');
    await streamChat({ base: BASE, key: key(settings), model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], onChunk, signal });
  }
};
