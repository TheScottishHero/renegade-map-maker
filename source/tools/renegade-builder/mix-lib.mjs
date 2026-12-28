// mix-lib.mjs - read and write MIX1 archives as a library (no command-line side effects).
// Same layout as renegade-tools/mix-write.mjs. readMix pairs each directory entry with its name by CRC,
// so it stays correct even when the name table is in a different order from the directory.
import { readFileSync, writeFileSync } from 'node:fs';

const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crcStringi(name) {
  let crc = 0xffffffff;
  for (const ch of Buffer.from(name.toUpperCase(), 'latin1')) crc = CRC_TABLE[(crc ^ ch) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// -> { entries: [{ name, data }], unnamed: number }   (entries in directory order)
export function readMix(file) {
  const b = readFileSync(file);
  if (b.toString('latin1', 0, 4) !== 'MIX1') throw new Error('not a MIX1 archive');
  const hdr = b.readUInt32LE(4), namesOff = b.readUInt32LE(8);
  const n = b.readUInt32LE(hdr);
  const dir = [];
  for (let i = 0; i < n; i++) dir.push({ crc: b.readUInt32LE(hdr + 4 + i * 12), offset: b.readUInt32LE(hdr + 8 + i * 12), size: b.readUInt32LE(hdr + 12 + i * 12) });
  const byCrc = new Map();
  let p = namesOff + 4;
  for (let i = 0; i < b.readUInt32LE(namesOff); i++) {
    const len = b[p]; const nm = b.toString('latin1', p + 1, p + len).replace(/\0+$/, ''); byCrc.set(crcStringi(nm), nm); p += 1 + len;
  }
  let unnamed = 0;
  const entries = dir.map((d) => {
    const name = byCrc.get(d.crc);
    if (name === undefined) unnamed++;
    return { name: name ?? `unnamed_${d.crc.toString(16)}`, crc: d.crc, data: Buffer.from(b.subarray(d.offset, d.offset + d.size)) };
  });
  return { entries, unnamed };
}

export function writeMix(outFile, entries) {
  const parts = [];
  const header = Buffer.alloc(16);
  header.write('MIX1', 0, 'latin1');
  let off = 16;
  const dir = [];
  for (const e of entries) {
    const pad = (8 - (off % 8)) % 8;
    if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
    dir.push({ crc: e.crc ?? crcStringi(e.name), offset: off, size: e.data.length, name: e.name });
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
  const nameParts = [Buffer.alloc(4)];
  nameParts[0].writeUInt32LE(dir.length, 0);
  for (const d of dir) { const nb = Buffer.from(d.name + '\0', 'latin1'); nameParts.push(Buffer.from([nb.length]), nb); }
  const namesBuf = Buffer.concat(nameParts);
  header.writeUInt32LE(off, 4);
  header.writeUInt32LE(namesOffset, 8);
  writeFileSync(outFile, Buffer.concat([header, ...parts, dirBuf, namesBuf]));
  return { files: dir.length, bytes: off + dirBuf.length + namesBuf.length };
}

// Locate one named entry inside a MIX1 buffer: { offset, size } or null. Used for in-place patching (no repack).
export function findEntry(buf, name) {
  const hdr = buf.readUInt32LE(4), namesOff = buf.readUInt32LE(8);
  const n = buf.readUInt32LE(hdr);
  const want = crcStringi(name);
  for (let i = 0; i < n; i++) {
    if (buf.readUInt32LE(hdr + 4 + i * 12) === want) return { offset: buf.readUInt32LE(hdr + 8 + i * 12), size: buf.readUInt32LE(hdr + 12 + i * 12) };
  }
  return null;
}
