import { KIT_ROOT } from './kit-root.mjs';
// make-viewpoint-maps.mjs (25 Nov 2026): viewpoint TEST maps. the owner's idea: no base spawns, the team spawners stand exactly where we need to look.
// Copies a design, removes spawn_inside, sets spawn_gdi / spawn_nod, writes designs/<base>-<vp>.design.json. Build with build-maps.ps1 and use the PLAIN
// C&C_Peniswar.mix (not with-base-spawns): the map then has only the two team spawners (one per team) at the viewpoints; the player picks the team in the lobby.
// Usage: node make-viewpoint-maps.mjs [base design name]    Viewpoints are listed below: edit the table to add a place to look at.
import { readFileSync, writeFileSync } from 'node:fs';
const base = process.argv[2] || 'canyon-melt-v10', dir = (KIT_ROOT + '/tools/renegade-builder/designs/');
// GDI = west side (x<0), Nod = east side (x>0). 'look' says what to check there.
const VPS = {
  'vp-harvest': { gdi: [-100, -60], nod: [18, -72], look: { gdi: 'start of the GDI harvester run (Refinery -> Tiberium): watch the harvester, the road, plants off the road', nod: 'Tiberium field edge: ground colour (green), harvester arrival, cover' } },
  'vp-wreck': { gdi: [-63, -19], nod: [63, -19], look: { gdi: 'burning wreck + fire beside the GDI side lane: collision, light, does it block the lane', nod: 'lamp line east of the Nod base: lamps only here, not blocking the road' } },
  'vp-tunnel': { gdi: [-145, -30], nod: [70, 74], look: { gdi: 'west mouth of the vehicle tunnel: ramp open, walls flush, drive/walk in', nod: 'mouth of the infantry tunnel: ramp open, no gap, walls flush' } },
  'vp-lip': { gdi: [-160, -30], nod: [100, 70], look: { gdi: 'stand 35 m back from the west mouth of the vehicle tunnel: look along the lip, the kerb, the textures around the entrance', nod: 'stand 32 m back from the infantry tunnel mouth: same checks' } },
  'vp-bay': { gdi: [-70, 118], nod: [70, 118], gz: -8.5, nz: -8.5, look: { gdi: 'INSIDE the infantry tunnel (floor -8.5 m): crouch cover blocks every 16 m, roof, walls, floor', nod: 'inside the mirrored infantry tunnel: same checks' } },
  'vp-plant': { gdi: [-175, 52], nod: [175, 54], look: { gdi: 'GDI Power Plant doors at (-188.8, 49.1) and (-211.2, 41.2): door panels present, door opens, floor inside', nod: 'Nod Power Plant doors at (188.7, 50.9) and (211.2, 58.8): same checks' } },
  'vp-obelisk': { gdi: [-105, 10], nod: [105, 10], look: { gdi: 'GDI advanced guard tower area (is a tower there? needs the choice)', nod: 'in front of the Nod Obelisk: is the turret above the ground' } },
};
const d = JSON.parse(readFileSync(dir + base + '.design.json', 'utf8').replace(/^\uFEFF/, ''));
for (const [id, v] of Object.entries(VPS)) {
  const o = JSON.parse(JSON.stringify(d)); delete o.spawn_inside; o.spawn_gdi = v.gdi; o.spawn_nod = v.nod; if (v.gz !== undefined) o.spawn_gdi_z = v.gz; if (v.nz !== undefined) o.spawn_nod_z = v.nz; o.name = `${d.name || base} ${id}`; o.note = `viewpoint test map ${id}: GDI spawn ${v.gdi} (${v.look.gdi}); Nod spawn ${v.nod} (${v.look.nod})`;
  writeFileSync(dir + `${base}-${id}.design.json`, JSON.stringify(o, null, 1)); console.log(`${base}-${id}: GDI ${v.gdi} | Nod ${v.nod}`);
}
