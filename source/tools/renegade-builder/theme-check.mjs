// theme-check.mjs (25 Dec 2026, the owner: "use things that fit with the theme and terrain, like desert won't have white snow trees").
// Reads the FINISHED map: every plant and boulder must belong to the place, and no snow texture may lie on a map that is not snow.
// The rules are data: rules/theme-fit.json. Usage: node theme-check.mjs <design> <built mix>
import { SHINES, outdoorPieces, brightest } from './tint-names.mjs';
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { meshes } from './house-view.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

export const FIT = JSON.parse(fs.readFileSync(new URL('../../../rules/theme-fit.json', import.meta.url), 'utf8'));
// swap what does not belong for something that does; the same choice on both sides of the map
export function suit(design, look = design.look?.theme ?? 'snow') {
  const d = structuredClone(design), L = FIT.looks[look]; let swapped = 0;
  const pick = (list, m) => list[Math.abs(Math.round(Math.abs(m.at[0]) / 3) + Math.round(m.at[1] / 3)) % list.length];
  d.models = (d.models ?? []).map((m) => {
    const id = m.model?.toLowerCase(), list = FIT.growing.includes(id) ? L.plants : FIT.rocks.includes(id) ? L.rocks : null;
    if (!list || list.includes(id) || !m.at) return m;
    swapped++; return { ...m, model: pick(list, m), swapped: true };
  });
  return { design: d, swapped };
}
// at dusk and at night a loose object must be as dark as the ground: the builder puts in darkened copies (tint-names.mjs)
export function tooBright(design, objects) {
  if (!(design.hour_light < 1)) return [];
  const ours = new Set((design.models ?? []).map((m) => m.model?.toLowerCase()).filter((m) => m && !SHINES.test(m)));
  return objects.filter((o) => ours.has(o.model.toLowerCase()) && !o.drawn).map((o) => o.model.toLowerCase() + ' at ' + o.at.map((v) => v.toFixed(0)).join(', ') + ' is lit as if it were day');
}
export function misfits(look, objects, textures) {
  const L = FIT.looks[look], out = [];
  for (const o of objects) { const id = o.model.toLowerCase(); if ((FIT.growing.includes(id) && !L.plants.includes(id)) || (FIT.rocks.includes(id) && !L.rocks.includes(id))) out.push(id + ' at ' + o.at.map((v) => v.toFixed(0)).join(', ') + ' does not belong on a ' + look + ' map'); }
  if (look !== 'snow') for (const [mesh, tex] of textures) if (FIT.snowTextures.includes(tex.toLowerCase().replace(/\.(tga|dds)$/, ''))) out.push('snow texture ' + tex + ' on ' + mesh);
  return out;
}
if (process.argv[1] && /theme-check\.mjs$/.test(process.argv[1])) {
  const d = loadDesignFile(process.argv[2]), m = readMix(process.argv[3]), get = (re) => Buffer.from(m.entries.find((e) => re.test(e.name)).data), look = d.look?.theme ?? 'snow';
  const bad = misfits(look, listStaticObjects(get(/\.lsd$/i)), meshes(get(/^c&c_.*\.w3d$/i)).filter((q) => /^PW_/.test(q.name)).flatMap((q) => q.names.map((n) => [q.name, n])));
  bad.push(...tooBright(d, listStaticObjects(get(/\.lsd$/i))));
  for (const [name, f] of outdoorPieces(d)) { const e = m.entries.find((q) => q.name.toLowerCase() === name + '.w3d'); if (e && brightest(Buffer.from(e.data)) > 255 * f + 3) bad.push(name + ' is lit as if it were day'); }
  console.log('THEME ' + look + ': ' + (bad.length ? bad.length + ' misfits' : 'everything belongs')); for (const b of [...new Set(bad)].slice(0, 20)) console.log('FAIL ' + b);
  process.exit(bad.length ? 1 : 0);
}
