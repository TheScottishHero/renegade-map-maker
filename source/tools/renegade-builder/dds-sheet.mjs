// dds-sheet.mjs (26 Nov 2026): decode DXT1/DXT3/DXT5 DDS files (top mip only) and tile them into one PNG so the stock baked blend textures (mp_under+_N.dds) can be looked at in a single picture.
// Usage: node dds-sheet.mjs <out.png> <cols> <file1.dds> <file2.dds> ...      (each tile 256 px, scaled by nearest neighbour when the source differs)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const [out, colsArg, ...files] = process.argv.slice(2); const cols = +colsArg || 4, T = 256;
const c565 = (v) => [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31];
function decode(buf) { const h = buf.readUInt32LE(12), w = buf.readUInt32LE(16), fourcc = buf.toString('ascii', 84, 88); const px = Buffer.alloc(w * h * 4); let p = 128; const bs = fourcc === 'DXT1' ? 8 : 16;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4) { let ap = null; if (bs === 16) { ap = buf.subarray(p, p + 8); p += 8; } const c0 = buf.readUInt16LE(p), c1 = buf.readUInt16LE(p + 2), idx = buf.readUInt32LE(p + 4); p += 8; const a = c565(c0), b = c565(c1); const pal = [a, b, null, null];
    if (c0 > c1 || bs === 16) { pal[2] = a.map((v, i) => (2 * v + b[i]) / 3); pal[3] = a.map((v, i) => (v + 2 * b[i]) / 3); } else { pal[2] = a.map((v, i) => (v + b[i]) / 2); pal[3] = [0, 0, 0]; }
    for (let k = 0; k < 16; k++) { const col = pal[(idx >> (2 * k)) & 3], x = bx + (k & 3), y = by + (k >> 2); if (x >= w || y >= h) continue; const o = (y * w + x) * 4; px[o] = col[0]; px[o + 1] = col[1]; px[o + 2] = col[2]; px[o + 3] = 255; } }
  return { w, h, px, fourcc }; }
const rows = Math.ceil(files.length / cols), W = cols * T, H = rows * T, img = Buffer.alloc(W * H * 3); const info = [];
files.forEach((f, n) => { let d; try { d = decode(readFileSync(f)); } catch (e) { info.push(f + ': ' + e.message); return; } info.push(`${f.split(/[\\/]/).pop()}: ${d.w}x${d.h} ${d.fourcc}`); const ox = (n % cols) * T, oy = Math.floor(n / cols) * T; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const sx = Math.floor(x * d.w / T), sy = Math.floor(y * d.h / T), s = (sy * d.w + sx) * 4, o = ((oy + y) * W + ox + x) * 3; img[o] = d.px[s]; img[o + 1] = d.px[s + 1]; img[o + 2] = d.px[s + 2]; } });
const crcT = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })(); const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; img.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log(info.join('\n'));
