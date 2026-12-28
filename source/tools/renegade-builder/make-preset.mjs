// make-preset.mjs (7 Dec 2026): create a new building preset from mission-map models. Positions are calculated from the real model sizes,
// so the buildings cannot overlap, and every model and texture is checked before the preset is saved.
// Usage: node make-preset.mjs <id> "<title>" <model> [model ...] [--force]     (models are listed in preset-library/building-models.json)
import fs from 'node:fs';
import { loadMissionModels } from './mission-models.mjs';
import { skins } from './apply-preset.mjs';

const here = new URL('./', import.meta.url);
export const buildingModels = () => JSON.parse(fs.readFileSync(new URL('preset-library/building-models.json', here), 'utf8'));
const GAP = 6;   // metres of walking room between buildings

export function planPreset(id, title, models) {
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id) || id === 'building-models') throw new Error('preset id must be lower case letters, digits and dashes');
  if (!models.length || models.length > 6) throw new Error('a preset needs 1 to 6 buildings');
  const known = new Map(buildingModels().map((m) => [m.model, m]));
  const skinNames = Object.keys(skins());
  const list = models.map((entry) => {
    const [n, skin] = entry.split('@'), m = known.get(n);
    if (!m) throw new Error('unknown model "' + n + '". Known: ' + [...known.keys()].join(', '));
    if (skin && !skinNames.includes(skin)) throw new Error('unknown skin "' + skin + '". Known: ' + skinNames.join(', '));
    return { ...m, skin };
  });
  const loaded = loadMissionModels(list.map((m) => ({ from: m.from, model: m.model, at: [0, 0], ...(m.skin ? { skin: skins()[m.skin] } : {}) })), fileURL('../game-data')).placements;
  const size = loaded.map((p) => Math.hypot(Math.max(...p.meshes.map((x) => x.max[0])) - Math.min(...p.meshes.map((x) => x.min[0])), Math.max(...p.meshes.map((x) => x.max[1])) - Math.min(...p.meshes.map((x) => x.min[1]))) / 2);
  const big = Math.max(...size), n = list.length;
  const ring = n === 1 ? 0 : (big * 2 + GAP) / (2 * Math.sin(Math.PI / n));   // neighbours on the ring are at least two radii plus the gap apart
  const parts = list.map((m, i) => { const a = Math.PI / 2 + i * 2 * Math.PI / n; return { from: m.from, model: m.model, ...(m.skin ? { skin: m.skin } : {}), offset: [+(ring * Math.cos(a)).toFixed(1), +(ring * Math.sin(a)).toFixed(1)], yaw: 0 }; });
  const radius = Math.ceil(ring + big + 2);
  return { id, kind: 'buildings', title, radius, minRadius: radius, parts };
}
function fileURL(rel) { return decodeURIComponent(new URL(rel, here).pathname).replace(/^\/([A-Za-z]:)/, '$1'); }

export function savePreset(preset, { force = false } = {}) {
  const file = new URL('preset-library/' + preset.id + '.json', here);
  if (!force && fs.existsSync(file)) throw new Error('preset ' + preset.id + ' already exists');
  fs.writeFileSync(file, JSON.stringify(preset, null, 2) + '\n');
}

if (process.argv[1] && /make-preset\.mjs$/.test(process.argv[1])) {
  const [id, title, ...models] = process.argv.slice(2).filter((a) => a !== '--force');
  if (!id || !title || !models.length) { console.log('USAGE: node make-preset.mjs <id> "<title>" <model> [model ...] [--force]'); process.exit(2); }
  try { const p = planPreset(id, title, models); savePreset(p, { force: process.argv.includes('--force') }); console.log(`saved preset-library/${id}.json: ${p.parts.length} buildings, needs a clear circle of ${p.radius} m`); }
  catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
