// tag-local.mjs: the PC's local model (gpt-oss:20b, from model-routing.json) tags untagged textures with a FIXED vocabulary.
// Output: downloads/to-learn/learnings-out/breakdown/texture-tags-local.jsonl (resumable, source 'local-ai').
// Anything the model answers outside the vocabulary is recorded as 'unknown', never guessed.
import fs from 'node:fs';
import path from 'node:path';
const routing = JSON.parse(fs.readFileSync('model-routing.json', 'utf8'));
const URL = routing.pc.url, MODEL = routing.pc.text;
const base = 'downloads/to-learn/learnings-out';
const MATERIALS = ['grass', 'dirt', 'sand', 'mud', 'snow', 'ice', 'rock', 'cliff', 'gravel', 'pavement', 'concrete', 'metal', 'wood', 'foliage', 'water', 'tiberium', 'brick', 'glass', 'light', 'sign', 'fabric', 'other'];
const THEMES = ['desert', 'snow', 'green', 'city', 'industrial', 'volcanic', 'cave', 'general'];
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const tagged = new Set(Object.keys(db.textures ?? {}).map((k) => k.toLowerCase().replace(/\.(tga|dds)$/, '')));
const names = new Map();
for (const f of fs.readdirSync(path.join(base, 'results')).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(base, 'results', f), 'utf8'));
  if (r.status !== 'done') continue;
  for (const t of r.textures ?? []) { const n = String(t.texture).toLowerCase(); if (!tagged.has(n)) names.set(n, (names.get(n) ?? 0) + (t.areaM2 ?? 0)); }
}
const list = [...names].sort((a, b) => b[1] - a[1]).map(([n]) => n);
const outFile = path.join(base, 'breakdown', 'texture-tags-local.jsonl');
const done = new Set(fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).texture) : []);
const todo = list.filter((n) => !done.has(n));
console.log(`untagged ${list.length}, to do ${todo.length}`);
for (let i = 0; i < todo.length; i += 25) {
  const batch = todo.slice(i, i + 25);
  const prompt = `Command & Conquer Renegade texture names (no extension). For EACH name choose material from [${MATERIALS.join(', ')}] and theme from [${THEMES.join(', ')}]. ` +
    'Use the name only; if unsure, material "other" and theme "general". Reply with JSON lines only: {"texture":"name","material":"...","theme":"..."} one per name.\nNames:\n' + batch.join('\n');
  let res;
  try {
    const r = await fetch(URL + '/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, stream: false, think: false, options: { num_predict: 2000 }, messages: [{ role: 'user', content: prompt }] }) });
    res = (await r.json()).message?.content ?? '';
  } catch (e) { console.log('batch failed', i, e.message); continue; }
  const got = new Map();
  for (const line of res.split('\n')) { const m = line.match(/\{[^}]*\}/); if (!m) continue; try { const o = JSON.parse(m[0]); got.set(String(o.texture).toLowerCase(), o); } catch { /* skip */ } }
  for (const n of batch) {
    const o = got.get(n);
    const ok = o && MATERIALS.includes(o.material) && THEMES.includes(o.theme);
    fs.appendFileSync(outFile, JSON.stringify({ texture: n, material: ok ? o.material : 'unknown', theme: ok ? o.theme : 'unknown', source: 'local-ai' }) + '\n');
  }
  console.log('batch', i / 25 + 1, 'of', Math.ceil(todo.length / 25));
}
console.log('tagging finished');
