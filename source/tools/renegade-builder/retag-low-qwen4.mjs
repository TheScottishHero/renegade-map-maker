// retag-low-local.mjs: re-checks the LOW-confidence tags with local AI (gpt-oss:20b, PC).
// Examples in each prompt come from HIGH-confidence verified tags (the model confirmed them against stock examples).
// Output: breakdown/texture-tags-retagged-qwen4.jsonl. Only changes a tag to a valid material. Never invents one.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const final = fs.readFileSync(path.join(base, 'texture-tags-final.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const high = final.filter((r) => r.confidence === 'high' && r.material !== 'unknown');
const low = final.filter((r) => r.confidence === 'low');
const examples = high.sort(() => Math.random() - 0.5).slice(0, 25).map((r) => `${r.texture} = ${r.material}`).join('\n');
const out = [];
for (const r of low) {
  const prompt = `Examples of correct tags:\n${examples}\n\nTexture "${r.texture}" (current tag "${r.material}"). Choose its material from: ${MATERIALS.join(', ')}. Reply with one word only.`;
  let guess = '';
  try {
    const res = await fetch(routing.mac.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'qwen3.8:27b-mlx', stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
    guess = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
  } catch { guess = ''; }
  const valid = MATERIALS.includes(guess);
  out.push({ texture: r.texture, previous: r.material, material: valid ? guess : r.material, changed: valid && guess !== r.material, status: 'retagged-few-shot', confidence: valid && guess === r.material ? 'medium' : valid ? 'medium' : 'low' });
}
fs.writeFileSync(path.join(base, 'texture-tags-retagged-qwen4.jsonl'), out.map((x) => JSON.stringify(x)).join('\n') + '\n');
const changed = out.filter((x) => x.changed).length;
console.log('low checked', out.length, 'changed', changed, 'still low', out.filter((x) => x.confidence === 'low').length);
