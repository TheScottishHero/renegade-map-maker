// shape-repair.mjs (8 Dec 2026, the owner confirmed): a place nobody can walk to is put right here instead of refused.
// A sealed space gets a doorway; a raised floor gets a ramp. A change is kept only if it opens more of the design
// and breaks no other rule. If the design cannot be opened completely it goes back as written, to be refused.
import { walk, cutOff, problems, topAt } from './shape-check.mjs';

const CLIMB = 0.3, HIGH = 2.4, DOOR = 2, MOST = 8;
const round = (v) => +v.toFixed(3);
const walkable = (s) => !s.got && !s.roof && (s.z <= CLIMB || s.floor);
const stranded = (recipe) => walk(recipe).spots.filter(walkable).length;
const AXES = ['x', 'y', 'z'];
const overlaps = (a, b) => AXES.every((k) => a[k][0] < b[k][1] - 0.05 && b[k][0] < a[k][1] - 0.05);

// every part with the box taken out of it; ramps are left alone
function carve(parts, box) {
  return parts.flatMap((p) => {
    if (p.up || !overlaps(p, box)) return [p];
    const out = [], left = { x: p.x, y: p.y, z: p.z };
    for (const k of AXES) {
      if (box[k][0] - left[k][0] > 0.05) out.push({ ...p, ...left, [k]: [left[k][0], round(box[k][0])] });
      if (left[k][1] - box[k][1] > 0.05) out.push({ ...p, ...left, [k]: [round(box[k][1]), left[k][1]] });
      left[k] = [Math.max(left[k][0], box[k][0]), Math.min(left[k][1], box[k][1])];
    }
    return out;
  });
}

// the cut-off space the refused spot belongs to
function region(recipe, start) {
  const { at } = walk(recipe), first = at(start.i, start.j).find((s) => Math.abs(s.z - start.z) < 0.01);
  const seen = new Set([first]), queue = [first];
  for (let k = 0; k < queue.length; k++) {
    const s = queue[k];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of at(s.i + di, s.j + dj)) {
      if (!seen.has(o) && walkable(o) && Math.abs(o.z - s.z) <= CLIMB) { seen.add(o); queue.push(o); }
    }
  }
  return queue;
}

// a doorway through whatever closes one side of the space, tried every metre along that side
function doorways(recipe, cells) {
  const out = [];
  for (const [axis, dir] of [['x', -1], ['x', 1], ['y', -1], ['y', 1]]) {
    const other = axis === 'x' ? 'y' : 'x', edge = (dir > 0 ? Math.max : Math.min)(...cells.map((c) => c[axis]));
    const row = cells.filter((c) => Math.abs(c[axis] - edge) < 0.01).sort((a, b) => a[other] - b[other]);
    for (let i = 0; i < row.length; i += 2) for (const deep of [1, 1.8]) {
      const c = row[i], span = [round(c[axis] + dir * 0.25), round(c[axis] + dir * (0.25 + deep))].sort((a, b) => a - b);
      const box = { [axis]: span, [other]: [round(c[other] - DOOR / 2), round(c[other] + DOOR / 2)], z: [round(c.z + 0.01), round(c.z + HIGH)] };
      out.push({ parts: carve(recipe.parts, box), what: 'a doorway at x ' + Math.round(c.x) + ', y ' + Math.round(c.y) });
    }
  }
  return out;
}

// a ramp ending against one side of the floor, with the rail there opened
function ramps(recipe, spot, cells) {
  const h = spot.z;
  if (h <= CLIMB) return [];
  const floor = recipe.parts.find((p) => !p.up && Math.abs(p.z[1] - h) < 0.01 && spot.x > p.x[0] && spot.x < p.x[1] && spot.y > p.y[0] && spot.y < p.y[1]);
  if (!floor) return [];
  const slope = recipe.vehicles ? 0.31 : 0.45, wide = recipe.vehicles ? 6 : 1.5;
  const lower = [0, ...new Set(walk(recipe).spots.filter((s) => s.got && s.z > 1 && s.z < h - 0.5).map((s) => +s.z.toFixed(2)))];
  const look = cells.length ? floor.look : 'concrete', out = [];
  for (const axis of ['x', 'y']) for (const dir of [-1, 1]) {
    const other = axis === 'x' ? 'y' : 'x', edge = dir < 0 ? floor[axis][0] : floor[axis][1];
    for (let from = floor[other][0]; from + wide <= floor[other][1] + 0.01; from = round(from + 1)) for (const base of lower) {
      const long = Math.ceil((h - base) / slope * 2) / 2, across = [round(from), round(from + wide)];
      const run = dir < 0 ? [round(edge - long), edge] : [edge, round(edge + long)];
      const ramp = { [axis]: run, [other]: across, z: [base, h], up: (dir < 0 ? '+' : '-') + axis, look };
      // never driven through something already standing there
      if (recipe.parts.some((p) => overlaps(p, { x: ramp.x, y: ramp.y, z: [base + CLIMB, h] }))) continue;
      const gap = { [axis]: dir < 0 ? [edge - 0.1, edge + 0.8] : [edge - 0.8, edge + 0.1], [other]: across, z: [h + 0.01, h + HIGH] };
      out.push({ parts: [...carve(recipe.parts, gap), ramp], what: 'a ramp to the floor at ' + +h.toFixed(1) + ' m' });
    }
    // no room to come straight at it: a ramp running along that side, with the rail opened at its top end
    const beside = dir < 0 ? [round(edge - wide), edge] : [edge, round(edge + wide)];
    for (const base of lower) for (const climb of [-1, 1]) {
      const long = Math.ceil((h - base) / slope * 2) / 2, top = climb > 0 ? floor[other][1] : floor[other][0];
      const run = climb > 0 ? [round(top - long), top] : [top, round(top + long)];
      const ramp = { [axis]: beside, [other]: run, z: [base, h], up: (climb > 0 ? '+' : '-') + other, look };
      if (recipe.parts.some((p) => overlaps(p, { x: ramp.x, y: ramp.y, z: [base + CLIMB, h] }))) continue;
      const gap = { [axis]: dir < 0 ? [edge - 0.1, edge + 0.8] : [edge - 0.8, edge + 0.1], [other]: climb > 0 ? [top - wide, top] : [top, top + wide], z: [h + 0.01, h + HIGH] };
      out.push({ parts: [...carve(recipe.parts, gap), ramp], what: 'a ramp along the side to the floor at ' + +h.toFixed(1) + ' m' });
    }
  }
  return out;
}

// ramps that start or end in mid air: each end needs the ground, or a floor or ramp at that height just beyond it
export function hanging(parts) {
  const rests = (r, high) => {
    const axis = r.up[1], other = axis === 'x' ? 'y' : 'x', end = (r.up[0] === '+') === high ? 1 : 0, h = r.z[high ? 1 : 0];
    if (!high && h <= CLIMB + 0.05) return true;
    return [0.25, 0.6].some((far) => {
      const at = { [axis]: r[axis][end] + (end ? far : -far), [other]: (r[other][0] + r[other][1]) / 2 };
      return parts.some((p) => p !== r && at.x > p.x[0] && at.x < p.x[1] && at.y > p.y[0] && at.y < p.y[1] && Math.abs(topAt(p, at.x, at.y) - h) <= 0.36);
    });
  };
  return parts.filter((p) => p.up && !(rests(p, false) && rests(p, true)));
}

// what the other rules already say about a design, without the walking rule
const others = (recipe) => problems(recipe).filter((w) => !w.startsWith('nobody can walk')).length;

export function repair(recipe) {
  if (!cutOff(recipe)) return recipe;
  let now = recipe, count = stranded(recipe);
  const allowed = others(recipe), made = [];
  for (let round_ = 0; round_ < MOST; round_++) {
    const spot = cutOff(now);
    if (!spot) return { ...now, repaired: made };
    const cells = region(now, spot);
    let best = null;
    const dead = hanging(now.parts).length;
    for (const c of [...doorways(now, cells), ...ramps(now, spot, cells)]) {
      if (hanging(c.parts).length > dead) continue;
      const next = { ...now, parts: c.parts }, left = stranded(next);
      if (left <= count - 4 && (!best || left < best.left) && others(next) <= allowed) best = { next, left, what: c.what };
    }
    if (!best) return recipe;
    now = best.next;
    count = best.left;
    made.push(best.what);
  }
  return cutOff(now) ? recipe : { ...now, repaired: made };
}
