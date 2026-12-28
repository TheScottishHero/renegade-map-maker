// entrance-trial.mjs (3 Dec 2026, the owner: design the tunnel first, then build the terrain around it; one flowing surface).
// TRIAL ONLY: used when a design has terrain.entrance_trial. A straight tunnel along the x axis, then ground built outwards from it.
// Every vertex sits on the same 4 m grid, so ground, ramps, walls and tube share their edge points: nothing is laid on top of anything else.
const G = 4, HW = 4, RAMP = 32, HALF = 12, DEPTH = 8, ROOF = -2;           // half width, ramp length, half covered length, tube floor, roof height
const KERB = 0.8, KERB_H = 1.2;                                            // stone edge round each trench, inner face flush with the wall
const MOUTH = HALF + RAMP;                                                  // ramp tops at x = -44 and +44
const clamp = (v) => Math.max(0, Math.min(1, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const SKY = 0.95, DARK = 0.55;
const shade = (z) => SKY - (SKY - DARK) * clamp(-z / DEPTH);                // light depends on height only, so shared points always match

export function entranceTrialMeshes(d) {
  const ex = d.extent, L = d.terrain.layers ?? {};
  const SNOW = L.ground ?? 'l02_snow.tga', ROCK = L.rock ?? 'l02_mnt02.tga', FLOOR = L.accent2 ?? 'l02_drtconc.tga', WALL = 'l05_stone06.tga';
  const groups = new Map(), attr = new Map();                              // attr: per mountain point, so shared points always match
  const add = (group, passes, verts, want, surface = 0) => {                // one triangle, turned to face `want`
    let [a, b, c] = verts;
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) [b, c] = [c, b];
    const cx = Math.floor((a[0] + b[0] + c[0]) / 3 / (G * 8)), cy = Math.floor((a[1] + b[1] + c[1]) / 3 / (G * 8));
    const key = `${group}_${cx}_${cy}`;
    if (!groups.has(key)) groups.set(key, { group, passes, verts: [], tris: [], light: [], surfaces: [] });
    const m = groups.get(key), i = m.verts.length;
    m.verts.push(a, b, c); m.tris.push([i, i + 1, i + 2]); m.surfaces.push(surface);
    for (const p of [a, b, c]) { const l = attr.get(p.join())?.light ?? shade(p[2]); m.light.push([l, l, l]); }
  };
  const uvXY = (s) => ([x, y]) => [x / s, y / s], uvXZ = ([x, , z]) => [x / 4, z / 4], uvYZ = ([, y, z]) => [y / 4, z / 4];
  const snow = [{ texture: SNOW, uv: uvXY(10) }];
  // steep ground is textured from the side it faces (x, y or top), as stock cliffs are, so it does not stretch
  const side = [([, y, z]) => [y, z], ([x, , z]) => [x, z], ([x, y]) => [x, y]];
  const rims = side.map((f) => [{ texture: ROCK, uv: (p) => f(p).map((v) => v / 6) }, { texture: SNOW, uv: (p) => f(p).map((v) => v / 10), alpha: ([, , z]) => 1 - clamp(z / 6) }]);
  const facing = ([a, b, c]) => {
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map(Math.abs);
    return n.indexOf(Math.max(...n));
  };
  // ramp and tube floor: concrete, with the SAME snow faded off over 4..20 m down from each ramp top
  const floor = [{ texture: FLOOR, uv: uvXY(10) }, { texture: SNOW, uv: uvXY(10), alpha: ([x]) => 1 - ss(4, 20, MOUTH - Math.abs(x)) }];
  const mark = [{ texture: 'l03_tibgrnd.tga', uv: uvXY(10) }];               // west ramp only: a strong colour so clipping shows
  const wallX = [{ texture: WALL, uv: uvXZ }], wallY = [{ texture: WALL, uv: uvYZ }], roof = [{ texture: WALL, uv: uvXY(4) }];
  const quad = (g, p, c, want, s) => { add(g, p, [c[0], c[1], c[2]], want, s); add(g, p, [c[0], c[2], c[3]], want, s); };

  // 1. the entrance and tunnel
  const floorZ = (x) => -DEPTH * clamp((MOUTH - Math.abs(x)) / RAMP);
  for (let x = -MOUTH; x < MOUTH; x += G) {
    const x1 = x + G, z0 = floorZ(x), z1 = floorZ(x1);
    for (const y of [-HW, 0]) quad(x1 <= -HALF ? 'MRK' : 'FLR', x1 <= -HALF ? mark : floor, [[x, y, z0], [x1, y, z1], [x1, y + HW, z1], [x, y + HW, z0]], [0, 0, 1], 1);
    for (const y of [-HW, HW]) {
      const inward = [0, -Math.sign(y), 0], covered = x >= -HALF && x1 <= HALF;
      const top = covered ? ROOF : 0;
      const pts = [[x, y, z0], [x1, y, z1]];
      if (!covered && x1 === -HALF) pts.push([x1, y, ROOF]);                // share the portal's corner points
      pts.push([x1, y, top], [x, y, top]);
      if (!covered && x === HALF) pts.push([x, y, ROOF]);
      // fan from a top corner away from any extra portal point; drop the flat triangle at the ramp top
      const from = !covered && x1 === -HALF ? pts.length - 1 : !covered && x === HALF ? pts.findIndex((p) => p[0] === x1 && p[2] === top) : 0;
      const loop = [...pts.slice(from), ...pts.slice(0, from)].filter((p, i, a) => !a.slice(0, i).some((q) => q.join() === p.join()));
      for (let k = 1; k + 1 < loop.length; k++) add('WAL', wallX, [loop[0], loop[k], loop[k + 1]], inward);
    }
    if (x >= -HALF && x1 <= HALF) for (const y of [-HW, 0]) quad('ROF', roof, [[x, y, ROOF], [x1, y, ROOF], [x1, y + HW, ROOF], [x, y + HW, ROOF]], [0, 0, -1]);
  }
  for (const x of [-HALF, HALF]) for (const y of [-HW, 0])                  // the face above each mouth
    quad('POR', wallY, [[x, y, ROOF], [x, y + HW, ROOF], [x, y + HW, 0], [x, y, 0]], [Math.sign(x), 0, 0]);

  // 2. the ground, built outwards from the entrance's own edge points
  // mountains (3 Dec) screen the base defences. the owner ranked the textures 1, 4, 2, 3, so all use the top two, and four SHAPES stand side
  // by side, numbered 1..4 left to right as you face either one: 1 sharp peaks, 2 stepped ledges, 3 rounded drifts, 4 ribs and gullies.
  const ROCK1 = 'l05_snwmnt01.tga', ROCK4 = 'l02_mnt02.tga';
  const noise = (a, b) => 0.5 + 0.25 * (Math.sin(a * 0.21 + b * 0.13) + Math.sin(b * 0.17 - a * 0.09 + 2));
  const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
  const vn = (a, b) => { // value noise 0..1
    const i = Math.floor(a), j = Math.floor(b), s = ss(0, 1, a - i), q = ss(0, 1, b - j);
    return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - q) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * q;
  };
  const along = (x, y) => (x > 0 ? 48 - y : y + 48);
  const SHAPES = [
    (u, p, x, y) => (20 + 18 * Math.abs(((u / 14) % 1) * 2 - 1) + 8 * (vn(u / 5, x / 40) - 0.5)) * p ** 1.2 + 7 * (vn(x / 5, y / 5) - 0.5) * Math.sin(p * Math.PI),
    (u, p, x, y) => { const base = (34 + 6 * (vn(u / 9, 3) - 0.5)) * p ** 0.8 + 3 * (vn(x / 7, y / 7) - 0.5) * p, s = base / 9; return 9 * (Math.floor(s) + ss(0.45, 1, s - Math.floor(s))); },
    (u, p, x, y) => (26 + 8 * Math.sin(u / 5) + 4 * (vn(u / 8, 7) - 0.5)) * Math.sin((p * Math.PI) / 2) ** 1.4,
    (u, p, x, y) => (31 + 8 * (vn(u / 7, 11) - 0.5) + 5 * Math.cos((u * Math.PI) / 5) * (1 - p)) * p + 5 * (vn(x / 4, y / 4) - 0.5) * Math.sin(p * Math.PI),
  ];
  const surfaceAt = (x, y) => { // the point the grid position (x, y) is moved to: height plus sideways push, so faces can lean and jut
    const p = 1 - Math.abs(Math.abs(x) - 84) / 12;
    if (p <= 0 || Math.abs(y) >= 48) return [x, y, Math.max(0, Math.abs(x) - (ex.x - 16), Math.abs(y) - (ex.y - 16)) * 1.5];
    const u = along(x, y), s = Math.max(0, Math.min(3, (u - 12) / 24)), n = Math.min(2, Math.floor(s)), mix = ss(0.35, 0.65, s - n);
    const end = ss(0, 9, 48 - Math.abs(y)), in_ = Math.sin(p * Math.PI) * end;
    const z = Math.max(0, SHAPES[n](u, p, x, y) * (1 - mix) + SHAPES[n + 1](u, p, x, y) * mix) * end;
    const rib = u > 72 ? ss(72, 78, u) * 2.2 * Math.sin((u * Math.PI) / 5) : 0;
    return [x + (rib + 1.2 * (vn(x / 3, y / 3) - 0.5)) * in_, y + 1.2 * (vn(x / 3 + 9, y / 3 + 4) - 0.5) * in_, z];
  };
  const SUN = [-0.45, -0.35, 0.82];
  const point = (x, y) => {
    const p = surfaceAt(x, y);
    if (Math.abs(x) < 72 || Math.abs(x) > 96 || Math.abs(y) > 48) return p;
    const d = 0.7, ax = surfaceAt(x + d, y), bx = surfaceAt(x - d, y), ay = surfaceAt(x, y + d), by = surfaceAt(x, y - d);
    const e = [0, 1, 2].map((k) => ax[k] - bx[k]), f = [0, 1, 2].map((k) => ay[k] - by[k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const len = Math.hypot(...n) || 1, up = n[2] / len, lit = n.reduce((s, v, k) => s + (v / len) * SUN[k], 0);
    attr.set(p.join(), {
      light: SKY - 0.4 * clamp((SUN[2] - lit) / SUN[2]),                    // flat ground stays exactly as bright as the ground around it
      wy: ss(0.3, 0.7, Math.abs(n[1]) / (Math.abs(n[0]) + Math.abs(n[1]) || 1)), // which side the rock is seen from
      patch: ss(0.52, 0.72, vn(p[1] / 7 + p[2] / 11, p[2] / 6 + p[0] / 9)),
      // snow lies solid where it can rest and at the foot, and in the same soft patches the owner liked on the steep faces
      snow: Math.max(ss(0.42, 0.78, up + 0.35 * (vn(p[0] / 3.5, p[1] / 3.5 + p[2] / 5) - 0.5)), clamp(0.42 + 1.4 * (noise(p[1] * 2.3 + p[2], p[2] * 3.1 + p[0]) - 0.5)), clamp((8 - p[2]) / 8)),
    });
    return p;
  };
  const of = (key, other) => (p) => attr.get(p.join())?.[key] ?? other;
  const uvSide = (k) => (p) => (k ? [p[0], p[2]] : [p[1], p[2]]).map((v) => v / 12);
  const mountain = [
    { texture: ROCK1, uv: uvSide(0) },
    { texture: ROCK1, uv: uvSide(1), alpha: of('wy', 0) },                  // same rock seen from the other side, faded in: no projection line
    { texture: ROCK4, uv: uvSide(0), alpha: of('patch', 0) },
    { texture: SNOW, uv: uvXY(10), alpha: of('snow', 1) },
  ];
  // outer walls (3 Dec, the owner: one repeating texture is the problem): same recipe as the mountains plus a broken-up shape. The south
  // wall (y < 0) is deliberately left as before so the two can be compared in game.
  const rimRise = (x, y) => Math.max(0, Math.abs(x) - (ex.x - 16), Math.abs(y) - (ex.y - 16));
  const oldWall = (x, y) => y < 0 && -y - (ex.y - 16) >= Math.abs(x) - (ex.x - 16);
  const rimSurface = (x, y) => { // the map border stays exactly where it was; only heights and the inner points move
    const r = rimRise(x, y);
    if (!r) return [x, y, 0];
    const in_ = Math.sin((Math.PI * Math.min(r, 16)) / 16), z = Math.max(0.5, r * 1.5 + 9 * (vn(x / 11, y / 11) - 0.5) * ss(0, 8, r));
    const push = (along_, lim) => (Math.abs(along_) >= lim ? 0 : 2.4 * (vn(x / 6 + 5, y / 6) - 0.5) * in_);
    return rimRise(x, 0) >= rimRise(0, y) ? [x + push(x, ex.x), y, z] : [x, y + push(y, ex.y), z];
  };
  const rimPoint = (x, y) => {
    if (oldWall(x, y)) return [x, y, rimRise(x, y) * 1.5];
    const p = rimSurface(x, y);
    if (!p[2]) return p;
    const d = 1, ax = rimSurface(x + d, y), bx = rimSurface(x - d, y), ay = rimSurface(x, y + d), by = rimSurface(x, y - d);
    const e = [0, 1, 2].map((k) => ax[k] - bx[k]), f = [0, 1, 2].map((k) => ay[k] - by[k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const len = Math.hypot(...n) || 1, lit = n.reduce((s, v, k) => s + (v / len) * SUN[k], 0);
    attr.set(p.join(), {
      light: SKY - 0.4 * clamp((SUN[2] - lit) / SUN[2]),
      wy: ss(0.3, 0.7, Math.abs(n[1]) / (Math.abs(n[0]) + Math.abs(n[1]) || 1)),
      patch: ss(0.4, 0.62, vn((p[0] + p[1]) / 13 + 3, p[2] / 9)),
      snow: Math.max(clamp(0.4 + 1.7 * (vn(p[0] / 6 + p[2] / 9, p[1] / 6 + p[2] / 5) - 0.5)), clamp((8 - p[2]) / 8)),
    });
    return p;
  };
  const uvWall = (k, size) => (p) => (k ? [p[1], p[2]] : [p[0], p[2]]).map((v) => v / size);
  const newWall = [
    { texture: ROCK4, uv: uvWall(1, 17) },
    { texture: ROCK4, uv: uvWall(0, 17), alpha: of('wy', 0) },
    { texture: ROCK1, uv: (p) => [(p[0] + p[1]) / 11, p[2] / 11], alpha: of('patch', 0) }, // a different size, so the repeats never line up
    { texture: SNOW, uv: uvXY(10), alpha: of('snow', 1) },
  ];

  const inMountain = (c) => c.every(([x, y]) => Math.abs(x) >= 72 && Math.abs(x) <= 96 && Math.abs(y) <= 48);

  // the grid gets two extra lines each way so the edge is part of the same surface, not a box laid on top
  const lines = (lim, extra) => [...new Set([...Array.from({ length: (2 * lim) / G + 1 }, (_, i) => -lim + i * G), ...extra])].sort((p, q) => p - q);
  const fine = (from, to) => Array.from({ length: (to - from) / 2 + 1 }, (_, i) => from + i * 2);
  const xs = lines(ex.x, [-(HALF - KERB), HALF - KERB, ...fine(72, 96), ...fine(-96, -72)]), ys = lines(ex.y, [-(HW + KERB), HW + KERB, ...fine(8, 48), ...fine(-48, -8)]);
  const mid = (a, i) => (a[i] + a[i + 1]) / 2;
  const isOpen = (i, j) => Math.abs(mid(ys, j)) < HW && Math.abs(mid(xs, i)) > HALF && Math.abs(mid(xs, i)) < MOUTH;
  const isKerb = (i, j) => {
    const ax = Math.abs(mid(xs, i)), ay = Math.abs(mid(ys, j));
    return (ay > HW && ay < HW + KERB && ax > HALF - KERB && ax < MOUTH) || (ay < HW && ax > HALF - KERB && ax < HALF);
  };
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
    if (isOpen(i, j)) continue;
    const kerb = isKerb(i, j);
    const g = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
    const mtn = !kerb && inMountain(g);
    const rim = !kerb && g.some(([a, b]) => rimRise(a, b) > 0);
    const c = g.map(([a, b]) => (kerb ? [a, b, KERB_H] : g.some(([q, r]) => rimRise(q, r) > 0) || rimRise(a, b) > 0 ? rimPoint(a, b) : point(a, b)));
    const other = mtn && Math.abs(c[1][2] - c[3][2]) < Math.abs(c[0][2] - c[2][2]);
    for (const t of other ? [[c[0], c[1], c[3]], [c[1], c[2], c[3]]] : [[c[0], c[1], c[2]], [c[0], c[2], c[3]]]) {
      const flat = t.every((p) => p[2] === 0);
      if (kerb) add('CAP', roof, t, [0, 0, 1], 10);
      else if (mtn && !flat) add('MT', mountain, t, [0, 0, 1], 10);
      else if (rim && !flat && !oldWall((g[0][0] + g[2][0]) / 2, (g[0][1] + g[2][1]) / 2)) add('NW', newWall, t, [0, 0, 1], 10);
      else add(flat ? 'GND' : `RIM${facing(t)}`, flat ? snow : rims[facing(t)], t, [0, 0, 1], flat ? 0 : 10);
    }
    if (!kerb) continue;
    // a vertical face wherever the neighbouring cell is not edge too (towards the trench it continues the wall straight up)
    for (const [di, dj, p, q] of [[-1, 0, 3, 0], [1, 0, 1, 2], [0, -1, 0, 1], [0, 1, 2, 3]]) {
      if (isKerb(i + di, j + dj)) continue;
      const lo = (v) => [v[0], v[1], 0];
      quad(di ? 'KRBY' : 'KRBX', di ? wallY : wallX, [lo(c[p]), lo(c[q]), c[q], c[p]], [di, dj, 0], 10);
    }
  }

  const count = {};
  return [...groups.values()].map((m) => {
    const n = (count[m.group] = (count[m.group] ?? 0) + 1);
    const passes = m.passes.map((p) => ({ texture: p.texture, uvs: m.verts.map(p.uv), ...(p.alpha ? { alpha: m.verts.map(p.alpha) } : {}) }));
    return { name: `PW_E${m.group}${String(n).padStart(2, '0')}`, verts: m.verts, tris: m.tris, uvs: passes[0].uvs, passes, light: m.light, surfaces: m.surfaces };
  });
}
