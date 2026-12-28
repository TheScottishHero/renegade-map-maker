// Usage: node check-tunnel-surface-overlap.mjs <map.mix> [--strict]
import { readMix } from './mix-lib.mjs';
import { loadGround } from './ground-height.mjs';
import { projectedOverlapArea } from './check-tunnel-floor-volume.mjs';

const [file, mode] = process.argv.slice(2);
if (!file || (mode && mode !== '--strict')) throw new Error('Expected <map.mix> [--strict]');
const model = readMix(file).entries.find(item => /^c&c_.*\.w3d$/i.test(item.name));
if (!model) throw new Error('Generated terrain is missing');

const surfaces = new Map();
loadGround(Buffer.from(model.data), {
  meshFilter: name => /^PW_TUN\d+_(FLR|ROF|LID[AB]?|SOF)$/i.test(name),
  onTriangle(name, points) {
    // The two mouth meshes are one logical lid surface.
    const surface = name.toUpperCase().replace(/_LID[AB]$/, '_LID');
    if (!surfaces.has(surface)) surfaces.set(surface, []);
    const min = [0, 1].map(axis => Math.min(...points.map(p => p[axis])));
    const max = [0, 1].map(axis => Math.max(...points.map(p => p[axis])));
    surfaces.get(surface).push({ points, min, max });
  },
});
if (!surfaces.size) throw new Error('Generated tunnel surfaces are missing');

const results = [];
for (const [mesh, triangles] of surfaces) {
  let pairs = 0, maxArea = 0, example = null;
  for (let i = 0; i < triangles.length; i++) {
    const a = triangles[i];
    for (let j = i + 1; j < triangles.length; j++) {
      const b = triangles[j];
      if (a.max[0] <= b.min[0] || b.max[0] <= a.min[0] || a.max[1] <= b.min[1] || b.max[1] <= a.min[1]) continue;
      const area = projectedOverlapArea(a.points, b.points);
      if (area <= 0.00001) continue;
      pairs++;
      if (area > maxArea) {
        maxArea = area;
        example = [a.points, b.points];
      }
    }
  }
  results.push({ mesh, triangles: triangles.length, pairs, maxArea, example });
}
console.log(JSON.stringify({ file, results }, null, 2));
if (mode === '--strict' && results.some(result => result.pairs)) process.exitCode = 2;
