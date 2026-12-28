import { KIT_ROOT } from './kit-root.mjs';
// interior-survey.mjs - what does a stock map put INSIDE a building besides the numbered shell meshes?
// For each building type and stock map: find the placed shell (the "^" meshes by name), take its box, then list every other mesh whose centre lies
// inside that box (stock levels build floors, rooms and props into the terrain). Names seen in several maps are the common interior kit.
// Output: game-data/catalog/building-interiors.json   Usage: node interior-survey.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';

const T = (KIT_ROOT + '/tools');
const A = T + '/game-data/Archive/always/';
const STOCK = T + '/map-system/stock';
const TYPES = { GDI_Power_Plant: 'gpwr', GDI_Refinery: 'gref', GDI_Barracks: 'gbar', GDI_War_Factory: 'gwep', GDI_Advanced_Guard_Tower: 'gagd', Nod_Power_Plant: 'npwr', Nod_Refinery: 'nref', Hand_of_Nod: 'nhnd', Nod_Airstrip: 'natr', Nod_Obelisk: 'nobl' };
const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
const BUILD = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
function terrainFile(map) {
  if (map === 'C&C_Under') return A + 'mp_under.w3d';
  const dir = join(STOCK, map);
  const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis|airfix|_add|vis\.w3d|^(gd_|mgrep|mnrep|o_)/i.test(n));
  return join(dir, f.map((n) => [n, readFileSync(join(dir, n)).length]).sort((a, b) => b[1] - a[1])[0][0]);
}
const cache = {};
const result = {};
for (const [type, enc] of Object.entries(TYPES)) {
  const shellNames = new Set(listMeshes(readFileSync(A + 'enc_' + enc + '.w3d')).filter((m) => /\^/.test(m.name)).map((m) => m.name));
  const tally = {}; let maps = 0;
  for (const map of MAPS) {
    const rec = BUILD.find((r) => r[0].toUpperCase() === map.toUpperCase() && r[4] === 'mp_' + type);
    if (!rec) continue;
    const file = terrainFile(map); const mm = cache[file] || (cache[file] = listMeshes(readFileSync(file)));
    const rx = +rec[6], ry = +rec[7];
    // the shell copies nearest the record
    const shell = mm.filter((m) => shellNames.has(m.name) && Math.hypot(m.centre[0] - rx, m.centre[1] - ry) < 40);
    if (shell.length < 3) continue;
    maps++;
    const box = { min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] };
    for (const m of shell) for (let a = 0; a < 3; a++) { box.min[a] = Math.min(box.min[a], m.min[a]); box.max[a] = Math.max(box.max[a], m.max[a]); }
    const bigSpan = Math.max(box.max[0] - box.min[0], box.max[1] - box.min[1]);
    const inside = mm.filter((m) => !shellNames.has(m.name) && m.centre[0] > box.min[0] && m.centre[0] < box.max[0] && m.centre[1] > box.min[1] && m.centre[1] < box.max[1] && m.centre[2] > box.min[2] - 1 && m.centre[2] < box.max[2] + 1 && Math.max(m.size[0], m.size[1]) < bigSpan * 1.6);
    const seen = new Set();
    for (const m of inside) { const key = m.name.replace(/\d+$/, '#'); if (seen.has(key + m.size.map((v) => Math.round(v)).join('x'))) continue; seen.add(key + m.size.map((v) => Math.round(v)).join('x')); (tally[key] = tally[key] || { count: 0, sizes: [] }).count++; if (tally[key].sizes.length < 3) tally[key].sizes.push(m.size.map((v) => +v.toFixed(0)).join('x')); }
  }
  result[type] = { maps, items: Object.entries(tally).sort((a, b) => b[1].count - a[1].count).slice(0, 14).map(([name, v]) => ({ name, in_maps: v.count, sizes: v.sizes })) };
  console.log(type.padEnd(26), `${maps} maps:`, result[type].items.map((i) => `${i.name}(${i.in_maps})`).join(' '));
}
writeFileSync(T + '/game-data/catalog/building-interiors.json', JSON.stringify(result, null, 1));
