// cave-portal.mjs (8 Dec 2026). The way into a wide cave. the owner: "so exposed... the entrance needs to be closed off and no
// texture gaps", then "the front needs to be smoothed and look like a real cave entrance. Stock maps have this and m0 maps".
// A thick, lumpy rock face with a round-shouldered mouth, a rock brow over it that runs back into the hill, rock shoulders at
// both sides, and for a mine the timber frame stock Mesa has. A hall asks with portal: true. Every outer edge of the face lies
// exactly on the cave's own end, so there are no gaps.
export const OPENING = { half: 7, middle: 7.6, side: 5, thick: 1.2 };
import { frame, STOCK_TIMBER, PLANS } from './entrance-frames.mjs';

// how high the entrance is, dy metres from its middle
export const openingTop = (dy) => Math.abs(dy) >= OPENING.half - 1e-6 ? 0 : OPENING.middle * Math.cbrt(1 - (Math.abs(dy) / OPENING.half) ** 3);

// smooth lumps, 0..1, the same every build
const spot = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = (t) => t * t * (3 - 2 * t);
  const row = (jj) => spot(i, jj) + (spot(i + 1, jj) - spot(i, jj)) * s(f);
  return row(j) + (row(j + 1) - row(j)) * s(g);
};
const lumps = (y, z) => 0.7 * noise(y * 0.42, z * 0.42) + 0.3 * noise(y * 1.15 + 7, z * 1.15 + 3);
const clamp = (v) => Math.max(0, Math.min(1, v));
const round = (p) => p.map((v) => +v.toFixed(3));

const sheet = (add, group, tex) => (pts, want, uv, shine) => {
  const light = typeof shine === 'function' ? shine : () => shine;
  add(group, [{ tex, uv }], [pts[0], pts[1], pts[2]].map(round), want, light);
  add(group, [{ tex, uv }], [pts[0], pts[2], pts[3]].map(round), want, light);
};
const columns = (c, my, step) => {
  const ys = [c.min[1], c.max[1]];
  for (let y = c.min[1] + step; y < c.max[1] - 0.3; y += step) ys.push(+y.toFixed(3));
  return ys;
};

// 8 Dec (the owner: "this is to basic needs better front end geometry and shapes"): the front is not one flat wall. Rock
// buttresses stand out beside the mouth, a broken ledge hangs over it and blunt crags break the skyline.
// [metres from the middle across, out from the face, radius, height as a share of the face]
export const BUTTRESS = [[-10.8, 0.9, 2.9, 0.62], [10.6, 1.2, 2.7, 0.5]];
const SIDES = 9;
function crag(quad, [x, y, z], r, h, seed) {
  const rings = [[0, 1.15], [0.18, 0.92], [0.4, 0.98], [0.62, 0.7], [0.84, 0.66], [1, 0.34]].map(([t, w], k) =>
    Array.from({ length: SIDES }, (_, i) => {
      const a = 2 * Math.PI * i / SIDES, far = r * w * (0.68 + 0.64 * noise(i * 2.7 + seed, k * 1.9));
      return [x + far * Math.cos(a), y + far * Math.sin(a), z + h * t + (k && k < 5 ? 0.7 * (noise(i * 1.3 + seed, k) - 0.5) : 0)];
    }));
  const shine = (p) => 0.34 + 0.45 * noise(p[1] * 0.7 + seed, p[2] * 0.7) + 0.12 * clamp((p[2] - z) / h);
  for (let i = 0; i < SIDES; i++) {
    const j = (i + 1) % SIDES, a = 2 * Math.PI * (i + 0.5) / SIDES, want = [Math.cos(a), Math.sin(a), 0.2];
    // laid on from the side each face looks to, as on the cave front, so the rock is not drawn out into stripes
    const uv = Math.abs(want[0]) > Math.abs(want[1]) ? (p) => [p[1] / 8, p[2] / 8] : (p) => [p[0] / 8, p[2] / 8];
    for (let k = 0; k + 1 < rings.length; k++) quad([rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], want, uv, shine);
    const top = rings.at(-1);
    quad([top[i], top[j], [x, y, z + h * 1.04], [x, y, z + h * 1.04]], [0, 0, 1], (p) => [p[1] / 6, p[0] / 6], shine);
  }
}

// 8 Dec (the owner drew it in red: the rock should come out, "not flat"): spurs of rock that start high on the face and sweep
// down, forward and out to the ground, like roots of the hill. [across at the top, height share, across at the foot, out at the foot, thickness]
export const SPURS = [[-8.5, 0.93, -13, 4.5, 1.7], [-5, 1, -11, 6.5, 1.4], [-10.5, 0.7, -13.5, 2.5, 1.3], [7.5, 0.97, 10, 6, 1.7], [10, 0.82, 12.5, 4, 1.4], [11.5, 0.55, 13.6, 2, 1.1]];
function spur(quad, end, inward, my, [d0, share, d1, reach, thick], high, seed) {
  const STEPS = 7;
  const rows = Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS, wobble = i && i < STEPS ? noise(i * 2.1 + seed, d0) - 0.5 : 0;
    const y = my + d0 + (d1 - d0) * t ** 1.4 + 1.1 * wobble, z = i === STEPS ? -0.3 : high * share * (1 - t ** 1.5) + 0.9 * wobble;
    const out = reach * t ** 1.7 + 0.5, wide = thick * (0.55 + 0.65 * t) * (0.75 + 0.5 * noise(i * 3.3, seed));
    // left foot on the face, the crest standing proud, right foot on the face
    return [[end + inward * 0.3, y - wide, z - 0.2], [end - inward * (out + 0.8 + 0.7 * noise(i * 1.9 + 3, seed)), y + 0.4 * wobble, z + 0.3], [end + inward * 0.3, y + wide, z - 0.2]];
  });
  const shine = (p) => 0.32 + 0.4 * noise(p[1] * 0.8 + seed, p[2] * 0.8) + 0.25 * clamp(Math.abs(p[0] - end) / 4);
  // the picture is unrolled over the spur (across it, then down it), so it is not drawn out into stripes
  const at = new Map(), key = (p) => round(p).join();
  let down = 0;
  rows.forEach((row, i) => {
    if (i) down += Math.hypot(...[0, 1, 2].map((k) => row[1][k] - rows[i - 1][1][k]));
    const left = Math.hypot(...[0, 1, 2].map((k) => row[1][k] - row[0][k])), right = Math.hypot(...[0, 1, 2].map((k) => row[2][k] - row[1][k]));
    [-left, 0, right].forEach((u, j) => at.set(key(row[j]), [u / 8, down / 8]));
  });
  for (let i = 0; i < STEPS; i++) for (const [side, way] of [[0, -1], [1, 1]]) quad([rows[i][side], rows[i][side + 1], rows[i + 1][side + 1], rows[i + 1][side]], [-inward * 0.6, way, 0.4], (p) => at.get(key(p)) ?? [p[1] / 8, p[2] / 8], shine);
}

// where the frame's own timber or steel ends, dy from the middle: the rock above and beside it comes down to here
export const underFrame = (dy, { width, height, post, lean = 0 }) => {
  const x = Math.abs(dy), foot = width / 2 - 0.04, top = foot - lean;   // just behind the timber, so no joint shows through
  return x <= top ? height + post * 0.5 : x >= foot ? -0.1 : (height + post * 0.5) * (foot - x) / Math.max(foot - top, 0.01);
};

export function portals(caves, { add, roof, rock }) {
  const ROWS = [0, 0.07, 0.17, 0.3, 0.45, 0.62, 0.8, 1];
  for (const c of caves) {
    if (!c.portal) continue;
    const my = (c.min[1] + c.max[1]) / 2, half = (c.max[1] - c.min[1]) / 2, quad = sheet(add, 'CG', rock);
    const ys = columns(c, my, 1);
    for (const d of [OPENING.half, OPENING.half - 0.15, OPENING.half - 0.6]) for (const y of [my - d, my + d]) if (!ys.some((v) => Math.abs(v - y) < 0.05)) ys.push(+y.toFixed(3));
    ys.sort((a, b) => a - b);
    const front = (p) => [p[1] / 8, p[2] / 8], over = (p) => [p[1] / 8, p[0] / 8];
    // under the arch the picture follows the curve down the sides, or it smears where the edge is steep
    const under = (p) => [p[0] / 5, (p[2] - Math.abs(p[1] - my)) / 8];

    for (const [end, inward] of [[c.min[0], 1], [c.max[0], -1]]) {
      const back = +(end + inward * OPENING.thick).toFixed(3);
      const side = (y) => clamp((half - Math.abs(y - my)) / 2.5);
      const top = (y) => roof(c, end, y);
      // the edge of the mouth: never lower than openingTop, a little ragged above it
      const foot = (y) => { const h = openingTop(y - my); return h ? h + 0.5 * noise(y * 1.3, end * 0.37) * (h / OPENING.middle) : -0.1; };
      // how far the face stands out from the cave's end: lumps all over, a thick lip round the mouth, nothing at the outer edges
      const out = (y, z) => {
        const dy = Math.abs(y - my), near = dy < OPENING.half ? z - openingTop(dy) : Math.hypot(dy - OPENING.half, Math.max(0, z - 3));
        const lip = 1.5 * clamp(1 - near / 2.6);
        return (2.8 * lumps(y + end, z) ** 1.5 + lip) * clamp((top(y) - z) / 1.6) * side(y);
      };
      const face = (y, z) => [end - inward * out(y, z), y, z];
      // what stands out catches the light, what lies back is in shadow, and it is darker near the ground
      const shine = (p) => 0.28 + 0.34 * clamp(Math.abs(p[0] - end) / 2.4) + 0.4 * lumps(p[1] * 0.6 + 5, p[2] * 0.6) - 0.12 * clamp(1 - p[2] / 2.5);

      for (let k = 0; k + 1 < ys.length; k++) {
        const [a, b] = [ys[k], ys[k + 1]];
        const z = (y, t) => foot(y) + (top(y) - foot(y)) * t;
        for (let r = 0; r + 1 < ROWS.length; r++) quad([face(a, z(a, ROWS[r])), face(b, z(b, ROWS[r])), face(b, z(b, ROWS[r + 1])), face(a, z(a, ROWS[r + 1]))], [-inward, 0, 0], front, shine);
        // the inside of the front, seen from in the cave
        quad([[back, a, foot(a)], [back, b, foot(b)], [back, b, roof(c, back, b) + 0.3], [back, a, roof(c, back, a) + 0.3]], [inward, 0, 0], front, 0.7);
        // under the arch, from the lip through the thickness of the rock
        if (Math.abs((a + b) / 2 - my) < OPENING.half) quad([face(a, foot(a)), [back, a, foot(a)], [back, b, foot(b)], face(b, foot(b))], [0, 0, -1], under, 0.55);
        // the brow: rock that juts over the face and runs back into the hill, so the grass does not end in a clean line
        const lipAt = (y) => [end - inward * (0.3 + 1.9 * noise(y * 0.6, end)) * side(y), y, top(y) + (0.4 + 1.3 * noise(y * 0.8 + 9, end)) * side(y)];
        const root = (y) => [end + inward * 3.5, y, top(y) + 1.1 * side(y)];
        quad([[end, a, top(a)], [end, b, top(b)], lipAt(b), lipAt(a)], [-inward, 0, -0.5], front, shine);
        quad([lipAt(a), lipAt(b), root(b), root(a)], [0, 0, 1], over, shine);
      }

      // a shoulder of rock down each side, wide at the foot
      for (const way of [-1, 1]) {
        const edge = way < 0 ? c.min[1] : c.max[1], high = top(edge);
        const rows = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
          const z = -0.1 + (high + 0.1) * t, wide = (1 - 0.85 * t) * (1.4 + 1.8 * noise(t * 4, edge + end));
          return [[end, edge - way * 0.6, z], [end - inward * (1 - 0.8 * t) * (1 + 1.5 * noise(t * 5 + 3, edge)), edge + way * 0.3, z], [end + inward * 1.5, edge + way * wide, z]];
        });
        for (let r = 0; r + 1 < rows.length; r++) for (const s of [0, 1]) quad([rows[r][s], rows[r][s + 1], rows[r + 1][s + 1], rows[r + 1][s]], [-inward, way * s, 0], front, 0.55 + 0.3 * noise(r * 1.7, s + edge));
      }

      const seed = Math.abs(end) * 0.13;
      for (const [dy, off, r, share] of BUTTRESS) if (Math.abs(dy) + r < half + 1) crag(quad, [end - inward * off, my + dy, -0.2], r, top(my + dy) * share, seed + dy);
      for (const sp of SPURS) if (Math.abs(sp[2]) < half) spur(quad, end, inward, my, sp, top(my + sp[0]), seed + sp[0]);
      // blunt crags along the top
      for (let y = c.min[1] + 4, n = 0; y < c.max[1] - 3; y += 4.6, n++) crag(quad, [end + inward * 0.9, y, top(y) - 1.2], 1.3 + 1.1 * noise(n * 3.1, seed), 2 + 2.4 * noise(n * 1.7 + 4, seed), seed + n);
      // the broken ledge over the mouth: out and back again, jagged in plan
      const ledge = (y) => OPENING.middle + 0.9 + 0.8 * noise(y * 0.5, seed), reach = (y) => (1.4 + 2.6 * noise(y * 0.85 + 2, seed)) * clamp((OPENING.half + 1.5 - Math.abs(y - my)) / 3);
      for (let y = my - OPENING.half - 1.5; y < my + OPENING.half + 1.4; y += 1.5) {
        const [a, b] = [y, Math.min(y + 1.5, my + OPENING.half + 1.5)], tip = (v) => [end - inward * (reach(v) + 1), v, ledge(v)];
        const upper = (v) => [end + inward * 0.4, v, Math.min(top(v) - 0.2, ledge(v) + 1.7)], lower = (v) => [end + inward * 0.4, v, ledge(v) - 0.9];
        const flat = (p) => [p[1] / 6, p[0] / 6];
        quad([tip(a), tip(b), upper(b), upper(a)], [-inward, 0, 1], flat, 0.8);
        quad([lower(a), lower(b), tip(b), tip(a)], [-inward, 0, -1], flat, 0.42);
      }

      // the frame: what was designed for this mouth (entrance-lab.mjs), or for a mine the timber of the stock mines
      const wanted = c.front ?? (c.dress === 'mine' ? STOCK_TIMBER : null);
      if (wanted && PLANS[wanted.style]?.texture) {
        const at = end - inward * 1.1;
        frame(add, at, inward, my, wanted);
        // 8 Dec (the owner: "gaps in this... one full thing"): rock fills everything between the frame and the arch
        for (let d = -OPENING.half; d < OPENING.half - 1e-6; d += 0.25) {
          const a = my + d, b = my + Math.min(OPENING.half, d + 0.25), lo = (y) => underFrame(y - my, wanted), hi = (y) => openingTop(y - my) + 0.6;
          if (hi(a) <= lo(a) && hi(b) <= lo(b)) continue;
          for (const way of [-1, 1]) quad([[at, a, lo(a)], [at, b, lo(b)], [at, b, Math.max(hi(b), lo(b))], [at, a, Math.max(hi(a), lo(a))]], [way, 0, 0], front, 0.6);
        }
      }
    }
  }
}

// rock closing the space between a wall built across a cave and the roof. The sheet stands in the middle of the wall's own
// thickness and starts below its top, so it is only seen above the wall. A hall asks with
// bulkhead: { x (from the middle of the hall), door (half width), over (inside the lintel), wall (inside the walls) }.
// where the sheet stands: x is measured from the middle of the hall, the other way round in the mirrored half
export const bulkheadX = (c) => { const mid = (c.min[0] + c.max[0]) / 2; return +(mid + (mid > 0 ? -1 : 1) * c.bulkhead.x).toFixed(3); };

export function bulkheads(caves, { add, roof, rock }) {
  for (const c of caves) {
    if (!c.bulkhead) continue;
    const { door, over, wall } = c.bulkhead, my = (c.min[1] + c.max[1]) / 2, quad = sheet(add, 'CG', rock), x = bulkheadX(c);
    const ys = columns(c, my, 1);
    for (const y of [my - door, my + door]) if (!ys.some((v) => Math.abs(v - y) < 0.01)) ys.push(y);
    ys.sort((a, b) => a - b);
    const uv = (p) => [p[1] / 8, p[2] / 8], shine = (p) => 0.4 + 0.4 * lumps(p[1], p[2]);
    for (let k = 0; k + 1 < ys.length; k++) {
      const [a, b] = [ys[k], ys[k + 1]], from = Math.abs((a + b) / 2 - my) < door ? over : wall;
      const up = (y, t) => from + (Math.max(roof(c, x, y) + 0.3, from) - from) * t;
      for (const out of [-1, 1]) for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) quad([[x, a, up(a, t0)], [x, b, up(b, t0)], [x, b, up(b, t1)], [x, a, up(a, t1)]], [out, 0, 0], uv, shine);
    }
  }
}
