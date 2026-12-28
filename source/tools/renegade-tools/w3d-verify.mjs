// w3d-verify.mjs - structural checks on a W3D file (stock or ours).
// Checks per mesh: header counts vs array sizes, triangle indices in range, AABTree covers every triangle once,
// and every AABTree leaf box contains its triangles. Also reports the root pivot count.
// Usage: node w3d-verify.mjs <file.w3d>
import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: node w3d-verify.mjs <file.w3d>'); process.exit(1); }
const buf = readFileSync(file);
const problems = [];
let meshes = 0, aabMeshes = 0, pivots = 0;

function kids(p, end) {
  const out = [];
  while (p + 8 <= end) {
    const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff;
    out.push({ t, p, size, isC: (raw & 0x80000000) !== 0 });
    p += 8 + size;
  }
  return out;
}
function findAll(p, end, type, acc = []) {
  for (const k of kids(p, end)) {
    if (k.t === type) acc.push(k);
    if (k.isC || [0x24, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48, 0x90].includes(k.t)) findAll(k.p + 8, k.p + 8 + k.size, type, acc);
  }
  return acc;
}

for (const k of kids(0, buf.length)) {
  if (k.t === 0x100) {
    const pv = findAll(k.p + 8, k.p + 8 + k.size, 0x102);
    pivots += pv.reduce((s, c) => s + c.size / 60, 0);
  }
  if (k.t !== 0x0) continue;
  meshes++;
  const body = k.p + 8, end = k.p + 8 + k.size;
  const hdr = findAll(body, end, 0x1f)[0];
  const verts = findAll(body, end, 0x02)[0], tris = findAll(body, end, 0x20)[0];
  if (!hdr || !verts || !tris) { problems.push(`mesh @${k.p}: missing header/verts/tris`); continue; }
  const name = buf.toString('latin1', hdr.p + 16, hdr.p + 32).split('\0')[0];
  const nTris = buf.readUInt32LE(hdr.p + 8 + 40), nVerts = buf.readUInt32LE(hdr.p + 8 + 44);
  const nv = verts.size / 12, nt = tris.size / 32;
  if (nv !== nVerts) problems.push(`${name}: header NumVertices ${nVerts} != array ${nv}`);
  if (nt !== nTris) problems.push(`${name}: header NumTris ${nTris} != array ${nt}`);
  for (let i = 0; i < nt; i++) for (let j = 0; j < 3; j++) {
    const v = buf.readUInt32LE(tris.p + 8 + i * 32 + j * 4);
    if (v >= nv) { problems.push(`${name}: tri ${i} index ${v} out of range`); break; }
  }
  const aab = findAll(body, end, 0x90)[0];
  if (!aab) continue;
  aabMeshes++;
  const ah = findAll(aab.p + 8, aab.p + 8 + aab.size, 0x91)[0];
  const polys = findAll(aab.p + 8, aab.p + 8 + aab.size, 0x92)[0];
  const nodes = findAll(aab.p + 8, aab.p + 8 + aab.size, 0x93)[0];
  if (!ah || !polys || !nodes) { problems.push(`${name}: AABTree incomplete`); continue; }
  const nodeCount = buf.readUInt32LE(ah.p + 8), polyCount = buf.readUInt32LE(ah.p + 12);
  if (polyCount !== nt) problems.push(`${name}: AABTree PolyCount ${polyCount} != tris ${nt}`);
  const seen = new Uint8Array(nt);
  const polyAt = (i) => buf.readUInt32LE(polys.p + 8 + i * 4);
  const nodeAt = (i) => nodes.p + 8 + i * 32;
  const f32 = (o) => buf.readFloatLE(o);
  const triPoints = (t) => [0, 1, 2].map((j) => buf.readUInt32LE(tris.p + 8 + t * 32 + j * 4)).map((v) => [0, 1, 2].map((c) => buf.readFloatLE(verts.p + 8 + v * 12 + c * 4)));
  let bad = 0;
  (function visit(i, depth) {
    if (depth > 64 || i >= nodeCount) { problems.push(`${name}: AABTree node ${i} out of range`); return; }
    const o = nodeAt(i);
    const mn = [f32(o), f32(o + 4), f32(o + 8)], mx = [f32(o + 12), f32(o + 16), f32(o + 20)];
    const a = buf.readUInt32LE(o + 24), b = buf.readUInt32LE(o + 28);
    if (a & 0x80000000) {
      const start = (a & 0x7fffffff) >>> 0;
      for (let k = 0; k < b; k++) {
        const t = polyAt(start + k);
        if (t >= nt) { problems.push(`${name}: leaf poly ${t} out of range`); continue; }
        seen[t]++;
        for (const pt of triPoints(t)) for (let c = 0; c < 3; c++) {
          if (pt[c] < mn[c] - 1e-3 || pt[c] > mx[c] + 1e-3) { bad++; break; }
        }
      }
    } else { visit(a, depth + 1); visit(b, depth + 1); }
  })(0, 0);
  const missing = seen.reduce((s, v) => s + (v === 0 ? 1 : 0), 0), dup = seen.reduce((s, v) => s + (v > 1 ? 1 : 0), 0);
  if (missing || dup) problems.push(`${name}: AABTree coverage: ${missing} triangles missing, ${dup} duplicated`);
  if (bad) problems.push(`${name}: ${bad} triangle vertices outside their leaf box`);
}

console.log(`${file}`);
console.log(`meshes=${meshes} with AABTree=${aabMeshes} pivots=${pivots}`);
console.log(problems.length ? `PROBLEMS (${problems.length}):\n  ${problems.slice(0, 20).join('\n  ')}` : 'OK: no structural problems found');
