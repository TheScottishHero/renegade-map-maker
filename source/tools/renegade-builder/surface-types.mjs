// surface-types.mjs - triangle surface types per texture in a terrain .w3d. Each 32-byte TRIANGLE (chunk 0x20) holds 3 vertex indices,
// then a u32 "attributes" = the surface type the game uses for footsteps, effects and damage (Tiberium). Prints, per mesh texture group,
// which surface types its triangles use. Usage: node surface-types.mjs <terrain.w3d> [texture regex]
import { readFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
const [file, texRe] = process.argv.slice(2); const b = readFileSync(file); const re = texRe ? new RegExp(texRe, 'i') : null;
const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const out = {};
for (const m of listMeshes(b)) {
  const ch = kids(m.ds, m.de); const tri = ch.find((k) => k.t === 0x20); if (!tri) continue;
  const tex = []; (function w(s, e) { for (const k of kids(s, e)) { if (k.t === 0x32 && !k.c) tex.push(b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '').toLowerCase()); else if (k.c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(k.t)) w(k.ds, k.de); } })(m.ds, m.de);
  const key = tex.filter((t) => !/\+/.test(t)).join(' ') || '(none)'; if (re && !re.test(key)) continue;
  const types = {}; for (let q = tri.ds; q + 32 <= tri.de; q += 32) { const a = b.readUInt32LE(q + 12); types[a] = (types[a] || 0) + 1; }
  const o = (out[key] = out[key] || {}); for (const [k, v] of Object.entries(types)) o[k] = (o[k] || 0) + v;
}
for (const [k, v] of Object.entries(out)) console.log(k.padEnd(50), JSON.stringify(v));
