// verify-map.mjs - check a build spec before building. Exits 1 if any check fails.
// Usage: node verify-map.mjs <spec.json> [ground-ref.json]
// ground-ref.json (optional, from the Level Editor or a confirmed test):
//   { "points": [ { "x": -88, "y": -120, "z": 0.0 }, ... ], "tolerance": 3 }
// Checks:
//   1. every spawner is inside the terrain extent (-256..256 for our test terrain)
//   2. no two spawners share the same x,y and height (duplicates)
//   3. if ground-ref.json is given: each spawner's z is within tolerance of the ground at its x,y
//      (nearest reference point). Spawners with no reference point nearby are reported, not failed.
import { readFileSync, existsSync } from 'node:fs';

const specPath = process.argv[2];
const groundPath = process.argv[3];
if (!specPath) { console.error('usage: node verify-map.mjs <spec.json> [ground-ref.json]'); process.exit(1); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const ground = groundPath && existsSync(groundPath) ? JSON.parse(readFileSync(groundPath, 'utf8')) : null;

const failures = [], notes = [];
const spawners = Array.isArray(spec.spawners) ? spec.spawners : [];

for (const s of spawners) {
  if (Math.abs(s.x) > 256 || Math.abs(s.y) > 256) failures.push(`node ${s.node}: outside terrain (${s.x}, ${s.y})`);
}

const seen = new Map();
for (const s of spawners) {
  const k = `${s.x},${s.y},${s.z}`;
  if (seen.has(k)) failures.push(`node ${s.node}: same spot and height as node ${seen.get(k)}`);
  else seen.set(k, s.node);
}

if (ground && ground.points && ground.points.length) {
  const tol = ground.tolerance ?? 3;
  for (const s of spawners) {
    let best = null, bd = Infinity;
    for (const p of ground.points) {
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd) { bd = d; best = p; }
    }
    if (!best || bd > 16) { notes.push(`node ${s.node}: no ground reference within 16 units, height not checked`); continue; }
    if (Math.abs(s.z - best.z) > tol) failures.push(`node ${s.node}: z ${s.z} is ${(s.z - best.z).toFixed(1)} from ground ${best.z} (tolerance ${tol})`);
  }
} else {
  notes.push('no ground reference: heights are not checked yet');
}

const report = { spec: specPath, spawners: spawners.length, failures, notes, ok: failures.length === 0 };
console.log(JSON.stringify(report, null, 1));
process.exit(report.ok ? 0 : 1);
