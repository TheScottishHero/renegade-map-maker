// pick-list.mjs (29 Dec 2026, the owner: "I need maybe a drop down for things to select and check off on the home page, there's only a few things, need more").
// Every scene the map maker knows by name (structures.json) as a list to tick off, for one land. Only what belongs on that land, and only a name that changes nothing else when it is
// said: not the land, not the shape, not the big place in the middle. So a new scene in structures.json is on the page by itself, and nothing stands there that the map maker does not read.
import { ALL, wished } from './structures.mjs'; import { ASK, answersOf, brief, chosen, SHAPES } from './expand.mjs';
// where it goes, and how many of it a map takes: measured by picktest (six beside the roads nearly all find a place; under the hills and in the bases there is less room)
export const ZONES = { road: ['Beside the roads', 6], under: ['Under the hills', 2], base: ['In the bases', 2] };
const KINDS = { encampment: 'Camps and posts', camp: 'Camps and posts', post: 'Camps and posts', military: 'Army and defences', defence: 'Army and defences', town: 'Town and shops', farm: 'Farms', industry: 'Industry and building sites', water: 'By the water', nature: 'Nature', winter: 'Snow and ice', field: 'Tiberium', ruin: 'Ruins and wrecks', ramp: 'On ramps and by tunnel mouths', entrance: 'On ramps and by tunnel mouths' };
export const zoneOf = (n) => { const at = ALL[n].at; return at.some((a) => !['base', 'tunnel', 'cavern', 'bridge'].includes(a)) ? 'road' : at.includes('base') ? 'base' : at.some((a) => a !== 'bridge') ? 'under' : null; };   // what only goes with a bridge is not offered: there may be none
const groupOf = (n) => ({ base: 'In the bases', under: 'In tunnels and caves' }[zoneOf(n)] ?? KINDS[ALL[n].kind] ?? 'Other things');
const same = (b) => JSON.stringify([b.theme, b.shape, b.time, b.look, b.infantry, b.dropped, b.places.filter((p) => p.asked).map((p) => p.kind ?? p.card)]);
// 29 Dec, the owner: "that's the type of thing I need, things to select based on what we add". The questions of the cards (cards.json, shapes.json) as one-of-these lists, every answer of them:
// a new answer in a card is on the page by itself. What a land cannot have is left out
// the ground plan of a shape for the page: [half the width, [x, y], ...] for every road of the west half
const planOf = (s) => [...s.strokes, ...(s.back ? [{ path: s.back, r: 9 }] : [])].map((k) => [k.r, ...k.path]);
const choicesFor = (land) => Object.entries(ASK).map(([card, name]) => ({ card, name, options: answersOf(card).filter((o) => { const b = brief(land + '. ' + name + ': ' + o.name + '.', {}); return card === 'shape' ? b.shape === o.id : b.cards[card].pick === o.id; }).map((o) => ({ word: o.name, says: o.says, ...(card === 'shape' && { plan: planOf(SHAPES[o.id]) }) })) })).filter((q) => q.options.length > 1);
const kept = new Map();
export function pickList(land = 'a valley') {
  land = String(land).replace(/[^a-z ]/gi, '').slice(0, 40) || 'a valley'; if (kept.has(land)) return kept.get(land);
  const plain = brief(land, {}), was = same(plain), groups = {};
  for (const [n, S] of Object.entries(ALL)) { const zone = zoneOf(n); if (!zone || !S.looks.includes(plain.look)) continue; const w = land + '. ' + n; if (!wished(w, plain.look).includes(n) || same(brief(w, {})) !== was) continue; (groups[groupOf(n)] ??= []).push({ name: n, says: S.says, zone }); }
  const list = Object.entries(groups).map(([name, items]) => ({ name, items: items.sort((a, b) => a.name.localeCompare(b.name)) })).sort((a, b) => /^In /.test(a.name) - /^In /.test(b.name) || a.name.localeCompare(b.name));
  const out = { zones: ZONES, groups: list, choices: choicesFor(land) }; if (kept.size > 40) kept.clear(); kept.set(land, out); return out;
}
// a small AI shortens a sentence and loses some of a long list: what the person named by its own name, and every choice said outright, is put back
export const keepNamed = (request, wish) => {
  const has = (t, n) => String(t).toLowerCase().includes(n.toLowerCase()), R = chosen(request), W = chosen(wish), lost = wished(R.rest).filter((n) => has(R.rest, n) && !wished(W.rest).includes(n)), same = R.said.every((q) => W.said.includes(q));
  return !lost.length && same ? wish : W.rest.replace(/[.\s]*$/, '') + '. ' + [...(lost.length ? [lost.join(', ') + '.'] : []), ...R.said, ...W.said.filter((q) => !R.said.some((r) => r.split(':')[0] === q.split(':')[0]))].join(' ');
};
