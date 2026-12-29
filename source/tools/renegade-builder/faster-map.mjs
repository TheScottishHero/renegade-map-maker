// faster-map.mjs (29 Dec 2026, the owner: "need to ensure that the fps on maps is high else it's unplayable" and "add that to the map code to build").
// The last step of every build. It changes nothing one can see close by; it saves the game work, in the two ways the game's own maps do:
//   a tree of boxes     every shot, every step and every picture asks "what is near here?". Our objects all hung on one node, so the game went through all of them each time
//   visibility tables   without them the game draws everything in front of the camera up to 300 m away, also what stands behind a mountain
// How the tables work (wwphys: pscene_vis, staticaabtreecull, vistable): hidden floor tiles (mesh marks 0x1040) lie under the ground. The game looks straight down from the camera, at most
// 20 m; the first tile it meets has a number, and the table with that number holds one bit for every object: drawn or not. Object 0 is always drawn.
// What a table leaves out:
//   hidden       mountains, walls and roofs stand before it, looked at from every place on that tile where one can stand (faster-sight.mjs)
//   too far      the game draws up to 300 m straight ahead. That limit is flat like a pane of glass, so in the corners of a wide screen one sees twice as far: only beyond 600 m
// Nothing is left out for being small or far away, and no picture is made smaller (the owner: "no loss in game textures just increased performance").
// When in doubt it is drawn: parts that move, things without a model here, everything within 18 m.
//   node faster-map.mjs <map.mix> <out.mix>        prints what it did
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { KIT_ROOT } from './kit-root.mjs'; import { readMix, writeMix } from './mix-lib.mjs'; import { readStatics } from './lsd-statics-survey.mjs';
import { chunk, cullingTreeFromBoxes, link, staticObject, valueAt } from './lsd-gen.mjs';
import { Tris } from './sound-check.mjs'; import { sights } from './faster-sight.mjs';
import { meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';

export const RULE = { tile: 16, far: 600, eye: 7, look: 20, under: 0.3, deep: 4, level: 4, parts: 40, step: 2, eyes: 3, round: 4 };
export const NEVER = 1, TILE = 0x1040, PLAIN = 0x20109;   // the marks of the game's own tiles: seen by nobody, asked by the visibility system only
const DIRS = ['always', 'Always2', 'always3'].map((d) => KIT_ROOT + '/tools/game-data/Archive/' + d + '/');
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, micro = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]);
const kids = (b, s = 0, e = b.length) => { const o = []; for (let p = s; p + 8 <= e;) { const r = b.readUInt32LE(p + 4), l = r & 0x7fffffff; if (p + 8 + l > e) break; o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de: p + 8 + l, c: r >>> 31 }); p += 8 + l; } return o; }, text = (b, s, n) => b.toString('latin1', s, s + n).split('\0')[0];

// ---- the bits of a table as the game keeps them. Written as one long run of literals: valid for its unpacker, and nothing can go wrong in it
export const longs = (count) => Math.ceil(count / 32) * 4;
export const setBit = (t, i) => t.writeUInt32LE((t.readUInt32LE((i >> 5) * 4) | (0x80000000 >>> (i & 31))) >>> 0, (i >> 5) * 4), getBit = (t, i) => (t.readUInt32LE((i >> 5) * 4) & (0x80000000 >>> (i & 31))) !== 0;
export function pack(b) { const n = b.length, head = []; if (n < 4) throw new Error('a table is at least four bytes'); if (n <= 238) head.push(17 + n); else { head.push(0); let r = n - 18; while (r > 255) { head.push(0); r -= 255; } head.push(r); } return Buffer.concat([Buffer.from(head), b, Buffer.from([0x11, 0, 0])]); }
// LZO1X, to read the tables of the game's own maps and to prove ours
export function unpack(b, size) {
  const o = Buffer.alloc(size); let i = 0, n = 0, t = b[i++], state = 0; const run = (base) => { let r = base; while (b[i] === 0) { r += 255; i++; } return r + b[i++]; }, lit = (k) => { b.copy(o, n, i, i + k); i += k; n += k; }, copy = (d, k) => { while (k--) { o[n] = o[n - d]; n++; } };
  if (t > 17) { const k = t - 17; lit(k); state = k < 4 ? k : 4; t = b[i++]; }
  for (;;) {
    if (t < 16) {
      if (state === 0) { lit(t === 0 ? run(18) : t + 3); state = 4; t = b[i++]; continue; }
      if (state === 4) copy(2049 + (t >> 2) + (b[i++] << 2), 3); else copy(1 + (t >> 2) + (b[i++] << 2), 2); state = t & 3;
    } else if (t >= 64) { copy(1 + ((t >> 2) & 7) + (b[i++] << 3), (t >> 5) + 1); state = t & 3; }
    else if (t >= 32) { const k = (t & 31) === 0 ? run(33) : (t & 31) + 2, d = 1 + (b.readUInt16LE(i) >> 2); state = b[i] & 3; i += 2; copy(d, k); }
    else { const h = (t & 8) << 11, k = (t & 7) === 0 ? run(9) : (t & 7) + 2, d = h + (b.readUInt16LE(i) >> 2); state = b[i] & 3; i += 2; if (d === 0) return n === size ? o : null; copy(d + 16384, k); }
    lit(state); t = b[i++];
  }
}
// the tables of a map: null when it has none
export function readTables(lsd) {
  let root = null; (function look(s, e, d) { for (const k of kids(lsd, s, e)) { if (k.t === 0x4700) root = k; else if (k.c && d < 3 && !root) look(k.ds, k.de, d + 1); } })(0, lsd.length, 0); if (!root) return null;
  const out = { objects: 0, sectors: 0, tables: new Map() }; let id = -1;
  for (const k of kids(lsd, root.ds, root.de)) { if (k.t === 0x34500000) for (let q = k.ds; q < k.de; q += 2 + lsd[q + 1]) { if (lsd[q] === 2) out.objects = lsd.readUInt32LE(q + 2); if (lsd[q] === 3) out.sectors = lsd.readUInt32LE(q + 2); } if (k.t === 0x34500001) id = lsd.readUInt32LE(k.ds); if (k.t === 0x34500002) { const z = kids(lsd, k.ds, k.de).find((q) => q.t === 3); out.tables.set(id, unpack(lsd.subarray(z.ds, z.de), longs(out.objects))); } }
  return out;
}

// ---- models: every mesh with its corners, and where the parts of an assembled model sit
function parseModel(b) {
  const meshes = new Map(), boxes = [], parts = []; let pivots = null, moves = false;
  for (const k of kids(b)) {
    if (k.t === 0) { const m = { attr: 0, name: '', v: [], f: [], paint: [], shaders: [], by: null }; (function walk(s, e) { for (const q of kids(b, s, e)) { if (q.t === 0x1f) { m.attr = b.readUInt32LE(q.ds + 4); m.name = text(b, q.ds + 8, 16).toLowerCase(); m.box = text(b, q.ds + 24, 16).toLowerCase(); } else if (q.t === 2 && !m.v.length) for (let p = q.ds; p + 12 <= q.de; p += 12) m.v.push([b.readFloatLE(p), b.readFloatLE(p + 4), b.readFloatLE(p + 8)]); else if (q.t === 0x20) for (let p = q.ds; p + 32 <= q.de; p += 32) m.f.push([b.readUInt32LE(p), b.readUInt32LE(p + 4), b.readUInt32LE(p + 8)]); else if (q.t >= 0x23 && q.t <= 0x26 && !m.shaders.length) walk(q.ds, q.de); else if (q.t === 0x29) for (let p = q.ds; p + 16 <= q.de; p += 16) m.shaders.push(b[p + 3] === 0 && b[p + 1] === 1 && b[p + 12] === 0); else if (q.t === 0x38) { m.paint.push(1); if (m.paint.length === 1) for (const w of kids(b, q.ds, q.de)) if (w.t === 0x3a) m.by = Array.from({ length: (w.de - w.ds) >> 2 }, (_, i) => b.readUInt32LE(w.ds + i * 4)); } } })(k.ds, k.de); meshes.set((m.box ? m.box + '.' : '') + m.name, m); }
    else if (k.t === 0x100) { for (const q of kids(b, k.ds, k.de)) if (q.t === 0x102) { pivots = []; for (let p = q.ds; p + 60 <= q.de; p += 60) pivots.push({ up: b.readInt32LE(p + 16), t: [0, 1, 2].map((i) => b.readFloatLE(p + 20 + i * 4)), q: [0, 1, 2, 3].map((i) => b.readFloatLE(p + 44 + i * 4)) }); } }
    else if (k.t === 0x200 || k.t === 0x280) moves = true;
    else if (k.t === 0x740) boxes.push({ name: text(b, k.ds + 8, 32).toLowerCase(), c: [0, 1, 2].map((i) => b.readFloatLE(k.ds + 44 + i * 4)), e: [0, 1, 2].map((i) => b.readFloatLE(k.ds + 56 + i * 4)) });
    else if (k.t === 0x700) (function walk(s, e) { for (const q of kids(b, s, e)) if (q.t === 0x704) parts.push({ bone: b.readUInt32LE(q.ds), name: text(b, q.ds + 4, 32).toLowerCase() }); else if (q.c) walk(q.ds, q.de); })(k.ds, k.de);
  }
  const mats = []; for (const p of pivots ?? []) { const [x, y, z, w] = p.q, r = [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), p.t[0], 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), p.t[1], 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), p.t[2]]; mats.push(p.up >= 0 && mats[p.up] ? mul(mats[p.up], r) : r); }
  return { meshes, boxes, parts, mats, moves };
}
const mul = (a, b) => Array.from({ length: 12 }, (_, i) => { const r = i >> 2, c = i & 3; return a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); }), put = (t, v) => [0, 1, 2].map((r) => t[r * 4] * v[0] + t[r * 4 + 1] * v[1] + t[r * 4 + 2] * v[2] + t[r * 4 + 3]), ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
const boxOf = (l) => { const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9]; for (const p of l) for (let k = 0; k < 3; k++) { if (p[k] < min[k]) min[k] = p[k]; if (p[k] > max[k]) max[k] = p[k]; } return { min, max }; }, corners = ({ min, max }) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]]);

// the loose parts of a mesh, a box for each: triangles that touch, or nearly, are one part. A room of furniture is looked for chair by chair, so it is hidden when every chair is
const loose = new Map(); export function partsOf(m) {
  if (loose.has(m)) return loose.get(m); const b = m.f.filter((f) => f.every((i) => m.v[i])).map((f) => boxOf(f.map((i) => m.v[i]))).sort((p, q) => p.min[0] - q.min[0]), up = b.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, G = 0.12; let open = [];
  b.forEach((q, i) => { open = open.filter((k) => b[k].max[0] + G >= q.min[0]); for (const k of open) if (b[k].min[1] - G <= q.max[1] && b[k].max[1] + G >= q.min[1] && b[k].min[2] - G <= q.max[2] && b[k].max[2] + G >= q.min[2]) up[top(k)] = top(i); open.push(i); });
  const all = new Map(); b.forEach((q, i) => { const k = top(i), o = all.get(k); if (!o) all.set(k, { min: [...q.min], max: [...q.max] }); else for (let n = 0; n < 3; n++) { o.min[n] = Math.min(o.min[n], q.min[n]); o.max[n] = Math.max(o.max[n], q.max[n]); } }); const s = [...all.values()]; loose.set(m, s); return s;
}
// every object of a map: its box in the world, what it draws, and whether it is of the ground
export function objectsOf(entries) {
  const lsd = Buffer.from(entries.find((e) => /\.lsd$/i.test(e.name)).data), own = new Map(entries.filter((e) => /\.w3d$/i.test(e.name)).map((e) => [e.name.toLowerCase().replace(/\.w3d$/, ''), e.data])), kept = new Map();
  const model = (n) => { if (!kept.has(n)) { let b = own.get(n); if (!b) for (const d of DIRS) if (fs.existsSync(d + n + '.w3d')) { b = fs.readFileSync(d + n + '.w3d'); break; } kept.set(n, b ? parseModel(Buffer.from(b)) : null); } return kept.get(n); };
  const ground = [...own].filter(([n]) => /^c&c_/.test(n)).sort((a, b) => b[1].length - a[1].length)[0]?.[0] ?? [...own].filter(([n]) => /^mp_/.test(n)).sort((a, b) => b[1].length - a[1].length)[0]?.[0];
  const list = readStatics(lsd).map((s) => {
    const [n, part] = s.name.toLowerCase().split('.'), M = model(n), o = { s, name: s.name, ground: n === ground, still: s.cls === PLAIN && !M?.moves, meshes: [], box: null, vis: false }; if (!M) return o;
    const T = s.t ?? ONE, take = (m, t) => { const w = t === ONE ? T : mul(T, t), local = boxOf(m.v), r = m.attr & 0x00ff0000 && !(m.attr & 0x00020000) ? 1 : 0; o.meshes.push({ m, t: w }); o.pts.push(...corners(local).map((p) => put(w, p))); if (r) { const l = Math.hypot(...local.max.map((v, k) => Math.max(Math.abs(v), Math.abs(local.min[k])))); o.pts.push([w[3] - l, w[7] - l, w[11] - l], [w[3] + l, w[7] + l, w[11] + l]); } if (m.attr & 0x40) o.vis = true; }; o.pts = [];
    if (part) { const m = M.meshes.get(n + '.' + part) ?? [...M.meshes.values()].find((q) => q.name === part); if (m?.v.length) take(m, ONE); }
    else if (M.parts.length) for (const p of M.parts) { const m = M.meshes.get(p.name), t = M.mats[p.bone] ?? ONE; if (m?.v.length) take(m, t); const b = M.boxes.find((q) => q.name === p.name); if (b) o.pts.push(...corners({ min: b.c.map((v, k) => v - b.e[k]), max: b.c.map((v, k) => v + b.e[k]) }).map((q) => put(mul(T, t), q))); if (!m && !b) o.still = false; }
    else for (const m of M.meshes.values()) if (m.v.length) take(m, ONE);
    if (o.pts.length) o.box = boxOf(o.pts); delete o.pts; return o;
  });
  for (const o of list) if (o.box) { const p = o.ground || !o.still ? [] : o.meshes.filter((q) => !(q.m.attr & 0x1000)).flatMap(({ m, t }) => partsOf(m).map((b) => boxOf(corners(b).map((c) => put(t, c))))); o.parts = p.length && p.length <= RULE.parts ? p : [o.box]; }
  return { list, lsd, ground };
}

// can nothing be seen through this triangle: no glass, no leaves
export const opaque = (m, i) => !(m.attr & 0x1000) && m.shaders[m.by ? m.by[m.by.length > 1 ? i : 0] : 0] === true;
const area = ([a, b, c]) => { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };
// what one can stand on, what hides, and the size of the ground
export function solidOf(list) {
  const floor = new Tris(), hide = [], lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (const o of list) for (const { m, t } of o.meshes) { if (m.attr & 0x1000) continue; const v = m.v.map((p) => put(t, p)), turned = t[0] * (t[5] * t[10] - t[6] * t[9]) - t[1] * (t[4] * t[10] - t[6] * t[8]) + t[2] * (t[4] * t[9] - t[5] * t[8]) < 0; m.f.forEach((f, i) => { const q = f.map((n) => v[n]); if (q.some((p) => !p)) return; if (o.ground) for (const p of q) for (const k of [0, 1]) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } const up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); if (m.attr & 0x10) floor.add(q, up > 0 ? (o.ground ? 2 : 1) : 0); if (o.still && !turned && area(q) > 1.5 && opaque(m, i)) hide.push(...q[0], ...q[1], ...q[2]); }); }
  return { floor, hide, lo, hi, free: freeOf(hide) };
}
// 29 Dec: a floor often runs a little under its wall. From there, 2 cm outside a tunnel, every wall is looked at from behind, where it is not drawn: such a place "saw" half the map, and its
// tile had it all drawn (232,000 layers at the mouth of a tunnel). Nobody's eye gets there. free: 25 cm from every wall (a body needs more), and most of what is round it turns its front to it
const CELL = 4, WALL = 0.25, ROUND = Array.from({ length: 16 }, (_, a) => [Math.cos(a * Math.PI / 8 + 0.05), Math.sin(a * Math.PI / 8 + 0.05)]);
export function freeOf(H, far = 60) {
  const cells = new Map(); for (let i = 0; i < H.length; i += 9) { const x = [H[i], H[i + 3], H[i + 6]], y = [H[i + 1], H[i + 4], H[i + 7]]; for (let a = Math.floor(Math.min(...x) / CELL); a <= Math.floor(Math.max(...x) / CELL); a++) for (let b = Math.floor(Math.min(...y) / CELL); b <= Math.floor(Math.max(...y) / CELL); b++) { const k = a * 100003 + b; (cells.get(k) ?? cells.set(k, []).get(k)).push(i); } }
  return (ex, ey, ez) => {
    let behind = 0; for (const [dx, dy] of ROUND) {
      // from a little behind the eye, so that a wall the eye stands in is met too
      const ox = ex - dx * WALL, oy = ey - dy * WALL, sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1; let best = far, side = 0, cx = Math.floor(ox / CELL), cy = Math.floor(oy / CELL), tx = ((cx + (dx > 0 ? 1 : 0)) * CELL - ox) / dx, ty = ((cy + (dy > 0 ? 1 : 0)) * CELL - oy) / dy;
      for (let t = 0; t <= best;) {
        for (const i of cells.get(cx * 100003 + cy) ?? []) { const ux = H[i + 3] - H[i], uy = H[i + 4] - H[i + 1], uz = H[i + 5] - H[i + 2], vx = H[i + 6] - H[i], vy = H[i + 7] - H[i + 1], vz = H[i + 8] - H[i + 2], qx = dy * vz, qy = -dx * vz, qz = dx * vy - dy * vx, D = ux * qx + uy * qy + uz * qz; if (Math.abs(D) < 1e-9) continue; const wx = ox - H[i], wy = oy - H[i + 1], wz = ez - H[i + 2], p = (wx * qx + wy * qy + wz * qz) / D; if (p < 0 || p > 1) continue; const rx = wy * uz - wz * uy, ry = wz * ux - wx * uz, rz = wx * uy - wy * ux, v = (dx * rx + dy * ry) / D; if (v < 0 || p + v > 1) continue; const h = (vx * rx + vy * ry + vz * rz) / D; if (h >= 0 && h < best) { best = h; side = D > 0 ? 1 : -1; } }
        if (tx < ty) { t = tx; tx += CELL / Math.abs(dx); cx += sx; } else { t = ty; ty += CELL / Math.abs(dy); cy += sy; }
      }
      if (best < 2 * WALL && side) return false; if (side < 0) behind++;
    }
    return behind <= ROUND.length / 2;
  };
}
// the heights one can stand at over a point: something that looks up, and room for a head above it. Where the next thing above is the top of the ground, one is inside the mountain
export const floorsAt = (g, x, y) => { const h = g.floor.column(x, y, () => true).map((q) => [q.z, q.t.owner]).sort((a, b) => a[0] - b[0]), out = []; h.forEach(([z, up], i) => { const room = (h[i + 1]?.[0] ?? 1e9) - z; if (up && room > 1.7 && h[i + 1]?.[1] !== 2) out.push([z, room]); }); return out; };

// where the hidden tiles lie: one for every 16 m of ground, and one more for every floor that stands more than 4 m higher, as big as that floor: a street must not be looked at as if from the roof beside it. Where helicopters fly, more of them up in the air
export function tilesOf(g, flies = false) {
  const t = RULE.tile, tiles = [], n = t / RULE.step, nx = Math.ceil((g.hi[0] - g.lo[0]) / t), ny = Math.ceil((g.hi[1] - g.lo[1]) / t);
  // narrow ledges that the points 2 m apart would miss: the middle of every triangle that looks up and is not ground
  const ledges = new Map(); for (const q of g.floor.list) if (q.owner === 1) { const x = (q.v[0][0] + q.v[1][0] + q.v[2][0]) / 3, y = (q.v[0][1] + q.v[1][1] + q.v[2][1]) / 3, i = Math.floor((x - g.lo[0]) / t), j = Math.floor((y - g.lo[1]) / t), k = j * nx + i; if (i >= 0 && j >= 0 && i < nx && j < ny) (ledges.get(k) ?? ledges.set(k, []).get(k)).push([x, y]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x0 = g.lo[0] + i * t, y0 = g.lo[1] + j * t, z = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) for (const [h] of floorsAt(g, x0 + (a + 0.5) * RULE.step + 0.013, y0 + (b + 0.5) * RULE.step + 0.017)) z.push([h, a, b]); for (const [x, y] of ledges.get(j * nx + i) ?? []) { const a = Math.min(n - 1, Math.floor((x - x0) / RULE.step)), b = Math.min(n - 1, Math.floor((y - y0) / RULE.step)); for (const [h] of floorsAt(g, x, y)) if (!z.some((q) => q[1] === a && q[2] === b && Math.abs(q[0] - h) < 1)) z.push([h, a, b, x, y]); } if (!z.length) continue; z.sort((a, b) => a[0] - b[0]);
    const stack = []; let from = 0; while (from < z.length) { const base = z[from][0]; let to = from; while (to < z.length && z[to][0] - base <= RULE.level) to++; const at = (k, o) => { const v = z.slice(from, to).map((q) => q[k]), f = from ? 1 : 1e9; return [o + Math.max(0, Math.min(...v) - f) * RULE.step, o + Math.min(n, Math.max(...v) + 1 + f) * RULE.step]; }; stack.push({ i, j, ledges: z.slice(from, to).filter((q) => q.length > 3).map((q) => [q[3], q[4]]), x: at(1, x0), y: at(2, y0), z: base - (from ? RULE.under : RULE.deep), top: Math.min(base + RULE.look - RULE.deep, z[to - 1][0] + RULE.eye) }); from = to; }
    if (flies) for (let h = z.at(-1)[0] + RULE.eye; h < z.at(-1)[0] + 90; h += RULE.look - 1) stack.push({ i, j, x: [x0, x0 + t], y: [y0, y0 + t], z: h, top: h + RULE.look, air: true });
    stack.forEach((q, k) => { q.end = stack[k + 1]?.z ?? q.top; q.high = k > 0; }); tiles.push(...stack);
  }
  return tiles;
}
// the places a camera can be over a tile: so many that nobody can stand there with no eye within 3 m, on every floor there, at the height of a soldier and of a camera behind a tank
export function eyesOf(r, g) {
  const out = [], [x0, x1] = r.x, [y0, y1] = r.y, n = (a, b) => Math.max(1, Math.round((b - a) / RULE.step)), nx = n(x0, x1), ny = n(y0, y1); if (r.air) { for (const x of [x0 + 1, (x0 + x1) / 2, x1 - 1]) for (const y of [y0 + 1, (y0 + y1) / 2, y1 - 1]) out.push([x, y, r.z + 1], [x, y, r.top]); return out; }
  const stand = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = x0 + (i + 0.5) * (x1 - x0) / nx + 0.013, y = y0 + (j + 0.5) * (y1 - y0) / ny + 0.017, f = floorsAt(g, x, y).filter(([z]) => z >= r.z - 0.1 && z < r.end); for (const [z, room] of f) stand.push([x, y, z, room]);
    // over the edge of a roof a camera still meets the tile of the roof, but never inside a mountain: there the next thing above looks up
    if (!f.length && r.high && i % 3 === 1 && j % 3 === 1) { const above = g.floor.column(x, y, () => true).filter((q) => q.z > r.z + 1.5).sort((a, b) => a.z - b.z)[0]; if (!above || !above.t.owner) out.push([x, y, r.z + 1.5]); } }
  for (const [x, y] of r.ledges ?? []) for (const [z, room] of floorsAt(g, x, y)) if (z >= r.z - 0.1 && z < r.end) stand.push([x, y, z, room]);
  // an eye that is in a wall or behind one is nobody's. A tile with no other keeps what it has, and shares it with no neighbour
  const people = g.free ? stand.filter(([x, y, z, room]) => g.free(x, y, z + Math.min(1.7, room - 0.1))) : stand; if (people.length) stand.splice(0, stand.length, ...people); else r.nobody = stand.length > 0;
  // first the spot that has most others round it, until each has an eye near
  const near = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2 <= RULE.eyes ** 2; let left = stand; while (left.length) { let best = left[0], most = 0; for (const p of left) { let c = 0; for (const q of left) if (near(p, q)) c++; if (c > most) { most = c; best = p; } } const [x, y, z, room] = best; out.push([x, y, z + Math.min(1.7, room - 0.1)]); if (room > 5.5) out.push([x, y, z + 5]); left = left.filter((q) => !near(best, q)); }
  if (!out.length) out.push([(x0 + x1) / 2, (y0 + y1) / 2, r.top]); return out;
}

// one table for every region: Buffer of bits, bit id set = drawn. ids: object number per object of the list, 0 = always
export async function tablesFor(regions, list, ids, count, g, cores) {
  const what = list.map((o, i) => i).filter((i) => ids[i] > NEVER), owner = [], boxes = []; for (const i of what) for (const b of list[i].parts) { owner.push(i); boxes.push(...b.min, ...b.max); }
  const seen = await sights({ eyes: regions.map((r) => eyesOf(r, g)), hide: g.hide, boxes, far: RULE.far, ...(cores && { cores }) });
  // a tile also shows what the tiles round it show: nobody can come between two eyes and see something that is not drawn
  const at = new Map(); regions.forEach((r, k) => { if (r.i !== undefined) { const n = r.i + ',' + r.j; (at.get(n) ?? at.set(n, []).get(n)).push(k); } });
  return regions.map((r, k) => { const by = [k], bits = Buffer.alloc(longs(count)); setBit(bits, 0); if (r.i !== undefined) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && Math.abs(a) + Math.abs(b) <= RULE.round / 4) { const n = [...(at.get((r.i + a) + ',' + (r.j + b)) ?? [])].sort((p, q) => Math.abs(regions[p].z - r.z) - Math.abs(regions[q].z - r.z))[0]; if (n !== undefined && !regions[n].nobody && Math.abs(regions[n].z - r.z) < 6) by.push(n); }
    for (const n of by) owner.forEach((i, w) => { if (seen[n][w]) setBit(bits, ids[i]); }); return bits; });
}

// ---- the whole step on the files of a map
// A map that has our tables already gets them anew (after helicopters were added, for example); the tables of anybody else stay as they are
const OURS = /\.VT\d{5}$/;
export const ours = (entries) => readStatics(entries.find((e) => /\.lsd$/i.test(e.name)).data).some((s) => OURS.test(s.name));
const without = (entries) => entries.map((e) => (/\.w3d$/i.test(e.name) && Buffer.from(e.data).includes('VT00000') ? { ...e, data: Buffer.concat(kids(Buffer.from(e.data)).filter((k) => { const h = k.t === 0 && kids(e.data, k.ds, k.de).find((q) => q.t === 0x1f); return !(h && /^VT\d{5}$/.test(text(e.data, h.ds + 8, 16))); }).map((k) => e.data.subarray(k.p, k.de))) } : e));
export async function fasterMap(entries, { flies = false, cores } = {}) {
  const again = ours(entries); if (again) entries = without(entries);
  const all0 = objectsOf(entries), { lsd, ground } = all0, list = all0.list.filter((o) => !OURS.test(o.name)); if (!ground || !list.some((o) => o.ground && o.box)) return { entries, report: { done: false, why: 'no ground was found in this map' } }; if (!again && readTables(lsd)) return { entries, report: { done: false, why: 'the map has its visibility tables already' } };
  const g = solidOf(list), tiles = tilesOf(g, flies), name = entries.find((e) => e.name.toLowerCase() === ground + '.w3d'), stem = ground.toUpperCase();
  // every object gets a number; what moves or has no model here is number 0, always drawn
  // Number 1 is what is never drawn, and never in a table: the tiles, and meshes only the game itself asks about
  let next = 2; const unseen = (o) => o.meshes.length > 0 && o.meshes.every((q) => q.m.attr & 0x1000), ids = list.map((o) => (!o.still || !o.box ? 0 : unseen(o) ? NEVER : next++)), rooms = list.flatMap((o, i) => (o.vis && o.box ? [{ i, x: [o.box.min[0], o.box.max[0]], y: [o.box.min[1], o.box.max[1]], z: o.box.min[2], top: o.box.max[2] + 3, end: o.box.max[2] + 4 }] : []));
  const regions = [...tiles, ...rooms], tables = await tablesFor(regions, list, ids, next, g, cores);
  // the tiles as meshes of the ground, two triangles each
  const tpl = { ...loadTemplates(KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d'), meshAttributes: TILE }, tileName = (i) => 'VT' + String(i).padStart(5, '0');
  const parts = tiles.map((q, i) => meshChunk({ name: tileName(i), container: stem, verts: [[q.x[0], q.y[0], q.z], [q.x[1], q.y[0], q.z], [q.x[1], q.y[1], q.z], [q.x[0], q.y[1], q.z]], tris: [[0, 1, 2], [0, 2, 3]], uvs: [[0, 0], [1, 0], [1, 1], [0, 1]], texture: null, surface: 0 }, tpl));
  // the tree. An object whose box is not known hangs on the first node, which holds the whole world
  const known = list.map((o, i) => i).filter((i) => list[i].box && list[i].still), slack = (b) => ({ min: b.min.map((v) => v - 0.2), max: b.max.map((v) => v + 0.2) }), all = [...known.map((i) => slack(list[i].box)), ...tiles.map((q) => slack({ min: [q.x[0], q.y[0], q.z], max: [q.x[1], q.y[1], q.z] }))];
  const world = boxOf([...all.flatMap((b) => [b.min, b.max]), ...list.filter((o) => o.box).flatMap((o) => [o.box.min, o.box.max])]), tree = cullingTreeFromBoxes(all, 6, { root: { min: world.min.map((v) => v - 200), max: world.max.map((v) => v + 200) }, userData: 0 }), node = new Map(known.map((i, k) => [i, tree.leafOf[k]]));
  const sector = new Map(rooms.map((r, k) => [r.i, tiles.length + k]));
  const records = list.flatMap((o, i) => { const raw = Buffer.from(o.s.raw), a = valueAt(raw, 0xdc2f95, 0), b = valueAt(raw, 0xdc2f95, 1); if (a < 0 || b < 0) throw new Error(o.name + ': its record has no visibility numbers'); raw.writeUInt32LE(ids[i], a); raw.writeUInt32LE((sector.get(i) ?? 0xffffffff) >>> 0, b); return [raw, link(node.get(i) ?? 0)]; });
  tiles.forEach((q, i) => { const p = 0x0c000000 + i * 0x100, raw = staticObject(stem + '.' + tileName(i), { ptrA: p, ptrB: p + 0x40, ptrC: p + 0x80, flags: 0x0011000f, id2: 0x50000 + i, objId: 0 }); raw.writeUInt32LE(NEVER, valueAt(raw, 0xdc2f95, 0)); raw.writeUInt32LE(i, valueAt(raw, 0xdc2f95, 1)); records.push(raw, link(tree.leafOf[known.length + i])); });
  const vis = chunk(0x4700, [chunk(0x34500000, Buffer.concat([micro(0, u32(0x00010001)), micro(2, u32(next)), micro(3, u32(regions.length))])), ...tables.flatMap((b, i) => { const z = pack(b); return [chunk(0x34500001, u32(i)), chunk(0x34500002, [chunk(1, u32(z.length)), chunk(3, z)], true)]; })], true);
  const swap = (b, want) => Buffer.concat(kids(b).map((k) => want(k) ?? b.subarray(k.p, k.de))), inside = (b, k) => b.subarray(k.ds, k.de);
  const out = swap(lsd, (k) => (k.t === 0x20000 ? chunk(k.t, swap(inside(lsd, k), (q) => (q.t === 0x4433220 ? chunk(q.t, [...kids(lsd, k.ds + q.ds, k.ds + q.de).filter((z) => z.t !== 0x4500 && z.t !== 0x4700).map((z) => lsd.subarray(z.p, z.de)), tree.chunk, vis], true) : null)), true) : k.t === 0x20001 ? chunk(k.t, swap(inside(lsd, k), (q) => (q.t === 0x6090609 ? chunk(q.t, swap(lsd.subarray(k.ds + q.ds, k.ds + q.de), (z) => (z.t === 0x770100 ? chunk(z.t, records, true) : null)), true) : null)), true) : null));
  const drawn = tables.slice(0, tiles.length).map((b) => { let n = 0; for (let i = 2; i < next; i++) if (getBit(b, i)) n++; return n; }).sort((a, b) => a - b);
  return { entries: entries.map((e) => (/\.lsd$/i.test(e.name) ? { ...e, data: out } : e === name ? { ...e, data: Buffer.concat([Buffer.from(e.data), ...parts]) } : e)), report: { done: true, objects: list.length, always: ids.filter((i) => !i).length, tiles: tiles.length, rooms: rooms.length, nodes: tree.nodeCount, usualShare: +(drawn[drawn.length >> 1] / (next - 2)).toFixed(2), worstShare: +(drawn.at(-1) / (next - 2)).toFixed(2), kilobytes: Math.round(vis.length / 1024) } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [from, to] = process.argv.slice(2); if (!to) { console.log('usage: node faster-map.mjs <map.mix> <out.mix>'); process.exit(2); }
  const t = Date.now(), r = await fasterMap(readMix(from).entries, { flies: process.argv.includes('--flies') }); if (r.report.done) { fs.mkdirSync(path.dirname(path.resolve(to)), { recursive: true }); writeMix(to, r.entries); } console.log('FASTER ' + JSON.stringify({ ...r.report, seconds: +((Date.now() - t) / 1000).toFixed(1) })); process.exitCode = r.report.done ? 0 : 1;
}
