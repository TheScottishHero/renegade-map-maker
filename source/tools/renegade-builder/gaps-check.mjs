// gaps-check.mjs (28 Dec 2026, the owner: "I need the gap checker rule added to the package"): nobody may see through a built object.
//   node gaps-check.mjs <design>          every built object that stands on that map (a check of every map)
//   node gaps-check.mjs <piece> ...       only these            node gaps-check.mjs          all of them, about two minutes
// The looking itself is piece-gaps.mjs: thousands of lines from all round and from inside. It runs in parts side by side.
// exit 0 no gaps, 1 gaps, 2 nothing with that name
import fs from 'node:fs';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gaps, INSIDE } from './piece-gaps.mjs';
import { PIECES } from './base-pieces.mjs';

export const look = (name) => gaps(name, INSIDE[name] ? {} : { eyes: 12, lines: 220 });
export const piecesOf = (design) => [...new Set([...(design.models ?? []), ...(design.extra_models ?? [])].map((m) => String(m.model).toLowerCase()))].filter((n) => PIECES[n]).sort();
const ME = fileURLToPath(import.meta.url);
export async function lookAll(names, parts = Math.max(1, Math.min(6, os.cpus().length - 2, Math.ceil(names.length / 4)))) {
  const lists = Array.from({ length: parts }, (_, k) => names.filter((_, i) => i % parts === k));
  const done = await Promise.all(lists.map((list) => new Promise((yes, no) => { const p = spawn(process.execPath, [ME, '--part', ...list], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = ''; p.stdout.on('data', (b) => { out += b; }); p.stderr.on('data', (b) => { err += b; }); p.on('error', no); p.on('close', (code) => (code ? no(new Error(err.trim().split('\n').slice(-3).join(' ') || 'part stopped')) : yes(JSON.parse(out)))); })));
  return done.flat().sort((a, b) => b.gaps - a.gaps);
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === ME) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === '--part') { console.log(JSON.stringify(rest.map(look).map(({ name, seen, gaps: n, bad, where }) => ({ name, seen, gaps: n, bad, where })))); process.exit(0); }
  const file = first && new URL('./designs/' + first + '.design.json', import.meta.url), map = file && fs.existsSync(file);
  const names = map ? piecesOf(JSON.parse(fs.readFileSync(file, 'utf8'))) : first ? [first, ...rest] : Object.keys(PIECES), strange = names.filter((n) => !PIECES[n]);
  if (strange.length) { console.error('no map and no built object called ' + strange.join(', ')); process.exit(2); }
  const bad = (names.length ? await lookAll(names) : []).filter((r) => r.bad);
  for (const r of bad) console.log('BAD  ' + r.name + ' can be seen through: ' + r.gaps + ' of ' + r.seen + ' lines, for example at ' + r.where.slice(0, 3).map((w) => w.at.join(', ')).join(' | '));
  console.log(bad.length ? 'GAPS bad: ' + bad.length + ' of ' + names.length + ' built objects' : 'GAPS none: ' + names.length + ' built objects looked at from all round'); process.exit(bad.length ? 1 : 0);
}
