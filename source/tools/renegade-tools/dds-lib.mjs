import { createHash } from 'node:crypto';
// dds-lib.mjs - DDS decoder shared by the texture tools (DXT1, DXT5, uncompressed 32-bit).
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



