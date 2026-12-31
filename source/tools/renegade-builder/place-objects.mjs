// place-objects.mjs (31 Dec 2026, the owner: "move stuff like turrets to place them else where"): puts things of the level (guns, terminals, start points, zones, building records) elsewhere, in the finished file.
//   place(ldd, (kind, id, at) => T | null)  -> { data, log }     T: { yaw, from: [x, y, z], to: [x, y, z] } turns round `from`, then carries it to `to`
import { kids, chain, micros } from './widen-base.mjs';

const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5];
export const put3 = (T, p) => { const c = Math.cos(T.yaw), s = Math.sin(T.yaw), x = p[0] - T.from[0], y = p[1] - T.from[1]; return [T.to[0] + c * x - s * y, T.to[1] + s * x + c * y, p[2] - T.from[2] + T.to[2]]; };
// a place of 12 numbers, row by row: the turn, then where it stands
export const turned = (T, m) => { const c = Math.cos(T.yaw), s = Math.sin(T.yaw), p = put3(T, [m[3], m[7], m[11]]), o = [...m]; for (const k of [0, 1, 2]) { o[k] = c * m[k] - s * m[4 + k]; o[4 + k] = s * m[k] + c * m[4 + k]; } o[3] = p[0]; o[7] = p[1]; o[11] = p[2]; return o; };
const F = (b, o, n) => Array.from({ length: n }, (_, i) => b.readFloatLE(o + i * 4)), W = (b, o, l) => l.forEach((v, i) => b.writeFloatLE(v, o + i * 4));
const deep = (b, k, t, out = []) => { for (const c of kids(b, k.ds, k.de)) { if (c.t === t) out.push(c); else if (c.c) deep(b, c, t, out); } return out; };
const val = (b, k, id, n) => k && micros(b, k).find((m) => m.id === id && m.n === n);

export function place(src, want) {
  const b = Buffer.from(src), log = { objects: 0, buildings: 0, zones: 0, starts: 0 }, list = chain(b, OBJ).at(-1), root = { ds: 0, de: b.length }, bodies = new Map();
  for (const k of deep(b, root, 0x890101)) { const v = deep(b, k, 0x660055)[0], w = deep(b, k, 0x555040)[0], n = val(b, v, 0, 4), m = val(b, w, 2, 48); if (n && m) bodies.set(b.readUInt32LE(n.o), m.o); }
  for (const x of kids(b, list.ds, list.de)) {
    const base = deep(b, x, 0x364ca02f)[0], n = val(b, base, 3, 4); if (!n) continue; const id = b.readUInt32LE(n.o), house = deep(b, x, 0xc56bd31)[0], zone = deep(b, x, 0x3703bcbf)[0];
    if (house) {
      const p = val(b, house, 1, 12), ball = val(b, house, 3, 16), T = want('building', id, F(b, p.o, 3)); if (!T) continue; W(b, p.o, put3(T, F(b, p.o, 3))); if (ball) W(b, ball.o, put3(T, F(b, ball.o, 3)));
      for (const t of [0x219044, 0x219043]) for (const k of deep(b, x, t)) for (const m of micros(b, k)) if ([1, 6].includes(m.id) && m.n === 48) W(b, m.o, turned(T, F(b, m.o, 12)));   // the door of the factory, the dock of the refinery
      log.buildings++; continue;
    }
    if (zone) { const m = val(b, zone, 1, 60); if (!m) continue; const v = F(b, m.o, 15), T = want('zone', id, v.slice(9, 12)); if (!T) continue; const t = turned(T, [v[0], v[1], v[2], v[9], v[3], v[4], v[5], v[10], v[6], v[7], v[8], v[11]]); W(b, m.o, [t[0], t[1], t[2], t[4], t[5], t[6], t[8], t[9], t[10], t[3], t[7], t[11]]); log.zones++; continue; }
    const own = val(b, deep(b, x, 0x4247a3a7)[0], 1, 48), link = val(b, deep(b, x, 0x364c9f2a)[0], 10, 4), spots = [own?.o, link && bodies.get(b.readUInt32LE(link.o))].filter((o) => o !== undefined && o !== null); if (!spots.length) continue;
    const m = F(b, spots[0], 12), T = want('object', id, [m[3], m[7], m[11]]); if (!T) continue; for (const o of spots) W(b, o, turned(T, F(b, o, 12))); log.objects++;
  }
  for (const k of deep(b, root, 0x3c7f88ce)) { const M = micros(b, k), n = M.find((m) => m.id === 1 && m.n === 4), id = n && b.readUInt32LE(n.o); for (const m of M) if ([2, 7].includes(m.id) && m.n === 48) { const v = F(b, m.o, 12), T = want('start', id, [v[3], v[7], v[11]]); if (T) { W(b, m.o, turned(T, v)); log.starts++; } } }
  return { data: b, log };
}
