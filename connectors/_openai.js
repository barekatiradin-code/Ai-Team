// کمکی: حرف زدن با هر سرویس سازگار با OpenAI (Ollama، OpenRouter و ...)
async function listModels(base, key) {
  const r = await fetch(base + '/models', { headers: key ? { Authorization: 'Bearer ' + key } : {}, signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  return (j.data || []).map(m => m.id);
}
async function streamChat({ base, key, model, messages, onChunk, signal }) {
  const r = await fetch(base + '/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: JSON.stringify({ model, messages, stream: true }), signal
  });
  if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 300));
  const dec = new TextDecoder(); let buf = '';
  for await (const part of r.body) {
    buf += dec.decode(part, { stream: true });
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line.startsWith('data:')) continue;
      const d = line.slice(5).trim();
      if (d === '[DONE]') return;
      try { const t = JSON.parse(d).choices?.[0]?.delta?.content; if (t) onChunk(t); } catch {}
    }
  }
}
module.exports = { listModels, streamChat };
