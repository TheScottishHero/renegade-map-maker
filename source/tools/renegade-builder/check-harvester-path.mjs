// check-harvester-path.mjs (3 Dec 2026, kit 0.2.0, Claude): does every long vehicle waypath in a build stay on open ground?
// Reads <build out>/routes.json (written by peniswar-build) and the map terrain (PW ground meshes: ground, rocks, mounds).
// Fails a spot where the ground within 5 m of the path rises more than 1.5 m above the path (cliff, rock or mound in the way).
// Usage: node check-harvester-path.mjs <build-out-dir>    prints one line per route and "BLOCKED ROUTES n"
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { loadGround } from './ground-height.mjs';
import { vehicleGroundClearance } from './harvester-path.mjs';
const out = process.argv[2];
if (!out) { console.error('usage: node check-harvester-path.mjs <build-out-dir>'); process.exit(8); }
let files;
try { if (!statSync(out).isDirectory()) throw new Error('argument must be a build output folder'); files = readdirSync(out); }
catch (e) { console.error(`harvester path check: ${e.message}`); process.exit(8); }
const w3d = files.find((f) => /^c&c_.*\.w3d$/i.test(f)) || files.find((f) => /^(?:terrain-oriented|terrain)\.w3d$/i.test(f));
if (!files.includes('routes.json')) { console.error(`harvester path check: ${out} has no routes.json (the build did not produce route evidence)`); process.exit(8); }
if (!w3d) { console.error(`harvester path check: ${out} has no C&C_*.w3d terrain file`); process.exit(8); }
const g = loadGround(join(out, w3d), { groups: ['PW'] });
let n = 0;
for (const r of JSON.parse(readFileSync(join(out, 'routes.json'), 'utf8')).filter((r) => r.points.length > 5 || /Tiberium/.test(r.label))) {
  const clearance = vehicleGroundClearance(r.points, (x, y) => g.height(x, y, 'top'));
  let { first } = clearance;
  const { worst } = clearance;
  if (first) n++;
  console.log(`${first ? 'BLOCKED' : 'ok     '} ${r.label.split(' (')[0]}: ${first ? `first at ${first}, worst rise ${worst.toFixed(1)} m` : 'clear ground'}`);
}
console.log(`BLOCKED ROUTES ${n}`);
