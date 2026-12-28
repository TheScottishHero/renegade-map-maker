// build-mode.mjs (8 Dec 2026, the owner: let the local AI use what is already built and move it around, not the map).
// It picks from the saved presets and the single pieces and props those use, and says where each goes. The code keeps them
// from overlapping and keeps the way in clear, saves the result as a new preset and draws it with the game's textures.
// Nothing new is modelled, so nothing can float or come out the wrong shape.
//   node build-mode.mjs "a farm with a church beside it"       node build-mode.mjs --list
import fs from 'node:fs';
import { RULES } from './rules.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scene, view, floorsOf } from './preset-view.mjs';
import { driver } from './ai-build.mjs';
import { quick } from './idea.mjs';
import { research, asContext } from './web-ideas.mjs';
import { join } from './outline-join.mjs';
import { floorOfPart, wrongFloor } from './floor-check.mjs';
import { rulesFile } from './tactics.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';
export const PLOT = 45;                     // everything stays within this far of the middle
const LANE = [-2, 2, -PLOT, -4];            // the way in from the front (-y) stays clear
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));
const r2 = (v) => +v.toFixed(2);

// everything it may use: saved presets above ground, and each single piece and prop found in them
export function library(dir = here('preset-library/')) {
  const items = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    let p;
    try { p = read(dir + f); } catch { continue; }
    if (!Array.isArray(p.parts) && !Array.isArray(p.props)) continue;
    if (p.status === 'no' || p.kind === 'yard' || p.kind === 'cave' || (p.parts ?? []).some((h) => h.below) || floorsOf(p).length) continue;
    items.set(f.slice(0, -5), { title: p.title ?? f.slice(0, -5), ...(p.single ? { single: true } : {}), parts: p.parts ?? [], props: p.props ?? [] });
  }
  // a piece whose floor looks wrong is not built, nor is a set that holds one (floor-check.mjs)
  const bad = new Map(), wrong = (h) => {
    if (!bad.has(h.model)) { let v = false; try { v = !h.below && wrongFloor(floorOfPart(h)).length > 0; } catch { v = false; } bad.set(h.model, v); }
    return bad.get(h.model);
  };
  for (const [name, set] of [...items]) if (set.parts.some(wrong)) items.delete(name);
  for (const set of [...items.values()]) {
    for (const h of set.parts) if (!items.has(h.model)) items.set(h.model, { title: 'single piece', single: true, parts: [{ ...h, offset: [0, 0], yaw: 0 }], props: [] });
    for (const q of set.props) if (!items.has(q.model)) items.set(q.model, { title: 'single object', single: true, parts: [], props: [{ model: q.model, offset: [0, 0], deg: 0 }] });
  }
  return items;
}

// the ground it covers, measured from its own models: [x0, x1, y0, y1]
export function measure(item) {
  const { out } = scene({ parts: item.parts, props: item.props });
  const v = out.flatMap((m) => m.v).filter((p) => p && p[2] > -0.5);
  return [0, 1].flatMap((a) => [Math.min(...v.map((p) => p[a])), Math.max(...v.map((p) => p[a]))]);
}

const turn = ([x, y], deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return [r2(c * x - s * y), r2(s * x + c * y)]; };
export const turnedBox = ([x0, x1, y0, y1], deg) => { const c = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => turn(p, deg)), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; };
const overlap = (a, b) => a[0] < b[1] - 0.05 && b[0] < a[1] - 0.05 && a[2] < b[3] - 0.05 && b[2] < a[3] - 0.05;

// the nearest free spot to where it was asked for, or null
export function freeSpot(box, [x, y], taken, reach = 24, lane = LANE, room = [PLOT, PLOT]) {
  for (let far = 0; far <= reach; far += 0.5) {
    const spots = far === 0 ? [[x, y]] : Array.from({ length: 16 }, (_, i) => [x + far * Math.cos(i * Math.PI / 8), y + far * Math.sin(i * Math.PI / 8)]);
    for (const [px, py] of spots) {
      const at = [box[0] + px, box[1] + px, box[2] + py, box[3] + py];
      if (at[0] >= -room[0] && at[1] <= room[0] && at[2] >= -room[1] && at[3] <= room[1] && !(lane && overlap(at, lane)) && !taken.some((t) => overlap(at, t))) return { c: [r2(px), r2(py)], at };
    }
  }
  return null;
}

// the asked layout turned into one preset; says what it moved and what would not fit
// room: { half: [x, y] it all stays inside, lane: [x0, x1, y0, y1] kept clear } (a cave is narrower than the open plot)
export function arrange(asked, items, sizeOf = measure, room = null) {
  const [hx, hy] = room?.half ?? [PLOT, PLOT], way = room?.lane ?? LANE;
  const out = { parts: [], props: [] }, taken = [], notes = [], sizes = new Map();
  // the biggest go down first, so a main building is never the one with no room left
  const area = (w) => { if (!sizes.has(w.use)) sizes.set(w.use, sizeOf(items.get(w.use))); const b = sizes.get(w.use); return (b[1] - b[0]) * (b[3] - b[2]); };
  // an older layout may name something no longer offered (a piece dropped for its floor)
  for (const w of asked) if (!items.has(w.use)) notes.push(w.use + ' left out: it is not offered any more');
  asked = asked.filter((w) => items.has(w.use));
  const lost = [], used = new Set(), wallBits = [], doors = [];
  let towers = 0, gaps = 0, placed = 0;
  // a row ("to") becomes pieces laid end to end; they go down last and are never shifted out of line
  const rows = (w) => {
    if (!Array.isArray(w.to)) return [w];
    area(w);
    const b = sizes.get(w.use), along = b[1] - b[0];
    // in a room a wall may run right into the rock; on the open plot it stops just short of the edge
    const inside = (v, half) => { const most = room ? half : half - 1; return Math.max(-most, Math.min(most, Number(v) || 0)); };
    const x = inside(w.x, hx), y = inside(w.y, hy), end = [inside(w.to[0], hx), inside(w.to[1], hy)];
    // a line runs at any angle
    const heading = r2(Math.atan2(end[1] - y, end[0] - x) * 180 / Math.PI), run = Math.hypot(end[0] - x, end[1] - y), deg = (heading + 360) % 180;
    const dir = [Math.cos(heading * Math.PI / 180), Math.sin(heading * Math.PI / 180)];
    const mid = turn([(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], deg);
    const count = Math.max(1, Math.min(30, Math.ceil((run - (w.use === 'wall-half' ? 0.6 : 0.1)) / along))), step = count > 1 ? (run - along) / (count - 1) : 0;
    return Array.from({ length: count }, (_, i) => {
      const far = along / 2 + i * step;
      return { use: w.use, x: r2(x + dir[0] * far - mid[0]), y: r2(y + dir[1] * far - mid[1]), turn: deg, row: true, joined: w.joined };
    });
  };
  const ring = (w) => {
    if (!w.sides) return [w];
    const n = Math.max(3, Math.min(16, Math.round(w.sides))), cx = Number(w.x) || 0, cy = Number(w.y) || 0;
    const radius = Math.max(8, Math.min(Number(w.radius) || 30, PLOT - 1 - Math.max(Math.abs(cx), Math.abs(cy))));
    // a flat side faces the front unless "point" is asked for
    // a star has its points on the radius and a corner pulled in between each pair
    const corners = w.star ? n * 2 : n;
    const at = Array.from({ length: corners }, (_, i) => { const a = (-90 + (w.point || w.star ? 0 : 180 / n) + i * 360 / corners) * Math.PI / 180, far = w.star && i % 2 ? radius * 0.55 : radius; return [r2(cx + far * Math.cos(a)), r2(cy + far * Math.sin(a))]; });
    return at.map((p, i) => ({ use: w.use, x: p[0], y: p[1], to: at[(i + 1) % corners] }));
  };
  // walls join the gate and the towers (outline-join.mjs), then lines become pieces
  const wide = (use) => { area({ use }); const b = sizes.get(use); return b[1] - b[0]; };
  const all = join(asked.flatMap(ring), (use) => items.get(use).single && /tower/.test(use), wide, items.has('wall-half') ? 'wall-half' : null).flatMap(rows);
  // a slanted wall is thin: test it in short slices, not as one big square
  const slices = (w, deg) => {
    const [x0, x1, y0, y1] = sizes.get(w.use), n = Math.max(1, Math.ceil((x1 - x0) / 2));
    return Array.from({ length: n }, (_, i) => { const b = turnedBox([x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n, y0, y1], deg); return [b[0] + w.x, b[1] + w.x, b[2] + w.y, b[3] + w.y]; });
  };
  const isTower = (h) => /tower/.test(h.model);
  const rank = (w) => (w.fixed || /gate/.test(w.use) ? 0 : w.row ? 1 : items.get(w.use).single && /tower/.test(w.use) ? 2 : 3), gates = [];
  for (const w of all.sort((p, q) => rank(p) - rank(q) || area(q) - area(p))) {
    const item = items.get(w.use), deg = r2((((Number(w.turn) || 0) % 360) + 360) % 360);
    area(w);
    if (!item.single && used.has(w.use)) { notes.push(w.use + ' left out: it is already there once'); continue; }
    if (item.single && /tower/.test(w.use) && towers >= 2) { notes.push(w.use + ' left out: two towers is enough'); continue; }
    let spot;
    if (w.row) {
      const bits = slices(w, deg), clear = bits.every((b) => b[0] >= -hx - 0.01 && b[1] <= hx + 0.01 && b[2] >= -hy - 0.01 && b[3] <= hy + 0.01 && (w.joined || (!overlap(b, way) && !gates.some((g) => overlap(b, g)))));
      if (clear) { spot = { c: [r2(w.x), r2(w.y)] }; taken.push(...bits); wallBits.push(...bits); }
    } else if (w.fixed) {
      // a gate or corner tower stands exactly where the walls meet it
      const b = turnedBox(sizes.get(w.use), deg);
      spot = { c: [w.x, w.y], at: [b[0] + w.x, b[1] + w.x, b[2] + w.y, b[3] + w.y] };
    } else spot = freeSpot(turnedBox(sizes.get(w.use), deg), [Number(w.x) || 0, Number(w.y) || 0], taken, room ? 5 : 24, /gate/.test(w.use) ? null : way, [hx, hy]);   // a gate stands across the way in
    if (!spot) {
      if (w.row) gaps++;
      else { notes.push(w.use + ' left out: no room'); if (area(w) > 60) lost.push(w.use); }
      continue;
    }
    const moved = Math.hypot(spot.c[0] - w.x, spot.c[1] - w.y);
    if (moved > 3) notes.push(w.use + ' moved ' + Math.round(moved) + ' m so it does not overlap');
    placed++;
    used.add(w.use);
    // two towers in the whole place, counting those a set brings with it
    let spare = 0;
    const keep = item.parts.filter((h) => !isTower(h) || (towers < 2 ? ++towers : (spare++, false)));
    if (item.single && /tower/.test(w.use) && !item.parts.some(isTower)) towers++;
    if (spare) notes.push(spare + ' extra tower' + (spare > 1 ? 's' : '') + ' taken out of ' + w.use);
    if (!w.row) taken.push(spot.at);
    if (/gate/.test(w.use)) { gates.push(spot.at); doors.push({ use: w.use, at: spot.at }); }
    const put = (offset) => { const [a, b] = turn(offset, deg); return [r2(a + spot.c[0]), r2(b + spot.c[1])]; };
    out.parts.push(...keep.map((h) => ({ ...h, offset: put(h.offset), yaw: ((h.yaw ?? 0) + deg / 90) % 4 })));
    out.props.push(...item.props.map((q) => ({ ...q, offset: put(q.offset), deg: ((q.deg ?? 0) + deg) % 360 })));
  }
  // where there are walls, both sides of a gate must touch them
  const far = (x, y) => Math.min(...wallBits.map((b) => Math.hypot(Math.max(b[0] - x, 0, x - b[1]), Math.max(b[2] - y, 0, y - b[3]))));
  const loose = wallBits.length ? doors.filter(({ at }) => { const y = (at[2] + at[3]) / 2; return far(at[0], y) > 2 || far(at[1], y) > 2; }).map((d) => d.use) : [];
  if (loose.length) notes.push(loose.join(', ') + ' does not join the walls');
  if (gaps) notes.push(gaps + ' row pieces left out where the way in or a building is');
  return { ...out, placed, of: all.length, notes, lost, loose };
}

export function problems(step, items) {
  if (!Array.isArray(step?.items) || step.items.length < 3 || step.items.length > 120) return ['"items" is a list of 3 to 120 things, you sent ' + (step?.items?.length ?? 0)];
  const unknown = [...new Set(step.items.map((i) => i?.use).filter((n) => !items.has(n)))];
  if (unknown.length) return ['there is nothing called ' + unknown.join(', ') + ': use only names from the list, written exactly'];
  // a slanted outline is spoiled by a set that brings its own square walls
  const slanted = step.items.some((i) => (i.sides && (i.sides !== 4 || i.point || i.star)) || (Array.isArray(i.to) && Math.abs(i.to[0] - i.x) > 1 && Math.abs(i.to[1] - i.y) > 1));
  const walled = slanted ? [...new Set(step.items.map((i) => i.use).filter((n) => !items.get(n).single && items.get(n).parts.some((h) => /wall|fence/.test(h.model))))] : [];
  return walled.length ? ['your outline is angled, but ' + walled.join(', ') + ' bring their own square walls: leave them out and furnish the inside with single pieces and objects (towers, tents, containers, sandbags...)'] : [];
}

export const prompt = (idea, items, sizes, web = '') => [
  'You lay out one place for a game map by choosing things that are ALREADY BUILT and saying where each stands. You cannot make new shapes.',
  'Metres. 0,0 is the middle. The way in is at the front (negative y): leave the middle of the front clear. x and y within ' + PLOT + '. "turn" is any angle in degrees.',
  'Send 3 to 60 items. The plot is ' + PLOT * 2 + ' x ' + PLOT * 2 + ' m: use at most THREE built sets and check their sizes fit side by side with room between.',
  "the owner's rules for everything built:", ...RULES.map((r) => '- ' + r),
  'Rules: it must make sense as the place. Big buildings at the back and sides, small things beside what they belong to, the middle open. Walls and fences go round the edge in rows, never up the middle. At most two towers in the whole place (more are not needed), counting the ones inside built sets: on the side corners of the outline, where the walls run into them (the code joins them), or one in the middle. The gate is joined into the walls at the front.',
  'A fence, wall or barrier line is ONE item with "to": it starts at x,y and the code lays pieces end to end to that point, at any angle: {"use":"fence-wood","x":-30,"y":35,"to":[30,35]}. Never place fence pieces one by one. Use each built set once.',
  'Not everything has to be square. A whole outline is ONE item: {"use":"wall-short","sides":6,"x":0,"y":0,"radius":36} draws a hexagon with a side to the front; sides 3 to 16 (8 = octagon, 16 = round); add "point":true to put a corner to the front (sides 4 with point = diamond). A round place is "sides":16. A star is "star":true with "sides" = number of points, e.g. 5. When a shape is asked for, use that shape. Use "to" lines for uneven shapes. Things may be angled to face each other.',
  'A wall is wall-short; a fence is fence-wood: use the one that was asked for. A gate is wall-gate, placed across the way in. Bunkers are field-bunker, mesa-bunker, canyon-gdibunk and m03-bunker. A single tower is gdi-tower. With an angled outline, use no built set that has its own walls.',
  'Reply with ONE JSON object only: {"action":"layout","title":"...","items":[{"use":"name from the list","x":0,"y":10,"turn":0}]}',
  'Built sets (name, size in metres):', ...[...items].filter(([, i]) => !i.single).map(([n]) => n + ' ' + sizes.get(n)),
  'Single pieces and objects (name, size):', [...items].filter(([, i]) => i.single).map(([n]) => n + ' ' + sizes.get(n)).join('; '),
  fs.existsSync(here('jobs/03-layout.md')) ? fs.readFileSync(here('jobs/03-layout.md'), 'utf8') : '',
  web,
  rulesFile(),
  'The place wanted: ' + idea,
].join('\n');

const slug = (t) => 'ai-yard-' + (String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24).replace(/-$/, '') || 'place');
const free = (base) => { let n = base; for (let i = 2; fs.existsSync(here('preset-library/' + n + '.json')); i++) n = base + '-' + i; return n; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idea = process.argv.slice(2).join(' ');
  if (!idea) { console.log('usage: node build-mode.mjs "the place you want"  or  --list'); process.exit(1); }
  const items = library(), sizes = new Map();
  for (const [name, item] of items) {
    try { const b = measure(item); sizes.set(name, Math.round(b[1] - b[0]) + 'x' + Math.round(b[3] - b[2])); } catch { items.delete(name); }
  }
  // a "single" thing over 40 m is really a whole compound (a ring, a gatehouse yard): it would fill the plot
  for (const [name, i] of items) if (i.single && sizes.get(name).split('x').some((v) => Number(v) > 40)) items.delete(name);
  // a set bigger than the plot cannot be used
  for (const [name] of items) if (sizes.get(name).split('x').some((v) => Number(v) > PLOT * 1.6)) items.delete(name);
  console.log(items.size + ' things to choose from');
  if (idea === '--list') { for (const [name, i] of items) console.log((i.single ? '  ' : '* ') + name + ' ' + sizes.get(name)); process.exit(0); }
  const model = await driver(PC, quick, process.env, console.log);
  console.log('MODEL: ' + model.name);
  const got = process.env.WEB === 'off' ? { sources: [], text: '' } : await research(model, idea);
  const talk = [{ role: 'user', content: prompt(idea, items, sizes, asContext(got)) }];
  for (let i = 1; i <= 3; i++) {
    const step = await model.think(talk), why = problems(step, items);
    if (why.length) {
      console.log('  try ' + i + ' refused: ' + why.join('; '));
      talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: 'refused: ' + why.join('; ') });
      continue;
    }
    const built = arrange(step.items, items), name = free(slug(step.title ?? idea));
    if (built.loose.length && i < 3) {
      console.log('  try ' + i + ' refused: the gate does not join the walls');
      talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: 'refused: the gate stands apart from the walls. Give one closed outline across the front (use "sides") and one gate, and send the whole JSON.' });
      continue;
    }
    if (built.loose.length) { console.log('GAVE UP: the gate never joined the walls'); process.exit(1); }
    if (built.lost.length && i < 3) {
      console.log('  try ' + i + ' refused: no room for ' + built.lost.join(', '));
      talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: 'refused: there is no room for ' + built.lost.join(', ') + '. Use fewer or smaller built sets, further apart, and send the whole JSON.' });
      continue;
    }
    const radius = Math.ceil(Math.max(10, ...[...built.parts, ...built.props].map((p) => Math.hypot(...p.offset))) + 8);
    fs.writeFileSync(here('preset-library/' + name + '.json'), JSON.stringify({ id: name, kind: 'yard', title: String(step.title ?? idea).slice(0, 80), tags: ['local-ai'], by: model.name, made: new Date().toISOString().slice(0, 10), status: 'new', asked: idea, sources: got.sources, items: step.items, radius, minRadius: radius, parts: built.parts, props: built.props }, null, 1));
    for (const n of built.notes) console.log('  ' + n);
    const shown = view(name);
    console.log('SAVED ' + name + ': ' + built.placed + ' of ' + built.of + ' pieces placed. Picture ' + shown.file + (shown.missing.length ? ' (missing textures: ' + shown.missing.join(' ') + ')' : ''));
    process.exit(0);
  }
  console.log('GAVE UP');
  process.exit(1);
}
