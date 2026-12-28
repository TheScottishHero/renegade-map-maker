// Trial: one additional AGT for GDI and Obelisk for Nod. Stock files stay read-only.
export const EXTRA_DEFENCES = [
  { key: 'GDI_Advanced_Guard_Tower', pad: [-192, -48], extraNode: 1880001 },
  { key: 'Nod_Obelisk', pad: [192, -48], extraNode: 1880002 },
];
export function extraDefences(d) {
  if (!d?.extraObelisk) return [];
  if (d.extraObelisk !== true) throw Error('extraObelisk must be boolean');
  if (d.only || !d.terrain?.network) throw Error('extraObelisk trial requires a complete network map');
  return EXTRA_DEFENCES.map(b => ({ ...b, pad: [...b.pad] }));
}

const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5];
export function chunks(b, s = 0, e = b.length) {
  const out = [];
  for (let p = s; p < e;) {
    if (p + 8 > e) throw Error('truncated chunk');
    const raw = b.readUInt32LE(p + 4), de = p + 8 + (raw & 0x7fffffff);
    if (de > e) throw Error('chunk exceeds parent');
    out.push({ t: b.readUInt32LE(p), p, ds: p + 8, de, c: raw >>> 31 }); p = de;
  }
  return out;
}
export function micros(b, k) {
  if (k.c) return chunks(b, k.ds, k.de).flatMap(c => micros(b, c));
  // Persist ids are raw u32, not microchunks.
  if (k.t === 0x100100) return [];
  const out = [];
  for (let p = k.ds; p + 2 <= k.de;) {
    const len = b[p + 1];
    if (p + 2 + len > k.de) break;
    out.push({ chunk: k.t, id: b[p], len, off: p + 2 }); p += 2 + len;
  }
  return out;
}
export function objectList(b) {
  const chain = []; let s = 0, e = b.length;
  for (const id of OBJ) {
    const k = chunks(b, s, e).find(c => c.t === id);
    if (!k) throw Error('missing object container');
    chain.push(k); s = k.ds; e = k.de;
  }
  return { chain, records: chunks(b, s, e) };
}
export const nodeOf = (b, r) => {
  const m = micros(b, r).find(m => m.chunk === 0x364ca02f && m.id === 3 && m.len === 4);
  return m ? b.readUInt32LE(m.off) : null;
};

// Clone editor controllers BEFORE scripts are attached and BEFORE their positions
// are moved. The normal builder then places them and attaches distinct stock scripts.
export function cloneDefenceControllers(input, copies) {
  if (!copies.length) return input;
  const { chain, records } = objectList(input);
  const used = new Set();
  const scan = (s, e) => { for (const k of chunks(input, s, e)) {
    if (k.c) scan(k.ds, k.de);
    else if (k.t === 0x100100 && k.de - k.ds === 4) used.add(input.readUInt32LE(k.ds));
  } };
  scan(0, input.length);
  let fresh = 345000000;
  const nodes = new Set(records.map(r => nodeOf(input, r)));
  const add = copies.map(({ sourceNode, node }) => {
    if (nodes.has(node)) throw Error(`duplicate building node ${node}`);
    nodes.add(node);
    const r = records.find(r => nodeOf(input, r) === sourceNode);
    const preset = r && micros(input,r).find(m=>m.chunk===0x364ca02f && m.id===2 && m.len===4);
    if (!r || r.t !== 0x40133 || !preset || ![491530012,491530021].includes(input.readUInt32LE(preset.off)))
      throw Error('source is not a defence building controller');
    const ms = micros(input, r);
    if (ms.some(m => m.chunk === 0x255f4723 && m.id === 2)) throw Error('trial requires unscripted editor controllers');
    const copy = Buffer.from(input.subarray(r.p, r.de));
    const remap = new Map();
    const rename = (s, e) => { for (const k of chunks(input, s, e)) {
      if (k.c) rename(k.ds, k.de);
      else if (k.t === 0x100100 && k.de - k.ds === 4) {
        const old = input.readUInt32LE(k.ds);
        while (used.has(fresh)) fresh += 8;
        remap.set(old, fresh); used.add(fresh); copy.writeUInt32LE(fresh, k.ds - r.p); fresh += 8;
      }
    } };
    rename(r.ds, r.de);
    // ScriptableGameObj saves its own pointer separately from PersistClass.
    for (const m of ms.filter(m=>m.chunk===0x255f4723 && m.id===1 && m.len===4)) {
      const old = input.readUInt32LE(m.off);
      if (!remap.has(old)) {
        while (used.has(fresh)) fresh += 8;
        remap.set(old,fresh); used.add(fresh); fresh += 8;
      }
    }
    for (const m of ms) {
      if (m.len !== 4) continue;
      if (remap.has(input.readUInt32LE(m.off))) copy.writeUInt32LE(remap.get(input.readUInt32LE(m.off)), m.off - r.p);
      if (m.chunk === 0x364ca02f && m.id === 3) copy.writeUInt32LE(node, m.off - r.p);
    }
    return copy;
  });
  const bytes = Buffer.concat(add), at = chain.at(-1).de;
  const out = Buffer.concat([input.subarray(0, at), bytes, input.subarray(at)]);
  for (const k of chain) out.writeUInt32LE(((input.readUInt32LE(k.p + 4) + bytes.length) >>> 0), k.p + 4);
  return out;
}

// Preserve the stock building prefix used by collection, but avoid duplicate
// render mesh names in the map hierarchy. One extra of each type is supported.
export function nameExtraShell(copy, prefix, index) {
  const header = chunks(copy,8,copy.length).find(k=>k.t===0x1f);
  if (!header) throw Error('extra shell has no mesh header');
  const name = `${prefix}^X${index}`;
  if (name.length > 15) throw Error('extra shell name too long');
  copy.fill(0,header.ds+8,header.ds+24);
  copy.write(name,header.ds+8,'latin1');
}
