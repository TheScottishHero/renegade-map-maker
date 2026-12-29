// panel-texture.mjs (7 Dec 2026, the owner: "plain textures too much, something with more lines that doesn't make it washed out").
// Our own copy of the game's weathered concrete (gd_top2): more contrast, a little darker, with deep panel seams and a lit edge under
// each seam so the lines still read at a distance. Same size and layout as the original, so the hazard stripe and lip stay put.
// Made from the game file on every machine, so nothing binary is stored.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeDDS } from './dds-to-png.mjs';

export const PANEL_TEXTURE = 'pws_conc.tga';
const SOURCE = fileURLToPath(new URL('../game-data/Archive/always/gd_top2.dds', import.meta.url));

export function panelPixels({ w, h, rgb } = decodeDDS(readFileSync(SOURCE))) {
  let mean = 0;
  for (let i = 0; i < rgb.length; i++) mean += rgb[i];
  mean /= rgb.length;
  const out = Buffer.alloc(rgb.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    // seams: one upright line each half of the width, one level line each third of the height
    const sx = x % (w / 2), sy = y % Math.round(h / 3);
    const seam = sx < 5 || sy < 5, lit = !seam && ((sx >= 5 && sx < 8) || (sy >= 5 && sy < 8));
    for (let k = 0; k < 3; k++) {
      const i = (y * w + x) * 3 + k, v = (rgb[i] - mean) * 1.4 + mean * 0.9;
      out[i] = Math.max(0, Math.min(255, Math.round(seam ? v * 0.3 : lit ? v * 1.3 : v)));
    }
  }
  return { w, h, rgb: out };
}

const to565 = (c) => ((c[0] >> 3) << 11) | ((c[1] >> 2) << 5) | (c[2] >> 3);
const from565 = (v) => [((v >> 11) & 31) * 255 / 31, ((v >> 5) & 63) * 255 / 63, (v & 31) * 255 / 31];

// one picture level as DXT1 blocks
function dxt1({ w, h, rgb }) {
  const out = Buffer.alloc(Math.ceil(w / 4) * Math.ceil(h / 4) * 8);
  let p = 0;
  for (let by = 0; by < h; by += 4) for (let bx = 0; bx < w; bx += 4, p += 8) {
    const px = [];
    for (let i = 0; i < 16; i++) { const o = (Math.min(h - 1, by + (i >> 2)) * w + Math.min(w - 1, bx + (i & 3))) * 3; px.push([rgb[o], rgb[o + 1], rgb[o + 2]]); }
    const byLight = [...px].sort((a, b) => (a[0] + a[1] + a[2]) - (b[0] + b[1] + b[2]));
    let a = to565(byLight[15]), b = to565(byLight[0]);
    if (a < b) [a, b] = [b, a];
    const c0 = from565(a), c1 = from565(b);
    const pal = [c0, c1, c0.map((v, i) => (2 * v + c1[i]) / 3), c0.map((v, i) => (v + 2 * c1[i]) / 3)];
    let bits = 0;
    if (a !== b) for (let i = 0; i < 16; i++) {
      let best = 0, d = Infinity;
      pal.forEach((c, n) => { const e = (c[0] - px[i][0]) ** 2 + (c[1] - px[i][1]) ** 2 + (c[2] - px[i][2]) ** 2; if (e < d) { d = e; best = n; } });
      bits |= best << (2 * i);
    }
    out.writeUInt16LE(a, p); out.writeUInt16LE(b, p + 2); out.writeUInt32LE(bits >>> 0, p + 4);
  }
  return out;
}

const half = ({ w, h, rgb }) => {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 3; k++) {
    const at = (dx, dy) => rgb[(Math.min(h - 1, 2 * y + dy) * w + Math.min(w - 1, 2 * x + dx)) * 3 + k];
    out[(y * W + x) * 3 + k] = (at(0, 0) + at(1, 0) + at(0, 1) + at(1, 1) + 2) >> 2;
  }
  return { w: W, h: H, rgb: out };
};

export const panelTexture = () => ddsFile(panelPixels());
// a picture as a DDS file of the game's kind (DXT1), with all its smaller copies
export function ddsFile(picture) {
  let level = picture;
  const { w, h } = level, levels = [];
  for (;;) { levels.push(dxt1(level)); if (level.w === 1 && level.h === 1) break; level = half(level); }
  const head = Buffer.alloc(128);
  head.write('DDS ', 0, 'latin1');
  [[4, 124], [8, 0xa1007], [12, h], [16, w], [20, levels[0].length], [28, levels.length], [76, 32], [80, 4], [108, 0x401008]].forEach(([o, v]) => head.writeUInt32LE(v, o));
  head.write('DXT1', 84, 'latin1');
  return Buffer.concat([head, ...levels]);
}
