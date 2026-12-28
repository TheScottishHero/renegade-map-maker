// list-level-objects.mjs (7 Dec 2026): lists every physics object in a built level's .ldd: model name and position.
// Layout found by probe (offline13 level.ldd): 0x3c51c461 > 0x20050 > 0x7001 > 0x890100 > 0x890101 > ... > 0x555040 leaf.
// The leaf holds the model name as a length-prefixed string, then a row-major 3x4 transform (rows: r0 r1 r2 tx, r3 r4 r5 ty, r6 r7 r8 tz).
// Usage: node list-level-objects.mjs <level.ldd> [--model dsp_rock]
import fs from 'node:fs';

function kids(b, s, e) {
  const o = []; let p = s;
  while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff, c = (raw & 0x80000000) !== 0; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c, sz }); p += 8 + sz; }
  return o;
}
function findAll(b, s, e, id, out = []) { for (const k of kids(b, s, e)) { if (k.t === id) out.push(k); if (k.c) findAll(b, k.ds, k.de, id, out); } return out; }

// Name: first length-prefixed ASCII run, cut at the null terminator.
function readName(b, s, e) {
  for (let q = s; q < e - 2; q++) {
    const n = b[q];
    if (n >= 3 && n <= 30 && q + 1 + n <= e) {
      const str = b.toString('latin1', q + 1, q + 1 + n).split(String.fromCharCode(0))[0];
      if (/^[A-Za-z][A-Za-z0-9_]+$/.test(str)) return { name: str, end: q + 1 + n };
    }
  }
  return null;
}
// Transform: 12 floats after the name. Rotation entries must be within [-1,1]; translation within the map.
function readTransform(b, from, e) {
  for (let o = from; o + 48 <= e; o += 1) {
    const f = []; for (let i = 0; i < 12; i++) f.push(b.readFloatLE(o + i * 4));
    const rot = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => f[i]);
    const pos = [3, 7, 11].map((i) => f[i]);
    if (rot.every((v) => Number.isFinite(v) && Math.abs(v) <= 1.001) && pos.every((v) => Number.isFinite(v) && Math.abs(v) < 3000) && rot.some((v) => Math.abs(v) > 0.5)) {
      return { pos: pos.map((v) => +v.toFixed(2)), rot: rot.map((v) => +v.toFixed(3)) };
    }
  }
  return null;
}

export function listObjects(buf) {
  const objs = [];
  for (const L of findAll(buf, 0, buf.length, 0x555040)) {
    const nm = readName(buf, L.ds, L.de);
    if (!nm) continue;
    const tr = readTransform(buf, nm.end, L.de);
    objs.push({ model: nm.name, at: tr ? tr.pos : null, rot: tr ? tr.rot : null });
  }
  return objs;
}

if (process.argv[1] && /list-level-objects\.mjs$/.test(process.argv[1])) {
  const [file, flag, val] = process.argv.slice(2);
  const objs = listObjects(fs.readFileSync(file));
  const shown = flag === '--model' ? objs.filter((o) => o.model.toLowerCase().includes(String(val).toLowerCase())) : objs;
  console.log(`OBJECTS: ${objs.length}, with position: ${objs.filter((o) => o.at).length}`);
  for (const o of shown) console.log(`${o.model.padEnd(28)} at ${o.at ? o.at.join(', ') : 'NO TRANSFORM'}`);
}
