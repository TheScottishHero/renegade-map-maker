// theme-rules.mjs: labels each measured map's theme from its texture names, weighted by area. Plain code, no AI.
// A map gets a theme only when one theme holds at least 40% of the matched area; otherwise 'mixed' or 'unknown'.
import fs from 'node:fs';
import path from 'node:path';
const out = 'downloads/to-learn/learnings-out';
const RULES = {
  desert: ['sand', 'dsrt', 'desert'],
  snow: ['snow', 'ice'],
  grass: ['grass', 'gras', 'grs'],
  city: ['metl', 'road', 'urban', 'city', 'pave'],
  cave: ['cave', 'rock'],
  jungle: ['jung', 'tree', 'wood'],
};
const themeOf = (name) => { for (const [t, words] of Object.entries(RULES)) if (words.some((w) => name.includes(w))) return t; return null; };
const dir = path.join(out, 'results');
const rows = [];
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (r.status !== 'done') continue;
  const area = {};
  let matched = 0;
  for (const t of r.textures ?? []) {
    const th = themeOf(String(t.texture).toLowerCase());
    if (!th) continue;
    const a = t.areaM2 ?? 0;
    area[th] = (area[th] ?? 0) + a;
    matched += a;
  }
  const total = (r.textures ?? []).reduce((s, t) => s + (t.areaM2 ?? 0), 0) || 1;
  const ranked = Object.entries(area).sort((a, b) => b[1] - a[1]);
  let theme = 'unknown', confidence = 0;
  if (ranked.length) {
    const [top, a] = ranked[0];
    confidence = a / total;
    if (confidence >= 0.4) theme = top;
    else if (matched / total >= 0.5) theme = 'mixed';
  }
  rows.push({ sha256: r.sha256, path: r.path, theme, share: Math.round(confidence * 100) / 100 });
}
fs.writeFileSync(path.join(out, 'breakdown', 'themes-rules.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
const counts = {};
for (const r of rows) counts[r.theme] = (counts[r.theme] ?? 0) + 1;
console.log(counts);
