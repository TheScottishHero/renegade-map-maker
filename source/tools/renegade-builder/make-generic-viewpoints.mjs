import { KIT_ROOT } from './kit-root.mjs';
// make-generic-viewpoints.mjs (25 Nov 2026): outdoor viewpoint maps for ANY theme design (the whole-map spawn is inside the base buildings: dark interiors, wall at the first step).
// Writes designs/<name>-vp-yard (in front of the base, between refinery and tower), -vp-mid (middle of the field), -vp-tib (edge of the Tiberium field).
// GDI x<0, Nod mirrored. Usage: node make-generic-viewpoints.mjs <design name> [more names...]
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const dir = (KIT_ROOT + '/tools/renegade-builder/designs/');
for (const name of process.argv.slice(2)) { const d = JSON.parse(readFileSync(dir + name + '.design.json', 'utf8').replace(/^\uFEFF/, '')); const tib = d.tiberium || [0, -72, 0];
  const V = { 'vp-yard': { gdi: [-155, 5], look: 'base yard: buildings, doors, ground blend, ramps meeting the ground' }, 'vp-mid': { gdi: [-45, 0], look: 'middle of the field: cliffs, cover, blends, tunnel mouths on the map' }, 'vp-tib': { gdi: [tib[0] - 30, tib[1]], look: 'Tiberium field edge: green ground, harvester route, crystals' } };
  for (const [id, v] of Object.entries(V)) { const o = JSON.parse(JSON.stringify(d)); delete o.spawn_inside; o.spawn_gdi = v.gdi; o.spawn_nod = [-v.gdi[0], v.gdi[1]]; o.name = `${d.name || name} ${id}`; o.note = `generic viewpoint ${id}: ${v.look}`; writeFileSync(dir + `${name}-${id}.design.json`, JSON.stringify(o, null, 1)); console.log(`${name}-${id}: GDI ${v.gdi} Nod ${o.spawn_nod}`); }
  /* 25 Nov: put each spawn on ground that passes design-check (mid-field spawns landed on steep ground in snow, desert, grass, tank-graveyard) */
  try { const B = (KIT_ROOT + '/tools/renegade-builder/'); const r = spawnSync('C:/Program Files/nodejs/node.exe', [B + 'fix-vp-spawns.mjs', ...Object.keys(V).map((id) => `${name}-${id}`)], { cwd: B, encoding: 'utf8' }); console.log(String(r.stdout).trim()); } catch (e) { console.log('fix-vp-spawns failed: ' + e.message); } }
