// tank-gates.mjs (29 Dec 2026, the owner: "need a big one for tanks so has it fit the mammoth tank size"): where the big ring gates stand. How they move a tank: ../renegade-builder/tank-gate.mjs.
// Each half of the map gets one pair: a gate outside a way into the base and one far off. The two stand parallel, and both sides of a gate work.
// A gate needs: level ground under it, 26 m of free level ground on both sides (there a tank comes out), a way for a Mammoth to both sides, and no harvester road.
// No map has a strip like that left over: cliffs, big places and tunnels take all of it. So a gate brings its own ground: a bay is cut into the cliff beside a road, the way a
// base or a big place gets its plot (terrain.network.outline.needs), and it is laid level (network.level).
import { heightAt } from '../renegade-builder/terrain-field.mjs';
import { openness } from '../renegade-builder/outline.mjs';
import { putReal, realSize } from '../renegade-builder/real-pieces.mjs';
import { LIMITS, solids } from '../renegade-builder/move-check.mjs';
import { SOUNDS } from '../renegade-builder/sounds.mjs';
import { GATE, MAMMOTH, RULE as MOVE, gateOf, tankDoors } from '../renegade-builder/tank-gate.mjs';
import { PLANT } from './repair.mjs';
import { twin, under } from './realism.mjs';
import { reaches } from './field-dress.mjs';
import { ground, inBase, placeOf, placesOf } from './teleporters.mjs';

export const RULE = { apart: 120, tilt: 0.4, strip: 1.3, road: 9, gap: 30, long: 28.3, wide: 9, round: 19, edge: 22, gates: [[-120, -83], [-235, 118]], fromBase: 12, near: 85 };
const HUM = 'comm_roommix.wav', WHY = 'the hum of a tank gate', no = (design, why) => ({ design, report: { made: 0, why } }), G = 2, dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // where the front of yaw 0, 1, 2, 3 looks

// how far a Mammoth gets over the ground, round everything solid: from the road outside each front gate, or (around, known) only on the ground near one spot, from where it could get before
export function drives(d, around = null, known = null) {
  const { x: W, y: H } = d.extent, nx = Math.floor(2 * W / G), ny = Math.floor(2 * H / G), X = (i) => -W + (i + 0.5) * G, Y = (j) => -H + (j + 0.5) * G, half = MAMMOTH.wide / 2, block = new Uint8Array(nx * ny), N = d.terrain.network, put = (b, g) => { for (let i = Math.max(0, Math.floor((b[0] - g + W) / G)); i <= Math.min(nx - 1, Math.floor((b[1] + g + W) / G)); i++) for (let j = Math.max(0, Math.floor((b[2] - g + H) / G)); j <= Math.min(ny - 1, Math.floor((b[3] + g + H) / G)); j++) if (X(i) > b[0] - g && X(i) < b[1] + g && Y(j) > b[2] - g && Y(j) < b[3] + g) block[j * nx + i] = 1; };
  for (const q of solids(d)) put([q.min[0], q.max[0], q.min[1], q.max[1]], half); for (const f of d.terrain.flat ?? []) if (!/tib|spawn|Airstrip/.test(f.key)) put([f.min[0], f.max[0], f.min[1], f.max[1]], half);
  const z = new Float32Array(nx * ny).fill(NaN), h = (n) => (Number.isNaN(z[n]) ? (z[n] = heightAt(d, X(n % nx), Y(Math.floor(n / nx)))) : z[n]), seen = new Uint8Array(nx * ny), todo = [], cell = (x, y) => Math.floor((y + H) / G) * nx + Math.floor((x + W) / G), R = 46, in1 = (i, j) => !around || Math.max(Math.abs(X(i) - around[0]), Math.abs(Y(j) - around[1])) < R;
  if (around) { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (in1(i, j) && Math.max(Math.abs(X(i) - around[0]), Math.abs(Y(j) - around[1])) > R - 6 && known(X(i), Y(j)) && !block[j * nx + i]) { seen[j * nx + i] = 1; todo.push(j * nx + i); } }
  else for (const s of [-1, 1]) { let best = -1, m = 1e9; for (let n = 0; n < nx * ny; n++) { if (block[n]) continue; const q = Math.hypot(X(n % nx) - s * 132, Y(Math.floor(n / nx)) + 83); if (q < m) { m = q; best = n; } } if (best >= 0 && !seen[best]) { seen[best] = 1; todo.push(best); } }
  for (let q = 0; q < todo.length; q++) { const n = todo[q], i = n % nx, j = (n - i) / nx; for (const [a, b] of dirs) { const u = i + a, v = j + b; if (u < 3 || v < 3 || u > nx - 4 || v > ny - 4 || !in1(u, v)) continue; const m = v * nx + u; if (seen[m] || block[m] || Math.abs(h(m) - h(n)) > G * LIMITS.driveUp || openness(N.outline, X(u), Y(v)) < 2) continue; seen[m] = 1; todo.push(m); } }
  return (x, y) => !!seen[cell(x, y)];
}
const rect = (x, y, yaw, f0, f1, s0, s1) => { const [fx, fy] = dirs[yaw], p = [[f0, s0], [f1, s1]].map(([f, s]) => [x + fx * f - fy * s, y + fy * f + fx * s]); return [Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][1], p[1][1])]; };
const point = (x, y, yaw, f, s = 0) => { const [fx, fy] = dirs[yaw]; return [x + fx * f - fy * s, y + fy * f + fx * s]; };
// the ground of a gate: the strip through it, and on one side room for a tank to drive round the ring when one end of the strip is in the cliff. Written for the west and the east
export function withBays(design, spots) {
  const d = structuredClone(design), N = d.terrain.network, halves = [N, ...(N.east ? [N.east] : [])];
  for (const { x, y, yaw, round = 0, plot } of spots) {
    // a harvester gate has a Tiberium field behind it (harvester-gates.mjs): the same ground, one plot more
    if (plot) { const need = { min: [plot[0], plot[2]], max: [plot[1], plot[3]], r: 3, gate: true }; for (const o of new Set(halves.flatMap((h) => [h.outline, h.outline?.east]).filter(Boolean))) o.needs = [...(o.needs ?? []), need]; for (const h of halves) { h.level = [...(h.level ?? []), { min: need.min, max: need.max }]; h.clear = [...(h.clear ?? []), { path: [[plot[0] + 9, (plot[2] + plot[3]) / 2], [plot[1] - 9, (plot[2] + plot[3]) / 2]], w: 18, gate: true }]; } }
    const b = rect(x, y, yaw, -RULE.long, RULE.long, round < 0 ? -RULE.round : -RULE.wide, round > 0 ? RULE.round : RULE.wide), w = [-Math.max(Math.abs(b[0]), Math.abs(b[1])), -Math.min(Math.abs(b[0]), Math.abs(b[1]))], need = { min: [w[0], b[2]], max: [w[1], b[3]], r: 3, gate: true };
    const outlines = new Set(halves.flatMap((h) => [h.outline, h.outline?.east]).filter(Boolean)); for (const o of outlines) o.needs = [...(o.needs ?? []), need];
    const ends = [point(-Math.abs(x), y, yaw, -RULE.long + 4), point(-Math.abs(x), y, yaw, RULE.long - 4)]; for (const h of halves) h.clear = [...(h.clear ?? []), { path: ends, w: 16, gate: true }]; for (const h of halves) h.level = [...(h.level ?? []), { min: need.min, max: need.max }];
  }
  return d;
}
// may a gate stand here, with its strip along this yaw? The answer is '' or what is in the way. Cliffs are not in the way: see withBays
export function judge(d, inside = false) {   // inside: a person asked for it, so it may stand in a base
  const g = ground(d), N = d.terrain.network, { lo, hi } = realSize(GATE.model), W = d.extent.x, H = d.extent.y;
  const hits = (b, m) => g.things.some((q) => q[0] < b[1] + m && q[1] > b[0] - m && q[2] < b[3] + m && q[3] > b[2] - m);
  const pads = (d.terrain.flat ?? []).filter((f) => !/tib|spawn/.test(f.key)).map((f) => [f.min[0] - 4, f.max[0] + 4, f.min[1] - 4, f.max[1] + 4]);
  const hills = N.cliffs ?? [], onHill = (p, l) => l.some((k) => { let on = false; const o = k.outline ?? []; for (let i = 0, j = o.length - 1; i < o.length; j = i++) if ((o[i][1] > p[1]) !== (o[j][1] > p[1]) && p[0] < (o[j][0] - o[i][0]) * (p[1] - o[i][1]) / (o[j][1] - o[i][1]) + o[i][0]) on = !on; return on; });
  // beside the end of the base's wall the ground can be level already (the main way in, 30 Dec): then nothing of the wall has to be cut
  const level = (x, y, yaw) => { const h = [-26, -20, -14, -8, 0, 8, 14, 20, 26].flatMap((f) => [-6.5, 0, 6.5].map((s) => heightAt(d, ...point(x, y, yaw, f, s)))); return Math.max(...h) - Math.min(...h) < 0.5; };
  const why = (x, y, yaw) => {
    const at = (f, s = 0) => point(x, y, yaw, f, s), foot = rect(x, y, yaw, lo[1], hi[1], lo[0], hi[0]), out = rect(x, y, yaw, -MOVE.free.to, MOVE.free.to, -5.2, 5.2);
    if (Math.abs(x) + (yaw % 2 ? RULE.long : RULE.wide) > W - RULE.edge || Math.abs(y) + (yaw % 2 ? RULE.wide : RULE.long) > H - RULE.edge) return 'that is the edge of the map';
    if (Math.abs(x) < (yaw % 2 ? RULE.long : RULE.wide) + 1) return 'that is the middle line, where the two halves meet';
    if (reaches(foot, pads) || reaches(out, pads)) return 'a building of the base is there'; if (reaches(foot, g.shut) || reaches(out, g.shut)) return 'a building, a big place or a way into the tunnels is there'; if ([0, 12, -12, 22, -22].some((f) => g.field(...at(f)))) return 'that is the Tiberium field';
    if (!inside && [-22, -11, 0, 11, 22].some((f) => inBase(...at(f), RULE.fromBase - 10))) return 'that is inside a base';
    if ([-22, -11, 0, 11, 22].some((f) => g.wet(...at(f)))) return 'that is water'; if (hits(foot, 1) || hits(out, 0.6)) return 'something stands there';
    if ([-20, -10, 0, 10, 20].some((f) => onHill([-Math.abs(at(f)[0]), at(f)[1]], hills) || (N.east && x > 0 && onHill([-Math.abs(at(f)[0]), at(f)[1]], N.east.cliffs ?? [])))) return 'a hill with tunnels in it is there';
    if (!(inside && level(x, y, yaw)) && [-RULE.long, -12, 0, 12, RULE.long].some((f) => [...(N.rampart ?? []), ...(N.east?.rampart ?? [])].some((w) => g.far([-Math.abs(at(f)[0]), at(f)[1]], w.path) < RULE.wide + 14))) return 'the wall of the base is there';
    const lines = [...g.roads, ...(x > 0 ? g.more : [])], near = (p) => Math.min(...lines.map((l) => Math.min(g.far(p, l), g.far([-p[0], p[1]], l))), 1e9); // in the wide way into the base the ring may stand beside a lane: tanks are driven round it afterwards
    if ((inside && level(x, y, yaw) ? near(at(0)) < 6.5 : [[0, 0], [0, 7], [0, -7]].some(([f, s]) => near(at(f, s)) < RULE.road)) || [-20, -10, 0, 10, 20].some((f) => g.drive.some((l) => g.far(at(f), l) < 10))) return 'a road goes there, and tanks and harvesters need it'; return '';
  };
  // how much rock has to go for it: 0 on open ground, 1 when all of the strip is cliff
  const rock = (x, y, yaw) => inside && level(x, y, yaw) ? 0 : [-22, -16, -10, -4, 4, 10, 16, 22].reduce((n, f) => n + [-5, 0, 5].filter((s) => openness(N.outline, ...point(x, y, yaw, f, s)) < 4).length, 0) / 24;
  let reach; return { why, rock, go: () => (reach ??= drives(d)), both: (x, y, yaw, two = true) => { const w = why(x, y, yaw) || (two && why(-x, y, yaw)); return w ? { bad: w } : { x, y, yaw, rock: Math.max(rock(x, y, yaw), two ? rock(-x, y, yaw) : 0) }; }, inYard: g.inYard };
}
// a spot that looks right once more, on the ground as it will be: with its bay cut. The answer is the design with the ground and the gates, or why it is not good
const seat = (d, m) => ({ ...m, z: +(m.z + under(d, m).high - GATE.rim).toFixed(3) });
export function tryOut(design, spots, two, j) {
  let bad = ''; for (const turn of [0, 1, -1]) {
    if (turn && !spots.some((s) => s.rock)) break; const d = withBays(design, spots.map((s) => ({ ...s, round: s.rock ? turn : 0 }))), made = spots.map((s) => [seat(d, putReal(GATE.model, s.x, s.y, s.yaw, 0)), ...(two ? [seat(d, twin(GATE.model, s.x, s.y, s.yaw, 0))] : [])]), all = made.flat(); bad = '';
    for (const m of all) { const u = under(d, m), g = gateOf(d, m); if (u.tilt > RULE.tilt) bad ||= 'the ground is too steep'; else if (g.tilt > RULE.strip || g.lands.some((l) => Math.abs(l[2] - u.high) > 1.2)) bad ||= 'the ground on both sides of it is not level enough for a tank'; }
    if (!bad) { const now = { ...d, extra_models: [...(d.extra_models ?? []), ...all] }; for (const m of all) { if (bad) break; const g = gateOf(d, m), go = drives(now, g.at, j.go()); for (const w of [13, -13, 20, -20]) if (!go(g.at[0] + g.front[0] * w, g.at[1] + g.front[1] * w)) bad ||= 'a big tank cannot get to both sides of it'; } }
    if (!bad) bad = j.inYard(all); if (!bad) return { d, made };
  }
  return { bad };
}
// bushes and trees make way where a gate stands and where a tank comes out
export function clearStrips(d) {
  const areas = (d.extra_models ?? []).filter((m) => m.model === GATE.model).map((m) => { const g = gateOf(d, m), p = [-24, 24].flatMap((f) => [-9.5, 9.5].map((s) => [g.at[0] + g.front[0] * f + g.side[0] * s, g.at[1] + g.front[1] * f + g.side[1] * s])); return [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; });
  for (const k of ['models', 'extra_models']) d[k] = (d[k] ?? []).filter((m) => !(m.at && m.under === undefined && PLANT.test(m.model ?? '') && areas.some((b) => m.at[0] > b[0] && m.at[0] < b[1] && m.at[1] > b[2] && m.at[1] < b[3])));
}
// both gates in the design
function settle(d, mine) {
  (d.extra_models ??= []).push(...mine); clearStrips(d);
  const [, reach, volume] = SOUNDS[HUM]; for (const m of mine) (d.sounds ??= []).push({ wav: HUM, at: m.at.map((v) => +v.toFixed(1)), reach: Math.max(reach, 24), volume, why: WHY, z: +(m.z + 3).toFixed(1) });
  tankDoors(d);   // says at once when a pair cannot work
}
const HOW = 'A tank drives into the blue from either side and drives on out of the other gate, the same way it was heading. Soldiers can walk in too', streets = 'this kind of map (streets) has no open ground for tank gates yet';
const clear = (d) => { d.extra_models = (d.extra_models ?? []).filter((m) => m.model !== GATE.model || m.harvester); d.sounds = (d.sounds ?? []).filter((s) => s.why !== WHY || (d.extra_models ?? []).some((m) => m.harvester && Math.hypot(m.at[0] - s.at[0], m.at[1] - s.at[1]) < 1)); };
export function addTankGates(design) {
  const d = structuredClone(design), N = d.terrain?.network; if (!N?.outline) return no(design, streets); clear(d);
  const j = judge(d), by = [[], []], W = d.extent.x, H = d.extent.y, whys = new Map();
  for (let x = -W + 32; x <= -10; x += 4) for (let y = -H + 32; y <= H - 32; y += 4) { if (openness(N.outline, x, y) < -30) continue; for (const yaw of [0, 1]) { const s = j.both(x, y, yaw); if (s.bad) whys.set(s.bad, (whys.get(s.bad) ?? 0) + 1); else if (openSide(j, s)) by[yaw].push({ ...s, near: Math.min(...RULE.gates.map((g) => Math.hypot(x - g[0], y - g[1]))) }); } }
  const pairs = []; for (const l of by) for (const h of l) if (h.near < RULE.near) for (const f of l) { const run = Math.hypot(h.x - f.x, h.y - f.y); if (run >= RULE.apart && Math.abs(f.x) < 170) pairs.push({ s: Math.min(run, 200) - h.near * 1.2 - Math.abs(f.x) * 0.3 - 70 * (h.rock + f.rock), h, f, run }); }
  // the best pairs are tried on the real ground; a spot that failed twice is not tried again
  const failed = new Map(), key = (q) => q.x + '|' + q.y + '|' + q.yaw; let tries = 0, last = ''; const near = (q) => [...failed].some(([k, n]) => { const [x, y, yaw] = k.split('|').map(Number); return n > 1 && yaw === q.yaw && Math.hypot(x - q.x, y - q.y) < 9; });
  for (const p of pairs.sort((a, b) => b.s - a.s)) {
    if (tries >= 24) break; if (near(p.h) || near(p.f)) continue; tries++; const got = tryOut(d, [p.h, p.f], true, j);
    if (got.bad) { last = got.bad; for (const q of [p.h, p.f]) if (tryOut(d, [q], true, j).bad) failed.set(key(q), 2); else failed.set(key(q), (failed.get(key(q)) ?? 0)); continue; }
    settle(got.d, ['a', 'b'].flatMap((side, i) => got.made.map((l) => ({ ...l[i], teleporter: 'tanks ' + (i ? 'east' : 'west') }))));
    return { design: got.d, report: { made: 2, apart: Math.round(p.run), pads: [p.h, p.f].map((q) => [q.x, q.y]), says: 'two pairs of tank gates, one on each half: from outside a way into the base to ' + Math.round(p.run) + ' m away. ' + HOW } };
  }
  return no(design, pairs.length ? 'no pair of spots for tank gates came through: ' + last : 'no two free spots for tank gates far enough apart');
}
// a big tank has to reach the edge of the strip already, or the bay is a hole in the mountain
export const openSide = (j, q) => [-31, 31, -20, 20, 0].some((f) => [0, -13, 13].some((s) => (Math.abs(f) > 27 || s) && j.go()(...point(q.x, q.y, q.yaw, f, s)))) && [-31, 31].some((f) => [0, -13, 13, -20, 20].some((s) => j.go()(...point(q.x, q.y, q.yaw, f, s))));
// gates where a person wants them: the two spots closest to the two places
export function placeTankGates(design, { from, to, both = true } = {}) {
  const d = structuredClone(design), N = d.terrain?.network; if (!N?.outline) return no(design, streets); clear(d); const j = judge(d, true), W = d.extent.x, H = d.extent.y, ends = [];
  for (const said of [from, to]) {
    const p = placeOf(d, said); if (!p) return no(design, 'there is no place called "' + said + '" on this map. Take two numbers (x,y) or one of: ' + placesOf(d).join(', ')); const [x0, y0] = p.at, reach = Math.max(p.reach + (p.base ? 60 : 0), 60), why = new Map(), got = [];
    if (Math.abs(x0) > W || Math.abs(y0) > H) return no(design, p.name + ' is outside the map: x goes from ' + -W + ' to ' + W + ', y from ' + -H + ' to ' + H);
    const step = reach > 80 ? 6 : 4; for (let i = -Math.ceil(reach / step); i <= reach / step; i++) for (let k = -Math.ceil(reach / step); k <= reach / step; k++) { const x = x0 + i * step, y = y0 + k * step, off = Math.hypot(i, k) * step; if (off > reach) continue; for (const yaw of [0, 1]) { const s = j.both(x, y, yaw, both), bad = s.bad || (!openSide(j, s) && 'no big tank gets there'); if (bad) why.set(bad, (why.get(bad) ?? 0) + 1); else got.push({ ...s, off }); } }
    if (!got.length) return no(design, 'no tank gate fits at ' + p.name + ' or within ' + Math.round(reach) + ' m of it: ' + [...why].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([w]) => w).join('; or ') + '. Pick another spot'); ends.push({ p, got });
  }
  // each end by itself first: the closest spots that come through on the real ground, for both ways a gate can stand
  let last = ''; const cost = (q) => q.off + 30 * q.rock, good = ends.map(({ got }) => [0, 1].flatMap((yaw) => { const ok = [], bad = []; for (const q of got.filter((g) => g.yaw === yaw).sort((a, b) => cost(a) - cost(b))) { if (ok.length > 2 || bad.length > 9) break; if ([...ok, ...bad].some((o) => Math.hypot(o.x - q.x, o.y - q.y) < 11)) continue; const t = tryOut(d, [q], both, j); if (t.bad) { last = t.bad; bad.push(q); } else ok.push(q); } return ok; }));
  const pairs = []; for (const a of good[0]) for (const b of good[1]) { if (a.yaw !== b.yaw) continue; const near = Math.min(Math.hypot(a.x - b.x, a.y - b.y), both ? Math.hypot(a.x + b.x, a.y - b.y) : 1e9); if (near >= 2 * RULE.gap) pairs.push({ s: cost(a) + cost(b), a, b }); }
  if (!pairs.length) return no(design, good.some((l) => !l.length) ? 'no tank gate fits near ' + ends[good.findIndex((l) => !l.length)].p.name + ': ' + last + '. Pick another spot' : 'no two spots near those places go together: the gates have to stand parallel and ' + 2 * RULE.gap + ' m apart. Pick another spot for one of them');
  for (const p of pairs.sort((q, r) => q.s - r.s)) {
    const got = tryOut(d, [p.a, p.b], both, j); if (got.bad) { last = got.bad; continue; }
    settle(got.d, (both ? [0, 1] : [0]).flatMap((i) => got.made.map((l) => ({ ...l[i], teleporter: 'tanks ' + (i + 1), chosen: both ? 'both' : 'one' }))));
    const best = p, run = Math.round(Math.hypot(best.a.x - best.b.x, best.a.y - best.b.y)), say = (q, e) => (/,/.test(e.name) ? '' : e.name + ' ') + '(' + Math.round(q.x) + ', ' + Math.round(q.y) + ')';
    return { design: got.d, report: { made: both ? 2 : 1, apart: run, pads: [best.a, best.b].map((q) => [Math.round(q.x), Math.round(q.y)]), moved: [best.a, best.b].flatMap((q, i) => (/,/.test(ends[i].p.name) && q.off > 4 ? ['the ' + (i ? 'second' : 'first') + ' gate stands ' + Math.round(q.off) + ' m from ' + ends[i].p.name + ': a tank gate needs a lot of level ground'] : [])), says: 'a tank gate from ' + say(best.a, ends[0].p) + ' to ' + say(best.b, ends[1].p) + ', ' + run + ' m' + (both ? ', and the same for the other team' : ', one pair for everybody') + '. ' + HOW } };
  }
  return no(design, 'no tank gate fits near those places: ' + last + '. Pick another spot');
}
