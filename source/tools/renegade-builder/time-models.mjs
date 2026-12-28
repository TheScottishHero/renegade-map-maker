// time-models.mjs: same 5 tag prompts to gpt-oss (PC) and Qwen 4 (Mac); prints average seconds per answer.
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const names = ['head', 'tilewhgry', 'runwaystripe', 'wolflogo1', 'ob_vent02'];
const run = async (url, model) => {
  const t0 = Date.now();
  for (const n of names) await fetch(url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: `Texture "${n}". Material? One word.` }] }) }).then((x) => x.json());
  return (Date.now() - t0) / 1000 / names.length;
};
console.log('gpt-oss:20b (PC)', (await run(r.pc.url, r.pc.text)).toFixed(1), 's per answer');
console.log('qwen3.8 27B (Mac)', (await run(r.mac.url, 'qwen3.8:27b-mlx')).toFixed(1), 's per answer');
