// drawing.mjs (28 Dec 2026, the owner: "Can this handle pictures or diagrams to do this locally"): from a drawn plan to a map.
//   picture -> readPicture (the model on this computer looks at it, three short questions) -> cleanPlan (map metres, GDI west) -> drawings/<name>.json + .svg
//   plan -> planBrief: what goes into the wish, the ground plan, and for each side what stands there. What cannot be kept is said, never dropped in silence
// The plan file is plain JSON. A person or any other AI may write or correct it by hand: guides/MAP-FROM-A-DRAWING.md
import fs from 'node:fs';
import path from 'node:path';
import { SITES } from '../renegade-builder/landmarks.mjs';

export const WHAT = ['base', 'tiberium field', 'lake', 'river', 'waterfall', 'bridge', 'house', 'barn', 'bunker', 'hill', 'cave', 'other'];
const BASE_X = 225, TOP = 165, GATE = [-146, -84], FRONT = [-82, 30], num = { type: 'number' }, str = { type: 'string' };
const list = (items, maxItems) => ({ type: 'array', items, maxItems }), obj = (properties) => ({ type: 'object', required: Object.keys(properties), additionalProperties: false, properties });
const PLACE = 'x is percent from the left edge of the picture (0 to 100), y percent from the top edge (0 to 100).';
export const QUESTIONS = {
  things: { ask: 'This is a drawn plan of a map for a game with two teams, seen from above. GDI is usually yellow, Nod usually red. First give the frame: the rectangle the map itself fills, without empty borders. Then list everything drawn, each thing once, at its middle: both bases (whole base = one entry each, team GDI or Nod), every Tiberium field with the colour it is filled with, lakes, rivers, waterfalls, bridges, houses, barns, bunkers, hills, caves. A written label tells what the shape beside it is. ' + PLACE + ' w and h are its size in percent.',
    schema: obj({ frame: obj({ x0: num, y0: num, x1: num, y1: num }), things: list(obj({ what: { type: 'string', enum: WHAT }, label: str, team: { type: 'string', enum: ['GDI', 'Nod', ''] }, colour: str, x: num, y: num, w: num, h: num }), 45) }) },
  water: { ask: 'This is a drawn plan of a map, seen from above. Look only at the water, which is usually blue and may have bridges or paths drawn over it. (A blue patch with the word TIB on or beside it is a crystal field, not water.) List every piece of water once, at its middle: lake = a wide round or oval water, river = a long narrow one, waterfall = where water falls. ' + PLACE + ' w and h are its size in percent. If there is no water, give an empty list.',
    schema: obj({ water: list(obj({ what: { type: 'string', enum: ['lake', 'river', 'waterfall'] }, label: str, x: num, y: num, w: num, h: num }), 10) }) },
  roads: { ask: 'This is a drawn plan of a map for a game with two teams, seen from above. List the ways people can take between the two bases: roads and paths above ground (kind road) and tunnels below ground (kind tunnel). Give each as 3 to 8 points along it, from the GDI end to the Nod end. Follow the lines that are drawn and invent none. If no roads are drawn, give an empty list. ' + PLACE,
    schema: obj({ roads: list(obj({ kind: { type: 'string', enum: ['road', 'tunnel'] }, label: str, points: list({ type: 'array', items: num, minItems: 2, maxItems: 2 }, 10) }), 14) }) },
};
const parse = (t) => { const s = String(t ?? ''), a = s.indexOf('{'), b = s.lastIndexOf('}'); return JSON.parse(s.slice(a, b + 1)); };
export async function readPicture(file, { chat } = {}) {
  if (!/\.(png|jpe?g|webp|gif)$/i.test(file)) throw new Error('a picture ends in .png, .jpg, .webp or .gif. A plan ends in .json');
  if (!fs.existsSync(file)) throw new Error('there is no picture at ' + file);
  if (!chat) { const { talk, pick } = await import('./local-model.mjs'), model = await pick(undefined, undefined, 'vision').catch(() => null); if (!model) throw new Error('no model that can see pictures answered. Start one (Qwen with pictures switched on), or write the plan by hand: guides/MAP-FROM-A-DRAWING.md'); chat = (messages, format) => talk({ model, messages, format, temperature: 0, most: 6000 }); }
  const images = [fs.readFileSync(file).toString('base64')], ask = async (content, schema) => { let why; for (let go = 0; go < 2; go++) { try { return parse((await chat([{ role: 'user', content, images }], schema))?.content); } catch (e) { why = e; } } throw new Error('the model did not give a usable answer about the picture: ' + why.message); };
  const { things: T, roads: R, water: W } = QUESTIONS, wet = ask(W.ask, W.schema).catch(() => ({ water: [] })), ways = ask(R.ask, R.schema).catch(() => ({ roads: [] })), first = await ask(T.ask, T.schema);
  const again = await ask(T.ask + '\n\nSomebody gave this answer:\n' + JSON.stringify(first) + '\nCompare it with the picture, thing by thing. Correct what is wrong, add what is missing, take out what is not drawn, and give the whole answer again.', T.schema).catch(() => first);
  const things = (again.things ?? []).length >= (first.things ?? []).length * 0.7 ? again : first, { roads } = await ways;
  if (!things.things?.length) throw new Error('the model saw nothing on the picture. A bigger or clearer picture may help, or a stronger model');
  // the lake is easily passed over when a bridge or a path is drawn across it: the answer about water alone fills in what is missing
  const { water } = await wet, tib = (t) => /\btib|\broad|\bpath/i.test(t.label ?? ''), had = inPercent(things.things), more = inPercent(water).filter((t) => !tib(t) && !had.some((o) => o.what === t.what && (t.what === 'lake' || Math.hypot(o.x - t.x, o.y - t.y) < 12)) && !had.some((o) => o.what === 'tiberium field' && Math.hypot(o.x - t.x, o.y - t.y) < 7));
  return { ...things, things: [...had, ...more.map((t) => ({ team: '', colour: 'blue', ...t }))], roads };
}

const sideOf = (x) => (x < -12 ? 'west' : x > 12 ? 'east' : 'middle'), ends = (y) => (y >= 0 ? 'north' : 'south'), r1 = (v) => +v.toFixed(1), mid = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const colourOf = (t) => (/blue/i.test(t.colour) ? 'blue' : /green/i.test(t.colour) ? 'green' : /blue/i.test(t.label) ? 'blue' : 'green');   // what is painted counts before what is written
// small models call a field a base, or count to 1000 instead of 100: put right before anything is measured
const BY_LABEL = [[/\btib|tiberium/i, 'tiberium field'], [/\bbridge/i, 'bridge'], [/bunker|pillbox/i, 'bunker'], [/\bbarn/i, 'barn'], [/\bhouse|farm ?house|cabin/i, 'house'], [/under ?lake/i, 'lake'], [/tunnel|entrance|cave/i, 'cave'], [/waterfall/i, 'waterfall'], [/\blake|pond/i, 'lake'], [/\briver|stream/i, 'river']];
// each answer has its own scale (qwen3.5:9b counted to 100 for the things and to 1000 for the water of the same picture), so each is put into percent alone
const scaleOf = (v) => { const top = Math.max(0, ...v.filter(Number.isFinite)); return top > 101 ? 0.1 : top > 0 && top <= 1.01 ? 100 : 1; };
const times = (o, keys, k) => ({ ...o, ...Object.fromEntries(keys.filter((q) => Number.isFinite(o[q])).map((q) => [q, o[q] * k])) });
export const inPercent = (list) => { const k = scaleOf((list ?? []).flatMap((t) => [t.x, t.y])); return (list ?? []).map((t) => times(t, ['x', 'y', 'w', 'h'], k)); };
const pointsInPercent = (roads) => { const k = scaleOf((roads ?? []).flatMap((r) => (r.points ?? []).flat())); return (roads ?? []).map((r) => ({ ...r, points: (r.points ?? []).map((p) => (Array.isArray(p) ? p.map((v) => v * k) : p)) })); };
export function putRight(raw) {
  const wrong = (t) => (t.what === 'cave' && /entrance|tunnel/i.test(t.label ?? '')) || (['river', 'waterfall', 'lake'].includes(t.what) && /\b(road|path|street)/i.test(t.label ?? ''));
  const things = inPercent(raw.things).map((t) => ({ ...t, what: (['base', 'other', 'cave', 'hill'].includes(t.what) ? BY_LABEL.find(([re]) => re.test(t.label ?? ''))?.[1] : null) ?? t.what })).filter((t) => !wrong(t));
  return { ...raw, ...(raw.frame && { frame: times(raw.frame, ['x0', 'y0', 'x1', 'y1'], scaleOf(Object.values(raw.frame))) }), things, roads: pointsInPercent(raw.roads).filter((r) => !/river|waterfall|\btib/i.test(r.label ?? '')) };
}
export function cleanPlan(answer) {
  const raw = putRight(answer);
  const ok = (t) => t && [t.x, t.y].every(Number.isFinite), all = (raw.things ?? []).filter(ok), base = (team) => { const b = all.filter((t) => t.what === 'base' && t.team === team); return b.length ? [mid(b.map((t) => t.x)), mid(b.map((t) => t.y))] : null; };
  const said = []; let g = base('GDI'), n = base('Nod');
  if (!g || !n) { said.push('two bases, GDI and Nod, were not both found in the picture: taken as left and right'); g = [12, 50]; n = [88, 50]; }
  let f = raw.frame; if (!f || !(f.x1 - f.x0 > 20) || !(f.y1 - f.y0 > 15)) f = { x0: 0, y0: 0, x1: 100, y1: 100 };
  // the frame is often read too small (only the bases): it must hold everything that is drawn
  { const pts = [...all.map((t) => [t.x, t.y, (t.w || 0) / 2, (t.h || 0) / 2]), ...(raw.roads ?? []).flatMap((q) => q.points ?? []).filter((q) => Array.isArray(q) && q.every(Number.isFinite)).map((q) => [...q, 0, 0])], lim = (v) => Math.max(0, Math.min(100, v)); f = { x0: lim(Math.min(f.x0, ...pts.map((q) => q[0] - q[2]))), x1: lim(Math.max(f.x1, ...pts.map((q) => q[0] + q[2]))), y0: lim(Math.min(f.y0, ...pts.map((q) => q[1] - q[3] - 3))), y1: lim(Math.max(f.y1, ...pts.map((q) => q[1] + q[3] + 3))) }; }
  // bases above and below each other: the plan is turned a quarter; GDI is always west here
  const quarter = Math.abs(n[1] - g[1]) > Math.abs(n[0] - g[0]) * 1.2, q = ([x, y]) => (quarter ? [y, 100 - x] : [x, y]), F = quarter ? { x0: f.y0, x1: f.y1, y0: 100 - f.x1, y1: 100 - f.x0 } : f;
  const [G, N] = [q(g), q(n)], flip = G[0] > N[0], wide = F.x1 - F.x0, half = (G[0] + N[0]) / 2, own = (F.x0 + F.x1) / 2, crossing = all.filter((t) => ['lake', 'bridge'].includes(t.what)).map((t) => q([t.x, t.y])[0]).filter((x) => Math.abs(x - own) < wide * 0.1).sort((a, b) => a - b),
    // the best mark of the middle are twins: a field here and one there. Then what lies between the teams (a lake, bridges), then the picture itself, then the bases.
    // (qwen3.5:9b put a lake 6 % too far left and every pair of fields right)
    paired = (() => { const kind = (t) => (['house', 'barn'].includes(t.what) ? 'home' : t.what === 'tiberium field' ? t.what + colourOf(t) : t.what), P = all.filter((t) => ['tiberium field', 'house', 'barn', 'bunker', 'cave'].includes(t.what)).map((t) => [kind(t), q([t.x, t.y])[0]]), out = []; for (const [k, a] of P) for (const [m, b] of P) if (k === m && a < own && b > own && Math.abs((a + b) / 2 - own) < wide * 0.13) out.push((a + b) / 2); return out.sort((a, b) => a - b); })(),
    cx = paired.length > 1 ? paired[paired.length >> 1] : crossing.length > 1 && crossing.at(-1) - crossing[0] < wide * 0.06 ? crossing[crossing.length >> 1] : Math.abs(half - own) < wide * 0.13 ? own : half, reach = Math.max(8, wide * 0.36, Math.abs(N[0] - G[0]) / 2),   // a small model puts the bases a little off: a base map is even, so the middle of the picture is its middle
    cy = (F.y0 + F.y1) / 2, tall = (F.y1 - F.y0) / 2;
  // turned half round when GDI is drawn on the right, so nothing changes hands: left stays left for whoever stands there
  const place = (p) => { const [x, y] = q(p), a = (x - cx) / reach * BASE_X, b = -(y - cy) / tall * TOP, s = flip ? -1 : 1; return [r1(Math.max(-350, Math.min(350, s * a))), r1(Math.max(-TOP, Math.min(TOP, s * b)))]; };
  const seen = new Set(), things = []; for (const t of all) { if (!WHAT.includes(t.what) || t.what === 'base') continue; const at = place([t.x, t.y]), key = t.what + Math.round(at[0] / 14) + '|' + Math.round(at[1] / 14); if (seen.has(key)) continue; seen.add(key); if (['lake', 'bridge'].includes(t.what) && Math.abs(at[0]) < 45) at[0] = 0;
    // on the line, but its name says whose it is
    const whose = /\bnod\b/i.test(t.label) ? 1 : /\bgdi\b/i.test(t.label) ? -1 : 0; if (whose && t.what === 'bunker' && at[0] * whose < 13) at[0] = 33 * whose;
    things.push({ what: t.what, label: String(t.label ?? '').slice(0, 40), at, side: sideOf(at[0]), end: ends(at[1]), ...(t.what === 'tiberium field' && { colour: colourOf(t) }) }); }
  const roads = (raw.roads ?? []).map((r) => ({ kind: r.kind === 'tunnel' ? 'tunnel' : 'road', label: String(r.label ?? '').slice(0, 40), path: (r.points ?? []).filter((p) => Array.isArray(p) && p.every(Number.isFinite)).map(place) })).filter((r) => r.path.length > 1).map((r) => (r.path[0][0] > r.path.at(-1)[0] ? { ...r, path: [...r.path].reverse() } : r));
  return { says: 'x: metres from the middle line, GDI at -' + BASE_X + ', Nod at ' + BASE_X + '. y: metres, north is up. Correct anything here and run make again with drawing=<this file>', layout: layoutOf(things), things, roads, ...(said.length && { said }) };
}
// how the two sides answer each other: is there a twin at the mirrored place, or at the place turned half round?
export function layoutOf(things) {
  const own = things.filter((t) => t.side !== 'middle'), kind = (t) => (['house', 'barn'].includes(t.what) ? 'home' : t.what + (t.colour ?? '')), hits = (turn) => own.filter((t) => own.some((o) => o.side !== t.side && kind(o) === kind(t) && Math.hypot(o.at[0] + t.at[0], o.at[1] - turn * t.at[1]) < 60)).length, m = hits(1), h = hits(-1);
  return !own.length ? 'mirror' : h > m ? 'half-turn' : m >= own.length / 2 ? 'mirror' : 'free';
}

const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), closest = (p) => Object.entries(SITES).filter(([s]) => s !== 'lake valley').sort((a, b) => near(p, a[1]) - near(p, b[1]))[0][0], west = ([x, y]) => [-Math.abs(x), y];
// the roads of the drawing as a ground plan: the west half, tied to the two ways out of the base
export function groundPlans(plan) {
  const drawn = plan.roads.filter((r) => r.kind === 'road').map(({ path: p }) => {
    const out = []; for (const [i, q] of p.entries()) { if (q[0] >= 0) { const b = p[i - 1]; if (b && b[0] < 0) out.push([0, r1(b[1] + (q[1] - b[1]) * -b[0] / (q[0] - b[0] || 1))]); break; } if (q[0] > -135) out.push(q); }
    return out;
  }).filter((p) => p.length && p.at(-1)[0] > -60).slice(0, 5);
  if (!drawn.length) return [];
  const low = [...drawn].sort((a, b) => a[0][1] - b[0][1])[0], cut = (p, from) => { const out = [from]; for (const q of p) if (q[0] > from[0] + 8 && near(q, out.at(-1)) > 14 || q[0] === 0) out.push(q); if (out.at(-1)[0] !== 0) out.push([0, out.at(-1)[1]]); return out.length > 8 ? out.filter((_, i) => i === 0 || i === out.length - 1 || i % 2) : out; };
  const strokes = drawn.map((p) => cut(p, p === low && (drawn.length > 1 || p[0][1] < -20) ? GATE : FRONT)), only = drawn.length === 1, gate = strokes.some((s) => s[0] === GATE), join = strokes[0][Math.min(1, strokes[0].length - 1)];
  const rooms = plan.things.filter((t) => t.side === 'middle' && ['tiberium field', 'other', 'hill'].includes(t.what)).slice(0, 2).map((t) => ({ path: [west(t.at), west(t.at)], r: 18 }));
  const LOOP = [[-82, 30], [-88, 98], [-46, 136], [0, 126]], SOUTH = [[-146, -84], [-104, -112], [-56, -140], [0, -140]], sites = [...new Set(plan.things.map((t) => closest(west(t.at))))], entry = (paths, r, extra = []) => {
    const all = [...paths, ...extra], top = all.flatMap((p) => p.filter((q) => q[0] < -36)).sort((a, b) => b[1] - a[1])[0] ?? FRONT;
    return { says: 'as drawn by a person', words: [], sites: sites.length ? sites : ['north middle', 'south middle'], today: true, wobble: 10, strokes: [...all.map((p) => ({ path: p, r })), ...rooms], back: [top, ...(top[1] < 80 ? [[-98, 96]] : []), [-138, 128], [-172, 178], [-216, 156], [-240, 140], [-240, 96]], wall: 'angled' }; };
  const tied = only ? [...strokes, gate ? [FRONT, join] : [GATE, [-112, -88], join]] : strokes, out = [];
  for (const [extra, added] of [[[], []], [[LOOP], ['a road round the north']], [[SOUTH], ['a road round the south']], [[LOOP, SOUTH], ['roads round the north and the south']]]) for (const r of [11, 9]) out.push({ shape: entry(tied, r, extra), added });
  return out;
}

const WORD = { river: 'river', waterfall: 'waterfall', bridge: 'bridge', cave: 'cave', hill: 'overlook' };
// which real building stands for a drawn house, barn or bunker in each country (names out of presets/structures.json)
export const HOME = { house: { grass: 'thatched cottage', snow: 'log cabin', desert: 'wind tower house', city: 'house building site' }, barn: { grass: 'big red barn' }, bunker: { grass: 'hidden bunker', snow: 'hidden bunker', desert: 'hidden bunker', city: 'concrete watch' } };
export async function planBrief(plan, { drawShape, look = 'grass' } = {}) {
  const kept = [], changed = [...(plan.said ?? [])], things = plan.things ?? [], by = (w) => things.filter((t) => t.what === w), lake = by('lake')[0];
  if (plan.roads?.some((r) => r.kind === 'tunnel')) changed.push('tunnels: every tunnel of the map joins up, but they run where the program has room for them, not on the drawn lines');
  if (plan.layout === 'half-turn') changed.push('the two bases and the tunnels into them are mirrored, not turned half round: both teams have the same base');
  if (lake) {
    const cy = lake.at[1], arrange = {}; for (const side of ['west', 'east']) {
      const a = arrange[side] = {}, mine = things.filter((t) => t.side === side), free = new Set(['north', 'south']);
      for (const t of mine.filter((q) => q.what === 'tiberium field')) { const e = ends(t.at[1] - cy); if (a[e]) { changed.push('a second Tiberium field in the ' + e + ' of the ' + side + ' side was left out'); continue; } a[e] = t.colour; kept.push(t.colour + ' Tiberium field ' + side + ' ' + e); }
      for (const t of mine.filter((q) => ['house', 'barn'].includes(q.what))) { const e = [ends(t.at[1] - cy), 'north', 'south'].find((k) => free.has(k)); if (!e) { changed.push('no room for one more ' + t.what + ' on the ' + side + ' side'); continue; } free.delete(e); (a.homes ??= []).push({ is: 'lake-' + t.what, at: e }); kept.push(t.what + ' ' + side + ' ' + e); }
      const b = mine.filter((q) => q.what === 'bunker'); if (b[0]) { a.bunker = ends(b[0].at[1] - cy); kept.push('bunker ' + side + ' ' + a.bunker); } if (b[1]) changed.push('one bunker a side by the lake: the others on the ' + side + ' side were left out');
    }
    // the lake valley always has all of these: what nobody drew is told as an extra, not as "as drawn"
    const under = [lake, ...things].some((t) => /under|pillar|tunnel/i.test(t.label ?? '')), extra = [];
    kept.push('lake in the middle with a way over it'); for (const [is, says] of [[by('river').length || by('bridge').length, 'river north and south, a bridge over each'], [by('waterfall').length, 'a waterfall and its stream on each side'], [under, 'pillared hall under the lake, joined to the tunnels']]) (is ? kept : extra).push(says);
    if (extra.length) changed.push('not drawn, but every lake valley has it: ' + extra.join('; ')); if (/froz|ice\b|icy/i.test(lake.label ?? '')) changed.push('the lake is open water, not ice: the program cannot make a frozen lake yet');
    if (by('bridge').length > 2) changed.push('the lake has two bridges and the way over it; ' + (by('bridge').length - 2) + ' more were drawn'); if (Math.abs(lake.at[0]) > 40) changed.push('the lake lies in the middle of the map');
    for (const t of things.filter((q) => ['hill', 'cave', 'other'].includes(q.what))) changed.push((t.label || t.what) + ': the lake valley has no spot of its own for it');
    if (plan.roads?.some((r) => r.kind === 'road')) changed.push('roads: the ones of the lake valley, over both bridges, not the drawn lines');
    return { words: 'waterfall lake', shape: 'lake-valley', arrange, kept, changed };
  }
  // any other drawing: its roads become the ground plan, its things go to the nearest free spot
  const out = { words: [...new Set(things.map((t) => WORD[t.what]).filter(Boolean))].map((w) => (by(Object.keys(WORD).find((k) => WORD[k] === w)).length > 1 && w !== 'waterfall' ? w + 's' : w)).join(', '), west: [], east: [], kept, changed };
  const own = Object.keys(WORD).filter((w) => by(w).length); if (own.length) changed.push(own.join(', ') + ': asked for, but it stands where the ground plan has room, not on the drawn spot, and one may stand for several');
  out.scenes = {}; for (const w of Object.keys(HOME)) if (by(w).length) { const s = HOME[w][look]; if (s) { out.words = [out.words, s].filter(Boolean).join(', '); out.scenes[s] = w; } else changed.push('there is no ' + w + ' that fits this country (' + look + ')'); }
  for (const t of by('tiberium field')) { const side = t.side === 'middle' ? null : t.side; if (side && !out[side].length) { out[side].push({ card: 'own', kind: 'tiberium grove', site: ends(t.at[1]), asked: true }); kept.push('Tiberium field ' + side + ' ' + t.end); } else changed.push('a Tiberium field' + (side ? ' ' + side + ' ' + t.end : ' in the middle') + ' was left out: each side has its harvester field and one more'); }
  let why = 'no roads were drawn'; for (const { shape, added } of groundPlans({ ...plan, things })) {
    const r = await drawShape(shape); if (!r.ok) { why = r.problems?.[0] ?? (r.open > 0.5 ? 'too open' : 'the ways do not join'); continue; }
    out.ground = shape; out.shape = 'drawn'; out.picture = r.picture; kept.push('the roads as drawn'); if (added.length) changed.push(added.join(', ') + ' added: a map needs more than one way for tanks'); break;
  }
  if (out.ground && plan.layout !== 'mirror') changed.push('roads: both sides follow the ones on the GDI side'); if (!out.ground) changed.push('the drawn roads were not used (' + why + '): one of the ready ground plans was taken');
  return out;
}

const PAINT = { lake: '#2b6cb0', river: '#4a90d9', waterfall: '#7fd3ee', bridge: '#8a5a2b', house: '#c98b4a', barn: '#a33', bunker: '#888', hill: '#5b6b4a', cave: '#555', other: '#aaa' };
export function planSvg(plan, title = '') {
  const X = (x) => +(x + 360).toFixed(1), Y = (y) => +(200 - y).toFixed(1), esc = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]), text = (x, y, s, size = 9) => `<text x="${X(x)}" y="${Y(y)}" font-size="${size}" text-anchor="middle" fill="#fff" font-family="sans-serif">${esc(s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 400"><rect width="720" height="400" fill="#23301f"/><rect x="60" y="110" width="150" height="180" fill="#8a7425"/><rect x="510" y="110" width="150" height="180" fill="#8a2a25"/><line x1="360" y1="0" x2="360" y2="400" stroke="#fff" stroke-dasharray="4 6" opacity=".4"/>`
    + (plan.roads ?? []).map((r) => `<polyline points="${r.path.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')}" fill="none" stroke="${r.kind === 'tunnel' ? '#777' : '#b8a27a'}" stroke-width="${r.kind === 'tunnel' ? 5 : 12}" ${r.kind === 'tunnel' ? 'stroke-dasharray="8 5"' : ''}/>`).join('')
    + (plan.things ?? []).map((t) => `<circle cx="${X(t.at[0])}" cy="${Y(t.at[1])}" r="${t.what === 'lake' ? 34 : t.what === 'tiberium field' ? 22 : 9}" fill="${t.what === 'tiberium field' ? (t.colour === 'blue' ? '#3b45d6' : '#4fae3d') : PAINT[t.what] ?? '#aaa'}"/>` + text(t.at[0], t.at[1] - (t.what === 'lake' ? 44 : t.what === 'tiberium field' ? 32 : 19), t.label || t.what)).join('') + text(-225, 0, 'GDI', 22) + text(225, 0, 'NOD', 22) + text(0, 186, title, 12) + '</svg>\n';
}
export function checkPlan(p) {
  const bad = []; if (!Array.isArray(p?.things)) return ['a plan needs a list called things'];
  p.things.forEach((t, i) => { if (!WHAT.includes(t.what)) bad.push('thing ' + (i + 1) + ': what must be one of ' + WHAT.join(', ')); if (!(Array.isArray(t.at) && t.at.length === 2 && t.at.every(Number.isFinite) && Math.abs(t.at[0]) <= 360 && Math.abs(t.at[1]) <= 220)) bad.push('thing ' + (i + 1) + ' needs at: [x, y] in metres, x -360 to 360, y -220 to 220'); });
  (p.roads ?? []).forEach((r, i) => { if (!Array.isArray(r.path) || r.path.length < 2 || !r.path.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite))) bad.push('road ' + (i + 1) + ' needs a path of two or more [x, y]'); }); return bad;
}
// a picture, a plan file, or the name of a plan in drawings/
export async function loadPlan(what, { root, name, chat } = {}) {
  const dir = path.join(root, 'drawings'), known = path.join(dir, what + '.json'); let file = fs.existsSync(what) ? what : fs.existsSync(known) ? known : null; if (!file) throw new Error('there is no picture or plan at ' + what);
  if (/\.json$/i.test(file)) { const plan = JSON.parse(fs.readFileSync(file, 'utf8')), bad = checkPlan(plan); if (bad.length) throw new Error('the plan has faults: ' + bad.slice(0, 5).join('; ')); plan.things = plan.things.map((t) => ({ label: '', ...t, side: sideOf(t.at[0]), end: ends(t.at[1]), ...(t.what === 'tiberium field' && { colour: colourOf({ colour: t.colour ?? '', label: t.label ?? '' }) }) })); plan.roads = (plan.roads ?? []).map((r) => ({ kind: 'road', ...r })); plan.layout = layoutOf(plan.things); return { plan, file }; }
  const raw = await readPicture(file, { chat }), plan = cleanPlan(raw); if (!plan.things.length && !plan.roads.length) throw new Error('nothing usable was found on the picture'); fs.mkdirSync(path.join(root, 'logs'), { recursive: true }); fs.writeFileSync(path.join(root, 'logs', 'picture-raw.json'), JSON.stringify(raw, null, 1)); fs.mkdirSync(dir, { recursive: true });
  const stem = String(name ?? path.basename(file).replace(/\.\w+$/, '')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan'; let id = stem, n = 2; while (fs.existsSync(path.join(dir, id + '.json'))) id = stem + '-' + n++;
  fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify(plan, null, 1) + '\n'); fs.writeFileSync(path.join(dir, id + '.svg'), planSvg(plan, id)); return { plan, file: path.join(dir, id + '.json'), id };
}

// the reading exam (28 Dec 2026, the owner: "tune this and stop it making mistakes"): a model reads the example drawings, and every thing it should have seen is marked.
// Points: each thing of the right kind (and colour) within 60 m and on the right side of the middle. Also counted: things that are not drawn, and the layout
export function markPlan(want, got) {
  const left = [...got.things], missed = []; let right = 0;
  for (const w of want.things) { const i = left.findIndex((t) => t.what === w.what && (!w.colour || t.colour === w.colour) && t.side === w.side && near(t.at, w.at) < 60); if (i < 0) missed.push([w.colour, w.what, w.side, w.end].filter(Boolean).join(' ')); else { right++; left.splice(i, 1); } }
  return { right, of: want.things.length, missed, invented: left.filter((t) => !['river', 'waterfall', 'other'].includes(t.what)).map((t) => t.what + ' ' + t.side), layout: want.layout === got.layout, road: !want.roads.some((r) => r.kind === 'road') || got.roads.some((r) => r.kind === 'road') };
}
export async function readingExam(root, { chat, only, say = () => {} } = {}) {
  const dir = path.join(root, 'drawings', 'examples'), out = {}; for (const f of fs.readdirSync(dir).filter((q) => /\.png$/.test(q) && (!only || q.startsWith(only)))) {
    const want = JSON.parse(fs.readFileSync(path.join(dir, f.replace('.png', '.json')), 'utf8')), t = Date.now(); try { out[f] = markPlan(want, cleanPlan(await readPicture(path.join(dir, f), { chat }))); } catch (e) { out[f] = { right: 0, of: want.things.length, missed: ['all: ' + e.message], invented: [], layout: false, road: false }; } out[f].seconds = Math.round((Date.now() - t) / 1000); say(f + ' ' + out[f].right + '/' + out[f].of);
  }
  const all = Object.values(out), right = all.reduce((s, q) => s + q.right, 0), of = all.reduce((s, q) => s + q.of, 0); return { ok: right / of >= 0.8, score: right + ' of ' + of, says: right / of >= 0.8 ? 'this model reads drawings well enough' : 'this model misses too much: look at the .svg before every build, or use a stronger one', drawings: out };
}
