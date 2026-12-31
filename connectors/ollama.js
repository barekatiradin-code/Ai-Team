const { listModels, streamChat } = require('./_openai');
const BASE = 'http://localhost:11434/v1';
module.exports = {
  id: 'ollama', name: 'مدل لوکال (Ollama)',
  async status() {
    try { const m = await listModels(BASE); return { ok: true, detail: m.length + ' مدل' }; }
    catch { return { ok: false, detail: 'Ollama روشن نیست' }; }
  },
  async models() { return (await listModels(BASE)).map(id => ({ id })); },   // از آدرس /models
  async run({ system, prompt, model, onChunk, signal }) {
    if (!model) { const m = await listModels(BASE); if (!m.length) throw new Error('هیچ مدلی تو Ollama نصب نیست'); model = m[0]; }
    await streamChat({ base: BASE, model, messages: [{ role: 'system', content: system }, { role: 'user', content: prompt }], onChunk, signal });
  }
};
