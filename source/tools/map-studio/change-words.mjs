// change-words.mjs (31 Dec 2026): "Delete all tree in the map", "Make NOD base Outline Wall same dimension as GDI", "move the turret..." -> what to change in a finished map.
// The program reads the words itself, no AI is asked: a small model said there was no tool for it, or made a new map.
import fs from 'node:fs'; import { buildingsIn } from './add-words.mjs';
const BOOK = JSON.parse(fs.readFileSync(new URL('../../../presets/object-tags.json', import.meta.url), 'utf8'));
const some = (n) => n.toLowerCase().split(/[\s-]+/).map((w, i, l) => (i === l.length - 1 ? w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/y$/, '(?:y|ie)') + '(?:e?s)?' : w)).join('[\\s-]+');
const WORDS = [...Object.entries(BOOK.tags), ...Object.entries(BOOK.guns)].flatMap(([tag, t]) => t.called.map((w) => [w, [tag]])).concat(Object.values(BOOK.groups).flatMap((g) => g.called.map((w) => [w, g.tags]))).sort((a, b) => b[0].length - a[0].length).map(([w, tags]) => ({ re: new RegExp('\\b' + some(w) + '\\b', 'g'), tags }));
const GUNS = Object.keys(BOOK.guns), LOOSE = Object.keys(BOOK.tags).filter((t) => t !== 'low base wall'), REMOVE = /\b(?:remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|eras(?:e|es|ing)|tak(?:e|es|ing) (?:out|away|off)|take\b.*\b(?:out|away|off)|get(?:ting)? rid of|clear(?:ing)?(?: out| away)?|cut(?:ting)? down|strip(?:ping)?|no more|without|kill(?:ing)?|supprim\w*|chop(?:ping)?(?: down)?)\b/, MOVE = /\b(?:mov(?:e|es|ed|ing)|shift(?:ing)?|relocat(?:e|ing)|push(?:ing)?)\b/;
const PUT = /\b(?:put|place)\s+(?:the|my|our)\s+(?=.*\b(?:next to|beside|near|to|at|behind|in front of)\b)/;
const clean = (t) => String(t ?? '').toLowerCase().replace(/&/g, ' and ').replace(/\bc and c_\w+(?:\.mix)?/g, ' ').replace(/\s+/g, ' ').trim();
export function tagsIn(text, more = []) { let t = clean(text).replace(/\bpower[\s-]*plants?\b/g, ' , '); const tags = new Set(), own = more.map((n) => ({ re: new RegExp('\\b' + some(n) + '\\b', 'g'), tags: [n] })).sort((a, b) => b.tags[0].length - a.tags[0].length); for (const w of [...own, ...WORDS]) t = t.replace(w.re, () => { w.tags.forEach((q) => tags.add(q)); return ' , '; }); return { tags: [...tags], rest: t }; }
const teamIn = (t) => (/\bnod(?:'?s)?\b/.test(t.replace(/\bhand of nod\b|\bnod (?=turret|refiner|power)/g, ' ')) ? 'Nod' : /\bgdi(?:'?s)?\b/.test(t.replace(/\bgdi (?=refiner|power|guard)/g, ' ')) ? 'GDI' : undefined), pair = (m) => [+m[1], +m[2]], XY = '\\(?\\s*(-?\\d+(?:\\.\\d+)?)\\s*,\\s*(-?\\d+(?:\\.\\d+)?)';
export function whereIn(text) {
  const t = clean(text), w = {}, at = new RegExp('\\b(?:at|near|around|by|from|position|coordinates?)\\s*' + XY).exec(t), b = buildingsIn(t)[0], team = teamIn(t); if (at) { w.at = pair(at); const r = /\bwithin\s+(\d+)|\b(\d+)\s*(?:m|metres?|meters?)\s+(?:around|round|of|from)\b/.exec(t); if (r) w.within = +(r[1] ?? r[2]); return w; }
  if (b) { w.near = b.role; const x = t.slice(Math.max(0, b.at - 6), b.end), side = /nod|obelisk|airstrip|hand/.test(x) ? 'Nod' : /gdi|barracks|agt|guard tower|war|weapon/.test(x) ? 'GDI' : team; if (side) w.team = side; return w; }
  if (/\b(?:middle|centre|center|midfield)\b|\b(?:between|outside) (?:the )?(?:two )?bases\b/.test(t)) w.base = 'middle'; else if (team) w.base = team; return w;
}
const EXTRA = [['pad', /\brep(?:air)?[\s-]*(?:pads?|bays?|stations?|bas(?:e|s)s?|facilit(?:y|ies)|platforms?)\b/], ['silo', /\b(?:tib(?:erium)?\s+)?silos?\b/]], teamOf = (t, all) => { const own = /\b(?:hand of nod|obelisk|airstrip|hon)\b/.test(t) ? 'Nod' : /\b(?:barracks?|agt|advanced guard tower|war factory|weapons factory|wf)\b/.test(t) ? 'GDI' : undefined; return teamIn(all) ?? (/\bnod\b/.test(all) ? 'Nod' : /\bgdi\b/.test(all) ? 'GDI' : own); };
// two buildings that change places: { do: 'swap', a, b, team } without a team it is for both bases
export function swapIn(text) { const t = clean(text); if (!/\b(?:swap(?:ped|ping)?|switch(?:ed|ing)?|exchang(?:e|ing)|trade|(?:change|changing) (?:places|positions?)|(?:change|flip) .* (?:around|round|over|places|positions?))\b/.test(t)) return null; const b = buildingsIn(t), both = /\bboth\b/.test(t); if (b.length < 2 || b[0].role === b[1].role) return null; return { do: 'swap', a: b[0].role, b: b[1].role, ...(!both && teamOf(t, t) && { team: teamOf(t, t) }) }; }
const DIR = { north: [0, 1], up: [0, 1], south: [0, -1], down: [0, -1], east: [1, 0], right: [1, 0], west: [-1, 0], left: [-1, 0] };
// a wider base: { team, like } or { team, by }
export function wallIn(text) {
  const t = clean(text), base = /\b(?:base|wall|outline|perimeter|cliffs?|border|boundary)s?\b/.test(t); if (!base || /\b(?:low|front) (?:base )?walls?\b/.test(t)) return null; if (/\b(?:silos?|(?:repair|rep) pads?|towers?|turrets?|teleporters?|gates?|yards?)\b/.test(t.replace(/\b(?:advanced |adv\.? )?guard towers?\b(?= (?:side|wall))/g, ' '))) return null;
  const same = /\b(?:same|match(?:es|ing)?|equal|identical|mirror|like|as (?:wide|big|large|long) as)\b/.test(t), more = /\b(?:wid(?:er|en|ening)|bigger|larger|enlarge|expand|extend|increase|broad(?:er|en)|stretch|more (?:space|room)|push(?:ed)?|further out|outwards?|resize|remake)\b/.test(t); if (!same && !more) return null;
  const at = (n) => { const m = new RegExp('\\b' + n + '\\b').exec(t); return m ? m.index : -1; }, g = at('gdi'), n = at('nod'), both = /\bboth\b|\bbases\b/.test(t), m = /\b(\d+(?:\.\d+)?)\s*(?:m\b|met(?:re|er)s?)/.exec(t);
  if (same) { if (g < 0 || n < 0) return both ? null : g >= 0 && /\bother\b/.test(t) ? [{ team: 'GDI', like: 'Nod' }] : n >= 0 && /\bother\b/.test(t) ? [{ team: 'Nod', like: 'GDI' }] : null; const [a, b] = g < n ? ['GDI', 'Nod'] : ['Nod', 'GDI']; return /\bboth\b/.test(t) ? null : [{ team: a, like: b }]; }
  const by = m ? +m[1] : 10; return both || (g >= 0 && n >= 0) ? [{ team: 'GDI', by }, { team: 'Nod', by }] : g >= 0 ? [{ team: 'GDI', by }] : n >= 0 ? [{ team: 'Nod', by }] : null;
}
// gives { steps, why }. steps: { do: 'remove' | 'move' | 'wall', ... }. why: it was asked for, but this cannot be done
export function stepsIn(request) {
  const text = clean(request), steps = [], left = []; let why;
  for (const s of text.split(/[.;!?]\s+|\n|,?\s+(?:and then|then|also|and also)\s+|\s+and\s+(?=(?:remove|delete|move|make|widen|expand|take|clear|push|get rid|enlarge|extend|add|put|build|place|give|swap|turn|switch)\b)|\s\d\)\s/)) {
    const c = s.trim().replace(/^\d\)\s*/, ''); if (!c) continue; const swap = swapIn(c); if (swap) { steps.push(swap); continue; } const wall = wallIn(c), rm = REMOVE.exec(c), mv = MOVE.exec(c) ?? PUT.exec(c);
    if (rm && !(wall && /\bwall|outline|space|room\b/.test(c) && !tagsIn(c).tags.length)) {
      if (/\b(?:weather|effects?|snow(?:ing|fall)?|rain|ash|fog|storm|meteors?|strikes?|bombardment)\b/.test(c) && !tagsIn(c).tags.length) { left.push(c); continue; }
      const [all, keep] = c.split(/\b(?:but (?:keep|not|leave)|except(?: for)?|apart from|and (?:keep|leave))\b/), stay = keep ? tagsIn(keep).tags : [], tail = all.slice(rm.index), here = tagsIn(tail), b = buildingsIn(tail)[0], every = /\b(?:everything|all (?:the )?(?:objects?|props?|things|decorations?|clutter|stuff))\b/.test(tail);
      // "remove the refinery" is a building; "remove the trees at the refinery" is not
      if (b && !here.tags.length && !every) { why ??= 'I cannot take out a whole base building: the game needs its parts. I can move it, or swap it with another one, and take out trees, plants, rocks, crates, lamps, turrets, guard towers and other loose objects'; continue; }
      if (/\b(?:repair pads?|rep pads?|silos?|teleporters?|gates?|tunnels?|harvesters?|bridges?)\b/.test(tail) && !here.tags.length) { why ??= 'I cannot take that out of a finished map yet. A repair pad or silo I can move. I can take out trees, plants, rocks, crates, lamps, turrets, guard towers and other loose objects'; continue; }
      const tags = (every ? LOOSE : here.tags).filter((q) => !stay.includes(q)), one = !every && !/\b(?:all|every|each|any|the)\s+(?:\w+\s+){0,3}?\w+s\b|\ball\b|\bevery\b/.test(tail) && /\b(?:a|an|one|single|1)\s+(?:\w+\s+){0,2}?\w+/.test(tail.replace(rm[0], ''));
      steps.push({ do: 'remove', tags, words: tail, where: whereIn(all), ...(one && { one: true }) }); continue;
    }
    if (wall) { for (const w of wall) steps.push({ do: 'wall', ...w }); continue; }
    if (mv) {
      const tail = c.slice(mv.index), { tags } = tagsIn(tail), b = buildingsIn(tail)[0], to = new RegExp('\\bto\\s*(?:position\\s*|coordinates?\\s*)?' + XY).exec(tail), d = new RegExp('\\b(\\d+(?:\\.\\d+)?)\\s*(?:m\\b|met(?:re|er)s?)?\\s*(?:further |more |to the )*(' + Object.keys(DIR).join('|') + ')(?:wards?)?\\b').exec(tail) ?? new RegExp('\\b(' + Object.keys(DIR).join('|') + ')(?:wards?)?\\s*(?:by\\s*)?(\\d+(?:\\.\\d+)?)').exec(tail);
      // "to beside the barracks", "next to the refinery": where it goes. What stands before that is the thing
      const beside = /\b(?:to |over |closer |right )*(?:(?:next|close|closer|nearer|over) to|beside|near(?:er)?|by|behind|in front of|to(?= (?:the |a )?(?:\w+ ){0,3}?(?:refiner|power|barrack|hand|war|weapon|airstrip|obelisk|advanced|agt|factory|ref\b|pp\b|wf\b)))\b/g, cuts = [...tail.matchAll(beside)].filter((q) => buildingsIn(tail.slice(q.index)).length), cut = to ? null : cuts.at(-1), head = to ? tail.slice(0, to.index) : cut ? tail.slice(0, cut.index) : tail, near = cut && buildingsIn(tail.slice(cut.index))[0]?.role, thing = tagsIn(head).tags, extra = EXTRA.find(([, re]) => re.test(head))?.[0], house = buildingsIn(head)[0], guns = thing.length && thing.every((q) => GUNS.includes(q)), way = d && (DIR[d[1]] ? DIR[d[1]].map((v) => v * +d[2]) : DIR[d[2]].map((v) => v * +d[1]));
      const what = extra ?? (house && (!thing.length || /\b(?:advanced|adv\.?) guard tower|\bagt\b/.test(head)) ? house.role : null);
      if (what) { if (!to && !near && !way) { why ??= 'where should it go? Say it like this: move the power plant 10 m north, move the power plant next to the barracks, or: swap the refinery and the power plant'; continue; } const team = /\bboth\b/.test(c) ? undefined : teamOf(c, c); steps.push({ do: 'place', what, ...(team && { team }), ...(to ? { to: pair(to) } : way ? { by: way } : { near }) }); continue; }
      if (guns && near && !way) { steps.push({ do: 'move', tags: thing, words: head, where: whereIn(head), near, ...(teamIn(c) && !whereIn(head).base && !whereIn(head).near && { where: { base: teamIn(c) } }), ...(/\b(?:a|an|one)\s+(?:\w+\s+){0,2}?\w+\b/.test(head.replace(mv[0], '')) && { one: true }) }); continue; }
      if (!tags.length) { left.push(c); continue; } if (!to && !d) { why ??= 'where should it go? Say it like this: move the tree at 20,121 to 30,125, or: move the trees in the Nod base 5 m north'; continue; }
      const by = d && (DIR[d[1]] ? DIR[d[1]].map((v) => v * +d[2]) : DIR[d[2]].map((v) => v * +d[1])); steps.push({ do: 'move', tags, words: tail, where: whereIn(to ? tail.slice(0, to.index) : tail), ...(to ? { to: pair(to), one: true } : { by }) }); continue;
    }
    left.push(c);
  }
  return { steps, left, ...(why && { why }) };
}
export const wordsFor = (s) => (s.do === 'wall' ? 'wall' : s.do === 'swap' ? 'swap' : s.do === 'move' || s.do === 'place' ? 'moved' : s.tags.length === 1 && s.tags[0] === 'tree' ? 'notrees' : 'cleared');
// a free name for a changed map
export function changedName(title, steps, taken) { const base = String(title).toLowerCase().replace(/^c&c[_ ]|\.mix$/g, '').replace(/[^a-z0-9]/g, ''); const end = steps.length > 1 ? 'new' : wordsFor(steps[0]); let n = base.slice(0, 17 - end.length) + end, k = 2; while (taken(n)) { n = base.slice(0, 17 - end.length - String(k).length) + end + k; k++; } return n; }
