// idea.mjs (8 Dec 2026, the owner: "see if Qwen4 can do what you are doing so we can task it with a ton of ideas").
//   node idea.mjs "a ruined watch tower"          one idea
//   node idea.mjs --file ideas.txt                one idea a line
// The model writes the structure as blocks and ramps, code refuses what breaks the rules and says why, the model tries again.
// Passing ones are saved to shapes/ and landmarks/ (usable on maps) and drawn in ideas/IDEAS.html. Nothing is seen in game.
import fs from 'node:fs';
import { RULES } from './rules.mjs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { problems, draw, highest, LOOKS, PROPS, LIMITS } from './shape-check.mjs';
import { kindOf } from './shapes.mjs';
import { driver, QWEN } from './ai-build.mjs';
import { expand } from './shape-expand.mjs';
import { guide } from './guide.mjs';
import { research, asContext } from './web-ideas.mjs';
import { rulesFile } from './tactics.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const TRIES = 6;

// 8 Dec: left to think, Qwen wrote 45,000 characters of thought and never answered. Thinking off: an answer in about 36 s.
export const quick = (url, options, send = fetch) => send(url, url.endsWith('/v1/chat/completions') ? { ...options, body: JSON.stringify({ ...JSON.parse(options.body), chat_template_kwargs: { enable_thinking: false }, max_tokens: 7000, temperature: JSON.parse(options.body).messages?.length > 1 ? 0.7 : 0.4 }) } : options);   // warmer after a refusal: at 0.2 the same design came back word for word
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';

// --plan: first the model thinks the design out in words (thinking on, with a limit), then writes the blocks with thinking off.
export async function plan(idea, send = fetch, say = console.log) {
  const content = 'Plan a structure for a multiplayer shooter with tanks: ' + idea + '. In at most 150 words say: its size in metres, each level or room, how players get in and up (they cannot jump: ramps and doorways), where they take cover and shoot from, and what makes it look like the real thing. Plain text, no JSON, no code.';
  for (const thinking of [true, false]) {
    try {
      const r = await send(QWEN.url + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(thinking ? 240000 : 120000),
        body: JSON.stringify({ model: QWEN.model, stream: false, temperature: 0.6, max_tokens: thinking ? 5000 : 800, chat_template_kwargs: { enable_thinking: thinking }, messages: [{ role: 'user', content }] }) });
      const text = (await r.json()).choices?.[0]?.message?.content?.trim();
      if (text) return { text: text.slice(0, 1500), thought: thinking };
      say('  the plan came back empty' + (thinking ? ' (thought too long): asking again without thinking' : ''));
    } catch (e) { say('  planning failed: ' + e.message); }
  }
  return { text: '', thought: false };
}

export const PROMPT = (idea, brief = '') => [
  'You design one structure for a multiplayer shooter with tanks. Reply with ONE JSON object and nothing else:',
  '{"action":"shape","title":"...","use":"what players do with it","vehicles":false,"parts":[...],"props":[["dsp_srcrate",x,y]]}',
  'Metres. x is length, y is width, z is up, 0,0 is the middle, the ground is z 0.',
  'A part is a block {"x":[low,high],"y":[low,high],"z":[bottom,top],"look":"concrete"} or a ramp, the same with "up":"+x" (or -x, +y, -y): its top climbs from z bottom to z top in that direction.',
  'Limits: x within ' + LIMITS.x + ', y within ' + LIMITS.y + ', z up to ' + LIMITS.z + ', at most ' + LIMITS.parts + ' parts. looks: ' + Object.keys(LOOKS).join(', ') + '. props: ' + PROPS.join(', ') + '.',
  "the owner's rules for everything built:", ...RULES.map((r) => '- ' + r),
  'Rules: nothing floats. Players cannot jump, so every floor needs a ramp (length at least height / 0.45, width 1.5+) and every room a doorway (1.5 wide, 2.2 high or more).',
  'Two short forms, USE THEM: a room is ONE part {"room":true,"x":..,"y":..,"z":[floor,top],"doors":["-x","+y"],"look":"brick"} (walls, doorways and roof are made for you; add "stand":true if players go up on its roof, and give a ramp to it, ramp top = room top + 0.3).',
  'A raised floor is ONE block with "rails":true (a low wall round it, left open where a ramp ends against its edge).',
  'Mark other roofs nobody stands on with "roof":true. For vehicles set "vehicles":true: ramps 6 m wide, length at least height / 0.31, 5.5 clear under anything driven under.',
  'Use at most 40 parts and never repeat one. Make it look like the idea: several parts, more than one level or room where it fits, a few props that belong there.',
  'Example (a small firing deck): {"action":"shape","title":"Firing deck","use":"shoot from cover","parts":[{"x":[0,8],"y":[-3,3],"z":[0,3],"rails":true,"look":"concrete"},{"x":[-8,0],"y":[-1.5,1.5],"z":[0,3],"up":"+x","look":"concrete"}],"props":[["dsp_sandbags",6,0]]}',
  'The idea: ' + idea,
  ...(brief ? ['Build exactly this plan: ' + brief] : []),
].join('\n');

const CLIMBS = /\b(climb|walkway|platform|nest|stilts|footbridge|firing roof|on top)/i;
export const slug =(title) => 'ai-' + (title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 28).replace(/-$/, '') || 'shape');
const free = (base) => { let n = base; for (let i = 2; fs.existsSync(here('shapes/' + n + '.json')) || fs.existsSync(here('landmarks/' + n + '.json')); i++) n = base + '-' + i; return n; };

// try it on the real base map, so a saved idea can be used straight away
async function fits(name, recipe) {
  const L = await import('./landmarks.mjs'), { problems: mapProblems, BASE } = await import('./vary-map.mjs'), { shape } = await import('./base-shape.mjs');
  const kind = 'shape ' + name;
  L.KINDS[kind] = kindOf(name, recipe);
  const base = shape(JSON.parse(fs.readFileSync(here('designs/' + BASE + '.design.json'), 'utf8'))).design;
  let why = 'no free site';
  // not on the middle line: there a one-off shape would favour one team
  for (const site of Object.keys(L.SITES).filter((s) => !L.MIDDLE[s])) {
    try {
      const d = L.addLandmark(base, { title: recipe.title, kind, site, numbers: {} });
      const bad = [...mapProblems(d), ...L.landmarkProblems(d)];
      if (!bad.length) return { kind, site };
      why = bad.join('; ');
    } catch (e) { why = e.message; }
  }
  throw new Error('too big or in the way on the map (' + why + '): make it smaller');
}

export async function make(idea, think, place = fits, say = console.log, brief = '', helper = null) {
  const first = PROMPT(idea, brief) + (helper?.job ? '\n' + helper.job : '');
  const talk = [{ role: 'user', content: first }], refusals = [], tried = [];
  for (let i = 1; i <= TRIES; i++) {
    const step = await think(talk);
    const built = expand(step);
    let why = step.action === 'unreadable' ? ['the reply could not be read: one JSON object only'] : problems(built);
    if (!why.length && CLIMBS.test(idea) && highest(built) < 2) why = ['the idea needs somewhere to go up to: give a raised block with "rails":true, 2 m or higher, and a ramp that ends against its edge'];
    if (!why.length) {
      const { action, ...recipe } = built, name = free(slug(recipe.title));
      try { const where = await place(name, recipe); return { idea, name, recipe, where, tries: i, refusals, tried }; } catch (e) { why = [e.message]; }
    }
    say('  try ' + i + ' refused: ' + why.join('; '));
    tried.push({ step, why });
    refusals.push(why.join('; '));
    const known = helper?.failed(why.join('; '), 'try ' + i);
    // twice the same refusal: it is stuck on its own design, so start clean and say what to avoid
    if (known?.count === 2) { talk.length = 0; talk.push({ role: 'user', content: first + '\nAn earlier design was refused: ' + why.join('; ') + '\n' + known.hint + '\nStart again with a simpler design.' }); continue; }
    if (known?.stuck) { say('  stuck: the same refusal three times'); return { idea, tries: i, refusals, tried }; }
    talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: (known?.hint ? known.hint + '\n' : '') + 'refused: ' + why.join('; ') + '\nChange the design so that is fixed (do not send the same one again) and send the whole JSON.' });
  }
  return { idea, tries: TRIES, refusals, tried };
}

// a drawing from one corner, so a person can judge the idea without starting the game
export function picture(recipe) {
  const faces = [];
  draw(recipe, (texture, corners) => faces.push({ texture, corners }));
  const flat = ([x, y, z]) => [(x - y) * 0.87, (x + y) * 0.5 - z];
  const all = faces.flatMap((f) => f.corners.map(flat));
  const min = [0, 1].map((a) => Math.min(...all.map((p) => p[a])) - 1), size = [0, 1].map((a) => Math.max(...all.map((p) => p[a])) + 1 - min[a]);
  const tone = { 'atr_wall.tga': 150, 'cht_cplateflr.tga': 185, 'l01-metal-dark.tga': 90, 'l01-brick.tga': 125, 'l05_gravel.tga': 170, 'cht_steel_1.tga': 110, 'lv8_flr3.tga': 160 };
  const hue = (t) => (t === 'l01-brick.tga' ? [1.2, 0.8, 0.65] : [1, 1, 1.05]);
  const depth = (f) => f.corners.reduce((s, [x, y, z]) => s + x + y + z, 0) / f.corners.length;
  const polys = faces.sort((a, b) => depth(a) - depth(b)).map((f) => {
    const side = Math.abs(f.corners[0][0] - f.corners[2][0]) < 0.01 ? 0.75 : Math.abs(f.corners[0][1] - f.corners[2][1]) < 0.01 ? 0.9 : 1.1;
    const c = hue(f.texture).map((k) => Math.min(255, Math.round((tone[f.texture] ?? 140) * k * side)));
    return '<polygon points="' + f.corners.map((p) => flat(p).map((v) => v.toFixed(2)).join(',')).join(' ') + '" fill="rgb(' + c.join(',') + ')" stroke="#222" stroke-width="0.05"/>';
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + [...min, ...size].map((v) => v.toFixed(1)).join(' ') + '" width="560">' + polys.join('') + '</svg>';
}

const clean = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, name === '--page' ? 2 : 1).at(-1); };
  const planning = !!flag('--plan'), page = flag('--page') ?? 'IDEAS';
  const ideas = args[0] === '--file' ? fs.readFileSync(here(args[1] ?? 'ideas.txt'), 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')) : [args.join(' ')].filter(Boolean);
  if (!ideas.length) { console.log('usage: node idea.mjs "an idea"  or  node idea.mjs --file ideas.txt'); process.exit(1); }
  let swapped = false;
  const start0 = () => driver(PC, quick, process.env, (line) => { swapped = true; console.log(line); });
  const model = await start0();
  console.log('MODEL: ' + model.name);
  for (const dir of ['shapes', 'landmarks', 'ideas']) fs.mkdirSync(here(dir), { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' '), done = [];
  for (const idea of ideas) {
    console.log('IDEA: ' + idea);
    swapped = false;
    const start = Date.now(), brief = planning ? await plan(idea) : null;
    // look the idea up first, unless WEB=off
    const helper = guide('02'), designer = await start0();
    const got = process.env.WEB === 'off' ? null : await research(designer, idea);
    helper.job = [helper.job ?? '', rulesFile(), got?.text ? asContext(got) : ''].join('\n');
    const r = await make(idea, designer.think, fits, console.log, brief?.text, helper);
    r.sources = got?.sources;
    // every refused design is kept: it is the evidence a script fix is tested against
    if (r.tried?.length) { fs.mkdirSync(here('trainer/refused'), { recursive: true }); fs.writeFileSync(here('trainer/refused/' + Date.now() + '.json'), JSON.stringify({ idea, saved: r.name ?? null, tried: r.tried })); }
    r.plan = brief?.text; r.thought = brief?.thought;
    r.by = swapped ? 'gpt-oss' : model.name;
    r.minutes = +((Date.now() - start) / 60000).toFixed(1);
    if (r.name) {
      fs.writeFileSync(here('shapes/' + r.name + '.json'), JSON.stringify(r.recipe, null, 1));
      fs.writeFileSync(here('landmarks/' + r.name + '.json'), JSON.stringify({ title: r.name.replace(/-/g, ' '), kind: r.where.kind, site: r.where.site, use: String(r.recipe.use ?? r.recipe.title).slice(0, 200), numbers: {}, idea: true, by: r.by, made: new Date().toISOString().slice(0, 10), status: 'new' }, null, 1));   // idea: only used when a job names it
    }
    console.log(r.name ? '  SAVED ' + r.name + ' (' + r.tries + ' tries, ' + r.minutes + ' min)' : '  GAVE UP after ' + r.tries + ' tries');
    done.push(r);
    // written after every idea, so a long batch can be read while it runs
    fs.writeFileSync(here('ideas/' + page + '.md'), ['# Ideas ' + stamp + ', ' + model.name, '', ...done.map((q) => '- ' + (q.name ? 'SAVED ' + q.name : 'FAILED') + ': ' + q.idea + ' (' + q.tries + ' tries, ' + q.minutes + ' min, ' + q.by + ')' + (q.name ? '' : '\n  last refusal: ' + q.refusals.at(-1)))].join('\n') + '\n');
    fs.writeFileSync(here('ideas/' + page + '.html'), '<!doctype html><meta charset="utf-8"><title>Ideas</title><body style="font-family:sans-serif;background:#ddd"><h1>' + clean(model.name) + ' ideas, ' + stamp + '</h1><p>Drawings, not game pictures.</p>'
      + done.filter((q) => q.name).map((q) => '<h2>' + clean(q.name) + '</h2><p>Asked: ' + clean(q.idea) + '</p>' + (q.plan ? '<p><i>' + clean(q.plan) + '</i></p>' : '') + picture(q.recipe)).join(''));
  }
  if (!done.some((q) => q.name)) process.exitCode = 1;
  console.log('FINISHED: ' + done.filter((q) => q.name).length + ' of ' + done.length + ' saved. See ideas/' + page + '.html');
}
