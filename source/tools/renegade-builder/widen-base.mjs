// widen-base.mjs (28 Dec 2026): makes room in both bases of the game's own Hourglass for a repair pad behind the main defence. In the GDI base: The two western buildings go D metres west, the two eastern ones D metres east, and the cliffs behind them go with them, so that every
// building keeps its distance to its wall. The stock map is only read; the result is a new map with a new name.
//   node widen-base.mjs <the stock C&C_Hourglass.mix> <out.mix> [map name]
// Use the .mix itself: unpacking turns the \ in the names of the light pictures (mp_hrglas+\28.dds) into _, and then the game finds none of them
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readMix, writeMix } from './mix-lib.mjs';
import { placeMeshMatrix, translateMesh } from './w3d-move.mjs';
import { addTurrets, KIND } from './turrets.mjs';

export const D = 12, GROUND = -3.55;
// at: where our pad lies. from: where the working one lies in Glacier Flying, whose parts are used
export const PADS = {
  GDI: { at: [1, -148], from: [97.5, -80.8], body: 'MGREP^BODY', lamps: 'MGREP_AG_1', node: 1560001, files: ['mgrep_ag_1.w3d', 'rep^gdi_pad.dds'] },
  NOD: { at: [4.2, 135.5], from: [-75.2, 86.2], body: 'MNREP^NOD', lamps: 'MNREP_AG_1', node: 1560003, files: ['mnrep_ag_1.w3d', 'rep^nod_pad.dds'] },
};
const X = [-12, 1.5], Y = [[-113, 0], [-121.5, 8.5 / 19], [-132, 1], [-209, 1], [-215, 1]];   // nothing solid stands between the two X lines south of the tower
const line = (v, p) => { if (v >= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (v >= p[i][0]) return p[i][1] + (p[i - 1][1] - p[i][1]) * (v - p[i][0]) / (p[i - 1][0] - p[i][0]); return p.at(-1)[1]; };
// beside the tower the ground is cut out to fit its concrete, so there nothing moves within 10.5 m of the middle; further south the middle opens between the X lines
const beside = (x) => Math.sign(x) * Math.min(1, Math.max(0, (Math.abs(x) - 10.5) / 11.5)), open = (x) => (x <= X[0] ? -1 : x >= X[1] ? 1 : -1 + 2 * (x - X[0]) / (X[1] - X[0]));
// the cliff behind the buildings is widened over its whole width, or its rock would be a stretched one in the middle
const REAR = 40, rear = (x) => Math.max(-1, Math.min(1, x / REAR));
const CUTS = [-REAR, -22, -12, -10.5, 1.5, 10.5, 22, REAR];
const south = (x, y) => { const u = Math.min(1, Math.max(0, (-121.5 - y) / 10.5)); const w = Math.min(1, Math.max(0, (-209 - y) / 6)); return D * line(y, Y) * ((beside(x) * (1 - u) + open(x) * u) * (1 - w) + rear(x) * w); };
// the Nod base: Hand of Nod west, tower of the Airstrip east, their walls with them. The runway behind, the Refinery and the Power Plant stay where they are
const YN = [[109, 0], [118.5, 9.5 / 17], [126, 1], [145, 1], [150, 1], [154.5, 1], [172, 1]], XN = [2.6, 18.5], CUTSN = [-60, -53, -22, -10.5, 2.6, 10.5, 18.5, 22, 53, 60], ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const north = (x, y) => {
  if (y <= 109) return 0; const front = y < 118.5 ? 9.5 / 17 * ramp(y, 109, 118.5) : 9.5 / 17 + 7.5 / 17 * ramp(y, 118.5, 126), u = ramp(y, 118.5, 126), gap = x <= XN[0] ? -1 : x >= XN[1] ? 1 : -1 + 2 * (x - XN[0]) / (XN[1] - XN[0]);
  const inner = 1 - ramp(y, 145, 154.5), outer = 1 - ramp(y, 150, 172), far = ramp(Math.abs(x), 53, 60); return D * front * (beside(x) * (1 - u) + gap * u) * (inner * (1 - far) + outer * far);
};
export const field = (x, y) => (y < 0 ? south(x, y) : north(x, y));
const FRONT = Y[0][0], NFRONT = YN[0][0], calm = (lo, hi) => lo >= FRONT - 1e-3 && hi <= NFRONT + 1e-3;   // between the two bases nothing moves
// the two main defences, and the turrets Nod has from the start, stay
const stays = (x, y) => (y < 0 ? Math.abs(x) < 12 && y > -125 : (Math.abs(x) < 8 && y < 120) || y < 112);
export const shift = (x, y) => (stays(x, y) ? 0 : field(x, y));
export const back = (x, y) => { let lo = x - D - 1, hi = x + D + 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (m + field(m, y) < x) lo = m; else hi = m; } return (lo + hi) / 2; };

// ---- chunks
export const kids = (b, s = 0, e = b.length) => { const o = []; for (let p = s; p + 8 <= e;) { const r = b.readUInt32LE(p + 4), z = r & 0x7fffffff; if (p + 8 + z > e) throw Error('a chunk runs over its parent'); o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de: p + 8 + z, c: r >>> 31 }); p += 8 + z; } return o; };
export const chunk = (t, body, c = 0) => { const h = Buffer.alloc(8); h.writeUInt32LE(t, 0); h.writeUInt32LE((body.length | (c ? 0x80000000 : 0)) >>> 0, 4); return Buffer.concat([h, body]); };
export const u32s = (a) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeUInt32LE(v >>> 0, i * 4)); return b; }, f32s = (a) => { const b = Buffer.alloc(a.length * 4); a.forEach((v, i) => b.writeFloatLE(v, i * 4)); return b; };
export const text = (b, s, e) => b.toString('latin1', s, e).split('\0')[0];
export const F = (b, o, n) => Array.from({ length: n }, (_, i) => b.readFloatLE(o + i * 4));
export const chain = (b, ids) => { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kids(b, s, e).find((q) => q.t === id); if (!k) throw Error('no chunk ' + id.toString(16)); out.push(k); s = k.ds; e = k.de; } return out; };
export const micros = (b, k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o.push({ id: b[q], n: b[q + 1], o: q + 2 }); return o; };
// replaces the bytes from..to inside the chunks of `up` (outermost first) and corrects their lengths
export const splice = (b, up, from, to, bytes) => { const out = Buffer.concat([b.subarray(0, from), bytes, b.subarray(to)]); for (const k of up) { const r = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((r & 0x7fffffff) + bytes.length - (to - from)) | (r & 0x80000000)) >>> 0, k.p + 4); } return out; };

// ---- one terrain mesh: cut, moved, written again
export const lerp = (a, b, t) => { const o = new Map(); for (const [k, w] of a) o.set(k, w * (1 - t)); for (const [k, w] of b) o.set(k, (o.get(k) ?? 0) + w * t); return o; };
export const readMesh = (b, m) => { const K = kids(b, m.ds, m.de), h = K.find((k) => k.t === 0x1f), V = K.find((k) => k.t === 2), T = K.find((k) => k.t === 0x20); return { K, attr: b.readUInt32LE(h.ds + 4), name: text(b, h.ds + 8, h.ds + 24), verts: Array.from({ length: (V.de - V.ds) / 12 }, (_, i) => F(b, V.ds + i * 12, 3)), tris: Array.from({ length: (T.de - T.ds) / 32 }, (_, i) => [0, 4, 8].map((q) => b.readUInt32LE(T.ds + i * 32 + q))) }; };
export const near = (p) => p.map((v) => Math.round(v * 500)).join();
function cutMesh(M) {   // -> polygons { from: triangle, ring: [{ p, w }] }
  const cut = (polys, axis, at) => polys.flatMap((g) => { const s = g.ring.map((q) => q.p[axis] - at); if (s.every((v) => v <= 1e-3) || s.every((v) => v >= -1e-3)) return [g]; const A = [], B = []; g.ring.forEach((q, i) => { const r = g.ring[(i + 1) % g.ring.length], a = s[i], c = s[(i + 1) % s.length]; if (a <= 1e-3) A.push(q); if (a >= -1e-3) B.push(q); if ((a > 1e-3 && c < -1e-3) || (a < -1e-3 && c > 1e-3)) { const flip = near(q.p) > near(r.p), [m, n, ma, na] = flip ? [r, q, c, a] : [q, r, a, c], t = ma / (ma - na), x = { p: m.p.map((v, k) => v + (n.p[k] - v) * t), w: lerp(m.w, n.w, t) }; x.p[axis] = at; A.push(x); B.push(x); } }); return [A, B].filter((r) => r.length > 2).map((ring) => ({ from: g.from, ring })); });
  return M.tris.flatMap((t, from) => { let g = [{ from, ring: t.map((i) => ({ p: [...M.verts[i]], w: new Map([[i, 1]]) })) }]; const ys = t.map((i) => M.verts[i][1]); if (calm(Math.min(...ys), Math.max(...ys))) return g; for (const [y] of [...Y, ...YN]) g = cut(g, 1, y); return g.flatMap((q) => { const v = q.ring.map((r) => r.p[1]); return calm(Math.min(...v), Math.max(...v)) ? [q] : (Math.min(...v) < 0 ? CUTS : CUTSN).reduce((l, x) => cut(l, 0, x), [q]); }); });
}
// points of other faces that lie on an edge are put into it, or the edge would open when it bends
function sew(polys, points) { for (const g of polys) { if (calm(Math.min(...g.ring.map((q) => q.p[1])) - 0.01, Math.max(...g.ring.map((q) => q.p[1])) + 0.01)) continue; const ring = []; g.ring.forEach((a, i) => { const b = g.ring[(i + 1) % g.ring.length], d = b.p.map((v, k) => v - a.p[k]), L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; ring.push(a); if (L < 1e-4) return; const lo = [0, 1, 2].map((k) => Math.min(a.p[k], b.p[k]) - 0.03), hi = [0, 1, 2].map((k) => Math.max(a.p[k], b.p[k]) + 0.03); const on = points.filter((p) => p.every((v, k) => v >= lo[k] && v <= hi[k])).map((p) => [d.reduce((s, v, k) => s + v * (p[k] - a.p[k]), 0) / L, p]).filter(([t, p]) => t * Math.sqrt(L) > 0.04 && (1 - t) * Math.sqrt(L) > 0.04 && Math.hypot(...p.map((v, k) => v - a.p[k] - d[k] * t)) < 0.03).sort((q, r) => q[0] - r[0]); for (const [t, p] of on) ring.push({ p: [...p], w: lerp(a.w, b.w, t), put: true }); }); g.sewn = ring.length > g.ring.length; g.ring = ring; } }
export function writeMesh(b, m, M, polys, { move = (x, y) => [x + field(x, y), y], top = -2.3, shade = null } = {}) {   // shade: { name, uv, light }: a new picture of the shadows for the faces marked lit
  const verts = [], index = new Map(), tris = [], from = [], lit = [], add = (q) => { const k = near(q.p) + '|' + [...q.w].filter(([, w]) => w > 1e-6).map(([i, w]) => i + ':' + w.toFixed(4)).sort().join() + (q.lit ? '|lit' : ''); if (!index.has(k)) { index.set(k, verts.length); verts.push(q); } return index.get(k); };
  for (const g of polys) { let R = g.ring; if (g.sewn) { const n = R.length, mid = { p: [0, 1, 2].map((k) => R.reduce((s, q) => s + q.p[k] / n, 0)), w: new Map() }; for (const q of R) for (const [i, w] of q.w) mid.w.set(i, (mid.w.get(i) ?? 0) + w / n); if (g.lit) mid.lit = true; if (R[0].c) mid.c = R[0].c; const c = add(mid); R.forEach((q, i) => { tris.push([c, add(q), add(R[(i + 1) % n])]); from.push(g.from); }); } else for (let i = 1; i + 1 < R.length; i++) { tris.push([add(R[0]), add(R[i]), add(R[i + 1])]); from.push(g.from); } while (lit.length < tris.length) lit.push(!!g.lit); }
  const P = verts.map(({ p }) => [...move(p[0], p[1]), p[2]]), nOld = M.verts.length, tOld = M.tris.length, mixed = (at, n) => (v) => { const o = Array(n).fill(0); for (const [i, w] of v.w) at(i).forEach((x, k) => { o[k] += x * w; }); return o; };
  // a texture that lies flat on the ground is laid on it again, so the wider middle is not a stretched one
  const flat = (uv) => { if (!M.tris.some((t) => t.every((i) => M.verts[i][2] < top))) return null; const use = uv.map((q, i) => [q, M.verts[i]]).filter(([, v]) => v[2] < top), span = Math.max(...uv.map((q) => q[0])) - Math.min(...uv.map((q) => q[0])); if (span < 1.5 || use.length < 6) return null; const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], R = [[0, 0], [0, 0], [0, 0]]; for (const [q, v] of use) { const a = [v[0], v[1], 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) S[i][j] += a[i] * a[j]; for (let j = 0; j < 2; j++) R[i][j] += a[i] * q[j]; } } for (let i = 0; i < 3; i++) { const d = S[i][i]; for (let j = 0; j < 3; j++) S[i][j] /= d; for (let j = 0; j < 2; j++) R[i][j] /= d; for (let k = 0; k < 3; k++) if (k !== i) { const f = S[k][i]; for (let j = 0; j < 3; j++) S[k][j] -= f * S[i][j]; for (let j = 0; j < 2; j++) R[k][j] -= f * R[i][j]; } } const fit = (x, y) => [0, 1].map((j) => R[0][j] * x + R[1][j] * y + R[2][j]); return Math.max(...use.map(([q, v]) => Math.hypot(...fit(v[0], v[1]).map((f, j) => f - q[j])))) < 0.06 ? fit : null; };
  const stats = { laid: 0 }; let pics = null, onLight = false;
  const one = (k, sib) => {
    if (k.t === 0x2a || k.t === 0x30) return b.subarray(k.p, k.de);   // materials and picture names
    if (shade && (k.t === 0x25 || k.t === 0x26)) { const l = kids(b, k.ds, k.de).find((c) => c.t === 0x30), names = l ? kids(b, l.ds, l.de).map((x) => { const q = kids(b, x.ds, x.de).find((c) => c.t === 0x32); return q ? text(b, q.ds, q.de) : ''; }) : []; pics = names.some((q) => shade.light.test(q)) ? { names, l } : null; const K = kids(b, k.ds, k.de), o = chunk(k.t, Buffer.concat(K.map((c) => { if (pics && c.t === 0x28) { const h = Buffer.from(b.subarray(c.p, c.de)); h.writeUInt32LE(names.length + 1, 8 + 12); return h; } if (pics && c.t === 0x30) { const T = kids(b, c.ds, c.de), like = T[names.findIndex((q) => shade.light.test(q))], info = kids(b, like.ds, like.de).filter((q) => q.t !== 0x32).map((q) => b.subarray(q.p, q.de)); return chunk(0x30, Buffer.concat([b.subarray(c.ds, c.de), chunk(0x31, Buffer.concat([chunk(0x32, Buffer.from(shade.name + '\0', 'latin1')), ...info]), like.c)]), c.c); } return one(c, K); })), k.c); pics = null; return o; }
    if (k.t === 0x48 && pics) { const K = kids(b, k.ds, k.de), id = K.find((c) => c.t === 0x49); onLight = !!id && shade.light.test(pics.names[b.readUInt32LE(id.ds)] ?? ''); const o = chunk(k.t, Buffer.concat(K.map((c) => { if (onLight && c.t === 0x49) return chunk(0x49, u32s(from.map((f, i) => (lit[i] ? pics.names.length : b.readUInt32LE(c.de - c.ds === 4 ? c.ds : c.ds + f * 4))))); return one(c, K); })), k.c); onLight = false; return o; }
    if ([0x23, 0x24, 0x25, 0x26, 0x38, 0x48].includes(k.t)) { const K = kids(b, k.ds, k.de); return chunk(k.t, Buffer.concat(K.map((c) => one(c, K))), k.c); }   // old files do not always mark a container: the mark stays as it was
    const n = k.de - k.ds, same = () => b.subarray(k.p, k.de), perVert = [0x03, 0x4a, 0x3b, 0x3c, 0x3e, 0x39].includes(k.t), perTri = [0x3a, 0x49].includes(k.t);
    if (k.t === 0x1f) { const h = Buffer.from(b.subarray(k.ds, k.de)); h.writeUInt32LE(tris.length, 40); h.writeUInt32LE(P.length, 44); const lo = [0, 1, 2].map((a) => Math.min(...P.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...P.map((p) => p[a]))), c = lo.map((v, a) => (v + hi[a]) / 2); [...lo, ...hi, ...c, Math.max(...P.map((p) => Math.hypot(...p.map((v, a) => v - c[a]))))].forEach((v, i) => h.writeFloatLE(v, 76 + i * 4)); return chunk(k.t, h); }
    if (k.t === 2) return chunk(k.t, f32s(P.flat()));
    if (k.t === 3) return chunk(k.t, f32s(verts.flatMap((v) => { const q = mixed((i) => F(b, k.ds + i * 12, 3), 3)(v), l = Math.hypot(...q) || 1; return q.map((x) => x / l); })));
    if (k.t === 0x22) return chunk(k.t, u32s(verts.map((_, i) => i)));
    if (k.t === 0x20) return chunk(k.t, Buffer.concat(tris.map((t, i) => { const [p, q, r] = t.map((j) => P[j]), u = q.map((v, a) => v - p[a]), w = r.map((v, a) => v - p[a]); let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...N); N = l > 1e-9 ? N.map((v) => v / l) : F(b, k.ds + from[i] * 32 + 16, 3); return Buffer.concat([u32s(t), b.subarray(k.ds + from[i] * 32 + 12, k.ds + from[i] * 32 + 16), f32s([...N, N.reduce((s, v, a) => s + v * p[a], 0)])]); })));
    if (k.t === 0x4b) return chunk(k.t, u32s(tris.flatMap((_, i) => [i * 3, i * 3 + 1, i * 3 + 2])));
    if (k.t === 0x4a) {
      const byFace = sib.find((c) => c.t === 0x4b), uv = Array.from({ length: n / 8 }, (_, i) => F(b, k.ds + i * 8, 2));
      if (byFace) return chunk(k.t, f32s(tris.flatMap((t, i) => { const id = [0, 1, 2].map((q) => b.readUInt32LE(byFace.ds + from[i] * 12 + q * 4)), old = M.tris[from[i]]; return t.flatMap((j) => { const o = [0, 0]; for (const [v, w] of verts[j].w) uv[id[old.indexOf(v)]].forEach((x, a) => { o[a] += x * w; }); return o; }); })));
      if (uv.length !== nOld) throw Error(M.name + ': ' + uv.length + ' texture points for ' + nOld + ' corners');
      if (onLight) return chunk(k.t, f32s(verts.flatMap((v, i) => (v.lit ? shade.uv(P[i][0], P[i][1]) : mixed((q) => uv[q], 2)(v))))); const fit = flat(uv); if (fit) stats.laid++; return chunk(k.t, f32s(verts.flatMap((v, i) => (fit && P[i][2] < top ? fit(P[i][0], P[i][1]) : mixed((q) => uv[q], 2)(v)))));
    }
    if (perVert && n === 4 && k.t === 0x39) return same();
    if (perVert) { if (n !== nOld * 4) throw Error(M.name + ': chunk ' + k.t.toString(16) + ' has ' + n + ' bytes'); if (k.t === 0x39) return chunk(k.t, Buffer.concat(verts.map((v) => { const i = [...v.w].sort((q, r) => r[1] - q[1])[0][0]; return b.subarray(k.ds + i * 4, k.ds + i * 4 + 4); }))); return chunk(k.t, Buffer.concat(verts.map((v) => Buffer.from(mixed((i) => [...b.subarray(k.ds + i * 4, k.ds + i * 4 + 4)], 4)(v.c ? { w: v.c } : v).map((x) => Math.max(0, Math.min(255, Math.round(x)))))))); }
    if (perTri) { if (n === 4) return same(); if (n !== tOld * 4) throw Error(M.name + ': chunk ' + k.t.toString(16) + ' has ' + n + ' bytes'); return chunk(k.t, Buffer.concat(from.map((f) => b.subarray(k.ds + f * 4, k.ds + f * 4 + 4)))); }
    if (k.t === 0x90) return tree(tris, P, k.c);
    if ([0x0c, 0x28, 0x29, 0x2c, 0x2d, 0x2e, 0x2f, 0x32, 0x33].includes(k.t)) return same();
    throw Error(M.name + ': unknown chunk ' + k.t.toString(16));
  };
  const body = Buffer.concat(M.K.map((k) => one(k, M.K))); return { data: chunk(0, body, m.c), tris: tris.length, stats };
}
export function tree(tris, P, mark) {
  const box = (ids) => { const p = ids.flatMap((i) => tris[i].map((j) => P[j])); return [0, 1, 2].map((a) => Math.min(...p.map((q) => q[a]))).concat([0, 1, 2].map((a) => Math.max(...p.map((q) => q[a])))); }, nodes = [], order = [], mid = tris.map((t) => [0, 1, 2].map((a) => t.reduce((s, j) => s + P[j][a], 0) / 3));
  (function make(ids) { const me = nodes.length, B = box(ids); nodes.push(null); if (ids.length <= 4) { nodes[me] = [B, (order.length | 0x80000000) >>> 0, ids.length]; order.push(...ids); return me; } const a = [0, 1, 2].sort((p, q) => B[q + 3] - B[q] - B[p + 3] + B[p])[0], s = [...ids].sort((p, q) => mid[p][a] - mid[q][a]), h = s.length >> 1, l = make(s.slice(0, h)), r = make(s.slice(h)); nodes[me] = [B, l, r]; return me; })(tris.map((_, i) => i));
  return chunk(0x90, Buffer.concat([chunk(0x91, u32s([nodes.length, tris.length, 0, 0, 0, 0, 0, 0])), chunk(0x92, u32s(order)), chunk(0x93, Buffer.concat(nodes.map(([B, l, r]) => Buffer.concat([f32s(B), u32s([l, r])]))))]), mark);
}
// B_WIRE and BARBCOLL: the wire round the Barracks; HIDE_: a hidden block in the Refinery's doorway. The hidden panels (0x1040) only served the table of what is seen
const SHELL = /^(M[GN][A-Z]{3}[\^#]|B_WIRE|BARBCOLL|HIDE_|FOOTVEH)/, PANEL = 0x1040;
export function widenTerrain(b, pads = []) {
  const top = kids(b), all = top.filter((k) => k.t === 0).map((k) => ({ k, M: readMesh(b, k) })), land = all.filter(({ M }) => M.attr !== PANEL && !SHELL.test(M.name) && !/^(FOOTBLCK|FRNTBLCK)/.test(M.name)), bent = new Set(land.filter(({ M }) => M.verts.some((v) => field(v[0], v[1]) !== 0)));
  const cut = new Map([...bent].map((m) => [m, cutMesh(m.M)])), points = [...new Map([...[...cut.values()].flat().flatMap((g) => g.ring.map((q) => q.p)), ...land.filter((m) => !bent.has(m)).flatMap(({ M }) => M.verts)].filter((p) => p[1] < FRONT + 1 || p[1] > NFRONT - 1).map((p) => [near(p), p])).values()];
  const log = { cut: {}, moved: {}, points: points.length }, parts = [];
  for (const k of top) {
    if (k.t === 0) { const m = all.find((q) => q.k === k), name = m.M.name; if (bent.has(m)) { const g = cut.get(m); sew(g, points); const r = writeMesh(b, k, m.M, g); log.cut[name] = m.M.tris.length + ' -> ' + r.tris + (r.stats.laid ? ', texture laid again' : ''); parts.push(r.data); continue; }
      const c = [0, 1].map((a) => (Math.min(...m.M.verts.map((v) => v[a])) + Math.max(...m.M.verts.map((v) => v[a]))) / 2);
      const dx = !SHELL.test(name) ? 0 : /^MNHND/.test(name) ? -D : /^MNATR/.test(name) && c[1] < 150 ? D : /^M[GN]AGD|^FOOTVEH/.test(name) || c[1] > -125 ? 0 : c[0] < 0 ? -D : D;
      if (dx) { const own = Buffer.from(b.subarray(k.p, k.de)); translateMesh(own, { ds: 8, de: own.length }, dx, 0, 0); log.moved[name] = dx; parts.push(own); continue; }
      parts.push(b.subarray(k.p, k.de)); continue; }
    if (k.t === 0x700 && pads.length) { parts.push(...pads.map((q) => q.data)); const K = kids(b, k.ds, k.de); parts.push(chunk(0x700, Buffer.concat(K.map((c) => { if (c.t !== 0x702) return b.subarray(c.p, c.de); const Q = kids(b, c.ds, c.de), n = b.readUInt32LE(Q[0].ds), h = Buffer.from(b.subarray(Q[0].ds, Q[0].de)); h.writeUInt32LE(n + pads.length, 0); const more = pads.map((q) => { const e = Buffer.alloc(36); e.write(q.name, 4, 'latin1'); return chunk(0x704, e); }); return chunk(0x702, Buffer.concat([chunk(0x703, h), ...Q.slice(1).map((q) => b.subarray(q.p, q.de)), ...more]), c.c); })), k.c)); continue; }
    parts.push(b.subarray(k.p, k.de));
  }
  return { data: Buffer.concat(parts), log };
}
// the body of the pad out of Glacier Flying, stood on our ground the way it stands there, flat sides to the buildings
export function padBody(glacier, pad, model = 'MP_HRGLAS') {
  for (const k of kids(glacier)) { if (k.t !== 0) continue; const M = readMesh(glacier, k); if (M.name !== pad.body) continue; const own = Buffer.from(glacier.subarray(k.p, k.de)), R = pad.R ?? [[1, 0, 0], [0, 1, 0], [0, 0, 1]], c = [0, 1].map((a) => (Math.min(...M.verts.map((v) => v[a])) + Math.max(...M.verts.map((v) => v[a]))) / 2), low = Math.min(...M.verts.map((v) => v[2]));
    placeMeshMatrix(own, 8, own.length, R, [pad.at[0] - (R[0][0] * c[0] + R[0][1] * c[1]), pad.at[1] - (R[1][0] * c[0] + R[1][1] * c[1]), (pad.z ?? GROUND) - low]); const h = kids(own, 8).find((q) => q.t === 0x1f); own.fill(0, h.ds + 24, h.ds + 40); own.write(model, h.ds + 24, 'latin1'); return { data: own, name: model + '.' + pad.body, low }; }
  throw Error('no repair pad in Glacier Flying');
}
// ---- the level files: every stored place in the base goes with what it belongs to
const ROUTE = {   // the first points of a way, one for each stored point
  1500102: [[38.2, -179.4], [38.4, -175.7], [36.2, -171.9], [31, -169.8], [22, -169.5], [10, -169.3], [-2, -168.8], [-10, -166], [-15, -160], [-17, -152], [-17.2, -144], [-17.3, -137], [-17.3, -131], [-17.4, -126], [-17.4, -120], [-17.2, -113]],
  1500068: [[37, -142.4], [25, -138], [3, -131]], 1500078: [[37, -143], [26, -143.5], [15.2, -144]],
  1500039: [[-25.6, 195], [-25.5, 190], [-25, 185], [-24, 180], [-23, 173], [-24, 168], [-23, 162], [-22, 155], [-17, 151.5], [-8, 151.5], [1, 151.3], [10, 150.3], [17.5, 146], [21.5, 139], [21.5, 130], [18, 121], [13.5, 110.5]],
  1500021: [[14, 151], [19.5, 146], [21.5, 138], [21.5, 129.5], [18, 120], [14.5, 110.5]],
};
const inBase = (x, y, z) => !calm(y, y) && Math.abs(y) < 300 && Math.abs(x) < 200 && z > -30 && z < 100;
export function moveLevel(src, log = {}) {
  const b = Buffer.from(src), count = (n) => { log[n] = (log[n] ?? 0) + 1; }, vec = (o, n) => { const [x, y, z] = F(b, o, 3); if (inBase(x, y, z)) { const d = shift(x, y); if (d) { b.writeFloatLE(x + d, o); count(n); } } }, mat = (o, n) => { const x = b.readFloatLE(o + 12), y = b.readFloatLE(o + 28), z = b.readFloatLE(o + 44); if (inBase(x, y, z)) { const d = shift(x, y); if (d) { b.writeFloatLE(x + d, o + 12); count(n); } } };
  // a box grows to hold everything that was in it, wherever that went
  const box = (o, n) => { const [x, y, z, ex, ey] = F(b, o, 5); if (!(ex >= 0 && ey >= 0 && Math.abs(x) < 1e4 && !calm(y - ey, y + ey))) return; const s = []; for (const q of [y - ey, y + ey, ...[...Y, ...YN].map(([v]) => v).filter((v) => v > y - ey && v < y + ey)]) for (const p of [x - ex, x + ex]) { s.push([p, field(p, q)]); } const lo = Math.min(...s.filter(([p]) => p < x || ex === 0).map(([p, d]) => p + d)), hi = Math.max(...s.filter(([p]) => p > x || ex === 0).map(([p, d]) => p + d)); if (Number.isFinite(lo + hi)) { b.writeFloatLE((lo + hi) / 2, o); b.writeFloatLE((hi - lo) / 2, o + 12); count(n); } };
  const paths = {}; (function walk(s, e, up) { for (const k of kids(b, s, e)) { if (k.c) { if (k.t !== 0x4700) walk(k.ds, k.de, k.t); continue; } if (k.t === 0x4290219) { const m = micros(b, k), node = b.readUInt32LE(m.find((q) => q.id === 3).o); if (ROUTE[node]) m.filter((q) => q.id === 4).forEach((q, i) => { if (ROUTE[node][i]) paths[b.readUInt32LE(q.o)] = ROUTE[node][i]; }); } } })(0, b.length);
  (function walk(s, e, up) { for (const k of kids(b, s, e)) {
    if (k.c) { if (k.t !== 0x4700) walk(k.ds, k.de, k.t); continue; }
    if (k.t === 0x104 && up === 0x101) { const m = micros(b, k)[0]; if (m?.n === 28) box(m.o, 'boxes of the lookup trees'); }
    if (k.t === 0x1060654 || k.t === 0x1060643) for (const m of micros(b, k)) if (m.id === 1) { if (m.n === 24) box(m.o, 'walking areas'); else if (m.n === 12) vec(m.o, 'walking points'); }
    if (k.t === 0x4290112) { const m = micros(b, k), id = b.readUInt32LE(m.find((q) => q.id === 1).o), p = m.find((q) => q.id === 3).o; if (paths[id]) { paths[id].forEach((v, i) => b.writeFloatLE(v, p + i * 4)); count('drive points laid anew'); } else vec(p, 'drive points'); }
    if (k.t === 0x555040) for (const m of micros(b, k)) if (m.id === 2 && m.n === 48) mat(m.o, 'objects');
    if (k.t === 0x2157101) for (const m of micros(b, k)) if (m.id === 0 && m.n === 48) mat(m.o, 'lamps');
    if (k.t === 0x3c7f88ce) for (const m of micros(b, k)) if (m.id === 2 && m.n === 48) mat(m.o, 'spawn points');
    if (k.t === 0x3703bcbf) for (const m of micros(b, k)) if (m.id === 1 && m.n === 60) vec(m.o + 36, 'zones');
    if (k.t === 0xc56bd31) for (const m of micros(b, k)) if ((m.id === 1 && m.n === 12) || (m.id === 3 && m.n === 16)) vec(m.o, 'buildings');
    if (k.t === 0x219044 || k.t === 0x219043) for (const m of micros(b, k)) if ([1, 6].includes(m.id) && m.n === 48) mat(m.o, 'factory door and harvester dock');
  } })(0, b.length);
  return b;
}
function heights(b) {   // the coarse height table is read back from where the ground came from
  const [H] = chain(b, [0x20000, 0x4433221, 0x1060635, 0x106063d]).slice(-1), [a, v] = kids(b, H.ds, H.de), m = micros(b, a), w = b.readUInt32LE(m[0].o), h = b.readUInt32LE(m[1].o), lo = F(b, m[3].o, 3), hi = F(b, m[4].o, 3), old = Buffer.from(b.subarray(v.ds, v.de)); if (old.length !== w * h * 4) return;
  const dx = (hi[0] - lo[0]) / w, dy = (hi[1] - lo[1]) / h; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const y = lo[1] + (j + 0.5) * dy; if (calm(y, y)) continue; const q = Math.max(0, Math.min(w - 1, Math.floor((back(lo[0] + (i + 0.5) * dx, y) - lo[0]) / dx))); b.writeFloatLE(old.readFloatLE((j * w + q) * 4), v.ds + (j * w + i) * 4); }
}
// a record out of another map, with its own numbers renewed
export const renew = (rec, base) => { const seen = new Map(), fresh = (v) => { if (!seen.has(v)) seen.set(v, base + seen.size * 8); return seen.get(v); }; const o = Buffer.from(rec); (function walk(s, e) { for (const k of kids(o, s, e)) { if (k.c) { walk(k.ds, k.de); continue; } if (k.t === 0x100100) { o.writeUInt32LE(fresh(o.readUInt32LE(k.ds)), k.ds); continue; } if (![0x660055, 0x555040, 0xc56bd8c, 0x367a68a4, 0x255f4723, 0x7ceeb2f].includes(k.t)) continue; for (const m of micros(o, k)) if (m.n === 4 && !(k.t === 0x660055 && m.id === 6)) { const v = o.readUInt32LE(m.o); if (v >= 60000000 && v < 1000000000) o.writeUInt32LE(fresh(v), m.o); } } })(0, o.length); return { data: o, fresh }; };
const STATICS = [0x20001, 0x6090609, 0x770100];
function addStatics(b, glacier) {
  const up = chain(b, STATICS), G = chain(glacier, STATICS).at(-1), list = kids(glacier, G.ds, G.de).filter((k) => k.t === 0x770101), made = []; let n = 0;
  for (const [want, name, pad] of Object.values(PADS).flatMap((q) => [['GLACIERT2.' + q.body, 'MP_HRGLAS.' + q.body, q], [q.lamps, q.lamps, q]])) {
    const k = list.find((r) => glacier.subarray(r.ds, r.de).includes(Buffer.from(want + '\0', 'latin1'))); if (!k) throw Error('no ' + want + ' in Glacier Flying'); const { data } = renew(glacier.subarray(k.p, k.de), 295000000 + 4000 * n++);
    const trail = (function find(s, e, t) { for (const c of kids(data, s, e)) { if (c.t === 0x555040) return [...t, c]; if (c.c) { const r = find(c.ds, c.de, [...t, c]); if (r) return r; } } return null; })(0, data.length, []), leaf = trail.at(-1), body = Buffer.concat(micros(data, leaf).map((m) => { let v = Buffer.from(data.subarray(m.o, m.o + m.n)); if (m.id === 1) v = Buffer.from(name + '\0', 'latin1'); if (m.id === 2) { const t = F(v, 0, 12); if (name === pad.lamps) { t[3] = pad.at[0]; t[7] = pad.at[1]; t[11] = GROUND + 0.12; } v = f32s(t); } return Buffer.concat([Buffer.from([m.id, v.length]), v]); }));
    made.push(splice(data, trail, leaf.ds, leaf.de, body), chunk(0x770102, chunk(0x200, u32s([0])), 1));
  }
  return splice(b, up, up.at(-1).de, up.at(-1).de, Buffer.concat(made));
}
// What a repair pad needs before it heals (RepairBayGameObj in the game's published source):
//   1. the controller, of the right team; 2. its definition, which is not in the standard game: <map name>.ddb has to bring it;
//   3. a zone of the kind Vehicle_Repair on the pad: the controller takes the nearest one, and mends every vehicle in it that has a driver of its team
export function addRepairZone(b, glacier, pad, nr) {
  const LIST = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], G = chain(glacier, LIST).at(-1), box = (d, k) => micros(d, kids(d, kids(d, k.ds, k.de).find((q) => q.t === 0x100101).ds, k.de).find((q) => q.t === 0x3703bcbf)).find((m) => m.id === 1).o;
  const rec = kids(glacier, G.ds, G.de).filter((k) => k.t === 0x40122).find((k) => { const [x, y] = F(glacier, box(glacier, k) + 36, 2); return Math.hypot(x - pad.from[0], y - pad.from[1]) < 2; }); if (!rec) throw Error('no repair zone in Glacier Flying');
  const { data } = renew(glacier.subarray(rec.p, rec.de), (pad.numbers ?? 297000000) + nr * 100000), whole = kids(data)[0], o = box(data, whole), z = data.readFloatLE(o + 44) - 0.1; f32s([...pad.at, (pad.z ?? GROUND) + z]).copy(data, o + 36); if (pad.R) { const B = F(data, o, 9); f32s([0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [0, 1, 2].reduce((q, k) => q + pad.R[i][k] * B[k * 3 + j], 0)))).copy(data, o); }
  (function walk(s, e) { for (const k of kids(data, s, e)) { if (k.c) walk(k.ds, k.de); else if (k.t === 0x364ca02f) data.writeUInt32LE(pad.node + 1, micros(data, k).find((m) => m.id === 3).o); } })(0, data.length);
  const up = chain(b, LIST); return splice(b, up, up.at(-1).de, up.at(-1).de, data);
}
// the game does not go by the name of the file: the level file says which layout and which definitions belong to it
export function nameInside(b, name) { const [k] = chain(b, [0x3c51c460]), m = micros(b, k).find((q) => q.id === 1), v = Buffer.from(name + '.lsd\0', 'latin1'); return splice(b, [k], m.o - 2, m.o + m.n, Buffer.concat([Buffer.from([1, v.length]), v])); }
export function addRepairBay(b, glacier, pad, nr) {
  const LIST = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], SCRIPTS = [0x3c51c461, 0x40000, 0x36a82eab], G = chain(glacier, LIST).at(-1), deep = (d, s, e, t) => { for (const c of kids(d, s, e)) { if (c.t === t) return c; if (c.c) { const r = deep(d, c.ds, c.de, t); if (r) return r; } } return null; }, at = (d, k) => micros(d, deep(d, k.ds, k.de, 0xc56bd31)).find((m) => m.id === 1).o;
  const rec = kids(glacier, G.ds, G.de).filter((k) => k.t === 0x40145).find((k) => { const o = at(glacier, k); return Math.hypot(glacier.readFloatLE(o) - pad.from[0], glacier.readFloatLE(o + 4) - pad.from[1]) < 2; }); if (!rec) throw Error('no such repair bay in Glacier Flying');
  const { data, fresh } = renew(glacier.subarray(rec.p, rec.de), (pad.numbers ? pad.numbers + 5000 : 296000000) + nr * 100000), root = { ds: 0, de: data.length }; for (const m of micros(data, deep(data, 0, data.length, 0xc56bd31))) { if (m.id === 1 || m.id === 3) f32s([...pad.at, (pad.z ?? GROUND) + 0.1]).copy(data, m.o); }
  const def = micros(data, deep(data, 0, data.length, 0x364ca02f)); data.writeUInt32LE(pad.node, def.find((m) => m.id === 3).o);
  const S = chain(glacier, SCRIPTS).at(-1), own = glacier.readUInt32LE(deep(glacier, rec.ds, rec.de, 0x100100).ds), mine = kids(glacier, S.ds, S.de).filter((k) => k.c && kids(glacier, k.ds, k.de).some((l) => micros(glacier, l).some((m) => m.id === 4 && m.n === 4 && glacier.readUInt32LE(m.o) === own))); if (mine.length !== 1) throw Error('the repair bay has ' + mine.length + ' scripts, 1 was expected');
  const scr = Buffer.from(glacier.subarray(mine[0].p, mine[0].de)); for (const l of kids(scr, 8)) for (const m of micros(scr, l)) if (m.n === 4 && [3, 4].includes(m.id)) scr.writeUInt32LE(fresh(scr.readUInt32LE(m.o)), m.o);
  let up = chain(b, LIST), out = splice(b, up, up.at(-1).de, up.at(-1).de, data); up = chain(out, SCRIPTS); out = splice(out, up, up.at(-1).de, up.at(-1).de, scr); return out;
}
export const TOWERS = [[-25.5, -117.5], [25.5, -117.5]];   // one on each side of the Advanced Guard Tower, behind the low walls; the lanes on both sides of it stay free
// an unpacked map with the true names of its pictures again: a file name cannot hold a \, so unpacking wrote _ for it
export function unpacked(folder) {
  const files = readdirSync(folder).filter((f) => !/^\./.test(f)).map((n) => ({ name: n, data: readFileSync(path.join(folder, n)) })), real = new Map();
  for (const f of files) if (/\.w3d$/i.test(f.name)) for (const [n] of f.data.toString('latin1').matchAll(/[\w+\-^#&!@~.]+\\[\w+\-^#&!@~]+(?=\.tga)/gi)) real.set(n.replace('\\', '_').toLowerCase() + '.dds', n.toLowerCase() + '.dds');
  return files.map((f) => ({ ...f, name: real.get(f.name.toLowerCase()) ?? f.name }));
}
export function widen(mix, glacierFolder, name, { towers = true } = {}) {   // mix: a .mix, or the files of one from unpacked()
  const source = Array.isArray(mix) ? mix : readMix(mix).entries, own = (n) => source.find((e) => e.name.toLowerCase() === n.toLowerCase()).data, read = (d, n) => readFileSync(path.join(d, readdirSync(d).find((f) => f.toLowerCase() === n.toLowerCase()))), log = {}, gl = (n) => read(glacierFolder, n), stock = source.map((e) => e.name);
  const land = widenTerrain(own('mp_hrglas.w3d'), Object.values(PADS).map((q) => padBody(gl('glaciert2.w3d'), q))), second = widenTerrain(own('mp_hrglas_emis.w3d')); log.terrain = land.log; log.second = second.log;   // the second file holds what is not seen but felt: the wall players walk against
  log.level = {}; log.things = {};
  let lsd = moveLevel(own('C&C_Hourglass.lsd'), log.level); heights(lsd);
  { const up = chain(lsd, [0x20000, 0x4433220]), V = kids(lsd, up.at(-1).ds, up.at(-1).de).find((k) => k.t === 0x4700); lsd = splice(lsd, up, V.p, V.de, Buffer.alloc(0)); }   // the table of what is seen from where was made for the narrow base: with it, walls would vanish. The map is small enough without
  lsd = addStatics(lsd, gl('C&C_Glacier_Flying.lsd')); let ldd = moveLevel(own('C&C_Hourglass.ldd'), log.things); Object.values(PADS).forEach((q, i) => { ldd = addRepairZone(addRepairBay(ldd, gl('C&C_Glacier_Flying.ldd'), q, i), gl('C&C_Glacier_Flying.ldd'), q, i); });
  if (towers) { const t = addTurrets(ldd, TOWERS.map(([x, y]) => ({ team: 'GDI', pos: [x, y, GROUND] })), () => {}); ldd = t.data; log.towers = TOWERS; }
  const files = stock.map((f) => ({ name: f.replace(/^c&c_hourglass(?=\.)/i, name), data: /\.lsd$/i.test(f) ? lsd : /\.ldd$/i.test(f) ? ldd : /^mp_hrglas\.w3d$/i.test(f) ? land.data : /^mp_hrglas_emis\.w3d$/i.test(f) ? second.data : own(f) }));
  for (const f of [...Object.values(PADS).flatMap((q) => q.files), ...(towers ? KIND.GDI.model_files : [])]) if (!files.some((q) => q.name.toLowerCase() === f.toLowerCase())) files.push({ name: f, data: gl(f) });
  files.find((f) => /\.ldd$/i.test(f.name)).data = nameInside(ldd, name); files.push({ name: name + '.ddb', data: gl('C&C_Glacier_Flying.ddb') });
  return { files, log };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mix, out, name = 'C&C_HourglassPad'] = process.argv.slice(2), r = widen(mix, fileURLToPath(new URL('../game-data/mixes/C&C_Glacier_Flying__Data', import.meta.url)), name); writeMix(out, r.files); console.log(JSON.stringify({ out: path.basename(out), files: r.files.length, ...r.log }, null, 1));
}
