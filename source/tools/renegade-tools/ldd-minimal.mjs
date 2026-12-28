// ldd-minimal.mjs - write a minimal level definition file (.ldd) for a map.
// Layout from the stock C&C_Under.ldd: chunk 0x3c51c460 (level info) with micro 0x01 = .lsd filename (NUL-terminated),
// micro 0x02 = 4 bytes (zero in stock), micro 0x03 = 2 bytes (zero in stock). Then chunk 0x3c51c461 (level data, container).
// The stock level data is ~645 KB of save-system chunks; this writes an EMPTY level data container, so it is untested.
// Usage: node ldd-minimal.mjs <out.ldd> <map>.lsd
import { writeFileSync } from 'node:fs';
const [out, lsd] = process.argv.slice(2);
if (!out || !lsd) { console.error('usage: node ldd-minimal.mjs <out.ldd> <map>.lsd'); process.exit(1); }
const micro = (id, d) => Buffer.concat([Buffer.from([id, d.length]), d]);
const body = Buffer.concat([micro(0x01, Buffer.from(lsd + '\0', 'latin1')), micro(0x02, Buffer.alloc(4)), micro(0x03, Buffer.alloc(2))]);
const leaf = (type, b, container) => { const h = Buffer.alloc(8); h.writeUInt32LE(type >>> 0, 0); h.writeUInt32LE(container ? ((b.length | 0x80000000) >>> 0) : b.length, 4); return Buffer.concat([h, b]); };
writeFileSync(out, Buffer.concat([leaf(0x3c51c460, body, false), leaf(0x3c51c461, Buffer.alloc(0), true)]));
console.log(`wrote ${out}: level info -> ${lsd} (body ${body.length} bytes)`);
