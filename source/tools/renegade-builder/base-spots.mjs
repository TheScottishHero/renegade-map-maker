// base-spots.mjs (30 Dec 2026, a player: "add a Tiberium Silo between the GDI Power Plant and the Refinery" on a finished map): where in a base is there room for one more thing?
// Works on any finished map. The buildings are found by the names their walls have in the game (MGREF^..., MNPWR^...), the open ground by walking it from the ways of the vehicles.
// A spot is good when: its ground is flat and is really the ground; nothing stands in it, hangs in it or grows in it; no way of a vehicle, no place where people appear and no zone is within
// reach of it; the way from the refinery out of the base keeps its width; and nobody is shut in or out: whatever a tank could reach before, it reaches afterwards.
import { objectsOf } from './faster-map.mjs';
import { Tris } from './sound-check.mjs';
import { contents } from '../map-studio/editor-files.mjs';
import { hull } from './fly-map.mjs';

export const ROLE = { REF: 'refinery', PWR: 'power plant', BAR: 'barracks', HND: 'barracks', WEP: 'factory', ATR: 'factory', AGD: 'defence', OBL: 'defence' };
export const SAID = { GDI: { refinery: 'the GDI Refinery', 'power plant': 'the GDI Power Plant', barracks: 'the Barracks', factory: 'the Weapons Factory', defence: 'the Advanced Guard Tower' }, Nod: { refinery: 'the Nod Refinery', 'power plant': 'the Nod Power Plant', barracks: 'the Hand of Nod', factory: 'the Airstrip', defence: 'the Obelisk' } };
// what is asked of the ground. half: half its width and depth. flat: how much its ground may go up and down. room: what must be free above it. wall: how far from any wall. gap: how far from a way.
export const SIZES = {
  silo: { half: [7.3, 6.7], flat: 0.4, room: 5.5, wall: 1.6, gap: 3.4, far: 45 },
  pad: { half: [8.8, 8.8], flat: 0.3, room: 7, wall: 1.2, gap: 1, far: 40, drivable: true },
  tower: { half: [2.4, 2.4], flat: 0.5, room: 11, wall: 1.6, gap: 3.6, far: 26 },
};
const REACH = 70, STEP = 1, UP = 0.75, TANK = 2;
const put = (t, v) => [0, 1, 2].map((r) => t[r * 4] * v[0] + t[r * 4 + 1] * v[1] + t[r * 4 + 2] * v[2] + t[r * 4 + 3]);
const toLine = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)) : 0; return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t); };
export function toHull(p, h) { let inside = h.length > 2, best = 1e9; h.forEach((a, i) => { const b = h[(i + 1) % h.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < 0) inside = false; best = Math.min(best, toLine(p, a, b)); }); return inside ? 0 : best; }
const angleOf = (tris) => { const n = new Float64Array(90); for (const [a, b, c] of tris) { const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), x = u[1] * w[2] - u[2] * w[1], y = u[2] * w[0] - u[0] * w[2], z = u[0] * w[1] - u[1] * w[0], l = Math.hypot(x, y); if (l < 1 || Math.abs(z) > l * 0.2) continue; n[((Math.round(Math.atan2(y, x) * 180 / Math.PI) % 90) + 90) % 90] += l; } let top = 0; for (let i = 0; i < 90; i++) { const v = n[i] + n[(i + 1) % 90] + n[(i + 89) % 90]; if (v > n[top] + n[(top + 1) % 90] + n[(top + 89) % 90]) top = i; } return top; };

// everything the search needs to know about a map, read once
export function readBase(entries) {
  const { list } = objectsOf(entries), c = contents({ entries }), solid = new Tris(), bases = { GDI: {}, Nod: {} };
  for (const o of list) {
    const short = o.name.split('.').at(-1), m = /^M([GN])([A-Z]{3})[\^#]/i.exec(short), role = m && ROLE[m[2].toUpperCase()], team = m && (m[1].toUpperCase() === 'G' ? 'GDI' : 'Nod'), own = team && !(m[2].toUpperCase() === 'AGD' && team === 'Nod');
    const special = /^M([GN])(SIL|REP)[\^#]/i.exec(short);
    for (const { m: M, t } of o.meshes) {
      if (M.attr & 0x1000) continue; const v = M.v.map((p) => put(t, p)), ground = o.name.includes('.') && !m && !special, all = [];
      for (const f of M.f) { const q = f.map((n) => v[n]); if (q.some((p) => !p)) continue; const up = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]); solid.add(q, { ground, up: up > 1e-6, down: up < -1e-6, hard: !!(M.attr & 0x10), name: o.name }); all.push(q); }
      if (own && role && short.includes('^') && all.length) { const b = (bases[team][role] ??= { role, tris: [], hulls: [] }); b.tris.push(...all); b.hulls.push(hull(all.flat().map((p) => [p[0], p[1]]))); }
      if (special) (bases[special[1].toUpperCase() === 'G' ? 'GDI' : 'Nod'].has ??= new Set()).add(special[2].toUpperCase() === 'SIL' ? 'silo' : 'pad');
    }
  }
  for (const team of ['GDI', 'Nod']) { const has = bases[team].has ?? new Set(); delete bases[team].has; for (const b of Object.values(bases[team])) { const h = hull(b.tris.flat().map((p) => [p[0], p[1]])); b.hull = h; b.mid = [0, 1].map((k) => (Math.min(...h.map((p) => p[k])) + Math.max(...h.map((p) => p[k]))) / 2); b.angle = angleOf(b.tris); if (b.role !== 'refinery') delete b.tris; } bases[team] = { buildings: bases[team], has }; }
  const xyz = (tm) => (tm?.length === 48 ? [tm.readFloatLE(12), tm.readFloatLE(28), tm.readFloatLE(44)] : null), xy = (q) => [q.tm.readFloatLE(12), q.tm.readFloatLE(28), q.tm.readFloatLE(44)];
  const people = c.spawners.flatMap((s) => [s.tm, ...s.points].map(xyz)).filter(Boolean), things = c.objects.map(xy);
  const zones = c.zones.map((z) => ({ at: xy(z), size: [0, 4, 8].map((o) => z.size.readFloatLE(o)) })).filter((z) => Math.max(z.size[0], z.size[1]) < 40);
  return { solid, bases, ways: c.paths.map((p) => p.points.map((q) => q.at)), people, things, zones };
}

// ---- the open ground round a base, one height for each metre, walked from the ways of the vehicles
export function openGround(map, team) {
  if (map.bases[team].open) return map.bases[team].open;
  const B = Object.values(map.bases[team].buildings); if (!B.length) return null; const pts = B.flatMap((b) => b.hull), lo = [0, 1].map((k) => Math.floor(Math.min(...pts.map((p) => p[k])) - REACH)), hi = [0, 1].map((k) => Math.ceil(Math.max(...pts.map((p) => p[k])) + REACH)), W = hi[0] - lo[0] + 1, H = hi[1] - lo[1] + 1;
  const floors = new Map(), at = (i, j) => { const k = j * W + i; let f = floors.get(k); if (!f) { const h = map.solid.column(lo[0] + i, lo[1] + j, (t) => t.owner.hard); f = []; h.forEach((q, n) => { if (!q.t.owner.up) return; let next = n + 1; while (next < h.length && h[next].z - q.z < 0.05) next++; const room = (h[next]?.z ?? 1e9) - q.z; if (room > 1.9) f.push({ z: q.z, room, ground: q.t.owner.ground }); }); floors.set(k, f); } return f; };
  const Z = new Float32Array(W * H).fill(NaN), room = new Float32Array(W * H), ground = new Uint8Array(W * H), todo = [];
  const seed = (p) => { const i = Math.round(p[0] - lo[0]), j = Math.round(p[1] - lo[1]); if (i < 0 || j < 0 || i >= W || j >= H || !Number.isNaN(Z[j * W + i])) return; const f = at(i, j).filter((q) => Math.abs(q.z - p[2]) < 1.5 && q.ground).sort((a, b) => Math.abs(a.z - p[2]) - Math.abs(b.z - p[2]))[0]; if (f) { const k = j * W + i; Z[k] = f.z; room[k] = f.room; ground[k] = 1; todo.push(k); } };
  for (const w of map.ways) for (const p of w) seed(p); if (!todo.length) for (const p of map.people) seed(p);
  while (todo.length) { const k = todo.pop(), i = k % W, j = (k - i) / W; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b, n = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || !Number.isNaN(Z[n])) continue; const f = at(x, y).filter((q) => Math.abs(q.z - Z[k]) < UP).sort((p, q) => Math.abs(p.z - Z[k]) - Math.abs(q.z - Z[k]))[0]; if (!f) continue; Z[n] = f.z; room[n] = f.room; ground[n] = f.ground ? 1 : 0; todo.push(n); } }
  // where the middle of a tank can be: open ground two metres round it
  const wide = new Uint8Array(W * H); for (let j = TANK; j < H - TANK; j++) for (let i = TANK; i < W - TANK; i++) { let ok = !Number.isNaN(Z[j * W + i]); for (let b = -TANK; ok && b <= TANK; b++) for (let a = -TANK; a <= TANK; a++) { const n = (j + b) * W + i + a; if (Number.isNaN(Z[n]) || room[n] < 3.5) { ok = false; break; } } wide[j * W + i] = ok ? 1 : 0; }
  return (map.bases[team].open = { lo, W, H, Z, room, ground, wide });
}
// the height most of the ground close to the buildings has: a plateau above the base is not in the base
function levelOf(map, team, g) { const B = Object.values(map.bases[team].buildings), h = []; for (let j = 0; j < g.H; j += 3) for (let i = 0; i < g.W; i += 3) { const k = j * g.W + i; if (g.ground[k] && B.some((b) => toHull([g.lo[0] + i, g.lo[1] + j], b.hull) < 10)) h.push(g.Z[k]); } return h.sort((a, b) => a - b)[h.length >> 1] ?? 0; }
// which cells a tank reaches from the ways, with some cells taken away
function reach(g, map, taken, all = false) {
  const seen = new Uint8Array(g.W * g.H), todo = []; for (const w of map.ways) for (const p of w) { const i = Math.round(p[0] - g.lo[0]), j = Math.round(p[1] - g.lo[1]), k = j * g.W + i; if (i >= 0 && j >= 0 && i < g.W && j < g.H && g.wide[k] && !taken?.has(k) && !seen[k]) { seen[k] = 1; todo.push(k); if (!all) break; } }
  // only the first point of each way starts: the others must be reached
  let n = todo.length; while (todo.length) { const k = todo.pop(), i = k % g.W; for (const d of [1, -1, g.W, -g.W]) { const q = k + d; if (q < 0 || q >= seen.length || (Math.abs(d) === 1 && Math.abs((q % g.W) - i) !== 1) || seen[q] || !g.wide[q] || taken?.has(q)) continue; seen[q] = 1; n++; todo.push(q); } }
  return { seen, n };
}
// ---- the search. wish: { near: role } | { between: [role, role] } | { at: [x, y] } | { like: distances to the buildings } | { front: true }
const turned = (half, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { c, s, out: (p, q) => { const x = p[0] - q[0], y = p[1] - q[1]; return [Math.abs(x * c + y * s) - half[0], Math.abs(-x * s + y * c) - half[1]]; } }; };
const gapTo = ([a, b]) => (a <= 0 && b <= 0 ? Math.max(a, b) : Math.hypot(Math.max(0, a), Math.max(0, b)));
export const distances = (map, team, p) => Object.fromEntries(Object.values(map.bases[team].buildings).map((b) => [b.role, +toHull(p, b.hull).toFixed(1)]));
function costOf(map, team, kind, wish) {
  // both: what was asked, and as far from its own buildings as the other team's stands from theirs
  if (wish.like && (wish.near || wish.between || wish.usual)) { const { like, usual, ...rest } = wish, a = costOf(map, team, kind, rest), b = costOf(map, team, kind, { like }); return (p) => a(p) + 0.8 * b(p); }
  const B = map.bases[team].buildings, all = Object.values(B), foe = Object.values(map.bases[team === 'GDI' ? 'Nod' : 'GDI'].buildings), mid = (l) => [0, 1].map((k) => l.reduce((s, b) => s + b.mid[k], 0) / l.length), here = mid(all), there = foe.length ? mid(foe) : here, d = (p, b) => toHull(p, b.hull);
  if (wish.at) return (p) => Math.hypot(p[0] - wish.at[0], p[1] - wish.at[1]);
  if (wish.like) { const L = Object.entries(wish.like).filter(([r]) => B[r]); return (p) => L.reduce((s, [r, v]) => s + Math.abs(d(p, B[r]) - v) / (6 + v), 0) * 10; }
  if (wish.between) { const [a, b] = wish.between.map((r) => B[r]); return (p) => { const x = d(p, a), y = d(p, b); return toLine(p, a.mid, b.mid) + 0.6 * (x + y) + 0.4 * Math.abs(x - y); }; }
  if (wish.near) { const b = B[wish.near]; return (p) => d(p, b); }
  const main = kind === 'silo' ? B.refinery : kind === 'pad' ? B.factory ?? B.refinery : null;
  if (main) return (p) => Math.abs(d(p, main) - (kind === 'silo' ? 9 : 16)) + 0.03 * Math.hypot(p[0] - there[0], p[1] - there[1]) * (kind === 'silo' ? -1 : 0);
  // a tower stands beside a way out of the base, on the side of the enemy, close enough to the buildings to cover them
  const u = [there[0] - here[0], there[1] - here[1]], l = Math.hypot(...u) || 1, front = Math.max(...all.map((b) => ((b.mid[0] - here[0]) * u[0] + (b.mid[1] - here[1]) * u[1]) / l)), ways = map.ways.flatMap((w) => w.slice(1).map((p, i) => [w[i], p]));
  return (p) => { const f = ((p[0] - here[0]) * u[0] + (p[1] - here[1]) * u[1]) / l, w = Math.min(60, ...ways.map(([a, b]) => toLine(p, a, b))), n = Math.min(...all.map((b) => d(p, b))); return 0.5 * Math.abs(n - 12) + 0.7 * Math.abs(w - 8) + 0.6 * Math.max(0, front + 6 - f); };
}
export function spots(map, team, kind, wish = {}, { size = SIZES[kind], apart = kind === 'tower' ? 24 : 0, most = 1, taken = [], limit = 1e9 } = {}) {
  const S = size, base = map.bases[team], B = base.buildings, g = openGround(map, team), why = {}, no = (r) => { why[r] = (why[r] ?? 0) + 1; }; if (!g) return { spots: [], why: { ['no buildings of ' + team]: 1 } };
  const cost = costOf(map, team, kind, wish), all = Object.values(B), level0 = levelOf(map, team, g), turns = [...new Set(all.map((b) => b.angle))], list = [], r = Math.hypot(...S.half), ways = map.ways.flatMap((w) => w.slice(1).map((p, i) => [w[i], p]));
  for (let j = 0; j < g.H; j++) for (let i = 0; i < g.W; i++) { const k = j * g.W + i; if (!g.ground[k] || g.room[k] < S.room || Math.abs(g.Z[k] - level0) > 4) continue; const p = [g.lo[0] + i, g.lo[1] + j], near = all.map((b) => [toHull(p, b.hull), b]).sort((a, b) => a[0] - b[0])[0]; if (near[0] > S.far || near[0] < S.wall + Math.min(...S.half)) continue; const c = cost(p); if (c <= limit) list.push({ p, k, c, turn: near[1].angle }); }
  list.sort((a, b) => a.c - b.c); const found = [], before = reach(g, map); let tried = 0;
  // a pad is of use only where a tank can drive: its middle must be reached from the ways
  const byTank = S.drivable && reach(g, map, null, true).seen, driven = (k) => !byTank || byTank[k];
  for (const q of list) {
    if (found.length >= most) break; if (found.some((f) => Math.hypot(f.at[0] - q.p[0], f.at[1] - q.p[1]) < Math.max(apart, 2 * r + 2))) continue; if (taken.some((f) => gapTo(turned(f.half, f.yaw).out(q.p, f.at)) < Math.max(...S.half) + 3)) { no('something new stands there already'); continue; } tried++; if (!driven(q.k)) { no('no tank gets there'); continue; }
    // the ground under it, and the metre round it
    let best = null;
    for (const deg of [q.turn, ...(S.half[0] === S.half[1] ? [] : [q.turn + 90])]) {
      const yaw = deg * Math.PI / 180, T = turned(S.half, yaw), n = Math.ceil(r + S.wall), cells = [], around = []; let bad = null, lo = 1e9, hi = -1e9;
      for (let b = -n; b <= n && !bad; b++) for (let a = -n; a <= n; a++) { const o = gapTo(T.out([q.p[0] + a, q.p[1] + b], q.p)); if (o > S.wall) continue; const k = q.k + b * g.W + a, z = g.Z[k]; if (Number.isNaN(z)) { bad = 'a wall, a rock or an edge is too near'; break; } if (o > 0.6) { if (Math.abs(z - g.Z[q.k]) > 1) { bad = 'the ground round it is too steep'; break; } around.push(k); continue; } if (!g.ground[k]) { bad = 'it is not open ground'; break; } if (g.room[k] < S.room) { bad = 'something is above it'; break; } lo = Math.min(lo, z); hi = Math.max(hi, z); if (hi - lo > S.flat) { bad = 'the ground is not flat'; break; } cells.push(k); }
      if (bad) { best ??= { bad }; continue; }
      // ways, people, zones and things
      const box = (p) => gapTo(T.out(p, q.p)), level = (z) => z > lo - 3 && z < hi + 5, along = ([a, b]) => { const l = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); let m = 1e9; for (let i = 0; i <= l; i++) { const t = i / l, z = a[2] + (b[2] - a[2]) * t; if (level(z)) m = Math.min(m, box([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); } return m; };
      if (ways.some((w) => Math.min(toLine(q.p, ...w)) < r + S.gap + 1 && along(w) < S.gap)) bad = 'a vehicle drives there';
      else if (map.people.some((p) => level(p[2]) && box(p) < 1.5)) bad = 'something appears there'; else if (map.things.some((p) => level(p[2]) && box(p) < 2.5)) bad = 'a gun or another object stands there';
      else if (map.zones.some((z) => level(z.at[2]) && box(z.at) < Math.hypot(z.size[0], z.size[1]))) bad = 'the game uses that place';
      // anything drawn that would stick into it: a lamp, a fence, a bush
      if (!bad) { const hitBox = [q.p[0] - r - 1, q.p[1] - r - 1, q.p[0] + r + 1, q.p[1] + r + 1], met = new Set(); search: for (let x = Math.floor(hitBox[0] / 4); x <= Math.floor(hitBox[2] / 4); x++) for (let y = Math.floor(hitBox[1] / 4); y <= Math.floor(hitBox[3] / 4); y++) for (const t of map.solid.cells.get(x * 100003 + y) ?? []) { if (met.has(t) || t.hi[2] < hi + 0.35 || t.lo[2] > hi + S.room) continue; met.add(t); const [a, b, c] = t.v, m = Math.max(1, Math.ceil(Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]), Math.abs(b[2] - a[2]), Math.abs(c[2] - a[2])) / 0.5)); if (m > 400) continue; for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) { const w = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * i / m + (c[k] - a[k]) * j / m); if (w[2] > hi + 0.35 && w[2] < hi + S.room && box(w) < 0.4) { bad = 'something stands in the way (' + t.owner.name.toLowerCase() + ')'; break search; } } } }
      if (!bad && !S.drivable) { const gone = new Set(); for (let b = -n - 2; b <= n + 2; b++) for (let a = -n - 2; a <= n + 2; a++) if (box([q.p[0] + a, q.p[1] + b]) < TANK) gone.add(q.k + b * g.W + a); const after = reach(g, map, gone), hid = [...gone].filter((k) => before.seen[k]).length; if (before.n - after.n - hid > 60) bad = 'it would close a way'; }
      if (bad) { best = { bad }; continue; } best = { ok: true, yaw, lo, hi }; break;
    }
    if (!best.ok) { no(best.bad.replace(/ \(.*/, '')); continue; }
    found.push({ kind, team, floorAt: (p) => { const z = g.Z[(Math.round(p[1]) - g.lo[1]) * g.W + Math.round(p[0]) - g.lo[0]]; return Number.isNaN(z) ? undefined : z; }, at: q.p, low: +best.lo.toFixed(2), high: +best.hi.toFixed(2), yaw: best.yaw, half: S.half, cost: +q.c.toFixed(1), from: distances(map, team, q.p) });
  }
  return { spots: found, why, tried };
}
