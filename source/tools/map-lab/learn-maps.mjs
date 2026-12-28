// Learn from maps on mass (3 Dec 2026). Scripts measure; the local AI only words the lessons, and any line with a number
// that is not in the measurements is dropped. Community maps: learn only, nothing is copied into our packages.
// Run: node learn-maps.mjs --one glacier_flying_hd   (one map, to check)
//      node learn-maps.mjs                           (every broken-down map not yet done)
//      node learn-maps.mjs --add <map.mix>           (break down a new map first, then learn it)
//      node learn-maps.mjs --find-all               (also break down every map found on this PC, then learn them all)
// Datasets: map-lessons/dataset-props.jsonl (every prop with its context), dataset-buildings.jsonl (base layouts).
// Stop: file STOP in this folder. Pauses while the game runs. --no-ai writes measurements only.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { readStatics } from '../renegade-builder/lsd-statics-survey.mjs';
import { atomicWrite, fingerprint, waitWhileGame, isStopped, guardedFetch, guardedCommand } from './pipeline-io.mjs';
import { ownBreakdown } from './metrics.mjs';
import { measuredClaims, reusableLesson } from './lesson-claims.mjs';
import { loadGround } from '../renegade-builder/ground-height.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const SRC = path.join(ROOT, 'updateforclaude/research/map-breakdowns'), OUT = path.join(ROOT, 'updateforclaude/research/map-lessons');
const OLLAMA = (process.env.MAP_AI_HOST_11434 ?? 'http://localhost:11434') + '/api/generate', MODEL = 'qwen3:14b', OURS = 'ours_mb-labfps';
const args = process.argv.slice(2), arg = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
const stock = new Set(fs.readdirSync(path.join(ROOT, 'tools/game-data/Archive/always')).filter((f) => /\.w3d$/i.test(f)).map((f) => f.slice(0, -4).toLowerCase()));
const KIND = [['crystal', /crys/], ['tree', /pine|tree/], ['rock', /rock/], ['wreck or vehicle', /^vdx|wreck/], ['barrels, crates, containers', /barr|crate|contain|tank|o2/], ['barrier or wall', /hedge|wall|bag|fence|barricade|dragon/], ['other clutter', /./]];
const med = (a) => (a.length ? Math.round([...a].sort((x, y) => x - y)[a.length >> 1]) : null);
const pct = (a, f) => (a.length ? Math.round((100 * a.filter(f).length) / a.length) : null);
const RUN = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

function find() { // name -> folder holding REPORT.md and files/
  const out = new Map();
  for (const dir of [path.join(SRC, 'community'), SRC]) for (const d of fs.readdirSync(dir, { withFileTypes: true }))
    if (d.isDirectory() && d.name !== 'community' && fs.existsSync(path.join(dir, d.name, 'REPORT.md'))) out.set(d.name.replace(/^c&c_/i, '').toLowerCase(), path.join(dir, d.name));
  return out;
}

export function measure(name, dir, write = atomicWrite) {
  const files = path.join(dir, 'files'), names = fs.readdirSync(files), md = fs.readFileSync(path.join(dir, 'REPORT.md'), 'utf8'), g = (r) => md.match(r)?.[1] ?? null;
  const lsd = names.find((f) => /\.lsd$/i.test(f)); if (!lsd) throw Error('no static object file');
  const st = readStatics(fs.readFileSync(path.join(files, lsd))).map((s) => ({ m: s.name.toLowerCase(), x: s.t[3], y: s.t[7], z: s.t[11], yaw: Math.round((Math.atan2(s.t[4], s.t[0]) * 180) / Math.PI) }));
  const base = st.filter((s) => /^m[gn][a-z]+_ag_1(_r)?$/.test(s.m)), props = st.filter((s) => /^(dsp|vdx|o_|pine|tree|rock)/.test(s.m) && !/vis|\./.test(s.m));
  const terrain = names.filter((f) => /\.w3d$/i.test(f)).sort((a, b) => fs.statSync(path.join(files, b)).size - fs.statSync(path.join(files, a)).size)[0];
  let ground = null; try { ground = loadGround(path.join(files, terrain)); } catch {}
  const against = (p) => ground ? againstTerrain(p, ground.height) : null;
  const group = props.map(() => -1), sizes = [];
  props.forEach((_, i) => { if (group[i] >= 0) return; const id = sizes.length, todo = [i]; let n = 0; group[i] = id; while (todo.length) { const a = props[todo.pop()]; n++; props.forEach((b, j) => { if (group[j] < 0 && Math.hypot(a.x - b.x, a.y - b.y) < 6) { group[j] = id; todo.push(j); } }); } sizes.push(n); });
  const rich = props.map((p, i) => ({ ...p, kind: KIND.find((k) => k[1].test(p.m))[0], group: sizes[group[i]], base: base.length ? Math.min(...base.map((b) => Math.hypot(b.x - p.x, b.y - p.y))) : null, wall: against(p) }));
  const kinds = {};
  for (const [k] of KIND) { const a = rich.filter((p) => p.kind === k); if (!a.length) continue; kinds[k] = { count: a.length, medianGroup: med(a.map((p) => p.group)), alonePct: pct(a, (p) => p.group === 1), medianMetresToBase: med(a.filter((p) => p.base !== null).map((p) => p.base)), againstPct: pct(a.filter((p) => p.wall !== null), (p) => p.wall), turnedPct: pct(a, (p) => p.yaw % 90 !== 0) }; }
  const models = {}; for (const p of props) models[p.m] = (models[p.m] || 0) + 1;
  const top = Object.entries(models).sort((a, b) => b[1] - a[1]);
  let big = 0; for (const f of names.filter((f) => /\.dds$/i.test(f))) { const h = fs.readFileSync(path.join(files, f)).subarray(0, 24); if (h.toString('latin1', 0, 4) === 'DDS ' && Math.max(h.readUInt32LE(12), h.readUInt32LE(16)) >= 512) big++; }
  if (write === atomicWrite) fs.mkdirSync(path.join(OUT, 'rows'), { recursive: true });
  const row = (o) => JSON.stringify({ map: name, ...o });
  write(path.join(OUT, 'rows', name + '.props.jsonl'), rich.map((p) => row({ model: p.m, kind: p.kind, stock: stock.has(p.m), x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: p.yaw, groupSize: p.group, metresToBase: p.base === null ? null : +p.base.toFixed(1), against: p.wall })).join('\n') + '\n');
  write(path.join(OUT, 'rows', name + '.buildings.jsonl'), base.map((b) => row({ building: b.m.replace(/_ag_1(_r)?$/, ''), team: b.m.startsWith('mg') ? 'GDI' : 'Nod', x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), yaw: b.yaw })).join('\n') + '\n');
  return { map: name, sizeMetres: g(/\.w3d\s+(\d+x\d+) m,/), walkablePct: +g(/walkable (\d+)%/) || null, packagedTextures512: big, lightFile: names.some((f) => /\.wlt$/i.test(f)), props: props.length, kinds,
    stockModels: top.filter(([m]) => stock.has(m)).slice(0, 15), otherModels: top.filter(([m]) => !stock.has(m)).slice(0, 10) };
}

export async function lessonChoices(facts, ours, fetcher = guardedFetch) {
  const prompt = 'Choose up to five useful lesson topics for a map builder from these measured numeric differences. Return only JSON: {"topics":["placement","base dressing","cover","ground and size","textures","lights","nature"]}. Do not write sentences, claims, numbers, reasons, advice, or infer anything. Select only topics directly relevant to the measurements.\n' + JSON.stringify({ thisMap: facts, ourMap: ours });
  const choiceSchema = { type: 'object', required: ['topics'], properties: { topics: { type: 'array', maxItems: 5, items: { type: 'string', enum: ['placement', 'base dressing', 'cover', 'ground and size', 'textures', 'lights', 'nature'] } } } };
  const res = await fetcher(OLLAMA, { method: 'POST', signal: AbortSignal.timeout(300000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, stream: false, format: choiceSchema, think: false, keep_alive: '2m', options: { temperature: 0, num_predict: 200, num_ctx: 8192 }, prompt }) }, stopped);
  if (!res.ok) throw Error('PC Ollama HTTP ' + res.status);
  const j = JSON.parse((await res.json()).response);
  const allowed = ['placement', 'base dressing', 'cover', 'ground and size', 'textures', 'lights', 'nature'];
  if (!Array.isArray(j.topics) || j.topics.length > 5 || j.topics.some(t => !allowed.includes(t))) throw Error('invalid topic selection');
  return [...new Set(j.topics)];
}

export function renderLessons(facts, ours, topics) {
  const claims = measuredClaims(facts, ours);
  const output = [];
  for (const topic of topics) {
    const relevant = claims.filter(c => topic === 'placement' || topic === 'base dressing' ? c.field.startsWith('kinds.') || c.field === 'props' :
      topic === 'cover' ? c.field.endsWith('.againstPct') || c.field.endsWith('.alonePct') :
      topic === 'textures' ? c.field === 'packagedTextures512' : topic === 'ground and size' ? ['walkablePct', 'props'].includes(c.field) :
      topic === 'nature' ? /tree|rock|crystal/.test(c.field) : /light/.test(c.field));
    if (relevant.length) output.push({ topic, claims: relevant });
  }
  return output;
}

export function againstTerrain(p, height) {
  const here = height(p.x, p.y, 'bottom'); if (here === null) return null;
  const hs = Array.from({ length: 16 }, (_, i) => height(p.x + 5 * Math.cos((i * Math.PI) / 8), p.y + 5 * Math.sin((i * Math.PI) / 8), 'top'));
  if (hs.every(h => h === null)) return null;
  return hs.some(h => h !== null && Math.abs(h - here) > 2.5);
}

function summary() {
  const done = fs.readdirSync(OUT).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(OUT, f), 'utf8'))).filter((d) => d.facts);
  const kindRows = KIND.map(([k]) => { const a = done.filter((d) => !d.facts.map.startsWith('ours')).map((d) => d.facts.kinds[k]).filter(Boolean); if (!a.length) return null; const m = (key) => med(a.map((x) => x[key]).filter((v) => v !== null)); const o = done.find((d) => d.facts.map === OURS)?.facts.kinds[k]; return `| ${k} | ${a.length} | ${m('medianGroup') ?? ''} | ${m('medianMetresToBase') ?? ''} | ${m('againstPct') ?? ''} | ${m('turnedPct') ?? ''} | ${o ? `${o.medianGroup} / ${o.medianMetresToBase ?? ''} / ${o.againstPct ?? ''} / ${o.turnedPct}` : 'none'} |`; }).filter(Boolean);
  const used = {}; for (const d of done) if (!d.facts.map.startsWith('ours')) for (const [m] of d.facts.stockModels) used[m] = (used[m] || 0) + 1;
  const topics = {}; for (const d of done) for (const t of d.ai?.topics || []) (topics[t] ??= []).push(d.facts.map);
  atomicWrite(path.join(OUT, 'ALL-MAPS.md'), `# What ${done.length} maps teach us\n\nNumbers are measured by script from the files; nothing is played. Topic choices are AI selected; lesson claims below are computed.\n\n## Placement by kind (middle value across other maps)\n| kind | maps | group size | m to base | against % | turned % | ours: group / m / against / turned |\n|---|---:|---:|---:|---:|---:|---|\n${kindRows.join('\n')}\n\n## Stock models used on most maps\n${Object.entries(used).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([m, n]) => `- ${m}: ${n} maps`).join('\n')}\n\n## AI-selected topics\n${Object.entries(topics).map(([t, maps]) => `- ${t}: ${maps.slice(0, 12).join(', ')}`).join('\n')}\n`);
  const themeFile = path.join(OUT, 'map-themes.json');
  const themes = fs.existsSync(themeFile) ? JSON.parse(fs.readFileSync(themeFile, 'utf8')) : {};
  for (const kind of ['props', 'buildings']) { const dir = path.join(OUT, 'rows'); atomicWrite(path.join(OUT, `dataset-${kind}.jsonl`), fs.readdirSync(dir).filter((f) => f.endsWith(`.${kind}.jsonl`)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8').trim()).filter(Boolean).flatMap(chunk => chunk.split('\n')).map(line => {
    if (kind !== 'props') return line;
    const row = JSON.parse(line);
    return JSON.stringify({ ...row, theme: themes[row.map]?.theme ?? 'unknown' });
  }).join('\n') + '\n'); }
  return done.length;
}

// every map file on this PC, one per name; our own builds are skipped
function findMixes() {
  const home = os.homedir(), places = ['C:/Program Files/EA Games/Renegade/Data', path.join(home, 'AppData/Local/VirtualStore/Program Files/EA Games/Renegade/Data'), path.join(home, 'AppData/Roaming/Renegade/Client/ttfs/files'), 'C:/Games/RenegadeFDS/Server/data', path.join(ROOT, 'tools/map-system/tt-server/serverfiles/data'), path.join(ROOT, 'custom-maps-inbox'), path.join(ROOT, 'Mix Base maps')];
  const out = new Map();
  for (const dir of places) if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) {
    const n = f.replace(/^[0-9A-F]{8}\./i, '');
    if (!/^(c&c_.*|m\d\d.*|skirmish.*)\.mix$/i.test(n) || /peniswar|c&c_test\.|snowfrst|snowstev/i.test(n)) continue;
    const key = n.slice(0, -4).replace(/^c&c_/i, '').toLowerCase(); if (!out.has(key)) out.set(key, path.join(dir, f));
  }
  return out;
}

if (RUN && arg('--measure-own')) {
  const name = arg('--measure-own'), dir = ownBreakdown(name);
  measure(name, dir, (file, data) => atomicWrite(path.join(dir, path.basename(file)), data));
  process.exit(0);
}
const stopped = () => isStopped(HERE);
if (RUN) {
try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
fs.mkdirSync(OUT, { recursive: true });
async function breakdown(mix, dest) {
  if (!await waitWhileGame({ stopped })) throw Error('STOP requested');
  const result = await guardedCommand(process.execPath, [path.join(ROOT, 'tools/renegade-builder/mix-inspect.mjs'),
    mix.split(path.sep).join('/'), dest.split(path.sep).join('/')], { stopped, timeout: 600000 });
  if (!result.ok) throw Error(result.out);
}
if (arg('--add')) { const mix = path.resolve(arg('--add')), name = path.basename(mix, '.mix').replace(/^[0-9A-F]{8}\./i, ''); await breakdown(mix, path.join(SRC, 'community', name)); args.push('--one', name.replace(/^c&c_/i, '').toLowerCase()); }
let maps = find(); let breakdownFailed = 0; const one = arg('--one');
if (args.includes('--find-all')) {
  const mixes = findMixes(); console.log('map files found:', mixes.size);
  for (const [key, mix] of mixes) {
    if (stopped()) break;
    if (maps.has(key)) continue;
    const dest = path.join(SRC, 'community', path.basename(mix).replace(/^[0-9A-F]{8}\./i, '').slice(0, -4));
    try { await breakdown(mix, dest); console.log('broke down', key); } catch (e) { breakdownFailed++; console.log('FAIL breakdown', key, e.message.slice(0, 120)); }
  }
  maps = find();
}
const inputs = [fileURLToPath(import.meta.url), path.join(HERE, 'lesson-claims.mjs'),
  path.join(ROOT, 'tools/renegade-builder/ground-height.mjs'), path.join(ROOT, 'tools/renegade-builder/lsd-statics-survey.mjs')];
const version = fingerprint(inputs) + createHash('sha256').update(JSON.stringify([...stock].sort())).digest('hex');
const ownKey = fingerprint([maps.get(OURS)]);
const ownRows = new Map();
const ours = measure(OURS, maps.get(OURS), (file, contents) => ownRows.set(file, contents));
const selected = one ? [[one, maps.get(one)]] : [...maps];
let completed = 0, failed = breakdownFailed;
for (const [name, dir] of selected) {
  if (stopped()) break;
    const out = path.join(OUT, name + '.json');
  try {
    const key = fingerprint([dir]);
    const noAI = args.includes('--no-ai');
      const input = { key, ownKey, version, noAI, model: MODEL, lessonVersion: 2 };
    const rowFiles = ['props', 'buildings'].map(kind => path.join(OUT, 'rows', name + '.' + kind + '.jsonl'));
    const previous = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : null;
    const rowsKey = rowFiles.every(f => fs.existsSync(f)) ? fingerprint(rowFiles) : null;
    if (!one && reusableLesson(previous, input, rowsKey)) {
      completed++;
      continue;
    }
    const rows = name === OURS ? ownRows : new Map();
    const facts = name === OURS ? ours : measure(name, dir, (file, contents) => rows.set(file, contents));
    let ai = null;
    if (!noAI && !name.startsWith('ours') && facts.props >= 10) {
      if (!await waitWhileGame({ stopped })) break;
      try { ai = { topics: await lessonChoices(facts, ours) }; }
      catch (e) {
        // Keep the last good lesson available while a refresh is retried.
        if (previous && !previous.ai?.error) throw e;
        ai = { error: e.message.slice(0, 160), ideas: [] };
      }
    }
    if (stopped()) break;
    if (previous && !previous.ai?.error) {
      const archive = path.join(OUT, 'lesson-history');
      fs.mkdirSync(archive, { recursive: true });
      const backup = path.join(archive, name + '-' + fingerprint([out]) + '.json');
      if (!fs.existsSync(backup)) atomicWrite(backup, fs.readFileSync(out));
    }
    for (const [file, contents] of rows) atomicWrite(file, contents);
    atomicWrite(out, JSON.stringify({ ...previous, at: new Date().toISOString(), input, rowsKey: fingerprint(rowFiles), facts,
      claims: name.startsWith('ours') ? [] : measuredClaims(facts, ours), lessons: renderLessons(facts, ours, ai?.topics || []), ai, model: ai ? MODEL : null, verification: 'measured claims; topics selected by AI' }, null, 1));
    if (ai?.error) throw Error(ai.error);
    completed++;
    console.log('OK', name, 'props', facts.props, 'topics', ai?.topics.length ?? '-');
  } catch (e) { failed++; console.log('FAIL', name, e.message.slice(0, 160)); }
}
if (!stopped() && !failed && completed === selected.length) console.log('summary of', summary(), 'maps ->', path.join(OUT, 'ALL-MAPS.md'));
console.log('WORK ' + JSON.stringify({ attempted: selected.length + breakdownFailed, completed, failed }));
}
