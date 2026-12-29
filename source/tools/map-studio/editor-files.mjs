// editor-files.mjs (29 Dec 2026, the owner: "how to get the .lvl files to open in level editor", "the breakdown of all the things the lvl file needs, in the folder with the mix"):
// a finished .mix back into a project of the game's Level Editor. A .mix holds what the game needs; the editor wants the .lvl, which the game never sees.
// Formats: EA's own source of the editor (github.com/electronicarts/CnC_Renegade, Code/Tools/LevelEdit: Node, TerrainNode, TileNode, ObjectNode, BuildingNode, SpawnerNode, PresetMgr).
//   node map.mjs editor <map or file.mix>      -> <folder of the .mix>/level-editor/<map>/ and level-editor/READ-ME.txt
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { readMix } from '../renegade-builder/mix-lib.mjs';
import { decodeDDS } from '../renegade-builder/dds-to-png.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), DB = path.join(ROOT, 'data/tools/game-data/Archive/always-dbs'), ALWAYS = path.join(ROOT, 'data/tools/game-data/Archive/always');

// ---- the file format: chunks (u32 type, u32 size, top bit: has chunks inside) and micro chunks (u8 id, u8 size)
export const kids = (b) => { const o = []; let p = 0; while (p + 8 <= b.length) { const r = b.readUInt32LE(p + 4), n = r & 0x7fffffff; if (p + 8 + n > b.length) break; o.push({ t: b.readUInt32LE(p), c: r >= 0x80000000, d: b.subarray(p + 8, p + 8 + n) }); p += 8 + n; } return o; };
export const micro = (b) => { const o = []; let p = 0; while (p + 2 <= b.length) { const n = b[p + 1]; o.push([b[p], b.subarray(p + 2, p + 2 + n)]); p += 2 + n; } return o; };
const find = (b, t) => { for (const k of kids(b)) { if (k.t === t) return k.d; if (k.c) { const r = find(k.d, t); if (r) return r; } } return null; };
const all = (b, t, out = []) => { for (const k of kids(b)) { if (k.t === t) out.push(k.d); else if (k.c) all(k.d, t, out); } return out; };
const one = (m, id) => m?.find((e) => e[0] === id)?.[1], num = (d) => (d?.length === 4 ? d.readUInt32LE(0) : undefined), text = (d) => (d ? d.toString('latin1').replace(/\0.*$/s, '') : ''), place = (d) => [3, 7, 11].map((i) => d.readFloatLE(i * 4));
const raw = (t, d, c = false) => { const h = Buffer.alloc(8); h.writeUInt32LE(t >>> 0, 0); h.writeUInt32LE(((d.length & 0x7fffffff) | (c ? 0x80000000 : 0)) >>> 0, 4); return Buffer.concat([h, d]); };
const box = (t, ...k) => raw(t, Buffer.concat(k), true), m = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]), u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0, 0); return b; }, str = (s) => Buffer.concat([Buffer.from(s.slice(0, 250), 'latin1'), Buffer.from([0])]), flag = (v) => Buffer.from([v ? 1 : 0]), fl = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
const at = (x, y, z) => fl(1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z);

// ---- what stands in the map
export function contents(mix) {
  const get = (x) => { const e = mix.entries.find((q) => q.name.toLowerCase().endsWith(x)); if (!e) throw new Error('this file has no ' + x + ' in it, so it is not a map'); return Buffer.from(e.data); };
  const lsd = get('.lsd'), ldd = get('.ldd'), top = kids(kids(ldd)[1].d), part = (t) => top.find((k) => k.t === t)?.d, state = kids(part(0x40000));
  const own = mix.entries.filter((e) => /\.w3d$/i.test(e.name)).map((e) => e.name.slice(0, -4).toLowerCase());
  const tiles = [], ground = {}, shells = new Map(), unknown = [];
  for (const r of all(lsd, 0x770101)) { const x = r.subarray(8), v = find(x, 0x660055), w = find(x, 0x555040); if (!v || !w) continue; const p = micro(v), q = micro(w), name = text(one(q, 1)), def = num(one(p, 6)); if (def) { tiles.push({ def, id: num(one(p, 7)), tm: one(q, 2), name }); continue; }
    // a piece without a preset: one part of a model ("RL-LAMP.POST"), or a whole one. All parts of one model that share a place are one thing in the editor
    const tm = one(q, 2), key = (name.includes('.') ? name.split('.')[0].toLowerCase() : name.toLowerCase()); if (name.includes('.')) ground[key] = (ground[key] ?? 0) + 1;
    const where = key + '|' + (name.includes('.') ? [...Array(12).keys()].map((i) => tm.readFloatLE(i * 4).toFixed(2)).join() : shells.size); shells.has(where) ? shells.get(where).parts++ : shells.set(where, { model: key, tm, parts: 1, whole: !name.includes('.') }); }
  // the ground is every model that stands at 0,0,0 unturned with most of the pieces; the rest are houses, rooms and things put on it
  const zero = (x) => [...Array(12).keys()].every((i) => Math.abs(x.readFloatLE(i * 4) - (i % 5 ? 0 : 1)) < 0.001), loose = [...shells.values()], terrain = loose.filter((x) => !x.whole && zero(x.tm) && x.parts > 20).sort((a, b) => b.parts - a.parts).map((x) => x.model), rest = loose.filter((x) => !terrain.includes(x.model));
  // where the things that can move stand: their body is saved apart from them, under its own number
  const bodies = new Map(); for (const r of all(part(0x20050) ?? Buffer.alloc(0), 0x890101)) { const v = find(r, 0x660055), w = find(r, 0x555040); if (v && w) bodies.set(num(one(micro(v), 0)), one(micro(w), 2)); }
  const scripts = new Map(); for (const k of state.filter((q) => q.t === 0x36a82eab)) for (const s of all(k.d, 0x07ceeb2f)) { const v = micro(s); if (num(one(v, 4))) scripts.set(num(one(v, 4)), { name: text(one(v, 1)), params: text(one(v, 2)) }); }
  const buildings = [], objects = [], zones = []; const list = state.find((k) => k.t === 0x36a82ea6);
  for (const x of list ? kids(kids(list.d)[0].d) : []) {
    const base = find(x.d, 0x364ca02f); if (!base) continue; const v = micro(base), it = { def: num(one(v, 2)), id: num(one(v, 3)), scripts: [] };
    const watch = find(x.d, 0x255f4723); if (watch) for (const [i, d] of micro(watch)) if (i === 2 && scripts.has(num(d))) it.scripts.push(scripts.get(num(d)));
    const b = find(x.d, 0x0c56bd31), z = find(x.d, 0x3703bcbf), p = find(x.d, 0x4247a3a7), body = find(x.d, 0x364c9f2a);
    if (b) { const c = one(micro(b), 1); it.tm = at(...[0, 4, 8].map((o) => c.readFloatLE(o))); for (const e of all(x.d, 0x219044)) for (const [i, d] of micro(e)) if (d.length === 48 && (i === 1 || i === 6)) it.child = d; buildings.push(it); }
    else if (z) { const d = one(micro(z), 1), f = (i) => d.readFloatLE(i * 4); it.tm = fl(f(0), f(1), f(2), f(9), f(3), f(4), f(5), f(10), f(6), f(7), f(8), f(11)); it.size = d.subarray(48, 60); zones.push(it); }
    else { it.tm = p ? one(micro(p), 1) : body ? bodies.get(num(one(micro(body), 10))) : null; if (it.tm) objects.push(it); else unknown.push('object ' + it.id); }
  }
  const spawners = all(ldd, 0x3c7f88ce).map((s) => { const v = micro(s); return { id: num(one(v, 1)), tm: one(v, 2), def: num(one(v, 3)), points: v.filter((e) => e[0] === 7).map((e) => e[1]) }; });
  // the ways of the harvesters, and the sounds: the editor has them as things you can move
  const dots = new Map(all(lsd, 0x04290112).map((d) => { const v = micro(d); return [num(one(v, 1)), { id: num(one(v, 4)), at: [0, 4, 8].map((o) => one(v, 3).readFloatLE(o)) }]; })), paths = all(lsd, 0x04290219).map((d) => { const v = micro(d); return { id: num(one(v, 3)), flags: num(one(v, 2)), points: v.filter((e) => e[0] === 4).map((e) => dots.get(num(e[1]))).filter(Boolean) }; }).filter((p) => p.points.length > 1);
  const sounds = [], hear = (b, deep = 0) => { for (const k of kids(b)) { if (k.t === 0x100) { const v = micro(k.d), tm = one(v, 10), w = text(one(v, 15)).toLowerCase(); if (tm?.length === 48 && /\.(wav|mp3)$/.test(w)) { sounds.push({ tm, wav: w }); continue; } } if (deep < 7 && k.d.length > 60) hear(k.d, deep + 1); } }; const audio = kids(lsd).find((k) => k.t === 0x30005); if (audio) hear(audio.d);
  const copy = [0x40126, 0x40800, 0x40147].map((t) => kids(lsd).find((k) => k.t === t)).filter(Boolean);
  return { tiles, terrain, ground, rest, own, buildings, objects, zones, spawners, paths, sounds, unknown, copy };
}
// the names of the game's presets, by number
export function presetNames(file = path.join(DB, 'objects.ddb'), more) {
  const defs = new Map(), tileOf = new Map(), physOf = new Map(), landOf = new Map(), soundOf = new Map(), nameOf = (d) => text(d).split('\\').pop().replace(/\.w3d$/i, '').toLowerCase(); if (!fs.existsSync(file)) return { defs, tileOf, physOf, landOf, soundOf };
  const base = (b) => { for (const v of all(b, 0x100)) { const q = micro(v); if (one(q, 1)?.length === 4 && one(q, 3)) return { id: num(one(q, 1)), name: text(one(q, 3)) }; } return null; };
  for (const t of [fs.readFileSync(file), more].filter(Boolean).flatMap((b) => kids(b)).filter((k) => k.t === 0x101)) for (const l of kids(t.d).filter((k) => k.t === 0x101)) for (const x of kids(l.d)) { const b = base(x.d); if (!b) continue; defs.set(b.id, { name: b.name, type: x.t }); if (x.t === 0x50001) { const v = kids(kids(x.d)[1].d).find((k) => k.t === 0x100), p = v && num(one(micro(v.d), 2)); if (p && !tileOf.has(p)) tileOf.set(p, b.id); } if (x.t === 0x50000) { const v = kids(kids(x.d)[1].d).find((k) => k.t === 0x100), f = v && one(micro(v.d), 2); if (f && !landOf.has(nameOf(f))) landOf.set(nameOf(f), b.id); } if (x.t === 0x30000) { const w = (x.d.toString('latin1').match(/[\w .\\-]+\.(wav|mp3)/i)?.[0] ?? '').split('\\').pop().toLowerCase(); if (w) soundOf.set(w, [...(soundOf.get(w) ?? []), b.id]); } const f = x.t === 0x20508 && find(x.d, 0x055ffe08); if (f) { const n = nameOf(one(micro(f), 1)); if (!physOf.has(n)) physOf.set(n, b.id); } }
  return { defs, tileOf, physOf, landOf, soundOf };
}

// ---- the .lvl
export const TERRAIN_ID = 1000000001;
// a ladder has no body, so the editor stops halfway when it is saved like a turret (29 Dec, seen in the real editor); every road of a harvester is of one kind
const LADDER = 0x40125, WAY = 204800002;
// the presets this map needs and the game does not have: its ground, and every model the map maker drew or put there without a preset
export function ownPresets(c, names, title) {
  const mine = new Set(c.own), list = [], by = new Map(); let id = Math.max(TERRAIN_ID - 1, ...[...names.defs.keys()].filter((k) => k >= TERRAIN_ID && k < TERRAIN_ID + 1e6)) + 1; const add = (p) => { list.push(p); return p.id; }, here = (n) => `Levels\\${title}\\${n}.w3d`;
  c.terrain.forEach((n, i) => by.set(n, { land: true, id: add({ kind: 'land', id: id++, name: title + ' - terrain' + (i ? ' ' + (i + 1) : ''), model: mine.has(n) ? here(n) : 'always\\' + n + '.w3d' }) }));
  for (const x of c.rest) { if (by.has(x.model)) continue; const own = mine.has(x.model);
    if (!own && names.landOf.has(x.model)) { by.set(x.model, { land: true, id: names.landOf.get(x.model) }); continue; }
    if (!own && !x.whole) { by.set(x.model, { land: true, id: add({ kind: 'land', id: id++, name: x.model, model: 'always\\' + x.model + '.w3d' }) }); continue; }
    let phys = own ? null : names.physOf.get(x.model); if (phys && names.tileOf.has(phys)) { by.set(x.model, { id: names.tileOf.get(phys) }); continue; }
    if (!phys) phys = add({ kind: 'body', id: id++, model: own ? here(x.model) : 'always\\' + x.model + '.w3d' }); by.set(x.model, { id: add({ kind: 'tile', id: id++, name: x.model, phys }) }); }
  return { list, by };
}
// The ground of the game's own maps carries markers: "here goes this room". The game takes no notice, the editor puts a room at every one. The .lvl names all rooms itself,
// so there were two of each, and in a changed Hourglass the second one stood at the old place, 12 m beside its walls (29 Dec, a player's picture). The editor's copy of the ground has none
export const unmarked = (b) => Buffer.concat(kids(b).map((k) => raw(k.t, k.t === 0x700 && k.c ? Buffer.concat(kids(k.d).filter((q) => q.t !== 0x706).map((q) => raw(q.t, q.d, q.c))) : k.d, k.c)));
export const markers = (b) => kids(b).filter((k) => k.t === 0x700).flatMap((h) => kids(h.d).filter((k) => k.t === 0x706).flatMap((p) => kids(p.d).filter((k) => k.t === 0x704)));
// a room of the game brings its own lights and doors along: those are named in its model, and must not be there twice
const attached = (b) => { const o = []; for (const h of kids(b).filter((k) => k.t === 0x700)) for (const p of kids(h.d).filter((k) => k.t === 0x706)) for (const q of kids(p.d).filter((k) => k.t === 0x704)) o.push(text(q.d.subarray(4)).split('~')[0].toLowerCase()); return o; };
export function levelFile(c, names, title, own = ownPresets(c, names, title), modelOf = () => null) {
  const { tileOf } = names, defs = new Map([...names.defs, ...own.list.filter((p) => p.name).map((p) => [p.id, { name: p.name }])]);
  let ptr = 0x0a000000; const used = new Set(), left = []; let free = 1400000001;
  const idOf = (id) => { let n = id; while (!n || used.has(n)) n = free++; used.add(n); return n; };
  // a node: what every thing in the editor has (name, number, place, preset)
  const common = (it, preset, name) => { const p = (ptr += 64); it.ptr = p; const id = idOf(it.id); return [raw(0x101, Buffer.from([0])), raw(0x100, Buffer.concat([m(1, str(name + '.' + id)), m(2, flag(0)), m(4, u32(id)), m(5, flag(0)), m(7, it.tm), m(3, u32(preset)), m(0xb, u32(0xffffffff)), m(0xc, flag(1)), m(0xe, flag(0)), m(0xd, u32(0)), m(6, u32(p))]))]; };
  const wrap = (type, it, ...parts) => box(type, raw(0x100100, u32(it.ptr)), box(0x100101, ...parts));
  const scripts = (it) => (it.scripts ?? []).map((s) => box(0x10271104, raw(0x10271120, m(1, str(s.name))), raw(0x10271121, str(s.params)))), object = (it, name) => [box(0x10271103, ...common(it, it.def, name)), ...scripts(it)];
  const nodes = [], count = { ground: 1, tiles: 0, buildings: 0, spawners: 0, objects: 0, zones: 0, ladders: 0, paths: 0, sounds: 0 }, known = (it, what) => { const d = defs.get(it.def); if (!d) left.push(what + ' ' + it.id); return d; };
  const land = (it, preset, name) => nodes.push(wrap(0x5000a, it, box(0x10251131, ...common(it, preset, name)), raw(0x10251133, Buffer.alloc(0), true), raw(0x10251130, m(4, it.tm))));
  const tile = (it, preset) => { const b = box(0x05050254, ...common(it, preset, defs.get(preset).name)); nodes.push(wrap(0x5000b, it, b, raw(0x05050253, Buffer.concat([m(1, u32(it.id ?? 0)), m(2, u32(0xffffffff))])))); };
  for (const n of c.terrain) land({ tm: at(0, 0, 0), id: free++ }, own.by.get(n).id, defs.get(own.by.get(n).id).name);
  count.ground = c.terrain.length; count.rooms = 0; count.scenery = 0; const brought = [];
  for (const x of c.rest) { const p = own.by.get(x.model); if (!p.land) { tile({ tm: x.tm }, p.id); count.scenery++; continue; } land({ tm: x.tm }, p.id, defs.get(p.id).name); count.rooms++; const b = modelOf(x.model); if (b) for (const n of attached(b)) brought.push({ n, at: place(x.tm) }); }
  // each attached part takes away the nearest one of its kind
  const tiles = [...c.tiles]; for (const a of brought) { let best = -1, near = 80; tiles.forEach((t, i) => { const q = defs.get(tileOf.get(t.def))?.name.toLowerCase(); if (q !== a.n && t.name.toLowerCase() !== a.n) return; const d = Math.hypot(...place(t.tm).map((v, k) => v - a.at[k])); if (d < near) { near = d; best = i; } }); if (best >= 0) tiles.splice(best, 1); }
  for (const t of tiles) { const preset = tileOf.get(t.def); if (!preset) { left.push('tile ' + t.name); continue; } tile(t, preset); count.tiles++; }
  for (const o of c.objects) { const d = known(o, 'object'); if (!d) continue; if (d.type === LADDER) { nodes.push(wrap(0x50011, o, ...common(o, o.def, d.name))); count.ladders++; continue; } const parts = object(o, d.name); nodes.push(wrap(0x5000c, o, ...parts)); count.objects++; }
  for (const z of c.zones) { const d = known(z, 'zone'); if (!d) continue; const b = box(0x11110256, ...object(z, d.name)); nodes.push(wrap(0x50010, z, b, raw(0x11110255, m(1, z.size)))); count.zones++; }
  for (const s of c.spawners) { const d = known(s, 'spawner'); if (!d) continue; const b = box(0x10251201, ...common(s, s.def, d.name)); nodes.push(wrap(0x50022, s, b, raw(0x10251200, Buffer.concat(s.points.map((p) => m(1, p)))))); count.spawners++; }
  for (const b of c.buildings) { const d = known(b, 'building'); if (!d) continue; const q = box(0x09071126, ...object(b, d.name)); nodes.push(wrap(0x50023, b, q, raw(0x09071125, b.child ? m(3, b.child) : Buffer.alloc(0)))); count.buildings++; }
  for (const p of c.paths ?? []) {
    const it = { id: p.id, tm: at(...p.points[0].at) }, head = box(0x02291131, ...common(it, WAY, 'Vehicle Waypath Innate')), kid = (q, i) => { const w = { id: q.id, tm: at(...q.at) }, b = box(0x03011131, ...common(w, 0, 'WAY_' + i)); return wrap(0x5001b, w, b, raw(0x03011130, Buffer.concat([m(2, u32(w.ptr)), m(1, u32(it.ptr)), m(3, u32(0))]))); };
    nodes.push(wrap(0x5000f, it, head, raw(0x02291130, Buffer.concat([m(2, u32(it.ptr)), m(3, u32(p.flags))])), box(0x02291132, ...p.points.map(kid)))); count.paths++; }
  for (const s of c.sounds ?? []) { const id = names.soundOf?.get(s.wav)?.[0]; if (!id) { left.push('sound ' + s.wav); continue; } const it = { tm: s.tm }; nodes.push(wrap(0x50025, it, box(0x07160304, ...common(it, id, defs.get(id).name)))); count.sounds++; }
  // the camera of the editor: above the first base, looking over the map. The camera looks along its own -z
  const home = c.buildings.length ? place(c.buildings[0].tm) : [0, 0, 0], s = home[0] > 0 ? 1 : -1, k = Math.SQRT1_2, camera = fl(0, -s * k, s * k, home[0] + s * 70, s, 0, 0, home[1], 0, k, k, home[2] + 90);
  const settings = raw(0x10140738, Buffer.concat([m(2, camera), m(5, fl(0.5, 0.5, 0.5)), m(0xb, flag(0)), m(9, fl(0, 0, 0)), m(0xa, fl(200, 600)), m(0xd, str('')), m(0xe, str('')), m(0xc, fl(1000)), m(4, str(''))]));
  return { file: Buffer.concat([box(0x50009, raw(0x100, Buffer.alloc(0)), box(0x101, ...nodes)), box(0x50012, settings), ...c.copy.map((x) => raw(x.t, x.d, x.c))]), count, left };
}
// Presets/temps20.ddb: what the editor loads beside the game's own list
// extra: the .ddb a map brings along (the repair pads of a changed Hourglass): the same kind of file, so its lists are taken over whole
export function presetFile(list, extra) {
  let ptr = 0x0b000000; const base = (id, name) => raw(0x100, Buffer.concat([m(1, u32(id)), m(3, str(name))])), wrap = (t, ...k) => box(t, raw(0x100100, u32(ptr += 64)), box(0x100101, ...k)), presets = [];
  const defs = list.map((p) => { if (p.kind !== 'body') presets.push(wrap(0x50007, raw(0x101, Buffer.from([0])), raw(0x100, Buffer.concat([m(1, u32(p.id)), m(2, flag(1)), m(5, u32(ptr)), ...(p.kind === 'land' ? [m(7, u32(4550))] : [])]))));
    if (p.kind === 'land') return wrap(0x50000, raw(0x100, Buffer.concat([m(2, str(p.model)), m(3, str(''))])), box(0x200, base(p.id, p.name)));
    if (p.kind === 'tile') return wrap(0x50001, raw(0x100, m(2, u32(p.phys))), box(0x200, base(p.id, p.name)));
    return wrap(0x20508, box(0x01070002, box(0x055ffe07, base(p.id, '')), raw(0x055ffe08, Buffer.concat([m(1, str(p.model)), m(2, flag(1))]))), raw(0x01070003, m(0, flag(0)))); });
  const E = extra ? kids(extra) : [], from = (t) => E.filter((k) => k.t === t).flatMap((k) => kids(k.d).filter((q) => q.t === 0x101)).flatMap((k) => kids(k.d)).map((k) => raw(k.t, k.d, k.c));
  return Buffer.concat([box(0x101, raw(0x100, Buffer.alloc(0)), box(0x101, ...defs, ...from(0x101))), box(0x50008, box(0x101, ...presets, ...from(0x50008)), raw(0x102, Buffer.alloc(0)))]);
}
// the game places the parts of our models one by one, so the files hold loose parts. The editor loads a model by the name of its file: this adds the list that ties the parts together
export function tied(b, name) {
  const top = kids(b), n16 = (x, l = 16) => { const o = Buffer.alloc(l); o.write(x.slice(0, l - 1), 'latin1'); return o; }; if (top.some((k) => k.t === 0x700)) return b;
  const parts = top.filter((k) => k.t === 0).map((k) => kids(k.d).find((q) => q.t === 0x1f)?.d).filter(Boolean).map((h) => [text(h.subarray(24, 40)), text(h.subarray(8, 24))].filter(Boolean).join('.')); if (!parts.length || (parts.length === 1 && parts[0].toLowerCase() === name.toLowerCase())) return b;
  const pivot = Buffer.concat([n16('RootTransform'), u32(0xffffffff), fl(0, 0, 0), fl(0, 0, 0), fl(0, 0, 0, 1)]), tree = box(0x100, raw(0x101, Buffer.concat([u32(0x40001), n16(name), u32(1), fl(0, 0, 0)])), raw(0x102, pivot));
  const list = box(0x700, raw(0x701, Buffer.concat([u32(0x10000), u32(1), n16(name), n16(name)])), box(0x702, raw(0x703, Buffer.concat([u32(parts.length), Buffer.from([0xff, 0xff, 0x7f, 0x7f])])), ...parts.map((p) => raw(0x704, Buffer.concat([u32(0), n16(p, 32)])))));
  return Buffer.concat([tree, b, list]);
}
// a .lvl read back: how many of each thing, and is every preset known
export function readLevel(b, { defs }, own = []) {
  const names = { 0x5000a: 'ground', 0x5000b: 'tiles', 0x5000c: 'objects', 0x50010: 'zones', 0x50022: 'spawners', 0x50023: 'buildings', 0x50011: 'ladders', 0x5000f: 'paths', 0x50025: 'sounds' }, count = {}, bad = [], ids = new Set();
  for (const n of kids(kids(kids(b).find((k) => k.t === 0x50009).d).find((k) => k.t === 0x101).d)) { const w = names[n.t] ?? n.t.toString(16); count[w] = (count[w] ?? 0) + 1; const v = micro(all(n.d, 0x100).find((q) => one(micro(q), 7)?.length === 48)), preset = num(one(v, 3)), id = num(one(v, 4)); if (!own.includes(preset) && !defs.has(preset)) bad.push('preset ' + preset); if (ids.has(id)) bad.push('number twice ' + id); ids.add(id); }
  return { count, bad };
}

const readMe = (title, r, mix) => `LEVEL EDITOR FILES FOR ${title}
${'='.repeat(23 + title.length)}

The game only needs ${mix}. This folder is for changing the map by hand
in the Level Editor that comes with C&C Renegade.

HOW TO OPEN IT
1. Copy the whole folder "${title}" into the LevelEditor folder of your game:
      ...\\Renegade\\LevelEditor\\${title}
   (The map maker does this for you with the button "Put it in the Level Editor".)
2. Start LevelEditor.exe. It asks for a mod package: pick "${title}".
3. File, Open, and choose Levels\\${title}.lvl
4. To make a new .mix: File, Export Mod Package, and type ${title}.mix as the name

IF THE EDITOR STOPS WHILE IT STARTS
The old editor cannot handle long folder names: a full name of more than about 260 letters
makes it close. Keep the folder where step 1 puts it, inside the game, not deep in Documents.

WHAT THE .LVL NEEDS, AND WHERE IT IS
${r.files.map((f) => '  ' + f.file.padEnd(46) + f.what).join('\n')}

WHAT IS IN THE LEVEL
  The ground, made of ${r.pieces} pieces
  ${r.count.buildings} base buildings, with ${r.count.rooms + r.count.tiles} rooms and parts
  ${r.count.scenery} trees, rocks, houses and other scenery
  ${r.count.spawners} spawners, with ${r.points} spawn points
  ${r.count.objects} turrets, vehicles and other objects
  ${r.count.zones} zones and ${r.count.ladders} ladder ends
  ${r.count.paths} harvester routes
  ${r.count.sounds} sounds
${r.left.length ? '  Left out: ' + r.left.join(', ') + '\n' : ''}
GOOD TO KNOW
- Scenery, buildings, spawners, turrets and zones can be moved, deleted and added.
- The ground is one model: the editor shows it, but changing its shape takes a 3D program,
  or a new map from the map maker.
- Loading takes a minute or two. The window looks frozen while it reads. That is normal.
- Lines about "Invalid TGA format" at the bottom are only remarks. The level is fine.
- Opening the level was tried in the real editor. Exporting a new .mix from it was not tried yet:
  keep your old .mix until the new one works in the game. A map made by hand may need
  Pathfinding, Generate before the export, so that the harvesters find their way.
- Everything else (soldiers, vehicles, building models) comes from your own copy of the game.
`;

// ---- the folder
// 29 Dec, a player: "I opened it but the graphics look ugly". The pictures of light and shadow are called mp_hrglas+\28.dds: a folder and a name. Windows took the
// folder off, 28.dds lay by itself and the editor drew the ground without its light. It looks for the .tga in that folder (EditorAssetMgr::Determine_Real_Location)
export const inFolder = (name) => String(name).split(/[\\/]/).filter((q) => q && q !== '..' && q !== '.').slice(-2);
export function asTga(dds) { const { w, h, rgb: p } = decodeDDS(dds), n = p.length / (w * h), o = Buffer.alloc(18 + w * h * 3); o[2] = 2; o.writeUInt16LE(w, 12); o.writeUInt16LE(h, 14); o[16] = 24; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((h - 1 - y) * w + x) * n, q = 18 + (y * w + x) * 3; o[q] = p[s + 2]; o[q + 1] = p[s + 1]; o[q + 2] = p[s]; } return o; }
export function editorFiles(file, { to, extra = true } = {}) {
  const mix = readMix(file), title = path.basename(file).replace(/\.mix$/i, ''), c = contents(mix), brought = mix.entries.find((e) => /\.ddb$/i.test(e.name))?.data, names = presetNames(undefined, brought && Buffer.from(brought)); if (!names.defs.size) return { ok: false, why: 'the game files are not set up: run setup first' };
  if (!c.terrain.length) return { ok: false, why: 'no ground found in ' + title };
  const base = to ?? path.join(path.dirname(file), 'level-editor'), dir = path.join(base, title), models = path.join(dir, 'Levels', title), files = []; fs.mkdirSync(models, { recursive: true }); fs.mkdirSync(path.join(dir, 'Presets'), { recursive: true });
  const put = (f, d, what) => { const p = path.join(dir, ...f.split('/')); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, d); files.push({ file: f.replace(/\//g, '\\'), what }); };
  const inMix = new Map(mix.entries.map((e) => [e.name.toLowerCase(), e])), modelOf = (n) => { const e = inMix.get(n + '.w3d'), f = path.join(ALWAYS, n + '.w3d'); return e ? Buffer.from(e.data) : fs.existsSync(f) ? fs.readFileSync(f) : null; };
  const own = ownPresets(c, names, title), lvl = levelFile(c, names, title, own, modelOf), ground = c.terrain[0] + '.w3d'; put(`Levels/${title}.lvl`, lvl.file, 'the level: what stands where. This is the file to open');
  put('Presets/temps20.ddb', presetFile(own.list, brought && Buffer.from(brought)), 'tells the editor about the ground and the new objects of this map');
  let w = 0, t = 0, shade = 0; for (const e of mix.entries) { const x = e.name.split('.').pop().toLowerCase(); if (!['w3d', 'tga', 'dds'].includes(x)) continue; const d = Buffer.from(e.data), at = inFolder(e.name), f = path.join(models, ...at); fs.mkdirSync(path.dirname(f), { recursive: true }); const model = at.at(-1).slice(0, -4); fs.writeFileSync(f, x === 'w3d' ? tied(c.terrain.includes(model.toLowerCase()) ? unmarked(d) : d, model) : d); x === 'w3d' ? w++ : t++;
    if (at.length > 1 && x === 'dds') { fs.writeFileSync(f.replace(/\.dds$/i, '.tga'), asTga(d)); shade++; } }
  files.push({ file: `Levels\\${title}\\${ground}`, what: 'the ground, tunnels and scenery (3D model)' }, { file: `Levels\\${title}\\*.w3d`, what: w - 1 + ' other models of this map' }, { file: `Levels\\${title}\\*.tga, *.dds`, what: t + ' textures of this map' }); if (shade) files.push({ file: `Levels\\${title}\\*+\\*`, what: shade + ' pictures of light and shadow. Keep them in their folder' });
  if (extra) { const copy = (from, f, what) => { if (fs.existsSync(from)) put(f, fs.readFileSync(from), what); }; copy(path.join(DB, 'objects.ddb'), 'Presets/objects.ddb', "the game's own list of presets (your copy)"); copy(path.join(DB, 'conv10.cdb'), 'Presets/conv10.cdb', "the game's conversations (your copy)"); copy(path.join(DB, 'strings.tdb'), 'Always/TranslationDB/strings.tdb', "the game's texts (your copy)"); const ini = fs.existsSync(ALWAYS) ? fs.readdirSync(ALWAYS).filter((f) => /\.ini$/i.test(f)) : []; for (const f of ini) { fs.mkdirSync(path.join(dir, 'Always/INI'), { recursive: true }); fs.copyFileSync(path.join(ALWAYS, f), path.join(dir, 'Always/INI', f)); } if (ini.length) files.push({ file: 'Always\\INI\\*.ini', what: ini.length + " settings of the game (your copy)" }); }
  const r = { count: lvl.count, left: [...lvl.left, ...c.unknown], files, pieces: c.terrain.reduce((n, k) => n + c.ground[k], 0), points: c.spawners.reduce((n, s) => n + Math.max(1, s.points.length), 0) }; fs.writeFileSync(path.join(base, 'READ-ME.txt'), readMe(title, r, title + '.mix').replace(/\n/g, '\r\n'));
  const back = readLevel(fs.readFileSync(path.join(dir, 'Levels', title + '.lvl')), names, own.list.map((p) => p.id)); return { ok: !back.bad.length, map: title, folder: dir, open: path.join(dir, 'Levels', title + '.lvl'), readMe: path.join(base, 'READ-ME.txt'), ...r, ...(back.bad.length && { why: back.bad.slice(0, 5) }) };
}
