// realism.mjs (27 Dec 2026, the owner: "try new designs on your tunnels, bases, entrances", "objects that make sense, like what you would find in
// real life"). Both teams get the same: a kind of tunnel (front, walls, floor), a kind of gate, a kind of base yard, and a kind of ground.
// The choices are data (presets/real-life.json); the pieces are drawn in ../renegade-builder/real-pieces.mjs.
import { keeper } from '../renegade-builder/yard-lanes.mjs';
import { basePads, doorWays, inBase, clutter, inDoorWays, lonely, strays } from '../renegade-builder/base-doors.mjs';
import { solids } from '../renegade-builder/move-check.mjs';
import fs from 'node:fs';
import { REAL_PIECES, putReal, realBox, realBlocks, realSize, frontName, isReal } from '../renegade-builder/real-pieces.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { GROUNDS } from '../renegade-builder/themes.mjs'; import { PACKS, packGrounds } from '../renegade-builder/texture-pack.mjs';
import { yardRules } from './fit-out.mjs';
import { TUNNEL_KINDS } from '../renegade-builder/tunnel-kinds.mjs';
import { ALL, layout, fitting, wished } from './structures.mjs';

export const REAL = JSON.parse(fs.readFileSync(new URL('../../../presets/real-life.json', import.meta.url), 'utf8'));
export const twin = (m, x, y, yaw, z) => putReal(m, -x, y, (4 - (yaw % 4)) % 4, z);
export const REACH = 14;   // metres between a building's pad and what serves it
const hit = (a, b, g = 0) => a[0] < b[1] + g && a[1] > b[0] - g && a[2] < b[3] + g && a[3] > b[2] - g;

// 28 Dec: an ice tunnel is only for snow. Asked for elsewhere, another is taken and the answer says so
const suitsLook = (name, look) => !REAL.entrances[name]?.only || REAL.entrances[name].only.includes(look);
// 28 Dec: a kind of tunnel with `whole` that the wish asked for is used in the tunnel systems between the bases too, in every hall of one system
export function lineSystems(d, brief) {
  const E = brief.cards?.entrance, pick = brief.between ?? (E?.from === 'wish' ? E.pick : null), R = REAL.entrances[pick]; if (!R?.whole || !suitsLook(pick, brief.look)) return [];
  const done = []; for (const l of d.landmarks ?? []) if (TUNNEL_KINDS[l.kind]) { const [x0, x1, y0, y1] = l.box; let n = 0;
    for (const h of d.terrain.network.tunnels?.caves?.halls ?? []) { const x = (h.min[0] + h.max[0]) / 2, y = (h.min[1] + h.max[1]) / 2; if (!h.link && x > x0 && x < x1 && y > y0 && y < y1 && h.dress !== 'tiberium') { h.dress = R.lining; n++; } }
    if (n) done.push(l.kind); }
  return done;
}
// 29 Dec, the owner: "use these over others", "if they are better then we can use these". With a texture pack on this computer the sets that are better
// go first; those that are only as good take turns with the game's own. The game's own alone when the wish asks for them, or without a pack
export const OLD_TEXTURES = /\b(old|original|stock|classic|normal|game'?s?( own)?)\b.{0,8}\btextures?\b|\bwithout (the )?(new|hd|extra) textures?\b|\bno (new|hd|extra) textures?\b/i;
export const BETTER = new Set(Object.values(PACKS).flatMap((p) => p.better ?? []));
export function firstGrounds(brief, pack = packGrounds()) { const own = (REAL.looks[brief.look] ?? REAL.looks.grass).grounds, sets = OLD_TEXTURES.test(brief.wish ?? '') ? [] : Object.keys(pack[brief.look] ?? {}), better = sets.filter((g) => BETTER.has(g)); return better.length ? better : [...own, ...sets]; }
// what was asked for, else one that suits the place; the seed picks, so two maps of one theme differ
export function kindsFor(brief, seed) {
  const L = REAL.looks[brief.look] ?? REAL.looks.grass, asked = (card) => { const c = brief.cards?.[card]; return c && c.from !== 'default' && c.pick !== 'any' ? c.pick : null; };
  const turn = (list, k) => list[(seed * (list.length % 7 ? 7 : 5) + k + Math.floor(seed / list.length)) % list.length];
  const wantedWay = asked('entrance'), entrance = wantedWay && suitsLook(wantedWay, brief.look) ? wantedWay : turn(L.entrances, 0), gate = asked('gate') ?? turn(L.gates.filter((g) => !brief.never?.gate?.includes(g)), 1), base = asked('base') ?? turn(L.bases, 2), ground = brief.ground ?? turn(firstGrounds(brief), 3);
  return { entrance, gate, base, ground };
}

// entrance= gate= base= ground= given beside the wish count as asked for. A word that is not on the list is refused, not guessed
export function choose(brief, o = {}) {
  for (const [card, list] of [['entrance', REAL.entrances], ['gate', REAL.gates], ['base', REAL.bases]]) if (o[card]) { if (!list[o[card]]) throw new Error('no ' + card + ' called ' + o[card] + '. There is: ' + Object.keys(list).join(', ')); brief.cards[card] = { pick: o[card], from: 'wish', says: list[o[card]].says }; }
  if (o.ground) { const all = Object.keys(GROUNDS[brief.look] ?? {}); if (!all.includes(o.ground)) throw new Error('no ground called ' + o.ground + ' for this look. There is: ' + all.join(', ')); brief.ground = o.ground; }
  return brief;
}
// everything that can be chosen, and every built piece, for `node map.mjs pieces`
export const catalogue = () => ({ entrances: Object.fromEntries(Object.entries(REAL.entrances).map(([k, v]) => [k, v.says])), gates: Object.fromEntries(Object.entries(REAL.gates).map(([k, v]) => [k, v.says])), bases: Object.fromEntries(Object.entries(REAL.bases).map(([k, v]) => [k, v.says])), grounds: Object.fromEntries(Object.entries(GROUNDS).map(([k, v]) => [k, Object.keys(v)])), pieces: Object.fromEntries(Object.entries(REAL_PIECES).filter(([k]) => !/-(12|8|4)$/.test(k)).map(([k, v]) => [k, v.title + (v.use ? ': ' + v.use : '')])) });

// what a base gets: its kind's own things, and first of all anything the wish names ("an oil well"), once
// 28 Dec (the owner: "I don't want the base clunky with objects we put in"): a base has its buildings, its defences, its gate and lights. The yard of a style
// (cranes, racks, tanks, huts) comes only when the person asked for that kind of base; a thing the wish names comes always
export const styled = (brief) => { const c = brief.cards?.base; return !!c && c.pick !== 'any' && !/default|theme/.test(c.from ?? ''); };
export function yardOf(kind, brief) {
  const all = baseItems(kind, brief.wish); if (styled(brief)) return all;
  const named = REAL.wished.filter(([words]) => new RegExp('\\b' + words + 's?\\b', 'i').test(brief.wish ?? '')).map(([, m]) => m); return all.filter(([m]) => /lamp|flood/.test(m) || named.includes(m));
}
export function baseItems(kind, wish = '') {
  const said = REAL.wished.filter(([words]) => new RegExp('\\b' + words + 's?\\b', 'i').test(wish)).map(([, model, where]) => [model, where]), own = REAL.bases[kind].items.filter(([m]) => inBase(m)), extra = said.filter(([m], i) => !own.some(([q]) => q === m) && said.findIndex(([q]) => q === m) === i);
  return [...extra, ...own];
}

// how much the ground differs under the parts of a piece that touch it
// the corners and edge middles of a turned piece: its twin has its solid parts at the other end, over ground nobody had looked at
const outline = (m) => { const { lo, hi } = realSize(m.model), w = (hi[0] - lo[0]) / 2, h = (hi[1] - lo[1]) / 2, a = (m.yaw ?? 0) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [m.at[0] + c * i * w - s * j * h, m.at[1] + s * i * w + c * j * h])); };
export function under(d, m) {
  const flatOnly = !realSize(m.model).blocks.length, b = realBox(m), spots = flatOnly || b[1] - b[0] + b[3] - b[2] < 14 ? [b[0], (b[0] + b[1]) / 2, b[1]].flatMap((x) => [b[2], (b[2] + b[3]) / 2, b[3]].map((y) => [x, y])) : [...realBlocks(m).flat(), ...outline(m)];
  const z = spots.map(([x, y]) => heightAt(d, x, y)); return { tilt: Math.max(...z) - Math.min(...z), low: Math.min(...z), high: Math.max(...z) };
}

export function realism(design, brief, seed) {
  const d = structuredClone(design), kinds = kindsFor(brief, seed), N = d.terrain.network, C = N.tunnels?.caves, out = { ...kinds, base: styled(brief) ? kinds.base : 'plain', fronts: 0, gatePieces: [], basePieces: [], leftOut: [] };
  d.extra_models ??= []; if (kinds.ground && GROUNDS[brief.look]?.[kinds.ground]) d.look = { ...d.look, ground: kinds.ground };
  const both = (model, x, y, yaw, z = 0) => d.extra_models.push(putReal(model, x, y, yaw, z), twin(model, x, y, yaw, z));
  // ---- the ways in: the tank tunnel under the front wall (a front at each end), the passage behind the base, the infantry tunnel
  const askedWay = brief.cards?.entrance; if (askedWay?.from === 'wish' && askedWay.pick !== 'any' && !suitsLook(askedWay.pick, brief.look)) out.leftOut.push(askedWay.pick + ' tunnel: it belongs on a ' + REAL.entrances[askedWay.pick].only.join(' or ') + ' map');
  out.lined = lineSystems(d, brief);
  const E = REAL.entrances[kinds.entrance], halls = (C?.halls ?? []).filter((h) => h.max[0] < 0);
  const tank = halls.find((h) => h.min[1] === 24 && h.max[1] === 36), back = halls.find((h) => h.max[1] === 96 && h.max[0] - h.min[0] === 8 && h.min[1] === 72), rush = halls.find((h) => h.rush);
  if (tank) { tank.dress = E.lining; both(frontName(kinds.entrance, 12), tank.max[0], 30, 1); both(frontName(kinds.entrance, 12), tank.min[0], 30, 3); out.fronts += 2; }
  if (back) { back.dress = E.lining; both(frontName(kinds.entrance, 8), (back.min[0] + back.max[0]) / 2, 72, 0); out.fronts++; }
  if (rush) { rush.dress = E.rush; both(frontName(kinds.entrance, 4), (rush.min[0] + rush.max[0]) / 2, rush.max[1], 2); out.fronts++; }
  // nothing loose stands in a front
  const fronts = d.extra_models.filter((m) => m.real).map(realBox), loose = (m) => m.at && m.under === undefined && fronts.some((b) => m.at[0] > b[0] - 0.8 && m.at[0] < b[1] + 0.8 && m.at[1] > b[2] - 0.8 && m.at[1] < b[3] + 0.8);
  for (const list of ['models', 'props']) d[list] = (d[list] ?? []).filter((m) => !loose(m));

  // ---- the base: west and east are looked at together, because the two teams' buildings differ
  const R = yardRules(d), S = R.S, mirror = (b) => [-b[1], -b[0], b[2], b[3]], flatsE = (d.terrain.flat ?? []).filter((f) => f.min[0] > 0).map((f) => ({ key: f.key, b: [-f.max[0], -f.min[0], f.min[1], f.max[1]] }));
  const pads = [...R.flats.map((f) => ({ key: f.key, b: [f.min[0], f.max[0], f.min[1], f.max[1]] })), ...flatsE], filled = [...R.stand, ...(d.models ?? []).filter((m) => m.at && m.under === undefined && m.at[0] > 0).map((m) => [-m.at[0] - 1.6, -m.at[0] + 1.6, m.at[1] - 1.6, m.at[1] + 1.6])];
  const slab = (m) => /apron|tarmac|bay|paved/.test(m), inEast = (b) => R.inBuilding(b);   // the measured cells hold both teams' buildings, written west
  const plane = (b, top) => b[0] < -(300 - S) + 8 && b[1] > -(324 - S) - 8 && top > Math.max(6, 0.33 * Math.min(...[b[2], b[3]].map((y) => Math.abs(y + 6))) - 3);   // under the supply plane
  const spots = { gate: [-146 - 24, -82], tunnel: [-160, 48], back: [-262, 88], Advanced_Guard_Tower: [-158, -14] };
  const wide = (m, e) => { const p = realBox(m), q = mirror(realBox(e)); return [Math.min(p[0], q[0]), Math.max(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[3], q[3])]; };   // a piece and its turned twin do not cover quite the same ground
  const ok = (m, e) => {
    const b = wide(m, e), g = slab(m.model) ? 0.3 : 1.5, u = under(d, m);
    const v = under(d, e);
    if (Math.max(u.tilt, v.tilt) > 0.12 || Math.max(Math.abs(u.high), Math.abs(v.high)) > 0.3 || b[0] < -(d.extent.x - 34) || plane(b, realSize(m.model).hi[2])) return false;
    if (pads.some((p) => hit(p.b, b, /^tib/.test(p.key) ? 3 : /^spawn/.test(p.key) ? 1 : slab(m.model) ? 0.5 : 2.2)) || filled.some((q) => hit(q, b, g)) || inEast(b)) return false;
    // nothing with legs on a road, and the way in at the tunnel, the gate and the back road stay open
    const pts = []; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) pts.push([b[0] + (b[1] - b[0]) * i / 4, b[2] + (b[3] - b[2]) * j / 4]);
    return slab(m.model) || (!R.roads.some(([path, w]) => pts.some((p) => R.segs(p, path) < w + 1)) && !(b[1] > -176 && b[0] < -146 && b[3] > 20 && b[2] < 40) && (!N.back || pts.every((p) => R.segs(p, N.back) > 7)));
  };
  // 28 Dec: a thing serves its building, so it stands beside it with its back to it. Before, the nearest free spot could be 58 m off, by another building
  const beside = (pad, b) => !pad || Math.hypot(Math.max(0, pad.b[0] - b[1], b[0] - pad.b[1]), Math.max(0, pad.b[2] - b[3], b[2] - pad.b[3])) <= REACH;
  const turns = (dx, dy) => { const first = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; return [first, (first + 1) % 4, (first + 3) % 4, (first + 2) % 4]; };
  const placedFor = new Map(), lanes = keeper(d);   // a tank gets round every building and the harvester has its road, whatever comes next
  const before = [...filled], G = REAL.gates[kinds.gate], gx = -206 + S, gy = -83;
  d.models = d.models.filter((m) => !(m.at && /rock|boulder/i.test(m.model) && Math.abs(Math.abs(m.at[0]) + gx) < 40 && Math.abs(m.at[1] - gy) < 9));   // nobody leaves a boulder in their own gateway
  for (const [model, x, y, yaw] of G.items) {
    const m = putReal(model, gx + x, gy + y, yaw, 0), u = under(d, m), e = twin(model, gx + x, gy + y, yaw, 0), v = under(d, e), b = realBox(m);
    const low = Math.min(u.low, v.low); if (Math.max(u.tilt, v.tilt) > (slab(model) ? 0.12 : /perim/.test(model) ? 1.5 : 0.35) || low < -0.3 || (slab(model) ? before : filled).some((q) => hit(q, b, -0.2)) || !lanes.add([], [m, e])) { out.leftOut.push(model + ' at the gate'); continue; }
    d.extra_models.push(putReal(model, gx + x, gy + y, yaw, low), twin(model, gx + x, gy + y, yaw, low)); if (!slab(model)) filled.push(b); out.gatePieces.push(model);
  }
  for (const [model, where] of yardOf(kinds.base, brief)) {
    const pad = pads.find((p) => p.key.endsWith(where)), c = Array.isArray(where) ? where : pad ? [(pad.b[0] + pad.b[1]) / 2, (pad.b[2] + pad.b[3]) / 2] : spots[where], spotsHere = []; let best = null;
    for (let dx = -58; dx <= 58; dx += 2) for (let dy = -58; dy <= 58; dy += 2) spotsHere.push([Math.hypot(dx, dy), dx, dy]);
    // 28 Dec (the owner: not "single objects just placed about"): the second thing for a building stands by the first, so they are one yard and not five things round it
    const first = placedFor.get(where), size = realSize(model), half = Math.max(size.hi[0] - size.lo[0], size.hi[1] - size.lo[1]) / 2; if (first) for (const q of spotsHere) q[0] = q[0] * 0.2 + Math.max(0, Math.hypot(c[0] + q[1] - first[0], c[1] + q[2] - first[1]) - half);
    spotsHere.sort((p, q) => p[0] - q[0]);
    search: for (const [far, dx, dy] of spotsHere) for (const yaw of turns(dx, dy)) { const m = putReal(model, c[0] + dx, c[1] + dy, yaw, 0), e = twin(model, c[0] + dx, c[1] + dy, yaw, 0); if (beside(pad, wide(m, e)) && ok(m, e) && lanes.add([], [m, e])) { best = { far, b: wide(m, e), x: c[0] + dx, y: c[1] + dy, yaw }; break search; } }
    if (best) { best.far = Math.hypot(best.x - c[0], best.y - c[1]); if (!first) placedFor.set(where, [best.x, best.y]); }
    if (!best) { out.leftOut.push(model + ' by the ' + where); continue; }
    both(model, best.x, best.y, best.yaw); for (const m of d.extra_models.slice(-2)) { m.serves = String(where); if (!inBase(model)) m.asked = true; } filled.push(best.b); out.basePieces.push(model.slice(3) + ' by the ' + String(where).replaceAll('_', ' ') + ' (' + Math.round(best.far) + ' m)');
  }
  // whole structures that belong in a base (structures.json, at: base): each stands or falls as one
  const asked = wished(brief.wish, brief.look).filter((n) => ALL[n].at.includes('base')), own = new Set(yardOf(kinds.base, brief).map(([m]) => m)), pool = fitting('base', brief.look, brief.wish).filter((n) => !asked.includes(n) && ALL[n].by !== 'back' && !layout(n).items.some((q) => own.has(q.model) && !/hazard|lamp|genset/.test(q.model))), from = seed % (pool.length || 1);
  out.groups = []; for (const name of [...asked, ...pool.slice(from), ...pool.slice(0, from)]) {
    if (out.groups.length >= asked.length) break;   // only what the wish names: a scene picked by chance is random stuff in a base
    const L = layout(name), where = ALL[name].by, pad = pads.find((p) => p.key.endsWith(where)), c = pad ? [(pad.b[0] + pad.b[1]) / 2, (pad.b[2] + pad.b[3]) / 2] : spots[where] ?? spots.back;
    // level: beside the middle of its building. The game turns the buildings of Nod round and does not mirror them, so only there both teams are equally far from the same part of it
    let best = null, goes = 0; const near = []; for (let dx = -58; dx <= 58; dx += 3) for (let dy = -58; dy <= 58; dy += 3) near.push([Math.hypot(dx, dy * (ALL[name].level ? 3 : 1)), dx, dy]); near.sort((p, q) => p[0] - q[0]);
    find: for (const [, dx, dy] of near) for (const yaw of turns(dx, dy)) {
      const co = [1, 0, -1, 0][yaw], si = [0, 1, 0, -1][yaw], all = [], fits = L.items.every((q) => { const y = q.y - L.deep / 2, X = c[0] + dx + co * q.x - si * y, Y = c[1] + dy + si * q.x + co * y, turn = yaw + q.deg / 90, m = { ...putReal(q.model, 0, 0, turn, 0), at: [+X.toFixed(3), +Y.toFixed(3)] }, e = { ...putReal(q.model, 0, 0, (8 - turn) % 4, 0), at: [+(-X).toFixed(3), +Y.toFixed(3)] }; all.push(m, e); return ok(m, e); });
      if (!fits || !all.every((m) => m.at[0] > 0 || beside(pad, realBox(m)))) continue; if (++goes > 60) break find; if (lanes.add([], all)) { best = all; break find; }
    }
    if (!best) { if (asked.includes(name)) out.leftOut.push(name + ' (no room in the base)'); continue; }
    for (const m of best) { m.group_of = name; m.serves = where; } d.extra_models.push(...best); for (let i = 0; i < best.length; i += 2) filled.push(wide(best[i], best[i + 1])); out.groups.push(name);
  }
  const taken = d.extra_models.filter((m) => m.real && !slab(m.model)).map(realBox);
  for (const list of ['models', 'props']) d[list] = d[list].filter((m) => !(m.at && m.under === undefined && taken.some((b) => m.at[0] > b[0] - 0.5 && m.at[0] < b[1] + 0.5 && m.at[1] > b[2] - 0.5 && m.at[1] < b[3] + 0.5)));
  return { design: d, report: out };
}
// 28 Dec: nothing in a base without a reason. A store or a machine says which building it serves and stands beside it, or the layout is thrown away
const STORES = /crate|drum|barrel|pallet|toolbox|cone|bottle|co2|o2tank|f-tank|genrtr|tyre|brick|sawhorse|haybail|bench|ladder/i;
export function baseSense(d) {
  const bad = new Set(), pads = basePads(d); if (!pads.length) return [];
  for (const [m, says] of inDoorWays(solids(d), doorWays(d))) bad.add((m.group_of ?? m.fit ?? m.model) + ' at ' + m.at.map(Math.round).join(', ') + ' blocks ' + says);
  for (const m of clutter(d)) bad.add(m.model + ' at ' + m.at.map(Math.round).join(', ') + ' is loose stuff in a base');
  for (const m of lonely(d)) bad.add(m.model + ' at ' + m.at.map(Math.round).join(', ') + ' stands in a base by itself');
  for (const m of strays(d)) bad.add(m.model + ' at ' + m.at.map(Math.round).join(', ') + ' lies about by itself');
  const far = (b, p) => Math.hypot(Math.max(0, p.min[0] - b[1], b[0] - p.max[0]), Math.max(0, p.min[1] - b[3], b[2] - p.max[1]));
  for (const m of [...(d.models ?? []), ...(d.extra_models ?? [])]) {
    if (!m.at || m.under !== undefined || m.landmark || m.scene) continue;
    const real = isReal(m.model), b = real ? realBox(m) : [m.at[0], m.at[0], m.at[1], m.at[1]], name = m.group_of ?? m.fit ?? m.model;
    if (m.serves) { const own = pads.filter((p) => p.key.endsWith(m.serves) && Math.sign(p.min[0]) === Math.sign(m.at[0])); if (own.length && !own.some((p) => far(b, p) <= REACH + 4)) bad.add(name + ' stands too far from the ' + m.serves.replaceAll('_', ' ') + ' it serves'); }   // the two teams' pads differ a little
    else if (!real && !m.pocket && STORES.test(m.model) && pads.some((p) => far(b, p) < 25)) bad.add(name + ' stands in a base and serves no building');
  }
  return [...bad];
}
export { isReal };
