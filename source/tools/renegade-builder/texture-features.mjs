import { KIT_ROOT } from './kit-root.mjs';
// texture-features.mjs - measure every game texture (DDS) so it can be categorised automatically.
// Output: game-data\catalog\texture-features.csv with one row per texture:
//   file, folder, width, height, format, mean_r, mean_g, mean_b, brightness, saturation, hue_deg, detail, colourful,
//   prefix (name up to the first underscore or digit run), auto_guess
// "detail" = mean absolute difference between neighbouring pixels (flat colour textures are low, gravel and grass are high).
// auto_guess is only a first label from colour and detail, to be confirmed by the vision model and then by a person.
// Usage: node texture-features.mjs [out.csv]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { decodeDds } from './../renegade-tools/dds-lib.mjs';

const ROOT = (KIT_ROOT + '/tools/game-data/Archive');
const FOLDERS = ['always', 'Always2', 'always3'];
const OUT = process.argv[2] || (KIT_ROOT + '/tools/game-data/catalog/texture-features.csv');

function rgb2hsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
  return [h, mx ? d / mx : 0, mx];
}

function guess(f) {
  // first label from colour and detail only; the vision model refines it
  const { brightness: v, saturation: s, hue_deg: h, detail: d } = f;
  if (d < 2.5 && s < 0.12) return v > 0.55 ? 'flat-light' : 'flat-dark';
  if (s < 0.14) return v > 0.7 ? (d > 6 ? 'snow-or-light-stone' : 'light-surface') : (v < 0.25 ? 'dark-surface' : 'grey-stone-or-metal');
  if (h >= 70 && h <= 160 && s > 0.2) return 'green-ground-or-foliage';
  if (h >= 20 && h < 55 && s > 0.2) return v > 0.55 ? 'sand-or-dry-ground' : 'dirt-or-rock';
  if (h >= 190 && h <= 260 && s > 0.2) return 'blue-water-or-sky-or-panel';
  if ((h < 20 || h > 340) && s > 0.3) return 'red-or-warm-accent';
  return 'other';
}

const rows = [['file', 'folder', 'width', 'height', 'format', 'mean_r', 'mean_g', 'mean_b', 'brightness', 'saturation', 'hue_deg', 'detail', 'prefix', 'auto_guess']];
let done = 0, failed = 0;
for (const folder of FOLDERS) {
  const dir = join(ROOT, folder);
  for (const name of readdirSync(dir)) {
    if (!name.toLowerCase().endsWith('.dds')) continue;
    try {
      const { w, h, rgb, fourcc } = decodeDds(readFileSync(join(dir, name)));
      let sr = 0, sg = 0, sb = 0, diff = 0, dn = 0;
      const step = Math.max(1, Math.floor(Math.min(w, h) / 64)); // sample at most ~64x64 points
      for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
        const i = (y * w + x) * 3;
        sr += rgb[i]; sg += rgb[i + 1]; sb += rgb[i + 2];
        if (x + step < w) { const j = i + step * 3; diff += Math.abs(rgb[i] - rgb[j]) + Math.abs(rgb[i + 1] - rgb[j + 1]) + Math.abs(rgb[i + 2] - rgb[j + 2]); dn += 3; }
      }
      const n = Math.ceil(w / step) * Math.ceil(h / step);
      const mr = sr / n, mg = sg / n, mb = sb / n;
      const [hue, sat, val] = rgb2hsv(mr, mg, mb);
      const f = { brightness: val, saturation: sat, hue_deg: hue, detail: dn ? diff / dn : 0 };
      const base = basename(name, '.dds');
      const prefix = (base.match(/^[A-Za-z0-9]+?(?=[_\-+]|$)/) || [base])[0].toLowerCase();
      rows.push([name, folder, w, h, fourcc || 'raw', mr.toFixed(0), mg.toFixed(0), mb.toFixed(0), val.toFixed(2), sat.toFixed(2), hue.toFixed(0), f.detail.toFixed(1), prefix, guess(f)]);
      done++;
    } catch (e) { failed++; }
  }
}
writeFileSync(OUT, rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n'));
console.log(`textures measured: ${done}, failed: ${failed}, wrote ${OUT}`);
const counts = {};
for (const r of rows.slice(1)) counts[r[13]] = (counts[r[13]] || 0) + 1;
console.log(JSON.stringify(counts, null, 1));
