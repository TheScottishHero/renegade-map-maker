import { KIT_ROOT } from './kit-root.mjs';
// building-package.mjs - the full set of static objects a stock map places for each building, copied from stock Under and moved onto OUR buildings.
// Per building the stock level file holds: the interior model (<B>_INT_N), visibility helpers (<B>_VIS, <B>_VISX), lights (<B>_LT), three damage-state
// aggregates (<B>_AG_1/2/3N), the master control terminal (<B>_MCT), doors (MPDR_0, MPGDR_0), the beacon pedestals, the refinery Tiberium dump and the
// war factory construction pieces. All of these models exist in the game archive; only the placements were missing from our level.
// buildingPackage(buildings) -> [{ name, transform: 12 floats }]   buildings: [{ type, record:[x,y,z], yawDeg }]
import { readFileSync } from 'node:fs';
import { readStatics } from './lsd-statics-survey.mjs';

const T = (KIT_ROOT + '/tools');
const PREFIX = { MGPWR: 'GDI_Power_Plant', MNPWR: 'Nod_Power_Plant', MGREF: 'GDI_Refinery', MNREF: 'Nod_Refinery', MGBAR: 'GDI_Barracks', MNHND: 'Hand_of_Nod', MGWEP: 'GDI_War_Factory', MNATR: 'Nod_Airstrip', MNOBL: 'Nod_Obelisk', MGAGD: 'GDI_Advanced_Guard_Tower' };
const FREE = /^(MPDR_.*|MPGDR_.*|DSP_PEDISTAL|REF_TIB_DUMP|WEP#.*)$/i;   // 22 Nov: all door types (MPDR_OBL Obelisk, MPDR_0B Refinery were missing)      // belong to the nearest building
const YAWF = [(x, y) => [x, y], (x, y) => [-y, x], (x, y) => [-x, -y], (x, y) => [y, -x]];

// level: 'basic' = interiors, terminals, doors, pedestals, Tiberium dump, construction pieces; 'states' = basic + the intact aggregate (AG_1) and lights; 'all' = everything
const LEVELS = {
  basic: /_INT_N|_MCT$|^MP(G)?DR_0$|^DSP_PEDISTAL$|^REF_TIB_DUMP$|^WEP#/i,
  states: /_INT_N|_MCT$|^MP(G)?DR_0$|^DSP_PEDISTAL$|^REF_TIB_DUMP$|^WEP#|_AG_1$|_LTS?$/i,
  all: /./,
  plain: /./,       // every model, but only plain StaticPhys records (0x20109): crash bisect
};
export function buildingPackage(buildings, log = () => {}, level = 'all') {
  const statics = readStatics(readFileSync(T + '/map-system/stock/C&C_Under/c&c_under.lsd'));
  const place = JSON.parse(readFileSync(T + '/game-data/catalog/building-placement.json', 'utf8'));
  const uB = readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).filter((r) => r[0] === 'C&C_UNDER' && !/SFX/.test(r[1]))
    .map((r) => ({ type: r[4].replace('mp_', ''), pos: [+r[6], +r[7], +r[8]] })).filter((b) => Object.values(PREFIX).includes(b.type));
  const underYaw = (type) => { const s = (place[type]?.samples || []).find((x) => x.map === 'C&C_Under'); return s ? s.yaw : 0; };
  const out = []; const counts = {};
  for (const s of statics) {
    const model = s.name.split('.')[0].toUpperCase();
    if (!LEVELS[level].test(model)) continue;
    if (level === 'plain' && s.cls !== 0x20109) continue;
    let type = null;
    const pre = model.match(/^(MGPWR|MNPWR|MGREF|MNREF|MGBAR|MNHND|MGWEP|MNATR|MNOBL|MGAGD)_/);
    if (pre) type = PREFIX[pre[1]]; else if (!FREE.test(model)) continue;
    const p = [s.t[3], s.t[7], s.t[11]];
    let ref = null;
    // 25 Nov (the owner: the GDI Power Plant had no door and no floor): stock Under names the GDI plant's 19 visibility pieces MNPWR_VIS / MNPWR_VISX (the NOD prefix) but stands
    // them at the GDI plant. Matching by prefix found the Nod plant 300 m away and dropped them (GDI plant: 15 of its 34 objects). VIS / VISX pieces now belong to the NEAREST building.
    const byPosition = /_VISX?$/.test(model);
    for (const b of uB) { if (type && !byPosition && b.type !== type) continue; const d = Math.hypot(b.pos[0] - p[0], b.pos[1] - p[1]); if (!ref || d < ref.d) ref = { d, b }; }
    if (!ref || ref.d > (byPosition ? 45 : 70)) continue;
    const ours = buildings.find((x) => x.type === ref.b.type); if (!ours) continue;
    const k = ((((ours.yawDeg - underYaw(ref.b.type)) / 90) % 4) + 4) % 4;
    // Anchor: the shell ORIGIN when known (22 Nov). Our record comes from a median offset over 10 maps; Under's own HoN record sits 1.1 m higher
    // relative to its shell, so anchoring on the record left doors 1 m in the floor and a gap under the roof.
    let base = ref.b.pos, anchor = ours.record;
    const us = (place[ref.b.type]?.samples || []).find((x) => x.map === 'C&C_Under');
    if (ours.origin && us && us.record_offset) { const ro = YAWF[((us.yaw / 90) % 4 + 4) % 4](us.record_offset[0], us.record_offset[1]); base = [ref.b.pos[0] - ro[0], ref.b.pos[1] - ro[1], ref.b.pos[2] - us.record_offset[2]]; anchor = ours.origin; }
    const rel = YAWF[k](p[0] - base[0], p[1] - base[1]);   // fixed 22 Nov: was called with one array, which gave NaN x/y for every object
    const pos = [anchor[0] + rel[0], anchor[1] + rel[1], anchor[2] + (p[2] - base[2])];
    // 7 Dec 2026: stock DSP_PEDISTAL keeps its stock offset from the building, which floats it about 3.9 m. Set it onto the pad ground (z 0.19 m puts its underside on ground 0.0).
    if (model === 'DSP_PEDISTAL') pos[2] = 0.19;
    const c = [1, 0, -1, 0][k], sn = [0, 1, 0, -1][k], R = [[c, -sn, 0], [sn, c, 0], [0, 0, 1]];
    const old = [[s.t[0], s.t[1], s.t[2]], [s.t[4], s.t[5], s.t[6]], [s.t[8], s.t[9], s.t[10]]];
    const nr = R.map((row) => [0, 1, 2].map((j) => row[0] * old[0][j] + row[1] * old[1][j] + row[2] * old[2][j]));
    out.push({ name: s.name, transform: [...nr[0], pos[0], ...nr[1], pos[1], ...nr[2], pos[2]], type: ref.b.type, raw: s.raw, tRel: s.tRel, cls: s.cls });
    counts[ref.b.type] = (counts[ref.b.type] || 0) + 1;
  }
  log('building package objects: ' + Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', '));
  return out;
}
