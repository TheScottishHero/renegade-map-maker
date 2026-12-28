// shape-check.mjs (8 Dec 2026, the owner: let Qwen build new things from ideas). A new structure is DATA, never code:
// a list of blocks and ramps. This file turns it into faces and refuses what the map rules forbid.
//   part: {"x":[a,b], "y":[a,b], "z":[bottom,top], "look":"concrete"}          a block
//         {..., "up":"+x"|"-x"|"+y"|"-y"}                                      a ramp: its top climbs from z[0] to z[1] that way
//         {..., "roof":true}                                                   a roof nobody needs to stand on
import { solid } from './underground.mjs';

export const LOOKS = {
  concrete: ['atr_wall.tga', 'cht_cplateflr.tga'],
  metal: ['l01-metal-dark.tga', 'cht_cplateflr.tga'],
  brick: ['l01-brick.tga', 'l05_gravel.tga'],
  steel: ['cht_steel_1.tga', 'lv8_flr3.tga'],
};
export const PROPS = ['dsp_sandbags', 'dsp_srcrate', 'dsp_metdrum01', 'dsp_metdrum03', 'dsp_woodpallet', 'dsp_concretwal', 'dsp_container', 'dsp_cone', 'dsp_firelog', 'dsp_big_pipes',
  'dsp_ltibquad', 'dsp_mtibtriple', 'dsp_blu_tib', 'dsp_tibtree2', 'dsp_rock3', 'dsp_rock4'];
export const LIMITS = { x: 30, y: 20, z: 12, parts: 150, props: 30 };
const STEP = 0.5, CLIMB = 0.3, BODY = 2;

export function topAt(part, x, y) {
  const [lo, hi] = part.z;
  if (!part.up) return hi;
  const a = part.up[1] === 'x' ? 0 : 1, [from, to] = a ? part.y : part.x;
  const t = ((a ? y : x) - from) / (to - from);
  return lo + (hi - lo) * (part.up[0] === '+' ? t : 1 - t);
}

export function draw(recipe, face) {
  for (const p of recipe.parts) {
    const [side, top] = LOOKS[p.look];
    solid(face, p.x[0], p.x[1], p.y[0], p.y[1], p.up ? p.z[0] - 0.05 : p.z[0], p.up ? (x, y) => topAt(p, x, y) : p.z[1], side, top);
  }
}

// is the written recipe well formed? Everything after this assumes it is
function shapeOf(r) {
  const out = [], range = (v, limit) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] < v[1] && v[0] >= -limit && v[1] <= limit;
  if (!r || typeof r.title !== 'string' || !r.title.trim()) out.push('give a "title"');
  if (!Array.isArray(r?.parts) || !r.parts.length || r.parts.length > LIMITS.parts) return [...out, '"parts" must be 1 to ' + LIMITS.parts + ' blocks'];
  r.parts.forEach((p, i) => {
    const n = 'part ' + (i + 1) + ': ';
    if (!range(p?.x, LIMITS.x)) out.push(n + '"x" is [low,high] within ' + LIMITS.x + ', it has ' + JSON.stringify(p?.x));
    if (!range(p?.y, LIMITS.y)) out.push(n + '"y" is [low,high] within ' + LIMITS.y + ', it has ' + JSON.stringify(p?.y));
    if (!range(p?.z, LIMITS.z) || p.z[0] < 0 || p.z[1] < 0.2) out.push(n + '"z" is [bottom,top] from 0 to ' + LIMITS.z + ', top at least 0.2, it has ' + JSON.stringify(p?.z));
    if (!LOOKS[p?.look]) out.push(n + '"look" is one of ' + Object.keys(LOOKS).join(', '));
    if (p?.up !== undefined && !['+x', '-x', '+y', '-y'].includes(p.up)) out.push(n + '"up" is +x, -x, +y or -y');
  });
  const props = r.props ?? [];
  if (!Array.isArray(props) || props.length > LIMITS.props) return [...out, '"props" is a list of at most ' + LIMITS.props];
  for (const q of props) if (!Array.isArray(q) || !PROPS.includes(q[0]) || !Number.isFinite(q[1]) || !Number.isFinite(q[2])) out.push('a prop is [model, x, y]; models: ' + PROPS.join(', '));
  return [...new Set(out)];
}

const touches = (a, b) => ['x', 'y', 'z'].every((k) => a[k][0] <= b[k][1] + 0.05 && b[k][0] <= a[k][1] + 0.05);

function floating(parts) {
  const held = new Set(parts.map((p, i) => (p.z[0] <= 0.01 ? i : -1)).filter((i) => i >= 0));
  for (let grew = true; grew;) {
    grew = false;
    parts.forEach((p, i) => { if (!held.has(i) && [...held].some((j) => touches(p, parts[j]))) { held.add(i); grew = true; } });
  }
  return parts.map((_, i) => i + 1).filter((n) => !held.has(n - 1));
}

// where a player can stand and get to, walking in from outside without jumping
export function walk(recipe) {
  const parts = recipe.parts, edge = (k, f) => f(...parts.map((p) => p[k][f === Math.min ? 0 : 1]));
  const x0 = edge('x', Math.min) - 2, y0 = edge('y', Math.min) - 2;
  const nx = Math.ceil((edge('x', Math.max) + 2 - x0) / STEP), ny = Math.ceil((edge('y', Math.max) + 2 - y0) / STEP);
  const spots = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = x0 + (i + 0.5) * STEP, y = y0 + (j + 0.5) * STEP;
    const here = parts.filter((p) => x > p.x[0] && x < p.x[1] && y > p.y[0] && y < p.y[1]).map((p) => ({ lo: p.z[0], hi: topAt(p, x, y), roof: p.roof, floor: p.floor }));
    const floors = [{ hi: 0 }, ...here].filter((s) => !here.some((o) => o.lo < s.hi + BODY && o.hi > s.hi + 0.05));
    spots[i * ny + j] = floors.map((s) => ({ z: s.hi, roof: !!s.roof, floor: !!s.floor, got: false, i, j, x, y }));
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= nx || j >= ny ? [] : spots[i * ny + j]);
  const queue = spots.flat().filter((s) => s.z === 0 && (s.i === 0 || s.j === 0 || s.i === nx - 1 || s.j === ny - 1));
  for (const s of queue) s.got = true;
  for (let k = 0; k < queue.length; k++) {
    const s = queue[k];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of at(s.i + di, s.j + dj)) if (!o.got && Math.abs(o.z - s.z) <= CLIMB) { o.got = true; queue.push(o); }
  }
  return { spots: spots.flat(), at };
}

// a place at least 2 x 2 m that should be walkable and is not: the ground (a sealed room), or a block meant as a floor
// (rails or stand). The plain top of a wall or pillar is not a floor.
export function cutOff(recipe) {
  const { spots, at } = walk(recipe), size = 4;
  for (const s of spots) {
    if (s.got || s.roof || (s.z > 0.3 && !s.floor)) continue;
    let all = true;
    for (let a = 0; a < size && all; a++) for (let b = 0; b < size && all; b++) all = at(s.i + a, s.j + b).some((o) => !o.got && !o.roof && Math.abs(o.z - s.z) <= CLIMB * (a + b + 1));
    if (all) return s;
  }
  return null;
}

export function problems(recipe) {
  const bad = shapeOf(recipe);
  if (bad.length) return bad;
  const out = [], parts = recipe.parts;
  const air = floating(parts);
  if (air.length) out.push('part ' + air.join(', ') + ' floats: it must start at z 0 or touch something that stands');
  parts.forEach((p, i) => {
    if (!p.up) return;
    const run = p.up[1] === 'x' ? p.x[1] - p.x[0] : p.y[1] - p.y[0], wide = p.up[1] === 'x' ? p.y[1] - p.y[0] : p.x[1] - p.x[0];
    const limit = recipe.vehicles ? 0.31 : 0.45, rise = p.z[1] - p.z[0];
    if (rise / run > limit) out.push('part ' + (i + 1) + ' ramp is too steep: make it at least ' + Math.ceil(rise / limit) + ' m long for a ' + rise + ' m climb');
    if (wide < (recipe.vehicles ? 6 : 1.5)) out.push('part ' + (i + 1) + ' ramp is too narrow: ' + (recipe.vehicles ? '6 m for vehicles' : '1.5 m'));
  });
  if (Math.max(...parts.map((p) => p.z[1])) < 2) out.push('it is too low to be a structure: something should be 2 m or higher');
  const lost = cutOff(recipe);
  if (lost) out.push('nobody can walk to the floor at height ' + +lost.z.toFixed(1) + ' near x ' + Math.round(lost.x) + ', y ' + Math.round(lost.y) + ': add a ramp up or a doorway in (players cannot jump), or mark a roof "roof":true');
  return out;
}

// a prop stands on the highest floor a player can reach at its spot, so it can never float
export function placeProps(recipe) {
  const { spots } = walk(recipe);
  return (recipe.props ?? []).map(([model, x, y, turn = 0]) => {
    const near = spots.filter((s) => s.got && Math.abs(s.x - x) <= STEP / 2 && Math.abs(s.y - y) <= STEP / 2).map((s) => s.z);
    return [model, x, y, turn, near.length ? +Math.max(...near).toFixed(2) : 0];
  });
}

// the highest place a player can walk to: an idea that says climb or walk on top must have one
export const highest = (recipe) => Math.max(0, ...walk(recipe).spots.filter((s) => s.got).map((s) => s.z));

export const reach = (recipe) => [0, 1].map((a) => Math.max(...recipe.parts.flatMap((p) => (a ? p.y : p.x).map(Math.abs))));
