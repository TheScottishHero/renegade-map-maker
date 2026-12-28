// check-map-essentials.mjs: the trial checklist. Every structure needs a spawn within 30 m, both bases need the
// defences (AGT, Obelisk, towers), and no prop may float. Usage: node check-map-essentials.mjs <design.json> <spawns.json>
import { readFileSync } from 'node:fs';
const [designPath, spawnsPath] = process.argv.slice(2);
if (!designPath || !spawnsPath) { console.log('usage: node check-map-essentials.mjs <design.json> <spawns.json>'); process.exit(2); }
const d = JSON.parse(readFileSync(designPath, 'utf8'));
const spawns = JSON.parse(readFileSync(spawnsPath, 'utf8'));
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const REACH = 30;
const GDI = ['GDI_Refinery', 'GDI_Power_Plant', 'GDI_Barracks', 'GDI_War_Factory', 'GDI_Advanced_Guard_Tower'];
const NOD = ['Nod_Refinery', 'Nod_Power_Plant', 'Hand_of_Nod', 'Nod_Airstrip', 'Nod_Obelisk'];
const fails = [];
for (const name of [...GDI, ...NOD]) {
  const p = d.pads[name];
  if (!p) { fails.push(`${name}: no pad in design`); continue; }
  const n = spawns.filter((s) => dist(s.pos, p) <= REACH).length;
  if (n === 0) fails.push(`${name}: no spawn within ${REACH} m`);
}
for (const [side, must] of [['GDI', 'GDI_Advanced_Guard_Tower'], ['Nod', 'Nod_Obelisk']]) {
  if (!d.pads[must]) fails.push(`${side}: defence pad ${must} missing`);
}
const sides = { GDI: spawns.filter((s) => s.pos[0] < 0).length, Nod: spawns.filter((s) => s.pos[0] > 0).length };
if (Math.abs(sides.GDI - sides.Nod) > 0.5 * Math.max(sides.GDI, sides.Nod)) fails.push(`spawn counts uneven: GDI ${sides.GDI}, Nod ${sides.Nod}`);
fails.push('floating props: not checked by this tool (needs the terrain height check)');
console.log(JSON.stringify({ spawns: spawns.length, sides, failures: fails }, null, 1));
process.exitCode = fails.filter((f) => !f.startsWith('floating')).length ? 1 : 0;
