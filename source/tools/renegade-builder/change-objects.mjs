// change-objects.mjs (31 Dec 2026, a player: "Delete all tree in the map = Not working ... it cant even not remove a tree"): takes objects out of a finished map, or puts them elsewhere.
// What an object is comes from presets/object-tags.json: its own name in this map, then its model, then the pictures it wears. The ground, the base buildings and what the game needs are never touched.
//   things(entries)                      -> [{ tag, name, at, size, idx, near, base }]
//   removeThings(entries, name, list)    -> { files, log }
//   moveThings(entries, name, list, by)  -> { files, log }     by: [x, y] metres
import { readFileSync, existsSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import { kids, chain, micros, splice, chunk, u32s, nameInside } from './widen-base.mjs';
import { objectsOf } from './faster-map.mjs'; import { meshes } from './house-view.mjs';
import { readBase, toHull, SAID } from './base-spots.mjs'; import { valueAt } from './lsd-gen.mjs'; import { readStatics } from './lsd-statics-survey.mjs';
import { contents, presetNames } from '../map-studio/editor-files.mjs'; import { doubles } from './own-numbers-check.mjs'; import { place } from './place-objects.mjs';

export const TAGS = JSON.parse(readFileSync(new URL('../../../presets/object-tags.json', import.meta.url), 'utf8'));
const star = (w) => new RegExp('^' + w.toLowerCase().replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/#/g, '\\d*') + '$'), any = (l) => { const r = (l ?? []).map(star); return (n) => r.some((q) => q.test(n)); };
const KINDS = Object.entries(TAGS.tags).map(([tag, t]) => ({ tag, model: any(t.models), picture: any(t.pictures) })), GUNS = Object.entries(TAGS.guns).map(([tag, g]) => ({ tag, is: any(g.presets) })), NEVER = any(TAGS.never.pictures);
const LEVEL = /\.lsd$/i, THINGS = /\.ldd$/i, SHELL = /^M[GN][A-Z]{3}[\^#]/i, ARCHIVE = ['always', 'Always2', 'always3'].map((d) => fileURLToPath(new URL('../game-data/Archive/' + d + '/', import.meta.url)));
const get = (l, re) => l.find((e) => re.test(e.name)), low = (n) => n.toLowerCase(), put = (t, v) => [0, 1, 2].map((r) => t[r * 4] * v[0] + t[r * 4 + 1] * v[1] + t[r * 4 + 2] * v[2] + t[r * 4 + 3]);
// which pictures each mesh of a model wears
function wears(entries) { const kept = new Map(); return (model) => { const n = low(model); if (!kept.has(n)) { const own = entries.find((e) => low(e.name) === n + '.w3d')?.data, file = ARCHIVE.map((d) => d + n + '.w3d').find(existsSync), b = own ?? (file && readFileSync(file)), m = new Map(); if (b) for (const q of meshes(Buffer.from(b))) { const N = (q.names ?? []).map((x) => low(x).replace(/\.(tga|dds)$/, '')); m.set(low(q.name), { pictures: N.length ? [...new Set((q.t ?? []).map((_, i) => N[q.texIds?.[i] ?? q.texIds?.[0] ?? 0]).filter(Boolean))] : [] }); } kept.set(n, m); } return kept.get(n); }; }
export function tagOf(map, name, pictures) {
  const [model, part] = low(name).split('.'), short = part ?? model, own = Object.entries(TAGS.maps).find(([m]) => low(m) === low(map ?? ''))?.[1], said = own && Object.entries(own).find(([n]) => low(n) === short)?.[1]; if (said) return said === 'ground' ? null : said;
  if (pictures.some(NEVER)) return null; const byName = KINDS.find((k) => k.model(short) || (!part && k.model(model))); if (byName) return byName.tag;
  if (/^r[a-z]-/.test(model)) return null;   // a thing we drew: a pile of wood wears bark and is no tree
  return pictures.length ? KINDS.find((k) => pictures.every(k.picture))?.tag ?? null : null;
}
// everything of a finished map that has a tag, with its place
export function things(entries, { map = readBase(entries) } = {}) {
  const { list } = objectsOf(entries), look = wears(entries), level = get(entries, LEVEL).name.replace(LEVEL, ''), ground = low(objectsOf(entries).ground ?? ''), out = new Map();
  list.forEach((o, i) => {
    if (!o.box || !o.meshes.length || o.meshes.every(({ m }) => m.attr & 0x1000)) return; const [model, part] = o.name.split('.'); if (SHELL.test(part ?? model)) return;
    const W = look(model), pics = part ? W.get(low(part))?.pictures ?? [] : [...new Set([...W.values()].flatMap((q) => q.pictures))], tag = tagOf(level, o.name, pics); if (!tag) return;
    const size = [0, 1, 2].map((k) => o.box.max[k] - o.box.min[k]); if (tag !== 'grass' && Math.max(...size) > 45) return;   // a piece of land, whatever it is called
    // the meshes of one model at one place are one thing
    const still = o.s.t.every((v, k) => Math.abs(v - (k % 5 ? 0 : 1)) < 1e-4), key = part && low(model) !== ground && !still ? low(model) + o.s.t.map((v) => v.toFixed(2)).join() : 's' + i, q = out.get(key); if (q) { q.idx.push(i); for (let k = 0; k < 3; k++) { q.box.min[k] = Math.min(q.box.min[k], o.box.min[k]); q.box.max[k] = Math.max(q.box.max[k], o.box.max[k]); } } else out.set(key, { tag, name: low(part ?? model), idx: [i], box: structuredClone(o.box) });
  });
  const names = presetNames().defs, mix = contents({ entries }); for (const g of mix.objects) { const n = low(names.get(g.def)?.name ?? ''), tag = GUNS.find((q) => q.is(n))?.tag; if (!tag) continue; const p = [12, 28, 44].map((o) => g.tm.readFloatLE(o)); out.set('g' + g.id, { tag, name: n, gun: g.id, idx: [], box: { min: p.map((v, k) => v - (k < 2 ? 1.5 : 0)), max: p.map((v) => v + 1.5) } }); }
  // which building it stands at, and in which base
  const B = ['GDI', 'Nod'].flatMap((team) => Object.values(map.bases[team].buildings).map((b) => ({ team, b })));
  return [...out.values()].map((t) => { const at = [0, 1, 2].map((k) => (k === 2 ? t.box.min[2] : (t.box.min[k] + t.box.max[k]) / 2)), l = B.map(({ team, b }) => ({ team, role: b.role, far: toHull(at, b.hull) })).sort((a, b) => a.far - b.far); return { ...t, at: at.map((v) => +v.toFixed(1)), size: [0, 1, 2].map((k) => +(t.box.max[k] - t.box.min[k]).toFixed(1)), near: l.slice(0, 3).map((q) => ({ ...q, far: +q.far.toFixed(1) })), base: l[0]?.far < 40 ? l[0].team : null }; });
}
export const tally = (list) => { const o = {}; for (const t of list) o[t.tag] = (o[t.tag] ?? 0) + 1; return o; };
// where: { base: 'GDI' | 'Nod' | 'middle', near: role, team, at: [x, y], within }
export function choose(all, { tags, where = {}, one } = {}) {
  let l = all.filter((t) => tags.includes(t.tag)); const { base, near, at, within } = where;
  if (base) l = l.filter((t) => (base === 'middle' ? !t.base : t.base === base)); if (near) l = l.filter((t) => t.near.some((q) => q.role === near && q.far < (within ?? 25) && (!where.team || q.team === where.team)));
  if (at) { const d = (t) => Math.hypot(Math.max(0, t.box.min[0] - at[0], at[0] - t.box.max[0]), Math.max(0, t.box.min[1] - at[1], at[1] - t.box.max[1])); l = l.filter((t) => d(t) <= (within ?? 12)).sort((a, b) => d(a) - d(b)); if (!within) l = l.slice(0, 1); }
  return one ? l.slice(0, 1) : l;
}
// unseen blocks people bump into, drawn round one of the things: they go with it
function unseen(list, gone) { const inside = (a, b) => [0, 1].every((k) => a.min[k] >= b.min[k] - 0.6 && a.max[k] <= b.max[k] + 0.6) && a.min[2] <= b.max[2] + 0.5 && a.max[2] >= b.min[2] - 1; return list.flatMap((o, i) => { if (!o.box || !o.meshes.length || SHELL.test(o.name.split('.').at(-1)) || !o.meshes.every(({ m }) => m.attr & 0x1000) || o.meshes.some(({ m }) => m.attr & 0x40)) return []; const [w, d] = [0, 1].map((k) => o.box.max[k] - o.box.min[k]).sort((p, q) => p - q); if (d > 3 * Math.max(w, 0.05)) return [];   /* a thin plane keeps vehicles out of a tunnel: it belongs to the way, not to the rock */ const t = gone.findIndex((g) => !g.gun && inside(o.box, g.box)); return t < 0 ? [] : [{ i, t }]; }); }
const pairs = (lsd) => { const S = chain(lsd, [0x20001, 0x6090609, 0x770100]), K = kids(lsd, S.at(-1).ds, S.at(-1).de), recs = []; K.forEach((k, n) => { if (k.t !== 0x770101) return; recs.push({ k, link: K[n + 1]?.t === 0x770102 ? K[n + 1] : null }); }); return { S, K, recs }; };
// readStatics leaves out records it cannot name; the places in the file are what the two lists have in common
function rebuilt(lsd, change) { const at = new Map(readStatics(lsd).map((s, i) => [s.p, i])), { S, K } = pairs(lsd), out = []; let last = null; for (const k of K) { const b = lsd.subarray(k.p, k.de); if (k.t === 0x770101) { last = at.has(k.p) ? change(at.get(k.p), Buffer.from(b)) : undefined; if (last !== null) out.push(last?.data ?? b); continue; } if (k.t === 0x770102 && last === null) continue; out.push(k.t === 0x770102 && last?.data ? chunk(0x770102, chunk(0x200, u32s([0])), 1) : b); } return splice(lsd, S, S.at(-1).ds, S.at(-1).de, Buffer.concat(out)); }

// ---- things of the level: guns, and what belongs to a building. The record, its body, and the scripts of both
const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], BODY = [0x3c51c461, 0x20050, 0x7001, 0x890100], SCR = [0x3c51c461, 0x40000, 0x36a82eab];
const values = (b, k, out = []) => { if (k.c) { for (const c of kids(b, k.ds, k.de)) values(b, c, out); return out; } if (k.t === 0x100100) { out.push({ t: k.t, id: 0, v: b.readUInt32LE(k.ds) }); return out; } try { for (const m of micros(b, k)) if (m.n === 4 && m.o + 4 <= k.de) out.push({ t: k.t, id: m.id, v: b.readUInt32LE(m.o) }); } catch { /* no list of values */ } return out; };
export function dropObjects(src, ids) {
  let b = Buffer.from(src); const want = new Set(ids), cut = (up, l) => { for (const k of [...l].sort((x, y) => y.p - x.p)) b = splice(b, up, k.p, k.de, Buffer.alloc(0)); }, log = { objects: 0, bodies: 0, scripts: 0 };
  let up = chain(b, OBJ); const recs = kids(b, up.at(-1).ds, up.at(-1).de).filter((k) => values(b, k).some((m) => m.t === 0x364ca02f && m.id === 3 && want.has(m.v)));
  const links = new Set(recs.flatMap((k) => values(b, k)).filter((m) => m.v >= 1e8 && m.v < 1e9 && !(m.t === 0x364ca02f && m.id === 2)).map((m) => m.v)); cut(up, recs); log.objects = recs.length;
  up = chain(b, BODY); const K = kids(b, up.at(-1).ds, up.at(-1).de), bodies = []; K.forEach((k, i) => { if (k.t === 0x890101 && values(b, k).some((m) => m.t === 0x660055 && m.id === 0 && links.has(m.v))) { bodies.push(k); log.bodies++; for (let n = i + 1; K[n] && K[n].t !== 0x890101; n++) bodies.push(K[n]); } }); cut(up, bodies);
  up = chain(b, SCR); const scripts = kids(b, up.at(-1).ds, up.at(-1).de).filter((k) => values(b, k).some((m) => m.t === 0x7ceeb2f && links.has(m.v))); cut(up, scripts); log.scripts = scripts.length; return { data: b, log };
}
const finish = (source, name, lsd, ldd, extra = []) => { const old = get(source, LEVEL).name.replace(LEVEL, ''); return [...source.map((e) => ({ name: low(e.name).startsWith(low(old) + '.') && !/\.w3d$/i.test(e.name) ? name + e.name.slice(old.length) : e.name, data: LEVEL.test(e.name) ? lsd : THINGS.test(e.name) ? nameInside(ldd, name) : e.data })), ...extra]; };
// is there ground under the place where a thing stands: a rock can be the lid of a hole
function floorUnder(map, t) { const n = 3, bad = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const p = [0, 1].map((k, q) => t.box.min[k] + (t.box.max[k] - t.box.min[k]) * (q ? j : i) / n); const z = map.solid.column(p[0], p[1], (q) => q.owner.ground && !t.owners.has(low(q.owner.name))).filter((q) => q.t.owner.up).map((q) => q.z); if (!z.some((v) => v < t.box.max[2] + 0.5 && v > t.box.min[2] - 12)) bad.push(p); } return bad.length <= 1; }
const big = (t) => !['tree', 'bush', 'cactus', 'grass', 'barbed wire'].includes(t.tag) && !t.gun && Math.max(...t.size) > 4;
export function removeThings(source, name, list, { map = readBase(source) } = {}) {
  const { list: all } = objectsOf(source), log = { removed: {}, kept: [], unseen: 0, statics: 0, guns: 0 }, gone = [];
  for (const t of list) { t.owners = new Set(t.idx.map((i) => low(all[i].name))); if (!t.gun && all[t.idx[0]].ground && big(t) && !floorUnder(map, t)) { log.kept.push(t); continue; } gone.push(t); }
  const drop = new Set(gone.flatMap((t) => t.idx)); for (const { i } of unseen(all, gone)) if (!drop.has(i)) { drop.add(i); log.unseen++; }
  const lsd0 = Buffer.from(get(source, LEVEL).data); let lsd = drop.size ? rebuilt(lsd0, (i) => (drop.has(i) ? null : undefined)) : lsd0, ldd = Buffer.from(get(source, THINGS).data);
  const guns = gone.filter((t) => t.gun).map((t) => t.gun); if (guns.length) { const r = dropObjects(ldd, guns); ldd = r.data; log.guns = r.log.objects; log.bodies = r.log.bodies; } log.statics = drop.size; log.removed = tally(gone); log.big = gone.some(big); return { files: finish(source, name, lsd, ldd), log, gone };
}
export function moveThings(source, name, list, by, { map = readBase(source) } = {}) {
  const { list: all } = objectsOf(source), log = { moved: {}, places: [], unseen: 0 }, shift = new Map(), guns = new Map(), why = [];
  const floor = (x, y, z, own) => map.solid.column(x, y, (q) => !own?.has(low(q.owner.name))).filter((q) => q.t.owner.up && Math.abs(q.z - z) < 12).map((q) => q.z).sort((a, b) => Math.abs(a - z) - Math.abs(b - z))[0];
  for (const t of list) {
    const own = new Set(t.idx.map((i) => low(all[i].name))), x = t.at[0] + by[0], y = t.at[1] + by[1], z0 = floor(t.at[0], t.at[1], t.at[2] + 0.3, own) ?? t.at[2], z1 = floor(x, y, z0, own), r = Math.max(t.size[0], t.size[1]) / 2, to = [x, y].map((v) => Math.round(v)).join(',');
    if (z1 === undefined) { why.push('there is no ground at ' + to); continue; } const b = ['GDI', 'Nod'].flatMap((q) => Object.values(map.bases[q].buildings).map((h) => [toHull([x, y], h.hull), SAID[q][h.role]])).sort((p, q) => p[0] - q[0])[0]; if (b?.[0] < 1) { why.push(to + ' is inside ' + b[1]); continue; }
    if (map.ways.some((w) => w.some((p) => Math.hypot(p[0] - x, p[1] - y) < Math.min(r, 3) + 2.5))) { why.push(to + ' is on the way of a harvester'); continue; } if (map.people.some((p) => Math.hypot(p[0] - x, p[1] - y) < 1.5 && Math.abs(p[2] - z1) < 4)) { why.push('players appear at ' + to); continue; }
    const d = [by[0], by[1], z1 - z0]; if (t.gun) guns.set(t.gun, d); for (const i of t.idx) shift.set(i, d); for (const u of unseen(all, [t])) if (!shift.has(u.i)) { shift.set(u.i, d); log.unseen++; } log.moved[t.tag] = (log.moved[t.tag] ?? 0) + 1; log.places.push({ what: t.tag, from: t.at.slice(0, 2), to: [+x.toFixed(1), +y.toFixed(1)] });
  }
  if (!log.places.length) throw Error(why.length ? [...new Set(why)].join('; ') : 'there is nothing to move'); log.left = [...new Set(why)];
  const lsd = rebuilt(Buffer.from(get(source, LEVEL).data), (i, data) => { const d = shift.get(i); if (!d) return undefined; const s = all[i].s; for (let k = 0; k < 3; k++) data.writeFloatLE(s.t[k * 4 + 3] + d[k], s.tRel + k * 16 + 12); for (const [n, v] of [[0, 0], [1, 0xffffffff]]) { const p = valueAt(data, 0xdc2f95, n); if (p >= 0) data.writeUInt32LE(v, p); } return { data }; });
  const ldd = Buffer.from(get(source, THINGS).data); return { files: finish(source, name, lsd, guns.size ? place(ldd, (k, id) => (k === 'object' && guns.has(id) ? { yaw: 0, from: [0, 0, 0], to: guns.get(id) } : null)).data : ldd), log, shift, guns };
}
// ---- measured on the finished files: only what was asked is gone or moved
export function changeChecks(before, after, { gone, shift, guns, log }) {
  const bad = [], ok = (v, why) => { if (!v) bad.push(why); }, A = readStatics(Buffer.from(get(before, LEVEL).data)), B = readStatics(Buffer.from(get(after, LEVEL).data)), a = contents({ entries: before }), b = contents({ entries: after });
  if (gone) { const left = A.map((s) => s.raw.toString('latin1')), have = new Map(); for (const r of left) have.set(r, (have.get(r) ?? 0) + 1); ok(B.every((s) => { const r = s.raw.toString('latin1'), n = have.get(r) ?? 0; have.set(r, n - 1); return n > 0; }), 'something that was to stay is different'); ok(B.length === A.length - log.statics, 'not the right number of objects is gone'); ok(b.objects.length === a.objects.length - log.guns && log.guns === gone.filter((t) => t.gun).length, 'the number of guns is not right'); ok((log.bodies ?? 0) === log.guns, 'a gun left its body behind'); }
  else { ok(A.length === B.length && A.every((s, i) => s.name === B[i].name && s.t.every((v, k) => Math.abs(B[i].t[k] - v - (k % 4 === 3 ? shift.get(i)?.[k >> 2] ?? 0 : 0)) < 0.002)), 'something moved that was to stay'); ok(b.objects.length === a.objects.length && a.objects.every((o, i) => o.id === b.objects[i].id && [12, 28, 44].every((q, k) => Math.abs(b.objects[i].tm.readFloatLE(q) - o.tm.readFloatLE(q) - (guns?.get(o.id)?.[k] ?? 0)) < 0.002)), 'a gun is not where it should be'); }
  for (const k of ['buildings', 'zones', 'spawners', 'paths']) ok(a[k].length === b[k].length, 'the number of ' + k + ' is not the same'); ok(before.filter((e) => /\.(w3d|dds|tga|wav|mp3)$/i.test(e.name)).every((e) => { const f = after.find((q) => q.name === e.name); return f && Buffer.from(f.data).equals(Buffer.from(e.data)); }), 'a file of the old map changed or is gone'); ok(!doubles(after).length || doubles(before).length, 'two objects share a number'); return bad;
}
