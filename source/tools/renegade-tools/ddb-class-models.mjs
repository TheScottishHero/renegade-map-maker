// ddb-class-models.mjs - structural model links: for each game-object definition chunk of a class, collect the
// .w3d paths found inside that chunk's own byte range. No name matching.
// Usage: node ddb-class-models.mjs <objects.ddb> <class> <out.csv>
//   class = vehicle | soldier | building | weapon | ammo | powerup | spawner
import { readFileSync, writeFileSync } from 'node:fs';

const [file, cls, out] = process.argv.slice(2);
const CHUNK = { vehicle: 0x40129, soldier: 0x4010f, building: 0x40134, weapon: 0x40127, ammo: 0x40128, powerup: 0x40107, spawner: 0x40121 };
if (!file || !out || !CHUNK[cls]) { console.error('usage: node ddb-class-models.mjs <objects.ddb> <class> <out.csv>'); process.exit(1); }
const buf = readFileSync(file);
const target = CHUNK[cls];

function kids(start, end) {
  const out = []; let p = start;
  while (p + 8 <= end) {
    const t = buf.readUInt32LE(p), r = buf.readUInt32LE(p + 4), s = r & 0x7fffffff, c = (r & 0x80000000) !== 0;
    if (p + 8 + s > end) break;
    out.push({ type: t, start: p + 8, end: p + 8 + s, container: c }); p += 8 + s;
  }
  return out;
}
const W3D = /[A-Za-z0-9_\\\/ .+&\-]{3,200}\.w3d/gi;
function w3dIn(start, end) {
  const s = buf.toString('latin1', start, end), res = [];
  let m; W3D.lastIndex = 0;
  while ((m = W3D.exec(s))) res.push(m[0].replace(/^[^A-Za-z]+/, '').trim());
  return [...new Set(res)];
}
// Name = micro 0x03 inside the chunk's own variables (searched shallowly, depth 2)
function nameOf(start, end, depth = 2) {
  for (const k of kids(start, end)) {
    if (k.type === 0x100 && !k.container) {
      let q = k.start;
      while (q + 2 <= k.end) { const m = buf.readUInt8(q), sz = buf.readUInt8(q + 1); if (q + 2 + sz > k.end) break; if (m === 3) return buf.toString('latin1', q + 2, q + 2 + sz).replace(/\0+$/, ''); q += 2 + sz; }
    }
  }
  if (depth > 0) for (const k of kids(start, end)) if (k.container) { const n = nameOf(k.start, k.end, depth - 1); if (n) return n; }
  return null;
}

const rows = [];
(function walk(start, end) {
  for (const k of kids(start, end)) {
    if (k.type === target && k.container) {
      const name = nameOf(k.start, k.end) ?? '';
      const paths = w3dIn(k.start, k.end);
      rows.push({ name, paths });
    }
    if (k.container) walk(k.start, k.end);
  }
})(0, buf.length);

const esc = v => '"' + String(v).replace(/"/g, '""') + '"';
const lines = ['name,model_count,models'];
for (const r of rows) lines.push([esc(r.name), r.paths.length, esc(r.paths.join(' | '))].join(','));
writeFileSync(out, lines.join('\n') + '\n', 'utf8');
const withModel = rows.filter(r => r.paths.length).length;
console.log(`${cls}: definitions ${rows.length}, with a .w3d inside their own range ${withModel}`);
console.log('wrote ' + out);
