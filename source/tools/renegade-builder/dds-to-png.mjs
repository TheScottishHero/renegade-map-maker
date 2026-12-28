import { KIT_ROOT } from './kit-root.mjs';
// dds-to-png.mjs - turn game textures (.dds DXT1/DXT3/DXT5/uncompressed 32-bit) into PNG pictures, so a person or a VISION model can look at
// them and say what they are (22 Nov). Also makes contact sheets (many textures in one picture with their names written as numbers).
// Usage: node dds-to-png.mjs <name|file.dds> [more...] --out <dir>          one PNG per texture (top mip, max 256 px)
//        node dds-to-png.mjs --sheet <list.txt|catalog-filter> --out <dir>    contact sheets of 24, plus sheet-N.txt with the names in order
//   catalog filter e.g. "material=rock" or "theme=desert" reads game-data/catalog/texture-catalog.json
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
export { png };
const A = (KIT_ROOT + '/tools/game-data/Archive/always/');
const c565 = (v) => [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31];
// how see-through each pixel is (0 = clear), for cut-out pictures such as barbed wire; null if the file has no such channel
export function decodeAlpha(b) {
  const h = b.readUInt32LE(12), w = b.readUInt32LE(16), fcc = b.toString('latin1', 84, 88), out = Buffer.alloc(w * h, 255);
  if (!/DXT[135]/.test(fcc)) { if (b.readUInt32LE(88) !== 32) return null; for (let i = 0; i < w * h; i++) out[i] = b[128 + i * 4 + 3]; return out; }
  const bs = fcc === 'DXT1' ? 8 : 16;
  let p = 128;
  for (let by = 0; by < Math.ceil(h / 4); by++) for (let bx = 0; bx < Math.ceil(w / 4); bx++, p += bs) {
    for (let i = 0; i < 16; i++) {
      const x = bx * 4 + (i & 3), y = by * 4 + (i >> 2);
      if (x >= w || y >= h) continue;
      if (fcc === 'DXT3') out[y * w + x] = ((b[p + (i >> 1)] >> ((i & 1) * 4)) & 15) * 17;
      else if (fcc === 'DXT5') {
        const a0 = b[p], a1 = b[p + 1], code = Number((b.readBigUInt64LE(p) >> BigInt(16 + 3 * i)) & 7n);
        out[y * w + x] = code === 0 ? a0 : code === 1 ? a1 : a0 > a1 ? ((8 - code) * a0 + (code - 1) * a1) / 7 : code === 6 ? 0 : code === 7 ? 255 : ((6 - code) * a0 + (code - 1) * a1) / 5;
      } else out[y * w + x] = b.readUInt16LE(p) <= b.readUInt16LE(p + 2) && ((b.readUInt32LE(p + 4) >>> (2 * i)) & 3) === 3 ? 0 : 255;
    }
  }
  return out;
}
export function decodeDDS(b) {
  const h = b.readUInt32LE(12), w = b.readUInt32LE(16), fcc = b.toString('latin1', 84, 88), bpp = b.readUInt32LE(88), out = Buffer.alloc(w * h * 3);
  if (/DXT[135]/.test(fcc)) { const bs = fcc === 'DXT1' ? 8 : 16; let p = 128;
    for (let by = 0; by < Math.ceil(h / 4); by++) for (let bx = 0; bx < Math.ceil(w / 4); bx++, p += bs) { const q = p + (bs === 16 ? 8 : 0), a = b.readUInt16LE(q), c = b.readUInt16LE(q + 2), C0 = c565(a), C1 = c565(c);
      const pal = [C0, C1, a > c || bs === 16 ? C0.map((v, i) => (2 * v + C1[i]) / 3) : C0.map((v, i) => (v + C1[i]) / 2), a > c || bs === 16 ? C0.map((v, i) => (v + 2 * C1[i]) / 3) : [0, 0, 0]], bits = b.readUInt32LE(q + 4);
      for (let i = 0; i < 16; i++) { const x = bx * 4 + (i & 3), y = by * 4 + (i >> 2); if (x >= w || y >= h) continue; const col = pal[(bits >> (2 * i)) & 3]; for (let k = 0; k < 3; k++) out[(y * w + x) * 3 + k] = col[k]; } } }
  else if (bpp === 32 || bpp === 24) { const st = bpp / 8; for (let i = 0; i < w * h; i++) { out[i * 3] = b[128 + i * st + 2]; out[i * 3 + 1] = b[128 + i * st + 1]; out[i * 3 + 2] = b[128 + i * st]; } }
  else throw new Error('unsupported dds ' + fcc + ' ' + bpp);
  return { w, h, rgb: out };
}
function png(w, h, rgb) { const crc = (buf) => { let c, cr = ~0; for (const x of buf) { c = (cr ^ x) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; cr = (cr >>> 8) ^ c; } return ~cr >>> 0; };
  const ch = (t, d) => { const L = Buffer.alloc(4); L.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), C = Buffer.alloc(4); C.writeUInt32BE(crc(td)); return Buffer.concat([L, td, C]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w, 0); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', hd), ch('IDAT', deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); }
const scale = (img, S) => { const out = Buffer.alloc(S * S * 3); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const sx = Math.floor(x * img.w / S), sy = Math.floor(y * img.h / S); img.rgb.copy(out, (y * S + x) * 3, (sy * img.w + sx) * 3, (sy * img.w + sx) * 3 + 3); } return { w: S, h: S, rgb: out }; };
const fileOf = (n) => (existsSync(n) ? n : A + n.toLowerCase().replace(/\.(tga|dds)$/, '') + '.dds');
const isMain = /dds-to-png\.mjs$/.test(process.argv[1] || '');
const args = isMain ? process.argv.slice(2) : [], oi = args.indexOf('--out'), out = oi >= 0 ? args[oi + 1] : '.'; mkdirSync(out, { recursive: true });
if (!isMain) { /* imported as a library */ } else if (args[0] === '--sheet') {
  let names; const f = args[1];
  if (/=/.test(f)) { const [k, v] = f.split('='); names = JSON.parse(readFileSync((KIT_ROOT + '/tools/game-data/catalog/texture-catalog.json'), 'utf8')).filter((e) => String(e[k]) === v && e.in_archive).map((e) => e.texture); }
  else names = readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean);
  const N = 24, S = 128, cols = 6;
  for (let s = 0; s * N < names.length; s++) { const part = names.slice(s * N, s * N + N), rows = Math.ceil(part.length / cols), W = cols * S, H = rows * S, rgb = Buffer.alloc(W * H * 3, 40);
    part.forEach((n, i) => { try { const im = scale(decodeDDS(readFileSync(fileOf(n))), S - 4); for (let y = 0; y < im.h; y++) im.rgb.copy(rgb, ((Math.floor(i / cols) * S + 2 + y) * W + (i % cols) * S + 2) * 3, y * im.w * 3, (y + 1) * im.w * 3); } catch {} });
    writeFileSync(`${out}/sheet-${s + 1}.png`, png(W, H, rgb)); writeFileSync(`${out}/sheet-${s + 1}.txt`, part.map((n, i) => `${i + 1} (row ${Math.floor(i / cols) + 1}, col ${(i % cols) + 1}): ${n}`).join('\n')); }
  console.log(`${Math.ceil(names.length / N)} sheets of up to ${N} -> ${out}`);
} else for (const n of args.filter((a, i) => !a.startsWith('--') && i !== oi + 1)) { try { const im = decodeDDS(readFileSync(fileOf(n))), s = Math.min(256, im.w); writeFileSync(`${out}/${n.replace(/\.(tga|dds)$/i, '').replace(/[\\/:]/g, '_')}.png`, png(s, s, scale(im, s).rgb)); console.log('ok', n); } catch (e) { console.log('fail', n, e.message); } }
