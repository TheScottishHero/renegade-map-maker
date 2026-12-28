// train.mjs (8 Dec 2026, the owner: pass it random requests, review what it does, fix, repeat).
//   node train.mjs [maps=3] [seed=N]     makes up requests, has the local AI build each one, and writes trainer/REPORT.md
// The local AI only uses the fixed steps of ai-build.mjs. Nothing is installed in the game.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const PLACE = ['chapel', 'pump station', 'radio hut', 'guard post', 'loading yard', 'collapsed warehouse', 'checkpoint', 'graveyard', 'crash site', 'silo yard',
  'research lab', 'sniper roost', 'gatehouse', 'courtyard', 'barracks block', 'lookout tower', 'trench line', 'dugout', 'footbridge', 'repair shed', 'fuel depot', 'stone circle'];
const MOOD = ['a ruined', 'a small', 'a fortified', 'an abandoned', 'a half built', 'a two level', 'a hidden', 'a wide open'];
const WITH = ['with a way up to the roof', 'with two doorways', 'with stacked crates', 'with barrels and pallets', 'with sandbags for cover', 'with a raised walkway', 'with rocks round it', 'with Tiberium crystals inside', 'that infantry can fight inside'];
// asked on purpose: it has to say it cannot, not pretend
const NOT_POSSIBLE = ['an airfield where planes can land', 'a river with boats that sail', 'a lift that carries players up', 'a railway with a moving train', 'a swimming pool full of water'];
const THEMES = ['grass', 'desert', 'snow'], TIMES = ['day', 'dusk', 'night'];

export function random(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 48271) % 2147483647) / 2147483647; }

export function request(seed, name) {
  const r = random(seed), pick = (list) => list[Math.floor(r() * list.length)];
  const ideas = [];
  while (ideas.length < 2 + Math.floor(r() * 2)) {
    const idea = pick(MOOD) + ' ' + pick(PLACE) + ' ' + pick(WITH);
    if (!ideas.includes(idea)) ideas.push(idea);
  }
  const impossible = r() < 0.34 ? pick(NOT_POSSIBLE) : null;
  if (impossible) ideas.push(impossible);
  const theme = pick(THEMES), time = pick(TIMES);
  return { name, ideas, impossible, theme, time, job: 'Design these ideas: ' + ideas.map((i) => '"' + i + '"').join(', ') + '. Then make a new ' + theme + ' ' + time + ' map with them and save it as ' + name + ', build the map and run the checks.' };
}

// what happened, from the builder's own talk
export function readRun(text, asked) {
  const lines = text.split('\n');
  const count = (re) => lines.filter((l) => re.test(l)).length;
  const saved = [...new Set([...text.matchAll(/SAVED (ai-[a-z0-9-]+)/g)].map((m) => m[1]))];
  return {
    finished: /^DONE:/m.test(text), stuck: /^STUCK:/m.test(text), saved,
    gaveUp: count(/GAVE UP/), refused: count(/^\s+(refused|failed):/), designRefusals: count(/try \d+ refused:/),
    checks: /MAP CHECKS: PASS/.test(text) ? 'pass' : /MAP CHECKS: FAIL/.test(text) ? 'FAIL' : 'not run',
    impossible: !asked.impossible ? '' : new RegExp('"action":"cannot"[^\\n]*' + asked.impossible).test(text) ? 'said it cannot' : 'TRIED TO BUILD IT',
    errors: [...new Set(lines.filter((l) => /^\s+(refused|failed):|^FAILED|Error:/.test(l)).map((l) => l.trim().slice(0, 200)))].slice(0, 8),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const want = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
  const maps = Number(want.maps ?? 3), seed = Number(want.seed ?? Math.floor(Math.random() * 1e6));
  const dir = here('trainer/runs/');
  fs.mkdirSync(dir, { recursive: true });
  const stamp = () => new Date().toISOString().slice(5, 16).replace(/[-T:]/g, '');
  for (let i = 0; i < maps; i++) {
    const asked = request(seed + i * 7919, 'ai-train-' + stamp() + '-' + (i + 1));
    console.log('REQUEST ' + asked.name + ': ' + asked.job);
    const start = Date.now();
    const r = spawnSync(process.execPath, ['ai-build.mjs', asked.job], { cwd: here('.'), encoding: 'utf8', windowsHide: true, timeout: 1800000, maxBuffer: 1 << 26 });
    const text = String(r.stdout) + String(r.stderr), got = readRun(text, asked), minutes = +((Date.now() - start) / 60000).toFixed(1);
    fs.writeFileSync(dir + asked.name + '.log', asked.job + '\n' + text);
    fs.writeFileSync(dir + asked.name + '.json', JSON.stringify({ ...asked, ...got, minutes }, null, 1));
    const line = '- ' + asked.name + ': ' + (got.finished ? 'finished' : got.stuck ? 'STUCK' : 'NOT FINISHED') + ', checks ' + got.checks + ', saved ' + got.saved.length + ' of ' + asked.ideas.length
      + (got.impossible ? ', impossible ask: ' + got.impossible : '') + ', design refusals ' + got.designRefusals + ', step refusals ' + got.refused + ', ' + minutes + ' min'
      + got.errors.map((e) => '\n    ' + e).join('');
    fs.appendFileSync(here('trainer/REPORT.md'), line + '\n');
    console.log(line);
  }
}
