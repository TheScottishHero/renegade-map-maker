// piece-gaps.mjs (27 Dec 2026, the owner: "ensure there's no gaps in textures"): looks at a built piece from all round, and from inside its rooms, along
// thousands of lines. The first face a line meets must show its front. If it shows its back, the game draws nothing there: a gap you see through.
//   node piece-gaps.mjs                 every built piece          node piece-gaps.mjs crashed-ship
import { fileURLToPath } from 'node:url';
import { PIECES, basePiece } from './base-pieces.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
// where somebody stands inside a piece: x, y, height of the eye
export const INSIDE = { castle: [[0, 0, 1.8], [-9, 2, 2], [-8, -12.5, 1.8], [6, -14, 1.8], [0, -8, 1.8], [0, -13, 9.2], [12, 0, 9.2], [0, -4, 9.2], [-5, 3, 9.2]],
  reactor: [[0, 0, 1.8], [-10, 2, 2.5], [-5, -11, 1.8], [6, -14, 1.8], [0, -8, 1.8], [-9, 12, 9.2], [8, -4, 9.2], [0, -14, 9.2]], station: [[0, 0, 1.8], [-9, 2, 2], [9, -3, 1.8], [-6, -9, 1.8], [6, -13, 1.8], [-8, -12, 6.8], [8, -8, 6.8], [5, 7.5, 1.8], [-12, 15, 1.8]], temple: [[0, 0, 1.8], [-9, 2, 2], [-8, -11, 1.8], [6, -14, 1.8], [0, -8, 1.8], [0, -15, 9.2], [12, 0, 9.2], [2.5, -0.5, 12.4], [-2.5, 2, 12.4], [7, -7, 12.4]],
  'radio-dish': [[0, 0, 1.8], [-10, 2, 2.5], [-8, -11, 1.8], [6, -14, 1.8], [0, -8, 1.8], [-9, 12, 9.2], [8, -4, 9.2], [0, -14, 9.2]], forge: [[0, 0, 1.8], [-9, 2, 2], [9, -3, 1.8], [-6, -9, 1.8], [6, -13, 1.8], [-8, -12, 6.8], [8, -8, 6.8], [5, 11, 1.8], [-12, 15, 1.8]], 'launch-pad': [[0, 0, 1.8], [-10, 2, 2.5], [9, -3, 1.8], [-8, -11, 1.8], [6, -14, 1.8], [0, -8, 1.8], [-9, 12, 9.2], [8, -8, 9.2], [0, -14, 9.2]], 'crashed-ship': [[-4.5, -11.5, 1.8], [4.5, -7, 1.8], [0, -15, 2.4], [-3, -1, 1.8], [3, 1.5, 1.2], [0, 9, 1.8], [-5, 12, 2.5], [0, 17, 1.8], [-5, 20, 1.8], [4.5, 22, 3]] };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
export function gaps(name, { eyes = 26, lines = 500, inside = INSIDE[name] ?? [], buffer } = {}) {
  const T = []; for (const m of drawnMeshes(buffer ?? basePiece(name, 'X'))) for (const t of m.tris) { const [a, b, c] = t.map((i) => m.verts[i]), e1 = sub(b, a), e2 = sub(c, a), n = cross(e1, e2), area = Math.hypot(...n); if (area > 1e-7) T.push({ a, e1, e2, n: n.map((v) => v / area), two: !!((m.attr ?? 0) & 0x2000) }); }
  const P = T.flatMap((t) => [t.a, t.a.map((v, k) => v + t.e1[k]), t.a.map((v, k) => v + t.e2[k])]), lo = [0, 1, 2].map((k) => P.reduce((s, p) => Math.min(s, p[k]), 1e9)), hi = [0, 1, 2].map((k) => P.reduce((s, p) => Math.max(s, p[k]), -1e9));
  const mid = lo.map((v, k) => (v + hi[k]) / 2), r = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2 + 3, bad = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ground = Math.max(0, lo[2]), look = [...Array.from({ length: eyes }, (_, i) => ({ eye: [mid[0] + r * Math.cos(i * 2.4 + 0.21), mid[1] + r * Math.sin(i * 2.4 + 0.21), ground + [1.7, 4, hi[2] + 5][i % 3]] })), ...inside.map((eye) => ({ eye, in: true }))]; let seen = 0;
  for (const { eye, in: room } of look) for (let k = 0; k < lines * (room ? 2 : 1); k++) {
    let d; if (room) { const u = rnd() * 6.2832, z = rnd() * 1.8 - 0.9, q = Math.sqrt(1 - z * z); d = [q * Math.cos(u), q * Math.sin(u), z]; } else { d = sub([0, 1, 2].map((c) => lo[c] + rnd() * (hi[c] - lo[c])), eye); const l = Math.hypot(...d); d = d.map((v) => v / l); }
    let near = d[2] < 0 ? (ground + 0.02 - eye[2]) / d[2] : 1e9, front = 1e9; const floor = near;
    for (const t of T) { const f = dot(t.n, d); if (Math.abs(f) < 1e-3) continue; const h = cross(d, t.e2), det = dot(t.e1, h), w = sub(eye, t.a), u = dot(w, h) / det; if (u < -1e-5 || u > 1.00001) continue; const q = cross(w, t.e1), v = dot(d, q) / det; if (v < -1e-5 || u + v > 1.00001) continue; const l = dot(t.e2, q) / det; if (l < 0.02) continue; if (f < 0 || t.two) front = Math.min(front, l); else near = Math.min(near, l); }
    if (Math.min(front, near) >= floor) continue; seen++; if (near < floor && near < front - 0.06) bad.push({ from: eye.map((v) => +v.toFixed(1)), at: eye.map((v, c) => +(v + d[c] * near).toFixed(2)) });
  }
  return { name, seen, gaps: bad.length, bad: bad.length > Math.max(4, seen * 0.0008), where: bad.slice(0, 6) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const want = process.argv.slice(2); let n = 0;
  for (const name of want.length ? want : Object.keys(PIECES)) { try { const r = gaps(name); if (r.bad) { n++; console.log(name, r.gaps + ' of ' + r.seen, JSON.stringify(r.where.map((w) => w.at))); } else if (want.length) console.log(name, r.gaps + ' lines at an edge, no gaps in', r.seen); } catch (e) { console.log(name, 'cannot be read:', e.message); } }
  if (!want.length) console.log(Object.keys(PIECES).length + ' pieces, ' + n + ' with gaps'); process.exitCode = n ? 1 : 0;
}
