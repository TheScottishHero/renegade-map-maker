// telepads.mjs (29 Dec 2026, the owner: "create teleporters if possible in the game"): a teleporter that works in the game as it is sold. Nobody downloads a script.
// The game has one thing that moves a player to another spot, for everybody in the game at once: the start and the end of a ladder (a "transition"). A ladder says
// "whoever presses E in this box stands there", and the game never asks how far away "there" is. So a pair of pads is a ladder with its two ends at two places:
//   E on pad A  -> the player stands on pad B, holding on to a ladder of no height (ENTER)
//   the next moment, E still down or any step forward or back -> he lets go and stands on the ground in front of pad B (EXIT)
// The way back is the same. Only the server does it, so all players see the same thing. Vehicles cannot use it.
// Three rules that come from the game's own code: the arrival lies outside the box of the pad (E counts as long as it is held: inside it he would go back and forth),
// a player on a ladder has no gravity (so there must be an EXIT round every arrival), and ladder number -1 (else one player at a time, for ever, when he leaves the game).
import { heightAt } from './terrain-field.mjs';
import { realSize } from './real-pieces.mjs';

import { PAD } from './cool-telepad.mjs';
export { PAD };

// ---- where everything is, from the piece as it stands in the design
const turn = (yaw, x, y) => { const a = yaw * Math.PI / 2, c = Math.round(Math.cos(a) * 1e6) / 1e6, s = Math.round(Math.sin(a) * 1e6) / 1e6; return [c * x - s * y, s * x + c * y]; };
export function padOf(d, m) {
  const { lo, hi } = realSize(m.model), yaw = m.yaw ?? 0, [mx, my] = turn(yaw, (lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2), at = [m.at[0] - mx, m.at[1] - my, m.z - lo[2]], front = turn(yaw, 0, -1), out = [at[0] + front[0] * PAD.land, at[1] + front[1] * PAD.land];
  return { at, front, land: [...out, Math.max(heightAt(d, ...out), at[2] - 0.3) + 0.12], back: ((q) => [...q, Math.max(heightAt(d, ...q), at[2] - 0.3) + 0.12])([at[0] - front[0] * (PAD.land + 2 * PAD.blue), at[1] - front[1] * (PAD.land + 2 * PAD.blue)]), climb: [at[0], at[1], at[2] + PAD.top + PAD.climb], enter: { c: [at[0], at[1], at[2] + 1.2], e: [PAD.half, PAD.half, 1.4] }, exit: { c: [at[0], at[1], at[2] + 1.7], e: [1.7, 1.7, 2.4] } };
}
// the pairs of a design: extra_models with the same `teleporter` name belong together
export function linksOf(d) {
  const by = new Map(); for (const m of d?.extra_models ?? []) if (m.teleporter && m.model === PAD.model) by.set(m.teleporter, [...(by.get(m.teleporter) ?? []), m]);
  return [...by].map(([name, l]) => { if (l.length !== 2) throw new Error('teleporter ' + name + ' has ' + l.length + ' pads: it needs two'); return { name, pads: l.map((m) => padOf(d, m)), ...(l[0].chosen && { chosen: l[0].chosen }) }; });
}

// ---- how the game is told
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
const chunk = (t, ...body) => { const d = Buffer.concat(body); return Buffer.concat([u32(t, d.length), d]); }, box = (t, ...body) => { const d = Buffer.concat(body); return Buffer.concat([u32(t, (d.length | 0x80000000) >>> 0), d]); }, micro = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]), text = (s) => Buffer.from(s + '\0', 'latin1');
export const FIRST_DEF = 82059701, FIRST_NODE = 1895001;
export const KIND = { OFF_UP: 0, OFF_DOWN: 1, ON: 3 };   // LADDER_EXIT_TOP, LADDER_EXIT_BOTTOM, LADDER_ENTER_BOTTOM in the game
const MOVE = { 0: 'S_A_HUMAN.h_a_4263', 1: 'S_A_HUMAN.h_a_4243', 3: 'S_A_HUMAN.h_a_4242' };   // the names the game's own ladders carry
const stand = (p, [x, y]) => f32(x, -y, 0, p[0], y, x, 0, p[1], 0, 0, 1, p[2]);
// one definition for each pair, measured from its first pad
export function telepadDef(link, i) {
  const o = link.pads[0].at, rel = (p) => p.map((v, k) => v - o[k]), move = (kind, zone, to, front) => box(0x4247a3a2, chunk(0x11051106, micro(1, u32(kind)), micro(2, f32(1, 0, 0, 0, 1, 0, 0, 0, 1, ...rel(zone.c), ...zone.e)), micro(4, stand(rel(to), front)), micro(3, text(MOVE[kind]))));
  const [a, b] = link.pads;
  return box(0x40125, chunk(0x100100, u32(0x0b300000 + i * 16)), box(0x100101, box(0x4247a3a1, box(0x4247a353, chunk(0x100, micro(1, u32(FIRST_DEF + i)), micro(3, text('Teleporter ' + link.name))))),
    move(KIND.ON, a.enter, b.climb, b.front), move(KIND.ON, b.enter, a.climb, a.front),
    ...[a, b].flatMap((p) => [move(KIND.OFF_UP, p.exit, p.land, p.front), move(KIND.OFF_DOWN, p.exit, p.land, p.front)])));
}
export const telepadObject = (link, i) => box(0x40124, chunk(0x100100, u32(348000004 + i * 8)), box(0x100101, box(0x4247a3a6, chunk(0x364ca02f, micro(4, Buffer.from([0])), micro(2, u32(FIRST_DEF + i)), micro(3, u32(FIRST_NODE + i)), micro(5, Buffer.from([1])))), chunk(0x4247a3a7, micro(1, stand(link.pads[0].at, [1, 0])), micro(2, u32(0xffffffff)))));

const kids = (b, s, e) => { const o = []; for (let p = s; p + 8 <= e;) { const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff); if (de > e) throw new Error('chunk longer than its parent'); o.push({ t: b.readUInt32LE(p), p, ds: p + 8, de, c: raw >>> 31 }); p = de; } return o; };
const LEVEL = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], DEFS = [0x101, 0x101];
const chainOf = (b, ids) => { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kids(b, s, e).find((q) => q.t === id); if (!k) throw new Error('teleporter: no list of objects in the level'); out.push(k); s = k.ds; e = k.de; } return out; };
function append(b, ids, extra) {
  const chain = chainOf(b, ids), end = chain.at(-1).de, out = Buffer.concat([b.subarray(0, end), extra, b.subarray(end)]);
  for (const k of chain) out.writeUInt32LE((b.readUInt32LE(k.p + 4) + extra.length) >>> 0, k.p + 4); return out;
}
export const addTelepadRecords = (ldd, links) => (links.length ? append(ldd, LEVEL, Buffer.concat(links.map(telepadObject))) : ldd);
export const addTelepadDefs = (ddb, links) => (links.length ? append(ddb, DEFS, Buffer.concat(links.map(telepadDef))) : ddb);

// ---- and read back from a finished map, so that a check looks at what the game gets
const values = (b, k) => { const o = {}; for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) o[b[q]] = b.subarray(q + 2, q + 2 + b[q + 1]); return o; };
const find = (b, k, t) => { const out = []; for (const q of kids(b, k.ds, k.de)) { if (q.t === t) out.push(q); else if (q.c) out.push(...find(b, q, t)); } return out; };
const floats = (d) => Array.from({ length: d.length / 4 }, (_, i) => d.readFloatLE(i * 4));
export function readTelepads(ldd, ddb) {
  const defs = new Map(), list = chainOf(ddb, DEFS).at(-1), objs = chainOf(ldd, LEVEL).at(-1);
  for (const r of kids(ddb, list.ds, list.de).filter((q) => q.t === 0x40125)) { const head = values(ddb, find(ddb, r, 0x100)[0]), id = head[1].readUInt32LE(0); defs.set(id, { name: head[3]?.toString('latin1').replace(/\0.*$/, ''), moves: find(ddb, r, 0x11051106).map((k) => { const v = values(ddb, k), z = floats(v[2]), m = floats(v[4]); return { kind: v[1].readUInt32LE(0), zone: { c: z.slice(9, 12), e: z.slice(12, 15) }, to: [m[3], m[7], m[11]], front: [m[0], m[4]] }; }) }); }
  return kids(ldd, objs.ds, objs.de).filter((q) => q.t === 0x40124).flatMap((r) => { const id = values(ldd, find(ldd, r, 0x364ca02f)[0])[2].readUInt32LE(0), v = values(ldd, find(ldd, r, 0x4247a3a7)[0]), def = defs.get(id); if (!def) return [];   // a plain ladder of the game
    const m = floats(v[1]), at = [m[3], m[7], m[11]], put = (p) => p.map((q, k) => q + at[k]); return [{ id, name: def.name, ladder: v[2].readInt32LE(0), moves: def.moves.map((q) => ({ ...q, zone: { c: put(q.zone.c), e: q.zone.e }, to: put(q.to) })) }]; });
}
