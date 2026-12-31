import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { meshes, renderSheet } from './house-view.mjs';
import { networkMeshes } from './network-map.mjs';
import { scene } from './preset-view.mjs';
import { heightAt } from './terrain-field.mjs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { HALF_ROAD, PAVEMENT } from './city-street.mjs';

const [name, out, mixFile] = process.argv.slice(2);
if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name ?? '') || !out) {
  throw new Error('usage: node city-view.mjs <design> <output folder> [built MIX]');
}
const d = JSON.parse(fs.readFileSync(fileURLToPath(new URL('designs/' + name + '.design.json', import.meta.url)), 'utf8'));
const archive = mixFile ? new Map(readMix(mixFile).entries.map(({ name, data }) => [name.toLowerCase(), data])) : new Map();
const stem = mixFile && path.basename(mixFile, path.extname(mixFile)).toLowerCase();
// Render material passes from the design mesh and placed objects from the built level.
const terrain = networkMeshes(d).map((m) => ({
  v: m.verts, t: m.tris, names: [], layers: m.passes, light: m.light,
}));
const bakedObjects = mixFile ? meshes((archive.get(stem + '.w3d') ?? archive.get(stem.slice(0, 15) + '.w3d'))).filter((m) => !/^(PW_|O\d_)/.test(m.name ?? '')) : [];
const statics = mixFile ? listStaticObjects(archive.get(stem + '.lsd')) : [];
const geometry = new Map();
function staticMesh({ model, at, rot }) {
  const file = model.toLowerCase() + '.w3d';
  if (!geometry.has(file)) {
    const fallback = new URL('../game-data/Archive/always/' + file, import.meta.url);
    const data = archive.get(file) ?? (fs.existsSync(fallback) ? fs.readFileSync(fallback) : null);
    geometry.set(file, data ? meshes(data) : []);
  }
  return geometry.get(file).map((m) => ({ ...m, v: m.v.map((p) => at.map((offset, i) =>
    offset + rot[3 * i] * p[0] + rot[3 * i + 1] * p[1] + rot[3 * i + 2] * p[2])) }));
}
const y = Math.min(...d.terrain.network.streets.filter((street) => street.c[1] > 0 && street.walkIn === 0).map((street) => street.c[1]));
const office = d.terrain.network.streets.find((street) => street.c[1] === y && street.walkIn === 0);
const [left, right, side] = office.blocks[office.walkIn];
const officeX = office.c[0] + (left + right) / 2;
const curb = HALF_ROAD + PAVEMENT;
fs.mkdirSync(out, { recursive: true });
const cameras = [
  ['above', [0, -315, 1000], [0, 0, 0]],
  ['street', [-81, y - 3, 1.7], [-24, y + 5, 6]],
  ['office', [officeX, y + side * (curb + 0.7), 1.7], [officeX, y + side * (curb + 8), 1.3]],
];
for (const [id, eye, look] of cameras) {
  const near = (at) => Math.hypot(at[0] - look[0], at[1] - look[1]) < 95;
  const parts = d.extra_models.filter((m) => id === 'above' || near(m.at));
  const lamps = scene({ parts: mixFile ? [] : parts.map((m) => ({ ...m, offset: m.at })) });
  const props = id === 'above' || mixFile ? [] : d.models.filter((m) => near(m.at))
    .map((m) => ({ ...m, offset: m.at, up: heightAt(d, ...m.at) }));
  const scenery = scene({ props });
  const built = statics.filter((m) => /^streetlamp$/i.test(m.model) ||
    (id === 'above' ? /^M[GN]\w+_AG_/i.test(m.model) : near(m.at) && /^DSP_/i.test(m.model)));
  const texture = (key) => archive.get(key) ?? lamps.texture(key);
  renderSheet([{ meshes: [...terrain, ...bakedObjects, ...lamps.out, ...scenery.out, ...built.flatMap(staticMesh)], eye, look }], texture,
    path.join(out, id + '.png'), 1250, 800, [0], 1, 0);
}
