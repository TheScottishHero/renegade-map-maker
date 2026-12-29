// harvester-gate.mjs (29 Dec 2026, the owner: "can the teleporters also have one for harvesters ... teleport them to a place on the map with them driving through the portal
// and back? ... make sure it's in line with the defences to attack it"): the harvester drives into a big ring gate in its base, comes out beside a Tiberium field far away, and back.
// The gates are tank gates (tank-gate.mjs) and anybody can use them. What is new is the way the harvester finds: it works in the game as it is sold.
// From the game's own code (Combat: harvester.cpp, action.cpp, vehicledriver.cpp; wwphys: pathfind.cpp, pathsolve.cpp, path.cpp):
//   without path data a harvester drives in a straight line to where it wants to be. All our other maps are like that. With a gate it would drive past it, so these maps get data:
//   sectors    four big boxes side by side cover the whole map: base of GDI, field of GDI, field of Nod, base of Nod. Inside a box a harvester drives straight. Two boxes that touch
//              are not joined, so the only way from the base to the field is a road of ours. Nowhere is left out: a harvester outside every box would stand still for good
//   roads      three for each team, each one way: out (from the dock), first (from the factory, for a new harvester) and home. A road leads INTO a gate and goes on BEHIND the other
//   next point a harvester is steered to one point at a time and gets the next one 5.4 m before it is there. The last point before a gate stands so close to the blue that it gets
//              the next one (behind the other gate) just before the gate takes it. One moment later and it would turn round and drive home over land
//   turning    its turn radius in the game's list is 0: it turns on the spot like a tank, and drives straight from point to point
// A tank somebody buys is not sent down these roads: they start outside the box of the factory where new vehicles appear.
import { readFileSync } from 'node:fs';
import { GATE, gateOf } from './tank-gate.mjs';
import { slideOf } from './slide.mjs';
import { fieldFor } from './tiberium.mjs';

// lookahead: from path.cpp. see: from the middle of the harvester to the blue when the gate sees the box round it (measured from the two models, half a metre before the blue)
export const RULE = { lookahead: 5.43, early: 1.6, see: { GDI: 6.57, Nod: 10.36 }, line: 30, out: 29, land: 24.6, bearing: 36, room: 3.2, guns: 2, reach: 75 };
export const TEAMS = ['GDI', 'Nod'];
// where harvesters start, on the long map (slide.mjs moves the bases in): the dock, the way out of it, the pad of the factory, the way off it
const START = { GDI: { dock: [-316.6, -6.4], entrance: [-306.6, -6.4], leave: [-299, -6.2], pad: [-311, -66], off: [-286, -64.9] }, Nod: { dock: [316.6, -1.6], entrance: [306.6, -1.6], leave: [299, -2], pad: [310.6, -52], off: [292, -47.5] } };
export const startsOf = (d, team) => { const s = slideOf(d), yard = d.vehicleYards?.[team], o = Object.fromEntries(Object.entries(START[team]).map(([k, [x, y]]) => [k, [+(x < 0 ? x + s : x - s).toFixed(2), y]])); if (yard) { const f = team === 'GDI' ? 1 : -1; o.pad = yard.slice(0, 2); o.off = [yard[0] + f * 9, yard[1]]; } return o; };
export const isHarvesterGate = (m) => m?.model === GATE.model && !!m.harvester;
export const hasHarvesterGates = (d) => (d?.extra_models ?? []).some(isHarvesterGate);

// the three roads of a team. Heading: a harvester keeps the way it looks through a gate, so both are driven along x
export function roadsFor(d, team) {
  const mine = (d.extra_models ?? []).filter((m) => isHarvesterGate(m) && m.harvester === team), a = mine.find((m) => m.end === 'base'), b = mine.find((m) => m.end === 'field'); if (!a && !b) return null;
  if (!a || !b || mine.length !== 2) throw new Error('harvester gate of ' + team + ': it needs one gate in the base and one at the field');
  const A = gateOf(d, a), B = gateOf(d, b), dir = team === 'GDI' ? 1 : -1, S = startsOf(d, team), D = +(RULE.see[team] - RULE.lookahead + RULE.early).toFixed(2), F = fieldFor(d, team + '_Refinery'), p = (g, f) => [+(g.at[0] + dir * f).toFixed(2), +g.at[1].toFixed(2)];
  if (!A.front[0] || !B.front[0]) throw new Error('harvester gate of ' + team + ': both gates have to look east or west');
  const line = p(A, -RULE.line), into = p(A, -D), behind = p(B, RULE.out);
  return { team, dir, gates: [A, B], field: F.slice(0, 2), starts: S, roads: [
    { kind: 'out', points: [S.leave, line, into, behind], jump: 2 },
    { kind: 'first', points: [S.off, line, into, behind], jump: 2 },
    { kind: 'home', points: [p(B, RULE.out), p(B, D), p(A, -RULE.out)], jump: 1 }], split: +((A.at[0] + B.at[0]) / 2).toFixed(2) };
}
export const allRoads = (d) => (hasHarvesterGates(d) ? TEAMS.map((t) => roadsFor(d, t)).filter(Boolean) : []);
// what they drive over, for the rules about room beside a road: each stretch between two gates by itself, the jump left out
export const drivenLines = (d) => allRoads(d).flatMap((r) => { const [o, f, h] = r.roads.map((q) => q.points), F = r.field, S = r.starts, n = (s) => (r.team === 'GDI' ? 'GDI' : 'Nod') + '_Refinery -> Tiberium by gate: ' + s; return [
  { label: n('out'), line: o.slice(0, 3) }, { label: n('first trip'), line: f.slice(0, 3) }, { label: n('home'), line: [h[2], S.leave] }, { label: n('at the field'), line: [h[1], h[0], F] }]; });

// ---- the files. The layout is the one of the game's own maps (C&C_Under has 3761 sectors, ours have ten)
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; }, u16 = (v) => { const b = Buffer.alloc(2); b.writeUInt16LE(v); return b; }, f32 = (...l) => { const b = Buffer.alloc(4 * l.length); l.forEach((v, i) => b.writeFloatLE(v, i * 4)); return b; };
const chunk = (t, body, c = false) => { const d = Buffer.isBuffer(body) ? body : Buffer.concat(body); return Buffer.concat([u32(t), u32((d.length | (c ? 0x80000000 : 0)) >>> 0), d]); }, micro = (id, data) => Buffer.concat([Buffer.from([id, data.length]), data]);
const PORTAL0 = 64000;   // numbers of portals on a road start here, in the order they stand in the file
export function pathData(d, height) {
  const all = allRoads(d); if (!all.length) return null; if (all.length !== 2) throw new Error('harvester gates: both teams need them');
  const { x: W, y: H } = d.extent, [w, e] = all.map((r) => r.split), xs = [[-W - 20, w], [w, 0], [0, e], [e, W + 20]], boxes = xs.map(([a, b]) => [(a + b) / 2, 0, 0, (b - a) / 2, H + 20, 150]), of = { GDI: { base: 0, field: 1 }, Nod: { base: 3, field: 2 } };
  const grid = boxes.map(() => []), roads = all.flatMap((r) => r.roads.map((q) => ({ ...q, team: r.team, from: of[r.team][q.kind === 'home' ? 'field' : 'base'], to: of[r.team][q.kind === 'home' ? 'base' : 'field'], points: q.points.map(([x, y]) => [x, y, +((height(x, y) ?? 0) + 0.5).toFixed(3)]) })));
  const portals = roads.flatMap((q, i) => [[0, q.from], [q.points.length - 1, q.to]].map(([n, box], k) => { const id = PORTAL0 + i * 2 + k; grid[box].push(id); return { id, box, sector: boxes.length + i, road: i, n, at: q.points[n] }; }));
  return { boxes, grid, roads, portals };
}
const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const z = b.readUInt32LE(p + 4) & 0x7fffffff; if (p + 8 + z > e) break; o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de: p + 8 + z }); p += 8 + z; } return o; };
const chain = (lsd) => { const o = []; let s = 0, e = lsd.length; for (const t of [0x20000, 0x4433221, 0x1060635]) { const k = kids(lsd, s, e).find((q) => q.t === t); if (!k) throw new Error('pathfinding block 0x' + t.toString(16) + ' not found'); o.push(k); s = k.ds; e = k.de; } return o; };
// ids: the numbers the roads got when lsd-waypaths.mjs wrote them, in the order of data.roads
export function writePathData(lsd, data, ids) {
  const sector = (box, list) => chunk(0x1060643, [micro(1, f32(...box)), ...list.map((v) => micro(2, u32(v)))]), root = [0, 0, 0, 2000, 2000, 1000];
  const tree = chunk(0x106063a, [chunk(1, u32(0x10000)), chunk(0x101, [chunk(0x104, [micro(0, Buffer.concat([f32(...root), u32(0)])), micro(1, u32(0))]), chunk(0x103, Buffer.alloc(0))], true)], true);
  const system = chunk(0x1060638, [tree, ...data.boxes.map((b, i) => chunk(0x1060639, [chunk(0x106063c, sector(b, data.grid[i]), true), chunk(0x106063b, chunk(0x200, u32(0)), true)], true)),
    ...data.roads.map((_, i) => chunk(0x1060639, chunk(0x1060640, [chunk(0x1030551, sector([0, 0, 0, 0, 0, 0], data.portals.filter((p) => p.road === i).map((p) => p.id)), true), chunk(0x1030550, micro(1, u32(ids[i])))], true), true))], true);
  const doors = data.portals.map((p) => chunk(0x106063f, [chunk(0x1060655, chunk(0x1060654, [micro(1, f32(...p.at, 0.5, 0.5, 1)), micro(3, u16(p.sector)), micro(4, u16(p.box)), micro(5, u32(p.id)), micro(6, u32(0x19f00000 + (p.id - PORTAL0) * 64))]), true), chunk(0x1060654, micro(1, Buffer.concat([u32(ids[p.road]), u32(p.n), f32(0)])))], true));
  const up = chain(lsd), db = up[2], old = kids(lsd, db.ds, db.de).find((k) => k.t === 0x1060638); if (!old) throw new Error('the level file has no box tree for paths');
  const add = Buffer.concat([system, ...doors]), out = Buffer.concat([lsd.subarray(0, old.p), add, lsd.subarray(old.de)]), more = add.length - (old.de - old.p);
  for (const k of up) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + more) | (raw & 0x80000000)) >>> 0, k.p + 4); } return out;
}
// reads it back from any level, the game's own too: what the check drives over is what is in the file
export function readPathData(lsd) {
  const db = chain(lsd)[2], all = kids(lsd, db.ds, db.de), leaf = (k, t) => { if (k.t === t) return k; for (const q of kids(lsd, k.ds, k.de)) { if (q.t === t) return q; if (lsd.readUInt32LE(q.p + 4) >>> 31) { const r = leaf(q, t); if (r) return r; } } return null; };
  const micros = (k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + lsd[q + 1]) o.push([lsd[q], q + 2, lsd[q + 1]]); return o; }, floats = (p, n) => Array.from({ length: n }, (_, i) => +lsd.readFloatLE(p + i * 4).toFixed(3));
  const sys = all.find((k) => k.t === 0x1060638), sectors = sys ? kids(lsd, sys.ds, sys.de).filter((k) => k.t === 0x1060639).map((k) => { const m = micros(leaf(k, 0x1060643)), w = leaf(k, 0x1030550); return { box: floats(m.find((q) => q[0] === 1)[1], 6), portals: m.filter((q) => q[0] === 2).map((q) => lsd.readUInt32LE(q[1])), ...(w && { road: lsd.readUInt32LE(micros(w)[0][1]) }) }; }) : [];
  const portals = all.filter((k) => k.t === 0x106063f).map((k) => { const [a, v] = kids(lsd, k.ds, k.de), m = micros(leaf(a, 0x1060654)), at = (id) => m.find((q) => q[0] === id)[1], p = micros(v)[0][1]; return { box: floats(at(1), 6), sectors: [lsd.readUInt16LE(at(3)), lsd.readUInt16LE(at(4))], id: lsd.readUInt32LE(at(5)), road: lsd.readUInt32LE(p), n: lsd.readUInt32LE(p + 4), part: lsd.readFloatLE(p + 8) }; });
  const points = new Map(all.filter((k) => k.t === 0x20111).map((k) => { const m = micros(leaf(k, 0x4290112)), at = (id) => m.find((q) => q[0] === id)[1]; return [lsd.readUInt32LE(at(1)), floats(at(3), 3)]; }));
  const roads = new Map(all.filter((k) => k.t === 0x20110).map((k) => { const m = micros(leaf(k, 0x4290219)), at = (id) => lsd.readUInt32LE(m.find((q) => q[0] === id)[1]); return [at(1), { flags: at(2), points: m.filter((q) => q[0] === 4).map((q) => points.get(lsd.readUInt32LE(q[1]))) }]; }));
  return { sectors, portals, roads, grid: all.filter((k) => k.t === 0x1060637).length };
}
export const readPathDataFile = (file) => readPathData(readFileSync(file));
