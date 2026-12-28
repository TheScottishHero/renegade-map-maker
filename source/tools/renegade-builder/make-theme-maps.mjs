import { KIT_ROOT } from './kit-root.mjs';
// make-theme-maps.mjs (25 Nov): generate four themed, symmetric map designs from the Canyon v9 template, checking every texture and plant against theme-db.json.
import { readFileSync, writeFileSync } from 'node:fs';
const B = (KIT_ROOT + '/tools/renegade-builder/'), CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const rd = (p) => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const tpl = rd(B + 'designs/canyon-melt-v9.design.json'), tdb = rd(CAT + 'theme-db.json');
const clone = (o) => JSON.parse(JSON.stringify(o));
const keep = (open) => [open[0], open[3], open[4], open[5], open[6]];   // base pocket, south lane + Tiberium basin, flight corridor, harvester road: never change (routes are checked)
const MAPS = {
 'desert-mesa-run': { theme: 'desert', note: 'Desert "Mesa Run": stepped mesas and tall rock pillars split the middle; a wide north lane over a big mesa; terraced cliffs; Tiberium basin south. Symmetric (GDI west, Nod east).',
  terrain: { wall_h: 28, wall_run: 12, terrace: 0.55, wobble: 7, melt: 12, bumps: 3, seed: 22 }, layers: { rock: 'l10_botcliff.tga', ground: 'l10_sandsmth.tga', accent: 'l10_sandruff.tga', road: 'cc_road3.tga', tib: 'l03_tibgrnd.tga' },
  open: [{ path: [[-100, 70], [-62, 98], [0, 104]], w: 30 }, { path: [[-92, 14], [-58, 30], [-26, 6], [0, 10]], w: 18 }],
  mounds: [{ c: [-26, 100], r: 30, h: 10, top: 8 }, { c: [-50, 54], r: 22, h: 12, top: 10 }, { c: [-150, -40], r: 14, h: 2.5, top: 3 }], rocks: [{ c: [-40, 82], r: [12, 16], h: 18 }, { c: [-72, 42], r: [10, 14], h: 16 }, { c: [-12, 56], r: [8, 10], h: 20 }, { c: [-30, -102], r: [14, 10], h: 14 }, { c: [-92, 96], r: [10, 10], h: 14 }, { c: [-60, -8], r: [7, 9], h: 12 }],
  scatter: [{ group: 'JOSHUAS', map: 'Canyon', count: 14, where: 'edge', spacing: 14, radius: 2 }, { group: 'CACTUS', map: 'Canyon', count: 16, where: 'edge', spacing: 12, radius: 2 }, { group: 'FOXTAIL', map: 'Canyon', count: 16, where: 'edge', spacing: 9, radius: 2 }, { group: 'ROCK', map: 'Canyon', count: 14, where: 'foot', spacing: 18, radius: 10, sink: 1.5 }, { group: 'BOX', map: 'Canyon', count: 4, where: 'open', spacing: 40, radius: 9 }, { group: 'HEDGHOG', map: 'Canyon', count: 8, where: 'open', spacing: 20, radius: 2 }, { model: 'palm_c-l', count: 6, where: 'edge', spacing: 24, radius: 4 }] },
 'snow-glacier-pass': { theme: 'snow', note: 'Snow "Glacier Pass": a long ice ridge splits the middle into two lanes; soft drifts and a high north pass; snow pines on the edges. Symmetric (GDI west, Nod east).',
  terrain: { wall_h: 28, wall_run: 13, terrace: 0.3, wobble: 9, melt: 16, bumps: 2.5, seed: 33 }, layers: { rock: 'l02_mnt02.tga', ground: 'l02_snow.tga', accent: 'l02_snow.tga', road: 'cc_road3.tga', tib: 'l03_tibgrnd.tga' },
  open: [{ path: [[-100, 70], [-60, 92], [0, 98]], w: 30 }, { path: [[-92, 8], [-55, 26], [-20, 12], [0, 14]], w: 22 }],
  mounds: [{ c: [-26, 96], r: 28, h: 8, top: 8 }, { c: [-58, 52], r: 26, h: 5, top: 8 }, { c: [-30, 10], r: 20, h: 4, top: 6 }, { c: [-150, -40], r: 14, h: 2.5, top: 3 }], rocks: [{ c: [-42, 62], r: [8, 26], h: 15 }, { c: [-8, 40], r: [10, 12], h: 14 }, { c: [-76, 18], r: [9, 11], h: 12 }, { c: [-30, -100], r: [12, 9], h: 10 }, { c: [-88, 90], r: [9, 12], h: 14 }],
  scatter: [{ model: 'pine_sno', count: 24, where: 'edge', spacing: 16, radius: 4 }, { group: 'BARR', map: 'City', count: 8, where: 'open', spacing: 30, radius: 3 }, { group: 'HEDGHOG', map: 'City', count: 8, where: 'open', spacing: 20, radius: 2 }] },
 'city-downtown': { theme: 'city', note: 'City "Downtown": angular street grid, building-block cliffs, a central cross street and a plaza with the Tiberium; lamps along the avenues. Symmetric (GDI west, Nod east).',
  terrain: { wall_h: 22, wall_run: 8, terrace: 0.12, wobble: 2, melt: 5, bumps: 0.5, seed: 41 }, layers: { rock: 'cc_bldg4.tga', ground: 'cc_conc2.tga', accent: 'cc_conc1.tga', road: 'cc_road2.tga', tib: 'l03_tibgrnd.tga' },
  open: [{ path: [[-110, 70], [-58, 70], [0, 70]], w: 30 }, { path: [[-92, 14], [-46, 14], [0, 14]], w: 20 }, { path: [[-46, 70], [-46, -58]], w: 14 }],
  mounds: [{ c: [-150, -40], r: 14, h: 2.5, top: 3 }], rocks: [{ c: [-75, 42], r: [18, 12], h: 18 }, { c: [-22, 42], r: [14, 14], h: 22 }, { c: [-75, 92], r: [20, 10], h: 16 }, { c: [-22, 96], r: [16, 10], h: 20 }, { c: [-30, -100], r: [14, 10], h: 14 }, { c: [-76, -10], r: [12, 10], h: 14 }],
  scatter: [{ group: 'BARR', map: 'City', count: 14, where: 'open', spacing: 24, radius: 3 }, { group: 'HEDGHOG', map: 'City', count: 12, where: 'open', spacing: 20, radius: 2 }, { group: 'LAMP', map: 'City', where: 'road', every: 30, offset: 9, start: 12, spacing: 10 }] },
 'grass-rolling-hills': { theme: 'green', note: 'Grass "Rolling Hills": soft rolling hills with wide, gentle lanes, green pines and bushes; a long low ridge in the middle. Symmetric (GDI west, Nod east).',
  terrain: { wall_h: 18, wall_run: 14, terrace: 0.2, wobble: 11, melt: 26, bumps: 5, seed: 52 }, layers: { rock: 'l03_lvrock.tga', ground: 'l03_wetdrt.tga', accent: 'cc_grass1.tga', road: 'l03_wetdrt.tga', tib: 'l03_tibgrnd.tga' },
  open: [{ path: [[-100, 70], [-60, 94], [0, 100]], w: 38 }, { path: [[-92, 10], [-55, 24], [-25, 4], [0, 8]], w: 26 }],
  mounds: [{ c: [-26, 100], r: 32, h: 10, top: 8 }, { c: [-50, 52], r: 32, h: 9, top: 10 }, { c: [-20, 28], r: 24, h: 6, top: 8 }, { c: [-80, 96], r: 22, h: 8, top: 8 }, { c: [-150, -40], r: 14, h: 2.5, top: 3 }], rocks: [{ c: [-30, -100], r: [12, 9], h: 10 }, { c: [-60, 70], r: [8, 10], h: 10 }],
  scatter: [{ model: 'pine_grn', count: 18, where: 'edge', spacing: 18, radius: 4 }, { model: 'dsp_large_bush', count: 14, where: 'edge', spacing: 14, radius: 3 }, { model: 'dsp_small_bush', count: 18, where: 'edge', spacing: 10, radius: 2 }, { group: 'HEDGHOG', map: 'City', count: 6, where: 'open', spacing: 22, radius: 2 }] }
};

// ---- battle areas (25 Nov): cover and high ground so the maps play strategically (west half, mirrored to the east) ----
// kits per theme: rock (big cover), rock2 (medium), block (concrete tank cover), bunker (infantry bunker), low (low cover)
const KITS = {
  desert: { rock: { group: 'ROCK', map: 'Canyon', sink: 1.5 }, rock2: { group: 'LRG', map: 'Walls' }, block: { group: 'FOOTBLCK', map: 'Mesa' }, bunker: { group: 'BUNK', map: 'Mesa' }, low: { group: 'HEDGHOG', map: 'Canyon' } },
  snow: { rock: { group: 'LRG', map: 'Under' }, rock2: { group: 'MED', map: 'Under' }, block: { group: 'FOOTBLCK', map: 'Under' }, bunker: { group: 'BUNK', map: 'Under' }, low: { group: 'HEDGHOG', map: 'City' } },
  green: { rock: { group: 'LRG', map: 'Field' }, rock2: { group: 'MED', map: 'Field' }, block: { group: 'FOOTBLCK', map: 'Field' }, bunker: { group: 'BUNK', map: 'Field' }, low: { group: 'SMRCK', map: 'Islands' } },
  city: { rock: { group: 'POST', map: 'City' }, rock2: { group: 'BARR', map: 'City' }, block: { group: 'FOOTBLCK', map: 'Under' }, bunker: { group: 'BUNK', map: 'Under' }, low: { group: 'SANDBAG', map: 'City' } }
};
// area layouts: [kit, x, y, yaw]. West half only. Names say the gameplay job.
const AREAS = {
  'gate cover (tanks leave the base behind blocks)': [['block', -98, 46, 0], ['low', -90, 36, 90], ['block', -98, -4, 0]],
  'mid lane bunker nests (infantry hold the crossing)': [['bunker', -36, 24, 0], ['block', -46, 20, 90], ['low', -28, 30, 0], ['bunker', -40, -6, 180], ['block', -50, -2, 90], ['low', -30, -10, 180]],
  'north overlook (high ground over the north lane)': [['bunker', -26, 100, 0], ['rock', -42, 108, 0], ['rock2', -10, 90, 0], ['low', -26, 88, 0]],
  'south basin arcs (cover north and south of the Tiberium field, clear of the harvester road)': [['rock', -24, -38, 0], ['rock2', -8, -34, 0], ['block', -38, -38, 90], ['rock', -24, -106, 0], ['rock2', -8, -110, 0], ['block', -38, -104, 90]],
  'mesa ledge cover (rocks on the hill tops)': [['rock', -58, 62, 0], ['rock2', -44, 48, 0], ['rock2', -66, 46, 90], ['low', -50, 56, 0]]
};
const mirrorProp = (p) => ({ ...p, at: [-p.at[0], p.at[1]], yaw: ((180 - (p.yaw || 0)) % 360 + 360) % 360 });
function battleProps(theme) { const K = KITS[theme], out = []; for (const pieces of Object.values(AREAS)) for (const [kit, x, y, yaw] of pieces) { const p = { ...K[kit], at: [x, y], yaw }; out.push(p, mirrorProp(p)); } return out; }

// ---- natural lighting and wrecks (25 Nov, the owner): no street lamps in the wild; electric lamps only around the bases (and along city roads);
// burning wrecks of BOTH teams' vehicles give light and cover, placed off the routes; campfires on snow and green maps. West half, mirrored.
const LAMPMAP = { desert: 'Canyon', snow: 'Under', green: 'Field', city: 'City' };
const BASE_LAMPS = [[-108, 84], [-108, 60], [-108, 36], [-108, 10]];   // inside the base pockets beside the exits
const WRECKS = [['VDX_NOD_BUGGY', -55, 5, 30], ['VDX_GDI_HUMVEE', -46, 116, 100], ['VDX_NOD_TRUCK', -56, -44, 200], ['VDX_GDI_HUMVEE', -74, -106, 150]];   // positions found by find-wreck-spots.mjs (legal in all five designs)
const CAMPFIRES = [[-38, 28], [-38, -2]];
function lightModels(theme) { const out = [], mdeg = (d) => ((180 - d) % 360 + 360) % 360;
  for (const [m, x, y, deg] of WRECKS) out.push({ model: m, at: [x, y], deg }, { model: m, at: [-x, y], deg: mdeg(deg) }, { model: 'cht_fire', at: [x + 1.2, y + 1.2] }, { model: 'cht_fire', at: [-(x + 1.2), y + 1.2] });
  if (theme === 'snow' || theme === 'green') for (const [x, y] of CAMPFIRES) out.push({ model: 'dsp_firelog', at: [x, y] }, { model: 'dsp_firelog', at: [-x, y] });
  return out; }
const baseLamps = (theme) => BASE_LAMPS.flatMap(([x, y]) => { const p = { group: 'LAMP', map: LAMPMAP[theme], at: [x, y], yaw: 0 }; return [p, mirrorProp(p)]; });
const problems = [];
for (const [name, M] of Object.entries(MAPS)) {
  const d = clone(tpl); d.name = name; d.note = M.note; Object.assign(d.terrain, M.terrain); d.terrain.layers = M.layers;
  d.terrain.open = [...keep(tpl.terrain.open), ...M.open]; d.terrain.mounds = M.mounds; d.terrain.rocks = M.rocks; d.terrain.scatter = M.scatter;
  d.props = [...(tpl.props || []).filter((p) => p.group === 'BARR').map((p) => ({ ...p, map: 'City' })), ...battleProps(M.theme), ...baseLamps(M.theme)];
  d.models = (tpl.models || []).filter((m) => /smoke/.test(m.model)).concat(lightModels(M.theme));   // smoke only, no fire flare
  // theme check: every texture and plant model must be allowed in this theme
  for (const [role, t] of Object.entries(M.layers)) { const e = tdb.textures[t]; if (!e) problems.push(`${name}: texture ${t} (${role}) not in theme-db`); else if (!e.allowed.includes(M.theme)) problems.push(`${name}: texture ${t} (${role}) is ${e.material}/${e.colour}, NOT allowed in ${M.theme} (allowed: ${e.allowed.join(',')})`); }
  for (const s of M.scatter) if (s.model) { const e = tdb.models[s.model]; if (!e) problems.push(`${name}: model ${s.model} not in theme-db`); else if (!e.allowed.includes(M.theme)) problems.push(`${name}: model ${s.model} NOT allowed in ${M.theme} (allowed: ${e.allowed.join(',') || 'none'})`); }
  writeFileSync(B + `designs/${name}.design.json`, JSON.stringify(d, null, 1));
}
console.log('designs written:', Object.keys(MAPS).join(', ')); console.log(problems.length ? 'THEME PROBLEMS:\n' + problems.join('\n') : 'theme check: all textures and plants allowed');

// Canyon v10 (desert): no road lamps in the wild, base lamps, burning wrecks
{ const d = clone(tpl); d.name = 'canyon-melt-v10'; d.terrain.scatter = d.terrain.scatter.filter((s) => s.group !== 'LAMP');
  d.props = [...(tpl.props || []), ...baseLamps('desert')]; d.models = (tpl.models || []).filter((m) => /smoke/.test(m.model)).concat(lightModels('desert'));
  d.note += ' v10 (25 Nov): road lamps removed (desert has no street lights), lamps only inside the base pockets, burning wrecks (both teams) as natural light and cover.';
  writeFileSync(B + 'designs/canyon-melt-v10.design.json', JSON.stringify(d, null, 1)); console.log('canyon-melt-v10 written'); }