// bench-vision-models.mjs: same picture test for several vision models on the PC. Fixed sample (sorted by name) so models compare fairly.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const MODELS = (process.env.MODELS ?? 'gemma4:12b,qwen3-vl:8b,qwen2.5vl:7b').split(',');
const tmp = process.env.TEMP + '/tex-vision'; fs.mkdirSync(tmp, { recursive: true });
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'brick', 'glass', 'fabric'];
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const archive = new Set(fs.readdirSync('../game-data/Archive/always').map((f) => f.toLowerCase()));
const sample = Object.values(db.textures ?? {}).filter((t) => MATERIALS.includes(t.material) && archive.has(t.name.replace(/\.tga$/i, '.dds').toLowerCase()))
  .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 12);
const pics = sample.map((t) => {
  const dds = t.name.replace(/\.tga$/i, '.dds');
  execFileSync('node', [path.resolve('dds-to-png.mjs'), dds, '--out', tmp], { stdio: 'ignore', cwd: path.resolve('../game-data/Archive/always') });
  return { t, image: fs.readFileSync(path.join(tmp, dds.replace(/\.dds$/i, '.png'))).toString('base64') };
});
const rows = [];
for (const model of MODELS) {
  let right = 0;
  for (const { t, image } of pics) {
    const res = await fetch(routing.pc.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: `This is a Command & Conquer Renegade game texture. What material is it? Choose one from: ${MATERIALS.join(', ')}. Reply with one word only.`, images: [image] }] }) });
    const guess = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
    if (guess === t.material) right++;
  }
  rows.push(`| ${model} | ${right}/${pics.length} (${Math.round(100 * right / pics.length)}%) |`);
  console.log(model, right, '/', pics.length);
}
fs.writeFileSync('downloads/to-learn/learnings-out/breakdown/BENCH-VISION-MODELS.md', ['# Vision model picture test (same 12 stock textures)', '', '| model | correct |', '|---|---|', ...rows, ''].join('\n'));
