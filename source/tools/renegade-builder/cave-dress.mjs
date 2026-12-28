// cave-dress.mjs (8 Dec 2026, the owner: caves and tunnels "are pretty bland they need better stuff"). One style for a whole cave:
//   mine      - warm lanterns, timber supports, rubble and stores
//   tiberium  - green light, spills, vats and machines
//   military  - cold lamps, steel supports, a pipe run, drums, crates and sandbags
// A hall asks with { dress: 'mine' }. Every style gets pools of light and shadow, hanging rock and fallen rock at the walls.
// Everything is worked out from the hall's own size and is the same on both team sides (the east hall is the west one mirrored).
// Tanks keep a clear way: nothing stands within 6 m of the middle of a wide cave, nothing hangs below 5.5 m over it.
export const LANE = 6, HEAD = 5.5, WIDE = 10;

export const STYLES = {
  mine: {
    dim: [0.4, 0.36, 0.32], lamp: [1.5, 1.05, 0.5], post: '0201wdbeams.tga', frames: 'timber', pipe: 'ref_pipe.tga', floor: null, rail: true, crystals: null, small: ['dsp_lrcrate', 'dsp_metdrum03', 'dsp_rubble3'],
    props: ['dsp_rubble3', 'dsp_palletbrick', 'dsp_rock5', 'dsp_llongcrate', 'dsp_x6rubble1', 'dsp_lrcrate', 'dsp_rubble5', 'dsp_woodpallet'],
  },
  // 27 Dec 2026, from a picture the owner sent ("this should be learned to how this was done"): thick posts, a heavy straight beam that runs into the rock on
  // both sides, a slanting brace in each corner, a lamp panel under every beam, and the ground from outside running straight through. No track, no pipes
  timber: {
    dim: [0.27, 0.23, 0.19], lamp: [1.7, 1.3, 0.74], post: 'l03_wood01.tga', frames: 'timber', pipe: null, floor: null, rail: false, crystals: null, small: ['dsp_lrcrate', 'dsp_metdrum03', 'dsp_rubble3'],
    props: ['dsp_llongcrate', 'dsp_lrcrate', 'dsp_rubble3', 'dsp_woodpallet'],
  },
  tiberium: {
    dim: [0.34, 0.46, 0.38], lamp: [0.35, 1.5, 0.45], post: 'pwr_mtl_beam01.tga', pipe: 'ref_pipe.tga', floor: 'l03_tibgrnd.tga', rail: false, crystals: 'l01-tib-water1.tga', small: ['dsp_mtibtriple', 'dsp_tibspill', 'dsp_ltibquad'],
    props: ['dsp_tibvattall', 'dsp_tibspill', 'dsp_tib_basin', 'dsp_mtibtriple', 'dsp_tibmachine', 'dsp_tibvat', 'dsp_ltibquad', 'dsp_drumstack2'],
  },
  military: {
    dim: [0.4, 0.43, 0.52], lamp: [1.1, 1.1, 1.25], post: 'pwr_mtl_beam01.tga', pipe: 'ref_pipe.tga', floor: 'atr_floor.tga', rail: false, crystals: null, small: ['dsp_metdrum01', 'dsp_srcrate', 'dsp_metdrum03'],
    props: ['dsp_drumstack2', 'dsp_llongcrate', 'dsp_big_pipes', 'dsp_sandbags', 'dsp_f-tank', 'dsp_palletbox', 'dsp_lrcrate', 'dsp_metdrum01'],
  },
  // 27 Dec 2026 (the owner: "try new designs on your tunnels", "like what you would find in real life"): built tunnels. lining = what the walls and roof
  // are made of instead of bare rock; no rock hangs in a lined tunnel. line = dashes down the middle of a road
  road: { dim: [0.5, 0.47, 0.42], lamp: [1.5, 1.2, 0.7], post: 'cht_conc.tga', pipe: 'ref_pipe.tga', floor: 'l02_road01.tga', rail: false, crystals: null, lining: { wall: 'ref_cemnt.tga', roof: 'lv8_conc.tga' }, line: 'cht_conc.tga', small: ['dsp_metdrum01', 'dsp_srcrate'], props: ['dsp_llongcrate', 'dsp_palletbox', 'dsp_lrcrate'] },
  brickwork: { dim: [0.46, 0.41, 0.36], lamp: [1.5, 1.1, 0.6], post: 'l05_stone02.tga', pipe: 'ref_pipe.tga', floor: 'l05_gravel.tga', rail: true, crystals: null, lining: { wall: 'cht_grystn.tga', roof: 'cht_grystn.tga' }, small: ['dsp_metdrum03', 'dsp_srcrate'], props: ['dsp_palletbrick', 'dsp_llongcrate', 'dsp_lrcrate'] },
  steel: { dim: [0.42, 0.45, 0.54], lamp: [1.15, 1.2, 1.4], post: 'pwr_mtl_beam01.tga', pipe: 'ref_pipe.tga', floor: 'shp_bplat.tga', rail: false, crystals: null, lining: { wall: 'shp_wall.tga', roof: 'atr_metal02.tga' }, small: ['dsp_metdrum01', 'dsp_srcrate'], props: ['dsp_f-tank', 'dsp_palletbox', 'dsp_lrcrate'] },
  service: { dim: [0.46, 0.46, 0.46], lamp: [1.35, 1.3, 1.05], post: 'pwr_mtl_beam01.tga', pipe: 'ref_pipe.tga', floor: 'lv8_flr3.tga', rail: false, crystals: null, lining: { wall: 'l02_tunwall.tga', roof: 'lv8_conc.tga' }, small: ['dsp_metdrum01'], props: ['dsp_srcrate'] },
  // 28 Dec 2026: three tunnels with their own fixtures (fit: drawn by FITS below). In a wide or arched cave they fall back to posts, pipes and lamps
  highway: { fit: 'highway', dim: [0.52, 0.5, 0.46], lamp: [1.45, 1.35, 1.1], post: 'cht_conc.tga', pipe: 'ref_pipe.tga', floor: 'l02_road01.tga', rail: false, crystals: null, lining: { wall: 'ref_cemnt.tga', roof: 'lv8_conc.tga' }, line: 'cht_conc.tga', small: ['dsp_metdrum01', 'dsp_srcrate'], props: ['dsp_llongcrate', 'dsp_palletbox', 'dsp_lrcrate'] },
  ice: { fit: 'ice', dim: [0.46, 0.53, 0.64], lamp: [1.4, 1.3, 1.1], post: 'pwr_mtl_beam01.tga', pipe: 'ref_pipe.tga', floor: null, rail: false, crystals: null, lining: { wall: 'l05_snwmnt01.tga', roof: 'l05_snwmnt01.tga' }, small: ['dsp_metdrum01', 'dsp_srcrate'], props: ['dsp_llongcrate', 'dsp_palletbox', 'dsp_lrcrate'] },
  vault: { fit: 'vault', dim: [0.4, 0.35, 0.3], lamp: [1.65, 1.15, 0.6], post: 'l05_stone01.tga', pipe: 'ref_pipe.tga', floor: null, rail: false, crystals: null, lining: { wall: 'cht_grystn.tga', roof: 'cht_grystn.tga' }, small: ['dsp_lrcrate', 'dsp_srcrate'], props: ['dsp_llongcrate', 'dsp_lrcrate', 'dsp_woodpallet'] },
};

const LAMP = 'dsp_metal1.tga', GLASS = 'pwr_emisv_light01.tga',   // a caged lantern face
   LAMP_Z = 3.6, REACH = 10, LAMP_IN = 1.8, RAIL = '0201wdbeams.tga', IRON = 'ref_pipe.tga';
const chance = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };

// 26 Dec (the owner: "get the small details right like tunnels with pipes"): a passage that runs north-south is dressed along its own length.
// It was dressed across it: bare walls, and a post in the middle of the way
// 28 Dec: a short hall that says which way it runs is believed, where the style has fixtures of its own: they leave every opening free by themselves
const turned = (c) => !c.arch && !c.keep && !c.pillars && !c.beams && c.max[0] - c.min[0] <= 14 && (c.max[1] - c.min[1] >= 1.5 * (c.max[0] - c.min[0]) || (!!STYLES[c.dress]?.fit && !c.room && c.axis === 'y' && c.max[1] - c.min[1] >= c.max[0] - c.min[0]));
function size(c) {
  const turn = turned(c), l = turn ? 1 : 0, hl = (c.max[l] - c.min[l]) / 2, hw = (c.max[1 - l] - c.min[1 - l]) / 2;
  const mx = (c.min[0] + c.max[0]) / 2, my = (c.min[1] + c.max[1]) / 2;
  return { hl, hw, mx, my, turn, sign: mx > 0 ? -1 : 1, wide: hw >= WIDE };
}
// from along / across the hall to the map
const put = ({ mx, my, sign, turn }, dx, dy) => (turn ? [mx + sign * dy, my + dx] : [mx + sign * dx, my + dy]).map((v) => +v.toFixed(3));
// how high the floor is there: winding tunnels go down (z: [west or south end, the other end])
export function floorOf(c, x, y) {
  if (!c.z) return 0;
  const a = c.axis === 'y' ? 1 : 0, t = Math.max(0, Math.min(1, ((a ? y : x) - c.min[a]) / (c.max[a] - c.min[a])));
  return c.z[0] + (c.z[1] - c.z[0]) * t;
}
// is this spot at the wall where another hall opens into this one? Nothing may stand there
const doorway = (c, caves, [x, y], g = 2) => caves.some((o) => o !== c && x > o.min[0] - g && x < o.max[0] + g && y > o.min[1] - g && y < o.max[1] + g);

// a straight, level tunnel that asks for nothing gets the fit-out the owner approved (8 Dec): steel frames, wall pipes, lamps
export const fitOut = (halls, roofHeight) => halls.map((c) => {
  const long = c.max[0] - c.min[0], across = c.max[1] - c.min[1];
  return c.dress || c.keep || c.z || c.kind !== 'cave' || across > 12 || long < across * 1.5 ? c : { ...c, dress: 'military', h: c.h ?? roofHeight };
});
// in a narrow tunnel everything on the walls is pulled in close, so vehicles still fit
// (a 12 m tunnel has room to spare: there they stand clear of the bulging rock, or half of them is inside it)
const tight = (hw, c) => (hw >= 5.5 && c.arch ? 1.2 : 0.2), NARROW = 7, lampIn = (hw, c) => (hw < NARROW ? tight(hw, c) + 0.05 : LAMP_IN);

// timber frames: how far apart, how thick, and where each stands along the hall. Only in a passage: a wide cavern keeps its own supports
export const FRAME = { apart: 6.5, post: 0.62, beam: 0.68, brace: 1.45 };
const framed = (c) => !!STYLES[c.dress]?.frames && !size(c).wide && !c.beams && !c.keep;
export const frameSpots = (c) => { const { hl } = size(c), n = Math.max(1, Math.round((2 * hl - 1) / FRAME.apart)); return Array.from({ length: n }, (_, i) => +(-hl + 2 * hl * (i + 0.5) / n).toFixed(2)); };
// a small caged light on a post, facing into the tunnel: one side, then the other (the owner: no guard rails in a tunnel, "if anything they should be lights facing inside")
const postLamps = (c) => { const { hw } = size(c), y = hw - Math.max(tight(hw, c), 0.1) - FRAME.post; return frameSpots(c).map((dx, i) => [dx, (i % 2 ? 1 : -1) * y]); };
// tunnels with their own fixtures: bays of about 5 m, a rib at the end of each. Nothing reaches further from the wall than `out` (1.15 m in a 12 m tunnel)
export const fitted = (c) => !!STYLES[c.dress]?.fit && !c.arch && !size(c).wide && !c.beams && !c.keep && !c.room;
export const bays = (c) => { const { hl, hw } = size(c), n = Math.max(1, Math.round(2 * hl / 5)); return { n, step: 2 * hl / n, at: (k) => -hl + 2 * hl * k / n, out: hw >= 5.5 ? 1.15 : hw >= 3.5 ? 0.7 : 0.3 }; };
// is the wall open there (a side passage), or does this hall's end stand inside another one?
const gapInWall = (c, caves, a, b, s) => { const S = size(c), n = Math.max(1, Math.ceil(b - a)), e = S.hl - 0.05; return Array.from({ length: n + 1 }, (_, i) => Math.max(-e, Math.min(e, a - 0.3 + (b - a + 0.6) * i / n))).some((dx) => [S.hw + 0.5, S.hw - 0.3].some((dy) => { const [x, y] = put(S, dx, s * dy); return caves.some((o) => o !== c && x > o.min[0] && x < o.max[0] && y > o.min[1] && y < o.max[1]); })); };
// where their lamps are: [along, across, height, side], a little in front of the lit face
const fitLamps = (c) => {
  const { hw } = size(c), B = bays(c), high = c.h ?? 8, kind = STYLES[c.dress].fit, out = [];
  for (let k = 0; k < B.n; k++) for (const s of [-1, 1]) if (kind === 'highway' || (k + (s > 0 ? 1 : 0)) % 2 === 0) out.push([+B.at(k + 0.5).toFixed(2), +(s * (hw - Math.min(0.7, B.out))).toFixed(2), kind === 'highway' ? Math.min(4.3, high - 0.9) : Math.min(kind === 'ice' ? 3.3 : 2.3, high - 1.2), s]);
  return out;
};
const beamTop = (c) => (c.arch ? Math.min(c.arch, c.h ?? 8) : c.h ?? 8);
// where the wall lamps hang, from the hall's middle: every 10 m, one side then the other
export function lamps(c) {
  if (framed(c)) return frameSpots(c).map((dx, i) => [dx, i % 2 ? -0.5 : 0.5]);   // under the beam, a little to one side then the other
  if (fitted(c)) return fitLamps(c);
  const { hl, hw } = size(c), n = Math.max(1, Math.round(hl / 5)), step = 2 * hl / n;
  return Array.from({ length: n }, (_, i) => [+(-hl + step * (i + 0.5)).toFixed(2), +((i % 2 ? -1 : 1) * (hw - lampIn(hw, c))).toFixed(2)]);
}

// where the Tiberium crystals grow, from the hall's own size (also where their light comes from)
function crystalClusters(c) {
  const S = size(c), { hl, hw } = S, out = [];
  for (let i = 0, dx = -hl + 4; dx <= hl - 4; dx += 5.5, i++) for (const side of [-1, 1]) {
    const n = i * 2 + (side > 0 ? 1 : 0) + 400;
    const at = [dx + 2 * (chance(n, 31) - 0.5), side * (hw - 1.7)], [x, y] = put(S, ...at); out.push({ n, side, at, x, y });
  }
  return out;
}

// every light in a hall: wall lanterns, the lamps hung from the roof, and the glow of the crystals
export function sources(c) {
  const style = STYLES[c.dress], S = size(c), { mx, my, sign } = S;
  return [
    ...lamps(c).map(([dx, dy, z]) => ({ at: [...put(S, dx, dy), z ?? (framed(c) ? beamTop(c) - FRAME.beam - 0.5 : LAMP_Z)], colour: style.lamp, reach: z ? 9 : REACH })),
    ...(framed(c) ? postLamps(c).map(([dx, dy]) => ({ at: [...put(S, dx, dy - Math.sign(dy) * 0.5), 2.2], colour: style.lamp, reach: 6 })) : []),
    ...(c.lamps ?? []).map(([dx, dy]) => ({ at: [mx + sign * dx, my + dy, 4.5], colour: style.lamp, reach: REACH + 2 })),
    ...(c.column ? [{ at: [mx, size(c).my, 3], colour: [0.35, 1.7, 0.45], reach: 18 }] : []),
    ...(style.crystals ? crystalClusters(c).map((k) => ({ at: [k.x, k.y, 1], colour: [0.3, 1.45, 0.4], reach: 6 })) : []),
  ];
}

// does a pillar stand between the light and the point?
export function shadowed(c, from, p) {
  const { mx, my } = size(c);
  return (c.pillars ?? []).some(([dx, dy, r]) => {
    const o = [mx + dx, my + dy], d = [p[0] - from[0], p[1] - from[1]], len2 = d[0] * d[0] + d[1] * d[1];
    if (!len2 || Math.hypot(p[0] - o[0], p[1] - o[1]) < r * 1.5) return false;   // the pillar's own face is not in its own shadow
    const t = Math.max(0, Math.min(1, ((o[0] - from[0]) * d[0] + (o[1] - from[1]) * d[1]) / len2));
    return Math.hypot(from[0] + t * d[0] - o[0], from[1] + t * d[1] - o[1]) < r;
  });
}

// the light on a point: dark between the lamps, pools of colour near them, shadows behind pillars, darker where floor meets wall
// and up in the roof; unchanged at the open ends and outside
export function dressLight(caves, point) {
  for (const c of caves) {
    const style = STYLES[c.dress], p = c.z ? [point[0], point[1], point[2] - floorOf(c, point[0], point[1])] : point;
    if (!style || c.open || p[2] > (c.h ?? 8) + 0.5 || p[1] < c.min[1] - 0.1 || p[1] > c.max[1] + 0.1) continue;
    const { mx, my, hw, turn } = size(c), l = turn ? 1 : 0, k = Math.min(1, Math.min(p[l] - c.min[l], c.max[l] - p[l]) / 5);
    if (!(k > 0) || p[0] < c.min[0] - 0.1 || p[0] > c.max[0] + 0.1) continue;
    // a hall that already glows is dimmed less, or the two together go black
    const dim = style.dim.map((v) => (c.glow ? (v + 1) / 2 : v)), f = [...dim];
    for (const s of sources(c)) {
      const near = 1 - Math.hypot(p[0] - s.at[0], p[1] - s.at[1], p[2] - s.at[2]) / s.reach;
      if (near <= 0) continue;
      const power = near ** 1.5 * (shadowed(c, s.at, p) ? 0.15 : 1);
      s.colour.forEach((v, j) => { f[j] += Math.max(0, v - dim[j]) * power; });
    }
    let shade = 1;
    if (p[2] < 0.5 && hw - Math.abs(turn ? p[0] - mx : p[1] - my) < 1.2) shade = 0.7;
    if (p[2] < 0.5 && (c.pillars ?? []).some(([dx, dy, r]) => Math.hypot(p[0] - mx - dx, p[1] - my - dy) < r * 1.45 + 1)) shade = 0.65;
    if (p[2] > 6) shade *= 0.8;
    // daylight falls in under an opening to the sky and fades over nine metres, so no hard edge is left on the floor
    let sky = 1; for (const o of caves) if (o.open && o !== c) { const g = Math.hypot(Math.max(o.min[0] - p[0], 0, p[0] - o.max[0]), Math.max(o.min[1] - p[1], 0, p[1] - o.max[1])); if (g < 9) sky = Math.min(sky, (g / 9) ** 0.7); }
    return f.map((v) => 1 + (Math.min(1.7, v) * shade - 1) * k * sky);
  }
  return null;
}

// stores and wreckage along both walls of a wide cave: [model, x, y, turn, floor] from the hall's middle
export function dressProps(c, avoid = []) {
  const style = STYLES[c.dress], { hl, hw, mx, my, wide } = size(c);
  if (!style || !wide) return [];
  const out = [], y = hw - 3.2;
  for (let i = 0, dx = -hl + 5; dx <= hl - 5; dx += 6, i++) for (const side of [-1, 1]) {
    const n = i * 2 + (side > 0 ? 1 : 0);
    if (chance(n, 3) < 0.2) continue;   // gaps, so it does not read as a row
    const x = +(mx + dx + 1.6 * (chance(n, 1) - 0.5)).toFixed(2), at = +(my + side * (y - 0.8 * chance(n, 2))).toFixed(2);
    if (avoid.some(([ax, ay, r]) => Math.hypot(x - ax, at - ay) < r + 2.5)) continue;
    const turn = (k) => Math.round((side > 0 ? 180 : 0) + 70 * (chance(n, k) - 0.5) + 360) % 360;
    out.push([style.props[(i * 3 + (side > 0 ? 4 : 0)) % style.props.length], x, at, turn(4), 0]);
    for (let k = 0; k < 1 + (chance(n, 5) > 0.5); k++) {
      const sx = +(x + (k ? -2.2 : 2.3) + 0.5 * chance(n, 6 + k)).toFixed(2), sy = +(at + side * (0.4 - 1.2 * chance(n, 8 + k))).toFixed(2);
      if (Math.abs(sx - mx) < hl - 2 && !avoid.some(([ax, ay, r]) => Math.hypot(sx - ax, sy - ay) < r + 1)) out.push([style.small[(n + k) % style.small.length], sx, sy, turn(9 + k), 0]);
    }
  }
  return out;
}

export function dressParts(caves, { add: raw, roof, rock, high: roofHeight = 8 }) {
  const dim = () => 0.7, bright = () => 1;
  for (const c of caves) {
    const style = STYLES[c.dress];
    if (!style || c.open) continue;   // a cutting without a roof holds up nothing
    const S = size(c), { hl, hw, sign, wide, turn } = S;
    // everything below is worked out along x and up from a floor at 0; a hall that runs north-south or lies deeper is turned and lowered here
    const mx = turn ? S.my : S.mx, my = turn ? S.mx : S.my;
    const X = (dx) => +(mx + (turn ? 1 : sign) * dx).toFixed(3), Y = (dy) => +(my + (turn ? sign : 1) * dy).toFixed(3), real = (x, y) => (turn ? [y, x] : [x, y]);
    const add = !turn && !c.z ? raw : (group, passes, tri, want, light) => {
      const from = new Map(), was = (p) => from.get(p) ?? p;
      const moved = tri.map((p) => { const [x, y] = real(p[0], p[1]), q = [x, y, +(p[2] + floorOf(c, x, y)).toFixed(3)]; from.set(q, p); return q; });
      raw(group, passes.map((s) => ({ ...s, uv: (p, n) => s.uv(was(p), n) })), moved, [...real(want[0], want[1]), want[2]], (p) => light(was(p)));
    };
    const top = (x, y) => c.arch ? roof(c, x, y) : c.h ?? roofHeight;
    // where a built room stands, the cave puts nothing of its own
    const kept = (dx, dy) => (!!c.keep && Math.abs(dx) < c.keep[0] && dy > c.keep[1]) || doorway(c, caves, put(S, dx, dy));

    // a spike of rock from z0 (wide, radius r) to z1 (its point): hanging if z1 is below z0
    const spike = (x, y, r, z0, z1, n, tex = rock, shine = dim) => {
      const ring = Array.from({ length: 6 }, (_, i) => {
        const a = i * Math.PI / 3, out = r * (0.7 + 0.6 * chance(n, i));
        return [+(x + out * Math.cos(a)).toFixed(3), +(y + out * Math.sin(a)).toFixed(3), +z0.toFixed(3)];
      });
      const tip = [+(x + r * 0.3 * (chance(n, 7) - 0.5)).toFixed(3), +(y + r * 0.3 * (chance(n, 8) - 0.5)).toFixed(3), +z1.toFixed(3)];
      for (let i = 0; i < 6; i++) {
        const a = (i + 0.5) * Math.PI / 3, across = r / 4;
        const uv = [{ tex, uv: (p) => (p === tip ? [(i + 0.5) * across, p[2] / 4] : [(p === ring[i] ? i : i + 1) * across, p[2] / 4]) }];
        add('CD', uv, [ring[i], ring[(i + 1) % 6], tip], [Math.cos(a), Math.sin(a), 0], shine);
      }
    };
    // a square bar from a to b, w thick, wearing tex lengthways
    const bar = (a, b, w, tex, lit = dim, group = 'CD', per = 2, from = 0) => {
      const d = [0, 1, 2].map((k) => b[k] - a[k]), len = Math.hypot(...d), f = d.map((v) => v / len);
      const u = Math.abs(f[2]) > 0.9 ? [1, 0, 0] : [-f[1], f[0], 0].map((v) => v / Math.hypot(f[0], f[1]));
      const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];
      const corner = (p, s, t) => [0, 1, 2].map((k) => +(p[k] + (u[k] * s + v[k] * t) * w / 2).toFixed(3));
      for (const [s0, t0, s1, t1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
        const q = [corner(a, s0, t0), corner(a, s1, t1), corner(b, s1, t1), corner(b, s0, t0)];
        const want = [0, 1, 2].map((k) => u[k] * (s0 + s1) + v[k] * (t0 + t1));
        const uv = [{ tex, uv: (p) => [from + ((p === q[0] || p === q[3]) ? 0 : w / per), (p === q[0] || p === q[1]) ? 0 : len / per] }];
        add(group, uv, [q[0], q[1], q[2]], want, lit); add(group, uv, [q[0], q[2], q[3]], want, lit);
      }
    };

    // a square lid, r to each side
    const lidOf = (x, y, z, r, tex) => { const q = [[x - r, y - r, z], [x + r, y - r, z], [x + r, y + r, z], [x - r, y + r, z]].map((p) => p.map((v) => +v.toFixed(3))), uv = [{ tex, uv: (p) => [p[0] / 2, p[1] / 2] }]; add('CD', uv, [q[0], q[1], q[2]], [0, 0, 1], dim); add('CD', uv, [q[0], q[2], q[3]], [0, 0, 1], dim); };
    // hanging rock: thick near the walls, small over the way through
    const count = style.lining ? 0 : Math.round(hl * hw / 9);
    for (let n = 0; n < count; n++) {
      const dx = (chance(n, 11) - 0.5) * 2 * (hl - 3), dy = (chance(n, 12) - 0.5) * 2 * (hw - 1.5);
      const x = X(dx), y = Y(dy), high = top(x, y), floor = Math.abs(dy) < Math.min(LANE, hw - 1) ? HEAD : 3.6;
      const len = Math.min(0.5 + 1.9 * chance(n, 13), high - floor);
      if (len < 0.4) continue;
      spike(x, y, 0.2 + len * 0.25, high + 0.3, high - len, n);
    }
    // fallen rock and stumps along the foot of the walls
    if (wide) for (let i = 0, dx = -hl + 3; dx <= hl - 3; dx += 3.5, i++) for (const side of [-1, 1]) {
      const n = i * 2 + (side > 0 ? 1 : 0) + 200;
      if (chance(n, 21) < 0.35 || kept(dx, side * (hw - 1.1))) continue;
      spike(X(dx + chance(n, 22) - 0.5), Y(side * (hw - 1.1 - 0.5 * chance(n, 23))), 0.5 + 0.9 * chance(n, 24), 0, 0.5 + 1.8 * chance(n, 25) ** 2, n);
    }
    // a mine track down the middle: flat enough to drive over
    if (style.rail && !c.glow) {
      for (let dx = -hl + 1; dx <= hl - 1; dx += 1.4) bar([X(dx), Y(-1), 0.04], [X(dx), Y(1), 0.04], 0.09, RAIL);
      for (const dy of [-0.7, 0.7]) bar([X(-hl + 0.5), Y(dy), 0.1], [X(hl - 0.5), Y(dy), 0.1], 0.08, IRON);
    }
    if (style.line && !(style.fit && hw < 3)) for (let dx = -hl + 1.5; dx < hl - 2.5; dx += 5) bar([X(dx), Y(0), -0.03], [X(dx + 2.4), Y(0), -0.03], 0.13, style.line);   // the top of the dash lies 3 cm over the road
    // glowing Tiberium growing out of the foot of the walls and the roof
    if (style.crystals) for (const { n, side, at } of crystalClusters(c)) {
      if (kept(...at)) continue;
      const cx = X(at[0]), cy = Y(at[1]), out = side * (turn ? sign : 1);
      for (let k = 0; k < 4; k++) {
        const sx = +(cx + 1.4 * (chance(n + k, 32) - 0.5)).toFixed(3), sy = +(cy - out * 0.8 * chance(n + k, 33)).toFixed(3);
        spike(sx, sy, 0.24 + 0.24 * chance(n + k, 34), 0, 0.8 + 2.2 * chance(n + k, 35), n + k, style.crystals, bright);
      }
      if (chance(n, 36) > 0.5) { const y = Y(side * (hw - 4)), high = top(cx, y); spike(cx, y, 0.3, high + 0.2, Math.max(HEAD, high - 1.3), n + 9, style.crystals, bright); }
    }
    if (framed(c)) {
      const cut = hw - Math.max(tight(hw, c), 0.1) - FRAME.post / 2, w = FRAME.beam, STONE = 'ref_cemnt.tga', all = [];
      const highAt = (x) => +(Math.min(...[-1, -0.5, 0, 0.5, 1].map((k) => top(x, Y(k * cut)))) + 0.12 - w / 2).toFixed(3);
      frameSpots(c).forEach((dx, i) => {
        const x = X(dx), ends = [-1, 1].filter((s) => !kept(dx, s * cut)); if (ends.length < 2) return;   // no half frame over a side opening
        const high = highAt(x), under = high - w / 2; all.push([dx, high, i]);
        bar([x, Y(-hw - 0.5), high], [x, Y(hw + 0.5), high], w, style.post);
        for (const s of ends) {
          const n = i * 2 + (s > 0 ? 1 : 0) + 700, thick = FRAME.post * (0.92 + 0.16 * chance(n, 1)), foot = cut + 0.1 * chance(n, 2);   // hand-cut: no two posts quite alike, the feet a little further out
          bar([x, Y(s * foot), -0.15], [x, Y(s * cut), under + 0.05], thick, style.post, dim, 'CD', 2, chance(n, 3));
          bar([x, Y(s * (cut - 0.1)), +(under - FRAME.brace).toFixed(3)], [x, Y(s * (cut - FRAME.brace - 0.1)), +(under + 0.12).toFixed(3)], 0.3, style.post, dim, 'CD', 2, chance(n, 4));
          bar([x, Y(s * foot), -0.16], [x, Y(s * foot), 0.16 + 0.1 * chance(n, 5)], thick + 0.24, STONE); lidOf(x, Y(s * foot), 0.16 + 0.1 * chance(n, 5), (thick + 0.24) / 2, STONE);   // a stone foot keeps the post out of the wet
          bar([x, Y(s * cut), +(under - 0.42).toFixed(3)], [x, Y(s * cut), +(under - 0.28).toFixed(3)], thick + 0.07, IRON);   // an iron strap round the head of the post
          bar([x, Y(s * (cut - FRAME.brace + 0.05)), high], [x, Y(s * (cut - FRAME.brace - 0.09)), high], w + 0.07, IRON);   // and one round the beam where the brace meets it
        }
      });
      for (const [dx, dy] of postLamps(c)) {
        const s = Math.sign(dy), face = dy - s * 0.2; if ([-1, 1].some((q) => kept(dx, q * cut))) continue;
        bar([X(dx), Y(dy + s * 0.12), 2.2], [X(dx), Y(face + s * 0.02), 2.2], 0.36, 'l01-metal-dark.tga', dim, 'CL');
        const q = [[-0.15, 2.05], [0.15, 2.05], [0.15, 2.35], [-0.15, 2.35]].map(([a, z]) => [X(dx + a), Y(face), z]), uv = [{ tex: GLASS, uv: (p) => [p === q[0] || p === q[3] ? 0 : 1, p === q[0] || p === q[1] ? 0 : 1] }], want = [0, Y(-s) - Y(0), 0];
        add('CL', uv, [q[0], q[1], q[2]], want, bright); add('CL', uv, [q[0], q[2], q[3]], want, bright);
      }
      // from frame to frame: the cable that feeds the lamps, sagging between its hooks
      for (let k = 0; k + 1 < all.length; k++) {
        const [a, ha] = all[k], [b, hb] = all[k + 1]; if (b - a > FRAME.apart * 1.6) continue;   // a doorway lies between them
        const run = Array.from({ length: 7 }, (_, q) => { const f = q / 6; return [X(a + (b - a) * f), Y(cut * 0.45), +(ha + (hb - ha) * f - w / 2 - 0.04 - 1.6 * f * (1 - f)).toFixed(3)]; });
        for (let q = 0; q < 6; q++) bar(run[q], run[q + 1], 0.045, 'l01-metal-dark.tga');
      }
    }
    if (fitted(c)) { fitParts(c, caves, { add, X, Y, top, spike, bar, dim, bright }); continue; }
    // support frames: a post each side and a header that follows the roof. A cave with its own beams has none.
    if (style.post && !c.beams && !framed(c)) {
      const n = Math.max(1, Math.floor((2 * hl - 4) / 8)), inset = hw - (hw < NARROW ? tight(hw, c) : 1.3);
      for (let i = 0; i < n; i++) {
        const dx = -hl + 2 * hl * (i + 0.5) / n, x = X(dx); if ([-1, 1].every((s) => kept(dx, s * inset))) continue;   // 28 Dec: both posts would stand in a way through: no beam without a post
        for (const side of [-1, 1]) if (!kept(dx, side * inset)) bar([x, Y(side * inset), 0], [x, Y(side * inset), top(x, Y(side * inset)) - 0.1], 0.55, style.post);
        const run = Array.from({ length: 7 }, (_, k) => Y(-inset + 2 * inset * k / 6)).map((y) => [x, y, +(top(x, y) - 0.3).toFixed(3)]);
        for (let k = 0; k < 6; k++) bar(run[k], run[k + 1], 0.45, style.post);
      }
    }
    // pipes along the wall in short lengths, none long enough to be lit wrongly or lost from view (26 Dec, the owner: metal poles and pipes in the
    // tunnels are good): a clamp at every joint, a pole to the floor at every second one, and a thin line under the roof on both sides.
    // beside a built room they run on the other wall. Polished: 'CP' takes no cave shadow, as in the picture the owner liked
    // 26 Dec, later: round pipes with a flange at every joint, a bracket back to the wall, ends that turn into the rock, a valve here and there
    if (style.pipe) {
      const close = hw < NARROW, inset = close ? tight(hw, c) : 1.1, side = c.keep ? -1 : 1, lengths = Math.max(1, Math.ceil((2 * hl - 2) / 4)), D = (k) => -hl + 1 + (2 * hl - 2) * k / lengths;
      const group = style.rail ? 'CD' : 'CP', base = style.rail ? 0.95 : 0.6;   // a mine's pipes take the warm lamp light; elsewhere they are polished
      // a round pipe from a to b, light on top and dark below
      const tube = (a, b, r, from = 0.3, sides = 8) => {
        const d = [0, 1, 2].map((k) => b[k] - a[k]), len = Math.hypot(...d); if (len < 0.01) return;
        const f = d.map((v) => v / len), u = Math.abs(f[2]) > 0.9 ? [1, 0, 0] : [-f[1], f[0], 0].map((v) => v / Math.hypot(f[0], f[1]));
        const v = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]], dir = (i) => { const t = 2 * Math.PI * i / sides; return [0, 1, 2].map((k) => u[k] * Math.cos(t) + v[k] * Math.sin(t)); };
        const at = (p, i) => dir(i).map((q, k) => +(p[k] + q * r).toFixed(3));
        for (let i = 0; i < sides; i++) {
          const q = [at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)], want = dir(i + 0.5), glow = (p) => { const m = p === q[0] || p === q[3] ? dir(i) : dir(i + 1); return base * (0.72 + 0.4 * (Math.abs(f[2]) > 0.9 ? Math.abs(m[0]) : m[2])); };
          const uv = [{ tex: style.pipe, uv: (p) => [from + (p === q[0] || p === q[3] ? i : i + 1) * 0.28 / sides, p === q[0] || p === q[1] ? 0 : len / 2] }];
          add(group, uv, [q[0], q[1], q[2]], want, glow); add(group, uv, [q[0], q[2], q[3]], want, glow);
          for (const [e, s, p0, p1] of [[a, -1, q[0], q[1]], [b, 1, q[3], q[2]]]) add(group, [{ tex: style.pipe, uv: (p) => (p === p0 ? [from, 0] : p === p1 ? [from + 0.05, 0] : [from, 0.05]) }], [p0, p1, e], f.map((w) => w * s), () => base * 0.7);
        }
      };
      // unbroken runs between doorways, so no pipe crosses a way through
      const runs = (dy) => { const out = []; for (let k = 0; k < lengths; k++) if (![D(k), (D(k) + D(k + 1)) / 2, D(k + 1)].some((dx) => kept(dx, dy))) { if (out.at(-1)?.[1] === k) out.at(-1)[1] = k + 1; else out.push([k, k + 1]); } return out; };
      const dy = side * (hw - inset), wall = Y(side * (hw + 0.3)), y = Y(dy);
      for (const [from, to] of runs(dy)) {
        for (const [z, r] of [[3.1, 0.17], [2.6, 0.13]]) {
          for (let k = from; k < to; k++) tube([X(D(k)), y, z], [X(D(k + 1)), y, z], r);
          for (const k of [from, to]) tube([X(D(k)), Y(dy - side * 0.02), z], [X(D(k)), wall, z], r + 0.02);        // the end turns into the wall
        }
        for (let k = from; k <= to; k++) {
          const dx = D(k), w = k === from ? 0.12 : k === to ? -0.12 : 0;
          for (const [z, r] of [[3.1, 0.24], [2.6, 0.2]]) tube([X(dx + w - 0.05), y, z], [X(dx + w + 0.05), y, z], r, 0.1);                    // flange
          if (k === from || k === to) continue;
          bar([X(dx), y, 2.85], [X(dx), wall, 2.85], 0.12, style.post);                                             // bracket to the wall
          if (k % 2) { tube([X(dx), y, 0], [X(dx), y, 2.5], 0.09, 0.6); tube([X(dx), y, 0], [X(dx), y, 0.06], 0.2, 0.1); }   // a leg on its foot plate
          else if (!close || inset > 1) {                                                                          // a valve: stem and hand wheel, where there is room
            const out = dy - side * 0.42; tube([X(dx), y, 2.6], [X(dx), Y(out), 2.6], 0.05, 0.6, 6);
            const rim = Array.from({ length: 8 }, (_, i) => [X(dx + 0.24 * Math.cos(i * Math.PI / 4)), Y(out), +(2.6 + 0.24 * Math.sin(i * Math.PI / 4)).toFixed(3)]);
            for (let i = 0; i < 8; i++) tube(rim[i], rim[(i + 1) % 8], 0.03, 0.6, 4); for (const i of [0, 2]) tube(rim[i], rim[i + 4], 0.025, 0.6, 4);
          }
        }
      }
      // a thin line under the roof on both sides, hung from it at every joint
      for (const s of [-1, 1]) {
        const over = s * hw * 0.62, high = (dx) => +(top(X(dx), Y(over)) - 0.4).toFixed(3);
        for (const [from, to] of runs(over)) {
          for (let k = from; k < to; k++) tube([X(D(k)), Y(over), high(D(k))], [X(D(k + 1)), Y(over), high(D(k + 1))], 0.09, 0.8, 6);
          for (let k = from; k <= to; k++) bar([X(D(k)), Y(over), high(D(k)) - 0.12], [X(D(k)), Y(over), high(D(k)) + 0.7], 0.09, style.post);
        }
      }
    }
    // the lamps themselves
    for (const [dx, dy] of lamps(c)) {
      if (framed(c)) {   // a flat panel of lights screwed to the underside of the beam
        const cut = hw - Math.max(tight(hw, c), 0.1) - FRAME.post / 2; if ([-1, 1].some((s) => kept(dx, s * cut))) continue;
        const z = +(Math.min(...[-1, -0.5, 0, 0.5, 1].map((k) => top(X(dx), Y(k * cut)))) + 0.12 - FRAME.beam).toFixed(3);
        // the lit face: two rows of bulbs that fill the panel, in a metal tray
        const g = (a, b) => [X(dx + a), Y(dy + b), +(z - 0.16).toFixed(3)], q = [g(-0.32, -0.7), g(0.32, -0.7), g(0.32, 0.7), g(-0.32, 0.7)], uv = [{ tex: GLASS, uv: (p) => [p === q[0] || p === q[3] ? 0 : 1, p === q[0] || p === q[1] ? 0 : 2] }];
        add('CL', uv, [q[0], q[1], q[2]], [0, 0, -1], bright); add('CL', uv, [q[0], q[2], q[3]], [0, 0, -1], bright);
        const TRAY = 'l01-metal-dark.tga'; for (const s of [-1, 1]) { bar([X(dx - 0.4), Y(dy + s * 0.73), z - 0.09], [X(dx + 0.4), Y(dy + s * 0.73), z - 0.09], 0.13, TRAY, dim, 'CL'); bar([X(dx + s * 0.35), Y(dy - 0.79), z - 0.09], [X(dx + s * 0.35), Y(dy + 0.79), z - 0.09], 0.13, TRAY, dim, 'CL'); }
        continue;
      }
      if (kept(dx, dy)) continue;
      bar([X(dx), Y(dy), LAMP_Z - 0.3], [X(dx), Y(dy), LAMP_Z + 0.3], 0.5, GLASS, bright, 'CL', 0.6);
      bar([X(dx), Y(dy), LAMP_Z], [X(dx), Y(dy + Math.sign(dy) * lampIn(hw, c)), LAMP_Z], 0.08, LAMP, dim, 'CL');
      bar([X(dx), Y(dy), LAMP_Z + 0.3], [X(dx), Y(dy), +(top(X(dx), Y(dy)) + 0.2).toFixed(3)], 0.06, LAMP, dim, 'CL');   // its cable, up to the roof
    }
  }
}

// ---- the fixtures of the tunnels that have their own (28 Dec 2026). Along the hall: dx. From the wall: `o` metres out, on side s. Everything is closed
// on all sides, goes 5 cm into the wall and is cut per bay, so the lamp light falls on it in pools and a side passage simply leaves its bay out
const TILE = 'lv8_labfl.tga', STEEL = 'pwr_mtl_beam01.tga', DARK = 'l01-metal-dark.tga', KERB = 'cht_conc.tga', PANEL = 'pwr_con-panel01.tga', BLOCK = 'l05_stone01.tga', SNOWY = 'l02_snow.tga', ICY = 'cht_cornsnow2.tga', PIPE = 'ref_pipe.tga';
function fitParts(c, caves, { add, X, Y, top, spike, bar, dim, bright }) {
  const { hl, hw } = size(c), B = bays(c), kind = STYLES[c.dress].fit, roomy = B.out > 1, some = B.out > 0.5, across = (s, o) => Y(s * (hw - o));
  const high = Math.min(...[-1, 0, 1].map((k) => top(X(0), Y(k * (hw - 0.2)))));
  // a solid from an outline in [out, height], pushed along the hall from a to b
  const solid = (a, b, s, line, tex, { lit = dim, group = 'CD', per = 2 } = {}) => {
    const P = (dx, [o, z]) => [X(dx), across(s, o), +z.toFixed(3)], mid = line.reduce((m, p) => [m[0] + p[0] / line.length, m[1] + p[1] / line.length], [0, 0]); let run = 0;
    line.forEach((p, i) => {
      const n = line[(i + 1) % line.length], len = Math.hypot(n[0] - p[0], n[1] - p[1]); if (len < 0.001) return; let w = [n[1] - p[1], p[0] - n[0]]; if (w[0] * (p[0] + n[0] - 2 * mid[0]) + w[1] * (p[1] + n[1] - 2 * mid[1]) < 0) w = w.map((v) => -v);
      const q = [P(a, p), P(b, p), P(b, n), P(a, n)], from = run; run += len;
      const uv = [{ tex, uv: (v) => [(v === q[0] || v === q[3] ? a : b) / per, (v === q[0] || v === q[1] ? from : from + len) / per] }], want = [0, (across(s, 0) > across(s, 1) ? -1 : 1) * w[0], w[1]];
      add(group, uv, [q[0], q[1], q[2]], want, lit); add(group, uv, [q[0], q[2], q[3]], want, lit);
    });
    for (const [dx, d] of [[a, -1], [b, 1]]) for (let i = 1; i + 1 < line.length; i++) add(group, [{ tex, uv: (v) => [v[1] / per, v[2] / per] }], [P(dx, line[0]), P(dx, line[i]), P(dx, line[i + 1])], [d * (X(1) - X(0)), 0, 0], lit);
  };
  const box = (a, b, s, o0, o1, z0, z1, tex, how) => solid(a, b, s, [[o0, z0], [o1, z0], [o1, z1], [o0, z1]], tex, how);
  const drum = (a, b, s, o, z, r, tex, how, sides = 10) => solid(a, b, s, Array.from({ length: sides }, (_, i) => [o + r * Math.cos(2 * Math.PI * i / sides), z + r * Math.sin(2 * Math.PI * i / sides)]), tex, how);
  // a lit face that looks into the tunnel: the whole lamp picture once
  const glass = (a, b, s, o, z0, z1) => { const q = [[a, z0], [b, z0], [b, z1], [a, z1]].map(([dx, z]) => [X(dx), across(s, o), +z.toFixed(3)]), uv = [{ tex: GLASS, uv: (p) => [p === q[0] || p === q[3] ? 0 : Math.max(1, Math.round((b - a) / (z1 - z0))), p === q[0] || p === q[1] ? 0 : 1] }], want = [0, across(s, 1) - across(s, 0), 0]; add('CL', uv, [q[0], q[1], q[2]], want, bright); add('CL', uv, [q[0], q[2], q[3]], want, bright); };
  const free = (a, b, s) => !gapInWall(c, caves, a, b, s), lampAt = fitLamps(c), IN = -0.05;
  // does the same tunnel go on in one line past this end (e = -1 or 1)? Then its pipes and cables do too
  const goesOn = (e, s) => { const S = size(c), at = (dy) => put(S, e * (hl + 0.5), s * dy), into = ([x, y]) => caves.find((o) => o !== c && x > o.min[0] && x < o.max[0] && y > o.min[1] && y < o.max[1]), o = into(at(hw - 0.3)), z = put(S, e * hl, 0); return !!o && !o.open && o.dress === c.dress && fitted(o) && size(o).turn === S.turn && Math.abs(size(o).hw - hw) < 0.1 && !into(at(hw + 0.5)) && Math.abs(floorOf(o, ...z) - floorOf(c, ...z)) < 0.1; };
  // the ends of a bay where such a run stops: beside a way through, or at the end of the tunnel
  const stops = (k, s) => [[-1, B.at(k), k - 1], [1, B.at(k + 1), k + 1]].filter(([e, , q]) => (q < 0 || q >= B.n ? !goesOn(e, s) : !free(B.at(q), B.at(q + 1), s))).map(([e, dx]) => [Math.min(dx, dx - e * 0.45), Math.max(dx, dx - e * 0.45)]);
  for (let k = 0; k < B.n; k++) for (const s of [-1, 1]) {
    const a = B.at(k), b = B.at(k + 1), m = (a + b) / 2, open = !free(a, b, s), runs = [];
    // what runs along the whole wall goes right up to a side passage; single things need a whole bay
    for (let i = 0; i < 6; i++) { const f = a + (b - a) * i / 6, t = a + (b - a) * (i + 1) / 6; if (open && !free(f, t, s)) continue; if (i % 3 && runs.at(-1)?.[2] === i) { runs.at(-1)[1] = t; runs.at(-1)[2] = i + 1; } else runs.push([f, t, i + 1]); }
    const lamp = lampAt.find((l) => l[3] === s && Math.abs(l[0] - m) < 0.1);
    if (kind === 'highway') {
      const tiles = Math.min(2.6, high - 1.4);
      for (const [f, t] of runs) box(f, t, s, IN, B.out * 0.8, -0.2, 0.2, KERB);                                    // the kerb, a walkway for people
      for (const [f, t] of runs) box(f, t, s, IN, 0.06, 0.2, tiles, TILE, { per: 1.8 });    // tiles as high as a man can wash
      for (const [f, t] of runs) box(f, t, s, IN, 0.1, tiles, tiles + 0.12, DARK); if (open) continue;                                  // and the rail that ends them
      const z = lamp[2]; box(m - 1.5, m + 1.5, s, IN, 0.2, z - 0.17, z + 0.17, DARK, { group: 'CL' }); glass(m - 1.4, m + 1.4, s, 0.215, z - 0.12, z + 0.12);
      const t = z - 0.75 > tiles + 0.3 ? z - 0.75 : z + 0.4; if (t < high - 0.35) {                                         // the cable tray: a shelf on brackets with three cables on it, in a low passage over the lamps
        box(a, b, s, 0.08, some ? 0.46 : 0.26, t, t + 0.04, DARK); for (const o of some ? [0.16, 0.27, 0.38] : [0.17]) drum(a, b, s, o, t + 0.09, 0.05, PIPE, {}, 6);
        for (const [f, u] of stops(k, s)) box(f, u, s, IN, some ? 0.5 : 0.3, t - 0.12, t + 0.24, DARK);   // the cables end in a box on the wall
        for (const dx of [a + 0.6, m, b - 0.6]) solid(dx - 0.04, dx + 0.04, s, [[IN, t - 0.3], [IN, t], [some ? 0.44 : 0.24, t]], STEEL);
      }
      if (some && k % 3 === 1) {                                                         // an emergency point: a steel cabinet on the kerb, its panel and a lamp over it
        box(m - 0.75, m + 0.75, s, IN, 0.42, 0.2, 2.15, STEEL); box(m - 0.85, m + 0.85, s, IN, 0.5, 2.15, 2.27, DARK);
        const q = [[m - 0.6, 0.95], [m + 0.6, 0.95], [m + 0.6, 1.95], [m - 0.6, 1.95]].map(([dx, h]) => [X(dx), across(s, 0.435), h]), uv = [{ tex: PANEL, uv: (p) => [p === q[0] || p === q[3] ? 0 : 1, p === q[0] || p === q[1] ? 0 : 1] }], want = [0, across(s, 1) - across(s, 0), 0];
        add('CL', uv, [q[0], q[1], q[2]], want, bright); add('CL', uv, [q[0], q[2], q[3]], want, bright);
        box(m - 0.3, m + 0.3, s, IN, 0.3, 2.27, 2.45, DARK); glass(m - 0.25, m + 0.25, s, 0.315, 2.29, 2.43);
      }
      if (roomy && high >= 5.4 && k % 3 === 2) {                                         // a pair of jet fans up in the corners, out of the way of any turret
        const o = 0.62, y = high - 0.55; drum(m - 1.1, m + 1.1, s, o, y, 0.36, PIPE, { group: 'CP', lit: () => 0.8 }, 12);
        for (const e of [-1, 1]) { drum(m + e * 1.1 - 0.12, m + e * 1.1 + 0.12, s, o, y, 0.42, DARK, {}, 12); box(m + e * 0.6 - 0.05, m + e * 0.6 + 0.05, s, o - 0.3, o + 0.3, y + 0.25, high + 0.1, STEEL); }
      }
    }
    if (kind === 'ice') {
      if (s > 0 && !open) for (const [z, r] of some ? [[0.62, 0.16], [1.05, 0.12]] : [[0.4, 0.08]]) {   // the heating: flow and return along one wall, on brackets
        const o = some ? 0.42 : 0.18; drum(a, b, s, o, z, r, PIPE, { group: 'CP', lit: () => 0.75 }); drum(m - 0.07, m + 0.07, s, o, z, r + 0.05, STEEL); box(m - 0.05, m + 0.05, s, IN, o, z - 0.04, z + 0.04, STEEL);
        if (r > 0.12 || !some) for (const [f, u] of stops(k, s)) box(f, u, s, IN, some ? 0.68 : 0.3, -0.15, some ? 1.32 : 0.6, STEEL);   // the pipes end in a valve box that stands on the floor
      } else if (s < 0) for (const [f, t] of runs) {                                               // drifted snow along the foot of the other
        solid(f, t, s, [[IN, -0.15], [B.out * 0.85, -0.15], [B.out * 0.6, 0.22], [B.out * 0.3, 0.5], [IN, 0.62]], SNOWY, { per: 3 });
      }
      if (some && !open) for (let j = 0; j < 5; j++) { const n = k * 10 + j * 2 + (s > 0 ? 1 : 0) + 900, dx = a + (b - a) * (j + 0.5 + 0.5 * (chance(n, 1) - 0.5)) / 5; spike(X(dx), across(s, 0.35 + 0.45 * chance(n, 2)), 0.09 + 0.07 * chance(n, 3), high + 0.1, high - 0.35 - 0.8 * chance(n, 4), n, ICY); }   // icicles where the warm air meets the roof
    }
    if (kind === 'vault') {
      // the shoulders of the vault: one curve from the wall to the roof
      const w = B.out, up = Math.min(1.5, high * 0.25), curve = Array.from({ length: 5 }, (_, i) => { const t = i / 4 * Math.PI / 2; return [w * (1 - Math.cos(t)), high - up + (up + 0.02) * Math.sin(t)]; });
      for (const [f, t] of runs) for (let i = 0; i < 4; i++) solid(f, t, s, [curve[i], curve[i + 1], [IN, high + 0.1], [IN, high - up]].filter((p, j, l) => j < 3 || i > 0 || l[0][0] > 0.001), 'cht_grystn.tga', { per: 3 });
      for (const [f, t] of runs) box(f, t, s, IN, Math.min(0.28, w * 0.7), -0.2, 0.55, BLOCK);                       // a plinth
      // 28 Dec: what was put in later: a water pipe low on one wall and two cables on the other, on iron brackets. They run into the piers, and beside a
      // way through into an iron box, so nothing ends in the air. In a high tunnel the cables hang over the niches, in a low one under them
      if (!open) {
        const over = high - up > 3.75, z = s > 0 || !over ? 1.02 : 3.55, o = some ? 0.22 : 0.13, r = s > 0 ? (some ? 0.1 : 0.06) : 0.04, lines = s > 0 ? [z] : [z, z + 0.13], hi = lines.at(-1) + r;
        for (const h of lines) drum(a, b, s, o, h, r, PIPE, s > 0 ? { group: 'CP', lit: () => 0.6 } : {}, s > 0 ? 10 : 6);
        for (const dx of [a + 0.95, m, b - 0.95]) { box(dx - 0.05, dx + 0.05, s, IN, o + r + 0.03, z - r - 0.05, z - r + 0.01, DARK); box(dx - 0.05, dx + 0.05, s, o + r - 0.01, o + r + 0.03, z - r, hi + 0.03, DARK); box(dx - 0.05, dx + 0.05, s, IN, o + r + 0.03, hi, hi + 0.04, DARK); }
        for (const [e, d, q] of [[a, 1, k - 1], [b, -1, k + 1]]) if (q >= 0 && q < B.n && !free(B.at(q), B.at(q + 1), s)) box(Math.min(e, e + d * 0.4), Math.max(e, e + d * 0.4), s, IN, o + r + 0.06, z - r - 0.1, hi + 0.1, DARK);
      }
      if (lamp && !open) {                                                                        // a niche: sill, two jambs, a stepped arch, and an iron lantern inside
        const z = lamp[2], o = some ? 0.42 : 0.22, J = 0.24; box(m - 0.72, m + 0.72, s, IN, o + 0.1, z - 0.72, z - 0.52, BLOCK);
        for (const e of [-1, 1]) { box(m + e * 0.5 - J / 2, m + e * 0.5 + J / 2, s, IN, o, z - 0.52, z + 0.5, BLOCK); box(m + e * 0.3 - 0.16, m + e * 0.3 + 0.16, s, IN, o, z + 0.5, z + 0.72, BLOCK); }
        box(m - 0.17, m + 0.17, s, IN, o + 0.08, z + 0.58, z + 0.98, BLOCK);              // the keystone
        box(m - 0.17, m + 0.17, s, IN, o * 0.55, z - 0.52, z - 0.44, DARK, { group: 'CL' }); box(m - 0.13, m + 0.13, s, IN, o * 0.5, z - 0.44, z + 0.08, GLASS, { group: 'CL', lit: bright, per: 0.5 }); box(m - 0.18, m + 0.18, s, IN, o * 0.6, z + 0.08, z + 0.17, DARK, { group: 'CL' });
        for (const e of [-1, 1]) box(m + e * 0.13 - 0.025, m + e * 0.13 + 0.025, s, o * 0.45, o * 0.56, z - 0.44, z + 0.08, DARK, { group: 'CL' });
      }
    }
    if (kind === 'ice' && lamp && !open) { const z = lamp[2], o = some ? 0.4 : 0.2; box(m - 0.5, m + 0.5, s, IN, o, z - 0.22, z + 0.22, DARK, { group: 'CL' }); glass(m - 0.42, m + 0.42, s, o + 0.015, z - 0.15, z + 0.15); }
  }
  // the ribs between the bays: whole, or not at all
  if (kind !== 'highway') for (let k = 0; k <= B.n; k++) {
    const dx = Math.max(-hl + 0.3, Math.min(hl - 0.3, B.at(k))); if (![-1, 1].every((s) => free(dx - 0.3, dx + 0.3, s))) continue;
    const x = X(dx), w = kind === 'ice' ? 0.34 : some ? 0.44 : 0.24, o = some ? 0.2 : 0.06, z = high - w / 2 + 0.03;
    if (kind === 'ice') {
      for (const s of [-1, 1]) { box(dx - w / 2, dx + w / 2, s, IN, some ? 0.36 : 0.24, -0.15, high + 0.05, STEEL); if (some) { box(dx - 0.32, dx + 0.32, s, IN, 0.55, -0.15, 0.14, KERB); bar([x, across(s, 0.2), high - 1.1], [x, across(s, 1.05), high - 0.2], 0.2, STEEL); } }
      for (let i = 0; i < 4; i++) bar([x, Y(-hw + hw * i / 2), z], [x, Y(-hw + hw * (i + 1) / 2), z], w, STEEL);
    } else {
      const W = B.out, up = Math.min(1.5, high * 0.25), run = Array.from({ length: 5 }, (_, i) => { const t = i / 4 * Math.PI / 2; return [W * (1 - Math.cos(t)) + o * (1 - i / 4), high - up + (up - w / 2 + 0.03) * Math.sin(t)]; });
      for (const s of [-1, 1]) { box(dx - 0.3, dx + 0.3, s, IN, o + w / 2, -0.2, high - up, BLOCK); box(dx - 0.38, dx + 0.38, s, IN, o + w / 2 + 0.08, high - up - 0.22, high - up, KERB); box(dx - 0.4, dx + 0.4, s, IN, o + w / 2 + 0.1, -0.2, 0.7, BLOCK); for (let i = 0; i < 4; i++) bar([x, across(s, run[i][0]), run[i][1]], [x, across(s, run[i + 1][0]), run[i + 1][1]], w, BLOCK); }
      for (let i = 0; i < 4; i++) bar([x, Y((hw - W) * (i / 2 - 1)), z], [x, Y((hw - W) * ((i + 1) / 2 - 1)), z], w, BLOCK);
    }
  }
}
