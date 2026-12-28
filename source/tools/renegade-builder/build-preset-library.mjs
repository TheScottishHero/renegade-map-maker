// build-preset-library.mjs: turns the community preset measurements into a usable preset library (one entry per kind).
// Plain code. Each entry: median size, best score, number of maps, and a suggested use. Output: breakdown/preset-library.json
import fs from 'node:fs';
import path from 'node:path';
const base = 'downloads/to-learn/learnings-out';
const list = JSON.parse(fs.readFileSync(path.join(base, 'presets-ranked.json'), 'utf8'));
const items = Array.isArray(list) ? list : list.presets ?? [];
const med = (a) => { const s = a.filter((x) => typeof x === 'number').sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const byKind = new Map();
for (const p of items) {
  const k = p.kind ?? 'unknown';
  if (!byKind.has(k)) byKind.set(k, []);
  byKind.get(k).push(p);
}
const USE = (w, d, h) => {
  if (h >= 15) return 'tall marker or pillar: sightline blocker, keep off entrances';
  if (w >= 20 && d >= 10) return 'large open-ground shape: field or base yard layout';
  if (w >= 20) return 'long tunnel-run shape: chokepoint, keep infantry route open';
  if (h <= 1.5) return 'low cover: crouch cover along a lane';
  return 'medium cover block: entrance or corner cover';
};
const lib = [...byKind].map(([kind, arr]) => {
  const w = med(arr.map((p) => p.measurements?.wide)), d = med(arr.map((p) => p.measurements?.deep)), h = med(arr.map((p) => p.measurements?.high));
  const score = med(arr.map((p) => p.benchmark?.value));
  return { kind, maps: arr.length, median_size_m: { wide: w, deep: d, high: h }, median_score: score, suggested_use: w != null && h != null ? USE(w, d ?? 0, h) : 'not enough measurements' };
}).sort((a, b) => (b.median_score ?? 0) - (a.median_score ?? 0) || b.maps - a.maps);
fs.writeFileSync(path.join(base, 'breakdown', 'preset-library.json'), JSON.stringify({ about: 'Community preset library: one entry per measured kind. Sizes are medians across maps. Use as a starting shape, check in game.', presets: lib }, null, 1));
console.log('kinds', lib.length, 'top:', lib.slice(0, 5).map((x) => `${x.kind} ${x.median_score}`).join(', '));
