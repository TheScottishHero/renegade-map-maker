import { KIT_ROOT } from './kit-root.mjs';
// bones.mjs - list the bones (hierarchy pivots) of W3D models: name, parent, and position in the model (parents applied, rotations ignored).
// Usage: node bones.mjs <model.w3d> [...]   or a regex of archive model names: node bones.mjs --find "^mnref|ref_tib"
import { readFileSync, readdirSync } from 'node:fs';
const A = (KIT_ROOT + '/tools/game-data/Archive/');
function bones(file) {
  const b = readFileSync(file); const out = [];
  const kids = (s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz }); p += 8 + sz; } return o; };
  for (const h of kids(0, b.length).filter((k) => k.t === 0x100)) {
    const piv = kids(h.ds, h.de).find((k) => k.t === 0x102); if (!piv) continue;
    const n = (piv.de - piv.ds) / 60;
    for (let i = 0; i < n; i++) { const o = piv.ds + i * 60; const name = b.toString('latin1', o, o + 16).replace(/\0.*$/, ''); const parent = b.readInt32LE(o + 16); const t = [0, 1, 2].map((j) => b.readFloatLE(o + 20 + j * 4)); out.push({ name, parent, t }); }
  }
  for (const p of out) { let w = [...p.t], q = p.parent; while (q >= 0 && out[q]) { w = w.map((v, j) => v + out[q].t[j]); q = out[q].parent; } p.world = w; }
  return out;
}
let files = process.argv.slice(2);
if (files[0] === '--find') { const re = new RegExp(files[1], 'i'); files = []; for (const d of ['always', 'Always2', 'always3']) for (const f of readdirSync(A + d)) if (/\.w3d$/i.test(f) && re.test(f)) files.push(A + d + '/' + f); }
for (const f of files) { const bs = bones(f); if (!bs.length) continue; console.log('==', f.split('/').pop(), bs.length, 'bones'); for (const p of bs) if (!/^(ROOTTRANSFORM)$/i.test(p.name)) console.log('   ', p.name.padEnd(18), 'at', p.world.map((v) => v.toFixed(1)).join(', ')); }
