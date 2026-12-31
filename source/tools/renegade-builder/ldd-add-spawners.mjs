// ldd-add-spawners.mjs - ADD spawners (weapon / health / armour / random crate / gun emplacement) to a level's dynamic data (.ldd) (22 Nov).
// Spawners live in 0x3c51c461 > 0x40000 > 0x36a82ea9, one 0x3c7f891d wrapper each: an empty 0x3c7f88cd + the record 0x3c7f88ce with
// micros 1 node id, 2 transform (48 bytes, row-major 3x4, translation at +12/+28/+44), 3 preset (spawner definition id), 4, 5, 6,
// 7 spawn point transform (REPEATED: one per spawn point; the spawner picks one AT RANDOM each time), 9 a second transform.
// The game picks the object from the definition's preset POOL (catalog/spawner-defs.csv): CnC_Spawner_Crate_Weapon = random weapon,
// CnC_Spawner_Crate = ammo/money, MP_Health+025/050/100, MP_Armor+..., MP_Weapon_*, CnC_Spawner_Gun/Cannon/Rocket_Emplacement (enterable).
// addSpawners(ldd, [{ preset: id, node, pos:[x,y,z], points:[[x,y,z]...] }]) -> { data, added }. A wrapper of the level is the template.
const LIST = [0x3c51c461, 0x40000, 0x36a82ea9];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const chain = (b) => { const out = []; let s = 0, e = b.length; for (const id of LIST) { const k = kids(b, s, e).find((x) => x.t === id); if (!k) return null; out.push(k); s = k.ds; e = k.de; } return out; };
const hdr = (t, len, cont) => { const h = Buffer.alloc(8); h.writeUInt32LE(t, 0); h.writeUInt32LE((len | (cont ? 0x80000000 : 0)) >>> 0, 4); return h; };
const turned = (p, deg) => { const m = mat(p), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); [[0, c], [4, -s], [16, s], [20, c]].forEach(([o, v]) => m.writeFloatLE(v, o)); return m; };   // 28 Dec: a parked car faces along its street
const mat = (p) => { const m = Buffer.alloc(48); [1, 0, 0, p[0], 0, 1, 0, p[1], 0, 0, 1, p[2]].forEach((v, i) => m.writeFloatLE(v, i * 4)); return m; };
export function addSpawners(ldd, items) {
  const ch = chain(ldd); if (!ch) throw new Error('no spawner list (0x36a82ea9) in this level');
  const list = ch[2], wraps = kids(ldd, list.ds, list.de).filter((k) => k.t === 0x3c7f891d); if (!wraps.length) throw new Error('no spawner to use as a template');
  const tw = wraps[0], tr = kids(ldd, tw.ds, tw.de).find((k) => k.t === 0x3c7f88ce), pre = kids(ldd, tw.ds, tw.de).filter((k) => k.t !== 0x3c7f88ce);
  // template micros, in order
  const mic = []; for (let q = tr.ds; q + 2 <= tr.de;) { const id = ldd[q], len = ldd[q + 1]; mic.push({ id, data: Buffer.from(ldd.subarray(q + 2, q + 2 + len)) }); q += 2 + len; }
  const parts = [];
  for (const it of items) {
    const body = []; let pointsDone = false;
    for (const m of mic) {
      if (m.id === 1) body.push(Buffer.from([1, 4]), (() => { const x = Buffer.alloc(4); x.writeUInt32LE(it.node); return x; })());
      else if (m.id === 2 || m.id === 9) body.push(Buffer.from([m.id, 48]), turned(it.pos, it.deg ?? 0));
      else if (m.id === 3) body.push(Buffer.from([3, 4]), (() => { const x = Buffer.alloc(4); x.writeUInt32LE(it.preset); return x; })());
      else if (m.id === 7) { if (pointsDone) continue; pointsDone = true; for (const p of it.points && it.points.length ? it.points : [it.pos]) body.push(Buffer.from([7, 48]), turned(p, it.deg ?? 0)); }
      else if (m.id === 5 && it.first) { const x = Buffer.alloc(4); x.writeFloatLE(it.first); body.push(Buffer.from([5, 4]), x); }   // seconds until it gives something for the first time
      else body.push(Buffer.from([m.id, m.data.length]), m.data);
    }
    const rec = Buffer.concat(body), preBuf = Buffer.concat(pre.map((k) => ldd.subarray(k.p, k.de)));
    const inner = Buffer.concat([preBuf, hdr(0x3c7f88ce, rec.length, false), rec]);
    parts.push(Buffer.concat([hdr(0x3c7f891d, inner.length, true), inner]));
  }
  const add = Buffer.concat(parts), at = list.de, out = Buffer.concat([ldd.subarray(0, at), add, ldd.subarray(at)]);
  for (const k of ch) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + add.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return { data: out, added: items.length };
}
