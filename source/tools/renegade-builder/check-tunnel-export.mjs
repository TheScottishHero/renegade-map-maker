// Compare all exported tunnel faces with the current design, including split lids.
import { loadDesign } from './check-models.mjs';
import { loadGround } from './ground-height.mjs';
import { readMix } from './mix-lib.mjs';
import { terrainMeshes } from './terrain-field.mjs';
import { tunnelList } from './tunnel-free.mjs';

const [name, file] = process.argv.slice(2);
if (!name || !file) throw new Error('Expected <design-name> <map.mix>');
const model = readMix(file).entries.find(entry => /^c&c_.*\.w3d$/i.test(entry.name));
if (!model) throw new Error('Generated terrain is missing');
const tunnelMesh = mesh => /^PW_TUN/i.test(mesh);
const design = loadDesign(name);
const planned = terrainMeshes(design).filter(mesh => tunnelMesh(mesh.name));
if (!planned.length) throw new Error('Design generated no tunnel faces');
const barrierGrade = new Map(tunnelList(design).filter(tunnel => tunnel.portal_barrier)
  .map(tunnel => [`PW_TUN${tunnel.i}_RAIL`, Math.fround(tunnel.fz + 0.03)]));
const barrierEdges = new Map();

// W3D stores float32 coordinates. Cyclic vertex permutations retain winding.
function faceKey(points) {
  const [a, b, c] = points.map(point => point.map(Math.fround).join(','));
  return [`${a}|${b}|${c}`, `${b}|${c}|${a}`, `${c}|${a}|${b}`].sort()[0];
}
const remaining = new Map();
let faces = 0;
for (const mesh of planned) {
  const counts = new Map();
  remaining.set(mesh.name.toUpperCase(), counts);
  for (const indices of mesh.tris) {
    const key = faceKey(indices.map(index => mesh.verts[index]));
    counts.set(key, (counts.get(key) ?? 0) + 1);
    faces++;
  }
}
let unexpected = 0;
const examples = [];
function example(kind, mesh, face) {
  if (examples.length < 8) examples.push({ kind, mesh, vertices: face });
}
loadGround(Buffer.from(model.data), {
  meshFilter: tunnelMesh,
  onTriangle(mesh, points) {
    mesh = mesh.toUpperCase();
    const grade = barrierGrade.get(mesh);
    if (grade !== undefined) {
      for (let i = 0; i < 3; i++) {
        const a = points[i], b = points[(i + 1) % 3];
        if (Math.max(a[2], b[2]) <= grade) continue;
        const edge = [a.join(','), b.join(',')].sort().join('|');
        const key = `${mesh}:${edge}`;
        barrierEdges.set(key, (barrierEdges.get(key) ?? 0) + 1);
      }
    }
    const counts = remaining.get(mesh);
    const key = faceKey(points);
    const count = counts?.get(key) ?? 0;
    if (!count) {
      unexpected++;
      example('unexpected', mesh, key);
    } else if (count === 1) {
      counts.delete(key);
    } else {
      counts.set(key, count - 1);
    }
  },
});
let missing = 0;
for (const [mesh, counts] of remaining) {
  for (const [key, count] of counts) {
    missing += count;
    example('missing', mesh, key);
  }
}
let invalidBarrierEdges = 0;
for (const [edge, uses] of barrierEdges) {
  if (uses === 2) continue;
  invalidBarrierEdges++;
  example(uses === 1 ? 'open barrier edge' : 'overlapping barrier edge', ...edge.split(':'));
}
console.log(JSON.stringify({
  meshes: planned.length, faces, missing, unexpected, barrierEdges: barrierEdges.size, invalidBarrierEdges, examples,
}));
if (missing || unexpected || invalidBarrierEdges) process.exitCode = 2;
