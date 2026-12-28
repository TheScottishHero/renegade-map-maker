import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// lsd-terrain.mjs - write a minimal static level file (.lsd) that places one terrain definition.
// Built by cloning the stock terrain record from C&C_Under.lsd and changing only its definition ID.
// Record (stock, offset 276525 in c&c_under.lsd): 0x101 container { 0x104 (36 bytes), 0x103 (empty) }.
// The definition ID is the u32 at body offset 32 of the 0x104 record (5387 in the stock file, 5388 for the includes).
// The static objects list is 0x20000 > 0x4433220 > 0x4500 > 0x104 { 0x1 (count), records... }
// (chunk layout from the static save code: pscene_saveload.cpp Save_Static_Objects; wwphys/staticphys.cpp).
// STATUS: structurally verified against the stock file only. Not loaded in game yet.
//
// Usage:
//   node lsd-terrain.mjs --selftest                    clone stock record, set ID back to 5387, compare bytes
//   node lsd-terrain.mjs <out.lsd> <definitionId>

import { readFileSync, writeFileSync } from 'node:fs';

const STOCK = (KIT_ROOT + '/tools/map-system/stock/C&C_Under/c&c_under.lsd');
const RECORD_OFFSET = 276525; // 0x101 record holding definition 5387 (verified)

function chunk(type, children, container = true) {
  const body = Buffer.concat(children);
  const h = Buffer.alloc(8);
  h.writeUInt32LE(type >>> 0, 0);
  h.writeUInt32LE(container ? ((body.length | 0x80000000) >>> 0) : body.length, 4);
  return Buffer.concat([h, body]);
}
const u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0, 0); return b; };

function stockRecord() {
  const b = readFileSync(STOCK);
  const size = b.readUInt32LE(RECORD_OFFSET + 4) & 0x7fffffff; // body size of the 0x101 record
  return Buffer.from(b.subarray(RECORD_OFFSET, RECORD_OFFSET + 8 + size));
}

// set the definition ID in a copied record (the 0x104 child's body offset 32)
export function setRecordId(record, id) {
  const out = Buffer.from(record);
  const kidOff = 8; // first child header inside the 0x101 record
  if (out.readUInt32LE(kidOff) !== 0x104) throw new Error('unexpected record layout');
  out.writeUInt32LE(id >>> 0, kidOff + 8 + 32);
  return out;
}

export function lsdWithTerrain(id) {
  const rec = setRecordId(stockRecord(), id);
  const count = chunk(0x1, [u32(1)], false);
  return chunk(0x20000, [chunk(0x4433220, [chunk(0x4500, [chunk(0x104, [count, rec])])])]);
}

const args = process.argv.slice(2);
if (args[0] === '--selftest') {
  const rec = stockRecord();
  const back = setRecordId(rec, 5387);
  const same = Buffer.compare(back, rec) === 0;
  console.log(`record ${rec.length} bytes; ID already 5387 -> ${same ? 'unchanged, as expected' : 'CHANGED'}`);
  const probe = setRecordId(rec, 900000001);
  console.log(`new ID 900000001 written at offset 48 (hex ${probe.readUInt32LE(48).toString(16)}); bytes changed: ${[...probe].filter((v, i) => v !== rec[i]).length}`);
  const file = lsdWithTerrain(900000001);
  console.log(`candidate lsd ${file.length} bytes`);
} else if (args.length === 2) {
  const out = args[0], id = Number(args[1]);
  writeFileSync(out, lsdWithTerrain(id));
  console.log(`wrote ${out}: static terrain record, definition ${id}`);
} else {
  console.error('usage: node lsd-terrain.mjs --selftest | <out.lsd> <definitionId>');
  process.exit(1);
}
