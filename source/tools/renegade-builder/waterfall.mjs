// waterfall.mjs (8 Dec 2026, the owner's Fjords picture, "effects and textures like this"): a tall wet rock face in a shallow bay, a
// waterfall that slides down it, foam, a pool at its foot and spray. N.falls [{ c: [x, y], w, h, fall }] for the west half; the
// east half is its mirror image. c is the middle of the foot of the face, which looks toward -y.
export const ROCK = 'l01-cavetx.tga', WATER = 'water_texture.tga', FOAM = 'water_foam.tga', SPRAY = 'p_glow.tga';
const ROWS = [-0.02, 0.06, 0.15, 0.26, 0.38, 0.5, 0.62, 0.74, 0.85, 0.94, 1];
export const SPLASHES = 34;
const chance = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

// the points of the face: one column every 2 m, so the water can lie exactly along the same lines as the rock
export function faceColumns({ w, h, fall }) {
  const half = w / 2;
  return Array.from({ length: Math.round(w / 2) + 1 }, (_, i) => {
    const u = -half + 2 * i, end = Math.max(0, (Math.abs(u) - (half - 12)) / 12);
    const wet = Math.abs(u) <= fall / 2 + 2.1;   // the smooth channel is wider than the water
    const top = h * (1 - 0.9 * end * end) + (wet ? -0.6 : 1.4 * (chance(i, 1) - 0.3) * (1 - end));
    return { u, top, wet, points: ROWS.map((t, k) => {
      const z = t * top;
      // the bay: the ends come forward; the rock is broken up; the channel is cut a little back and smooth
      const y = -7 * (u / half) ** 2 + 0.12 * Math.max(0, z) + (wet ? 0.7 : 3.2 * (chance(i * 3.7, k) - 0.5) - (k === 3 || k === 7 ? 0.9 : 0));   // two broken ledges
      return [u, y, z];
    }) };
  });
}

export function waterfalls(falls, { add, heightAt, stone = ROCK, sink = 0 }) {   // sink: how far the rock goes on below its foot, where the ground beside it falls away.   // stone: the rock of the mountains around it
  for (const f of falls) for (const side of f.c[0] === 0 ? [-1] : [-1, 1]) {   // one on the middle line is there once
    const columns = faceColumns(f), base = f.z ?? heightAt(side < 0 ? f.c[0] : -f.c[0], f.c[1]);   // z: it lands in water that lies at this height
    const place = ([u, y, z], proud = 0) => [+((side < 0 ? f.c[0] + u : -(f.c[0] + u))).toFixed(3), +(f.c[1] + y - proud).toFixed(3), +(base + z).toFixed(3)];
    const rooted = (p) => place(p[2] < 0 ? [p[0], p[1], p[2] - sink] : p);
    const quad = (group, passes, pts, want, light, surf) => { add(group, passes, [pts[0], pts[1], pts[2]], want, light, surf); add(group, passes, [pts[0], pts[2], pts[3]], want, light, surf); };
    const along = (p) => (side < 0 ? p[0] - f.c[0] : -p[0] - f.c[0]);
    // the picture is laid on from whichever side each piece of rock faces most (the ledges and the bay face all ways)
    const rock = [{ tex: stone, uv: (p, n) => {
      const [x, y, z] = n.map(Math.abs);
      return z >= x && z >= y ? [along(p) / 10, p[1] / 10] : y >= x ? [along(p) / 10, p[2] / 10] : [p[1] / 10, p[2] / 10];
    } }];

    for (let i = 0; i + 1 < columns.length; i++) {
      const a = columns[i], b = columns[i + 1];
      const shade = a.wet || b.wet ? 0.36 : 0.42 + 0.26 * chance(i, 7);
      for (let k = 0; k + 1 < ROWS.length; k++) quad('WR', rock, [rooted(a.points[k]), rooted(b.points[k]), place(b.points[k + 1]), place(a.points[k + 1])], [0, -1, 0.15], () => shade);
      // over the top and down the back, so there is no way to see inside
      const back = (c) => { const [u, y, z] = c.points.at(-1); return [[u, y, z], [u, y + 5, z * 0.94], [u, y + 12, -0.4]]; };
      const [ba, bb] = [back(a), back(b)];
      quad('WR', rock, [place(ba[0]), place(bb[0]), place(bb[1]), place(ba[1])], [0, 0, 1], () => 0.7);
      quad('WR', rock, [place(ba[1]), place(bb[1]), rooted(bb[2]), rooted(ba[2])], [0, 1, 0.6], () => 0.55);
    }
    for (const [c, out] of [[columns[0], -1], [columns.at(-1), 1]]) {
      const [u, y, z] = c.points.at(-1), ring = [...c.points, [u, y + 5, z * 0.94], [u, y + 12, -0.4]];
      for (let k = 1; k + 1 < ring.length; k++) add('WR', rock, [rooted(ring[0]), rooted(ring[k]), rooted(ring[k + 1])], [out * -side, 0, 0], () => 0.6);
    }

    // which way it runs: with a scroll below 0 a picture moves to where its second number grows, so that number grows downhill (valley.mjs)
    // the water: down the channel and back over the lip; the foam is light added on top, thickest at the foot
    const water = (z0) => [
      { tex: WATER, uv: (p) => [along(p) / 5, -(p[2] + p[1]) / 6], scroll: -0.7 },
      { tex: FOAM, uv: (p) => [along(p) / 3.5, -(p[2] + p[1]) / 9], add: true, scroll: -1.3, a: (p) => Math.max(0.3, Math.min(1, 0.95 - 0.6 * (p[2] - z0) / f.h)) },
    ];
    // narrow where it leaves the lip, spreading and ragged on the way down; every point lies on the smooth channel
    const wet = columns.filter((c) => c.wet), top = wet[Math.floor(wet.length / 2)].top;
    const faceY = (u, k) => -7 * (u / (f.w / 2)) ** 2 + 0.12 * Math.max(0, ROWS[k] * top) + 0.7;
    const STRIPS = 4;
    const edge = (s, k) => {
      const t = ROWS[k], half = (f.fall / 2) * (0.62 + 0.55 * (1 - Math.max(0, t)) ** 1.5);
      const u = (2 * s / STRIPS - 1) * half + (s === 0 || s === STRIPS ? 0.9 * (chance(s + k * 3, 11) - 0.5) : 0);
      return [u, faceY(u, k), t * (top - 0.15)];
    };
    for (let s = 0; s < STRIPS; s++) {
      for (let k = 0; k + 1 < ROWS.length; k++) quad('WF', water(base), [place(edge(s, k), 0.6), place(edge(s + 1, k), 0.6), place(edge(s + 1, k + 1), 0.6), place(edge(s, k + 1), 0.6)], [0, -1, 0.15], () => 1);
      const last = ROWS.length - 1, lip = (n) => { const [u, y, z] = edge(n, last); return [[u, y - 0.6, z], [u, y + 5, z * 0.94 + 0.3]]; };
      quad('WF', water(base), [place(lip(s)[0]), place(lip(s + 1)[0]), place(lip(s + 1)[1]), place(lip(s)[1])], [0, 0, 1], () => 1);
    }

    // the pool: shallow, driven through; foam where the water lands
    const reach = f.fall / 2 + 9, RINGS = [0, 4, 8, reach], SIDES = 14;
    const at = (r, i) => { const a = Math.PI + (Math.PI * i) / SIDES; return place([r * Math.cos(a), r * 0.8 * Math.sin(a) + 1.2, 0.09]); };
    const pool = [
      { tex: WATER, uv: (p) => [p[0] / 9, -p[1] / 9], scroll: -0.05 },
      { tex: FOAM, uv: (p) => [p[0] / 5, -p[1] / 5], add: true, scroll: -0.35, a: (p) => Math.max(0.12, 1 - Math.hypot(along(p) * 0.75, p[1] - f.c[1]) / 11) },
    ];
    for (let r = 0; r + 1 < RINGS.length; r++) for (let i = 0; i < SIDES; i++) {
      if (r === 0) add('WP', pool, [at(0, 0), at(RINGS[1], i), at(RINGS[1], i + 1)], [0, 0, 1], () => 0.85, 27);
      else quad('WP', pool, [at(RINGS[r], i), at(RINGS[r + 1], i), at(RINGS[r + 1], i + 1), at(RINGS[r], i + 1)], [0, 0, 1], () => 0.85, 27);
    }

    // spray: soft light at the foot, walked through
    for (const [u, y, wide, high] of [[-3, -0.8, 6, 9], [3.2, -1.4, 5.5, 7.5], [0, -2.6, 8, 6], [0, -4.2, 6, 3.5]]) {
      const soft = [{ tex: SPRAY, uv: (p) => [(along(p) - u + wide) / (2 * wide), (p[2] - base) / high], add: true, a: () => 0.45 }];
      quad('WS', soft, [place([u - wide, y, 0]), place([u + wide, y, 0]), place([u + wide, y, high]), place([u - wide, y, high])], [0, -1, 0], () => 1);
    }

    // 8 Dec (the owner: more white at the bottom everywhere, "to simulate splashing water"): low bursts of spray all over the
    // churning part of the pool, bigger and brighter near the fall, each two crossed sheets so it shows from the sides too
    for (let n = 0; n < SPLASHES; n++) {
      const near = n / SPLASHES, a = Math.PI + Math.PI * chance(n, 41), r = 1.5 + (f.fall / 2 + 4.5) * Math.sqrt(near);
      const u = r * Math.cos(a), y = Math.min(-0.5, r * 0.65 * Math.sin(a));
      const wide = 0.7 + 1.6 * (1 - near) * (0.5 + chance(n, 42)), high = 0.6 + 2.6 * (1 - near) * (0.4 + chance(n, 43));
      for (const [du, dy] of [[1, 0.25], [0.25, -1]]) {
        const from = [u - wide * du, y - wide * dy, 0.05], to = [u + wide * du, y + wide * dy, 0.05], width = Math.hypot(to[0] - from[0], to[1] - from[1]);
        const uv = (p) => [Math.hypot(along(p) - from[0], p[1] - f.c[1] - from[1]) / width, (p[2] - base) / high];
        const burst = [{ tex: SPRAY, uv, add: true, a: () => 0.55 - 0.25 * near }];
        quad('WS', burst, [place(from), place(to), place([to[0], to[1], high]), place([from[0], from[1], high])], [dy, -du, 0], () => 1);
      }
    }
    // broken white water lying on the pool, running outwards
    const churn = [{ tex: FOAM, uv: (p) => [along(p) / 2.6, -p[1] / 2.6], add: true, scroll: -0.8, a: (p) => Math.max(0, 0.95 - Math.hypot(along(p) * 0.8, p[1] - f.c[1]) / (f.fall / 2 + 4)) }];
    for (let i = 0; i < SIDES; i++) for (const [r0, r1] of [[0, 3.5], [3.5, 7], [7, 10]]) {
      const up = (r, k) => { const [x, y, z] = at(r, k); return [x, y, +(z + 0.06).toFixed(3)]; };
      if (!r0) add('WS', churn, [up(0, 0), up(r1, i), up(r1, i + 1)], [0, 0, 1], () => 1);
      else quad('WS', churn, [up(r0, i), up(r1, i), up(r1, i + 1), up(r0, i + 1)], [0, 0, 1], () => 1);
    }
  }
}
