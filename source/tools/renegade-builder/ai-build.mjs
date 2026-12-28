// ai-build.mjs (7 Dec 2026, the owner: make sure the local AI can do what is done here). You ask in plain words; the local AI (Qwen on the Mac, else gpt-oss:20b) picks the
// steps from a fixed list and this program runs them. The model can only do what is listed, never a command of its own.
//   node ai-build.mjs "furnish the stone house"          (the rules it follows are in LOCAL-AI-BUILD.md)
import { QWEN } from '../local-ai/which-model.mjs';
import { RULES } from './rules.mjs';
import { guide } from './guide.mjs';
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { wrong, missing, complete } from './job-check.mjs';
import { PLACES } from './places.mjs';
import { THINGS, EDGES, ZONES } from './zones.mjs';
import { lessons } from './verdict.mjs';
import { THEMES, TIMES } from './themes.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const MAC = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434');
const PC = process.env.OLLAMA_HOST ? 'http://' + process.env.OLLAMA_HOST.replace(/^https?:\/\//, '') : 'http://127.0.0.1:11434';

const word = /^[A-Za-z0-9 _-]{1,40}$/, id = /^[A-Za-z0-9_&]+:[a-z0-9_-]+$/i, name = /^[a-z0-9][a-z0-9-]{0,39}$/;
const need = (value, rule, what) => { if (typeof value !== 'string' || !rule.test(value) || value.startsWith('-')) throw new Error('bad ' + what + ': ' + value); return value; };
const list = (value, rule, what) => { if (!Array.isArray(value) || !value.length || value.length > 12) throw new Error('bad ' + what); return value.map((v) => need(v, rule, what)); };

const loose = /^[A-Za-z0-9 _:-]{1,40}$/;   // a part id here is not an error: zones leaves it out and says so
const spec = (a) => JSON.stringify({ title: need(a.title, word, 'title'), edge: need(a.edge, word, 'edge'), ...Object.fromEntries(ZONES.map((z) => [z, a[z]?.length ? list(a[z], loose, z) : []])) });

// action -> the exact program and arguments it may run
export const ACTIONS = {
  idea: { help: 'idea {"idea":"the exact words the job gives"}: design and save ONE new structure from an idea (a few minutes). It answers SAVED and the landmark name', argv: (a) => ['idea.mjs', need(a.idea, /^[A-Za-z][A-Za-z0-9 ,.()-]{7,159}$/, 'idea')] },
  ask: { help: 'ask {"question":"..."}: write down something you need to know to do the job', argv: (a) => ['trainer-note.mjs', 'question', need(a.question, /^[^"\\]{8,300}$/, 'question')] },
  cannot: { help: 'cannot {"idea":"the exact words the job gives","why":"..."}: say an idea cannot be made with these tools (water, moving things, aircraft), instead of pretending', argv: (a) => ['trainer-note.mjs', 'cannot', need(a.idea, /^[^"\\]{8,160}$/, 'idea') + ' - ' + need(a.why, /^[^"\\]{3,300}$/, 'why')] },
  refresh: { help: 'refresh: load the latest catalogue data into the library', argv: () => ['asset-library.mjs', 'build', '--no-ai'] },
  find: { help: 'find {"words":["house","ready"]}: search the library for parts', argv: (a) => ['asset-library.mjs', 'find', ...list(a.words, word, 'word')] },
  build: { help: 'build {"ideas":["army outpost"|"farm yard"|"village street"]}: lay out a place by rule, the Mac scores it', argv: (a) => ['compose.mjs', 'ideas', ...list(a.ideas, word, 'idea')] },
  look: { help: 'look {"ids":["M01:l01-f_house","M01:barn001"]}: put parts together, the Mac says what they make', argv: (a) => ['compose.mjs', 'see', ...list(a.ids, id, 'id')] },
  furnish: { help: 'furnish {"mission":"M01","model":"l01-f_house","room":"house"|"barn"|"office","name":"new-preset-name"}', argv: (a) => ['furnish.mjs', need(a.mission, /^M\d\d(_TUTORIAL)?$/i, 'mission'), need(a.model, /^[a-z0-9_-]+$/i, 'model'), need(a.room, /^(house|barn|office)$/, 'room'), need(a.name, name, 'name')] },
  bunker: { help: 'bunker {"name":"new-preset-name"}: ONLY the fixed one-floor research lab bunker. For any other rooms or floor count use levels instead', argv: (a) => ['underground.mjs', 'save', need(a.name, name, 'name')] },
  levels: { help: 'levels {"name":"new-preset-name","rooms":["control","barracks","lab"]}: bunker with floors underground: one room per floor, top floor first, ONLY the rooms the job names (control, barracks, lab, armoury, store)', argv: (a) => ['bunker-floors.mjs', 'save', need(a.name, name, 'name'), ...list(a.rooms, /^(control|barracks|lab|armoury|store)$/, 'room')] },
  ideas: { help: 'ideas {"words":["military"]}: list places marked ready in the ideas list, optionally filtered by words', argv: (a) => ['ai-ideas.mjs', ...(a.words?.length ? list(a.words, word, 'word') : [])] },
  picture: { help: 'picture {"preset":"ai-bunker"}: draw a saved preset and hear what the Mac thinks of it', argv: (a) => ['preset-view.mjs', need(a.preset, name, 'preset')] },
  testmap: { help: 'testmap {"name":"ai-test-1","presets":["ai-bunker"]}: make a test map design holding up to 4 saved presets', argv: (a) => ['proving-ground.mjs', 'make', need(a.name, name, 'name'), ...list(a.presets, name, 'preset').slice(0, 4)] },
  buildmap: { help: 'buildmap {"name":"ai-test-1"}: build that test map (several minutes, does not touch the game)', argv: (a) => ['proving-ground.mjs', 'build', need(a.name, name, 'name')] },
  report: { help: 'report {"name":"ai-test-1"}: what the map checks say about each place on the built test map', argv: (a) => ['proving-ground.mjs', 'report', need(a.name, name, 'name')] },
  place: { help: 'place {"name":"ai-fuel-depot","place":"fuel depot"}: save a place with a set layout. Use this first whenever the place is one of: ' + Object.keys(PLACES).join(', '), argv: (a) => ['places.mjs', 'save', need(a.name, name, 'name'), need(a.place, word, 'place')] },
  invent: { help: 'invent {"name":"ai-...","title":"what it is","edge":"...","back":[],"left":[],"right":[],"entrance":[],"corners":[]}: invent any NEW place with no set layout. You say what goes where, the code places and scores it; if it is refused, change what it says and try again. Think what really stands at THIS place; do not make it like another one. edge: ' + Object.keys(EDGES).join('|') + '. things: ' + Object.keys(THINGS).join(', ') + ' (tower only in corners). Write the words inside back, left, right, entrance and corners: there is no "things" field', argv: (a) => ['zones.mjs', 'save', need(a.name, name, 'name'), spec(a)] },
  map: { help: 'map {"name":"ai-map-1","theme":"desert","time":"dusk"}: make a NEW two-base map design with everything picked at random (rocks, tunnel, cave, high ground, clutter). It is only kept if both bases can be attacked. Give theme (' + Object.keys(THEMES).join('|') + ') and time (' + Object.keys(TIMES).join('|') + ') ONLY when the job names them, otherwise leave them out', argv: (a) => ['vary-map.mjs', 'make', need(a.name, name, 'name'), ...(a.theme ? ['theme=' + need(a.theme, new RegExp('^(' + Object.keys(THEMES).join('|') + ')$'), 'theme')] : []), ...(a.time ? ['time=' + need(a.time, new RegExp('^(' + Object.keys(TIMES).join('|') + ')$'), 'time')] : []), ...(a.landmarks?.length ? ['landmarks=' + list(a.landmarks, name, 'landmark').join(',')] : [])] },
  landmarks: { help: 'landmarks: list the saved landmarks (craters, roads, tunnels, overlooks) with what each is for, and the kinds you can make new ones from', argv: () => ['landmarks.mjs', 'list'] },
  newlandmark: { help: 'newlandmark {"name":"ai-...","kind":"tiberium crater","site":"north","use":"what it is for","numbers":{"radius":28}}: save a NEW landmark preset. Look at landmarks first for the kinds, sites and number limits. It is refused if it breaks a map rule', argv: (a) => ['landmarks.mjs', 'save', need(a.name, name, 'name'), need(a.kind, /^[a-z ]{3,30}$/, 'kind'), need(a.site, /^[a-z ]{3,20}$/, 'site'), need(a.use, /^[A-Za-z0-9 ,.'()-]{5,200}$/, 'use'), ...Object.entries(a.numbers ?? {}).map(([k, v]) => need(k, /^[a-z]{2,10}$/, 'number name') + '=' + need(String(v), /^[0-9]{1,3}(\.[0-9])?$/, 'number'))] },
  keycards: { help: 'keycards {"from":"ai-map-1","name":"ai-map-1-cards"}: copy a map design and add the three underground key card bunkers (green, yellow, red doors; weapons, beacons, crates inside; cards respawn round the map every 5 minutes). Then buildmap and checks the NEW name', argv: (a) => ['vaults.mjs', 'add', need(a.from, name, 'from'), need(a.name, name, 'name')] },
  checks: { help: 'checks {"name":"ai-map-1"}: run every map check on a map you have built with buildmap, and list what failed', argv: (a) => ['run-map-checks.mjs', need(a.name, name, 'name'), '../map-system/out/' + a.name + '-r1/C&C_Peniswar.mix', '--report'] },
  attack: { help: 'attack {"name":"ai-map-1"}: check that infantry can get into each base unseen and there are places to shoot the Power Plant and defences from', argv: (a) => ['siege-check.mjs', need(a.name, name, 'name')] },
  keep: { help: 'keep {"build":"ai-army-outpost"}: save a built place as a preset', argv: (a) => ['compose.mjs', 'keep', need(a.build, name, 'build')] },
  install: { help: 'install {"wanted":["M01:barn001"]}: save library parts as presets', argv: (a) => ['asset-library.mjs', 'install', ...list(a.wanted, /^[A-Za-z0-9_&:-]+$/, 'wanted')] },
  design: { help: 'design {"base":"mb-round-snow-single-1-1","name":"new-design","presets":["furnished-house:west"]}: put presets on a copy of a map design', argv: (a) => ['apply-preset.mjs', need(a.base, name, 'base'), need(a.name, name, 'name'), ...list(a.presets, /^[a-z0-9][a-z0-9-]*:(west|east)$/, 'preset')] },
};

export function command(step) {
  const action = ACTIONS[step?.action];
  if (!action || !Object.hasOwn(ACTIONS, step.action)) throw new Error('unknown action ' + step?.action + '. There is no such action: use one of ' + Object.keys(ACTIONS).join(', ') + ', done');
  return action.argv(step);
}

const learned = () => { const f = here('verdicts.json'); return existsSync(f) ? lessons(JSON.parse(readFileSync(f, 'utf8'))) : ''; };

const prompt = (job) => ['You build parts of a game map with fixed tools. Follow these rules:', readFileSync(here('LOCAL-AI-BUILD.md'), 'utf8'),
  learned(),
  "the owner's rules for everything built:", ...RULES.map((r) => '- ' + r),
  'Actions:', ...Object.values(ACTIONS).map((x) => '- ' + x.help), '- done {"summary":"what was made, and what is not checked"}',
  'Do exactly what the job asks: the same number of floors and rooms, nothing added. In the done summary say anything you changed or got wrong.',
  'Reply with ONE step as JSON only, for example {"action":"find","words":["house"]}.', 'Job: ' + job].join(String.fromCharCode(10));

// the same work under a different name is still the same work
// (two random maps asked with the same words are two different maps, so their names count)
const sameWork = (step) => JSON.stringify(['idea', 'cannot', 'map', 'attack', 'buildmap', 'checks', 'keycards'].includes(step.action) ? step : { ...step, name: undefined });

// 7 Dec: an empty or half reply used to crash the whole job. Ask up to three times, then report it.
export function readStep(text) {
  for (const candidate of [text, /\{[\s\S]*\}/.exec(text ?? '')?.[0]]) {
    try { const step = JSON.parse(candidate); if (typeof step?.action === 'string') return step; } catch { /* try the next */ }
  }
  return null;
}

// 8 Dec (the owner: prefer Qwen): Qwen on the Mac drives the builder when its llama-server answers, else gpt-oss.
// AI_BUILD_URL and AI_BUILD_MODEL pick another OpenAI-style server; AI_BUILD_URL=off keeps gpt-oss.
export { QWEN };

export async function ask(host, messages, send = fetch, other = null) {
  let why = 'empty reply';
  for (const think of ['low', 'low', 'medium']) {
    try {
      const temperature = why === 'empty reply' ? 0 : 0.2;
      const r = other
        ? await send(other.url + '/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(600000), body: JSON.stringify({ model: other.model, stream: false, temperature, messages }) })
        : await send(host + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({ model: 'gpt-oss:20b', stream: false, format: 'json', think, options: { temperature, num_ctx: 16384 }, messages }) });
      const body = await r.json(), step = readStep(other ? body.choices?.[0]?.message?.content : body.message?.content);
      if (step) return step;
      why = body.error?.message ?? body.error ?? 'unreadable reply';
    } catch (e) { why = e.message; }
  }
  return { action: 'unreadable', why };
}

export async function driver(host, send = fetch, env = process.env, say = () => {}) {
  let other = env.AI_BUILD_URL === 'off' ? null : env.AI_BUILD_URL ? { url: env.AI_BUILD_URL, model: env.AI_BUILD_MODEL ?? 'default' } : QWEN;
  if (other) other = await send(other.url + '/health', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? other : null)).catch(() => null);
  const name = !other ? 'gpt-oss' : other.url === QWEN.url ? 'Qwen on the Mac' : other.model;
  const think = async (talk) => {
    const step = await ask(host, talk, send, other);
    if (!other || step.action !== 'unreadable') return step;
    say(name + ' stopped answering (' + step.why + '): carrying on with gpt-oss');
    other = null;
    return ask(host, talk, send, null);
  };
  return { name, think };
}

// helper: the job and resolve files (guide.mjs); none in tests that do not pass one
export async function work(job, think, run, say = console.log, helper = null) {
  // the talk so far goes to the model as real turns, so it can see what it has already done
  const history = [], done = new Set(), worked = [];
  let early = 0;
  const notes = [];
  const talk = [{ role: 'user', content: prompt(job) + (helper?.job ? '\n' + helper.job : '') }];
  for (let turn = 0; turn < 20; turn++) {
    const step = await think(talk);
    let result;
    if (step.action === 'done') {
      const left = missing(job, worked);
      if (!left.length) { say('DONE: ' + step.summary + ' (Not checked in game.)'); return { finished: true, history }; }
      if (++early > 2) { say('NOT DONE: ' + left.join(', ') + '. The model said: ' + step.summary); return { finished: false, history }; }
      result = 'refused: not finished. Still to do: ' + left.join(', ') + '.';
    } else try {
      const argv = command(step), no = wrong(job, step, worked);
      if (no) result = 'refused: ' + no;
      else if (done.has(sameWork(step))) result = 'refused: that already SUCCEEDED. Do the next part of the job, or reply done.';
      else {
        const out = run(argv);
        if (/^failed:/.test(out)) result = out;
        // the name an idea was saved as, so the map step can be held to it
        else { done.add(sameWork(step)); worked.push(step.action === 'idea' ? { ...step, made: /SAVED (ai-[a-z0-9-]+)/.exec(out)?.[1] } : step); result = 'SUCCEEDED: ' + out; if (/left out:/.test(out)) notes.push(out); }
      }
    } catch (e) { result = 'refused: ' + e.message; }
    let stuck = false;
    if (helper && /^(refused|failed):/.test(result)) {
      const known = helper.failed(result, JSON.stringify(step));
      stuck = known.stuck;
      if (known.hint) result = known.hint + '\n' + result;
    } else if (helper && result.startsWith('SUCCEEDED')) helper.worked(JSON.stringify(step));
    say(JSON.stringify(step) + '\n  ' + result.split('\n').slice(0, 6).join('\n  '));
    history.push({ step: JSON.stringify(step), result: result.slice(0, 1500) });
    // 8 Dec: after finishing, the model kept adding things until it ran out of turns. Stop it here.
    if (result.startsWith('SUCCEEDED') && complete(job, worked)) { say('DONE: everything the job asked for is made. ' + notes.join(' ') + ' (Not checked in game.)'); return { finished: true, history }; }
    if (stuck) { say('STUCK: the same error three times. Stopped, and written to the resolve file for a person.'); return { finished: false, history }; }
    talk.push({ role: 'assistant', content: JSON.stringify(step) }, { role: 'user', content: result.slice(0, 1500) + '\nNext step as JSON. If the job is complete, {"action":"done","summary":"..."}.' });
  }
  say('stopped after 20 steps without finishing');
  return { finished: false, history };
}

export const runNode = (argv, spawn = spawnSync) => {
  const r = spawn(process.execPath, argv, { cwd: here('.'), encoding: 'utf8', windowsHide: true, timeout: 900000 });
  // 8 Dec: the check report exits 0 even when checks fail, and the job was called finished
  if (/MAP CHECKS: FAIL/.test(r.stdout)) return 'failed: ' + r.stdout.trim();
  return ((r.status === 0 ? '' : 'failed: ') + (r.stdout || '') + (r.status === 0 ? '' : String(r.stderr).split('\n').find((l) => /Error/.test(l)) ?? '')).trim() || 'ok';
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const job = process.argv.slice(2).join(' ');
  if (!job) { console.log('usage: node ai-build.mjs "what you want built"'); process.exit(2); }
  const host = await fetch(PC + '/api/version', { signal: AbortSignal.timeout(4000) }).then((r) => (r.ok ? PC : MAC)).catch(() => MAC);
  const log = here('../map-system/ai-build.log');
  const say = (t) => { console.log(t); if (existsSync(here('../map-system'))) appendFileSync(log, new Date().toISOString() + ' ' + t + '\n'); };
  say('JOB: ' + job);
  const model = await driver(host, fetch, process.env, say);
  say('MODEL: ' + model.name);
  const r = await work(job, model.think, (argv) => runNode(argv), say, guide('01'));
  process.exit(r.finished ? 0 : 1);
}
