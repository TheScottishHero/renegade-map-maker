import { KIT_ROOT } from './kit-root.mjs';
// turret-coverage.mjs (25 Nov 2026): research R4. For each design, list every tunnel mouth (first and last path point, both halves via mirror) and count defence spawners/models
// (preset or model name containing Emplacement, Turret, Gun) within 45 m, plus the nearest one. WEAK = fewer than 2 within 45 m. Writes updateforclaude/reports/turret-coverage.md.
// Usage: node turret-coverage.mjs [design names...]   (default: the eight main designs)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const D = (KIT_ROOT + '/tools/renegade-builder/designs/'), names = process.argv.length > 2 ? process.argv.slice(2) : ['canyon-melt-v10', 'snow-glacier-pass', 'city-downtown', 'desert-mesa-run', 'grass-rolling-hills-b', 'frozen-gauntlet', 'tank-graveyard', 'jungle-run'];
const rows = ['| design | tunnel | mouth (x,y) | turrets within 45 m | nearest (m) | verdict |', '|---|---|---|---|---|---|'];
const isDef = (s) => /Emplacement|Turret|Gun/i.test(s || '');
for (const n of names) {
  const f = D + n + '.design.json'; if (!existsSync(f)) { rows.push(`| ${n} | MISSING | | | | |`); continue; }
  const d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, '')), mir = d.mirror !== false;
  const defs = []; for (const s of d.spawners || []) if (isDef(s.preset)) defs.push(s.at); for (const m of d.models || []) if (isDef(m.model)) defs.push(m.at);
  const all = defs.flatMap((p) => (mir ? [p, [-p[0], p[1]]] : [p]));
  for (const t of (d.terrain && d.terrain.tunnels) || []) {
    const path = t.path || []; if (path.length < 2) continue; const ends = [path[0], path[path.length - 1]];
    const mouths = ends.flatMap((p) => (t.mirror === false ? [p] : [p, [-p[0], p[1]]])).filter((p, i, a) => a.findIndex((q) => Math.abs(q[0] - p[0]) < 0.5 && Math.abs(q[1] - p[1]) < 0.5) === i);
    for (const m of mouths) { const ds = all.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1])).sort((a, b) => a - b); const c = ds.filter((x) => x <= 45).length; rows.push(`| ${n} | ${t.name} | ${m[0]},${m[1]} | ${c} | ${ds.length ? ds[0].toFixed(0) : 'none'} | ${c >= 2 ? 'OK' : 'WEAK'} |`); }
  }
}
const out = ['# Turret coverage at tunnel mouths (script, 25 Nov)', '', 'Counts spawners/models whose name contains Emplacement, Turret or Gun (mirrored). WEAK = fewer than 2 within 45 m. Source: designs/*.design.json.', '', ...rows, ''];
writeFileSync((KIT_ROOT + '/updateforclaude/reports/turret-coverage.md'), out.join('\n')); console.log(rows.slice(2).filter((r) => /WEAK/.test(r)).length + ' weak mouths of ' + (rows.length - 2)); console.log(rows.join('\n'));
