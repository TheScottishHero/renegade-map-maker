// workshop.mjs (28 Dec 2026, the owner: "I need this to be able to do what you do ... all the support from you, how you do this, pass, mark it"):
//   node map.mjs workshop thing "a hay cart for a farm"        one object, as a list of shapes
//   node map.mjs workshop scene "a fishing hut by a lake"      a group of objects that belong together
//   node map.mjs workshop base "a radar base for the snow"     what stands round the buildings of a base
//   node map.mjs workshop land "a red desert with black rock"  a new land: its ground, words and habits
//   node map.mjs workshop outline "a map like a crescent"      a new ground plan
//   node map.mjs workshop drills [kind]                        the practice tasks, with the pass rate
//   node map.mjs workshop list | approve <name>                what waits for a person, and a person's yes
// The way of working is the program's, not the model's: think of the real thing, look up what the library has, draft, be marked, read what is wrong,
// draft again. The program marks. The model has no tool to approve, to change a check or to write a file.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { THEMES, CARDS, SHAPES, brief, themeOf } from './expand.mjs';
import { HOST, localModel } from './ask-agent.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url)), at = (f) => path.join(ROOT, f), read = (f, or) => (fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f), 'utf8')) : or);
const write = (f, v) => { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f) + '.new', typeof v === 'string' ? v : JSON.stringify(v, null, 1)); fs.renameSync(at(f) + '.new', at(f)); };
const SHOP = 'logs/workshop/', TEACH = () => read('presets/workshop.json'), LOOKS = ['snow', 'desert', 'grass', 'city', 'town', 'village'], TRIES = 6;
const text = (description) => ({ type: 'string', ...(description && { description }) }), n = { type: 'number' }, one = (list) => ({ type: 'string', enum: list }), many = (items, minItems = 1, maxItems = 20) => ({ type: 'array', items, minItems, maxItems }), obj = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required });
const words = (t) => [...new Set((String(t).toLowerCase().match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1')))].filter((w) => !/^(the|and|for|with|that|this|from|near|map|make|new|some|like|are|has|into|its|one|two)$/.test(w));
const lib = async () => { const [st, rp, sheet, hook] = await Promise.all([import('./structures.mjs'), import('../renegade-builder/real-pieces.mjs'), import('../renegade-builder/structure-sheet.mjs'), import('../renegade-builder/hook-pieces.mjs')]); return { ...st, ...rp, draw: sheet.draw, homeUnderground: hook.homeUnderground }; };

// ---- looking things up. A small model cannot read a list of a thousand objects: it says what the real place has, the program finds what the library calls it
export async function find(wanted, { look, most = 45 } = {}) {
  const { REAL_PIECES, ALL, readRow } = await lib(), want = wanted.map(words), pool = new Map();
  for (const [k, p] of Object.entries(REAL_PIECES)) if (/^rl-/.test(k) && !/^rl-(conc|brick|timb|blast|rock)-/.test(k)) pool.set(k, p.title + '. ' + p.use);
  for (const [s, S] of Object.entries(ALL)) for (const q of S.rows.flatMap(readRow)) if (!/^r\w-/.test(q.model) && (!look || S.looks.includes(look))) pool.set(q.model, (pool.get(q.model) ?? q.model.replace(/^dsp_|^vdx_/, '').replaceAll('_', ' ') + '. used in:') + ' ' + s + ',');
  const list = [...pool].map(([k, t]) => { const has = words(t), head = words(t.split('. ')[0]); return { k, t, by: want.map((w) => w.reduce((s, q) => s + (head.includes(q) ? 3 : has.includes(q) ? 1 : head.some((h) => h.startsWith(q) || q.startsWith(h)) ? 1 : 0), 0) / Math.max(1, Math.sqrt(w.length))) }; });
  const out = new Map(); for (let k = 0; out.size < most && k < 12; k++) want.forEach((_, i) => { const best = list.filter((q) => q.by[i] > 0 && !out.has(q.k)).sort((a, b) => b.by[i] - a.by[i])[0]; if (best && out.size < most) out.set(best.k, best.t); });
  return out;
}

// ---- the kinds. Each: what the answer looks like, what the model is told, how it is marked, how it is drawn, and where it goes after a person's yes
const picks = Object.fromEntries(['ground', 'vantage', 'tunnels', 'caves', 'bridges', 'tiberium', 'roads', 'outposts', 'bunkers'].map((c) => [c, one(Object.keys(CARDS[c].options))]));
export const GROUND = { 'cc_grass1.tga': 'light green grass', 'l05_grass.tga': 'dark green grass', 'l07_dedgrs.tga': 'dead yellow grass', 'l03_tibgrnd.tga': 'dark green poisoned earth', 'l02_snow.tga': 'white snow', 'l10_sandsmth.tga': 'pale smooth sand', 'l10_sandruff.tga': 'brown rough sand', 'lv8_sand3.tga': 'yellow sand', 'l03_bchsnd.tga': 'grey beach sand', 'l01-harddirt.tga': 'grey hard dirt', 'lv8_dirt2.tga': 'red dirt', 'l03_wetdrt.tga': 'dark wet dirt', 'l03_mud.tga': 'dark brown mud', 'cht_earthflr.tga': 'grey earth', 'l05_gravel.tga': 'grey gravel', 'l11_gravel.tga': 'brown gravel', 'l03_lvrock.tga': 'dark lava rock', 'cc_lavarck.tga': 'black ash', 'l02_road01.tga': 'tarmac', 'l05_cbble01.tga': 'cobbles',
  'cc_mnt1.tga': 'brown mountain rock', 'l02_mnt02.tga': 'grey mountain rock', '0201mountn.tga': 'dark crag', 'l05_snwmnt01.tga': 'rock with snow', 'l03_rock02.tga': 'brown grey rock', 'l01-rock2.tga': 'dark brown rock', 'l03_mossrock.tga': 'mossy rock', 'l10_cliff1.tga': 'orange cliff', 'l10_botcliff.tga': 'tan cliff', 'lv8_rock.tga': 'red orange rock', 'l05_stone01.tga': 'pale stone' };
const CLIFFS = Object.keys(GROUND).slice(20), FLOORS = Object.keys(GROUND).slice(0, 20);
const colours = async () => { const [c, t, f] = await Promise.all([import('../renegade-builder/colour-of.mjs'), import('../renegade-builder/themes.mjs'), import('../renegade-builder/theme-check.mjs')]); return { ...c, ...t, FIT: f.FIT }; };
// a layout with the new thing in it. A fault of a layout is often luck, so three are tried before the new thing is blamed
async function proof(wish, options, alter, { shape = 'w-valley', seeds = [3, 8, 15], good = () => [] } = {}) {
  const { compose } = await import('./compose.mjs'); let last;
  for (const seed of seeds) { const b = brief(wish, options); alter?.(b); try { const r = compose(b, seed, shape); last = [...r.faults, ...good(r)]; if (!last.length) return []; } catch (e) { last = [e.message]; } }
  return last.slice(0, 4).map((f) => 'three trial maps were laid out with it and none was good: ' + f);
}
const SERVES = { Power_Plant: 'the Power Plant: generators, a substation, a cooling unit', Barracks: 'the Barracks: tents, huts, a flag', Refinery: 'the Refinery: tanks, silos, pipe racks', War_Factory: 'the War Factory: fuel, a vehicle bay, a workshop', back: 'the back of the yard: big quiet things, a mast, a pad', tunnel: 'beside the tunnel out: lamps, lookouts' };

export const KINDS = {
  thing: {
    says: 'one object, made of simple shapes', think: 'the 6 to 12 parts of the real object, from the ground up, with their size in metres',
    schema: async () => { const { MATERIALS, SHAPES3D } = await import('../renegade-builder/made-things.mjs'); return obj({ title: text(), use: text('where it belongs in real life'), parts: many(obj({ is: text('what this part is'), shape: one(Object.keys(SHAPES3D)), material: one(Object.keys(MATERIALS)), x: n, y: n, z: n, x2: n, y2: n, z2: n, wide: n, deep: n, high: n, thick: n, top: n }, ['is', 'shape', 'material', 'x', 'y', 'z', 'wide', 'deep', 'high', 'thick', 'x2', 'y2', 'z2']), 4, 40) }); },
    help: async () => { const { MATERIALS, SHAPES3D } = await import('../renegade-builder/made-things.mjs'); return 'Give every part all the numbers; the ones its shape does not use are 0.\nShapes:\n' + Object.entries(SHAPES3D).map(([k, v]) => '- ' + k + ': ' + v).join('\n') + '\nMaterials: ' + Object.keys(MATERIALS).join(', '); },
    name: (d) => 'rl-' + words(d.title).filter((w) => !/^(wooden|old|small|large|big)$/.test(w)).join('').slice(0, 11),
    tidy: async (d) => (await import('../renegade-builder/made-things.mjs')).fitTogether(d),
    mark: async (d, name) => {
      const { faultsOf } = await import('../renegade-builder/made-things.mjs'), bad = faultsOf(d); if (bad.length) return bad;
      const { tryPiece } = await lib(), { gaps } = await import('../renegade-builder/piece-gaps.mjs'), { drawThing } = await import('../renegade-builder/made-things.mjs'); tryPiece(name, drawThing(d));
      const { basePiece } = await import('../renegade-builder/base-pieces.mjs'), g = gaps(name, { buffer: basePiece(name, 'X') }); return g.bad ? ['you can see through it at ' + g.where.slice(0, 2).map((w) => w.at.join(' ')).join(' and ')] : [];
    },
    draw: async (d, name, to) => { const { ALL, draw, forget } = await lib(), t = name + ' alone'; ALL[t] = { looks: ['grass'], rows: [name] }; try { draw(t, to); } finally { delete ALL[t]; forget(t); } },
    keep: (d, name) => { const f = read('presets/things.json'); f.things[name] = { title: d.title, use: d.use, parts: d.parts }; write('presets/things.json', f); return ['presets/things.json']; },
    next: (name) => 'put it in a scene: node map.mjs workshop scene "... with ' + name + '"',
  },
  scene: {
    says: 'a group of objects that belong together, for a road, a base or a cave', think: 'the 8 things you would really see there. Single things, two words each',
    schema: async (h) => { const S = read('presets/structures.json'); return obj({ name: text('two or three plain words'), says: text('what it is, in one line'), found: text('where you meet it in real life'), at: many(one(Object.keys(S.places)), 1, 3), needs: many(one(Object.keys(S.reasons).filter((k) => k !== 'partner')), 1, 3), by: one(['', 'Power_Plant', 'Barracks', 'Refinery', 'War_Factory', 'back']), looks: many(one(LOOKS), 1, 6), rows: many(many(one([...h.found.keys()]), 1, 5), 1, 4) }); },
    help: async (h) => { const S = read('presets/structures.json'), { realSize, isReal, REAL_PIECES } = await lib(); return 'at = the kind of place:\n' + Object.entries(S.places).map(([k, v]) => '- ' + k + ': ' + v).join('\n') + '\nneeds = what must really be near it (one of them is enough):\n' + Object.entries(S.reasons).filter(([k]) => k !== 'partner').map(([k, v]) => '- ' + k + ': ' + v).join('\n') + '\nThe objects you may use (width x depth in metres):\n' + [...h.found].map(([k, t]) => { const s = isReal(k) ? realSize(k) : null; return '- ' + k + ': ' + (s ? REAL_PIECES[k].title + ', ' + [0, 1].map((q) => (s.hi[q] - s.lo[q]).toFixed(1)).join(' x ') : plainName(k)); }).join('\n'); },
    name: (d) => words(d.name).slice(0, 4).join(' '), // a fourth copy of the same thing is left out: the model counts badly
    tidy: (d) => { const had = {}; return { ...d, rows: d.rows.map((r) => (Array.isArray(r) ? r.join(' ') : r).split(/\s+/).filter((t) => { const m = t.match(/(?:rl-|dsp_|vdx_)[\w-]+/)?.[0]; return !m || (had[m] = (had[m] ?? 0) + 1) <= 3; }).join(' ')).filter(Boolean) }; },
    mark: async (d, name) => {
      const { ALL, LIB, check, forget, homeUnderground, insideOf, readRow } = await lib(), bad = [], S = entry(d), all = S.rows.flatMap(readRow).map((q) => q.model), many2 = all.filter((m, i) => all.indexOf(m) !== i && all.filter((q) => q === m).length > 3);
      if (all.length < 3) bad.push('it has ' + all.length + ' objects: use 4 to 8'); if (all.length > 12) bad.push('it has ' + all.length + ' objects, 12 at most'); if (many2.length) bad.push(many2[0] + ' stands there more than three times');
      const like = Object.keys(ALL).find((k) => { const o = new Set(ALL[k].rows.flatMap(readRow).map((q) => q.model)); return new Set(all).size === o.size && all.every((m) => o.has(m)); }); if (like) bad.push('it is the same as the scene "' + like + '" that is there already');
      if (S.at.some((a) => ['tunnel', 'cavern'].includes(a))) { const h = homeUnderground(name, S, insideOf); if (h) bad.push('a home thing (' + h + ') does not belong in a tunnel or cave. Take "tunnel" and "cavern" out of at'); }
      if (S.at.includes('base') && !S.by) bad.push('it stands in a base, so by must name the building it serves'); if (/[^\w ,.'()-]/.test(S.says + S.found)) bad.push('says and found are plain English sentences');
      ALL[name] = S; try { bad.push(...check([name]).map((f) => f.replace(name + ': ', '').replace(/ \(?no reason called.*/, ''))); } finally { delete ALL[name]; forget(name); } return [...new Set(bad)];
    },
    draw: async (d, name, to) => { const { ALL, draw, forget } = await lib(); ALL[name] = entry(d); try { draw(name, to); } finally { delete ALL[name]; forget(name); } },
    keep: async (d, name) => { const { hookScenes } = await import('../renegade-builder/hook-pieces.mjs'); write('presets/structures.json', hookScenes(fs.readFileSync(at('presets/structures.json'), 'utf8'), { [name]: entry(d) }, {})); return ['presets/structures.json']; },
    next: (name) => 'write its guide again (node map.mjs structures guide), then say its name in a wish: "... with a ' + name + '"',
  },
  base: {
    says: 'what stands round the buildings of both bases', think: 'the 10 things such a base really has, each with the building that uses it. Single things, two words each',
    schema: async (h) => obj({ name: text('one or two plain words'), says: text('what kind of base, in one line'), words: many(text(), 2, 5), looks: many(one(LOOKS), 1, 6), items: many(obj({ object: one([...h.found.keys()].filter((k) => /^rl-/.test(k))), by: one(Object.keys(SERVES)), because: text('what the building uses it for') }), 7, 14) }),
    help: async (h) => { const { REAL_PIECES, realSize } = await lib(); return 'by = the building it serves:\n' + Object.entries(SERVES).map(([k, v]) => '- ' + k + ': ' + v).join('\n') + '\nThe objects you may use (width x depth in metres):\n' + [...h.found.keys()].filter((k) => /^rl-/.test(k)).map((k) => { const s = realSize(k); return '- ' + k + ': ' + REAL_PIECES[k].title + ', ' + [0, 1].map((q) => (s.hi[q] - s.lo[q]).toFixed(1)).join(' x '); }).join('\n'); },
    name: (d) => words(d.name).join('').slice(0, 14),
    mark: async (d, name) => {
      const { REAL } = await import('./realism.mjs'), { isReal } = await lib(), bad = [], count = (f) => d.items.filter(f).length;
      if (REAL.bases[name]) bad.push('there is a base called ' + name + ' already'); for (const i of d.items) if (!isReal(i.object)) bad.push('no object called ' + i.object);
      for (const b of ['Power_Plant', 'Barracks', 'Refinery', 'War_Factory']) if (!count((i) => i.by === b)) bad.push('nothing serves the ' + b.replace('_', ' ') + '. Add one more item with "by": "' + b + '", for example "object": "' + { Power_Plant: 'rl-genset', Barracks: 'rl-nissen', Refinery: 'rl-tank', War_Factory: 'rl-fuel' }[b] + '"'); if (count((i) => i.by === 'back') > 4) bad.push('more than 4 things stand at the back: give them a building they serve');
      for (const o of new Set(d.items.map((i) => i.object))) if (count((i) => i.object === o) > 3) bad.push(o + ' is there more than three times'); if (new Set(d.items.map((i) => i.object)).size < 6) bad.push('use at least 6 different objects'); { const { inBase } = await import('../renegade-builder/base-doors.mjs'); for (const i of d.items) if (isReal(i.object) && !inBase(i.object)) bad.push(i.object + ' is loose stuff: only buildings, floors, lamps and generators stand in a base'); } for (const b of ['Power_Plant', 'Barracks', 'Refinery', 'War_Factory']) if (count((i) => i.by === b) > 4) bad.push('more than 4 things serve the ' + b.replace('_', ' '));
      if (bad.length) return bad;
      const B = { says: d.says, items: d.items.map((i) => [i.object, i.by]) }; REAL.bases[name] = B; CARDS.base.options[name] = { says: d.says, words: [] };
      try { return await proof('a map with two bases', { theme: Object.keys(THEMES).find((t) => THEMES[t].look === d.looks[0]) }, (b) => { b.cards.base = { pick: name, from: 'wish', says: d.says }; }, { good: (r) => { const left = (r.report.real?.leftOut ?? []).filter((q) => d.items.some((i) => q.startsWith(i.object + ' by the'))); return left.length > 3 ? ['no room for ' + left.join(', ') + '. Use smaller objects or fewer'] : []; } }); } finally { delete REAL.bases[name]; delete CARDS.base.options[name]; }
    },
    keep: (d, name) => { const says = d.says, f = fs.readFileSync(at('presets/real-life.json'), 'utf8'), c = read('presets/cards.json'); const head = f.match(/\n( +)"bases": \{\n/); let t = f.slice(0, head.index + head[0].length) + head[1] + '  ' + JSON.stringify(name) + ': ' + JSON.stringify({ says, items: d.items.map((i) => [i.object, i.by]) }) + ',\n' + f.slice(head.index + head[0].length);
      for (const l of d.looks) t = t.replace(new RegExp('("' + l + '": \\{[^\\n]*?"bases": \\[)'), (m) => m + JSON.stringify(name) + ', '); JSON.parse(t); write('presets/real-life.json', t); c.cards.base.options[name] = { says, words: [name, ...d.words.map((w) => w.toLowerCase())] }; write('presets/cards.json', JSON.stringify(c, null, 1) + '\n'); return ['presets/real-life.json', 'presets/cards.json']; },
    next: (name) => 'node map.mjs make "..." base=' + name,
  },
  land: {
    says: 'a new land: ground, cliffs, words and habits', think: 'the colours of its ground, its paths and its cliffs, the weather, and what people do there',
    schema: async () => obj({ name: text('two plain words'), says: text('the land in one line'), words: many(text('one plain word a person would use for it'), 4, 10), look: one(LOOKS), ground: one(FLOORS), path: one(FLOORS), cliff: one(CLIFFS), time: one(['day', 'dusk', 'night']), wants: obj(picks) }),
    help: async () => { const { textureColour } = await colours(); return 'look = the family it belongs to; it decides plants, boulders and houses: snow, desert, grass (green valley), city (factory, ruins), town (old streets), village (farms).\nGround and path pictures:\n' + FLOORS.map((f) => '- ' + f + ': ' + GROUND[f] + ', colour ' + textureColour(f).join(' ')).join('\n') + '\nCliff pictures:\n' + CLIFFS.map((f) => '- ' + f + ': ' + GROUND[f] + ', colour ' + textureColour(f).join(' ')).join('\n') + '\nwants = what such a land usually has:\n' + Object.keys(picks).map((c) => '- ' + c + ': ' + Object.entries(CARDS[c].options).map(([k, o]) => k + ' (' + o.says + ')').join('; ')).join('\n'); },
    name: (d) => words(d.name).slice(0, 2).join('-'),
    mark: async (d, name) => {
      const { textureColour, modelColour, apart, GROUNDS, lookOf, FIT } = await colours(), C = (f) => textureColour(f), bad = [], g = C(d.ground), near = (list, lo, hi, not = []) => list.filter((f) => !not.includes(f)).map((f) => [f, apart(g, C(f))]).filter(([, v]) => v >= lo && v <= hi).map(([f]) => f + ' (' + GROUND[f] + ')').slice(0, 6).join(', ');
      if (THEMES[name]) bad.push('there is a land called ' + name + ' already'); const taken = d.words.filter((w) => Object.values(THEMES).some((t) => t.words.includes(w.toLowerCase()))); if (d.words.length - taken.length < 3) bad.push('these words already mean another land: ' + taken.join(', ') + '. Give at least three of its own'); if (d.words.some((w) => /\s/.test(w.trim()) && w.split(' ').length > 2)) bad.push('words are single plain words');
      for (const [k, list] of [['path', FLOORS], ['cliff', CLIFFS]]) { const v = apart(g, C(d[k])); if (v < 12 || v > 50) bad.push('the ' + k + ' ' + (v < 12 ? 'looks the same as the ground' : 'is too far from the ground in colour, so the join would be a hard line') + ' (' + v + ', it must be 12 to 50). With ' + d.ground + ' these fit: ' + (near(list, 12, 50, [d.ground]) || 'none, take another ground')); }
      const stones = FIT.looks[d.look].rocks.filter((r) => Math.min(apart(modelColour(r), g), apart(modelColour(r), C(d.cliff))) > 45); if (stones.length) { const can = LOOKS.filter((l) => FIT.looks[l].rocks.every((r) => Math.min(apart(modelColour(r), g), apart(modelColour(r), C(d.cliff))) <= 45)); bad.push('the loose boulders of ' + d.look + ' do not match this ground or cliff. ' + (can.length ? 'With these pictures look can be ' + can.join(', ') : 'Take a cliff nearer to the ground: ' + near(CLIFFS, 12, 40))); }
      const same = Object.keys(THEMES).filter((t) => apart(g, C(lookOf({ look: { theme: THEMES[t].look, ground: THEMES[t].ground } }).ground)) < 12); if (same.length && !d.sameGroundIsFine) bad.push('its ground is the ground of ' + same.join(', ') + '. Take another ground picture, not one of: ' + FLOORS.filter((f) => Object.keys(THEMES).some((t) => apart(C(f), C(lookOf({ look: { theme: THEMES[t].look, ground: THEMES[t].ground } }).ground)) < 12)).join(', '));
      if (bad.length) return bad; const [T, G] = landEntry(d, name); (GROUNDS[d.look] ??= {})[T.ground] = G; THEMES[name] = T;
      try { return [...(themeOf(d.words.slice(0, 3).join(' ')) === name ? [] : ['its own words lead to another land (' + themeOf(d.words.slice(0, 3).join(' ')) + '). Use words nobody else uses']), ...(await proof('two bases in a ' + d.words[0], { theme: name }))]; } finally { delete THEMES[name]; delete GROUNDS[d.look][T.ground]; }
    },
    keep: (d, name) => { const [T, G] = landEntry(d, name), t = read('presets/themes.json'), g = read('presets/grounds.json'); t.themes[name] = T; (g.grounds[d.look] ??= {})[T.ground] = G; write('presets/themes.json', JSON.stringify(t, null, 1) + '\n'); write('presets/grounds.json', JSON.stringify(g, null, 1) + '\n'); return ['presets/themes.json', 'presets/grounds.json']; },
    next: (name) => 'node map.mjs make "..." theme=' + name,
  },
  outline: {
    says: 'a new ground plan', think: 'the outline of the letter or thing, and where the west half of it runs: the east half is made by the program as its mirror',
    schema: async () => { const p = { type: 'array', items: n, minItems: 2, maxItems: 2 }; return obj({ name: text('one or two plain words'), says: text('the plan in one line'), words: many(text(), 2, 5), roads: many(obj({ path: many(p, 2, 8), half_width: n }), 2, 7), arenas: many(obj({ middle: p, radius: n }), 0, 4), back: many(p, 2, 7) }); },
    help: async () => 'x runs from -146 (the gate of the west base) to 0 (the middle line), y from -176 (south) to 176 (north). Draw the west half only.',
    name: (d) => words(d.name).slice(0, 3).join('-'), tidy: (d) => joinRoads(d),
    mark: async (d, name) => {
      const bad = [], pts = d.roads.flatMap((r) => r.path), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 6; if (SHAPES[name]) bad.push('there is a plan called ' + name + ' already');
      if (!pts.some((p) => near(p, [-146, -84]))) bad.push('one road must start at the base gate [-146, -84]'); if (!pts.some((p) => near(p, [-82, 30]))) bad.push('one road must start at the front tunnel [-82, 30]'); if (!pts.some((p) => Math.abs(p[0]) < 1)) bad.push('one road must reach the middle line: a point with x 0');
      for (const p of [...pts, ...d.arenas.map((a) => a.middle)]) if (p[0] > 0.5) bad.push('[' + p + '] is in the east half: x must be 0 or less'); else if (p[0] < -300 || Math.abs(p[1]) > 176) bad.push('[' + p + '] is off the map');
      for (const r of d.roads) if (r.half_width < 7 || r.half_width > 13) bad.push('a road has half_width ' + r.half_width + ', it must be 7 to 13'); for (const a of d.arenas) if (a.radius < 16 || a.radius > 32) bad.push('an arena has radius ' + a.radius + ', it must be 16 to 32');
      const last = d.back.at(-1); if (!near(last, [-240, 96])) bad.push('back must end at [-240, 96], behind the base'); if (!d.roads.some((r) => r.path.slice(1).some((p, i) => onLine(d.back[0], r.path[i], p) < 14))) bad.push('back must start on one of the roads, it starts at [' + d.back[0] + ']');
      const parts = [...d.roads.map((r) => r.path), ...d.arenas.map((a) => [a.middle, a.middle])], joined = new Set([0]); for (let more = true; more;) { more = false; parts.forEach((p, i) => { if (!joined.has(i) && [...joined].some((j) => p.some((q) => parts[j].slice(1).some((e, k) => onLine(q, parts[j][k], e) < 14)) || parts[j].some((q) => p.slice(1).some((e, k) => onLine(q, p[k], e) < 14)))) { joined.add(i); more = true; } }); }
      if (joined.size < parts.length) bad.push('these do not join the first road: ' + parts.map((p, i) => (joined.has(i) ? null : i < d.roads.length ? 'road ' + (i + 1) : 'arena ' + (i - d.roads.length + 1))).filter(Boolean).join(', ') + '. Start each on a point of another road');
      if (bad.length) return [...new Set(bad)];
      const { compose, ...C } = await import('./compose.mjs'), drawShape = shapeDrawer ?? (await import('./studio.mjs')).drawShape, S = outlineEntry(d); C.SHAPES[name] = S; SHAPES[name] = S; void compose;
      try { const r = await drawShape(name); if (!r.ok) return [...(r.open > 0.5 ? ['it is too open: ' + Math.round(r.open * 100) + ' % of the ground, 50 % at most. Narrower roads or fewer arenas'] : []), ...(r.problems ?? []).map((q) => 'the ways: ' + q)]; return await proof('two bases in a green valley', { theme: 'green-valley' }, null, { shape: name }); } finally { delete C.SHAPES[name]; delete SHAPES[name]; }
    },
    keep: (d, name) => { const f = read('presets/shapes.json'); f.shapes[name] = outlineEntry(d); const old = fs.readFileSync(at('presets/shapes.json'), 'utf8').trimEnd(), end = old.lastIndexOf('}', old.lastIndexOf('}') - 1), t = old.slice(0, end).trimEnd() + ',\n  ' + JSON.stringify(name) + ': ' + JSON.stringify(f.shapes[name]) + '\n ' + old.slice(end) + '\n'; JSON.parse(t); write('presets/shapes.json', t); return ['presets/shapes.json']; },
    next: (name) => 'node map.mjs make "..." shape=' + name,
  },
};
const entry = (d) => ({ kind: d.at.includes('base') ? 'base yard' : d.at[0] === 'tunnel' ? 'tunnel' : d.at[0] === 'cavern' ? 'cavern' : 'by the way', at: d.at, looks: d.looks, says: d.says, found: d.found, rows: d.rows, ...(!['tunnel', 'cavern'].includes(d.at[0]) && { needs: d.needs }), ...(d.at.includes('base') && { by: d.by }) });
const landEntry = (d, name) => [{ says: d.says, words: d.words.map((w) => w.toLowerCase().trim()), look: d.look, ground: name.replaceAll('-', ' ') + ' ground', time: d.time, wants: d.wants }, { ground: d.ground, dirt: d.path, gravel: d.path, rock: d.cliff, caveRock: d.cliff }];
const outlineEntry = (d) => ({ says: d.says, words: d.words.map((w) => w.toLowerCase()), sites: ['north middle', 'south of middle'], today: true, strokes: [...d.roads.map((r) => ({ path: r.path, r: r.half_width })), ...d.arenas.map((a) => ({ path: [a.middle, a.middle], r: a.radius }))], back: d.back, wall: 'swept' });
// 28 Dec: the model draws two good roads that never meet, and cannot find the joining point. The program does that sum: an end within 40 m is drawn on to the
// nearest road, and two roads that both reach the middle line are joined along it
export function joinRoads(d) {
  if (!Array.isArray(d.roads) || d.roads.some((r) => !(r.path?.length > 1) || r.path.some((p) => p.length !== 2 || !p.every(Number.isFinite)))) return d;
  const roads = structuredClone(d.roads), near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); for (const r of roads) for (const p of r.path) for (const g of [[-146, -84], [-82, 30], [-240, 96]]) if (near(p, g) < 14) { p[0] = g[0]; p[1] = g[1]; }
  const foot = (p, path) => path.slice(1).map((b, i) => { const a = path[i], v = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((p[0] - a[0]) * v[0] + (p[1] - a[1]) * v[1]) / (v[0] ** 2 + v[1] ** 2 || 1))), q = [Math.round(a[0] + t * v[0]), Math.round(a[1] + t * v[1])]; return [near(p, q), q]; }).sort((a, b) => a[0] - b[0])[0];
  for (let go = 0; go < 8; go++) {
    const on = new Set([0]); for (let more = true; more;) { more = false; roads.forEach((r, i) => { if (!on.has(i) && [...on].some((j) => r.path.some((p) => foot(p, roads[j].path)[0] < 13) || roads[j].path.some((p) => foot(p, r.path)[0] < 13))) { on.add(i); more = true; } }); }
    if (on.size === roads.length) break; let best = null, mid = null;
    roads.forEach((r, i) => { if (on.has(i)) return; for (const j of on) { for (const k of [0, r.path.length - 1]) { const f = foot(r.path[k], roads[j].path); if (!best || f[0] < best[0]) best = [f[0], i, k, f[1]]; } const a = r.path.find((p) => Math.abs(p[0]) < 1), b = roads[j].path.find((p) => Math.abs(p[0]) < 1); if (a && b && roads.length < 7 && (!mid || near(a, b) < near(...mid))) mid = [a, b]; } });
    if (best && best[0] < 40) { const [, i, k, q] = best; roads[i].path.splice(k ? roads[i].path.length : 0, 0, q); } else if (mid) roads.push({ path: [[...mid[0]], [...mid[1]]], half_width: 8 }); else break;
  }
  return { ...d, roads };
}
const onLine = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] ** 2 + d[1] ** 2 || 1, t = Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)); return Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); };

// ---- what was learned: a fault that was made and then put right is told at the start of the next task of that kind
const plain = (f) => f.replace(/\([^)]*\)/g, '').replace(/part \d+/g, 'a part').replace(/-?\d+(\.\d+)?/g, '#').replace(/\s+/g, ' ').slice(0, 110);
const HERE_ONLY = / does not belong at /;   // what is odd at one place is right at another: never a lesson
export const remembered = (kind, file = read(SHOP + 'lessons.json', {})) => Object.values(file[kind] ?? {}).filter((l) => !HERE_ONLY.test(l.fault)).sort((a, b) => b.times - a.times).slice(0, 6).map((l) => l.fault);
function remember(kind, faults) { const f = read(SHOP + 'lessons.json', {}), L = (f[kind] ??= {}); for (const q of new Set(faults.filter((x) => !HERE_ONLY.test(x)))) { const k = plain(q); (L[k] ??= { fault: q.slice(0, 260), times: 0 }).times++; } write(SHOP + 'lessons.json', f); }

const askOllama = (model) => async (messages, format, images, warm = 0) => { const m = images ? [{ ...messages[0], images }] : messages, r = await fetch(HOST + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(300000), body: JSON.stringify({ model, stream: false, think: false, options: { temperature: 0.4 + warm, num_ctx: 24576, num_predict: 5000 }, messages: m, ...(format && { format }) }) }); const j = await r.json(); if (j.error) throw new Error(j.error); return j.message.content; };
const plainName = (m) => TEACH().names[m] ?? m.replace(/^(dsp|vdx)_/, '').replaceAll('_', ' ');
// the list to choose from is cleaned before the first draft: a moon car came up for "fishing": the search only compares words
export async function sifted(request, found, json, tells) {
  const keys = [...found.keys()], keep = new Map(); for (let i = 0; i < keys.length; i += 15) { const part = keys.slice(i, i + 15), a = await json([{ role: 'user', content: 'Imagine a photograph of a real place in our own time: ' + request + '. Which of these things could really be in the photograph?\n' + part.map((m, k) => (k + 1) + '. ' + tells(m)).join('\n') + '\nLeave out what belongs to another trade, another age or another country. Give the numbers.' }], obj({ numbers: many(n, 0, part.length) })); for (const k of new Set(a.numbers)) if (part[k - 1]) keep.set(part[k - 1], found.get(part[k - 1])); }
  return keep.size >= 5 ? keep : found;   // too few to make anything of: the whole list, and the question at the end still stands
}
const DECOYS = ['rl-cooltower', 'rl-xrayview', 'rl-postbox', 'rl-boat'];
export async function oddOnes(request, draft, kind, json) {
  const { REAL_PIECES, isReal, readRow } = await lib(), models = [...new Set(kind === 'base' ? draft.items.map((i) => i.object) : draft.rows.flatMap(readRow).map((q) => q.model))], tells = (m) => (isReal(m) ? REAL_PIECES[m].title + ' (' + REAL_PIECES[m].use + ')' : plainName(m));
  const ask = async (models) => { const a = await json([{ role: 'user', content: 'A real place: ' + request + '. These things are to stand there together:\n' + models.map((m, i) => (i + 1) + '. ' + tells(m)).join('\n') + '\nImagine a photograph of the real place in our own time. For each thing: is it natural there, or would somebody who sees the photograph ask what it is doing there? A thing from another trade, another age or another country is odd. Ordinary things of the same work are natural.' }], obj({ things: many(obj({ number: n, why: text('in a few words'), natural: { type: 'boolean' } }), models.length, models.length) })); return a.things.filter((t) => t.natural === false && models[t.number - 1]).map((t) => [models[t.number - 1], tells(models[t.number - 1]), String(t.why).slice(0, 90)]); };
  // 28 Dec, measured: where everything fits, a small model still looks for something odd (a machine gun at a lookout post); without a comparison it also missed an office safe at a road repair.
  // So two things that surely do not belong stand among the rest, and what it calls odd is shown once more the other way round. Odd is what is odd both times: 6 of 96 wrongly thrown out, none of 16 misfits let through
  if (!models.length) return []; const d = DECOYS.filter((m) => !models.includes(m)).slice(0, 2), first = (await ask([d[0], ...models, d[1]])).filter((o) => models.includes(o[0])); if (!first.length) return [];
  const again = new Set((await ask([d[1], ...[...models].reverse(), d[0]])).map((o) => o[0])); return first.filter((o) => again.has(o[0]));
}
// draft, mark, tell, draft again
export async function work(kind, request, { model, chat, tries = TRIES, say = () => {}, must = [], look = true, sense = true } = {}) {
  const K = KINDS[kind]; if (!K) return { ok: false, why: 'node map.mjs workshop ' + Object.keys(KINDS).join('|') + ' "what you want"' }; if (!request?.trim()) return { ok: false, why: 'say what to make: node map.mjs workshop ' + kind + ' "..."' };
  if (!chat) { model ??= await localModel().catch(() => null); if (!model) return { ok: false, why: 'no local model answered at ' + HOST }; chat = askOllama(model); }
  const teach = TEACH()[kind], h = { found: new Map() }, log = [], json = async (messages, format, warm) => { for (let k = 0; ; k++) try { return JSON.parse(await chat(messages, format, null, warm)); } catch (e) { if (k > 1) throw new Error('the model gave no usable answer: ' + e.message); } };
  // think of the real thing first, and look up what there is
  const idea = await json([{ role: 'user', content: 'Somebody wants for a Command & Conquer Renegade map: "' + request + '". Think of the real thing. List ' + K.think + '.' }], obj({ things: many(text(), 4, 14) })); say('thought of: ' + idea.things.join(', '));
  if (kind === 'scene') h.found = await find([request, ...idea.things], { most: 45 });
  if (kind === 'scene' && sense) { const { REAL_PIECES, isReal } = await lib(), had = h.found.size; h.found = await sifted(request, h.found, json, (m) => (isReal(m) ? REAL_PIECES[m].title + ' (' + REAL_PIECES[m].use + ')' : plainName(m))); say(h.found.size + ' of ' + had + ' things on the list fit: ' + [...h.found.keys()].join(', ')); }
  if (kind === 'base') { const { REAL_PIECES } = await lib(), life = read('presets/real-life.json'); h.found = new Map(life.in_a_base.map((m) => 'rl-' + m).filter((m) => REAL_PIECES[m]).map((m) => [m, REAL_PIECES[m].title])); }   // the short list of what may stand in a base (the owner, 28 Dec)
  let format = await K.schema(h); const past = remembered(kind), messages = [{ role: 'system', content: 'You make ' + K.says + ' for a Command & Conquer Renegade map. Answer with the JSON only. A program marks your work and tells you what is wrong; then you send the whole thing again with that put right.\n\nHow it is done:\n' + teach.how.map((s, i) => (i + 1) + '. ' + s).join('\n') + '\n\n' + (await K.help(h)) + '\n\nA good example (do not copy it, learn from it):\n' + JSON.stringify(teach.good) + (past.length ? '\n\nFaults made before. Do not make them:\n' + past.map((p) => '- ' + p).join('\n') : '') }, { role: 'user', content: 'Make: ' + request + '.\nThings the real one has: ' + idea.things.join('; ') }];
  let draft, faults = [], made = [], name, sees = null, asked = false, stuck = 0, before = '';
  for (let k = 1; k <= tries; k++) {
    draft = await json(messages, format, stuck * 0.2); if (K.tidy) draft = await K.tidy(draft); name = K.name(draft) || kind; name = fresh(kind, name);
    faults = missing(draft, must); try { if (!faults.length || kind !== 'base') faults.push(...await K.mark(draft, name)); } catch (e) { faults.push('it cannot be built: ' + e.message); }
    // 28 Dec, seen in the pictures: a cooling tower at a fishing spot, a castle and a garden lantern at a soldiers' post. All of it passed. So one more question,
    // small enough for a small model: thing by thing, would you meet this there? What does not belong is told, and is taken off the list it may choose from
    if (!faults.length && ['scene', 'base'].includes(kind) && sense) { const odd = await oddOnes(request, draft, kind, json); for (const [m, t, why] of odd) { h.found.delete(m); faults.push(m + ' (' + t + ') does not belong at ' + request + ': ' + why + '. Take something else, or leave it out'); } if (odd.length) format = await K.schema(h); }
    log.push({ draft, faults }); say('try ' + k + ': ' + (faults.length ? faults.length + ' to put right: ' + faults[0] : 'good')); made.push(...faults);
    if (!faults.length && K.draw) { fs.mkdirSync(at(SHOP), { recursive: true }); const png = at(SHOP + name.replace(/\W+/g, '-') + '.png'); await K.draw(draft, name, png);
      if (kind === 'thing' && look && !asked && k < tries) { asked = true; try { sees = await json([{ role: 'user', content: 'This is one object from a game. What is it? Answer with its name, and with what is odd about it.' }], obj({ name: text(), odd: text() })).catch(() => null); sees = JSON.parse(await chat([{ role: 'user', content: 'This is one object from a game, in the middle of the picture. Say in a few words what it is, and what is odd about its shape.' }], obj({ name: text(), odd: text() }), [fs.readFileSync(png).toString('base64')])); say('seen as: ' + sees.name + '. ' + sees.odd); } catch { sees = null; }
        if (sees && !words(sees.name).some((w) => words(draft.title + ' ' + request).some((q) => q.startsWith(w.slice(0, 4))))) { messages.splice(2); messages.push({ role: 'assistant', content: JSON.stringify(draft) }, { role: 'user', content: 'The program found no fault. But somebody who saw the picture took it for "' + sees.name + '" and said: ' + sees.odd + '. Make its shape easier to know as ' + draft.title + ' and send the whole thing again.' }); log.at(-1).seen = sees; continue; } }
      }
    if (!faults.length) break;
    { const now = JSON.stringify(draft); stuck = now === before || log.length > 1 && faults[0] === log.at(-2).faults[0] ? Math.min(3, stuck + 1) : 0; before = now; }   // the same again: a warmer answer, and it is told so
    messages.splice(2); messages.push({ role: 'assistant', content: JSON.stringify(draft) }, { role: 'user', content: (stuck ? 'You sent the same fault again. Change that part now. ' : 'Not good yet. ') + 'Put these right and send the whole thing again:\n' + faults.slice(0, 8).map((f) => '- ' + f).join('\n') });
  }
  // a second drawing after "it looks like something else" may be worse than the first: the last one without a fault counts
  const good = log.filter((l) => !l.faults.length).at(-1); if (good) { draft = good.draft; faults = []; name = fresh(kind, K.name(draft) || kind); if (K.draw) await K.draw(draft, name, at(SHOP + name.replace(/\W+/g, '-') + '.png')); }
  if (made.length) remember(kind, made); const file = SHOP + (good ? 'ready/' : 'failed/') + kind + '-' + name.replace(/\W+/g, '-') + '.json'; write(file, { kind, name, request, model: model ?? 'test', tries: log.length, draft, ...(faults.length && { faults }), ...(sees && { seen: sees }), log });
  return { ok: !!good, kind, name, tries: log.length, ...(good ? { file, ...(K.draw && { picture: SHOP + name.replace(/\W+/g, '-') + '.png' }), ...(sees && { modelSaw: sees.name }), next: 'a person looks at it, then: node map.mjs workshop approve ' + name } : { file, why: faults.slice(0, 6) }) };
}
// what the person named must be in it: the same idea as the foreman's mark
export const missing = (draft, must) => { const t = JSON.stringify(draft).toLowerCase(); return must.filter((m) => !m.split('|').some((w) => t.includes(w))).map((m) => 'it was asked for ' + m.split('|')[0] + ' and there is none'); };
function fresh(kind, name) { const taken = (k) => (kind === 'thing' ? read('presets/things.json', { things: {} }).things[k] || pieceTaken?.(k) : false); let id = name, k = 2; while (taken(id)) id = name.slice(0, kind === 'thing' ? 13 : 40) + k++; return id; }
let pieceTaken = null, shapeDrawer = null;   // studio.mjs is still busy with this very command, so it hands its drawing over: importing it here would wait for ever
const ready = () => (fs.existsSync(at(SHOP + 'ready')) ? fs.readdirSync(at(SHOP + 'ready')).filter((f) => f.endsWith('.json')).map((f) => read(SHOP + 'ready/' + f)) : []);

export async function workshop(line = '', o = {}, say = (t) => process.stderr.write(t + '\n')) {
  shapeDrawer = o.drawShape ?? shapeDrawer;
  const [what, ...rest] = line.trim().split(/\s+/), arg = rest.join(' '); if (what in KINDS || what === 'drills') { const { REAL_PIECES } = await lib(); pieceTaken = (k) => Object.hasOwn(REAL_PIECES, k); }
  if (KINDS[what]) return work(what, arg, { say, model: o.model, tries: +(o.tries ?? TRIES) });
  if (what === 'drills') {
    const list = read('presets/workshop.json').drills.filter((d) => !arg || d.kind === arg || d.id === arg), out = []; for (const d of list) { say('--- ' + d.id + ': ' + d.ask); let r; try { r = await work(d.kind, d.ask, { say, must: d.must, model: o.model, tries: +(o.tries ?? TRIES) }); } catch (e) { r = { ok: false, why: [e.message] }; } out.push({ id: d.id, kind: d.kind, ok: r.ok, tries: r.tries, name: r.name, ...(!r.ok && { why: r.why }) }); }
    const report = { ok: true, passed: out.filter((r) => r.ok).length + ' of ' + out.length, first_try: out.filter((r) => r.ok && r.tries === 1).length, results: out, note: 'Marked by the program. A pass means no fault was found, not that it is beautiful: a person looks at the pictures in ' + SHOP }; write(SHOP + 'drills.json', report); return report;
  }
  if (what === 'approve') {
    const w = ready().find((r) => r.name === arg || r.name.replace(/\W+/g, '-') === arg); if (!w) return { ok: false, why: 'nothing called ' + arg + ' waits. ' + (ready().map((r) => r.name).join(', ') || 'Nothing waits') };
    const bad = await KINDS[w.kind].mark(w.draft, w.name); if (bad.length) return { ok: false, why: ['it was good when it was made, but not any more:', ...bad] };   // the library may have grown since
    const files = await KINDS[w.kind].keep(w.draft, w.name); fs.mkdirSync(at(SHOP + 'approved'), { recursive: true }); fs.renameSync(at(SHOP + 'ready/' + w.kind + '-' + w.name.replace(/\W+/g, '-') + '.json'), at(SHOP + 'approved/' + w.kind + '-' + w.name.replace(/\W+/g, '-') + '.json'));
    return { ok: true, kind: w.kind, name: w.name, changed: files, next: ['node map.mjs structures guide', KINDS[w.kind].next(w.name), 'node map.mjs test'] };
  }
  return { ok: what === 'list', waiting: ready().map((r) => ({ kind: r.kind, name: r.name, asked: r.request, tries: r.tries, picture: KINDS[r.kind].draw ? SHOP + r.name.replace(/\W+/g, '-') + '.png' : undefined })), use: Object.fromEntries([...Object.entries(KINDS).map(([k, v]) => ['workshop ' + k + ' "..."', v.says]), ['workshop drills', 'the practice tasks and the pass rate'], ['workshop approve <name>', 'only a person says this, after looking']]) };
}
