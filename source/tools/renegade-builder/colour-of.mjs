// colour-of.mjs (25 Dec 2026): the measured average colour of a texture or a model, so "does this suit the ground" is a number, not a guess.
//   node colour-of.mjs dsp_rock1 l02_snow.tga ...
import fs from 'node:fs';
import { decodeDDS } from './dds-to-png.mjs';
import { meshes } from './house-view.mjs';
const DIRS = ['always', 'Always2', 'always3'].map((d) => new URL('../game-data/Archive/' + d + '/', import.meta.url)), seen = new Map();
export function textureColour(name) {
  const base = name.toLowerCase().replace(/\.(tga|dds)$/, ''); if (seen.has(base)) return seen.get(base);
  const f = DIRS.map((d) => new URL(encodeURIComponent(base.replaceAll('\\', '_')) + '.dds', d)).find((u) => fs.existsSync(u)); let c = null;
  if (f) { const im = decodeDDS(fs.readFileSync(f)), px = im.rgba ?? im.rgb ?? im.data ?? im.px, n = px.length / (im.w * im.h || im.width * im.height); c = [0, 0, 0]; let k = 0; for (let i = 0; i < px.length; i += n) { c[0] += px[i]; c[1] += px[i + 1]; c[2] += px[i + 2]; k++; } c = c.map((v) => Math.round(v / k)); }
  seen.set(base, c); return c;
}
export function modelColour(model) {
  const f = new URL(model + '.w3d', DIRS[0]); if (!fs.existsSync(f)) return null;
  const all = [...new Set(meshes(fs.readFileSync(f)).flatMap((m) => m.names))].map(textureColour).filter(Boolean); if (!all.length) return null;
  return [0, 1, 2].map((k) => Math.round(all.reduce((s, c) => s + c[k], 0) / all.length));
}
// how far apart two colours look: hue and brightness together, 0 = the same, over 90 = clearly from another place
export const apart = (a, b) => Math.round(Math.hypot(0.55 * (a[0] - b[0]), 0.8 * (a[1] - b[1]), 0.55 * (a[2] - b[2]), 0.9 * ((a[0] - a[2]) - (b[0] - b[2]))));
if (process.argv[1] && /colour-of\.mjs$/.test(process.argv[1])) for (const n of process.argv.slice(2)) console.log(n, JSON.stringify(/\.(tga|dds)$/.test(n) ? textureColour(n) : modelColour(n)));
