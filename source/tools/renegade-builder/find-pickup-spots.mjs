import { KIT_ROOT } from './kit-root.mjs';
// find-pickup-spots.mjs (25 Nov 2026): choose where the stock pickups (weapon / health / armour crates) stand, so they do NOT stack.
// Bug found by the owner in game: the build moved all stock pickups onto the few yard spots of spawn_area (two per spot, at the far back edge).
// Now: design.pickups = [[x,y]...] for the left half (x<0); the build mirrors them when the terrain is mirrored.
// Rules: golden rule (modelProblems: routes, lanes, ramps, flight corridor, Tiberium, pads), at least SPACING m between pickups, at least 14 m from
// any placed model/prop/spawner, left half only, spread by farthest-point sampling so the pickups cover the whole play area.
// Usage: node find-pickup-spots.mjs <design name> [count per half, default 7]   (writes designs/<name>.design.json, keeps a .bak-pickups copy once)
import { readFileSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { loadDesign, modelProblems } from './check-models.mjs';
const name = process.argv[2], N = +(process.argv[3] || 7), SPACING = 26;
if (!name) { console.error('usage: node find-pickup-spots.mjs <design> [count]'); process.exit(1); }
const d = loadDesign(name), file = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json';
const ext = d.extent || { x: 330, y: 160 }, X = Math.min(118, ext.x * 0.36), Y = Math.min(118, ext.y * 0.74);
const near = []; for (const m of d.models || []) near.push(m.at); for (const p of d.props || []) near.push(p.at); for (const s of d.spawners || []) near.push(s.at); for (const k of Object.values(d.pads || {})) near.push(k);
if (d.spawn_gdi) near.push(d.spawn_gdi); if (d.spawn_nod) near.push([-d.spawn_nod[0], d.spawn_nod[1]]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cands = []; for (let x = -X; x <= -14; x += 6) for (let y = -Y; y <= Y; y += 6) { const c = [x, y];
  if (near.some((n) => n && dist(n, c) < 14)) continue; if (modelProblems(d, [{ model: 'VDX_NOD_BUGGY', at: c }]).length) continue; cands.push(c); }
const chosen = []; let seed = cands.slice().sort((a, b) => dist(a, [-60, 0]) - dist(b, [-60, 0]))[0]; if (seed) chosen.push(seed);
while (chosen.length < N) { let best = null, bd = -1; for (const c of cands) { const m = Math.min(...chosen.map((q) => dist(q, c))); if (m > bd) { bd = m; best = c; } } if (!best || bd < SPACING) break; chosen.push(best); }
console.log(`${name}: ${cands.length} legal candidates, ${chosen.length} pickup spots (min spacing ${chosen.length > 1 ? Math.min(...chosen.flatMap((a, i) => chosen.slice(i + 1).map((b) => dist(a, b)))).toFixed(0) : 'n/a'} m): ${JSON.stringify(chosen)}`);
if (existsSync(file + '.bak-pickups') === false) copyFileSync(file, file + '.bak-pickups');
const raw = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); raw.pickups = chosen; writeFileSync(file, JSON.stringify(raw, null, 1));
