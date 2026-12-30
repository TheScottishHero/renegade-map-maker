// tank-gate.mjs (29 Dec 2026, the owner: "need a big one for tanks so has it fit the mammoth tank size"): a gate a tank drives into. It works in the game as it is sold.
// A ladder (telepads.mjs) moves soldiers only, and no script that comes with the game is told which tank drove in. What does move a tank is scenery: a moving part with
// the collision mode PUSH, such as a lift, pushes everything it runs into by exactly the way the part itself went, however far that was. So a tank gate is a DOOR of the game:
//   its trigger box is the blue surface, and "opens for vehicles" is on. The server sees who drives in, opens the door and tells every player: all see the same
//   opening is a recording of four blocks nobody sees. Each jumps once, one after the other, and takes the tank along (a small hop comes before 1, see "time"):
//     1  from under the ground into the ring   -> the tank is high above the gate
//     2  sideways, up there                    -> the tank is above the other gate
//     3  down                                  -> the tank is a step above the ground in front of the other gate, and drops
//   then the door closes, the blocks jump back where they came from, and the next one can drive in.
// Rules that come from the game's own code (wwphys: AnimCollisionManagerClass, RigidBodyClass::Push; Combat: doors.cpp):
//   jumps      every key carries the mark for "binary movement", or the block would slide and push by parts of the way
//   nothing in the way   a tank is swept along each of the three ways and must get to the end, or the block goes back: open sky above both gates, and the way across
//              higher than everything under it; so the upper half of the ring is not solid either (shots do hit it)
//   boxes      a block is a box of the model file, not a mesh: a tank inside a hollow mesh touches no triangle
//   both sides work   the gate is the same at the front and at the back, with a wall in the middle. A tank keeps its heading and its speed, so one that drives in from the
//              south comes out on the north side of the other gate and drives on. The two gates of a pair stand parallel, and a pair is four doors: two gates, two sides
//   what the trigger sees   the game does not ask where the body of a tank is, but where the box round everything is, and that box reaches far ahead: 11 m on the medium
//              tank, 9 on the artillery, 3 on the Mammoth. A block that only reaches a tank in the ring would come too early, bar the way and stay there, for the door does not
//              close while the box touches the trigger. So all blocks are as long as the longest box: whoever is seen is also taken (reach). Who stands there too comes along
//   where they come out   a Mammoth that waits at the far end of the block while somebody walks in before it comes along too. It must not come down on the wall of the other
//              gate: land = the block (12.8) + a Mammoth (10.5) + 1.3 m
//   time       a small hop first, then up, across and down with three pictures between them (keys). Both halves of that were played on 30 Dec, and each one alone fails:
//              no time between   the game notes where a pushed soldier is at once (Phys3Class::Push), but a vehicle only in the next picture (RigidBodyClass::Push leaves out
//                         the cull box): the second block did not find the harvester, and it hung in the air above the gate until it blew up
//              no hop     a soldier who walks in, or stands near when a harvester goes through, is first seen in the air at 39 m; his fall is counted from there
//                         (humanstate.cpp, Begin_Jump) and kills him. With the hop it is counted from 2.5 m. The hop is higher than its own block (slab), so he does not stay in it
//              too much time   a vehicle falls all the while, and hard. With 0.43 s and 1.6 m to spare (drop) the last push met the ground and was taken back: the harvester
//                         came down from 40 m on its nose. So 0.3 s, and 2.6 m to spare
//   the block in the ring stays until the door closes: the next tank waits outside the trigger box, which is smaller than the block, and cannot hold the door open
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { heightAt } from './terrain-field.mjs';
import { realSize, realBox, isReal } from './real-pieces.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { GATE } from './cool-telepad.mjs';
export { GATE };
const T = fileURLToPath(new URL('..', import.meta.url));
// the biggest tank, measured from V_GDI_MAMMTH: 10.5 long, 6.8 wide, 3.1 high
export const MAMMOTH = { long: 10.5, wide: 6.8, high: 3.1 };
export const RULE = { land: 24.6, reach: 12.8, see: 0.5, seeHarvester: 1.55, drop: 2.6, over: 7, apart: 10, free: { from: 4, to: 26.3, side: 5.2 }, hop: 2.5, slab: 1.7, keys: [1, 4, 7, 10], frames: 16, rate: 30, wait: 1 };
export const FIRST_DEF = 82059401;   // 30 Dec: was 82059801, where the rocket bombardment (rocket-rain.mjs) has its numbers. From 82060000 on they belong to the zones of the game

const turn = (yaw, x, y) => { const a = yaw * Math.PI / 2, c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)); return [c * x - s * y, s * x + c * y]; };
// where a gate stands, which way it looks, where a tank comes out in front of it, and the ground that has to be free for that
export function gateOf(d, m) {
  const { lo, hi } = realSize(m.model), yaw = m.yaw ?? 0, [mx, my] = turn(yaw, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2), at = [m.at[0] - mx, m.at[1] - my, m.z - lo[2]], front = turn(yaw, 0, -1), side = turn(yaw, 1, 0);
  const p = (f, s) => [at[0] + front[0] * f + side[0] * s, at[1] + front[1] * f + side[1] * s], out = [1, -1].map((w) => { const z = []; for (let f = RULE.free.from; f <= RULE.free.to; f += 1.5) for (let s = -3.6; s <= 3.61; s += 1.8) z.push(heightAt(d, ...p(f * w, s))); return { z: Math.max(...z), low: Math.min(...z), land: [...p(RULE.land * w, 0), Math.max(...z)] }; });
  const c = [p(-RULE.free.to, -RULE.free.side), p(RULE.free.to, RULE.free.side)], area = [Math.min(c[0][0], c[1][0]), Math.max(c[0][0], c[1][0]), Math.min(c[0][1], c[1][1]), Math.max(c[0][1], c[1][1])];
  return { at, front, side, lands: out.map((o) => o.land), tilt: Math.max(...out.map((o) => o.z)) - Math.min(...out.map((o) => o.low)), area };
}
export const parallel = (a, b) => Math.abs(a.front[0]) === Math.abs(b.front[0]);

// ---- how high the way across is: over the ground, and over everything that stands under it
const tall = (m) => { if (isReal(m.model ?? '')) return realSize(m.model).hi[2] - realSize(m.model).lo[2]; return 14; };
export function skyOver(d, a, b) {
  const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], near = (x, y) => { const t = Math.max(0, Math.min(l, (x - a[0]) * u[0] + (y - a[1]) * u[1])); return Math.hypot(x - a[0] - u[0] * t, y - a[1] - u[1] * t); };
  let top = -1e9; for (let i = -3; i <= n + 3; i++) for (const s of [-8, -4, 0, 4, 8]) top = Math.max(top, heightAt(d, a[0] + u[0] * i * 3 - u[1] * s, a[1] + u[1] * i * 3 + u[0] * s));
  for (const m of [...(d.extra_models ?? []), ...(d.models ?? [])]) if (m.at && m.under === undefined) { const b1 = isReal(m.model ?? '') ? realBox(m) : null, r = b1 ? Math.hypot(b1[1] - b1[0], b1[3] - b1[2]) / 2 : 8; if (near(...m.at) < r + 7) top = Math.max(top, (m.z ?? heightAt(d, ...m.at)) + tall(m)); }
  for (const l1 of d.landmarks ?? []) if (l1.box) { const x = (l1.box[0] + l1.box[1]) / 2, y = (l1.box[2] + l1.box[3]) / 2; if (near(x, y) < Math.hypot(l1.box[1] - l1.box[0], l1.box[3] - l1.box[2]) / 2 + 6) top = Math.max(top, heightAt(d, x, y) + 22); }
  return top;
}
// all doors of a design: four for each pair of big gates, one for each side of each gate
export function tankDoors(d) {
  const by = new Map(); for (const m of d?.extra_models ?? []) if (m.teleporter && m.model === GATE.model) by.set(m.teleporter, [...(by.get(m.teleporter) ?? []), m]);
  const done = []; [...by].forEach(([name, l], i) => {
    if (l.length !== 2) throw new Error('tank gate ' + name + ' has ' + l.length + ' gates: it needs two'); const [a, b] = l.map((m) => gateOf(d, m)); if (!parallel(a, b)) throw new Error('tank gate ' + name + ': the two gates have to stand parallel');
    // every way passes at its own height, so that two never meet
    const sky = Math.max(skyOver(d, a.at, b.at) + RULE.over, a.at[2] + 22, b.at[2] + 22);
    const make = (sky) => [[a, b, 1], [a, b, -1], [b, a, 1], [b, a, -1]].map(([from, to, side], k) => doorOf(name, i * 4 + k, 'ABCD'[k] + (i + 1), from, to, side, sky + RULE.apart * k, l[0].chosen, l.every((m) => m.harvester) ? RULE.seeHarvester : RULE.see));
    done.push(...clearHeight(make, sky, done));
  }); return done;
}
// The blocks of a closed door are solid too, and wait one jump away from where they work: the block that pushes down waits as high again as the way across. Played on 30 Dec: the one of
// door A stood in the way of door C, and a harvester on its way home fell from the sky and blew up. So: which way through one door leads through a waiting block of any door
export function restHits(doors) {
  const rest = doors.flatMap((q) => q.blocks.map((b, n) => ({ q, n, c: b.box.c.map((v, k) => q.at[k] + v - b.jump[k]), e: b.box.e }))), out = new Set();
  for (const w of doors) w.blocks.forEach((b, n) => {
    const c = b.box.c.map((v, k) => w.at[k] + v), steps = Math.ceil(Math.hypot(...b.jump) / 2);
    for (const r of rest) if (r.q !== w || r.n !== n) for (let i = 0; i <= steps; i++) if (c.every((v, k) => Math.abs(v + b.jump[k] * i / steps - r.c[k]) < b.box.e[k] + r.e[k] - 0.1)) { out.add(w.model + ' meets block ' + (r.n + 1) + ' of ' + r.q.model); break; }
  });
  return [...out];
}
// the lowest height at which no way of these doors, or of those that are there already, leads through a waiting block
export function clearHeight(make, sky, others) { for (let up = 0; up <= 120; up += 4) { const l = make(sky + up); if (!restHits([...others, ...l]).length) return l; } return make(sky); }   // the check of the map says it when there is none
// side: 1 for whoever drives in at the front, -1 at the back
function doorOf(name, i, short, from, to, side, high, chosen, see = RULE.see) {
  const o = from.at, f = from.front.map((v) => v * side), s = from.side, r2 = (v) => +v.toFixed(3), frame = (y0, y1, x, z0, z1) => { const p = [[y0, -x], [y1, x]].map(([q, w]) => [f[0] * q + s[0] * w, f[1] * q + s[1] * w]); return { c: [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, (z0 + z1) / 2].map(r2), e: [Math.abs(p[0][0] - p[1][0]) / 2, Math.abs(p[0][1] - p[1][1]) / 2, (z1 - z0) / 2].map(r2) }; };
  const out = [f[0] ? -f[0] : 0, f[1] ? -f[1] : 0], land = to.lands[out[0] * to.front[0] + out[1] * to.front[1] > 0 ? 0 : 1];   // on the side of the other gate that it is heading for
  const up = r2(high - o[2]), across = [r2(land[0] - o[0]), r2(land[1] - o[1])], down = r2(high - land[2] - RULE.drop), air = frame(-0.7, RULE.reach, 6.5, -0.7, 4.3), shift = (b, v) => ({ c: b.c.map((q, k) => r2(q + v[k])), e: b.e });
  return { name, i, model: 'TGATE_AG_' + short, chosen, at: o.map(r2), to: land.map(r2), out, high: r2(high), trigger: frame(0.05, see, GATE.half - 0.5, 0.5, 3.6),
    // each block: the box where it ends, and the way it jumps to get there
    blocks: [{ box: frame(0.05, RULE.reach, GATE.half, 0.45, RULE.slab), jump: [0, 0, RULE.hop] }, { box: frame(0.05, RULE.reach, GATE.half, RULE.slab + 0.2, 6.5), jump: [0, 0, r2(up - RULE.hop)] }, { box: shift(air, [0, 0, up]), jump: [...across, 0] }, { box: shift(air, [...across, up]), jump: [0, 0, -down] }] };
}

// ---- the files
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; }, text = (s) => Buffer.from(s + '\0', 'latin1');
const chunk = (t, body, c = false) => { const d = Buffer.isBuffer(body) ? body : Buffer.concat(body); return Buffer.concat([u32(t, (d.length | (c ? 0x80000000 : 0)) >>> 0), d]); }, str = (s, n) => { if (s.length >= n) throw new Error('name too long: ' + s); const b = Buffer.alloc(n); b.write(s, 'latin1'); return b; };
const pivots = (n) => ['ROOTTRANSFORM', ...['HOP', 'UP', 'ACROSS', 'DOWN'].slice(4 - n)], JUMP = 0x80000000, AXIS = [0, 1, 2];   // x, y and z. The file format also has numbers 7, 8 and 9 for time coded channels, but the game (hcanim.cpp, add_channel) skips those without a word: until 30 Dec no gate moved anything
export function doorFile(q) {
  const m = q.model, PIVOTS = pivots(q.blocks.length), hier = chunk(0x100, [chunk(0x101, [u32(0x00040001), str(m, 16), u32(PIVOTS.length), f32(0, 0, 0)]), chunk(0x102, PIVOTS.map((n, i) => { const up = Buffer.alloc(4); up.writeInt32LE(i ? 0 : -1); return Buffer.concat([str(n, 16), up, f32(...(i ? q.blocks[i - 1].jump.map((v) => -v) : [0, 0, 0]), 0, 0, 0, 0, 0, 0, 1)]); })), chunk(0x103, PIVOTS.map(() => f32(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)))], true);
  const key = (pivot, axis, v, t) => chunk(0x282, [u32(2), Buffer.from([pivot, 0, 1, AXIS[axis]]), u32(0), f32(0), u32((t | JUMP) >>> 0), f32(v)]);   // the model itself holds the place away from the gate: should the recording ever be missing, the ring is open and not blocked
  const anim = chunk(0x280, [chunk(0x281, [u32(0x00000001), str(m, 16), str(m, 16), u32(RULE.frames), Buffer.from([RULE.rate, 0, 0, 0])]), ...q.blocks.flatMap((b, i) => b.jump.flatMap((v, k) => (v ? [key(i + 1, k, v, (q.keys ?? RULE.keys)[i])] : [])))], true);
  const boxes = q.blocks.map((b, i) => chunk(0x740, [u32(0x00010000, 0x11), str(m + '.' + PIVOTS[i + 1], 32), Buffer.from([0x9a, 0xd7, 0xe5, 0]), f32(...b.box.c, ...b.box.e)]));   // 0x11: a turned box, solid to bodies and tanks, not to shots or the camera
  const hlod = chunk(0x700, [chunk(0x701, [u32(0x00010000, 1), str(m, 16), str(m, 16)]), chunk(0x702, [chunk(0x703, [u32(q.blocks.length), u32(0x7f7fffff)]), ...q.blocks.map((_, i) => i + 1).map((i) => chunk(0x704, [u32(i), str(m + '.' + PIVOTS[i], 32)]))], true)], true);
  return { name: m.toLowerCase() + '.w3d', data: Buffer.concat([hier, anim, ...boxes, hlod]) };
}

// the player's own game lends the shape of the records: the door of its weapons factory, which opens for vehicles
const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) throw new Error('chunk longer than its parent'); o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de, c: raw >>> 31 }); p = de; } return o; };
const micros = (b, k) => { const o = []; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o.push([b[q], b.subarray(q + 2, q + 2 + b[q + 1])]); return o; };
const valueOf = (b, k, type, id) => { if (k.c) { for (const q of kids(b, k.ds, k.de)) { const v = valueOf(b, q, type, id); if (v) return v; } return null; } return k.t === type && id !== undefined ? micros(b, k).find((m) => m[0] === id)?.[1] ?? null : null; };
// a record once more with some of its values changed: { chunk: { value: bytes } }. Every value asked for has to be there
export function changed(b, k, want) {
  const left = new Set(Object.entries(want).flatMap(([t, v]) => (Buffer.isBuffer(v) ? [t] : Object.keys(v).map((id) => t + ':' + id))));
  const go = (q) => { const w = want[q.t]; if (Buffer.isBuffer(w)) { left.delete(String(q.t)); return chunk(q.t, w); } if (q.c) return chunk(q.t, kids(b, q.ds, q.de).map(go), true); if (!w) return b.subarray(q.p, q.de); return chunk(q.t, micros(b, q).map(([id, v]) => { const n = w[id] ?? v; if (w[id]) left.delete(q.t + ':' + id); return Buffer.concat([Buffer.from([id, n.length]), n]); })); };
  const out = go(k); if (left.size) throw new Error('tank gate: the door of the game has no ' + [...left].join(', ')); return out;
}
let lent;
function doorOfTheGame() {
  if (lent) return lent; const old = readStatics(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd')).find((o) => o.name.split('.')[0].toUpperCase() === 'WEP#SHUNT'), top = old && kids(old.raw, 0, old.raw.length)[0], number = top && valueOf(old.raw, top, 0x660055, 6); if (!number) throw new Error('tank gate: no weapons factory door in Under');
  const b = readFileSync(T + '/game-data/Archive/always-dbs/objects.ddb'), root = kids(b, 0, b.length).find((k) => k.t === 0x101), list = kids(b, root.ds, root.de).find((k) => k.t === 0x101), all = kids(b, list.ds, list.de), def = all.find((r) => r.t === 0x20c00 && valueOf(b, r, 0x100, 1)?.equals(number)); if (!def) throw new Error('tank gate: the weapons factory door has no definition');
  const zap = all.find((r) => valueOf(b, r, 0x100, 3)?.toString('latin1').replace(/\0.*$/, '') === 'Rav_Elec_01'); return (lent = { b, def, raw: old.raw, top, zap: zap ? valueOf(b, zap, 0x100, 1) : u32(0) });
}
const zone = (z) => f32(1, 0, 0, 0, 1, 0, 0, 0, 1, ...z.c, ...z.e);
export function doorDef(q) {
  const { b, def, zap } = doorOfTheGame();
  return changed(b, def, { 0x100100: u32(0x0b400000 + q.i * 16), 0x100: { 1: u32(FIRST_DEF + q.i) }, 0x55ffe08: { 1: text('tiles\\' + q.model.toLowerCase() + '.w3d') }, 0x1f4ade72: { 0: u32(2), 1: u32(1) },   // 2 = push what is in the way, 1 = run to a frame and stop
    0x1312d76f: { 2: f32(RULE.wait), 3: zone(q.trigger), 9: zone(q.trigger), 5: zap, 10: Buffer.from([1]) } });
}
export function doorObject(q, used = new Set()) {
  const { raw, top } = doorOfTheGame(); let n = 9501; while (used.has(n)) n++; used.add(n); const place = f32(1, 0, 0, q.at[0], 0, 1, 0, q.at[1], 0, 0, 1, q.at[2]);
  const out = changed(raw, top, { 0x660055: { 6: u32(FIRST_DEF + q.i) }, 0x555040: { 1: text(q.model), 2: place }, 0xdc2f95: { 0: u32(n) }, 0x5540111: { 0: u32(2), 1: u32(1), 2: f32(0), 3: f32(0), 7: f32(0), 5: f32(0), 6: f32(RULE.frames - 1), 4: text(q.model + '.' + q.model) } });
  const tRel = out.indexOf(Buffer.concat([Buffer.from([2, 48]), place])) + 2; if (tRel < 2) throw new Error('tank gate: the door has no place'); const e = q.trigger;
  return { name: q.model, raw: out, tRel, transform: Array.from({ length: 12 }, (_, i) => place.readFloatLE(i * 4)), box: { min: e.c.map((v, k) => q.at[k] + v - e.e[k]), max: e.c.map((v, k) => q.at[k] + v + e.e[k]) }, keep: true };
}
export const addDoorDefs = (ddb, doors) => addRecords(ddb, doors.map(doorDef));
export function addRecords(ddb, records) {
  if (!records.length) return ddb; const root = kids(ddb, 0, ddb.length).find((k) => k.t === 0x101), list = kids(ddb, root.ds, root.de).find((k) => k.t === 0x101), extra = Buffer.concat(records), out = Buffer.concat([ddb.subarray(0, list.de), extra, ddb.subarray(list.de)]);
  for (const k of [root, list]) out.writeUInt32LE((ddb.readUInt32LE(k.p + 4) + extra.length) >>> 0, k.p + 4); return out;
}

// ---- and read back from a finished map, as the game gets it
const name = (b) => b.toString('latin1').replace(/\0.*$/s, '');
export function readDoors(entries, kind = /^TGATE_AG_/i) {
  const file = (re) => { const e = entries.find((q) => re.test(q.name)); return e ? Buffer.from(e.data) : null; }, lsd = file(/\.lsd$/i), ddb = file(/\.ddb$/i); if (!lsd || !ddb) return [];
  const root = kids(ddb, 0, ddb.length).find((k) => k.t === 0x101), list = kids(ddb, root.ds, root.de).find((k) => k.t === 0x101), defs = new Map(kids(ddb, list.ds, list.de).filter((r) => r.t === 0x20c00).map((r) => [valueOf(ddb, r, 0x100, 1).readUInt32LE(0), r]));
  return readStatics(lsd).filter((o) => kind.test(o.name)).map((o) => {
    const top = kids(o.raw, 0, o.raw.length)[0], v = (t, id) => valueOf(o.raw, top, t, id), def = defs.get(v(0x660055, 6).readUInt32LE(0)), w = (t, id) => valueOf(ddb, def, t, id), fl = (b, k = 0, n = b.length / 4) => Array.from({ length: n }, (_, i) => b.readFloatLE((k + i) * 4)), model = file(new RegExp('^' + o.name.split('.')[0] + '\\.w3d$', 'i'));
    const out = { model: o.name.split('.')[0], at: [3, 7, 11].map((k) => o.t[k]), number: v(0x660055, 7).readUInt32LE(0), push: v(0x5540111, 0).readUInt32LE(0) === 2, runs: v(0x5540111, 1).readUInt32LE(0) === 1, plays: name(v(0x5540111, 4)), known: !!def, hasModel: !!model }; if (!def || !model) return out;
    const z = fl(w(0x1312d76f, 3)), parts = kids(model, 0, model.length), anim = parts.find((k) => k.t === 0x280), keys = [];
    for (const c of kids(model, anim.ds, anim.de).filter((k) => k.t === 0x282)) for (let i = 0; i < 1; i++) keys.push({ pivot: model.readUInt16LE(c.ds + 4), axis: AXIS.indexOf(model[c.ds + 7]), from: model.readFloatLE(c.ds + 12), at: model.readUInt32LE(c.ds + 16) & 0x7fffffff, jumps: model.readUInt32LE(c.ds + 16) >>> 31 === 1, to: model.readFloatLE(c.ds + 20) });
    const boxes = parts.filter((k) => k.t === 0x740).map((k) => ({ solid: !!(model.readUInt32LE(k.ds + 4) & 0x10), c: fl(model.subarray(k.ds + 44, k.ds + 56)), e: fl(model.subarray(k.ds + 56, k.ds + 68)) }));
    return { ...out, vehicles: w(0x1312d76f, 10)[0] === 1, locked: w(0x1031124a, 1).readUInt32LE(0) !== 0, defPush: w(0x1f4ade72, 0).readUInt32LE(0) === 2, trigger: { c: z.slice(9, 12), e: z.slice(12, 15) }, blocks: boxes.map((b, i) => ({ ...b, jump: [0, 1, 2].map((a) => { const k = keys.find((q) => q.pivot === i + 1 && q.axis === a); return k ? k.to - k.from : 0; }), at: keys.find((q) => q.pivot === i + 1)?.at, jumps: keys.filter((q) => q.pivot === i + 1).every((q) => q.jumps) })) };
  });
}
