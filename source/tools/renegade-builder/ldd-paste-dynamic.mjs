// ldd-paste-dynamic.mjs - paste stock game objects that have no position of their own (Simple objects 0x4010a: purchase-terminal zones, arrow markers)
// into a level's dynamic data, with everything they link to:
//   1. the object record (.ldd 0x3c51c461 > 0x40000 > 0x36a82ea6 > 0x36a82ea5)
//   2. its physics entry: model name + 3x4 transform (0x3c51c461 > 0x20050 > 0x7001 > 0x890100 > 0x890101), found via a shared pointer id
//   3. its scripts (0x3c51c461 > 0x40000 > 0x36a82eab > 0x7ceeb2e, e.g. M00_PCT_Pokable_DAK), found via a shared pointer id
// Pointer ids (100M-260M) are renamed consistently across all three; node and persist ids are fresh.
// pasteDynamic(lddBuf, srcLddBuf, items, log) items: [{ node: source node id, pos:[x,y,z], rot:[9 floats] }]
const PMIN = 100000000, PMAX = 260000000;

function kidsOf(b, s, e) {
  const o = []; let p = s;
  while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, sz, c }); p += 8 + sz; }
  return o;
}
// walk a chain of chunk ids from the file root; returns the chunk headers found (stops at the first missing one)
function chain(b, ids) { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kidsOf(b, s, e).find((x) => x.t === id); if (!k) break; out.push(k); s = k.ds; e = k.de; } return out; }
// leaf micros: [{ off, id, len }] for every leaf chunk under k
function micros(b, k, out = []) {
  if (k.c) { for (const c of kidsOf(b, k.ds, k.de)) micros(b, c, out); return out; }
  let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; out.push({ off: q + 2, id, len, chunk: k.t }); q += 2 + len; }
  return out;
}
const ptrs = (b, k) => micros(b, k).filter((m) => m.len === 4 && m.chunk !== 0x100100).map((m) => ({ ...m, v: b.readUInt32LE(m.off) })).filter((m) => m.v >= PMIN && m.v <= PMAX);

// insert bytes at the end of the chunk reached by ids (creating missing trailing containers), growing every parent
function appendAt(b, ids, bytes) {
  const found = chain(b, ids);
  let add = bytes;
  for (let i = ids.length - 1; i >= found.length; i--) { const h = Buffer.alloc(8); h.writeUInt32LE(ids[i], 0); h.writeUInt32LE((add.length | 0x80000000) >>> 0, 4); add = Buffer.concat([h, add]); }
  const at = found[found.length - 1].de;
  const out = Buffer.concat([b.subarray(0, at), add, b.subarray(at)]);
  for (const k of found) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + add.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return out;
}

const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], PHYS = [0x3c51c461, 0x20050, 0x7001, 0x890100], SCR = [0x3c51c461, 0x40000, 0x36a82eab];

// 3 Dec: the model's saved pointer (0x555040 micro 0) and the object ids nested in the physics entry must be new in every copy.
// Left as in the source, two copies of a tower registered the same ids and the animation pointed at no model: the game crashed
// now and then (bandtest.dll, stale pointer). `fresh` is the copy's rename map, so the record's references follow.
function renameOwnIds(src, entry, copy, fresh) {
  const walk = (k) => {
    for (const c of kidsOf(src, k.ds, k.de)) {
      if (c.c) { walk(c); continue; }
      if (c.t === 0x100100 && c.sz === 4) copy.writeUInt32LE(fresh(src.readUInt32LE(c.ds)), c.ds - entry.p);
      if (c.t !== 0x555040) continue;
      for (let q = c.ds; q + 2 <= c.de; q += 2 + src[q + 1]) if (src[q] === 0 && src[q + 1] === 4) copy.writeUInt32LE(fresh(src.readUInt32LE(q + 2)), q + 2 - entry.p);
    }
  };
  walk(entry);
}

export function pasteDynamic(lddBuf, src, items, log = () => {}, { ptrBase = 270000000, nodeBase = 1700001, ownScripts = false, dropScripts = [] } = {}) {   // separate ranges per call (22 Nov: two calls sharing 270000000 gave two objects the same id)
  const sObj = chain(src, OBJ).pop(), sPhys = chain(src, PHYS).pop(), sScr = chain(src, SCR).pop();
  const recs = kidsOf(src, sObj.ds, sObj.de), physE = kidsOf(src, sPhys.ds, sPhys.de), scrE = kidsOf(src, sScr.ds, sScr.de);
  const physByPtr = new Map();
  for (const e of physE) { const m = micros(src, e).find((x) => x.chunk === 0x660055 && x.id === 0 && x.len === 4); if (m) physByPtr.set(src.readUInt32LE(m.off), e); }
  let nextPtr = ptrBase, nextNode = nodeBase, nextPersist = 265000000;
  const addObj = [], addPhys = [], addScr = [], made = [];
  for (const it of items) {
    // pick by node id, or (records whose node id is 0, e.g. AI soldiers) by preset + index among that preset's records
    const presetOf = (r) => { const m = micros(src, r).find((x) => x.chunk === 0x364ca02f && x.id === 2 && x.len === 4); return m ? src.readUInt32LE(m.off) : null; };
    const rec = it.preset !== undefined ? recs.filter((r) => presetOf(r) === it.preset)[it.index || 0] : recs.find((r) => micros(src, r).some((m) => m.chunk === 0x364ca02f && m.id === 3 && m.len === 4 && src.readUInt32LE(m.off) === it.node));
    if (!rec) { log(`paste: node ${it.node} not found in the source level`); continue; }
    const rp = ptrs(src, rec), rset = new Set(rp.map((m) => m.v));
    const ph = rp.map((m) => physByPtr.get(m.v)).find(Boolean);
    if (!ph) { log(`paste: node ${it.node} has no physics entry, skipped`); continue; }
    // some maps link a script to its object by the object's persist id only (Glacier Flying's towers, 3 Dec)
    const owner = kidsOf(src, rec.ds, rec.de).find((k) => k.t === 0x100100), mine = new Set(rset); if (ownScripts && owner) mine.add(src.readUInt32LE(owner.ds));
    const sc = scrE.filter((e) => !dropScripts.some((n) => src.subarray(e.p, e.de).includes(n))).filter((e) => ptrs(src, e).some((m) => mine.has(m.v)));
    const remap = new Map(); const fresh = (v) => { if (!remap.has(v)) { remap.set(v, nextPtr); nextPtr += 8; } return remap.get(v); };
    const copyOf = (k, skip = () => false) => {
      const c = Buffer.from(src.subarray(k.p, k.de));
      for (const m of ptrs(src, k)) if (!skip(m)) c.writeUInt32LE(fresh(m.v), m.off - k.p);
      return c;
    };
    const rc = copyOf(rec);
    for (const m of micros(src, rec)) if (m.chunk === 0x364ca02f && m.id === 3) rc.writeUInt32LE(nextNode, m.off - rec.p);
    // persist id: scripts name their owner by it (script micro 4), so use the SAME new value the scripts get (22 Nov fix)
    const per = kidsOf(src, rec.ds, rec.de).find((k) => k.t === 0x100100); if (per) rc.writeUInt32LE(fresh(src.readUInt32LE(per.ds)), per.ds - rec.p);
    made.push({ persist: per ? rc.readUInt32LE(per.ds - rec.p) : null, tag: it.tag });
    const pc = copyOf(ph, (m) => m.chunk === 0x555040);                 // keep the model's own reference in the transform leaf
    const tm = micros(src, ph).find((m) => m.chunk === 0x555040 && m.id === 2 && m.len === 48);
    if (ownScripts) renameOwnIds(src, ph, pc, fresh);
    const T = [it.rot[0], it.rot[1], it.rot[2], it.pos[0], it.rot[3], it.rot[4], it.rot[5], it.pos[1], it.rot[6], it.rot[7], it.rot[8], it.pos[2]];
    T.forEach((v, i) => pc.writeFloatLE(v, tm.off - ph.p + i * 4));
    addObj.push(rc); addPhys.push(pc); for (const s of sc) addScr.push(copyOf(s));
    log(`paste: node ${it.node} -> ${nextNode} at (${it.pos.map((v) => v.toFixed(1)).join(', ')}), ${sc.length} script(s)`);
    nextNode++;
  }
  let out = lddBuf;
  if (addObj.length) out = appendAt(out, OBJ, Buffer.concat(addObj));
  if (addScr.length) out = appendAt(out, SCR, Buffer.concat(addScr));
  if (addPhys.length) out = appendAt(out, PHYS, Buffer.concat(addPhys));
  return { data: out, objects: addObj.length, scripts: addScr.length, made };
}
