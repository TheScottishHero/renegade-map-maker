// mix-write.mjs - write and check MIX1 archives (Renegade packages).
// Layout (OpenW3D docs, .mix page; matches tools\renegade-tools\mix-extract.mjs):
//   header: "MIX1", HeaderOffset u32, NamesOffset u32, reserved u32
//   file data (each file padded to 8 bytes; offsets are archive-relative)
//   directory at HeaderOffset: u32 count, then count x {u32 CRC, u32 Offset, u32 Size}, sorted by CRC
//   name table at NamesOffset: u32 count, then count x {u8 length, char name[length]} (length includes the NUL)
// CRC = CRC32 (poly 0xEDB88320) over the UPPER-CASED name, as in CRC_Stringi (sourcecode\Code\wwlib\realcrc.cpp).
//
// Usage:
//   node mix-write.mjs --check <archive.mix>             read the directory, recompute CRCs from the name table
//   node mix-write.mjs <out.mix> <folder>                pack every file in <folder> (names are the file names)

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crcStringi(name) {
  let crc = 0xffffffff;
  for (const ch of Buffer.from(name.toUpperCase(), 'latin1')) crc = CRC_TABLE[(crc ^ ch) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function writeMix(outFile, entries) {
  // entries: [{ name, data: Buffer }]
  const parts = [];
  const header = Buffer.alloc(16);
  header.write('MIX1', 0, 'latin1');
  let off = 16;
  const dir = [];
  for (const e of entries) {
    const pad = (8 - (off % 8)) % 8;
    if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
    dir.push({ crc: crcStringi(e.name), offset: off, size: e.data.length, name: e.name });
    parts.push(e.data);
    off += e.data.length;
  }
  const pad = (8 - (off % 8)) % 8;
  if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
  dir.sort((a, b) => (a.crc - b.crc) || (a.name < b.name ? -1 : 1));
  const dirBuf = Buffer.alloc(4 + dir.length * 12);
  dirBuf.writeUInt32LE(dir.length, 0);
  dir.forEach((d, i) => { dirBuf.writeUInt32LE(d.crc, 4 + i * 12); dirBuf.writeUInt32LE(d.offset, 8 + i * 12); dirBuf.writeUInt32LE(d.size, 12 + i * 12); });
  const namesOffset = off + dirBuf.length;
  // names: count, then in the same (sorted) order as the directory
  const nameParts = [Buffer.alloc(4)];
  nameParts[0].writeUInt32LE(dir.length, 0);
  for (const d of dir) {
    const nb = Buffer.from(d.name + '\0', 'latin1');
    nameParts.push(Buffer.from([nb.length]), nb);
  }
  const namesBuf = Buffer.concat(nameParts);
  header.writeUInt32LE(off, 4);
  header.writeUInt32LE(namesOffset, 8);
  writeFileSync(outFile, Buffer.concat([header, ...parts, dirBuf, namesBuf]));
  return { files: dir.length, bytes: off + dirBuf.length + namesBuf.length };
}

export function readMixNames(file) {
  const b = readFileSync(file);
  if (b.toString('latin1', 0, 4) !== 'MIX1') throw new Error('not a MIX1 archive');
  const hdr = b.readUInt32LE(4), namesOff = b.readUInt32LE(8);
  const n = b.readUInt32LE(hdr);
  const dir = [];
  for (let i = 0; i < n; i++) dir.push({ crc: b.readUInt32LE(hdr + 4 + i * 12), offset: b.readUInt32LE(hdr + 8 + i * 12), size: b.readUInt32LE(hdr + 12 + i * 12) });
  const names = [];
  let p = namesOff + 4;
  for (let i = 0; i < b.readUInt32LE(namesOff); i++) {
    const len = b[p]; names.push(b.toString('latin1', p + 1, p + len).replace(/\0+$/, '')); p += 1 + len;
  }
  return { dir, names, buf: b };
}

const args = process.argv.slice(2);
if (args[0] === '--check') {
  const { dir, names, buf } = readMixNames(args[1]);
  let bad = 0;
  names.forEach((nm, i) => {
    const crcOk = crcStringi(nm) === dir[i].crc;
    if (!crcOk) bad++;
  });
  // directory is sorted by CRC; names table is in the same order in our writer, but the stock file may differ.
  // Match by CRC instead to be fair.
  const byCrc = new Map(names.map((nm) => [crcStringi(nm), nm]));
  const unmatched = dir.filter((d) => !byCrc.has(d.crc)).length;
  console.log(`${args[1]}: ${dir.length} entries, ${names.length} names, CRC mismatches by position ${bad}, directory entries with no name ${unmatched}`);
  console.log(`first names: ${names.slice(0, 5).join(', ')}`);
} else if (args.length === 2 && args[1].endsWith('.json')) {
  // manifest: [{ "name": "terrain\testhills\testhills.w3d", "path": "C:/..." }]
  const [out, manifest] = args;
  const list = JSON.parse(readFileSync(manifest, 'utf8'));
  const r = writeMix(out, list.map((e) => ({ name: e.name, data: readFileSync(e.path) })));
  console.log();
} else if (args.length === 2) {
  const [out, folder] = args;
  const entries = readdirSync(folder).filter((f) => statSync(join(folder, f)).isFile()).map((f) => ({ name: f, data: readFileSync(join(folder, f)) }));
  const r = writeMix(out, entries);
  console.log(`wrote ${out}: ${r.files} files, ${r.bytes} bytes`);
} else {
  console.error('usage: node mix-write.mjs --check <archive.mix> | <out.mix> <folder>');
  process.exit(1);
}
