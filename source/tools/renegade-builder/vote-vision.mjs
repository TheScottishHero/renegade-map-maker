// vote-vision.mjs: three vision models on the same 30 stock textures (PC). Majority vote vs each model alone.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const MODELS = ['gemma4:12b', 'qwen3-vl:8b', 'qwen2.5vl:7b'];
const tmp = process.env.TEMP + '/tex-vote'; fs.mkdirSync(tmp, { recursive: true });
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'brick', 'glass', 'fabric'];
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const archive = new Set(fs.readdirSync('../game-data/Archive/always').map((f) => f.toLowerCase()));
const sample = Object.values(db.textures ?? {}).filter((t) => MATERIALS.includes(t.material) && archive.has(t.name.replace(/\.tga$/i, '.dds').toLowerCase()))
  .sort((a, b) => a.name.localeCompare(b.name)).slice(0, 30);
const stats = Object.fromEntries([...MODELS, 'vote'].map((m) => [m, 0]));
const rows = [];
for (const t of sample) {
  const dds = t.name.replace(/\.tga$/i, '.dds');
  execFileSync('node', [path.resolve('dds-to-png.mjs'), dds, '--out', tmp], { stdio: 'ignore', cwd: path.resolve('../game-data/Archive/always') });
  const image = fs.readFileSync(path.join(tmp, dds.replace(/\.dds$/i, '.png'))).toString('base64');
  const answers = {};
  for (const model of MODELS) {
    const res = await fetch(routing.pc.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: `This is a Command & Conquer Renegade game texture. What material is it? Choose one from: ${MATERIALS.join(', ')}. Reply with one word only.`, images: [image] }] }) });
    answers[model] = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
    if (answers[model] === t.material) stats[model]++;
  }
  const counts = {}; for (const a of Object.values(answers)) counts[a] = (counts[a] ?? 0) + 1;
  const [top, n] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  const vote = n >= 2 ? top : answers['gemma4:12b'];
  if (vote === t.material) stats.vote++;
  rows.push(`- ${t.name}: truth ${t.material} | gemma ${answers['gemma4:12b']} | qwen3-vl ${answers['qwen3-vl:8b']} | qwen2.5vl ${answers['qwen2.5vl:7b']} | vote ${vote}`);
}
const pct = (k) => `${stats[k]}/${sample.length} (${Math.round(100 * stats[k] / sample.length)}%)`;
fs.writeFileSync('downloads/to-learn/learnings-out/breakdown/VOTE-VISION.md', ['# Three vision models, majority vote (30 stock textures)', '', ...MODELS.map((m) => `- ${m}: ${pct(m)}`), `- majority vote (falls back to gemma4 on a three-way split): ${pct('vote')}`, '', ...rows, ''].join('\n'));
console.log('vote', pct('vote'), 'gemma', pct('gemma4:12b'));
