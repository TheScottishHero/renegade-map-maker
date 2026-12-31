// indoors.mjs (31 Dec 2026, the owner: "a console was out on the map ... they should be in buildings not on map. We need power ups in the houses we create for
// people to go see and pickup"). Finds the places inside a built piece where something can stand: on a floor, under a roof, walls round it, nothing in the way, and
// a way in from outside that a soldier can walk. rooms(d) gives them for every house of a layout, in map numbers, best place first.
import { basePiece } from './base-pieces.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
import { isReal } from './real-pieces.mjs';
import { baseName } from './finishes.mjs';
import { spin, zero } from './effects.mjs';
export const RULE = { cell: 0.25, body: 0.32, step: 0.5, knee: 0.4, head: 1.65, roof: [2, 7.5], room: 0.6, apart: 1.6, wall: 9 };   // metres. room: free ground round the thing that stands there
const seen = new Map();
export function roomSpots(name) {
  const key = baseName(name); if (seen.has(key)) return seen.get(key); const out = []; seen.set(key, out);
  let T; try { T = drawnMeshes(basePiece(key, 'X')).flatMap((m) => m.tris.map((t) => t.map((v) => m.verts[v]))); } catch { return out; }
  const C = RULE.cell, all = T.flat(), lo = [0, 1].map((k) => all.reduce((s, p) => Math.min(s, p[k]), 1e9) - 1.5), hi = [0, 1].map((k) => all.reduce((s, p) => Math.max(s, p[k]), -1e9) + 1.5), W = Math.ceil((hi[0] - lo[0]) / C), H = Math.ceil((hi[1] - lo[1]) / C);
  if (W * H > 60000) return out;
  const up = Array.from({ length: W * H }, () => []), any = Array.from({ length: W * H }, () => []), cell = (x, y) => { const i = Math.floor((x - lo[0]) / C), j = Math.floor((y - lo[1]) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  for (const [a, b, c] of T) { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 1e-6) continue; const flat = n[2] / l > 0.85, N = Math.max(1, Math.ceil(Math.max(Math.hypot(...u), Math.hypot(...w)) / 0.13));
    for (let i = 0; i <= N; i++) for (let j = 0; i + j <= N; j++) { const p = [0, 1, 2].map((k) => a[k] + u[k] * i / N + w[k] * j / N), q = cell(p[0], p[1]); if (q < 0) continue; (flat ? up : any)[q].push(p[2]); if (flat) any[q].push(p[2]); } }
  const R = Math.ceil((RULE.body + 0.05) / C), round = []; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) if (Math.hypot(i, j) * C <= RULE.body + 0.02) round.push([i, j]);
  const inside = (i, j) => i >= 0 && j >= 0 && i < W && j < H, clear = (i, j, z, list = round) => list.every(([a, b]) => !inside(i + a, j + b) || !any[(j + b) * W + i + a].some((v) => v > z + RULE.knee && v < z + RULE.head));
  // walked from the outer edge at the height of the ground
  const floor = new Float32Array(W * H).fill(NaN), from = new Int32Array(W * H).fill(-1), far = new Int32Array(W * H), line = []; for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (i === 0 || j === 0 || i === W - 1 || j === H - 1) { floor[j * W + i] = 0; line.push(j * W + i); }
  for (let k = 0; k < line.length; k++) { const q = line[k], i = q % W, j = (q - i) / W, z = floor[q]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, r = y * W + x; if (!inside(x, y) || !Number.isNaN(floor[r])) continue; const f = Math.max(0, ...up[r].filter((v) => v <= z + RULE.step)); if (z - f > 1.2 || !clear(x, y, f)) continue; floor[r] = f; from[r] = q; far[r] = far[q] + 1; line.push(r); } }
  const shut = (i, j, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { for (let k = 1; k * C < RULE.wall; k++) { const x = i + a * k, y = j + b * k; if (!inside(x, y)) return false; if (any[y * W + x].some((v) => v > z + 0.9 && v < z + 1.6)) return true; } return false; }).length;
  const wide = []; { const r = Math.ceil(RULE.room / C); for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.hypot(i, j) * C <= RULE.room + 0.02) wide.push([i, j]); }
  const can = line.filter((q) => from[q] >= 0).map((q) => { const i = q % W, j = (q - i) / W, z = floor[q]; return { q, i, j, z }; }).filter(({ q, i, j, z }) => up[q].some((v) => Math.abs(v - z) < 0.05) && any[q].some((v) => v > z + RULE.roof[0] && v < z + RULE.roof[1]) && wide.every(([a, b]) => inside(i + a, j + b) && !any[(j + b) * W + i + a].some((v) => v > z + 0.12 && v < z + RULE.head)) && shut(i, j, z) >= 3);
  can.sort((a, b) => far[b.q] - far[a.q]);
  for (const { q, i, j, z } of can) { const x = lo[0] + (i + 0.5) * C, y = lo[1] + (j + 0.5) * C; if (out.some((s) => Math.hypot(s.at[0] - x, s.at[1] - y) < RULE.apart)) continue; let b = q; for (let k = 0; k < 7 && from[b] >= 0; k++) b = from[b]; const to = [lo[0] + (b % W + 0.5) * C - x, lo[1] + (Math.floor(b / W) + 0.5) * C - y]; out.push({ at: [+x.toFixed(2), +y.toFixed(2)], z: +z.toFixed(3), look: Math.atan2(to[1], to[0]) }); }   // look: the way somebody comes from
  return out;
}
// every house of a layout with room for something: { model, side, at, spots: [{ at, z, deg }] }. A console turned by deg shows its front to whoever comes in
export function rooms(d, base = () => false) {
  return (d.extra_models ?? []).filter((m) => m.at && isReal(m.model) && !m.below && Number.isFinite(m.z) && !base(...m.at)).map((m) => { const yaw = (m.yaw ?? 0) * Math.PI / 2, o = zero(m); return { model: m.model, scene: m.scene, side: Math.sign(m.at[0]), at: m.at, spots: roomSpots(m.model).map((s) => { const [dx, dy] = spin(yaw, ...s.at), a = s.look + yaw; return { at: [+(o.at[0] + dx).toFixed(2), +(o.at[1] + dy).toFixed(2)], z: +(o.z + s.z).toFixed(3), deg: Math.round(((a * 180 / Math.PI + 90) % 360 + 360) % 360) }; }) }; }).filter((r) => r.spots.length);
}
