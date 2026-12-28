import { KIT_ROOT } from './kit-root.mjs';
// fit-record-offsets.mjs - for each building type, find where the level's building RECORD sits relative to the building shell's model origin.
// Method: take the shell meshes (the numbered "^" meshes of enc_*.w3d) that also exist in a stock map terrain, find the quarter-turn yaw
// that makes sizes agree, derive the model origin, then express (record - origin) in the model's own frame. Median over all stock maps.
// Output: game-data/catalog/building-record-offsets.json   Usage: node fit-record-offsets.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';

const T = (KIT_ROOT + '/tools');
const A = T + '/game-data/Archive/always/';
const STOCK = T + '/map-system/stock';
const TYPES = { GDI_Power_Plant: 'gpwr', GDI_Refinery: 'gref', GDI_Barracks: 'gbar', GDI_War_Factory: 'gwep', GDI_Advanced_Guard_Tower: 'gagd', Nod_Power_Plant: 'npwr', Nod_Refinery: 'nref', Hand_of_Nod: 'nhnd', Nod_Airstrip: 'natr', Nod_Obelisk: 'nobl' };
const MAPS = ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
const BUILD = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(','));
const R = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];
const med = (a) => [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)];

function terrainFile(map) {
  if (map === 'C&C_Under') return A + 'mp_under.w3d';
  const dir = join(STOCK, map);
  const f = readdirSync(dir).filter((n) => /\.w3d$/i.test(n) && !/_emis|airfix|_add|vis\.w3d|^(gd_|mgrep|mnrep|o_)/i.test(n));
  return join(dir, f.map((n) => [n, readFileSync(join(dir, n)).length]).sort((a, b) => b[1] - a[1])[0][0]);
}

const result = {};
for (const [type, enc] of Object.entries(TYPES)) {
  const shell = listMeshes(readFileSync(A + 'enc_' + enc + '.w3d')).filter((m) => /\^/.test(m.name) && !/LIFT|PAD/.test(m.name));
  const samples = [];
  for (const map of MAPS) {
    const rec = BUILD.find((r) => r[0].toUpperCase() === map.toUpperCase() && r[4] === 'mp_' + type);
    if (!rec) continue;
    const mm = listMeshes(readFileSync(terrainFile(map)));
    for (let yaw = 0; yaw < 4; yaw++) {
      const origins = [];
      for (const s of shell) {
        const size = yaw % 2 ? [s.size[1], s.size[0], s.size[2]] : s.size;
        const cand = mm.filter((m) => m.name === s.name && Math.abs(m.size[0] - size[0]) < 0.3 && Math.abs(m.size[1] - size[1]) < 0.3 && Math.abs(m.size[2] - size[2]) < 0.3);
        // several copies of a building can exist in one terrain; keep the copy nearest the record
        cand.sort((p, q) => Math.hypot(p.centre[0] - +rec[6], p.centre[1] - +rec[7]) - Math.hypot(q.centre[0] - +rec[6], q.centre[1] - +rec[7]));
        if (!cand.length) continue;
        const rc = R[yaw](s.centre[0], s.centre[1]);
        origins.push([cand[0].centre[0] - rc[0], cand[0].centre[1] - rc[1], cand[0].centre[2] - s.centre[2]]);
      }
      if (origins.length < 2) continue;
      // robust: pick the origin that most others agree with (twin meshes inside one enc file overlap and can disagree)
      let best = null;
      for (const c of origins) { const agree = origins.filter((v) => Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]) < 0.6); if (!best || agree.length > best.length) best = agree; }
      if (best.length < 2 || best.length < origins.length / 2) continue;
      const o = [0, 1, 2].map((i) => med(best.map((v) => v[i])));
      const d = [+rec[6] - o[0], +rec[7] - o[1]];
      const local = R[(4 - yaw) % 4](d[0], d[1]);
      samples.push({ map, yaw: yaw * 90, offset: [+local[0].toFixed(2), +local[1].toFixed(2), +(+rec[8] - o[2]).toFixed(2)], meshes: origins.length });
      break;
    }
  }
  result[type] = { samples, offset: samples.length ? [0, 1, 2].map((i) => +med(samples.map((s) => s.offset[i])).toFixed(2)) : null };
  console.log(type.padEnd(26), samples.length + ' maps', JSON.stringify(result[type].offset), samples.slice(0, 3).map((s) => `${s.map}@${s.yaw}:${s.offset}`).join('  '));
}
writeFileSync(T + '/game-data/catalog/building-record-offsets.json', JSON.stringify(result, null, 1));
