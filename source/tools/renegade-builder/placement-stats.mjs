import { KIT_ROOT } from './kit-root.mjs';
// placement-stats.mjs (25 Nov): for each stock map and object category, how far from the nearest building and from the map centre? Output: updateforclaude/research/placement-stats.md
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/game-data/catalog/features/');
const rows = []; const med = (a) => a.length ? a.sort((x, y) => x - y)[Math.floor(a.length / 2)] : null;
for (const f of readdirSync(D).filter((x) => /^[A-Za-z_]+\.json$/.test(x) && !/tunnels/.test(x))) { const j = JSON.parse(readFileSync(D + f, 'utf8').replace(/^\uFEFF/, '')); if (!j.items) continue;
  const bl = (j.buildings || []).map((b) => b.pos).filter((c) => c && c[0] != null); const env = j.environment || '';
  const by = {}; for (const it of j.items) { const c = it.centre; if (!c) continue; (by[it.cat] ||= []).push(c); }
  for (const cat of ['lamp', 'plant', 'rock', 'wall_barrier', 'bunker', 'tiberium']) { const L = by[cat] || []; if (!L.length) continue; const dist = L.map((c) => Math.min(...bl.map((b) => Math.hypot(c[0] - b[0], c[1] - b[1])), 1e9)); const near = dist.filter((x) => x < 60).length;
    rows.push({ map: j.map, cat, n: L.length, medBuilding: bl.length ? Math.round(med(dist)) : null, nearPct: bl.length ? Math.round(100 * near / L.length) : null }); } }
const L = ['# Placement statistics from the stock maps (25 Nov)', '', 'For each map and category: count, median distance to the nearest building (m), and the share of objects within 60 m of a building.', '', '| map | category | count | median m to a building | % within 60 m |', '|---|---|---|---|---|', ...rows.map((r) => `| ${r.map} | ${r.cat} | ${r.n} | ${r.medBuilding ?? '?'} | ${r.nearPct ?? '?'} |`)];
writeFileSync((KIT_ROOT + '/updateforclaude/research/placement-stats.md'), L.join('\n')); console.log(L.slice(4).join('\n'));