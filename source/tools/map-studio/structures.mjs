// structures.mjs (27 Dec 2026, the owner: "build preset structures ... tunnels, caves, ramps, entrances to bases, encampments", "note down where
// and what type of environment you would find them in"). The library is data: presets/structures.json. Here a structure's rows become places
// measured from the real size of every piece, and guides/STRUCTURES.md (the guide for people and for the local AI) is written from the same data.
//   node structures.mjs            check the library
//   node structures.mjs guide      write guides/STRUCTURES.md again
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sizeOf, boxOf as looseBox, looseAt } from './fit-out.mjs';
import { RECIPE_PRESETS, RECIPE_WORDS } from '../renegade-builder/furniture.mjs';
import { solids, LIMITS as JAM } from '../renegade-builder/move-check.mjs';
import { REAL_PIECES, isReal, putReal, realBox, realSize } from '../renegade-builder/real-pieces.mjs';

const FILE = new URL('../../../presets/structures.json', import.meta.url);
export const LIB = JSON.parse(fs.readFileSync(FILE, 'utf8')), ALL = LIB.structures;
// 28 Dec: the buildings of presets/buildings.json bring their own preset and words
for (const [n, S] of Object.entries(RECIPE_PRESETS)) { if (ALL[n]) throw new Error('presets/buildings.json: there is already a structure called ' + n); ALL[n] = S; LIB.called[n] = RECIPE_WORDS[n]; }
export const GAP = 1.7, LIMITS = { tunnel: [9, 2.4], cavern: [13, 7.2] };
const known = (m) => isReal(m) || (() => { try { return Number.isFinite(sizeOf(m).lo[0]); } catch { return false; } })();
const span = (m, deg) => { const { lo, hi } = isReal(m) ? realSize(m) : sizeOf(m), w = hi[0] - lo[0], d = hi[1] - lo[1]; return deg % 180 ? [d, w] : [w, d]; };

// some of the game's own objects have their front on the back or the side (27 Dec: rows of lockers showed players a plain grey slab).
// They are turned here, so in a row every object at 0 degrees faces the road or the room. To look at a new one: draw it from all four sides
export const FRONT = { dsp_lockers: 180, dsp_l4missrack: 180, dsp_tibmachine: 180, dsp_locker: 270 };

// "rl-tent dsp_srcrate+dsp_srcrate _3 rl-lamp@90" -> [{ model, deg, gap before it }]
export function readRow(row) {
  const out = []; let extra = null;
  for (const word of row.trim().split(/\s+/)) {
    if (/^_[\d.]+$/.test(word)) { extra = +word.slice(1); continue; }
    word.split('+').forEach((w, k) => { const [model, deg] = w.split('@'); out.push({ model, deg: (+(deg ?? 0) + (FRONT[model] ?? 0)) % 360, gap: k ? 0.05 : extra ?? GAP }); extra = null; });
  }
  return out;
}
// every piece with its middle at x (along) and y (away from the road; the first row starts at 0), and the size of the whole
const laid = new Map();
export function layout(name) {
  if (laid.has(name)) return laid.get(name); const S = ALL[name]; if (!S) throw new Error('no structure called ' + name);
  let y = 0, wide = 0; const items = [];
  for (const row of S.rows) {
    const list = readRow(row), size = list.map((q) => span(q.model, q.deg)), W = size.reduce((s, [w], k) => s + w + (k ? list[k].gap : 0), 0), D = Math.max(...size.map((q) => q[1])); let x = -W / 2;
    list.forEach((q, k) => { x += k ? q.gap : 0; items.push({ model: q.model, x: x + size[k][0] / 2, y: y + size[k][1] / 2, deg: q.deg, w: size[k][0], d: size[k][1] }); x += size[k][0]; });
    wide = Math.max(wide, W); y += D + GAP;
  }
  const out = { items, wide, deep: y - GAP }; laid.set(name, out); return out;
}
// one piece with the middle of its real shape at x, y
export function set(model, x, y, deg, floor = 0) {
  if (!isReal(model)) return looseAt(model, x, y, deg, floor);
  return { ...putReal(model, 0, 0, deg / 90, floor), at: [+x.toFixed(3), +y.toFixed(3)] };
}
export const boxAt = (m) => (m.real ? realBox(m) : looseBox(m));
// names that may stand in this kind of place on this kind of ground
export const suited = (at, look) => Object.keys(ALL).filter((n) => ALL[n].at.includes(at) && ALL[n].looks.includes(look));
// 27 Dec (the owner: "ensure these objects make sense when used"): a map tells one story. A standing stone, a moon rover and a catapult do not meet on one map
// unless the wish names them. Everyday things (roads, camps, farms, works) have no story and fit any map of their land.
export function storiesNamed(wish = '') {
  const told = new Set(wished(wish).map((n) => ALL[n].story).filter(Boolean)); for (const [k, s] of Object.entries(LIB.stories)) if (new RegExp('\\b(' + s.words + ')', 'i').test(wish)) told.add(k); return told;
}
export function storiesFor(look, wish = '') {
  const told = storiesNamed(wish);
  if (told.size) return told;
  const can = [null, ...Object.keys(LIB.stories).filter((k) => LIB.stories[k].looks.includes(look))]; let h = 7; for (const c of look + wish) h = (h * 31 + c.charCodeAt(0)) % 1000003; const one = can[h % can.length]; return new Set(one ? [one] : []);
}
export const fitting = (at, look, wish) => { const told = storiesFor(look, wish); const by = ['tunnel', 'cavern', 'base'].includes(at) ? null : new Set(wished(wish, look)); return suited(at, look).filter((n) => (!ALL[n].story || told.has(ALL[n].story)) && (!by || !LONE.has(n) || by.has(n))); };
// 28 Dec (the owner: not "single objects just placed about"): one loose thing is no scene. It comes when the wish names it, or inside a bigger scene
export const LONE = new Set(LIB.only_asked ?? []);
// "a mill and fields" is no scene's name, but it says what the map is about: farm scenes are then tried first (27 Dec: such a village got a railway and one barn)
export const leansFor = (wish = '') => new Set(Object.entries(LIB.leans ?? {}).filter(([, w]) => new RegExp('\\b(' + w + ')', 'i').test(wish)).map(([k]) => k));
// a finished layout, read back: is anything in the wrong land, from a second story, or a room thing in the wrong room?
export function senseFaults(d, look, wish = '') {
  const told = storiesFor(look, wish), asked = new Set(wished(wish, look)), out = new Set();
  for (const m of [...(d.models ?? []), ...(d.extra_models ?? [])]) for (const tag of [m.scene, m.fit, m.group_of]) { if (typeof tag !== 'string') continue; const n = ALL[tag] ? tag : tag.replace(/ \d+$/, ''), S = ALL[n]; if (!S || asked.has(n)) continue;
    if (!S.looks.includes(look)) out.add(n + ' does not belong in ' + look); if (S.story && !told.has(S.story)) out.add(n + ' is from another story (' + S.story + ')'); }
  return [...out];
}
export const some = (word) => word.replace(/ /g, '[\\s-]+').replace(/y$/, '(?:y|ie)') + '(?:s|es)?';   // one or more of it: gallery, galleries
// "no castle", "without an army hospital", "no lake or castle"
export const NOT = /\b(?:no|without|not any|avoid|skip|leave out|(?:do not|don'?t) want)\s+(?:[a-z-]+\s+and\s+(?!an?\s)|(?:[a-z-]+\s+){1,3}n?or\s+)?(?:(?:a|an|any|the)\s+)?(?:[a-z]+\s+)?/i;
export const refused = (text, word) => new RegExp(NOT.source + some(word) + '\\b', 'i').test(text);
const sure = (wish, pattern) => new RegExp('\\b(?:' + pattern + ')\\b', 'i').test(wish.replace(new RegExp(NOT.source + '(?:' + pattern + ')\\b', 'gi'), ' , '));   // named, and not only to say it is not wanted
// "patrol camp" and "oil field" in a wish are asked for by name
// 27 Dec: and by the words people use: "an army hospital" is the hospital ward (`called` in structures.json)
// 27 Dec: one word may call a different house in each land ("kitchen": timber on a farm, stone in a town). Where a scene of this land answers the word, the others stay away
export const wished = (wish = '', look = null) => {
  const named = (n) => sure(wish, n.replace(/[-\s]+/g, '[-\\s]+') + 's?'), called = (n) => LIB.called?.[n] && sure(wish, LIB.called[n]), hit = Object.keys(ALL).filter((n) => named(n) || called(n));
  // 28 Dec: `over`: a cafe people walk into answers "a cafe", and the three tables outside one stay away unless they are named
  for (const n of [...hit]) if (!look || ALL[n].looks.includes(look)) for (const q of ALL[n].over ?? []) if (hit.includes(q) && !named(q)) hit.splice(hit.indexOf(q), 1);
  return look ? hit.filter((n) => named(n) || ALL[n].looks.includes(look) || !hit.some((q) => LIB.called?.[q] === LIB.called[n] && ALL[q].looks.includes(look))) : hit;
};

// 28 Dec (the owner: "place the objects where they make sense": a dam at the end of water, diggers at building sites, bunker towers on hills). `belongs` in
// structures.json: what must be near a kind of object, whatever scene it is in; first = the spot it looks for before any other
const RULES = (LIB.belongs ?? []).map((r) => ({ ...r, is: new RegExp('^' + r.objects.replace(/^rl-/, 'r\\w-') + '$') }));
export const rulesOf = (S) => { const all = S.rows.flatMap(readRow).map((q) => q.model); return RULES.filter((r) => all.some((m) => r.is.test(m))); };
// what floats or loads a ship: at the very edge of the water, not only in the same valley
export const atShore = (n) => { const S = ALL[n]; return !!S && rulesOf(S).some((r) => r.must === 'water'); };
export const firstOf = (n) => { const S = ALL[n]; return S ? rulesOf(S).find((r) => r.first && S.needs?.includes(r.first))?.first ?? null : null; };
export const isSite = (n) => !!ALL[n]?.site || ['road works', 'site office', 'wall repairs'].includes(n);
export const forget = (n) => laid.delete(n);
export function check(only = Object.keys(ALL)) {
  const bad = []; const looks = ['snow', 'desert', 'grass', 'city', 'town', 'village'];
  const GROW = { dsp_large_bush: 'grass town village', dsp_small_bush: 'grass town village', dsp_dead_bush: 'desert city', dsp_small_dead: 'snow desert city', pine_sno: 'snow', fern_sml: 'grass town village', dsp_tropic40: 'desert' };
  for (const [n, S] of Object.entries(ALL).filter(([q]) => only.includes(q))) {
    for (const k of ['kind', 'at', 'looks', 'says', 'found', 'rows']) if (!S[k]?.length) bad.push(n + ': no ' + k);
    if (!['tunnel', 'cavern', 'base yard'].includes(S.kind) && !S.needs?.length) bad.push(n + ': does not say what must be near it'); for (const q of S.needs ?? []) if (!LIB.reasons[q]) bad.push(n + ': no reason called ' + q);
    if (!S.site && S.needs?.length) for (const r of rulesOf(S)) {
      const no = r.needs ? S.needs.filter((q) => q !== 'partner' && !r.needs.includes(q)) : []; if (no.length) bad.push(n + ': ' + r.what + ' does not belong there (' + no.join(', ') + '). ' + r.says + ': needs can be ' + r.needs.join(', ') + '. Write "needs": ["' + r.needs[0] + '"]');
      if (r.must && !S.needs.includes(r.must) && !S.needs.includes('partner')) bad.push(n + ': ' + r.what + ': needs must hold ' + r.must + '. ' + r.says);
    }
    if (S.needs?.join() === 'partner' && !Object.values(ALL).some((q) => q.next_to?.includes(n))) bad.push(n + ': stands only beside a partner, and nobody names it');
    for (const a of S.at) if (!LIB.places[a]) bad.push(n + ': no place called ' + a); for (const l of S.looks) if (!looks.includes(l)) bad.push(n + ': no look called ' + l);
    for (const q of S.next_to ?? []) if (!ALL[q]) bad.push(n + ': next to ' + q + ', which is not there');
    if (S.story && !LIB.stories[S.story]) bad.push(n + ': no story called ' + S.story);
    if (S.at.includes('base') && !S.by) bad.push(n + ': stands in a base but not by what');
    const wrong = S.rows.flatMap(readRow).filter((q) => !known(q.model)); if (wrong.length) { bad.push(n + ': no piece called ' + wrong.map((q) => q.model).join(', ')); continue; }
    for (const q of S.rows.flatMap(readRow)) if (GROW[q.model]) for (const l of S.looks) if (!GROW[q.model].includes(l)) bad.push(n + ': ' + q.model + ' does not grow in ' + l);
    const L = layout(n); for (const a of S.at) if (LIMITS[a] && (L.wide > LIMITS[a][0] || L.deep > LIMITS[a][1])) bad.push(n + ': ' + L.wide.toFixed(1) + ' x ' + L.deep.toFixed(1) + ' m is too big for a ' + a);
    // a soldier fits between two things, or there is no gap at all: measured on their solid parts, as the walk check of a finished map does it
    L.items.forEach((a, i) => L.items.slice(i + 1).forEach((b) => { if (Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.d + b.d) / 2) < -0.02) bad.push(n + ': ' + a.model + ' stands in ' + b.model); }));
    const ms = L.items.map((q) => set(q.model, q.x, q.y, q.deg)), parts = solids({ models: ms.filter((m) => !m.real), extra_models: ms.filter((m) => m.real) }); let tight = null;
    parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (a.m === b.m) return; const g = Math.hypot(...[0, 1].map((k) => Math.max(0, a.min[k] - b.max[k], b.min[k] - a.max[k]))); if (g > JAM.jam && g < JAM.soldier + 0.08 && (!tight || g < tight[0])) tight = [g, a.m.model, b.m.model]; }));
    if (tight) bad.push(n + ': ' + tight[0].toFixed(2) + ' m between ' + tight[1] + ' and ' + tight[2] + ', a soldier could get stuck');
  }
  return bad;
}
const LOOKS = { snow: 'Snow and mountains', desert: 'Desert and canyon', grass: 'Green valley and jungle', city: 'City and factory', town: 'Old town', village: 'Village and hills' };
const title = (m) => (isReal(m) ? REAL_PIECES[m].title : m.replace(/^dsp_|^vdx_/, '').replaceAll('_', ' '));
export function guide(real = null) {
  const names = Object.keys(ALL), kinds = [...new Set(names.map((n) => ALL[n].kind))], at = (a) => names.filter((n) => ALL[n].at.includes(a)), o = [];
  o.push('# Structures: what to put where', '', 'Written by `node map.mjs structures guide` from `presets/structures.json`. Change the data, not this file.', '',
    names.length + ' ready-made groups. The program picks ones that suit the ground and the spot, and puts what belongs together near each other. Name one in the wish ("with an oil field and a pit head") and it is placed first.', '',
    '## One map, one story', '', 'A standing stone, a moon rover and a catapult do not meet on one map. Structures with a `story` come only when the wish names that story (or the structure), or as the one story of a map of the right land. Everyday things have no story and fit any map of their land. The finished layout is read back: something from the wrong land or a second story is a fault.', '', '| Story | What it says | Words in a wish | Lands where it may come unasked | Most on one map |', '|---|---|---|---|---|', ...Object.entries(LIB.stories).map(([k, s]) => `| ${k} | ${s.says} | ${s.words.replace(/\(\?!.*?\)|\\b|\\|\?/g, '').replaceAll('|', ', ')} | ${s.looks.join(', ') || 'none'} | ${s.most} |`), '', 'Words that steer the choice (scenes with that need are tried first): ' + Object.entries(LIB.leans).map(([k, w]) => '**' + k + '**: ' + w.replace(/\\b|\?/g, '').replaceAll('|', ', ')).join('; ') + '.', '',
    '## Where each kind may stand', '', '| Place | What that means | How many |', '|---|---|---|', ...Object.entries(LIB.places).map(([k, v]) => `| \`${k}\` | ${v} | ${at(k).length} |`), '',
    '## A reason to be there', '', 'Nothing is placed to fill ground. Each structure names what must really be near it (`needs`, one of them is enough). If nothing on the map gives it a reason, it is left out, and the answer says so.', '', '| Needs | What the program looks for on the map |', '|---|---|', ...Object.entries(LIB.reasons).map(([k, v]) => `| \`${k}\` | ${v} |`), '',
    '## Where things belong', '', 'Checked for every scene, also the ones you write.', '', ...(LIB.belongs ?? []).map((r) => '- **' + r.what + '**: ' + r.says + (r.needs ? '. Needs: ' + r.needs.join(' or ') : '') + (r.first ? '. Looks first for: ' + r.first : '') + '.'), '',
    '## What suits which surroundings', '');
  for (const [l, t] of Object.entries(LOOKS)) { o.push('### ' + t + ' (`' + l + '`)', ''); for (const a of Object.keys(LIB.places)) { const s = suited(a, l); if (s.length) o.push('- **' + a + ':** ' + s.join(', ')); } o.push(''); }
  o.push('## Every structure', '');
  for (const k of kinds) { o.push('### ' + k[0].toUpperCase() + k.slice(1), '', '| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |', '|---|---|---|---|---|---|---|---|');
    for (const n of names.filter((q) => ALL[q].kind === k)) { const S = ALL[n], L = layout(n); o.push(`| ${n} | ${S.says} | ${S.found} | ${S.at.join(', ')}${S.by ? ' (' + S.by.replaceAll('_', ' ') + ')' : ''} | ${(S.needs ?? []).join(' or ') || '-'} | ${S.looks.length === 6 ? 'all' : S.looks.join(', ')} | ${Math.ceil(L.wide)} x ${Math.ceil(L.deep)} m | ${(S.next_to ?? []).join(', ') || '-'} |`); } o.push(''); }
  if (real) o.push('## The ways into a base', '', '| Tunnel front (`entrance=`) | What it is | Surroundings |', '|---|---|---|', ...Object.entries(real.entrances).map(([k, v]) => `| ${k} | ${v.says} | ${Object.keys(real.looks).filter((l) => real.looks[l].entrances.includes(k)).join(', ')} |`), '', '| Gate (`gate=`) | What it is | Surroundings |', '|---|---|---|', ...Object.entries(real.gates).map(([k, v]) => `| ${k} | ${v.says} | ${Object.keys(real.looks).filter((l) => real.looks[l].gates.includes(k)).join(', ')} |`), '',
    '| Base (`base=`) | What it is | Surroundings |', '|---|---|---|', ...Object.entries(real.bases).map(([k, v]) => `| ${k} | ${v.says} | ${Object.keys(real.looks).filter((l) => real.looks[l].bases.includes(k)).join(', ')} |`), '');
  o.push('## Add your own', '', '1. Copy an entry in `presets/structures.json` and give it a new name.', '2. Write its `rows` from the road to the back. A space leaves 1.7 m, `+` makes two pieces touch, `_3` leaves 3 m, `@90` turns a piece. No coordinates.', '3. Say `at` (the places above), `needs` (the reasons above: be strict, a boat yard needs `water`), `looks`, `says`, `found` and `next_to`.', '4. `node map.mjs structures` checks it: every piece exists, it fits its place, plants suit the ground, and nobody can get stuck between two pieces.', '5. `node map.mjs structures guide` writes this page again.', '', '## Rules the program keeps by itself', '', '- Roads stay clear; in a tunnel 7 m stay open for vehicles.', '- In a base a tank still gets round every building and the harvester road keeps its room, or the group goes somewhere else.', '- Both teams get the same things in their base.', '- A group that makes the way longer for one team is taken out.', '- Everything stands on level enough ground, or it is not placed.', '', '## The built pieces', '', ...Object.keys(REAL_PIECES).filter((k) => !/-(12|8|4)$/.test(k)).map((k) => '- `' + k + '` ' + title(k) + (REAL_PIECES[k].use ? ': ' + REAL_PIECES[k].use : '')), '');
  return o.join('\n');
}
// every built object on one page: its name, what it is, where it belongs and the scene that places it
export function objects() {
  const own = Object.keys(REAL_PIECES).filter((n) => n.startsWith('rl-')), scenes = (n) => Object.keys(ALL).filter((s) => ALL[s].rows.some((r) => readRow(r).some((q) => q.model === n))), has = (n) => ['s', 'd', 'm', 'b'].filter((h) => REAL_PIECES[n.replace(/^rl-/, 'r' + h + '-')]).join(' ');
  return ['# Objects built for these maps', '', 'Written by `node map.mjs structures guide`. ' + own.length + ' separate designs, ' + Object.keys(REAL_PIECES).length + ' objects with their versions.', '',
    'To get one, name its scene in the wish ("with a fallen meteor"). The program also picks scenes itself where the land and the spot give a reason.', '',
    'Versions have the same size: `rs-` snow lies on it, `rd-` desert sand, `rm-` moss, `rb-` burnt out. You do not choose snow, sand or moss: `finishes.mjs` does it for everything outdoors, by the land. Use `rb-` by hand in a scene of a battle.', '',
    '| Name | What it is | Where it belongs | Scenes | Versions |', '|---|---|---|---|---|', ...own.map((n) => `| ${n} | ${REAL_PIECES[n].title} | ${REAL_PIECES[n].use} | ${scenes(n).slice(0, 4).join(', ') || '-'} | ${has(n) || '-'} |`), ''].join('\n');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = check(); console.log(bad.length ? bad.join('\n') : Object.keys(ALL).length + ' structures, all in order'); process.exitCode = bad.length ? 1 : 0;
  if (process.argv[2] === 'guide' && !bad.length) fs.writeFileSync(new URL('../../../guides/OBJECTS.md', import.meta.url), objects());
  if (process.argv[2] === 'guide' && !bad.length) fs.writeFileSync(new URL('../../../guides/STRUCTURES.md', import.meta.url), guide(JSON.parse(fs.readFileSync(new URL('../../../presets/real-life.json', import.meta.url), 'utf8'))));
}
