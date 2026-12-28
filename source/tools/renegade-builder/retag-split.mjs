// retag-low-local.mjs: re-checks the LOW-confidence tags with local AI (gpt-oss:20b, PC).
// Examples in each prompt come from HIGH-confidence verified tags (the model confirmed them against stock examples).
// Output: breakdown/texture-tags-retagged-shard-' + SHARD + '.jsonl. Only changes a tag to a valid material. Never invents one.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8')); const URL = process.env.SHARD_URL ?? routing.pc.url, MODEL = process.env.SHARD_MODEL ?? routing.pc.text;
const base = 'downloads/to-learn/learnings-out/breakdown';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const final = fs.readFileSync(path.join(base, 'texture-tags-final.jsonl'), 'utf8').split('\n').filter(Boolean).map(JSON.parse);
const high = final.filter((r) => r.confidence === 'high' && r.material !== 'unknown');
const low0 = final.filter((r) => r.confidence === 'low'); const SHARD = Number(process.env.SHARD ?? 0); const low = low0.filter((_, i) => i % 2 === SHARD);
const examples = high.sort(() => Math.random() - 0.5).slice(0, 25).map((r) => `${r.texture} = ${r.material}`).join('\n');
const out = [];
for (const r of low) {
  const prompt = `Examples of correct tags:\n${examples}\n\nTexture "${r.texture}" (current tag "${r.material}"). Choose its material from: ${MATERIALS.join(', ')}. Reply with one word only.`;
  let guess = '';
  try {
    const res = await fetch(URL + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
    guess = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
  } catch { guess = ''; }
  const valid = MATERIALS.includes(guess);
  out.push({ texture: r.texture, previous: r.material, material: valid ? guess : r.material, changed: valid && guess !== r.material, status: 'retagged-few-shot', confidence: valid && guess === r.material ? 'medium' : valid ? 'medium' : 'low' });
}
fs.writeFileSync(path.join(base, 'texture-tags-retagged-shard-' + SHARD + '.jsonl'), out.map((x) => JSON.stringify(x)).join('\n') + '\n');
const changed = out.filter((x) => x.changed).length;
console.log('low checked', out.length, 'changed', changed, 'still low', out.filter((x) => x.confidence === 'low').length);
