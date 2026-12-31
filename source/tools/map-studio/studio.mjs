// studio.mjs (25 Dec 2026): the one command an AI (or a person) runs. Code mode: every command prints ONE short JSON object; the long
// logs go to AI/logs and the maps to AI/output. Run it through AI/map.mjs.
import { onFoot } from './infantry-map.mjs';
import { ask } from './ask-agent.mjs';
import { pack } from './pack.mjs';
import { ready } from './ready.mjs';
import { readConfig, saveGame } from './config.mjs';
import { importGame, findGame, addTextures, blankLevel } from './import-game.mjs'; import { PACKS, install, installed } from '../renegade-builder/texture-pack.mjs';
import { badProps, dropProps, lighterDesign, MOST } from './repair.mjs'; import { countIn } from '../renegade-builder/draw-work.mjs';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expand, THEMES, CARDS, SHAPES, agyPath } from './expand.mjs';

// these two measure the game's own objects as they load. On a new computer "setup" must run before the game data is linked, so they wait for it
const READY = fs.existsSync(new URL('../game-data/catalog/structure-kits.json', import.meta.url));
const { ALL: STRUCTURES, LIB: PLACES, check: checkStructures, guide: structureGuide, objects: objectGuide, wished: wishedStructures } = READY ? await import('./structures.mjs') : {};
const { choose, catalogue, REAL } = READY ? await import('./realism.mjs') : {};
import { loadPlan, planBrief, planSvg, readingExam } from './drawing.mjs';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), BUILDER = path.join(ROOT, 'source/tools/renegade-builder'), OUT = path.join(ROOT, 'output/maps'), LOGS = path.join(ROOT, 'logs');
const CLONE = '--clone=_MCT$|_LT$|_AG_|^MPDR|^MPGDR|^REF_TIB_DUMP$|^WEP#';
const env = { ...process.env }; for (const k of ['RENEGADE_KIT', 'MAPBUILDER_PROJECT', 'MAPBUILDER_HOME', 'RENEGADE_DATA']) delete env[k];   // never a live kit
const rel = (p) => path.relative(ROOT, p).replaceAll('\\', '/');
const designFile = (n) => path.join(BUILDER, 'designs', n + '.design.json');
import { clearDoorways } from './clear-doorways.mjs';
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const WORKERS = Math.max(2, Math.min(5, Math.floor(os.cpus().length / 2)));

// how much of a processor one job gets now: 1 on a quiet computer, a half when twice as many jobs run as it has processors (Windows gives no load: 1)
export const share = (load = os.loadavg()[0], cpus = os.cpus().length) => Math.min(1, cpus / Math.max(load, 1));
export const run = (args, { cwd = BUILDER, minutes = 5 } = {}) => new Promise((done) => {
  const c = spawn(process.execPath, args, { cwd, env, windowsHide: true }); let text = '';
  // 28 Dec: the limit counts work, not the clock. With several maps at once a good layout got half a processor and was stopped at 5 minutes as "did not finish".
  // Never more than four times the limit, so something that runs for ever is still stopped
  let left = minutes * 60000, last = Date.now(); const end = last + 4 * left;
  const timer = setInterval(() => { const now = Date.now(); left -= (now - last) * share(); last = now; if (left <= 0 || now > end) { clearInterval(timer); text += '\nTIMED OUT'; c.kill(); } }, Math.min(5000, left / 4));
  for (const s of [c.stdout, c.stderr]) s.on('data', (b) => { text += b; });
  c.on('close', (code) => { clearInterval(timer); done({ code: code ?? 99, text }); });
});
async function pool(jobs, n = WORKERS) { const out = [], todo = jobs.map((j, i) => [j, i]); await Promise.all(Array.from({ length: n }, async () => { while (todo.length) { const [j, i] = todo.shift(); out[i] = await j(); } })); return out; }

// ---- the package's own tests. 28 Dec: one file of them took 17 minutes in one go and was stopped at ten. Each test now runs by itself, several at once, and
// has the ten minutes to itself; a test that did not report back counts as failed, so none can go missing
export const testNames = (text) => { const names = [...text.matchAll(/^test\((['"`])((?:\\.|(?!\1).)*)\1/gm)].map((m) => m[2].replace(/\\(.)/g, '$1')), all = (text.match(/^test\(/gm) ?? []).length; if (names.length !== all || new Set(names).size !== all) throw new Error('a test without a plain name of its own'); return names; };
export async function selfTest(files = ['studio.test.mjs', 'ask-agent.test.mjs', 'plain-answers.test.mjs', 'edit-map.test.mjs', 'change-words.test.mjs', 'dress-bugs.test.mjs', 'import-game.test.mjs'], here = path.dirname(fileURLToPath(import.meta.url))) {
  const jobs = files.flatMap((f) => testNames(fs.readFileSync(path.join(here, f), 'utf8')).map((name) => ({ f, name })));
  const got = await pool(jobs.map(({ f, name }) => async () => {
    const r = await run(['--test', '--test-reporter=tap', '--test-name-pattern=^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', path.join(here, f)], { minutes: 10 });
    return !r.code && /^# pass 1$/m.test(r.text) ? null : name + ': ' + (/TIMED OUT$/.test(r.text) ? 'did not finish in 10 minutes' : (/^\s*error: (.+)/m.exec(r.text)?.[1] ?? 'did not report a pass').slice(0, 300));
  }));
  const bad = got.filter(Boolean); return { ok: !bad.length, says: ['tests ' + jobs.length, 'pass ' + (jobs.length - bad.length), 'fail ' + bad.length, ...bad.map((q) => '✖ ' + q)] };
}

// every other test file: one for each single tool
export async function toolTests(root = path.join(ROOT, 'source/tools')) {
  const files = fs.readdirSync(root, { recursive: true }).map(String).filter((f) => f.endsWith('.test.mjs') && !/node_modules|game-data|map-studio.(studio|ask-agent|edit-map|dress-bugs|import-game)\.test/.test(f)).sort();
  const got = await pool(files.map((f) => async () => { const r = await run(['--test', '--test-reporter=tap', path.join(root, f)], { cwd: path.dirname(path.join(root, f)), minutes: 5 }); return !r.code && /^# pass [1-9]/m.test(r.text) ? null : f + ': ' + (/TIMED OUT$/.test(r.text) ? 'did not finish in 5 minutes' : (/^\s*error: (.+)/m.exec(r.text)?.[1] ?? 'did not report a pass').slice(0, 200)); }));
  const bad = got.filter(Boolean); return { ok: !bad.length, says: ['test files ' + files.length, 'pass ' + (files.length - bad.length), 'fail ' + bad.length, ...bad] };
}

// ---- the parts
export function doctor() {
  const need = [['node 22 or newer', Number(process.versions.node.split('.')[0]) >= 22, 'install Node.js 22 or newer'],
    ...[['game textures and models', 'data/tools/game-data/Archive/always'], ['object catalogue', 'data/tools/game-data/catalog/presets-index.csv'], ['extracted maps', 'data/tools/game-data/mixes'], ['stock map study', 'data/tools/map-system/stock'], ['size measurements', 'data/updateforclaude/research/map-lessons/model-norms.json'], ['mission files', 'data/InstallDisk/Data/M01.mix'], ['level template', 'data/LevelEdit/Renegade/Data/C&C_Peniswar.mix'], ['building table', 'output/maps/peniswar-nodes.csv']].map(([n, p]) => [n, fs.existsSync(path.join(ROOT, p)), 'missing ' + p + ' (see INSTALL.md, "Data")']),
    ...LINKS.map(([at]) => ['link ' + at, fs.existsSync(path.join(ROOT, at)), 'run: node map.mjs setup'])];
  const bad = need.filter(([, ok]) => !ok).map(([n, , fix]) => n + ': ' + fix);
  return { ok: !bad.length, checked: need.length, problems: bad, antigravity: agyPath() ? 'installed (used only with ai=antigravity)' : 'not installed (the offline rules are used)', local: 'ai=local asks Ollama on this computer', platform: process.platform };
}
export const LINKS = [['source/tools/game-data', 'data/tools/game-data'], ['source/tools/map-system/stock', 'data/tools/map-system/stock'], ['source/tools/map-system/out', 'output/maps'], ['source/updateforclaude/research', 'data/updateforclaude/research'], ['source/InstallDisk', 'data/InstallDisk'], ['source/LevelEdit', 'data/LevelEdit']];
// a pack of pictures somebody else made: this person's own download is read, nothing of it goes into the package
export function textures(file = '') {
  if (!file) return { ok: true, here: installed(), known: Object.fromEntries(Object.entries(PACKS).map(([n, P]) => [n, { says: P.says, page: P.page, grounds: Object.fromEntries(Object.entries(P.grounds).map(([look, G]) => [look, Object.keys(G)])) }])), next: installed().length ? 'every new map uses it by itself. "with the old textures" in a wish gives the pictures of the game' : 'download the pack from its page, then: node map.mjs textures "<the zip>"' };
  const r = install(file); addTextures(ROOT); return { ok: true, ...r, next: 'every new map uses it now by itself ("with the old textures" in a wish gives the pictures of the game). A map made with it carries the pictures it uses: ask the makers before you give such a map to others' };
}
export function setup({ game } = {}) {
  const made = [];
  if (game) saveGame(game);
  const folder = readConfig().gameFolder || findGame(); let got = null;
  // the raw game files come out of the person's own game; what is there already is left alone
  if (folder) { got = importGame(folder, path.join(ROOT, 'data'), { tables: path.join(ROOT, 'tables'), say: (t) => process.stderr.write('from the game: ' + t + '\n') }); if (!got.ok) return { ...got, next: 'node map.mjs setup game="<the folder that holds the folder Data of the game>"' }; if (!readConfig().gameFolder) saveGame(folder); }
  else if (!fs.existsSync(path.join(ROOT, 'data/tools/game-data/Archive/always'))) return { ok: false, why: 'the game was not found', next: 'node map.mjs setup game="<the folder that holds the folder Data of the game>"' };
  blankLevel(ROOT); const own = addTextures(ROOT);
  for (const d of ['output/maps', 'output/briefs', 'logs', 'data/updateforclaude/research/map-breakdowns/community']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
  const nodes = path.join(ROOT, 'data/tools/map-system/base/peniswar-nodes.csv'), used = path.join(OUT, 'peniswar-nodes.csv');
  if (!fs.existsSync(used) && fs.existsSync(nodes)) fs.copyFileSync(nodes, used);
  for (const [at, to] of LINKS) {
    const link = path.join(ROOT, at), target = path.join(ROOT, to);
    if (fs.existsSync(link) || !fs.existsSync(target)) continue;
    fs.rmSync(link, { force: true }); fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(process.platform === 'win32' ? target : path.relative(path.dirname(link), target), link, 'junction'); made.push(at);
  }
  return { made, ...(got && { game: got.game, maps: got.firstMaps }), ownTextures: own.added, ...(own.refused.length && { texturesRefused: own.refused }), ...((d) => ({ ...d, ...(d.ok && { finished: 'Setup is done. You do it only once.', nowDoThis: ['Make a map with your local AI (Ollama must be running): node map.mjs ask "a snowy valley at night with a lab and a bridge"', 'Or without any AI: node map.mjs make "a snowy valley at night with a lab and a bridge" name=firstmap', 'Then copy the file C&C_....mix from output/maps/<name>/with-base-spawns into the Data folder of the game', 'Or use the chat window, where you can drop pictures in: node map.mjs window (on Windows: double-click START.bat)'] }) }))(doctor()) };
}

export async function design(wish, o = {}) {
  // a drawing: what stands on it goes into the wish, its roads or its lake into the layout (drawing.mjs)
  let drawn = null, plan = null; if (o.drawing) { plan = await loadPlan(o.drawing, { root: ROOT, name: o.name }); drawn = await planBrief(plan.plan, { drawShape: drawPlan, look: expand(wish || 'map', { theme: o.theme }).look }); wish = [wish, drawn.words].filter(Boolean).join(' with '); if (drawn.shape) o = { ...o, shape: drawn.shape }; if (drawn.ground) SHAPES.drawn = drawn.ground; }
  const b = choose(expand(wish, { ai: o.ai, theme: o.theme, time: o.time, gates: o.gates }), o);
  if (drawn) { b.drawn = { ground: drawn.ground, west: drawn.west, east: drawn.east }; if (drawn.arrange) { const lake = b.places.find((p) => p.kind === 'waterfall lake'); if (lake) Object.assign(lake, { arrange: drawn.arrange, asked: true }); else throw new Error('the lake of the drawing did not get into the wish: do not write "no lake" beside a drawing with one'); } }
  const name = slug(o.name ?? (b.title || b.theme)).slice(0, 26) || 'map';
  let id = name, n = 2; while (fs.existsSync(designFile(id)) || fs.existsSync(path.join(OUT, id))) id = name + '-' + n++;
  const work = path.join(LOGS, id); fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, 'brief.json'), JSON.stringify(b, null, 1));
  const first = Number(o.seed ?? 1), tries = Math.max(1, Math.min(12, Number(o.tries ?? 5)));
  const seeds = Array.from({ length: tries }, (_, i) => first + i);
  if (drawn?.ground) { const keep = new Set([...drawn.west, ...drawn.east].map((p) => p.site)); let more = 0; b.places = b.places.filter((p) => p.asked || (keep.size < 2 && more++ < 1)).map((p) => ({ ...p, avoid: [...keep] })); b.drawn.avoid = [...keep]; fs.writeFileSync(path.join(work, 'brief.json'), JSON.stringify(b, null, 1)); }   // the corners where Tiberium is drawn stay free for it
  // the shape: asked for, or a different one for every try, leaving out what the last maps used so they do not all look alike
  if (o.shape && !SHAPES[o.shape]) throw new Error('no shape called ' + o.shape + '. There is: ' + Object.keys(SHAPES).join(', '));
  const asked = o.shape ?? b.shape, order = Object.keys(SHAPES), used = recentShapes(), fresh = order.filter((s) => !used.includes(s));
  const start = [...wish].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, first), wide = b.places.some((p) => p.asked && WIDE_PLACES.includes(p.kind)), list = wide ? turned(ROOMY, used) : fresh.length ? fresh : order, shapes = seeds.map((_, i) => asked ?? list[(start + i) % list.length]);
  await pool(seeds.map((s, i) => () => run([fileURLToPath(new URL('try-seed.mjs', import.meta.url)), work, String(s), shapes[i]])));
  const got = (list) => list.map((s) => { const f = path.join(work, 'seed-' + s + '.json'); return fs.existsSync(f) ? readJson(f) : { seed: s, error: 'did not finish' }; });
  let all = got(seeds);
  // every layout too open and no shape asked for: the ground plans that leave room for wide places are tried before giving up
  if (!asked && !wide && all.every((r) => r.faults?.some((f) => /% of the ground/.test(f)))) {
    const more = turned(ROOMY, used).slice(0, 3), next = more.map((_, i) => first + tries + i); await pool(next.map((s, i) => () => run([fileURLToPath(new URL('try-seed.mjs', import.meta.url)), work, String(s), more[i]]))); all = [...all, ...got(next)];
  }
  // 29 Dec: a harvester gate needs a clear yard, a field and a straight way between: half of the layouts have that. No room in the first five? Up to ten others are laid out before the map goes without one
  for (let round = 1; b.harvesterGates && round <= 2 && !drawn && !all.some((r) => r.report?.harvesterGates?.made && !r.faults.length); round++) {
    const next = Array.from({ length: 5 }, (_, i) => first + 40 * round + i); process.stderr.write('no room for the harvester gates yet: trying other layouts\n'); await pool(next.map((s, i) => () => run([fileURLToPath(new URL('try-seed.mjs', import.meta.url)), work, String(s), asked ?? order[(start + tries + 5 * round + i) % order.length]]))); all = [...all, ...got(next)];
  }
  const good = all.filter((r) => r.report && !r.faults.length).sort((a, c) => missing(a) - missing(c) || c.report.interest - a.report.interest);
  if (!good.length) return { ok: false, name: id, ...(drawn && { fromDrawing: { plan: rel(plan.file), asDrawn: drawn.kept, notAsDrawn: drawn.changed } }), why: 'none of ' + all.length + ' layouts passed', tried: all.map((r) => ({ seed: r.seed ?? r.report?.seed, why: r.error ?? r.faults.slice(0, 3) })), log: rel(work) };
  const best = good[0], r = best.report;
  if (drawn) for (const [s, w] of Object.entries(drawn.scenes ?? {})) ((r.field?.scenes ?? []).some((q) => q.startsWith(s)) ? drawn.kept : drawn.changed).push(w + ((r.field?.scenes ?? []).some((q) => q.startsWith(s)) ? ': ' + s + ', beside a road near by, not always on the drawn spot' : ': no fitting place was found for it'));
  // said as it is: on its spot, somewhere else, or not there
  if (drawn?.ground) { drawn.kept = drawn.kept.filter((k) => !/^Tiberium field/.test(k)); for (const side of ['west', 'east']) for (const w of drawn[side]) { const p = r.placed.find((q) => q.kind === w.kind && (q.half === 'east') === (side === 'east')); (p?.site === w.site ? drawn.kept : drawn.changed).push('Tiberium field ' + side + ' ' + w.site + (p ? (p.site === w.site ? '' : ': stands in the ' + p.site + ', no room on the drawn spot') : ': no room for it')); } }
  const d = { ...best.design, name: id, theme: b.look, note: 'map-studio: ' + wish, studio: { wish, shape: r.shape, theme: b.theme, seed: r.seed, cards: Object.fromEntries(Object.entries(b.cards).map(([k, v]) => [k, v.pick])) } };
  if (b.infantry) Object.assign(d, onFoot(d));
  fs.writeFileSync(designFile(id), JSON.stringify(d, null, 1));
  for (const s of seeds) fs.rmSync(path.join(work, 'seed-' + s + '.json'), { force: true });
  fs.writeFileSync(path.join(work, 'design-report.json'), JSON.stringify({ brief: b, report: r, others: all.map((q) => ({ seed: q.report?.seed ?? q.seed, interest: q.report?.interest, faults: q.faults ?? q.error })) }, null, 1));
  return { ok: true, name: id, ...(drawn && { fromDrawing: { plan: rel(plan.file), asDrawn: drawn.kept, notAsDrawn: drawn.changed } }), shape: r.shape + ': ' + r.shapeSays, ...(b.infantry && { kindOfMap: 'infantry only: Power Plant, Refinery, Barracks / Hand of Nod and two guns each. No vehicles to buy; the harvesters drive' }), ...(r.teleporters?.made && { teleporters: r.teleporters.says }), ...(r.tankGates?.made && { tankGates: r.tankGates.says }), ...(r.harvesterGates?.made && { harvesterGates: r.harvesterGates.says }), ...(r.ionStorm?.made && { ionStorm: r.ionStorm.says }), ...(r.rocketRain?.made && { rocketRain: r.rocketRain.says }), ...(r.skyStrikes?.made && { skyStrikes: r.skyStrikes.says }), rooms: r.fitted?.rooms, theme: b.theme, time: b.time, seed: r.seed, answeredBy: b.ai, cards: Object.fromEntries(Object.entries(b.cards).map(([k, v]) => [k, v.pick + ' (' + v.from + ')'])), placed: [...r.placed.map((p) => p.place + ' @ ' + p.site), ...r.outposts, ...(r.vaults ? ['three key-card bunkers'] : [])], askedButLeftOut: [...(b.dropped ?? []).map((l) => l.kind + ': ' + (l.why ?? 'one map takes one place of this kind')), ...r.leftOut.filter((l) => l.asked).map((l) => l.kind + ': ' + l.why), ...(r.fitted?.askedNot ?? []).map((n) => n + ': no cave of this shape has room for it'), ...(r.field?.askedNot ?? []).map((n) => n + ': found no fitting place')], bases: { tunnels: r.real?.entrance, gate: r.real?.gate, kind: r.real?.base, ground: r.real?.ground ?? 'usual' }, beside_the_roads: [...new Set(r.field?.scenes ?? [])], tunnels: r.tunnels, structures: { base: r.real?.groups, caves_and_tunnels: [...new Set([...(r.fitted?.groups ?? []), ...(r.fitted?.tunnels ?? [])])], why_there: r.field?.where, askedButNoRoom: wishedStructures(wish).filter((n) => !(r.field?.scenes ?? []).includes(n) && !(r.real?.groups ?? []).includes(n) && !(r.fitted?.groups ?? []).includes(n) && !(r.fitted?.tunnels ?? []).includes(n)) }, interest: r.interest, relief: r.relief, lanes: r.lanes, passed: good.length + ' of ' + tries + ' layouts', log: rel(work) };
}
const recentShapes = () => { const dir = path.join(BUILDER, 'designs'); return fs.readdirSync(dir).filter((f) => /\.design\.json$/.test(f) && !f.startsWith('_')).map((f) => [fs.statSync(path.join(dir, f)).mtimeMs, f]).sort((a, c) => c[0] - a[0]).slice(0, 5).flatMap(([, f]) => { try { return readJson(path.join(dir, f)).terrain?.network?.outline?.shape ?? []; } catch { return []; } }); };
const missing = (r) => r.report.leftOut.filter((l) => l.asked).length + (r.report.field?.askedNot?.length ?? 0) + (r.report.fitted?.askedNot?.length ?? 0);

const FULL = 'light enough to draw: no water or ground painted many times over';
const VIEW = 'the fullest view can be drawn smoothly';
const STEPS = (id, mix, dir) => {
  const spawns = path.join(dir, 'with-base-spawns', path.basename(mix));
  return [
    ['design rules', ['design-check.mjs', designFile(id)]],
    ['objects stand on the ground, guns out of range', ['check-object-placement.mjs', id]],
    ['players cannot get stuck, whole map', ['move-check.mjs', id]],
    ['the two halves differ and are fair to both teams', ['halves-check.mjs', id]],
    ['narrow roads, tunnels, and real ways into each base', ['routes-check.mjs', id]],
    ['both bases can be attacked', ['siege-check.mjs', id]],
    ['buildings and mission pieces stand on the ground', ['mission-footing.mjs', id]],
    ['tunnel ramps are closed', ['roof-cover.mjs', id]],
    ['no pointed ground', ['peak-check.mjs', id]],
    ['every tunnel joins up, with more than one way out', ['tunnel-join.mjs', id]],
    ['tunnel textures join', ['texture-joins.mjs', id]],
    ['no holes in the ground', ['hole-check.mjs', id], { minutes: 12 }],
    ['cave contents clear of the rock', ['in-rock.mjs', id]],
    ['no gap round a cave frame', ['--test', 'frame-closed.test.mjs']],
    ['no two objects share an id', ['id-collision-check.mjs', mix]],
    ['level file is sound', ['verify-chunks.mjs', mix]],
    ['script names exist', ['check-scripts.mjs', mix]],
    ['both teams can spawn in every building', ['check-spawns.mjs', id, spawns, path.join(path.dirname(spawns), 'spawns.json')]],
    ['static objects on the ground', ['audit-level-statics.mjs', mix, id]],
    ['objects are where the design says', ['check-built-objects.mjs', id, mix]],
    ['every object is exactly where the design put it', ['as-designed.mjs', id, mix]],
    ['no hard line where two pieces of ground meet', ['ground-joins.mjs', id]],
    // 29 Dec, the owner: "ensure that no lines appear when building maps": the finished file, with its real pictures and light
    ['no lines in the finished ground', ['line-check.mjs', id, spawns]],
    ['props on the built ground', ['object-ground-check.mjs', mix, id]],
    ['no prop hangs over an edge', ['rim-gap.mjs', mix, id]],
    // reads the finished file: every object held up, no open seam, every tunnel and both bases reachable on foot, harvester road clear
    ['nothing floats, no gaps, all of it can be reached', ['sound-check.mjs', id, mix, '--json', path.join(LOGS, id, 'sound.json')]],
    ['Obelisk and 2 turrets against guard tower and 2 guns', ['defence-check.mjs', mix]],
    ['everything belongs to the theme', ['theme-check.mjs', id, mix]],
    ['wind, water and the rest are heard where they belong', ['heard-check.mjs', id, mix]],
    ['every building has its inside and its doors, and they are joined to it', ['whole-check.mjs', id, mix]],
    ['tanks get round every building, harvester roads are clear', ['yard-lanes.mjs', id, dir]],
    ['base is complete', ['check-base.mjs', dir]],
    ['harvesters reach their Tiberium', ['check-harvester-path.mjs', dir], { ok: (t) => /BLOCKED ROUTES 0/.test(t) }],
    ['no two moving parts share a number', ['own-numbers-check.mjs', spawns]],
    ['nothing a player found before: ground blended, Tiberium hurts, no flicker or stray smoke, cannons high and apart, consoles and pickups in houses', ['player-finds-check.mjs', id, spawns]],
    ...(/"rl-tankgate"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['tank gates carry a Mammoth both ways and set it down on free ground', ['tank-gate-check.mjs', id, mix]]] : []),
    ...(/"harvester_gate"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['harvesters drive through their gate and back, under the guns of their base', ['harvester-gate-check.mjs', id, mix]]] : []),
    ...(/"rocket_rain"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['the rockets come down where they burst, on open ground outside the bases', ['rocket-rain-check.mjs', id, spawns]]] : []),
    ...(/"sky_strikes"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['what falls from the sky comes down on open ground outside the bases, and all of it is in the map', ['sky-strike-check.mjs', id, spawns]]] : []),
    ...(/"map_events"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['tank drops, gunship, mutants, power cuts, switches and trigger spots work on paper, and all of it is in the map', ['map-event-check.mjs', id, spawns]]] : []),
    ...(/"vaults"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['every keycard room has its own locked door, prizes behind it and its card far away', ['vault-check.mjs', id, spawns]]] : []),
    ...(/"ion_storm"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['the ion storm strikes on open ground outside the bases, and goes on', ['ion-storm-check.mjs', id, spawns]]] : []),
    ...(/"rl-telepad"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['teleporters work both ways and let go on free ground', ['teleport-check.mjs', id, mix]]] : []),
    ['size and object counts are normal', ['check-build-metrics.mjs', mix]],
    ['nobody can see through an object we built', ['gaps-check.mjs', id]],
    [FULL, ['draw-work.mjs', mix]],
    // 29 Dec, the owner: "ensure that the fps on maps is high else it's unplayable" and "no loss in game textures": the finished file, after faster-map.mjs
    ['what is hidden from view is really hidden', ['faster-check.mjs', spawns]],
    ['not one point of the picture is lost', ['pixel-check.mjs', spawns]],
    [VIEW, ['faster-check.mjs', spawns, 'view', ...(((d) => /^city-map/.test(d?.note ?? '') || d?.thinned)(readJson(designFile(id))) ? ['city'] : [])]],
    ...(/"pine_sno"/.test(fs.readFileSync(designFile(id), 'utf8')) ? [['pine trunks on the ground', ['check-snow-pines.mjs', mix]]] : []),
  ];
};

export async function check(id) {
  const dir = path.join(OUT, id), mix = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => /^C&C_.*\.mix$/.test(f) && !/before-id-fix|idfixed/.test(f));
  if (!mix) return { ok: false, name: id, why: 'not built yet: node map.mjs build ' + id };
  const steps = STEPS(id, path.join(dir, mix), dir), work = path.join(LOGS, id); fs.mkdirSync(work, { recursive: true });
  const started = Date.now(), results = await pool(steps.map(([, args, how = {}]) => () => run(args, how)));
  const blend = await run(['blend-score.mjs', id, '--json', path.join(work, 'blend.json')]);
  const rows = steps.map(([name, , how = {}], i) => ({ name, ok: results[i].code === 0 && (!how.ok || how.ok(results[i].text)), code: results[i].code, text: results[i].text }));
  fs.writeFileSync(path.join(work, 'checks.log'), rows.map((r) => '=== ' + (r.ok ? 'PASS' : 'FAIL') + ' ' + r.name + ' (exit ' + r.code + ')\n' + r.text).join('\n'));
  const failed = rows.filter((r) => !r.ok);
  const out = { ok: !failed.length, name: id, checks: rows.length, passed: rows.length - failed.length, failed: failed.map((r) => ({ check: r.name, says: r.text.trim().split('\n').filter((l) => /fail|error|stuck|block|bad|\{/i.test(l)).slice(-2).join(' | ').slice(0, 260) || r.text.trim().slice(-200) })), load: countIn(rows.find((r) => r.name === FULL)?.text), blendScore: blend.code === 0 ? readJson(path.join(work, 'blend.json')).score : null, seconds: Math.round((Date.now() - started) / 1000), log: rel(path.join(work, 'checks.log')), playedInGame: false };
  fs.writeFileSync(path.join(dir, 'CHECKS.json'), JSON.stringify(out, null, 1));
  return { ...out, rows };
}

const setAside = (dir, work) => { const old = path.join(work, 'first-build'); let n = 1; while (fs.existsSync(old + '-' + n)) n++; fs.renameSync(dir, old + '-' + n); };
export async function build(id, o = {}) {
  if (!fs.existsSync(designFile(id))) return { ok: false, why: 'no design called ' + id };
  const dir = path.join(OUT, id); if (fs.existsSync(dir)) return { ok: false, why: rel(dir) + ' exists: every build gets a new name' };
  // 28 Dec (the owner: "the limit for name isn't to be used here"): a name given as C&C_<Name> is used exactly as it is, however long
  const map = /^C&C_[A-Za-z0-9_]+$/i.test(o.map ?? '') ? 'C&C_' + o.map.slice(4) : 'C&C_' + (o.map ?? id).split(/[^a-zA-Z0-9]+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('').slice(0, 19), work = path.join(LOGS, id); fs.mkdirSync(work, { recursive: true });
  const log = []; const step = async (name, args) => { const r = await run(args, { minutes: 14 }); log.push('=== ' + name + ' (exit ' + r.code + ')\n' + r.text); fs.writeFileSync(path.join(work, 'build.log'), log.join('\n')); return r; };
  // the design's own rules come first: a design that breaks them never becomes a map, whatever a brief score says
  // a design of before 30 Dec may have wire or crates in a tunnel entrance: they go first. The design as it was stays in the work folder
  const doors = clearDoorways(readJson(designFile(id))); if (doors.gone.length) { fs.copyFileSync(designFile(id), path.join(work, 'design-before-clear-doorways.json')); fs.writeFileSync(designFile(id), JSON.stringify(doors.design, null, 1)); log.push('=== tunnel entrances\ntaken away: ' + doors.gone.map((g) => g.name + ' at ' + g.at.slice(0, 2).map(Math.round)).join('; ')); }
  const rules = await step('design-check', ['design-check.mjs', designFile(id)]);
  if (rules.code) return { ok: false, name: id, why: 'the design breaks its rules', faults: rules.text.split('\n').filter((l) => /^(ERROR|FAIL)/.test(l)).slice(0, 5), log: rel(path.join(work, 'build.log')) };
  const mix = path.join(dir, map + '.mix'), pack = await step('package', ['peniswar-build.mjs', dir, '--design', designFile(id), '--pkg=all', '--v17-statics', '--map-name', map, CLONE]);
  if (pack.code || !fs.existsSync(mix)) return { ok: false, name: id, why: 'the build made no map: ' + pack.text.trim().split('\n').slice(-3).join(' ').slice(0, 300), log: rel(path.join(work, 'build.log')) };
  if ((await step('ids', ['id-collision-check.mjs', mix])).code === 1) { const fixed = mix.replace(/\.mix$/, '.idfixed.mix'); if (!(await step('fix ids', ['id-collision-fix.mjs', mix, fixed])).code) { fs.renameSync(mix, mix.replace(/\.mix$/, '.before-id-fix.mix')); fs.renameSync(fixed, mix); } }
  const play = path.join(dir, 'with-base-spawns', map + '.mix');
  await step('base spawns', ['apply-base-spawns.mjs', mix, '-', path.join(dir, 'build-log.txt'), play]);
  if (!fs.existsSync(play)) return { ok: false, name: id, why: 'the base spawns could not be added', log: rel(path.join(work, 'build.log')) };
  // the game is told what cannot be seen from where, so it need not draw it. Nothing looks different (guides/LESSONS.md, "Smooth maps")
  const quick = play.replace(/\.mix$/, '.quick'); if (!(await step('hide what cannot be seen', ['faster-map.mjs', play, quick])).code && fs.existsSync(quick)) fs.renameSync(quick, play);
  const c = await check(id), rows = c.rows; delete c.rows;
  // too full to draw smoothly: thinned out once and built again, instead of a map that fails
  if (!c.ok && !o.lighter && rows?.some((r) => (r.name === FULL || r.name === VIEW) && !r.ok)) {
    const { design: thin, done } = lighterDesign(readJson(designFile(id)));
    if (done.length) { setAside(dir, work); fs.writeFileSync(designFile(id), JSON.stringify(thin, null, 1)); const again = await build(id, { ...o, lighter: true }); return { ...again, thinned: { from: c.load, done } }; }
  }
  const bad = c.ok || o.repaired ? [] : badProps(rows ?? []);
  if (bad.length && bad.length <= MOST) {
    const { design: fixed, dropped, left } = dropProps(readJson(designFile(id)), bad);
    if (dropped.length && !left.length) {
      setAside(dir, work); fs.writeFileSync(designFile(id), JSON.stringify(fixed, null, 1));
      return { ...(await build(id, { ...o, repaired: true })), repaired: dropped };
    }
  }
  // 29 Dec (the owner: "everything the lvl file needs in the folder with the mix file"). It never stops a build
  let editor; try { const e = (await import('./editor-files.mjs')).editorFiles(play); editor = e.ok ? { open: rel(e.open), readMe: rel(e.readMe) } : { why: e.why }; } catch (e) { editor = { why: e.message }; }
  return { ...c, map, editor, play: rel(play), megabytes: +(fs.statSync(play).size / 1e6).toFixed(1), overhead: fs.readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => rel(path.join(dir, f)))[0] };
}

// 27 Dec: tried with a wide place on all 26 shapes: only these stayed under the limit for open ground
export const ROOMY = ['l-corner', 'c-bend', 'w-valley', 'deep-bowl', 'hourglass'], WIDE_PLACES = ['sunken crossing'];
const turned = (list, used) => [...list.filter((k) => !used.includes(k)), ...list.filter((k) => used.includes(k))];   // what the last maps used comes last

export async function make(wish, o = {}) {
  const d = await design(wish, o); if (!d.ok) return d;
  const b = await build(d.name, o); return { ok: b.ok, name: d.name, map: b.map, play: b.play, design: d, build: b };
}

export const cards = () => ({ cards: Object.fromEntries(Object.entries(CARDS).map(([k, c]) => [k, { ask: c.ask, options: Object.fromEntries(Object.entries(c.options).map(([o, v]) => [o, v.says])) }])) });
export const themes = () => ({ themes: Object.fromEntries(Object.entries(THEMES).map(([k, t]) => [k, t.says])) });
export const shapes = () => ({ shapes: Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, s.says])) });
export function places() { const p = readJson(path.join(ROOT, 'presets/places.json')).places, by = {}; for (const [n, v] of Object.entries(p)) (by[v.kind] ??= []).push(n); return { total: Object.keys(p).length, places: by }; }
export function ideas() { const f = path.join(ROOT, 'presets/ideas.json'); return fs.existsSync(f) ? { ideas: readJson(f).ideas.map(({ name, shape, theme, wish, interest }) => ({ name, shape, theme, wish, interest })) } : { ideas: [] }; }

// no layout passed: the faults most of them share, so whoever asked knows what to change
function noLayout(id) {
  const dir = path.join(LOGS, id); if (!fs.existsSync(dir)) return null;
  const tried = fs.readdirSync(dir).filter((f) => /^seed-/.test(f)).map((f) => readJson(path.join(dir, f))), count = {};
  for (const t of tried) for (const f of new Set((t.faults ?? [t.error]).map((x) => String(x).replace(/ at -?[\d.,-]+$/, '').replace(/^east half: /, '')))) count[f] = (count[f] ?? 0) + 1;
  const top = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => f + ' (' + n + ' of ' + tried.length + ')');
  return 'no layout passed: ' + (top.join('; ') || 'none finished, the computer was too busy') + '. Make it again with another name and seed=20, and ask for fewer big places';
}

// what went wrong and what to do about it, from the log of the last check
export function explain(id) {
  const fixes = readJson(path.join(ROOT, 'rules/fixes.json')).checks, f = path.join(OUT, id, 'CHECKS.json'), log = path.join(LOGS, id, 'build.log');
  if (!fs.existsSync(f)) return { ok: false, name: id, why: fs.existsSync(designFile(id)) ? (fs.existsSync(log) ? 'the build stopped: ' + fs.readFileSync(log, 'utf8').trim().split('\n').slice(-3).join(' ').slice(0, 300) : 'designed but not built: node map.mjs build ' + id) : (noLayout(id) ?? 'no such map') };
  const c = readJson(f); if (c.ok) return { ok: true, name: id, says: 'all ' + c.checks + ' checks passed. A person has to play it now' };
  const why = c.failed.map(({ check: name, says }) => { if (/TIMED OUT/.test(String(says))) return { check: name, says, means: 'the check did not finish, so nothing is known to be wrong', cause: 'the computer was too busy', do: 'node map.mjs check ' + id }; const [means, cause, act] = fixes[name] ?? ['', 'not known yet', 'person']; return { check: name, says, means, cause, do: act === 'again' ? 'make it again with another name and seed=20' : 'show this to the person: the program needs a repair' }; });
  return { ok: false, name: id, why, log: rel(path.join(LOGS, id, 'checks.log')) };
}
// a ground plan as a picture: # rock, ^ steep, + high, . open. For anyone drawing a new shape in presets/shapes.json
export async function drawShape(name) {
  if (!SHAPES[name]) return { ok: false, why: 'no shape called ' + name + '. There is: ' + Object.keys(SHAPES).join(', ') };
  const { setShape, baseDesign, SLIDE } = await import('./compose.mjs'), { slide } = await import('../renegade-builder/slide.mjs'), { heightAt } = await import('../renegade-builder/terrain-field.mjs'), { vary } = await import('../renegade-builder/vary-map.mjs'), { routes } = await import('../renegade-builder/routes-check.mjs');
  const d = setShape(slide(vary(baseDesign(), 1, { theme: 'desert', landmarks: 'none' }).design, SLIDE), name); d.terrain.network.mountains = 'jagged'; const picture = [];
  for (let y = d.extent.y - 14; y >= 14 - d.extent.y; y -= 10) { let s = ''; for (let x = -356; x <= 0; x += 5) { const h = heightAt(d, x, y), g = Math.hypot(heightAt(d, x + 3, y) - heightAt(d, x - 3, y), heightAt(d, x, y + 3) - heightAt(d, x, y - 3)) / 6; s += h > 9 ? '#' : g > 0.9 ? '^' : h > 3 ? '+' : '.'; } picture.push(s); }
  const r = routes(d), bad = r.problems.filter((p) => !/tunnel$/.test(p)); return { ok: !bad.length && r.open <= 0.5, shape: name, says: SHAPES[name].says, open: r.open, wanted: 'open at most 0.5 before places are put on it; ways: gate, front tunnel, back road', ways: r.ways, problems: bad, picture };
}
// the roads of a drawing, looked at the same way as a new shape
export async function drawPlan(shape) { const C = (await import('./compose.mjs')).SHAPES, had = SHAPES.drawn; SHAPES.drawn = C.drawn = shape; try { return await drawShape('drawn'); } finally { for (const S of [SHAPES, C]) if (had) S.drawn = had; else delete S.drawn; } }
// only look at a picture: writes the plan and a simple drawing of it, builds nothing
export async function drawing(what, o = {}) {
  const { plan, file } = await loadPlan(what, { root: ROOT, name: o.name }), b = await planBrief(plan, { drawShape: drawPlan }), svg = file.replace(/\.json$/, '.svg'); if (path.dirname(file) === path.join(ROOT, 'drawings')) fs.writeFileSync(svg, planSvg(plan, path.basename(file, '.json')));
  return { ok: true, plan: rel(file), look: fs.existsSync(svg) ? rel(svg) : undefined, layout: plan.layout, things: plan.things.map((t) => [t.colour, t.what, 'at', t.at.join(', '), t.label && '(' + t.label + ')'].filter(Boolean).join(' ')), roads: plan.roads.length, asDrawn: b.kept, notAsDrawn: b.changed, ...(b.picture && { ground: b.picture }), next: 'look at the .svg. Correct the plan by hand if something is wrong, then: node map.mjs make "<look and time of day>" drawing=' + path.basename(file, '.json') + ' name=<new name>' };
}
// ask with a picture: the program does it step by step, so a small model only has to look
export async function askWithPicture(words, o) {
  const name = slug(o.name ?? path.basename(o.picture).replace(/\.\w+$/, '')).slice(0, 20) || 'drawn'; let id = name, n = 2; while (fs.existsSync(designFile(id)) || fs.existsSync(path.join(OUT, id)) || fs.existsSync(path.join(LOGS, id))) id = name + '-' + n++;
  process.stderr.write('looking at the picture\n'); const seen = await drawing(o.picture, { name: id }); process.stderr.write('saw ' + seen.things.length + ' things and ' + seen.roads + ' roads: ' + seen.look + '\nmaking ' + id + '\n');
  const file = path.join(ROOT, seen.plan); let r; for (const seed of [1, 21]) { r = await make(words, { ai: 'none', tries: 4, ...o, picture: undefined, drawing: file, name: seed > 1 ? id + '-again' : id, seed: o.seed ?? seed }); if (r.ok || o.seed || !(r.tried || r.build?.failed?.length)) break; }
  return { ...r, saw: seen.things, note: 'Measured by the program. No map is finished before a person has played it.' };
}
export const checkNames = () => [...fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('const STEPS')[1].split('export async function check')[0].matchAll(/\['([^']+)', \[/g)].map((m) => m[1]);
// 29 Dec (the owner: "enter it and appear on the map where we specify?"): a finished map of ours once more, with a ring gate from one place to another. The old map stays
export async function teleporter(what, o = {}) {
  const { placeTeleporter, addTeleporters, placesOf } = await import('./teleporters.mjs'), { placeTankGates, addTankGates } = await import('./tank-gates.mjs'), { placeHarvesterGates } = await import('./harvester-gates.mjs'), id = [String(what).trim(), String(what).trim().toLowerCase().replace(/^c&c_|\.mix$/g, '')].find((n) => /^[\w-]+$/.test(n) && fs.existsSync(designFile(n)));
  if (!id) return { ok: false, why: 'gates can be put into maps that were made here, and ' + what + ' is not one of them. The list is in output/maps' };
  const d = readJson(designFile(id)), yes = (v, or) => (v === undefined ? or : v === true || v === 'yes'), has = (d.extra_models ?? []).filter((m) => m.teleporter).map((m) => ({ gate: m.teleporter, ...(m.model === 'rl-tankgate' && { for: m.harvester ? 'harvesters' : 'tanks' }), at: m.at.map(Math.round) }));
  const harvest = yes(o.harvester ?? o.harvesters, false); if (!o.auto && !(o.from && o.to) && !(harvest && o.to)) return { ok: true, map: id, places: placesOf(d), orNumbers: 'x,y in metres. x from ' + -d.extent.x + ' (GDI) to ' + d.extent.x + ' (Nod), y from ' + -d.extent.y + ' (south) to ' + d.extent.y + ' (north). 0,0 is the middle', hasNow: has, example: 'node map.mjs teleporter ' + id + ' from="base" to="middle" name=<new name>. both=no: one pair only. keep=yes: the gates it has stay. tanks=yes: a big gate that a Mammoth fits through. harvester=yes to="north": the harvesters drive through a gate in their base to a Tiberium field there, and back', next: 'or press "Choose where a gate leads" in the window and click on the map' };
  const got = harvest ? placeHarvesterGates(d, o.auto ? {} : { from: o.from, to: o.to }) : yes(o.tanks, false) ? (o.auto ? addTankGates(d) : placeTankGates(d, { from: o.from, to: o.to, both: yes(o.both, true) })) : o.auto ? addTeleporters({ ...d, extra_models: (d.extra_models ?? []).filter((m) => m.model !== 'rl-telepad') }) : placeTeleporter(d, { from: o.from, to: o.to, both: yes(o.both, true), keep: yes(o.keep, false) }); if (!got.report.made) return { ok: false, map: id, why: got.report.why };
  if (o.try === 'yes') return { ok: true, map: id, teleporters: got.report, note: 'only tried: nothing was built' };
  const free = (n) => !fs.existsSync(designFile(n)) && !fs.existsSync(path.join(OUT, n)), base = id.replace(/\d+$/, '').slice(0, 13) + 'gate'; let name = o.name ?? base; if (o.name && !(/^[a-z0-9][a-z0-9-]*$/.test(name) && free(name))) return { ok: false, why: name + ' is taken or no name: small letters and numbers, and every build gets a new one' }; for (let n = 2; !free(name); n++) name = base + n;
  fs.writeFileSync(designFile(name), JSON.stringify({ ...got.design, name, note: (d.note ?? '') + ' | gates put into ' + id }, null, 1)); const b = await build(name, { ...o, name, map: undefined }); return { ...b, name, from: id, teleporters: got.report };
}
// 29 Dec (the owner: "a storm of ion cannons around the map"): a finished map of ours once more, with an ion storm. The old map stays
const waveOf = (o) => (+o.wave ? Math.max(1, Math.min(10, Math.round(+o.wave))) : undefined);   // how many come down nearly at once
export async function storm(what, o = {}) {
  const { addStorm } = await import('./ion-storms.mjs'), id = [String(what).trim(), String(what).trim().toLowerCase().replace(/^c&c_|\.mix$/g, '')].find((n) => /^[\w-]+$/.test(n) && fs.existsSync(designFile(n)));
  if (!id) return { ok: false, why: 'an ion storm can be put into maps that were made here, and ' + what + ' is not one of them. The list is in output/maps' };
  const d = readJson(designFile(id)), got = addStorm(d, Math.max(4, Math.min(40, +(o.strikes ?? 20) || 20)), waveOf(o)); if (!got.report.made) return { ok: false, map: id, why: got.report.why };
  const free = (n) => !fs.existsSync(designFile(n)) && !fs.existsSync(path.join(OUT, n)), base = id.replace(/\d+$/, '').slice(0, 13) + 'storm'; let name = o.name ?? base; if (o.name && !(/^[a-z0-9][a-z0-9-]*$/.test(name) && free(name))) return { ok: false, why: name + ' is taken or no name: small letters and numbers, and every build gets a new one' }; for (let n = 2; !free(name); n++) name = base + n;
  fs.writeFileSync(designFile(name), JSON.stringify({ ...got.design, name, note: (d.note ?? '') + ' | ion storm put into ' + id }, null, 1)); const b = await build(name, { ...o, name, map: undefined }); return { ...b, name, from: id, ionStorm: got.report };
}
// 29 Dec (the owner: "use missiles from the MRLS as a bombardment"): a finished map of ours once more, shelled with rockets. The old map stays
export async function rockets(what, o = {}) {
  const { addRain } = await import('./rocket-rains.mjs'), id = [String(what).trim(), String(what).trim().toLowerCase().replace(/^c&c_|\.mix$/g, '')].find((n) => /^[\w-]+$/.test(n) && fs.existsSync(designFile(n)));
  if (!id) return { ok: false, why: 'a rocket bombardment can be put into maps that were made here, and ' + what + ' is not one of them. The list is in output/maps' };
  const d = readJson(designFile(id)), got = addRain(d, 2 * Math.round(Math.max(2, Math.min(24, +(o.places ?? 24) || 24)) / 2), waveOf(o)); if (!got.report.made) return { ok: false, map: id, why: got.report.why };
  const free = (n) => !fs.existsSync(designFile(n)) && !fs.existsSync(path.join(OUT, n)), base = id.replace(/\d+$/, '').slice(0, 13) + 'rockets'; let name = o.name ?? base; if (o.name && !(/^[a-z0-9][a-z0-9-]*$/.test(name) && free(name))) return { ok: false, why: name + ' is taken or no name: small letters and numbers, and every build gets a new one' }; for (let n = 2; !free(name); n++) name = base + n;
  fs.writeFileSync(designFile(name), JSON.stringify({ ...got.design, name, note: (d.note ?? '') + ' | rocket bombardment put into ' + id }, null, 1)); const b = await build(name, { ...o, name, map: undefined }); return { ...b, name, from: id, rocketRain: got.report };
}
// 29 Dec (the owner: "what else can we make that has damage map wide"): a finished map of ours once more, with meteors, gas shells, air strikes or nuclear strikes. The old map stays
export async function strikes(what, o = {}) {
  const { addStrikes } = await import('./sky-plans.mjs'), { KINDS, strikesAsked } = await import('./sky-words.mjs'), id = [String(what).trim(), String(what).trim().toLowerCase().replace(/^c&c_|\.mix$/g, '')].find((n) => /^[\w-]+$/.test(n) && fs.existsSync(designFile(n)));
  if (!id) return { ok: false, why: 'strikes from the sky can be put into maps that were made here, and ' + what + ' is not one of them. The list is in output/maps' };
  const asked = o.asked ?? Object.fromEntries(String(o.kind ?? '').toLowerCase().split(/[ ,]+/).filter((k) => KINDS.includes(k)).map((k) => [k, +o.places ? Math.max(2, Math.min(12, 2 * Math.round(o.places / 2))) : true])); if (!Object.keys(asked).length) Object.assign(asked, strikesAsked(o.kind)); if (!Object.keys(asked).length) return { ok: false, why: 'kind= is one or more of ' + KINDS.join(', ') };
  const d = readJson(designFile(id)), got = addStrikes(d, asked, waveOf(o)); if (!got.report.made) return { ok: false, map: id, why: got.report.why };
  const free = (n) => !fs.existsSync(designFile(n)) && !fs.existsSync(path.join(OUT, n)), base = id.replace(/\d+$/, '').slice(0, 13) + Object.keys(asked)[0].slice(0, 7); let name = o.name ?? base; if (o.name && !(/^[a-z0-9][a-z0-9-]*$/.test(name) && free(name))) return { ok: false, why: name + ' is taken or no name: small letters and numbers, and every build gets a new one' }; for (let n = 2; !free(name); n++) name = base + n;
  fs.writeFileSync(designFile(name), JSON.stringify({ ...got.design, name, note: (d.note ?? '') + ' | ' + Object.keys(asked).join(', ') + ' put into ' + id }, null, 1)); const b = await build(name, { ...o, name, map: undefined }); return { ...b, name, from: id, skyStrikes: got.report };
}
// a picture with "a silo where I marked it" and a finished map is a marked map; every other picture is the plan of a new one
export const aboutAMark = async (words, o = {}) => { const { itemsIn } = await import('./add-words.mjs'), { aboutMap, wantsOriginal } = await import('./ask-agent.mjs'), { finished, opened } = await import('./window.mjs'), t = String(words ?? ''); return !!itemsIn(t, { asked: true }).items.length && !/\bnew map\b/i.test(t) && !!(aboutMap(t, [...opened(OUT), ...finished(OUT)].map((q) => ({ id: q.name, title: q.file.replace(/\.mix$/i, '') })), o.open) || wantsOriginal(t)); };
export const askLocalAgent = async (request, o = {}) => { const { edit, EDITS, change, CHANGES } = await import('./edit-map.mjs'), { finished, opened } = await import('./window.mjs'), game = readConfig().gameFolder;
  return ask(request, { strikes: (id, q) => strikes(id, q), rockets: (id, q) => rockets(id, q), storm: (id, q) => storm(id, q), teleport: (id, q) => teleporter(id, q), change: (m, q) => change(m, { ...q, out: OUT, folders: [game].filter(Boolean), say: (t) => process.stderr.write(t + '\n') }), changes: CHANGES, picture: o.marked ? o.picture : undefined, open: o.open, maps: () => [...opened(OUT), ...finished(OUT)].map((q) => ({ id: q.name, title: q.file.replace(/\.mix$/i, '') })), edit: (m, q) => edit(m, { ...q, out: OUT }), edits: EDITS, make, check, explain, ideas: ideas(), themes: themes().themes, shapes: shapes().shapes, exists: (n) => fs.existsSync(designFile(n)) || fs.existsSync(path.join(OUT, n)) || fs.existsSync(path.join(LOGS, n)), most: o.most }, { root: ROOT }); };

export async function runForeman(words = '', o = {}) {
  const { foreman } = await import('./foreman.mjs'), file = path.join(LOGS, 'foreman.json'), state = fs.existsSync(file) ? readJson(file) : {};
  return foreman({ tasks: readJson(path.join(ROOT, 'presets', 'local-tasks.json')).tasks, ask: (q, t) => askLocalAgent(q, { most: Math.max(2, (t?.maps ?? 1) + 1) }), design: (n) => fs.existsSync(designFile(n)) ? readJson(designFile(n)) : null, state, save: (s) => { fs.mkdirSync(LOGS, { recursive: true }); fs.writeFileSync(file, JSON.stringify(s, null, 1)); }, only: words.trim() || undefined, again: o.again === 'yes', say: (t) => process.stderr.write(t + '\n') });
}
export function structures(words = '', { look, at } = {}) {
  const bad = checkStructures(); if (bad.length) return { ok: false, faults: bad };
  if (/\bguide\b/.test(words)) { fs.writeFileSync(path.join(ROOT, 'guides/STRUCTURES.md'), structureGuide(REAL)); fs.writeFileSync(path.join(ROOT, 'guides/OBJECTS.md'), objectGuide()); return { ok: true, wrote: ['guides/STRUCTURES.md', 'guides/OBJECTS.md'], structures: Object.keys(STRUCTURES).length }; }
  return { ok: true, places: PLACES.places, structures: Object.fromEntries(Object.entries(STRUCTURES).filter(([, s]) => (!look || s.looks.includes(look)) && (!at || s.at.includes(at))).map(([n, s]) => [n, s.says + '. ' + s.found + ' | at ' + s.at.join(', ') + ' | ' + s.looks.join(', ')])) };
}
// how a tank gets from base to base on a finished map: the width, the ways, the squeezes
async function tanks(id) { const dir = path.join(OUT, id), mix = fs.existsSync(dir) && fs.readdirSync(dir).find((f) => /\.mix$/i.test(f)); if (!mix) return { ok: false, name: id, why: 'no finished map of that name. node map.mjs explain ' + id + ' says why' }; return { name: id, ...(await import('../renegade-builder/tank-study.mjs')).rideReport(path.join(dir, mix)) }; }
// 28 Dec: a whole city from presets/cities.json: designed, built and checked. map=C&C_<Name> gives the finished file exactly that name
export async function city(plan, o = {}) {
  const { cityDesign, PLANS } = await import('./city-map.mjs'), name = (plan || '').toLowerCase(), all = Object.keys(PLANS.cities);
  if (!all.includes(name)) return { ok: false, why: (name ? 'no city called ' + name + '. ' : '') + 'Cities in presets/cities.json: ' + all.join(', ') + '. Example: node map.mjs city "' + all[0] + '" name=my-city' };
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(o.name ?? '')) return { ok: false, why: 'give it a new name in small letters: name=my-city' };
  if (fs.existsSync(designFile(o.name)) || fs.existsSync(path.join(OUT, o.name))) return { ok: false, why: o.name + ' exists: every build gets a new name' };
  fs.writeFileSync(designFile(o.name), JSON.stringify(cityDesign(name, o.name), null, 1)); return build(o.name, o);
}
const HELP = { commands: { 'strike <map> kind=meteor name=<new name>': 'the map once more with something that falls from the sky all over it, outside the bases: kind=meteor, gas, airstrike, nuke, barrage, napalm, eruption, volcano, quake, mines, supply (crates), or vehicle (a tank by parachute), gunship, teamship (a spot that calls a gunship for the own team), mutants, power (cuts), or some of them with commas; add switch or trigger and a player starts it: a console, or a spot to walk over (places=4: how many of each; wave=3: how many nearly at once, nuclear strikes always one by one). It hurts soldiers and vehicles of both teams, not the base buildings. Everything is in the map file', 'rockets <map> name=<new name>': 'the map once more with a rocket bombardment: up to 24 random places outside the bases (places=6: fewer), a salvo of 16 MRLS rockets on each, four salvos nearly at once (wave=1 to 10: how many). It hurts soldiers and vehicles of both teams, not the base buildings', 'storm <map> name=<new name>': 'the map once more with an ion storm: about 20 random places outside the bases (strikes=12: fewer), struck in waves of five, one shortly after the other (wave=1 to 10: how many). It hurts soldiers and vehicles of both teams, not the base buildings', 'teleporter <map> from="<place>" to="<place>" name=<new name>': 'the map once more with a ring gate from one place to another, both ways, the same for the other team. A place is a word (base, middle, north, castle) or x,y in metres. tanks=yes: a big gate for tanks. harvester=yes to="north": a gate for the harvesters, from inside their base to a Tiberium field there and back. Without from and to: which places the map has', window: 'opens the map maker in your browser: press a land, a time and what should be on it, or write your own words, then press Make map. START.bat does the same with a double click', 'textures [the zip]': 'reads a pack of better ground, cliff and wall pictures that you downloaded yourself. Without a file: which packs it knows and which are here', 'landpicture "<land>" map=<finished map>': 'chooses the picture of a land for the main screen: a dozen views, bad ones thrown out by measuring, the rest marked by the AI on this computer. use=<view> puts one there; landpicture check looks at all twelve (guides/LAND-PICTURES.md)', 'album <map.mix | name>': 'the overview, both bases and the best places of a finished map, a dozen pictures (output/maps/<map>/pictures/)', 'editor <map.mix | name>': 'the files for the Renegade Level Editor: the .lvl and all it needs, with a READ-ME (level-editor/ beside the .mix). Every build writes them by itself', 'read <map.mix | name>': 'takes a finished map apart and writes down what is in it: size, buildings, guns, what appears where, ways for tanks, objects, textures (output/read/<map>/REPORT.md, map.json, overhead.png). Works on the game\'s own maps too. It changes nothing', 'city "<plan>" name=<new name>': 'a whole city from presets/cities.json, for example city "grand theft" name=my-city. map=C&C_<Name> names the finished file. How to plan your own: guides/CITIES.md', 'gaps [<map> | <object> ...]': 'looks for places where you can see through an object we built: on one map, one object, or all of them (about two minutes)', 'building "<name>"': 'photographs one building or object from outside and inside without making a map, and tries to walk into it', 'drawing exam': 'the model on this computer reads the example drawings and is marked: what it saw, missed and made up', 'drawing <picture>': 'a model on this computer looks at a drawn plan (.png or .jpg) and writes it down in drawings/. Then: make "..." drawing=<name>. In one go: ask "..." picture=<file>. guides/MAP-FROM-A-DRAWING.md', 'tanks <name>': 'drives a tank from base to base over a finished map: how wide the roads are, how many separate ways there are, and where two tanks cannot pass', 'edit <map>': 'changes one of the game\'s own maps and leaves the rest as it was: node map.mjs edit hourglass name=<new name> (towers=no leaves the guard towers out). On any finished map: list=yes shows every tree, rock, lamp and gun; remove="trees" where="Nod base"; move="tree" where=32,121 to=40,125; wall=Nod like=GDI or wall=both by=8 makes a base wider; do="<all of it in one sentence>". How it is done and how to write another: guides/EDIT-A-MAP.md', 'foreman [task]': 'gives the model on this computer the tasks in presets/local-tasks.json one by one, marks each map against what was asked and sends it back once. again=yes does finished tasks again', 'workshop <kind> "..."': 'the model on this computer makes something new: thing (an object), scene, base, land or outline. The program marks it and sends it back until it is right. workshop drills = the practice tasks with the pass rate; workshop approve <name> = a person says yes', 'ask "<request>"': 'a model on this computer does the whole job: node map.mjs ask "make me two snow maps". most= maps at most (4)', 'routes <shape>': 'a ground plan as a picture, with how open it is and the ways into the base', 'explain <name>': 'why a map failed and what to do', 'pictures <name>': 'photographs every tunnel and structure of a finished map on one page (output/maps/<name>/review/index.html), with what to look for', ideas: 'ready map ideas to build', ready: 'may this folder be uploaded? No game files, nothing private, no broken JSON', pack: 'zip the program without game files or private notes', setup: 'run once, and again after a new picture in textures/: takes what is needed out of your own game and checks everything. setup game="<folder>" writes the folder into config.json', doctor: 'check only', 'make "<wish>"': 'wish to finished, checked .mix. Options: name= shape= seed= tries= theme= time= entrance= gate= base= ground= (see pieces) ai=local (a model on this computer) or ai=antigravity', 'design "<wish>"': 'the layout only', 'build <name>': 'turn a design into a .mix and check it', 'check <name>': 'run every check again', 'brief "<wish>"': 'show how a wish is read, build nothing', cards: 'the design questions and their options', structures: 'ready-made groups and where each belongs. Options: look= at= ; `structures guide` writes guides/STRUCTURES.md', pieces: 'kinds of tunnel, gate, base and ground, and every built object', themes: 'map themes', places: 'every preset place', ideas: 'ready-made map ideas', test: 'the package\'s own tests; test tools = the tests of every single tool' } };
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url) || process.env.MAP_STUDIO_MAIN) {
  delete process.env.MAP_STUDIO_MAIN;   // only for this program, not for the tests and checks it starts
  const [what, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.filter((a) => /^[a-z]+=/.test(a)).map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])), words = rest.filter((a) => !/^[a-z]+=/.test(a)).join(' ');
  let out;
  try {
    if (!READY && !['setup', 'window', 'doctor', 'help', 'pack', 'ready', undefined].includes(what)) throw new Error('the game data is not linked yet: run node map.mjs setup first (INSTALL.md)');
    if (['ask', 'explain', 'routes', 'make', 'design', 'brief', 'build', 'check', 'pictures', 'album', 'editor', 'tanks', 'read', 'building', 'landpicture', 'teleporter', 'storm', 'strike', 'rockets'].includes(what) && !words) throw new Error(what + ' needs ' + (what === 'routes' ? 'a shape name' : /build|check|explain|pictures|album|editor|tanks|read|teleporter|storm/.test(what) ? 'a design name' : 'a wish in quotes'));
    out = what === 'strike' ? await strikes(words, o) : what === 'rockets' ? await rockets(words, o) : what === 'storm' ? await storm(words, o) : what === 'teleporter' ? await teleporter(words, o) : what === 'landpicture' ? await (await import('./land-pictures.mjs')).landPicture(words, o.map, { use: o.use, say: (t) => process.stderr.write(t + '\n') }) : what === 'textures' ? textures(words) : what === 'drawing' ? await (words === 'exam' ? readingExam(ROOT, { only: o.only, say: (t) => process.stderr.write(t + '\n') }) : drawing(words, o)) : what === 'ask' ? await (o.picture && !(o.marked = o.marked === 'yes' || (o.marked !== 'no' && await aboutAMark(words, o))) ? askWithPicture(words, o) : askLocalAgent(words, o)) : what === 'foreman' ? await runForeman(words, o) : what === 'window' ? await (await import('./window.mjs')).openWindow({ port: o.port, open: o.open !== 'no' }) : what === 'workshop' ? await (await import('./workshop.mjs')).workshop(words, { ...o, drawShape }) : what === 'edit' ? await (await import('./edit-map.mjs')).edit(words, { ...o, out: OUT, folders: [readConfig().gameFolder].filter(Boolean), tests: true, say: (t) => process.stderr.write(t + '\n') }) : what === 'routes' ? await drawShape(words) : what === 'explain' ? explain(words) : what === 'setup' ? setup(o) : what === 'doctor' ? doctor() : what === 'make' ? await make(words, o) : what === 'design' ? await design(words, o) : what === 'build' ? await build(words, o) : what === 'check' ? (({ rows, ...c }) => c)(await check(words))
      : what === 'brief' ? (({ theme, look, time, cards: c, ai }) => ({ theme, look, time, answeredBy: ai, cards: c }))(expand(words, o)) : what === 'cards' ? cards() : what === 'themes' ? themes() : what === 'shapes' ? shapes() : what === 'places' ? places() : what === 'ideas' ? ideas() : what === 'tanks' ? await tanks(words) : what === 'album' ? await (await import('./album.mjs')).album(words, { most: +(o.most ?? 12), to: o.to, say: (t) => process.stderr.write(t + '\n') }) : what === 'editor' ? await (async () => { const { findMap } = await import('./read-map.mjs'), r = (await import('./editor-files.mjs')).editorFiles(findMap(words, [readConfig().gameFolder].filter(Boolean)), { to: o.to }); return r.ok ? { ok: true, map: r.map, open: r.open, readMe: r.readMe, folder: r.folder, count: r.count, left: r.left } : r; })() : what === 'read' ? await (await import('./read-map.mjs')).readCommand(words, { run, folders: [readConfig().gameFolder].filter(Boolean) }) : what === 'gaps' ? await (async () => { const r = await run(['gaps-check.mjs', ...words.split(/\s+/).filter(Boolean)], { minutes: 14 }); return { ok: r.code === 0, says: r.text.trim().split('\n') }; })() : what === 'city' ? (({ rows, ...c }) => c)(await city(words, o)) : what === 'building' ? (await import('./building-view.mjs')).building(words) : what === 'pictures' ? (await import('./pictures.mjs')).pictures(words) : what === 'structures' ? structures(words, o) : what === 'pieces' ? catalogue() : what === 'ready' ? ready(ROOT) : what === 'pack' ? pack(ROOT) : what === 'test' ? await (async () => { const { ok, says } = words === 'tools' ? await toolTests() : await selfTest(); return { ok, says }; })() : HELP;
  } catch (e) { out = { ok: false, why: e.message }; }
  console.log(JSON.stringify(out, null, 1)); process.exitCode = out.ok === false ? 1 : 0;
}
