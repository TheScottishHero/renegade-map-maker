// add-words.mjs (30 Dec 2026): "add a Tiberium Silo between the GDI Power Plant & Refinery", "2 guard towers and a rep pad next to the war factory" -> what to put where.
// The program reads the words itself, no AI is asked: a small model turned such a wish into a new map. Whatever is asked for one team, both teams get.
import fs from 'node:fs';
// straight from the preset file: add-base.mjs needs the game data, and setup runs before it is there
const BOOK = JSON.parse(fs.readFileSync(new URL('../../../presets/structures.json', import.meta.url), 'utf8')).structures; export const YARD_NAMES = Object.keys(BOOK).filter((n) => BOOK[n].at.includes('base') && n !== 'tiberium silo');
const BUILDING = [['defence', /(?:advanced|adv\.?)\s+guard\s+towers?|\bagt\b|\bobelisks?(?: of light)?|\bobby\b|main defen[cs]es?/], ['power plant', /\bpower[\s-]*plants?|\bpp\b|\bpower\b(?![\s-]*(?:corner|ups?))/], ['refinery', /\b(?:tib(?:erium)?\s+)?refiner(?:y|ies)|\bref\b/], ['barracks', /\bbarracks?\b|\bbar\b|\bhand(?: of nod)?\b|\bhon\b/], ['factory', /\b(?:war|weapons?|vehicle)\s*(?:factor(?:y|ies)|facilit(?:y|ies))|\bwf\b|\bair\s*(?:strip|field)s?|\bstrip\b|\bfactory\b/]];
const ITEM = [['silo', /(?:\b(?:multi-?player|mp)\s+)?(?:\btib(?:erium|\.)?\s+)?\bsilos?\b/], ['pad', /\brep(?:air)?[\s-]*(?:pads?|bays?|stations?|facilit(?:y|ies)|platforms?)\b/], ['tower', /\b(?:(?:guard|base|watch|gun|mini|machine[\s-]gun)[\s-]*)towers?\b|\b(?:nod\s+|base\s+|gun\s+|cannon\s+)*turrets?\b|\bbase defen[cs]es?\b/]];
const some = (n) => n.split(' ').map((w, i, l) => (i === l.length - 1 ? w.replace(/y$/, '(?:y|ie)') + '(?:e?s)?' : w)).join('[\\s-]+'), YARD = [...YARD_NAMES].sort((a, b) => b.length - a.length).map((n) => [n, new RegExp('\\b' + some(n) + '\\b')]);
const NUMBER = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, pair: 2, couple: 2, both: 1 }, all = (re, t) => [...t.matchAll(new RegExp(re.source, 'g'))].map((m) => ({ at: m.index, end: m.index + m[0].length, text: m[0] }));
const ADD = /\b(?:add(?:ed|ing|s)?|put(?:ting)?|plac(?:e|ed|ing)|build(?:ing)?|give|gives|need(?:s|ed)?|want(?:s|ed)?|includ(?:e|ed|ing)|insert|install|have|has|get|gets|more|another|extra|drop|stick|with|set up|could|marked|drawn|shown)\b/;
const OUT = /\b(?:remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|take(?:s|n)? (?:out|away|off)|get(?:ting)? rid of|without|no|destroy|move|moves|moving|swap|replace)\s+(?:[a-z]+\s+){0,3}?$/;
export function buildingsIn(t) { const found = []; for (const [role, re] of BUILDING) for (const m of all(re, t)) if (!found.some((f) => m.at < f.end && m.end > f.at)) found.push({ ...m, role }); return found.sort((a, b) => a.at - b.at); }
// gives { items, why }: why = it was asked for, but this cannot be done
export function itemsIn(request, { asked = false } = {}) {
  const t = String(request ?? '').toLowerCase().replace(/&/g, ' and ').replace(/\s+/g, ' '), named = buildingsIn(t), found = [];
  // the name of the map is not a wish: C&C_HourglassPad3, C&C_Silos
  const maps = all(/\bc and c_\w+/, t), free = (m) => !maps.some((q) => m.at >= q.at && m.at < q.end) && !named.some((q) => q.role === 'defence' && m.at < q.end && m.end > q.at) && !found.some((f) => m.at < f.end && m.end > f.at);
  for (const [yard, re] of YARD) for (const m of all(re, t)) if (free(m)) found.push({ ...m, kind: 'yard', yard }); for (const [kind, re] of ITEM) for (const m of all(re, t)) if (free(m)) found.push({ ...m, kind });
  found.sort((a, b) => a.at - b.at); if (!found.length) return { items: [] }; const gone = found.find((f) => OUT.test(t.slice(0, f.at))); if (gone) return { items: [], why: 'I can put such things into both bases, but not take that out or move it. I can take out turrets, guard towers, trees, rocks and other loose objects: say "remove the turrets in the Nod base"' };
  if (!asked && !ADD.test(t)) return { items: [] };
  const items = []; found.forEach((f, i) => {
    const before = t.slice(i ? found[i - 1].end : 0, f.at), after = t.slice(f.end, found[i + 1]?.at ?? t.length), n = /\b(\d+|a|an|one|two|three|four|pair|couple|both)\s+(?:of\s+)?(?:[a-z-]+\s+){0,2}?$/.exec(before)?.[1], count = f.kind === 'tower' ? Math.min(4, Math.max(1, NUMBER[n] ?? (+n || (/s\b/.test(f.text) && !n ? 2 : 1)))) : 1;
    // where: the words behind it, or those before it when it stands last ("between the power plant and the refinery add a silo")
    const place = (s) => { const c = /\b(?:at|on|position|coordinates?)\s*\(?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(s); if (c) return { at: [+c[1], +c[2]] }; const b = buildingsIn(s); const two = /\b(?:between|in the middle of|betwixt)\b/.exec(s), l = two && b.filter((q) => q.at > two.index); if (l?.length > 1 && l[0].role !== l[1].role) return { between: [l[0].role, l[1].role] }; const near = /\b(?:beside|besides|next to|near|nearby|by|at|behind|in front of|close to|around|against|alongside|outside|with|for|of)\b/.exec(s), o = near && b.find((q) => q.at > near.index); return o ? { near: o.role } : null; };
    const wish = place(after) ?? (i === 0 ? place(before) : null) ?? {}, same = items.find((q) => q.kind === f.kind && q.yard === f.yard); if (same) { if (!Object.keys(same.wish).length) same.wish = wish; return; }
    items.push({ kind: f.kind, ...(f.yard && { yard: f.yard }), ...(f.kind === 'tower' && { count }), wish });
  });
  return { items };
}
// a place alone: "between the power plant and the refinery", "refinery", "12,-190". null = these words name no place
export function placeIn(where) { const t = String(where ?? '').trim(); if (!t) return {}; const w = (q) => itemsIn('silo ' + q, { asked: true }).items[0]?.wish, bare = /^\(?-?\d/.test(t) ? 'at ' + t : buildingsIn(t.toLowerCase()).length > 1 && !/\b(?:between|near|beside|next|by)\b/i.test(t) ? 'between ' + t.replace(/,/g, ' and ') : 'near ' + t; let r = w(t); if (!r || !Object.keys(r).length) r = w(bare); return r && Object.keys(r).length ? r : null; }
export const placeWords = (w) => (w?.at ? w.at.join(',') : w?.between ? 'between ' + w.between.join(' and ') : w?.near ? 'beside the ' + w.near : '');
// a free name for the new map: C&C_HourglassPad3 with a silo -> hourglasspad3silo
export function newName(title, items, taken) { const base = String(title).toLowerCase().replace(/^c&c[_ ]|\.mix$/g, '').replace(/[^a-z0-9]/g, '').slice(0, 12) + ({ silo: 'silo', pad: 'pad', tower: 'guns' }[items?.[0]?.kind] ?? 'more'); let n = base, k = 2; while (taken(n)) n = base + k++; return n; }
export const THINGS_SAID = 'a Tiberium silo, a repair pad, guard towers and turrets, or a base yard such as a fuel depot';
