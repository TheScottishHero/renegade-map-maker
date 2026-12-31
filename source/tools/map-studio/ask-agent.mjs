// ask-agent.mjs (26 Dec 2026): node map.mjs ask "<what you want>"  -> a model on THIS computer does the job from start to finish.
// It gets six tools and nothing else: it cannot edit a file, overwrite a map, loosen a check or write into the game. The report at the end is made
// from what the program measured, not from what the model says, so a small model cannot claim a pass that did not happen.
import { knownFixes } from './known-fixes.mjs';
import { waveIn, waveless } from './waves.mjs';
import { itemsIn, newName } from './add-words.mjs'; import { changedName, stepsIn } from './change-words.mjs';
import { strikesAsked } from './sky-words.mjs'; import { strikesIn, wantsStorm } from './storm-words.mjs';
import { salvosIn, wantsRain } from './rocket-words.mjs';
import { harvesterWaysIn, tankWaysIn, wantsHarvesterGates, wantsTankGates, wantsTeleporters, waysIn } from './teleport-words.mjs';
import { HOST, WANT, pick, talk } from './local-model.mjs';
import { SAID } from './scene-names.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { chosen, themeOf, refused, THEMES } from './expand.mjs'; import { keepNamed } from './pick-list.mjs';
const REAL = JSON.parse(fs.readFileSync(new URL('../../../presets/real-life.json', import.meta.url), 'utf8'));   // not through realism.mjs: that needs the game data, and setup runs before it is there
import { keepInfantry } from './infantry-map.mjs';
import { answerTo, tooVague, keepRefusals, foreign, never } from './plain-answers.mjs';
export { HOST } from './local-model.mjs';
export const localModel = (want = WANT) => pick(want);
// 26 Dec: answers were cut at 6000 letters and the newest ideas were never seen. A list the model reads must fit (studio.test.mjs)
export const ROOM = 9900;
const T = (name, description, properties = {}, required = []) => ({ type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } });
const str = (description, list) => ({ type: 'string', description, ...(list && { enum: list }) });
// 27 Dec: asked for a winter camp, the model passed on a ready idea word for word (a sledge camp). What the person named must be in the wish
const PLAIN = new Set('make made build want need please some good cool nice great best different with that this them they have from into like more maps play game thing things type kind which would could should very really also just look looks looking around about both each every renegade command conquer something anything whatever'.split(' '));
export const named = (text) => [...new Set((String(text).toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !PLAIN.has(w)))];
export const lost = (request, wish) => { const has = named(wish); return named(request).filter((w) => !has.some((h) => h.slice(0, 4) === w.slice(0, 4))); };
// 28 Dec: asked for three maps "each with an army hospital", the model built three without one, ten minutes each. A thing the program knows by name or by a
// plain word (`called` in structures.json, the places of cards.json) and that the person said is looked for in the wish before anything is built
const FILE = (n) => JSON.parse(fs.readFileSync(new URL('../../../presets/' + n, import.meta.url), 'utf8')), LIB = FILE('structures.json'), CARDS = FILE('cards.json').cards, PLACES = FILE('places.json').places;
const whole = (n) => n.replace(/[-\s]+/g, '[-\\s]+').replace(/y$/, '(?:y|ie)') + '(?:s|es)?', any = (list) => [...list].sort((a, b) => b.length - a.length).map(whole).join('|');
// words for the land, or for too many things, do not name a big place by themselves
const VAGUE = new Set('canyon gorge ravine volcano space crash crashed raised platform molten lava medieval truss crossing overpass bridge'.split(' '));
// 28 Dec: "keep it simple", "a mess of ruins" and "like the ones in Generals" are everyday words, not a castle keep, a mess hall and an office
const EVERYDAY = /^(keeps?|mess|eat(s|ing)?|generals?|cells?|signals?)$/i;
const bigPlaces = Object.entries(CARDS).flatMap(([card, c]) => Object.entries(c.options).flatMap(([id, o]) => {
  const kinds = o.kinds ?? [], says = card === 'bridges' ? (o.words ?? []).filter((w) => !VAGUE.has(w)) : [];
  if (card === 'bridges' && !['none', 'plain'].includes(id)) return [{ answers: kinds, words: any(new Set([...kinds, ...says])) }];   // a train station is a railway station, a spaceship is a crashed ship
  return kinds.filter((k) => k.includes(' ')).map((k) => ({ answers: [k], words: any([k]) }));
}));
const THINGS = [...Object.entries(LIB.called).map(([n, words]) => ({ answers: [n], words: whole(n) + '|' + words })), ...Object.keys(LIB.structures).filter((n) => /[ -]/.test(n) && !LIB.called[n]).map((n) => ({ answers: [n], words: whole(n) })), ...Object.entries(SAID).map(([n, words]) => ({ answers: [n], words })), ...bigPlaces].map((t) => ({ ...t, find: new RegExp('\\b(?:' + t.words + ')\\b', 'gi') }));
const stem = (w) => w.toLowerCase().replace(/ies$/, 'y').replace(/(x|ch|sh)es$/, '$1').replace(/s$/, ''), stems = (t) => (String(t).match(/[a-z]+/gi) ?? []).map(stem);
// "a lake and waterfall" is the waterfall lake: the same words close together, in any order, one or more of them
const near = (thing, text) => { const want = stems(thing), all = stems(text); return all.some((_, i) => { const part = all.slice(i, i + want.length + 2); return want.every((w) => part.includes(w)); }); };
// every thing of the program that a text names and does not refuse: the words used, and what would answer them
const saidIn = (text) => { const out = new Map(); for (const t of THINGS) for (const [m] of String(text).matchAll(t.find)) { const w = m.toLowerCase(); if (EVERYDAY.test(w) || refused(text, w)) continue; out.set(w, new Set([...(out.get(w) ?? []), ...t.answers])); } return out; };
const longest = (list) => list.filter((w) => !list.some((q) => q !== w && new RegExp('\\b' + w + '\\b').test(q)));
export const forgotten = (request, wish) => { const has = new Set([...saidIn(wish).values()].flatMap((s) => [...s])); return longest([...saidIn(request)].filter(([w, answers]) => ![...answers].some((a) => has.has(a)) && !near(w, wish)).map(([w]) => w)); };
// what the person named that the finished design does not have. Things both bases get by a word ("an oil well") are not scenes and are not counted as missing
export function notIn(request, d = {}) {
  const built = [...(d.placed ?? []).map((p) => { const n = p.split(' @ ')[0]; return PLACES[n]?.kind ?? n.replace(/-usual$/, '').replace(/-/g, ' '); }), ...(d.beside_the_roads ?? []), ...(d.structures?.caves_and_tunnels ?? []), ...(d.structures?.base ?? [])].map((n) => n.toLowerCase());
  const yard = (w) => REAL.wished.some(([words]) => new RegExp('\\b' + words + 's?\\b', 'i').test(w));
  const there = ([w, answers]) => yard(w) || [...answers].some((a) => built.includes(a.toLowerCase())), all = [...saidIn(request)];
  // 28 Dec: "a fuel station" was built, and "station" was still called missing. A word inside a longer name that is there asks for nothing more
  const rest = all.filter(there).reduce((t, [w]) => t.replace(new RegExp('\\b' + w.replace(/[^a-z0-9 ]/g, '.') + '\\b', 'gi'), ' , '), String(request));
  return longest(all.filter((q) => !there(q) && new RegExp('\\b' + q[0].replace(/[^a-z0-9 ]/g, '.') + '\\b', 'i').test(rest)).map(([w]) => w));
}
// the part of LOCAL-AI.md about typed commands is not for a model that has tools and no command line
export const toolGuide = (text) => text.replace(/\n## 2\. With commands[\s\S]*?(?=\n## |$)/, '\n').replace(/\n## 6\. Only when asked[\s\S]*?(?=\n## |$)/, '\n');
const LANDS = [...new Set(Object.values(THEMES).map((t) => t.look))], landOf = (i) => THEMES[i.theme]?.look ?? THEMES[themeOf(i.wish ?? '')]?.look ?? 'any';
// "use the original Field and add a tower": a change to a map of the game. A new map with the same words in it is the wrong answer
const STOCK = 'under|field|mesa|city|islands|complex|canyon|volcano|walls|hourglass|glacier';
export const wantsOriginal = (t) => { t = chosen(t).rest; const s = String(t).toLowerCase(), near = new RegExp('\\b(?:original|stock|exact copy|game.?s own|existing|standard)\\b(?:\\W+\\w+){0,4}?\\W+(' + STOCK + ')\\b').exec(s) ?? new RegExp('\\b(?:edit|change|copy|widen|alter)\\W+(?:the\\W+)?(?:map\\W+)?(' + STOCK + ')\\b').exec(s) ?? new RegExp('\\bc&c[_ ](' + STOCK + ')').exec(s); return near?.[1] ?? inPassing(String(t)); };
// "add a repair pad to Field", "same as Mesa but at night": most of these names are plain words too, so the name has to stand there as a name (a capital inside the sentence, "map" before it;
// Hourglass and Mesa: no "a" before them), and the words round it have to speak of a change
function inPassing(t) {
  if (/\b(?:new map|my own|inspired|in the style|shaped)\b/i.test(t)) return null;
  for (const m of t.matchAll(new RegExp('(\\S+\\s+)?\\b(' + STOCK + ')\\b', 'gi'))) {
    const before = (m[1] ?? '').trim().toLowerCase(), at = m.index + (m[1]?.length ?? 0), own = /^(?:hourglass|mesa)$/i.test(m[2]) && !/^(?:a|an|like)$/.test(before);
    if (/^(?:a|an|like)$/.test(before) || !(own || before === 'map' || (at > 0 && /^[A-Z]/.test(m[2])))) continue;
    const left = t.slice(0, at).toLowerCase(), right = t.slice(at + m[2].length).toLowerCase();
    if (/\b(?:add|put|fit|place|change|same as|take|bigger|wider|larger|smaller)\b/.test(left) || /\b(?:pads?|towers?|turrets?) (?:on|in|to|for)\b/.test(left) || /^\W+(?:map\W+)?(?:but|bigger|wider|larger|smaller|and (?:add|give|put|change|make))\b/.test(right) || (own && /^\W+(?:map\W+)?with\b.*\b(?:pads?|towers?|turrets?|bases?)\b/.test(right))) return m[2].toLowerCase();
  }
  return null;
}
// 29 Dec: asked for a volcano, Neutrino-2 wrote the right wish and theme=desert-canyon beside it, and the desert won. When the person's words and the wish
// name the same land, a theme of another land beside them is a slip
export const strayTheme = (request, a) => { const said = themeOf(String(request)), wish = themeOf(String(a.wish ?? '')); return !!(said && said === wish && THEMES[a.theme] && THEMES[a.theme].look !== THEMES[said].look); };
// 29 Dec: "something cool in a ruined city" became four maps, ten minutes each. One map is meant unless the words say more
export const oneMap = (request) => { const t = String(request).toLowerCase(); return !/\bmaps\b|\b(?:another|each|both|several|few|different ones|two|three|four|five|six|[2-6])\b/.test(t) && (t.match(/\bmap\b/g) ?? []).length < 2; };
// 29 Dec, a player: a map was dropped into the window, then "swap the buildings in C&C_HourglassPad3 for their flying variants". The model was never told which map lay open:
// it said there was no tool, or made three new maps. A request that speaks of a finished map is about that map, and the program answers it.
// maps: [{ id, title }] the finished maps this computer has; open: the id of the one on the screen
const bare = (t) => String(t).toLowerCase().replace(/^c&c[_ ]/, '').replace(/[^a-z0-9]/g, '');
export function aboutMap(request, maps = [], open) {
  const t = String(request), words = t.toLowerCase().match(/[a-z0-9&_]+/g) ?? [], near = new Set(words.flatMap((w, i) => [bare(w), bare(w + (words[i + 1] ?? '')), bare(w + (words[i + 1] ?? '') + (words[i + 2] ?? ''))]));
  const full = (m) => [m.title, m.id].filter(Boolean).map((q) => bare(q)).filter((q) => q.length > 3), hit = maps.filter((m) => full(m).some((q) => near.has(q))).sort((a, b) => full(b)[0].length - full(a)[0].length || (b.id === open) - (a.id === open));
  const fresh = /\b(?:new|another|different) map\b|\b(?:like|as in|similar to|inspired by|in the style of)\b/i.test(t), does = /\b(?:swap|change|replace|add|remove|delete|convert|turn|edit|modify|put|move|enable|allow|give|take out|get rid|make (?:it|this|that|them|the)|fix|with(?:out)?|for)\b/i.test(t);
  const direct = !fresh && hit.find((m) => full(m).some((q) => new RegExp('\\b(?:make|turn|convert|edit|change|modify|version of|copy of)\\s+(?:the\\s+map\\s+|map\\s+)?(?:c&c[_ ])?' + q + '\\b(?!\\s+map\\s+with)', 'i').test(t))); if (direct) return direct;
  const named = hit.find((m) => /[_\d]|c&c/i.test(m.title ?? '') && new RegExp('c&c[_ ]', 'i').test(t)) ?? hit.find((m) => /\d/.test(m.id) || m.id === open || m.id === '@' + open); if (named && !fresh && does) return named;
  // "C&C_HourglassPad3 flying", "the flying buildings instead", "make air version": the flying version of the map that is named or open
  const air = /\b(?:fly(?:ing)?|air|helicopter|heli|chopper|vtol) (?:version|variants?|buildings?|ones?|mode|map)\b|\bramps?\b.*\broofs?\b/i.test(t) && !/\bmap (?:with|that|in|of)\b/i.test(t), on = maps.find((m) => m.id === open); if (named && !fresh && (air || /^\W*c&c_\S+\s+(?:fly|flying|helicopters?)\W*$/i.test(t))) return named;
  if (on && !fresh && air) return on;
  const other = wantsOriginal(t); if (on && other && !full(on).some((q) => q.startsWith(other)) && !/\b(?:this|opened) (?:map|level|one)\b/i.test(t)) return null;   // "add a pad to C&C Field" while another map lies open
  return on && !fresh && (/\b(?:this|that|the|my|opened|same) (?:map|level|one|file|mix)\b|\b(?:in|on|to|of) it\b|\bmake it\b/i.test(t) || /^\W*(?:please |can you |could you |now |just |ok(?:ay)? )*(?:swap|change|replace|add|remove|delete|convert|turn|edit|modify|move|enable|allow|fix)\b/i.test(t)) ? on : null;
}
// "swap the buildings in C&C_HourglassPad3" on a computer that has no such map: not the original Hourglass, and not a new map
export function notHere(request, maps = []) {
  const t = String(request); if (/\b(?:call(?:ed|ing)?|named?|new map)\b/i.test(t) || !/\b(?:swap|change|replace|add|remove|delete|convert|turn|edit|modify|move|enable|fix|make)\b/i.test(t)) return null;
  const n = /\bc&c[_ ]([a-z0-9_-]+)/i.exec(t)?.[1]; return n && !new RegExp('^(?:' + STOCK + '|walls_flying|city_flying|glacier_flying)$', 'i').test(n) && !maps.some((m) => [m.title, m.id].some((q) => bare(q ?? '') === bare(n))) && (/[_\d]/.test(n) || /^c&c_/i.test(t.slice(t.toLowerCase().indexOf('c&c')))) ? 'C&C_' + n : null;
}
// the changes for any finished map that the words ask for
export const changesIn = (request, changes = {}) => Object.entries(changes).filter(([, c]) => { const w = c.words.exec(request)?.[0]; return w && !refused(request, w.toLowerCase()); }).map(([k]) => k);
// things for both bases of a finished map: a silo, a repair pad, towers. A gate or a storm is another matter
const baseThings = (request, changes = {}, picture) => (!changes.added || wantsTeleporters(request) || wantsTankGates(request) || wantsHarvesterGates(request) ? { items: [] } : itemsIn(request, { asked: !!picture }));
// what to take out, move or widen. Words that belong to a gate, a storm or another change are not for this
export function stepsFor(request, changes = {}) { const r = stepsIn(request), other = wantsTeleporters(request) || wantsTankGates(request) || wantsHarvesterGates(request) || strikesAsked(request) || wantsRain(request) || wantsStorm(request) || changesIn(request, changes).length; return other ? { ...r, steps: r.steps.filter((s) => s.do === 'wall' || s.do === 'swap' || s.do === 'place' || s.tags.length), why: undefined } : r; }
export async function changeMap(request, m, { change, changes = {}, exists, teleport, storm, rockets, strikes, picture }) {
  // "Delete all tree in the map", "Make NOD base Outline Wall same dimension as GDI": the program does it, no AI is asked
  const todo = changes.changed && !picture ? stepsFor(request, changes) : null; if (todo && (todo.steps.length || todo.why)) {
    const title = m.title ?? m.id, no = (w) => ({ ok: false, maps: [], about: title, says: 'No map was made, and ' + title + ' is as it was. ' + w[0].toUpperCase() + w.slice(1) + '.' }); if (!todo.steps.length) return no(todo.why);
    const r = await change(m.path ?? m.id, { name: changedName(title, todo.steps, exists), steps: todo.steps, words: request }), rest = [r.notDone && 'Not done: ' + r.notDone, todo.why && 'Not done: ' + todo.why + '.', todo.left.length && 'Only this was done. Ask for the rest on the new map: ' + todo.left.join('; ') + '.'].filter(Boolean).join(' '); if (!r.ok) return no(r.why + (r.failed ? ': ' + r.failed.join('; ') : ''));
    return { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + '. ' + r.did + (rest ? ' ' + rest : '') + ' Nothing else was changed, and ' + title + ' itself is as it was. Nobody has played it yet.' };
  }
  const things = baseThings(request, changes, picture); if (things.why || things.items.length || picture) {
    const title = m.title ?? m.id; if (things.why) return { ok: false, maps: [], about: title, says: 'No map was made, and ' + title + ' is as it was. ' + things.why + '.' };
    const name = newName(title, things.items, exists), r = await change(m.path ?? m.id, { name, kinds: ['added'], items: things.items, picture, words: request }), rest = changesIn(request, changes);
    if (!r.ok) return { ok: false, maps: [], about: title, says: 'No map was made, and ' + title + ' is as it was. ' + r.why[0].toUpperCase() + r.why.slice(1) + (r.failed ? ': ' + r.failed.join('; ') : '') + '.' };
    return { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + '. ' + r.added + (rest.length ? ' Only this was done. Ask again on the new map to ' + changes[rest[0]].short + '.' : '') + ' Nothing else was changed, and ' + title + ' itself is as it was. Nobody has played it yet.' };
  }
  if (strikes && strikesAsked(request) && !changesIn(request, changes).length) {
    const title = m.title ?? m.id, r = await strikes(m.id, { asked: strikesAsked(waveless(request)), ...(waveIn(request) && { wave: waveIn(request) }) }); return r.ok ? { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + ', with ' + r.skyStrikes.says + '. ' + title + ' itself is as it was. Nobody has played it yet.' } : { ok: false, maps: r.map && r.name ? [r] : [], about: title, says: 'No strikes were made, and ' + title + ' is as it was. ' + [].concat(r.why ?? r.failed ?? '').map((x) => (typeof x === 'string' ? x : x.check ?? '')).join('; ') + '.' };
  }
  if (rockets && wantsRain(request) && !changesIn(request, changes).length) {
    const title = m.title ?? m.id, r = await rockets(m.id, { places: salvosIn(waveless(request)), ...(waveIn(request) && { wave: waveIn(request) }) }); return r.ok ? { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + ', with ' + r.rocketRain.says + '. ' + title + ' itself is as it was. Nobody has played it yet.' } : { ok: false, maps: r.map && r.name ? [r] : [], about: title, says: 'No bombardment was made, and ' + title + ' is as it was. ' + [].concat(r.why ?? r.failed ?? '').map((x) => (typeof x === 'string' ? x : x.check ?? '')).join('; ') + '.' };
  }
  if (storm && wantsStorm(request) && !changesIn(request, changes).length) {
    const title = m.title ?? m.id, r = await storm(m.id, { strikes: strikesIn(waveless(request)), ...(waveIn(request) && { wave: waveIn(request) }) }); return r.ok ? { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + ', with ' + r.ionStorm.says + '. ' + title + ' itself is as it was. Nobody has played it yet.' } : { ok: false, maps: r.map && r.name ? [r] : [], about: title, says: 'No storm was made, and ' + title + ' is as it was. ' + [].concat(r.why ?? r.failed ?? '').map((x) => (typeof x === 'string' ? x : x.check ?? '')).join('; ') + '.' };
  }
  // "put a teleporter from the base to the castle in this map": the program builds the map once more with it
  if (teleport && (wantsTeleporters(request) || wantsTankGates(request) || wantsHarvesterGates(request)) && !changesIn(request, changes).length) {
    const title = m.title ?? m.id, harvest = wantsHarvesterGates(request), tanks = !harvest && wantsTankGates(request), ways = harvest ? harvesterWaysIn(request) : tanks ? tankWaysIn(request) : waysIn(request), r = await teleport(m.id, harvest ? { harvester: 'yes', ...(ways ?? { auto: true }) } : ways ? { ...ways, ...(tanks && { tanks: 'yes' }), both: !/\b(?:only one|just one|one pair|one team|single)\b/i.test(request) } : { auto: true, ...(tanks && { tanks: 'yes' }) });
    return r.ok ? { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + ': ' + r.teleporters.says + '.' + (r.teleporters.moved?.length ? ' ' + r.teleporters.moved.join('; ') + '.' : '') + ' ' + title + ' itself is as it was. Nobody has played it yet.' } : { ok: false, maps: r.map && r.name ? [r] : [], about: title, says: 'No gate was made, and ' + title + ' is as it was. ' + [].concat(r.why ?? r.failed ?? '').map((x) => (typeof x === 'string' ? x : x.name ?? '')).join('; ') + '.' };
  }
  const title = m.title ?? m.id, able = [...Object.values(changes).map((c) => c.short ?? c.says), ...(teleport ? ['put in a teleporter from one place to another, for soldiers, a big one for tanks, or one for the harvesters'] : []), ...(storm ? ['put in an ion storm'] : []), ...(rockets ? ['put in a rocket bombardment'] : []), ...(strikes ? ['put in a meteor shower, gas shells, air strikes, nuclear strikes, an artillery barrage, napalm, tiberium eruptions, a volcanic eruption, earthquakes, a minefield drop, supply drops, a tank drop, a gunship, mutant attacks or power cuts, by themselves or started by a switch or a trigger spot'] : [])].join('; '), want = changesIn(request, changes);
  if (!want.length) return { ok: false, unknown: true, maps: [], about: title, says: 'No map was made, and ' + title + ' is as it was. I cannot make that change to a finished map yet. What I can do: ' + able + '. For a new map, say "a new map" and what should be on it.' };
  const base = bare(title).slice(0, 14) + (want.includes('flying') ? 'fly' : want.includes('calm') ? 'calm' : want.includes('mended') ? 'fix' : 'fast'); let name = base, n = 2; while (exists(name)) name = base + n++; const r = await change(m.path ?? m.id, { name, kinds: want });
  if (!r.ok) return { ok: false, maps: [], about: title, says: 'No map was made, and ' + title + ' is as it was. ' + r.why + (r.failed ? ': ' + r.failed.join('; ') : '') + '.' };
  if (r.kind === 'mended') return { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + '. ' + r.repaired + ' parts had the number of another object, which stops the game while loading. Each has its own now. Nothing else was changed. Use the new one: ' + title + ' itself still has the fault.' };
  if (r.kind === 'calm') return { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + '. Switched off: ' + r.switchedOff.join(', ') + '. Everything else is the same, and ' + title + ' itself is as it was. Nobody has played it yet.' };
  if (r.kind === 'faster') return { ok: true, maps: [r], about: title, says: 'Made ' + r.map + ' out of ' + title + '. It looks the same, but the game has less to draw: ' + r.toDraw.fullestView + ' in the fullest view. ' + title + ' itself is as it was. Nobody has played it yet.' };
  return { ok: true, maps: [{ ...r, passed: undefined }], about: title, says: 'Made ' + r.map + ' out of ' + title + '. Both teams can now buy helicopters. ' + (r.ramps.length ? (r.noRamp.length ? 'Ramps to the roof: ' + r.ramps.join(', ') : 'All ' + r.ramps.length + ' base buildings have a ramp to the roof') + '. ' : '') + (r.noRamp.length ? 'No ramp: ' + r.noRamp.join('; ') + '. ' : '') + 'An unseen lid ' + r.lid + ' up keeps the helicopters over the map. Nothing else was changed, and ' + title + ' itself is as it was. Nobody has played it yet.' };
}
export function toolkit({ make, check, explain, ideas, themes, shapes, exists, edit, edits = {} }, { most = 4, say = () => {}, request = '' } = {}) {
  const done = [], again = new Set(), FAILS = 3, plain = (t) => stems(t).join(' '); let finished = null, told = false, enough = false, reminded = 0, boasted = false, english = false;
  const tools = [
    T('list_ideas', 'Only when the person named nothing. Without land: the names of the ready ideas of every land. With land: the ideas of that land, each with a wish and shape (and a theme where the wish does not say it) to pass to make_map.', { land: str('The land whose ideas you want to read.', LANDS) }),
    T('list_choices', 'Every look and every ground shape.'),
    T('make_map', 'Design, build and check one map. Takes 3 to 7 minutes. If no layout works it tries other layouts by itself. ok true means done: do not make or check that map again.', { wish: str('One sentence: look, time of day, and at least two things to find (lab, mine, bridge, bunkers, tunnel, cave, farm, waterfall, streets, sniper cliffs, crashed spaceship, rocket launch pad, lost temple, giant radio dish, foundry with molten metal, medieval castle, Tiberium reactor, train station). Use the person\'s own words for what they named.'), name: str('One new lowercase word.'), theme: str('Only if the person asked for this look, or with the idea it belongs to.', Object.keys(themes)), shape: str('Only if the person asked for a shape, or with the idea it belongs to. For an outline unlike other maps: deep-bowl, high-arch, great-cross, anchor.', Object.keys(shapes)), time: str('Only if the person asked for a time.', ['day', 'dusk', 'night']), entrance: str('What the tunnels into the bases look like. Leave out to let the place decide.', Object.keys(REAL.entrances)), gate: str('What stands at the base gates. Leave out to let the place decide.', Object.keys(REAL.gates)), base: str('The kind of base. Leave out to let the place decide.', Object.keys(REAL.bases)) }, ['wish', 'name']),
    T('explain_failure', 'Why a map failed and what to do.', { name: str('The name from the answer of make_map.') }, ['name']),
    T('check_map', 'Run every check on a finished map again. Not needed after make_map: it has done so.', { name: str('The map.') }, ['name']),
    T('known_fixes', 'What was put right in every version of this program, and what each fault taught us. Use it when the person says something is wrong with a map, or a map does not pass.', { about: str('What is wrong, in a few words: harvester stuck.') }, ['about']),
    T('finish', 'Call this once, when the request is done or cannot be done.', { summary: str('Two or three short sentences for the person: the names of the maps, what was left out (leftOut and notInThisMap), and that nobody has played them yet. Never say ready to play.') }, ['summary']),
  ];
  // a map of the game the person named: changed, not drawn new. Offered only then, so other requests see the same tools as before
  // "shaped like an hourglass" is an outline of our own
  const known = edit ? Object.keys(edits).filter((k) => new RegExp('(?<!\\b(?:an?|like)\\s+)\\b' + k + '\\b(?!\\W+(?:shaped?|outline|form)\\b)', 'i').test(chosen(request).rest)) : [];
  if (known.length) tools.unshift(T('edit_map', 'Change a map of the game and leave all the rest as it is. Use this, not make_map, when the person names ' + known.join(' or ') + '. The one ready change: ' + known.map((k) => edits[k].says).join('; ') + '. If the person wants something else on it too, make this and say in finish what is not in it. ok true means done.', { map: str('The map of the game.', known), name: str('A new name, one word.'), towers: str('no only if the person wants no guard towers.', ['yes', 'no']) }, ['map', 'name']));
  // a map called "map" tells nobody anything: then its name comes out of the wish
  const fromWish = (w) => String(w ?? '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((q) => q.length > 3 && !/^(?:with|that|from|beside|under|over|through|into|where|make|made|some|their|there|and|day|night|dusk|dawn|crossing|tanks?|maps?|big|wide)$/.test(q)).slice(0, 2).join('').slice(0, 16);
  const fresh = (name, wish) => { const own = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 16), base = (/^(?:|(?:my|new|the|a|test)?map\d*|name|test)$/.test(own) ? fromWish(wish) : own) || 'map'; let id = base, n = 2; while (exists(id)) id = base + n++; return id; };
  const short = (r) => ({ ok: r.ok, name: r.name, passed: r.build && r.build.passed + ' of ' + r.build.checks + ' checks', load: r.build?.load ?? r.load, thinned: r.build?.thinned ?? r.thinned, places: r.design?.placed ?? r.placed, scenes: r.design?.beside_the_roads, rooms: r.design?.structures?.caves_and_tunnels, leftOut: r.design?.askedButLeftOut, notInThisMap: r.ok && r.design ? notIn(request, r.design) : undefined, mapEffects: effectsOf(r.design), why: r.why ?? r.build?.why, failed: r.build?.failed?.map((f) => f.check), play: r.ok ? r.play : undefined });
  const LISTS = { theme: Object.keys(themes ?? {}), shape: Object.keys(shapes ?? {}), time: ['day', 'dusk', 'night'], entrance: Object.keys(REAL.entrances), gate: Object.keys(REAL.gates), base: Object.keys(REAL.bases) };
  const ignoredOf = (a) => Object.entries(a).filter(([k, v]) => v !== undefined && v !== null && v !== '' && !['wish', 'name'].includes(k) && !LISTS[k]?.includes(v)).map(([k, v]) => (LISTS[k] ? k + '=' + v : k));
  // the advice of `explain` is written for the command line: this tool takes no seed
  const noSeed = (v) => (typeof v === 'string' ? v.replace(/,?\s*(and\s+)?(with\s+)?(another\s+seed|seed\s*=?\s*\d+)/gi, '') : Array.isArray(v) ? v.map(noSeed) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, noSeed(q)])) : v);
  const act = {
    list_ideas: ({ land } = {}) => {
      const all = Array.isArray(ideas.ideas ?? ideas) ? ideas.ideas ?? ideas : [], look = THEMES[land]?.look ?? land, mine = all.filter((i) => landOf(i) === look);
      if (mine.length) return { land: look, ideas: mine.map(({ name, shape, theme, wish }) => ({ name, shape, ...(themeOf(wish ?? '') !== theme && { theme }), wish })) };
      return { lands: Object.fromEntries([...new Set(all.map(landOf))].map((l) => [l, all.filter((i) => landOf(i) === l).map((i) => i.name)])), next: (land ? 'there are no ideas for "' + land + '". ' : '') + 'call list_ideas again with one of these lands to read its ideas' };
    }, list_choices: () => ({ themes, shapes }),
    make_map: async (a) => {
      const original = known[0] ?? wantsOriginal(request);
      if (original) return { ok: false, why: known.length ? 'the person wants the original ' + original + ' with a change, not a new map: call edit_map' : 'the person wants the original ' + original + ' with a change, and there is no ready change for that map. A new map is not what was asked. Call finish and say so: the change has to be written first, as guides/EDIT-A-MAP.md explains' };
      if (!a.wish || String(a.wish).trim().split(/\s+/).length < 4) return { ok: false, why: 'the wish is too thin: give the look and at least two things to find' };
      if (!english && foreign(a.wish)) { english = true; return { ok: false, why: 'the map maker reads English only. Write the same wish in English, every thing the person named, and call make_map again' }; }
      if (oneMap(request)) a = { ...a, wish: ((w) => ((ideas?.ideas ?? []).some((i) => plain(i.wish) === plain(a.wish)) ? w : keepNamed(request, w)))(keepInfantry(request, keepRefusals(request, a.wish))) };
      const gone = lost(request, a.wish), copied = (ideas.ideas ?? ideas).some?.((i) => i.wish?.trim().toLowerCase() === String(a.wish).trim().toLowerCase());
      if (!told && copied && gone.length && named(request).length > 1) { told = true; return { ok: false, why: 'that is a ready idea word for word, and the person asked for something else: "' + request + '". Missing from your wish: ' + gone.join(', ') + '. Write the wish with their own words and call make_map again' }; }
      const left = forgotten(request, a.wish);
      if (left.length && reminded < 2) { reminded++; return { ok: false, why: 'the person asked for: ' + left.join(', ') + '. Your wish does not say so, and the map would be sent back. Put those words in the wish and call make_map again. If they belong to another of the maps, call make_map again as it is' }; }
      if (!enough && oneMap(request) && done.some((d) => d.ok)) { enough = true; return { ok: false, why: 'the person asked for one map, and ' + done.find((d) => d.ok).name + ' is ok and done: call finish. Only if the person asked for more maps, call make_map again as it is' }; }
      if (done.filter((d) => d.ok).length >= most) return { ok: false, why: 'that is enough maps for one request: call finish' };
      if (done.filter((d) => !d.ok).length >= FAILS) return { ok: false, why: FAILS + ' maps did not pass, no more are tried: call finish and say so' };
      const same = done.find((d) => d.ok && plain(d.wish) === plain(a.wish));
      if (same && !again.has(plain(a.wish))) { again.add(plain(a.wish)); return { ok: false, why: 'this wish is already made: ' + same.name + ' is ok and done. If every map the person asked for is made, call finish. If not, give the next map its own wish' }; }
      const stray = strayTheme(request, a), o = { ai: 'local', tries: 4, ...(themes[a.theme] && !stray && { theme: a.theme }), ...(shapes[a.shape] && { shape: a.shape }), ...(['day', 'dusk', 'night'].includes(a.time) && { time: a.time }), ...(REAL.entrances[a.entrance] && { entrance: a.entrance }), ...(REAL.gates[a.gate] && { gate: a.gate }), ...(REAL.bases[a.base] && { base: a.base }) }; let r;
      for (const seed of [1, 21]) { const name = fresh(a.name, a.wish); say('making ' + name + ': ' + a.wish); r = await make(a.wish, { ...o, name, seed, ...(oneMap(request) && { gates: request }) }); r.name ??= name; if (r.ok || !(r.tried || r.build?.failed?.length)) break; say(name + ' did not pass, trying other layouts'); }
      const no = ignoredOf(a), out = { ...short(r), ...(stray && { themeNotUsed: a.theme + ': the wish names another land, and the wish was followed' }), ...(no.length && { ignored: no.join(', ') + ': not used by this tool' + (no.some((k) => /^seed/.test(k)) ? '. Other layouts are tried by themselves' : '') }) }; done.push({ wish: a.wish, ...out }); return out;
    },
    ...(known.length && { edit_map: async (a) => {
      if (done.some((d) => d.ok && d.changed === a.map)) return { ok: false, why: 'that map is made and ok: call finish' };
      if (done.filter((d) => !d.ok).length >= FAILS) return { ok: false, why: 'it did not work ' + FAILS + ' times: call finish and say so' };
      const name = fresh(known.includes(String(a.name).toLowerCase()) ? a.name + 'pad' : a.name); say('changing ' + a.map + ' as ' + name); const r = await edit(a.map, { name, towers: a.towers === 'no' ? 'no' : 'yes' });
      const out = { ok: r.ok, name: r.name ?? name, changed: a.map, whatChanged: r.ok ? edits[a.map].says + (a.towers === 'no' ? '. No guard towers were added' : edits[a.map].towers ? '. ' + edits[a.map].towers : '') : undefined, notChanged: r.ok ? 'all the rest: ground, textures, trees, the middle of the map' : undefined, checks: r.checks, why: r.why, failed: r.failed, play: r.play, next: r.ok ? 'call finish: say what changed, what did not, and that nobody has played it yet' : undefined }; done.push(out); return out;
    } }),
    explain_failure: async (a) => noSeed(await explain(String(a.name))), check_map: async (a) => { const r = await check(String(a.name)); return { ok: r.ok, passed: r.passed, checks: r.checks, failed: r.failed, why: r.why }; },
    known_fixes: ({ about } = {}) => knownFixes(about),
    finish: (a) => { if (!boasted && done.length && /\bready (to|for) (be )?play/i.test(a.summary ?? '') && !/\bnot (yet )?ready/i.test(a.summary)) { boasted = true; return { ok: false, why: 'nobody has played these maps, so do not say ready to play. Call finish again: the names, what was left out, and that nobody has played them yet' }; } finished = String(a.summary ?? ''); return { ok: true }; },
  };
  // 29 Dec: Qwen 3.5 read the same list of ideas fourteen times and made no map. A list is given once; after that the answer is the next step
  const seen = new Set(), once = (name, a) => { const key = name + (THEMES[a?.land]?.look ?? a?.land ?? ''); if (!name.startsWith('list_') || !seen.has(key)) { seen.add(key); return null; } return { ok: false, why: 'you have read this list already. Now call make_map, with the wish in the person\'s own words: "' + request + '"' }; };
  return { tools, done, first: (tools[0].function ?? tools[0]).name, get finished() { return finished; }, call: async (name, args) => { if (!act[name]) return { ok: false, why: 'there is no tool called ' + name }; const read = once(name, args); if (read) return read; try { return await act[name](args ?? {}); } catch (e) { return { ok: false, why: e.message }; } } };
}
// 28 Dec: a model wrote "and a fuel stop" under a map without one. What is missing is written under its words by the program
// 29 Dec: Qwen told a person that the meteor shower was "a crashed spaceship": it was never told that the strikes were in. The program says it now, to the AI and to the person
export const effectsOf = (d) => { const l = [d?.ionStorm, d?.rocketRain, d?.skyStrikes].filter(Boolean); return l.length ? l : undefined; };
export const effectsSaid = (done) => done.filter((d) => d.ok && d.mapEffects).map((d) => 'In ' + d.name + ', read by the program: ' + d.mapEffects.join('; ') + '.');
export const missingIn = (done) => done.filter((d) => d.ok && d.notInThisMap?.length).map((d) => 'Checked by the program: not in ' + d.name + ': ' + d.notInThisMap.join(', ') + '.');
// a model that made the map and then only said "done" has done the job: the program writes the report from what it measured
export const report = (done) => { const good = done.filter((d) => d.ok), bad = done.filter((d) => !d.ok); return done.length ? [good.length && 'Made: ' + good.map((d) => d.name + (d.passed ? ' (' + d.passed + ')' : '')).join(', ') + '. Nobody has played ' + (good.length > 1 ? 'them' : 'it') + ' yet.', bad.length && 'Did not pass: ' + bad.map((d) => d.name ?? 'a map').join(', ') + '.'].filter(Boolean).join(' ') : 'the model stopped without making a map'; };
// a map called by its full name, C&C_HourglassPad3, is that map, in any language, and never the original Hourglass. Not for a question, a new map, or one "like" it
export function byName(request, maps = []) { const t = String(request), said = [...t.matchAll(/\bc&c[_ ]([\w-]+)/gi)].map((m) => bare(m[1])); if (!said.length || /\?\s*$|^\W*(?:what|how|why|where|which|who|when|is|are|does|do|show|explain|check|list|tell|an?)\b|\b(?:new|another|different) map\b|\b(?:like|as in|similar to|inspired by|in the style of)\s+(?:the\s+)?(?:map\s+)?c&c/i.test(t)) return null; return maps.find((m) => [m.title, m.id].some((q) => q && said.includes(bare(q)))) ?? null; }
// words the program cannot read (another language, a slip of the pen): the AI says them again in plain words, and the program reads those. It changes nothing by itself
export const REWORD = `Somebody wants a change to a finished game map. Say their wish again in English, in ONE of these forms, and answer with that line only:
remove the <trees | plants | bushes | rocks | crates | barrels | lamps | turrets | guard towers | tank traps>   (you may add: in the GDI base | in the Nod base | in the middle | near the refinery | near the Hand of Nod | near the barracks | near the airstrip | near the war factory | near the power plant | at x,y). Never make the place bigger than they said
move the <tree | rock | crate | lamp | turret | guard tower> at x,y to x,y
move the <refinery | power plant | barracks | Hand of Nod | war factory | Obelisk | Advanced Guard Tower | repair pad | silo | turrets> next to the <building>   (or: <number> m <north | south | east | west>, or: to x,y). You may add: in the GDI base | in the Nod base
swap the <building> and the <building>   (you may add: in the GDI base | in the Nod base)
make the Nod base wall the same as the GDI base   or the other way round
make the <Nod base | GDI base | both bases> <number> m wider
add a <silo | repair pad | guard tower> next to the <building>
make it a flying map
switch off the weather
make it run smoother
Copy every number, team and place they gave, and add none they did not give. Anything that is not in these forms (removing a building, the sky, the name, the sound): answer NO.`;
export async function reword(request, { model, chat } = {}) { try { model ??= chat ? null : await localModel(); const m = await (chat ?? ((messages) => talk({ model, messages, temperature: 0, most: 2000, wait: 90000 })))([{ role: 'system', content: REWORD }, { role: 'user', content: String(request) }]), l = String(m?.content ?? '').replace(/<think>[\s\S]*?<\/think>/g, '').trim().split('\n').at(-1).replace(/^["'`*\s]+|["'`*.\s]+$/g, ''); return !l || /^no\b/i.test(l) || l.length > 160 ? null : l; } catch { return null; } }
const READY = /\brep(?:air)?[\s-]*(?:pads?|bays?|stations?)\b|\bpads?\b|\bwid(?:e|er|en)|\bbig|\blarge|\broom|\bspace|\btowers?\b|\blike (?:the|we|you)\b|\bready\b/i;
async function changeOrReword(request, m, parts, ai) { const r = await changeMap(request, m, parts); if (!r.unknown) return r; const plain = await reword(request, ai); if (!plain) return r; const again = await changeMap(plain, m, parts); return again.unknown ? r : { ...again, says: 'I read your words as: ' + plain + '. ' + again.says }; }
export async function ask(request, parts, { root, model, steps = 14, chat, guide } = {}) {
  const have = parts.maps?.() ?? [], about = parts.change && (byName(chosen(request).rest, have) ?? aboutMap(chosen(request).rest, have, parts.open) ?? (parts.picture && !wantsOriginal(request) ? have.find((m) => m.id === parts.open) : null)); if (about) return changeOrReword(request, about, parts, { model, chat });
  const gone = parts.change && notHere(chosen(request).rest, have); if (gone) return { ok: false, maps: [], about: gone, says: 'No map was made. I do not have ' + gone + ' here. Drop its .mix file into the window first (or give the file to: node map.mjs edit <file.mix> flying=yes name=<new name>), then ask again.' };
  // the same for a map of the game: "make Field a flying map"
  const g = parts.change && changesIn(request, parts.changes).length ? wantsOriginal(request) ?? new RegExp('\\b(?:make|turn|convert|(?:version|variant|copy) of|helicopters? (?:on|in|to|for))\\s+(?:the\\s+)?(?:map\\s+)?(?:c&c[_ ])?(' + STOCK + ')\\b(?!\\w)', 'i').exec(request)?.[1].toLowerCase() : null; if (g) { return changeMap(request, { id: g, title: 'C&C_' + g[0].toUpperCase() + g.slice(1) }, parts); }
  // "remove the trees from Field", "make the Nod base of Mesa as wide as GDI"
  const todo = parts.change && parts.changes?.changed && !parts.picture ? stepsFor(request, parts.changes) : { steps: [] }, stock = wantsOriginal(request) ?? new RegExp('\\b(?:from|in|on|of|at)\\s+(?:the\\s+)?(?:map\\s+)?(?:c&c[_ ])?(' + STOCK + ')\\b(?!\\s+(?:map|land|theme|style))', 'i').exec(request)?.[1].toLowerCase(), fresh = /\b(?:new|another) map\b|^\W*an?\s|\bmap (?:with|without|that|where)\b|\b(?:make|build|create|design|generate)\s+(?:me\s+)?an?\b/i.test(request);
  if (!fresh && (todo.steps.length || todo.why)) { if (stock) return changeMap(request, { id: stock, title: 'C&C_' + stock[0].toUpperCase() + stock.slice(1) }, parts); const here = !stock && have.find((m) => m.id === parts.open); if (here) return changeMap(request, here, parts); if (!stock) return { ok: false, maps: [], says: 'No map was made. Which map should be changed? Open it first (drop its .mix file into the window), or say its name, for example: remove the trees from C&C_Field.' }; }
  // an original map we have no change for: a small model gave up here or drew a new map, so the program answers
  const inMap = !fresh && parts.changes?.changed && new RegExp('\\b(?:in|on|from|of|auf|von|bei|aus|en|de|dans|sur|su|em|na|w)\\s+(' + [...new Set(STOCK.split('|'))].map((n) => (n.toLowerCase() === 'hourglass' ? '[Hh]ourglass' : n[0].toUpperCase() + n.slice(1))).join('|') + ')\\b(?!\\s+(?:map|land|theme|style))').exec(request)?.[1].toLowerCase();
  const ready = Object.keys(parts.edits ?? {}), original = wantsOriginal(request) ?? (inMap || null), put = parts.change && original && !/\b(?:get|put|bring|take|send|have) (?:them|it|those|these)\b|\bwhere (?:they|it) (?:are|is)\b/i.test(request) ? baseThings(request, parts.changes, parts.picture) : { items: [] };
  if (original && (put.items.length || put.why || parts.picture) && !(ready.includes(original) && put.items.every((q) => (q.kind === 'pad' || q.kind === 'tower') && !Object.keys(q.wish).length))) return changeMap(request, { id: original, title: 'C&C_' + original[0].toUpperCase() + original.slice(1) }, parts);
  // no map open, none named: "add a silo to this map" is not a wish for a new one
  if (parts.change && !original && baseThings(request, parts.changes, parts.picture).items.length && /\b(?:this|that|my|opened) (?:map|level|one)\b|\bedit\b/i.test(request)) return { ok: false, maps: [], says: 'No map was made. Which map should it go into? Open it first (drop its .mix file into the window), or say its name.' };
  // the ready change is for the words that ask for it. For anything else a small model made it all the same, and said it had done what was asked
  const fits = ready.includes(original) && (fresh || !parts.changes?.changed || READY.test(request));
  if (original && !fits && parts.changes?.changed && !fresh) { const plain = await reword(request, { model, chat }), r = plain && await changeMap(plain, { id: original, title: 'C&C_' + original[0].toUpperCase() + original.slice(1) }, parts); if (r && !r.unknown) return { ...r, says: 'I read your words as: ' + plain + '. ' + r.says }; }
  if (original && !fits) return { ok: false, maps: [], original, says: 'No map was made. You asked for the original ' + original[0].toUpperCase() + original.slice(1) + ' with a change, and ' + (ready.includes(original) ? 'I could not read which' : 'there is no ready change for that map yet') + (ready.length && !ready.includes(original) ? ' (there is one for: ' + ready.join(', ') + ')' : '') + '. What I can do on it: ' + (parts.changes?.changed?.short ?? 'nothing yet') + '. guides/EDIT-A-MAP.md explains how another is written. If you want a new map instead, say "a new map" and what should be on it.' };
  // a plain question, or nothing to build from: the program answers. Both AIs built a map for these
  const told = Object.keys(parts.edits ?? {}).length && original ? null : answerTo(request) ?? tooVague(request, saidIn(request).size); if (told) return { ok: false, maps: [], says: told };
  model ??= await localModel().catch(() => null); if (!model && !chat) return { ok: false, why: 'no local model answered at ' + HOST + '. Start Ollama and install one, for example: ollama pull qwen3.5:9b. Another program or address: localAi in config.json' };
  const kit = toolkit(parts, { most: Math.min(6, Math.max(1, Number(parts.most ?? 4))), say: (t) => process.stderr.write(t + '\n'), request }), text = guide ?? toolGuide(['guides/ROADMAP.md', 'LOCAL-AI.md'].map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('\n\n'));
  chat ??= (messages) => talk({ model, messages, tools: kit.tools });
  const messages = [{ role: 'system', content: 'You make Command & Conquer Renegade maps with the tools you are given. Do the whole job: make every map the person asked for, one at a time, then call finish. Never ask a question back. Give every map its own idea. Keep to what the person asked. The guide below is about the same program; use the tools instead of typing its commands.\n\n' + text }, { role: 'user', content: request }], log = [];
  for (let i = 0, idle = 0; i < steps && kit.finished === null && idle < 2; i++) {
    const m = await chat(messages); if (!m) break; messages.push(m); log.push({ said: m.content, calls: m.tool_calls?.map((c) => c.function) });
    if (!m.tool_calls?.length) { idle++; messages.push({ role: 'user', content: kit.done.length ? 'If every map is made, call finish. If not, call make_map.' : 'Use a tool now: call ' + (kit.first === 'edit_map' ? 'edit_map' : 'make_map') + '.' }); continue; }
    idle = 0;
    for (const c of m.tool_calls) { let a = c.function.arguments; if (typeof a === 'string') try { a = JSON.parse(a); } catch { a = {}; } const out = await kit.call(c.function.name, a); log.push({ tool: c.function.name, out }); messages.push({ role: 'tool', tool_name: c.function.name, content: JSON.stringify(out).slice(0, ROOM) }); }
  }
  // the model never started: the person still gets the map, made from their own words
  if (!kit.done.length && kit.finished === null && oneMap(request) && kit.first !== 'edit_map') { const out = await kit.call('make_map', { wish: request }); log.push({ by: 'the program, because the model made no map', tool: 'make_map', out }); }
  const dir = path.join(root, 'logs'), file = path.join(dir, 'ask-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file, JSON.stringify({ request, model, log }, null, 1));
  return { ok: kit.done.length > 0 && kit.done.every((d) => d.ok), model: model ?? 'test', maps: kit.done, says: [...(kit.first === 'edit_map' && kit.done.some((d) => d.whatChanged) ? kit.done.filter((d) => d.whatChanged).map((d) => 'What was changed: ' + d.whatChanged.replace(/\.$/, '') + '. Nothing else was changed, and nobody has played it yet.') : [kit.finished ?? report(kit.done)]), ...missingIn(kit.done), ...effectsSaid(kit.done), ...never(request)].join(' '), note: 'Measured by the program. No map is finished before a person has played it.', log: path.relative(root, file) };
}
