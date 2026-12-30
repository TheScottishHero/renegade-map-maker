// edit-map.mjs (28 Dec 2026): changes one of the game's own maps and leaves all the rest as it was. node map.mjs edit hourglass name=<new name> [towers=no]
//   node map.mjs edit <file.mix, a map in output/maps, @a map opened in the window, or a map of the game> flying=yes name=<new name>
//   node map.mjs edit <the same> faster=yes name=<new name>
//   node map.mjs edit <the same> effects=no name=<new name>
//   node map.mjs edit <the same> repair=yes name=<new name>
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), BUILDER = path.join(HERE, '../renegade-builder'), MIXES = path.join(HERE, '../game-data/mixes');
export const EDITS = { hourglass: { says: 'Hourglass with both bases wider and a working repair pad in each: GDI behind the Advanced Guard Tower, Nod behind the Obelisk. Every building keeps its distance to its wall', towers: 'A guard tower was added on each side of the Advanced Guard Tower', needs: ['C&C_Hourglass__Data', 'C&C_Glacier_Flying__Data'] } };
// what can be changed on any finished map
export const CHANGES = { flying: { short: 'add helicopters, with ramps to the roofs of the bases', says: 'helicopters: both teams can buy them, every base building gets the ramp to its roof as in the flying maps of the game, and an unseen lid keeps them over the map', words: /\b(?:fly(?:ing|able|s)?|helicopters?|helis?|choppers?|orcas?|apaches?|vtols?|aircraft|air ?(?:units?|version|variants?)|ramps? (?:to|on|for|up) (?:the |all |every )?(?:base )?(?:roofs?|buildings?))\b/i },
  calm: { short: 'switch off the weather and the map effects', says: 'no falling snow, rain or ash, no ion storm, rockets or strikes. Everything else is as it was', words: /\b(?:(?:switch|turn|shut|take)(?:es|ing|ed)? (?:off|out)|disable|remove|stop|kill|get rid of|no more|without)\s+(?:[a-z]+ ){0,4}?(?:weather|effects?|snow(?:ing|fall|storm)?|rain(?:ing|fall)?|ash|blizzard|fog|ion storm|bombardment|meteors?|(?:air |nuclear )?strikes?)\b|\b(?:weather|effects|snow(?:ing|fall)?|rain)\s+(?:switched |turned )?off\b/i },
  mended: { short: 'repair a map that stops while loading ("Object ID collision found")', says: 'parts that had the number of another object got a number of their own. Everything else is as it was', words: /\b(?:crash(?:es|ing)\b|crashed (?:when|while|on|at)\b|object id|id collisions?|(?:does ?n[o']?t|won'?t|will not|can ?not|can'?t|fails? to|stops? while|stuck (?:on|while)) load(?:ing)?\b)/i },
  faster: { short: 'make it run smoother without changing how it looks', says: 'the game no longer draws what stands behind walls and hills. Nothing looks different', words: /\b(?:faster|smooth(?:er|ly)?|fps|frame ?rates?|lags?|lagg(?:y|ing)|stutter(?:s|ing)?|perform(?:s|ance)|speed (?:it |this |the map )?up)\b/i } };
// a change of a finished map: the file, a map of ours, one that was dropped into the window (@name), or a map of the game
export async function change(what, { name, out, folders = [], say = () => {}, kinds = ['flying'] } = {}) {
  const { findMap } = await import('./read-map.mjs'), { fly, NEEDS } = await import('../renegade-builder/fly-map.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), t = String(what ?? '').trim(); let from;
  try { if (t[0] === '@') { const d = path.join(out, '../opened', t.slice(1).replace(/[^\w.-]/g, '')), f = fs.existsSync(d) && fs.readdirSync(d).find((x) => /\.mix$/i.test(x)); if (!f) throw new Error('no opened map called ' + t.slice(1)); from = path.join(d, f); } else from = findMap(t, folders); } catch (e) { return { ok: false, why: e.message }; }
  const id = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 17); if (!id) return { ok: false, why: 'give it a new name: name=<one word>' };
  const file = 'C&C_' + id[0].toUpperCase() + id.slice(1), dir = path.join(out, id); if (fs.existsSync(dir)) return { ok: false, why: id + ' is there already: take another name' }; if (fs.existsSync(path.join(MIXES, file + '__Data'))) return { ok: false, why: file + ' is a map of the game: take another name' };
  if (kinds.includes('mended')) return mended(from, { id, file, dir, say, more: kinds.filter((k) => k !== 'mended') });
  if (kinds.includes('calm')) return quiet(from, { id, file, dir, say, more: kinds.filter((k) => k !== 'calm') });
  if (!kinds.includes('flying')) return faster(from, { id, file, dir, say });
  const lost = NEEDS.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') + ': run setup first' };
  say('Reading ' + path.basename(from)); const before = await ownNumbered(readMix(from).entries); let made; try { made = fly(before, file); } catch (e) { return { ok: false, why: path.basename(from) + ': ' + e.message }; }
  say('Checking the new map'); const failed = await flyChecks(before, made.files, made.log); if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  // helicopters see more than soldiers: what is hidden from where is worked out anew, up into the air
  const F = await import('../renegade-builder/faster-map.mjs'); if (kinds.includes('faster') || F.ours(before)) { say('Working out what can be seen from the air'); made.files = (await F.fasterMap(made.files, { flies: true })).entries; }
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, made.files);
  return { ok: true, name: id, map: file, from: path.basename(from), play: mix, changed: CHANGES.flying.says, ramps: made.log.ramps, noRamp: made.log.noRamp, lid: made.log.lid + ' m', checks: '9 passed', next: 'node map.mjs album ' + id + ' shows it. Nobody has played it yet' };
}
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
export async function edit(what, { name, towers = 'yes', flying, faster: quick, repair, effects, weather, out, folders, say, tests = true } = {}) {
  const kinds = [flying === 'yes' && 'flying', quick === 'yes' && 'faster', repair === 'yes' && 'mended', (effects === 'no' || weather === 'no') && 'calm'].filter(Boolean); if (kinds.length) return change(what, { name, out, folders, say, kinds });
  const key = String(what ?? '').toLowerCase().trim(); if (!EDITS[key]) return { ok: false, why: 'there is no ready change for "' + what + '"', ready: Object.fromEntries(Object.entries(EDITS).map(([k, e]) => [k, e.says])), anyMap: 'flying=yes works on any finished map: ' + CHANGES.flying.says + '. faster=yes: ' + CHANGES.faster.says + '. effects=no: ' + CHANGES.calm.says + '. repair=yes: ' + CHANGES.mended.says, otherwise: 'guides/EDIT-A-MAP.md says how to write one' };
  if (!['yes', 'no'].includes(towers)) return { ok: false, why: 'towers= is yes or no' };
  const id = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 17); if (!id) return { ok: false, why: 'give it a new name: name=<one word>' };
  const file = 'C&C_' + id[0].toUpperCase() + id.slice(1), dir = path.join(out, id); if (fs.existsSync(dir)) return { ok: false, why: id + ' is there already: take another name' };
  if (fs.existsSync(path.join(MIXES, file + '__Data'))) return { ok: false, why: file + ' is a map of the game: take another name' };
  const lost = EDITS[key].needs.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') };
  const { widen, unpacked } = await import('../renegade-builder/widen-base.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { look } = await import('../renegade-builder/map-look.mjs');
  const before = unpacked(path.join(MIXES, EDITS[key].needs[0])), made = widen(before, path.join(MIXES, EDITS[key].needs[1]), file, { towers: towers === 'yes' });
  let checks = 'not run', failed = []; if (tests) { let t; try { t = execFileSync(process.execPath, ['--test', '--test-reporter=tap', path.join(BUILDER, 'widen-base.test.mjs')], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } }); } catch (e) { t = String(e.stdout); } failed = [...t.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]); const n = +(t.match(/^# pass (\d+)/m)?.[1] ?? 0); checks = n + ' passed'; if (!n) failed.push('the checks did not run'); }
  if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  const play = path.join(dir, 'with-base-spawns'); fs.mkdirSync(play, { recursive: true }); const mix = path.join(play, file + '.mix'); writeMix(mix, made.files);   // where the window looks for a finished map
  const V = ['0,-262,58/0,-150,-3', '0,-150,170/0,-151,0', '0,262,58/0,150,-3', '0,160,175/0,161,0'], a = look(before, path.join(dir, 'before.png'), V), b = look(readMix(mix).entries, path.join(dir, 'after.png'), V);
  if (b.missing.length > a.missing.length || a.trees !== b.trees) return { ok: false, why: 'the new map does not look like the old one', missing: b.missing, trees: [a.trees, b.trees] };
  if (JSON.stringify(b.turrets) !== JSON.stringify(a.turrets)) return { ok: false, why: 'the turrets are not where the old map had them', turrets: [a.turrets, b.turrets] };
  return { ok: true, name: id, map: file, play: mix, checks, changed: made.log.level, towers: b.towers, turrets: b.turrets, sameAsBefore: { trees: b.trees, picturesMissing: b.missing.length }, pictures: [...a.pictures, ...b.pictures], next: 'look at before and after side by side. Nobody has played it yet' };
}
