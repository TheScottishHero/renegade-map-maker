// lift.mjs - lift editor objects out of a stock Renegade .LVL and write them as a .dyn for another map.
// Blocks are copied byte-for-byte (framing unchanged). Optional offset moves spawn points only
// (the 48-byte Matrix3D in micro-chunk 0x01 of each spawner's variables chunk, position in column 4).
// Node transforms of buildings and spawners are copied as they are (not yet decoded).
//
// Usage:
//   node lift.mjs <source.LVL> <out.dyn> --types 0x50022,0x50023 [--offset x,y,z] [--limit N]
// Types are editor chunk IDs (see EditorChunkIDs.h). 0x50022 = spawner, 0x50023 = building.
// Output is never written over an existing file.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const args = process.argv.slice(2);
const [src, out] = args;
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
if (!src || !out) { console.error('usage: node lift.mjs <source.LVL> <out.dyn> --types 0x50022,0x50023 [--offset x,y,z] [--limit N]'); process.exit(1); }
if (existsSync(out)) { console.error('output exists, not overwriting: ' + out); process.exit(2); }

const types = new Set(opt('--types', '0x50022').split(',').map(t => parseInt(t, 16) >>> 0));
const offset = opt('--offset', '0,0,0').split(',').map(Number);
const limit = Number(opt('--limit', '100000'));
const buf = readFileSync(src);
const SPAWNER = 0x00050022, VARS = 0x10251200;

// Collect top-most blocks of the wanted types (do not descend into a collected block).
const blocks = [];
function walk(start, end) {
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    const isC = (raw & 0x80000000) !== 0;
    const ds = p + 8, de = ds + size;
    if (de > end) throw new Error(`chunk ${type.toString(16)} at ${p} overruns its parent`);
    if (types.has(type) && isC) { blocks.push({ type, off: p, total: 8 + size }); }
    else if (isC) walk(ds, de);
    p = de;
  }
}
walk(0, buf.length);
const chosen = blocks.slice(0, limit);

// Copy a block; for spawners, shift spawn point matrices by the offset.
function copyBlock(b) {
  const copy = Buffer.from(buf.subarray(b.off, b.off + b.total));
  if (b.type !== SPAWNER || offset.every(v => v === 0)) return copy;
  // find the variables chunk inside this block (any depth) and shift its micro-chunk 0x01 matrices
  const end = copy.length;
  (function shift(start, stop) {
    let p = start;
    while (p + 8 <= stop) {
      const type = copy.readUInt32LE(p);
      const raw = copy.readUInt32LE(p + 4);
      const size = raw & 0x7fffffff;
      const isC = (raw & 0x80000000) !== 0;
      const ds = p + 8, de = ds + size;
      if (type === VARS && !isC) {
        let q = ds;
        while (q + 2 <= de) {
          const id = copy.readUInt8(q), sz = copy.readUInt8(q + 1);
          if (q + 2 + sz > de) break;
          if (id === 0x01 && sz === 48) {
            for (const [i, axis] of [[3, 0], [7, 1], [11, 2]]) {
              const at = q + 2 + i * 4;
              copy.writeFloatLE(copy.readFloatLE(at) + offset[axis], at);
            }
          }
          q += 2 + sz;
        }
      }
      if (isC) shift(ds, de);
      p = de;
    }
  })(0, end);
  return copy;
}

function header(type, size, container) {
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE(((size & 0x7fffffff) | (container ? 0x80000000 : 0)) >>> 0, 4);
  return h;
}

const parts = chosen.map(copyBlock);
const list = Buffer.concat(parts);
const sub101 = Buffer.concat([header(0x00000101, list.length, true), list]);
const root = Buffer.concat([header(0x00000100, 0, false), sub101]);
const dyn = Buffer.concat([header(0x00050009, root.length, true), root]);
writeFileSync(out, dyn);
const counts = {};
for (const b of chosen) counts[b.type.toString(16)] = (counts[b.type.toString(16)] || 0) + 1;
console.log(`wrote ${out} (${dyn.length} bytes) from ${src}`);
console.log('lifted: ' + JSON.stringify(counts) + '  offset=' + offset.join(','));
