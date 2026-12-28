import { KIT_ROOT } from './kit-root.mjs';
// map-inspect.mjs - plain-text breakdown of a stock map: spawners, buildings, power-ups and the ground under each spawner.
// No GUI. Reads the catalogs in game-data\catalog and the terrain W3D you give it.
// Usage: node map-inspect.mjs <LEVEL> <terrain.w3d> [--json out.json]
//   LEVEL is the catalog name, e.g. C&C_UNDER
import { readFileSync, writeFileSync } from 'node:fs';
import { loadGround } from './ground-height.mjs';

const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const [level, terrainFile, flag, outFile] = process.argv.slice(2);
if (!level || !terrainFile) { console.error('usage: node map-inspect.mjs <LEVEL> <terrain.w3d> [--json out.json]'); process.exit(1); }

const rows = (file) => readFileSync(CAT + file, 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
const sp = rows('lvl-spawner-placements.csv').filter((r) => r[0] === level);
const bl = rows('lvl-building-placements.csv').filter((r) => r[0] === level);
const pu = rows('lvl-powerup-placements.csv').filter((r) => r[0] === level);
const g = loadGround(terrainFile);

const spawners = sp.map((r) => {
  const x = +r[6], y = +r[7], z = +r[8];
  const surf = g.surfaces(x, y).map((v) => +v.toFixed(2));
  const onGround = surf.length ? surf.reduce((a, v) => (Math.abs(v - z) < Math.abs(a - z) ? v : a)) : null;
  return { node: +r[2], name: r[4], team: /GDI/.test(r[4]) ? 'GDI' : /Nod/.test(r[4]) ? 'Nod' : 'other', x, y, z,
    ground_layers: surf, nearest_ground: onGround, gap: onGround === null ? 'NO GROUND' : +(z - onGround).toFixed(2) };
});
const buildings = bl.map((r) => ({ node: +r[2], name: r[4], x: +r[6], y: +r[7], z: +r[8] }));
const powerups = pu.map((r) => ({ node: +r[2], name: r[4], x: +r[6], y: +r[7], z: +r[8] }));

const summary = {
  level, spawners: spawners.length, buildings: buildings.length, powerups: powerups.length,
  spawners_with_no_ground: spawners.filter((s) => s.gap === 'NO GROUND').length,
  spawners_off_ground_by_over_1: spawners.filter((s) => typeof s.gap === 'number' && Math.abs(s.gap) > 1).length,
};
console.log(`== ${level} ==`);
console.log(JSON.stringify(summary, null, 1));
console.log('\n-- buildings --');
for (const b of buildings) console.log(`${b.node}  ${b.name}  (${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)})`);
console.log('\n-- spawners --');
for (const s of spawners) console.log(`${s.node}  ${s.team.padEnd(5)} ${s.name.padEnd(28)} (${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(2)})  ground ${s.nearest_ground ?? '-'}  gap ${s.gap}`);
console.log('\n-- power-ups --');
for (const p of powerups) console.log(`${p.node}  ${p.name}  (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`);
if (flag === '--json' && outFile) { writeFileSync(outFile, JSON.stringify({ summary, buildings, spawners, powerups }, null, 1)); console.log('\nwrote', outFile); }
