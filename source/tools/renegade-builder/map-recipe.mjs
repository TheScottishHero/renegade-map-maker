import { check, readModelNorms } from '../map-lab/metrics.mjs';
import { scatterProps } from './prop-scatter.mjs';
import { propMetrics } from './prop-metrics.mjs';
import { grounding, groundSampler } from './placement-quality.mjs';
import { propBounds } from './prop-bounds.mjs';
import { buildingFootprints, stockMat } from './building-clearance.mjs';
import { snowPile } from './snow-piles.mjs';
import { extraDefences } from './extra-defences.mjs';
// Recipe validation and deterministic in-memory construction; no file writes.
import { readFileSync } from 'node:fs';
import { dress } from './themes.mjs';
import { networkHeight, layout } from './network-map.mjs';
import models from './frost-models.mjs';
export const menu = JSON.parse(readFileSync(new URL('./map-menu.json', import.meta.url), 'utf8'));
const terrainClassFile = new URL('./terrain-classes.json', import.meta.url);
let terrainClassEntries = JSON.parse(readFileSync(terrainClassFile, 'utf8'));
const terrainClasses = () => new Map(terrainClassEntries.map(entry => [entry.name, entry]));
export function terrainClass(name) { return terrainClasses().get(name); }
export function setTerrainClassesForTest(entries) {
  const previous = terrainClassEntries;
  terrainClassEntries = entries;
  return () => { terrainClassEntries = previous; };
}
export function readRecipe(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('recipe must be an object');
  const allowed = ['name','terrain','theme','symmetry','hills','tunnels','trees','tunnelSet','options','seed','features','mapRules','size','routes','baseDistance'];
  for (const k of Object.keys(input)) if (!allowed.includes(k)) throw Error(`unknown field ${k}`);
  const terrain = input.terrain ?? input.theme ?? 'snow';
  const r = { name:'frost', symmetry:'mirrored', hills:0, tunnels:'normal', trees:'normal', options:{}, seed:11, ...input, terrain };
  delete r.theme;
  if (typeof r.name !== 'string' || !/^[a-z][a-z0-9-]{0,47}$/.test(r.name)) throw Error('name must be a lowercase slug');
  if (!terrainClasses().has(r.terrain)) throw Error(`unknown terrain: ${r.terrain}`);
  for (const [key, values] of [['symmetry',['mirrored']],['tunnels',['few','normal','many']],['trees',['sparse','normal','dense']]])
    if (!values.includes(r[key])) throw Error(`invalid ${key}: ${r[key]}`);
  if (r.tunnelSet !== undefined && !['brick','metal','wood'].includes(r.tunnelSet)) throw Error(`invalid tunnelSet: ${r.tunnelSet}`);
  if (!Number.isInteger(r.hills) || r.hills < 0 || r.hills > 6) throw Error('hills must be 0..6');
  if (!Number.isSafeInteger(r.seed)) throw Error('seed must be a safe integer');
  if (r.size !== undefined && (!r.size || typeof r.size !== 'object' || Array.isArray(r.size) || !Number.isFinite(r.size.x) || r.size.x <= 0 || !Number.isFinite(r.size.y) || r.size.y <= 0))
    throw Error('size must be {x,y} with positive finite metre extents');
  if (r.baseDistance !== undefined) {
    if (!Number.isFinite(r.baseDistance) || r.baseDistance <= 0) throw Error('baseDistance must be positive and finite');
    const halfWidth = r.size?.x ?? 420;
    if (r.baseDistance >= 2 * halfWidth) throw Error('baseDistance must fit within the map width');
  }
  if (r.routes !== undefined) {
    if (!Array.isArray(r.routes)) throw Error('routes must be an array');
    for (const [i, route] of r.routes.entries()) {
      if (!route || typeof route.name !== 'string' || !route.name.trim()) throw Error(`routes[${i}].name must be a non-empty string`);
      if (!['road','bridge','tunnel'].includes(route.kind)) throw Error(`routes[${i}].kind must be road, bridge or tunnel`);
      if (!Number.isFinite(route.width_m) || route.width_m < 1 || route.width_m > 100) throw Error(`routes[${i}].width_m must be 1..100`);
    }
  }
  if (!r.options || typeof r.options !== 'object' || Array.isArray(r.options)) throw Error('options must be an object');
  const options = { backDoor:false, extraTowers:false, extraObelisk:false, baseDefences:'full' };
  for (const [k,v] of Object.entries(r.options)) {
    if (k === 'baseDefences') {
      if (!['full','none'].includes(v)) throw Error('baseDefences must be "full" or "none"');
      options[k] = v;
      continue;
    }
    const item = menu.find(m => m.id === k);
    if (!item) throw Error(`unknown option ${k}`);
    if (item.status === 'not built') throw Error(`${k}: not built`);
    if (typeof v !== 'boolean') throw Error(`${k} must be boolean`);
    options[k] = v;
  }
  const features = r.features ?? {};
  if (!features || typeof features !== 'object' || Array.isArray(features)) throw Error('features must be an object');
  for (const k of Object.keys(features)) if (k !== 'repairBays') throw Error(`unknown feature ${k}`);
  if (features.repairBays !== undefined && features.repairBays !== false && features.repairBays !== 'trial') throw Error('repairBays must be false or "trial"');
  const mapRules = r.mapRules ?? {};
  if (!mapRules || typeof mapRules !== 'object' || Array.isArray(mapRules)) throw Error('mapRules must be an object');
  for (const k of Object.keys(mapRules)) if (!['community','spacing'].includes(k)) throw Error(`unknown mapRules field ${k}`);
  if (mapRules.community !== undefined && (!Array.isArray(mapRules.community) || mapRules.community.some(m => !Number.isFinite(m.staticsPerHa) || m.staticsPerHa <= 0))) throw Error('mapRules.community must contain positive staticsPerHa values');
  if (mapRules.spacing !== undefined && (!Number.isFinite(mapRules.spacing.minimumM) || mapRules.spacing.minimumM <= 0)) throw Error('mapRules.spacing.minimumM must be positive');
  return { ...r, options, features: { repairBays: features.repairBays ?? false }, mapRules };
}
// 13 Dec 2026 (the owner, Faultline in game: ramp too steep to climb, rough tunnel mouths, no texture blending, walls not flush):
// the desert class used the old Mesa Run template (mesa-legacy), which predates every tunnel/ramp/blend fix. Desert (and any
// themed class) now builds with the tunnel-first network generator, then dress() applies the desert textures. mesa-legacy is
// only used when a recipe sets legacy: true on purpose.
function addDesertTowerCover(design) {
  const cover = [
    ...(design.models ?? []).filter((model) => /rock/i.test(model.model ?? '')),
    ...(design.props ?? []),
  ];
  const template = design.props?.find((prop) => prop.group === 'BARR');
  for (const [x, y] of (design.turrets ?? []).filter(([x]) => x < 0)) {
    if (cover.some((item) => item.at && Math.hypot(item.at[0] - x, item.at[1] - y) <= 9)) continue;
    if (!template) throw new Error(`desert tower at (${x},${y}) needs a BARR cover template`);
    const obstacles = [...(design.models ?? []), ...(design.props ?? [])].filter((item) => item.at);
    const candidates = [];
    for (let dx = -8; dx <= 8; dx += 2) for (let dy = -8; dy <= 8; dy += 2) {
      const distance = Math.hypot(dx, dy);
      if (distance < 6 || distance > 9) continue;
      const at = [+(x + dx).toFixed(3), +(y + dy).toFixed(3)];
      if (Math.abs(networkHeight(design, ...at)) > 0.4) continue;
      if (obstacles.some((item) => Math.hypot(item.at[0] - at[0], item.at[1] - at[1]) < 6)) continue;
      candidates.push({ at, distance });
    }
    candidates.sort((a, b) => b.distance - a.distance || a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    const spot = candidates[0]?.at;
    if (!spot) throw new Error(`desert tower at (${x},${y}) has no flat cover spot within 9 m`);
    const west = { ...structuredClone(template), at: spot };
    const east = { ...structuredClone(west), at: [-spot[0], spot[1]], yaw: (540 - (west.yaw ?? 0)) % 360 };
    design.props.push(west, east);
    cover.push(west, east);
  }
}

function makeGroundRockPairs(design, modelNorms) {
  const ground = groundSampler(design);
  design.models.forEach(m => {
    if (!['l02_snow.tga', 'l10_sandsmth.tga'].includes(design.terrain.layers?.ground) || !/^dsp_rock[1-4]$/.test(m.model)) return;
    const [x, y] = m.at, twin = design.models.find(q => q !== m && q.model === m.model && q.at[0] === -x && q.at[1] === y);
    if (m.at[0] > 0) return;
    if (/^dsp_rock[234]$/.test(m.model)) {
      // The scorer grounds large rocks as ordinary props, so their z must
      // follow the full footprint rather than the lowest local ground sample.
      const offsets = (propBounds(m, modelNorms).underside ?? [[0,0]])
        .map(([px,py]) => [px - x, py - y]);
      const zFor = at => {
        const heights = offsets.map(([dx,dy]) => ground(at[0]+dx, at[1]+dy)).filter(Number.isFinite);
        return heights.length ? Math.max(...heights) - propBounds(m, modelNorms).bottom : undefined;
      };
      const candidates = [[x,y], ...Array.from({length:81},(_,i)=>[x+(i%9-4)*2,y+(Math.floor(i/9)-4)*2])];
      const placed = candidates.map(at => ({at,z:zFor(at)})).find(q => Number.isFinite(q.z) && grounding({...m,at:q.at,z:q.z},ground,modelNorms).status==='grounded');
      if (placed) { m.at=placed.at; m.z=placed.z; if(twin){twin.at=[-m.at[0],m.at[1]];twin.z=m.z;} }
      return;
    }
    const radius = 8;
    const steps = radius / 2, width = steps * 2 + 1;
    const offsets = Array.from({ length: width * width }, (_, i) => [((i % width) - steps) * 2, (Math.floor(i / width) - steps) * 2]);
    let spot = offsets.map(([dx, dy]) => [x + dx, y + dy]).find(at => grounding({ ...m, at }, ground, modelNorms).status === 'grounded');
    if (spot) { m.at = spot; if (twin) twin.at = [-spot[0], spot[1]]; }
  });
}

export function designFromRecipe(input, opts = {}) {
  const legacyOn = !!(input && typeof input === 'object' && input.legacy);
  const { legacy, ...plain } = (input && typeof input === 'object') ? input : {};
  const src = (input && typeof input === 'object') ? plain : input;
  const r = readRecipe(src), cls = terrainClass(r.terrain);
  if (cls?.generatorProfile === 'mesa-legacy' && !legacyOn) {
    const d = designFromRecipeRaw({ ...r, terrain: 'snow' }, opts);
    const out = dress(d, r.terrain, 'day'); out.name = r.name; out.theme = r.terrain; out.generator = 'snow-network+' + r.terrain;
    // Theme dressing replaces snow ground with sand; re-ground paired rocks on the final surface.
    makeGroundRockPairs(out, opts.norms ?? readModelNorms());
    if (out.extent.x <= 260 && out.extent.y <= 260) {
      const southRidge = out.terrain.network?.rocks?.find((rock) => rock.c?.[0] === -190 && rock.c?.[1] === -100);
      if (!southRidge) throw new Error('small desert recipe is missing the south-ridge terrain rock at [-190,-100]');
      // The fixed template rock's sharp edge crosses the 42-degree play area on 512 m desert maps.
      // Broaden the landform without relaxing the walkable-slope gate.
      southRidge.r = Math.max(southRidge.r, 10);
    }
    addDesertTowerCover(out);
    return out;
  }
  return designFromRecipeRaw(src, opts);
}
function designFromRecipeRaw(input, { norms } = {}) {
const recipe = readRecipe(input);
const terrainDefinition = terrainClass(recipe.terrain);
if (!terrainDefinition.template) throw Error(`terrain class is not implemented by the generator: ${terrainDefinition.name}`);
if (!terrainDefinition.generatorProfile) throw Error(`terrain class is not implemented by the generator: ${terrainDefinition.name}`);
if (!['snow-network','mesa-legacy'].includes(terrainDefinition.generatorProfile)) throw Error(`unknown terrain generator profile: ${terrainDefinition.generatorProfile}`);
const read = (n) => JSON.parse(readFileSync(new URL(`./designs/${n}.design.json`, import.meta.url), 'utf8'));
const base = read(terrainDefinition.template);
const placeMirroredModelPads = (design, modelNorms, modelPattern) => {
  const ground = groundSampler(design), handled = new Set();
  // Desert vehicles have a baked negative mesh origin. Keep each mirrored
  // wreck on an explicit level pad so its full underside is above ground.
  for (const m of design.models) {
    if (!modelPattern.test(m.model) || m.at[0] >= 0 || handled.has(m)) continue;
    const twin = design.models.find(q => q !== m && q.model === m.model && q.at[0] === -m.at[0] && q.at[1] === m.at[1]);
    const bounds = propBounds(m, modelNorms);
    const offsets = bounds.underside.map(([x,y]) => [x-m.at[0], y-m.at[1]]);
    const heights = offsets.map(([dx,dy]) => ground(m.at[0]+dx,m.at[1]+dy)).filter(Number.isFinite);
    if (heights.length) {
      const z = Math.max(...heights) - bounds.bottom;
      m.z = z; handled.add(m);
      if (twin) { twin.z=z; handled.add(twin); }
    }
  }
};
const placeSnowTrees = (design, modelNorms) => {
  if (design.terrain.layers?.ground !== 'l02_snow.tga') return;
  const ground = groundSampler(design), L = layout(design), trees = design.models.filter(m => /pine|bush|tree/i.test(m.model));
  const structures = buildingFootprints(design), airstrip = structures.find(b => b.key === 'Nod_Airstrip');
  const drop = airstrip && stockMat('Nod_Airstrip', 1);
  const flight = drop && { a: (() => { const p=airstrip.toOurs(drop.pos), axis=airstrip.turn(drop.axis); return [p[0]-axis[0]*130,p[1]-axis[1]*130]; })(),
    b: (() => { const p=airstrip.toOurs(drop.pos), axis=airstrip.turn(drop.axis); return [p[0]+axis[0]*130,p[1]+axis[1]*130]; })() };
  const clear = (m, at) => {
    const candidate = { ...m, at }, box = propBounds(candidate, modelNorms);
    if (grounding(candidate, ground, modelNorms).status !== 'grounded') return false;
    if (structures.some(p => box.min[0] < p.max[0]+2 && box.max[0] > p.min[0]-2 && box.min[1] < p.max[1]+2 && box.max[1] > p.min[1]-2)) return false;
    if (flight) {
      const [a,b]=[flight.a,flight.b], dx=b[0]-a[0], dy=b[1]-a[1], t=Math.max(0,Math.min(1,((at[0]-a[0])*dx+(at[1]-a[1])*dy)/(dx*dx+dy*dy)));
      if (Math.hypot(at[0]-a[0]-t*dx,at[1]-a[1]-t*dy) < 12 + Math.max(box.max[0]-box.min[0],box.max[1]-box.min[1])/2) return false;
    }
    if (L.ramps.some(r => box.min[0] < r.max[0]+4 && box.max[0] > r.min[0]-4 && box.min[1] < r.max[1]+4 && box.max[1] > r.min[1]-4)) return false;
    if (L.mouths.some(r => box.min[0] < r.max[0]+8 && box.max[0] > r.min[0]-8 && box.min[1] < r.max[1]+8 && box.max[1] > r.min[1]-8)) return false;
    if (L.halls.some(r => box.min[0] < r.max[0]+2 && box.max[0] > r.min[0]-2 && box.min[1] < r.max[1]+2 && box.max[1] > r.min[1]-2)) return false;
    return true;
  };
  const handled = new Set();
  for (const m of trees) {
    if (handled.has(m)) continue;
    const twin = trees.find(q => q !== m && q.model === m.model && q.at[0] === -m.at[0] && q.at[1] === m.at[1]);
    const origin = [-Math.abs(m.at[0]), m.at[1]], offsets = [[0,0]];
    for (let radius=2; radius<=80; radius+=2) for (let dx=-radius; dx<=radius; dx+=2) {
      const dy=radius-Math.abs(dx); offsets.push([dx,dy]); if(dy) offsets.push([dx,-dy]);
    }
    let spot;
    for (const [dx,dy] of offsets) {
      const at=[origin[0]+dx,origin[1]+dy], east=[-at[0],at[1]];
      if (clear(m,at) && (!twin || clear(twin,east))) { spot=at; break; }
    }
    if (spot) { m.at=spot; if(twin){twin.at=[-spot[0],spot[1]];handled.add(twin);} }
    handled.add(m);
  }
};
if (terrainDefinition.generatorProfile === 'mesa-legacy') {
  const desert = read('desert-mesa-run');
  // The Mesa Run terrain predates the network wrapper required by surface
  // routing. Its legacy tunnel arrays contain path records, not network halls.
  const terrain = { ...desert.terrain, seed: recipe.seed,
    network: desert.terrain.network ?? { floor: -9, tunnels: { kinds: {}, halls: [], ramps: [], caves: { h: 5, halls: [], mouths: [] } },
      ridges: [], rocks: [], lookouts: [], tracks: [], clear: [] } };
  const d = { ...desert, name: recipe.name, note: `Desert test recipe seed ${recipe.seed}; based on the existing Mesa Run design.`,
    pads: structuredClone(terrainDefinition.surfaceRules.basePads),
    tiberium: [-Math.max(1, Math.abs(desert.tiberium?.[0] ?? 72)), ...(desert.tiberium ?? [0, -72, 0]).slice(1)],
    tiberium_mirror: true, terrain };
  // Keep the legacy paired defence towers covered under the locked 9 m check.
  // Mesa Run's first locked tower lies by the bunker at (-98,26); the
  // second lies beside the hedgehog at (-31.5,0). Keep both within 9 m.
  d.turrets = [[-92, 32], [-30, 0]];
  const ground = groundSampler(d), normsForPlacement = norms ?? readModelNorms();
  makeGroundRockPairs(d, normsForPlacement);
  placeMirroredModelPads(d, normsForPlacement, /^VDX_NOD_BUGGY$/);
  const west = d.models.find(m => m.model === 'VDX_GDI_HUMVEE' && m.at[0] < 0 && m.at[1] > 0);
  if (west && grounding(west, ground, normsForPlacement).status !== 'grounded') {
    const offsets = Array.from({ length: 10081 }, (_, i) => [((i % 101) - 50), Math.floor(i / 101) - 50])
      .filter(([dx, dy]) => Math.hypot(dx, dy) <= 50).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    const spot = offsets.map(([dx, dy]) => [west.at[0] + dx, west.at[1] + dy])
      .find(at => grounding({ ...west, at }, ground, normsForPlacement).status === 'grounded');
    if (spot) {
      const twin = d.models.find(m => m !== west && m.model === west.model && m.at[0] === -west.at[0] && m.at[1] === west.at[1]);
      west.at = spot;
      if (twin) twin.at = [-spot[0], spot[1]];
    }
  }
  const handled = new Set();
  for (const m of d.models) {
    if (!/^VDX_/i.test(m.model) || m.at[0] >= 0 || handled.has(m) || grounding(m, ground, normsForPlacement).status === 'grounded') continue;
    const twin = d.models.find(q => q !== m && q.model === m.model && q.at[0] === -m.at[0] && q.at[1] === m.at[1]);
    const offsets = Array.from({ length: 10081 }, (_, i) => [((i % 101) - 50), Math.floor(i / 101) - 50])
      .filter(([dx, dy]) => Math.hypot(dx, dy) <= 50).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    const spot = offsets.map(([dx, dy]) => [m.at[0] + dx, m.at[1] + dy])
      .find(at => grounding({ ...m, at }, ground, normsForPlacement).status === 'grounded');
    if (spot) { m.at = spot; handled.add(m); if (twin) { twin.at = [-spot[0], spot[1]]; handled.add(twin); } }
  }
  return d;
}
// Apply the same full-footprint grounding correction to fixed snow rock pairs
// before any recipe-specific geometry changes.
const R = (kind, x0, y0, x1, y1, down) => ({ kind, min: [x0, y0], max: [x1, y1], ...(down && { down }) });

const tunnels = {
  kinds: { tank: { h: 7 }, foot: { h: 4 } },
  // 3 Dec trial (the owner: caves you walk into, 2x width, like Under): one per side, bent, mouth to the field and mouth to the base side
  caves: { h: 5, halls: [R('cave', -134, 150, -104, 158), R('cave', -142, 150, -134, 170), R('cave', -188, 162, -142, 170)],
    mouths: [R('mouth', -104, 150, -90, 158), R('mouth', -212, 162, -188, 170)] },
  // 3 Dec (the owner: long runs with no cover): every run bends, so no straight stretch is longer than about 70 m
  halls: [
    R('tank', -170, 24, -120, 36),                       // tank tunnel under the base-entrance ridge
    // north run, three bends, meeting the other side in the middle
    R('foot', -180, 118, -120, 122), R('foot', -124, 118, -120, 134), R('foot', -124, 130, -82, 134), R('foot', -86, 118, -82, 134),
    R('foot', -86, 118, -30, 122), R('foot', -34, 118, -30, 134), R('foot', -34, 130, 0, 134),
    // south run
    R('foot', -180, -132, -120, -128), R('foot', -124, -146, -120, -128), R('foot', -124, -146, -82, -142), R('foot', -86, -146, -82, -128),
    R('foot', -86, -132, -30, -128), R('foot', -34, -146, -30, -128), R('foot', -34, -146, 0, -142),
    // cross leg: joins north to south, crossing the tank tunnel
    R('foot', -147, -128, -143, -80), R('foot', -159, -84, -143, -80), R('foot', -159, -84, -155, -32), R('foot', -159, -36, -143, -32),
    R('foot', -147, -36, -143, 12), R('foot', -147, 8, -131, 12), R('foot', -135, 8, -131, 54), R('foot', -147, 50, -131, 54),
    R('foot', -147, 50, -143, 78), R('foot', -159, 74, -143, 78), R('foot', -159, 74, -155, 102), R('foot', -159, 98, -143, 102),
    R('foot', -147, 98, -143, 118),
    R('foot', -2, 96, 2, 134), R('foot', -2, -146, 2, -106),   // ways up into the middle
  ],
  ramps: [
    R('tank', -206, 24, -170, 36, '+x'), R('tank', -120, 24, -84, 36, '-x'),
    R('foot', -202, 118, -180, 122, '+x'), // south base-side pair removed: still <=60 m to a way up
    R('foot', -2, 74, 2, 96, '+y'), R('foot', -2, -106, 2, -84, '-y'),
    // 3 Dec (the owner: too long to get back to the surface): extra ways up; tunnel-reach.mjs keeps it within 60 m
    R('foot', -124, -128, -120, -106, '-y'), R('foot', -34, -128, -30, -106, '-y'),    // south run
    R('foot', -60, 122, -56, 144, '-y'), R('foot', -181, 74, -159, 78, '+x'), R('foot', -104, 108, -100, 130, '+y'), R('foot', -143, -24, -121, -20, '-x'), R('foot', -181, -84, -159, -80, '+x'),   // cross leg
  ],
};
// 3 Dec (the owner, f30): no stone openings sticking out anywhere - every way down starts inside a mountain
tunnels.ramps = tunnels.ramps.map((r) => ({ ...r, cover: true }));
// Only gun positions retain raised ground.
const lookouts = [
 { c: [-78, 80], r: 8, h: 8, ways: [[-108, 90]] },
 { c: [-66, -46], r: 8, h: 7, ways: [[-98, -40]] },
 { c: [-145, 60], r: 8, h: 8, ways: [[-180, 60]] },
 { c: [-145, -28], r: 8, h: 8, ways: [[-180, -28]] },
];
// Foot: 9/15 = 30.96 degrees, below checked hill slope 0.62.
// Tank: retain existing 36 m run (14.04 degrees); driving needs game verification.
for (const r of tunnels.ramps) if (r.kind === 'foot') {
 const a = r.down[1] === 'x' ? 0 : 1;
 if (r.down[0] === '+') r.min[a] = r.max[a] - 15;
 else r.max[a] = r.min[a] + 15;
}
const network = {
  snow_light: 0.8, patches: 0.45,    // 3 Dec: dimmer snow; 0.7 turned the map into a dirt track
  floor: -9, tunnels, lookouts,
  ridges: [
    // 3 Dec: cliff around the back and sides of each base, open to the middle; a gap at the back for the airstrip plane run
    { path: [[-222, 90], [-300, 100], [-366, 90], [-392, 30], [-392, -28]], r: 22, h: 14 },
    { path: [[-392, -108], [-352, -116], [-222, -102]], r: 22, h: 14 },
  ],
  rocks: [[-114, -6, 5, 4], [-104, 55, 4, 3], [-55, 105, 5, 4], [-28, -20, 5, 4], [-22, 24, 4, 3], [-108, -108, 7, 6],
    [-82, -12, 4, 3], [-190, -100, 6, 5], [-60, -112, 4, 3], [-15, -140, 6, 5], [-34, 30, 3, 2.5], [-125, -140, 5, 4]]
    .map(([x, y, r, h]) => ({ c: [x, y], r, h })),
  clear: structuredClone(terrainDefinition.surfaceRules.corridors.clear),
  tracks: [], // remove former middle/ridge trails

};

const pads = structuredClone(terrainDefinition.surfaceRules.basePads);
const flat = base.terrain.flat.filter((f) => pads[f.key]).map((f) => {
  const dx = pads[f.key][0] - base.pads[f.key][0], dy = pads[f.key][1] - base.pads[f.key][1];
  let min = [f.min[0] + dx, f.min[1] + dy], max = [f.max[0] + dx, f.max[1] + dy];
  if (/Refinery/.test(f.key)) {                            // turned a quarter, so its level pad turns with it
    const [cx, cy] = pads[f.key], hw = (max[1] - min[1]) / 2, hh = (max[0] - min[0]) / 2;
    min = [cx - hw, cy - hh]; max = [cx + hw, cy + hh];
  }
  return { key: f.key, min: min.map((v) => +v.toFixed(1)), max: max.map((v) => +v.toFixed(1)) };
});
const field = [-244, -44];
flat.push({ key: 'tib', min: [field[0] - 18, field[1] - 18], max: [field[0] + 18, field[1] + 18] });
flat.push({ key: 'spawn', min: [-372, -10], max: [-348, 24] });

// ---- objects, west side; each is repeated on the east side facing the other way
const pair = (list) => list.flatMap((o) => [o, { ...o, at: [-o.at[0], o.at[1]], ...(o.yaw !== undefined && { yaw: (540 - o.yaw) % 360 }), ...(o.deg !== undefined && { deg: (540 - o.deg) % 360 }), ...(o.kit && o.eastKit && { kit: o.eastKit }) }]);
const bunkWest = base.props.find((p) => p.group === 'BUNK' && p.at[0] < 0).kit, bunkEast = base.props.find((p) => p.group === 'BUNK' && p.at[0] > 0).kit;
const kitProp = (group) => base.props.find((p) => p.group === group);
const prop = (group, at, yaw = 0) => ({ ...kitProp(group), group, at, yaw, ...(group === 'BUNK' && { kit: bunkWest, eastKit: bunkEast }) });
const props = pair([
  prop('BUNK', [-196, 50], 0), prop('BUNK', [-76, 48], 45), prop('BUNK', [-194, -62], 0),
  prop('BARR', [-216, 44], 0), prop('BARR', [-42, -14], 90), prop('HEDGHOG', [-70, -72], 20), prop('BARR', [-56, -20], 0), prop('BARR', [-22, -72], 90), prop('BARR', [-58, 16], 0), prop('BARR', [-78, 18], 90), prop('BARR', [-350, 40], 0),
  prop('HEDGHOG', [-100, -37], 0), prop('HEDGHOG', [-100, -43], 40),
  prop('HEDGHOG', [-41, 3], 0), prop('HEDGHOG', [-41, -3], 40), prop('HEDGHOG', [-170, -76], 20),
  prop('MED', [-207.5, 120], 0), prop('MED', [-20, 78], 0), prop('LAMP', [-214, 22], 0), prop('LAMP', [-80, 40], 180),
  // Keep the two locked defence towers within the required 9 m of cover.
  prop('BARR', [-234, 66], 0), prop('BARR', [-234, -78], 0),
]).map(({ eastKit, ...p }) => p);
// Frozen placements from the handover, with one pine pair moved clear of a ramp
// and one bush pair removed to stay within the owner's 250 model budget.
const spawn = (preset, at) => ({ preset, at });
const spawners = [
  spawn('CnC_Spawner_Cannon_Emplacement', [-141, 60]), spawn('CnC_Spawner_Rocket_Emplacement', [-141, -28]),   // ridge posts, facing the middle
  spawn('CnC_Spawner_Cannon_Emplacement', [-78, 84]), spawn('CnC_Spawner_Rocket_Emplacement', [-78, 76]),
  spawn('CnC_Spawner_Rocket_Emplacement', [-68, -49]),
  spawn('MP_Health+050_Spawner', [-78, 80]), spawn('MP_Armor+050_Spawner', [-64, -44]),
  { preset: 'CnC_Spawner_Crate', at: [0, 0], mirror: false },
  { preset: 'CnC_Spawner_Crate_Weapon', at: [-56, 76], points: [[-70, 100], [-40, 90]] },
];

const d = {
  ...base,
  name: 'frostfang',
  note: 'Frostfang Pass (3 Dec 2026): tunnels first (network-map.mjs), terrain joined to them. Written by frost-design.mjs - edit that, not this file.',
  extent: { x: recipe.size?.x ?? 420, y: recipe.size?.y ?? 220 },
  terrain: {
    yard_cover: false,                                     // the automatic cover crate has no sides and blocked the harvester (3 Dec)
    cell: 4, tile: 8, floor_z: 0, wall_h: 24, wall_run: 12, terrace: 0, wobble: 0, bumps: 0, seed: 11, mirror: true,
    open: [{ ellipse: { c: [0, 0], r: [600, 320] } }], mounds: [], rocks: [], roads: [], tunnels: [],
    keep_out: base.terrain.keep_out, layers: Object.fromEntries(terrainDefinition.textures.map(texture => [texture.role, texture.name])), flat, network,
  },
  pads,
  yaw: { GDI_Refinery: 1, Nod_Refinery: 3 },           // 3 Dec: dock turned to face its own Tiberium field
  turrets: [[-226, 66], [-226, -78]],   // a tower each side of the main defence; GDI and Nod presets are in tower-presets.json
  tiberium: [...field, 0], tiberium_mirror: true, tiberium_radius: 13, harvest_offset: 6,
  harvester_via: { GDI_Refinery: [], Nod_Refinery: [] },
  spawn_area: { x: [-368, -354], y: [-4, 18], centre: [-361, 6] }, spawn_nod: [361, 6],
  // 3 Dec (the owner: too many weapon spawns): only sniper, rocket, laser and repair gun stay of the loose weapons
  pickups_off: ['VoltAutoRifle', 'TiberiumFlechetteGun', 'TiberiumAutoRifle', 'ChemSprayer', 'Shotgun', '_AutoRifle', 'FlameThrower', 'C4Remote'],
  pickups: [[-100, 8], [-60, 58], [-20, -100], [-130, 140], [-44, -70], [-188, -118]],
  props, models: structuredClone(models), spawners,
};
if (recipe.options.baseDefences === 'none') {
  for (const key of ['GDI_Advanced_Guard_Tower','Nod_Obelisk']) {
    delete d.pads[key];
    d.terrain.flat = d.terrain.flat.filter(f => f.key !== key);
  }
  d.npc_spawners = (d.npc_spawners ?? []).filter(s => s.on !== 'Nod_Obelisk');
  d.baseDefences = 'none';
}
// Snow's fixed mirrored Humvees need their baked underside lifted over the
// actual seeded terrain, not the template's seed-11 surface.
{
  const placementNorms = norms ?? readModelNorms(), ground = groundSampler(d);
  for (const m of d.models.filter(model => model.model === 'VDX_GDI_HUMVEE')) {
    const bounds = propBounds(m, placementNorms), offsets = bounds.underside.map(([x,y]) => [x-m.at[0],y-m.at[1]]);
    const heights = offsets.map(([dx,dy]) => ground(m.at[0]+dx,m.at[1]+dy)).filter(Number.isFinite);
    if (heights.length) m.z = Math.max(...heights) - bounds.bottom;
  }
}
if (recipe.tunnelSet) d.tunnelSet = recipe.tunnelSet;
if (recipe.mapRules && Object.keys(recipe.mapRules).length) d.mapRules = structuredClone(recipe.mapRules);
delete d.weather;
d.props = d.props.filter((p) => !/BARR|HEDGHOG|BUNK|LAMP/.test(p.group) || Math.abs(networkHeight(d, ...p.at)) <= 0.4);

// The old clear-weather postprocessing is now intrinsic to recipes.
d.weather = 'clear';
const weather = d.npc_spawners?.find(s => s.script === 'dp88_randomWeather');
if (weather) { const a = weather.params.split(','); a[10] = a[11] = '0'; weather.params = a.join(','); }
const random = (() => { let n = recipe.seed >>> 0; return () => { n = (Math.imul(n,1664525)+1013904223)>>>0; return n/4294967296; }; })();
if (recipe.seed !== 11) {
  norms ??= readModelNorms();
  const shifts = new Map();
  d.models = d.models.map(m => {
    if (!/pine|bush/i.test(m.model)) return m;
    const key = [Math.abs(m.at[0]), m.at[1]].join(',');
    if (!shifts.has(key)) shifts.set(key, [Math.round((random()-.5)*8), Math.round((random()-.5)*8)]);
    const [dx,dy] = shifts.get(key), at = [Math.sign(m.at[0])*(Math.abs(m.at[0])+dx), m.at[1]+dy];
    // Check the west half for both twins; a rejected move must also be mirrored.
    const west = [-Math.abs(at[0]), at[1]];
    const blocked = layout(d).ramps.some(r => west[0]>r.min[0]-2 && west[0]<r.max[0]+2 && west[1]>r.min[1]-2 && west[1]<r.max[1]+2);
    const norm = norms[m.model.toLowerCase()];
    if (blocked || Math.abs(networkHeight(d,...west))>.4) return m;
    // The learned slope favours the original when the seeded alternative adds warnings.
    const warnings = point => check(propMetrics(d, { ...m, at: point }, norm), norm).length;
    const original = [-Math.abs(m.at[0]), m.at[1]];
    const ground = groundSampler(d);
    const acceptable = point => grounding({ ...m, at: point }, ground, norms).status === 'grounded';
    // 26 Dec: this line was lost on 13 Dec, so a tree could move onto a slope that kind of tree never stands on
    const steeper = warnings(west) > warnings(original);
    const chosen = acceptable(west) && !steeper ? west : acceptable(original) ? original : null;
    return chosen ? { ...m, at: [Math.sign(m.at[0]) * Math.abs(chosen[0]), chosen[1]] } : m;
  });
}
if (recipe.trees === 'sparse') {
  const keep = new Map();
  d.models = d.models.filter(m => {
    if (!/pine|bush/i.test(m.model)) return true;
    const key = [Math.abs(m.at[0]),m.at[1]].join(',');
    if (!keep.has(key)) keep.set(key, keep.size%3===0);
    return keep.get(key);
  });
}
if (recipe.trees === 'dense') d.models = d.models.map(m => /bush/i.test(m.model) ? { ...m, model:'pine_sno' } : m);
if (recipe.hills) {
  // Beside the cleared south road and tank-approach road; never in their lanes.
  const sites = [[-56,-84],[-52,38],[-72,-80],[-100,-70],[-32,-116],[-210,8]];
  const offset = Math.floor(random()*sites.length);
  network.snow_piles = Array.from({length:recipe.hills},(_,i)=>snowPile(sites[(i+offset)%sites.length]));
  d.setting = 'An Alpine winter pass with ploughed maintenance roads; low roadside snow banks provide infantry cover.';
}
if (recipe.tunnels === 'few') {
  network.tunnels.halls = network.tunnels.halls.filter(r => r.kind === 'tank');
  network.tunnels.ramps = network.tunnels.ramps.filter(r => r.kind === 'tank');
}
if (recipe.tunnels === 'many') {
  network.tunnels.caves.halls.push(R('cave',-70,162,-30,170));
  network.tunnels.caves.mouths.push(R('mouth',-84,162,-70,170),R('mouth',-30,162,-16,170));
}
if (recipe.options.backDoor) {
  network.clear.push({ path:[[-300,180],[-300,50],[-272,50]], w:16 });
  // Barracks is 49 m from the old north tower. Move that tower forward so
  // a route can reach the Barracks while remaining outside both 60 m radii.
  d.turrets[0]=[-210,-10];
  d.props.push(...pair([prop('BARR',[-214,-10])]));
  d.mapMaker = { backDoor:true };
}
if (recipe.options.extraTowers) {
  // Spawners are mirrored by the existing map pipeline, not duplicated here.
  d.spawners.push(spawn('CnC_Spawner_Cannon_Emplacement',[-149,60]),spawn('CnC_Spawner_Rocket_Emplacement',[-145,-32]));
  d.props.push(...pair([prop('BARR',[-149,64]),prop('BARR',[-149,-32])]));
}
if (recipe.options.extraObelisk) {
  d.extraObelisk = true;
  for (const b of extraDefences(d)) {
    const f = d.terrain.flat.find(f => f.key === b.key);
    const delta = b.pad.map((v,i) => v-d.pads[b.key][i]);
    d.terrain.flat.push({ key: b.key + '_extra', min: f.min.map((v,i)=>v+delta[i]), max: f.max.map((v,i)=>v+delta[i]) });
  }
}
if (recipe.features.repairBays === 'trial') {
  const bays = [
    { team: 'GDI', model: 'mgrep_ag_1', at: [-300, -28], yaw: 0, texture: 'rep^gdi_pad.dds' },
    { team: 'Nod', model: 'mnrep_ag_1', at: [300, -28], yaw: 180, texture: 'rep^nod_pad.dds' },
  ];
  d.repairBayTrial = { enabled: true, default: false, bays, repairPerSecond: 40, health: 500, shield: 0,
    source: 'STOCK Glacier mix only; pad texture names must be resolved from stock data before package build.',
    gates: ['flat terrain under full footprint', 'building-style clearance and overlap', 'vehicle-reachable approach', 'mirrored controller and zone placement'] };
  d.terrain.flat.push(...bays.map(b => ({ key: `repair_bay_${b.team.toLowerCase()}`, min: [b.at[0]-12,b.at[1]-12], max: [b.at[0]+12,b.at[1]+12] })));
  d.props.push(...bays.map(b => ({ group: `REPAIR_${b.team}`, kit: b.model, at: b.at, yaw: b.yaw, texture: b.texture })));
}
if (recipe.name !== 'frost') {
  d.name = recipe.name;
  norms ??= readModelNorms();
  const spacing = norms.dsp_palletbox2?.nearestPropM?.mid ?? 2.5;
    const trial = structuredClone(d);
  // Use the remaining slots first, then trade six bushes for one mirrored set.
  const replace = models.flatMap((m, i) => /bush/i.test(m.model) ? [i] : []).slice(-6);
  if (trial.models.length <= 244 || replace.length === 6) {
    trial.terrain.scatter = [{ model: 'dsp_palletbox2', where: 'any', count: 2, seed: recipe.seed,
      offsets: [[0, 0], [spacing, 0], [0, spacing]], edgePreference: .7, rotation: 'aligned', spacing: 30, nearBases: true }];
    const set = scatterProps(trial);
    if (set.length === 6) {
      if (d.models.length <= 244) d.models.push(...set);
      else replace.forEach((index, i) => { d.models[index] = set[i]; });
    }
  }
}
if (recipe.seed !== 11) d.terrain.seed=recipe.seed;
if (terrainDefinition.generatorProfile === 'mesa-legacy') {
  const ground = groundSampler(d), placementNorms = norms ?? readModelNorms(), handled = new Set();
  for (const m of d.models) {
    if (!/^VDX_/i.test(m.model) || m.at[0] >= 0 || handled.has(m)) continue;
    if (grounding(m, ground, placementNorms).status === 'grounded') continue;
    const twin = d.models.find(q => q !== m && q.model === m.model && q.at[0] === -m.at[0] && q.at[1] === m.at[1]);
    const offsets = Array.from({ length: 10081 }, (_, i) => [((i % 101) - 50), Math.floor(i / 101) - 50])
      .filter(([dx, dy]) => Math.hypot(dx, dy) <= 50).sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
    const spot = offsets.map(([dx, dy]) => [m.at[0] + dx, m.at[1] + dy])
      .find(at => grounding({ ...m, at }, ground, placementNorms).status === 'grounded');
    if (spot) { m.at = spot; handled.add(m); if (twin) { twin.at = [-spot[0], spot[1]]; handled.add(twin); } }
    else {
      const bounds = propBounds(m, placementNorms), offsets = bounds.underside.map(([x,y])=>[x-m.at[0],y-m.at[1]]);
      const at = m.at, heights = offsets.map(([dx,dy])=>ground(at[0]+dx,at[1]+dy)).filter(Number.isFinite);
      if (heights.length) {
        const z = Math.max(...heights) - bounds.bottom;
        m.z = z; handled.add(m);
        if (twin) { twin.z = z; handled.add(twin); }
      }
    }
  }
}
function translateBaseGroup(design, targetDistance) {
  if (targetDistance === undefined) return;
  const entries = Object.entries(design.pads ?? {});
  const side = (key) => /^GDI_/.test(key) ? 'west' : /^(Nod_|Hand_of_Nod)/.test(key) ? 'east' : null;
  const centroid = (name) => {
    const points = entries.filter(([key]) => side(key) === name).map(([, point]) => point);
    return points.length ? points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length], [0, 0]) : null;
  };
  const west = centroid('west'), east = centroid('east');
  if (!west || !east) throw Error('baseDistance requires GDI and Nod base pads');
  const vx = east[0] - west[0], vy = east[1] - west[1], current = Math.hypot(vx, vy);
  if (!current) throw Error('baseDistance cannot move coincident bases');
  const amount = (targetDistance - current) / 2;
  const westShift = [-vx / current * amount, -vy / current * amount];
  const eastShift = [vx / current * amount, vy / current * amount];
  const shiftForSide = (name) => name === 'west' ? westShift : name === 'east' ? eastShift : null;
  const moved = (point, delta) => [+(point[0] + delta[0]).toFixed(3), +(point[1] + delta[1]).toFixed(3)];

  for (const [key, point] of entries) {
    const delta = shiftForSide(side(key));
    if (delta) design.pads[key] = moved(point, delta);
  }
  for (const flat of design.terrain?.flat ?? []) {
    const delta = shiftForSide(side(flat.key)) ?? (['tib', 'spawn'].includes(flat.key) ? westShift : null);
    if (delta) { flat.min = moved(flat.min, delta); flat.max = moved(flat.max, delta); }
  }
  const moveNearby = (point, radius = 150) => {
    if (!Array.isArray(point) || point.length < 2 || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return point;
    const name = point[0] < 0 ? 'west' : point[0] > 0 ? 'east' : null;
    const centre = name === 'west' ? west : name === 'east' ? east : null;
    const delta = shiftForSide(name);
    return centre && delta && Math.hypot(point[0] - centre[0], point[1] - centre[1]) <= radius ? moved(point, delta) : point;
  };
  for (const prop of design.props ?? []) if (prop.at) prop.at = moveNearby(prop.at, 150);
  for (const turret of design.turrets ?? []) if (Array.isArray(turret)) {
    const next = moveNearby(turret, 180); turret[0] = next[0]; turret[1] = next[1];
  }
  for (const spawner of design.spawners ?? []) if (spawner.at) spawner.at = moveNearby(spawner.at, 140);
  for (const pickup of design.pickups ?? []) if (Array.isArray(pickup)) {
    const next = moveNearby(pickup, 140); pickup[0] = next[0]; pickup[1] = next[1];
  }
  if (Array.isArray(design.tiberium)) design.tiberium = moved(design.tiberium, westShift).concat(design.tiberium.slice(2));
  if (design.spawn_area?.x) design.spawn_area.x = design.spawn_area.x.map(x => +(x + westShift[0]).toFixed(3));
  if (design.spawn_area?.centre) design.spawn_area.centre = moved(design.spawn_area.centre, westShift);
  if (Array.isArray(design.spawn_nod)) design.spawn_nod = moved(design.spawn_nod, eastShift);
}

function addVehicleRoute(design, routes) {
  const route = routes?.find((item) => item.kind === 'road');
  if (!route) return;
  const network = design.terrain?.network;
  if (!network) throw Error('vehicle routes require a tunnel-first terrain network');
  const centrePoints = Object.entries(design.pads ?? {}).filter(([key]) => /^GDI_/.test(key)).map(([, point]) => point);
  if (!centrePoints.length) throw Error('vehicle route requires GDI base pads');
  const centreX = centrePoints.reduce((sum, point) => sum + point[0] / centrePoints.length, 0);
  const corridor = (network.clear ?? []).find((item) => item.path?.length >= 3 && Math.abs(item.path.at(-1)[0]) < 0.01 && Math.abs(item.path.at(-1)[1] + 64) < 8);
  const templatePath = corridor?.path ?? [[-250, -64], [-190, -94], [-120, -92], [-60, -108], [0, -64]];
  const startX = Math.max(-design.extent.x + 16, Math.min(templatePath[0][0], centreX + 60));
  const path = structuredClone(templatePath);
  path[0] = [startX, path[0][1]];
  const road = { name: route.name, kind: 'road', path, w: route.width_m };
  design.terrain.roads = [...(design.terrain.roads ?? []), road];
  network.tracks = [...(network.tracks ?? []), { kind: 'dirt', path, w: route.width_m }];
  network.drives = [...(network.drives ?? []), { name: route.name, path, w: route.width_m, z: path.map(() => 0) }];
  if (corridor) { corridor.path = path; corridor.w = Math.max(corridor.w ?? 0, route.width_m); }
  else network.clear = [...(network.clear ?? []), { path, w: route.width_m }];
}

// Apply the optional brief-derived base spacing after recipe changes and before final grounding.
translateBaseGroup(d, recipe.baseDistance);
addVehicleRoute(d, recipe.routes);
// Apply full-footprint grounding after every recipe mutation and seed change.
makeGroundRockPairs(d, norms ?? readModelNorms());
placeSnowTrees(d, norms ?? readModelNorms());
// Never return a layout cache created before recipe mutations.
return structuredClone(d);
}
