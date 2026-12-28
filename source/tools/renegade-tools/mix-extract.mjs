// mix-extract.mjs - list or extract members of a Renegade MIX1 archive (read-only on the source).
// Format (from sourcecode\Code\wwlib\mixfile.cpp): "MIX1", uint32 header_offset, uint32 names_offset.
// At header_offset: uint32 count, then count x {uint32 CRC, uint32 Offset, uint32 Size}.
// Offsets are absolute file offsets. At names_offset: uint32 count, then per name: uint8 length + bytes.
// Name i corresponds to index entry i (verified: entry 0 is 'DDS ' and name 0 is a .dds file).
// Usage:
//   node mix-extract.mjs <file.mix> --list
//   node mix-extract.mjs <file.mix> <outDir> [namePattern]   (pattern is a case-insensitive substring)
// Output folder must be new or empty; the archive is never modified.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const [mixPath, arg2, arg3] = process.argv.slice(2);
if (!mixPath) { console.error('usage: node mix-extract.mjs <file.mix> --list | <outDir> [pattern]'); process.exit(1); }
const buf = readFileSync(mixPath);
if (buf.toString('ascii', 0, 4) !== 'MIX1') { console.error('not a MIX1 archive'); process.exit(2); }

const hdr = buf.readUInt32LE(4);
const namesOff = buf.readUInt32LE(8);
const count = buf.readUInt32LE(hdr);
const entries = [];
for (let i = 0; i < count; i++) {
  const o = hdr + 4 + i * 12;
  entries.push({ crc: buf.readUInt32LE(o), offset: buf.readUInt32LE(o + 4), size: buf.readUInt32LE(o + 8) });
}
const nameCount = buf.readUInt32LE(namesOff);
if (nameCount !== count) { console.error(`name count ${nameCount} != entry count ${count}; stopping`); process.exit(3); }
const names = [];
let p = namesOff + 4;
for (let i = 0; i < nameCount; i++) {
  const len = buf.readUInt8(p);
  names.push(buf.toString('ascii', p + 1, p + 1 + len).replace(/\0+$/, ''));
  p += 1 + len;
}

// Sanity: every entry must lie inside the file.
const bad = entries.filter(e => e.offset + e.size > buf.length);
if (bad.length) { console.error(`${bad.length} entries run past end of file; stopping`); process.exit(4); }

if (arg2 === '--list') {
  entries.forEach((e, i) => {
    const magic = buf.toString('ascii', e.offset, e.offset + 4).replace(/[^\x20-\x7e]/g, '.');
    console.log(`${String(i).padStart(3)}  ${String(e.size).padStart(9)}  ${magic.padEnd(4)}  ${names[i]}`);
  });
  console.log(`# ${count} entries in ${basename(mixPath)}`);
  process.exit(0);
}

const outDir = arg2;
const pattern = (arg3 || '').toLowerCase();
mkdirSync(outDir, { recursive: true });
if (readdirSync(outDir).length && !pattern) { console.error('output folder is not empty; stopping'); process.exit(5); }
let written = 0;
entries.forEach((e, i) => {
  if (pattern && !names[i].toLowerCase().includes(pattern)) return;
  const safe = names[i].replace(/[\\/:*?"<>|]/g, '_');
  writeFileSync(join(outDir, safe), buf.subarray(e.offset, e.offset + e.size));
  written++;
});
console.log(`wrote ${written} file(s) from ${basename(mixPath)} to ${outDir}`);
