// hook-pieces.mjs (28 Dec 2026): checks a new file of built pieces with its scenes, and hooks both into the program.
//   node hook-pieces.mjs cool-city.mjs _city-scenes.json            report only, changes nothing
//   node hook-pieces.mjs cool-city.mjs _city-scenes.json --write    the same report, then the hook-in edits. Refuses while a fault is left
// The pieces file stands beside this program. The scenes file is looked for where you are, then in logs/. Use - for "no scenes file".
// FAULT = must be put right in the pieces or scenes file. note = look at it, it does not stop the hook-in. Exit code 0: no faults.
// How it checks: the program is loaded with the edits already in it, in memory only, so what is tested is what --write will write.
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../../..');
const TARGET = { pieces: path.join(HERE, 'real-pieces.mjs'), effects: path.join(HERE, 'effects.mjs'), scenes: path.join(ROOT, 'presets/structures.json'), files: path.join(ROOT, 'presets/package-files.json') };
export const LONGEST = 12.5, NAME = /^rl-[a-z0-9]+(-[a-z0-9]+)*$/;
const same = (a, b) => { const flat = (v) => (Array.isArray(v) ? v.map(flat) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, flat(v[k])])) : v); return JSON.stringify(flat(a)) === JSON.stringify(flat(b)); };

// ---- the edits. Each takes the text of a file and gives the new text; a text that has the edit already comes back unchanged
function importOf(text, file, name) {   // the name under which `name` is used in this text, and the text with its import
  const spec = "'./" + file + "'", line = text.split('\n').find((l) => l.startsWith('import') && l.includes(spec)), has = line?.match(new RegExp('[{,]\\s*' + name + '(?:\\s+as\\s+(\\w+))?\\s*[,}]'));
  if (has) return { text, as: has[1] ?? name };
  const as = new RegExp('\\b' + name + '\\b').test(text) ? file.replace(/\.mjs$/, '').replace(/\W+/g, '_').toUpperCase() + (/GLOW/.test(name) ? '_GLOW' : '') : name;
  const all = [...text.matchAll(/^import .* from '\.\/cool-[\w-]+\.mjs';.*$/gm)], last = all.at(-1); if (!last) throw new Error('no import of a cool- file found to put the new one after');
  const at = last.index + last[0].length; return { text: text.slice(0, at) + '\nimport { ' + name + (as === name ? '' : ' as ' + as) + ' } from ' + spec + ';' + text.slice(at), as };
}
const into = (text, start, add, whole) => { const i = text.indexOf(start); if (i < 0) throw new Error('the line "' + start.trim() + '" is not there any more: hook-pieces.mjs needs a look'); if (new RegExp('\\.\\.\\.' + whole.replace('.', '\\.') + '\\s*[,}]').test(text)) return text; return text.slice(0, i + start.length) + add + text.slice(i + start.length); };
export function hookPieces(text, file, name) { const r = importOf(text, file, name); return into(r.text, 'const DRAWN = {\n', '  ...' + r.as + ',\n', r.as); }
export function hookGlow(text, file, name) {
  const r = importOf(text, file, name); return into(into(r.text, 'export const ON_PIECES = {\n', '  ...' + r.as + '.effects,\n', r.as + '.effects'), 'export const LAMPS = {', ' ...' + r.as + '.lamps,', r.as + '.lamps');
}
export function hookFile(text, name) {
  if (JSON.parse(text).files.includes(name)) return text;
  const list = [...text.matchAll(/^  "(source\/tools\/renegade-builder\/cool-[^"]+)",?$/gm)], before = list.filter((m) => m[1] < name).at(-1) ?? list.at(-1); if (!before) throw new Error('package-files.json has no cool- file to put the new one after');
  const at = before.index + before[0].length, comma = before[0].endsWith(','); return text.slice(0, at) + (comma ? '' : ',') + '\n  ' + JSON.stringify(name) + (comma ? ',' : '') + text.slice(at);
}
const line = (v) => (Array.isArray(v) ? '[' + v.map(line).join(', ') + ']' : v && typeof v === 'object' ? '{' + Object.entries(v).map(([k, q]) => JSON.stringify(k) + ': ' + line(q)).join(', ') + '}' : JSON.stringify(v));
export function hookScenes(text, scenes, called = {}) {   // only adds; the rest of the file keeps its own look
  const old = JSON.parse(text), add = (t, key, list) => {
    const fresh = Object.entries(list).filter(([n]) => !Object.hasOwn(old[key] ?? {}, n)); if (!fresh.length) return t;
    const start = t.indexOf('\n "' + key + '": {'), end = t.indexOf('\n }', start + 1); if (start < 0 || end < 0) throw new Error('structures.json has no "' + key + '" list written the usual way');
    return t.slice(0, end) + ',' + fresh.map(([n, s]) => '\n  ' + JSON.stringify(n) + ': ' + line(s)).join(',') + t.slice(end);
  };
  const out = add(add(text, 'called', called), 'structures', scenes), now = JSON.parse(out), want = structuredClone(old);
  for (const [key, list] of [['called', called], ['structures', scenes]]) for (const [n, s] of Object.entries(list)) if (!Object.hasOwn(want[key], n)) want[key][n] = s;
  if (!same(now, want)) throw new Error('structures.json would not hold what it should'); return out;
}
// ---- reading what is handed in
export function readScenes(text) {   // { name: scene }, or { structures: {...}, called: {...} }, or a list of scenes with a name in each
  const j = JSON.parse(text); let scenes = j, called = {};
  if (!Array.isArray(j) && (j.structures ?? j.scenes)) { scenes = j.structures ?? j.scenes; called = j.called ?? {}; }
  if (Array.isArray(scenes)) scenes = Object.fromEntries(scenes.map(({ name, ...s }, k) => [name ?? 'scene ' + (k + 1) + ' without a name', s]));
  return { scenes: Object.fromEntries(Object.entries(scenes).filter(([n]) => !n.startsWith('_'))), called };
}
// a file for presets/real-life.json (tunnel fronts, gates, bases) is no scenes file: it is checked, but not hooked in
export const readGates = (text) => { const j = JSON.parse(text); return !Array.isArray(j) && ['entrances', 'gates', 'bases'].some((k) => j[k] && !j[k].rows) ? j : null; };
const isPieces = (v) => v && typeof v === 'object' && Object.keys(v).length > 0 && Object.keys(v).some((n) => /^rl/.test(n)) && Object.values(v).every((p) => p && typeof p === 'object' && typeof p.draw === 'function'), isGlow = (v, n) => v && typeof v === 'object' && !Array.isArray(v) && (/GLOW/i.test(n) || Object.keys(v).length > 0) && Object.keys(v).every((k) => ['lamps', 'effects'].includes(k));
// "A kitchen wouldn't be in a random tunnel" (the owner, 27 Dec): the furniture of a home and the words that say one
const HOME_THING = /^rl-(fridge|stove|sinkunit|messtable|bunkbed|cubicles|showers|washbasins|laundry|foodshelf)$/, HOME_WORD = /\b(kitchens?|cook ?houses?|canteens?|mess (hall|room)s?|dining|bunk ?(house|room|bed)s?|bed ?rooms?|dormitor(y|ies)|wash ?(room|house)s?|(?<!safety )showers|toilets?|latrines?|laundr(y|ies)|bath ?rooms?|living rooms?|pantr(y|ies))\b/i;
const words = (row) => String(row).trim().split(/\s+/).filter((w) => !/^_[\d.]+$/.test(w)).flatMap((w) => w.split('+')).map((w) => w.split('@')[0]);
export function homeUnderground(name, s, insideOf = () => []) {
  if (!(s.at ?? []).some((a) => ['tunnel', 'cavern'].includes(a))) return null; const things = (s.rows ?? []).flatMap(words), t = things.find((m) => HOME_THING.test(m) || insideOf(m).some((q) => HOME_THING.test(q)));
  return t ?? (name + '. ' + (s.says ?? '')).match(HOME_WORD)?.[0] ?? null;
}
const list = (v) => v.join(', ');

async function report(piecesArg, scenesArg) {
  const faults = [], notes = [], fault = (who, what) => faults.push(who + ': ' + what), note = (who, what) => notes.push(who + ': ' + what);
  const file = path.basename(piecesArg), full = [path.resolve(piecesArg), path.join(HERE, piecesArg)].find((f) => fs.existsSync(f)); if (!full) return { faults: [piecesArg + ': no such file here or in ' + HERE], notes };
  if (path.dirname(fs.realpathSync(full)) !== fs.realpathSync(HERE)) return { faults: [file + ': must stand in ' + HERE], notes };
  const read = Object.fromEntries(Object.entries(TARGET).map(([k, f]) => [k, fs.readFileSync(f, 'utf8')]));
  // the file by itself: what does it export?
  let mod; try { mod = await import(pathToFileURL(full).href); } catch (e) { return { faults: [file + ': cannot be read: ' + e.message], notes }; }
  const sets = Object.entries(mod).filter(([, v]) => isPieces(v)), glows = Object.entries(mod).filter(([n, v]) => isGlow(v, n));
  if (sets.length !== 1) return { faults: [file + ': must export one list of pieces ({ \'rl-name\': piece(title, use, draw) }), found ' + sets.length + '. It exports ' + (list(Object.keys(mod)) || 'nothing')], notes };
  if (glows.length > 1) fault(file, 'exports more than one glow list: ' + list(glows.map(([n]) => n)));
  const [name, pieces] = sets[0], [glowName, glow] = glows[0] ?? [], own = Object.keys(pieces);
  if (!glow) { if (Object.keys(mod).some((k) => /GLOW/.test(k))) fault(file, 'its GLOW may hold effects: {...} and lamps: {...}, and nothing else'); else note(file, 'has no glow list: nothing in it gives light, burns or steams'); } else if (!Object.keys(glow.lamps ?? {}).length && !Object.keys(glow.effects ?? {}).length) note(file, 'its glow list is empty: nothing in it gives light, burns or steams');
  // the scenes
  let scenes = {}, called = {}, gates = null; const sceneFile = scenesArg && scenesArg !== '-' ? [path.resolve(scenesArg), path.join(ROOT, 'logs', scenesArg), path.join(ROOT, scenesArg)].find((f) => fs.existsSync(f)) : null;
  if (scenesArg !== '-' && !sceneFile) fault(scenesArg ?? 'scenes', 'no such scenes file (use - if there really is none)');
  if (sceneFile) try { const t = fs.readFileSync(sceneFile, 'utf8'); gates = readGates(t); if (!gates) ({ scenes, called } = readScenes(t)); } catch (e) { fault(path.basename(sceneFile), 'cannot be read: ' + e.message); }
  const library = JSON.parse(read.scenes), KEYS = { kind: 's', says: 's', found: 's', at: 'l', looks: 'l', rows: 'l', needs: 'l', next_to: 'l' }, sound = {};
  for (const [n, s] of Object.entries(scenes)) {
    if (!s || typeof s !== 'object' || Array.isArray(s)) { fault('scene ' + n, 'is not a scene ({ kind, at, looks, says, found, rows, next_to, needs })'); continue; }
    const wrong = Object.entries(KEYS).filter(([k, t]) => (s[k] === undefined ? !['needs', 'next_to'].includes(k) : t === 's' ? typeof s[k] !== 'string' : !Array.isArray(s[k]) || s[k].some((q) => typeof q !== 'string'))).map(([k, t]) => k + (t === 's' ? ' (words)' : ' (a list of words)')); if (wrong.length) { fault('scene ' + n, 'missing or written wrong: ' + list(wrong)); continue; }
    if (library.structures[n] && !same(library.structures[n], s)) { fault('scene ' + n, 'this name is used already in structures.json by another scene'); continue; } sound[n] = s;
  }
  for (const [n, w] of Object.entries(called)) { if (!scenes[n] && !library.structures[n]) fault('called ' + n, 'there is no scene of that name'); if (library.called[n] && library.called[n] !== w) fault('called ' + n, 'has other words already in structures.json'); try { new RegExp('\\b(' + w + ')\\b', 'i'); } catch (e) { fault('called ' + n, 'its words cannot be read: ' + e.message); } }
  for (const f of fs.existsSync(path.join(ROOT, 'logs')) ? fs.readdirSync(path.join(ROOT, 'logs')).filter((q) => /^_.*scenes\.json$/.test(q) && q !== path.basename(sceneFile ?? '')) : []) { let o; try { o = readScenes(fs.readFileSync(path.join(ROOT, 'logs', f), 'utf8')).scenes; } catch { continue; } for (const n of Object.keys(sound)) if (o[n]) fault('scene ' + n, 'logs/' + f + ' has a scene of that name too'); }
  // a piece that breaks off stops the whole program, so each is drawn once by itself first, on nothing
  const broken = own.filter((n) => { try { pieces[n].draw({ b() {}, tube() {}, face() {}, lamp() {}, board() {}, note() {} }); return false; } catch (e) { fault(n, 'cannot be drawn: ' + e.message); return true; } });
  if (broken.length) { fault(file, 'the other checks of its pieces and scenes wait until every piece can be drawn'); return { faults, notes }; }
  // the program with the edits in it, in memory
  const next = { ...read }; try { next.pieces = hookPieces(read.pieces, file, name); if (glow) next.effects = hookGlow(read.effects, file, glowName); next.files = hookFile(read.files, 'source/tools/renegade-builder/' + file); } catch (e) { fault('hook-in', e.message); return { faults, notes }; }
  const swap = new Map([[pathToFileURL(TARGET.pieces).href, next.pieces], [pathToFileURL(TARGET.effects).href, next.effects]]);
  registerHooks({ load: (url, context, go) => (swap.has(url) ? { format: 'module', source: swap.get(url), shortCircuit: true } : go(url, context)) });
  let real, fx, base, gap, lib; try { real = await import('./real-pieces.mjs'); fx = await import('./effects.mjs'); base = await import('./base-pieces.mjs'); gap = await import('./piece-gaps.mjs'); lib = await import('../map-studio/structures.mjs'); } catch (e) { fault(file, 'the program does not start with these pieces in it: ' + e.message); return { faults, notes }; }
  // names in the other files
  const taken = new Map(); for (const m of read.pieces.matchAll(/^\s*'(rl-[^']+)':\s*\{\s*title/gm)) taken.set(m[1], 'real-pieces.mjs');
  for (const f of fs.readdirSync(HERE).filter((q) => /^cool-.*\.mjs$/.test(q) && !/\.test\./.test(q) && q !== file)) {
    let names; try { names = Object.values(await import(pathToFileURL(path.join(HERE, f)).href)).flatMap((v) => { if (typeof v === 'function' && v.name === 'coolPieces') v = v(real.TEX); return isPieces(v) ? Object.keys(v) : []; }); }
    catch (e) { note(f, 'cannot be read just now (' + e.message.split('\n')[0] + '), its names are taken from its text'); names = [...fs.readFileSync(path.join(HERE, f), 'utf8').matchAll(/^\s*'(rl-[^']+)':\s*(?!L\(|\[|\{\s*x:)/gm)].map((m) => m[1]); }
    for (const n of names) if (!taken.has(n)) taken.set(n, f);
  }
  // entries for real-life.json
  const gateThings = new Set(Object.values(gates?.gates ?? {}).flatMap((g) => (g.items ?? []).map((q) => q[0])));   // a gate spans the road: it may be longer
  if (gates) {
    const live = JSON.parse(fs.readFileSync(path.join(ROOT, 'presets/real-life.json'), 'utf8')), { STYLES } = await import('./cave-dress.mjs'), fronts = Object.values(mod).filter((v) => v && typeof v === 'object').flatMap((v) => Object.entries(v).filter(([, f]) => typeof f === 'function').map(([n]) => n));
    for (const k of ['gates', 'bases']) for (const [n, g] of Object.entries(gates[k] ?? {})) { if (live[k][n]) note(k + ' ' + n, 'is in real-life.json already'); if (!g.says || !Array.isArray(g.items) || !g.items.length) { fault(k + ' ' + n, 'needs says and items'); continue; } const wrong = [...new Set(g.items.map((q) => q[0]).filter((m) => !real.isReal(m)))]; if (wrong.length) fault(k + ' ' + n, 'no piece called ' + list(wrong)); }
    for (const [n, e] of Object.entries(gates.entrances ?? {})) { if (!live.entrances[n] && !fronts.includes(n)) fault('entrance ' + n, file + ' does not draw a tunnel front of that name'); for (const q of ['lining', 'rush']) if (!STYLES[e[q]]) fault('entrance ' + n, q + ' "' + e[q] + '" is no tunnel wall'); }
    for (const [look, l] of Object.entries(gates.looks ?? {})) { if (!live.looks[look]) fault('looks', 'no look called ' + look); for (const k of ['entrances', 'gates', 'bases']) for (const n of l[k] ?? []) if (!live[k][n] && !gates[k]?.[n]) fault('look ' + look, 'names ' + k + ' ' + n + ', which is not there'); }
    for (const [k, l] of Object.entries(gates.cards ?? {})) for (const n of Object.keys(l)) { const m = k + 's'; if (!live[m]?.[n] && !gates[m]?.[n]) fault('card ' + k, 'names ' + n + ', which is not there'); }
    for (const n of own) if (![...Object.values(gates.gates ?? {}), ...Object.values(gates.bases ?? {})].some((g) => g.items?.some((q) => q[0] === n))) note(n, 'is in no gate and no base');
  }
  // every piece
  const shapes = [], pictures = ['always', 'Always2', 'always3'].map((d) => path.join(HERE, '../game-data/Archive', d)), known = new Map(), inGame = (t) => { if (!known.has(t)) known.set(t, typeof t === 'string' && pictures.some((d) => ['.dds', '.tga'].some((x) => fs.existsSync(path.join(d, t.replaceAll('\\', '_').replace(/\.(tga|dds)$/i, '') + x))))); return known.get(t); };
  if (!pictures.some((d) => fs.existsSync(d))) fault('textures', 'the game data is not there, so pictures cannot be checked');
  for (const n of own) {
    const p = pieces[n]; if (n.length > 15) fault(n, 'name has ' + n.length + ' letters, 15 at most'); if (!NAME.test(n)) fault(n, "a name is 'rl-' and small letters or digits"); if (taken.has(n)) fault(n, 'this name is used already in ' + taken.get(n)); else if (real.REAL_PIECES[n]?.title !== p.title) fault(n, 'another piece of that name takes its place in real-pieces.mjs');
    if (!p.title || !p.use) fault(n, 'has no ' + (p.title ? 'use' : 'title')); const missing = (p.inside ?? []).map((q) => q[0]).filter((q) => !real.isReal(q)); if (missing.length) { fault(n, 'has furniture inside that is no piece: ' + list(missing)); continue; }
    try {
      const { lo, hi, blocks } = real.realSize(n), size = hi.map((v, k) => v - lo[k]); if (![...lo, ...hi].every((v) => Number.isFinite(v) && Math.abs(v) < 1e6)) { fault(n, 'draws nothing, or a corner that is no number'); continue; }
      const tex = new Set(), buffer = base.basePiece(n, 'X'); let faces = 0; real.REAL_PIECES[n].make({ face: (t, c) => { tex.add(t); faces += Math.max(0, c.length - 2); } }); shapes.push([n, size, faces]);
      if (Math.max(size[0], size[1]) > LONGEST + 0.01) (gateThings.has(n) ? note : fault)(n, 'is ' + Math.max(size[0], size[1]).toFixed(1) + ' m long, ' + LONGEST + ' m at most'); if (lo[2] > -0.02) fault(n, 'its foot is at ' + lo[2].toFixed(2) + ' m: it must go 0.3 m into the ground'); else if (lo[2] > -0.1) note(n, 'its foot is only ' + (-lo[2]).toFixed(2) + ' m in the ground'); else if (lo[2] < -0.6) note(n, 'goes ' + (-lo[2]).toFixed(2) + ' m into the ground');
      const off = [0, 1].map((k) => (lo[k] + hi[k]) / 2); if (Math.hypot(...off) > 1.5) note(n, 'its middle is ' + off.map((v) => v.toFixed(1)).join(', ') + ' m from 0,0'); if (hi[2] > 15) note(n, 'is ' + hi[2].toFixed(1) + ' m high');
      const strange = [...tex].filter((t) => !inGame(t)); if (strange.length) fault(n, 'picture not in the game: ' + list(strange.map(String)));
      const free = (p.inside ? [[0, 0], [0, -1], [0, 1], [1, 0], [-1, 0], [1.5, -1], [-1.5, -1]] : []).filter(([x, y]) => !blocks.some(([x0, x1, y0, y1]) => x > x0 - 0.05 && x < x1 + 0.05 && y > y0 - 0.05 && y < y1 + 0.05)).slice(0, 1).map((q) => [...q, 1.8]);
      const g = gap.gaps(n, { buffer, inside: gap.INSIDE[n] ?? free }); if (g.bad) fault(n, 'has gaps you see through: ' + g.gaps + ' of ' + g.seen + ' lines, at ' + list(g.where.slice(0, 3).map((w) => '(' + w.at.join(' ') + ')')));
      for (const how of 'sdmb') { const v = n.replace(/^rl-/, 'r' + how + '-'); if (real.REAL_PIECES[v]) base.basePiece(v, 'X'); }
    } catch (e) { fault(n, 'cannot be drawn: ' + e.message); }
  }
  // its light, fire and steam
  for (const [n, l] of Object.entries(glow?.lamps ?? {})) {
    if (!pieces[n]) { fault('lamp ' + n, real.isReal(n) ? 'belongs to a piece of another file' : 'there is no piece of that name'); continue; }
    if (![l?.x, l?.y, l?.z, l?.reach].every(Number.isFinite) || !(l.reach > 0) || !Array.isArray(l.colour) || l.colour.length !== 3 || l.colour.some((v) => !(v >= 0 && v <= 1))) { fault('lamp ' + n, 'needs x, y, z, reach (m) and colour ([red, green, blue], each 0 to 1)'); continue; }
    try { const { lo, hi } = real.realSize(n); if (l.x < lo[0] - 1.5 || l.x > hi[0] + 1.5 || l.y < lo[1] - 1.5 || l.y > hi[1] + 1.5 || l.z > hi[2] + 1 || l.z < 0) note('lamp ' + n, 'stands outside its piece'); } catch { /* told above */ }
  }
  for (const [n, e] of Object.entries(glow?.effects ?? {})) {
    if (!pieces[n]) { fault('effect ' + n, real.isReal(n) ? 'belongs to a piece of another file' : 'there is no piece of that name'); continue; } if (!Array.isArray(e)) { fault('effect ' + n, 'must be a list: [[effect, x, y, height]]'); continue; }
    for (const q of e) { const [m, ...at] = Array.isArray(q) ? q : [q]; if (!Object.hasOwn(fx.EFFECTS, m)) fault('effect ' + n, m + ' is not one of: ' + list(Object.keys(fx.EFFECTS))); else if (!fx.readEffect(m)) fault('effect ' + n, m + ' is not in the game data'); if (at.length !== 3 || !at.every(Number.isFinite)) fault('effect ' + n, 'needs x, y and height as numbers'); }
  }
  // the scenes, by the library's own check (pieces, looks, places, needs, sizes, room for a soldier)
  Object.assign(lib.ALL, sound); let told = []; try { told = lib.check(); } catch (e) { fault('scenes', 'the check of the library stopped: ' + e.message); }
  for (const t of told) { const n = Object.keys(sound).filter((q) => t.startsWith(q + ': ')).sort((a, b) => b.length - a.length)[0]; if (n) fault('scene ' + n, t.slice(n.length + 2)); else note('structures.json', 'has a fault of its own already: ' + t); }
  const used = new Set();
  for (const [n, s] of Object.entries(sound)) { const things = s.rows.flatMap(words); things.forEach((m) => used.add(m)); const home = homeUnderground(n, s, real.insideOf); if (home) fault('scene ' + n, 'a home room (' + home + ') does not belong in a tunnel or a cave: put it in a house'); if (!things.some((m) => pieces[m])) note('scene ' + n, 'uses no piece of ' + file); }
  const alone = own.filter((n) => !used.has(n) && !own.some((q) => pieces[q].inside?.some((i) => i[0] === n))); if (alone.length && !gates) note('no scene', list(alone) + ' (such a piece is never placed by itself)');
  try { next.scenes = hookScenes(read.scenes, sound, called); } catch (e) { fault('hook-in', e.message); }
  return { faults, notes, file, name, glowName, gates: !!gates, pieces: shapes, scenes: Object.keys(scenes), read, next };
}

function write(r) {
  const change = Object.keys(TARGET).filter((k) => r.next[k] !== r.read[k]); if (!change.length) return 'Nothing to write: all of it is hooked in already.';
  for (const k of change) if (fs.readFileSync(TARGET[k], 'utf8') !== r.read[k]) throw new Error(path.basename(TARGET[k]) + ' was changed by somebody else just now. Nothing was written: run this again');
  for (const k of change) { fs.writeFileSync(TARGET[k] + '.new', r.next[k]); if (fs.readFileSync(TARGET[k] + '.new', 'utf8') !== r.next[k]) throw new Error('could not write ' + TARGET[k] + '.new'); }
  for (const k of change) fs.renameSync(TARGET[k] + '.new', TARGET[k]);
  // read the real files once more, in a fresh program; if anything is wrong the old texts go back
  const t = spawnSync(process.execPath, ['--input-type=module', '-e', `const a = await import(${JSON.stringify(pathToFileURL(TARGET.effects).href)}), b = await import(${JSON.stringify(pathToFileURL(path.join(ROOT, 'source/tools/map-studio/structures.mjs')).href)}), c = await import(${JSON.stringify(pathToFileURL(TARGET.pieces).href)}); JSON.parse((await import('node:fs')).readFileSync(${JSON.stringify(TARGET.files)}, 'utf8')); for (const n of ${JSON.stringify(r.pieces.map((p) => p[0]))}) if (!c.REAL_PIECES[n]) throw new Error(n + ' is not there'); for (const n of ${JSON.stringify(r.scenes)}) if (!b.ALL[n]) throw new Error(n + ' is not there'); if (!a.LAMPS) throw new Error('no lamps');`], { encoding: 'utf8' });
  if (t.status !== 0) { for (const k of change) { fs.writeFileSync(TARGET[k] + '.new', r.read[k]); fs.renameSync(TARGET[k] + '.new', TARGET[k]); } throw new Error('the program did not start afterwards, so the old files were put back: ' + (t.stderr.match(/Error: .*/)?.[0] ?? t.stderr.slice(0, 300))); }
  return 'Hooked in. Changed: ' + list(change.map((k) => path.relative(ROOT, TARGET[k]))) + '\nNow run: node map.mjs structures guide     then: node map.mjs test';
}
if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), want = args.includes('--write'), [p, s] = args.filter((a) => !a.startsWith('--')), odd = args.filter((a) => a.startsWith('--') && a !== '--write');
  if (!p || !s || odd.length) { console.log((odd.length ? 'Not known: ' + list(odd) + '\n' : '') + 'node hook-pieces.mjs <pieces file> <scenes file> [--write]\n  node hook-pieces.mjs cool-city.mjs _city-scenes.json     report only\n  add --write to hook it in; that is refused while a fault is left'); process.exit(2); }
  const r = await report(p, s);
  if (r.pieces) { console.log(r.file + ': ' + r.pieces.length + ' pieces (' + r.name + (r.glowName ? ', ' + r.glowName : '') + '), ' + r.scenes.length + ' scenes'); for (const [n, size, faces] of r.pieces) console.log('  ' + n.padEnd(16) + size.slice(0, 2).map((v) => v.toFixed(1)).join(' x ') + ' m, ' + size[2].toFixed(1) + ' m high with its foot, ' + faces + ' triangles'); }
  for (const n of r.notes) console.log('note  ' + n); for (const f of r.faults) console.log('FAULT ' + f); console.log(r.faults.length ? r.faults.length + ' faults' : 'No faults.');
  process.exitCode = r.faults.length ? 1 : 0;
  if (r.gates) console.log('This is a file of gates, tunnel fronts and bases. It is only checked here: presets/real-life.json, presets/cards.json and FRONTS in real-pieces.mjs are changed by hand.' + (want ? ' Nothing was written.' : ''));
  if (r.gates) process.exitCode ||= want ? 1 : 0; else if (want) { if (r.faults.length) console.log('Nothing was written: put the faults right first.'); else try { console.log(write(r)); } catch (e) { console.log('FAULT ' + e.message); process.exitCode = 1; } }
  else if (!r.faults.length) { const n = Object.keys(TARGET).filter((k) => r.next[k] !== r.read[k]); console.log(n.length ? 'Ready: the same command with --write hooks it in.' : 'It is hooked in already.'); }
}
