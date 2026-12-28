// valley.mjs (27 Dec 2026, from the owner's own drawing): ground that falls from both bases to a lake in the middle, a river through it, and the river a
// waterfall feeds. N.valley = { depth, from, to, ends: [y0, y1], fade, river: { half, bank, depth, y: [y0, y1] }, lake: { c, rx, ry, bank, depth }, streams: [{ path, half, bank, depth }] }
// x is counted from the middle line; both sides are the same. The water lies SURFACE under the banks and is not solid: soldiers wade, tanks drive through.
export const SURFACE = 0.9;
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const seg = (path, x, y) => { let d = 1e9; for (let i = 0; i + 1 < path.length; i++) { const [ax, ay] = path[i], [bx, by] = path[i + 1], l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; d = Math.min(d, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); } return d; };
// how far the valley floor lies under the bases
export function floorDrop(V, x, y) { return V.depth * (1 - ss(V.from, V.to, Math.abs(x))) * (1 - ss(V.ends[1], V.ends[1] + V.fade, y)) * (1 - ss(-V.ends[0], -V.ends[0] + V.fade, -y)); }
// how deep a river or the lake is cut into that floor
export function channel(V, x, y) {
  const ax = -Math.abs(x), R = V.river, L = V.lake, q = Math.hypot(ax / L.rx, (y - L.c) / L.ry), bend = 0.05 * Math.sin(Math.atan2(y - L.c, -ax) * 5);
  let c = L.depth * (1 - ss(1 - L.bank / L.ry, 1, q + bend)); c = Math.max(c, R.depth * (1 - ss(R.half, R.half + R.bank, -ax)) * (1 - ss(R.y[1], R.y[1] + 5, y)) * (1 - ss(-R.y[0], -R.y[0] + 5, -y)));
  for (const s of V.streams ?? []) c = Math.max(c, s.depth * (1 - ss(s.half, s.half + s.bank, seg(s.path, ax, y)))); return c;
}
export const waterLevel = (V, x, y) => -floorDrop(V, x, y) - SURFACE;
const WATER = 'water_texture.tga', FOAM = 'water_foam.tga', SPRAY = 'p_glow.tga', G = 3;
export function water(V, { add }) {
  const cut = (x, y) => channel(V, x, y), edge = (p) => { const c = cut(p[0], p[1]); return Math.max(0, 1 - Math.abs(c - SURFACE - 0.25) / 0.8); };
  // 28 Dec (the owner: "fps drop around tunnels and water"): the whole lake was three moving pictures on top of each other. Now one, and foam only where it meets the shore
  const open = [{ tex: WATER, uv: (p) => [p[0] / 11, p[1] / 11], scroll: -0.04 }], shore = [...open, { tex: FOAM, uv: (p) => [p[0] / 4, p[1] / 4], add: true, scroll: -0.06, a: (p) => 0.75 * edge(p) }];
  const at = (x, y) => [x, y, +waterLevel(V, x, y).toFixed(3)], deep = (p) => 1 - 0.35 * Math.min(1, Math.max(0, cut(p[0], p[1]) - 1.2) / 1.8);
  for (let x = -105; x < 105; x += G) for (let y = Math.floor(V.river.y[0] / G) * G - G; y < V.river.y[1] + 9; y += G) {
    if (Math.max(cut(x, y), cut(x + G, y), cut(x, y + G), cut(x + G, y + G)) < 0.5) continue; const q = [at(x, y), at(x + G, y), at(x + G, y + G), at(x, y + G)];
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) add('WS', t.some((p) => edge(p) > 0.02) ? shore : open, t, [0, 0, 1], deep, 27);
  }
}
// a sheet of water that falls free from the edge of a cliff, so one can stand behind it. f = { x (west, the edge), y, w, out: how far it lands from the
// edge, back: how far the stream runs on top }. It is seen from both sides. Foam, spray and mist at its foot
const chance = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
export function curtains(V, { add, heightAt }) {
  for (const f of V.curtains ?? []) for (const side of [-1, 1]) {
    const N = 7, K = 10, foot = waterLevel(V, side * (f.x + f.out), f.y), place = (x, y, z) => [+(side < 0 ? x : -x).toFixed(3), +y.toFixed(3), +z.toFixed(3)];
    const col = (i) => f.y - f.w / 2 + f.w * i / N, tops = Array.from({ length: N + 1 }, (_, i) => heightAt(side * Math.abs(f.x - 0.4), col(i))), top = Math.max(...tops) + 0.25;
    const both = (g, passes, q, want, light) => { for (const s of [1, -1]) { const w = want.map((v) => v * s); add(g, passes, [q[0], q[1], q[2]], w, light); add(g, passes, [q[0], q[2], q[3]], w, light); } };
    // over the edge: a curve that starts level and ends steep; ragged towards the foot, with a few splits
    const pt = (i, k) => { const t = k / K, edge = i === 0 || i === N ? 0.8 * (chance(i + k * 3, 5) - 0.5) : 0, bulge = 0.35 * Math.sin(i * 2.1 + side) * t; return place(f.x + f.out * Math.sqrt(t) + bulge, col(i) + edge + (col(i) - f.y) * 0.12 * t, top + (foot - top) * t); };
    // 28 Dec (the owner, in the game: "the waterfall is flowing the wrong way"): with a scroll below 0 a picture moves to where its second number grows.
    // So that number must grow the way the water runs: down the fall, towards the edge in the stream, away from the fall at its foot
    const down = (p) => (top - p[2]) / 7, fall = [{ tex: WATER, uv: (p) => [p[1] / 5, down(p)], scroll: -0.7 }, { tex: FOAM, uv: (p) => [p[1] / 6.1 + p[2] * 0.02, down(p) * 0.6], add: true, scroll: -1.3, a: (p) => Math.min(1, 0.4 + 0.6 * (top - p[2]) / (top - foot)) }];
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) both('WS', fall, [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], [-side, 0, 0.2], () => 1);
    // the stream that feeds it, lying on the rock
    const run = 8, up = (i, r) => { const x = f.x - f.back * r / run, y = f.y + (col(i) - f.y) * (1 - 0.25 * r / run); return place(x, y, r === 0 ? top : Math.max(top - 0.05, heightAt(side * Math.abs(x), y) + 0.25)); };
    for (let i = 0; i < N; i++) for (let r = 0; r < run; r++) { const q = [up(i, r), up(i + 1, r), up(i + 1, r + 1), up(i, r + 1)], s = [{ tex: WATER, uv: (p) => [p[1] / 5, -Math.abs(p[0]) / 6], scroll: -0.4 }, { tex: FOAM, uv: (p) => [p[1] / 4, -Math.abs(p[0]) / 5], add: true, scroll: -0.6, a: () => 0.4 }]; add('WS', s, [q[0], q[1], q[2]], [0, 0, 1], () => 1, 27); add('WS', s, [q[0], q[2], q[3]], [0, 0, 1], () => 1, 27); }
    // where it lands: white water, bursts and mist
    const X = f.x + f.out, ring = (r, i) => { const a = 2 * Math.PI * i / 14; return place(X + 0.8 + r * 0.8 * Math.cos(a), f.y + (r + f.w / 2 - 2) * Math.sin(a), foot + 0.07); }, white = [{ tex: FOAM, uv: (p) => [p[1] / 2.6, -Math.abs(p[0]) / 2.6], add: true, scroll: -0.8, a: (p) => Math.max(0, 1 - Math.hypot(Math.abs(p[0]) - Math.abs(X), (p[1] - f.y) * 0.75) / 9) }];
    for (let i = 0; i < 14; i++) for (const [a, b] of [[0, 3], [3, 6], [6, 9]]) { const q = [ring(a, i), ring(b, i), ring(b, i + 1), ring(a, i + 1)]; add('WS', white, [q[0], q[1], q[2]], [0, 0, 1], () => 1); add('WS', white, [q[0], q[2], q[3]], [0, 0, 1], () => 1); }
    for (let n = 0; n < 12; n++) { const y = f.y + (chance(n, 21) - 0.5) * (f.w + 3), x = X + 0.6 + 3.2 * chance(n, 22), wide = 0.8 + 1.8 * chance(n, 23), high = 1 + 3.2 * chance(n, 24) * (1 - (x - X) / 5), turn = n % 2;
      const a = turn ? [x - wide, y] : [x, y - wide], b = turn ? [x + wide, y] : [x, y + wide], P = place(...a, foot), Q = place(...b, foot), len = 2 * wide, puff = [{ tex: SPRAY, uv: (p) => [Math.hypot(p[0] - P[0], p[1] - P[1]) / len, (p[2] - foot) / high], add: true, a: () => 0.55 }]; both('WS', puff, [P, Q, place(...b, foot + high), place(...a, foot + high)], turn ? [0, 1, 0] : [1, 0, 0], () => 1); }
    for (const [dx, wide, high, a] of [[1.6, f.w * 0.75, 6.5, 0.4]]) { const soft = [{ tex: SPRAY, uv: (p) => [(p[1] - f.y + wide) / (2 * wide), (p[2] - foot) / high], add: true, a: () => a }]; both('WS', soft, [place(X + dx, f.y - wide, foot), place(X + dx, f.y + wide, foot), place(X + dx, f.y + wide, foot + high), place(X + dx, f.y - wide, foot + high)], [1, 0, 0], () => 1); }
  }
}
