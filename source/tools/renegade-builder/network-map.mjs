import { glowPatches, BLUE_GROUND } from './crystal-glow.mjs';
import { softJoins } from './soft-joins.mjs';
import { slideOf } from './slide.mjs';
import { openness } from './outline.mjs';
import { fileURLToPath as toPath } from 'node:url';
import { subtract } from './ground-cut.mjs';
import { loadMissionModels, missionGroundCuts } from './mission-models.mjs';
import { SPANS } from './lake-pieces.mjs';
import { floorDrop, channel, water, curtains } from './valley.mjs';
import { lighter } from './effects.mjs';
import { cavernParts, glowAt } from './cavern-parts.mjs';
import { dressParts, dressLight, fitOut, STYLES } from './cave-dress.mjs';
import { finishWays, wallOf, wallPer, wayPlan } from './way-down.mjs';
import { portals, bulkheads } from './cave-portal.mjs';
import { waterfalls } from './waterfall.mjs';
import { streets } from './city-street.mjs';
import { cityGrid } from './city-grid.mjs';
import { snowPileHeight } from './snow-piles.mjs';
// network-map.mjs (3 Dec 2026): tunnels first, terrain joined to them. Everything is cut from one grid of cells, so tunnel floors, walls,
// ceilings, stone kerbs and the ground above share their corners and cannot gap.
// design.terrain.network = { floor, tunnels: { kinds, halls, ramps }, ridges, rocks, lookouts, tracks, clear }  (west half; mirrored in x)
import { fields } from './tiberium.mjs';
import { lookOf } from './themes.mjs';
// ground, rock, tunnel textures and the ground light come from the design's look (themes.mjs); no look = snow by day, as before
const TUNNEL_SETS = {
  brick: { wall: 'l01-brick.dds', floor: 'l05_gravel.dds', ceiling: 'hnd_cmnt.dds', doorway: 'l01-brick02.dds' },
  metal: { wall: 'l01-metal-dark.dds', floor: 'cht_cplateflr.dds', ceiling: 'atr_metal02.dds', doorway: 'atr_wall.dds' },
  wood: { wall: 'l01-woodplanks.dds', floor: 'l05_wood01.dds', ceiling: 'l05_wood03.dds', doorway: 'l05_wood02.dds' },
};
export function tunnelMaterials(set) {
  if (set === undefined) return null;
  const textures = TUNNEL_SETS[set];
  if (!textures) throw new Error(`unknown tunnel material set: ${set}`);
  return Object.fromEntries(Object.entries(textures).map(([role, tex]) => [role, tex]));
}
const KERB = 0.8, KERB_H = 1.2, SKY = 1000;
export const domeRadius = (k) => Math.max(1.8 * k.r, 2.6 * k.h);
const BANK = 1.2;   // how fast the snow beside a cave mouth climbs to full height

const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, j) => (((Math.imul(i, 374761393) ^ Math.imul(j, 668265263)) >>> 0) % 10007) / 10007;
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
};
// 25 Dec 2026, blend 2 (terrain.network.blend = 2; older designs are drawn as before). One noise at one size gives round blobs with
// the same soft edge everywhere. Three sizes, bent by a fourth, give drifts, tongues and islands.
const cloud = (x, y, size) => {
  const bx = x + size * 0.45 * (noise(x / size + 91, y / size + 17) - 0.5), by = y + size * 0.45 * (noise(x / size + 5, y / size + 63) - 0.5);
  return 0.56 * noise(bx / size, by / size) + 0.29 * noise(bx / size * 2.1 + 31, by / size * 2.1 + 7) + 0.15 * noise(bx / size * 4.3 + 13, by / size * 4.3 + 71);
};
const inRect = (r, x, y, grow = 0) => x > r.min[0] - grow && x < r.max[0] + grow && y > r.min[1] - grow && y < r.max[1] + grow;
const inPoly = (poly, x, y) => poly.reduce((on, [ax, ay], i) => { const [bx, by] = poly[(i + 1) % poly.length]; return ay > y !== by > y && x < ax + (bx - ax) * (y - ay) / (by - ay) ? !on : on; }, false);
// 27 Dec: these two are asked tens of millions of times a map. Same answers to the last bit, without the slow Math.hypot where it cannot matter
const rectGap = (a, b) => Math.max(0, a.min[0] - b.max[0], b.min[0] - a.max[0], a.min[1] - b.max[1], b.min[1] - a.max[1]);
const rectDist = (r, x, y) => { const a = r.min[0] - x > 0 ? r.min[0] - x : x - r.max[0] > 0 ? x - r.max[0] : 0, b = r.min[1] - y > 0 ? r.min[1] - y : y - r.max[1] > 0 ? y - r.max[1] : 0; return a === 0 ? b : b === 0 ? a : Math.hypot(a, b); };
const lengths = new WeakMap();   // of a path's parts, looked at again if a point of it has moved
const lengthsOf = (path) => {
  let k = lengths.get(path), n = path.length; if (k && k.length === n * 3) { let same = true; for (let i = 0; i < n; i++) if (k[i * 3] !== path[i][0] || k[i * 3 + 1] !== path[i][1]) { same = false; break; } if (same) return k; }
  k = new Float64Array(n * 3); for (let i = 0; i < n; i++) { const [ax, ay] = path[i], [bx, by] = path[i + 1] ?? path[i]; k[i * 3] = ax; k[i * 3 + 1] = ay; k[i * 3 + 2] = Math.hypot(bx - ax, by - ay); }
  lengths.set(path, k); return k;
};
const segDist = (path, x, y) => {
  let best = 1e9, near = Infinity, along = 0, run = 0; const L = lengthsOf(path), n = path.length, parts = Math.max(1, n - 1);
  for (let i = 0; i < parts; i++) {
    const q = i + 1 < n ? i + 1 : i, ax = L[i * 3], ay = L[i * 3 + 1], bx = L[q * 3], by = L[q * 3 + 1], len = L[i * 3 + 2];
    const t = len ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (len * len))) : 0;
    const dx = x - ax - (bx - ax) * t, dy = y - ay - (by - ay) * t, sq = dx * dx + dy * dy;
    if (sq <= near) { const d = Math.hypot(dx, dy); if (d < best) { best = d; near = sq * 1.000000001 + 1e-300; along = run + len * t; } }
    run += len;
  }
  return { d: best, along, total: run };
};

const cache = new WeakMap();
export function layout(d) {
  if (cache.has(d)) return cache.get(d);
  const N = d.terrain.network, ex = d.extent;
  const flip = (r) => ({ ...r, min: [-r.max[0], r.min[1]], max: [-r.min[0], r.max[1]], ...(r.down && { down: r.down.replace(/[+-]x/, (s) => (s[0] === '+' ? '-x' : '+x')) }), ...(r.z && r.axis !== 'y' && { z: [r.z[1], r.z[0]] }) });
  const both = (list) => list.flatMap((r) => (r.min[0] === -r.max[0] ? [r] : [r, flip(r)]));
  const halls = both(N.tunnels.halls), ramps = both(N.tunnels.ramps), D = N.floor;
  // walk-in caves (3 Dec, the owner: "walk into it, not down", like Under): level floor at ground height under a mountain.
  // mouths = the ground kept level in front of each opening
  const caves = fitOut(both(N.tunnels.caves?.halls ?? []), N.tunnels.caves?.h ?? 5), mouths = both(N.tunnels.caves?.mouths ?? []), CH = N.tunnels.caves?.h ?? 5;
  // Covered ramps start at the doorway. Only their shallow roof needs a small rounded hill.
  const open = ramps.filter((r) => !r.cover), FALL = 2.5;      // FALL x height = how far the sides spread (walkable)
  const along = (r, from, to, side = 0) => {     // a strip between two distances from the ramp's top end (negative = in front), widened by side
    const a = r.down[1] === 'x' ? 0 : 1, min = [...r.min], max = [...r.max];
    if (r.down[0] === '+') { min[a] = r.min[a] + from; max[a] = r.min[a] + to; } else { max[a] = r.max[a] - from; min[a] = r.max[a] - to; }
    min[1 - a] -= side; max[1 - a] += side;
    return { min, max };
  };
  const entrances = ramps.filter((r) => r.cover).map((r) => {
    const a = r.down[1] === 'x' ? 0 : 1, s = r.down[0] === '+' ? 1 : -1, h = N.tunnels.kinds[r.kind].h;
    const hillHeight = r.kind === 'tank' ? 9 : 6.5;
    const body = along(r, 0, 0, 0);
    return { r, a, s, plane: s > 0 ? r.min[a] : r.max[a], fall: FALL * hillHeight,
      porch: along(r, 0, 0), body, ch: h, h: hillHeight,
      front: along(r, -6, 0, 2) };

  });
  // is a point on an entrance face (only as far sideways as its mountain reaches)
  const onFace = (e, px, py) => Math.abs((e.a ? py : px) - e.plane) < 1e-6 &&
    (e.a ? px : py) >= e.body.min[1 - e.a] - 2 && (e.a ? px : py) <= e.body.max[1 - e.a] + 2;

  // 27 Dec: a passage under open ground or without a roof needs no hill over it; one with a raised floor needs a higher one
  const humps = caves.filter((c) => !c.cliff && !c.sunk && !c.open).map((c) => ({ ...c, h: (c.h ?? CH) + Math.max(0, ...(c.z ?? [0])) }));
  const fronts = [...mouths, ...entrances.map((e) => e.front)];
  // 28 Dec: the rounded shoulder of a hill also ran across the road straight ahead of its opening, as a step of up to 2.8 m: a tank could not get in, and where the
  // road between two such openings had no other way out a player was caught. So the shoulder is cut through straight ahead, as far as it reaches (22 m from the hall)
  const REACH = 22, aprons = mouths.flatMap((m) => {
    const c = humps.find((q) => rectGap(q, m) < 0.6); if (!c) return [];
    const a = c.max[0] <= m.min[0] + 0.6 || c.min[0] >= m.max[0] - 0.6 ? 0 : 1, s = c.max[a] <= m.min[a] + 0.6 ? 1 : c.min[a] >= m.max[a] - 0.6 ? -1 : 0; if (!s) return [];
    const from = s > 0 ? m.max[a] : m.min[a]; let to = s > 0 ? c.max[a] + REACH : c.min[a] - REACH;
    for (const q of humps) if (q !== c && q.max[1 - a] > m.min[1 - a] && q.min[1 - a] < m.max[1 - a]) { const edge = s > 0 ? q.min[a] : q.max[a]; if ((edge - from) * s >= 0 && (to - edge) * s > 0) to = edge; }   // never through the roof of the next tunnel
    if ((to - from) * s <= 0) return [];
    const min = [...m.min], max = [...m.max]; min[a] = Math.min(from, to); max[a] = Math.max(from, to);
    return [{ min, max, a, from }];
  });
  // Rounded doorway mound with a gently widening flat approach.
  const massif = (x, y, skip) => entrances.reduce((best, e) => {
    const along = ((e.a ? y : x) - e.plane) * e.s;
    const half = (e.r.max[1 - e.a] - e.r.min[1 - e.a]) / 2;
    const side = Math.abs((e.a ? x : y) - (e.r.max[1 - e.a] + e.r.min[1 - e.a]) / 2);
    const round = e.h * (1 - ss(0, e.fall, Math.hypot(along, Math.max(0, side - half))));
    // No discontinuity beyond 2 m from the jamb, hence no sideways rock blades.
    const front = e === skip || along < 0;
    if (front) return Math.max(best, round * ss(half, half + 2 + 1 * Math.max(0, -along), side));
    // 7 Dec (the owner: floating gaps): over the ramp the hill must stay above the tunnel roof, or the thin roof juts out with open sides.
    // The extra height falls away sideways over FALL x its height, so it stays walkable. Check: roof-cover.mjs
    const len = e.r.max[e.a] - e.r.min[e.a];
    const need = along > len ? 0 : Math.max(0, D * Math.min(1, along / len) + e.ch + 0.6);
    return Math.max(best, round, need > 0 ? need * (1 - ss(0, FALL * need, Math.max(0, side - half))) : 0);

  }, 0);

  // grid lines: every 4 m, plus every tunnel edge and kerb edge
  const lines = (axis, limit) => {
    const set = new Set();
    for (let v = -limit; v <= limit; v += 4) set.add(v);
    set.add(limit);
    if (N.valley && axis === 0) for (let v = -18; v <= 18; v += 2) set.add(v);
    for (const p of N.snow_piles ?? []) for (const sign of (axis === 0 ? [-1,1] : [1]))
      for (const offset of [-p.r,-p.top,0,p.top,p.r]) set.add(sign*(p.c[axis]+offset));
    // a lipped road is straight along x: lines exactly on its edges, and every 2 m along it
    for (const road of (N.drives ?? []).filter((q) => q.lip !== undefined)) {
      const half = road.w / 2, xs = road.path.map((p) => p[0]), top = Math.max(...road.z) + road.lip;
      if (axis === 1) for (const off of [0, half, half + LIP.up, half + LIP.up + LIP.crest, half + LIP.up + LIP.crest + top / LIP.face]) for (const s of [-1, 1]) set.add(+(road.path[0][1] + s * off).toFixed(2));
      else for (let v = Math.floor(Math.min(...xs) - half - 8); v <= Math.max(...xs) + half + 8 && v <= 0; v += 2) { set.add(v); set.add(-v || 0); }
    }
    for (const r of [...halls, ...caves, ...fronts, ...humps, ...entrances.map((e) => e.porch), ...entrances.map((e) => e.body)]) { set.add(r.min[axis]); set.add(r.max[axis]); }
    for (const k of N.cliffs ?? []) {
      const at = [...k.outline, ...(k.ramp?.path ?? [])].map((p) => p[axis]);
      for (let v = Math.floor(Math.min(...at) - 4); v <= Math.max(...at) + 4; v += 2) { set.add(v); if (axis === 0) set.add(-v || 0); }
    }
    for (const c of caves.filter((h) => h.arch)) for (let v = c.min[axis] + 2; v < c.max[axis]; v += 2) set.add(v);
    for (const e of entrances) if (axis === 1 - e.a) for (const v of [e.body.min[axis] - 2, e.body.max[axis] + 2]) set.add(v);
    for (const m of fronts) for (const v of [m.min[axis] - BANK, m.max[axis] + BANK]) set.add(+v.toFixed(2));
    for (const r of ramps) for (const v of [r.min[axis] - KERB, r.min[axis], r.max[axis], r.max[axis] + KERB]) set.add(+v.toFixed(2));
    return [...set].sort((a, b) => a - b);
  };

  const rampZ = (r, x, y) => {      // 0 at the high end, D at the low end
    const axis = r.down[1] === 'x' ? 0 : 1, p = axis ? y : x, len = r.max[axis] - r.min[axis];
    const t = r.down[0] === '+' ? (p - r.min[axis]) / len : (r.max[axis] - p) / len;
    return D * Math.max(0, Math.min(1, t));
  };
  const atEntry = (r, x, y) => {    // the side you walk in from: no kerb there
    const axis = r.down[1] === 'x' ? 0 : 1, p = axis ? y : x;
    return r.down[0] === '+' ? p < r.min[axis] : p > r.max[axis];
  };

  // ---- hills (never where a tunnel mouth, building, road yard or Tiberium field must stay level)
  const fieldPads = fields(d).map(([x, y]) => ({ min: [x - (d.tiberium_pad_half ?? 18), y - (d.tiberium_pad_half ?? 18)], max: [x + (d.tiberium_pad_half ?? 18), y + (d.tiberium_pad_half ?? 18)] }));
  const flats = [...(d.terrain.flat ?? []), ...fieldPads].map((f) => ({ min: [Math.min(f.min[0], f.max[0]), f.min[1]], max: [Math.max(f.max[0], f.min[0]), f.max[1]] }));
  function hills(x, y) {
    const ax = -Math.abs(x);
    let h = 0;
    for (const m of N.ridges ?? []) {
      const q = segDist(m.path, ax, y).d + 5 * (noise(ax / 11, y / 11) - 0.5);
      h = Math.max(h, m.h * (1 - ss(m.r * 0.25, m.r, q)) * (0.85 + 0.3 * noise(ax / 17 + 7, y / 17)));
    }
    // 25 Dec 2026: rolling ground between the bases (terrain.network.swell). It joins the hills here, so lanes, pads and tunnel mouths stay
    // level and walkable() still holds every slope to what a soldier can climb. keep: places that need their ground as it was
    if (N.swell) {
      const W = N.swell, k = (1 - ss(W.reach - 18, W.reach, -ax)) * (W.keep ?? []).reduce((v, r) => v * ss(0, 14, rectDist(r, ax, y)), 1);
      if (k > 0) h = Math.max(h, k * W.height * ss(0.3, 0.72, cloud(ax + W.seed * 37, y + W.seed * 11, W.size ?? 58)));
    }
    for (const p of N.snow_piles ?? []) h = Math.max(h, snowPileHeight(p, ax, y));
    if (h) for (const c of N.clear ?? []) h *= ss(0, 10, segDist(c.path, ax, y).d - c.w / 2);
    if (h) for (const f of flats) h *= ss(1, 12, rectDist(f, x, y));
    if (h) for (const m of aprons) h *= ss(0, 10, Math.min(rectDist(m, x, y), rectDist(m, -x, y)));   // the foot of the tunnel's own mountain reached out over the road as well
    for (const L of N.lookouts ?? []) {                      // flat-topped mound, steep sides, one narrow way up
      const q = Math.hypot(ax - L.c[0], y - L.c[1]);
      h = Math.max(h, L.h * (1 - ss(L.r, L.r + 4, q)));
      for (const way of L.ways) {
        const s = segDist([way, L.c], ax, y), rise = Math.min(1, s.along / Math.max(1, s.total - L.r));
        // cut: the path replaces the hill it climbs (carves into a ridge) instead of only filling up to it
        const w = 1 - ss(2, 4.5, s.d);
        h = L.cut && q > L.r ? h + (L.h * rise - h) * w : Math.max(h, L.h * rise * w);
      }
    }
    return h;
  }
  // walkable by rule (3 Dec, the owner: hit a wrong point on a hill and you fall to the bottom and are stuck): any slope steeper than
  // SLOPE is widened outwards (flat tops and peaks keep their height), and nothing may rise faster than SLOPE from ground that must
  // stay level. On a 2 m grid, west half only (mirrored).
  const SLOPE = N.slope ?? 0.62, G = 2;
  let grid = null;
  function walkable() {
    const nx = Math.round(ex.x / G) + 1, ny = Math.round(2 * ex.y / G) + 1;
    const up = new Float64Array(nx * ny), cap = new Float64Array(nx * ny).fill(1e9);
    const level = [...flats, ...fronts, ...open];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = -ex.x + i * G, y = -ex.y + j * G, k = i * ny + j;
      up[k] = hills(x, y);
      if (level.some((r) => y > r.min[1] - G && y < r.max[1] + G && (rectDist(r, x, y) < G || rectDist(r, -x, y) < G)) || (N.clear ?? []).some((c) => segDist(c.path, x, y).d < c.w / 2)) cap[k] = 0;
    }
    const sweep = (a, better) => {
      for (const dir of [1, -1, 1, -1]) for (let n = 0; n < nx * ny; n++) {
        const k = dir > 0 ? n : nx * ny - 1 - n, i = (k / ny) | 0, j = k % ny;
        for (const [di, dj] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
          const p = i + di, q = j + dj;
          if (p >= 0 && q >= 0 && p < nx && q < ny) a[k] = better(a[k], a[p * ny + q], SLOPE * G * (di && dj ? Math.SQRT2 : 1));
        }
      }
    };
    sweep(up, (v, n, step) => Math.max(v, n - step));
    sweep(cap, (v, n, step) => Math.min(v, n + step));
    return { ny, v: up.map((h, k) => Math.min(h, cap[k])) };
  }
  const cliffProfiles = (N.cliffs ?? []).map((k) => {
    const xs = k.outline.map(([x]) => x), ys = k.outline.map(([, y]) => y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const half = (Math.max(...xs) - Math.min(...xs)) / 2;
    const side = Math.sign(Math.min(...ys) + Math.max(...ys)) || 1;
    const front = Math.min(...ys.map((y) => y * side));
    const back = Math.max(...ys.map((y) => y * side));
    const bunker = (d.extra_models ?? []).find((m) => m.onHill && m.model === 'm03-bunker-1' &&
      inPoly(k.outline, -Math.abs(m.at[0]), m.at[1]));
    const landing = k.ramp?.path.at(-1);
    const pad = bunker && [-Math.abs(bunker.at[0]), bunker.at[1]];
    const approachX = landing && (landing[0] + cx) / 2;
    const approach = landing && pad && [[approachX, landing[1]], [approachX, pad[1]], pad];
    const access = approach && [landing, ...approach];
    return { k, cx, half, side, front, back, pad, access, approach, perimeter: [...k.outline, k.outline[0]] };
  });
  // Round the crown above the existing rock shell so portals and their jambs keep their cover.
  function cliffs(x, y) {
    const ax = -Math.abs(x);
    let top = 0;
    for (const { k, cx, half, side, front, back, pad, access, approach, perimeter } of cliffProfiles) {
      const inside = inPoly(k.outline, ax, y), edge = segDist(perimeter, ax, y).d;
      const far = (inside ? -edge : edge) + 2.6 * (noise(ax / 4.5 + 3, y / 4.5) - 0.5);
      const shell = 1 - ss(-0.6, k.face ?? 2.2, far);
      let h = (k.h + 0.7 * (noise(ax / 8, y / 8 + 11) - 0.5)) * shell;
      if (shell > 0) {
        const along = ss(front, back - 8, y * side);
        const across = (ax - cx) / half;
        const spine = 0.16 * Math.sin(along * 2 * Math.PI);
        const ridge = 1 - ss(0, 1.05, Math.abs(across - spine));
        const shoulder = 1 - ss(0, 0.85, Math.abs(across - spine + 0.46));
        const inset = 2 + 3 * noise(ax / 10 + 5, y / 10);
        const rim = 1.8 * ss(0.26, 0.76, noise(ax / 7, y / 7 + 19));
        let crown = rim + k.h * (0.24 + 0.88 * along) * (0.75 * ridge + 0.25 * shoulder) *
          ss(0, inset + Math.min(half * 0.35, 7), inside ? edge : 0);
        if (pad) crown *= ss(5, 11, Math.hypot(ax - pad[0], y - pad[1]));
        if (access) crown *= ss(1.8, 7, segDist(access, ax, y).d);
        if (k.ramp) crown *= ss(k.ramp.w / 2 + 1, k.ramp.w / 2 + 8, segDist(k.ramp.path, ax, y).d);
        h += crown * shell;
      }
      if (k.ramp) {   // { path: [foot, top], w }
        const s = segDist(k.ramp.path, ax, y);
        // rise: the climb ends after this many metres and the rest runs level along the top (to a bridge), so nothing of the rock sticks up through it
        const on = 1 - ss(k.ramp.w / 2, k.ramp.w / 2 + 1.8, s.d), deck = k.h * Math.min(1, s.along / (k.ramp.rise ?? s.total));
        h = k.ramp.rise ? (h > deck && s.along < k.ramp.rise ? h : h + (deck - h) * on) : Math.max(h, deck * on);
      }
      if (approach) h = Math.max(h, k.h * (1 - ss(1.5, 3.5, segDist(approach, ax, y).d)));
      // a cave mouth stays open, but the two points where the arch's side walls end keep the cliff, or the side stands open
      const jamb = caves.some((c) => c.cliff && [c.min[0], c.max[0]].some((u) => Math.abs(u - x) < 0.1) && [c.min[1], c.max[1]].some((v) => Math.abs(v - y) < 0.1));
      if (!jamb) for (const m of fronts) h *= ss(0, 0.2, rectDist(m, x, y));
      top = Math.max(top, h);
    }
    return top;
  }
  // 25 Dec 2026: a map with an outline has a real shape: C, W, a ring... Its mountains start at the outline, not at a rectangle
  const RUN = N.outline?.run ?? 26;
  // 25 Dec (the owner: "the mountains need to be nice and pretty to look at"): each kind of place has its own kind of mountain.
  // up = metres in from the foot. Ridged noise makes real ridgelines and gullies; plain noise only ever made cones.
  const ridged = (x, y, s) => 1 - Math.abs(2 * cloud(x, y, s) - 1), step = (h, tall, sharp) => { const k = Math.floor(h / tall), f = h / tall - k; return (k + ss(sharp, 1, f)) * tall; };
  const PEAKS = {
    // long sharp crests with gullies running down between them
    jagged: (x, y, up) => { const crest = ridged(x + 40, y + 90, 62) ** 1.4, spur = ridged(x + 500, y + 20, 25); return ss(0, 34, up) * (17 + 30 * crest) * (0.74 + 0.38 * spur) + 2.4 * ss(6, 16, up) * (noise(x / 7, y / 7) - 0.5); },
    // sand banked against stepped cliffs with flat tops, and now and then a lone taller block
    mesa: (x, y, up) => { const cap = 17 + 9 * Math.round(2.4 * Math.max(cloud(x + 70, y + 310, 72), 1 - ss(30, 50, Math.min(ex.x - Math.abs(x), ex.y - Math.abs(y))))), wide = up + 7 * (cloud(x + 900, y, 19) - 0.5); const raw = cap * (0.16 * ss(0, 8, wide) + 0.84 * ss(6, 19, wide)); return (raw < 3.4 ? raw : Math.max(3.4, step(raw, 7.5, 0.52)) + 0.9 * (noise(x / 9, y / 9) - 0.5)) + 0.16 * Math.max(0, up - 8); },   // the tops lean back a little, so there is no bowl to be caught in
    // broad shoulders, one behind another
    rolling: (x, y, up) => { const big = cloud(x + 210, y + 60, 58), low = cloud(x + 30, y + 700, 24); return ss(-2, 40, up) * (15 + 27 * big) * (0.84 + 0.32 * low) + 5 * ss(12, 26, up) * Math.max(0, ridged(x, y, 33) - 0.62) / 0.38; },
    crag: (x, y, up) => { const crest = ridged(x + 340, y + 15, 44); return step(ss(0, 30, up) * (15 + 22 * crest), 5.5, 0.35) * 0.55 + 0.45 * ss(0, 30, up) * (15 + 22 * crest); },
  };
  const peak = N.outline && PEAKS[N.mountains];
  // no needles: a point may not stand higher than its second-highest neighbour, so every top is a crest or a flat, never a spike
  const upAt = (x, y) => { const frame = Math.min(ex.x - Math.abs(x), ex.y - Math.abs(y)), inside = openness(N.outline, x, y, (a, b) => cloud(a + 300, b + 500, 46)) + RUN; return (inside < frame ? RUN : 30) - Math.min(frame, inside); };
  const blunt = (x, y, up) => { const own = peak(x, y, up); if (own < 5) return own; const near = [[4, 0], [-4, 0], [0, 4], [0, -4]].map(([a, b]) => { const u = upAt(x + a, y + b); return u > 0 ? peak(x + a, y + b, u) : 0; }).sort((a, b) => b - a); return Math.min(own, near[1] + 0.8); };
  // 0 beside anything that must keep its room, 1 from 12 m out
  const roomAt = (x, y) => { const ax = -Math.abs(x); let r = 12; for (const q of [...flats, ...fronts, ...open]) r = Math.min(r, rectDist(q, x, y), rectDist(q, -x, y)); for (const q of [...(N.keep ?? []), ...(d.landmarks ?? []).map((l) => ({ min: [l.box[0], l.box[2]], max: [l.box[1], l.box[3]] }))]) r = Math.min(r, rectDist(q, ax, y)); for (const c of N.clear ?? []) r = Math.min(r, segDist(c.path, ax, y).d - c.w / 2 - 2); return ss(0, 12, r); };
  // the same spot is asked for many times (shape, slope, light, props): remember it to the millimetre
  const known = new Map();
  // the other half of a map with two different halves (N.join = the west half's ground): along the middle line the ground is the west's, and
  // it turns into this half's own between 10 and 34 m out, so hills and mountains run across the line without a step
  const west = N.join ? layout({ ...d, terrain: { ...d.terrain, network: { ...N.join, join: undefined } } }) : null;
  function height(x, y, skip) {
    const a = Math.abs(x); if (!west || a >= 34) return ownHeight(x, y, skip);
    const w = west.height(-a, y, skip), u = ss(10, 34, a); return u <= 0 ? w : +(w + (ownHeight(x, y, skip) - w) * u).toFixed(3);
  }
  function ownHeight(x, y, skip) {
    if (skip) return heightOf(x, y, skip);
    const id = Math.round((x + 1000) * 1000) * 1e7 + Math.round((y + 1000) * 1000); let h = known.get(id);
    if (h === undefined) known.set(id, h = heightOf(x, y)); return h;
  }
  function heightOf(x, y, skip) {
    const inside = N.outline ? openness(N.outline, x, y, (a, b) => cloud(a + 300, b + 500, 46)) + RUN : 1e9;
    const ax = -Math.abs(x), frame = Math.min(ex.x - Math.abs(x), ex.y - Math.abs(y)), edge = Math.min(frame, inside);
    grid ??= walkable();
    const fx = Math.max(0, Math.min(ex.x - 0.001, ax + ex.x)) / G, fy = Math.max(0, Math.min(2 * ex.y - 0.001, y + ex.y)) / G;
    const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, at = (p, q) => grid.v[p * grid.ny + q];
    let h = at(i, j) * (1 - u) * (1 - w) + at(Math.min(i + 1, (ex.x / G) | 0), j) * u * (1 - w) + at(i, j + 1) * (1 - u) * w + at(Math.min(i + 1, (ex.x / G) | 0), j + 1) * u * w;
    h = Math.max(h, cliffs(x, y));
    // 7 Dec (the owner: no peaks): terrain "rocks" are rounded snow domes, wide enough to walk up, and drawn on 2 m triangles (lines())
    for (const k of N.rocks ?? []) {
      const q = Math.hypot(ax - k.c[0], y - k.c[1]) / domeRadius(k) + 0.08 * (noise(ax / 9, y / 9) - 0.5);
      let dome = k.h * (1 - ss(0, 1, q));
      for (const f of flats) dome *= ss(1, 8, rectDist(f, x, y));
      for (const m of fronts) dome *= ss(0, 6, rectDist(m, x, y));
      h = Math.max(h, dome);
    }
    const border = N.outline ? (inside < frame ? RUN : 30) : N.borderRun ?? 44;
    if (edge < border) {                                       // boundary kept low under the cargo plane's run to the airstrip
      const rise = peak ? blunt(x, y, border - edge) : (1 - ss(2, border, edge)) * (26 + 16 * noise(x / 23, y / 23) + 6 * noise(x / 8, y / 8));
      h = Math.max(h, Math.min(rise, N.outline ? 17 + 60 * ss(20, 46, Math.abs(Math.abs(x) - 312 + slideOf(d))) + 30 * ss(150, 185, Math.abs(y)) : 18 + 30 * ss(20, 44, Math.abs(y + 68))) * fronts.reduce((k, m) => k * ss(0, 8, rectDist(m, x, y)), 1));
    }
    // snow hump over a cave (3 Dec, the owner: "build the tunnels up like a snow hump and then flat after"): rounded shoulders beside the
    // opening so the roof does not stick out as a slab, sloping away to flat ground
    let hump = 0;
    for (const c of humps) hump = Math.max(hump, (c.h + 2.4 + 1.2 * noise(ax / 6, y / 6)) * (1 - ss(0, 22, rectDist(c, x, y))));
    for (const m of fronts) hump *= ss(0, BANK, rectDist(m, x, y));
    for (const m of aprons) hump = Math.min(hump, 0.6 * rectDist(m, x, y) + 12 * (1 - ss(0, 5.5, Math.abs((m.a ? y : x) - m.from))) * ss(0, BANK, rectDist(m, x, y)));   // beside the road it rises no steeper than a soldier walks
    for (const r of open) hump *= ss(KERB + 0.5, 7, rectDist(r, x, y));
    for (const f of flats) hump *= ss(1, 8, rectDist(f, x, y));
    h = Math.max(h, hump, massif(x, y, skip));
    // lakes (7 Dec): terrain.lakes [{c:[x,y], r, depth}] basins, one-sided (world x, not mirrored)
    for (const k of d.terrain.lakes ?? []) h -= (k.depth ?? 2.5) * (1 - ss(k.r * 0.45, k.r, Math.hypot(x - k.c[0], y - k.c[1])));
    if (N.valley) h -= floorDrop(N.valley, x, y) * (1 - ss(3, 9, h));   // 27 Dec: the ground falls from both bases to the middle; the rivers are cut after the roads are laid
    // 8 Dec: craters (N.basins, mirrored) and dirt roads that climb or cut (N.drives, mirrored) - the owner: depth in the maps
    for (const k of N.basins ?? []) h -= k.depth * (1 - ss(k.r * 0.6, k.r, Math.hypot(ax - k.c[0], y - k.c[1])));
    for (const road of N.drives ?? []) {
      const q = segDist(road.path, ax, y);
      if (q.d > road.w / 2 + 40) continue;
      if (road.lip !== undefined) { h = Math.max(h, ledgeHeight(road, q.d, driveHeight(road, q.along), h)); continue; }
      const target = driveHeight(road, q.along), shoulder = Math.max(6, Math.abs(target - h) / 0.45);
      h += (target - h) * (1 - ss(road.w / 2, road.w / 2 + shoulder, q.d));
    }
    if (N.valley) h -= channel(N.valley, x, y);
    // 26 Dec: the rampart round a base, almost sheer, added on whatever ground it crosses; never over a tunnel mouth or a pad. Last of all, or a raised road beside it would pull it down
    // 27 Dec (the owner: "better or thicker walls to hide the squareness"): N.wild walls bend, swell to 30 m and rise into uneven crests. Within 12 m of a road, a
    // pad, a tunnel mouth, a big place or a building (N.keep) they stand exactly as before, so no way in gets narrower
    const free = N.wild && (N.rampart ?? []).some((w) => segDist(w.path, ax, y).d < 34) ? roomAt(x, y) : 0;
    for (const w of N.rampart ?? []) {
      const bend = 16 * free, s = segDist(w.path, ax + bend * (cloud(ax + 610, y + 80, 34) - 0.5), y + bend * (cloud(ax + 90, y + 410, 34) - 0.5)), fat = free * (1 + 13 * ss(0.25, 0.75, cloud(ax + 220, y + 30, 40))); if (s.d > 14 + fat) continue;
      const rough = s.d + 1.5 * (noise(ax / 13, y / 13 + 9) - 0.5) + 3 * free * (cloud(ax + 15, y + 800, 11) - 0.5);
      let up = (w.h + 3 * (noise(ax / 24 + 3, y / 24) - 0.3)) * (1 - ss(5 + fat, 8.5 + fat, rough));
      // under the supply plane's climb (compose.mjs underPlane) the crest stays 3 m lower than the plane needs
      if (free) up += (ax > -274 && ax < -230 ? Math.max(0, Math.min(1, (0.33 * Math.abs(y + 6) - 5 - h - up) / 18)) : 1) * free * (3 + 15 * ss(0.3, 0.8, cloud(ax + 330, y + 270, 30))) * (1 - ss(1, 5 + fat * 0.8, rough));
      for (const f of flats) up *= ss(0.5, 4, rectDist(f, x, y));
      for (const m of fronts) up *= ss(0, 4, rectDist(m, x, y));
      h += up;
    }
    // behind the back wall of a base the ground dipped before the mountain began: a player on the wall fell in and stayed. It is solid rock up to the crest now
    if (N.wild && ax < -190 && y < -112) h = Math.max(h, Math.min(0.33 * Math.abs(y + 6) - 5, 15 + 9 * cloud(ax + 330, y + 270, 30)) * ss(-113, -121, y) * ss(-190, -204, ax) * roomAt(x, y));
    // 27 Dec: a spike that peak-check.mjs found (N.blunt [[x, y, height]], west half) is brought down to its neighbours
    for (const [bx, by, top] of N.blunt ?? []) h = Math.min(h, top + 1.2 * Math.max(0, Math.hypot(ax - bx, y - by) - 2.5));
    // 27 Dec: a hollow on a mountain top that somebody could climb into and not leave is filled to its rim (compose.mjs finds them)
    for (const [bx, by, r, top] of N.fill ?? []) h = Math.max(h, top - 2.5 * Math.max(0, Math.hypot(ax - bx, y - by) - r));
    // 29 Dec: a plot that has to be level whatever was raised there: the ground on both sides of a tank gate (N.level [{ min, max, z }], west half). It has the last word
    for (const p of N.level ?? []) { const q = rectDist(p, ax, y); if (q < 10) h = (p.z ?? 0) + (h - (p.z ?? 0)) * ss(0, 10, q); }
    return +h.toFixed(3);
  }

  const cells = new Map();
  function cell(x0, y0, x1, y1) {
    const id = x0 + ',' + y0 + ',' + x1 + ',' + y1;
    if (!cells.has(id)) cells.set(id, makeCell(x0, y0, x1, y1));
    return cells.get(id);
  }
  function makeCell(x0, y0, x1, y1) {
    const x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    const ramp = ramps.find((r) => inRect(r, x, y));
    // the face of a mountain is a sheer step in the ground: a corner on it takes the height from this cell's side
    const own = (px, py) => {
      const e = entrances.find((q) => onFace(q, px, py));
      return height(px, py, e && ((e.a ? y : x) - e.plane) * e.s < 0 ? e : undefined);      // a cell in front does not see that mountain
    };
    const door = entrances.find((e) => inRect(e.porch, x, y));
    if (door) return { kind: 'cave', indoor: true, door, hall: false, air: [[() => 0, () => door.ch], [(px, py) => Math.max(own(px, py), door.ch + 0.6), () => SKY]] };
    if (ramp && !ramp.cover) return { kind: 'ramp', ramp, air: [[(px, py) => rampZ(ramp, px, py), () => SKY]] };
    if (ramp) {
      const floor = (px, py) => rampZ(ramp, px, py), ceil = (px, py) => floor(px, py) + N.tunnels.kinds[ramp.kind].h;
      return { kind: 'ramp', ramp, indoor: true, air: [[floor, ceil], [(px, py) => Math.max(own(px, py), ceil(px, py) + 0.6), () => SKY]] };
    }
    const kerb = open.some((r) => inRect(r, x, y, KERB) && !atEntry(r, x, y));
    const ground = kerb ? () => KERB_H : own;
    const inside = halls.filter((h) => inRect(h, x, y)), tunnel = caves.find((h) => inRect(h, x, y)), cave = !!tunnel;
    // over a cave the top is the hill, never thinner than a 0.6 m snow lip at the opening, thickening to 2 m further in
    if (tunnel?.open) return { kind: 'ramp', cut: true, deep: true, air: [[(px, py) => caveFloor(tunnel, px, py), () => SKY]] };
    const base = (px, py) => (tunnel?.sunk || tunnel?.joined ? caveFloor(tunnel, px, py) : 0);
    // 28 Dec: 2 m only where a hill is heaped over a cave. Over a tunnel under the field 0.6 m is enough: 2 m lifted the ground into a step 0.8 m high all along it
    const lip = (px, py) => base(px, py) + (tunnel?.h ?? CH) + 0.6 + (tunnel?.sunk || tunnel?.joined ? 0 : 1.4) * ss(0, 6, Math.min(99, ...mouths.map((m) => rectDist(m, px, py))));
    const roof = cave ? (px, py) => Math.max(own(px, py), lip(px, py)) : ground;
    const air = [[roof, () => SKY]];
    if (cave) air.unshift([(px, py) => caveFloor(tunnel, px, py), (px, py) => caveFloor(tunnel, px, py) + (tunnel.arch ? archHeight(tunnel, px, py) : tunnel.h ?? CH)]);
    if (inside.length) { const top = D + Math.max(...inside.map((h) => N.tunnels.kinds[h.kind].h)); air.unshift([() => D, () => top]); }
    return { kind: cave ? 'cave' : kerb ? 'kerb' : 'ground', indoor: cave, arch: tunnel?.arch ? tunnel : null, cliff: !!tunnel?.cliff, deep: !!tunnel?.z, hall: inside.length > 0, air };
  }

  const out = { N, ex, D, CH, humps, entrances, onFace, halls, ramps, caves, mouths, height, cliffs, cell, rampZ, xs: lines(0, ex.x), ys: lines(1, ex.y) };
  cache.set(d, out);
  return out;
}

// 8 Dec (the owner: shoot down from a high road, no slipping off - only by ramming a tank over): flat deck, a lip that rises over LIP.up
// metres, a crest, then a face too steep to climb. The lip grows in as the road leaves the ground, so the ends stay open.
export const LIP = { up: 1.2, crest: 1.2, face: 1.2 };
export function ledgeHeight(road, off, deck, ground) {
  const rise = deck - ground, half = road.w / 2;
  if (rise <= 0) return ground;
  const lip = road.lip * Math.max(0, Math.min(1, (rise - 0.5) / 2));
  if (off <= half) return deck;
  if (off <= half + LIP.up) return deck + lip * (off - half) / LIP.up;
  return deck + lip - Math.max(0, off - half - LIP.up - LIP.crest) * LIP.face;
}

// 8 Dec (the owner: "maps too square, needs to have geometry"): a cave with arch: <height at the sides> is round-roofed and rough.
// The passage runs along x. h is the height in the middle.
export function archHeight(c, x, y) {
  const mid = (c.min[1] + c.max[1]) / 2, half = (c.max[1] - c.min[1]) / 2, t = Math.min(1, Math.abs(y - mid) / half);
  return c.arch + (c.h - c.arch) * Math.sqrt(1 - t * t) + 0.9 * (noise(-Math.abs(x) / 3.2, y / 3.2) - 0.5) * (1 - t * t * t);
}
// how far the rock of a side wall stands into the cave: little at the floor, more higher up, in uneven lumps
export function wallBulge(x, z, top) {
  const up = Math.max(0, Math.min(1, z / top));
  return Math.max(0, 1.3 * up * up + 1.5 * (noise(-Math.abs(x) / 3.1 + 7, z / 2.2) - 0.35));
}
// floor of a walk-in tunnel: level at ground height unless the hall says z:[at its min edge, at its max edge] along axis x or y
export function caveFloor(h, x, y) {
  if (!h.z) return 0;
  const a = h.axis === 'y' ? 1 : 0, t = Math.max(0, Math.min(1, ((a ? y : x) - h.min[a]) / (h.max[a] - h.min[a])));
  return h.z[0] + (h.z[1] - h.z[0]) * t;
}
// height of a road (N.drives) at a distance along it
export function driveHeight(road, along) {
  let run = 0;
  for (let i = 0; i + 1 < road.path.length; i++) {
    const len = Math.hypot(road.path[i + 1][0] - road.path[i][0], road.path[i + 1][1] - road.path[i][1]);
    if (along <= run + len || i + 2 === road.path.length) { const t = len ? Math.max(0, Math.min(1, (along - run) / len)) : 0; return road.z[i] + (road.z[i + 1] - road.z[i]) * t; }
    run += len;
  }
  return 0;
}

// the surface a person or a placed object stands on, seen from above
// 26 Dec 2026 (the owner: the halves are mirror images). terrain.network.east holds the east half's own ground: the map is then the west half of
// one layout and the east half of another, with the same bases, tunnels and middle line. Everything below asks for one side at a time.
const splits = new WeakMap();
export function sides(d) {
  const E = d.terrain?.network?.east; if (!E) return null;
  if (!splits.has(d)) {
    const { east, ...west } = d.terrain.network, w = { ...d, terrain: { ...d.terrain, network: west } }, e = { ...d, terrain: { ...d.terrain, network: { ...E, join: west } } };
    const a = layout(w), b = layout(e); a.ys = b.ys = [...new Set([...a.ys, ...b.ys])].sort((p, q) => p - q);   // the same points along the middle line
    splits.set(d, { w, e });
  }
  return splits.get(d);
}
export function networkHeight(d, x, y) {
  const two = sides(d); if (two) return networkHeight(x > 0 ? two.e : two.w, x, y);
  const L = layout(d), ramp = L.ramps.find((r) => inRect(r, x, y));
  return ramp ? L.rampZ(ramp, x, y) : L.height(x, y);
}

// what every builder and check gets: the pieces, with their joins softened (soft-joins.mjs)
export const networkMeshes = (d) => softJoins(bothSides(d));
function bothSides(d) {
  const two = sides(d); if (!two) return allMeshes(d);
  const out = [];
  for (const [half, s] of [[two.w, -1], [two.e, 1]]) for (const m of allMeshes(half, s)) {
    const at = new Map(), pick = [], keep = m.tris.map((t, i) => [t, i]).filter(([t]) => (m.verts[t[0]][0] + m.verts[t[1]][0] + m.verts[t[2]][0] > 0) === s > 0);
    if (!keep.length) continue;
    const tris = keep.map(([t]) => t.map((i) => { if (!at.has(i)) { at.set(i, pick.length); pick.push(i); } return at.get(i); })), some = (list) => list && pick.map((i) => list[i]);
    const passes = m.passes.map((p) => ({ ...p, uvs: some(p.uvs), ...(p.alpha && { alpha: some(p.alpha) }) }));
    out.push({ ...m, verts: some(m.verts), tris, uvs: some(m.uvs), passes, light: Array.isArray(m.light) ? some(m.light) : m.light, ...(m.surfaces && { surfaces: keep.map(([, i]) => m.surfaces[i]) }) });
  }
  // the two halves are drawn apart: along the middle line the east takes the west's mix of pictures and light, point for point
  const seam = new Map(), look = (m) => m.passes.map((p) => p.texture).join(), id = (m, v) => look(m) + '|' + v.map((n) => Math.round(n * 20)).join();
  const west = (m) => m.verts.reduce((a, v) => a + v[0], 0) < 0, edge = (fn) => (m) => m.verts.forEach((v, i) => { if (Math.abs(v[0]) < 0.01) fn(m, i, id(m, v)); });
  const floor = out.filter((m) => /^PW_F/.test(m.name));
  floor.filter(west).forEach(edge((m, i, k) => { if (!seam.has(k)) seam.set(k, { m, i }); }));
  // the west's own second drawing of a point (beside a hole in the ground) follows its first as well
  floor.forEach(edge((m, i, k) => {
    const o = seam.get(k); if (!o || (o.m === m && o.i === i)) return;
    m.passes.forEach((p, n) => { if (p.alpha) p.alpha[i] = o.m.passes[n].alpha[o.i]; }); if (Array.isArray(m.light) && Array.isArray(o.m.light)) m.light[i] = o.m.light[o.i];
  }));
  // a mountain triangle cannot show every ground picture. Where one meets the other half's ground, a picture only one of them has fades out on both
  const spot = new Map(); floor.forEach(edge((m, i) => { const k = m.verts[i].map((n) => Math.round(n * 20)).join(); if (!spot.has(k)) spot.set(k, []); spot.get(k).push({ m, i }); }));
  for (const list of spot.values()) {
    const names = list.map(({ m }) => new Set(m.passes.map((p) => p.texture)));
    for (const { m, i } of list) for (const p of m.passes) if (p.alpha && !p.add && p.alpha[i] > 0 && names.some((n) => !n.has(p.texture))) p.alpha[i] = 0;
  }
  const had = new Map();   // two halves, one set of names
  return out.map((m) => { const g = m.name.replace(/\d+$/, ''), n = (had.get(g) ?? 0) + (had.has(g) || !/TIB/.test(g) ? 1 : 1); had.set(g, n); return { ...m, name: g + (/TIB/.test(g) ? n : String(n).padStart(4, '0')) }; });
}
function allMeshes(d, half = 0) {
  const L = layout(d), { xs, ys, N } = L;
  const { ground: SNOW, rock: ROCK, dirt: DIRT, gravel: GRAVEL, stone: STONE, conc: CONC, tib: TIB, caveFloor: CAVE_FLOOR, caveRock: CAVE_ROCK, accent: ACCENT = d.terrain?.layers?.accent2, tint, tone } = lookOf(d);
  const lit = (l) => { if (!tone) return tint.map((t) => l * t); const w = Math.max(0, Math.min(1, (l / (N.snow_light ?? 1) - 0.6) / 0.35)); return tone.sun.map((s, k) => l * (tone.shade[k] + (s - tone.shade[k]) * w)); };
  const glowing = lighter(d);   // lamps and fires light the ground round them
  // 27 Dec: at night the lamps still burn underground. The night's blue is let in only part of the way there
  const outer = tone ? tone.sun : tint, INDOOR = Math.max(...outer) > 0.8 ? null : outer.map((t, k) => t + ([0.86, 0.8, 0.7][k] - t) * 0.6);
  // not for things with their own floor inside a cave ("under"): cutting for those opened a hole in the mountain above them (8 Dec)
  const outside = (d.extra_models ?? []).filter((m) => m.under === undefined && !SPANS.includes(m.model));
  const cuts = outside.length ? missionGroundCuts(loadMissionModels(outside, toPath(new URL('../game-data', import.meta.url))).placements) : [];
  const nx = xs.length - 1, ny = ys.length - 1;
    const cavernBoxes = (d.landmarks ?? []).filter((l) => l.kind === 'tiberium cavern').map((l) => {
      const [x0, x1, y0, y1] = l.box;
      return [x0, x1, y0, y1, x0 + 22, x1 - 22, (y0 + y1) / 2];
    });
  const cells = Array.from({ length: nx }, (_, i) => Array.from({ length: ny }, (_, j) => {
    const c = L.cell(xs[i], ys[j], xs[i + 1], ys[j + 1]);
    // 27 Dec: a flat-roofed room (both sides 16 m or more) can only match its roof along two of its four walls, unless the walls unfold from the roof
    if (c.indoor && !c.arch && N.mountains) { const x = -Math.abs((xs[i] + xs[i + 1]) / 2), y = (ys[j] + ys[j + 1]) / 2, h = (N.tunnels.caves?.halls ?? []).find((q) => inRect(q, x, y) && !q.arch && !q.cavern && (!q.z || q.z[0] === q.z[1]) && Math.min(q.max[0] - q.min[0], q.max[1] - q.min[1]) >= 16); if (h) c.roomUv = true; }
    if (c.indoor && cavernBoxes.length) {
      const x = -Math.abs((xs[i] + xs[i + 1]) / 2), y = (ys[j] + ys[j + 1]) / 2;
        const cb = cavernBoxes.find(([x0, x1, y0, y1, left, right, mid]) =>
          x >= x0 && x <= x1 && (y >= y0 && y <= y1 || (x <= left || x >= right) && y >= mid - 5 && y <= mid + 5));
        if (cb) {
          const [x0, x1, y0, y1, left, right, mid] = cb;
          c.cavernUv = true;
          c.cavernConnector = x < x0 || x > x1;
          c.cavernArch = [x0, x1, y0, y1, 3.5];
        }
    }
    return c;
  }));
  const z4 = (f, x, y) => +f(x, y).toFixed(3);
  // every height that meets at a grid corner, so walls are split there and neighbours share edges exactly
  const levels = (i, j) => {
    const set = new Set();
    for (const [a, b] of [[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]]) if (cells[a]?.[b]) for (const [lo, hi] of cells[a][b].air) {
      set.add(z4(lo, xs[i], ys[j]));
      if (hi(0, 0) < SKY) set.add(z4(hi, xs[i], ys[j]));
    }
    return [...set].sort((p, q) => p - q);
  };

  // ---- textures: every value depends on the position only, so neighbouring pieces always agree
  const caves = L.caves, roofedCaves = caves.filter((c) => !c.open);
  const slopeAt = (x, y) => Math.atan(Math.hypot(L.height(x + 2, y) - L.height(x - 2, y), L.height(x, y + 2) - L.height(x, y - 2)) / 4) * 180 / Math.PI;
  const trackWeight = (kind, x, y) => {
    let w = 0;
    for (const t of N.tracks ?? []) if (t.kind === kind) {
      const q = segDist(t.path, -Math.abs(x), y).d + 2.5 * (noise(x / 6, y / 6) - 0.5);
      w = Math.max(w, 1 - ss(t.w / 2 - 1, t.w / 2 + 2.5, q));
    }
    return w;
  };
  const heights = new Map();
  const heightOnce = (x, y) => { const id = x + ',' + y; if (!heights.has(id)) heights.set(id, L.height(x, y)); return heights.get(id); };
  const memo = new Map(), rocky = new Map();
  const rockAt = (x, y) => {
    const id = x + ',' + y;
    if (!rocky.has(id)) { const slope = slopeAt(x, y); rocky.set(id, (N.rock_max ?? 1) * Math.max(N.mountains ? ss(50, 60, slope) : 0, N.mountains === 'rolling' ? ss(30, 50, slope + 20 * (cloud(x, y, 15) - 0.5)) * (0.45 + 0.55 * ss(0.35, 0.6, cloud(x, y, 40))) : N.mountains === 'jagged' ? ss(30, 56, slope + 10 * (cloud(x, y, 24) - 0.5)) * (0.5 + 0.25 * ss(0.3, 0.65, cloud(x + 60, y, 38))) : Math.max(ss(20, 47, slope + 16 * (cloud(x, y, 18) - 0.5)), ss(9, 30, slope) * ss(0.42, 0.68, cloud(x, y, 34)) * 0.75))); }
    return rocky.get(id);
  };
  // 26 Dec: white snow beside dark rock shows every 4 m triangle unless the change is spread out. The rock is spread over SPREAD metres, more
  // where the two are far apart in brightness, so one triangle never carries more than about a quarter of the change
  const SPREAD = N.mountains ? (/snow/i.test(SNOW) ? 7.5 : /sand/i.test(SNOW) ? 5.5 : 0) : 0, spreads = new Map(), firsts = new Map();
  const first = (x, y) => { const id = x + ',' + y; if (!firsts.has(id)) firsts.set(id, Math.max(rockAt(x, y), 0.85 * ss(48, 60, slopeAt(x, y)))); return firsts.get(id); };
  const node = (i, j) => { const id = i + ',' + j; if (!spreads.has(id)) { let sum = 0, all = 0; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const w = Math.exp(-(a * a + b * b) * 8 / (SPREAD * SPREAD)); sum += w * first((i + a) * 4, (j + b) * 4); all += w; } spreads.set(id, sum / all); } return spreads.get(id); };
  const spread = (x, y) => { const i = Math.floor(x / 4), j = Math.floor(y / 4), u = x / 4 - i, v = y / 4 - j; return (node(i, j) * (1 - u) + node(i + 1, j) * u) * (1 - v) + (node(i, j + 1) * (1 - u) + node(i + 1, j + 1) * u) * v; };
  const ownSurface = (x, y) => {
    const id = x + ',' + y;
    if (!memo.has(id)) {
      const soft = N.blend === 2;
      const slope = slopeAt(x, y), patch = soft ? ss(0.42, 0.68, cloud(x, y, 34)) : ss(0.5, 0.82, noise(x / 19, y / 19));
      // blend 2: the rock line wanders up and down the slope, and starts lower, so a hill grows out of the ground
      // and each point takes a share of its neighbours' rock, so one 4 m ground triangle never swaps grass for cliff in a single step
      const ring = (r) => rockAt(x - r, y) + rockAt(x + r, y) + rockAt(x, y - r) + rockAt(x, y + r), cross = (r) => rockAt(x - r, y - r) + rockAt(x + r, y + r) + rockAt(x + r, y - r) + rockAt(x - r, y + r);
      const even = N.mountains ? 0.16 * rockAt(x, y) + 0.09 * ring(4) + 0.06 * cross(4) + 0.045 * ring(8) + 0.015 * cross(8) : 0;
      const rock = SPREAD ? spread(x, y) : N.mountains ? Math.max(even, 0.8 * ss(50, 60, slope)) : soft ? 0.36 * rockAt(x, y) + 0.12 * (rockAt(x - 4, y) + rockAt(x + 4, y) + rockAt(x, y - 4) + rockAt(x, y + 4)) + 0.04 * (rockAt(x - 4, y - 4) + rockAt(x + 4, y + 4) + rockAt(x + 4, y - 4) + rockAt(x - 4, y + 4))
        : Math.max(ss(24, 46, slope + 10 * (noise(x / 7, y / 7) - 0.5)), ss(14, 30, slope) * patch * 0.7);
      const gx = (L.height(x + 2, y) - L.height(x - 2, y)) / 4, gy = (L.height(x, y + 2) - L.height(x, y - 2)) / 4;
      const sun = (0.45 * -gx + -0.5 * -gy * -1 + 0.74) / Math.hypot(gx, gy, 1);
      const gravel = trackWeight('gravel', x, y);
      // blend 2: loose earth gathers where a slope meets the level, and worn ground shows in drifts
      const foot = soft ? ss(3, 11, slope) * (1 - ss(18, 34, slope)) * 0.6 * ss(0.3, 0.6, cloud(x + 200, y, 22)) : 0;
      const worn = soft ? (N.patches ?? 0.45) * ss(0.5, 0.74, cloud(x + 400, y + 90, 46)) : (N.patches ?? 0.45) * ss(N.patches ? 0.55 : 0.68, 0.9, noise(x / 27 + 40, y / 27));
      const dirt = Math.max(trackWeight('dirt', x, y) * 0.9, Math.max(worn, foot) * (1 - rock));
      const stain = Math.max(0, ...(N.stains ?? []).map((k) => 1 - ss(k.r * 0.6, k.r, Math.hypot(-Math.abs(x) - k.c[0], y - k.c[1]) + 5 * (noise(x / 8, y / 8) - 0.5))));
      const entrySnow = L.entrances.some((e) => rectDist(e.body, x, y) < e.fall);
      const snowed = entrySnow ? 1 : L.humps.length ? 1 - ss(6, 11, Math.min(...L.humps.map((c) => rectDist(c, x, y)))) : 0;   // keep the humps white
      // a mountain is read by its light: gullies are darker, crests catch the sun, and desert rock lies in bands
      let shade = 1;
      if (N.mountains) {
        const z = heightOnce(x, y), round = [[4, 0], [-4, 0], [0, 4], [0, -4]].reduce((s, [a, b]) => s + heightOnce(x + a, y + b), 0) / 4;
        shade = Math.max(0.74, Math.min(1.12, 1 + 0.08 * (z - round)));
        if (N.mountains === 'mesa' && z > 3) shade *= 1 - 0.17 * rock * ss(0.35, 0.6, noise(z / 2.3 + 0.6 * cloud(x, y, 40), 7.5));
      }
      memo.set(id, { bare: rock, rock: rock * (1 - gravel) * (1 - 0.85 * snowed), dirt: Math.max(dirt * (1 - snowed), stain * (1 - rock)), gravel, light: Math.max(N.mountains ? 0.46 : 0.55, Math.min(1, (0.55 + 0.5 * sun) * shade)) * (N.snow_light ?? 1) });   // snow_light: less glare
    }
    return memo.get(id);
  };
  // two different halves: the pictures are the west's along the middle line and turn into this half's own with the ground (see height)
  const westSurface = N.join ? allMeshes({ ...d, terrain: { ...d.terrain, network: { ...N.join, join: undefined } } }, 'surface') : null, mixes = new Map();
  const surface = !westSurface ? ownSurface : (x, y) => {
    const a = Math.abs(x); if (a >= 34) return ownSurface(x, y);
    const id = x + ',' + y;
    if (!mixes.has(id)) { const u = ss(10, 34, a), w = westSurface(-a, y), o = u > 0 ? ownSurface(x, y) : w; mixes.set(id, Object.fromEntries(Object.keys(w).map((k) => [k, w[k] + (o[k] - w[k]) * u]))); }
    return mixes.get(id);
  };
  if (half === 'surface') return surface;

  const groups = new Map();
  // 13 Dec: standalone cave-dress props (CD stalagmite/rubble fans, CL crystals and lamp glass, CP pipes) are
  // open-rim decals and props by design - the same class as dsp props, which the closed-surface rule has never
  // counted. They are flagged here so the terrain-watertightness checks skip them; every terrain group stays
  // fully counted. See FIX-LOG.md "1.0.14 closed-surface regression".
  const DECOR_GROUPS = new Set(['CD', 'CL', 'CP']);
  const rough = L.caves.filter((h) => h.arch), joints = L.caves.filter((h) => h.link);
  const shape = (p) => {
    for (const h of rough) {
      if (p[0] < h.min[0] - 0.01 || p[0] > h.max[0] + 0.01 || p[2] > h.arch + 0.7) continue;
      for (const [edge, inward] of [[h.min[1], 1], [h.max[1], -1]]) if (Math.abs(p[1] - edge) < 0.01) {
        // none at the very ends: the faces round the mouth meet these corners and must still fit
        const clear = Math.min(1, Math.max(0, Math.min(p[0] - h.min[0], h.max[0] - p[0])) / 3);
        // flat behind a built room, so the rock does not push through its back wall
        const behind = h.keep && inward < 0 ? Math.min(1, Math.max(0, Math.abs(p[0] - (h.min[0] + h.max[0]) / 2) - h.keep[0]) / 2) : 1;
        // flat where a side passage comes in, so its frame fits
        const door = joints.reduce((k, j) => (Math.abs((inward > 0 ? j.max[1] : j.min[1]) - edge) < 0.05 && j.min[0] >= h.min[0] && j.max[0] <= h.max[0] ? k * Math.min(1, Math.max(0, j.min[0] - p[0], p[0] - j.max[0]) / 3) : k), 1);
        return [p[0], +(p[1] + inward * clear * behind * door * wallBulge(p[0], p[2], h.arch)).toFixed(3), p[2]];
      }
    }
    return p;
  };
  const add = (group, passes, tri, want, light, surf = 0) => {
    if (half && (tri[0][0] + tri[1][0] + tri[2][0] > 0) !== half > 0) return;
    let [a, b, c] = tri.map(shape);
    // which way a face looks is judged before the rock is roughened: a lump can tip a roof strip past level and turn it inside out
    const [r0, r1, r2] = tri, p1 = [0, 1, 2].map((k) => r1[k] - r0[k]), p2 = [0, 1, 2].map((k) => r2[k] - r0[k]);
    const raw = [p1[1] * p2[2] - p1[2] * p2[1], p1[2] * p2[0] - p1[0] * p2[2], p1[0] * p2[1] - p1[1] * p2[0]];
    const u = [0, 1, 2].map((k) => b[k] - a[k]), v = [0, 1, 2].map((k) => c[k] - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-6) return;
    if (raw[0] * want[0] + raw[1] * want[1] + raw[2] * want[2] < 0) [b, c] = [c, b];
    const far = /^S[RPL]$/.test(group) && N.grid ? 420 : 96;   // a third of it is metres. The streets of a city are few triangles: long pieces
    const key = `${group}_${passes.map((s) => s.tex + (s.add ? '*' : '') + (s.scroll ?? '')).join('+')}_${Math.floor((a[0] + b[0] + c[0]) / far)}_${Math.floor((a[1] + b[1] + c[1]) / far)}`;
    if (!groups.has(key)) groups.set(key, { group, passes, verts: [], tris: [], light: [], surf: [], at: new Map(), ...(DECOR_GROUPS.has(group) && { decor: true }) });
    const m = groups.get(key);
    m.surf.push(surf);
    m.tris.push([a, b, c].map((p) => {   // already shaped
      const l = light(p), id = p.join(',') + '|' + l.toFixed(2) + '|' + passes.map((s) => (s.uv(p, n) ?? []).join(',') + ',' + (s.a?.(p) ?? '')).join(';');
      if (!m.at.has(id)) { m.at.set(id, m.verts.length); m.verts.push(p); const tints = group[0] === 'C' && group !== 'CP' ? [glowAt(caves, p), dressLight(caves, p)].filter(Boolean) : []; m.light.push(glowing(p, tints.reduce((c, g) => c.map((v, k) => Math.min(1, v * g[k])), INDOOR && /^C[CDFWP]/.test(group) ? daylit(p, INDOOR.map((t) => l * t), lit(l)) : lit(l)))); (m.uv ??= []).push(passes.map((s) => s.uv(p, n))); (m.alpha ??= []).push(passes.map((s) => s.a?.(p))); }
      return m.at.get(id);
    }));
  };
  const flat = (size) => (p) => [p[0] / size, p[1] / size];
  const wallUv = (p, n) => [(Math.abs(n[0]) > Math.abs(n[1]) ? p[1] : p[0]) / 8, p[2] / 8];
  // the lamp colour of a cave gives way to the colour of the day near an opening to the sky
  const SKYLIT = caves.filter((q) => q.open), daylight = (p) => { let near = 9; for (const q of SKYLIT) near = Math.min(near, rectDist(q, p[0], p[1])); return 1 - ss(0, 9, near); };
  const daylit = (p, inside, out) => { const k = SKYLIT.length ? daylight(p) : 0; return k ? inside.map((v, i) => v + ((Array.isArray(out) ? out[i] : out) - v) * k) : inside; };
  const GROUND = [
    { tex: SNOW, uv: flat(10) },
    { tex: ROCK, uv: (p) => [(p[0] + 0.7 * p[2]) / 12, (p[1] + 0.7 * p[2]) / 12], a: (p) => surface(p[0], p[1]).rock },
    { tex: DIRT, uv: flat(9), a: (p) => surface(p[0], p[1]).dirt },
    // 2026-12-07 blend fix: the fourth pass is the design's blend texture (terrain.layers.accent2, e.g. cht_cornsnow2 from blend-presets) when set.
    // Gravel covered 0 % of walkable ground in blend-score, so it gives its slot up. Alpha is a broad patch on snow, away from rock and dirt.
    // Without accent2 the gravel pass is unchanged.
    ACCENT
      ? { tex: ACCENT, uv: flat(28), a: (p) => (N.blend === 2 ? 0.85 * ss(0.36, 0.64, cloud(p[0] + 700, p[1] + 300, 58)) : 0.8 * ss(0.3, 0.7, noise(p[0] / 40, p[1] / 40))) * (1 - surface(p[0], p[1]).rock) * (1 - surface(p[0], p[1]).dirt) }
      : { tex: GRAVEL, uv: flat(7), a: (p) => surface(p[0], p[1]).gravel },
  ];
  // 25 Dec: rock drawn from above smears down a steep face. On mountains it is drawn from the side instead, twice, once facing each way,
  // and the second fades over the first by which way the slope looks, so there is no line and no smear. A mesh may carry four pictures,
  // so where there is rock the light second ground picture is left out; it has faded to nothing before rock begins.
  const faceX = (x, y) => { const gx = Math.abs(heightOnce(x + 4, y) - heightOnce(x - 4, y)), gy = Math.abs(heightOnce(x, y + 4) - heightOnce(x, y - 4)); return ss(0.38, 0.62, gx / (gx + gy + 1e-6)); };
  const faces = new Map(), faceAt = (p) => { const id = p[0] + ',' + p[1]; if (!faces.has(id)) faces.set(id, faceX(p[0], p[1])); return faces.get(id); };
  // 25 Dec: a point that belongs to both a rock piece and a plain piece must show the same mix on both, or there is a hard zig-zag line.
  // meets: every point of a rock piece (filled in before anything is drawn); there the pictures a rock piece cannot carry are at nothing.
  const spot = (p) => Math.round(p[0] * 20) + ',' + Math.round(p[1] * 20), meets = new Set(), open = new Set();
  const farRock = (p) => Math.max(...[[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]].map(([a, b]) => surface(p[0] + a, p[1] + b).rock));
  const clearOf = (p) => (1 - ss(0.001, 0.02, rockNear(p))) * (1 - 0.5 * ss(0.001, 0.05, farRock(p)));   // 27 Dec: meets is asked outside the memory below: a cave floor asks before it is filled in, and the early answer stayed (a hard line by the foundry)
  const rockNear = (p) => Math.max(...[[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4], [4, 4], [-4, 4], [4, -4], [-4, -4]].map(([a, b]) => surface(p[0] + a, p[1] + b).rock));
  if (N.mountains && GROUND[3].tex !== GRAVEL) { const was = GROUND[3].a, near = new Map(); GROUND[3] = { ...GROUND[3], a: (p) => { const id = p[0] + ',' + p[1]; if (!near.has(id)) near.set(id, was(p) * clearOf(p)); return meets.has(spot(p)) ? 0 : near.get(id); } }; }
  const bend = (p, k) => 8 * (cloud(p[0] + k, p[1] + 0.8 * p[2], 37) - 0.5);   // the picture wanders, so its repeats never line up in rows
  // three looks at the same rock: from above on gentle slopes, from the side on steep ones, from the other side where the face turns.
  // Each is only shown where it lies nearly square to the ground, so none of them ever smears. Paths fade out where they meet the rock.
  const sheer = new Map(), sheerAt = (p) => { const id = p[0] + ',' + p[1]; if (!sheer.has(id)) sheer.set(id, ss(33, 48, slopeAt(p[0], p[1]))); return sheer.get(id); };
  if (N.mountains) { const was = GROUND[2].a, near = new Map(); GROUND[2] = { ...GROUND[2], a: (p) => { const id = p[0] + ',' + p[1]; if (!near.has(id)) near.set(id, was(p) * clearOf(p)); return meets.has(spot(p)) ? 0 : near.get(id); } }; }
  // what each of the three looks must show, adding up to exactly the rock there is; a picture on top hides what is under it, so each gets
  // the share of what is left. However a piece draws its rock, the total is the same and neighbours agree
  const looks = (p) => { const r = surface(p[0], p[1]).rock, s = r * sheerAt(p), top = s * faceAt(p), mid = s - top; return [1 - (1 - r) / Math.max(1e-6, 1 - s), mid / Math.max(1e-6, 1 - top), top]; };
  // which way a cliff faces is worked out point by point; where it turns a tight corner one triangle can face the other way, and its picture
  // would be smeared. Such a triangle takes the picture that faces it (26 Dec: the canyon maze had 0.58 % smeared rock)
  const turned = (a, b) => Math.abs(a) > 1.8 * Math.abs(b), alongX = (p) => [(p[0] + bend(p, 0)) / 15, (1.15 * p[2] + bend(p, 300)) / 15], alongY = (p) => [(p[1] + 5 + bend(p, 600)) / 13, (1.15 * p[2] + bend(p, 900)) / 13];
  const MOUNTAIN = [GROUND[0],
    { tex: ROCK, uv: (p) => [(p[0] + bend(p, 0)) / 13, (p[1] + bend(p, 300)) / 13], a: (p) => looks(p)[0] },
    { tex: ROCK, uv: (p, n) => (n && turned(n[0], n[1]) ? alongY(p) : alongX(p)), a: (p) => looks(p)[1] },
    { tex: ROCK, uv: (p, n) => (n && turned(n[1], n[0]) ? alongX(p) : alongY(p)), a: (p) => looks(p)[2] }];
  const rockAll = (p) => surface(p[0], p[1]).rock;
  const rocky3 = (q) => N.mountains && q.some((p) => surface(p[0], p[1]).rock > 0.001);
  // 8 Dec: sheer steps in the ground (beside tunnel mouths) were textured as if flat and drew as streaks: same layers, upright
  const upright = (size) => (p, n) => [(Math.abs(n[0]) > Math.abs(n[1]) ? p[1] : p[0]) / size, p[2] / size];
  // the steepest triangles: the ground and the first rock picture stand upright too, facing the way the triangle does
  const CRAG = MOUNTAIN.map((pass, k) => (k === 0 ? { ...pass, uv: upright(10) } : k === 1 ? { ...pass, uv: (p, n) => (Math.abs(n[0]) > Math.abs(n[1]) ? MOUNTAIN[3] : MOUNTAIN[2]).uv(p) } : pass));
  const LEDGE = [MOUNTAIN[0], { ...MOUNTAIN[1], a: rockAll }];   // the level top of a cliff: rock seen from above, with the change of picture on the edge itself
  const GROUNDWALL = GROUND.map((pass, k) => ({ ...pass, uv: upright(k === 1 ? 12 : k === 2 ? 9 : 10) }));
  const selected = tunnelMaterials(d.tunnelSet);
  // a cliff turns into the ground round it at its edges; its inside stays bare rock
  const CLIFF = !N.mountains ? [{ tex: CAVE_ROCK, uv: upright(8) }] : [{ tex: CAVE_ROCK, uv: upright(8) }, { tex: SNOW, uv: upright(10), a: (p) => (open.has(spot(p)) ? 1 : 0) }, { tex: ROCK, uv: upright(13), a: (p) => (open.has(spot(p)) ? rockAll(p) : 0) }];
  const later = [], put = (group, passes, q, want, light) => {
    if (!N.mountains || !group.startsWith('FG')) return add(group, passes, q, want, light);
    for (const p of q) { if (group === 'FGC' || rocky3(q)) meets.add(spot(p)); if (group !== 'FGC') open.add(spot(p)); }
    later.push([group, passes, q, want, light]);
  };
  const onCliff = (q) => (N.cliffs ?? []).length > 0 && q.some((p) => L.cliffs(p[0], p[1]) > 0.5);
  const WALL = [{ tex: selected?.wall ?? STONE, uv: wallUv }], KERBTOP = [{ tex: selected?.doorway ?? STONE, uv: flat(8) }], FLOOR = [{ tex: selected?.floor ?? CONC, uv: flat(8) }], CEIL = [{ tex: selected?.ceiling ?? STONE, uv: flat(8) }];
  // 27 Dec (the owner, of a square of sand under a daylight shaft: "it should be blended"): the ground from outside lies over a bare cave floor under every
  // opening to the sky and thins out over about seven metres, in drifts. In a timber tunnel it runs right through
  const SANDY = caves.filter((q) => STYLES[q.dress]?.frames), drift = (p) => {
    let near = 1e9; for (const q of SKYLIT) near = Math.min(near, rectDist(q, p[0], p[1])); const sand = near < 12 ? 1 - ss(0, 7, near * (0.75 + 0.7 * noise(p[0] / 2.7, p[1] / 2.7))) : 0;
    return sand;
  };
  // under a roof no grass grows and no snow lies: there the same ground is trodden bare
  const TRODDEN = /gras|snow/i.test(SNOW) ? DIRT : SNOW, trod = (p) => (SANDY.some((q) => rectDist(q, p[0], p[1]) < 0.01) ? 0.72 + 0.28 * ss(0.3, 0.7, noise(p[0] / 4, p[1] / 4)) : 0);
  const CFLOOR = [{ tex: selected?.floor ?? CAVE_FLOOR, uv: flat(8) }, ...(!selected && (SKYLIT.length || SANDY.length) ? [...(SANDY.length ? [{ tex: TRODDEN, uv: flat(10), a: trod }] : []), ...(SKYLIT.length ? [{ tex: SNOW, uv: flat(10), a: drift }] : []), ...(SKYLIT.length ? [GROUND[3]].map((g) => ({ ...g, a: (p) => { const k = daylight(p); return k ? g.a(p) * k : 0; } })) : [])] : [])], CWALL = [{ tex: selected?.wall ?? CAVE_ROCK, uv: wallUv }], CCEIL = [{ tex: selected?.ceiling ?? CAVE_ROCK, uv: flat(8) }];
  // 27 Dec: a built tunnel has walls and a roof of its own (cave-dress.mjs STYLES lining)
  // 28 Dec: the walls of an open pit are of the same rock or lining as the tunnel they belong to (they were grey stone blocks, also in a red canyon);
  // only a narrow way down for people keeps built stone
  const BUILT = new Set(wayPlan(caves, L.height).map((q) => q.c));   // these get a wall round the top (way-down.mjs)
  const pitWall = (x, y) => { const own = liningAt(x, y), c = caves.find((q) => q.open && inRect(q, x, y)); if (own && c && !selected?.wall && BUILT.has(c)) return [{ tex: wallOf(c), uv: (p, n) => [(Math.abs(n[0]) > Math.abs(n[1]) ? p[1] : p[0]) / wallPer, p[2] / wallPer] }]; return own ? [{ ...CWALL[0], tex: selected?.wall ?? own.wall }] : c && Math.min(c.max[0] - c.min[0], c.max[1] - c.min[1]) >= 8 ? CWALL : WALL; };
  const liningAt = (x, y) => { const h = caves.find((c) => STYLES[c.dress]?.lining && inRect(c, x, y)); return h ? STYLES[h.dress].lining : null; };
  // 8 Dec (the owner: "the top needs to be rock, not rock and grass, at the top of the entrance"): the face over and beside a way in is
  // rock on every map, and so is any steep ground within 4 m of one. Only real snow still settles on the top edge of the rock.
  const OVERMOUTH = [{ tex: selected?.doorway ?? CAVE_ROCK, uv: wallUv }], snowy = /snow|ice/i.test(SNOW);
  // 28 Dec: a tunnel that runs north to south has its mouths at the other two ends; over those a square of snow hung on the bare rock
  const byMouth = (q) => q.some((p) => p[2] > 1.5) && caves.some((c) => q.every((p) => p[1] > c.min[1] - 4 && p[1] < c.max[1] + 4) && [c.min[0], c.max[0]].some((x) => q.every((p) => Math.abs(p[0] - x) < 4.5)) || c.axis === 'y' && q.every((p) => p[0] > c.min[0] - 4 && p[0] < c.max[0] + 4) && [c.min[1], c.max[1]].some((y) => q.every((p) => Math.abs(p[1] - y) < 4.5)));
  const HOUSED = wayPlan(caves, L.height).filter((q) => q.kind === 'house').map((q) => q.c), housed = (p) => HOUSED.some((q) => rectDist(q, p[0], p[1]) < 0.01);   // no grass and no snow under the roof of an entrance house
  const RAMP = [{ tex: CONC, uv: flat(8) }, { tex: SNOW, uv: flat(10), a: (p) => (housed(p) ? 0 : SKYLIT.some((q) => !STYLES[q.dress]?.floor && rectDist(q, p[0], p[1]) < 0.01) ? 1 : ss(0.35, 0.95, 1 - p[2] / L.D)) }];
  const ENTRYRAMP = [{ tex: selected?.floor ?? CAVE_FLOOR, uv: flat(8) }, { tex: SNOW, uv: flat(10), a: (p) => 1 - ss(0, 4, -p[2]) }];
  // as bright as outdoors at the edge of an opening to the sky, down to cave light nine metres in
  const inCave = (p) => { const k = p ? daylight(p) : 0; return k ? 0.7 + (under(p) - 0.7) * k : 0.7; };
  const builtFloor = (i, j, c) => { const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2, h = c.indoor && !c.arch && caves.find((q) => STYLES[q.dress]?.lining && inRect(q, x, y)); return h ? h.floor ?? STYLES[h.dress].floor : null; };
  const floorOf = (hall) => hall && (hall.floor ?? STYLES[hall.dress]?.floor);
  const inward = (p) => Math.min(99, ...L.entrances.filter((e) => inRect(e.porch, p[0], p[1], 0.01)).map((e) => ((e.a ? p[1] : p[0]) - e.plane) * e.s));
  const DOORFLOOR = [{ tex: selected?.floor ?? CAVE_FLOOR, uv: flat(8) }, { tex: SNOW, uv: flat(10), a: (p) => 1 - ss(0, 7, inward(p)) }];
  // snow spills over the top edge of the cut rock face
  const FACE = [{ tex: selected?.doorway ?? CAVE_ROCK, uv: wallUv }, { tex: SNOW, uv: wallUv, a: (p) => (/snow|ice/i.test(SNOW) ? ss(-2.5, -0.2, p[2] - L.height(p[0], p[1])) : 0) }];
  const under = (p) => 0.62 + 0.38 * ss(L.D * 0.9, 0, p[2]);   // dimmer the deeper you are

  // 7 Dec (the owner: no peaks): ground triangles are split where the ground curves. The choice depends only on the edge's two ends, so the
  // triangles on both sides of an edge always agree and no crack can open.
  const mids = new Map();
  const onDome = (v) => (N.rocks ?? []).some((k) => Math.hypot(-Math.abs(v[0]) - k.c[0], v[1] - k.c[1]) < domeRadius(k) + 3);   // only the domes need it
  const midpoint = (p, q) => {
    const id = [p, q].map((v) => v.join(',')).sort().join('|');
    if (!mids.has(id)) {
      let m = null;
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.5 && onDome(p) && onDome(q) && [p, q].every((v) => Math.abs(heightOnce(v[0], v[1]) - v[2]) < 0.002)) {
        const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, z = z4(L.height, x, y);
        if (Math.abs(z - (p[2] + q[2]) / 2) > 0.2) m = [x, y, z];
      }
      mids.set(id, m);
    }
    return mids.get(id);
  };
  const refine = (tri) => {
    const m = [0, 1, 2].map((e) => midpoint(tri[e], tri[(e + 1) % 3]));
    const n = m.filter(Boolean).length;
    if (!n) return [tri];
    const [a, b, c] = tri;
    let parts;
    if (n === 3) parts = [[a, m[0], m[2]], [m[0], b, m[1]], [m[2], m[1], c], [m[0], m[1], m[2]]];
    else {
      // turn the triangle so the unsplit case is always the same: n=1 splits edge 0, n=2 splits edges 0 and 1
      const turn = n === 1 ? m.findIndex(Boolean) : (m.findIndex((v) => !v) + 1) % 3;
      const [p, q, r] = [0, 1, 2].map((k) => tri[(turn + k) % 3]), m0 = m[turn], m1 = m[(turn + 1) % 3];
      parts = n === 1 ? [[p, m0, r], [m0, q, r]] : [[m0, q, m1], [p, m0, m1], [p, m1, r]];
    }
    return parts;   // one level only: 4 m ground becomes 2 m where it curves
  };

  // the roof over a cell, if it is within 1.5 m of the height z, or within what the steepest way down climbs over a longer step
  const roofed = (i, j, z, step = 0) => { for (const [, hi] of cells[i]?.[j]?.air ?? []) { const h = hi((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2); if (h < SKY && Math.abs(h - z) < Math.max(1.5, 0.6 * step)) return h; } return null; };
  const ceilingUv = (i, j, z) => {
    // 28 Dec: each step is compared with the step before, not with the start: on a steep way down the count stopped after 1.5 m of height, the tunnel
    // seemed wider than long, and its roof pattern was laid crosswise
    const span = (axis) => { const v = axis ? ys : xs, step = (q, w) => ((v[q + 1] ?? v[q]) - v[q] + (v[w + 1] ?? v[w]) - v[w]) / 2; let a = axis ? j : i, b = a; for (let h = z; (h = roofed(axis ? i : a - 1, axis ? a - 1 : j, h, a > 0 ? step(a - 1, a) : 0)) !== null;) a--; for (let h = z; (h = roofed(axis ? i : b + 1, axis ? b + 1 : j, h, step(b, b + 1))) !== null;) b++; return [v[a], v[b + 1]]; };
    const x = span(0), y = span(1), cross = y[1] - y[0] <= x[1] - x[0] ? 1 : 0, [from, to] = cross ? y : x, repeats = Math.max(1, Math.round((to - from) / 8));
    return (p) => [p[1 - cross] / 8, p[2] / 8 + repeats * (p[cross] - from) / (to - from)];
  };

  // a curved roof carries the wall's pattern straight over: it starts at the wall's top on one side and arrives a whole number
  // of repeats later on the other. A point at wall height is an edge point, wherever the lumpy rock has moved it.
  const archUv = (h) => {
    const wide = h.max[1] - h.min[1], repeats = Math.max(1, Math.round(wide / 8));
    return (p) => {
      const y = p[2] <= h.arch + 0.02 ? (p[1] < (h.min[1] + h.max[1]) / 2 ? h.min[1] : h.max[1]) : p[1];
      return [p[0] / 8, h.arch / 8 + repeats * (y - h.min[1]) / wide];
    };
  };

  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const c = cells[i][j], corner = [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]];
    c.air.forEach(([lo, hi], k) => {
      const top = k === c.air.length - 1;
      const f = corner.map(([x, y]) => [x, y, z4(lo, x, y)]);
      const [passes, group, light] = c.kind === 'ramp' && !c.indoor ? [RAMP, c.cut ? 'CR' : 'FR', under]
        : c.indoor && c.ramp && !top ? [ENTRYRAMP, 'CR', inCave] : c.door && !top ? [DOORFLOOR, 'CP', inCave] : !top ? (lo(0, 0) === 0 || c.deep ? [builtFloor(i, j, c) ? [{ tex: builtFloor(i, j, c), uv: flat(6) }] : floorOf(c.arch) ? [{ tex: floorOf(c.arch), uv: flat(c.arch.floor ? 12 : 8) }] : CFLOOR, 'CF', inCave] : [FLOOR, 'FF', under])
        : c.kind === 'kerb' ? [KERBTOP, 'FK', () => 0.9] : [GROUND, 'FG', (p) => surface(p[0], p[1]).light];
      // split along the flatter diagonal
      const order = Math.abs(f[0][2] - f[2][2]) <= Math.abs(f[1][2] - f[3][2]) ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
      for (const t of order) {
        // the mountain's far side is never seen: not drawing it gives the map its real shape and saves the triangles
        // by the middle line both halves must leave out the same: only what neither of them needs (26 Dec: a square stub of rock stood out of the map there)
        if (group === 'FG' && N.outline) {
          const far = (o, [x, y]) => openness(o, -Math.abs(x), y) < -(N.outline.run ?? 26) - 34, own = (n) => (half > 0 ? far({ ...N.outline, east: undefined }, f[n]) : openness(N.outline, f[n][0], f[n][1]) < -(N.outline.run ?? 26) - 34);
          const other = half === 0 ? null : half > 0 ? N.join?.outline : N.outline.east;
          if (t.every(own) && (half === 0 || t.every((n) => Math.abs(f[n][0]) >= 40) || (other && t.every((n) => far(other, f[n]))))) continue;
        }
        let pieces = group === 'FG' ? refine(t.map((n) => f[n])) : [t.map((n) => f[n])];
        // outdoor ground only: cut it away under building floors (ground-cut.mjs)
        if (group === 'FG') for (const cut of cuts) pieces = pieces.flatMap((q) => subtract(q, cut));
        // a near-sheer piece of ground (the bank beside a tunnel mouth) gets the upright texturing, or it streaks
        for (const q of pieces) {
          const u = [0, 1, 2].map((k) => q[1][k] - q[0][k]), v = [0, 1, 2].map((k) => q[2][k] - q[0][k]);
          const nz = Math.abs(u[0] * v[1] - u[1] * v[0]), steep = group === 'FG' && nz < 0.33 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], nz);
          // anything over about 50 degrees on a cliff is rock face, not grass
          if (group === 'FG' && (onCliff(q) || byMouth(q)) && nz < 0.65 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], nz)) put('FGC', CLIFF, q, [0, 0, 1], light);
          else if (steep) put('FGW', rocky3(q) ? CRAG : GROUNDWALL, q, [0, 0, 1], light); else if (group === 'FG' && passes === GROUND && rocky3(q)) { const lie = nz / Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], nz); put(group, lie < 0.59 ? CRAG : lie > 0.92 && q.some((p) => sheerAt(p) > 0.4) ? LEDGE : MOUNTAIN, q, [0, 0, 1], light); } else put(group, passes, q, [0, 0, 1], light);
        }
      }
      if (hi(0, 0) < SKY) {
        const r = corner.map(([x, y]) => [x, y, z4(hi, x, y)]);
        const [roofTex, roofGroup, roofLight] = r[0][2] > 0 || c.indoor ? [CCEIL, 'CC', inCave] : [CEIL, 'FC', under];
        const uv = c.arch ? archUv(c.arch) : c.cavernArch && !c.cavernConnector ? archUv({ min: [c.cavernArch[0], c.cavernArch[2]], max: [c.cavernArch[1], c.cavernArch[3]], arch: c.cavernArch[4] }) : c.cavernUv || c.roomUv ? flat(8) : ceilingUv(i, j, (r[0][2] + r[2][2]) / 2);
        const own = c.indoor && liningAt((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2), fitted = roofTex.map((q) => ({ ...q, uv, ...(own && { tex: own.roof }) }));
        for (const t of [[0, 1, 2], [0, 2, 3]]) add(roofGroup, fitted, t.map((n) => r[n]), [0, 0, -1], roofLight);
      }
    });
  }

  for (const piece of later) add(...piece);
  cavernParts(roofedCaves, { add, roof: archHeight, rock: selected?.wall ?? CAVE_ROCK, noise });

  dressParts(caves, { add, roof: archHeight, rock: selected?.wall ?? CAVE_ROCK, high: L.CH });
  finishWays(caves, { add, ground: L.height, snow: /snow/i.test(SNOW) ? SNOW : null, theme: d.studio?.theme ?? d.theme });   // 27 Dec: no way into the ground is left as a bare slot
  bulkheads(roofedCaves, { add, roof: archHeight, rock: selected?.wall ?? CAVE_ROCK });
  portals(roofedCaves, { add, roof: archHeight, rock: selected?.wall ?? CAVE_ROCK });
  waterfalls(N.falls ?? [], { add, heightAt: L.height, ...(N.valley && { stone: CAVE_ROCK, sink: 9 }) });
  if (N.valley) { water(N.valley, { add }); curtains(N.valley, { add, heightAt: L.height }); }
  streets(N.streets ?? [], { add }); if (N.grid) cityGrid(N.grid, { add });

  // ---- walls: on each cell edge, wherever one side is air and the other is solid
  // 27 Dec: beside a rock pillar of a cliff gallery the ground climbs 15 m within half a metre and crosses the lines of the hall's floor and roof.
  // The bands between the lines only make sense where no two of them cross, so such a wall is built in parts, from crossing to crossing
  const wall = (P, Q, i0, j0, i1, j1, toQ) => {
    const ends = [[xs[i0], ys[j0]], [xs[i1], ys[j1]]], lines = [P, Q].flatMap((c) => c.air.flat()).map((f) => ends.map(([x, y]) => (f(x, y) >= SKY ? SKY : z4(f, x, y)))).filter((z) => z[0] < SKY && z[1] < SKY), at = new Set();
    if (P.cliff || Q.cliff) lines.forEach((a, n) => { for (const b of lines.slice(n + 1)) { const p = a[0] - b[0], q = a[1] - b[1]; if (p * q < 0 && Math.min(Math.abs(p), Math.abs(q)) > 0.02) at.add(+(p / (p - q)).toFixed(6)); } });
    const cuts = [0, ...[...at].filter((t) => t > 0.001 && t < 0.999).sort((p, q) => p - q), 1];
    for (let n = 0; n + 1 < cuts.length; n++) wallPart(P, Q, i0, j0, i1, j1, toQ, cuts.length > 2 ? { t: [cuts[n], cuts[n + 1]], lines } : null);
  };
  const wallPart = (P, Q, i0, j0, i1, j1, toQ, part) => {
    const ends = [[xs[i0], ys[j0]], [xs[i1], ys[j1]]], mix = (a, t) => (t === 0 ? a[0] : t === 1 ? a[1] : +(a[0] + (a[1] - a[0]) * t).toFixed(3));
    const e = part ? part.t.map((t) => [0, 1].map((k) => +(ends[0][k] + (ends[1][k] - ends[0][k]) * t).toFixed(5))) : ends;
    // a line's height at both ends of this part, straight between the wall's own corners
    const on = (f) => { const z = ends.map(([x, y]) => (f(x, y) >= SKY ? SKY : z4(f, x, y))); return part && z[0] < SKY && z[1] < SKY ? part.t.map((t) => mix(z, t)) : z; };
    const curves = new Map();
    for (const c of [P, Q]) for (const [lo, hi] of c.air) for (const f of [lo, hi]) {
      const z = on(f);
      if (z[0] < SKY) curves.set(z.join(','), z);
    }
    const sorted = [...curves.values()].sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    const level = (f) => { if (!part) return (f(...e[0]) + f(...e[1])) / 2; const z = on(f); return (z[0] + z[1]) / 2; };
    const airAt = (c, z) => c.air.some(([lo, hi]) => z > level(lo) && z < level(hi));
    const lv = [0, 1].map((s) => (part && part.t[s] > 0 && part.t[s] < 1 ? [...new Set(part.lines.map((z) => mix(z, part.t[s])))].sort((p, q) => p - q) : s ? levels(i1, j1) : levels(i0, j0)));
    for (let k = 0; k + 1 < sorted.length; k++) {
      const a = sorted[k], b = sorted[k + 1], mid = (a[0] + a[1] + b[0] + b[1]) / 4;
      if (airAt(P, mid) === airAt(Q, mid)) continue;
      const sides = [0, 1].map((s) => lv[s].filter((z) => z >= a[s] - 1e-6 && z <= b[s] + 1e-6).map((z) => [e[s][0], e[s][1], z]));
      const dir = airAt(Q, mid) ? toQ : toQ.map((v) => -v);
      if ((P.arch || Q.arch) && P.arch !== Q.arch && toQ[1] && b[0] < SKY) for (const s of [0, 1]) {
        // cut at the same fixed heights in every wall, so two walls that share a curved edge share its points and leave no sliver
        for (let z = 1.6; z < b[s] - 1e-6; z = +(z + 1.6).toFixed(3)) if (z > a[s] + 1e-6 && !sides[s].some((p) => Math.abs(p[2] - z) < 1e-6)) sides[s].push([e[s][0], e[s][1], z]);
        sides[s].sort((p, q) => p[2] - q[2]);
      }
      const natural = P.kind === 'ground' && Q.kind === 'ground' && !P.hall && !Q.hall;
      const byCave = P.indoor || Q.indoor;
      const open = airAt(P, mid) ? P : Q, outdoors = open.air.findIndex(([lo, hi]) => mid > level(lo) && mid < level(hi)) === open.air.length - 1;
      const face = L.entrances.some((q) => e.every((p) => Math.abs(p[q.a] - q.plane) < 1e-6) && e.some((p) => L.onFace(q, p[0], p[1])));   // the cut rock face
      const [passes, group, light] = face && mid > 0 ? [FACE, 'CM', (p) => surface(p[0], p[1]).light]
        : natural ? (byMouth([...sides[0], ...sides[1]]) ? [OVERMOUTH, 'CS', (p) => surface(p[0], p[1]).light] : [GROUNDWALL, 'FGW', (p) => surface(p[0], p[1]).light])
        : (P.cut || Q.cut) && !byCave ? [pitWall((e[0][0] + e[1][0]) / 2 + dir[0] * 0.5, (e[0][1] + e[1][1]) / 2 + dir[1] * 0.5), 'CV', under]   // the built stone walls of a cutting
        : byCave && outdoors && !(P.cliff || Q.cliff) ? [OVERMOUTH, 'CS', (p) => surface(p[0], p[1]).light]
        : byCave && (mid > 0 || P.ramp || Q.ramp || P.deep || Q.deep) ? [CWALL, 'CW', inCave] : [WALL, 'FW', under];
      // 7 Dec (the owner: textures must match up): cave rock whose top edge is the snow ground fades into snow there, with no cut line
      const meetsSnow = (group === 'CM' || group === 'CW') && b[0] < SKY && [P, Q].some((c) => c.air.length && e.every(([x, y], s) => Math.abs(z4(c.air.at(-1)[0], x, y) - b[s]) < 0.01));
      const topAt = (p) => (Math.hypot(p[0] - e[0][0], p[1] - e[0][1]) < 1e-6 ? b[0] : b[1]);
      // not on a cliff (8 Dec): there the rock over the arch stays rock to the very top
      const mine = group === 'CW' && liningAt((e[0][0] + e[1][0]) / 2 + dir[0] * 0.5, (e[0][1] + e[1][1]) / 2 + dir[1] * 0.5);
      let shown = mine ? [{ ...CWALL[0], tex: mine.wall }] : meetsSnow && snowy && !(P.cliff || Q.cliff) ? [FACE[0], { ...FACE[1], a: (p) => ss(-2.5, -0.2, p[2] - topAt(p)) }] : passes;
      if ((open.cavernUv || open.cavernConnector || open.roomUv) && group === 'CW') {
        // Unfold each wall into the roof plane around its upper edge. The roof
        // coordinates agree at the join, and each metre down adds 1/8 repeat.
        const roof = open.air.find(([lo, hi]) => mid > (lo(...e[0]) + lo(...e[1])) / 2 && mid < (hi(...e[0]) + hi(...e[1])) / 2)[1];
        const roofZ = e.map(([x, y]) => z4(roof, x, y));
          const archBox = open.cavernConnector ? null : open.cavernArch;   // 29 Dec: the same rule as the roof above; a room in a cavern had another one, and its walls did not meet the roof
          const uv = (p) => {
          const dz = p[2] - (p[0] === e[0][0] && p[1] === e[0][1] ? roofZ[0] : roofZ[1]);
            // 26 Dec: the wall starts from the roof's own picture at the edge they share (it used the map position, so the pattern jumped)
            const r = archBox && archUv({ min: [archBox[0], archBox[2]], max: [archBox[1], archBox[3]], arch: archBox[4] })([p[0], p[1], Math.max(p[2], archBox[4] + 1)]);
            return archBox ? [r[0] + dir[0] * dz / 8, r[1] + dir[1] * dz / 8] : [(p[0] + dir[0] * dz) / 8, (p[1] + dir[1] * dz) / 8];
        };
        shown = [{ ...shown[0], uv }, ...shown.slice(1)];
      }
      // 8 Dec: a hall with "ends" has built walls across its two ends (a steel gable), not rock
      const built = group === 'CW' && toQ[0] && caves.find((c) => c.ends && [c.min[0], c.max[0]].some((x) => e.every((p) => Math.abs(p[0] - x) < 0.01)) && e.every((p) => p[1] > c.min[1] - 0.01 && p[1] < c.max[1] + 0.01));
      let u = 0, v = 0;
      while (u + 1 < sides[0].length || v + 1 < sides[1].length) {
        const left = u + 1 < sides[0].length && (v + 1 >= sides[1].length || sides[0][u + 1][2] <= sides[1][v + 1][2]);
        const p0 = sides[0][u], p1 = sides[1][v];
        const p2 = left ? sides[0][u + 1] : sides[1][v + 1];
        if (left) u++; else v++;
        // 13 Dec cinderforge: a side can have no level inside the band (e.g. a sealed neighbour cell whose
        // levels() is empty), which used to put undefined into the triangle and crash the whole run inside
        // add(). Skip the degenerate quad instead; the seed then fails the closed-surface check normally
        // and the seed loop moves on to the next seed.
        if (!p0 || !p1 || !p2) continue;
        add(built ? 'CE' : meetsSnow ? 'CM' : group, built ? [{ tex: built.ends, uv: upright(6) }] : shown, [p0, p1, p2], dir, light);
      }
    }
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (i + 1 < nx) wall(cells[i][j], cells[i + 1][j], i + 1, j, i + 1, j + 1, [1, 0, 0]);
    if (j + 1 < ny) wall(cells[i][j], cells[i][j + 1], i, j + 1, i + 1, j + 1, [0, 1, 0]);
  }

  // Tiberium ground: its own patch just over the flat field pad, snow underneath and green on top, the green breaking up and fading
  // out into the snow (3 Dec, the owner: no hard edge). Separate mesh with two layers: a fifth layer in the ground pieces is not drawn.
  const greens = (N.greens ?? []).flatMap((g) => (g.c[0] === 0 ? [[g.c[0], g.c[1], g.r]] : [[g.c[0], g.c[1], g.r], [-g.c[0], g.c[1], g.r]]));
  greens.push(...glowPatches(d, [...greens, ...fields(d).map(([x, y]) => [x, y, d.tiberium_radius || 22])]));   // [x, y, r, colour]: blue ground under blue crystals
  // 27 Dec: only the harvesters' own field has a level pad. Any other patch may lie on a slope, where a flat disc hung up to 1.75 m over the grass: it is laid on
  // the very triangles of the ground, as a green glow that thins out to nothing
  const drape = ([cx, cy, R, colour], k) => {
    const verts = [], tris = [], green = [], at = new Map(), out = 1.45 * R, soft = (x, y) => { const f = Math.hypot(x - cx, y - cy) / R; return f >= 1.45 ? 0 : +(0.85 * (1 - ss(0.55, 1.3, f + 0.7 * (noise(x / 5, y / 5) - 0.5)))).toFixed(3); };
    const put3 = (tri) => tris.push(tri.map((p) => { const id = p.map((v) => v.toFixed(3)).join(); if (!at.has(id)) { at.set(id, verts.length); verts.push([p[0], p[1], +(p[2] + 0.07).toFixed(3)]); green.push(soft(p[0], p[1])); } return at.get(id); }));
    const split = (tri, n) => { if (!n) return put3(tri); const m = (a, b) => a.map((v, i) => (v + b[i]) / 2), [a, b, c] = tri, ab = m(a, b), bc = m(b, c), ca = m(c, a); for (const q of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) split(q, n - 1); };
    for (const m of groups.values()) if (/^F[GR]/.test(m.group)) for (const t of m.tris) { const q = t.map((i) => m.verts[i]); if (q.some((p) => Math.hypot(p[0] - cx, p[1] - cy) < out)) split(q, 1); }
    // 31 Dec (the owner: "Tiberium field I take no damage"): the glow is only light and nobody touches it. What hurts is the ground somebody stands on, so where it is green the ground itself is Tiberium
    for (const m of groups.values()) if (/^F[GR]/.test(m.group)) m.tris.forEach((t, i) => { const q = t.map((v) => m.verts[v]); if (soft((q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3) > 0.3) m.surf[i] = 16; });
    const uv = verts.map(flat(8)); return { name: `PW_TIBGLOW${k + 1}`, verts, tris, uvs: uv, passes: [{ texture: colour === 'blue' ? BLUE_GROUND : TIB, uvs: uv, alpha: green, add: true }], light: verts.map(() => [1, 1, 1]), surfaces: tris.map(() => 16), solid: false };
  };
  const patches = [...fields(d).map(([x, y]) => [x, y, d.tiberium_radius || 22, true])].map(([cx, cy, R, field], k) => {
    const n = 48, z = L.height(cx, cy) + 0.1, rings = [0.3, 0.55, 0.7, 0.85, 1, 1.15, 1.3, 1.45];
    const verts = [[cx, cy, z]], green = [1];
    rings.forEach((f, ri) => {
      for (let i = 0; i < n; i++) {
        const a = 2 * Math.PI * i / n, r = R * f * (0.94 + 0.12 * noise(i * 0.7, k * 9 + ri));
        const x = +(cx + r * Math.cos(a)).toFixed(3), y = +(cy + r * Math.sin(a)).toFixed(3);
        verts.push([x, y, z]);
        green.push(ri === rings.length - 1 ? 0 : +(1 - ss(0.75, 1.3, f + 0.9 * (noise(x / 5, y / 5) - 0.5))).toFixed(3));
      }
    });
    const tris = Array.from({ length: n }, (_, i) => [0, 1 + i, 1 + (i + 1) % n]);
    for (let ri = 0; ri + 1 < rings.length; ri++) for (let i = 0; i < n; i++) {
      const p = 1 + ri * n + i, q = 1 + ri * n + (i + 1) % n;
      tris.push([p, p + n, q + n], [p, q + n, q]);
    }
    const snowUv = verts.map(flat(10)), tibUv = verts.map(flat(8));
    return { name: field ? `PW_TIBFIELD${k + 1}` : `PW_TIBGLOW${k + 1}`, verts, tris, uvs: snowUv, passes: [{ texture: SNOW, uvs: snowUv }, { texture: TIB, uvs: tibUv, alpha: green }],
      light: verts.map((p) => glowing(p, lit(surface(p[0], p[1]).light))), surfaces: tris.map(() => 16) };
  });
  const count = {};
  return [...patches, ...greens.map((g, k) => drape(g, fields(d).length + k)).filter((m) => m.tris.length), ...[...groups.values()].map((m) => {
    const n = (count[m.group] = (count[m.group] ?? 0) + 1);
    const passes = m.passes.map((s, k) => ({ texture: s.tex, uvs: m.uv.map((u) => u[k]), ...(s.a && { alpha: m.alpha.map((a) => a[k]) }), ...(s.add && { add: true }), ...(s.scroll && { scroll: s.scroll }) }));
    return { name: `PW_${m.group}${String(n).padStart(4, '0')}`, verts: m.verts, tris: m.tris, uvs: passes[0].uvs, passes, light: m.light, surfaces: m.surf, ...(m.decor && { decor: true }), ...((passes[0].add || m.group === 'WS') && { solid: false }) };   // a mesh that is only light (spray) is walked through
  })];
}
