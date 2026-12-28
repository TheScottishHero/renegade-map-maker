// find-tunnel-leaks.mjs (25 Nov 2026): are the tunnels watertight? the owner saw gaps in game (photos, orange lines across the floor, wedges at the pit edge).
// From points INSIDE each tunnel, fires rays left, right, down (and up where the tube is roofed) against ALL triangles of the built map (visual + collision).
// A ray that hits nothing near is a leak. Also reports each ray's hit when it is much farther than expected (a wall that is missing for part of its length).
// Usage: node find-tunnel-leaks.mjs <design name> <map.mix> [front] [--strict-decks]
import { loadDesign } from './check-models.mjs';
import { RAMP_DECK_THICKNESS, tunnelList, tunnelMeshes, tunnelRecesses } from './tunnel-free.mjs';
import { loadGround } from './ground-height.mjs';
import { readMix } from './mix-lib.mjs';
const [name, mixPath] = process.argv.slice(2); const d = loadDesign(name), G = tunnelList(d);
const model = readMix(mixPath).entries.find(entry => /^c&c_.*\.w3d$/i.test(entry.name));
if (!model) throw new Error('Generated terrain is missing');
const buf = Buffer.from(model.data);
const tris = []; let i = 0;
while (i + 8 <= buf.length) { const id = buf.readUInt32LE(i); let sz = buf.readUInt32LE(i + 4); const sub = !!(sz & 0x80000000); sz &= 0x7fffffff;
  if (id === 0 && sub) { let j = i + 8, end = i + 8 + sz, V = null, T = null; while (j + 8 <= end) { const cid = buf.readUInt32LE(j), cs = buf.readUInt32LE(j + 4) & 0x7fffffff; if (cid === 2) V = [j + 8, cs / 12]; if (cid === 0x20) T = [j + 8, cs / 32]; j += 8 + cs; }
    if (V && T) for (let t = 0; t < T[1]; t++) { const p = T[0] + t * 32; tris.push([buf.readUInt32LE(p), buf.readUInt32LE(p + 4), buf.readUInt32LE(p + 8)].map((k) => { const q = V[0] + k * 12; return [buf.readFloatLE(q), buf.readFloatLE(q + 4), buf.readFloatLE(q + 8)]; })); } }
  i += 8 + sz; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const FRONT = process.argv.slice(4).includes('front');   // front: simulate a back-face-culling renderer
const rayHit = (o, dir, set, front = FRONT) => { let best = Infinity; for (const [a, b, c] of set) { const e1 = sub(b, a), e2 = sub(c, a), h = cross(dir, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) continue; if (front && dot(cross(e1, e2), dir) >= 0) continue; const f = 1 / det, s = sub(o, a), u = f * dot(s, h); if (u < -1e-6 || u > 1 + 1e-6) continue; const q = cross(s, e1), v = f * dot(dir, q); if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = f * dot(e2, q); if (t > 1e-4 && t < best) best = t; } return best; };
const deckMeshes = new Map();
loadGround(buf, {
  meshFilter: mesh => /^PW_TUN\d+_(LIDA?B?|SOF)$/i.test(mesh),
  onTriangle(mesh, tri) {
    const key = mesh.toUpperCase();
    if (!deckMeshes.has(key)) deckMeshes.set(key, []);
    deckMeshes.get(key).push(tri);
  },
});
const plannedDecks = new Map(tunnelMeshes(d, G, '').filter(mesh => mesh.name.endsWith('_SOF'))
  .map(mesh => [mesh.name, mesh.tris.map(indices => indices.map(index => mesh.verts[index]))]));
// Preserve winding while accepting cyclic permutations and W3D's float32 coordinates.
function faceKey(triangle) {
  const p = triangle.map(point => point.map(Math.fround).join(','));
  return [p.join('|'), [p[1], p[2], p[0]].join('|'), [p[2], p[0], p[1]].join('|')].sort()[0];
}
const tolerance = 0.02;
let deckFailures = 0, shellFailures = 0;
for (const g of G) {
  const xs = g.seg.flatMap((q) => [q.a[0], q.b[0]]), ys = g.seg.flatMap((q) => [q.a[1], q.b[1]]), mg = g.W / 2 + 14;
  const near = tris.filter((t) => t.some((v) => v[0] > Math.min(...xs) - mg && v[0] < Math.max(...xs) + mg && v[1] > Math.min(...ys) - mg && v[1] < Math.max(...ys) + mg));
  const leaks = { side: [], down: [], up: [], deck: [] }; let n = 0, deckRays = 0, alcoveHits = 0, alcoveFloorRays = 0;
  const { alcoves } = tunnelRecesses(g);
  const deckTop = g.fz + 0.03;
  const lid = [...(deckMeshes.get(`PW_TUN${g.i}_LIDA`) ?? []), ...(deckMeshes.get(`PW_TUN${g.i}_LIDB`) ?? []), ...(deckMeshes.get(`PW_TUN${g.i}_LID`) ?? [])];
  const soffit = `PW_TUN${g.i}_SOF`;
  const underside = deckMeshes.get(soffit) ?? [];
  const planned = plannedDecks.get(soffit) ?? [];
  const expectedFaces = new Set(planned.map(faceKey));
  const actualFaces = new Set(underside.map(faceKey));
  const missingFaces = [...expectedFaces].filter(face => !actualFaces.has(face)).length;
  const extraFaces = [...actualFaces].filter(face => !expectedFaces.has(face)).length + underside.length - actualFaces.size;
  for (const a of alcoves) for (let s = a.sA + 0.10; s < a.sB; s += 0.25) {
    const { p, u } = g.at(s);
    for (const delta of [-0.02, 0.02]) {
      const off = a.sgn * (g.W / 2 + delta);
      const hit = rayHit([p[0] - u[1] * off, p[1] + u[0] * off, g.D + 0.20], [0, 0, -1], near);
      alcoveFloorRays++;
      if (Math.abs(hit - 0.18) > tolerance) leaks.down.push({ s, off, hit: Number.isFinite(hit) ? hit : 'none' });
    }
  }
  for (let s = 0.5; s < g.L - 0.5; s += 0.5) { const { p, u } = g.at(s), corner = g.seg.some((q) => q.s0 > 0 && Math.abs(q.s0 - s) < g.W / 2 + 0.6), nrm = [-u[1], u[0], 0], zf = g.prof(s), covered = s >= g.R && s <= g.L - g.R;
    for (const fz of [0.4, 1.4, 2.4]) { const o = [p[0], p[1], zf + fz]; if (fz > g.H - 0.3 && covered) continue; if (corner || o[2] > g.fz - 0.1) continue;   // skip corner samples (the ray would run down the next segment) and rays above the ground line (walls end at ground)
      for (const sg of [1, -1]) {
        const hit = rayHit(o, [nrm[0] * sg, nrm[1] * sg, 0], near); n++;
        if (hit < g.W / 2 + 0.6) continue;
        const alcove = alcoves.find(a => a.sgn === sg && s >= a.sA - tolerance && s <= a.sB + tolerance && fz <= a.h + tolerance);
        if (alcove && Math.abs(hit - (g.W / 2 + alcove.dep)) <= tolerance) { alcoveHits++; continue; }
        leaks.side.push({ s: +s.toFixed(1), z: +(zf + fz).toFixed(1), side: sg, hit: hit === Infinity ? 'none' : +hit.toFixed(1) });
      } }
    { const t = rayHit([p[0], p[1], zf + 1], [0, 0, -1], near); n++; if (!(t < 1.6)) leaks.down.push({ s: +s.toFixed(1), hit: t === Infinity ? 'none' : +t.toFixed(1) }); }
    if (covered) { const t = rayHit([p[0], p[1], zf + 1], [0, 0, 1], near); n++; if (!(t < g.H + 0.6)) leaks.up.push({ s: +s.toFixed(1), hit: t === Infinity ? 'none' : +t.toFixed(1) }); }
    if (!covered && (g.cover_clear ?? 3.4) > 0 && deckTop - zf > 1) {
      for (const offset of [0, -0.35 * g.W, 0.35 * g.W]) {
        const x = p[0] + nrm[0] * offset, y = p[1] + nrm[1] * offset;
        const above = rayHit([x, y, deckTop + 1], [0, 0, -1], lid, true);
        const expected = rayHit([x, y, deckTop - 1], [0, 0, 1], planned, true);
        const hasCap = Math.abs(above - 1) <= tolerance;
        if (!hasCap && !Number.isFinite(expected)) continue;
        deckRays++;
        const hit = rayHit([x, y, deckTop - 1], [0, 0, 1], underside, true);
        if (!hasCap || Math.abs(hit - (1 - RAMP_DECK_THICKNESS)) > tolerance) {
          leaks.deck.push({ s, offset, hasCap, hit: Number.isFinite(hit) ? hit : 'none' });
        }
      }
    }
  }
  deckFailures += leaks.deck.length + missingFaces + extraFaces;
  shellFailures += leaks.side.length + leaks.down.length + leaks.up.length;
  const grp = (arr) => { const o = []; for (const l of arr) { const last = o[o.length - 1]; if (last && l.s - last.s1 <= 1) { last.s1 = l.s; last.n++; } else o.push({ s0: l.s, s1: l.s, n: 1, sample: l }); } return o; };
  console.log(`tunnel ${g.name || g.i}: length ${g.L.toFixed(0)} m, ramp ${g.R.toFixed(1)} m, ${n} axis rays and ${alcoveFloorRays} alcove threshold rays; leaks: sides ${leaks.side.length}, floor ${leaks.down.length}, roof ${leaks.up.length}; ${alcoveHits} rays reached their designed alcove back wall`);
  console.log(`tunnel ${g.name || g.i}: covered ramp underside, ${deckRays} front-face rays, ${leaks.deck.length} gaps, ${missingFaces} missing and ${extraFaces} unexpected faces`);
  for (const [k, arr] of Object.entries(leaks)) for (const r of grp(arr).slice(0, 8)) console.log(`   ${k}: s ${r.s0}..${r.s1} (${r.n} rays) e.g. ${JSON.stringify(r.sample)}`);
}
if (deckFailures && process.argv.slice(4).includes('--strict-decks')) process.exitCode = 2;
if (process.argv.slice(4).includes('--strict') && (shellFailures || deckFailures)) process.exitCode = 2;
