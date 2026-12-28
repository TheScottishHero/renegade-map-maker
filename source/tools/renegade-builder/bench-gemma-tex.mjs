// bench-gemma-tex.mjs: Gemma 4 (image model from model-routing.json) names the material of stock textures from PICTURES.
// Truth is the stock tag database. Output: breakdown/BENCH-GEMMA-TEX.md
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const tmp = process.env.TEMP + '/tex-test';
fs.mkdirSync(tmp, { recursive: true });
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'brick', 'glass', 'fabric'];
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const archive = new Set(fs.readdirSync('../game-data/Archive/always').map((f) => f.toLowerCase()));
const truth = Object.values(db.textures ?? {}).filter((t) => MATERIALS.includes(t.material) && archive.has(t.name.replace(/\.tga$/i, '.dds').toLowerCase()))
  .sort(() => Math.random() - 0.5).slice(0, Number(process.argv[2] ?? 12));
let right = 0; const lines = [];
for (const t of truth) {
  const dds = t.name.replace(/\.tga$/i, '.dds');
  execFileSync('node', [path.resolve('dds-to-png.mjs'), dds, '--out', tmp], { stdio: 'ignore', cwd: path.resolve('../game-data/Archive/always') });
  const png = path.join(tmp, dds.replace(/\.dds$/i, '.png'));
  const image = fs.readFileSync(png).toString('base64');
  const res = await fetch(routing.mac.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: routing.mac.image, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: `This is a Command & Conquer Renegade game texture. What material is it? Choose one from: ${MATERIALS.join(', ')}. Reply with one word only.`, images: [image] }] }) });
  const guess = ((await res.json()).message?.content ?? '').trim().toLowerCase().replace(/[^a-z]/g, '');
  const ok = guess === t.material; if (ok) right++;
  lines.push(`- ${t.name}: truth ${t.material}, gemma ${guess || 'no reply'} ${ok ? 'OK' : 'WRONG'}`);
}
fs.writeFileSync(path.join(base, 'BENCH-GEMMA-TEX.md'), [`# Gemma 4 material from pictures (stock textures)`, '', `Correct ${right} of ${truth.length} (${Math.round(100 * right / truth.length)}%).`, '', ...lines, ''].join('\n'));
console.log(`gemma picture accuracy ${Math.round(100 * right / truth.length)}% (${right}/${truth.length})`);
