// entrance-lab.mjs (8 Dec 2026). the owner: "get the logic, get the plans, learn how to do these and have the AI build them to learn".
// The local model designs a cave mouth from the plans read off the game's own maps; the code refuses what breaks a rule and
// remembers why, so the next one is better. Saved in entrances/made/, pictured in entrances/pictures/.
//   node entrance-lab.mjs batch <n> | make "<wish>" | keep <name> | bin <name> "why"
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSheet } from './house-view.mjs';
import { scene } from './preset-view.mjs';
import { driver } from './ai-build.mjs';
import { RULES } from './rules.mjs';
import { quick } from './idea.mjs';
import { PLANS } from './entrance-frames.mjs';
import { THINGS, SIZE } from './entrance-things.mjs';
import { portals, OPENING } from './cave-portal.mjs';
import { frameGaps } from './frame-gaps.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export { THINGS };
export const LANE = OPENING.half + 1;   // nothing stands nearer the middle than this: tanks drive in

const lessonFile = here('entrances/lessons.jsonl');
export const lessons = () => (fs.existsSync(lessonFile) ? fs.readFileSync(lessonFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const learn = (l) => fs.appendFileSync(lessonFile, JSON.stringify(l) + '\n');

const within = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi;
// the same things in much the same places is the same entrance again
const layout = (s) => (s.dress ?? []).map((d) => d.thing + d.side).sort().join();
export const made = () => (fs.existsSync(here('entrances/made')) ? fs.readdirSync(here('entrances/made')).map((f) => JSON.parse(fs.readFileSync(here('entrances/made/' + f), 'utf8'))).filter((m) => m.status !== 'binned') : []);

export function faults(s, others = []) {
  const out = [], plan = PLANS[s.style];
  if (!plan) return ['"style" is one of ' + Object.keys(PLANS).join(', ')];
  if (plan.texture) {
    if (!within(s.width, 10, 12.6)) out.push('"width" is 10 to 12.6, or a tank does not fit the frame or the frame leaves the mouth');
    if (!within(s.height, 5, 6.2)) out.push('"height" is 5 to 6.2');
    if (!within(s.post, ...plan.post)) out.push('a ' + s.style + ' post is ' + plan.post.join(' to ') + ' thick');
    if (!within(s.lean ?? 0, ...plan.lean)) out.push('a ' + s.style + ' post leans ' + plan.lean.join(' to '));
    if (!['none', 'one', 'both'].includes(s.lamps)) out.push('"lamps" is none, one or both');
    if (s.style !== 'timber' && s.lamps === 'none') out.push('the game puts lamps at its ' + s.style + ' mouths');
    if ((s.width ?? 0) / 2 + (s.post ?? 0) > OPENING.half + 0.6) out.push('the posts stand outside the mouth: make it narrower or the posts thinner');
  }
  // the owner's rule: not one gap round a frame
  if (plan.texture && !out.length && frameGaps(s).length) out.push('there is open space round this frame: use a width, height and lean closer to the stock ones');
  const dress = Array.isArray(s.dress) ? s.dress : null;
  if (!dress) return [...out, '"dress" is a list (it may be empty)'];
  if (dress.length > 8) out.push('at most 8 things, or it is a rubbish tip');
  for (const d of dress) {
    if (!THINGS[d.thing]) out.push('"thing" is one of ' + Object.keys(THINGS).join(', '));
    if (!['left', 'right'].includes(d.side)) out.push('"side" is left or right');
    if (!within(d.off, LANE, 13)) out.push((d.thing ?? 'a thing') + ' must be ' + LANE + ' to 13 m from the middle: nearer is in the way of tanks, further is lost');
    if (!within(d.out, 1.5, 8)) out.push((d.thing ?? 'a thing') + ' stands 1.5 to 8 m out from the rock');
  }
  // say which two and what would do, or a small model moves them about blindly
  dress.forEach((a, i) => dress.slice(i + 1).forEach((b) => {
    const need = (SIZE[a.thing] ?? 1) + (SIZE[b.thing] ?? 1), apart = Math.hypot(a.off - b.off, a.out - b.out);
    if (a.side === b.side && apart < need) out.push('the ' + a.thing + ' and the ' + b.thing + ' on the ' + a.side + ' are inside each other (' + apart.toFixed(1) + ' m apart, need ' + need.toFixed(1) + '): put one on the other side, or out ' + Math.min(8, Math.min(a.out, b.out) + need).toFixed(1) + ' and the other out ' + Math.min(a.out, b.out));
  }));
  if ((s.style === 'bare' || s.style === 'concrete') && !['left', 'right'].every((side) => dress.some((d) => d.side === side && /rock|boulder/.test(d.thing)))) out.push('a ' + s.style + ' mouth in the game has a boulder each side');
  if (dress.length && others.some((o) => layout(o) === layout(s))) out.push('the same things on the same sides as an entrance already made: choose others, and think what belongs at THIS one');
  return out;
}

export function prompt(wish, past = lessons()) {
  const liked = past.filter((l) => l.verdict === 'keep').slice(-3), binned = past.filter((l) => l.verdict === 'bin').slice(-8), refused = past.filter((l) => l.verdict === 'refused').slice(-6);
  return [
    'You design the way into a cave for a war game. Tanks drive in. The rock face with its arched mouth (14 m wide, 7.6 m high) is already there.',
    'You choose the frame that stands in the mouth and what lies beside it. Copy how the game itself does it:',
    ...Object.entries(PLANS).map(([n, p]) => '- ' + n + ' (for ' + p.suits + '): ' + p.plan + (p.post ? ' post ' + p.post.join('-') + ' m, lean ' + p.lean.join('-') + ' m.' : '')),
    'Reply with ONE JSON object only: {"action":"entrance","title":"short name","style":"timber|concrete|steel|bare","width":11,"height":5.5,"post":0.7,"lean":0.5,"lamps":"none|one|both","dress":[{"thing":"' + Object.keys(THINGS).join('|') + '","side":"left|right","off":9,"out":3}]}',
    'width and height are the clear opening of the frame. off is metres from the middle of the mouth (' + LANE + ' to 13), out is metres out from the rock (1.5 to 8).',
    'It must make sense: only things that belong there, in small groups, not a row and not a pile.',
    "the owner's rules for everything built:", ...RULES,
    'Things reach this far from their middle: ' + Object.entries(SIZE).map(([n, r]) => n + ' ' + r + ' m').join(', ') + '. Two on the same side are at least both of those apart.',
    ...(liked.length ? ['Entrances that were liked: ' + liked.map((l) => JSON.stringify(l.spec)).join(' ')] : []),
    ...(binned.length || refused.length ? ['Do not repeat these mistakes: ' + [...new Set([...binned, ...refused].map((l) => l.why))].join('; ')] : []),
    ...(made().length ? ['Already made, do something different: ' + made().map((m) => m.style + ' with ' + (layout(m) || 'nothing')).join('; ')] : []),
    'The entrance wanted: ' + wish,
  ].join('\n');
}

// the mouth and its frame alone, on flat ground, for a quick picture
export function draw(spec, file) {
  const meshes = new Map();
  const add = (group, passes, pts, want, light) => {
    const tex = passes[0].tex;
    const m = meshes.get(tex) ?? meshes.set(tex, { v: [], t: [], names: [tex], uv: [], light: [] }).get(tex);
    const [a, b, c] = pts, u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const order = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? [a, c, b] : [a, b, c];
    const at = m.v.length;
    for (const p of order) { m.v.push(p); m.uv.push(passes[0].uv(p, n)); const s = light(p); m.light.push([s, s, s]); }
    m.t.push([at, at + 1, at + 2]);
  };
  const hall = { portal: true, min: [0, -14], max: [30, 14], front: spec };
  const roof = (c, x, y) => 6.5 + 4.5 * Math.sqrt(Math.max(0, 1 - (y / 14) ** 2));
  portals([hall], { add, roof, rock: 'l03_lvrock.tga' });
  for (const [x0, x1, tex] of [[-22, 0, 'l01-harddirt.tga'], [0, 12, 'l01-harddirt.tga']]) {
    add('G', [{ tex, uv: (p) => [p[0] / 6, p[1] / 6] }], [[x0, -18, -0.05], [x1, -18, -0.05], [x1, 18, -0.05]], [0, 0, 1], () => 0.8);
    add('G', [{ tex, uv: (p) => [p[0] / 6, p[1] / 6] }], [[x0, -18, -0.05], [x1, 18, -0.05], [x0, 18, -0.05]], [0, 0, 1], () => 0.8);
  }
  for (const t of [[[12, -16, -0.1], [12, 16, -0.1], [12, 16, 12]], [[12, -16, -0.1], [12, 16, 12], [12, -16, 12]]]) add('B', [{ tex: 'l03_lvrock.tga', uv: (p) => [p[1] / 8, p[2] / 8] }], t, [-1, 0, 0], () => 0.18);
  const placed = scene({ parts: [], props: spec.dress.map((d, i) => ({ model: THINGS[d.thing], offset: [-d.out, d.side === 'left' ? d.off : -d.off], deg: (i * 67) % 360, up: 0 })) });
  const rock = [...meshes.values()].map((m) => ({ v: m.v, t: m.t, names: m.names, layers: [{ texture: m.names[0], uvs: m.uv }], light: m.light }));
  renderSheet([{ meshes: [...rock, ...placed.out], eye: [-24, 8, 6], look: [0, 0, 4.5] }], placed.texture, file, 900, 580, [0], 1, 0);
}

const free = (name) => { let n = name, i = 2; while (fs.existsSync(here('entrances/made/' + n + '.json'))) n = name + '-' + i++; return n; };
export async function make(wish, think, by, say = console.log) {
  const talk = [{ role: 'user', content: prompt(wish) }];
  for (let i = 1; i <= 4; i++) {
    const spec = await think(talk);
    if (spec.action === 'unreadable') { say('  the model did not answer: ' + spec.why); break; }
    const why = faults(spec, made());
    if (why.length) {
      say('  try ' + i + ' refused: ' + why.join('; '));
      learn({ verdict: 'refused', wish, why: why.join('; ') });
      talk.push({ role: 'assistant', content: JSON.stringify(spec) }, { role: 'user', content: 'refused: ' + why.join('; ') + '. Send the whole corrected JSON.' });
      continue;
    }
    fs.mkdirSync(here('entrances/made'), { recursive: true });
    fs.mkdirSync(here('entrances/pictures'), { recursive: true });
    const name = free(String(spec.title ?? spec.style).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || spec.style);
    const { action, ...kept } = spec;
    fs.writeFileSync(here('entrances/made/' + name + '.json'), JSON.stringify({ id: name, wish, by, status: 'new', made: new Date().toISOString().slice(0, 10), tries: i, ...kept }, null, 1) + '\n');
    draw(spec, here('entrances/pictures/made-' + name + '.png'));
    say('  made ' + name + ' (' + spec.style + ', try ' + i + ')');
    return name;
  }
  return null;
}

export const WISHES = [
  'the way into an old mine', 'the way into an army ammunition store', 'the way into a Tiberium research laboratory', 'the mouth of a natural cave in a wild hillside',
  'a guarded checkpoint tunnel on the way to the base', 'an abandoned digging with things left outside', 'the entrance to an underground power plant', 'a smugglers cave',
];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, arg, why] = process.argv.slice(2);
  if (what === 'keep' || what === 'bin') {
    const file = here('entrances/made/' + arg + '.json'), made = JSON.parse(fs.readFileSync(file, 'utf8'));
    made.status = what === 'keep' ? 'kept' : 'binned';
    fs.writeFileSync(file, JSON.stringify(made, null, 1) + '\n');
    const { id, wish, by, status, tries, ...spec } = made;
    learn({ verdict: what, name: arg, spec, why: why ?? '' });
    console.log(arg + ' ' + made.status);
  } else if (what === 'batch' || what === 'make') {
    const model = await driver(process.env.OLLAMA_HOST_URL ?? 'http://127.0.0.1:11434', quick, process.env, console.log);
    console.log('MODEL: ' + model.name);
    const wishes = what === 'make' ? [arg] : Array.from({ length: +arg || 4 }, (_, i) => WISHES[i % WISHES.length]);
    for (const wish of wishes) { console.log('WISH: ' + wish); await make(wish, model.think, model.name); }
  } else console.log('usage: node entrance-lab.mjs batch <n> | make "<wish>" | keep <name> | bin <name> "why"');
}
