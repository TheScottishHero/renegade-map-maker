// ldd-attach-script.mjs - attach a script with OUR parameters to any object in a level's dynamic data (.ldd) (22 Nov).
// Decoded from stock Under: an object lists one link id per script in its 0x255f4723 chunk (micro 2, repeated); each script is a
// 0x7ceeb2e container in 0x3c51c461 > 0x40000 > 0x36a82eab holding one 0x7ceeb2f leaf: micro 1 name, 2 parameters (comma separated text),
// 3 link id, 4 owner persist id (the object's first chunk 0x100100), 5 serial.
// attachScripts(ldd, list) list: [{ persist, name, params }] -> new .ldd.  The script must exist in the game's scripts.dll.
const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], SCR = [0x3c51c461, 0x40000, 0x36a82eab];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function chainOf(b, ids) { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kids(b, s, e).find((x) => x.t === id); if (!k) break; out.push(k); s = k.ds; e = k.de; } return out; }
// SHALLOWEST match (breadth first): soldier records nest weapon / inventory objects that have their own 0x255f4723 link chunks
function find(b, k, t) { let level = [{ k, path: [] }]; while (level.length) { const next = []; for (const { k: n, path } of level) for (const c of kids(b, n.ds, n.de)) { if (c.t === t) return { hit: c, path: [...path, c] }; if (c.c) next.push({ k: c, path: [...path, c] }); } level = next; } return null; }
function grow(buf, chunks, delta) { for (const k of chunks) { const raw = buf.readUInt32LE(k.p + 4); buf.writeUInt32LE((((raw & 0x7fffffff) + delta) | (raw & 0x80000000)) >>> 0, k.p + 4); } }
const u32 = (v) => { const x = Buffer.alloc(4); x.writeUInt32LE(v >>> 0); return x; };
const micro = (id, data) => Buffer.concat([Buffer.from([id, data.length]), data]);
const str = (s) => Buffer.concat([Buffer.from(s, 'latin1'), Buffer.from([0])]);
const chunk = (t, body, container) => Buffer.concat([u32(t), u32((body.length | (container ? 0x80000000 : 0)) >>> 0), body]);

export function attachScripts(ldd, list, { linkBase = 320000000, serialBase = 7100001 } = {}) {
  let buf = ldd, link = linkBase, serial = serialBase; const add = [], done = [];
  for (const s of list) {
    const objs = chainOf(buf, OBJ).pop();
    const rec = kids(buf, objs.ds, objs.de).find((r) => { const p = kids(buf, r.ds, r.de).find((k) => k.t === 0x100100); return p && buf.readUInt32LE(p.ds) === s.persist; });
    if (!rec) { done.push({ ...s, ok: false, why: 'object not found' }); continue; }
    const lk = find(buf, rec, 0x255f4723); if (!lk) { done.push({ ...s, ok: false, why: 'object has no script link chunk' }); continue; }
    // insert micro 2 (this script's link id) after the leaf's first micro
    let q = lk.hit.ds; const first = buf[q + 1]; const at = q + 2 + first;
    const ins = micro(2, u32(link)); const next = Buffer.concat([buf.subarray(0, at), ins, buf.subarray(at)]);
    grow(next, [...chainOf(buf, OBJ), rec, ...lk.path], ins.length); buf = next;
    add.push(chunk(0x7ceeb2e, chunk(0x7ceeb2f, Buffer.concat([micro(1, str(s.name)), micro(2, str(s.params)), micro(3, u32(link)), micro(4, u32(s.persist)), micro(5, u32(serial))])), true));
    done.push({ ...s, ok: true, link }); link += 8; serial++;
  }
  if (add.length) { const sc = chainOf(buf, SCR), body = Buffer.concat(add), at = sc[sc.length - 1].de; const out = Buffer.concat([buf.subarray(0, at), body, buf.subarray(at)]); grow(out, sc, body.length); buf = out; }
  return { data: buf, done };
}
