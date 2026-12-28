// made-things.mjs (28 Dec 2026, the owner: "I need this to be able to do what you do"): an object as a plain list of shapes, so a small model on this
// computer can design one without writing code. The approved ones are in presets/things.json; real-pieces.mjs draws them like every other piece.
//   { "title": "Hay cart", "use": "a farm yard", "parts": [{ "shape": "box", "material": "plank", "x": 0, "y": 0, "z": 0.6, "wide": 2, "deep": 1, "high": 0.1 }] }
// Metres. x to the right, y away from the viewer, z = height of the underside. What stands on the ground (z 0) is sunk 0.3 m by the program.
import fs from 'node:fs';
import { piece, X } from './cool-draw.mjs';

// plain words for the game's pictures: what a small model may choose from
export const MATERIALS = { wood: X.wood, planks: X.plank, bark: X.bark, steel: X.steel, 'dark metal': X.dark, 'riveted metal': X.plate, 'metal grille': X.grille, pipe: X.pipe, tread: X.tread, concrete: X.conc, 'clean concrete': X.clean, stone: X.stone, 'grey stone': X.grey, 'tan stone': X.tan, brick: X.brick, cobble: X.cobble, canvas: X.canvas, hay: X.hay, shingle: X.roof, 'wood box': X.box, sand: X.sand, snow: X.snow, coal: X.coal, moss: X.moss, red: X.red, yellow: X.yellow, 'warning stripes': X.stripe, glass: X.window, light: X.glass, rubber: X.tyre, water: X.water, crystal: X.crystal };
export const SHAPES3D = {
  box: 'a block. x, y = its middle, z = underside, wide (x), deep (y), high (z)',
  post: 'an upright round post, drum or tank. x, y = its middle, z = underside, thick = from side to side, high; top = thickness at the top if it narrows (0 = a point)',
  bar: 'a round bar, pole or pipe between two points: x, y, z to x2, y2, z2, thick',
  ball: 'a ball. x, y, z = its middle, thick = from side to side',
  roof: 'a roof with its ridge along x. x, y = its middle, z = underside, wide, deep, high',
  wheel: 'a wheel that rolls along x. x, y, z = its middle, thick = its height, deep = how broad it is',
};
const need = { box: ['wide', 'deep', 'high'], post: ['thick', 'high'], bar: ['x2', 'y2', 'z2', 'thick'], ball: ['thick'], roof: ['wide', 'deep', 'high'], wheel: ['thick', 'deep'] };
const num = Number.isFinite;
// where a part is: x0, x1, y0, y1, z0, z1
export function bounds(p) {
  const h = (p.thick ?? 0) / 2, at = (w, d, z0, z1) => [p.x - w, p.x + w, p.y - d, p.y + d, z0, z1];
  if (p.shape === 'post') return at(Math.max(h, (p.top ?? 0) / 2), Math.max(h, (p.top ?? 0) / 2), p.z, p.z + p.high);
  if (p.shape === 'bar') return [Math.min(p.x, p.x2) - h, Math.max(p.x, p.x2) + h, Math.min(p.y, p.y2) - h, Math.max(p.y, p.y2) + h, Math.min(p.z, p.z2) - h, Math.max(p.z, p.z2) + h];
  if (p.shape === 'ball') return at(h, h, p.z - h, p.z + h);
  if (p.shape === 'wheel') return at(h, p.deep / 2, p.z - h, p.z + h);
  return at(p.wide / 2, p.deep / 2, p.z, p.z + p.high);
}
// points on and in a part, to see whether another part really touches it (the box round a slanting bar is mostly air)
function points(p) {
  if (p.shape === 'bar') return Array.from({ length: 41 }, (_, k) => [p.x + (p.x2 - p.x) * k / 40, p.y + (p.y2 - p.y) * k / 40, p.z + (p.z2 - p.z) * k / 40]);
  const b = bounds(p), out = []; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) for (let k = 0; k <= 8; k++) out.push([b[0] + (b[1] - b[0]) * i / 8, b[2] + (b[3] - b[2]) * j / 8, b[4] + (b[5] - b[4]) * k / 8]); return out.filter((q) => holds(p, q, 0.001));
}
function holds(p, [x, y, z], e) {
  const h = (p.thick ?? 0) / 2;
  if (p.shape === 'bar') { const d = [p.x2 - p.x, p.y2 - p.y, p.z2 - p.z], l = d.reduce((s, v) => s + v * v, 0) || 1, t = Math.min(1, Math.max(0, ((x - p.x) * d[0] + (y - p.y) * d[1] + (z - p.z) * d[2]) / l)); return Math.hypot(x - p.x - t * d[0], y - p.y - t * d[1], z - p.z - t * d[2]) <= h + e; }
  const b = bounds(p); if (x < b[0] - e || x > b[1] + e || y < b[2] - e || y > b[3] + e || z < b[4] - e || z > b[5] + e) return false;
  if (p.shape === 'post') { const t = Math.min(1, Math.max(0, (z - p.z) / p.high)); return Math.hypot(x - p.x, y - p.y) <= h + ((p.top ?? p.thick) / 2 - h) * t + e; }
  if (p.shape === 'ball') return Math.hypot(x - p.x, y - p.y, z - p.z) <= h + e; if (p.shape === 'wheel') return Math.hypot(x - p.x, z - p.z) <= h + e;
  if (p.shape === 'roof') return z <= p.z + p.high * (1 - Math.abs(y - p.y) / (p.deep / 2)) + e; return true;
}
const touch = (a, b) => { const p = bounds(a), q = bounds(b), e = 0.03; for (let k = 0; k < 6; k += 2) if (p[k] > q[k + 1] + e || p[k + 1] < q[k] - e) return false; return points(a).some((v) => holds(b, v, e)) || points(b).some((v) => holds(a, v, e)); };
export const called = (p, i) => 'part ' + (i + 1) + ' (' + (p.is ? p.is + ', ' : '') + p.shape + ' of ' + p.material + ')';
const f2 = (v) => +v.toFixed(2);

// 28 Dec: the model on this computer drew a good market stall whose slats hung 12 cm over their beam, and could not put it right in five tries. Arithmetic is the
// program's work: the middle goes to 0, 0, a part drawn twice goes, and a part that hangs up to a metre over (or under) one that carries it is moved onto it.
export function fitTogether(t, { most = 1 } = {}) {
  if (!Array.isArray(t?.parts) || !t.parts.every((p) => need[p.shape] && ['x', 'y', 'z', ...need[p.shape]].every((k) => num(p[k])))) return t;
  const seen = new Set(), parts = structuredClone(t.parts).filter((p) => { const k = p.shape + p.material + ['x', 'y', 'z', ...need[p.shape]].map((q) => p[q]).join(); return !seen.has(k) && seen.add(k); }), all = parts.map(bounds);
  const move = (p, dx, dy, dz) => { for (const [k, v] of [['x', dx], ['y', dy], ['z', dz], ...(p.shape === 'bar' ? [['x2', dx], ['y2', dy], ['z2', dz]] : [])]) p[k] = f2(p[k] + v); };
  const mid = [0, 2].map((k) => (Math.min(...all.map((b) => b[k])) + Math.max(...all.map((b) => b[k + 1]))) / 2), low = Math.min(...all.map((b) => b[4])); for (const p of parts) move(p, Math.hypot(...mid) > 1 ? -mid[0] : 0, Math.hypot(...mid) > 1 ? -mid[1] : 0, Math.abs(low) <= most ? -low : 0);
  // somewhat too big: everything smaller by the same share. Up to half as big again counts as a slip, more is a fault to be told
  { const B = parts.map(bounds), size = [0, 2, 4].map((k) => Math.max(...B.map((b) => b[k + 1])) - Math.min(...B.map((b) => b[k]))), s = Math.min(1, 12.4 / size[0], 12.4 / size[1], 14.8 / size[2]); if (s < 1 && s > 0.62) for (const p of parts) for (const k of ['x', 'y', 'z', 'x2', 'y2', 'z2', 'wide', 'deep', 'high', 'thick', 'top']) if (num(p[k])) p[k] = +(p[k] * s).toFixed(3); }
  const held = new Set(parts.map((_, i) => i).filter((i) => bounds(parts[i])[4] <= 0.03));
  for (let go = 0; go < parts.length * 2; go++) {
    const i = parts.findIndex((p, k) => !held.has(k) && [...held].some((j) => touch(p, parts[j]))); if (i >= 0) { held.add(i); continue; }
    let best = null; parts.forEach((p, k) => { if (held.has(k)) return; const a = bounds(p); for (const j of held) { const b = bounds(parts[j]); if (a[0] > b[1] || a[1] < b[0] || a[2] > b[3] || a[3] < b[2]) continue; const dz = a[4] > b[5] ? b[5] - a[4] - 0.03 : a[5] < b[4] ? b[4] - a[5] + 0.03 : 0; if (dz && Math.abs(dz) <= most && (!best || Math.abs(dz) < Math.abs(best[1]))) best = [k, dz, j]; } });
    if (!best) break; const lift = best[1], was = bounds(parts[best[0]]); move(parts[best[0]], 0, 0, lift); if (!touch(parts[best[0]], parts[best[2]])) { move(parts[best[0]], 0, 0, -lift); break; } held.add(best[0]);
    parts.forEach((p, k) => { if (!held.has(k) && Math.abs(bounds(p)[4] - was[5]) < 0.05) move(p, 0, 0, lift); });   // what stood on it comes along
  }
  // what nobody can ever see is left out
  const seenFrom = parts.filter((p, i) => !parts.some((q, k) => k !== i && q.shape !== 'bar' && !['glass', 'water'].includes(q.material) && points(p).every((v) => holds(q, v, -0.005))));
  return { ...t, parts: seenFrom.length >= 4 ? seenFrom : parts };
}
// everything wrong with a design, in plain words that say what to change
export function faultsOf(t, { longest = 12.5, tallest = 15 } = {}) {
  const bad = [], parts = Array.isArray(t?.parts) ? t.parts : []; if (!t?.title) bad.push('it has no title'); if (!t?.use) bad.push('it does not say where it is used');
  if (parts.length < 4) bad.push('it has ' + parts.length + ' parts: a real thing needs at least 4, better 8 to 20'); if (parts.length > 60) bad.push('it has ' + parts.length + ' parts, 60 at most');
  parts.forEach((p, i) => {
    if (!need[p.shape]) return bad.push('part ' + (i + 1) + ': no shape called ' + p.shape + '. There is ' + Object.keys(need).join(', '));
    const gone = ['x', 'y', 'z', ...need[p.shape]].filter((k) => !num(p[k])); if (gone.length) return bad.push(called(p, i) + ' has no number for ' + gone.join(', '));
    const flat = need[p.shape].filter((k) => !/2$/.test(k) && p[k] < 0.02); if (flat.length) return bad.push(called(p, i) + ': ' + flat.join(' and ') + ' must be at least 0.02');
    if (p.shape === 'bar' && Math.hypot(p.x2 - p.x, p.y2 - p.y, p.z2 - p.z) < 0.05) bad.push(called(p, i) + ' starts and ends at the same point');
    if (!MATERIALS[p.material]) bad.push('part ' + (i + 1) + ': no material called ' + p.material + '. There is ' + Object.keys(MATERIALS).join(', '));
    if (bounds(p)[4] < -0.35) bad.push(called(p, i) + ' goes ' + f2(-bounds(p)[4]) + ' m under the ground. Its lowest point must be 0 or higher');
  });
  if (bad.length) return bad;
  const B = parts.map(bounds), lo = [0, 2, 4].map((k) => Math.min(...B.map((b) => b[k]))), hi = [1, 3, 5].map((k) => Math.max(...B.map((b) => b[k]))), size = hi.map((v, k) => v - lo[k]);
  if (Math.max(size[0], size[1]) > longest) bad.push('it is ' + f2(Math.max(size[0], size[1])) + ' m long, ' + longest + ' m at most'); if (size[2] > tallest) bad.push('it is ' + f2(size[2]) + ' m high, ' + tallest + ' m at most');
  if (Math.max(...size) < 0.4) bad.push('it is only ' + f2(Math.max(...size)) + ' m big: a soldier is 1.8 m high. Use metres');
  const mid = [0, 1].map((k) => (lo[k] + hi[k]) / 2); if (Math.hypot(...mid) > 1) bad.push('its middle is at x ' + f2(mid[0]) + ', y ' + f2(mid[1]) + ': move every part so that the middle is at 0, 0');
  if (new Set(parts.map((p) => p.material)).size < 2) bad.push('everything is ' + parts[0].material + ': real things are made of two materials or more');
  // what holds what: from the ground up
  const held = new Set(parts.map((_, i) => i).filter((i) => B[i][4] <= 0.03)); if (!held.size) bad.push('nothing stands on the ground: the lowest part is at ' + f2(lo[2]) + ' m. A leg, a wheel or a base must reach 0');
  else { for (let more = true; more;) { more = false; parts.forEach((p, i) => { if (!held.has(i) && [...held].some((j) => touch(p, parts[j]))) { held.add(i); more = true; } }); }
    parts.forEach((p, i) => { if (held.has(i)) return; let near = null; for (const j of held) { const g = [0, 2, 4].map((k) => Math.max(0, B[i][k] - B[j][k + 1], B[j][k] - B[i][k + 1])), d = Math.hypot(...g); if (!near || d < near[0]) near = [d, j, g]; }
      const [, j, g] = near, k = g.indexOf(Math.max(...g)); bad.push(called(p, i) + ' floats: it touches nothing that stands. The nearest is ' + called(parts[j], j) + (g[k] > 0.03 ? ', ' + f2(g[k]) + ' m away ' + ['to the side (x)', 'in depth (y)', B[i][4] > B[j][5] ? 'below it: that one ends at height ' + f2(B[j][5]) + ', this one starts at ' + f2(B[i][4]) : 'above it: that one starts at height ' + f2(B[j][4]) + ', this one ends at ' + f2(B[i][5])][k] : ', beside it but not touching. Move them together') + (p.shape === 'bar' ? '. Its two ends are at ' + [p.x, p.y, p.z].map(f2).join(' ') + ' and ' + [p.x2, p.y2, p.z2].map(f2).join(' ') + '. Let both ends lie on parts that stand, for example ' + [...held].filter((q) => ['post', 'box'].includes(parts[q].shape) && B[q][5] - B[q][4] > 0.5).slice(0, 4).map((q) => (parts[q].is ?? 'part ' + (q + 1)) + ' at x ' + f2(parts[q].x) + ', y ' + f2(parts[q].y) + ', top ' + f2(B[q][5])).join('; ') : '')); }); }
  // a part wholly inside another is never seen
  parts.forEach((p, i) => { const j = parts.findIndex((q, n) => n !== i && q.shape !== 'bar' && !['glass', 'water'].includes(q.material) && points(p).every((v) => holds(q, v, -0.005))); if (j >= 0) bad.push(called(p, i) + ' is hidden inside ' + called(parts[j], j) + ': make it stick out or take it away'); });
  return bad;
}
// the drawing. Each part is a hair smaller or larger than the next, so two faces never lie in one plane and flicker
export const drawThing = (thing) => piece(thing.title, thing.use, (t) => thing.parts.forEach((p, i) => {
  const tex = MATERIALS[p.material], e = 0.0025 * (i % 6), low = p.z <= 0.03 ? -0.3 : p.z - 0.004 - e, h = (p.thick ?? 0) / 2;
  if (p.shape === 'box') t.b(p.x - p.wide / 2 + e, p.x + p.wide / 2 - e, p.y - p.deep / 2 + e, p.y + p.deep / 2 - e, low, p.z + p.high - e, tex);
  else if (p.shape === 'post') t.tube([p.x, p.y, low], [p.x, p.y, p.z + p.high - e], h, tex, h > 0.4 ? 14 : 8, Math.max(0.002, (p.top ?? p.thick) / 2));
  else if (p.shape === 'bar') { const a = [p.x, p.y, p.z], b = [p.x2, p.y2, p.z2]; for (const q of [a, b]) if (q[2] <= h + 0.03) q[2] = -0.3; t.tube(a, b, h, tex, h > 0.3 ? 12 : 6); }
  else if (p.shape === 'ball') t.ball(tex, p.x, p.y, p.z, h);
  else if (p.shape === 'wheel') t.tube([p.x, p.y - p.deep / 2, p.z - 0.1], [p.x, p.y + p.deep / 2, p.z - 0.1], h, tex, 14);
  else t.gable(tex, p.x - p.wide / 2 + e, p.x + p.wide / 2 - e, p.y - p.deep / 2 + e, p.y + p.deep / 2 - e, low, p.high + (p.z - low));
}));
const FILE = new URL('../../../presets/things.json', import.meta.url);
export const THINGS = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')).things : {};
export const MADE = Object.fromEntries(Object.entries(THINGS).map(([n, t]) => [n, drawThing(t)]));
