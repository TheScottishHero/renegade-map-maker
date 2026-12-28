// verify-all-tags-local.mjs: local AI (gpt-oss:20b, PC) checks EVERY usable texture tag against its name.
// Writes texture-tags-verified.jsonl (resumable). Corrections only from the fixed list; otherwise marked unknown.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const base = 'downloads/to-learn/learnings-out/breakdown';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const src = path.join(base, 'texture-tags-local.jsonl');
const out = path.join(base, 'texture-tags-verified.jsonl');
const rows = fs.readFileSync(src, 'utf8').split('\n').filter(Boolean).map(JSON.parse).filter((r) => r.material !== 'unknown');
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const stock = Object.values(db.textures ?? {}).filter((t) => MATERIALS.includes(t.material) && t.material !== 'other').map((t) => ({ name: t.name.replace(/.(tga|dds)$/i, '').toLowerCase(), material: t.material }));
const examples = stock.sort(() => Math.random() - 0.5).slice(0, 25).map((s) => `${s.name} = ${s.material}`).join('\n');
const done = new Set(fs.existsSync(out) ? fs.readFileSync(out, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).texture) : []);
let n = 0;
for (const r of rows) {
  if (done.has(r.texture)) continue;
  const prompt = `Examples of correct tags:
${examples}

Texture "${r.texture}" was tagged material="${r.material}". Does the name support that? Reply in the form "yes" OR "no, <one material from: ${MATERIALS.join(', ')}>".`;
  let answer = '';
  try {
    const res = await fetch(routing.pc.url + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: routing.pc.text, stream: false, think: false, options: { num_predict: 1500 }, messages: [{ role: 'user', content: prompt }] }) });
    answer = ((await res.json()).message?.content ?? '').trim().toLowerCase();
  } catch { answer = ''; }
  let material = r.material, status;
  if (/^yes\b/.test(answer)) status = 'confirmed';
  else {
    const m = answer.match(/^no\s*,\s*([a-z]+)/);
    if (m && MATERIALS.includes(m[1])) { material = m[1]; status = 'corrected'; }
    else { material = 'unknown'; status = 'unverified'; }
  }
  fs.appendFileSync(out, JSON.stringify({ texture: r.texture, material, theme: r.theme, status }) + '\n');
  if (++n % 100 === 0) console.log('verified', n);
}
console.log('verify finished', n);
