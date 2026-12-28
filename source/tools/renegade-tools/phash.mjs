// phash.mjs - perceptual (average-hash) matching of DDS textures. Finds images that are the same picture even
// when resized, recompressed or re-encoded. Writes near-duplicate pairs to a CSV.
// Usage: node phash.mjs <folder> <out.csv> [maxDistance=6]
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { decodeDds } from './dds-lib.mjs';

const [root, outCsv, maxArg] = process.argv.slice(2);
if (!root || !outCsv) { console.error('usage: node phash.mjs <folder> <out.csv> [maxDistance]'); process.exit(1); }
const MAX = Number(maxArg ?? 6);
const MIN_STD = 12; // flat textures (uniform colour, fog, plain logos) match each other by accident, so they are skipped
let skippedFlat = 0;

// 16x16 grayscale box-average, then bit = pixel above the mean. Returns 256 bits as 8 x 32-bit ints.
function aHash(d) {
  const N = 16, cell = new Float64Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const x0 = Math.floor(x * d.w / N), x1 = Math.max(x0 + 1, Math.floor((x + 1) * d.w / N));
    const y0 = Math.floor(y * d.h / N), y1 = Math.max(y0 + 1, Math.floor((y + 1) * d.h / N));
    let s = 0, n = 0;
    for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
      const i = (yy * d.w + xx) * 3; s += 0.299 * d.rgb[i] + 0.587 * d.rgb[i + 1] + 0.114 * d.rgb[i + 2]; n++;
    }
    cell[y * N + x] = s / n;
  }
  const mean = cell.reduce((a, b) => a + b, 0) / cell.length;
  const bits = new Uint32Array(8);
  for (let i = 0; i < 256; i++) if (cell[i] > mean) bits[i >>> 5] |= 1 << (i & 31);
  bits.std = Math.sqrt(cell.reduce((a, b) => a + (b - mean) ** 2, 0) / cell.length); // contrast of the picture
  return bits;
}
function dist(a, b) { let d = 0; for (let i = 0; i < 8; i++) { let x = a[i] ^ b[i]; while (x) { x &= x - 1; d++; } } return d; }

const files = [];
(function walk(dir) { for (const n of readdirSync(dir)) { const p = join(dir, n); if (statSync(p).isDirectory()) walk(p); else if (extname(n).toLowerCase() === '.dds') files.push(p); } })(root);
const items = [];
const failed = [];
for (const p of files) {
  try { const d = decodeDds(readFileSync(p)); const h = aHash(d); if (h.std < MIN_STD) { skippedFlat++; continue; } items.push({ file: relative(root, p), h, w: d.w, hh: d.h }); }
  catch (e) { failed.push(relative(root, p)); }
}
// Pair search. Buckets on the first 16 bits keep it fast; a full distance check confirms each pair.
const buckets = new Map();
items.forEach((it, i) => { const k = it.h[0] & 0xffff; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(i); });
const pairs = [];
for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    const d = dist(items[i].h, items[j].h);
    if (d <= MAX) pairs.push([d, items[i].file, items[j].file, items[i].w + 'x' + items[i].hh, items[j].w + 'x' + items[j].hh]);
  }
}
pairs.sort((a, b) => a[0] - b[0]);
writeFileSync(outCsv, 'distance,file_a,file_b,size_a,size_b\n' + pairs.map(p => p.map(x => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n') + '\n');
console.log(`textures hashed: ${items.length}, flat (skipped): ${skippedFlat}, failed: ${failed.length}`);
console.log(`near-duplicate pairs (distance <= ${MAX}): ${pairs.length}`);
const cross = pairs.filter(p => p[1].split('\\')[0] !== p[2].split('\\')[0]);
console.log(`pairs across different top-level folders: ${cross.length}`);
console.log('wrote ' + outCsv);

