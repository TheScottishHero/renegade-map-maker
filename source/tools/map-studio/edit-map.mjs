// edit-map.mjs (28 Dec 2026): changes one of the game's own maps and leaves all the rest as it was. node map.mjs edit hourglass name=<new name> [towers=no]
//   node map.mjs edit <file.mix, a map in output/maps, @a map opened in the window, or a map of the game> flying=yes name=<new name>
//   node map.mjs edit <the same> faster=yes name=<new name>
//   node map.mjs edit <the same> effects=no name=<new name>
//   node map.mjs edit <the same> repair=yes name=<new name>
//   node map.mjs edit <the same> list=yes                                     every tree, rock, lamp, gun... with its place
//   node map.mjs edit <the same> remove="trees" where="Nod base"               also where="near the refinery", where=middle, where=12,-190
//   node map.mjs edit <the same> move="tree" where=32,121 to=40,125           or by="5 m north"
//   node map.mjs edit <the same> wall=Nod like=GDI                            or wall=Nod by=12, wall=both by=8
//   node map.mjs edit <the same> do="delete all trees and make the Nod base wall like the GDI one"
//   node map.mjs edit <the same> add="silo" where="between power plant and refinery"     also where=refinery, where=12,-190 or picture=<marked picture>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fitBoxes } from '../renegade-builder/box-tree.mjs';
import { changedName, stepsIn, tagsIn } from './change-words.mjs';
import { itemsIn, newName, placeIn, placeWords, THINGS_SAID } from './add-words.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), BUILDER = path.join(HERE, '../renegade-builder'), MIXES = path.join(HERE, '../game-data/mixes');
export const EDITS = { hourglass: { says: 'Hourglass with both bases wider and a working repair pad in each: GDI behind the Advanced Guard Tower, Nod behind the Obelisk. Every building keeps its distance to its wall', towers: 'A guard tower was added on each side of the Advanced Guard Tower', needs: ['C&C_Hourglass__Data', 'C&C_Glacier_Flying__Data'] } };
// what can be changed on any finished map
export const CHANGES = { added: { short: 'put ' + THINGS_SAID + ' into both bases', says: 'the same new thing in both bases, on free and flat ground, as far from the buildings of one team as from those of the other. Everything else is as it was', words: /(?!)/ },
  changed: { short: 'take out or move trees, plants, rocks, crates, lamps and other loose objects, take out or move turrets and guard towers, move a base building, a repair pad or a silo, let two base buildings change places, and make a base wider (as wide as the other one, or by some metres)', says: 'only what was asked is gone, moved or wider. Everything else is as it was', words: /(?!)/ },
  flying: { short: 'add helicopters, with ramps to the roofs of the bases', says: 'helicopters: both teams can buy them, every base building gets the ramp to its roof as in the flying maps of the game, and an unseen lid keeps them over the map', words: /\b(?:fly(?:ing|able|s)?|helicopters?|helis?|choppers?|orcas?|apaches?|vtols?|aircraft|air ?(?:units?|version|variants?)|ramps? (?:to|on|for|up) (?:the |all |every )?(?:base )?(?:roofs?|buildings?))\b/i },
  calm: { short: 'switch off the weather and the map effects', says: 'no falling snow, rain or ash, no ion storm, rockets or strikes. Everything else is as it was', words: /\b(?:(?:switch|turn|shut|take)(?:es|ing|ed)? (?:off|out)|disable|remove|stop|kill|get rid of|no more|without)\s+(?:[a-z]+ ){0,4}?(?:weather|effects?|snow(?:ing|fall|storm)?|rain(?:ing|fall)?|ash|blizzard|fog|ion storm|bombardment|meteors?|(?:air |nuclear )?strikes?)\b|\b(?:weather|effects|snow(?:ing|fall)?|rain)\s+(?:switched |turned )?off\b/i },
  mended: { short: 'repair a map that stops while loading ("Object ID collision found")', says: 'parts that had the number of another object got a number of their own. Everything else is as it was', words: /\b(?:crash(?:es|ing)\b|crashed (?:when|while|on|at)\b|object id|id collisions?|(?:does ?n[o']?t|won'?t|will not|can ?not|can'?t|fails? to|stops? while|stuck (?:on|while)) load(?:ing)?\b)/i },
  faster: { short: 'make it run smoother without changing how it looks', says: 'the game no longer draws what stands behind walls and hills. Nothing looks different', words: /\b(?:faster|smooth(?:er|ly)?|fps|frame ?rates?|lags?|lagg(?:y|ing)|stutter(?:s|ing)?|perform(?:s|ance)|speed (?:it |this |the map )?up)\b/i } };
// a change of a finished map: the file, a map of ours, one that was dropped into the window (@name), or a map of the game
export async function change(what, { name, out, folders = [], say = () => {}, kinds = ['flying'], steps, items, picture, words, trial } = {}) {
  const { findMap } = await import('./read-map.mjs'), { fly, NEEDS } = await import('../renegade-builder/fly-map.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), t = String(what ?? '').trim(); let from;
  try { if (t[0] === '@') { const d = path.join(out, '../opened', t.slice(1).replace(/[^\w.-]/g, '')), f = fs.existsSync(d) && fs.readdirSync(d).find((x) => /\.mix$/i.test(x)); if (!f) throw new Error('no opened map called ' + t.slice(1)); from = path.join(d, f); } else from = findMap(t, folders); } catch (e) { return { ok: false, why: e.message }; }
  if (kinds.includes('list')) return listed(from);
  if (trial) return added(from, { out, say, items, picture, words, trial });
  const id = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 17); if (!id) return { ok: false, why: 'give it a new name: name=<one word>' };
  const file = 'C&C_' + id[0].toUpperCase() + id.slice(1), dir = path.join(out, id); if (fs.existsSync(dir)) return { ok: false, why: id + ' is there already: take another name' }; if (fs.existsSync(path.join(MIXES, file + '__Data'))) return { ok: false, why: file + ' is a map of the game: take another name' };
  if (steps?.length) return stepped(from, { id, file, dir, say, steps });
  if (kinds.includes('added')) return added(from, { id, file, dir, out, say, items, picture, words });
  if (kinds.includes('mended')) return mended(from, { id, file, dir, say, more: kinds.filter((k) => k !== 'mended') });
  if (kinds.includes('calm')) return quiet(from, { id, file, dir, say, more: kinds.filter((k) => k !== 'calm') });
  if (!kinds.includes('flying')) return faster(from, { id, file, dir, say });
  const lost = NEEDS.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') + ': run setup first' };
  say('Reading ' + path.basename(from)); const before = await ownNumbered(readMix(from).entries); let made; try { made = fly(before, file); } catch (e) { return { ok: false, why: path.basename(from) + ': ' + e.message }; }
  say('Checking the new map'); const failed = await flyChecks(before, made.files, made.log); if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  // helicopters see more than soldiers: what is hidden from where is worked out anew, up into the air
  const F = await import('../renegade-builder/faster-map.mjs'); if (kinds.includes('faster') || F.ours(before)) { say('Working out what can be seen from the air'); made.files = (await F.fasterMap(made.files, { flies: true })).entries; }
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, fitBoxes(made.files).files);
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, changed: CHANGES.flying.says, ramps: made.log.ramps, noRamp: made.log.noRamp, lid: made.log.lid + ' m', checks: '9 passed', next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
// 30 Dec, a player: "adding a Tiberium Silo between the GDI Power Plant & Refinery". The owner: "bases get the same rep pad / silo"
const big = (s) => s[0].toUpperCase() + s.slice(1), list2 = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] ?? '');
// the words for what was put where. Far from what was asked for: that is said too
export function addedSaid(places, SAID) {
  const kinds = [...new Set(places.map((p) => p.item))]; return kinds.map((q) => { const l = places.filter((p) => p.item === q), name = l[0].name, one = (t) => l.filter((p) => p.team === t).map((p) => { const near = Object.entries(p.from).sort((a, b) => a[1] - b[1]).slice(0, 2), want = q.wish?.between ?? (q.wish?.near ? [q.wish.near] : q.kind === 'silo' && !q.wish?.at ? ['refinery'] : []), far = want.some((r) => p.from[r] > 25); return near.map(([r, d]) => Math.round(d) + ' m from ' + SAID[t][r]).join(' and ') + (far ? ' (there is no free, flat place closer to ' + list2(want.filter((r) => p.from[r] > 25).map((r) => SAID[t][r])) + ')' : ''); }).join('; '); const n = l.length / 2; return big(q.kind === 'tower' ? (n > 1 ? n + ' guard towers for GDI and ' + n + ' turrets for Nod' : 'a guard tower for GDI and a turret for Nod') : (n > 1 ? n + ' ' + name + 's' : (/^[aeiou]/i.test(name) ? 'an ' : 'a ') + name) + ' in each base') + '. GDI: ' + one('GDI') + '. Nod: ' + one('Nod') + '.'; }).join(' ');
}
// our own pictures of the map, for a marked one to be laid over: from above first, that is what most people mark
async function ownPictures(from, out, most) { const dir = path.join(out, '../from-above', path.basename(from, '.mix') + '-' + fs.statSync(from).size + '-' + most), list = path.join(dir, 'album.json'); if (!fs.existsSync(path.join(dir, 'done'))) { await (await import('./album.mjs')).album(from, { most, to: dir }); fs.writeFileSync(path.join(dir, 'done'), ''); } return JSON.parse(fs.readFileSync(list, 'utf8')).map((p) => ({ ...p, file: path.join(dir, p.file) })); }
// what the marks on a picture say, put to the things that were asked for
export async function fromPicture(picture, { items = [], map, say = () => {}, own, read } = {}) {
  if (!items.length) return { why: 'I can find the mark, but not what should stand there. Say it too, for example: a repair pad where I marked it' };
  const { distances } = await import('../renegade-builder/base-spots.mjs'); read ??= (await import('./marked-picture.mjs')).readMarks; say('Looking for the mark on the picture'); let ours = await own(1), seen = read(picture, ours, map.solid); if (seen.strange) { say('It is not the map from above. Comparing it with pictures of the bases'); seen = read(picture, (await own(12)).slice(1), map.solid); }
  if (seen.strange) return items.every((q) => Object.keys(q.wish ?? {}).length) ? { items, how: 'the picture is not one of ours, so your words counted' } : { why: 'this picture is not one the map maker took of this map, so I cannot tell which spot is meant. Draw your mark on one of its own pictures, for example ' + ours[0].file + ', or click on the map in the window, or say it: between the power plant and the refinery' };
  if (seen.why) return { why: seen.why };
  const near = (t, p) => Math.min(...Object.values(distances(map, t, p))), base = (m) => (near('GDI', m.at) <= near('Nod', m.at) ? 'GDI' : 'Nod'), first = base(seen.marks[0]), same = seen.marks.filter((m) => base(m) === first);
  if (items.length > 1) return { why: 'a picture can place one thing at a time, and ' + items.length + ' were asked for' }; if (same.length > 1 && items[0].kind !== 'tower') return { why: 'there are ' + same.length + ' marks in one base. Mark one place on the picture' };
  say('The mark is at ' + same.map((m) => m.at.join(',')).join(' and ')); return { items: same.map((m) => ({ ...items[0], ...(items[0].kind === 'tower' && { count: same.length > 1 ? 1 : items[0].count }), wish: { at: m.at } })), how: 'laid over our own picture: ' + (seen.shows ?? 'the map') };
}
async function added(from, { id, file, dir, out, say, items = [], picture, trial }) {
  const A = await import('../renegade-builder/add-base.mjs'), { readBase, SAID } = await import('../renegade-builder/base-spots.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), lost = A.NEEDS.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') + ': run setup first' };
  if (!items.length && !picture) return { ok: false, why: 'what should be put in? ' + THINGS_SAID, yards: Object.keys(A.YARDS) }; say('Reading ' + path.basename(from)); let how, made; const before = await ownNumbered(readMix(from).entries);
  try {
    const map = readBase(before); if (picture) { const p = await fromPicture(picture, { items, say, map, own: (n) => ownPictures(from, out, n) }); if (p.why) return { ok: false, why: p.why }; ({ items, how } = p); }
    say('Looking for free, flat ground in both bases'); if (trial) { const l = A.plan(map, items); return { ok: true, tried: true, places: l.map((s) => ({ team: s.team, what: s.name, at: s.at, size: s.half.map((v) => v * 2), yaw: s.yaw })), says: addedSaid(l, SAID), ...(items.length === 1 && { where: placeWords(items[0].wish), kind: items[0].kind }), ...(how && { picture: how }) }; }
    made = A.addBase(before, file, items);
  } catch (e) { return { ok: false, why: e.message }; }
  say('Checking the new map'); const failed = A.addChecks(before, made.files, made.log, made.places); if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, fitBoxes(made.files).files);
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, kind: 'added', changed: CHANGES.added.says, added: addedSaid(made.places, SAID), ...(how && { picture: how }), places: made.log.places, next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
// 31 Dec, a player: "it cant even not remove a tree". The steps one after the other, each measured on the finished files
const many = (n, w) => n + ' ' + (n === 1 ? w : w === 'cactus' ? 'cacti' : /(?:s|x|sh|ch)$/.test(w) ? w + 'es' : /barbed wire|grass|rubble/.test(w) ? w : w + 's'), counted = (o) => list2(Object.entries(o).map(([k, n]) => many(n, k)));
const placeSaid = (w = {}) => (w.at ? ' at ' + w.at.join(',') : w.near ? ' near the ' + (w.team ? w.team + ' ' : '') + w.near : w.base === 'middle' ? ' in the middle of the map' : w.base ? ' in the ' + w.base + ' base' : '');
// "10 m north" for both bases: the other base gets it the other way round, if the bases lie opposite each other that way
function mirrored(map, by) { const mid = (t) => { const l = Object.values(map.bases[t].buildings).map((b) => b.mid); return [0, 1].map((k) => l.reduce((s, p) => s + p[k], 0) / l.length); }, a = mid('GDI'), b = mid('Nod'), k = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]) ? 0 : 1; return by.map((v, i) => (i === k ? -v : v)); }
async function stepped(from, { id, file, dir, say, steps }) {
  const C = await import('../renegade-builder/change-objects.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), F = await import('../renegade-builder/faster-map.mjs'), W = await import('../renegade-builder/push-wall.mjs'), B = await import('../renegade-builder/move-building.mjs'), { readBase, spots, SAID } = await import('../renegade-builder/base-spots.mjs');
  say('Reading ' + path.basename(from)); const before = await ownNumbered(readMix(from).entries), done = [], notDone = []; let now = before, big = false; if (!before.some((e) => /\.lsd$/i.test(e.name))) return { ok: false, why: path.basename(from) + ' has no level in it' };
  // without a team it is for both bases, so the map stays fair. A place on the map is in one base only
  const teamAt = (p) => { const m = readBase(now), far = (t) => Math.min(1e9, ...Object.values(m.bases[t].buildings).map((b) => Math.hypot(b.mid[0] - p[0], b.mid[1] - p[1]))); return far('GDI') < far('Nod') ? 'GDI' : 'Nod'; }, todo = steps.flatMap((s) => (!['swap', 'place'].includes(s.do) || s.team ? [s] : s.to ? [{ ...s, team: teamAt(s.to) }] : [{ ...s, team: 'GDI' }, { ...s, team: 'Nod', ...(s.by && { by: s.by, mirror: true }) }]));
  for (const s of todo) try {
    if (s.do === 'swap' || s.do === 'place') {
      const called = (r) => (B.EXTRA[r] ? 'the ' + s.team + ' ' + B.EXTRA[r][1] : SAID[s.team][r]); say(s.do === 'swap' ? 'Swapping ' + called(s.a) + ' and ' + called(s.b) : 'Moving ' + called(s.what));
      const by = s.by && (s.mirror ? mirrored(readBase(now), s.by) : s.by), r = s.do === 'swap' ? B.swapBuildings(now, file, s) : B.moveBuilding(now, file, { team: s.team, a: s.what, to: s.to, by, near: s.near }), bad = B.moveChecks(r.base, r.files, r); if (bad.length) throw Error(called(s.a ?? s.what) + ' cannot be moved cleanly on this map (' + bad.join('; ') + ')'); now = r.files; big = true;
      const m = r.moves[0], went = Math.hypot(m.T.to[0] - m.b.mid[0], m.T.to[1] - m.b.mid[1]); if (went < (s.near ? 6 : 1) && s.do === 'place') throw Error(called(s.what) + (s.near ? ' stands beside it already, and there is no free place that is closer' : ' stands there already')); done.push((s.do === 'swap' ? called(s.a) + ' and ' + called(s.b) + ' changed places' : called(s.what) + ' went ' + Math.round(went) + ' m, to ' + m.T.to.slice(0, 2).map((v) => Math.round(v)).join(',')).replace(/^t/, 'T') + (r.log.points ? '. The harvester has a new road' : '') + (r.log.away ? '. In the way, so taken out: ' + counted(r.log.away) : '') + (r.log.tubes ? '. The tubes from the silo to the refinery are gone' : '')); continue;
    }
    if (s.do === 'wall') {
      say('Pushing the wall of the ' + s.team + ' base out'); const r = W.pushWall(now, file, s), c = W.wallChecks(now, r.files, r); if (c.bad.length) throw Error('the wall of the ' + s.team + ' base cannot be moved cleanly on this map (' + c.bad.join('; ') + ')'); now = r.files;
      const n = c.rows.filter((q) => q.after > q.before + 1), most = Math.round(Math.max(...c.rows.map((q) => q.after - q.before))); done.push('The ' + s.team + ' base is ' + (s.like ? 'up to ' + most + ' m wider' : 'wider: its walls went out by ' + s.by + ' m on each side') + (r.log.pushed.back > 1 ? ' and ' + Math.round(r.log.pushed.back) + ' m deeper' : '') + (s.like ? ', now ' + Math.min(...n.map((q) => q.after)).toFixed(0) + ' to ' + Math.max(...n.map((q) => q.after)).toFixed(0) + ' m across there (the ' + s.like + ' base: ' + Math.min(...n.map((q) => q.other)).toFixed(0) + ' to ' + Math.max(...n.map((q) => q.other)).toFixed(0) + ' m). Where it was as wide already, it stayed' : '') + '. No building moved'); continue;
    }
    const all = C.things(now), names = [...new Set(all.map((t) => t.name))], own = s.tags.length ? [] : tagsIn(s.words, names).tags; let list = s.tags.length ? C.choose(all, s) : C.choose(all.filter((t) => own.includes(t.name)), { ...s, tags: Object.keys(C.tally(all)) });
    if (!s.tags.length && !own.length) throw Error('I do not know what "' + s.words + '" means here. In this map there are ' + (counted(C.tally(all)) || 'no loose objects')); const what = own.length ? list2(own) : list2(s.tags);
    if (!list.length) throw Error('there is no ' + (s.tags.length > 4 ? 'loose object' : what) + placeSaid(s.where) + (all.length ? '. In this map there are ' + counted(C.tally(all)) : ' in this map'));
    if (s.do === 'remove') {
      say('Taking out ' + counted(C.tally(list))); const r = C.removeThings(now, file, list), bad = C.changeChecks(now, r.files, r); if (bad.length) throw Error('a check failed: ' + bad.join('; ')); if (!r.gone.length) throw Error('nothing could be taken out: the ground has a hole under ' + many(r.log.kept.length, 'rock')); now = r.files; big ||= r.log.big;
      done.push('Taken out' + placeSaid(s.where) + ': ' + counted(r.log.removed) + (r.log.kept.length ? '. Left: ' + counted(C.tally(r.log.kept)) + ', because the ground has a hole under ' + (r.log.kept.length > 1 ? 'them' : 'it') : ''));
    } else {
      if (s.near) {
        // guns beside a building: each goes to a free, flat spot there, in its own base
        const sent = [], left = []; for (const team of ['GDI', 'Nod']) { const own = list.filter((t) => t.base === team); if (!own.length) continue; const map = readBase(now); if (!map.bases[team].buildings[s.near]) { left.push('there is no ' + s.near + ' in the ' + team + ' base'); continue; } const free = spots(map, team, 'tower', { near: s.near }, { most: own.length, apart: 9 }).spots; for (const [i, t] of own.entries()) { if (!free[i]) { left.push('there is no more room beside ' + SAID[team][s.near]); continue; } const r = C.moveThings(now, file, [t], [0, 1].map((k) => free[i].at[k] - t.at[k])), bad = C.changeChecks(now, r.files, r); if (bad.length) throw Error('a check failed: ' + bad.join('; ')); now = r.files; sent.push(t.tag + ' to ' + free[i].at.map((v) => Math.round(v)).join(',') + ' beside ' + SAID[team][s.near]); } }
        if (!sent.length) throw Error(left.join('; ') || 'there is no room there'); done.push('Moved: ' + sent.join('; ') + (left.length ? '. Some stayed: ' + [...new Set(left)].join('; ') : '')); continue;
      }
      if (s.to) list = list.slice(0, 1); say('Moving ' + counted(C.tally(list))); const by = s.to ? s.to.map((v, k) => v - list[0].at[k]) : s.by, r = C.moveThings(now, file, list, by), bad = C.changeChecks(now, r.files, r); if (bad.length) throw Error('a check failed: ' + bad.join('; ')); now = r.files; big ||= list.some((t) => Math.max(...t.size) > 4 && !['tree', 'bush', 'cactus', 'grass'].includes(t.tag));
      done.push('Moved: ' + counted(r.log.moved) + (r.log.places.length < 4 ? ' (' + r.log.places.map((p) => p.from.join(',') + ' to ' + p.to.join(',')).join('; ') + ')' : '') + (r.log.left.length ? '. Some stayed: ' + r.log.left.slice(0, 3).join('; ') : ''));
    }
  } catch (e) { notDone.push(e.message); }
  if (!done.length) return { ok: false, why: notDone.join('. ') };
  // what is hidden behind what has changed: our own maps get a new table, others lose the old one
  if (F.ours(before)) { say('Working out anew what can be seen from where'); const { flies } = await import('../renegade-builder/fly-map.mjs'), r = await F.fasterMap(now, { flies: flies(now.find((e) => /\.ldd$/i.test(e.name)).data) }); if (!r.report.done) return { ok: false, why: r.report.why }; now = r.entries; } else if (big) now = now.map((e) => (/\.lsd$/i.test(e.name) ? { ...e, data: W.noTable(Buffer.from(e.data)) } : e));
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, fitBoxes(now).files);
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, kind: 'changed', changed: CHANGES.changed.says, did: done.join('. ') + '.', ...(notDone.length && { notDone: notDone.join('. ') + '.' }), next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
// what is in a finished map: how many of each, and where
async function listed(from) { const C = await import('../renegade-builder/change-objects.mjs'), { readMix } = await import('../renegade-builder/mix-lib.mjs'), all = C.things(readMix(from).entries); return { ok: true, map: path.basename(from), there: C.tally(all), objects: all.map((t) => ({ what: t.tag, name: t.name, at: t.at.slice(0, 2), base: t.base ?? 'middle', ...(t.near[0]?.far < 25 && { near: t.near[0].team + ' ' + t.near[0].role }) })), next: 'take some out: remove="trees" where="Nod base" name=<new name>' }; }
const renamed = (entries, old, file, nameInside) => entries.map((e) => ({ name: e.name.toLowerCase().startsWith(old.toLowerCase() + '.') && !/\.w3d$/i.test(e.name) ? file + e.name.slice(old.length) : e.name, data: /\.ldd$/i.test(e.name) ? nameInside(e.data, file) : e.data }));
// 30 Dec: maps with silos or gates built before 1.11.2 stop the game while loading. Whatever is changed on such a map, its numbers are put right too
async function ownNumbered(entries) { const { doubles } = await import('../renegade-builder/own-numbers-check.mjs'); if (!entries.some((e) => /\.lsd$/i.test(e.name)) || !doubles(entries).length) return entries; const { fixNumbers } = await import('../renegade-builder/own-numbers-fix.mjs'); return fixNumbers(entries).entries; }
async function mended(from, { id, file, dir, say, more }) {
  const { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { doubles } = await import('../renegade-builder/own-numbers-check.mjs'), { fixNumbers } = await import('../renegade-builder/own-numbers-fix.mjs'), { nameInside } = await import('../renegade-builder/widen-base.mjs'); if (more.length) return { ok: false, why: 'any other change repairs the map too: ask for that change alone' };
  say('Reading ' + path.basename(from)); const before = readMix(from).entries, level = before.find((e) => /\.lsd$/i.test(e.name)); if (!level) return { ok: false, why: path.basename(from) + ' has no level in it' };
  if (!doubles(before).length) return { ok: false, why: 'every object in ' + path.basename(from) + ' has a number of its own: this is not why it stops' };
  say('Giving every part its own number'); let made; try { made = fixNumbers(before); } catch (e) { return { ok: false, why: path.basename(from) + ': ' + e.message }; }
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, renamed(made.entries, level.name.replace(/\.lsd$/i, ''), file, nameInside));
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, kind: 'mended', changed: CHANGES.mended.says, repaired: made.changed, next: 'use this file instead of the old one' };
}
// 29 Dec, the owner: "this snow kills it ... an option on the tool to disable them and redo it": the weather and the map effects off, in any finished map
async function quiet(from, { id, file, dir, say, more }) {
  const { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { calm } = await import('../renegade-builder/calm-map.mjs'), { nameInside } = await import('../renegade-builder/widen-base.mjs'); if (more.length) return { ok: false, why: 'one change at a time: switch the weather off first, then ask for the other change of the new map' };
  say('Reading ' + path.basename(from)); const before = await ownNumbered(readMix(from).entries), level = before.find((e) => /\.lsd$/i.test(e.name)); if (!level) return { ok: false, why: path.basename(from) + ' has no level in it' };
  say('Switching the weather and the effects off'); const { entries, report: r } = calm(before); if (r.bad.length) return { ok: false, why: 'a check failed: nothing was written', failed: r.bad }; if (!r.weather && !r.effects.length) return { ok: false, why: path.basename(from) + ' has no weather and no map effects that could be switched off' };
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, renamed(entries, level.name.replace(/\.lsd$/i, ''), file, nameInside));
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, kind: 'calm', changed: CHANGES.calm.says, switchedOff: [...(r.weather ? ['the weather (snow, rain, ash)'] : []), ...r.effects], next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
// 29 Dec, the owner: "no loss in game textures just increased performance": the same map, and the game is told what it need not draw
async function faster(from, { id, file, dir, say }) {
  const { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { fasterMap } = await import('../renegade-builder/faster-map.mjs'), { look } = await import('../renegade-builder/faster-check.mjs'), { flies } = await import('../renegade-builder/fly-map.mjs'), { nameInside } = await import('../renegade-builder/widen-base.mjs');
  say('Reading ' + path.basename(from)); const before = await ownNumbered(readMix(from).entries), level = before.find((e) => /\.lsd$/i.test(e.name)), old = level?.name.replace(/\.lsd$/i, ''); if (!level) return { ok: false, why: path.basename(from) + ' has no level in it' };
  say('Looking what can be seen from where'); const made = await fasterMap(before, { flies: flies(before.find((e) => /\.ldd$/i.test(e.name)).data) }); if (!made.report.done) return { ok: false, why: made.report.why };
  say('Checking the new map'); const seen = look(made.entries), { countLost, RULE: PIXEL } = await import('../renegade-builder/pixel-check.mjs'), q = countLost(made.entries); if (q.why || q.lost > q.of * PIXEL.lost) seen.bad.push(q.why ?? q.lost + ' points of the picture lost: ' + q.what.join(', ')); if (seen.bad.length) return { ok: false, why: 'a check failed: nothing was written', failed: seen.bad };
  const files = renamed(made.entries, old, file, nameInside), less = (a, b) => Math.round((1 - b / a) * 100) + '% less';
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, files);
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, kind: 'faster', changed: CHANGES.faster.says, toDraw: { fullestView: less(seen.before.worst.y, seen.after.worst.y), usualView: less(seen.before.usual.y, seen.after.usual.y) }, next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
// measured on the finished files, not on what the maker says it did
export async function flyChecks(before, after, log) {
  const { flies } = await import('../renegade-builder/fly-map.mjs'), { readStatics } = await import('../renegade-builder/lsd-statics-survey.mjs'), { contents } = await import('./editor-files.mjs'), bad = [], get = (l, re) => l.find((e) => re.test(e.name)).data, L = /\.lsd$/i, D = /\.ldd$/i, A = readStatics(get(before, L)), B = readStatics(get(after, L)), check = (ok, why) => { if (!ok) bad.push(why); };
  check(flies(get(after, L)) && flies(get(after, D)), 'the switch for helicopters is off'); check(B.length === A.length + log.parts, 'not every new part is in the level');
  check(A.every((s, i) => s.name === B[i].name && s.t.every((v, k) => v === B[i].t[k])), 'something of the old map moved');
  const model = new Set(after.filter((e) => /\.w3d$/i.test(e.name)).flatMap((e) => (e.name.toLowerCase() === 'pwfly.w3d' ? [...e.data.toString('latin1').matchAll(/([\w^]+)\0+PWFLY\0/g)].map((m) => 'PWFLY.' + m[1]) : []))); check(B.slice(A.length).every((s) => model.has(s.name)), 'a new part has no model');
  const same = before.filter((e) => !L.test(e.name) && !D.test(e.name)); check(same.every((e) => after.some((f) => f.data.equals(e.data))), 'a file of the old map changed or is gone');
  const names = after.map((e) => e.name.toLowerCase()); check(new Set(names).size === names.length, 'two files have one name'); check(log.lid >= 46 && log.ring.length > 3, 'the lid is missing');
  const a = contents({ entries: before }), b = contents({ entries: after }), n = (c) => [c.buildings.length, c.objects.length, c.zones.length, c.spawners.length, c.paths.length].join(); check(n(a) === n(b), 'buildings, guns, spawn points or ways are not the same as before');
  const inside = get(after, D).toString('latin1').match(/C&C_[\w.&+-]+\.lsd/i)?.[0]; check(after.some((e) => e.name.toLowerCase() === inside?.toLowerCase()), 'the level names a layout that is not in the file'); return bad;
}
export async function edit(what, { name, towers = 'yes', flying, faster: quick, repair, effects, weather, add, where, picture, try: trial, list, remove, move: shift, to, by, wall, like, do: wish, out, folders, say, tests = true } = {}) {
  if (list === 'yes') return change(what, { out, folders, kinds: ['list'] });
  if (remove || shift || wall || wish) {
    const spot = where ? (/^\(?-?\d/.test(where) ? ' at ' + where : /\b(?:in|near|at|by|beside)\b/i.test(where) ? ' ' + where : /\b(?:base|middle|gdi|nod)\b/i.test(where) ? ' in the ' + where : ' near the ' + where) : '', steps = [], teams = /both/i.test(wall ?? '') ? ['GDI', 'Nod'] : /nod/i.test(wall ?? '') ? ['Nod'] : /gdi/i.test(wall ?? '') ? ['GDI'] : []; let why;
    if (wall && (!teams.length || (!like && !(+by > 0)))) return { ok: false, why: 'say it like this: wall=Nod like=GDI, or wall=Nod by=12, or wall=both by=8' }; for (const t of teams) steps.push({ do: 'wall', team: t, ...(like ? { like: t === 'GDI' ? 'Nod' : 'GDI' } : { by: +by }) });
    for (const t of [remove && 'remove ' + (/^(?:a|an|one|the|all)\b/i.test(remove) ? '' : 'all ') + remove + spot, shift && 'move ' + shift + spot + (to ? ' to ' + to : by ? ' ' + by : ''), wish].filter(Boolean)) { const r = stepsIn(t); steps.push(...r.steps); why ??= r.why; if (r.left.length && !r.steps.length) why ??= 'I do not understand "' + r.left.join('; ') + '"'; }
    if (!steps.length) return { ok: false, why: why ?? 'what should change?' }; const r = await change(what, { name: name ?? changedName(String(what).replace(/^@/, '').split(/[\\/]/).at(-1), steps, (n) => fs.existsSync(path.join(out, n))), out, folders, say, steps }); if (r.ok && why) r.notDone = (r.notDone ? r.notDone + ' ' : '') + why + '.'; return r;
  }
  if (add || picture) {
    const { items, why } = itemsIn(String(add ?? ''), { asked: true }), w = placeIn(where); if (add && !items.length) return { ok: false, why: why ?? 'I do not know "' + add + '". What can be added: ' + THINGS_SAID }; if (!w) return { ok: false, why: 'I do not know the place "' + where + '". Say it like this: between power plant and refinery, beside the barracks, or x,y in metres' };
    const all = where ? items.map((q) => ({ ...q, wish: w })) : items; return change(what, { name: name ?? newName(String(what).replace(/^@/, '').split(/[\\/]/).at(-1), items, (n) => fs.existsSync(path.join(out, n))), out, folders, say, kinds: ['added'], items: all, picture: where ? undefined : picture, words: add, trial: trial === 'yes' });
  }
  const kinds = [flying === 'yes' && 'flying', quick === 'yes' && 'faster', repair === 'yes' && 'mended', (effects === 'no' || weather === 'no') && 'calm'].filter(Boolean); if (kinds.length) return change(what, { name, out, folders, say, kinds });
  const key = String(what ?? '').toLowerCase().trim(); if (!EDITS[key]) return { ok: false, why: 'there is no ready change for "' + what + '"', ready: Object.fromEntries(Object.entries(EDITS).map(([k, e]) => [k, e.says])), anyMap: 'list=yes: what is in it. remove="trees" where="Nod base", move="tree" where=32,121 to=40,125, wall=Nod like=GDI (or by=12): ' + CHANGES.changed.says + '. flying=yes works on any finished map: ' + CHANGES.flying.says + '. faster=yes: ' + CHANGES.faster.says + '. effects=no: ' + CHANGES.calm.says + '. repair=yes: ' + CHANGES.mended.says + '. add="silo" where="beside the refinery" (or "between power plant and refinery", x,y, or picture=<marked picture>): ' + CHANGES.added.says, otherwise: 'guides/EDIT-A-MAP.md says how to write one' };
  if (!['yes', 'no'].includes(towers)) return { ok: false, why: 'towers= is yes or no' };
  const id = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 17); if (!id) return { ok: false, why: 'give it a new name: name=<one word>' };
  const file = 'C&C_' + id[0].toUpperCase() + id.slice(1), dir = path.join(out, id); if (fs.existsSync(dir)) return { ok: false, why: id + ' is there already: take another name' };
  if (fs.existsSync(path.join(MIXES, file + '__Data'))) return { ok: false, why: file + ' is a map of the game: take another name' };
  const lost = EDITS[key].needs.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') };
  const { widen, unpacked } = await import('../renegade-builder/widen-base.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { look } = await import('../renegade-builder/map-look.mjs');
  const before = unpacked(path.join(MIXES, EDITS[key].needs[0])), made = widen(before, path.join(MIXES, EDITS[key].needs[1]), file, { towers: towers === 'yes' });
  let checks = 'not run', failed = []; if (tests) { let t; try { t = execFileSync(process.execPath, ['--test', '--test-reporter=tap', path.join(BUILDER, 'widen-base.test.mjs')], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } }); } catch (e) { t = String(e.stdout); } failed = [...t.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]); const n = +(t.match(/^# pass (\d+)/m)?.[1] ?? 0); checks = n + ' passed'; if (!n) failed.push('the checks did not run'); }
  if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, fitBoxes(made.files).files);   // where the window looks for a finished map
  const V = ['0,-262,58/0,-150,-3', '0,-150,170/0,-151,0', '0,262,58/0,150,-3', '0,160,175/0,161,0'], a = look(before, path.join(dir, 'before.png'), V), b = look(readMix(mix).entries, path.join(dir, 'after.png'), V);
  if (b.missing.length > a.missing.length || a.trees !== b.trees) return { ok: false, why: 'the new map does not look like the old one', missing: b.missing, trees: [a.trees, b.trees] };
  if (JSON.stringify(b.turrets) !== JSON.stringify(a.turrets)) return { ok: false, why: 'the turrets are not where the old map had them', turrets: [a.turrets, b.turrets] };
  return { ok: true, name: id, map: file, play: mix, checks, changed: made.log.level, towers: b.towers, turrets: b.turrets, sameAsBefore: { trees: b.trees, picturesMissing: b.missing.length }, pictures: [...a.pictures, ...b.pictures], next: 'look at before and after side by side. Nobody has played it yet' };
}
