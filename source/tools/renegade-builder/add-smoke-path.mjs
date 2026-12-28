import { KIT_ROOT } from './kit-root.mjs';
// add-smoke-path.mjs (27 Nov 2026, the owner: a smoke-filled path through the map like a cavern, to hide things from sight): lays smoke / mist emitters along a lane so it reads as a smoke-filled gully.
// Usage: node add-smoke-path.mjs <design name> [--path N] [--gap 9] [--max 16] [--kinds e_19_smoke3,e_dsp_smokebig,e_greydust] [--out <new design name>]
// --path N: index of the walkable path in terrain.open that has the path points (default: the widest path with 10+ points, else the last path). Emitters go every <gap> m along the path, alternating 2.5 m left/right, GDI half only (x < 0) with the Nod mirror, never inside 6 m of a building pad
// or on a steep spot (ground spread over 1.5 m), max <max> per half. Fields: models[] entries { model, at, smoke_path: true } (removed and re-made when run again). Writes <out> (default: same design) with a backup .bak-smokepath.
// Note: emitters are visual. For a REAL visibility cut inside the path add the JFW_Fog_Zone idea (see bible/core/MAP-TEXTURE-GUIDELINES.md, smoke paths).
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs'; import { heightAt } from './terrain-field.mjs'; import { loadDesign } from './check-models.mjs';
const a = process.argv.slice(2), name = a[0]; const opt = (k, v) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : v; };
const gap = +opt('gap', 9), max = +opt('max', 16), kinds = opt('kinds', 'e_19_smoke3,e_dsp_smokebig,e_greydust').split(','), out = opt('out', name);
const d = loadDesign(name), file = (KIT_ROOT + '/tools/renegade-builder/designs/'); const paths = (d.terrain.open || []).filter((o) => o.path); let pi = +opt('path', -1);
if (pi < 0) { pi = paths.reduce((b, p, i) => (p.path.length >= 10 && p.path.length >= (paths[b]?.path.length || 0) ? i : b), paths.length - 1); }
const P = paths[pi].path, spread = (x, y) => { const hs = [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].map(([p, q]) => heightAt(d, x + p, y + q)); return Math.max(...hs) - Math.min(...hs); };
const models = (d.models || []).filter((m) => !m.smoke_path), add = []; let k = 0, side = 1;
for (let i = 0; i + 1 < P.length && add.length < max; i++) { const A = P[i], B = P[i + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (!L) continue; const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L;
  for (let s = 4; s < L && add.length < max; s += gap) { const x = Math.round((A[0] + ux * s - uy * 2.5 * side) * 2) / 2, y = Math.round((A[1] + uy * s + ux * 2.5 * side) * 2) / 2; side = -side; if (x > -8 || spread(x, y) > 1.5) continue;
    if (add.some((m) => Math.hypot(m.at[0] - x, m.at[1] - y) < gap * 0.7)) continue; add.push({ model: kinds[k++ % kinds.length], at: [x, y], smoke_path: true }); } }
const twins = add.map((m) => ({ ...m, at: [-m.at[0], m.at[1]] })); d.models = [...models, ...add, ...twins];
if (existsSync(file + out + '.design.json') && out === name && !existsSync(file + name + '.design.json.bak-smokepath')) copyFileSync(file + name + '.design.json', file + name + '.design.json.bak-smokepath');
const raw = JSON.parse(readFileSync(file + name + '.design.json', 'utf8').replace(/^\uFEFF/, '')); raw.models = d.models; raw.name = out; writeFileSync(file + out + '.design.json', JSON.stringify(raw, null, 2)); console.log(`${out}: ${add.length} emitters per side along path #${pi} (${P.length} points), kinds ${kinds.join(',')}`);
