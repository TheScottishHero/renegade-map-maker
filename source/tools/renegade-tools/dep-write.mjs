import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// dep-write.mjs - read/write a map dependency list (.dep).
// Layout from the stock C&C_Under.dep (verified: all 7,908 bytes consumed):
//   header: u32 0x04020527, u32 body size
//   body: entries of { u8 id = 1, u8 length, char name[length] (NUL-terminated) }
// Stock list = 478 entries: 405 asset names and 73 extension-only entries (e.g. ".w3d").
// Usage:
//   node dep-write.mjs --read <file.dep>             list names
//   node dep-write.mjs --selftest                    stock list parses fully
//   node dep-write.mjs <out.dep> <name> [name...]    write a list of asset names
import { readFileSync, writeFileSync } from 'node:fs';
const STOCK = (KIT_ROOT + '/tools/map-system/stock/C&C_Under/c&c_under.dep');

export function parseDep(buf) {
  const size = buf.readUInt32LE(4);
  const names = []; let p = 8; const end = 8 + size;
  while (p + 2 <= end) {
    const id = buf[p], len = buf[p + 1];
    if (id !== 1 || p + 2 + len > end) throw new Error(`bad dep entry at ${p}`);
    names.push(buf.toString('latin1', p + 2, p + 2 + len).replace(/\0$/, ''));
    p += 2 + len;
  }
  return { names, consumed: p, size: end };
}
export function writeDepBuf(names) {
  const parts = names.map((n) => { const s = Buffer.from(n + '\0', 'latin1'); return Buffer.concat([Buffer.from([1, s.length]), s]); });
  const body = Buffer.concat(parts);
  const h = Buffer.alloc(8); h.writeUInt32LE(0x04020527, 0); h.writeUInt32LE(body.length, 4);
  return Buffer.concat([h, body]);
}

const args = process.argv.slice(2);
if (args[0] === '--selftest') {
  const r = parseDep(readFileSync(STOCK));
  const rebuilt = writeDepBuf(r.names);
  const same = Buffer.compare(rebuilt, readFileSync(STOCK)) === 0;
  console.log(`stock: ${r.names.length} entries, consumed ${r.consumed} of ${r.size + 8}; rebuilt from names: ${same ? 'IDENTICAL' : 'differs (extension-only entries kept as names)'}`);
} else if (args[0] === '--read') {
  console.log(parseDep(readFileSync(args[1])).names.join('\n'));
} else if (args.length >= 2) {
  writeFileSync(args[0], writeDepBuf(args.slice(1)));
  console.log(`wrote ${args[0]}: ${args.length - 1} entries`);
} else {
  console.error('usage: node dep-write.mjs --selftest | --read <file> | <out.dep> <name>...');
  process.exit(1);
}
