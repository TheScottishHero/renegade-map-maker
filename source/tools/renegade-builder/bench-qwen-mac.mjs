// bench-fewshot.mjs: same accuracy test as bench-tags-local.mjs, but the prompt includes 25 example stock tags. Samples differ from the shots.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const truth = Object.values(db.textures ?? {}).filter((t) => MATERIALS.includes(t.material) && t.material !== 'other').map((t) => ({ name: t.name.replace(/\.(tga|dds)$/i, '').toLowerCase(), material: t.material }));
const shuffled = truth.sort(() => Math.random() - 0.5);
const shots = shuffled.slice(0, 25), sample = shuffled.slice(25, 85);
const examples = shots.map((s) => `${s.name} = ${s.material}`).join('\n');
let right = 0; const wrong = [];
for (const t of sample) {
  const prompt = `Examples of correct tags:\n${examples}\n\nTexture "${t.name}". Choose its material from: ${MATERIALS.join(', ')}. Reply with one word only.`;
  const res = await fetch(routing.mac.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'qwen3.8:27b-mlx', stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
  const guess = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
  if (guess === t.material) right++; else wrong.push(`${t.name}: truth ${t.material}, model ${guess || 'no reply'}`);
}
const pct = Math.round((100 * right) / sample.length);
fs.writeFileSync(path.join(base, 'BENCH-TAGS-qwen-mac.md'), ['# Qwen 4 (Mac) tag accuracy with 25 example tags', '', `Sample ${sample.length}, correct ${right} (${pct}%).`, '', '## Wrong', ...wrong.map((w) => '- ' + w), ''].join('\n'));
console.log(`qwen3.8 27B (Mac) accuracy ${pct}% (${right}/${sample.length})`);
