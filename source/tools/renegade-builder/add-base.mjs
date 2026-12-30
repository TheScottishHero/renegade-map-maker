// add-base.mjs (30 Dec 2026, a player: "Edit this map by adding a Multiplayer Tiberium Silo between the GDI Power Plant & Refinery"; the owner: "bases get the same rep pad / silo"):
// puts a base item into BOTH bases of any finished map: a Tiberium silo, a repair pad, base towers, or one of the base yards of presets/structures.json.
// Always both teams or nothing. The places come from base-spots.mjs. Nothing of the old map is moved or changed; the map read is never written.
//   items: [{ kind: 'silo' | 'pad' | 'tower' | 'yard', yard?: 'fuel depot', wish?: { near | between | at + team } }]
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { kids, chain, micros, splice, chunk, u32s, f32s, renew, nameInside, unpacked, padBody, addRepairBay, addRepairZone, PADS } from './widen-base.mjs';
import { readBase, spots, distances, SIZES, SAID, ROLE } from './base-spots.mjs';
import { readStatics } from './lsd-statics-survey.mjs'; import { valueAt } from './lsd-gen.mjs';
import { listMeshes, placeMeshMatrix } from './w3d-move.mjs'; import { renameMesh } from './w3d-stack.mjs';
import { basePiece } from './base-pieces.mjs'; import { realSize } from './real-pieces.mjs'; import { SILO_MID } from './cool-silos.mjs';
import { TEAMS, tubeRoute, tubeMeshes, addSiloRecords, siloDefs, lightObjects, lightFile } from './silos.mjs';
import { addTurrets, KIND } from './turrets.mjs'; import { addRecords } from './tank-gate.mjs';
import { objectNumbers, doubles } from './own-numbers-check.mjs'; import { flies } from './fly-map.mjs';
import { layout, ALL } from '../map-studio/structures.mjs'; import { contents } from '../map-studio/editor-files.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url)), MIXES = here('../game-data/mixes/'), ARCHIVE = here('../game-data/Archive/'), UNDER = here('../map-system/stock/C&C_Under/c&c_under.ldd');
export const NEEDS = ['C&C_Glacier_Flying__Data', 'C&C_Walls_Flying__Data'], MODEL = 'PWBASE';
export const NAMES = { silo: 'Tiberium silo', pad: 'repair pad', tower: 'guard tower' };
const BY = { Refinery: 'refinery', Power_Plant: 'power plant', War_Factory: 'factory', Barracks: 'barracks', Advanced_Guard_Tower: 'defence' };
export const YARDS = Object.fromEntries(Object.entries(ALL).filter(([n, s]) => s.at.includes('base') && n !== 'tiberium silo').map(([n, s]) => [n, { says: s.says, by: BY[s.by] ?? null }]));
export const nameOf = (q) => (q.kind === 'yard' ? q.yard : NAMES[q.kind]);
const low = (e) => e.name.toLowerCase(), LEVEL = /\.lsd$/i, THINGS = /\.ldd$/i, DEFS = /\.ddb$/i;

// ---- numbers nobody has yet: the map may be one of ours, changed before
function freeNumbers(entries, statics) {
  const used = new Set(objectNumbers(entries)), blocks = new Set(); for (const s of statics) { const p = valueAt(s.raw, 0x660055, 7); if (p >= 0) used.add(s.raw.readUInt32LE(p)); }
  for (const e of entries) if (LEVEL.test(e.name) || THINGS.test(e.name)) for (let i = 0; i + 4 <= e.data.length; i++) { const v = e.data.readUInt32LE(i); if (v >= 3e8 && v < 6e8) blocks.add(Math.floor(v / 1e4)); }
  let node = 1905001, m = 40000, plain = Math.max(1, ...[...used].filter((v) => v < 1e6)); return { node: (n = 1) => { for (;;) { let ok = true; for (let i = 0; i < n; i++) if (used.has(node + i)) { node += i + 1; ok = false; break; } if (ok) break; } const v = node; for (let i = 0; i < n; i++) used.add(v + i); node += n; return v; }, block: () => { while (blocks.has(m)) m++; if (m > 59999) throw Error('this map has no free numbers left'); return m++ * 1e4; }, plain: () => { plain++; while (used.has(plain)) plain++; used.add(plain); return plain; }, used };
}
// a static record of the game with another name, place and numbers
function record(raw, name, tm, id, numbers) {
  const { data } = renew(raw, numbers); const at = valueAt(data, 0x660055, 7); if (at >= 0) data.writeUInt32LE(id, at); // number 0 in the tables of what is seen from where: always drawn. So the tables of the map stay as they are, and nothing old changes
  for (const [i, v] of [[0, 0], [1, 0xffffffff]]) { const p = valueAt(data, 0xdc2f95, i); if (p < 0) throw Error('a record without visibility numbers'); data.writeUInt32LE(v, p); }
  const find = (s, e, t) => { for (const c of kids(data, s, e)) { if (c.t === 0x555040) return [...t, c]; if (c.c) { const r = find(c.ds, c.de, [...t, c]); if (r) return r; } } return null; }, trail = find(0, data.length, []), leaf = trail.at(-1);
  const body = Buffer.concat(micros(data, leaf).map((m) => { const v = m.id === 1 ? Buffer.from(name + '\0', 'latin1') : m.id === 2 && tm ? f32s(tm) : data.subarray(m.o, m.o + m.n); return Buffer.concat([Buffer.from([m.id, v.length]), v]); }));
  return Buffer.concat([splice(data, trail, leaf.ds, leaf.de, body), chunk(0x770102, chunk(0x200, u32s([0])), 1)]);
}
const about = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]].map((r) => r.map((v) => (Math.abs(v) < 1e-9 ? 0 : v))); };
const whole = (R, p) => [...R[0], p[0], ...R[1], p[1], ...R[2], p[2]];

// ---- what to put where, for both teams. Throws with the reason in plain words when one of the bases has no room
export function sizeOfYard(name) { const { wide, deep } = layout(name); return { half: [wide / 2 + 0.2, deep / 2 + 0.2], flat: 0.6, room: 5, wall: 1.2, gap: 3.4, far: 45 }; }
const missing = (map, wish) => [wish?.near, ...(wish?.between ?? [])].filter(Boolean).flatMap((r) => ['GDI', 'Nod'].filter((t) => !map.bases[t].buildings[r]).map((t) => SAID[t][r]));
export function plan(map, items) {
  for (const t of ['GDI', 'Nod']) if (!Object.keys(map.bases[t].buildings).length) throw Error('no base of ' + t + ' was found in this map');
  const taken = { GDI: [], Nod: [] }, out = [];
  for (const q of items) {
    const n = q.kind === 'tower' ? q.count ?? 1 : 1, size = q.kind === 'yard' ? sizeOfYard(q.yard) : SIZES[q.kind], name = nameOf(q); let wish = { ...(q.wish ?? {}) }; const gone = missing(map, wish); if (gone.length) throw Error('this map does not have ' + [...new Set(gone)].join(' and '));
    if (q.kind === 'pad') for (const t of ['GDI', 'Nod']) if (map.bases[t].has.has('pad')) throw Error('the bases of this map have a repair pad already');
    if (q.kind === 'silo' && !['GDI', 'Nod'].every((t) => map.bases[t].buildings.refinery)) throw Error('a silo belongs to a refinery, and not both bases of this map have one');
    if (q.kind === 'yard' && !Object.keys(wish).length && YARDS[q.yard].by && ['GDI', 'Nod'].every((t) => map.bases[t].buildings[YARDS[q.yard].by])) wish = { near: YARDS[q.yard].by };
    // a place on the map: it is in the base it lies closest to, and the other team gets the place that is as far from its own buildings
    let order = ['GDI', 'Nod'], first = null; if (wish.at) { const far = (t) => Math.min(...Object.values(distances(map, t, wish.at))); if (far('Nod') < far('GDI')) order = ['Nod', 'GDI']; if (far(order[0]) > size.far + 25) throw Error('that place is ' + Math.round(far(order[0])) + ' m from the nearest base building: a ' + name + ' belongs in a base'); }
    for (const team of order) {
      const w = first ? { ...(wish.at ? {} : { ...wish, usual: true }), like: distances(map, team === 'GDI' ? 'Nod' : 'GDI', first.at) } : wish, one = (like) => spots(map, team, q.kind, like, { size, most: n, taken: taken[team] }); let r = one(w);
      if (r.spots.length < n) { const top = Object.entries(r.why).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k); throw Error('there is no room for a ' + name + ' in the ' + team + ' base' + (top.length ? ': ' + top.join('; ') : '') + '. Both teams get the same, or nobody does'); }
      for (const s of r.spots) { taken[team].push(s); out.push({ ...s, item: q, name }); } if (n === 1 && !first) first = r.spots[0];
    }
  }
  return out;
}
// the words for a place: how far from which buildings
export const placeSaid = (s) => { const l = Object.entries(s.from).sort((a, b) => a[1] - b[1]).slice(0, 2); return l.map(([r, d]) => Math.round(d) + ' m from ' + SAID[s.team][r]).join(' and '); };
function frontTo(map, s) { let best = [1e9, 0]; for (const w of map.ways) for (const p of w) { const d = Math.hypot(p[0] - s.at[0], p[1] - s.at[1]); if (d < best[0]) best = [d, Math.atan2(p[1] - s.at[1], p[0] - s.at[0])]; } return best[1]; }
const nearest = (yaw, want, step = Math.PI / 2) => yaw + Math.round((want - yaw) / step) * step;

// ---- pictures the new parts wear: out of the game's own files nothing travels; ours, and those only another map has, go into the map
export function pictures(data, entries) {
  const have = new Set(entries.map((e) => low(e).replace(/\.(dds|tga)$/, ''))), names = [...new Set((data.toString('latin1').match(/[\w^+\\ .-]+\.(?:tga|dds)/gi) ?? []).map((n) => n.toLowerCase().replace(/\.(tga|dds)$/, '')))], out = [], lost = [];
  const kept = (n) => ['always', 'Always2', 'always3'].some((d) => ['.dds', '.tga'].some((x) => existsSync(ARCHIVE + d + '/' + n.replace(/\\/g, '_') + x)));
  for (const n of names) { if (have.has(n) || kept(n)) continue; let found = null;
    for (const d of ['../../../data/textures-pack', '../../../textures'].map(here)) if (!found && existsSync(d)) { const f = readdirSync(d).find((q) => q.toLowerCase().replace(/\.(dds|tga)$/, '') === n && /\.(dds|tga)$/i.test(q)); if (f) found = { name: f.toLowerCase(), data: readFileSync(path.join(d, f)) }; }
    if (!found) for (const d of readdirSync(MIXES)) { const f = readdirSync(path.join(MIXES, d)).find((q) => q.toLowerCase().replace(/\\/g, '_') === n.replace(/\\/g, '_') + '.dds'); if (f) { found = { name: n + '.dds', data: readFileSync(path.join(MIXES, d, f)) }; break; } }
    if (found) out.push(found); else lost.push(n); }
  return { files: out, lost };
}

// ---- the work
export function addBase(source, name, items) {
  const get = (re) => source.find((e) => re.test(e.name)), level = get(LEVEL); if (!level || !get(THINGS)) throw Error('this file has no level in it');
  const map = readBase(source), places = plan(map, items), old = level.name.replace(LEVEL, ''), before = readStatics(Buffer.from(level.data)), no = freeNumbers(source, before);
  const G = unpacked(path.join(MIXES, NEEDS[0])), g = (n) => G.find((e) => low(e) === n.toLowerCase()).data, WF = readStatics(unpacked(path.join(MIXES, NEEDS[1])).find((e) => LEVEL.test(e.name)).data).find((s) => s.name === 'WALLFLY_RAMP.MGREF^RAMP').raw;
  let k = 0, model = MODEL; while (source.some((e) => low(e) === model.toLowerCase() + '.w3d')) model = MODEL + ++k;
  let ldd = Buffer.from(get(THINGS).data); const meshes = [], recs = [], files = [], defs = [], log = { places: [], tubes: {}, model, statics: 0, objects: 0 };
  const add = (mesh, n) => { const own = renameMesh(mesh, n), h = kids(own, 8).find((q) => q.t === 0x1f); own.fill(0, h.ds + 24, h.ds + 40); own.write(model, h.ds + 24, 'latin1'); meshes.push(own); recs.push(record(WF, model + '.' + n.slice(0, 15), null, no.plain(), no.block())); log.statics++; };
  const piece = (data, pre, R, at) => listMeshes(data).forEach((m, i) => { const own = Buffer.from(data.subarray(m.ds - 8, m.de)); placeMeshMatrix(own, 8, own.length, R, at); add(own, pre + String(i).padStart(2, '0')); });
  const file = (f) => { if (![...source, ...files].some((e) => low(e) === f.name.toLowerCase())) files.push(f); };
  const silos = [], towers = [];
  places.forEach((s, i) => {
    const said = { team: s.team, what: s.name, at: s.at, says: placeSaid(s) };
    if (s.kind === 'silo') {
      const T = TEAMS[s.team], yaw = nearest(s.yaw, frontTo(map, s)), R = about(yaw), z = Math.min(s.low + 0.28, s.high + 0.02), n = before.filter((q) => q.name.startsWith(T.prefix + '_AG_')).length + silos.filter((q) => q.team === s.team).length;
      // the box of the drawing has its middle a little off its own zero
      const { lo, hi } = realSize(s.team === 'GDI' ? 'rl-tibsilo' : 'rl-tibsilonod'), m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], at = [s.at[0] - R[0][0] * m[0] - R[0][1] * m[1], s.at[1] - R[1][0] * m[0] - R[1][1] * m[1], z];
      piece(basePiece(s.team === 'GDI' ? 'rl-tibsilo' : 'rl-tibsilonod', 'X'), T.prefix + '^' + n, R, at);
      const [mx, my] = SILO_MID, top = [at[0] + R[0][0] * mx + R[0][1] * my, at[1] + R[1][0] * mx + R[1][1] * my, z + 4], route = tubeRoute(top, z, map.bases[s.team].buildings.refinery.tris); if (route) piece(tubeMeshes(top, route, 'rl-silotube' + i), T.prefix + '^T' + n, about(0), [0, 0, 0]);
      const t = whole(R, at), node = no.node(); silos.push({ team: s.team, transform: t, node, at, numbers: no.block() }); recs.push(record(lightObjects([{ team: s.team, transform: t }])[0].raw, T.prefix + '_AG_1', t, no.plain(), no.block())); log.statics++; log.objects++;
      file(lightFile(s.team)); defs.push(...siloDefs([s.team])); said.tubes = route ? +route.far.toFixed(1) : null;
    } else if (s.kind === 'pad') {
      const key = s.team === 'GDI' ? 'GDI' : 'NOD', P = PADS[key], node = no.node(2), pad = { ...P, at: s.at, z: s.high - 0.02, R: about(s.yaw), node, numbers: no.block() }, body = padBody(g('glaciert2.w3d'), pad, model); add(body.data, P.body);
      const lamps = readStatics(g('C&C_Glacier_Flying.lsd')).find((q) => q.name.toUpperCase() === P.lamps); recs.push(record(lamps.raw, P.lamps, whole(pad.R, [...s.at, pad.z + 0.12]), no.plain(), no.block())); log.statics++;
      ldd = addRepairZone(addRepairBay(ldd, g('C&C_Glacier_Flying.ldd'), pad, 0), g('C&C_Glacier_Flying.ldd'), pad, 0); log.objects += 2; for (const f of P.files) file({ name: f, data: g(f) }); defs.push('pad');
    } else if (s.kind === 'tower') towers.push({ team: s.team === 'GDI' ? 'GDI' : 'NOD', pos: [...s.at, s.low] });
    else {
      const L = layout(s.item.yard), yaw = nearest(s.yaw, frontTo(map, s) + Math.PI / 2, L.wide === L.deep ? Math.PI / 2 : Math.PI), R = about(yaw);
      L.items.forEach((q, j) => { const a = yaw + q.deg * Math.PI / 180, Q = about(a), { lo, hi } = realSize(q.model), m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], x = q.x, y = q.y - L.deep / 2, c = [s.at[0] + R[0][0] * x + R[0][1] * y, s.at[1] + R[1][0] * x + R[1][1] * y], h = s.floorAt?.(c) ?? s.low; piece(basePiece(q.model, 'X'), 'Y' + s.team[0] + i + '-' + j + '-', Q, [c[0] - Q[0][0] * m[0] - Q[0][1] * m[1], c[1] - Q[1][0] * m[0] - Q[1][1] * m[1], h - Math.max(0, lo[2]) - 0.01]); });
    }
    log.places.push(said);
  });
  if (silos.length) ldd = addSiloRecords(ldd, readFileSync(UNDER), silos);
  if (towers.length) { const first = {}; for (const t of ['GDI', 'NOD']) { const n = towers.filter((q) => q.team === t).length; if (n) first[t] = { node: no.node(n), ptr: no.block() }; } const r = addTurrets(ldd, towers, () => {}, first); ldd = r.data; log.objects += towers.length; for (const t of ['GDI', 'NOD']) for (const f of KIND[t].model_files) { const d = G.find((e) => low(e) === f); if (d && towers.some((q) => q.team === t)) file({ name: f, data: d.data }); } }
  // what the game must know about them. A map without a list of its own gets the one the repair pads of the game came with
  let ddb = get(DEFS)?.data; if (defs.length) {
    const wanted = defs.filter(Buffer.isBuffer), list = (b) => { const r = kids(b).find((q) => q.t === 0x101), l = kids(b, r.ds, r.de).find((q) => q.t === 0x101); return kids(b, l.ds, l.de); }, id = (b, q) => { const p = valueAt(b.subarray(q.p, q.de), 0x100, 1); return p < 0 ? null : b.readUInt32LE(q.p + p); };
    const theirs = g('C&C_Glacier_Flying.ddb'); if (!ddb) ddb = theirs; const have = new Set(list(ddb).map((q) => id(ddb, q))), extra = [];
    if (defs.includes('pad')) wanted.push(...list(theirs).map((q) => theirs.subarray(q.p, q.de))); for (const w of wanted) { const n = id(w, kids(w)[0]); if (!have.has(n)) { have.add(n); extra.push(w); } } ddb = addRecords(ddb, extra);
  }
  if (meshes.length) files.push({ name: model.toLowerCase() + '.w3d', data: Buffer.concat(meshes) });
  let lsd = Buffer.from(level.data);
  { const up = chain(lsd, [0x20001, 0x6090609, 0x770100]); lsd = splice(lsd, up, up.at(-1).de, up.at(-1).de, Buffer.concat(recs)); } ldd = nameInside(ldd, name);
  const own = (f) => (f.toLowerCase().startsWith(old.toLowerCase() + '.') && !/\.w3d$/i.test(f) ? name + f.slice(old.length) : f), out = source.filter((e) => !DEFS.test(e.name)).map((e) => ({ name: own(e.name), data: LEVEL.test(e.name) ? lsd : THINGS.test(e.name) ? ldd : e.data }));
  if (ddb) out.push({ name: name + '.ddb', data: ddb }); out.push(...files); const p = pictures(Buffer.concat(files.filter((f) => /\.w3d$/i.test(f.name)).map((f) => f.data)), out); out.push(...p.files); log.lost = p.lost; log.flies = flies(ldd);
  return { files: out, log, places };
}

const tables = (l) => { const b = Buffer.from(l.find((e) => LEVEL.test(e.name)).data), k = kids(b, ...(([q]) => [q.ds, q.de])(chain(b, [0x20000, 0x4433220]).slice(-1))).find((q) => q.t === 0x4700); return k ? b.toString('latin1', k.p, k.de) : ''; };
// ---- measured on the finished files, not on what the maker says it did
export function addChecks(before, after, log, places) {
  const bad = [], ok = (v, why) => { if (!v) bad.push(why); }, get = (l, re) => Buffer.from(l.find((e) => re.test(e.name)).data), A = readStatics(get(before, LEVEL)), B = readStatics(get(after, LEVEL));
  ok(B.length === A.length + log.statics, 'not every new part is in the level'); ok(A.every((s, i) => s.name === B[i]?.name && s.t.every((v, k) => v === B[i].t[k])), 'something of the old map moved');
  const models = new Set(after.filter((e) => /\.w3d$/i.test(e.name)).map((e) => low(e).slice(0, -4))); ok(B.slice(A.length).every((s) => models.has(s.name.split('.')[0].toLowerCase())), 'a new part has no model');
  const a = contents({ entries: before }), b = contents({ entries: after }), n = (k, t) => places.filter((s) => s.kind === k && (!t || s.team === t)).length, plus = (key, d) => ok(b[key].length === a[key].length + d, 'the number of ' + key + ' is not right: ' + a[key].length + ' before, ' + b[key].length + ' after');
  plus('buildings', n('silo') + n('pad')); plus('zones', n('pad')); plus('objects', n('tower')); plus('spawners', 0); plus('paths', 0); for (const k of ['silo', 'pad', 'tower', 'yard']) ok(n(k, 'GDI') === n(k, 'Nod'), 'the teams do not have the same: ' + k);
  ok(tables(after) === tables(before), 'the tables of what is seen changed'); ok(!doubles(after).length, 'two objects share a number'); ok(!log.lost.length, 'a picture is missing: ' + log.lost.join(', ')); const names = after.map(low); ok(new Set(names).size === names.length, 'two files have one name');
  ok(before.filter((e) => /\.(w3d|dds|tga|wav|mp3)$/i.test(e.name)).every((e) => { const f = after.find((q) => q.name === e.name); return f && Buffer.from(f.data).equals(Buffer.from(e.data)); }), 'a file of the old map changed or is gone');
  // no way of a vehicle and nobody who appears inside one of the new things
  const inside = (s, p, r) => { const c = Math.cos(s.yaw), q = Math.sin(s.yaw), x = p[0] - s.at[0], y = p[1] - s.at[1]; return Math.abs(p[2] - s.low) < 4 && Math.abs(x * c + y * q) < s.half[0] + r && Math.abs(-x * q + y * c) < s.half[1] + r; }, xyz = (t) => (t?.length === 48 ? [t.readFloatLE(12), t.readFloatLE(28), t.readFloatLE(44)] : null);
  for (const s of places) { ok(!b.paths.some((w) => w.points.some((p) => inside(s, p.at, s.kind === 'pad' ? 0 : 2.5))), 'the ' + s.name + ' of ' + s.team + ' stands on the way of a vehicle'); ok(!b.spawners.some((w) => [w.tm, ...w.points].map(xyz).some((p) => p && inside(s, p, 0.8))), 'the ' + s.name + ' of ' + s.team + ' stands where something appears'); }
  return bad;
}
