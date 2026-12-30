// marked-picture.mjs (30 Dec 2026, the owner: "ensure it can read maps if someone was to place one on it as a picture"): somebody takes the picture of a map from above, puts a silo or a mark
// on it and hands it in. Where on the map is that?
// The picture is laid over our own pictures of the same map: the whole map from above, a base, a building (whole or cut out, bigger or smaller, .png or .jpg, with a window round it).
// What is different is the mark. We know where our camera stood, so the mark is a place on the ground. No AI: right to a metre or two.
// Why no AI: qwen3.5:9b was shown ten marked pictures of bases and named the right building twice. It gave nearly the same answer to all ten. So a picture we cannot lay over ours is turned away.
import { pixels } from './land-pictures.mjs';
export const GOOD = 0.72;
// ---- pictures as grids of grey cells
const grey = ({ w, h, rgb }) => { const g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = 0.3 * rgb[i * 3] + 0.59 * rgb[i * 3 + 1] + 0.11 * rgb[i * 3 + 2]; const s = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += g[y * w + x]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row; } } return { w, h, s }; };
const mean = ({ w, h, s }, x0, y0, x1, y1) => { x0 = Math.max(0, Math.min(w, Math.round(x0))); x1 = Math.max(0, Math.min(w, Math.round(x1))); y0 = Math.max(0, Math.min(h, Math.round(y0))); y1 = Math.max(0, Math.min(h, Math.round(y1))); const n = (x1 - x0) * (y1 - y0); return n > 0 ? (s[y1 * (w + 1) + x1] - s[y0 * (w + 1) + x1] - s[y1 * (w + 1) + x0] + s[y0 * (w + 1) + x0]) / n : 0; };
const grid = (p, cell) => { const w = Math.floor(p.w / cell), h = Math.floor(p.h / cell), v = new Float32Array(Math.max(0, w * h)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) v[y * w + x] = mean(p, x * cell, y * cell, (x + 1) * cell, (y + 1) * cell); return { w, h, v }; };
// how alike they are where they lie on each other: 1 = the same
function alike(a, b, dx, dy, least) { const x0 = Math.max(0, dx), x1 = Math.min(a.w, dx + b.w), y0 = Math.max(0, dy), y1 = Math.min(a.h, dy + b.h), n = (x1 - x0) * (y1 - y0); if (x1 <= x0 || y1 <= y0 || n < least) return -1; let sa = 0, sb = 0, aa = 0, bb = 0, ab = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const p = a.v[y * a.w + x], q = b.v[(y - dy) * b.w + x - dx]; sa += p; sb += q; aa += p * p; bb += q * q; ab += p * q; } const va = aa - sa * sa / n, vb = bb - sb * sb / n; return va > n && vb > n ? (ab - sa * sb / n) / Math.sqrt(va * vb) : -1; }
// where our picture lies in theirs: { scale: their points for one of ours, x, y: where our corner is }
export function layOver(ours, theirs) {
  const A = grey(ours), B = grey(theirs), fit = [theirs.w / ours.w, theirs.h / ours.h], C = ours.w / 40; let top = [];
  for (let s = Math.min(...fit) * 0.3; s <= Math.max(...fit) * 3; s *= 1.05) { const a = grid(A, C), b = grid(B, C * s); if (b.w < 8 || b.h < 6 || b.w > 220) continue; const least = 0.55 * Math.min(a.w * a.h, b.w * b.h); if (least < 60) continue; let best = [-1]; for (let dy = -b.h; dy < a.h; dy++) for (let dx = -b.w; dx < a.w; dx++) { const v = alike(a, b, dx, dy, least); if (v > best[0]) best = [v, s, dx * C, dy * C]; } top.push(best); }
  top = top.sort((p, q) => q[0] - p[0]).slice(0, 6);
  for (const [cells, near] of [[80, 0.04], [160, 0.015], [300, 0.006]]) { const c = ours.w / cells, a = grid(A, c); top = top.map(([, s0, X, Y]) => { let best = [-1]; for (let k = -3; k <= 3; k++) { const s = s0 * (1 + k * near), b = grid(B, c * s), least = 0.5 * Math.min(a.w * a.h, b.w * b.h); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const px = Math.round(X / c) + dx, py = Math.round(Y / c) + dy, v = alike(a, b, px, py, least); if (v > best[0]) best = [v, s, px * c, py * c]; } } return best; }).filter((q) => q[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 3); }
  return top[0] ? { alike: +top[0][0].toFixed(3), scale: top[0][1], x: -top[0][2] * top[0][1], y: -top[0][3] * top[0][1] } : { alike: 0 };
}
// what is on theirs and not on ours. Every mark: its middle and size in points of our picture
export function marksOn(ours, theirs, lay) {
  const c = 3, W = Math.floor(ours.w / c), H = Math.floor(ours.h / c), at = (p, x, y, r) => { const o = [0, 0, 0]; let n = 0; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < p.w && j < p.h) { const q = (j * p.w + i) * 3; o[0] += p.rgb[q]; o[1] += p.rgb[q + 1]; o[2] += p.rgb[q + 2]; n++; } return n ? o.map((v) => v / n) : null; }, A = [], B = [], cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = (x + 0.5) * c, v = (y + 0.5) * c, b = at(theirs, lay.x + u * lay.scale, lay.y + v * lay.scale, 1.5 * lay.scale); A.push(at(ours, u, v, 1.5)); B.push(b); cells.push(b ? 1 : 0); }
  // their picture may be lighter, darker or tinted: each colour is brought to ours first
  const k = [0, 1, 2].map((q) => { const l = A.map((a, i) => (B[i] ? [a[q], B[i][q]] : null)).filter(Boolean), m = (j) => l.reduce((s, p) => s + p[j], 0) / l.length, ma = m(0), mb = m(1); let ab = 0, bb = 0; for (const [a, b] of l) { ab += (a - ma) * (b - mb); bb += (b - mb) ** 2; } const g = Math.max(0.5, Math.min(2, bb ? ab / bb : 1)); return [g, ma - g * mb]; });
  // a small slip of the pictures shows at every edge: the best of the nine cells round it counts
  const D = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!B[i]) continue; const b = B[i].map((v, q) => v * k[q][0] + k[q][1]); let d = 1e9; for (let j = -1; j <= 1; j++) for (let e = -1; e <= 1; e++) { const a = A[(y + j) * W + x + e]; if (a && x + e >= 0 && x + e < W) d = Math.min(d, Math.max(...a.map((v, q) => Math.abs(v - b[q])))); } D[i] = d; }
  const usual = [...D].filter((_, i) => B[i]).sort((a, b) => a - b), noise = usual[Math.floor(usual.length * 0.9)] ?? 0, limit = Math.max(38, noise * 2.5), seen = new Uint8Array(W * H), out = [];
  for (let i = 0; i < D.length; i++) { if (seen[i] || D[i] < limit) continue; const todo = [i], got = []; seen[i] = 1; while (todo.length) { const n = todo.pop(), x = n % W, y = (n - x) / W; got.push([x, y]); for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b, m = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && !seen[m] && D[m] >= limit) { seen[m] = 1; todo.push(m); } } }
    const xs = got.map((p) => p[0]), ys = got.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.max(...ys) + 1; if (got.length < 5 || Math.min(x1 - x0, y1 - y0) < 2) continue; if (x1 - x0 > W * 0.5 || y1 - y0 > H * 0.6) continue; out.push({ x: (x0 + x1) / 2 * c, y: (y0 + y1) / 2 * c, w: (x1 - x0) * c, h: (y1 - y0) * c, points: got.length }); }
  return { marks: out.sort((a, b) => b.w * b.h - a.w * a.h), limit: Math.round(limit), usual: Math.round(noise) };
}
// a written word beside a mark is no mark of its own: small spots close to a big one go with it, and long flat ones are writing
export function chosenMarks(marks) { const real = marks.filter((m) => Math.max(m.w / m.h, m.h / m.w) < 2.6), list = real.length ? real : marks, out = []; for (const m of list) if (m.w * m.h > list[0].w * list[0].h * 0.18 && !out.some((o) => Math.hypot(o.x - m.x, o.y - m.y) < Math.max(o.w, o.h) + 24)) out.push(m); return out.slice(0, 4); }

// the point of the ground a point of our picture shows. cam: { eye, look }; w, h: the size of the picture; solid: the map as base-spots.mjs reads it
export function groundUnder({ eye, look }, w, h, [px, py], solid) {
  const unit = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], f = unit(look.map((v, i) => v - eye[i])), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), F = w * 0.95, d = unit(f.map((v, k) => v + r[k] * (px - w / 2) / F - u[k] * (py - h / 2) / F));
  if (d[2] > -0.02) return null; let [x, y, z] = eye; const flat = Math.hypot(d[0], d[1]), step = Math.min(0.5 / Math.max(flat, 0.01), 4);
  for (let n = 0; n < 6000 && z > -400; n++) { const X = x + d[0] * step, Y = y + d[1] * step, Z = z + d[2] * step, hit = solid.column(X, Y, (t) => t.owner.up).filter((q) => q.z <= z + 6 && q.z >= Z).sort((a, b) => b.z - a.z)[0];   /* 6: a cliff can rise that much from one step to the next */ if (hit) return [X, Y, hit.z]; [x, y, z] = [X, Y, Z]; } return null;
}
// file: the picture that was handed in. ours: our own pictures [{ file, cam }]. Gives { marks: [{ at }] } in metres, or { why }
export function readMarks(file, ours, solid) {
  const theirs = pixels(file); let best = null; for (const p of ours) { const im = pixels(p.file), lay = layOver(im, theirs); if (!best || lay.alike > best.lay.alike) best = { p, im, lay }; if (lay.alike > 0.95) break; }
  if (!best || best.lay.alike < GOOD) return { strange: true, alike: best?.lay.alike ?? 0 };
  const { p, im, lay } = best, marks = chosenMarks(marksOn(im, theirs, lay).marks).map((m) => ({ at: groundUnder(p.cam, im.w, im.h, [m.x, m.y], solid)?.slice(0, 2).map((v) => +v.toFixed(1)) })).filter((m) => m.at);
  return { alike: lay.alike, shows: p.shows, marks, ...(!marks.length && { why: 'nothing is drawn on this picture: it is the same as ours' }) };
}
