// crosscheck.mjs: compares community preset kinds (measured from the community maps) against what our builder already uses.
// Plain code. Output: downloads/to-learn/learnings-out/breakdown/CROSSCHECK.md
import fs from 'node:fs';
import path from 'node:path';
const base = 'downloads/to-learn/learnings-out';
const ranked = JSON.parse(fs.readFileSync(path.join(base, 'presets-ranked.json'), 'utf8'));
const list = Array.isArray(ranked) ? ranked : ranked.presets ?? [];
const ours = JSON.parse(fs.readFileSync('base-spawn-presets.json', 'utf8').replace(/^﻿/, '')).presets ?? {};
const ourNames = Object.keys(ours).map((k) => k.toLowerCase());
const srcText = ['deep-kinds.mjs', 'landmarks.mjs', 'network-map.mjs', 'cavern-parts.mjs', 'base-pieces.mjs', 'entrance-frames.mjs']
  .filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8').toLowerCase()).join('\n');
const byKind = new Map();
for (const p of list) {
  const k = p.kind ?? 'unknown';
  const e = byKind.get(k) ?? { kind: k, n: 0, scores: [], wide: [], high: [] };
  e.n++; if (p.benchmark?.value != null) e.scores.push(p.benchmark.value);
  if (p.measurements?.wide) e.wide.push(p.measurements.wide);
  if (p.measurements?.high) e.high.push(p.measurements.high);
  byKind.set(k, e);
}
const med = (a) => { if (!a.length) return '-'; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const rows = [...byKind.values()].sort((a, b) => b.n - a.n).map((e) => {
  const word = e.kind.toLowerCase().replace(/[^a-z]/g, '');
  const inBuilder = word.length >= 3 && srcText.includes(word);
  return `| ${e.kind} | ${e.n} | ${med(e.scores)} | ${med(e.wide)} | ${med(e.high)} | ${inBuilder ? 'yes' : 'no'} |`;
});
const md = ['# Cross-check: community presets vs our builder', '',
  `Community presets: ${list.length} ranked. Our base-building spawn presets: ${ourNames.length} (${ourNames.join(', ')}).`, '',
  'Kind = the preset kind the miner measured. "In builder" = the kind name appears in our builder source (rough match only; check by hand).', '',
  '| kind | maps | median score | median wide (m) | median high (m) | in builder |', '|---|---|---|---|---|---|', ...rows, ''];
fs.writeFileSync(path.join(base, 'breakdown', 'CROSSCHECK.md'), md.join('\n'));
console.log('kinds', byKind.size, 'rows written');
