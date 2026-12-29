// city-map.mjs (28 Dec 2026, the owner: "make this a real city type map", "one big long rectangle", "grand theft auto style with some cars for people to drive"):
// a whole city from a plan of blocks. A base at each end, three long avenues and four cross streets on each side, twelve blocks of 58 x 58 m in each half, a river down the middle with two road bridges, and a road
// tunnel under it. What stands in each block is a short word in presets/cities.json, so anyone (a local AI too) can plan another city without drawing.
//   node map.mjs city <plan> name=<new name>         numbers are metres; the west half is written here, the east is its mirror image with other blocks
import fs from 'node:fs';
import { baseDesign } from './compose.mjs';
import { HOURS } from '../renegade-builder/tint-names.mjs';
import { LAKE } from '../renegade-builder/lake-pieces.mjs';
import { RECIPES } from '../renegade-builder/furniture.mjs';
import { ALL } from './structures.mjs';
import { isReal, realSize } from '../renegade-builder/real-pieces.mjs';
import { solids } from '../renegade-builder/move-check.mjs';
export const PLANS = JSON.parse(fs.readFileSync(new URL('../../../presets/cities.json', import.meta.url), 'utf8'));
// ---- the streets (west). A = blocks by the river, B = blocks by the base; rows from north to south
export const STREET = { w: 14, avenues: [72, 0, -72], cross: [-38, -110, -182, -254], end: -261, quay: -31, bridge: LAKE.bridge.half, top: 137 };
export const COLS = { A: [-103, -45], B: [-175, -117], C: [-247, -189] }, ROWS = { top: [79, 137], north: [7, 65], south: [-65, -7], bottom: [-137, -79] };
export const TUNNEL = { y: -72, from: -101, low: -66, depth: 10, h: 5.4, half: 6 };
export const BLOCK_NAMES = Object.keys(ROWS).flatMap((r) => Object.keys(COLS).map((c) => r + ' ' + c));
const SHOP = { wide: 10.6, front: 3.7, walk: 3.6 }, near = (v) => +v.toFixed(2);
// the piece of a building, by its name in the plan: 'pizza kitchen' and 'town hall' are presets, 'rl-tower24' is a piece
export const pieceFor = (name) => { if (name.startsWith('rl-')) return name; const S = ALL[name]; if (!S) throw new Error('no building called "' + name + '" (node map.mjs structures lists them)'); const w = S.rows.join(' ').split(/\s+/).filter((q) => q.startsWith('rl-')); return w.at(-1); };
export const isShop = (name) => !!RECIPES[name] || /^(rl-)?(tower|half)/.test(name) || !!ALL[name];

// one block. o = { x0, x1, y0, y1, face: which streets it has: 'n', 's' }, spec = the words of the plan. Gives [{ is, at, yaw }] in map metres (west)
export const LAYOUTS = {
  // shops round the edge, towers behind them
  shops(o, spec, put) {
    const inner = o.face === 'both', rows = inner ? ['s', 'n'] : ['s'], list = [...(spec.shops ?? [])];
    for (const side of rows) { const n = Math.min(5, Math.ceil(list.length / (rows.length - rows.indexOf(side)))), mid = (o.x0 + o.x1) / 2; list.splice(0, n).forEach((s, i) => put(s, mid + (i - (n - 1) / 2) * SHOP.wide, side === 's' ? o.y0 + SHOP.walk + SHOP.front : o.y1 - SHOP.walk - SHOP.front, side === 's' ? 0 : 2)); }
    (spec.towers ?? []).forEach((s, i, all) => put(s, (o.x0 + o.x1) / 2 + (i - (all.length - 1) / 2) * 17, (o.y0 + o.y1) / 2 + (inner ? 0 : -3), 0));
    // a block at the edge of the city has one street: tall houses stand along its back and hide the hills
    if (!inner) for (const [i, dx] of [-21, -7, 7, 21].entries()) put(['rl-tower34', 'rl-tower24', 'rl-tower16', 'rl-tower24'][(i + (spec.shops ?? []).length) % 4], (o.x0 + o.x1) / 2 + dx, (o.y0 + o.y1) / 2 + 20, 0);
    for (const s of inner ? [-1, 1] : [-1]) { put('rl-alleybins', (o.x0 + o.x1) / 2 + s * 21, (o.y0 + o.y1) / 2 + s * 13.5, 0); put('rl-dumpster', (o.x0 + o.x1) / 2 - s * 19, (o.y0 + o.y1) / 2 + s * 13.5, 0); }
  },
  square(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-townhall', x, y + 17, 0); put('rl-fountain', x, y - 3, 0); for (const s of [-1, 1]) { put('rl-bench', x + s * 7, y - 3, s > 0 ? 1 : 3); put('rl-flowerbed', x + s * 13, y + 6, 0); put('rl-streettree', x + s * 21, y - 5, 0); put('rl-avenuelamp', x + s * 11, y - 13, 1); put('rl-trashcan', x + s * 8.5, y - 7, 0); }
    put('rl-foodcart', x - 14, y - 20, 0); put('rl-kiosk', x + 14, y - 20, 0); put('rl-streetclock', x, y - 21, 0); put('rl-streettree', x - 21, y + 21, 0); put('rl-streettree', x + 21, y + 21, 0);
  },
  park(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-parkgate', x, o.y0 + 3.6, 0); put('rl-parkgate', x, o.y1 - 3.6, 2); put('rl-parkpond', x, y - 1, 0); put('rl-bandstand', x + 17, y + 13, 0); put('rl-parkslide', x - 17, y + 14, 0); put('rl-swings', x - 17, y + 6.5, 0);
    for (const [dx, dy, i] of [[-20, -14], [20, -13], [-7, 15], [8, 21], [-22, 21], [21, 1], [-13, -20], [13, -20], [-23, 0], [23, 21]].map((q, i) => [...q, i])) put(i === 2 || i === 5 ? 'rl-parktree' : 'rl-streettree', x + dx, y + dy, 0); for (const s of [-1, 1]) { put('rl-bench', x + s * 6.5, y - 1, s > 0 ? 1 : 3); put('rl-flowerbed', x + s * 8, y - 14, 0); put('rl-lamp', x + s * 5, y - 20, 0); put('rl-lamp', x + s * 4.5, y + 9, 0); put('rl-trashcan', x + s * 7, y - 20, 0); }
  },
  site(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-halfbuilt', x - 8, y + 9, 0); put('rl-crane', x + 14, y + 13, 0); put('rl-digger', x + 14, y - 5, 1); put('rl-dumptruck', x + 3, y - 9, 0); put('rl-cemsilo', x - 21, y - 6, 1); put('rl-brickstack', x - 11, y - 7, 0); put('rl-skip', x + 22, y + 2, 1); put('rl-pipes', x + 22, y - 12, 1); put('rl-office', x - 20, y - 18, 0); put('rl-scaffold', x - 8, y + 19, 2); put('rl-genset', x - 24, y + 4, 1); put('rl-bulldozer', x + 8, y - 17, 0); put('rl-roller', x + 17, y - 19, 0); put('rl-mixer', x - 4, y - 13, 0); put('rl-cherrypick', x + 7, y + 3, 0); put('rl-flood', x + 5, y + 20, 0); put('rl-flood', x - 3, y - 17, 2);
    for (const s of [-1, 0, 1]) put('rl-hazard', x + s * 12 + 4, o.y0 + 2, 0); put('rl-sitehoard', x - 5, o.y1 - 2.5, 2);
  },
  battle(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; (spec.shops ?? []).slice(0, 4).forEach((s, i, all) => put(s, x + (i - (all.length - 1) / 2) * SHOP.wide, o.y0 + SHOP.walk + SHOP.front, 0));
    put('rl-throwntrack', x - 13, y + 4, 0); put('rl-turretoff', x - 4, y + 9, 0); put('rl-heliwreck', x + 13, y + 14, 1); put('rl-ruinwall', x - 20, y + 18, 0); put('rl-ruinwall', x + 3, y + 21, 1); put('rl-hedgehog', x - 3, y - 2, 0); put('rl-hedgehog', x + 18, y + 1, 0); put('rl-chimney', x - 10, y + 17, 0);
    for (const [m, dx, dy, deg] of [['VDX_GDI_MEDTNK', 6, 3, 200], ['VDX_NOD_LTANK', -21, 9, 40], ['VDX_GDI_HUMVEE', 21, 8, 115]]) put(m, x + dx, y + dy, 0, { wreck: true, deg });
  },
  garage(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-fillstation', x - 13, y - 10, 0); put('rl-workshop', x + 14, y + 17, 0); put('rl-garage', x - 1, y + 18, 0); put('rl-tyres', x + 21, y + 12, 0); put('rl-van', x + 6, y + 8, 1); put('rl-car', x - 20, y + 9, 1); put('rl-car', x - 14, y + 9, 1); put('rl-billboard', x + 16, o.y0 + 6, 0); put('rl-phonebox', x + 23, y - 18, 0); put('rl-trashcan', x - 21, y - 19, 0); put('rl-dumpster', x - 13, y + 21, 0);
    for (const [dx, dy] of [[6, -4], [10, -4], [14, -4]]) put(dx === 10 ? 'City_Pickup' : 'City_Sedan', x + dx, y + dy, 0, { car: true, deg: 90 }); put('rl-meter', x + 10, y + 1, 0);
  },
  mosque(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-mosque', x, y + 15, 0); put('rl-fountain', x, y - 4, 0); for (const s of [-1, 1]) { put('rl-streettree', x + s * 14, y - 3, 0); put('rl-streettree', x + s * 17, y + 16, 0); put('rl-bench', x + s * 6.5, y - 4, s > 0 ? 1 : 3); put('rl-lamp', x + s * 6, y + 5, 0); }
    (spec.shops ?? []).slice(0, 4).forEach((s, i, all) => put(s, x + (i - (all.length - 1) / 2) * 12.5, o.y0 + SHOP.walk + SHOP.front, 0));
  },
  station(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('ticket hall', x - 13, o.y0 + 7.3, 0); (spec.shops ?? []).slice(0, 2).forEach((s, i) => put(s, x + 6 + i * 12, o.y0 + 7.3, 0)); for (const dx of [-13, 0, 13]) put('rl-platform', x + dx, y + 0.5, 0);
    put('rl-locomotive', x + 17, y + 6.5, 0); put('rl-wagon', x + 6, y + 6.5, 0); put('rl-wagon', x - 7.5, y + 6.5, 0); put('rl-bufferstop', x - 24, y + 6.5, 0); put('rl-tankwagon', x - 16, y + 12.5, 0); put('rl-pipewagon', x - 5, y + 12.5, 0); put('rl-tankwagon', x + 11, y + 12.5, 0); put('rl-railsignal', x + 24, y + 9.5, 0); put('rl-stack', x - 18, y + 21, 0); put('rl-gantrycr', x + 4, y + 21, 0); put('rl-container', x + 16, y + 21, 0); put('rl-streetclock', x - 4, y - 14, 0); put('rl-bench', x + 6, y - 11, 0); put('rl-trashcan', x + 9, y - 11, 0); put('rl-avenuelamp', x - 21, y - 13, 1); put('rl-avenuelamp', x + 22, y - 11, 1);
  },
  hospital(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('street clinic', x - 13, o.y0 + 7.3, 0); put('town pharmacy', x + 12, o.y0 + 7.3, 0); put('rl-tower24', x - 13, y + 6, 0); put('rl-helipad', x + 14, y + 10, 0); put('rl-ambulance', x - 2, y - 19, 1); put('rl-ambulance', x + 2.5, y - 19, 1); (spec.shops ?? []).slice(0, 2).forEach((s, i) => put(s, x - 13 + i * 12, o.y1 - 7.3, 2));
    for (const [dx, dy] of [[-22, -10], [23, -10], [22, 22]]) put('rl-streettree', x + dx, y + dy, 0); put('rl-bench', x + 4, y - 8, 0); put('rl-trashcan', x + 7, y - 8, 0); put('rl-flowerbed', x - 2, y + 3, 0); put('rl-avenuelamp', x + 14, y - 5, 0);
  },
  school(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-school', x - 17, o.y0 + 7.3, 0); put('day nursery', x, o.y0 + 7.3, 0); put(spec.shops?.[0] ?? 'fighting school', x + 17, o.y0 + 7.3, 0); put('rl-climbwall', x - 19, y + 17, 0); put('rl-monkeybars', x - 9, y + 16, 0); put('rl-swings', x + 2, y + 16, 0); put('rl-parkslide', x + 14, y + 15, 0); put('rl-bikerack', x - 8.5, y - 14, 0); put('rl-flag', x, y - 6, 0);
    for (const [dx, dy] of [[-21, 4], [21, 3], [-22, -8], [22, -8], [22, 24]]) put('rl-streettree', x + dx, y + dy, 0); for (const s of [-1, 1]) { put('rl-bench', x + s * 9, y - 2, s > 0 ? 1 : 3); put('rl-avenuelamp', x + s * 13, y + 7, 1); } put('rl-trashcan', x + 9, y - 5, 0); if (o.face !== 'both') for (const dx of [-14, 0]) put('rl-tower16', x + dx, y + 24, 0);
  },
  market(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; (spec.shops ?? []).slice(0, 5).forEach((s, i, all) => put(s, x + (i - (all.length - 1) / 2) * SHOP.wide, o.y0 + SHOP.walk + SHOP.front, 0)); put('rl-markethall', x, y + 4, 0); for (const s of [-1, 1]) { for (const dy of [-6, 1, 8, 15]) put('rl-stall', x + s * 13, y + dy, s > 0 ? 1 : 3); put('rl-cafe', x + s * 21, y + 3, 0); put('rl-streettree', x + s * 21, y + 19, 0); put('rl-bench', x + s * 5, y - 8, 0); put('rl-avenuelamp', x + s * 7, y + 13, 1); } put('rl-foodcart', x, y - 7, 0); put('rl-fountain', x, y + 17, 0); put('rl-trashcan', x + 9, y - 8, 0); put('rl-phonerow', x - 20, y - 8, 0);
  },
  carpark(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; for (const [r, dy] of [-9, 4].entries()) [-20, -15.5, -11, -6.5, 6.5, 11, 15.5, 20].forEach((dx, i) => ((i + r) % 3 === 0 ? put(['City_Sedan', 'City_Pickup', 'City_Truck'][(i + r) / 3 % 3], x + dx, y + dy, 0, { car: true, deg: 90 }) : put(i === 4 ? 'rl-van' : 'rl-car', x + dx, y + dy, 1))); for (const s of [-1, 1]) { put('rl-meter', x + s * 13, y - 3.5, 0); put('rl-avenuelamp', x, y + (s > 0 ? 4 : -9), 1); } put('rl-kiosk', x - 14, y - 21, 0); put('rl-barrier', x, y - 23, 0); put('rl-billboard', x + 18, y - 21, 0); put('rl-trashcan', x - 9, y - 21, 0);
    (spec.towers ?? ['rl-tower16', 'rl-tower34', 'rl-tower24', 'rl-tower16']).slice(0, 4).forEach((s, i) => put(s, x - 21 + i * 14, y + 20, 0)); put('rl-dumpster', x - 24, y + 11, 0);
  },
  works(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; (spec.shops ?? []).slice(0, 4).forEach((s, i, all) => put(s, x + (i - (all.length - 1) / 2) * 13, o.y0 + SHOP.walk + SHOP.front, 0)); put('rl-hangar', x - 18, y + 14, 0); put('rl-chimstack', x - 7, y + 21, 0); put('rl-spheretank', x + 3, y + 20, 0); put('rl-tank', x + 17, y + 19, 0); put('rl-piperack', x + 5, y + 9, 0); put('rl-stack', x - 19, y - 5, 0); put('rl-container', x + 1, y - 10, 0); put('rl-forklift', x - 9, y - 3, 0); put('rl-gantrycr', x + 13, y - 4, 0); put('rl-flood', x - 24, y + 4, 0); put('rl-flood', x + 24, y + 6, 0); put('rl-dumpster', x + 23, y - 12, 0); put('rl-weighbr', x + 2, y + 1.5, 0); put('rl-bulldozer', x + 21, y + 3, 1);
  },
  church(o, spec, put) {
    const x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; put('rl-citychapel', x, y + 8, 0); put('rl-monument', x, y - 8, 0); for (const s of [-1, 1]) { put('rl-streettree', x + s * 11, y - 5, 0); put('rl-streettree', x + s * 14, y + 14, 0); put('rl-bench', x + s * 5, y - 8, s > 0 ? 1 : 3); put('rl-flowerbed', x + s * 7, y + 1, 0); put('rl-lamp', x + s * 4, y + 1.5, 0); put('rl-trashcan', x + s * 5, y - 11, 0); } (spec.shops ?? []).slice(0, 5).forEach((s, i, all) => put(s, x + (i - (all.length - 1) / 2) * SHOP.wide, o.y0 + SHOP.walk + SHOP.front, 0));
  },
};
// tracks of a station, seen from the middle of its block
const TRACKS = [6.5, 12.5];
const INNER_OF = { station: 'dirt', hospital: 'paved', school: 'grass', carpark: 'tar', works: 'dirt', church: 'grass',  park: 'grass', site: 'dirt', battle: 'dirt', garage: 'tar' };

// power-ups for each half: spots in shops (just inside the door) and on street corners, dealt out so that every spawner has some of both
const DEAL = [['City_Supplies', 5], ['City_Weapons', 4], ['City_Surprise', 2]], SPOTS = 4;
export function powerUps(d) {
  const body = solids(d), clear = (x, y, r) => !body.some((s) => x > s.min[0] - r && x < s.max[0] + r && y > s.min[1] - r && y < s.max[1] + r), g = d.terrain.network.grid;
  const walkIn = (m) => { if (!isReal(m.model)) return false; const { lo, hi } = realSize(m.model); return !/tower/.test(m.model) && Math.abs(hi[0] - 4.4) < 0.15 && Math.abs(lo[1] + 3.5) < 0.2 && Math.abs(hi[1] - 3.6) < 0.2; };
  for (const s of [-1, 1]) {
    const inside = d.extra_models.filter((m) => m.at[0] * s > 0 && walkIn(m)).map((m) => { const a = (m.yaw ?? 0) * Math.PI / 2; return [near(m.at[0] + 0.5 * Math.sin(a)), near(m.at[1] - 0.5 * Math.cos(a))]; });
    const corners = g.blocks.flatMap((b) => [b.min[0] + 2.4, b.max[0] - 2.4].flatMap((x) => [b.min[1] + 2.4, b.max[1] - 2.4].map((y) => [-s * x, y]))).filter(([x, y]) => clear(x, y, 1.2));
    const mix = (l) => l.map((p, i) => [(i * 7919 + 13) % 101, p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p), I = mix(inside), O = mix(corners), all = DEAL.flatMap(([preset, n]) => Array.from({ length: n }, () => preset));
    all.forEach((preset, i) => { const spots = [I[(2 * i) % I.length], O[(2 * i) % O.length], I[(2 * i + 1) % I.length], O[(2 * i + 1) % O.length]].slice(0, SPOTS); d.spawners.push({ preset, at: spots[0], points: spots.slice(1), mirror: false, lift: 0.35 }); });
  }
  return d;
}

// 29 Dec (the owner: "ensure that the fps on maps is high"): a plan may be { of: another plan, light: true }: the same city with at most two shops side by side, and every second parked car, tree and flower bed.
// Nothing looks different close by: there is only less of it
const LESS = /^rl-(car|van|flowers|flowerbed|streettree|foodcart)$/;
export function planOf(plan) {
  const p = PLANS.cities[plan] ?? (() => { throw new Error('no city called ' + plan + '. There is: ' + Object.keys(PLANS.cities).join(', ')); })(); if (!p.of) return p;
  const q = structuredClone(PLANS.cities[p.of]); if (p.light) for (const side of ['west', 'east']) for (const [k, b] of Object.entries(q[side])) if (b.shops) b.shops = b.shops.slice(0, b.is === 'shops' && /^(north|south)/.test(k) ? 4 : 2); return { ...q, ...p };
}
export function cityDesign(plan, name) {
  const p = planOf(plan);
  const d = structuredClone(baseDesign()), S = STREET, T = TUNNEL, both = (r) => [r, { ...r, min: [-r.max[0], r.min[1]], max: [-r.min[0], r.max[1]] }];
  const pads = { GDI_Refinery: [-304, -40], GDI_Power_Plant: [-344, 44], GDI_Barracks: [-294, 48], Nod_Refinery: [304, -40], Nod_Power_Plant: [344, 44], Hand_of_Nod: [294, 48] };
  const halls = [[T.from, T.low, 0, -T.depth, { open: true }], [T.low, -T.low, -T.depth, -T.depth, { sunk: true, h: T.h }]].map(([a, b, z0, z1, o]) => ({ kind: 'cave', min: [a, T.y - T.half], max: [b, T.y + T.half], z: [z0, z1], dress: 'highway', ...o }));
  Object.assign(d, { name, theme: 'city', note: 'city-map: ' + plan, base: 'small', extent: { x: 408, y: 169 }, pads, yaw: { GDI_Refinery: 3, Nod_Refinery: 1 }, tiberium: [-356, -44, 0], tiberium_mirror: true, tiberium_radius: 13, harvest_offset: 6, harvester_via: { GDI_Refinery: [], Nod_Refinery: [] },
    turrets: [[-271, -14], [-271, 14]], spawn_area: { x: [-380, -366], y: [-4, 18], centre: [-373, 6] }, spawn_nod: [373, 6], spawn_inside: { GDI: 'GDI_Barracks', Nod: 'Hand_of_Nod' }, npc_spawners: [], look: { theme: 'city', time: p.time ?? 'night' }, weather: 'clear', setting: p.says, props: [], models: [], extra_models: [], landmarks: [], sounds: [], spawners: [] });
  for (const k of ['vaults', 'pickups_east', 'vary', 'dressed', 'slid', 'mapMaker', 'plateaus']) delete d[k];
  if (HOURS[d.look.time] < 1) d.hour_light = HOURS[d.look.time];
  const foot = { GDI_Refinery: [12.2, 19.8], GDI_Power_Plant: [17.2, 12.5], GDI_Barracks: [12.1, 19.2], Nod_Refinery: [12.2, 19.8], Nod_Power_Plant: [17.2, 12.5], Hand_of_Nod: [9, 22.1] };
  Object.assign(d.terrain, { mirror: true, open: [], mounds: [], rocks: [], roads: [], tunnels: [], keep_out: [], clear_sites: [], floor_z: 0, flat: [...Object.entries(pads).map(([key, [x, y]]) => ({ key, min: [x - foot[key][0], y - foot[key][1]], max: [x + foot[key][0], y + foot[key][1]] })), { key: 'tib', min: [-374, -62], max: [-338, -26] }, { key: 'spawn', min: [-384, -10], max: [-360, 22] }] });
  const [a] = S.cross, last = S.cross.at(-1), h = S.w / 2, col = Object.values(COLS), row = Object.entries(ROWS);
  d.terrain.network = { snow_light: 0.8, patches: 0.4, floor: -9, blend: 2, ridges: [], lookouts: [], rocks: [], clear: [], tracks: [], snow_piles: [], mountains: 'crag',
    outline: { shape: 'city', run: 16, core: 8, wobble: 0, strokes: S.avenues.map((y) => ({ path: [[S.end, y], [0, y]], r: 11 })), needs: [{ min: [-384, -S.top], max: [0, S.top], r: 0 }] },
    tunnels: { kinds: { tank: { h: 7 }, foot: { h: 4 } }, halls: [], ramps: [], caves: { h: 5.4, halls, mouths: [{ min: [T.from - 5, T.y - 7], max: [-(T.from - 5), T.y + 7] }] } },
    drives: S.avenues.map((y) => ({ path: [[S.end, y], [0, y]], w: 30, z: [0, 0] })),
    valley: { depth: 0, from: 1, to: 2, ends: [-174, 174], fade: 1, river: { half: 6, bank: 6, depth: 2.6, y: [-167, 167] }, lake: { c: 0, rx: 1, ry: 1, bank: 0.5, depth: 0 }, streams: [] },
    grid: {
      roads: [...S.avenues.flatMap((y) => S.cross.slice(1).map((x, i) => [x + h, S.cross[i] - h]).map(([from, to]) => ({ along: 'x', at: y, from, to: y === T.y && to === a - h ? T.from : to, w: S.w }))), { along: 'x', at: T.y, from: T.low, to: a - h, w: S.w, lines: false }, ...S.cross.flatMap((x) => [[S.avenues[2] + h, S.avenues[1] - h], [S.avenues[1] + h, S.avenues[0] - h]].map(([from, to]) => ({ along: 'y', at: x, from, to, w: S.w }))), ...[72, 0].map((y) => ({ along: 'x', at: y, from: a + h, to: -S.bridge, w: S.w, lines: false })), { along: 'x', at: 0, from: -334, to: last - h, w: 10, lines: false }, ...[[5, 62], [-62, -5]].map(([from, to]) => ({ along: 'y', at: -321, from, to, w: 8, lines: false }))],
      plain: S.cross.flatMap((x) => S.avenues.map((y) => [x - h, x + h, y - h, y + h])),
      crossings: S.cross.flatMap((x) => S.avenues.flatMap((y) => [{ x: x - h - 2, y, along: 'x', w: S.w }, ...(x === a ? [] : [{ x: x + h + 2, y, along: 'x', w: S.w }])])).filter((q) => !(q.y === T.y && q.x > T.from - 4) && q.x > S.end + 3),
      rails: [{ at: 0, from: last + 2, to: -S.bridge }, { at: 0, from: -S.bridge, to: 0, z: 0.125 }, ...['west', 'east'].flatMap((side) => Object.entries(p[side]).filter(([, q]) => q.is === 'station').flatMap(([k]) => { const [r, cc] = k.split(' '), [y0, y1] = ROWS[r], [x0, x1] = COLS[cc]; return TRACKS.map((t) => ({ at: (y0 + y1) / 2 + (r === 'bottom' ? -t : t), from: x0 + 1, to: x1 - 1, z: 0.16, mids: [0], side })); }))],
      blocks: [...col.flatMap(([x0, x1], ci) => row.map(([r, [y0, y1]]) => { const k = r + ' ' + 'AB'[ci], inner = (s) => INNER_OF[p[s]?.[k]?.is] ?? 'paved'; return { min: [x0, y0], max: [x1, y1], ring: 4, west: { inner: inner('west') }, east: { inner: inner('east') } }; })), ...[[7, 65], [-65, -7], [79, 137], [-137, -79]].map(([y0, y1]) => ({ min: [S.quay, y0], max: [-14, y1], ring: 30 }))],
    } };
  // ---- what stands in the blocks and along the streets
  const put = (side) => (is, x, y, yaw = 0, o = {}) => {
    const s = side === 'west' ? 1 : -1, at = [near(s * x), near(y)], turn = s > 0 ? yaw : (4 - yaw) % 4;
    if (o.wreck) return d.models.push({ model: is, at, deg: s > 0 ? o.deg : 180 - o.deg, own_spot: true, ...(o.scene && { scene: o.scene }) });
    if (o.car) return d.spawners.push({ preset: is, at, deg: s > 0 ? o.deg ?? 0 : 180 - (o.deg ?? 0), mirror: false, lift: 0.7 });
    d.extra_models.push({ from: 'M01', model: pieceFor(is), at, yaw: turn, z: o.z ?? 0, solid: true, real: true, ...(o.scene && { scene: o.scene }) });
  };
  for (const side of ['west', 'east']) for (const [k, spec] of Object.entries(p[side])) {
    const [r, cc] = k.split(' '); if (!ROWS[r] || !COLS[cc]) throw new Error('no block called "' + k + '". There is: ' + BLOCK_NAMES.join(', ')); if (!LAYOUTS[spec.is]) throw new Error(k + ': no kind of block called "' + spec.is + '". There is: ' + Object.keys(LAYOUTS).join(', '));
    // every kind of block is written with its street in front (south); the bottom row is turned round to face its own
    const place = put(side), [x0, x1] = COLS[cc], [y0, y1] = ROWS[r], round = r === 'bottom';
    LAYOUTS[spec.is]({ x0, x1, y0, y1, face: r === 'top' || round ? 's' : 'both' }, spec, (is, x, y, yaw = 0, o = {}) => place(is, round ? x0 + x1 - x : x, round ? y0 + y1 - y : y, round ? (yaw + 2) % 4 : yaw, { ...(round && o.deg !== undefined && { deg: o.deg + 180 }), ...(o.deg !== undefined && !round && { deg: o.deg }), wreck: o.wreck, car: o.car, z: o.z, ...{ scene: k + ': ' + (spec.says ?? spec.is) } }));
  }
  for (const side of ['west', 'east']) {
    const q = put(side), kerbs = [];
    // lamps stand on the pavements at both sides of every street, never in the road
    for (const [x0, x1] of col) for (const [y0, y1] of Object.values(ROWS)) { const mid = (x0 + x1) / 2; for (const x of [x0 + 10, x1 - 8]) for (const y of [y0 + 1, y1 - 1]) if (Math.abs(y) < 130 && !(Math.abs(y - T.y) < 9 && x > T.from - 2 && x < T.low + 2)) kerbs.push([x, y]); }
    kerbs.forEach(([x, y], i) => q('rl-lamp', x, y, 0)); for (const y of [40, -36, 92, -92, 120, -120]) q('rl-avenuelamp', -29.6, y, 1);
    for (const x of [-94, -130, -166, -202, -238]) q('rl-tramwires', x, 0, 0); q('rl-tram', side === 'west' ? -148 : -76, -2.4, 0); q('rl-tramstop', -124, -9.4, 2);
    for (const x of S.cross.slice(0, 3)) for (const [y, yaw] of [[8, 0], [-8, 2]]) q('rl-signals', x + (y > 0 ? -8 : 8) * (x === a ? 1 : 1), y, yaw);
    for (const [x, y] of [[-46.4, 11], [-101.6, -11], [-118.4, 61], [-173.6, -61], [-46.4, -61], [-101.6, 61]]) { q('rl-trashcan', x, y, 0); } for (const [x, y] of [[-118.2, 24], [-101.8, -36], [-46.2, 36]]) q('rl-hydrant', x, y, 0); for (const y of [22, 50, -24, -50]) q('rl-bench', -28.5, y, 3); q('rl-postbox', -118.3, 10.5, 0); q('rl-phonebox', -46.6, 62, 3);
    // the river side has a rail; the way into the tunnel has walls of concrete blocks and its sign
    for (const y of [18, 36, 54, 88, 106, 124]) for (const s of [-1, 1]) q('rl-quayrail', -14.6, s * y, 1); q('rl-tunnelsign', T.from - 3, T.y, 1); for (const x of [-91.7, -73.7]) for (const s of [-1, 1]) q('rl-quayrail', x, T.y + s * 6.7, 0); for (const y of [-4.6, -1.53, 1.53, 4.6]) q('rl-block', T.low + 2.2, T.y + y, 1);
    q('rl-mainpit', -205, -67.5, 0); q('rl-hazard', -199, -67.5, 1); q('rl-hazard', -211, -67.5, 1); q('rl-roller', -193.5, -67.8, 0);
    q('rl-cityarch', -264.5, 0, 1); q('rl-billboard', -266, 88, 1); q('rl-billboard', -266, -88, 1); q('rl-bus', -70, 75.4, 0); q('rl-shelter', -79.3, 80.6, 0);
    for (const [is, x, y] of [['rl-streettree', -21, 30], ['rl-streettree', -21, 48], ['rl-streettree', -21, -44], ['rl-flowerbed', -21, 39], ['rl-flowerbed', -21, -36], ['rl-streettree', -21, -18], [side === 'west' ? 'rl-foodcart' : 'rl-kiosk', -23, 22]]) q(is, x, y, 0);
    // cars to drive, along the kerbs; the rest are only parked
    for (const [is, x, y, deg] of [['City_Sedan', -88, -5.7, 0], ['City_Pickup', -156, 76.8, 180], ['City_Sedan', -104 - 1, 46, 90], ['City_Sedan', -290, 10, 0], ['City_Truck', -290, -8, 0], ['City_Pickup', -290, 15.5, 0], ['City_Sedan', -220, 5.7, 0], ['City_Sedan', -186.8, -40, 90], ['City_Pickup', -220, -76.8, 0], ['City_Sedan', -259, 40, 90], ['City_Pickup', -24, 100, 90], ['City_Sedan', -24, -100, 90], ['City_Sedan', -43, -40, 90]]) q(is, x === -105 ? -105.2 : x, y, 0, { car: true, deg });
    for (const [is, x, y, yaw] of [['rl-car', -130, -76.6, 0], ['rl-bus', -230, 66.9 + 0.6, 0], ['rl-car', -205, 76.6, 0], ['rl-van', -187, 100, 1], ['rl-car', -249.2, -100, 1], ['rl-car', -114.8, 110, 1], ['rl-van', -62, 5.7, 0], ['rl-car', -177.2, 36, 1], ['rl-ambulance', -114.8, -40, 1]]) q(is, x, y, yaw);
    for (const [m, x, y, deg] of side === 'west' ? [['VDX_NOD_BUGGY', -33, 24, 70], ['VDX_GDI_APC', -140, -69, 20]] : [['VDX_NOD_LTANK', -140, -69, 200], ['VDX_GDI_HUMVEE', -33, 24, 250]]) q(m, x, y, 0, { wreck: true, deg, scene: 'burnt out in the street' });
  }
  if (p.light) { const seen = {}; d.extra_models = d.extra_models.filter((m) => !LESS.test(m.model) || (seen[m.model + Math.sign(m.at[0])] = (seen[m.model + Math.sign(m.at[0])] ?? 0) + 1) % 2); }
  d.extra_models.push(...[72, 0].map((y) => ({ from: 'M01', model: 'lake-bridge', at: [0, y], yaw: 0, z: 0, anchor: [0, 0, 0], solid: true })));
  // harvesters come from these (small-base.mjs); guns to man on the quays; crates; weapons
  d.spawners.push({ preset: 'Own_GDI_Harvester', at: [-330, -44], deg: 180, mirror: false, lift: 0.8 }, { preset: 'Own_Nod_Harvester', at: [330, -44], deg: 0, mirror: false, lift: 0.8 }, { preset: 'CnC_Spawner_Crate', at: [0, 0], mirror: false }, { preset: 'CnC_Spawner_Cannon_Emplacement', at: [-22, 14] }, { preset: 'CnC_Spawner_Rocket_Emplacement', at: [-22, 58] }, { preset: 'CnC_Spawner_Rocket_Emplacement', at: [-22, -58] });
  d.pickups = [[-74, 27], [-74, -27], [-146, 27], [-146, -27], [-24, 36], [-24, -30], [-60, -72], [-110, 72], [-218, 27], [-218, -27], [-146, 100], [-146, -100]];
  // one tower in each half has its name in lights
  for (const s of [-1, 1]) { const m = d.extra_models.find((q) => q.model === 'rl-tower34' && q.at[0] * s > 0); if (m) m.model = 'rl-hoteltower'; }
  return powerUps(d);
}
