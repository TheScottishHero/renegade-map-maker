import { KIT_ROOT } from './kit-root.mjs';
// preset-groups.mjs - group every game preset (presets-index.csv) by class: vehicles, soldiers, weapons, power-ups, spawners, explosions,
// simple objects, buildings ... with id and name, for future design features (22 Nov). Usage: node preset-groups.mjs <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
const L = readFileSync((KIT_ROOT + '/tools/game-data/catalog/presets-index.csv'), 'latin1').split('\n').slice(1), g = {};
for (const l of L) { const m = l.match(/^([^,]*),"([^"]*)",(\d*),([^,]*),([^,]*)/); if (!m || !m[3]) continue; const k = (m[5] || m[1] || 'other').trim() || 'other'; (g[k] ||= []).push({ name: m[2], id: +m[3], folder: m[1] }); }
writeFileSync(process.argv[2] || 'preset-groups.json', JSON.stringify(g, null, 1));
console.log(Object.entries(g).sort((a, b) => b[1].length - a[1].length).map(([k, v]) => `${k} ${v.length}`).join(', '));
