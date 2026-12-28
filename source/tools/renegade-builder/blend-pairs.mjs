import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeDDS, png } from './dds-to-png.mjs';

const builder = fileURLToPath(new URL('./', import.meta.url));
const data = process.env.MAPBUILDER_PROJECT
  ? join(process.env.MAPBUILDER_PROJECT, 'tools/game-data')
  : resolve(builder, '../game-data');
export const databasePath = join(data, 'catalog/blend-pairs.json');
const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
export const textureName = name => name.toLowerCase().replace(/\.(dds|tga)$/, '') + '.tga';
export const brightness = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
const round = value => Number(value.toFixed(4));

function sample(image, size) {
  const rgb = Buffer.alloc(size ** 2 * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const offset = (Math.floor(y * image.h / size) * image.w + Math.floor(x * image.w / size)) * 3;
    image.rgb.copy(rgb, (y * size + x) * 3, offset, offset + 3);
  }
  return rgb;
}

function features(rgb, size) {
  const count = size ** 2;
  const mean = [0, 0, 0];
  const luma = new Float64Array(count);
  for (let i = 0; i < count; i++) {
    const pixel = rgb.subarray(i * 3, i * 3 + 3);
    luma[i] = brightness(pixel);
    for (let channel = 0; channel < 3; channel++) mean[channel] += pixel[channel] / count;
  }
  const light = brightness(mean);
  const contrast = Math.sqrt(luma.reduce((sum, value) => sum + (value - light) ** 2, 0) / count);
  let xx = 0, yy = 0, xy = 0;
  const variations = [1, 2, 4, 8, 16].map(lag => {
    let energy = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const value = luma[y * size + x];
      const dx = luma[y * size + (x + lag) % size] - value;
      const dy = luma[((y + lag) % size) * size + x] - value;
      energy += dx ** 2 + dy ** 2;
      if (lag === 1) { xx += dx ** 2; yy += dy ** 2; xy += dx * dy; }
    }
    return energy / (2 * count);
  });
  const total = xx + yy || 1;
  return {
    rgb: mean.map(round),
    brightness: round(light),
    contrast: round(contrast),
    scale: variations.map(value => round(Math.min(2, value / (2 * contrast ** 2 || 1)))),
    direction: [round((xx - yy) / total), round(2 * xy / total)],
  };
}

// Weighted descriptor in brightness-like units. Direction uses a doubled angle
// so opposite gradient directions describe the same texture orientation.
export function descriptor(feature) {
  const [r, g, b] = feature.rgb;
  return [feature.brightness, (r - g) * 0.4, (b - g) * 0.4, feature.contrast * 0.7,
    ...feature.scale.map(value => value * 5), ...feature.direction.map(value => value * 9)];
}

function buildDatabase() {
  const catalog = join(data, 'catalog');
  const metadata = read(join(catalog, 'texture-meta.json'));
  const groundMaterials = new Set(['rock', 'snow', 'grass', 'dirt', 'sand', 'road', 'tiberium']);
  const names = new Set(Object.entries(metadata)
    .filter(([, row]) => groundMaterials.has(row.db?.material) || (row.db?.material === 'concrete'
      && row.bridge?.environments?.some(environment => environment !== 'interior')
      && row.bridge?.game_uses?.some(use => /ground|cliff|road|terrain|path/i.test(use))))
    .map(([name]) => textureName(name)));
  for (const file of readdirSync(join(builder, 'designs')).filter(name => name.endsWith('.design.json'))) {
    const design = read(join(builder, 'designs', file));
    for (const name of Object.values(design.terrain?.layers ?? {})) {
      if (typeof name === 'string') names.add(textureName(name));
    }
  }
  const mixes = join(data, 'mixes');
  const folders = [join(data, 'Archive/always'), ...readdirSync(mixes, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => join(mixes, entry.name)).sort()];
  const textures = {}, missing = {}, thumbnails = new Map();
  const size = 64;
  for (const name of [...names].sort()) {
    const filename = name.replace(/\.tga$/, '.dds');
    const source = folders.map(folder => join(folder, filename)).find(existsSync);
    try {
      if (!source) throw Error('DDS unavailable locally');
      const rgb = sample(decodeDDS(readFileSync(source)), size);
      const tags = metadata[name]?.db;
      textures[name] = { ...features(rgb, size), allowed: tags?.allowed ?? [], universal: tags?.universal ?? false };
      thumbnails.set(name, rgb);
    } catch (error) { missing[name] = error.message; }
  }
  const vectors = Object.entries(textures).map(([name, feature]) => [name, descriptor(feature)]);
  const pairs = [];
  for (let i = 0; i < vectors.length; i++) for (let j = i + 1; j < vectors.length; j++) {
    const [left, a] = vectors[i], [right, b] = vectors[j];
    pairs.push([left, right, round(Math.hypot(...a.map((value, k) => value - b[k])))]);
  }
  pairs.sort((a, b) => a[2] - b[2]);
  if (pairs.length < 2) throw Error('Too few locally readable ground textures');
  const sheet = [...pairs.slice(0, 8), ...pairs.slice(-8).reverse()];
  const width = 4 * (2 * size + 4), height = 4 * (size + 4);
  const rgb = Buffer.alloc(width * height * 3, 32);
  sheet.forEach(([left, right], index) => {
    for (const [side, name] of [left, right].entries()) for (let y = 0; y < size; y++) {
      const x = (index % 4) * (2 * size + 4) + side * size;
      const row = Math.floor(index / 4) * (size + 4) + y;
      thumbnails.get(name).copy(rgb, (row * width + x) * 3, y * size * 3, (y + 1) * size * 3);
    }
  });
  const methods = {
    widerFade: { setting: 'blend_blur_m', status: 'supported', evidence: 'Shared vertex alpha on W3D terrain and lids' },
    raggedEdge: { setting: 'rock_noise', status: 'supported', evidence: 'Offsets the slope input to the rock alpha ramp' },
    intermediateTexture: { setting: 'layers.accent2', status: 'supported within four passes', evidence: 'Shared worn dirt pass for road, mouth and scattered wear' },
    scatteredPatches: { setting: 'worn.patch', status: 'supported', evidence: 'Changes the existing worn mask without adding a pass' },
    props: { status: 'excluded from automatic masking', evidence: 'Can occlude a seam from one angle but leave the surface discontinuity' },
    extraPass: { status: 'unsupported', evidence: 'W3D terrain is limited to four material passes' },
  };
  writeFileSync(join(catalog, 'blend-pairs.png'), png(width, height, rgb));
  const fieldTrials = {
    'mb-snow-owner': {
      units: 'maximum blended descriptor change per metre, lower is better',
      baseline: 7.1576,
      widerFadeAlone: { blend_blur_m: 12, rate: 7.1475 },
      raggedEdge: { rock_noise: 8, rate: 7.0845 },
      widerFadeWithRaggedEdge: { blend_blur_m: 12, rock_noise: 8, rate: 7.0849 },
      reducedScatteredWearWithRaggedEdge: { patch: 0.25, rock_noise: 8, rate: 7.0845 },
      intermediateWithRaggedEdge: { accent2: 'l02_drtconc.tga', rock_noise: 8, rate: 6.6106 },
      desertDirtWithRaggedEdge: { accent2: 'lv8_dirt2.tga', rock_noise: 8, rate: 7.0208, rejected: 'Catalogue excludes this texture for snow' },
      evidence: 'Generated terrain and lid checks. Batch sign-off and in-game appearance require separate evidence.',
    },
  };
  writeFileSync(databasePath, JSON.stringify({
    version: 1, textures, missing, methods, fieldTrials,
    contactSheet: { file: 'blend-pairs.png', columns: 4, bestRows: 2, pairs: sheet },
    pairFields: ['left', 'right', 'clash'], pairs,
  }) + '\n');
  console.log(`${vectors.length} textures, ${pairs.length} pairs, ${Object.keys(missing).length} missing DDS sources`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildDatabase();
