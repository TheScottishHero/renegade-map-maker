// ldd-move-buildings.mjs - move building records in a level's dynamic data (.ldd), in place (same file size).
// Works on a COPY: writes a new file, never edits the input.
// Building record (verified on stock C&C_Under.ldd, see ldd-buildings.mjs):
//   parent chunk 0x0C56BD30 (body 190 or 196 bytes): u32 preset ID at body offset 29, u32 node ID at body offset 35
//   sibling chunk 0x0C56BD31: micro 0x01 position (3 floats), micro 0x03 collection sphere (cx, cy, cz, radius)
// Moving a building changes micro 0x01 and shifts the sphere centre by the same offset (radius unchanged).
// Usage: node ldd-move-buildings.mjs <in.ldd> <out.ldd> <moves.json>
//   moves.json: [{ "node": 1563414, "x": -185.4, "y": -53.7, "z": 7.3 }, ...]   (node = LVL node ID of the building)
import { readFileSync, writeFileSync } from 'node:fs';

const [inFile, outFile, movesFile] = process.argv.slice(2);
if (!movesFile) { console.error('usage: node ldd-move-buildings.mjs <in.ldd> <out.ldd> <moves.json>'); process.exit(1); }
const PARENT = 0x0c56bd30, VARS = 0x0c56bd31;
const buf = Buffer.from(readFileSync(inFile));
const moves = JSON.parse(readFileSync(movesFile, 'utf8'));
const byNode = new Map(moves.map((m) => [m.node, m]));
const done = new Set();

for (let p = 0; p + 8 <= buf.length; p++) {
  if (buf.readUInt32LE(p) !== PARENT) continue;
  const psz = buf.readUInt32LE(p + 4) & 0x7fffffff;
  let node = null;
  for (let q = p + 8 + 35; q + 4 <= p + 8 + psz && node === null; q++) {
    // node ID at body offset 35 (verified); guard by checking the expected offset only
    if (q === p + 8 + 35) node = buf.readUInt32LE(q);
  }
  const m = byNode.get(node);
  if (!m) continue;
  const v = p + 8 + psz;
  if (v + 8 > buf.length || buf.readUInt32LE(v) !== VARS) { console.error(`building ${node}: no variables sibling at ${v}`); process.exit(2); }
  const vsz = buf.readUInt32LE(v + 4) & 0x7fffffff;
  let r = v + 8; const end = v + 8 + vsz; let oldPos = null;
  while (r + 2 <= end) {
    const id = buf[r], sz = buf[r + 1], d = r + 2;
    if (id === 1 && sz === 12) {
      oldPos = [0, 4, 8].map((o) => buf.readFloatLE(d + o));
      buf.writeFloatLE(m.x, d); buf.writeFloatLE(m.y, d + 4); buf.writeFloatLE(m.z, d + 8);
    }
    if (id === 3 && sz === 16 && oldPos) {
      const dx = m.x - oldPos[0], dy = m.y - oldPos[1], dz = m.z - oldPos[2];
      buf.writeFloatLE(buf.readFloatLE(d) + dx, d); buf.writeFloatLE(buf.readFloatLE(d + 4) + dy, d + 4); buf.writeFloatLE(buf.readFloatLE(d + 8) + dz, d + 8);
    }
    r += 2 + sz;
  }
  if (!oldPos) { console.error(`building ${node}: no position micro-chunk`); process.exit(3); }
  done.add(node);
  console.log(`node ${node}: (${oldPos.map((x) => x.toFixed(2)).join(', ')}) -> (${m.x}, ${m.y}, ${m.z})`);
}
const missing = moves.filter((m) => !done.has(m.node)).map((m) => m.node);
if (missing.length) { console.error(`not found in LDD: ${missing.join(', ')}`); process.exit(4); }
writeFileSync(outFile, buf);
console.log(`wrote ${outFile}: ${done.size} building(s) moved, same size (${buf.length} bytes)`);
