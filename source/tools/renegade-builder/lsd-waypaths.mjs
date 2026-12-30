// lsd-waypaths.mjs - write waypaths (harvester routes, vehicle pad exits) into a level static file, in stock Under's format.
// Location: .lsd 0x20000 > 0x4433221 > 0x1060635, inserted before 0x106063d (Under's order: ... 0x20110 paths, 0x20111 points, 0x106063d).
// Two numbers (30 Dec, waypath.cpp): micro 1 is only the old address, with which the loader ties the points to the path. The ID the game looks a path up by is micro 3.
// Path data that names micro 1 loads without a word, the game finds no road and the harvester drives straight ahead
//   path  0x20110: 0x100100 (address) + 0x100101 > 0x4290219 micros: 1 address, 2 flags (0x29 in every stock path), 3 ID, 4 point id (one per point)
//   point 0x20111: 0x100100 (id) + 0x100101 > 0x4290112 micros: 1 id, 2 flags 0, 3 position (3 floats), 4 node id, 5 0xffffffff
// Under (waypaths.mjs): Refinery -> Tiberium field (harvester; reversed for the way back), Airstrip drop -> field (first trip), 3-point pad exits.
// addWaypaths(lsd, paths) paths: [{ points: [[x,y,z], ...], flags? }] -> new .lsd buffer
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; };
const chunk = (t, body, container = false) => Buffer.concat([u32(t), u32((body.length | (container ? 0x80000000 : 0)) >>> 0), body]);
const micro = (id, data) => Buffer.concat([Buffer.from([id, data.length]), data]);
const f3 = (p) => { const b = Buffer.alloc(12); p.forEach((v, i) => b.writeFloatLE(v, i * 4)); return b; };
function kids(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz }); p += 8 + sz; } return o; }

export function addWaypaths(lsd, paths, { idBase = 290000000, nodeBase = 1800001 } = {}) {
  const ids = [], names = []; let id = idBase, node = nodeBase; const pathChunks = [], pointChunks = [];
  for (const w of paths) {
    const ptIds = w.points.map((p) => { const pid = id; id += 8;
      pointChunks.push(chunk(0x20111, Buffer.concat([chunk(0x100100, u32(pid)), chunk(0x100101, chunk(0x4290112, Buffer.concat([micro(1, u32(pid)), micro(2, u32(0)), micro(3, f3(p)), micro(4, u32(node++)), micro(5, u32(0xffffffff))])), true)]), true));
      return pid; });
    const wid = id; id += 8; ids.push(wid);
    pathChunks.push(chunk(0x20110, Buffer.concat([chunk(0x100100, u32(wid)), chunk(0x100101, chunk(0x4290219, Buffer.concat([micro(1, u32(wid)), micro(2, u32(w.flags ?? 0x29)), micro(3, u32((names.push(node), node++))), ...ptIds.map((v) => micro(4, u32(v)))])), true)]), true));
  }
  const add = Buffer.concat([...pathChunks, ...pointChunks]);
  // find 0x20000 > 0x4433221 > 0x1060635 and insert before 0x106063d (or at its end)
  const anc = []; let s = 0, e = lsd.length;
  for (const t of [0x20000, 0x4433221, 0x1060635]) { const k = kids(lsd, s, e).find((x) => x.t === t); if (!k) throw new Error('pathfinding block 0x' + t.toString(16) + ' not found'); anc.push(k); s = k.ds; e = k.de; }
  const before = kids(lsd, s, e).find((x) => x.t === 0x106063d); const at = before ? before.p : e;
  const out = Buffer.concat([lsd.subarray(0, at), add, lsd.subarray(at)]);
  for (const k of anc) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + add.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return { data: out, ids, names, paths: paths.length, points: paths.reduce((n, w) => n + w.points.length, 0) };
}
