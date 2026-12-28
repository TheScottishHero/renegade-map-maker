// ldd-building-scripts.mjs - give our building records the scripts stock Under attaches to the same building type.
// Under (decoded 22 Nov): every building has M00_BUILDING_EXPLODE_NO_DAMAGE_DAK; the Obelisk also M00_Nod_Obelisk_CNC (its firing), the AGT
// M00_Advanced_Guard_Tower. A record points at its scripts through chunk 0x255f4723 micro 2 (script list id); script entries live in
// 0x3c51c461 > 0x40000 > 0x36a82eab (0x7ceeb2e each) and carry that id. Our editor-export records have no micro 2, so no scripts.
// attachBuildingScripts(ours, under, log) -> new .ldd buffer
const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5], SCR = [0x3c51c461, 0x40000, 0x36a82eab];
const BUILDING = new Set([0x40133, 0x40137, 0x40139, 0x4013b, 0x4013f, 0x40141]);

function kids(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; }
function chainOf(b, ids) { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kids(b, s, e).find((x) => x.t === id); if (!k) return out; out.push(k); s = k.ds; e = k.de; } return out; }
function find(b, k, t, path = []) { for (const c of kids(b, k.ds, k.de)) { if (c.t === t) return { hit: c, path: [...path, c] }; if (c.c) { const r = find(b, c, t, [...path, c]); if (r) return r; } } return null; }
function micros(b, k, out = []) { if (k.c) { for (const c of kids(b, k.ds, k.de)) micros(b, c, out); return out; } let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; out.push({ chunk: k.t, id, len, off: q + 2 }); q += 2 + len; } return out; }
const presetOf = (b, r) => { const m = micros(b, r).find((x) => x.chunk === 0x364ca02f && x.id === 2 && x.len === 4); return m ? b.readUInt32LE(m.off) : null; };
const micro = (b, k, id) => micros(b, k).find((m) => m.id === id && m.len === 4);
function grow(buf, chunks, delta) { for (const k of chunks) { const raw = buf.readUInt32LE(k.p + 4); buf.writeUInt32LE((((raw & 0x7fffffff) + delta) | (raw & 0x80000000)) >>> 0, k.p + 4); } }

export function attachBuildingScripts(ours, under, log = () => {}) {
  const uList = chainOf(under, OBJ).pop(), uScr = kids(under, chainOf(under, SCR).pop().ds, chainOf(under, SCR).pop().de);
  const uByPreset = new Map(); for (const r of kids(under, uList.ds, uList.de)) if (BUILDING.has(r.t)) uByPreset.set(presetOf(under, r), r);
  let buf = ours, nextPtr = 280000000, nextSerial = 7300001; const addScr = [];
  // records are edited one by one; offsets move after each edit, so re-find the next record each time
  for (let i = 0; ; i++) {
    const list = chainOf(buf, OBJ).pop(); const recs = kids(buf, list.ds, list.de).filter((r) => BUILDING.has(r.t));
    if (i >= recs.length) break;
    const r = recs[i], preset = presetOf(buf, r), u = uByPreset.get(preset);
    if (!u) { log(`scripts: no Under building for preset ${preset}`); continue; }
    // Structure (Under, verified 22 Nov): the record's 0x255f4723 holds ONE micro 2 per script (that script's link id); each script entry
    // (0x7ceeb2e) has micro 3 = its link id, micro 4 = the OWNER's persist id (the record's first chunk 0x100100), micro 5 = a script serial.
    const uLink = find(under, u, 0x255f4723);
    const linkIds = uLink ? micros(under, uLink.hit).filter((m) => m.id === 2 && m.len === 4).map((m) => under.readUInt32LE(m.off)) : [];
    if (!linkIds.length) { log(`scripts: Under preset ${preset} has no scripts`); continue; }
    const scripts = linkIds.map((id) => uScr.find((s) => { const m3 = micros(under, s).find((m) => m.id === 3 && m.len === 4); return m3 && under.readUInt32LE(m3.off) === id; })).filter(Boolean);
    const oLink = find(buf, r, 0x255f4723); if (!oLink || micro(buf, oLink.hit, 2)) { log(`scripts: record for preset ${preset} already linked or odd, skipped`); continue; }
    const uPersist = under.readUInt32LE(kids(under, u.ds, u.de).find((k) => k.t === 0x100100).ds);
    const oPersist = buf.readUInt32LE(kids(buf, r.ds, r.de).find((k) => k.t === 0x100100).ds);
    const P = scripts.map(() => { const v = nextPtr; nextPtr += 8; return v; });
    // insert one micro 2 per script right after micro 1 in our 0x255f4723 chunk
    const m1 = micro(buf, oLink.hit, 1); const at = m1.off + 4;
    const ins = Buffer.concat(P.map((v) => { const x = Buffer.from([2, 4, 0, 0, 0, 0]); x.writeUInt32LE(v, 2); return x; }));
    const next = Buffer.concat([buf.subarray(0, at), ins, buf.subarray(at)]);
    const anc = [...chainOf(buf, OBJ), r, ...oLink.path];              // every container from the root down to 0x255f4723
    grow(next, anc, ins.length); buf = next;
    scripts.forEach((s, j) => {
      const c = Buffer.from(under.subarray(s.p, s.de));
      for (const m of micros(under, s)) if (m.len === 4) { if (m.id === 3) c.writeUInt32LE(P[j], m.off - s.p); else if (m.id === 4 && under.readUInt32LE(m.off) === uPersist) c.writeUInt32LE(oPersist, m.off - s.p); else if (m.id === 5) c.writeUInt32LE(nextSerial++, m.off - s.p); }
      addScr.push(c);
      const n = micros(under, s).find((m) => m.id === 1); log(`scripts: preset ${preset} <- ${under.toString('latin1', n.off, n.off + n.len - 1)}`);
    });
  }
  if (addScr.length) { const sc = chainOf(buf, SCR); const add = Buffer.concat(addScr); const at = sc[sc.length - 1].de; const out = Buffer.concat([buf.subarray(0, at), add, buf.subarray(at)]); grow(out, sc, add.length); buf = out; }
  return { data: buf, scripts: addScr.length };
}
