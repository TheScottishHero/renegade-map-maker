import { KIT_ROOT } from './kit-root.mjs';
// ldd-ladders.mjs - write ladder climb objects into a level's dynamic data (.ldd), cloned from mission M01's own records.
// Decoded 22 Nov (ladder-survey.mjs): a ladder = two Transition objects, class 0x40124, preset 959 "Ladder Bottom" / 960 "Ladder Top".
// Record: 0x100100 persist id, 0x100101 > { 0x4247a3a6 > 0x364ca02f (micro 2 preset, micro 3 node 0), 0x4247a3a7 micro 1 = 3x4 transform }.
// No physics entry and no scripts. addLadders(ldd, objects) objects: [{ preset: 959|960, transform: 12 floats }] (design-gen ladderObjects)
import { readMix } from './mix-lib.mjs';
const OBJ = [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5];
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function chainOf(b, ids) { const out = []; let s = 0, e = b.length; for (const id of ids) { const k = kids(b, s, e).find((x) => x.t === id); if (!k) break; out.push(k); s = k.ds; e = k.de; } return out; }
// every ladder climb object a mission places: { preset: 959 bottom | 960 top, transform } in that mission's world coordinates
export function ladderRecords(from = 'M01') {
  const b = readMix(`${KIT_ROOT}/InstallDisk/Data/${from}.mix`).entries.find((x) => /.ldd$/i.test(x.name)).data;
  const chain = chainOf(b, OBJ);
  if (chain.length < OBJ.length) return [];
  const out = [];
  for (const r of kids(b, chain.at(-1).ds, chain.at(-1).de).filter((x) => x.t === 0x40124)) {
    const o = {};
    (function walk(s, e) {
      for (const c of kids(b, s, e)) {
        if (b.readUInt32LE(c.p + 4) >>> 31) { walk(c.ds, c.de); continue; }
        for (let q = c.ds; q + 2 <= c.de; q += 2 + b[q + 1]) {
          if (c.t === 0x364ca02f && b[q] === 2 && b[q + 1] === 4) o.preset = b.readUInt32LE(q + 2);
          if (c.t === 0x4247a3a7 && b[q] === 1 && b[q + 1] === 48) o.transform = Array.from({ length: 12 }, (_, i) => b.readFloatLE(q + 2 + i * 4));
        }
      }
    })(r.ds, r.de);
    if ((o.preset === 959 || o.preset === 960) && o.transform) out.push(o);
  }
  return out;
}

function templates() {
  const b = readMix((KIT_ROOT + '/InstallDisk/Data/M01.mix')).entries.find((x) => /\.ldd$/i.test(x.name)).data;
  const L = chainOf(b, OBJ).pop(); const t = {};
  for (const r of kids(b, L.ds, L.de).filter((x) => x.t === 0x40124)) {
    let preset = null, tOff = null;
    (function w(c) { if (!c.c) { let q = c.ds; while (q + 2 <= c.de) { const id = b[q], len = b[q + 1]; if (c.t === 0x364ca02f && id === 2 && len === 4) preset = b.readUInt32LE(q + 2); if (c.t === 0x4247a3a7 && id === 1 && len === 48) tOff = q + 2 - r.p; q += 2 + len; } return; } for (const x of kids(b, c.ds, c.de)) w(x); })(r);
    if (preset && tOff && !t[preset]) t[preset] = { raw: Buffer.from(b.subarray(r.p, r.de)), tOff };
  }
  return t;
}
export function addLadders(ldd, objects, persistBase = 310000000) {
  if (!objects.length) return { data: ldd, added: 0 };
  const T = templates(); let id = persistBase; const add = [];
  for (const o of objects) {
    const tp = T[o.preset]; if (!tp) throw new Error('no M01 template for ladder preset ' + o.preset);
    const c = Buffer.from(tp.raw); o.transform.forEach((v, i) => c.writeFloatLE(v, tp.tOff + i * 4));
    const per = kids(c, 8, c.length).find((k) => k.t === 0x100100); if (per) { c.writeUInt32LE(id, per.ds); }
    // 13 Dec 2026 (Faultline places: every ladder kept the template's object ID 0 -> ID collision check failed the package).
    // Give each ladder its own object ID in the 0x364ca02f definition chunk (micro field 3, 4 bytes), next to its persist ID.
    (function setObjId(s0, e0) { for (const k of kids(c, s0, e0)) {
      if (k.t === 0x364ca02f) { let q = k.ds; while (q + 2 <= k.de) { if (c[q] === 3 && c[q + 1] === 4) c.writeUInt32LE(id + 1, q + 2); q += 2 + c[q + 1]; } }
      else if (k.c) setObjId(k.ds, k.de);
    } })(8, c.length);
    id += 8;
    add.push(c);
  }
  const body = Buffer.concat(add), anc = chainOf(ldd, OBJ), at = anc[anc.length - 1].de;
  const out = Buffer.concat([ldd.subarray(0, at), body, ldd.subarray(at)]);
  for (const k of anc) { const raw = out.readUInt32LE(k.p + 4); out.writeUInt32LE((((raw & 0x7fffffff) + body.length) | (raw & 0x80000000)) >>> 0, k.p + 4); }
  return { data: out, added: add.length };
}
