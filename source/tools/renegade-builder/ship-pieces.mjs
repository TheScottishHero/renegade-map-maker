// ship-pieces.mjs (27 Dec 2026, the owner: "a space type desert crash type thing with a research lab inside it and bases other end"): a crashed
// starship lying across the middle, half buried. It broke in two: tanks drive through the break, the nose half holds a two-room laboratory
// with a door to each team and one to the break, the tail half is an engine bay open to the break. A wing each side is a walk up.
// It runs along y; the teams come from -x and +x. Both sides are the same. Place it with z 0 on the ground and anchor [0,0,0].
import { solid } from './underground.mjs';

// lab, wet, gap, bay: from-to along y. doorY: the side doors. doorX: the doors in the middle. wing: along y
export const SHIP = { half: 8, wall: 1, foot: 3.8, top: 9, roof: 4.2, lab: [-18, -5], wet: [-4.6, 3], gap: [4, 14], bay: [14, 24], doorY: [-13, -10], doorX: [-1.5, 1.5], door: 3, wing: [16, 23], span: 21, clear: 6.8 };
const HULL = 'cht_steel_1.tga', PANEL = 'cht_steel_5.tga', DARK = 'l01-metal-dark.tga', RIB = 'pwr_mtl_beam01.tga', LAB = 'lv8_xlab.tga', TILE = 'lv8_labfl.tga', CEIL = 'lv8_lab4.tga', PLATE = 'cht_cplateflr.tga', FRAME = 'lv8_xlab3.tga', DESK = 'pwr_con-panel01.tga', GLOW = 'pwr_red.tga', RED = 'pwr_red.tga', LAMP = 'pwr_emisv_light01.tga';

// the outside of the hull at one place along it: half width w, height h. Up the side, over the shoulder, across the back
const ARC = [[1, 0.422], [0.97, 0.56], [0.86, 0.75], [0.66, 0.9], [0.36, 0.985]];
const ring = (y, w, h) => { const half = [[1, 0], ...ARC].map(([x, z]) => [x * w, y, z * h]); return [...half.map(([x, , z]) => [-x, y, z]), ...half.reverse()]; };
const LAST = 11;   // faces in one ring; 0 and 10 are the upright sides
// a hoop round the hull: r0 to r1 = inside and outside, as a part of the hull's own size. from-to: which faces of the ring
const hoop = (face, y0, y1, r0, r1, texture, from = 0, to = LAST) => { const p = (y, r) => ring(y, SHIP.half * r, SHIP.top * r), [A, B, C, D] = [p(y0, r1), p(y1, r1), p(y0, r0), p(y1, r0)], uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (let i = from; i < to; i++) for (const q of [[A[i], A[i + 1], B[i + 1], B[i]], [D[i], D[i + 1], C[i + 1], C[i]], [C[i], C[i + 1], A[i + 1], A[i]], [B[i], B[i + 1], D[i + 1], D[i]]]) face(texture, q, uv);
  for (const [i, turn] of [[from, 0], [to, 1]]) { const q = [C[i], A[i], B[i], D[i]]; face(texture, turn ? q.reverse() : q, uv); } };
const length3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
function skin(face, a, b, texture, from = 0, to = LAST) {
  for (let i = from; i < to; i++) { let c = 0; for (let k = 0; k < i; k++) c += length3(a[k], a[k + 1]); const d = c + length3(a[i], a[i + 1]); face(typeof texture === 'function' ? texture(i) : texture, [a[i], a[i + 1], b[i + 1], b[i]], [[a[i][1] / 4, c / 4], [a[i][1] / 4, d / 4], [b[i][1] / 4, d / 4], [b[i][1] / 4, c / 4]]); }
}
const cap = (face, r, texture, back) => { const c = back ? r : [...r].reverse(); face(texture, c, c.map((p) => [p[0] / 4, p[2] / 4])); };

function make({ face }) {
  const S = SHIP, { half: w, wall: t, top, roof, lab: [l0, l1], wet: [m0, m1], gap: [g0, g1], bay: [b0, b1], doorY: [a, b], doorX: [c, d], door, wing: [w0, w1], span, clear } = S;
  const block = (...p) => solid(face, ...p), both = (x0, x1) => [[-x1, -x0], [x0, x1]], look = (i) => (i === 2 || i === 8 ? PANEL : HULL);
  // nose: closed, ploughed into the sand
  const nose = [ring(-33, 1.4, 1), ring(-29, 4.4, 4.4), ring(-24, 6.8, 7.4), ring(l0 - 1, w, top)];
  cap(face, nose[0], DARK); for (let i = 0; i < 3; i++) skin(face, nose[i], nose[i + 1], i === 1 ? (k) => (k >= 3 && k <= 7 ? 'lv8_lab5.tga' : look(k)) : look);
  // the lab half: the shoulders and back are one skin, the upright sides are thick walls with the doors in them
  skin(face, ring(l0 - 1, w, top), ring(g0, w, top), look, 1, LAST - 1);
  for (const [x0, x1] of both(w - t, w)) { block(x0, x1, l0 - 1, a, 0, S.foot, HULL); block(x0, x1, b, g0, 0, S.foot, HULL); block(x0, x1, a, b, door, S.foot, HULL); }
  block(-w + 0.6, w - 0.6, l0 - 1, g0, roof - 0.45, roof, CEIL, DARK);                                              // the ceiling of the rooms
  block(-w + t, w - t, l0 - 1, l0, 0, roof - 0.45, LAB);                                                           // front wall
  for (const [y0, y1] of [[l1, m0], [m1, g0]]) { block(-w + t, c, y0, y1, 0, roof - 0.45, LAB); block(d, w - t, y0, y1, 0, roof - 0.45, LAB); block(c, d, y0, y1, door, roof - 0.45, LAB); }
  for (const [x0, x1] of both(w - t - 0.12, w - t)) { block(x0, x1, l0, a - 0.3, 0.1, roof - 0.45, LAB); block(x0, x1, b + 0.3, l1, 0.1, roof - 0.45, LAB); block(x0, x1, m0, m1, 0.1, roof - 0.45, FRAME); }
  block(-w + 0.2, w - 0.2, l0, g0, 0, 0.1, TILE, TILE);
  // over the rooms the broken end shows the inside of the hull: a dark bulkhead up to the back
  cap(face, ring(g0, w, top).slice(1, -1), DARK, true);
  // where it burned and where the hull was holed: jagged dark patches just off the shoulder plates, with bent ribs across the big ones
  const shoulder = (s, y, k) => { const z = S.foot + (top * 0.75 - S.foot) * k, [lo, hi] = z < top * 0.56 ? [ARC[0], ARC[1]] : [ARC[1], ARC[2]], x = w * (lo[0] + (hi[0] - lo[0]) * (z / top - lo[1]) / (hi[1] - lo[1])) + 0.12; return [s * x, y, z]; };
  for (const s of [-1, 1]) for (const [y0, len, tall, ribs] of [[-15.5, 5, 0.9, 1], [-4, 7.5, 0.95, 1], [16.5, 4, 0.8, 0], [21.5, 2.6, 0.6, 0]]) {
const N = 17, edge = Array.from({ length: N }, (_, i) => { const n = i / N * Math.PI * 2, q = 0.72 + 0.28 * Math.sin(i * 2.4 + y0) * Math.cos(i * 1.3 + y0 * 2); return [y0 + Math.cos(n) * len / 2 * q, 0.5 + Math.sin(n) * tall / 2 * q]; });
    const poly = edge.map(([y, k]) => shoulder(s, y, k)); for (let i = 0; i < N; i++) { const tri = [shoulder(s, y0, 0.5), poly[i], poly[(i + 1) % N]], o = s > 0 ? tri : [tri[0], tri[2], tri[1]]; face(DARK, o, o.map((p) => [p[1] / 3, p[2] / 3])); }
    if (ribs) for (const y of [y0 - 1.1, y0 + 0.9]) { const p = shoulder(s, y, 0.2), q = shoulder(s, y + 0.3, 0.85), c = (m, d) => [[m[0] - 0.02 * s, m[1], m[2]], [m[0] + 0.14 * s, m[1], m[2]], [m[0] + 0.14 * s, m[1] + d, m[2]], [m[0] - 0.02 * s, m[1] + d, m[2]]], A = c(p, 0.3), B = c(q, 0.3); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, r = [A[k], A[n], B[n], B[k]]; for (const q of [r, [...r].reverse()]) face(RIB, q, [[0, 0], [0.3, 0], [0.3, 1], [0, 1]]); } }
  }
  // benches with control panels along the front wall, strips of light, the ring round the thing they were studying
  for (const [x0, x1] of both(2.2, 6.6)) { block(x0, x1, l0, l0 + 0.9, 0.1, 1, FRAME, PLATE); block(x0, x1, l0, l0 + 0.16, 1.35, 2.9, DESK); }
  for (const y of [-16, -8.5, -2.5]) for (const [x0, x1] of both(2.4, 5.4)) block(x0, x1, y, y + 0.5, roof - 0.6, roof - 0.45, LAMP);
  for (const [x0, x1] of both(1.6, 2)) { block(x0, x1, -13.5, -9.5, 0.1, 0.7, FRAME, PLATE); for (const y of [-13.5, -9.9]) block(x0, x1, y, y + 0.4, 0.7, roof - 0.45, RIB); }
  for (const y of [-13.5, -9.9]) block(-1.6, 1.6, y, y + 0.4, 0.1, 0.7, FRAME, PLATE);
  // the break: hull plates still hang on the ribs, high enough for any tank; twisted stumps at the sides stay off the road
  block(-w - 1, w + 1, g0, g1, 0, 0.1, DARK, PLATE);
  for (const [y, from, to] of [[6, 2, 9], [9, 3, 9], [12, 2, 8]]) hoop(face, y - 0.25, y + 0.25, 0.93, 1, RIB, from, to);
  block(-0.4, 0.4, g0, g1, top * 0.93 - 0.3, top * 0.985, RIB);                                                                   // the keel beam that holds the ribs
  for (const [x0, x1] of both(1, 3.6)) block(x0, x1, g0, 9, top * 0.93 - 0.42, top * 0.93 - 0.3, HULL);
  // the tail half: an engine bay open to the break
  skin(face, ring(g1, w, top), ring(b1 + 1, w, top), look, 1, LAST - 1);
  for (const [x0, x1] of both(w - t, w)) block(x0, x1, b0, b1 + 1, 0, S.foot, HULL);
  block(-w + 0.3, w - 0.3, b0, b1 + 1, clear, clear + 0.4, CEIL, DARK); block(-w + t, w - t, b1, b1 + 1, 0, clear, FRAME); block(-w + 0.2, w - 0.2, b0, b1, 0, 0.1, DARK, PLATE);
  for (const [x0, x1] of both(w - t - 0.5, w - t)) for (const y of [15.5, 19, 22.5]) block(x0, x1, y, y + 0.5, 0.1, clear, RIB);
  for (const s of [-1, 1]) face(CEIL, s < 0 ? [[-w + t, b0, S.foot], [-w + t, b1, S.foot], [-w * 0.8, b1, clear], [-w * 0.8, b0, clear]] : [[w - t, b0, S.foot], [w - t, b1, S.foot], [w * 0.8, b1, clear], [w * 0.8, b0, clear]].reverse(), [[0, 0], [2.5, 0], [2.5, 0.8], [0, 0.8]]);
  cap(face, ring(g1, w, top).slice(3, -3), DARK);
  for (const s of [-1, 1]) { const q = [[s * w, g1, S.foot], [s * w * 0.97, g1, top * 0.56], [s * w * 0.86, g1, top * 0.75], [s * w * 0.8, g1, clear], [s * (w - t), g1, S.foot]]; cap(face, s < 0 ? q : [...q].reverse(), DARK); }
  // reactor against the back wall, still warm
  block(-2.6, 2.6, b1 - 2.4, b1, 0.1, 1.1, FRAME, PLATE); block(-1.7, 1.7, b1 - 1.8, b1, 1.1, 4.8, RIB); block(-1.2, 1.2, b1 - 1.95, b1 - 1.8, 1.7, 4.2, GLOW);
  // the stern and three engines
  cap(face, ring(b1 + 1, w, top), DARK, true);
  for (const [x, z, r] of [[-4.6, 3.1, 2.3], [4.6, 3.1, 2.3], [0, 5.6, 2.6]]) {
    const o = (y, q) => Array.from({ length: 9 }, (_, i) => { const n = -i * Math.PI / 4 + Math.PI / 8; return [x + q * Math.cos(n), y, Math.max(0, z + q * Math.sin(n))]; }), A = o(b1 + 1, r * 0.75), B = o(b1 + 5.5, r), C = o(b1 + 5.5, r * 0.8), D = o(b1 + 2.5, r * 0.6);
    skin(face, A, B, RIB, 0, 8); skin(face, B, C, DARK, 0, 8); skin(face, D, C, DARK, 0, 8); for (let i = 0; i < 8; i++) { const [p, q] = [C, D].map((v) => v[i]), [p2, q2] = [C, D].map((v) => v[i + 1]); face(DARK, [p, p2, q2, q], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
    cap(face, D.slice(0, 8), GLOW, false); cap(face, D.slice(0, 8), GLOW, true);
  }
  for (const [x0, x1] of both(w, w + 0.7)) { for (const y of [a - 0.5, b]) block(x0, x1, y, y + 0.5, 0, door + 0.5, RIB); block(x0, x1, a - 0.5, b + 0.5, door, door + 0.5, RIB); block(x0, x1, a + 0.4, b - 0.4, door + 0.15, door + 0.35, LAMP); }   // a lit frame shows where the doors are
  // thick rounded armour along both sides, so the hull has no flat wall anywhere, and heavy hoops round it. All of it stops beside the doors
  const pad = [[0, 0], [1.5, 0.5], [2.1, 1.7], [1.7, 3], [0, 3.9]];
  for (const s of [-1, 1]) for (const [y0, y1] of [[l0 - 1, a - 0.7], [b + 0.7, 3.4], [g1 + 0.2, w0 - 0.5]]) {
    const at = (y, k) => pad.map(([x, z]) => [s * (w + x * k), y, z]), rows = [at(y0, 0.55), at(y0 + Math.min(1.2, (y1 - y0) / 3), 1), at(y1 - Math.min(1.2, (y1 - y0) / 3), 1), at(y1, 0.55)];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const q = [rows[r][i], rows[r + 1][i], rows[r + 1][i + 1], rows[r][i + 1]], uv = q.map((p) => [p[1] / 3, p[2] / 3]); face(i === 1 ? PANEL : i === 3 ? RED : HULL, s > 0 ? q : [...q].reverse(), s > 0 ? uv : [...uv].reverse()); }
    for (const [r, turn] of [[0, s > 0], [3, s < 0]]) { const q = rows[r]; cap(face, q, DARK, turn); }
  }
  for (const y of [-18.6, -8.6, -3.2, 2.9, 14.2, 23.8]) hoop(face, y, y + 0.7, 0.99, 1.06, RIB, 1, LAST - 1);
  // the wings, bent down into the sand: walk up from the tip to the hull and shoot over the break
  for (const s of [-1, 1]) { const x0 = s < 0 ? -span : w, x1 = s < 0 ? -w : span, rise = (x) => Math.max(0, 3.4 * (span - Math.abs(x)) / (span - w)); block(x0, x1, w0, w1, 0, rise, DARK, PLATE); }
  for (const [x0, x1] of both(w, w + 5)) block(x0, x1, w0 - 0.4, w0, 0, (x) => 4.5 - (Math.abs(x) - w) * 0.26, PANEL);     // the leading edge stands up as cover
}
export const SHIP_PIECES = { 'crashed-ship': { title: 'Crashed starship: a laboratory in the nose, a tank way through the break, an engine bay in the tail', make },
  'hull-shard': { title: 'Torn hull plate standing in the sand, 6 m', make: ({ face }) => { solid(face, -3, 3, -0.25, 0.25, 0, (x) => 2.2 + (x + 3) * 0.55, PANEL, DARK); for (const x of [-2.4, 0, 2.4]) solid(face, x - 0.15, x + 0.15, 0.25, 0.6, 0, 2 + (x + 3) * 0.5, RIB); } },
  'hull-rib': { title: 'A rib of the hull, bent over like a claw', make: ({ face }) => { const p = [[0, 0], [0.3, 2.6], [1.4, 4.6], [3.2, 5.8]]; for (let i = 0; i < 3; i++) { const [[x0, z0], [x1, z1]] = [p[i], p[i + 1]], r = 0.55 - i * 0.12, q = (x, z, r) => [[x - r, -r, z], [x + r, -r, z], [x + r, r, z], [x - r, r, z]], A = q(x0, z0, r), B = q(x1, z1, r - 0.12); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; face(RIB, [A[k], A[n], B[n], B[k]], [[0, 0], [1, 0], [1, 1], [0, 1]]); } if (i === 2) face(DARK, B, [[0, 0], [1, 0], [1, 1], [0, 1]]); } } },
};
