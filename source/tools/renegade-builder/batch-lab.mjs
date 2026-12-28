// batch-lab.mjs (8 Dec 2026, the owner: the local AI builds random ones in bulk, reviews them with the tools, and we sign them off).
// The code picks the variation, builds it, runs the checks and draws it; the Mac looks at each picture. No cloud use.
//   node batch-lab.mjs run [count] ["kind" ...]     make and check them -> ../map-system/lab/<time>/review.html
//   node batch-lab.mjs keep <lab folder> <n> "why"  sign one off: it becomes a place the map builder can use
//   node batch-lab.mjs bin <lab folder> <n> "why"   throw one out and record why
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { KINDS, addLandmark, landmarkProblems } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE, problems } from './vary-map.mjs';
import { networkMeshes, layout } from './network-map.mjs';
import { spotView } from './spot-view.mjs';
import { STYLES } from './cave-dress.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const LAB = here('../map-system/lab/'), MAC = 'http://localhost:11434', EYES = 'gemma4:12b';
export const WANTED = ['open cave', 'open tunnel', 'tiberium cavern', 'winding tunnel', 'cliff pass', 'waterfall', 'cliff overlook', 'mountain base'];
const SITES = ['north', 'south', 'north middle', 'south middle'];

const chance = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// variation number n of a kind: numbers inside its own limits, one of its sites, a dress
export function vary(kind, n) {
  const k = KINDS[kind], sites = k.sites ?? SITES;
  const numbers = Object.fromEntries(Object.entries(k.numbers).map(([key, [low, high]], i) => [key, Math.round((low + (high - low) * chance(n, i + 1)) * 2) / 2]));
  const dresses = Object.keys(STYLES);
  return { title: kind + ' ' + n, kind, site: sites[Math.floor(chance(n, 21) * sites.length)], numbers, dress: dresses[Math.floor(chance(n, 22) * dresses.length)] };
}

const tool = (script, name) => {
  const r = spawnSync(process.execPath, [here(script), name], { cwd: here('.'), encoding: 'utf8', timeout: 12 * 60000 });
  return r.status === 0 ? [] : [(r.stdout || r.stderr || script + ' did not finish').trim().split('\n').slice(0, 4).join(' ')];
};

function one(preset, folder, n, base) {
  let d;
  try { d = addLandmark(base, preset); } catch (e) { return { n, preset, faults: ['refused: ' + e.message] }; }
  const faults = [...problems(d), ...landmarkProblems(d)], temp = 'zz-lab-' + process.pid;
  fs.writeFileSync(here('designs/' + temp + '.design.json'), JSON.stringify(d));
  try { for (const script of ['hole-check.mjs', 'in-rock.mjs', 'texture-joins.mjs']) faults.push(...tool(script, temp)); }
  finally { fs.rmSync(here('designs/' + temp + '.design.json'), { force: true }); }
  const made = networkMeshes(d), added = layout(d).caves.filter((c) => c.min[0] < 0 && c.max[1] - c.min[1] >= 20 && Math.abs((c.min[1] + c.max[1]) / 2) > 100).at(-1);
  const box = d.landmarks.at(-1).box, x = (box[0] + box[1]) / 2, y = (box[2] + box[3]) / 2, s = Math.sign(y) || 1;
  const [eye, look] = added ? [[added.max[0] + 30, (added.min[1] + added.max[1]) / 2 - 13, 9], [added.max[0] - 4, (added.min[1] + added.max[1]) / 2, 4]] : [[x - 40, y - s * 55, 28], [x, y, 4]];
  const picture = n + '.png';
  spotView(d, folder + picture, eye, look, made.meshes ?? made);
  return { n, preset, faults, picture };
}

async function seen(file, kind, send = fetch) {
  try {
    const r = await send(MAC + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(180000), body: JSON.stringify({ model: EYES, stream: false, think: false, messages: [{ role: 'user', images: [fs.readFileSync(file).toString('base64')],
      content: `A picture of a "${kind}" built for a map of the game Command and Conquer Renegade. Is anything wrong: a gap or hole, something floating or sunk, a flat boring wall, a stretched picture, an object that does not belong? Answer in two sentences, then SCORE n/10.` }] }) });
    return (await r.json()).message?.content?.trim() ?? 'no answer';
  } catch (e) { return 'the Mac did not look: ' + e.message; }
}

const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
export const page = (rows) => '<!doctype html><meta charset="utf-8"><title>Sign off</title><style>body{font:14px sans-serif}img{max-width:100%}.bad{color:#b00}</style>' + rows.map((r) =>
  `<h3>${r.n}. ${esc(r.preset.kind)} at ${esc(r.preset.site)} ${esc(JSON.stringify(r.preset.numbers))}</h3>` + (r.faults.length ? `<p class="bad">FAILED: ${r.faults.map(esc).join('<br>')}</p>` : '<p>checks passed</p>') + (r.picture ? `<img src="${r.picture}"><p>${esc(r.seen ?? '')}</p>` : '')).join('\n');

export async function run(count, kinds = WANTED) {
  for (const k of kinds) if (!KINDS[k]) throw new Error('unknown kind ' + k + ' (' + Object.keys(KINDS).join(', ') + ')');
  const stamp = new Date().toISOString().slice(5, 19).replace(/[T:]/g, '-'), folder = LAB + stamp + '/', start = Math.floor(Date.now() / 1000) % 100000;
  fs.mkdirSync(folder, { recursive: true });
  const base = shape(JSON.parse(fs.readFileSync(here('designs/' + BASE + '.design.json'), 'utf8'))).design;
  base.theme ??= 'grass';
  const rows = [];
  for (let i = 0; i < count; i++) {
    const preset = vary(kinds[i % kinds.length], start + i);
    let row;
    try { row = one(preset, folder, i + 1, base); } catch (e) { row = { n: i + 1, preset, faults: ['the build broke: ' + e.message] }; }
    if (row.picture) row.seen = await seen(folder + row.picture, preset.kind);
    rows.push(row);
    fs.writeFileSync(folder + 'results.json', JSON.stringify(rows, null, 1));
    fs.writeFileSync(folder + 'review.html', page(rows));
    console.log(`${row.n} ${preset.kind} ${preset.site}: ${row.faults.length ? 'FAIL ' + row.faults[0].slice(0, 120) : 'pass'}`);
  }
  console.log(`${rows.filter((r) => !r.faults.length).length} of ${rows.length} passed. Review: ${folder}review.html`);
}

function verdict(what, lab, n, why) {
  const row = JSON.parse(fs.readFileSync(LAB + lab + '/results.json', 'utf8')).find((r) => r.n === Number(n));
  if (!row || !why) throw new Error('usage: node batch-lab.mjs ' + what + ' <lab folder> <n> "why"');
  if (what === 'keep') {
    if (row.faults.length) throw new Error('it failed its checks, so it cannot be signed off: ' + row.faults[0]);
    const name = ('signed-' + row.preset.kind + '-' + lab + '-' + n).replace(/[^a-z0-9]+/g, '-');
    fs.writeFileSync(here('landmarks/' + name + '.json'), JSON.stringify({ ...row.preset, title: name.replace(/-/g, ' '), use: String(why).slice(0, 200) }, null, 1));
    console.log('signed off as ' + name);
  }
  fs.appendFileSync(here('lab-verdicts.jsonl'), JSON.stringify({ verdict: what, why, ...row.preset }) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, ...rest] = process.argv.slice(2);
  if (what === 'run') await run(Number(rest[0]) || 8, rest.length > 1 ? rest.slice(1) : undefined);
  else if (what === 'keep' || what === 'bin') verdict(what, ...rest);
  else console.log('usage: node batch-lab.mjs run [count] ["kind" ...] | keep <lab> <n> "why" | bin <lab> <n> "why"');
}
