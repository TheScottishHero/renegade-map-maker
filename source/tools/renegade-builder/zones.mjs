// zones.mjs (7 Dec 2026, the owner: the local AI must be able to do this offline). The AI invents a place by saying WHAT goes where:
// round the edge, at the back, down each side, by the entrance. This code does the placing, refuses what does not fit, and scores
// the result so a thin or lopsided place is sent back for another go. Front is -y; the middle and the way in stay open.
//   node zones.mjs things
//   node zones.mjs save <new preset name> <spec as JSON>
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { drawnMeshes } from './drawn-meshes.mjs';
import { loadMissionModels } from './mission-models.mjs';
import { perimeter, woodFence, fence } from './layouts.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const prop = (model, x, y, deg = 0) => ({ model, offset: [x, y], deg });
const row = (model, n, dx, y = 0, deg = 0) => Array.from({ length: n }, (_, i) => prop(model, +((i - (n - 1) / 2) * dx).toFixed(2), y, deg));
const part = (model, x = 0, y = 0, yaw = 0, from = 'M01') => ({ from, model, offset: [x, y], yaw });

const pair = (model, x, y) => [prop(model, -x, y), prop(model, x, y)];
const tent = (inside) => ({ parts: [part('cut-2eb44e5b', 0, 0, 3, 'M08')], props: inside, building: true });

// what can be asked for. Each is a small group that belongs together, centred on 0,0 with its long side along x.
export const THINGS = {
  crates: { props: [...row('dsp_srcrate', 3, 1.4), prop('dsp_srcrate', 0, 1.3)] },
  drums: { props: [...row('dsp_metdrum01', 4, 1.3, -0.8), ...row('dsp_metdrum01', 4, 1.3, 0.8)] },
  pallets: { props: row('dsp_woodpallet', 3, 2.4) },
  container: { props: [prop('dsp_container', 0, 0, 90)] },
  sandbags: { props: row('dsp_sandbags', 3, 2.4, 0, 90) },
  logs: { parts: [part('log-pile', -1.6), part('log-pile', 1.6)] },
  hay: { props: row('dsp_haybail', 3, 3.4) },
  'vats': { props: row('dsp_tibvattall', 2, 4) },
  machine: { props: [prop('dsp_tibmachine', 0, 0)] },
  spill: { props: [prop('dsp_tibspill', -1.5, 0), prop('dsp_metdrum04', 1.8, 0), prop('dsp_metdrum05', 3, 0.4)] },
  table: { props: [prop('dsp_table', 0, 0), prop('dsp_chair', 0, -1.4, 90), prop('dsp_chair', 0, 1.4, 270)] },
  barrier: { parts: [part('barrier-low')] },
  house: { parts: [part('l01-f_house', 0, 0, 2)], building: true },
  barn: { parts: [part('barn001')], building: true },
  cells: { parts: [part('prison-cells')], building: true },
  tower: { parts: [part('gdi-tower', 0, 0, 3, 'M06')], building: true, corner: true },
  // 8 Dec: what the local AI asked for and did not have. Each model was drawn and looked at; names in the catalogue are not trusted.
  // The tent is the mission's own (M08), open end to the front, and is never left empty.
  tent: tent([...pair('dsp_srcrate', 2.3, 0.6), ...pair('dsp_srcrate', 2.3, 2)]),
  'barracks tent': tent([...pair('dsp_bunkbeds', 1.55, -1.9), ...pair('dsp_bunkbeds2', 1.55, 2)]),
  'medical tent': tent([...pair('dsp_bunkbeds', 1.55, 1), ...pair('dsp_ivbagred', 1.55, -2), prop('dsp_co2tank', 0, 3.8), prop('dsp_co2tank', 0.7, 3.8)]),
  shed: { props: [prop('dsp_holdshack', 0, 0)], building: true },
  'water tower': { props: [prop('dsp_tower2', 0, 0)], building: true },
  generator: { props: [prop('dsp_genrtr', -1.2, 0), prop('dsp_metdrum03', 0.3, 0), prop('dsp_co2tank', 1.4, 0)] },
  rubble: { props: [prop('dsp_rubblewall', -2.2, 0), prop('dsp_rubble3', 1.4, 0.3), prop('dsp_x6rubble5', 4.4, -0.2)] },
  rocks: { props: [prop('dsp_rock2', -2.6, 0), prop('dsp_rock1', 1.8, 0, 90)] },
  campfire: { props: [prop('dsp_firelog', 0, 0), prop('dsp_firelog', 0.2, 0.1, 80), prop('dsp_bench', 0, -2, 90), prop('dsp_bench', 0, 2, 90)] },
  benches: { props: row('dsp_bench', 2, 4.2, 0, 90) },
  roadblock: { props: [prop('dsp_concretwal', -1.4, 0), prop('dsp_concretwal', 1.4, 0), prop('dsp_cone', -3.2, 0), prop('dsp_cone', 3.2, 0)] },
  bricks: { props: row('dsp_palletbrick', 2, 3) },
  ammo: { props: [prop('dsp_llongcrate', 0, -0.9), prop('dsp_llongcrate', 0, 0.9), prop('dsp_lrcrate', 3.5, 0)] },
  'drum stack': { props: row('dsp_drumstack1', 2, 2.6) },
  tyres: { props: [prop('dsp_harvytire', -2.9, 0, 40), prop('dsp_harvytire', 0, 0.2, 15), prop('dsp_lgtoolbox', 2.4, 0)] },
};
// 7 Dec: hay turned up in a field hospital. These only go where the place's title says they belong.
export const BELONGS = {
  // 8 Dec: concrete guard towers turned up in villages and a field hospital
  tower: /outpost|checkpoint|prison|base|military|army|depot|dump|containment|fort|bunker|guard|border/i,
  hay: /farm|barn|stable|ranch|village|mill|market|field$/i,
  logs: /lumber|wood|saw|mill|farm|cabin|camp|mine|village|hunter/i,
  vats: /lab|tiberium|containment|spill|extract|research|chemical|factory/i,
  spill: /spill|tiberium|contaminat|wreck|crash|bomb|dead|depot/i,
  cells: /prison|jail|police|outpost|detention/i,
  barn: /farm|barn|stable|ranch|village|mill|lumber|saw|market/i,
  house: /village|farm|town|house|cabin|inn|church|home|street|school|clinic|hospital|police/i,
  tent: /camp|military|army|base|outpost|hospital|medical|clinic|refugee|mine|expedition|research|checkpoint|hunter/i,
  'barracks tent': /camp(?!fire)|military|army|base|outpost|barracks|refugee/i,
  'medical tent': /hospital|medical|clinic|aid|refugee|field camp/i,
  shed: /farm|village|mill|lumber|saw|mine|quarry|camp|yard|station|workshop|hunter|motor/i,
  'water tower': /farm|village|town|depot|base|station|ranch/i,
  generator: /camp|hospital|medical|military|army|base|outpost|mine|lab|research|depot|station|workshop|radio|checkpoint/i,
  rubble: /bomb|ruin|wreck|destroy|collapse|war|crash|quarry|demolish/i,
  rocks: /mine|quarry|cave|crash|tiberium|mountain/i,
  campfire: /camp|hunter|lumber|cabin|expedition|refugee|outpost/i,
  benches: /village|town|market|camp|station|park|church|school|square|street/i,
  roadblock: /road|check|border|street|military|army|bomb|outpost|base|containment/i,
  bricks: /build|construct|village|town|bomb|ruin|yard|quarry|street/i,
  ammo: /ammo|depot|dump|military|army|base|outpost|bunker|supply|checkpoint/i,
  tyres: /motor|garage|vehicle|depot|workshop|scrap|junk|convoy|yard/i,
};
export const EDGES = { walls: perimeter, low: () => fence(18), wood: () => woodFence(18), trees: () => [], none: () => [] };
const TREES = [[-24, 24], [-8, 27], [9, 27], [24, 23], [-27, 4], [27, 2], [-26, -17], [26, -18]];
export const ZONES = ['back', 'left', 'right', 'entrance', 'corners'];

const boxCache = new Map();
// footprint of one prop or part at 0,0 with no turn: [[x0, x1], [y0, y1]]
function footprint(item) {
  const key = item.model + ':' + (item.yaw ?? 0);
  if (!boxCache.has(key)) {
    let pts;
    if (item.from) {
      const p = loadMissionModels([{ from: item.from, model: item.model, at: [0, 0], solid: true }], here('../game-data')).placements[0];
      const turn = ((item.yaw ?? 0) % 2) === 1;
      const half = [0, 1].map((a) => Math.max(...p.meshes.flatMap((m) => [Math.abs(m.min[a] - p.anchor[a]), Math.abs(m.max[a] - p.anchor[a])])));
      const [hx, hy] = turn ? [half[1], half[0]] : half;
      pts = [[-hx, -hy], [hx, hy]];
    } else pts = drawnMeshes(fs.readFileSync(here('../game-data/Archive/always/' + item.model + '.w3d'))).flatMap((m) => m.verts);
    boxCache.set(key, pts.map((v) => [v[0], v[1]]));
  }
  const c = Math.cos((item.deg ?? 0) * Math.PI / 180), s = Math.sin((item.deg ?? 0) * Math.PI / 180);
  const v = boxCache.get(key).map(([a, b]) => [item.offset[0] + c * a - s * b, item.offset[1] + s * a + c * b]);
  return [0, 1].map((k) => [Math.min(...v.map((p) => p[k])), Math.max(...v.map((p) => p[k]))]);
}
const join = (boxes) => [0, 1].map((k) => [Math.min(...boxes.map((b) => b[k][0])), Math.max(...boxes.map((b) => b[k][1]))]);
export const boxOf = (group) => join([...(group.props ?? []), ...(group.parts ?? [])].map(footprint));

// quarter turns move a whole group (used for the sides)
const spin = (group, q) => {
  const at = ([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][q];
  return { props: (group.props ?? []).map((p) => ({ ...p, offset: at(p.offset), deg: (p.deg + q * 90) % 360 })), parts: (group.parts ?? []).map((p) => ({ ...p, offset: at(p.offset), yaw: (p.yaw + q) % 4 })) };
};
const move = (group, dx, dy) => {
  const m = (p) => ({ ...p, offset: [+(p.offset[0] + dx).toFixed(2), +(p.offset[1] + dy).toFixed(2)] });
  return { props: (group.props ?? []).map(m), parts: (group.parts ?? []).map(m) };
};

const GAP = 1.2;
const DEPTH = 15.8;   // 8 Dec: things stand against the edge, not metres in from it (the places looked sparse)
const SMALL = ['crates', 'drums', 'pallets', 'logs', 'hay', 'sandbags', 'ammo', 'rubble', 'rocks', 'bricks', 'drum stack'];   // what gaps are filled with
const clash = (a, b) => Math.min(...[0, 1].map((k) => Math.min(a[k][1], b[k][1]) - Math.max(a[k][0], b[k][0]))) > 0.25;

// back and sides, then the gaps are filled with more of the small things this place already uses
function sides(spec) {
  const asked = ZONES.flatMap((z) => spec[z] ?? []);
  const own = SMALL.filter((n) => asked.includes(n));
  const fill = [...own, ...['crates', 'drums', 'pallets'].filter((n) => !own.includes(n))];
  const zones = ['back', 'left', 'right'], names = Object.fromEntries(zones.map((z) => [z, [...(spec[z] ?? [])]]));
  const lines = Object.fromEntries(zones.map((z) => [z, line(names[z], z)]));
  let next = 0;
  for (const zone of zones) {
    const others = zones.filter((z) => z !== zone).flatMap((z) => lines[z]).map(boxOf);
    for (let tries = 0; tries < fill.length && names[zone].length < 7; tries++) {
      const more = next % 2 ? [fill[next % fill.length], ...names[zone]] : [...names[zone], fill[next % fill.length]];
      next++;
      let made;
      try { made = line(more, zone); } catch { continue; }
      if (made.some((q) => others.some((o) => clash(boxOf(q), o)))) continue;
      names[zone] = more; lines[zone] = made; tries = -1;
    }
  }
  return zones.flatMap((z) => lines[z]);
}
// line the groups up along one side, centred; each is pushed back against that side
function line(names, zone) {
  const side = zone === 'left' ? 1 : zone === 'right' ? 3 : 0;
  const groups = names.map((n) => { const g = spin(THINGS[n], side); return { name: n, g, box: boxOf(g) }; });
  const axis = side ? 1 : 0, room = side ? 22 : 26;
  const length = groups.reduce((sum, q) => sum + q.box[axis][1] - q.box[axis][0] + GAP, -GAP);
  if (length > room) throw new Error(zone + ' is too full: ' + names.join(', ') + ' need ' + length.toFixed(0) + ' m of ' + room + '. Ask for fewer there.');
  let at = -length / 2;
  return groups.map(({ name, g, box }) => {
    const along = at - box[axis][0];
    at += box[axis][1] - box[axis][0] + GAP;
    const dx = side === 1 ? -DEPTH - box[0][0] : side === 3 ? DEPTH - box[0][1] : along;
    const dy = side ? along : DEPTH - box[1][1];
    return { name, ...move(g, dx, dy) };
  });
}

const ALIASES = { drum: 'drums', barrel: 'drums', barrels: 'drums', crate: 'crates', pallet: 'pallets', log: 'logs', 'log pile': 'logs', 'log-pile': 'logs', woodpile: 'logs', sandbag: 'sandbags', 'barn house': 'barn', containers: 'container', barriers: 'barrier', tents: 'tent', sheds: 'shed', 'medical tents': 'medical tent', tables: 'table', towers: 'tower', 'hay bales': 'hay', haybales: 'hay', logpile: 'logs', 'supply crate': 'crates', 'wooden-crate': 'crates', shelter: 'tent', 'treatment tent': 'medical tent', 'first aid station': 'medical tent', 'bandage station': 'medical tent', 'medical supplies': 'medical tent', bench: 'benches', rock: 'rocks', debris: 'rubble', 'debris field': 'rubble', 'rubble piles': 'rubble', 'collapsed building': 'rubble', 'security gate': 'roadblock', checkpoint: 'roadblock', fire: 'campfire', 'tire stack': 'tyres', tires: 'tyres' };
// the word as the model wrote it, or as we know it: dashes, capitals and "small", "wooden" and the like in front are ignored.
// What still is not known keeps its own spelling, so the note about it shows what was asked.
const known = (word) => {
  const tidy = String(word).toLowerCase().replace(/[-_]+/g, ' ').trim();
  for (const w of [tidy, tidy.replace(/^(small|large|big|old|wooden|metal) /, '')]) {
    if (Object.hasOwn(ALIASES, w)) return ALIASES[w];
    if (Object.hasOwn(THINGS, w)) return w;
  }
  return word;
};
export const plain = (spec) => Object.fromEntries(Object.entries(spec).map(([k, v]) => [k, ZONES.includes(k) && Array.isArray(v) ? v.map(known) : v]));

export function layout(asked) {
  const spec = plain(asked);
  const list = (zone) => spec[zone] ?? [];
  if (!Object.hasOwn(EDGES, spec.edge ?? '')) throw new Error('edge must be one of: ' + Object.keys(EDGES).join(', '));
  const words = [...new Set(ZONES.flatMap((z) => (Array.isArray(spec[z]) ? spec[z] : [])))];
  const fits = (n) => !BELONGS[n] || BELONGS[n].test(spec.title ?? '');
  const unknown = words.filter((n) => !Object.hasOwn(THINGS, n)), misplaced = words.filter((n) => Object.hasOwn(THINGS, n) && !fits(n));
  if (unknown.length || misplaced.length) {
    throw new Error([...unknown.map((n) => 'there is no "' + n + '"'), ...misplaced.map((n) => n + ' does not belong in a ' + (spec.title ?? 'place with no title'))].join('; ')
      + '. Use ONLY these for this place: ' + Object.keys(THINGS).filter(fits).join(', '));
  }
  for (const zone of ZONES) {
    if (!Array.isArray(list(zone))) throw new Error(zone + ' must be a list');
    for (const n of list(zone)) if (THINGS[n].corner && zone !== 'corners') throw new Error(n + ' goes in corners only');
    if (zone !== 'corners' && zone !== 'back' && zone !== 'left' && zone !== 'right') for (const n of list(zone)) if (THINGS[n].building) throw new Error('no buildings in the entrance');
  }
  if (list('corners').length > 2 || list('corners').some((n) => n !== 'tower')) throw new Error('corners takes only "tower", at most two, or nothing');
  if (list('entrance').length > 2) throw new Error('the entrance holds at most two things, one each side of the way in');
  const placed = sides(spec);
  // entrance things flank the way in; towers stand in the front corners
  list('entrance').forEach((n, i) => { const box = boxOf(THINGS[n]), side = i ? 1 : -1; placed.push({ name: n, ...move(THINGS[n], side > 0 ? 4 - box[0][0] : -4 - box[0][1], -13 - (box[1][0] + box[1][1]) / 2) }); });
  list('corners').forEach((n, i) => placed.push({ name: n, ...move(THINGS[n], i ? 13.4 : -13.4, -17.5) }));
  const boxes = placed.map((q) => ({ name: q.name, box: boxOf(q) }));
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const over = [0, 1].map((k) => Math.min(boxes[i].box[k][1], boxes[j].box[k][1]) - Math.max(boxes[i].box[k][0], boxes[j].box[k][0]));
    if (Math.min(...over) > 0.25) throw new Error(boxes[i].name + ' and ' + boxes[j].name + ' would be inside each other. Move one to another zone or leave it out.');
  }
  // an edge gives way where a corner tower stands
  const edge = EDGES[spec.edge]().map((p) => ({ from: p.ref.from, model: p.ref.model, offset: p.at, yaw: p.yaw ?? 0 }))
    .filter((p) => !(list('corners').length && p.offset[1] <= -14 && /wall-corner|wall-post|barrier|fence/.test(p.model) && Math.abs(p.offset[0]) > 8));
  const trees = spec.edge === 'trees' ? TREES.map(([x, y]) => part('pine_grn', x, y)) : [];
  return { parts: [...edge, ...trees, ...placed.flatMap((q) => q.parts ?? [])], props: placed.flatMap((q) => q.props ?? []) };
}

// the first that matches the title wins
const SIGNATURE = [[/hospital|medical|clinic|first aid/i, 'medical tent'], [/bomb|ruin|destroy|collapse/i, 'rubble'], [/\bmine\b|quarry/i, 'rocks'], [/motor|garage|vehicle/i, 'tyres'], [/ammo|army|military/i, 'ammo'], [/farm/i, 'hay'], [/lumber|saw ?mill/i, 'logs'], [/camp(?!fire)/i, 'tent']];

// 8 Dec: the model repeated a refused layout until it ran out of turns. What can be put right is put right, and said.
export function repair(asked) {
  const spec = plain(asked), notes = [];
  const lists = Object.fromEntries(ZONES.map((z) => [z, Array.isArray(spec[z]) ? [...spec[z]] : []]));
  let edge = spec.edge;
  if (!Object.hasOwn(EDGES, edge ?? '')) { edge = /concrete|wall|stone/i.test(edge) ? 'walls' : /wood|timber/i.test(edge) ? 'wood' : 'low'; notes.push('edge ' + spec.edge + ' became ' + edge); }
  for (const zone of ZONES) lists[zone] = lists[zone].filter((n) => {
    if (!Object.hasOwn(THINGS, n)) { notes.push('there is no "' + n + '"'); return false; }
    if (BELONGS[n] && !BELONGS[n].test(spec.title ?? '')) { notes.push(n + ' does not belong in a ' + spec.title); return false; }
    return true;
  });
  const roomiest = () => ['left', 'right', 'back'].sort((a, b) => lists[a].length - lists[b].length)[0];
  // roadblocks stand at the way in, not down the sides
  for (const zone of ['back', 'left', 'right']) lists[zone] = lists[zone].filter((n) => {
    if (n !== 'roadblock') return true;
    if (lists.entrance.includes(n)) notes.push('roadblock only goes at the entrance'); else { lists.entrance.unshift(n); notes.push('roadblock moved to entrance'); }
    return false;
  });
  // one is enough of these
  for (const n of ['water tower', 'campfire']) {
    let seen = false;
    for (const zone of ZONES) lists[zone] = lists[zone].filter((m) => { if (m !== n) return true; if (seen) { notes.push('only one ' + n); return false; } seen = true; return true; });
  }
  // 8 Dec: a mine with no rocks and a bombed street with no rubble. The thing that makes the place is put in, first in line.
  const own = SIGNATURE.find(([rule]) => rule.test(spec.title ?? ''))?.[1];
  if (own && !ZONES.some((z) => lists[z].includes(own))) { const zone = roomiest(); lists[zone].unshift(own); notes.push('added ' + own + ', a ' + spec.title + ' needs it'); }
  const moveOut = (zone, rule, to) => { for (const n of lists[zone].filter(rule)) { lists[zone].splice(lists[zone].indexOf(n), 1); const dest = to(); lists[dest].push(n); notes.push(n + ' moved to ' + dest); } };
  for (const zone of ['back', 'left', 'right', 'entrance']) moveOut(zone, (n) => THINGS[n].corner, () => 'corners');
  moveOut('corners', (n) => !THINGS[n].corner, roomiest);
  moveOut('entrance', (n) => THINGS[n].building, () => 'back');
  while (lists.entrance.length > 2) { const n = lists.entrance.pop(); lists[roomiest()].push(n); notes.push(n + ' moved off the entrance'); }
  if (lists.corners.length > 2) { lists.corners.length = 2; notes.push('only two towers'); }
  return { spec: { ...spec, edge, ...lists }, notes: [...new Set(notes)] };
}

// take away what will not fit until the rest does
function fitted(spec, notes) {
  for (let tries = 0; tries < 20; tries++) {
    try { return layout(spec); } catch (e) {
      const full = /^(back|left|right) is too full/.exec(e.message), inside = /^([a-z]+) and ([a-z]+) would be inside/.exec(e.message);
      if (full) notes.push(spec[full[1]].pop() + ' left off the ' + full[1] + ', no room');
      else if (inside) {
        const zone = ['entrance', 'right', 'left', 'back'].find((z) => spec[z].includes(inside[2]) || spec[z].includes(inside[1]));
        if (!zone) throw e;
        const name = spec[zone].includes(inside[2]) ? inside[2] : inside[1];
        spec[zone].splice(spec[zone].lastIndexOf(name), 1);
        notes.push(name + ' left off the ' + zone + ', no room');
      } else throw e;
    }
  }
  throw new Error('too much to fit. Ask for fewer things.');
}

// out of 10, with what to change. Below PASS the place is not saved.
export const PASS = 7;
export function score(spec) {
  const list = (zone) => spec[zone] ?? [], all = ZONES.flatMap(list), advice = [];
  let points = 10;
  const lose = (n, why) => { points -= n; advice.push(why); };
  if (all.length < 4) lose(3, 'it looks empty: use at least 4 things');
  if (!list('back').length) lose(2, 'put something at the back');
  if (!list('left').length || !list('right').length) lose(2, 'use both sides, left and right');
  if (new Set(all).size < 3) lose(2, 'use at least 3 different things');
  if (spec.edge === 'none' && !list('entrance').length) lose(2, 'give it an edge or something at the entrance so it reads as a place');
  if (list('back').length + list('left').length + list('right').length > 10) lose(2, 'too crowded: leave room to move and fight');
  return { points: Math.max(0, points), advice };
}

// how alike two places are: share of the same things (0 to 1)
export function likeness(a, b) {
  const things = (s) => ZONES.flatMap((z) => s[z] ?? []).sort();
  const left = things(b);
  const shared = things(a).filter((n) => { const i = left.indexOf(n); if (i >= 0) left.splice(i, 1); return i >= 0; }).length;
  return shared / Math.max(things(a).length, things(b).length, 1);
}
const invented = () => fs.readdirSync(here('preset-library')).filter((f) => f.endsWith('.json')).flatMap((f) => { try { const p = JSON.parse(fs.readFileSync(here('preset-library/' + f), 'utf8')); return p.spec && p.tags?.includes('invented') ? [p] : []; } catch { return []; } });

const verdictFile = () => here('verdicts.json');
export const verdicts = () => (fs.existsSync(verdictFile()) ? JSON.parse(fs.readFileSync(verdictFile(), 'utf8')) : []);

export function zonePreset(id, spec, others = invented()) {
  const fixed = repair(spec), notes = fixed.notes;
  spec = fixed.spec;
  const made = fitted(spec, notes);
  const s = score(spec);
  if (s.points < PASS) throw new Error('score ' + s.points + '/10, not saved. ' + [...s.advice, ...notes].join('; ') + '. Use only: ' + Object.keys(THINGS).filter((n) => !BELONGS[n] || BELONGS[n].test(spec.title ?? '')).join(', '));
  if (verdicts().some((v) => v.verdict === 'bin' && JSON.stringify(v.spec) === JSON.stringify(spec))) throw new Error('the owner has already binned exactly this. Change it.');
  const twin = others.find((p) => p.spec.title !== spec.title && likeness(p.spec, spec) >= 0.8);
  if (twin) throw new Error('too like ' + twin.title + ' (' + twin.id + '). Use things that make this place different.');
  return { id, kind: 'buildings', title: String(spec.title ?? id).slice(0, 60), tags: ['invented'], radius: 30, minRadius: 30, spec, score: s.points, left_out: notes, ...made };
}

const wantedFrom = (text, forWhat) => { for (const [, wanted] of text.matchAll(/there is no "([^"]{1,40})"/g)) fs.appendFileSync(here('wanted-things.txt'), wanted + ' (for ' + forWhat + ')' + String.fromCharCode(10)); };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, json] = process.argv.slice(2);
  try {
    if (what === 'things') console.log('things: ' + Object.keys(THINGS).join(', ') + '\nedges: ' + Object.keys(EDGES).join(', '));
    else {
      if (what !== 'save' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '') || !json) throw new Error('usage: node zones.mjs things | save <new preset name> <spec as JSON>');
      const file = here('preset-library/' + id + '.json');
      if (fs.existsSync(file)) throw new Error('preset ' + id + ' already exists (use a new name)');
      const preset = zonePreset(id, JSON.parse(json));
      fs.writeFileSync(file, JSON.stringify(preset, null, 1));
      for (const note of preset.left_out) wantedFrom(note, preset.title);
      console.log('saved preset ' + id + ', score ' + preset.score + '/10' + (preset.left_out.length ? '; left out: ' + preset.left_out.join(', ') : ''));
    }
  } catch (e) {
    if (json) wantedFrom(e.message, id);
    console.log('FAILED: ' + e.message); process.exit(1);
  }
}
