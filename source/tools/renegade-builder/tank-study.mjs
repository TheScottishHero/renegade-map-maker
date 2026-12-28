// tank-study.mjs (27 Dec 2026, the owner: "Improve the map layouts tunnels etc for tanks learn new things"). Drives a tank from base to base over a FINISHED
// map, the game's own or ours, and measures the ride: how wide, how many separate ways, how much under a roof, where two tanks cannot pass.
// 28 Dec: on a grid of 1 m. With 2 m a tunnel 10.5 m clear counted as 9 and every map seemed to have a squeeze of 55 m.
// It measures only. No layout of another map is taken over.
//   node tank-study.mjs <map.mix> [more.mix]
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { readMap } from './sound-check.mjs';
const G = 1, HEAD = 3.4, UP = 0.6, WIDE = 2.1, PASS = 4.5;   // half a tank with room to steer; two tanks side by side: 4.2 m each and 0.6 m between them
const GDI = /^mg(wep|ref|bar|agt|hq)/i, NOD = /^mn(ref|str|hnd|obl|air)/i;   // power plants are left out: one model serves both teams

// the cheapest ride over spots 0..n-1, from any of starts to any of goal. around(id) -> [[id, cost], ...]. Spots wait in a row of boxes, one per G of cost.
// 28 Dec: the costs were kept in a Float32Array. A rounded cost can fall into the box before its own, and then the spot was passed over and the way was lost
export function cheapest(n, starts, goal, around) {
  const cost = new Float64Array(n).fill(1e9), from = new Int32Array(n).fill(-1), boxes = [], put = (id, c, f) => { if (c >= cost[id]) return; cost[id] = c; from[id] = f; (boxes[Math.floor(c / G)] ??= []).push(id); };
  for (const id of starts) put(id, 0, -1);
  for (let k = 0; k < boxes.length; k++) for (let s = 0; s < (boxes[k]?.length ?? 0); s++) { const id = boxes[k][s]; if (Math.floor(cost[id] / G) !== k) continue; if (goal.has(id)) { const path = []; for (let c = id; c >= 0; c = from[c]) path.push(c); return { m: cost[id], path: path.reverse() }; } for (const [to, c] of around(id)) put(to, cost[id] + c, id); }
  return null;
}
export function study(mix, { squeezes = false } = {}) {
  const { tris, objects, names } = readMap(mix), mean = (re) => { const l = objects.filter((o) => re.test(o.model)); return l.length ? [0, 1].map((k) => l.reduce((s, o) => s + o.at[k], 0) / l.length) : null; }, A = mean(GDI), B = mean(NOD);
  if (!A || !B) return { why: 'no two bases found' };
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const t of tris.list) if (t.owner === 0 && t.solid) { x0 = Math.min(x0, t.lo[0]); x1 = Math.max(x1, t.hi[0]); y0 = Math.min(y0, t.lo[1]); y1 = Math.max(y1, t.hi[1]); }
  const nx = Math.ceil((x1 - x0) / G), ny = Math.ceil((y1 - y0) / G), X = (i) => x0 + (i + 0.5) * G, Y = (j) => y0 + (j + 0.5) * G, steep = new Map();
  // upright faces: a fence or a wall is missed by a look from above
  for (const t of tris.list) { if (!t.solid) continue; const u = t.v[1].map((q, k) => q - t.v[0][k]), v = t.v[2].map((q, k) => q - t.v[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (!l || Math.abs(n[2]) / l > 0.5 || t.hi[2] - t.lo[2] < 0.5) continue;
    const long = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(...t.v[a].map((q, k) => q - t.v[b][k])))), S = Math.max(1, Math.ceil(long / (0.7 * G))), put = new Set();
    for (let a = 0; a <= S; a++) for (let b = 0; b <= S - a; b++) { const p = [0, 1, 2].map((k) => t.v[0][k] + (a * u[k] + b * v[k]) / S), i = Math.floor((p[0] - x0) / G), j = Math.floor((p[1] - y0) / G), id = i + j * nx; if (put.has(id + '|' + Math.floor(p[2]))) continue; put.add(id + '|' + Math.floor(p[2])); (steep.get(id) ?? steep.set(id, []).get(id)).push(p[2]); } }
  const nodes = [], at = new Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const h = tris.column(X(i), Y(j), (t) => t.solid), id = i + j * nx, list = []; at[id] = list;
    for (let k = 0; k < h.length; k++) { const next = h.slice(k + 1).find((q) => q.z > h[k].z + 0.4), roof = next ? next.z - h[k].z : 1e9; if (roof < HEAD || h[k + 1]?.z - h[k].z < 0.05) continue; if ((steep.get(id) ?? []).some((z) => z > h[k].z + 0.8 && z < h[k].z + 3)) continue; const n = { i, j, z: h[k].z, roof: roof < 25, own: h[k].t.owner, id: nodes.length }; list.push(n); nodes.push(n); }
  }
  const next = (n, di, dj) => { const i = n.i + di, j = n.j + dj; if (i < 0 || j < 0 || i >= nx || j >= ny) return null; return at[i + j * nx].find((q) => Math.abs(q.z - n.z) <= UP * G * (di && dj ? 1.4 : 1) && (q.own === n.own || q.own === 0 || n.own === 0) && !(q.own !== n.own && Math.abs(q.z - n.z) > 0.6)) ?? null; };
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  // how far each spot is from the nearest thing a tank cannot drive on
  const free = new Float32Array(nodes.length).fill(1e9); let q = []; for (const n of nodes) if (D8.some(([a, b]) => !next(n, a, b))) { free[n.id] = G / 2; q.push(n); }
  while (q.length) { const w = []; for (const n of q) for (const [a, b] of D8) { const m = next(n, a, b); if (!m) continue; const v = free[n.id] + G * (a && b ? 1.414 : 1); if (v < free[m.id] - 0.01) { free[m.id] = v; w.push(m); } } q = w; }
  const start = (p) => nodes.filter((n) => free[n.id] >= PASS && Math.hypot(X(n.i) - p[0], Y(n.j) - p[1]) < reach), reach = Math.min(90, 0.3 * Math.hypot(A[0] - B[0], A[1] - B[1]));
  const route = (r, shut) => {   // the shortest ride for something r metres each way
    const goal = new Set(start(B).filter((n) => !shut.has(n.id)).map((n) => n.id)), way = cheapest(nodes.length, start(A).filter((n) => !shut.has(n.id)).map((n) => n.id), goal, (id) => { const out = []; for (const [a, b] of D8) { const m = next(nodes[id], a, b); if (m && free[m.id] >= r && !shut.has(m.id)) out.push([m.id, G * (a && b ? 1.414 : 1) * (1 + 1.2 / free[m.id])]); } return out; });
    return way && { m: way.m, path: way.path.map((id) => nodes[id]) };
  };
  // separate ways: take the shortest, close its middle part, look again
  const ways = [], shut = new Set();
  while (ways.length < 6) {
    const w = route(WIDE, shut); if (!w) break; const P = w.path, L = P.length, real = P.slice(1).reduce((s, n, k) => s + Math.hypot(n.i - P[k].i, n.j - P[k].j) * G, 0), wide = P.map((n) => 2 * free[n.id]).sort((a, b) => a - b), run = (f) => { let best = 0, now = 0; for (const n of P) { now = f(n) ? now + G * 1.1 : 0; best = Math.max(best, now); } return Math.round(best); };
    if (ways.length && real > ways[0].m * 2.2) break;
    ways.push({ m: Math.round(real), narrowest: Math.round(wide[0]), usual: Math.round(wide[L >> 1]), onlyOneTank: Math.round(100 * P.filter((n) => free[n.id] < PASS).length / L), oneTankRun: run((n) => free[n.id] < PASS), roofed: Math.round(100 * P.filter((n) => n.roof).length / L), roofRun: run((n) => n.roof), roofWide: Math.round(Math.min(99, ...P.filter((n) => n.roof).map((n) => 2 * free[n.id]))), middle: [P[L >> 1]].map((n) => [Math.round(X(n.i)), Math.round(Y(n.j))])[0] });
    if (squeezes) { let k = 0; while (k < L) { if (free[P[k].id] >= PASS) { k++; continue; } let e = k; while (e + 1 < L && free[P[e + 1].id] < PASS) e++; if ((e - k) * G >= 10) { const by = {}; for (const n of P.slice(k, e + 1)) tris.near([X(n.i), Y(n.j), n.z + 1.5], 5, (t) => t.solid && t.owner > 0, (t) => { by[names[t.owner].split(' at ')[0]] = 1; return false; }); ways.at(-1).squeeze = [...(ways.at(-1).squeeze ?? []), { from: [X(P[k].i), Y(P[k].j)].map(Math.round), to: [X(P[e].i), Y(P[e].j)].map(Math.round), m: Math.round((e - k) * G * 1.1), roof: P[(k + e) >> 1].roof, by: Object.keys(by).slice(0, 7).join(' ') }]; } k = e + 1; } }
    const mid = P.slice(Math.floor(L * 0.36), Math.ceil(L * 0.64)); const K = Math.round(14 / G); for (let m = 0; m < mid.length; m += 2) for (let c = mid[m], a = -K; a <= K; a++) for (let b = -K; b <= K; b++) { if (a * a + b * b > K * K + 1 || !at[(c.i + a) + (c.j + b) * nx]) continue; for (const n of at[(c.i + a) + (c.j + b) * nx]) if (Math.abs(n.z - c.z) < 6) shut.add(n.id); }
  }
  return { bases: Math.round(Math.hypot(A[0] - B[0], A[1] - B[1])), drivable: Math.round(nodes.filter((n) => free[n.id] >= WIDE).length * G * G / 100) / 100 + ' ha', ways };
}
// what nine of the game's own maps gave (27 Dec): Field, Islands, Walls, Volcano, Mesa, City, Canyon, Complex, Hourglass. Numbers only
export const GAME = { usual: 18, onlyOneTank: 5, oneTankRun: 21, ways: 3 };   // the middle of 24 ways; oneTankRun is the longest of them all
// the same in words, with what to do about it. For the model on this computer: a finished map only, and advice, never a pass or a fail
export function rideReport(mix) {
  const r = study(mix, { squeezes: true }); if (r.why) return { ok: false, why: r.why };
  const w = r.ways, tips = [];
  if (!w.length) tips.push('no tank gets from one base to the other. This map must be made again');
  if (w.length === 1) tips.push('there is one way for tanks. Ask for another road, or for a twin tunnel');
  for (const [i, q] of w.entries()) if (q.oneTankRun > GAME.oneTankRun) tips.push('way ' + (i + 1) + ': two tanks cannot pass for ' + q.oneTankRun + ' m. In the way: ' + ([...new Set((q.squeeze ?? []).flatMap((s) => s.by.split(' ')).filter(Boolean))].slice(0, 5).join(', ') || 'the rock itself'));
  return { ok: w.length > 0, says: w.length + ' separate ways for tanks from base to base', game: 'in the game\'s own maps: ' + GAME.ways + ' ways, usually ' + GAME.usual + ' m wide, room for two tanks on ' + (100 - GAME.onlyOneTank) + ' % of the way',
    ways: w.map((q) => ({ metres: q.m, usually: q.usual + ' m wide', roomForTwoTanks: 100 - q.onlyOneTank + ' %', longestSqueeze: q.oneTankRun + ' m', underARoof: q.roofed + ' %' })), tips };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) for (const f of process.argv.slice(2).filter((a) => a !== '--where')) { let r; try { r = study(f, { squeezes: process.argv.includes('--where') }); } catch (e) { r = { why: e.message.slice(0, 120) }; } console.log(path.basename(f), JSON.stringify(r).replace(/\{"m"/g, '\n   {"m"').replace(/\{"from"/g, '\n        {"from"')); }
