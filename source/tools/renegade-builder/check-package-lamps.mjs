import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDesign } from './check-models.mjs';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { isStreetLamp, streetLampAllowed } from './object-rules.mjs';
import { listMeshes } from './w3d-move.mjs';

export function checkPackageLamps(design, file) {
  const { entries } = readMix(file);
  const terrain = entries.find(entry => /^c&c_.*\.w3d$/i.test(entry.name));
  const level = entries.find(entry => /\.lsd$/i.test(entry.name));
  if (!terrain || !level) throw Error('Missing terrain or static placement data');
  const meshes = new Map(listMeshes(Buffer.from(terrain.data))
    .map(mesh => [`${mesh.container}.${mesh.name}`.toUpperCase(), mesh]));
  const lamps = readStatics(Buffer.from(level.data)).filter(({ name }) =>
    isStreetLamp({ model: name.split('.').at(-1) }));
  const invalid = lamps.flatMap(({ name, t }) => {
    const mesh = meshes.get(name.toUpperCase());
    // Inline terrain meshes have baked coordinates. Standalone assets use the static transform.
    const at = mesh ? mesh.centre.slice(0, 2) : [t[3], t[7]];
    return streetLampAllowed(design, at) ? [] : [{ name, at }];
  });
  return { count: lamps.length, invalid };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkPackageLamps(loadDesign(process.argv[2]), process.argv[3]);
  console.log(JSON.stringify(result));
  process.exitCode = result.invalid.length ? 1 : 0;
}
