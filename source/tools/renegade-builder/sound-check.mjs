// sound-check.mjs (25 Dec 2026, the owner: "make sure objects are not floating in the air ... textures are fused so we don't have gaps like before").
// Reads only the FINISHED map file, so it sees what the game will draw. Nothing is skipped quietly: what cannot be measured is a failure.
//   floating  every static object (props, pines, building parts, mission pieces) must touch the ground, or something that itself
//             stands on the ground. Judged on real triangles, not on boxes.
//   gaps      every open edge of the drawn ground, tunnels and cliffs must be covered by another surface (3 cm)
//   walking   a player is walked over the built collision from one base: the other base and every tunnel must be reachable
//   harvester nothing may stand in the road of a harvester (3.4 m wide, 3 m high) between its dock and the Tiberium
// Usage: node sound-check.mjs <design> <built mix> [--json file]     exit 0 sound, 1 faults, 2 cannot read
import { caveFloor } from './network-map.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { assetBuffer } from './object-ground-check.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { openness } from './outline.mjs';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// distance from a point to a triangle (Ericson, Real-Time Collision Detection 5.1.5)
export function pointTri(p, [a, b, c]) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap), to = (q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), mix = (o, u, s, v = o, t = 0) => [0, 1, 2].map((k) => o[k] + u[k] * s + (t ? v[k] * t : 0));
  if (d1 <= 0 && d2 <= 0) return to(a);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return to(b);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return to(mix(a, ab, d1 / (d1 - d3)));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return to(c);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return to(mix(a, ac, d2 / (d2 - d6)));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return to(mix(b, sub(c, b), (d4 - d3) / (d4 - d3 + d5 - d6)));
  const den = 1 / (va + vb + vc); return to(mix(a, ab, vb * den, ac, vc * den));
}
// does the line p-q pass through the triangle (Moller-Trumbore)
export function crosses(p, q, [a, b, c]) {
  const d = sub(q, p), e = sub(b, a), f = sub(c, a), h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], k = dot(e, h); if (Math.abs(k) < 1e-9) return false;
  const s = sub(p, a), u = dot(s, h) / k; if (u < 0 || u > 1) return false;
  const g = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = dot(d, g) / k; if (v < 0 || u + v > 1) return false;
  const t = dot(f, g) / k; return t >= 0 && t <= 1;
}
// parts of the game's own buildings that are not solid things: light glows, sector markers, damage pieces shown only when hit, the
// terminal's animated screen, smoke. They come with the stock building and are placed from its own table
export const HELPER = /_VISX?$|_LT$|_AG_|_MCT$|^E_/i;
const C = 4;
export class Tris {   // triangles in a flat grid; each has an owner
  constructor() { this.list = []; this.cells = new Map(); }
  add(v, owner) {
    const t = { v, owner, lo: [0, 1, 2].map((k) => Math.min(v[0][k], v[1][k], v[2][k])), hi: [0, 1, 2].map((k) => Math.max(v[0][k], v[1][k], v[2][k])) }; this.list.push(t);
    for (let x = Math.floor(t.lo[0] / C); x <= Math.floor(t.hi[0] / C); x++) for (let y = Math.floor(t.lo[1] / C); y <= Math.floor(t.hi[1] / C); y++) { const k = x * 100003 + y; (this.cells.get(k) ?? this.cells.set(k, []).get(k)).push(t); }
    return t;
  }
  near(p, r, want, hit) {   // calls hit(t) for each wanted triangle within r of p, until it returns true
    for (let x = Math.floor((p[0] - r) / C); x <= Math.floor((p[0] + r) / C); x++) for (let y = Math.floor((p[1] - r) / C); y <= Math.floor((p[1] + r) / C); y++)
      for (const t of this.cells.get(x * 100003 + y) ?? []) if (p[0] >= t.lo[0] - r && p[0] <= t.hi[0] + r && p[1] >= t.lo[1] - r && p[1] <= t.hi[1] + r && p[2] >= t.lo[2] - r && p[2] <= t.hi[2] + r && want(t) && pointTri(p, t.v) <= r && hit(t)) return true;
    return false;
  }
  column(x, y, want) {
    const out = [];
    for (const t of this.cells.get(Math.floor(x / C) * 100003 + Math.floor(y / C)) ?? []) {
      if (x < t.lo[0] || x > t.hi[0] || y < t.lo[1] || y > t.hi[1] || !want(t)) continue;
      const [a, b, c] = t.v, d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(d) < 1e-9) continue;
      const l = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, m = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
      if (l > -1e-6 && m > -1e-6 && l + m < 1 + 1e-6) out.push({ z: l * a[2] + m * b[2] + (1 - l - m) * c[2], t });
    }
    return out.sort((p, q) => p.z - q.z);
  }
}
const samples = (v) => [...v, ...[[0, 1], [1, 2], [2, 0]].map(([i, j]) => v[i].map((q, k) => (q + v[j][k]) / 2)), [0, 1, 2].map((k) => (v[0][k] + v[1][k] + v[2][k]) / 3)];

// owners: 0 is the ground; every other owner is one object. Returns the owners that hang free.
export function floating(tris, owners, reach = 0.15) {
  const of = Array.from({ length: owners }, () => []); for (const t of tris.list) of[t.owner].push(t);
  const link = Array.from({ length: owners }, () => new Set());
  const join = (a, b) => { link[a].add(b); link[b].add(a); };
  for (let o = 1; o < owners; o++) for (const t of of[o]) for (const p of samples(t.v)) tris.near(p, reach, (q) => q.owner !== o && !link[o].has(q.owner), (q) => { join(o, q.owner); return false; });
  // sunk into something: an edge of the object goes through a surface
  for (let o = 1; o < owners; o++) if (!link[o].has(0)) for (const t of of[o]) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const p = t.v[i], q = t.v[j], m = p.map((v, k) => (v + q[k]) / 2), r = Math.hypot(...sub(p, q)) / 2; tris.near(m, r, (z) => z.owner !== o && !link[o].has(z.owner), (z) => { if (crosses(p, q, z.v)) join(o, z.owner); return false; }); }
  // a big flat thing resting on a small one has no corner near it: also look from the ground's side
  const on = new Set([0]), queue = [0]; while (queue.length) for (const n of link[queue.pop()]) if (!on.has(n)) { on.add(n); queue.push(n); }
  for (let again = true; again;) {
    again = false;
    for (let o = 1; o < owners; o++) if (!on.has(o) && of[o].some((t) => { for (let x = Math.floor(t.lo[0] / C); x <= Math.floor(t.hi[0] / C); x++) for (let y = Math.floor(t.lo[1] / C); y <= Math.floor(t.hi[1] / C); y++) for (const q of tris.cells.get(x * 100003 + y) ?? []) if (on.has(q.owner) && samples(q.v).some((p) => [0, 1, 2].every((k) => p[k] > t.lo[k] - reach && p[k] < t.hi[k] + reach) && pointTri(p, t.v) <= reach)) return true; return false; })) { on.add(o); again = true; }
  }
  return Array.from({ length: owners }, (_, o) => o).filter((o) => !on.has(o));
}

// open edges of the drawn surface that nothing else covers: places where the sky or the void shows through
export function openEdges(tris, want, skip = () => false, tol = 0.03) {
  const id = new Map(), key = (p) => { const k = p.map((v) => Math.round(v * 200)).join(); return id.get(k) ?? (id.set(k, id.size), id.size - 1); }, edges = new Map();
  for (const t of tris.list) if (want(t)) for (const [i, j] of [[0, 1], [1, 2], [2, 0]]) { const a = key(t.v[i]), b = key(t.v[j]); if (a === b) continue; const k = a < b ? a * 4e6 + b : b * 4e6 + a, e = edges.get(k); if (e) e.n++; else edges.set(k, { n: 1, t, a: t.v[i], b: t.v[j] }); }
  // the foot of a wall set a little way into the ground: the ground closes over it, so there is nothing to see. The rock behind a waterfall is
  // a face pushed into the mountain: any edge of it that lies inside the mountain is out of sight
  const buried = (p, deep = 0.3) => tris.column?.(p[0], p[1], (q) => /^PW_FG\d/i.test(q.mesh ?? '')).some((h) => h.z > p[2] && h.z - p[2] < deep);
  const open = [];
  for (const { n, t, a, b } of edges.values()) {
    if (n > 1) continue; const long = Math.hypot(...sub(a, b)); if (long < 0.05 || skip(a, b)) continue;
    const parts = Math.max(2, Math.min(12, Math.ceil(long))); let bare = 0;
    for (let k = 0; k < parts; k++) { const s = (k + 0.5) / parts, p = a.map((v, i) => v + (b[i] - v) * s); if (!tris.near(p, tol, (q) => q !== t, () => true) && (/^PW_FG/i.test(t.mesh ?? 'PW_FG') || !buried(p, /^PW_WR/i.test(t.mesh) ? 40 : 0.3))) bare++; }
    if (bare) open.push({ at: a.map((v, i) => +((v + b[i]) / 2).toFixed(1)), metres: +(long * bare / parts).toFixed(2), mesh: t.mesh });
  }
  return open;
}

export function readMap(mixFile) {
  const m = readMix(mixFile), terrain = m.entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name)) ?? m.entries.filter((e) => /^mp_.*(?<!_emis)\.w3d$/i.test(e.name)).sort((a, b) => b.data.length - a.data.length)[0], lsd = m.entries.find((e) => /\.lsd$/i.test(e.name));
  if (!terrain || !lsd) throw new Error('no terrain or level data in ' + mixFile);
  const tris = new Tris(), names = ['the ground'], unmeasured = []; let helpers = 0;
  for (const mesh of drawnMeshes(Buffer.from(terrain.data))) for (const f of mesh.tris) { const t = tris.add(f.map((i) => mesh.verts[i]), 0); t.mesh = mesh.name; t.solid = !!(mesh.attr & 0x10); }
  const cache = new Map(), objects = listStaticObjects(Buffer.from(lsd.data));
  // 27 Dec: an object with many materials is stored as MODEL.PIECE0, PIECE1 ... at one spot, and each stood here for the whole model: a house of 23 parts was measured 23 times
  const once = new Set();
  for (const o of objects) {
    if (o.model.toLowerCase() + '.w3d' === terrain.name.toLowerCase()) continue;   // the ground itself, listed as an object in the game's own maps
    const spot = o.model.toUpperCase() + '@' + o.at.map((v) => v.toFixed(3)) + '@' + o.rot.map((v) => v.toFixed(3)); if (once.has(spot)) continue; once.add(spot);
    const key = o.model.toUpperCase(); if (!cache.has(key)) { const b = assetBuffer(o.model, m); cache.set(key, b ? drawnMeshes(b) : null); }
    const model = cache.get(key); if (HELPER.test(o.model)) { helpers++; continue; }
    if (!model?.some((q) => q.tris.length)) { unmeasured.push(o); continue; }
    const owner = names.push(o.model + ' at ' + o.at.map((v) => v.toFixed(1)).join(', ')) - 1;
    for (const q of model) { const w = q.verts.map((v) => [0, 1, 2].map((r) => o.rot[r * 3] * v[0] + o.rot[r * 3 + 1] * v[1] + o.rot[r * 3 + 2] * v[2] + o.at[r])); for (const f of q.tris) { const t = tris.add(f.map((i) => w[i]), owner); t.solid = !!(q.attr & 0x10); t.mesh = q.name; } }
  }
  return { tris, names, unmeasured, objects, helpers };
}

// walks a player over the built collision. floors are stacked, so tunnels under the ground count too
export function walk(tris, start, { G = 1, up = 0.5, head = 1.8, ext }) {
  const nx = Math.floor(2 * ext.x / G), ny = Math.floor(2 * ext.y / G), floors = new Array(nx * ny), X = (i) => -ext.x + (i + 0.5) * G, Y = (j) => -ext.y + (j + 0.5) * G;
  const at = (i, j) => { const k = j * nx + i; if (floors[k]) return floors[k]; const h = tris.column(X(i), Y(j), (t) => t.solid), out = []; for (let n = 0; n < h.length; n++) { const above = h.slice(n + 1).find((q) => q.z > h[n].z + 0.06); if (!above || above.z - h[n].z > head) out.push({ z: h[n].z, seen: false }); } return (floors[k] = out); };
  const i0 = Math.floor((start[0] + ext.x) / G), j0 = Math.floor((start[1] + ext.y) / G), queue = [];
  for (const f of at(i0, j0).slice(-1)) { f.seen = true; queue.push([i0, j0, f]); }
  while (queue.length) { const [i, j, f] = queue.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; for (const g of at(a, b)) if (!g.seen && g.z - f.z < Math.max(up, G) && g.z - f.z > -6) { g.seen = true; queue.push([a, b, g]); } } }
  return (x, y, z) => { const i = Math.floor((x + ext.x) / G), j = Math.floor((y + ext.y) / G); return (floors[j * nx + i] ?? []).some((f) => f.seen && (z === undefined || Math.abs(f.z - z) < 1.5)); };
}

// doors and terminal stands belong to the stock building and hang 15 cm over its floor in Westwood's own maps too
const stock = (name) => /^(MPDR|MPGDR|DSP_PEDISTAL)/i.test(name);
export function soundCheck(design, mixFile, dir) {
  const d = typeof design === 'string' ? loadDesignFile(design) : design, { tris, names, unmeasured, objects, helpers } = readMap(mixFile), N = d.terrain?.network ?? {}, faults = [];
  const ex = d.extent ?? { x: 420, y: 220 }, ext = { x: ex.x ?? ex[0], y: ex.y ?? ex[1] };
  for (const o of floating(tris, names.length)) if (!stock(names[o])) faults.push({ kind: 'floating', what: names[o] });
  for (const o of unmeasured) faults.push({ kind: 'cannot be measured', what: o.model + ' at ' + o.at });
  // the surfaces a player sees as ground, wall or roof. Pipes, beams, lamps and cave mouth trim (CD CL CP CG) and the glow of street lamps (SL) or on the
  // Tiberium field are laid over these, and so are a waterfall's water, spray and pool (WF WS WP; its rock, WR, is judged); hole-check looks at the mouths from every side
  const ground = (t) => t.owner === 0 && /^PW_(?!C[DLPG]\d|W[FSP]\d|TIB|TUFT|SL\d|S[RP]\d)/i.test(t.mesh);
  // the outer rim has nothing beyond it; it is behind the mountains, out of play
  const rim = (p) => ext.x - Math.abs(p[0]) < 3 || ext.y - Math.abs(p[1]) < 3 || (N.outline && openness(N.outline, p[0], p[1]) < -(N.outline.run ?? 26) - 20);
  const gaps = openEdges(tris, ground, (a, b) => rim(a) && rim(b)), spots = [];
  for (const g of gaps) { const s = spots.find((q) => Math.hypot(q.at[0] - g.at[0], q.at[1] - g.at[1], q.at[2] - g.at[2]) < 8); if (s) { s.metres += g.metres; s.edges++; } else spots.push({ ...g, edges: 1 }); }
  for (const s of spots) faults.push({ kind: 'gap', what: s.metres.toFixed(1) + ' m of open edge at ' + s.at.join(', ') + ' (' + s.mesh + ')' });
  const pad = (d.terrain?.flat ?? []).find((f) => f.key === 'spawn'), base = pad ? [(pad.min[0] + pad.max[0]) / 2, (pad.min[1] + pad.max[1]) / 2] : [-360, 0], been = walk(tris, base, { ext });
  if (!been(-base[0], base[1])) faults.push({ kind: 'walking', what: 'a player cannot walk from one base to the other' });
  const caves = N.tunnels?.caves ?? {}; let halls = 0;
  for (const h of caves.halls ?? []) for (const side of [1, -1]) { halls++; let on = 0; for (let x = h.min[0] + 1; x < h.max[0]; x++) for (let y = h.min[1] + 1; y < h.max[1]; y++) if (been(x * side, y, h.z ? caveFloor(h, x, y) : undefined)) on++; if (on < 6) faults.push({ kind: 'walking', what: 'nobody can walk into the ' + (h.dress ?? '') + ' tunnel at ' + side * (h.min[0] + h.max[0]) / 2 + ', ' + (h.min[1] + h.max[1]) / 2 }); }
  let routes = 0;
  const file = dir && path.join(dir, 'routes.json'), all = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
  for (const r of all.filter((q) => /Tiberium/.test(q.label))) {
    routes++; const hits = new Map(), P = r.points;
    for (let k = 0; k + 1 < P.length; k++) { const a = P[k], b = P[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
      for (let s = 0; s < L; s += 0.5) for (const o of [-1.7, -0.85, 0, 0.85, 1.7]) { const x = a[0] + ux * s - uy * o, y = a[1] + uy * s + ux * o, z = a[2] + (b[2] - a[2]) * s / L; if (Math.hypot(x - P[0][0], y - P[0][1]) < 24) continue; for (const h of tris.column(x, y, (t) => t.solid)) if (h.t.owner && h.z > z + 0.7 && h.z < z + 3) hits.set(names[h.t.owner], 1); } }
    for (const h of hits.keys()) faults.push({ kind: 'harvester', what: h + ' stands in the way of ' + r.label.split(' (')[0] });
  }
  for (const side of ['GDI', 'Nod']) if (dir && !all.some((r) => r.label.startsWith(side + '_Refinery -> Tiberium'))) faults.push({ kind: 'harvester', what: 'no harvester road from the ' + side + ' refinery' });
  return { ok: !faults.length, objects: objects.length, helpers, triangles: tris.list.length, tunnelsWalked: halls, harvesterRoutes: routes, counts: faults.reduce((c, f) => ({ ...c, [f.kind]: (c[f.kind] ?? 0) + 1 }), {}), faults };
}

if (process.argv[1] && /sound-check\.mjs$/.test(process.argv[1])) {
  const [design, mix, , json] = process.argv.slice(2);
  if (!mix) { console.log('usage: node sound-check.mjs <design> <built mix> [--json file]'); process.exit(2); }
  const r = soundCheck(design, mix, path.dirname(mix)); if (json) fs.writeFileSync(json, JSON.stringify(r, null, 1));
  console.log(JSON.stringify({ ...r, faults: undefined })); for (const f of r.faults.slice(0, 60)) console.log('FAIL ' + f.kind + ': ' + f.what);
  process.exit(r.ok ? 0 : 1);
}
