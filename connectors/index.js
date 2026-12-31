// همهٔ فایل‌های این پوشه (به‌جز اونایی که با _ شروع میشن) خودکار به‌عنوان کانکتور شناخته میشن.
// برای اضافه کردن نوع جدید: یه فایل مثل ollama.js بساز، بقیه‌اش خودکاره.
const fs = require('fs'), path = require('path');
const list = fs.readdirSync(__dirname)
  .filter(f => f.endsWith('.js') && f !== 'index.js' && !f.startsWith('_'))
  .map(f => require(path.join(__dirname, f)));
module.exports = { list, get: id => list.find(c => c.id === id) };
