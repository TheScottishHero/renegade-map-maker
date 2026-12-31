// drive-net.mjs (31 Dec 2026, seen in the game: the Refinery had changed places, the harvester drove out to the field and on its way home stopped for good behind a guard tower).
// The game's own maps carry a net for everything that drives by itself: boxes one can drive in, roads, and doors between the two. A door says "here one can leave road 7 at point 3 and
// be in box 17". Whoever moves the points of a road has moved nothing for the harvester until the doors go along: on the way home it looks for the box the dock stands in, and for a way in.
//   roadDoors(lsd, id)          -> the doors of a road, and how far each one is from the road
//   wayHome(lsd, id)            -> null when a harvester finds the dock by its road, or what is wrong
//                                  (for roads moveRoad has made. Some original docks are shorter than the 6 m looked at here, and a few of those are called wrong although they work)
//   moveRooms(lsd, buildings)   -> how many boxes went along. The rooms of a building are boxes of the net too, and one of them is the bay a harvester unloads in: with the rooms of the
//                                  Power Plant left under the new dock, it delivered once and never found its way out
//   moveRoad(lsd, id, points)   -> { lsd, log }: doors that no longer touch the road are taken out, and the dock gets a box of its own with doors to the first points of the road.
//                                  That box has no other door: the road is the only way to the dock, and nobody cuts the corner past a tower the net knows nothing about
import { readPathData } from './harvester-gate.mjs'; import { chain, chunk, kids, micros, splice } from './widen-base.mjs';
export const RULE = { off: 2.5, first: 3, margin: 5, high: 2.5, bay: [0, 2, 4, 6, 8] };
const UP = [0x20000, 0x4433221, 0x1060635], micro = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]), f32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; }, u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v, 0); return b; };
const onRoad = (P, n, t) => { const a = P[Math.min(n, P.length - 1)], b = P[Math.min(n + 1, P.length - 1)]; return a.map((v, k) => v + (b[k] - v) * t); };
const holds = (s, p, room = 0) => !s.road && Math.abs(p[0] - s.box[0]) <= s.box[3] + room && Math.abs(p[1] - s.box[1]) <= s.box[4] + room && Math.abs(p[2] + 0.5 - s.box[2]) <= s.box[5] + 1.5;
const net = (lsd) => { try { return readPathData(lsd); } catch { return null; } };
const pointsOf = (d, id) => { const r = d.roads.get(id); return r && r.points.every(Boolean) ? r.points : null; };
export function roadDoors(lsd, id, points) { const d = net(lsd), P = points ?? (d && pointsOf(d, id)); if (!P) return []; return d.portals.filter((q) => q.road === id).map((q) => { const p = q.n < P.length ? onRoad(P, q.n, q.part) : null; return { ...q, off: p ? Math.hypot(p[0] - q.box[0], p[1] - q.box[1]) : 1e9 }; }); }
// where a harvester stands while it unloads: it backs in, so behind the first point of its road
const bay = ([a, b]) => { const d = [a[0] - b[0], a[1] - b[1]], l = Math.hypot(...d) || 1; return RULE.bay.map((m) => [a[0] + d[0] / l * m, a[1] + d[1] / l * m, a[2]]); };
export function wayHome(lsd, id) {
  if (!doorsInOrder(lsd)) return 'the doors of the drive net are not numbered in order'; const d = net(lsd), P = d && pointsOf(d, id); if (!P || !d.sectors.length) return null; const L = roadDoors(lsd, id).filter((q) => q.off <= RULE.off), to = d.sectors.map((s, i) => [i, s]).filter(([, s]) => holds(s, P[1])).map(([i]) => i);
  if (!to.length) return 'the dock stands in no box of the drive net'; if (to.some((i) => !L.some((q) => q.sectors.includes(i)))) return 'the road of the harvester has no door to its dock'; if (!L.some((q) => q.n > P.length / 2)) return 'the road of the harvester has no door at the field';
  // out again: whatever box it stands in while it unloads leads to the road, straight or through the boxes beside it
  const doors = kinds(lsd), out = (i) => { const seen = new Set([i]), q = [i]; while (q.length && seen.size < 40) { const k = q.pop(); if (L.some((v) => v.sectors.includes(k) && v.n < P.length / 2)) return true; for (const [a, b] of doors) for (const [x, y] of [[a, b], [b, a]]) if (x === k && !seen.has(y) && !d.sectors[y]?.road && d.sectors[y]) { seen.add(y); q.push(y); } } return false; };
  for (const p of bay(P).filter((_, k) => RULE.bay[k] <= 6)) { const l = d.sectors.map((s, i) => [s, i]).filter(([s]) => holds(s, p)).map(([, i]) => i); if (l.length && !l.some(out)) return 'the harvester could not leave its dock'; }
  return null;
}
// the game finds a door by counting: number 64000 is the first in the file, 64001 the second. One gap, and it reads past the end and crashes while it loads (seen on 31 Dec)
const FIRST = 64000;
export const doorsInOrder = (lsd) => { const d = net(lsd); return !d || d.portals.every((q, i) => q.id === FIRST + i); };
function numbered(b) {
  const db = chain(b, UP).at(-1), all = kids(b, db.ds, db.de), nr = new Map(); let n = FIRST;
  for (const k of all) if (k.t === 0x106063f) { const o = micros(b, kids(b, kids(b, k.ds, k.de)[0].ds)[0]).find((q) => q.id === 5).o; nr.set(b.readUInt32LE(o), n); b.writeUInt32LE(n++, o); }
  const sys = all.find((k) => k.t === 0x1060638); (function walk(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0x1060643) { for (const m of micros(b, k)) if (m.id === 2) { const v = b.readUInt32LE(m.o); if (v < FIRST) continue; if (!nr.has(v)) throw Error('a box knows a door that is not there'); b.writeUInt32LE(nr.get(v), m.o); } } else if (k.c) walk(k.ds, k.de); } })(kids(b, sys.ds, sys.de)[0].de, sys.de); return b;
}
// the plain doors between two boxes side by side
const kinds = (lsd) => { const db = chain(lsd, UP).at(-1), o = []; for (const k of kids(lsd, db.ds, db.de)) if (k.t === 0x1060637) { const m = micros(lsd, kids(lsd, k.ds, k.de)[0]), a = m.find((q) => q.id === 3), b = m.find((q) => q.id === 4); if (a && b) { const v = [a, b].map((q) => lsd.readUInt16LE(q.o)); if (!v.includes(0xffff)) o.push(v); } } return o; };
// buildings: [{ inside(p), put(p), yaw, dz }]. Written into lsd
export function moveRooms(lsd, buildings) {
  const d = net(lsd); if (!d || !d.sectors.length) return 0; const db = chain(lsd, UP).at(-1), all = kids(lsd, db.ds, db.de), sys = all.find((k) => k.t === 0x1060638); let n = 0;
  const box = (o) => { const v = Array.from({ length: 6 }, (_, i) => lsd.readFloatLE(o + i * 4)), b = buildings.find((q) => q.inside(v)); if (!b) return false; const at = b.put(v), c = Math.abs(Math.cos(b.yaw)), s = Math.abs(Math.sin(b.yaw)); [...at, v[3] * c + v[4] * s, v[3] * s + v[4] * c].forEach((x, i) => lsd.writeFloatLE(x, o + i * 4)); return true; };
  const leaf = (k, t) => { for (const q of kids(lsd, k.ds, k.de)) { if (q.t === t) return q; if (q.c) { const r = leaf(q, t); if (r) return r; } } return null; };
  for (const k of kids(lsd, sys.ds, sys.de).slice(1)) { const l = leaf(k, 0x1060643); if (kids(lsd, k.ds, k.de)[0]?.t !== 0x106063c || !l) continue; const m = micros(lsd, l).find((q) => q.id === 1 && q.n === 24); if (!m || !box(m.o)) continue; n++; const tie = leaf(k, 0x200); if (tie) lsd.writeUInt32LE(0, tie.ds); }   // it hangs on the first node, which holds the whole map
  for (const k of all) { if (k.t !== 0x1060637 && k.t !== 0x106063e) continue; const [a, b] = kids(lsd, k.ds, k.de), m = micros(lsd, k.t === 0x1060637 ? a : kids(lsd, a.ds, a.de)[0]).find((q) => q.id === 1 && q.n === 24); if (m) box(m.o); if (k.t === 0x106063e && b) { const w = micros(lsd, b).find((q) => q.id === 1 && q.n === 12); if (w) { const v = [0, 4, 8].map((q) => lsd.readFloatLE(w.o + q)), g = v.some(Boolean) && buildings.find((q) => q.inside(v)); if (g) g.put(v).forEach((x, i) => lsd.writeFloatLE(x, w.o + i * 4)); } } }
  return n;
}
export function moveRoad(lsd, id, points) {
  const d = net(lsd); if (!d || !d.sectors.length || !d.portals.some((q) => q.road === id)) return { lsd, log: null };   // a map without a net: harvesters drive straight there
  const up = chain(lsd, UP), db = up.at(-1), all = kids(lsd, db.ds, db.de), sys = all.find((k) => k.t === 0x1060638), items = kids(lsd, sys.ds, sys.de), tree = items[0], boxes = items.slice(1); if (tree.t !== 0x106063a || boxes.length !== d.sectors.length) throw Error('the drive net of this map has another form');
  const out = new Set(roadDoors(lsd, id, points).filter((q) => q.off > RULE.off).map((q) => q.id)), road = d.sectors.findIndex((s) => s.road === id), front = points.slice(0, RULE.first), yard = [...front, ...bay(points)]; if (road < 0) throw Error('the road of the harvester is not in the drive net');
  const lo = [0, 1, 2].map((k) => Math.min(...yard.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...yard.map((p) => p[k]))), own = { box: [...[0, 1].map((k) => (lo[k] + hi[k]) / 2), (lo[2] + hi[2]) / 2 + 0.7, ...[0, 1].map((k) => (hi[k] - lo[k]) / 2 + RULE.margin), RULE.high] };
  let next = Math.max(...d.sectors.flatMap((s) => s.portals), ...d.portals.map((q) => q.id)) + 1; const mark = Math.max(...all.filter((k) => k.t === 0x106063f).map((k) => micros(lsd, kids(lsd, kids(lsd, k.ds, k.de)[0].ds)[0]).find((q) => q.id === 6)).filter(Boolean).map((q) => lsd.readUInt32LE(q.o)), 0x19f00000) + 0x100000, more = new Map(), doors = [];
  const door = (n, at, box) => { const nr = next++; more.set(road, [...(more.get(road) ?? []), nr]); more.set(box, [...(more.get(box) ?? []), nr]); doors.push(chunk(0x106063f, Buffer.concat([chunk(0x1060655, chunk(0x1060654, Buffer.concat([micro(1, f32(at[0], at[1], at[2] + 0.2, 0.5, 0.5, 1)), micro(3, u16(road)), micro(4, u16(box)), micro(5, u32(nr)), micro(6, u32(mark + doors.length * 64))])), 1), chunk(0x1060654, micro(1, Buffer.concat([u32(id, n), f32(0)])))]), 1)); };
  front.forEach((p, n) => door(n, p, boxes.length)); d.sectors.forEach((s, i) => { let has = false; front.slice(0, 2).forEach((p, n) => { if (holds(s, p)) { door(n, p, i); has = true; } }); if (!has && bay(points).some((p) => holds(s, p))) door(0, front[0], i); });   // a harvester may be told it stands in another box there: that one needs a door too
  const list = (k, i) => { const add = more.get(i) ?? []; if (!add.length && !d.sectors[i].portals.some((v) => out.has(v))) return lsd.subarray(k.p, k.de); const walk = (q) => { if (q.t === 0x1060643) { const m = micros(lsd, q); return chunk(q.t, Buffer.concat([...m.filter((v) => !(v.id === 2 && out.has(lsd.readUInt32LE(v.o)))).map((v) => lsd.subarray(v.o - 2, v.o + v.n)), ...add.map((v) => micro(2, u32(v)))])); } if (!q.c) return lsd.subarray(q.p, q.de); return chunk(q.t, Buffer.concat(kids(lsd, q.ds, q.de).map(walk)), 1); }; return walk(k); };
  const mine = chunk(0x1060639, Buffer.concat([chunk(0x106063c, chunk(0x1060643, Buffer.concat([micro(1, f32(...own.box)), ...more.get(boxes.length).map((v) => micro(2, u32(v)))])), 1), chunk(0x106063b, chunk(0x200, u32(0)), 1)]), 1);
  const system = chunk(0x1060638, Buffer.concat([lsd.subarray(tree.p, tree.de), ...boxes.map(list), mine]), 1), kept = []; let last = -1; all.forEach((k, i) => { if (k.t === 0x106063f) last = i; });
  all.forEach((k, i) => { if (k === sys) kept.push(system); else if (k.t !== 0x106063f || !out.has(lsd.readUInt32LE(micros(lsd, kids(lsd, kids(lsd, k.ds, k.de)[0].ds)[0]).find((q) => q.id === 5).o))) kept.push(lsd.subarray(k.p, k.de)); if (i === last) kept.push(...doors); });
  return { lsd: numbered(splice(lsd, up, db.ds, db.de, Buffer.concat(kept))), log: { gone: out.size, put: doors.length } };
}
