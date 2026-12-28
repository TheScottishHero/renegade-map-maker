import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { root } from './batch-evidence.mjs';

const [map, folder, since] = process.argv.slice(2);
const started = Date.parse(since);
const qa = join(root, 'updateforclaude/research/qa');
const directory = resolve(folder);
if (!/^mb-[a-z0-9-]+$/.test(map) || !Number.isFinite(started) ||
    !relative(qa, directory).startsWith(map + '-')) throw Error('Invalid CX-18 visual receipt input');

const home = join(root, 'tools/map-system/out/cx18-local-loop', map);
mkdirSync(home, { recursive: true });
const reviews = [];
for (const team of ['gdi', 'nod']) {
  const teamDir = join(directory, team);
  const frame = existsSync(teamDir) && readdirSync(teamDir).find(file => {
    if (!/spawn\.png$/i.test(file)) return false;
    const stat = statSync(join(teamDir, file));
    return stat.size > 0 && stat.mtimeMs >= started;
  });
  if (!frame) { reviews.push({ team, error: 'fresh spawn frame unavailable' }); continue; }
  const picture = join(teamDir, frame);
  const answer = join(directory, 'cx18-' + team + '-vision.md');
  const run = spawnSync(process.execPath, [
    join(root, 'ollama-package/work/local-look.mjs'), picture,
    'Describe visible gaps, missing floor, hard texture boundaries or floating objects. Cite their position in the frame. Mark uncertainty.',
    answer,
  ], { encoding: 'utf8', timeout: 65000, windowsHide: true, env: { ...process.env, RENEGADE_VISION_BUDGET_MS: '60000' } });
  reviews.push(run.status === 0
    ? { team, picture, advisory: readFileSync(answer, 'utf8') }
    : { team, picture, error: run.error?.message ?? run.stdout?.trim() ?? 'vision unavailable' });
}
appendFileSync(join(home, 'learning.jsonl'), JSON.stringify({ decision: 'visual advisory', at: new Date().toISOString(), reviews }) + '\n');
console.log('CX-18 visual receipt recorded for ' + map);
