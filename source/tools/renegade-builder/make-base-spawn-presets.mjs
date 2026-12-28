import { KIT_ROOT } from './kit-root.mjs';
// make-base-spawn-presets.mjs (25 Nov 2026): build base-spawn-presets.json and the building list of the Canyon design.
// Presets = for each base building, the stock Under team spawn offsets (from the building origin) and its purchase zones (used to check the transform).
// Usage: node make-base-spawn-presets.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const ROOT = (KIT_ROOT);
const csv = readFileSync(ROOT + '/tools/game-data/catalog/team-spawns-by-building.csv', 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.replace(/"/g, '').split(','));
const NAME = { 'mp_GDI_Barracks': 'GDI_Barracks', 'mp_GDI_Power_Plant': 'GDI_Power_Plant', 'mp_GDI_Refinery': 'GDI_Refinery', 'mp_GDI_War_Factory': 'GDI_War_Factory', 'mp_GDI_Advanced_Guard_Tower': 'GDI_Advanced_Guard_Tower', 'mp_Hand_of_Nod': 'Hand_of_Nod', 'mp_Nod_Power_Plant': 'Nod_Power_Plant', 'mp_Nod_Refinery': 'Nod_Refinery', 'mp_Nod_Airstrip': 'Nod_Airstrip', 'mp_Nod_Obelisk': 'Nod_Obelisk' };
const presets = {};
for (const [team, node, bld, dx, dy, dz] of csv) {
  const key = NAME[bld.split('.')[0]]; if (!key) continue;
  presets[key] ??= { team: team.startsWith('GDI') ? 'GDI' : 'Nod', spawner_preset: team.startsWith('GDI') ? 1220 : 1219, spawns: [], zones: [] };
  presets[key].spawns.push({ node: +node, rel: [+dx, +dy, +dz] });
}
for (const key of Object.keys(presets)) {
  const m = JSON.parse(readFileSync(`${ROOT}/tools/game-data/presets/Under/${key}/manifest.json`, 'utf8'));
  for (const d of m.dynamic || []) if (/zone/i.test(d.preset_name || '')) presets[key].zones.push({ node: d.node, rel: d.pos_rel });
}
writeFileSync(ROOT + '/tools/renegade-builder/base-spawn-presets.json', JSON.stringify({ about: 'Team spawn offsets per base building, from stock Under. rel = (dx,dy,dz) from the building origin before our yaw. Apply with apply-base-spawns.mjs only for buildings present in the map.', presets }, null, 1));
// buildings of the Canyon design (record position and yaw) from the v6 build log
const log = readFileSync(ROOT + '/archive/canyon-working-2026-11-22/build-v6/build-log.txt', 'utf8').split(/\r?\n/);
const buildings = [];
for (const l of log) { const m = l.match(/^building (\S+)\s+\d+ Under shell meshes, yaw (-?\d+), pad \(([-\d.]+), ([-\d.]+)\).*record at \(([-\d.]+), ([-\d.]+), ([-\d.]+)\)/); if (m) buildings.push({ name: m[1], yaw: +m[2], pad: [+m[3], +m[4]], record: [+m[5], +m[6], +m[7]] }); }
writeFileSync(ROOT + '/tools/renegade-builder/specs/canyon-melt-buildings.json', JSON.stringify(buildings, null, 1));
console.log('presets:', Object.entries(presets).map(([k, v]) => `${k} ${v.spawns.length} spawns/${v.zones.length} zones`).join(' | '));
console.log('buildings:', buildings.map((b) => b.name + ' yaw ' + b.yaw).join(', '));
