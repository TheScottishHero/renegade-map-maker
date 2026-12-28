// theme-tagsdb.mjs: labels each measured map from the project's tag database (game-data/catalog/tags-db.json, per-texture theme).
// Plain code, no AI. Area-weighted. Theme only if one theme holds >= 40% of tagged area; 'mixed' if tagged >= 50%; else 'unknown'.
import fs from 'node:fs';
import path from 'node:path';
const out = 'downloads/to-learn/learnings-out';
const db = JSON.parse(fs.readFileSync('../game-data/catalog/tags-db.json', 'utf8').replace(/^﻿/, ''));
const byStem = new Map();
for (const [key, v] of Object.entries(db.textures ?? {})) {
  if (v.theme && v.theme !== 'unknown') byStem.set(key.toLowerCase().replace(/\.(tga|dds)$/, ''), v.theme);
}
const dir = path.join(out, 'results');
const rows = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (r.status !== 'done') continue;
  const area = {};
  let total = 0, tagged = 0;
  for (const t of r.textures ?? []) {
    const a = t.areaM2 ?? 0;
    total += a;
    const th = byStem.get(String(t.texture).split(/[\/]/).pop().toLowerCase());
    if (!th) continue;
    area[th] = (area[th] ?? 0) + a;
    tagged += a;
  }
  const ranked = Object.entries(area).sort((a, b) => b[1] - a[1]);
  let theme = 'unknown', share = 0;
  if (ranked.length && total) {
    share = ranked[0][1] / tagged;
    if (tagged / total >= 0.5 && share >= 0.4) theme = ranked[0][0];
    else if (tagged / total >= 0.5) theme = 'mixed';
  }
  rows.push({ sha256: r.sha256, path: r.path, theme, share: Math.round(share * 100) / 100, tagged: total ? Math.round((tagged / total) * 100) / 100 : 0 });
}
fs.writeFileSync(path.join(out, 'breakdown', 'themes-tagsdb.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const c = {};
for (const r of rows) c[r.theme] = (c[r.theme] ?? 0) + 1;
console.log(c);
