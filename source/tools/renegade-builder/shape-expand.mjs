// shape-expand.mjs (8 Dec 2026): two short forms, so the model says what it means and code does the fiddly geometry.
//   {"room":true,"x":..,"y":..,"z":[floor,top],"doors":["-x"],"look":..}   walls with doorways and a roof
//        add "stand":true when players stand on its roof (then it needs a ramp, and gets rails)
//   {"x":..,"y":..,"z":..,"rails":true}   a raised block with a low wall round its top, left open where a ramp arrives
import { repair, hanging } from './shape-repair.mjs';
import { LIMITS, LOOKS } from './shape-check.mjs';
const T = 0.4, DOOR = 2, HIGH = 2.4, RAIL = 1, SIDES = ['-x', '+x', '-y', '+y'];

const range = (v) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] < v[1];
const round = (v) => +v.toFixed(3);

// the strip of one side of a rectangle, T thick; along = the axis it runs along
function side(p, s) {
  const a = s[1] === 'x' ? 0 : 1, [lo, hi] = a ? p.y : p.x;
  const across = s[0] === '-' ? [lo, round(lo + T)] : [round(hi - T), hi];
  // x walls run the full width, y walls sit between them
  const along = a ? [round(p.x[0] + T), round(p.x[1] - T)] : p.y;
  return { along: a ? 0 : 1, edge: s[0] === '-' ? lo : hi, run: along, across };
}
const strip = (w, from, to, z, look) => (w.along ? { x: w.across, y: [from, to], z, look } : { x: [from, to], y: w.across, z, look });

// the runs left of a side after taking out the gaps
function without([lo, hi], gaps) {
  let at = lo;
  const out = [];
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) {
    if (a - at > 0.05) out.push([at, round(Math.min(a, hi))]);
    at = Math.max(at, b);
  }
  if (hi - at > 0.05) out.push([round(at), hi]);
  return out;
}

// where ramps arrive at height h along one side of a block
function arrivals(parts, block, w, s) {
  const axis = w.along ? 'x' : 'y', other = w.along ? 'y' : 'x';
  return parts.filter((r) => r.up && range(r.x) && range(r.y) && range(r.z) && r.up === (s[0] === '-' ? '+' : '-') + axis
    && Math.abs(r.z[1] - block.z[1]) <= 0.35 && Math.abs((s[0] === '-' ? r[axis][1] : r[axis][0]) - w.edge) <= 0.5).map((r) => r[other]);
}

function rails(parts, block) {
  return SIDES.flatMap((s) => {
    const w = side(block, s);
    return without(w.run, arrivals(parts, block, w, s)).map(([a, b]) => strip(w, a, b, [block.z[1], round(block.z[1] + RAIL)], 'metal'));
  });
}

function room(parts, p) {
  const look = p.look, [floor, top] = p.z, doors = Array.isArray(p.doors) && p.doors.length ? p.doors : ['-x'], out = [];
  for (const s of SIDES) {
    const w = side(p, s);
    if (!doors.includes(s)) { out.push(strip(w, w.run[0], w.run[1], p.z, look)); continue; }
    const mid = (w.run[0] + w.run[1]) / 2, gap = [round(mid - DOOR / 2), round(mid + DOOR / 2)];
    for (const [a, b] of without(w.run, [gap])) out.push(strip(w, a, b, p.z, look));
    if (top - floor > HIGH + 0.1) out.push(strip(w, gap[0], gap[1], [round(floor + HIGH), top], look));
  }
  const lid = { x: p.x, y: p.y, z: [top, round(top + 0.3)], look, ...(p.stand ? { floor: true } : { roof: true }) };
  out.push(lid);
  return p.stand ? [...out, ...rails(parts, lid)] : out;
}

// small slips the model repeats however it is told: put right here instead of refused
export function tidy(recipe) {
  const vehicles = !!recipe.vehicles;
  // a size where a range belongs: "x":6 is 6 m long in the middle, "z":3 is from the ground up 3
  const spread = (p) => (p && [p.x, p.y, p.z].some(Number.isFinite) ? { ...p, ...Object.fromEntries(['x', 'y', 'z'].filter((k) => Number.isFinite(p[k]) && p[k] > 0).map((k) => [k, k === 'z' ? [0, p[k]] : [-p[k] / 2, p[k] / 2]])) } : p);
  // a look we do not have ("stone") is not worth refusing a design over: use brick (the local AI's own fix, reviewed 8 Dec)
  let parts = recipe.parts.map(spread).map((p) => (p && Array.isArray(p.z) && p.z.every(Number.isFinite) ? { ...p, z: [Math.max(0, p.z[0]), Math.min(12, Math.max(p.z[1], p.z[0] + 0.2, 0.2))] } : p)).map((p) => (p && !LOOKS[p.look] ? { ...p, look: 'brick' } : p));
  // stacked higher than a structure may be: a room needs 2.4 m and its roof and rail above that, a railed floor needs its rail
  parts = parts.filter((p) => !(p?.room && p.z?.[0] > 8.3) && !(p?.z?.[0] >= 11.8))
    .map((p) => (p && (p.room || p.rails) && Array.isArray(p.z) ? { ...p, z: [p.z[0], Math.min(p.z[1], p.room ? 10.7 : 11)] } : p));
  const sound = (p) => p && range(p.x) && range(p.y) && range(p.z);
  // a floor slab too high to step onto is made low, and whatever stood on it comes down with it
  const high = parts.filter((p) => sound(p) && !p.up && !p.room && p.z[0] <= 0.01 && p.z[1] > 0.3 && p.z[1] <= 0.8 && (p.x[1] - p.x[0]) * (p.y[1] - p.y[0]) >= 6).map((p) => p.z[1]);
  parts = parts.map((p) => {
    if (!sound(p) || p.up) return p;
    if (p.z[0] <= 0.01 && high.includes(p.z[1]) && !p.room) return { ...p, z: [0, 0.25] };
    return high.includes(p.z[0]) ? { ...p, z: [0.25, p.z[1]] } : p;
  });
  // a ramp too short or too narrow is stretched: its top end stays where it was
  parts = parts.map((p) => {
    if (!sound(p) || !p.up) return p;
    const a = p.up[1] === 'x' ? 'x' : 'y', other = a === 'x' ? 'y' : 'x';
    const need = Math.ceil((p.z[1] - p.z[0]) / (vehicles ? 0.31 : 0.45) * 2) / 2, wide = vehicles ? 6 : 1.5, out = { ...p };
    if (out[a][1] - out[a][0] < need) out[a] = p.up[0] === '+' ? [round(p[a][1] - need), p[a][1]] : [p[a][0], round(p[a][0] + need)];
    if (out[other][1] - out[other][0] < wide) { const mid = (out[other][0] + out[other][1]) / 2; out[other] = [round(mid - wide / 2), round(mid + wide / 2)]; }
    return out;
  });
  // drawn off to one side: moved to the middle
  const good = parts.filter(sound);
  const shift = ['x', 'y'].map((k) => (good.length ? -Math.round(Math.min(...good.map((p) => p[k][0])) + Math.max(...good.map((p) => p[k][1]))) / 2 : 0));
  parts = parts.map((p) => (sound(p) ? { ...p, x: p.x.map((v) => round(v + shift[0])), y: p.y.map((v) => round(v + shift[1])) } : p));
  // a ramp stretched past the edge of the allowed area is left out: repair() finds another way up
  parts = parts.filter((p) => !(sound(p) && p.up && [...p.x.map((v) => Math.abs(v) - LIMITS.x), ...p.y.map((v) => Math.abs(v) - LIMITS.y)].some((v) => v > 0)));
  const props = Array.isArray(recipe.props) ? recipe.props.map((q) => (Array.isArray(q) ? [q[0], round(q[1] + shift[0]), round(q[2] + shift[1]), ...q.slice(3)] : q)) : recipe.props;
  return { ...recipe, parts, ...(props ? { props } : {}) };
}

// a part with nothing under it (a bridge deck, a lintel drawn short) is stood on corner posts instead of refused
export function posts(parts) {
  const sound = parts.filter((p) => p && range(p.x) && range(p.y) && range(p.z));
  const touch = (a, b) => ['x', 'y', 'z'].every((k) => a[k][0] <= b[k][1] + 0.05 && b[k][0] <= a[k][1] + 0.05);
  const held = new Set(sound.filter((p) => p.z[0] <= 0.01));
  const spread = () => { for (let grew = true; grew;) { grew = false; for (const p of sound) if (!held.has(p) && [...held].some((q) => touch(p, q))) { held.add(p); grew = true; } } };
  const added = [];
  spread();
  for (const p of [...sound].sort((a, b) => a.z[0] - b.z[0])) {
    if (held.has(p)) continue;
    const w = (k) => [[p[k][0], round(Math.min(p[k][1], p[k][0] + T))], [round(Math.max(p[k][0], p[k][1] - T)), p[k][1]]];
    for (const x of w('x')) for (const y of w('y')) added.push({ x, y, z: [0, p.z[0]], look: p.look });
    held.add(p);
    spread();
  }
  return added;
}

export function expand(written) {
  if (!Array.isArray(written?.parts)) return written;
  const recipe = tidy(written), parts = recipe.parts;
  const sound = (p) => p && range(p.x) && range(p.y) && range(p.z);
  const build = (parts) => parts.flatMap((p) => {
    if (!sound(p)) return [p];
    if (p.room) return room(parts, p);
    // no fence round a floor that is on the ground: it only shuts the doorways
    if (p.rails) { const { rails: _, ...block } = p; return [{ ...block, floor: true }, ...(block.z[1] > 0.8 ? rails(parts, block) : [])]; }
    return [p];
  });
  // a ramp into mid air is left out before rails are drawn, so no rail is left open over a drop
  let kept = parts, made = build(kept);
  for (let dead; made.every(sound) && (dead = hanging(made)).length;) {
    const gone = new Set(dead.map((r) => JSON.stringify([r.x, r.y, r.z, r.up])));
    const left = kept.filter((p) => !p.up || !gone.has(JSON.stringify([p.x, p.y, p.z, p.up])));
    if (left.length === kept.length) break;
    kept = left;
    made = build(kept);
  }
  made.push(...posts(made));
  // the same block written twice flickers in game
  const seen = new Set();
  const once = { ...recipe, parts: made.filter((p) => { const k = JSON.stringify([p?.x, p?.y, p?.z, p?.up]); if (seen.has(k)) return false; seen.add(k); return true; }) };
  return once.parts.every((p) => p && range(p.x) && range(p.y) && range(p.z)) ? repair(once) : once;
}
