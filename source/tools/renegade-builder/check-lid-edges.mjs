// check-lid-edges.mjs (2 Dec 2026, the owner: tunnel mouths must be flush, no gaps): measures, on the BUILT map mesh (what the game draws),
// how far the ground is from the outer edges of the tunnel lids (the ground-level slabs beside the ramps and past the portals).
// The older checks compare lids with the exact height field (find-flush) or texture weights (find-texture-seams), so they missed the
// gaps seen in game. Here: every open edge of every LID mesh, away from the trench walls, is sampled every 0.5 m and the ground triangle
// height straight above/below is compared with the edge height. gap > 0 = ground sticks up past the lid edge, gap < 0 = a hole under the edge.
// Usage: node check-lid-edges.mjs <design name> <map.mix> [limit m, default 0.1]
import { loadDesign } from './check-models.mjs';
import { tunnelList } from './tunnel-free.mjs';
import { listMeshes } from './w3d-move.mjs';
import { readMix } from './mix-lib.mjs';

const [name, mixPath, limArg] = process.argv.slice(2);
const LIMIT = Number(limArg ?? 0.1);
const d = loadDesign(name), G = tunnelList(d);
const m = readMix(mixPath);
const buf = Buffer.from(m.entries.find((x) => /\.w3d$/i.test(x.name) && !/s_a_human/i.test(x.name)).data);
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };

const meshes = [];
for (const me of listMeshes(buf)) {
  let V = null, T = null;
  (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 2) V = k; if (k.t === 0x20) T = k; if (k.c && k.t !== 0x1f) w(k.ds, k.de); } })(me.ds, me.de);
  if (!V || !T) continue;
  const vs = (i) => [buf.readFloatLE(V.ds + i * 12), buf.readFloatLE(V.ds + i * 12 + 4), buf.readFloatLE(V.ds + i * 12 + 8)];
  const tris = []; for (let t = 0; t < (T.de - T.ds) / 32; t++) { const p = T.ds + t * 32; tris.push([buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)]); }
  const nv = (V.de - V.ds) / 12, verts = []; for (let i = 0; i < nv; i++) verts.push(vs(i));
  meshes.push({ name: me.name, verts, tris });
}
const isGround = (n) => /(^|\.)PW_T\d/i.test(n);
const isLid = (n) => /LID/i.test(n);

// ground triangles in 8 m buckets for fast vertical lookups
const B = 8, buckets = new Map(), key = (i, j) => i * 100000 + j;
for (const me of meshes.filter((x) => isGround(x.name))) for (const t of me.tris) {
  const [a, b, c] = t.map((i) => me.verts[i]);
  const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / B), x1 = Math.floor(Math.max(a[0], b[0], c[0]) / B), y0 = Math.floor(Math.min(a[1], b[1], c[1]) / B), y1 = Math.floor(Math.max(a[1], b[1], c[1]) / B);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = key(i, j); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push([a, b, c]); }
}
const lidB = new Map();
for (const me of meshes.filter((x) => isLid(x.name))) for (const t of me.tris) {
  const [a, b, c] = t.map((i) => me.verts[i]);
  const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / B), x1 = Math.floor(Math.max(a[0], b[0], c[0]) / B), y0 = Math.floor(Math.min(a[1], b[1], c[1]) / B), y1 = Math.floor(Math.max(a[1], b[1], c[1]) / B);
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = key(i, j); if (!lidB.has(k)) lidB.set(k, []); lidB.get(k).push([a, b, c]); }
}
function inside2(x, y, [a, b, c]) { const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(det) < 1e-9) return false;
  const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det; return l1 >= -1e-6 && l2 >= -1e-6 && 1 - l1 - l2 >= -1e-6; }
const underLid = (x, y) => (lidB.get(key(Math.floor(x / B), Math.floor(y / B))) || []).some((t) => inside2(x, y, t));
function groundAt(x, y) {   // highest ground triangle at (x, y), or null
  let best = null;
  for (const [a, b, c] of buckets.get(key(Math.floor(x / B), Math.floor(y / B))) || []) {
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(det) < 1e-9) continue;
    const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det, l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const z = l1 * a[2] + l2 * b[2] + l3 * c[2]; if (best === null || z > best) best = z;
  }
  return best;
}
function nearestTunnel(x, y) { let best = null; for (const g of G) { const q = g.proj(x, y); if (!best || q.dist < best.q.dist) best = { g, q }; } return best; }

// skirt bottoms (1.2 m under the lid top) in 2D: a lid top edge with a skirt hanging from it cannot show a hole
const skirtSegs = []; for (const me of meshes.filter((x) => isLid(x.name))) for (const t of me.tris) for (let k = 0; k < 3; k++) { const a = me.verts[t[k]], b = me.verts[t[(k + 1) % 3]]; if (a[2] < 0.03 - 1.1 && b[2] < 0.03 - 1.1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.01) skirtSegs.push([a, b]); }
const segD = (x, y, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
const hasSkirt = (x, y) => skirtSegs.some((sg) => segD(x, y, sg) < 0.05);
let n = 0, over = 0, open = 0, worst = { gap: 0 }; const places = new Map();
for (const me of meshes.filter((x) => isLid(x.name))) {
  // open edges: used by exactly one triangle (matched by position, the mesh may repeat vertices)
  const pk = (v) => v.map((c) => Math.round(c * 100)).join(','), cnt = new Map();
  const edges = []; for (const t of me.tris) for (let k = 0; k < 3; k++) { const a = me.verts[t[k]], b = me.verts[t[(k + 1) % 3]], ek = [pk(a), pk(b)].sort().join('|'); cnt.set(ek, (cnt.get(ek) || 0) + 1); edges.push({ a, b, ek }); }
  for (const { a, b, ek } of edges) {
    if (cnt.get(ek) !== 1) continue;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.max(1, Math.ceil(L / 0.5));
    for (let i = 0; i <= steps; i++) {
      const f = i / steps, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + (b[2] - a[2]) * f;
      const nt = nearestTunnel(x, y); if (nt && nt.q.inside && nt.q.dist < nt.g.W / 2 + 1) continue;   // the edge on the trench wall line drops into the cut: not a ground seam
      // sample 0.3 m to each side of the edge, across it; use the side that is NOT under a lid (the ground the edge meets)
      const ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey) || 1, px = -ey / el * 0.3, py = ex / el * 0.3;
      const sides = [[x + px, y + py], [x - px, y - py]].filter(([sx, sy]) => !underLid(sx, sy));
      if (sides.length !== 1) continue;   // both sides open (a free edge over the trench) or both covered (lids meeting): not a ground seam
      const gz = groundAt(sides[0][0], sides[0][1]); if (gz === null) { open++; continue; }
      // a skirt bottom (1.2 m below the lid top, tunnel-free.mjs): only a hole below it, or ground above the lid top, is a gap
      const lidTop = (nt ? nt.g.fz : 0) + 0.03, skirtBottom = Math.abs(z - (lidTop - 1.2)) < 0.02;
      let gap = skirtBottom ? (gz < z ? gz - z : Math.max(0, gz - lidTop)) : gz - z; /* 2 Dec s9: a skirt hides a hole but the STEP still shows (the owner photo), so top edges are measured as they are */ n++;
      const below = groundAt(x, y);
      if (skirtBottom ? below === null || below < z - 0.02 : (below === null || below < z - 0.02) && !hasSkirt(x, y)) open++;
      if (Math.abs(gap) > LIMIT) { over++; const pkey = `${Math.round(x / 8) * 8},${Math.round(y / 8) * 8}`; const p = places.get(pkey); if (!p || Math.abs(gap) > Math.abs(p.gap)) places.set(pkey, { x: +x.toFixed(1), y: +y.toFixed(1), gap: +gap.toFixed(2), mesh: me.name }); }
      if (Math.abs(gap) > Math.abs(worst.gap)) worst = { gap: +gap.toFixed(2), x: +x.toFixed(1), y: +y.toFixed(1), mesh: me.name };
    }
  }
}
console.log(`${name}: ${n} lid-edge samples, ${over} off by more than ${LIMIT} m in ${places.size} places; worst ${worst.gap} m at (${worst.x}, ${worst.y}) ${worst.mesh || ''}`);
console.log(`lid-edge unsupported samples: ${open}`);
for (const p of [...places.values()].sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap)).slice(0, 8)) console.log(`   at (${p.x}, ${p.y}) ${p.gap > 0 ? 'ground above the lid edge' : 'hole under the lid edge'} ${p.gap} m  ${p.mesh}`);
process.exitCode = over || open ? 1 : 0;
