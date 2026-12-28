// theme-catalog.mjs: labels each measured map's theme from the texture catalogue tags (textures-catalog.json), weighted by area.
// Plain code, no AI. A map gets a theme only if one theme holds >= 40% of catalogued area; 'mixed' if the catalogue covers >=50%, else 'unknown'.
import fs from 'node:fs';
import path from 'node:path';
const out = 'downloads/to-learn/learnings-out';
const cat = JSON.parse(fs.readFileSync('textures-catalog.json', 'utf8').replace(/^﻿/, ''));
const TAG_THEME = {
  desert: ['sand', 'dirt', 'mud', 'gravel'],
  snow: ['snow', 'ice'],
  green: ['grass', 'foliage', 'wood', 'leaves'],
  city: ['pavement', 'concrete', 'road', 'metal'],
  rock: ['rock', 'cliff', 'stone'],
};
const tagOf = new Map();
for (const [tag, files] of Object.entries(cat.tags)) for (const f of files) tagOf.set(f.toLowerCase().replace(/.dds$/, ""), tag);
const themeOfTag = (tag) => { for (const [th, tags] of Object.entries(TAG_THEME)) if (tags.includes(tag)) return th; return null; };
const dir = path.join(out, 'results');
const rows = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (r.status !== 'done') continue;
  const area = {};
  let total = 0, matched = 0;
  for (const t of r.textures ?? []) {
    const a = t.areaM2 ?? 0;
    total += a;
    const name = String(t.texture).split(/[\/]/).pop().toLowerCase();
    const tag = tagOf.get(name);
    if (!tag) continue;
    const th = themeOfTag(tag) ?? 'other';
    area[th] = (area[th] ?? 0) + a;
    matched += a;
  }
  const ranked = Object.entries(area).sort((a, b) => b[1] - a[1]);
  let theme = 'unknown', share = 0;
  if (ranked.length && total) {
    share = ranked[0][1] / total;
    if (share >= 0.4) theme = ranked[0][0];
    else if (matched / total >= 0.5) theme = 'mixed';
  }
  rows.push({ sha256: r.sha256, path: r.path, theme, share: Math.round(share * 100) / 100, catalogued: total ? Math.round((matched / total) * 100) / 100 : 0 });
}
fs.writeFileSync(path.join(out, 'breakdown', 'themes-catalog.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const counts = {};
for (const r of rows) counts[r.theme] = (counts[r.theme] ?? 0) + 1;
console.log(counts);
