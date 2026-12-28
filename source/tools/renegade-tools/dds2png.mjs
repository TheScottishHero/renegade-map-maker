// dds2png.mjs - decode DXT1 / DXT5 / uncompressed DDS to PNG (no installs; Node zlib only).
// Also prints a content hash (of the decoded RGBA pixels) so identical textures can be matched across maps.
// Usage:
//   node dds2png.mjs <in.dds> <out.png>            one file
//   node dds2png.mjs --dir <folder> <outFolder>     every .dds in a folder (recursive); writes hashes.csv
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, basename, extname, relative } from 'node:path';

function crc32(buf) {
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    let c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePng(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pngChunk('IHDR', ihdr), pngChunk('IDAT', deflateSync(raw, { level: 9 })), pngChunk('IEND', Buffer.alloc(0))]);
}

const rgb565 = c => [((c >> 11) & 31) * 255 / 31, ((c >> 5) & 63) * 255 / 63, (c & 31) * 255 / 31].map(Math.round);

// decode one DDS file -> { w, h, rgb (Uint8Array w*h*3), fourcc } or throws
export function decodeDds(buf) {
  if (buf.toString('ascii', 0, 4) !== 'DDS ') throw new Error('not DDS');
  const h = buf.readUInt32LE(12), w = buf.readUInt32LE(16);
  const pfFlags = buf.readUInt32LE(80), fourcc = buf.toString('ascii', 84, 88);
  const rgb = new Uint8Array(w * h * 3);
  let off = 128;
  const put = (x, y, c) => { if (x < w && y < h) { const i = (y * w + x) * 3; rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2]; } };
  if (fourcc === 'DXT1' || fourcc === 'DXT5') {
    const blockBytes = fourcc === 'DXT1' ? 8 : 16;
    for (let by = 0; by < Math.ceil(h / 4); by++) for (let bx = 0; bx < Math.ceil(w / 4); bx++) {
      const b = off + (by * Math.ceil(w / 4) + bx) * blockBytes;
      const colOff = fourcc === 'DXT1' ? b : b + 8;
      const c0 = buf.readUInt16LE(colOff), c1 = buf.readUInt16LE(colOff + 2);
      const bits = buf.readUInt32LE(colOff + 4);
      const p = [rgb565(c0), rgb565(c1)];
      if (c0 > c1 || fourcc === 'DXT5') { p.push(p[0].map((v, i) => Math.round((2 * v + p[1][i]) / 3)), p[1].map((v, i) => Math.round((v + 2 * p[0][i]) / 3))); }
      else { p.push(p[0].map((v, i) => Math.round((v + p[1][i]) / 2)), [0, 0, 0]); }
      // DXT5 alpha is ignored for the colour image; the hash uses colour only.
      for (let py = 0; py < 4; py++) for (let px = 0; px < 4; px++) {
        const idx = (bits >>> (2 * (py * 4 + px))) & 3;
        put(bx * 4 + px, by * 4 + py, p[idx]);
      }
    }
  } else if (pfFlags & 0x40) { // uncompressed RGB(A): assume 32-bit BGRA
    const bpp = buf.readUInt32LE(88) / 8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = off + (y * w + x) * bpp;
      put(x, y, [buf[o + 2], buf[o + 1], buf[o]]);
    }
  } else throw new Error('unsupported format: ' + (fourcc || 'uncompressed ' + buf.readUInt32LE(88)));
  return { w, h, rgb, fourcc };
}

function hashOf(d) { return createHash('sha256').update(Buffer.from(d.rgb.buffer)).digest('hex').slice(0, 16); }

const args = process.argv.slice(2);
if (args[0] === '--dir') {
  const root = args[1], outDir = args[2];
  mkdirSync(outDir, { recursive: true });
  const rows = ['file,width,height,format,hash,png'];
  const walk = dir => { for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p); else if (extname(n).toLowerCase() === '.dds') {
    try {
      const d = decodeDds(readFileSync(p));
      const rel = relative(root, p).replace(/[\\/:*?"<>|]/g, '_');
      const png = join(outDir, rel.replace(/\.dds$/i, '.png'));
      writeFileSync(png, encodePng(d.w, d.h, d.rgb));
      rows.push([JSON.stringify(relative(root, p)), d.w, d.h, d.fourcc, hashOf(d), JSON.stringify(basename(png))].join(','));
    } catch (e) { rows.push([JSON.stringify(relative(root, p)), '', '', 'error', '', JSON.stringify(String(e.message))].join(',')); }
  } } };
  walk(root);
  writeFileSync(join(outDir, 'hashes.csv'), rows.join('\n') + '\n');
  console.log(`decoded ${rows.length - 1} rows -> ${outDir}`);
} else {
  const [inp, outp] = args;
  if (!inp || !outp) { console.error('usage: node dds2png.mjs <in.dds> <out.png> | --dir <folder> <outFolder>'); process.exit(1); }
  if (existsSync(outp)) { console.error('exists, not overwriting: ' + outp); process.exit(2); }
  const d = decodeDds(readFileSync(inp));
  writeFileSync(outp, encodePng(d.w, d.h, d.rgb));
  console.log(`wrote ${outp} (${d.w}x${d.h} ${d.fourcc}) hash ${hashOf(d)}`);
}
