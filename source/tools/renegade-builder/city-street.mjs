// city-street.mjs (8 Dec 2026, the owner sent a night picture of the Metropolis map): a street with the City map's own road and
// office fronts (every player has these textures), pavements, tall blocks with lit windows and arched huts.
// N.streets [{ c: [x, y], length, blocks, huts, lamps }] for the west half, mirrored for the east. The street runs along x.
// blocks, huts and lamps come from a design (street-lab.mjs); without one the plain street below is built.
export const ROAD = 'cc_road2.tga', PAVE = 'ref_cemnt.tga', OFFICE = 'cc_bldg1.tga', TOWER = 'cc_bldg2.tga', LIT = 'cc_bldg3.tga', LIT2 = 'cc_bldg4.tga', TIN = 'gd_metl.tga', ROOF = 'stp_tarmak.tga', GLOW = 'p_glow.tga';
export const HALF_ROAD = 7, PAVEMENT = 4;
export const OFFICE_DEPTH = 11;
// [from x, to x, side (-1 south, +1 north), height, front picture, lit windows]: a gap between blocks lets infantry through
export const BLOCKS = [[-28, -13, 1, 14, OFFICE, LIT], [-8, 6, 1, 19, TOWER, LIT2], [11, 27, 1, 12, OFFICE, LIT2], [-27, -11, -1, 11, OFFICE, LIT]];
export const HUTS = [[0, -1], [13, -1], [25, -1]];   // [middle x, side]
export const LAMPS = [-26, 0, 26];   // measured: 28 m apart on Metropolis, 36 m on City

// 27 Dec: houses a hill has grown into (the ground anywhere along a wall is over 0.6 m higher than the street) are left out, on both sides, so the
// teams stay the same. A house players walk into always stays. height(x, y) is the finished ground
export function clearHouses(list, height) {
  let gone = 0;
  const next = (list ?? []).map((s) => {
    const blocks = s.blocks ?? BLOCKS, stays = blocks.map(([x0, x1, side], i) => s.walkIn === i || [1, -1].every((sign) => {
      const near = side * (HALF_ROAD + PAVEMENT), far = near + side * OFFICE_DEPTH, walls = []; for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, y = near + (far - near) * i / 8; walls.push([x, near], [x, far], [x0, y], [x1, y]); } if (s.once && sign < 0) return true;
      return walls.every(([x, y]) => { const p = s.cross ? [-sign * y, x] : [sign * x, y]; return height(p[0] + sign * s.c[0], p[1] + s.c[1]) < 0.6; });
    }));
    if (stays.every(Boolean)) return s; gone += stays.filter((v) => !v).length;
    return { ...s, blocks: blocks.filter((_, i) => stays[i]), ...(s.walkIn !== undefined && { walkIn: stays.slice(0, s.walkIn).filter(Boolean).length }) };
  });
  return { list: next, gone };
}

export function streets(list, { add }) {
  for (const s of list) for (const mirror of [-1, 1]) {
    // local [x along, y across, z] to the map
    if (s.once && mirror > 0) continue;
    const sign = -mirror;
    const flip = ([x, y, z]) => s.cross ? [-sign * y, x, z] : [sign * x, y, z];
    const at = (local) => flip(local).map((v, i) => +(v + [sign * s.c[0], s.c[1], 0][i]).toFixed(3));
    const dx = (p) => sign * p[0] - s.c[0];
    const dy = (p) => p[1] - s.c[1];
    const along = s.cross ? dy : dx, across = s.cross ? (p) => -dx(p) : dy;
    const quad = (group, passes, pts, want, shine = () => 0.9) => {
      const p = pts.map(at);
      add(group, passes, [p[0], p[1], p[2]], flip(want), shine);
      add(group, passes, [p[0], p[2], p[3]], flip(want), shine);
    };
    const half = s.length / 2;
    for (let x = -half; x < half - 0.1; x += 10) {
      const x1 = Math.min(half, x + 10);
      quad('SR', [{ tex: ROAD, uv: (p) => [(across(p) + HALF_ROAD) / (2 * HALF_ROAD), along(p) / 14] }], [[x, -HALF_ROAD, 0.07], [x1, -HALF_ROAD, 0.07], [x1, HALF_ROAD, 0.07], [x, HALF_ROAD, 0.07]], [0, 0, 1]);
      for (const side of [-1, 1]) {
        const a = side * HALF_ROAD, b = side * (HALF_ROAD + PAVEMENT);
        quad('SP', [{ tex: PAVE, uv: (p) => [p[0] / 4, p[1] / 4] }], [[x, a, 0.2], [x1, a, 0.2], [x1, b, 0.2], [x, b, 0.2]], [0, 0, 1]);
        quad('SP', [{ tex: PAVE, uv: (p) => [p[0] / 4, p[2] / 4] }], [[x, a, 0], [x1, a, 0], [x1, a, 0.2], [x, a, 0.2]], [0, -side, 0]);
        // 25 Dec: the back of the pavement was open too, so between the houses you could see under the slab
        quad('SP', [{ tex: PAVE, uv: (p) => [p[0] / 4, p[2] / 4] }], [[x, b, -0.1], [x1, b, -0.1], [x1, b, 0.2], [x, b, 0.2]], [0, side, 0]);
      }
    }
    for (const end of [-1, 1]) {   // and both ends of the street
      quad('SR', [{ tex: ROAD, uv: (p) => [(across(p) + HALF_ROAD) / (2 * HALF_ROAD), p[2] / 14] }], [[end * half, -HALF_ROAD, -0.1], [end * half, HALF_ROAD, -0.1], [end * half, HALF_ROAD, 0.07], [end * half, -HALF_ROAD, 0.07]], [end, 0, 0]);
      for (const side of [-1, 1]) quad('SP', [{ tex: PAVE, uv: (p) => [p[1] / 4, p[2] / 4] }], [[end * half, side * HALF_ROAD, -0.1], [end * half, side * (HALF_ROAD + PAVEMENT), -0.1], [end * half, side * (HALF_ROAD + PAVEMENT), 0.2], [end * half, side * HALF_ROAD, 0.2]], [end, 0, 0]);
    }

    for (const [index, [x0, x1, side, high, front, lit]] of (s.blocks ?? BLOCKS).entries()) {
      const near = side * (HALF_ROAD + PAVEMENT), far = side * (HALF_ROAD + PAVEMENT + OFFICE_DEPTH);
      // the front picture repeats a whole number of times, and the lit windows are light added on top of it
      const face = (u) => [{ tex: front, uv: (p) => [u(p) / 15, -p[2] / high] }, { tex: lit, uv: (p) => [u(p) / 15, -p[2] / high], add: true, a: () => 0.85 }];
      const wall = (y, out, left, right, bottom, top) => quad('SB', face(along),
        [[left, y, bottom], [right, y, bottom], [right, y, top], [left, y, top]], [0, out, 0], () => 0.75);
      if (s.walkIn === index) {
        const mid = (x0 + x1) / 2;
        wall(near, -side, x0, mid - 1.6, -0.1, 3);
        wall(near, -side, mid + 1.6, x1, -0.1, 3);
        wall(near, -side, x0, x1, 3, high);
        const inside = near + side * 0.08;
        wall(inside, side, x0, mid - 1.6, -0.1, 3);
        wall(inside, side, mid + 1.6, x1, -0.1, 3);
        wall(far - side * 0.08, -side, x0, x1, -0.1, 3);
        for (const [x, out] of [[x0 + 0.08, 1], [x1 - 0.08, -1]]) {
          quad('SB', face(across), [[x, inside, 0], [x, far, 0], [x, far, 3], [x, inside, 3]], [out, 0, 0], () => 0.7);
        }
        quad('SB', [{ tex: PAVE, uv: (p) => [p[0] / 4, p[1] / 4] }],
          [[x0, near, 3], [x1, near, 3], [x1, far, 3], [x0, far, 3]], [0, 0, -1]);
      } else wall(near, -side, x0, x1, -0.1, high);
      wall(far, side, x0, x1, -0.1, high);
      for (const [x, out] of [[x0, -1], [x1, 1]]) quad('SB', face(across), [[x, near, -0.1], [x, far, -0.1], [x, far, high], [x, near, high]], [out, 0, 0], () => 0.6);
      quad('SB', [{ tex: ROOF, uv: (p) => [p[0] / 6, p[1] / 6] }], [[x0, near, high], [x1, near, high], [x1, far, high], [x0, far, high]], [0, 0, 1], () => 0.7);
    }

    for (const [mid, side] of s.huts ?? HUTS) {
      const R = 5, near = side * (HALF_ROAD + PAVEMENT), far = side * (HALF_ROAD + PAVEMENT + 10), N = 8;
      const arc = (i) => [mid + R * Math.cos(Math.PI - (Math.PI * i) / N), R * Math.sin(Math.PI - (Math.PI * i) / N)];
      for (let i = 0; i < N; i++) {
        const [ax, az] = arc(i), [bx, bz] = arc(i + 1), n = [(ax + bx) / 2 - mid, 0, (az + bz) / 2];
        quad('SH', [{ tex: TIN, uv: (p) => [across(p) / 4, Math.atan2(p[2], along(p) - mid) * R / 4] }], [[ax, near, az], [bx, near, bz], [bx, far, bz], [ax, far, az]], n, () => 0.55 + 0.4 * (n[2] / R));
        // the two end walls, a fan from the middle of the floor
        for (const [y, out] of [[near, -side], [far, side]]) {
          const p = [[mid, y, 0], [ax, y, az], [bx, y, bz]].map(at);
          add('SH', [{ tex: TIN, uv: (q) => [along(q) / 3, -q[2] / 3] }], p, flip([0, out, 0]), () => 0.5);
        }
      }
      quad('SH', [{ tex: ROOF, uv: (p) => [along(p) / 2, p[2] / 2] }], [[mid - 1.3, near - side * 0.05, 0], [mid + 1.3, near - side * 0.05, 0], [mid + 1.3, near - side * 0.05, 2.7], [mid - 1.3, near - side * 0.05, 2.7]], [0, -side, 0], () => 0.35);
      // the door stands 5 cm proud of the wall: close its two sides and its top
      const door = [{ tex: ROOF, uv: (p) => [(along(p) + across(p)) / 2, p[2] / 2] }], y0 = near - side * 0.05;
      for (const [x, out] of [[mid - 1.3, -1], [mid + 1.3, 1]]) quad('SH', door, [[x, y0, 0], [x, near, 0], [x, near, 2.7], [x, y0, 2.7]], [out, 0, 0], () => 0.3);
      quad('SH', door, [[mid - 1.3, y0, 2.7], [mid + 1.3, y0, 2.7], [mid + 1.3, near, 2.7], [mid - 1.3, near, 2.7]], [0, 0, 1], () => 0.35);
    }

    // a pool of light on the road under each lamp (added light, walked and driven through)
    for (const x of s.lamps ?? LAMPS) for (const side of [-1, 1]) {
      const y = side * (HALF_ROAD - 1.2), r = 4.5;
      quad('SL', [{ tex: GLOW, uv: (p) => [(along(p) - x + r) / (2 * r), (across(p) - y + r) / (2 * r)], add: true, a: () => 0.4 }], [[x - r, y - r, 0.24], [x + r, y - r, 0.24], [x + r, y + r, 0.24], [x - r, y + r, 0.24]], [0, 0, 1], () => 1);
    }
  }
}

// a design from street-lab.mjs: each side a row of pieces from west to east
export const HALF = 30, FACES = { office: [OFFICE, LIT], tower: [TOWER, LIT2] };
export const SIDE = { north: 1, south: -1 }, HUT = 10;
export const width = (p) => (p.kind === 'hut' ? HUT : p.width);
// the model gives each side as a row from west to east; the code works out where everything stands, middle of the row in the
// middle of the street (a small model is poor at adding up positions)
export const length = (row) => row.reduce((n, p, i) => n + width(p) + (i ? p.gap : 0), 0);
export function placed(row) {
  let x = -length(row) / 2;
  return row.map((p, i) => { x += i ? p.gap : 0; const from = x; x += width(p); return { ...p, from: +from.toFixed(1), to: +x.toFixed(1) }; });
}
export const lampsAt = (apart) => (apart > 28 ? [-apart / 2, apart / 2] : [-apart, 0, apart]);

export function design(spec) {
  const all = Object.keys(SIDE).flatMap((side) => placed(spec[side]).map((p) => ({ ...p, side: SIDE[side] })));
  return {
    blocks: all.filter((p) => p.kind !== 'hut').map((p) => [p.from, p.to, p.side, p.height, ...FACES[p.kind]]),
    huts: all.filter((p) => p.kind === 'hut').map((p) => [(p.from + p.to) / 2, p.side]), lamps: lampsAt(spec.lampsApart),
  };
}
