// train-places.mjs (8 Dec 2026, the owner: "create more of them like we did before"). The local AI works through the places
// in PLACE-IDEAS.md marked ready, three to a test map, the way the tents and farm yards were made.
//   node train-places.mjs [maps=3]        results: trainer/PLACES.md. Nothing is installed in the game.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

// the ready places not yet saved: preset ai-pl-<number>
export function todo(text, has) {
  return [...text.matchAll(/^\|(\d+)\|([^|]+)\|([^|]+)\|ready\|/gm)].map((m) => ({ n: m[1], title: m[2].trim(), has: m[3].trim(), name: 'ai-pl-' + m[1] })).filter((p) => !has(p.name));
}

export function job(places, map) {
  const words = (t) => t.replace(/["\\]/g, '').replace(/\b(snow|desert|grass|city|town|village|day|dusk|night)\b/gi, '').replace(/\s+/g, ' ').trim();
  return 'Make these places, each with place or invent. ' + places.map((p) => 'Save the ' + words(p.title) + ' (' + words(p.has) + ') as ' + p.name + '.').join(' ')
    + ' Then make a test map holding the presets ' + places.map((p) => p.name).join(' ') + ' and save it as ' + map + ', build the map and report the checks.';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const maps = Number(/maps=(\d+)/.exec(process.argv.join(' '))?.[1] ?? 3);
  const saved = (name) => fs.existsSync(here('preset-library/' + name + '.json'));
  fs.mkdirSync(here('trainer/runs'), { recursive: true });
  const tried = new Set();
  for (let i = 0; i < maps; i++) {
    const places = todo(fs.readFileSync(here('PLACE-IDEAS.md'), 'utf8'), saved).filter((p) => !tried.has(p.name)).slice(0, 3);
    if (!places.length) { console.log('no ready places left'); break; }
    places.forEach((p) => tried.add(p.name));
    const map = 'ai-places-' + new Date().toISOString().slice(5, 16).replace(/[-T:]/g, '');
    const start = Date.now();
    const r = spawnSync(process.execPath, ['ai-build.mjs', job(places, map)], { cwd: here('.'), encoding: 'utf8', windowsHide: true, timeout: 1800000, maxBuffer: 1 << 26 });
    const text = String(r.stdout) + String(r.stderr);
    fs.writeFileSync(here('trainer/runs/' + map + '.log'), job(places, map) + '\n' + text);
    const built = fs.existsSync(here('../map-system/out/' + map + '-r1/C&C_Peniswar.mix'));
    const errors = [...new Set(text.split('\n').filter((l) => /^\s+(refused|failed):|^STUCK|^NOT DONE/.test(l)).map((l) => l.trim().slice(0, 180)))].slice(0, 6);
    const line = '- ' + map + ': ' + (built ? 'built' : 'NOT BUILT') + ', ' + (/^DONE:/m.test(text) ? 'finished' : 'NOT FINISHED') + ', ' + places.map((p) => p.title + (saved(p.name) ? ' (saved ' + p.name + ')' : ' (NOT SAVED)')).join(', ')
      + ', ' + ((Date.now() - start) / 60000).toFixed(1) + ' min' + errors.map((e) => '\n    ' + e).join('');
    fs.appendFileSync(here('trainer/PLACES.md'), line + '\n');
    console.log(line);
  }
}
