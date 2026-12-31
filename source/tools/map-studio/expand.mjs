// expand.mjs (25 Dec 2026): a one-line wish becomes a full map brief. Every question card gets an answer: from the words of the wish,
// else from a model (if one is used), else from the theme. The brief says where each answer came from.
import { wantsInfantry } from './infantry-map.mjs';
import { strikesIn, wantsStorm } from './storm-words.mjs';
import { salvosIn, wantsRain, withoutRain } from './rocket-words.mjs';
import { waveIn, waveless } from './waves.mjs';
import { strikesAsked, withoutStrikes } from './sky-words.mjs';
import { forSoldiers, harvesterWaysIn, tankWaysIn, wantsHarvesterGates, wantsTankGates, wantsTeleporters, waysIn, withoutGates } from './teleport-words.mjs';
import { ALL, some, NOT, refused } from './structures.mjs';
export { refused };
import { GROUNDS } from '../renegade-builder/themes.mjs';
import { without } from './scene-names.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const read = (f) => JSON.parse(fs.readFileSync(new URL('../../../presets/' + f, import.meta.url), 'utf8'));
export const THEMES = read('themes.json').themes, { cards: CARDS, fixed: FIXED } = read('cards.json');
export const SHAPES = read('shapes.json').shapes;
// a shape named in the wish ("an M shape", "three lanes"), or null: then the studio tries several different ones
export const shapeOf = (wish) => Object.entries(SHAPES).flatMap(([id, s]) => s.words.concat(id).filter((w) => has(wish, w) && !refused(wish, w)).map((w) => [w.length, id])).sort((a, b) => b[0] - a[0])[0]?.[1] ?? null;
export const ORDER = ['water', 'streets', 'vantage', 'bunkers', 'tunnels', 'caves', 'bridges', 'tiberium', 'roads', 'cover', 'outposts', 'ground', 'entrance', 'gate', 'base'];
const has = (text, word) => new RegExp('(^|[^a-z])' + some(word) + '([^a-z]|$)', 'i').test(text);
const cut = (text, word) => text.replace(new RegExp('(' + NOT.source + ')' + some(word) + '\\b', 'gi'), '$1 , ');   // the refused name goes, what else is refused stays

// a theme's own name counts most, a kind of land next, and a thing that could stand anywhere (a farm, fuel, a bunker) least
const ANYWHERE = new Set(['fuel', 'oil', 'convoy', 'supply', 'farm', 'bunker', 'mountain', 'waterfall', 'crater', 'street', 'ruin', 'plant', 'works', 'underground', 'valley', 'green', 'glow', 'field', 'square', 'hills', 'harbour', 'port', 'dock']);
// 28 Dec: the name of a kind of tunnel says less than the land: "a desert with an ice tunnel" is a desert (and there the ice tunnel is left out, and said)
const LINED = Object.values(CARDS.entrance.options).flatMap((o) => o.words ?? []).sort((a, b) => b.length - a.length);
// 29 Dec: nor does the name of a thing: with "a village smithy, a fishing hamlet" a jungle became a hill village. Names of two words or more; one that is a land's own name stays
const OWNLAND = new Set(Object.entries(THEMES).flatMap(([id, T]) => [id.replaceAll('-', ' '), ...T.words]));
const NAMED = new RegExp('\\b(?:' + Object.keys(ALL).filter((n) => /[ -]/.test(n) && !OWNLAND.has(n.toLowerCase())).sort((a, b) => b.length - a.length).map(some).join('|') + ')\\b', 'gi');
export function themeOf(wish) {
  wish = withoutRain(withoutStrikes(chosen(wish).rest));
  wish = wish.replace(/\b(?:tiberium )?silos?\b(?: in the bases?)?/gi, ' , ');   // 29 Dec: a volcano with Tiberium silos became a Tiberium waste
  const bare = LINED.reduce((s, w) => s.replace(new RegExp('\\b' + some(w) + '\\b', 'gi'), ' , '), wish).replace(NAMED, ' , ');
  if (bare !== wish) { const land = Object.keys(THEMES).some((id) => THEMES[id].words.some((w) => !ANYWHERE.has(w) && has(bare, w) && !refused(bare, w))); if (land) return themeOf(bare); }
  const said = (w) => has(wish, w) && !refused(wish, w), score = (id) => (said(id.replaceAll('-', ' ')) ? 6 : 0) + THEMES[id].words.reduce((n, w) => n + (said(w) ? (ANYWHERE.has(w) ? 1 : 3) : 0), 0);
  const best = Object.keys(THEMES).map((id) => [score(id), id]).sort((a, b) => b[0] - a[0])[0];
  return best[0] ? best[1] : null;
}

// 28 Dec: a place called by its whole name is that place. "a sunken crossing for tanks" gave a canyon bridge ("crossing") and a sunken road ("sunken")
const KINDS = [...new Set(Object.values(CARDS).flatMap((c) => Object.values(c.options).flatMap((o) => o.kinds ?? [])))], WHOLE = KINDS.filter((k) => k.includes(' ')).sort((a, b) => b.length - a.length);
const banned = (wish, o) => !!o.kinds?.length && o.kinds.every((k) => refused(wish, k));   // an option that would only bring what was refused
function byName(wish) {
  const named = WHOLE.filter((k) => has(wish, k) && !refused(wish, k)), picks = {};
  for (const [card, c] of Object.entries(CARDS)) {   // the option that brings most of the names, then the longest name
    const best = Object.entries(c.options).map(([id, o]) => { const hit = named.filter((k) => o.kinds?.includes(k)); return { id, n: hit.length, long: Math.max(0, ...hit.map((k) => k.length)) }; }).filter((o) => o.n).sort((a, b) => b.n - a.n || b.long - a.long)[0];
    if (best) picks[card] = best.id;
  }
  return { named, picks };
}
// one card gives one place: of two whole names on one card the other is lost, and that has to be said
export function dropped(wish) {
  const { named, picks } = byName(wish), kept = Object.entries(picks).map(([card, id]) => [CARDS[card].options[id].kinds, id]);
  return named.filter((k) => !kept.some(([kinds]) => kinds.includes(k))).map((kind) => { const card = Object.keys(picks).find((c) => Object.values(CARDS[c].options).some((o) => o.kinds?.includes(kind))), instead = CARDS[card].options[picks[card]].kinds[0]; return { card, kind, why: 'a map has room for one of these: ' + instead + ' was taken' }; });
}

// what the words of the wish answer by themselves
// 29 Dec (the owner: "things to select based on what we add"): a choice said outright, "Gate of the bases: pillbox gate." or "Tunnels: none.", as the window writes it. It is that answer of that
// card and nothing else hears it: read as loose words "pillbox gate" also gave a guarded cave and a bunker over a pass
export const ASK = { shape: 'Shape of the map', base: 'Kind of base', gate: 'Gate of the bases', tunnels: 'Tunnels', entrance: 'Tunnel mouths', vantage: 'High ground', bunkers: 'Bunkers', tiberium: 'Tiberium fields', roads: 'Middle road', cover: 'Cover', ground: 'Open ground' };
// how an answer is called on the page, where its first word alone would say too little. An answer that is not here goes by its first word
const CALLED = { tunnels: { winding: 'winding tunnel', open: 'wide cavern with pillars', cavern: 'cavern full of tiberium', 'base-hall': 'steel base hall', gallery: 'open gallery', crossing: 'sunken crossing', joined: 'three ways that meet', overpass: 'two level tunnel' }, vantage: { overlook: 'bunker on a rock', ledges: 'firing ledges', lookout: 'lookout hills' }, bunkers: { keycard: 'key-card bunkers', overlook: 'bunker over an arch', all: 'every kind' }, tiberium: { crater: 'crater', grove: 'tiberium trees', spill: 'wrecked shipment', many: 'tiberium everywhere', harvest: 'big harvest crater' }, roads: { sunken: 'sunken road', raised: 'raised road' }, cover: { normal: 'normal', heavy: 'lots of cover', light: 'open, little cover' }, entrance: { concrete: 'concrete', brick: 'brick', timber: 'timber', blast: 'blast doors', rockcut: 'cut in the rock', highway: 'highway tunnel', ice: 'ice', vault: 'old stone vault' } };
export const answersOf = (card) => (card === 'shape' ? Object.entries(SHAPES).map(([id, S]) => ({ id, name: id.replaceAll('-', ' '), says: S.says, words: S.words ?? [] })) : Object.entries(CARDS[card].options).filter(([id]) => id !== 'any').map(([id, o]) => ({ id, name: id === 'none' ? 'none' : CALLED[card]?.[id] ?? (o.words?.[0] ?? id).replaceAll('-', ' '), says: o.says, words: o.words ?? [] })));
const SAYS = new RegExp('(?:^|(?<=[.;,\\n]))\\s*(' + Object.values(ASK).join('|') + '):\\s*([^.;\\n]+)[.;]?', 'gi');
export function chosen(wish) {
  const picks = {}, said = [], rest = String(wish ?? '').replace(SAYS, (all, name, what) => { const card = Object.keys(ASK).find((c) => ASK[c].toLowerCase() === name.toLowerCase()), w = what.trim().toLowerCase(), hit = answersOf(card).find((o) => o.name === w || o.id === w || o.name === w + ' shape' || o.words.some((q) => q.toLowerCase() === w)); if (!hit) return all; picks[card] = hit.id; said.push(ASK[card] + ': ' + hit.name + '.'); return ' '; });
  return { picks, said, rest: said.length ? rest.replace(/\s+/g, ' ').trim() : String(wish ?? '') };
}
export function fromWords(wish) {
  const out = {}, whole = wish, { named: names, picks } = byName(wish);
  for (const k of WHOLE) if (refused(whole, k)) wish = cut(wish, k);
  for (const k of names) wish = wish.replace(new RegExp(some(k), 'gi'), ' , ');
  for (const [card, c] of Object.entries(CARDS)) {
    if (picks[card]) { out[card] = picks[card]; continue; }
    const off = c.options.none && c.words.some((w) => refused(wish, w)), gone = Object.values(c.options).some((o) => (o.kinds ?? []).some((k) => k.includes(' ') && refused(whole, k)));
    let best = null;   // a tie goes to the named place: "a lake with bridges" is the lake, and "a temple in a desert canyon" is the temple: the canyon is the land
    for (const [id, o] of Object.entries(c.options)) {
      if (banned(whole, o) || (off && !(o.kinds ?? []).some((k) => !k.includes(' ') && has(wish, k) && !refused(wish, k)))) continue;   // "a castle, no bridge" is still the castle
      const n = (o.words ?? []).filter((w) => has(wish, w) && !refused(wish, w)).reduce((s, w) => s + w.split(' ').length, 0); if (n && (!best || n > best.n || (n === best.n && ['plain', 'canyon'].includes(best.id)))) best = { id, n };
    }
    const named = !off && c.words.some((w) => has(wish, w)) && Object.entries(c.options).some(([id, o]) => id !== 'none' && !banned(whole, o));
    if (best) out[card] = best.id;
    else if (named) out[card] = null;      // asked for, but not which: the theme or the model picks, never "none"
    else if ((off || gone) && c.options.none) out[card] = 'none';   // refused, and nothing else of this kind is named
  }
  // 27 Dec: "a crashed spaceship with a research lab inside it": the ship has the lab. A second one in a cave took the room of the other things asked for
  if (['ship', 'lake'].includes(out.bridges) && out.caves === 'lab' && !/\b(cave|cavern|mountain|underground)\b/i.test(whole)) out.caves = 'none';
  return out;
}

// 28 Dec: two kinds of tunnel in one wish ("a highway tunnel into the bases and an ice tunnel between them"): the first is for the bases, the second for the
// tunnel system between them. Only kinds with fixtures of their own can line a system (`whole` in real-life.json)
const WHOLE_WAYS = Object.entries(read('real-life.json').entrances).filter(([, e]) => e.whole).map(([id]) => id);
export function waysNamed(wish) {
  const at = (id) => Math.min(...CARDS.entrance.options[id].words.filter((w) => !refused(wish, w)).map((w) => new RegExp('(^|[^a-z])' + some(w) + '([^a-z]|$)', 'i').exec(wish)?.index ?? 1e9));
  return WHOLE_WAYS.map((id) => [at(id), id]).filter(([k]) => k < 1e9).sort((a, b) => a[0] - b[0]).map(([, id]) => id);
}

export function brief(wish, { theme, time, answers = {}, by = 'theme' } = {}) {
  const { picks: { shape: outline, ...picks }, said, rest } = chosen(wish); wish = rest;
  // the name of a small scene is no wish for a big place: "tunnel borer" asks for the machine, not for more tunnels
  const plain = Object.keys(ALL).filter((n) => ALL[n].whole_name).reduce((s, n) => s.replace(new RegExp('\\b' + n.replace(/\s+/g, '\\s+') + 's?\\b', 'gi'), ' '), withoutRain(withoutStrikes(without(withoutGates(wish)))));
  const words = { ...fromWords(plain), ...picks }, ways = waysNamed(plain), id = theme && THEMES[theme] ? theme : themeOf(wish) ?? 'green-valley', T = THEMES[id], cards = {};
  if (ways.length > 1) words.entrance = ways[0];
  for (const card of ORDER) {
    const options = Object.fromEntries(Object.entries(CARDS[card].options).filter(([o, q]) => !banned(plain, q) && (card in words || !T.never?.[card]?.includes(o)))), first = Object.keys(options).find((o) => o !== 'none') ?? 'none', asked = card in words;
    let pick = words[card], from = 'wish';
    if (!pick) { pick = answers[card] && options[answers[card]] ? answers[card] : null; from = by; }
    if (!pick) { pick = T.wants[card]; from = 'theme'; }
    if (!pick || !options[pick]) { pick = asked ? first : options.none ? 'none' : first; from = asked ? 'wish' : 'default'; }
    if (asked && pick === 'none' && words[card] !== 'none') pick = first;
    cards[card] = { pick, from: asked ? 'wish' : from, says: options[pick].says };
  }
  // 29 Dec: a castle and a bridge want the same place in the middle; the bridge was lost and nobody said so
  const lost = dropped(plain), mid = CARDS.bridges.options[cards.bridges.pick]; if (cards.bridges.from === 'wish' && !['none', 'plain', 'tower', 'high', 'canyon', 'lake'].includes(cards.bridges.pick) && has(plain, 'bridge') && !refused(plain, 'bridge') && !lost.some((l) => /bridge/.test(l.kind))) lost.push({ card: 'bridges', kind: 'bridge', why: 'a map has room for one of these: ' + mid.kinds[0] + ' was taken' });
  for (const l of lost) (cards[l.card].dropped ??= []).push(l.kind);
  const clock = /\b(night|midnight|after dark|moonlit)\b/i.test(wish) ? 'night' : /\b(dusk|sunset|evening|dawn|sunrise)\b/i.test(wish) ? 'dusk' : /\b(day|noon|daylight|midday)\b/i.test(wish) ? 'day' : null;
  const out = { wish, shape: outline ?? shapeOf(plain), theme: id, look: T.look, time: clock ?? (['day', 'dusk', 'night'].includes(time) ? time : T.time), cards, places: [], outposts: [], outpostCount: 2, vaults: false, swell: 0, high: 'mounds', fixed: FIXED, ...(wantsInfantry(wish) && { infantry: true }), ...gatesIn(wish), ...(ways.length > 1 && { between: ways[1] }), ...(T.never && { never: T.never }), ...(groundOf(wish, T) && { ground: groundOf(wish, T) }), ...(lost.length && { dropped: lost }), ...(said.length && { chosen: said }) };   // a theme may have a ground of its own; one named in the wish wins, and ground= is put over it later (realism.mjs)
  for (const [card, { pick, from }] of Object.entries(cards)) {
    const o = CARDS[card].options[pick], asked = from === 'wish';
    if (o.names) out.places.push({ card, names: o.names, asked });
    for (const kind of o.kinds ?? []) if (!refused(plain, kind) && !out.places.some((p) => p.kind === kind)) out.places.push({ card, kind, asked });
    if (o.places) out.outposts = o.places;
    if (o.vaults) { out.vaults = true; if (asked) out.vaultsAsked = true; }   // asked for: their ground is kept free first. A surprise only comes when there is room left
    if (o.swell !== undefined) out.swell = o.swell;
    if (o.high) out.high = o.high;
  }
  if (cards.vantage.pick === 'none') out.high = 'mounds';
  return out;
}

// ---- the model route: Antigravity first, on its cheapest model, in plan mode in an empty folder. It only picks from the cards.
export const askText = (wish) => [
  'You fill in a brief for one multiplayer map between two bases. Choose what makes the best fight for this wish: height, tunnels, cover and reasons to go to a place.',
  'The wish: ' + JSON.stringify(wish),
  'Themes: ' + Object.entries(THEMES).map(([k, t]) => k + ' (' + t.says + ')').join('; '),
  ...Object.entries(CARDS).map(([k, c]) => k + ': ' + c.ask + ' Options: ' + Object.entries(c.options).map(([o, v]) => o + ' = ' + v.says).join('; ')),
  'shape (the outline of the ground, seen from above; both sides share it, but each side has places of its own): ' + Object.entries(SHAPES).map(([k, s]) => k + ' = ' + s.says).join('; '),
  'There is room for about four big places at the sides and two across the middle, so do not pick something for every card. Do not read files or run anything. Reply with one JSON object only.',
].join('\n');
export const schema = () => ({ type: 'object', required: ['theme', 'time', 'answers', 'title', 'shape'], properties: { shape: { type: 'string', enum: Object.keys(SHAPES) }, title: { type: 'string' }, theme: { type: 'string', enum: Object.keys(THEMES) }, time: { type: 'string', enum: ['day', 'dusk', 'night'] }, answers: { type: 'object', properties: Object.fromEntries(Object.entries(CARDS).map(([k, c]) => [k, { type: 'string', enum: Object.keys(c.options) }])) } } });
export const readReply = (text) => {
  let r; try { r = JSON.parse(text); } catch { r = null; }
  const inner = r?.structured_output ?? r?.structuredOutput ?? r?.result ?? r?.response ?? r;
  if (inner && typeof inner === 'object' && inner.answers) return inner;
  const m = /\{[\s\S]*\}/.exec(typeof inner === 'string' ? inner : text ?? ''); if (!m) return null;
  try { const o = JSON.parse(m[0]); return o.answers ? o : null; } catch { return null; }
};
export function agyPath() {
  const all = [process.env.AGY_BIN, path.join(os.homedir(), '.local/bin/agy'), path.join(os.homedir(), 'AppData/Local/agy/bin/agy.exe')];
  return all.find((p) => p && fs.existsSync(p)) ?? null;
}
export function askAntigravity(wish, { model = process.env.MAP_AI_MODEL ?? 'gemini-4-hydrogen-low', seconds = 90 } = {}) {
  const exe = agyPath(); if (!exe) return { error: 'agy is not installed' };
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'map-brief-'));
  try {
    const r = spawnSync(exe, ['--model', model, '--sandbox', '--mode', 'plan', '--output-format', 'json', '--json-schema', JSON.stringify(schema()), '--print-timeout', seconds + 's', '-p', askText(wish)], { cwd, encoding: 'utf8', timeout: (seconds + 15) * 1000, windowsHide: true });
    const reply = readReply(r.stdout); return reply ? { reply, by: 'antigravity ' + model } : { error: 'no usable answer: ' + (r.stderr || r.stdout || String(r.error ?? '')).trim().slice(-200) };
  } finally { fs.rmSync(cwd, { recursive: true, force: true }); }
}
// a model on this computer, free and private
export function askLocal(wish) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('./ask-local.mjs', import.meta.url))], { input: JSON.stringify({ text: askText(wish), schema: { ...schema(), properties: { ...schema().properties, answers: { ...schema().properties.answers, required: Object.keys(CARDS) } } } }), encoding: 'utf8', timeout: 170000, windowsHide: true });
  let o; try { o = JSON.parse(r.stdout); } catch { return { error: 'no local model answered: ' + (r.stderr || String(r.error ?? '')).trim().slice(-160) }; }
  const reply = o.text && readReply(o.text); return reply ? { reply, by: 'local ' + o.model } : { error: o.error ?? 'the local model gave no usable answer' };
}
// the ground: one named in the wish, else that of the theme. Everything else is for realism.mjs (firstGrounds): with a texture pack on this computer, its grounds first
export function groundOf(wish, T) { return Object.keys(GROUNDS[T.look] ?? {}).find((g) => has(wish, g) && !refused(wish, g)) ?? T.ground; }
// gates: the words to read the gates from, when somebody else wrote the wish: a small AI shortens a sentence and loses where a gate should lead
export function expand(wish, { gates, ...o } = {}) {
  const b = expandWish(wish, o); if (gates === undefined) return b; const { teleporters, tankGates, harvesterGates, ionStorm, rocketRain, skyStrikes, strikeWave, ...rest } = b; return { ...rest, ...gatesIn(gates) };
}
const gatesIn = (whole, w = chosen(whole).rest) => ({ ...(wantsTeleporters(w) && { teleporters: waysIn(forSoldiers(w)) ?? true }), ...(wantsTankGates(w) && { tankGates: tankWaysIn(w) ?? true }), ...(wantsHarvesterGates(w) && { harvesterGates: harvesterWaysIn(w) ?? true }), ...(wantsRain(w) && { rocketRain: salvosIn(waveless(w)) }), ...(wantsStorm(w) && { ionStorm: strikesIn(waveless(w)) }), ...(waveIn(w) && { strikeWave: waveIn(w) }), ...(strikesAsked(w) && { skyStrikes: strikesAsked(w) }) });
function expandWish(wish, { ai = 'none', theme, time } = {}) {
  if (!['none', 'antigravity', 'local'].includes(ai)) throw new Error('ai= is local, antigravity or none');
  if (theme && !THEMES[theme]) throw new Error('theme= is one of ' + Object.keys(THEMES).join(', '));
  if (ai !== 'none') { const a = ai === 'local' ? askLocal(wish) : askAntigravity(wish); if (a.reply) return { ...((b) => ({ ...b, shape: b.shape ?? (SHAPES[a.reply.shape] ? a.reply.shape : null) }))(brief(wish, { theme: theme ?? themeOf(wish) ?? a.reply.theme, time: time ?? a.reply.time, answers: a.reply.answers, by: a.by })), title: String(a.reply.title ?? '').slice(0, 40), ai: a.by }; return { ...brief(wish, { theme, time }), ai: 'offline rules (' + a.error + ')' }; }
  return { ...brief(wish, { theme, time }), ai: 'offline rules' };
}
