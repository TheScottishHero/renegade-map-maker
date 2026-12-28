// cave-build.mjs (8 Dec 2026, the owner: "have AI build this into a cave... ensure this is saved so it can build things").
// The local AI furnishes an open cave from things already built. Rules it reads: jobs/05-cave.md.
//   node cave-build.mjs "what should be in the cave"      saves preset-library/ai-cave-<name>.json and draws it
// Put it on a map: a landmarks/<name>.json of kind "open cave" with "inside": "ai-cave-<name>".
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scene, view } from './preset-view.mjs';
import { driver } from './ai-build.mjs';
import { quick } from './idea.mjs';
import { library, measure, arrange } from './build-mode.mjs';
import { CAVE } from './deep-kinds.mjs';
import { rulesFile } from './tactics.mjs';
import { RULES } from './rules.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';
export const ROOM = { half: [CAVE.width / 2, CAVE.length / 2], lane: [-4, 4, -CAVE.length / 2, CAVE.length / 2] };

// only what fits under the roof and between the walls, and no towers
export function caveItems(all = library()) {
  const items = new Map(), sizes = new Map();
  for (const [name, item] of all) {
    if (item.parts.some((h) => /tower/.test(h.model))) continue;
    try {
      const b = measure(item), top = Math.max(0, ...scene({ parts: item.parts, props: item.props }).out.flatMap((m) => m.v).filter(Boolean).map((v) => v[2]));
      const [w, d] = [b[1] - b[0], b[3] - b[2]];
      if (top > CAVE.height - 0.5 || Math.min(w, d) > CAVE.width / 2 + 4.5 || Math.max(w, d) > CAVE.width) continue;
      items.set(name, item); sizes.set(name, Math.round(w) + 'x' + Math.round(d));
    } catch { /* cannot be measured: not offered */ }
  }
  return { items, sizes };
}

// what is wrong with a layout, in words the model can act on
export function faults(step, items, built, idea, last = false) {
  if (!Array.isArray(step?.items) || step.items.length < 3 || step.items.length > 80) return ['"items" is a list of 3 to 80 things'];
  const unknown = [...new Set(step.items.map((i) => i?.use).filter((n) => !items.has(n)))];
  if (unknown.length) return ['there is nothing called ' + unknown.join(', ') + ': use only names from the list'];
  const out = [], has = (re) => built.parts.some((h) => re.test(h.model));
  if (!has(/wall-gate/)) out.push('there is no gate across the cave');
  if (built.loose.length || (has(/wall-gate/) && !has(/wall-(short|half)/))) out.push('the gate does not join walls running into the rock on both sides');
  for (const side of [-1, 1]) if (has(/wall-(short|half)/) && !built.parts.some((h) => /wall-(short|half)/.test(h.model) && side * h.offset[0] > 9)) out.push('no wall on the ' + (side < 0 ? 'left' : 'right') + ' side reaching the rock');
  if (/wire/i.test(idea) && !has(/barbwire/)) out.push('the barbed wire is missing (barbwire-block or barbwire-run, in front of the wall at the sides)');
  // told while there is still a try left; on the last one a small thing left out is allowed
  const squeezed = [...new Set(built.notes.filter((n) => /left out: no room/.test(n)).map((n) => n.split(' ')[0]))];
  if (built.lost.length) out.push('no room for ' + built.lost.join(', '));
  else if (squeezed.length && !last) out.push('no room where you put: ' + squeezed.join(', ') + '. Move them to empty ground or leave them out (check the sizes: bunkers and containers are big)');
  return out;
}

export const cavePrompt = (idea, items, sizes) => [
  'You furnish one cave for a game map by choosing things that are ALREADY BUILT and saying where each stands. You cannot make new shapes.',
  'Metres. 0,0 is the middle of the cave. "turn" is degrees. A wall line is ONE item with "to": it starts at x,y and the code lays pieces to that point.',
  'Reply with ONE JSON object only: {"action":"layout","title":"...","items":[{"use":"name from the list","x":0,"y":0,"turn":0}]}',
  fs.readFileSync(here('jobs/05-cave.md'), 'utf8'),
  rulesFile(),
  "the owner's rules for everything built:", ...RULES,
  'Things you may use (name, size in metres):', [...items.keys()].map((n) => n + ' ' + sizes.get(n)).join('; '),
  'The cave wanted: ' + idea,
].join('\n');

const free = (base) => { let n = base; for (let i = 2; fs.existsSync(here('preset-library/' + n + '.json')); i++) n = base + '-' + i; return n; };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const idea = process.argv.slice(2).join(' ');
  if (!idea) { console.log('usage: node cave-build.mjs "what should be in the cave"'); process.exit(1); }
  const { items, sizes } = caveItems();
  console.log(items.size + ' things fit in the cave');
  const model = await driver(PC, quick, process.env, console.log);
  console.log('MODEL: ' + model.name);
  const talk = [{ role: 'user', content: cavePrompt(idea, items, sizes) }];
  for (let i = 1; i <= 4; i++) {
    const step = await model.think(talk);
    const known = (step?.items ?? []).filter((w) => items.has(w?.use));
    const built = arrange(known, items, measure, ROOM), why = faults(step, items, built, idea, i === 4);
    if (why.length) {
      console.log('  try ' + i + ' refused: ' + why.join('; '));
      talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: 'refused: ' + why.join('; ') + '. Send the whole corrected JSON.' });
      continue;
    }
    const name = free('ai-cave-' + (String(step.title ?? idea).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 20).replace(/-$/, '') || 'place'));
    fs.writeFileSync(here('preset-library/' + name + '.json'), JSON.stringify({ id: name, kind: 'cave', title: String(step.title ?? idea).slice(0, 80), tags: ['local-ai'], by: model.name, made: new Date().toISOString().slice(0, 10), status: 'new', asked: idea, tries: i, items: step.items, radius: 24, parts: built.parts, props: built.props }, null, 1));
    for (const n of built.notes) console.log('  ' + n);
    console.log('SAVED ' + name + ' on try ' + i + ': ' + built.placed + ' of ' + built.of + ' pieces. Picture ' + view(name).file);
    process.exit(0);
  }
  console.log('GAVE UP');
  process.exit(1);
}
