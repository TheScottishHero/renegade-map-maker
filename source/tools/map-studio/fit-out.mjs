// fit-out.mjs (25 Dec 2026, the owner: "labs and things like barrels in the bases, tunnels etc to make it look realistic ... detail and
// real fixtures, not just random things ... no feel to them or thought"). Gives every space a job, then furnishes it for that job:
//   big caves    furnished rooms (room-lab units: desks with screens, bunks, missile racks, Tiberium tanks) each side of the road
//   tunnels      working corners along the walls: a guard post, stores, a pump, spill clean-up. The road stays 7 m clear
//   base yards   a fuel point, stores, workshop corner, barracks corner, beside the building they belong to
// The groups follow what the campaign maps put together (presets/mission-study.json): pallets in pairs 2.4 m apart, drums in tight
// threes with a pump, screens over desks. West half is worked out, the east is its mirror, so both teams get the same.
import { fitted } from '../renegade-builder/cave-dress.mjs';
import { keeper } from '../renegade-builder/yard-lanes.mjs';
import { roomShell } from '../renegade-builder/cool-wonders-3.mjs';
import { ALL, LIB, layout, fitting, wished, set, boxAt } from './structures.mjs';
import { slideOf } from '../renegade-builder/slide.mjs';
import fs from 'node:fs';
import { place, faults as roomFaults, CATALOGUE } from '../renegade-builder/room-lab.mjs';
import { drawnMeshes } from '../renegade-builder/drawn-meshes.mjs';
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { isReal, REAL_PIECES } from '../renegade-builder/real-pieces.mjs';
import { solids } from '../renegade-builder/move-check.mjs';

const ASSETS = new URL('../game-data/Archive/always/', import.meta.url), sizes = new Map();
export function sizeOf(model) {
  if (!sizes.has(model)) { const m = drawnMeshes(fs.readFileSync(new URL(model + '.w3d', ASSETS))); sizes.set(model, { lo: [0, 1, 2].map((a) => Math.min(...m.map((q) => q.min[a]))), hi: [0, 1, 2].map((a) => Math.max(...m.map((q) => q.max[a]))) }); }
  return sizes.get(model);
}
const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const shuffled = (list, r) => list.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
const spin = ([x, y], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };

// one thing with the middle of its real shape at x, y (many game models are drawn off centre) and its foot on the floor
function thing(model, x, y, deg, floor, up = 0) {
  const { lo, hi } = sizeOf(model), off = spin([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], deg);
  return { model, at: [+(x - off[0]).toFixed(2), +(y - off[1]).toFixed(2)], deg: ((Math.round(deg) % 360) + 360) % 360, z: +(floor + up - lo[2]).toFixed(3), sink: 0 };
}
export const looseAt = thing;
export function boxOf(m) {
  const { lo, hi } = sizeOf(m.model), p = [[lo[0], lo[1]], [lo[0], hi[1]], [hi[0], lo[1]], [hi[0], hi[1]]].map((v) => spin(v, m.deg));
  return [m.at[0] + Math.min(...p.map((q) => q[0])), m.at[0] + Math.max(...p.map((q) => q[0])), m.at[1] + Math.min(...p.map((q) => q[1])), m.at[1] + Math.max(...p.map((q) => q[1]))];
}
const hit = (a, b, g = 0.05) => a[0] < b[1] + g && a[1] > b[0] - g && a[2] < b[3] + g && a[3] > b[2] - g;

// working corners: [model, along the wall, out from the wall, turn, height]. All stand with their back to the wall
export const CORNERS = {
  'fuel point': { deep: 2.6, items: [['dsp_f-tank', -2, 1, 0], ['dsp_metdrum01', 0, 0.7, 20], ['dsp_metdrum03', 1.15, 0.7, 75], ['dsp_metdrum04', 0.55, 1.75, 140]] },
  'oil drums': { deep: 2.2, items: [['dsp_drumstack2', -1.3, 1.1, 90], ['dsp_metdrum07', 0.9, 0.7, 10], ['dsp_metdrum08', 1.95, 0.75, 200]] },
  'pallet stores': { deep: 2.1, items: [['dsp_palletbox2', -1.2, 1, 0], ['dsp_palletbox', 1.2, 1, 90]] },
  'crate stack': { deep: 2.3, items: [['dsp_lrcrate', -1.2, 1.1, 0], ['dsp_mrcrate', 0.7, 0.85, 8], ['dsp_srcrate', 2.15, 0.65, 350]] },
  'gas bottles': { deep: 1.7, items: [['dsp_co2tank', -1.7, 0.4, 0], ['dsp_co2tank', -1.15, 0.4, 40], ['dsp_mrcrate', 0.2, 0.85, 0], ['dsp_metdrum05', 1.6, 0.6, 0]] },
  'tool corner': { deep: 1.7, items: [['dsp_lgtoolbox', -1.4, 0.8, 0], ['dsp_lgtoolbox2', 0, 0.7, 0], ['dsp_metdrum02', 1.4, 0.6, 0]] },
  'standby generator': { deep: 2.4, items: [['dsp_genrtr', -1.3, 1.2, 0], ['dsp_metdrum03', 0.9, 0.7, 20], ['dsp_lgtoolbox', 2.2, 0.7, 0]] },
  'long crates': { deep: 1.6, items: [['dsp_llongcrate', 0, 0.8, 0]] },
  'guard post': { deep: 2.6, items: [['dsp_sandbags', -1.3, 2, 90], ['dsp_sandbags', 1.3, 2, 90], ['dsp_srcrate', 0, 0.7, 0]] },
  'broken rock': { deep: 1.9, items: [['dsp_rubble3', -1.3, 0.9, 0], ['dsp_x6rubble3', 1.3, 1, 0]] },
  'brick pallet': { deep: 2.6, items: [['dsp_palletbrick', -1.2, 1.2, 90], ['dsp_lrcrate', 1.5, 1.1, 0]] },
  'tiberium vat': { deep: 3.4, items: [['dsp_tibvattall', -1, 1.6, 0], ['dsp_plst_drum02', 1.4, 0.6, 0], ['dsp_plst_drum02', 2.4, 0.65, 90]] },
  'tiberium barrels': { deep: 2, items: [['dsp_tibvat', -1.4, 1, 0], ['dsp_plst_drum04', 0.3, 0.6, 0], ['dsp_plst_drum04', 1.3, 0.6, 60], ['dsp_l3biocone', 2.3, 0.8, 0]] },
  'road repair': { deep: 2.3, items: [['dsp_sawhorse', -1.7, 1.2, 0], ['dsp_cone', -0.4, 1.7, 0], ['dsp_cone', 0.4, 1, 0], ['dsp_wirecoil', 1.9, 1, 0]] },
  'pump corner': { deep: 2.2, items: [['dsp_compressor', -1, 1.1, 0], ['dsp_o2tank', 0.9, 0.5, 0], ['dsp_o2tank', 1.5, 0.5, 40], ['dsp_smltoolbox', 2.2, 0.6, 10]] },
  'cryo tanks': { deep: 1.9, items: [['dsp_cryobig', -1.9, 0.9, 0], ['dsp_cryobig2', 0, 0.9, 0], ['dsp_cryobig', 1.9, 0.9, 0]] },
};
export const TUNNEL = {
  military: ['guard post', 'crate stack', 'gas bottles', 'long crates', 'tool corner', 'oil drums', 'pallet stores'],
  mine: ['broken rock', 'tool corner', 'brick pallet', 'crate stack', 'oil drums', 'long crates'],
  tiberium: ['tiberium barrels', 'tiberium vat', 'gas bottles', 'cryo tanks'],
  // built tunnels (27 Dec): what a road tunnel, an old railway tunnel, a bunker and a service passage really keep along the wall
  road: ['road repair', 'gas bottles', 'tool corner', 'guard post', 'pump corner'], brickwork: ['brick pallet', 'oil drums', 'tool corner', 'long crates', 'broken rock'],
  steel: ['guard post', 'pump corner', 'crate stack', 'gas bottles', 'pallet stores', 'long crates'],
  // 28 Dec: only for their wide halls and guard rooms. The tunnels themselves have fixtures along both walls and stay free of loose things
  highway: ['road repair', 'tool corner', 'pump corner', 'gas bottles'], ice: ['pump corner', 'crate stack', 'tool corner', 'gas bottles'], vault: ['long crates', 'crate stack', 'brick pallet'], service: ['tool corner', 'gas bottles', 'long crates'],
};
// what stands beside each base building
export const YARD = {
  // 28 Dec (the owner: "Around the base we need to stop randomly just placing objects they need to make sense"): what that building uses, once each. Before, up to three
  // groups stood round every building and the same drums and crates came back everywhere
  // Later that day, of a picture with one tidy heap at each building: still "random stuff". A base yard gets no loose stores at all
};
// 27 Dec, the owner: "A kitchen wouldn't be in a random tunnel, it be in a house or the castle". Cooking, eating, sleeping and washing are in houses (cool-homes.mjs)
export const ROOMS = { military: ['command', 'armoury', 'radio', 'store'], mine: ['workshop', 'store'], tiberium: ['research', 'radio', 'store', 'command', 'armoury'] };
const RICH = { command: 7, research: 7, radio: 6, barracks: 6, armoury: 6, mess: 5, store: 5, workshop: 6, 'nod-ops': 7 };

const known = new Map();
export function furnishRoom(type, size, seed) {   // the fullest room that still lets a player walk to everything in it
  const id = type + size + seed; if (known.has(id)) return known.get(id);
  const r = rng(seed), { units, types } = CATALOGUE, fits = Object.keys(units).filter((n) => !units[n].only || units[n].only.includes(type)); let best = null;
  for (let i = 0; i < 40; i++) {
    const pick = types[type].needs.map((any) => shuffled(any, r)[0]);
    for (const n of shuffled([...fits, ...fits], r)) { if (pick.length >= RICH[type]) break; if (pick.filter((q) => q === n).length < Math.min(2, units[n].most ?? 2)) pick.push(n); }
    for (let list = pick; list.length >= 3; list = list.slice(0, -1)) {
      const spec = { type, size, units: list.map((unit, k) => ({ unit, wall: units[unit].middle ? 'middle' : ['back', 'left', 'right'][k % 3] })) };
      if (roomFaults(spec).length) continue;
      const made = place(spec); if (!best || made.props.length + made.parts.length > best.props.length + best.parts.length) best = made; break;
    }
  }
  known.set(id, best); return best;
}

const flip = (m) => ({ ...m, at: [-m.at[0], m.at[1]] });
// both sides' buildings and harvester roads as they really are in a finished map (measure-bases.mjs)
const SOLIDS = JSON.parse(fs.readFileSync(new URL('../../../rules/base-solids.json', import.meta.url), 'utf8')), BASE = new Set(SOLIDS.cells);   // where they stand on the long map: slideOf says how far they have come in
// where a base yard is full, level or driven over: the same rules for small stores (below) and for the big pieces (realism.mjs)
export function yardRules(d) {
  const N = d.terrain.network, caves = N.tunnels.caves ?? {};
  const flats = (d.terrain.flat ?? []).filter((f) => f.min[0] < 0), pads = flats.filter((f) => !/^(tib|spawn|site)/.test(f.key));
  const S = slideOf(d), harvest = [[-316, -2], [-292, -6], [-270, -22], [-250, -44]].map(([x, y]) => [x + S, y]), roads = [...(N.tracks ?? []).map((t) => [t.path, (t.w ?? 6) / 2 + 1.5]), [harvest, 6], [[[-290 + S, -75], [-250 + S, -76], [-206 + S, -84]], 7], [[[-262 + S, 10], [-222 + S, 30]], 6]];
  const segs = (p, path) => { let m = 1e9; for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)); } return m; };
  const stand = [...solids(d).filter((s) => s.min[0] < 0).map((s) => [s.min[0], s.max[0], s.min[1], s.max[1]]), ...(d.extra_models ?? []).filter((m) => m.at[0] < 0 && m.under === undefined && !isReal(m.model)).map((m) => [m.at[0] - 5, m.at[0] + 5, m.at[1] - 5, m.at[1] + 5]), ...(d.turrets ?? []).map((t) => [t[0] - 6, t[0] + 6, t[1] - 6, t[1] + 6]), ...(caves.mouths ?? []).map((m) => [m.min[0] - 4, m.max[0] + 4, m.min[1] - 2, m.max[1] + 2])];
  const inBuilding = (b) => { for (let x = Math.floor(b[0] - 0.6); x <= Math.floor(b[1] + 0.6); x++) for (let y = Math.floor(b[2] - 0.6); y <= Math.floor(b[3] + 0.6); y++) if (BASE.has((x - S) + ',' + y)) return true; return false; };
  roads.push(...SOLIDS.roads.filter((q) => q.path.length > 1).map((q) => [q.path.map(([x, y]) => [x < 0 ? x + S : x - S, y]), 4]));
  const level = (b) => { const z = [b[0], (b[0] + b[1]) / 2, b[1]].flatMap((x) => [b[2], b[3]].map((y) => heightAt(d, x, y))); return Math.max(...z) - Math.min(...z) < 0.12 && Math.abs(z[0]) < 0.3; };
  return { flats, pads, S, harvest, roads, segs, stand, inBuilding, level };
}
// a structure of the library as a corner: back to the wall, so half way round from how it is written
const corner = (n) => (CORNERS[n] ?? (({ items, deep }) => ({ deep, items: items.map((q) => [q.model, -q.x, deep - q.y + 0.1, q.deg + 180]) }))(layout(n)));
// 28 Dec: a model cannot be flipped, only turned, and which turn makes its mirror image depends on the model. One with a front and a back (a lamp with its
// arm, a hut with its door) is the same left and right: turn -deg. One with a nose and a tail (a truck, a pump jack) is the same along both its sides: turn
// 180 - deg. All got 180 - deg, so every lamp in the east had its back to its scene. Now the shape itself is measured. Where neither fits well a built piece,
// drawn with its front to -y, keeps its front, and a loose one of the game is turned as before
const MODELS = new URL('../game-data/Archive/always/', import.meta.url), turns = new Map();
const flipped = (points, k) => {   // how far, on average, the points are from their own mirror image, half a metre at most
  const v = points.map((p) => p[k]), c = v.reduce((a, b) => Math.min(a, b), 1e9) + v.reduce((a, b) => Math.max(a, b), -1e9), cells = new Map(), cell = (p) => p.slice(0, 3).map((q) => Math.floor(q * 2));
  for (const p of points) { const id = cell(p).join(); (cells.get(id) ?? cells.set(id, []).get(id)).push(p); }
  const some = points.filter((_, i) => i % Math.ceil(points.length / 400) === 0);   // four hundred of them say enough
  let sum = 0; for (const p of some) { const q = [...p]; q[k] = c - q[k]; const [i, j, l] = cell(q); let far = 0.5; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const w of cells.get([i + a, j + b, l + e].join()) ?? []) if (w[3] === q[3]) far = Math.min(far, Math.hypot(w[0] - q[0], w[1] - q[1], w[2] - q[2])); sum += far; }
  return sum / some.length;
};
export function mirrorDeg(model, deg) {
  const n = model.toLowerCase();
  if (/^room-/.test(n)) return ((-deg % 360) + 360) % 360;   // a furnished room has an open front
  if (!turns.has(n)) {
    const real = isReal(n), P = []; if (real) REAL_PIECES[n].make({ face: (tex, corners) => { for (const c of corners) P.push([c[0], c[1], c[2], tex]); } }); else for (const m of drawnMeshes(fs.readFileSync(new URL(model + '.w3d', MODELS)))) for (const v of m.verts) P.push([v[0], v[1], v[2]]);
    const side = flipped(P, 0), front = flipped(P, 1); turns.set(n, real ? front < 0.05 && side > 2 * front && side > 0.03 : !(side < 0.08 && front > 2 * side && front > 0.03));
  }
  return (((turns.get(n) ? 180 - deg : -deg) % 360) + 360) % 360;
}
export function fitOut(design, seed, look = null, wish = '') {
  const d = structuredClone(design), r = rng(seed + 77), out = { rooms: [], tunnels: [], yards: [] }, N = d.terrain.network, taken = [];
  const caves = N.tunnels.caves ?? {}, halls = caves.halls ?? [], inHall = (b, h) => b[0] > h.min[0] - 0.1 && b[1] < h.max[0] + 0.1 && b[2] > h.min[1] - 0.1 && b[3] < h.max[1] + 0.1;
  d.models ??= []; d.extra_models ??= [];
  const west = (b) => ({ min: b[0], max: b[1] });
  // what already stands on a cave floor
  const inside = d.models.filter((m) => m.under !== undefined && m.at[0] < 0).flatMap((m) => { try { return [{ m, b: boxOf(m) }]; } catch { return []; } });
  const clear = (box, all) => { const gone = new Set(inside.filter((q) => hit(q.b, box, 0.3) && (all || !q.m.landmark)).map((q) => q.m)); if (!all && inside.some((q) => hit(q.b, box, 0.3) && q.m.landmark)) return false; d.models = d.models.filter((m) => !gone.has(m) && ![...gone].some((g) => g.model === m.model && Math.abs(m.at[0] + g.at[0]) < 0.6 && Math.abs(m.at[1] - g.at[1]) < 0.6)); return true; };
  const add = (list) => { for (const m of list) d.models.push(m); };
  const piece = (model, x, y, deg, floor, up) => (isReal(model) ? set(model, x, y, deg, floor) : thing(model, x, y, deg, floor, up)), asked = wished(wish, look), suits = (at, dress) => (look ? [...new Set([...asked.filter((n) => ALL[n].at.includes(at)), ...fitting(at, look, wish)])].filter((n) => !ALL[n].dress || ALL[n].dress.includes(dress) || asked.includes(n)) : []);   // what the wish names is not turned away by the walls
  // a mirrored thing is turned by its own shape (mirrorDeg): 28 Dec, the fire point on the east side faced the wall
  const both = (made, floorKey) => { for (const s of [-1, 1]) for (const [model, x, y, deg, floor, up] of made) (isReal(model) ? d.extra_models : d.models).push({ ...piece(model, s < 0 ? x : -x, y, s < 0 ? deg : mirrorDeg(model, deg), floor, up), ...floorKey }); };

  // 27 Dec: a cave preset may bring its own furnished rooms. They stay as they are: a second room on top left a monitor in the air
  for (const m of d.extra_models) { const s = /^room-(\d+)x(\d+)$/.exec(m.model); if (!s || !m.at || m.at[0] > 0 || m.fit) continue; const turned = (m.yaw ?? 0) % 2, [w, l] = [s[1] / 2, s[2] / 2], [a, b] = turned ? [l, w] : [w, l]; taken.push([m.at[0] - a - 0.4, m.at[0] + a + 0.4, m.at[1] - b - 0.4, m.at[1] + b + 0.4]); out.rooms.push('room of its own'); }
  for (const h of halls) {
    const L = h.max[0] - h.min[0], Wd = h.max[1] - h.min[1], mx = (h.min[0] + h.max[0]) / 2, my = (h.min[1] + h.max[1]) / 2, dress = h.dress ?? 'military', half = Wd / 2;
    // 27 Dec: a level hall below the ground or up in a cliff is furnished too, on its own floor. A slope or a cutting is not
    const F = h.z?.[0] ?? 0; if (mx > -6 || h.open || h.link || (h.z && h.z[0] !== h.z[1])) continue;
    // 26 Dec: nor in the support posts along the walls (cave-dress.mjs), or a post comes up through a crate
    const len = (h.max[0] - h.min[0]) / 2, deep = (h.max[1] - h.min[1]) / 2, count = h.beams ? 0 : Math.max(1, Math.floor((2 * len - 4) / 8)), posts = Array.from({ length: count }, (_, i) => mx - len + 2 * len * (i + 0.5) / count);
    const doors = halls.filter((o) => o !== h).map((o) => [o.min[0] - 2, o.max[0] + 2, o.min[1] - 2, o.max[1] + 2]);   // 26 Dec: nor where another tunnel comes in
    const blocked = (b) => doors.some((o) => hit(o, b)) || posts.some((x) => [-1, 1].some((s) => hit([x - 0.4, x + 0.4, ...[my + s * (deep - 1.7), my + s * deep].sort((p, q) => p - q)], b))) || (h.pillars ?? []).some(([dx, dy, pr]) => hit([mx + dx - pr * 1.5, mx + dx + pr * 1.5, my + dy - pr * 1.5, my + dy + pr * 1.5], b)) || (h.pool && hit([mx - 8, mx + 8, my - 8, my + 8], b)) || (h.bulkhead && b[0] < mx + h.bulkhead.x + 1.5 && b[1] > mx + h.bulkhead.x - 1.5);
    if (half >= 13 && L >= 28) {   // a cavern: rooms each side of the road
      const LANE = half >= 14 ? 4.8 : 3.9, deep = Math.min(9, Math.floor(half - LANE - 2.1)), wide = Math.min(13, Math.floor((L - 6) / 2 - 2)); if (deep < 7 || wide < 8) continue;
      const pool = shuffled(ROOMS[dress] ?? ROOMS.military, r), types = out.rooms.length ? pool : ['research', ...pool.filter((t) => t !== 'research')]; let k = 0, slots = 0;   // every map has at least one lab
      const groups = shuffled(suits('cavern', dress), r).sort((p, q) => asked.includes(q) - asked.includes(p)).filter((n) => layout(n).wide <= wide && layout(n).deep <= deep && !(out.groups ??= []).includes(n));
      for (const side of [1, -1]) for (const slot of [-1, 1]) {
        const cx = mx + slot * (wide / 2 + (h.bulkhead ? 2.6 : 1)), cy = my + side * (LANE + deep / 2), box = [cx - wide / 2 - 0.4, cx + wide / 2 + 0.4, cy - deep / 2 - 0.4, cy + deep / 2 + 0.4];
        if (blocked(box) || taken.some((t) => hit(t, box))) continue;
        // every other place holds a structure instead of a room (27 Dec)
        // but what the wish names comes first, in any place
        if ((slots++ % 2 || asked.includes(groups[0])) && groups.length && clear(box, true)) {
          const n = groups.shift(), L2 = layout(n), f = side > 0 ? 1 : -1; taken.push(box); out.groups.push(n); out.rooms.push(n);
          // 27 Dec: a kitchen or an office stands in a room: floor, back wall, half side walls and lamps. The furniture has its back to that wall
          const shell = LIB.rooms?.[n] && roomShell(L2.wide, L2.deep, LIB.rooms[n]), back = shell ? deep / 2 - 0.4 - L2.deep : -L2.deep / 2;
          both([...(shell ? [[shell, cx, cy + f * (deep / 2 - 3.27), side > 0 ? 0 : 180, 0, 0]] : []), ...L2.items.map((q) => [q.model, cx + f * q.x, cy + f * (q.y + back), q.deg + (side > 0 ? 0 : 180), 0, 0])], { under: 0, fit: n }); continue;
        }
        const type = types[k++ % types.length], room = furnishRoom(type, [wide, deep], seed * 7 + k); if (!room || !clear(box, true)) continue;
        taken.push(box);
        for (const s of [-1, 1]) {
          // seen from the road the door is in the near wall; the far side is turned half way round
          const turn = side > 0 ? 0 : 2, X = s < 0 ? cx : -cx, put = ([x, y]) => (turn ? [X - x, cy - y] : [X + x, cy + y]);
          for (const p of room.parts) d.extra_models.push({ from: p.from, model: p.model, at: put(p.offset).map((v) => +v.toFixed(2)), yaw: (p.yaw + turn) % 4, z: 0, anchor: [0, 0, 0], solid: true, under: 0, fit: type });
          for (const p of room.props) d.models.push({ model: p.model, at: put(p.offset).map((v) => +v.toFixed(2)), deg: (p.deg + turn * 90) % 360, z: +(p.up - sizeOf(p.model).lo[2]).toFixed(3), sink: 0, under: +p.up.toFixed(2), fit: type });
        }
        out.rooms.push(type + ' ' + wide + 'x' + deep + ' m');
      }
      continue;
    }
    // 27 Dec: where two tanks can pass (12 m wide) they still can: things stand along one wall only, and 9.4 m stay clear
    if (fitted(h)) continue;
    const tanks = !h.foot && half >= 5.9 && half < 9, strip = tanks ? 2 * half - 0.4 - 9.4 : half - (h.foot ? 1.8 : 3.6); if (strip < 1.5 || L < 16) continue;   // 7 m stay clear for vehicles, 3.6 m where only people go
    const jobs = shuffled([...(TUNNEL[dress] ?? TUNNEL.military), ...suits('tunnel', dress)].filter((n) => corner(n).deep <= strip + 0.1), r).sort((p, q) => asked.includes(q) - asked.includes(p)); if (!jobs.length) continue;
    let k = 0;
    for (let x = h.min[0] + 7; x < h.max[0] - 5; x += 10) {
      const side = tanks || k % 2 ? 1 : -1, turn0 = k++, face = side > 0 ? 180 : 0, wall = my + side * (half - 0.5);
      // 27 Dec: whatever is next in turn, moved along a little to stand between two posts; before, one post in the way left the wall bare
      tries: for (let j = 0; j < jobs.length; j++) for (const step of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) { const name = jobs[(turn0 + j) % jobs.length]; if (j && out.tunnels.includes(name)) continue tries;
      const made = corner(name).items.map(([model, along, from, turn, up = 0]) => [model, x + step + along * -side, wall - side * from, turn + face, F, up]), boxes = made.map((q) => boxAt(piece(...q)));
      if (boxes.some((b) => !inHall(b, h) || blocked(b) || taken.some((t) => hit(t, b))) || !boxes.every((b) => clear(b))) continue;
      taken.push(...boxes); both(made, { under: F, fit: name }); out.tunnels.push(name); break tries; }
    }
  }

  // 27 Dec: also used by realism.mjs, which sets out the base's bigger pieces before this
  // the base yards: beside a building's wall, on level ground, off the roads and out of the harvester's way
  const { flats, pads, roads, segs, stand, inBuilding, level } = yardRules(d);
  const lanes = keeper(d); lanes.add([], (d.extra_models ?? []).filter((m) => m.real && m.at));
  for (const pad of pads) {
    const jobs = Object.entries(YARD).find(([n]) => pad.key.endsWith(n))?.[1]; if (!jobs) continue; let got = 0;
    const cx = (pad.min[0] + pad.max[0]) / 2, cy = (pad.min[1] + pad.max[1]) / 2, spots = [];
    for (const f of [0.15, 0.38, 0.62, 0.85]) for (const [deg, x, y] of [[0, pad.min[0] + (pad.max[0] - pad.min[0]) * f, pad.max[1] + 0.8], [180, pad.min[0] + (pad.max[0] - pad.min[0]) * f, pad.min[1] - 0.8], [270, pad.max[0] + 0.8, pad.min[1] + (pad.max[1] - pad.min[1]) * f], [90, pad.min[0] - 0.8, pad.min[1] + (pad.max[1] - pad.min[1]) * f]]) spots.push([deg, x, y]);
    for (const [deg, x, y] of shuffled(spots, r)) {
      if (got >= jobs.length) break; const name = jobs[got];
      const made = CORNERS[name].items.map(([model, along, from, turn, up = 0]) => { const [a, b] = spin([along, from], deg); return [model, x + a, y + b, turn + deg, 0, up]; }), boxes = made.map((q) => boxOf(thing(...q)));
      if (boxes.some((b) => !level(b) || inBuilding(b) || flats.some((f) => f !== pad && !/^spawn/.test(f.key) && hit([f.min[0], f.max[0], f.min[1], f.max[1]], b, 1.5)) || hit([pad.min[0], pad.max[0], pad.min[1], pad.max[1]], b, 0) || stand.some((q) => hit(q, b, 1.6)) || roads.some(([p, w]) => [[b[0], b[2]], [b[1], b[3]], [b[0], b[3]], [b[1], b[2]]].some((c) => segs(c, p) < w)))) continue;
      if (!lanes.add([-1, 1].flatMap((s) => made.map(([model, x, y, deg, floor, up]) => thing(model, s < 0 ? x : -x, y, s < 0 ? deg : mirrorDeg(model, deg), floor, up))))) continue;   // a tank must still get round
      stand.push(...boxes); both(made, { pocket: true, fit: name, serves: pad.key.replace(/^(GDI|Nod)_/, '') }); out.yards.push(name + ' by the ' + pad.key.replace(/^(GDI|Nod)_/, '').replaceAll('_', ' ')); got++;
    }
  }
  out.askedNot = asked.filter((n) => ALL[n].at.every((p) => ['cavern', 'tunnel'].includes(p)) && !(out.groups ?? []).includes(n) && !out.tunnels.includes(n));
  return { design: d, report: out };
}
