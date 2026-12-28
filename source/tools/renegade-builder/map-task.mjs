// map-task.mjs (8 Dec 2026). the owner: "teach the AI so it can do these kind of things and have it task to build the map".
// The local model plans a whole map from what has been taught (places, cave mouths, what stands inside a cave); the code makes
// it, builds it, runs the map checks, and gives back what failed so the model can try again. Every refusal and failure is kept
// as a lesson for the next map. Nothing is installed.
//   node map-task.mjs "<what the map should be>"      node map-task.mjs verdict <map> keep|bin "why"
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { driver } from './ai-build.mjs';
import { RULES } from './rules.mjs';
import { quick } from './idea.mjs';
import { vary, BASE } from './vary-map.mjs';
import { presets, addWhereFree, SITES } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { THEMES } from './themes.mjs';
import { made as fronts } from './entrance-lab.mjs';
import { spotView } from './spot-view.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const read = (p) => JSON.parse(fs.readFileSync(here(p), 'utf8').replace(/^﻿/, ''));
const SEED = 41;

// what may stand inside a cave, by the word the model uses
export const INSIDE = {
  checkpoint: { says: 'a guarded wall and gate across the cave, barbed wire and sandbags', preset: { inside: 'ai-cave-cave-checkpoint', dress: 'mine' } },
  laboratory: { says: 'a Tiberium research room against one wall, tanks pass its door', preset: { room: 'room-cave-lab', dress: 'military' } },
  mine: { says: 'a mine track, props and spoil', preset: { dress: 'mine' } },
  stores: { says: 'army stores along the walls', preset: { dress: 'military' } },
};
// places made by hand and checked; the loose "shape" experiments are left out until they have been looked at
export const menu = () => presets().filter((p) => !/^shape /.test(p.kind) && p.status !== 'no' && !p.byTask && p.kind !== 'open cave');

// what the owner has said, which every map must follow
export { RULES };

const lessonFile = here('map-tasks/lessons.jsonl');
export const lessons = () => (fs.existsSync(lessonFile) ? fs.readFileSync(lessonFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const learn = (l) => { fs.mkdirSync(here('map-tasks'), { recursive: true }); fs.appendFileSync(lessonFile, JSON.stringify(l) + '\n'); };

export function faults(s) {
  const out = [], names = menu().map((p) => p.name), ways = fronts().map((f) => f.id);
  if (!THEMES[s.theme]) out.push('"theme" is one of ' + Object.keys(THEMES).join(', '));
  if (!['day', 'dusk', 'night'].includes(s.time)) out.push('"time" is day, dusk or night');
  const places = Array.isArray(s.places) ? s.places : [];
  if (places.length < 2 || places.length > 4) out.push('"places" lists 2 to 4 names');
  for (const n of places.filter((n) => !names.includes(n))) out.push('there is no place called "' + n + '": choose from the list');
  if (new Set(places).size !== places.length) out.push('a place is listed twice');
  if (!s.cave) out.push('"cave" is wanted: {"site":"north|south","front":"<a mouth from the list>","inside":"<' + Object.keys(INSIDE).join('|') + '>"}');
  else {
    if (!['north', 'south'].includes(s.cave.site)) out.push('"cave.site" is north or south');
    if (!ways.includes(s.cave.front)) out.push('"cave.front" is one of ' + ways.join(', '));
    if (!INSIDE[s.cave.inside]) out.push('"cave.inside" is one of ' + Object.keys(INSIDE).join(', '));
  }
  return out;
}

export function prompt(wish, past = lessons()) {
  const liked = past.filter((l) => l.verdict === 'keep').slice(-2), wrong = past.filter((l) => l.verdict !== 'keep').slice(-8);
  return [
    'You plan one multiplayer map for a war game between two bases (west and east). You choose; the code builds and tests.',
    'Rules:', ...RULES.map((r) => '- ' + r),
    'Themes: ' + Object.keys(THEMES).join(', ') + '. Times: day, dusk, night.',
    'Places (name | where it usually goes | what it is for):', ...menu().map((p) => p.name + ' | ' + p.site + ' | ' + p.use),
    'One drive-through cave of your own. Its mouths (name | style | made for):', ...fronts().map((f) => f.id + ' | ' + f.style + ' | ' + f.wish),
    'What can stand inside it: ' + Object.entries(INSIDE).map(([n, i]) => n + ' (' + i.says + ')').join('; ') + '. The mouth must suit what is inside.',
    'Reply with ONE JSON object only: {"action":"map","title":"short name","theme":"...","time":"day","places":["name","name"],"cave":{"site":"north","front":"mouth name","inside":"checkpoint"},"why":"one sentence"}',
    'The cave takes a whole corner (north or south). A place that is only for that corner then cannot be used: the waterfall is only north, so with it the cave goes south.',
    ...(liked.length ? ['Maps that were liked: ' + liked.map((l) => JSON.stringify(l.spec)).join(' ')] : []),
    ...(wrong.length ? ['Learn from these: ' + [...new Set(wrong.map((l) => l.why))].join('; ')] : []),
    'The map wanted: ' + wish,
  ].join('\n');
}

// the next free name: every build gets a new one
export const nextName = () => { let n = 1; while (fs.existsSync(here('designs/ai-task-' + n + '.design.json')) || fs.existsSync(here('landmarks/ai-task-' + n + '-cave.json'))) n++; return 'ai-task-' + n; };

export function caveFile(name, cave) {
  const way = fronts().find((f) => f.id === cave.front);
  const file = { title: name + ' cave', kind: 'open cave', site: cave.site, use: 'a cave with a ' + way.style + ' mouth and ' + INSIDE[cave.inside].says, numbers: {}, front: cave.front, byTask: name, ...INSIDE[cave.inside].preset };
  fs.writeFileSync(here('landmarks/' + name + '-cave.json'), JSON.stringify(file, null, 1) + '\n');
  return name + '-cave';
}

// Which places will not go beside the cave, and which would? A bare refusal leaves a small model guessing, so say both.
export function room(cave, places) {
  const all = presets(), find = (n) => all.find((p) => p.name === n);
  let d = shape(read('designs/' + BASE + '.design.json')).design;
  const placed = [], misfit = [];
  for (const name of [cave, ...places]) {
    try { d = addWhereFree(d, find(name)); placed.push(name); } catch { misfit.push(name); }
  }
  const fit = misfit.length ? menu().map((p) => p.name).filter((n) => !placed.includes(n) && !misfit.includes(n)).filter((n) => { try { addWhereFree(d, find(n)); return true; } catch { return false; } }) : [];
  return { placed, misfit, fit };
}

// does it all fit on the map? The same code that makes the design, without writing it
function fits(spec, name) {
  const cave = caveFile(name, spec.cave), landmarks = [cave, ...spec.places].join(',');
  const undo = (why) => { fs.rmSync(here('landmarks/' + cave + '.json')); return { why }; };
  const { placed, misfit, fit } = room(cave, spec.places);
  if (misfit.length) return undo('no room for ' + misfit.join(', ') + ' once ' + placed.join(', ') + (placed.length > 1 ? ' are' : ' is') + ' down (cave in the ' + spec.cave.site + '). Places that would still fit: ' + (fit.join(', ') || 'none') + '. Swap to one of those, or move the cave to the ' + (spec.cave.site === 'north' ? 'south' : 'north'));
  try { vary(read('designs/' + BASE + '.design.json'), SEED, { theme: spec.theme, time: spec.time, landmarks }); return { landmarks }; }
  catch (e) { return undo('it does not fit: ' + e.message.slice(0, 200)); }
}

const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: here('.'), encoding: 'utf8', timeout: 1800000, maxBuffer: 1 << 26 }); return { ok: r.status === 0, text: (r.stdout ?? '') + (r.stderr ?? '') }; };

export function build(name, spec, landmarks) {
  const made = run(['vary-map.mjs', 'make', name, 'landmarks=' + landmarks, 'seed=' + SEED, 'theme=' + spec.theme, 'time=' + spec.time]);
  if (!made.ok) return { ok: false, why: 'the design failed: ' + made.text.trim().split('\n').at(-1).slice(0, 200) };
  const built = run(['proving-ground.mjs', 'build', name]);
  if (!built.ok) return { ok: false, why: 'the build failed: ' + built.text.trim().split('\n').slice(-3).join(' ').slice(0, 300) };
  const checked = run(['run-map-checks.mjs', name, '..\\map-system\\out\\' + name + '-r1\\C&C_Peniswar.mix', '--report']);
  const lines = checked.text.split('\n').filter((l) => /MAP CHECKS|FAIL/.test(l)).map((l) => l.trim());
  const failed = lines.filter((l) => /FAIL/.test(l));
  return { ok: checked.ok && !failed.length, lines, why: failed.slice(0, 4).join('; ') || (checked.ok ? '' : 'the checks did not run') };
}

// one picture of each place on the west side
export function pictures(name) {
  const d = read('designs/' + name + '.design.json'), out = [];
  fs.mkdirSync(here('map-tasks/pictures'), { recursive: true });
  for (const l of d.landmarks ?? []) {
    const [x, y] = SITES[l.site], file = here('map-tasks/pictures/' + name + '-' + out.length + '.png');
    spotView(d, file, [x - 52, y - 14, 18], [x, y, 5]);
    out.push({ title: l.title, file });
  }
  return out;
}

export async function task(wish, think, by, say = console.log, make = build) {
  const talk = [{ role: 'user', content: prompt(wish) }];
  for (let i = 1; i <= 5; i++) {
    const name = nextName();   // a build that failed has taken its name: every build gets a new one
    const spec = await think(talk);
    if (spec.action === 'unreadable') { say('  the model did not answer: ' + spec.why); return null; }
    let why = faults(spec).join('; '), landmarks;
    if (!why) ({ why, landmarks } = fits(spec, name));
    if (!why) {
      say('  try ' + i + ': building ' + name + ' (' + spec.theme + ', ' + spec.places.join(', ') + ', cave ' + spec.cave.site + ' ' + spec.cave.front + '/' + spec.cave.inside + ')');
      const result = make(name, spec, landmarks);
      for (const l of result.lines ?? []) say('    ' + l);
      if (result.ok) {
        fs.mkdirSync(here('map-tasks'), { recursive: true });
        fs.writeFileSync(here('map-tasks/' + name + '.json'), JSON.stringify({ name, wish, by, tries: i, made: new Date().toISOString().slice(0, 10), spec, checks: result.lines }, null, 1) + '\n');
        say('MADE ' + name);
        return name;
      }
      why = result.why;
    }
    say('  try ' + i + ' refused: ' + why);
    learn({ verdict: 'refused', wish, why });
    talk.push({ role: 'assistant', content: JSON.stringify(spec) }, { role: 'user', content: 'refused: ' + why + '. Change what caused it, keep what was asked for, and send the whole JSON again.' });
  }
  return null;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, name, verdict, why] = process.argv.slice(2);
  if (what === 'verdict') {
    learn({ verdict, name, spec: read('map-tasks/' + name + '.json').spec, why: why ?? '' });
    console.log(name + ' ' + verdict);
  } else if (what) {
    const model = await driver(process.env.OLLAMA_HOST_URL ?? 'http://127.0.0.1:11434', quick, process.env, console.log);
    console.log('MODEL: ' + model.name);
    const done = await task(what, model.think, model.name);
    if (done) for (const p of pictures(done)) console.log('PICTURE ' + p.title + ': ' + p.file);
    process.exitCode = done ? 0 : 1;
  } else console.log('usage: node map-task.mjs "<what the map should be>" | verdict <map> keep|bin "why"');
}
