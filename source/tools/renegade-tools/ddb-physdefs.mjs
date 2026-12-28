// ddb-physdefs.mjs - read physics definitions from objects.ddb: name and model (.w3d).
// Source (sourcecode/Code/wwphys/phys.cpp): PHYSDEF_CHUNK_DEFINITION = 0x055ffe07 (name via DefinitionClass),
// PHYSDEF_CHUNK_VARIABLES = 0x055ffe08, micro 0x01 = ModelName (string), micro 0x02 = IsPreLit.
// Usage: node ddb-physdefs.mjs <objects.ddb> <out.csv>
import { readFileSync, writeFileSync } from 'node:fs';
const [file, out] = process.argv.slice(2);
const buf = readFileSync(file);
const DEF = 0x055ffe07, VARS = 0x055ffe08;
function kids(s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = buf.readUInt32LE(p), r = buf.readUInt32LE(p + 4), z = r & 0x7fffffff; if (p + 8 + z > e) break; o.push({ t, s: p + 8, e: p + 8 + z, c: (r & 0x80000000) !== 0 }); p += 8 + z; } return o; }
function micro(s, e) { const m = {}; let q = s; while (q + 2 <= e) { const id = buf.readUInt8(q), z = buf.readUInt8(q + 1); if (q + 2 + z > e) break; m[id] = { s: q + 2, z }; q += 2 + z; } return m; }
function nameIn(s, e, d = 2) {
  for (const k of kids(s, e)) if (k.t === 0x100 && !k.c) { const m = micro(k.s, k.e); if (m[3]) return buf.toString('latin1', m[3].s, m[3].s + m[3].z).replace(/\0+$/, ''); }
  if (d > 0) for (const k of kids(s, e)) if (k.c) { const n = nameIn(k.s, k.e, d - 1); if (n) return n; }
  return null;
}
const rows = [];
(function walk(s, e) {
  for (const k of kids(s, e)) {
    if (k.t === DEF && k.c) {
      const name = nameIn(k.s, k.e) ?? '';
      // the variables chunk is a sibling or nested under the same wrapper: search subtree
      let model = null;
      (function find(a, b, d) { for (const x of kids(a, b)) { if (model) return; if (x.t === VARS && !x.c) { const m = micro(x.s, x.e); if (m[1]) model = buf.toString('latin1', m[1].s, m[1].s + m[1].z).replace(/\0+$/, ''); } else if (x.c && d > 0) find(x.s, x.e, d - 1); } })(k.s, k.e, 4);
      rows.push({ name, model: model ?? '' });
    }
    if (k.c) walk(k.s, k.e);
  }
})(0, buf.length);
const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
writeFileSync(out, 'physdef_name,model\n' + rows.map(r => esc(r.name) + ',' + esc(r.model)).join('\n') + '\n');
console.log(`physics definitions: ${rows.length}, with a model: ${rows.filter(r => r.model).length}`);
console.log('wrote ' + out);
