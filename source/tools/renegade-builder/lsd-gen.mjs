import { KIT_ROOT } from './kit-root.mjs';
// lsd-gen.mjs - build the static parts of a level (.lsd) from scratch: static object records, their culling-tree links, and the tree.
// Layout learned from the engine source (wwphys/pscene_saveload.cpp, wwmath/aabtreecull.cpp) and checked against stock Canyon:
//   0x20001 (static objects subsystem) > 0x6090609 > { 0x770100: pairs of 0x770101 (object) + 0x770102 (link), 0x770200: lights }
//   object  0x770101 > 0x20109 (StaticPhys) > { 0x100100 (u32 pointer id),
//             0x100101 > { 0xdc2f94 > { 0x660055 (object variables), 0x660056 > 0x10000 > 0x555040 (render object name + transform) },
//                          0xdc2f95 (micro 0 = object id, micro 1 = 0xFFFFFFFF) } }
//   link    0x770102 > 0x200 (u32 culling node index)
//   0x20000 (static data subsystem) > 0x4433220 > 0x4500 > 0x104 > { 0x1 (u32 version 0x10000), 0x101 nodes (pre-order) }
//   node 0x101 > { 0x104 (micro 0: 28 bytes centre 3f, extent 3f, attributes u32; micro 1: user data u32), 0x103 (contents, empty) }
// selftest: node lsd-gen.mjs --selftest   rebuilds the first Canyon object record and compares every byte.
import { readFileSync } from 'node:fs';

const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0, 0); return b; };
const f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; };
export function chunk(type, body, container = false) {
  const b = Buffer.isBuffer(body) ? body : Buffer.concat(body);
  const h = Buffer.alloc(8); h.writeUInt32LE(type >>> 0, 0); h.writeUInt32LE((b.length | (container ? 0x80000000 : 0)) >>> 0, 4);
  return Buffer.concat([h, b]);
}
const micro = (id, data) => Buffer.concat([Buffer.from([id, data.length]), data]);

// One static object. ids: { ptrA, ptrB, ptrC, flags, id2, objId }. transform: 12 floats row-major (3 rows x 4 columns); default identity.
export function staticObject(name, ids, transform = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]) {
  const nameBuf = Buffer.concat([Buffer.from(name, 'latin1'), Buffer.from([0])]);
  const vars = Buffer.concat([micro(0, u32(ids.ptrB)), micro(1, u32(ids.ptrB)), micro(2, u32(ids.ptrB)), micro(3, u32(ids.flags)), micro(7, u32(ids.id2))]);
  const obj = Buffer.concat([micro(0, u32(ids.ptrC)), micro(1, nameBuf), micro(2, f32(...transform))]);
  const inner = chunk(0xdc2f94, [chunk(0x660055, vars), chunk(0x660056, [chunk(0x10000, [chunk(0x555040, obj)], true)], true)], true);
  const tail = chunk(0xdc2f95, Buffer.concat([micro(0, u32(ids.objId)), micro(1, u32(0xffffffff))]));
  return chunk(0x770101, [chunk(0x20109, [chunk(0x100100, u32(ids.ptrA)), chunk(0x100101, [inner, tail], true)], true)], true);
}
// Clone a stock static object record byte for byte, moving it (new 12 float transform) and giving it fresh pointer ids. Everything else (class chunk,
// flags, object definition id) stays as stock, so the game treats it as the real building part it is.
function kidsOfBuf(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; } return o; }
export function cloneRaw(raw, tRel, tNew, alloc) {
  const b = Buffer.from(raw); tNew.forEach((v, i) => b.writeFloatLE(v, tRel + i * 4));
  const map = new Map(); const fresh = (v) => { if (!map.has(v)) map.set(v, alloc()); return map.get(v); };
  (function walk(s, e) { for (const k of kidsOfBuf(b, s, e)) { if (k.c) { walk(k.ds, k.de); continue; }
    if (k.t === 0x100100 && k.sz === 4) { const v = b.readUInt32LE(k.ds); if (v >= 100000000 && v < 400000000) b.writeUInt32LE(fresh(v), k.ds); continue; }
    // only the record's OWN ids are renewed: 0x660055 micros 0-2 (physics object id) and 0x555040 micro 0 (model instance id).
    // 22 Nov: other values in the same range are shared references (0x660055 micro 6 is the same in 7 stock door records); renewing them crashed the game.
    const own = k.t === 0x660055 ? [0, 1, 2] : k.t === 0x555040 ? [0] : [];
    let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; if (len === 4 && own.includes(id)) { const v = b.readUInt32LE(q + 2); if (v >= 100000000 && v < 400000000) b.writeUInt32LE(fresh(v), q + 2); } q += 2 + len; } } })(8, b.length);
  return b;
}
// where a value of a record stands: the chunk type and the number of the value in it. -1 when the record has none
export function valueAt(b, type, id) {
  let at = -1; (function walk(s, e) { for (const k of kidsOfBuf(b, s, e)) { if (at >= 0) return; if (k.c) walk(k.ds, k.de); else if (k.t === type) for (let q = k.ds; q + 2 <= k.de; q += 2 + b[q + 1]) if (b[q] === id) { at = q + 2; return; } } })(0, b.length); return at;
}
// 29 Dec: the game tells the players about a moving part (a door, the machinery of a building) by its instance number (0x660055, value 7). Records copied from the same
// stock part share it: the host opens one door and the players see another. The first keeps its number, every copy gets one of its own
export const COPY_IDS = 1980001;
export function ownNumbers(names) {
  const used = new Set(), read = (r) => { const at = valueAt(r, 0x660055, 7); return at < 0 ? null : r.readUInt32LE(at); }; for (const e of names) if (e.raw) used.add(read(e.raw));
  const seen = new Set(); let next = COPY_IDS;
  return names.map((e) => { const n = e.raw ? read(e.raw) : null; if (n === null || !seen.has(n)) { seen.add(n); return e; } while (used.has(next)) next++; const raw = Buffer.from(e.raw); raw.writeUInt32LE(next, valueAt(raw, 0x660055, 7)); used.add(next); seen.add(next); return { ...e, raw }; });
}
export const link = (nodeIndex) => chunk(0x770102, [chunk(0x200, u32(nodeIndex))], true);

// The level's static objects subsystem: objects plus links, and an empty light list.
export function staticObjectsSubsystem(names, { nodeIndex = 0, idBase = 0x40000 } = {}) {
  const pairs = []; let nextPtr = 805306368;
  names.forEach((entry, i) => {
    const name = typeof entry === 'string' ? entry : entry.name, transform = typeof entry === 'string' ? undefined : entry.transform;
    const ids = { ptrA: 0x0a000000 + i * 0x100, ptrB: 0x0a000040 + i * 0x100, ptrC: 0x0a000080 + i * 0x100, flags: 0x0011000f, id2: 0x30000 + i, objId: idBase + i };
    pairs.push(typeof entry === 'object' && entry.raw ? cloneRaw(entry.raw, entry.tRel, entry.transform, () => { nextPtr += 8; return nextPtr; }) : staticObject(name, ids, transform), link(typeof entry === 'object' && entry.node !== undefined ? entry.node : nodeIndex));
  });
  return chunk(0x20001, [chunk(0x6090609, [chunk(0x770100, pairs, true), chunk(0x770200, Buffer.alloc(0), true)], true)], true);
}

// A single-node culling tree covering the whole level (every object links to node 0).
export function cullingTree(min, max, userData = 1) {
  const centre = [0, 1, 2].map((a) => (min[a] + max[a]) / 2), extent = [0, 1, 2].map((a) => (max[a] - min[a]) / 2);
  const nodeVars = Buffer.concat([micro(0, Buffer.concat([f32(...centre), f32(...extent), u32(0)])), micro(1, u32(userData))]);
  const node = chunk(0x101, [chunk(0x104, nodeVars), chunk(0x103, Buffer.alloc(0))], true);
  return chunk(0x4500, [chunk(0x104, [chunk(0x1, u32(0x10000)), node], true)], true);
}

// A real culling tree over object boxes: median split along the longest axis until a leaf holds 6 objects or fewer. Nodes are written in pre-order;
// attribute bit 0 = has a front child, bit 1 = has a back child. Returns { chunk, leafOf } where leafOf[i] is the node index for object i.
// root: a box for the first node, which then also holds what has no known box. userData: the visibility number of every node, 0 = always looked into
export function cullingTreeFromBoxes(boxes, leafSize = 6, { root = null, userData = 1 } = {}) {
  const nodes = []; const leafOf = new Array(boxes.length).fill(0);
  const build = (ids) => {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const i of ids) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], boxes[i].min[a]); mx[a] = Math.max(mx[a], boxes[i].max[a]); }
    const idx = nodes.length; const node = { mn, mx, attr: 0 }; nodes.push(node);
    if (ids.length <= leafSize) { for (const i of ids) leafOf[i] = idx; return; }
    const ax = [0, 1, 2].sort((p, q) => (mx[q] - mn[q]) - (mx[p] - mn[p]))[0];
    const sorted = [...ids].sort((p, q) => (boxes[p].min[ax] + boxes[p].max[ax]) - (boxes[q].min[ax] + boxes[q].max[ax]));
    const half = sorted.length >> 1; node.attr = 3; build(sorted.slice(0, half)); build(sorted.slice(half));
  };
  build(boxes.map((_, i) => i)); if (root && nodes.length) { nodes[0].mn = root.min; nodes[0].mx = root.max; }
  const kids = nodes.map((n) => { const centre = [0, 1, 2].map((a) => (n.mn[a] + n.mx[a]) / 2), extent = [0, 1, 2].map((a) => (n.mx[a] - n.mn[a]) / 2 + 0.01);
    const vars = Buffer.concat([micro(0, Buffer.concat([f32(...centre), f32(...extent), u32(n.attr)])), micro(1, u32(userData))]);
    return chunk(0x101, [chunk(0x104, vars), chunk(0x103, Buffer.alloc(0))], true); });
  return { chunk: chunk(0x4500, [chunk(0x104, [chunk(0x1, u32(0x10000)), ...kids], true)], true), leafOf, nodeCount: nodes.length };
}

// Take an existing level static file (for example the editor export), keep everything in it except the two static subsystems, and
// replace those with a generated culling tree and one static object per mesh name. bbox = { min:[x,y,z], max:[x,y,z] } of the level.
export function patchLevelStatics(lsd, names, bbox) {
  let treeChunk = null; names = ownNumbers(names);
  if (names.every((e) => typeof e === 'object' && e.box)) { const t = cullingTreeFromBoxes(names.map((e) => e.box)); treeChunk = t.chunk; names = names.map((e, i) => ({ ...e, node: t.leafOf[i] })); }
  const top = []; let p = 0;
  while (p + 8 <= lsd.length) { const t = lsd.readUInt32LE(p), sz = lsd.readUInt32LE(p + 4) & 0x7fffffff; top.push({ t, p, ds: p + 8, de: p + 8 + sz }); p += 8 + sz; }
  const parts = [];
  for (const k of top) {
    if (k.t === 0x20000) {
      // keep the sibling subsystems of the scene data (for example 0x4433221, the pathfinding placeholder); replace the 0x4433220 contents with our tree
      const kept = []; let q = k.ds;
      while (q + 8 <= k.de) { const t = lsd.readUInt32LE(q), sz = lsd.readUInt32LE(q + 4) & 0x7fffffff; if (t !== 0x4433220) kept.push(lsd.subarray(q, q + 8 + sz)); q += 8 + sz; }
      parts.push(chunk(0x20000, [chunk(0x4433220, [treeChunk || cullingTree(bbox.min, bbox.max)], true), ...kept], true));
    } else if (k.t === 0x20001) parts.push(staticObjectsSubsystem(names));
    else parts.push(lsd.subarray(k.p, k.de));
  }
  return Buffer.concat(parts);
}

if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('lsd-gen.mjs') && process.argv[2] === '--selftest') {
  const b = readFileSync((KIT_ROOT + '/tools/map-system/stock/C&C_Canyon/c&c_canyon.lsd'));
  const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), r = b.readUInt32LE(p + 4), sz = r & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, de: p + 8 + sz, ds: p + 8, sz }); p += 8 + sz; } return o; };
  const l1 = kids(0, b.length).find((k) => k.t === 0x20001), l2 = kids(l1.ds, l1.de)[0], objs = kids(l2.ds, l2.de).find((k) => k.t === 0x770100);
  const recs = kids(objs.ds, objs.de);
  const first = recs[0], flink = recs[1];
  // read the ids out of the real record, then rebuild it
  const raw = b.subarray(first.p, first.de);
  const find = (buf, pat) => buf.indexOf(Buffer.from(pat));
  const rd = (buf, off) => buf.readUInt32LE(off);
  const ptrA = rd(raw, find(raw, [0x00, 0x01, 0x10, 0x00]) + 0 + 0 + 8 - 8 + 8 - 8);   // placeholder, replaced below
  void ptrA;
  // parse by walking
  const walk = (s, e, path) => { for (const k of kids(s, e)) { if (k.t === path[0]) { if (path.length === 1) return k; const r = walk(k.ds, k.de, path.slice(1)); if (r) return r; } } return null; };
  const A = walk(first.ds, first.de, [0x20109, 0x100100]), V = walk(first.ds, first.de, [0x20109, 0x100101, 0xdc2f94, 0x660055]);
  const O = walk(first.ds, first.de, [0x20109, 0x100101, 0xdc2f94, 0x660056, 0x10000, 0x555040]), T = walk(first.ds, first.de, [0x20109, 0x100101, 0xdc2f95]);
  const ids = { ptrA: b.readUInt32LE(A.ds), ptrB: b.readUInt32LE(V.ds + 2), flags: b.readUInt32LE(V.ds + 2 + 6 * 3 + 2 - 2 + 0), id2: 0, ptrC: b.readUInt32LE(O.ds + 2), objId: b.readUInt32LE(T.ds + 2) };
  // micro layout of 0x660055: 0,1,2,3,7 each 6 bytes (id, size, 4 data)
  ids.flags = b.readUInt32LE(V.ds + 3 * 6 + 2); ids.id2 = b.readUInt32LE(V.ds + 4 * 6 + 2);
  const nameStart = O.ds + 6 + 2; const nameEnd = b.indexOf(0, nameStart); const name = b.toString('latin1', nameStart, nameEnd);
  const tr = []; const m = b.indexOf(Buffer.from([0x02, 0x30]), O.ds + 6); for (let i = 0; i < 12; i++) tr.push(b.readFloatLE(m + 2 + i * 4));
  const rebuilt = staticObject(name, ids, tr);
  const same = Buffer.compare(rebuilt, raw) === 0;
  console.log(`object "${name}": original ${raw.length} bytes, rebuilt ${rebuilt.length} bytes, identical: ${same}`);
  const lk = link(b.readUInt32LE(flink.ds + 8)); console.log(`link: original ${flink.de - flink.p} bytes, rebuilt ${lk.length} bytes, identical: ${Buffer.compare(lk, b.subarray(flink.p, flink.de)) === 0}`);
  if (!same) { for (let i = 0; i < Math.min(raw.length, rebuilt.length); i++) if (raw[i] !== rebuilt[i]) { console.log('first difference at byte', i, 'original', raw[i].toString(16), 'rebuilt', rebuilt[i].toString(16)); break; } }
}
