import { readFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { records, info } from './ldd-building-transforms.mjs';
import { extraDefences } from './extra-defences.mjs';
import { fieldFor } from './tiberium.mjs';
const T = new URL('../', import.meta.url);
const PL = JSON.parse(readFileSync(new URL('game-data/catalog/building-placement.json', T), 'utf8'));
const meshes = listMeshes(readFileSync(new URL('game-data/Archive/always/mp_under.w3d', T)));
const PRE = { GDI_Power_Plant: 'MGPWR', Nod_Power_Plant: 'MNPWR', GDI_Refinery: 'MGREF', Nod_Refinery: 'MNREF', GDI_Barracks: 'MGBAR', Hand_of_Nod: 'MNHND', GDI_War_Factory: 'MGWEP', Nod_Airstrip: 'MNATR', Nod_Obelisk: 'MNOBL', GDI_Advanced_Guard_Tower: 'MGAGD' };
const stockRows = readFileSync(new URL('game-data/catalog/lvl-building-placements.csv', T), 'utf8').trim().split(String.fromCharCode(10)).slice(1).map((l) => l.split(',')).filter((r) => r[0] === 'C&C_UNDER' && !/SFX/.test(r[1]));
const REC = Object.fromEntries(stockRows.map(r => [r[4].replace('mp_', ''), [+r[6], +r[7], +r[8]]]));
// stock Under: Airstrip drop point and Refinery dock (record transforms, decoded 22 Nov), in world coordinates
// read per preset from Under's own records (matrix 1 = drop/exit point, matrix 6 = harvester dock); x axis = first column
const UNDER_LDD = readFileSync(new URL('map-system/stock/C&C_Under/c&c_under.ldd', T));
const PRESET = Object.fromEntries(stockRows.map(r => [r[4].replace('mp_', ''), +r[3]]));
const UMATS = new Map(records(UNDER_LDD).map((r) => info(UNDER_LDD, r)).map((i) => [i.preset, i.mats]));
export const stockMat = (key, id) => { const m = (UMATS.get(PRESET[key]) || {})[id]; return m && [3, 7].some((j) => m.t[j] !== 0) ? { pos: [m.t[3], m.t[7]], axis: [m.t[0], m.t[4]] } : null; };
const ROT = (k, v) => [[v[0], v[1]], [-v[1], v[0]], [-v[0], -v[1]], [v[1], -v[0]]][((k % 4) + 4) % 4];
// 1. footprints, exactly as the build places them: Under's shell, turned by k = design yaw - Under yaw, footprint centre on the pad
const defaultYaw = (key) => (/^GDI/.test(key) ? 0 : 2);
export function buildingFootprints(d, warn = () => {}) {
  const B = [];
  for (const [key, pad] of [...Object.entries(d.pads || {}), ...extraDefences(d).map(b => [b.key,b.pad])]) {
    if (d.only && !d.only.includes(key)) continue;
    const s = (PL[key]?.samples || []).find((x) => x.map === 'C&C_Under'); if (!s) { warn(`${key}: no stock Under placement sample, footprint unknown`); continue; }
    const uk = ((s.yaw / 90) % 4 + 4) % 4, yaw = d.yaw && d.yaw[key] !== undefined ? d.yaw[key] : defaultYaw(key), k = ((yaw - uk) % 4 + 4) % 4;
    const uo = ROT(uk, s.record_offset); const O = [REC[key][0] - uo[0], REC[key][1] - uo[1]];       // Under shell origin
    const ms = meshes.filter((m) => m.name.toUpperCase().startsWith(PRE[key] + '^') && !/PAD|LIFT/i.test(m.name) && Math.hypot(m.centre[0] - O[0], m.centre[1] - O[1]) < 120);
    let mn = [1e9, 1e9], mx = [-1e9, -1e9];
    for (const m of ms) for (const cx of [m.min[0], m.max[0]]) for (const cy of [m.min[1], m.max[1]]) { const r = ROT(k, [cx - O[0], cy - O[1]]); mn = [Math.min(mn[0], r[0]), Math.min(mn[1], r[1])]; mx = [Math.max(mx[0], r[0]), Math.max(mx[1], r[1])]; }
    const origin = [pad[0] - (mn[0] + mx[0]) / 2, pad[1] - (mn[1] + mx[1]) / 2];
    const toOurs = (p) => { const r = ROT(k, [p[0] - O[0], p[1] - O[1]]); return [origin[0] + r[0], origin[1] + r[1]]; };
    B.push({ key, k, min: [origin[0] + mn[0], origin[1] + mn[1]], max: [origin[0] + mx[0], origin[1] + mx[1]], toOurs, turn: (v) => ROT(k, v) });
  }
  return B;
}

export function buildingApproaches(d, buildings) {
  const routes = [];
  for (const b of buildings) {
    const flight = b.key === 'Nod_Airstrip';
    if (!flight && !/Refinery/.test(b.key)) continue;
    const transform = stockMat(b.key, flight ? 1 : 6);
    if (!transform) continue;
    const p = b.toOurs(transform.pos), axis = b.turn(transform.axis);
    const step = units => p.map((v, i) => v + units * axis[i]);
    if (flight) routes.push({ path: [step(-130), step(130)], half: 12 });
    else {
      routes.push({ path: [p, step(20)], half: 3 });
      const field = fieldFor(d, b.key);
      if (field) routes.push({ path: [p, ...(d.harvester_via?.[b.key] ?? []), field], half: 6 });
    }
  }
  return routes;
}
