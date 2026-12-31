// field-dress.mjs (25 Dec 2026, the owner: "maps are so bland ... no feel to them or thought"): the ground BETWEEN the places.
// Three layers, west half made and mirrored: rocks and plants gathered at the foot of the cliffs (never sprinkled in the open),
// trees up on the slopes, and small scenes beside the roads that say what happened there and give cover between two places.
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { openness, nearest } from '../renegade-builder/outline.mjs';
import { FIT } from '../renegade-builder/theme-check.mjs';
import { sizeOf, boxOf as looseBox, mirrorDeg } from './fit-out.mjs';
export { mirrorDeg };
import { isReal, putReal, realBox, realSize } from '../renegade-builder/real-pieces.mjs';
import { under } from './realism.mjs';
import { LAMPS, FIRES } from '../renegade-builder/effects.mjs';
import { channel } from '../renegade-builder/valley.mjs';
import { baseName } from '../renegade-builder/finishes.mjs';
import { namedScenes } from './scene-names.mjs';
import { ALL, LIB, layout, fitting, leansFor, storiesNamed, wished, firstOf, atShore, isSite } from './structures.mjs';
const boxOf = (m) => (m.real ? realBox(m) : looseBox(m));

const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const spin = ([x, y], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const ROCKS = (look) => FIT.looks[look].rocks;   // measured to match the ground: rules/theme-fit.json
const PLANTS = {
  snow: { foot: ['pine_sno', 'pine_sno', 'dsp_small_dead'], slope: 'pine_sno', slopeStep: 17 },
  desert: { foot: ['dsp_dead_bush', 'dsp_small_dead', 'dsp_dead_bush'], slope: 'dsp_dead_bush', slopeStep: 26 },
  grass: { foot: ['dsp_large_bush', 'dsp_small_bush', 'dsp_large_bush'], slope: 'dsp_large_bush', slopeStep: 13 },
  city: { foot: ['dsp_dead_bush', 'dsp_small_dead'], slope: null, rocks: ['dsp_rubble3', 'dsp_x6rubble3', 'dsp_x6rubble1', 'dsp_rubble4'] },
  town: { foot: ['dsp_large_bush', 'dsp_small_bush'], slope: 'dsp_large_bush', slopeStep: 16 },
  village: { foot: ['dsp_large_bush', 'dsp_small_bush', 'dsp_large_bush'], slope: 'dsp_large_bush', slopeStep: 14 },
};
// [model, along the road, away from the road, turn]. story = why it is there
export const SCENES = {
  'frontier camp': { story: 'the last post at the end of the road: stores, fuel and a fire, far from help', items: [['dsp_firelog', 0, 2, 0], ['dsp_mrcrate', -3, 3.6, 20], ['dsp_srcrate', -1.4, 4.4, 330], ['dsp_llongcrate', 2.8, 4.2, 10], ['dsp_metdrum01', 5.2, 2.4, 0], ['dsp_metdrum04', 5.6, 3.6, 80], ['dsp_sandbags', 0, 6.6, 0], ['dsp_sandbags', -5.6, 2.2, 90]] },
  // 27 Dec (the owner: "objects that make sense, like what you would find in real life"): built pieces (rl-, real-pieces.mjs) with what goes with them
  'road works': { story: 'drains going in under the road, half finished', items: [['rl-pipes', 0, 2.8, 0], ['rl-chevron', -4.6, 0.6, 0], ['dsp_cone', -3.2, 0.3, 0], ['dsp_cone', 3.2, 0.3, 0], ['dsp_sawhorse', 4.4, 1.2, 0], ['dsp_palletbrick', 4.6, 3.6, 0]] },
  'oil well': { story: 'the reason somebody came here first', items: [['rl-pumpjack', 0, 3.4, 0], ['rl-hazard', -6.1, 1.4, 0], ['dsp_metdrum01', 5, 2.4, 0], ['dsp_metdrum04', 5.9, 2.9, 80], ['dsp_metdrum03', 5.2, 3.6, 30]] },
  'power line': { story: 'the wires that feed both bases', items: [['rl-powerline', 0, 2.6, 0], ['dsp_wirecoil2', -9.4, 3, 40]] },
  'road lamp': { story: 'a lit stretch with a bench of stores under it', items: [['rl-lamp', 0, 1.6, 0], ['dsp_srcrate', 1.4, 2, 20], ['dsp_metdrum01', -1.3, 1.9, 0]] },
  'bus stop': { story: 'where the town went to work from', items: [['rl-shelter', 0, 2, 0], ['rl-lamp', -4.6, 1.6, 0]] },
  'village well': { story: 'the village fetched its water here', items: [['rl-well', 0, 2.4, 0], ['dsp_woodpallet', 3, 2.2, 10], ['dsp_haybail', -3.4, 2.6, 80]] },
  'lookout': { story: 'somebody watched this bend', items: [['rl-lookout', 0, 3, 0], ['dsp_sandbags', -4.2, 1.6, 0], ['dsp_srcrate', 3.6, 2.4, 15]] },
  'road post': { story: 'a checkpoint nobody mans any more', items: [['rl-hut', 0, 2.6, 0], ['rl-barrier', 4.6, 0.8, 0], ['rl-block', -5.4, 1.2, 0], ['dsp_cone', 7.6, 0.6, 0]] },
  'radio post': { story: 'the only link over the mountains', items: [['rl-mast', -1.6, 3, 0], ['dsp_genrtr', 5.2, 2.4, 0], ['dsp_mrcrate', -5, 2.6, 15]] },
  'freight yard': { story: 'containers dropped here when the road closed', items: [['rl-stack', 0, 4.4, 0], ['rl-container', -8.2, 3.4, 12], ['dsp_mrcrate', 5, 2.2, 20]] },
  'site office': { story: 'the builders locked up and left', items: [['rl-office', 0, 3, 0], ['rl-skip', 7, 2.4, 0], ['dsp_sawhorse', -5, 1.6, 0]] },
  'wall repairs': { story: 'a wall half mended', items: [['rl-scaffold', 0, 3, 0], ['dsp_palletbrick', -5, 2.2, 0], ['rl-skip', 7, 2.2, 0]] },
  'farm store': { story: 'corn from the fields round about', items: [['rl-silo', 0, 4, 0], ['dsp_haybail', -4.6, 2.4, 0], ['dsp_haybail2', -4.4, 4.8, 30]] },
  'wind pump': { story: 'water for the animals', items: [['rl-windpump', 0, 3, 0], ['rl-fence', -6, 2.4, 0], ['rl-fence', 7.1, 2.4, 0]] },
  'old field': { story: 'a field nobody ploughs now', items: [['rl-fence', -3.05, 1.4, 0], ['rl-fence', 3.05, 1.4, 0], ['rl-scarecrow', 0.6, 4.2, 0], ['dsp_haybail', 4.2, 4, 20]] },
  'water tower': { story: 'the village filled its cans here', items: [['rl-watertower', 0, 3.8, 0], ['dsp_woodpallet', 4, 2, 10]] },
  'mine loading': { story: 'rock from the mine, waiting for a lorry', items: [['rl-conveyor', 0, 5.4, 0], ['rl-cart', -1, 0.9, 0]] },
  'timber stack': { story: 'cut last winter', items: [['rl-logs', 0, 2.4, 0], ['rl-logs', 6.4, 2.6, 4], ['dsp_sawhorse', -4.2, 1.8, 0]] },
  'listening post': { story: 'somebody listened to the sky from here', items: [['rl-dish', 0, 3.6, 0], ['rl-genset', 5.6, 2.4, 0], ['dsp_mrcrate', -4.2, 2.4, 15]] },
  'solar post': { story: 'power where no wire goes', items: [['rl-solar', 0, 2.4, 0], ['dsp_genrtr', 5.2, 2.2, 0]] },
  'wind turbine': { story: 'it still turns when the wind is up', items: [['rl-turbine', 0, 3.6, 0]] },
  'crossroads': { story: 'the lights still work', items: [['rl-signals', 0, 1.2, 0], ['rl-hydrant', -2.6, 1.2, 0], ['rl-bench', -6.4, 1.9, 0]] },
  'billboard': { story: 'the last poster blew away long ago', items: [['rl-billboard', 0, 3, 0], ['rl-bench', -7, 1.8, 0]] },
  'market': { story: 'market day was cut short', items: [['rl-stall', 0, 2, 0], ['rl-stall', 5, 2.2, 0], ['dsp_woodpallet', -3.4, 2, 10]] },
  'pipeline': { story: 'it feeds both sides, so nobody cut it', items: [['rl-pipeline', 0, 2.2, 0], ['rl-hazard', -8.4, 1.4, 0]] },
  'old camp': { story: 'a patrol camped here for a month', items: [['rl-tent', 0, 4, 0], ['rl-latrine', 6.6, 3.4, 0], ['dsp_firelog', -4.6, 2, 0]] },
  'end of the line': { story: 'the last train never left', items: [['rl-wagon', 0, 2.8, 0], ['dsp_mrcrate', -8, 2.2, 20]] },
  'garage yard': { story: 'somebody took the tools', items: [['rl-workshop', 0, 4.8, 0], ['rl-tyres', 7.6, 2.4, 0]] },
  'saw mill': { story: 'the logs still lie by the bench', items: [['rl-sawbench', 0, 3.4, 0], ['rl-logs', 7.2, 3, 0]] },
  'broken-down truck': { story: 'a supply truck that never made it, its load beside it', items: [['vdx_nod_truck', 0, 2.6, 82], ['dsp_harvytire', 4.6, 2, 15], ['dsp_lrcrate', -5, 3.2, 20], ['dsp_mrcrate', -5.3, 1.2, 70]] },
  'burnt-out patrol': { story: 'a scout caught on the road', items: [['vdx_gdi_humvee', 0, 2.4, 60], ['dsp_metdrum03', 3.8, 1.6, 0], ['dsp_harvytire', -3.9, 2, 40]] },
  'dug-in tank': { story: 'an old tank used as a strong point', items: [['vdx_nod_ltank', 0, 3, 100], ['dsp_sandbags', -4.7, 1.2, 0], ['dsp_sandbags', 4.7, 1.2, 0]] },
  'watch camp': { story: 'where a patrol slept: fire, radio, stores', items: [['dsp_firelog', 0, 2.2, 0], ['dsp_mrcrate', -2.6, 3.4, 20], ['dsp_srcrate', 2.4, 3.6, 330], ['dsp_sandbags', 0, 5.4, 0]] },
  'cable works': { story: 'engineers laying cable to the next post', items: [['dsp_wirecoil', -1.6, 2, 0], ['dsp_wirecoil2', 1.7, 2.3, 50], ['dsp_sawhorse', 4.4, 1.2, 0], ['dsp_lgtoolbox', -4, 2, 15]] },
  'supply drop': { story: 'stores waiting to be moved up', items: [['dsp_slongcrate', 0, 1.6, 0], ['dsp_llongcrate', 0.4, 3.4, 0], ['dsp_palletbox2', 5.2, 2.2, 0], ['dsp_palletbox', -5.2, 2.2, 90]] },
  'fuel stop': { story: 'fuel for the vehicles going through', items: [['rl-fuel', 0, 3.4, 0], ['dsp_metdrum01', 5.6, 3.2, 0], ['dsp_metdrum04', 6.6, 3.5, 80], ['dsp_mrcrate', -5.8, 3.4, 10]], small: [['dsp_l-tank', 0, 2.6, 90], ['dsp_metdrum01', 3.8, 1.8, 0], ['dsp_metdrum04', 4.9, 2.1, 80], ['dsp_mrcrate', -4.2, 2, 10]] },
  'building site': { story: 'materials for a wall nobody finished', items: [['dsp_palletbrick', -1.8, 2, 0], ['dsp_palletbrick', 1.4, 2.3, 90], ['dsp_sawhorse', 4.4, 1.6, 0], ['dsp_wirecoil', -4.7, 2.1, 0]] },
  'hay stack': { story: 'the farm before the war', items: [['dsp_haybail', -1.4, 2, 0], ['dsp_haybail2', 1.9, 2.2, 20], ['dsp_woodpallet', 4.6, 1.8, 10]] },
};
const FITS = {
  snow: ['old camp', 'end of the line', 'saw mill', 'wind turbine', 'listening post', 'timber stack', 'solar post', 'pipeline', 'freight yard', 'power line', 'lookout', 'radio post', 'road lamp', 'road works', 'broken-down truck', 'watch camp', 'cable works', 'supply drop', 'fuel stop', 'dug-in tank'], desert: ['old camp', 'garage yard', 'end of the line', 'pipeline', 'solar post', 'mine loading', 'listening post', 'wind pump', 'freight yard', 'water tower', 'oil well', 'power line', 'road post', 'lookout', 'radio post', 'broken-down truck', 'burnt-out patrol', 'fuel stop', 'dug-in tank', 'watch camp', 'supply drop'],
  grass: ['saw mill', 'old camp', 'old field', 'wind pump', 'timber stack', 'farm store', 'wind turbine', 'water tower', 'mine loading', 'power line', 'village well', 'lookout', 'road works', 'road post', 'watch camp', 'burnt-out patrol', 'dug-in tank', 'supply drop', 'hay stack', 'cable works'], city: ['garage yard', 'end of the line', 'freight yard', 'site office', 'wall repairs', 'crossroads', 'billboard', 'bus stop', 'road works', 'road lamp', 'power line', 'road post', 'building site', 'burnt-out patrol', 'supply drop', 'cable works', 'broken-down truck'],
  town: ['garage yard', 'end of the line', 'crossroads', 'market', 'billboard', 'wall repairs', 'water tower', 'site office', 'bus stop', 'road lamp', 'power line', 'village well', 'road works', 'building site', 'broken-down truck', 'hay stack', 'supply drop'], village: ['saw mill', 'farm store', 'market', 'old field', 'water tower', 'timber stack', 'wind pump', 'village well', 'power line', 'road lamp', 'hay stack', 'building site', 'watch camp', 'broken-down truck'],
};
// the twin of a placed thing on the other half: its footprint is the exact mirror of the first one's
export const eastOf = (a, x, y, z) => { if (!a.real) return at(a.model, -x, y, mirrorDeg(a.model, a.deg), z); return { ...a, at: [-a.at[0], a.at[1]], yaw: +(mirrorDeg(a.model, a.yaw * 90) / 90).toFixed(4) % 4 }; };
const at = (model, x, y, turned, z) => { const deg = isReal(model) ? turned : Math.round(turned); if (isReal(model)) return { ...putReal(model, x, y, ((deg % 360) + 360) % 360 / 90, z ?? 0), field: true }; const { lo, hi } = sizeOf(model), off = spin([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], deg); return { model, at: [+(x - off[0]).toFixed(2), +(y - off[1]).toFixed(2)], deg: ((Math.round(deg) % 360) + 360) % 360, ...(z === undefined ? {} : { z: +(z - lo[2]).toFixed(3), sink: 0 }), field: true }; };

// a structure of the library as a scene: the same list of [model, along, away, turn], and the kinds of place it may stand in
// the older small scenes: what must be near them
// asked for by name: its own spot first in the list, and else any spot that people pass or use (a water tower at a desert crossing, not nowhere)
const ANY_USE = ['crossing', 'end', 'guard', 'bridge', 'mouth', 'open'];
const SCENE_NEEDS = { 'road works': ['crossing', 'ramp', 'street'], 'oil well': ['open'], 'power line': ['crossing', 'height', 'open'], 'road lamp': ['crossing', 'street', 'mouth', 'bridge'], 'bus stop': ['street', 'crossing'], 'village well': ['street', 'farm'], 'lookout': ['guard', 'height'], 'road post': ['guard', 'crossing'], 'radio post': ['height'], 'freight yard': ['street', 'crossing'], 'site office': ['street'], 'wall repairs': ['street'], 'farm store': ['farm'], 'wind pump': ['farm', 'open'], 'old field': ['farm'], 'water tower': ['farm', 'street'], 'mine loading': ['mine'], 'timber stack': ['farm', 'ramp'], 'listening post': ['height'], 'solar post': ['open', 'height'], 'wind turbine': ['height', 'open'], 'crossroads': ['crossing', 'street'], 'billboard': ['crossing', 'street'], 'market': ['street'], 'pipeline': ['open', 'water'], 'old camp': ['guard', 'end'], 'end of the line': ['end', 'mouth', 'street'], 'garage yard': ['street', 'crossing'], 'saw mill': ['farm'], 'broken-down truck': ['crossing', 'ramp'], 'burnt-out patrol': ['guard'], 'dug-in tank': ['guard'], 'watch camp': ['guard', 'end'], 'cable works': ['crossing', 'mouth', 'street'], 'supply drop': ['guard', 'open'], 'fuel stop': ['crossing', 'end', 'guard', 'mouth', 'mine', 'bridge'], 'building site': ['street'], 'hay stack': ['farm'] };
const fromLibrary = (n) => ({ needs: ALL[n].needs ?? [], at: ALL[n].at, next: ALL[n].next_to ?? [], items: layout(n).items.map((q) => { if (!isReal(q.model)) return [q.model, q.x, q.y, q.deg]; const { lo, hi } = realSize(q.model), [a, b] = spin([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], q.deg); return [q.model, q.x - a, q.y - b, q.deg]; }) });   // 28 Dec: the layout gives the middle of a piece, `at` below wants its own 0,0: a chimney with rubble on one side stood 0.65 m off, into the way past the well
const OUTSIDE = ['road', 'ramp', 'bridge', 'mouth', 'field', 'end'];
// is there 9.6 m to drive on, all along the side of a thing that faces the road? b its box, drive the roads, open how far from the rock, things the other boxes
export function passOver(b, drive, open, things) {
  const c = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], near = ([x, y], paths) => {
    let best = null; for (const path of paths) for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], [bx, by] = path[i], l = (bx - ax) ** 2 + (by - ay) ** 2; if (l < 0.01) continue;   // the same point twice has no direction
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)), p = [ax + t * (bx - ax), ay + t * (by - ay)], m = Math.hypot(x - p[0], y - p[1]); if (!best || m < best.m) best = { m, p, path, along: [(bx - ax) / Math.sqrt(l), (by - ay) / Math.sqrt(l)] }; }
    return best;
  };
  // its road: the nearest one to its middle, or to a corner where only an end of it stands by a road
  const road = [c, [b[0], b[2]], [b[0], b[3]], [b[1], b[2]], [b[1], b[3]]].map((p) => near(p, drive)).find((q) => q && q.m <= 18); if (!road) return true;
  const [ux, uy] = road.along, half = (Math.abs(ux) * (b[1] - b[0]) + Math.abs(uy) * (b[3] - b[2])) / 2 - 0.05, n = Math.max(2, 2 * Math.ceil(half / 0.8));
  for (let k = 0; k <= n; k++) {
    const w = half * (2 * k / n - 1), o = [c[0] + ux * w, c[1] + uy * w], { m, p, along } = near(o, [road.path]); if (m > 18) continue;   // the road bends: each part of the thing looks at its own bit of it
    let v = [along[1], -along[0]]; if ((o[0] - p[0]) * v[0] + (o[1] - p[1]) * v[1] > 0) v = v.map((q) => -q);   // straight at the road
    // where this line leaves the thing on the side of the road
    let s0 = -1e9, s1 = 1e9; for (const i of [0, 1]) { const lo = b[2 * i] - o[i], hi = b[2 * i + 1] - o[i]; if (Math.abs(v[i]) < 1e-9) { if (lo > 0 || hi < 0) s1 = -1e9; } else { s0 = Math.max(s0, Math.min(lo / v[i], hi / v[i])); s1 = Math.min(s1, Math.max(lo / v[i], hi / v[i])); } }
    if (s0 > s1) continue;
    for (let g = 0.4; g < 9.8; g += 0.8) { const x = o[0] + v[0] * (s1 + g), y = o[1] + v[1] * (s1 + g); if (x > -1) break; if (open(x, y) < -1 || things.some((q) => q !== b && x > q[0] && x < q[1] && y > q[2] && y < q[3])) return false; }
  }
  return true;
}
// never: kinds of scene that do not stand in this theme unless named. 29 Dec: a volcano shares the pieces of the city and got a bank and a town hall
export const dressScenes = (design, seed, look, wish = '', never = []) => dressField(design, seed, look, 'scenes', wish, never);
const suits = (at, look, wish, never) => { const l = fitting(at, look, wish); if (!never.length) return l; const by = new Set(wished(wish, look)); return l.filter((n) => by.has(n) || !never.includes(ALL[n].kind)); };
// the ground round every way into the earth that must stay empty, and whether any part of a thing (not just its middle) reaches into it
export const waysDown = (caves) => [...(caves?.halls ?? []).filter((q) => q.open), ...(caves?.mouths ?? [])].map((q) => [q.min[0] - 4, q.max[0] + 4, q.min[1] - 4, q.max[1] + 4]);
export const reaches = (b, areas) => areas.some((q) => b[0] < q[1] && b[1] > q[0] && b[2] < q[3] && b[3] > q[2]);
export function dressField(design, seed, look = 'desert', part = 'field', wish = '', never = []) {
  const d = structuredClone(design), N = d.terrain.network, r = rng(seed + 411), P = PLANTS[look] ?? PLANTS.desert, out = { rocks: 0, plants: 0, slopes: 0, scenes: [] };
  if (!N.outline) return { design: d, report: out };
  d.models ??= [];
  const open = (x, y) => openness(N.outline, x, y), h = (x, y) => heightAt(d, x, y), pick = (l) => l[Math.floor(r() * l.length)];
  const roads = [...(N.tracks ?? []), ...(N.clear ?? [])].filter((t) => t.path?.length > 1), road = (x, y) => Math.min(...roads.map((t) => nearest(t.path, x, y)), 1e9);
  const keep = [
    ...(d.gun_hills ?? []).flatMap((q) => [[q.at[0] - 10, q.at[0] + 10, q.at[1] - 10, q.at[1] + 10], [Math.min(q.at[0], q.way[0]) - 4, Math.max(q.at[0], q.way[0]) + 4, Math.min(q.at[1], q.way[1]) - 4, Math.max(q.at[1], q.way[1]) + 4]]),   // the hills of the guns and the way up
    ...(d.landmarks ?? []).map(({ box: b }) => [b[0] - 2, b[1] + 2, b[2] - 2, b[3] + 2]),
    ...(d.terrain.clear_sites ?? []).filter((s) => s.c).map((s) => [-Math.abs(s.c[0]) - (s.r ?? 14) - 2, -Math.abs(s.c[0]) + (s.r ?? 14) + 2, s.c[1] - (s.r ?? 14) - 2, s.c[1] + (s.r ?? 14) + 2]),
    ...(d.terrain.flat ?? []).filter((f) => f.min[0] < 0).map((f) => [f.min[0] - 7, f.max[0] + 7, f.min[1] - 7, f.max[1] + 7]),
    ...['halls', 'mouths'].flatMap((k) => (N.tunnels.caves?.[k] ?? []).map((q) => [q.min[0] - 5, q.max[0] + 5, q.min[1] - (q.open ? 5 : 3), q.max[1] + (q.open ? 5 : 3)])),   // way-check wants 3.5 m free before an open way down
    ...(N.tunnels.halls ?? []).concat(N.tunnels.ramps ?? []).filter((q) => q.min).map((q) => [q.min[0] - 6, q.max[0] + 6, q.min[1] - 6, q.max[1] + 6]),
    ...(d.turrets ?? []).map((t) => [t[0] - 9, t[0] + 9, t[1] - 9, t[1] + 9]), ...(d.spawners ?? []).filter((s) => s.at).map((s) => [-Math.abs(s.at[0]) - 3, -Math.abs(s.at[0]) + 3, s.at[1] - 3, s.at[1] + 3]),
    ...(d.pickups ?? []).filter((s) => s.at).map((s) => [-Math.abs(s.at[0]) - 3, -Math.abs(s.at[0]) + 3, s.at[1] - 3, s.at[1] + 3]),
    ...(d.props ?? []).filter((m) => m.at).map((m) => [-Math.abs(m.at[0]) - 7, -Math.abs(m.at[0]) + 7, m.at[1] - 7, m.at[1] + 7]),   // barriers and other mission pieces
    ...(d.extra_models ?? []).filter((m) => m.at && m.under === undefined).map((m) => [-Math.abs(m.at[0]) - 9, -Math.abs(m.at[0]) + 9, m.at[1] - 9, m.at[1] + 9]),
  ];
  // 28 Dec: free() asks for one spot, the middle of a thing. The nose of a lorry of ten metres reached into a way into the ground: these stay clear of the whole thing
  const downs = waysDown(N.tunnels.caves), inDown = (b) => reaches(b, downs);
  // 27 Dec: a base is the same for both teams, so what one half gets of its own stays outside it
  const inBase = (x, y) => x < -138 && Math.abs(y) < 120;
  const free = (x, y, g = 0) => x < -3 && !(part === 'scenes' && inBase(x, y)) && !keep.some((b) => x > b[0] - g && x < b[1] + g && y > b[2] - g && y < b[3] + g);
  const stand = d.models.filter((m) => m.at && m.under === undefined && m.at[0] < 0).flatMap((m) => { try { return [boxOf({ deg: 0, ...m })]; } catch { return []; } });
  const clash = (b, g) => stand.some((q) => b[0] < q[1] + g && b[1] > q[0] - g && b[2] < q[3] + g && b[3] > q[2] - g);
  // 27 Dec: two tanks must still pass each other beside a thing that stands by the road. From the thing straight over the road: 9.6 m with no rock and nothing else on it
  const drive = [...N.outline.strokes.filter((s) => s.r >= 8 && s.path.length > 1).map((s) => s.path), ...roads.map((t) => t.path)];
  // 28 Dec: over its whole width. One line through the middle of a pipeline of 15 m said nothing about a rock across from its end
  const pass = (b, more = []) => passOver(b, drive, open, [...stand, ...more]);
  const tilt = (b) => { const z = [b[0], (b[0] + b[1]) / 2, b[1]].flatMap((x) => [b[2], (b[2] + b[3]) / 2, b[3]].map((y) => h(x, y))); return { d: Math.max(...z) - Math.min(...z), low: Math.min(...z) }; };
  // placed again on the east, not just flipped: many models are drawn off their own middle, and each has its own way to turn (mirrorDeg)
  const both = (model, x, y, deg, z, scene) => { const a = at(model, x, y, deg, z), b = eastOf(a, x, y, z); stand.push(boxOf(a)); if (scene) { a.scene = scene; b.scene = scene; } if (a.real) { (d.extra_models ??= []).push(a, b); } else d.models.push(a, b); };

  // 1. scenes beside the roads, about 55 m apart
  const lib = [...new Set(OUTSIDE.flatMap((p) => suits(p, look, wish, never)))], own = part === 'scenes' ? namedScenes(wish) : [], known = wished(wish, look).filter((n) => ALL[n].at.some((p) => OUTSIDE.includes(p))), asked = [...known, ...own];
  const every = Object.fromEntries([...new Set([...(FITS[look] ?? FITS.desert), ...own])].map((n) => [n, { needs: [...(SCENE_NEEDS[n] ?? ['crossing']), ...(own.includes(n) ? ANY_USE : [])], at: ['road'], next: [], items: SCENES[n].items }]).concat([...lib, ...known].map((n) => [n, fromLibrary(n)])));
  const names = Object.keys(every).map((n) => [r(), n]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), done = [], placedAt = [];
  // the far ends of a tall map: a camp in each, or nobody has a reason to go there (26 Dec)
  if (part === 'scenes') for (const s of N.outline.strokes.filter((q) => q.r >= 16 && Math.abs(q.path[0][1]) > 200 && q.path[0].join() === q.path.at(-1).join())) {
    const [cx, cy] = s.path[0], away = Math.sign(cy); let set = false;
    const camps = names.filter((n) => every[n].at.includes('end') && !out.scenes.includes(n)).sort((p, q) => asked.includes(q) - asked.includes(p)).slice(0, 6).map((n) => [n, every[n].items]).concat([['frontier camp', SCENES['frontier camp'].items]]);
    for (const [camp, items] of camps) {
    for (let dx = 9; dx <= s.r && !set; dx += 2) for (let dy = 4; dy <= s.r - 4 && !set; dy += 2) for (const ang of [90 + 90 * away - 90, 90 * away, 180, 0]) { if (set) break;
      const c = [Math.min(cx, 0) - dx, cy + away * dy], a = ang * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], made = items.map(([model, along, off, turn]) => [model, c[0] + u[0] * along - u[1] * (off - 3), c[1] + u[1] * along + u[0] * (off - 3), ang + turn]);
      const boxes = made.map((q) => boxOf(at(...q, 0)));
      if (boxes.some((q) => { const x = (q[0] + q[1]) / 2, y = (q[2] + q[3]) / 2; return q[1] > (isReal(camp === 'frontier camp' ? '' : made[boxes.indexOf(q)][0]) ? -38 : -9) || !free(x, y, 1) || open(x, y) < 3 || road(x, y) < 3.4 || clash(q, 0.6) || tilt(q).d > (isReal(made[boxes.indexOf(q)][0]) ? 0.25 : 0.35); })) continue;
      made.forEach((q, k) => both(...q, isReal(q[0]) ? under(d, at(...q, 0)).low : tilt(boxes[k]).low, camp + ' ' + done.length)); done.push(c); placedAt.push([camp, c]); out.scenes.push(camp); set = true; break;
    } if (set) break; }
    if (!set) (out.no ??= {})['no camp at y ' + cy] = 1;
  }
  const most = d.extent.y > 220 ? 17 : 13;   // more road, more to find beside it
  // 28 Dec: a hatch of a bunker lay in the pool of a waterfall, and mooring posts stood on grass 40 m from the lake: nothing stands in the water, and what belongs at
  // a quay needs the edge of real water within 12 m
  const wet = (x, y) => N.valley && channel(N.valley, x, y) > 0.2, inWater = (b) => [b[0], (b[0] + b[1]) / 2, b[1]].some((x) => [b[2], (b[2] + b[3]) / 2, b[3]].some((y) => wet(x, y)));
  // may this group stand here? what it needs: free ground, level under every piece, off the road, room to walk round it
  const judge = (made) => {
    const boxes = made.map((q) => boxOf(at(...q, 0)));
    const wrong = boxes.map((q, k) => {
          const x = (q[0] + q[1]) / 2, y = (q[2] + q[3]) / 2, real = isReal(made[k][0]);
          if (!free(x, y, 2) || inDown(q)) return 'taken'; if (inWater(q)) return 'water'; if (q[1] > (real ? -38 : -9)) return 'middle';   // the ground by the middle line is shared out later, and a built piece cannot be set down again. 28 Dec: a fuel stop 3 m from the middle line stood in the way of its own mirror image, and both were cleared away
          if (open(x, y) < 4) return 'cliff'; if (road(x, y) < 3.4) return 'road'; if (clash(q, 2.6)) return 'near'; if (!pass(q)) return 'road';
          return (real ? under(d, at(...made[k], 0)).tilt : tilt(q).d) > (/^vdx/.test(made[k][0]) ? 0.34 : 0.25) ? 'slope' : null;
        }).find(Boolean);
    return { boxes, wrong };
  };
  const putGroup = (name, made, boxes, c, where) => { made.forEach((q, k) => both(...q, isReal(q[0]) ? under(d, at(...q, 0)).low : tilt(boxes[k]).low, name + ' ' + done.length)); done.push(c); placedAt.push([name, c]); out.scenes.push(name); (out.where ??= {})[name] = where; };
  // what kind of spot this is: a structure made for it goes before one that could stand anywhere
  const bridges = (d.landmarks ?? []).filter((l) => /bridge|canyon|dam/.test(l.kind)).map((l) => l.box), mouths = (N.tunnels.caves?.mouths ?? []).filter((m) => m.min[0] < 0).map((m) => [m.min[0], m.max[0], m.min[1], m.max[1]]);
  const green = [...(d.terrain.flat ?? []).filter((f) => /^tib/.test(f.key ?? '') && f.min[0] < 0).map((f) => [f.min[0], f.max[0], f.min[1], f.max[1]]), ...(d.landmarks ?? []).filter((l) => /spill|crater|grove|tiberium/i.test(l.kind)).map((l) => l.box)];
  const close = (list, x, y, g) => list.some((b) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3])) < g);
  const spot = (c, u, s, L, i, t) => ['road', ...(close(bridges, ...c, 24) ? ['bridge'] : []), ...(close(mouths, ...c, 26) ? ['mouth'] : []), ...(close(green, ...c, 26) ? ['field'] : []), ...([10, 16, 22].some((q) => [-1, 1].some((w) => Math.abs(h(c[0] + u[0] * q * w, c[1] + u[1] * q * w) - h(...c)) > 1.1)) ? ['ramp'] : []), ...((i === 1 && s < 12) || (i === t.path.length - 1 && L - s < 12) ? ['end'] : [])];
  // 27 Dec (the owner: "placed in places that make sense, not for the sake of it"): what this spot really has near it. A structure stands only where one of its needs is met
  const marks = (re) => (d.landmarks ?? []).filter((l) => re.test(l.kind + ' ' + l.title)).map((l) => l.box), box = (q, g = 0) => [q[0] - g, q[0] + g, q[1] - g, q[1] + g];
  const water = [...marks(/waterfall|dam\b|lake|fjord|river/), ...(N.falls ?? []).map((q) => box(q.c, 12))], high = [...marks(/overlook|cliff pass|ledge|ridge|raised|high road/), ...(N.lookouts ?? []).filter((q) => q.c[0] < 0 && !q.gun).map((q) => box(q.c, q.r))], mines = [...marks(/mine\b|digging/), ...(N.tunnels.caves?.halls ?? []).filter((q) => q.dress === 'mine' && q.max[0] < 0 && !(q.min[0] < -200)).map((q) => [q.min[0], q.max[0], q.min[1], q.max[1]])];
  const towns = [...marks(/street|village|town/), ...(N.streets ?? []).filter((q) => q.c[0] < 0).map((q) => box(q.c, (q.length ?? 40) / 2))], worth = [...bridges, ...mouths, ...green, ...marks(/pass|roadblock|post|checkpoint/), box([-146, -84], 4), box([-82, 30], 4)];
  const meets = (x, y) => (N.tracks ?? []).filter((t) => t.path.length > 1 && nearest(t.path, x, y) < 17).length > 1;
  const reasonsAt = (c, here) => new Set([...here.filter((p) => p !== 'road'), ...(close(worth, ...c, 40) || here.includes('ramp') ? ['guard'] : []), ...(close(high, ...c, 24) || h(...c) > 3 ? ['height'] : []), ...(open(...c) >= 9 ? ['open', ...(['grass', 'village'].includes(look) ? ['farm'] : [])] : []), ...(meets(...c) ? ['crossing'] : []), ...(close(towns, ...c, 45) ? ['street'] : []), ...(close(water, ...c, 45) ? ['water'] : []), ...((N.valley ? [4, 8, 12].some((g) => Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).some((a) => wet(c[0] + g * Math.cos(a), c[1] + g * Math.sin(a)))) : close(water, ...c, 16)) ? ['shore'] : []), ...(close(mines, ...c, 55) ? ['mine'] : []), ...(placedAt.some(([n, p]) => isSite(n) && Math.hypot(p[0] - c[0], p[1] - c[1]) < 62) ? ['site'] : [])]);
  const partnersAt = (c) => new Set(placedAt.filter(([, p]) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 80).flatMap(([n]) => every[n]?.next ?? []));
  // no more than a few of one story: three ancient places are a lost city, seven are a museum
  const full = (n) => { const s = ALL[n]?.story; return s && !asked.includes(n) && out.scenes.filter((q) => ALL[q]?.story === s).length >= LIB.stories[s].most; };
  const lean = leansFor(wish), named = storiesNamed(wish), about = (n) => named.has(ALL[n]?.story) || (lean.size && ((ALL[n]?.needs ?? []).some((q) => lean.has(q)) || (ALL[n]?.needs?.includes('partner') && names.some((b) => every[b].next?.includes(n) && every[b].needs.some((q) => lean.has(q))))));
  // a tower looks for a hill first. Elsewhere only when the wish named it and no hill has room (28 Dec)
  const lower = new Set(), why = (n, has, beside) => (ALL[n] && atShore(n) && !has.has('shore') && !asked.includes(n) ? undefined : ALL[n] && firstOf(n) && !has.has(firstOf(n)) && !lower.has(n) ? undefined : every[n].needs.find((q) => (q === 'partner' ? beside.has(n) : has.has(q))));
  const roadside = (names) => { for (const t of N.tracks ?? []) for (let i = 1; i < t.path.length; i++) {
    const [a, b] = [t.path[i - 1], t.path[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
    const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], ang = Math.atan2(u[1], u[0]) * 180 / Math.PI;
    for (let s = 0; s < L; s += 5) for (const side of r() < 0.5 ? [1, -1] : [-1, 1]) {
      const c = [a[0] + u[0] * s, a[1] + u[1] * s], off = (t.w ?? 6) / 2 + 2.4; if (done.length >= most || done.some((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 48)) continue;
      // 27 Dec: every scene is tried at a spot, the ones not used yet first (before, one that fitted nowhere kept all the others away)
      const here = spot(c, u, s, L, i, t), beside = partnersAt(c), has = reasonsAt(c, here);
      const rank = (n) => (asked.includes(n) ? 0 : about(n) ? 0.5 : every[n].at.some((p) => p !== 'road' && here.includes(p)) ? 1 : beside.has(n) ? 2 : 3);
      const turn = names.filter((n) => !full(n) && every[n].at.some((p) => here.includes(p)) && why(n, has, beside)).map((n, k) => [out.scenes.filter((q) => q === n).length, (k - done.length % names.length + names.length) % names.length, n, rank(n)]).sort((p, q) => p[0] - q[0] || p[3] - q[3] || p[1] - q[1]); let first = null;
      for (const [used, , name] of turn) {
        if (used > (ALL[name] ? 0 : 1)) break;
        const S = every[name], made = S.items.map(([model, along, away, turned]) => [model, c[0] + u[0] * along - u[1] * side * (off + away), c[1] + u[1] * along + u[0] * side * (off + away), ang + turned + (side < 0 ? 180 : 0)]);
        const { boxes, wrong } = judge(made);
        if (wrong) { first ??= wrong; continue; }
        putGroup(name, made, boxes, c, why(name, has, beside)); first = null; break;
      }
      if (first) (out.no ??= {})[first] = (out.no[first] ?? 0) + 1;
    }
  } };
  // 27 Dec: then the open ground away from the roads. What the wish names comes first and may stand closer to the others
  const openGround = (rest) => {
    const clearings = []; for (let x = -210; x < -40; x += 3) for (let y = 30 - d.extent.y; y <= d.extent.y - 30; y += 3) if (free(x, y, 2) && open(x, y) >= 5) clearings.push([r(), [x, y]]);
    clearings.sort((p, q) => p[0] - q[0]);
    const toRoad = (x, y) => { let best = [1e9, 0]; for (const t of roads) for (const p of t.path) { const g = Math.hypot(p[0] - x, p[1] - y); if (g < best[0]) best = [g, Math.atan2(p[1] - y, p[0] - x) * 180 / Math.PI + 90]; } return best[1]; };
    const settleOne = (name, gap) => {
      const { items } = every[name], deep = Math.max(...items.map((q) => q[2]));
      for (const [, [x, y]] of clearings) {
        if (done.some((q) => Math.hypot(q[0] - x, q[1] - y) < gap)) continue; const face = toRoad(x, y), near = spot([x, y], [1, 0], 50, 200, 2, { path: [] }); if (d.terrain.network.tracks?.some((t) => [t.path[0], t.path.at(-1)].some((p) => Math.hypot(p[0] - x, p[1] - y) < 16))) near.push('end');
        const has = reasonsAt([x, y], near), reason = why(name, has, partnersAt([x, y])); if (!reason) continue;
        for (const turned of [0, 90, -90, 180]) { const a = (face + turned) * Math.PI / 180, u = [Math.cos(a), Math.sin(a)], made = items.map(([model, along, away, own]) => [model, x + u[0] * along - u[1] * (away - deep / 2), y + u[1] * along + u[0] * (away - deep / 2), face + turned + own]), { boxes, wrong } = judge(made); if (!wrong) { putGroup(name, made, boxes, [x, y], reason); return true; } }
      }
      return false;
    };
    for (const n of asked) if (!out.scenes.includes(n)) {
      // a digger that was asked for brings its building site
      if (every[n].needs.includes('site') && !settleOne(n, 16)) { const site = names.find((q) => ALL[q]?.site && ALL[q].at.includes('road') && !out.scenes.includes(q)); if (site) settleOne(site, 16); }
      if (!out.scenes.includes(n) && !settleOne(n, 16) && firstOf(n)) { lower.add(n); settleOne(n, 16); }
    }
    if (rest) for (const n of names.filter((q) => ALL[q]).sort((p, q) => layout(q).wide * layout(q).deep - layout(p).wide * layout(p).deep).sort((p, q) => (about(q) ? 1 : 0) - (about(p) ? 1 : 0)).slice(0, 40)) { if (done.length >= most) break; if (!out.scenes.includes(n) && !full(n)) settleOne(n, 40); }
  };
  // `small`: no room for the roof with the pumps, then the tank and the drums
  // 28 Dec: what the wish names goes down before all else. Four scenes nobody asked for had taken the open ground, and the oil wells of the wish had no room
  if (part === 'scenes') { if (asked.length) { roadside(asked); openGround(false); const less = own.filter((n) => SCENES[n].small && !out.scenes.includes(n)); for (const n of less) every[n].items = SCENES[n].small; if (less.length) { roadside(less); openGround(false); } } roadside(names); openGround(true); }
  // 28 Dec: after dark a scene without a light of its own was a black heap (seen in the city that the model on this computer made). Each gets a lamp post
  // beside it, its arm over the things, where it bars nobody's way
  if (part === 'scenes' && ['dusk', 'night'].includes(d.look?.time)) {
    const lit = (c) => [...d.models, ...(d.extra_models ?? [])].some((m) => m.at?.[0] < 0 && (LAMPS[baseName(m.model)] || FIRES[m.model.toLowerCase()]) && Math.hypot(m.at[0] - c[0], m.at[1] - c[1]) < 13);
    out.lamps = 0;
    for (const [i, [name, from]] of placedAt.entries()) {
      // the middle of the things themselves. A scene by a road is noted by its spot on the road, and a lamp turned to that had its back to the things
      const own = [...d.models, ...(d.extra_models ?? [])].filter((m) => m.scene === name + ' ' + i && m.at[0] < 0).map(boxOf), c = own.length ? [0, 2].map((k) => own.reduce((s, q) => s + (q[k] + q[k + 1]) / 2, 0) / own.length) : from;
      if (lit(c)) continue;
      const spots = []; for (const far of [4, 5.5, 7, 8.5, 10]) for (let deg = 0; deg < 360; deg += 90) for (const slip of [0, -2, 2]) { const a = (deg - 90) * Math.PI / 180; spots.push([c[0] - Math.cos(a) * far - Math.sin(a) * slip, c[1] - Math.sin(a) * far + Math.cos(a) * slip, deg]); }
      const foot = ([x, y]) => [x - 0.4, x + 0.4, y - 0.4, y + 0.4], spot = spots.find((q) => { const [x, y] = q, b = foot(q); return x < -4 && free(x, y, 1) && open(x, y) > 1 && road(x, y) > 3.6 && !clash(b, 0.9) && tilt(b).d < 0.25 && pass(b); });
      if (spot) { both('rl-lamp', ...spot, tilt(foot(spot)).low, name + ' ' + i); out.lamps++; }
    }
  }
  if (part === 'scenes') { for (const m of d.models) if (m.field) { delete m.field; m.scene ??= true; } for (const m of d.extra_models ?? []) if (m.field) { delete m.field; m.scene ??= true; } if (asked.length) out.askedNot = asked.filter((n) => !out.scenes.includes(n)); return { design: d, report: out }; }
  // 2. the foot of the cliffs: a boulder with something growing in its lee, in groups, with bare stretches between
  const spots = []; for (let x = -200; x < -4; x += 3) for (let y = 30 - d.extent.y; y <= d.extent.y - 30; y += 3) { const e = open(x, y); if (e > 0.5 && e < 5.5) spots.push([r(), x + r() * 2, y + r() * 2]); }
  const groups = [];
  for (const [, x, y] of spots.sort((a, b) => a[0] - b[0])) {
    if (groups.length >= 34) break; if (groups.some((g) => Math.hypot(g[0] - x, g[1] - y) < 12) || !free(x, y, 2) || road(x, y) < 6) continue;
    let n = 0;
    for (const [model, dx, dy, max] of [[pick(P.rocks ?? ROCKS(look)), 0, 0, 1.1], [pick(P.foot), 1.7 + r(), 1.2 - r() * 2.4, 1.1], ...(r() < 0.5 ? [[pick(P.foot), -1.9 - r(), 1.5 - r() * 3, 1.1]] : [])]) {
      const deg = Math.floor(r() * 360), X = x + dx, Y = y + dy, b = boxOf(at(model, X, Y, deg, 0)), trunk = /pine/.test(model) ? [X - 0.5, X + 0.5, Y - 0.5, Y + 0.5] : b, q = tilt(trunk);
      if (q.d > (/bush|dead/.test(model) ? 0.7 : /rubble/.test(model) ? 0.3 : max) || open(X, Y) < 0 || clash(trunk, /bush|dead|pine/.test(model) ? 0.2 : 0.5) || (!/bush|dead/.test(model) && !pass(trunk))) continue;
      both(model, X, Y, deg, q.low - (/rock/.test(model) ? 0.15 : 0.03)); n++; /rock|rubble/.test(model) ? out.rocks++ : out.plants++;
    }
    if (n) groups.push([x, y]);
  }
  // 3. trees up the slopes, thinning with height
  if (P.slope) for (let x = -196; x < -4; x += P.slopeStep) for (let y = 30 - d.extent.y; y <= d.extent.y - 30; y += P.slopeStep) {
    const X = x + r() * P.slopeStep * 0.7, Y = y + r() * P.slopeStep * 0.7, e = open(X, Y); if (e > -2 || e < -24 || r() < -e / 34 || !free(X, Y, 1)) continue;
    const g = 0.5, q = tilt([X - g, X + g, Y - g, Y + g]); if (q.d > (/pine/.test(P.slope) ? 1.6 : 0.8)) continue;
    both(P.slope, X, Y, Math.floor(r() * 360), q.low - 0.05); out.slopes++;
  }
  return { design: d, report: out };
}

// 28 Dec: a "fuel stop" was only a lamp post: its tank and drums had been taken away one by one (in a driving gap, on a slope), the lamp stayed and the report
// still named it. A scene that lost all its things loses its lamp too, and only what stands there is told. names: what the west half says it has
export function stillThere(design, names) {
  const d = structuredClone(design), all = [...(d.models ?? []), ...(d.extra_models ?? [])].filter((m) => m.at && typeof m.scene === 'string'), tag = (m) => (m.at[0] > 0 ? 'east|' : 'west|') + m.scene, bare = (m) => m.scene.replace(/ \d+$/, '');
  const thing = (m) => !/^r[ls]-lamp$/.test(m.model) || bare(m) === 'road lamp', real = new Set(all.filter(thing).map(tag)), keep = (m) => !m.at || typeof m.scene !== 'string' || real.has(tag(m));
  d.models = (d.models ?? []).filter(keep); if (d.extra_models) d.extra_models = d.extra_models.filter(keep);
  const west = new Set(all.filter((m) => m.at[0] < 0 && real.has(tag(m))).map(bare)); return { design: d, scenes: names.filter((n) => west.has(n)), lost: names.filter((n) => !west.has(n)) };
}
