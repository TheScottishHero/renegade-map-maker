// room-lab.mjs (8 Dec 2026, the owner: "take the textures and objects, catalogue and build them so we can build presets... so it can do
// it locally on mass and learn... needs to make sense, not stacking textures and boxes on top of each other").
// The catalogue is rooms/units.json: each UNIT is a group that already makes sense (a desk with its chair on the open side and the
// screen on top). The local AI only chooses which units a room has and on which wall; this code puts them there. It cannot pile
// things up, float them or turn a screen to the wall.
//   node room-lab.mjs batch 6                 the local AI invents 6 rooms, saves and draws each
//   node room-lab.mjs make "research lab"     one room of a wish
//   node room-lab.mjs keep <name>             the owner likes it: it becomes an example the AI learns from
//   node room-lab.mjs bin <name> "why"        the owner does not: the AI is told why from now on
import fs from 'node:fs';
import { RULES } from './rules.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scene } from './preset-view.mjs';
import { renderSheet } from './house-view.mjs';
import { driver } from './ai-build.mjs';
import { quick } from './idea.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export const CATALOGUE = JSON.parse(fs.readFileSync(here('rooms/units.json'), 'utf8'));
const { units: UNITS, front: FRONT, types: TYPES } = CATALOGUE;
const DOOR = { half: 1.9, deep: 2.4 }, GAP = 0.3, STEP = 0.25;

const STEEL = ['armoury', 'workshop', 'store', 'nod-ops'];
const turned = ([x, y], deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
const isPiece = (m) => /^(screen|panel)-/.test(m);

// where the middle of a model is, seen from its own origin (some game models are far off centre)
const centres = new Map();
export function centre(model) {
  if (!centres.has(model)) {
    const v = scene({ parts: [], props: [{ model, offset: [0, 0], deg: 0, up: 0 }] }).out.flatMap((m) => m.v);
    if (!v.length) throw new Error('no such object: ' + model);
    centres.set(model, [0, 1].map((a) => (Math.min(...v.map((p) => p[a])) + Math.max(...v.map((p) => p[a]))) / 2));
  }
  return centres.get(model);
}

// the walls of a W x D room, door in the middle of the -y wall: which way a unit faces, and where its back goes at distance s along
const walls = (W, D) => ({
  back: { face: 270, from: -W / 2, to: W / 2, at: (s) => [s, D / 2] },
  left: { face: 0, from: -D / 2, to: D / 2, at: (s) => [-W / 2, s] },
  right: { face: 180, from: -D / 2, to: D / 2, at: (s) => [W / 2, s] },
});
const boxOf = (anchor, face, w, d) => {
  const n = turned([1, 0], face), t = turned([0, 1], face);
  const pts = [-w / 2, w / 2].flatMap((a) => [0, d].map((o) => [anchor[0] + n[0] * o + t[0] * a, anchor[1] + n[1] * o + t[1] * a]));
  return [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
};
const hits = (a, b, gap) => a[0] < b[1] + gap && a[1] > b[0] - gap && a[2] < b[3] + gap && a[3] > b[2] - gap;

// first in the order asked; if something will not go in, biggest groups first, so a small one never takes the only big space
export function place(spec) {
  const asked = placeIn(spec, spec.units);
  if (!asked.missed.length) return asked;
  const size = (n) => (UNITS[n]?.middle ? 1000 : (UNITS[n]?.w ?? 0) * (UNITS[n]?.d ?? 0));
  const big = placeIn(spec, [...spec.units].sort((a, b) => size(b.unit) - size(a.unit)));
  return big.missed.length < asked.missed.length ? big : asked;
}

function placeIn(spec, wanted) {
  const [W, D] = spec.size, taken = [], parts = [], props = [], missed = [], placed = [];
  const doorway = [-DOOR.half, DOOR.half, -D / 2, -D / 2 + DOOR.deep];
  const inRoom = (b) => b[0] >= -W / 2 - 0.01 && b[1] <= W / 2 + 0.01 && b[2] >= -D / 2 - 0.01 && b[3] <= D / 2 + 0.01;
  const free = (b, gap) => inRoom(b) && !hits(b, doorway, 0) && taken.every((q) => !hits(b, q, gap));
  for (const { unit, wall } of wanted) {
    const u = UNITS[unit];
    if (!u) { missed.push(unit + ' (not in the catalogue)'); continue; }
    let found = null;
    if (u.middle || (u.middleOk && wall === 'middle')) {   // only tables and desks may stand out in the room
      // as near the middle as it will go, with room to walk round
      const spots = [];
      for (let x = -W / 2; x <= W / 2; x += STEP * 2) for (let y = -D / 2; y <= D / 2; y += STEP * 2) spots.push([x, y]);
      spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
      for (const [x, y] of spots) { const anchor = [x, y + u.d / 2], b = boxOf(anchor, 270, u.w, u.d); if (free(b, 1)) { found = { anchor, face: 270, b }; break; } }
    } else {
      const all = walls(W, D), order = [wall, 'back', 'left', 'right'].filter((n, i, a) => all[n] && a.indexOf(n) === i);
      for (const name of order) {
        const side = all[name];
        // side walls fill from the back corner forward, the back wall from the left
        const run = [];
        for (let s = side.from + u.w / 2; s <= side.to - u.w / 2 + 1e-6; s += STEP) run.push(s);
        if (name !== 'back') run.reverse();
        for (const s of run) { const anchor = side.at(s), b = boxOf(anchor, side.face, u.w, u.d); if (free(b, GAP)) { found = { anchor, face: side.face, b }; break; } }
        if (found) break;
      }
    }
    if (!found) { missed.push(unit + ' (no room for it)'); continue; }
    taken.push(found.b);
    placed.push({ unit, box: found.b, face: found.face });
    const n = turned([1, 0], found.face), t = turned([0, 1], found.face);
    for (const [model, along, out, turn = 0, up = 0] of u.items) {
      const at = [0, 1].map((a) => found.anchor[a] + n[a] * out + t[a] * along);
      if (isPiece(model)) {
        parts.push({ from: 'M01', model, offset: at.map((v) => +v.toFixed(2)), yaw: (((found.face + turn - 270) / 90) % 4 + 4) % 4 });
      } else {
        const deg = ((found.face + turn - (FRONT[model] ?? 0)) % 360 + 360) % 360, off = turned(centre(model), deg);
        props.push({ model, offset: at.map((v, a) => +(v - off[a]).toFixed(2)), deg, up: +up.toFixed(2) });
      }
    }
  }
  parts.unshift({ from: 'M01', model: 'room-' + W + 'x' + D + (STEEL.includes(spec.type) ? 's' : ''), offset: [0, 0], yaw: 0 });
  return { parts, props, placed, missed };
}

// can someone walk from the door to the front of every unit?
export function unreachable(spec, placed) {
  const [W, D] = spec.size, S = 0.4, key = (i, j) => i + ',' + j;
  const blocked = (x, y) => placed.some((p) => x > p.box[0] && x < p.box[1] && y > p.box[2] && y < p.box[3]);
  const nx = Math.floor(W / S), ny = Math.floor(D / S), at = (i, j) => [-W / 2 + (i + 0.5) * S, -D / 2 + (j + 0.5) * S];
  const start = [Math.floor(nx / 2), 0], seen = new Set([key(...start)]), stack = [start];
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < nx && b < ny && !seen.has(key(a, b)) && !blocked(...at(a, b))) { seen.add(key(a, b)); stack.push([a, b]); }
  }
  const cells = [...seen].map((k) => at(...k.split(',').map(Number)));
  return placed.filter((p) => !cells.some(([x, y]) => x > p.box[0] - 0.7 && x < p.box[1] + 0.7 && y > p.box[2] - 0.7 && y < p.box[3] + 0.7)).map((p) => p.unit);
}

export function faults(spec) {
  const out = [], type = TYPES[spec?.type];
  if (!type) return ['type must be one of: ' + Object.keys(TYPES).join(', ')];
  if (!Array.isArray(spec.size) || spec.size.length !== 2 || !spec.size.every((v) => Number.isInteger(v)) || spec.size[0] < 8 || spec.size[0] > 16 || spec.size[1] < 7 || spec.size[1] > 12) return ['size must be [width 8-16, depth 7-12] in whole metres'];
  if (!Array.isArray(spec.units) || spec.units.length < 3) return ['give at least 3 units'];
  const names = spec.units.map((u) => u?.unit);
  for (const n of new Set(names)) {
    if (!UNITS[n]) out.push('"' + n + '" is not a unit');
    else if (names.filter((x) => x === n).length > (UNITS[n].most ?? 2)) out.push('too many of ' + n + ' (at most ' + (UNITS[n].most ?? 2) + ')');
    else if (UNITS[n].only && !UNITS[n].only.includes(spec.type)) out.push('a ' + n + ' does not belong in a ' + spec.type);
  }
  for (const any of type.needs) if (!any.some((n) => names.includes(n))) out.push('a ' + spec.type + ' needs ' + any.join(' or '));
  if (out.length) return out;
  const made = place(spec);
  out.push(...made.missed.map((m) => 'did not fit: ' + m));
  out.push(...unreachable(spec, made.placed).map((u) => 'cannot walk to the ' + u));
  return out;
}

const lessons = () => fs.existsSync(here('rooms/lessons.jsonl')) ? fs.readFileSync(here('rooms/lessons.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const learn = (entry) => fs.appendFileSync(here('rooms/lessons.jsonl'), JSON.stringify({ ...entry, when: new Date().toISOString().slice(0, 16) }) + '\n');

export function prompt(wish, past = lessons()) {
  const liked = past.filter((l) => l.verdict === 'keep').slice(-3), binned = past.filter((l) => l.verdict === 'bin').slice(-8);
  return [
    'You design one room for a military bunker in a war game. It must look like a real room that people use for one purpose.',
    'You only choose the units and which wall each stands on; the code places them so nothing overlaps.',
    'Reply with ONE JSON object only: {"action":"room","title":"short name","type":"...","size":[width,depth],"units":[{"unit":"...","wall":"back|left|right|middle"}]}',
    "the owner's rules for everything built:", ...RULES.map((r) => '- ' + r),
    'The doorway is in the middle of the wall opposite "back". Put the most impressive thing (a big display, a machine) on the back wall.',
    'Fill the walls well but leave space to walk: 5 to 10 units. Do not choose things that make no sense for the room.',
    'Types and what each must have: ' + Object.entries(TYPES).map(([n, t]) => n + ' (' + t.use + '; needs ' + t.needs.map((a) => a.join(' or ')).join(', and ') + ')').join('; '),
    'Units (name: what it is, width x depth in metres): ' + Object.entries(UNITS).map(([n, u]) => n + ': ' + u.what + ', ' + u.w + ' x ' + u.d + (u.only ? ', only for ' + u.only.join('/') : '')).join('; '),
    ...(liked.length ? ['Rooms that were liked: ' + liked.map((l) => JSON.stringify(l.spec)).join(' ')] : []),
    ...(binned.length ? ['Do not repeat these mistakes: ' + binned.map((l) => l.why).join('; ')] : []),
    'The room wanted: ' + wish,
  ].join('\n');
}

export function draw(name, preset) {
  const one = scene(preset), D = preset.size[1], W = preset.size[0], file = here('rooms/pictures/' + name + '.png');
  fs.mkdirSync(here('rooms/pictures'), { recursive: true });
  renderSheet([{ meshes: one.out, eye: [W * 0.12, -D / 2 - 3.5, 8.5], look: [0, D * 0.12, 0.6] }], one.texture, file, 900, 640, [0], 1, 0);
  return file;
}

const free = (base) => { let n = base; for (let i = 2; fs.existsSync(here('preset-library/' + n + '.json')); i++) n = base + '-' + i; return n; };

export async function make(wish, think, by, say = console.log) {
  const talk = [{ role: 'user', content: prompt(wish) }];
  for (let i = 1; i <= 4; i++) {
    const spec = await think(talk);
    if (spec.action === 'unreadable') { say('  the model did not answer: ' + spec.why); break; }
    const why = faults(spec);
    if (why.length) {
      say('  try ' + i + ' refused: ' + why.join('; '));
      learn({ verdict: 'refused', wish, why: why.join('; ') });
      talk.push({ role: 'assistant', content: JSON.stringify(spec) }, { role: 'user', content: 'refused: ' + why.join('; ') + '. If something did not fit, make the room bigger (up to [16,12]) or leave that unit out. Send the whole corrected JSON.' });
      continue;
    }
    const made = place(spec), name = free('room-' + (String(spec.title ?? spec.type).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24).replace(/-$/, '') || spec.type));
    const preset = { id: name, kind: 'room', type: spec.type, title: String(spec.title ?? wish).slice(0, 80), status: 'new', by, made: new Date().toISOString().slice(0, 10), tries: i, size: spec.size, radius: Math.ceil(Math.hypot(...spec.size) / 2), spec, parts: made.parts, props: made.props };
    fs.writeFileSync(here('preset-library/' + name + '.json'), JSON.stringify(preset, null, 1) + '\n');
    say('SAVED ' + name + ' (' + spec.type + ') on try ' + i + ': ' + spec.units.map((u) => u.unit).join(', ') + '. Picture ' + draw(name, preset));
    return name;
  }
  say('GAVE UP on ' + wish);
  return null;
}

export const WISHES = ['Tiberium research lab', 'command room with a war map', 'crew barracks', 'armoury', 'radio and radar room', 'mess room where the crew rest', 'supply store', 'engineers workshop', 'Nod operations room', 'sample analysis lab'];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, arg, why] = process.argv.slice(2);
  if (what === 'keep' || what === 'bin') {
    const file = here('preset-library/' + arg + '.json'), preset = JSON.parse(fs.readFileSync(file, 'utf8'));
    preset.status = what === 'keep' ? 'kept' : 'binned';
    fs.writeFileSync(file, JSON.stringify(preset, null, 1) + '\n');
    learn({ verdict: what, name: arg, spec: preset.spec, why: why ?? '' });
    console.log(arg + ' ' + preset.status);
  } else if (what === 'batch' || what === 'make') {
    const model = await driver(process.env.OLLAMA_HOST_URL ?? 'http://127.0.0.1:11434', quick, process.env, console.log);
    console.log('MODEL: ' + model.name);
    const wishes = what === 'make' ? [arg] : Array.from({ length: +arg || 4 }, (_, i) => WISHES[i % WISHES.length]);
    for (const wish of wishes) { console.log('WISH: ' + wish); await make(wish, model.think, model.name); }
  } else console.log('usage: node room-lab.mjs batch <n> | make "<wish>" | keep <name> | bin <name> "why"');
}
