// edit-map.mjs (28 Dec 2026): changes one of the game's own maps and leaves all the rest as it was. node map.mjs edit hourglass name=<new name> [towers=no]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), BUILDER = path.join(HERE, '../renegade-builder'), MIXES = path.join(HERE, '../game-data/mixes');
export const EDITS = { hourglass: { says: 'Hourglass with both bases wider and a working repair pad in each: GDI behind the Advanced Guard Tower, Nod behind the Obelisk. Every building keeps its distance to its wall', towers: 'A guard tower was added on each side of the Advanced Guard Tower', needs: ['C&C_Hourglass__Data', 'C&C_Glacier_Flying__Data'] } };
export async function edit(what, { name, towers = 'yes', out, tests = true } = {}) {
  const key = String(what ?? '').toLowerCase().trim(); if (!EDITS[key]) return { ok: false, why: 'there is no ready change for "' + what + '"', ready: Object.fromEntries(Object.entries(EDITS).map(([k, e]) => [k, e.says])), otherwise: 'guides/EDIT-A-MAP.md says how to write one' };
  if (!['yes', 'no'].includes(towers)) return { ok: false, why: 'towers= is yes or no' };
  const id = String(name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 17); if (!id) return { ok: false, why: 'give it a new name: name=<one word>' };
  const file = 'C&C_' + id[0].toUpperCase() + id.slice(1), dir = path.join(out, id); if (fs.existsSync(dir)) return { ok: false, why: id + ' is there already: take another name' };
  if (fs.existsSync(path.join(MIXES, file + '__Data'))) return { ok: false, why: file + ' is a map of the game: take another name' };
  const lost = EDITS[key].needs.filter((n) => !fs.existsSync(path.join(MIXES, n))); if (lost.length) return { ok: false, why: 'the game data has no ' + lost.join(', ') };
  const { widen, unpacked } = await import('../renegade-builder/widen-base.mjs'), { writeMix, readMix } = await import('../renegade-builder/mix-lib.mjs'), { look } = await import('../renegade-builder/map-look.mjs');
  const before = unpacked(path.join(MIXES, EDITS[key].needs[0])), made = widen(before, path.join(MIXES, EDITS[key].needs[1]), file, { towers: towers === 'yes' });
  let checks = 'not run', failed = []; if (tests) { let t; try { t = execFileSync(process.execPath, ['--test', '--test-reporter=tap', path.join(BUILDER, 'widen-base.test.mjs')], { encoding: 'utf8', env: { ...process.env, NODE_TEST_CONTEXT: undefined } }); } catch (e) { t = String(e.stdout); } failed = [...t.matchAll(/^not ok \d+ - (.*)$/gm)].map((m) => m[1]); const n = +(t.match(/^# pass (\d+)/m)?.[1] ?? 0); checks = n + ' passed'; if (!n) failed.push('the checks did not run'); }
  if (failed.length) return { ok: false, why: 'a check failed: nothing was written', failed };
  fs.mkdirSync(dir, { recursive: true }); const mix = path.join(dir, file + '.mix'); writeMix(mix, made.files);
  const V = ['0,-262,58/0,-150,-3', '0,-150,170/0,-151,0', '0,262,58/0,150,-3', '0,160,175/0,161,0'], a = look(before, path.join(dir, 'before.png'), V), b = look(readMix(mix).entries, path.join(dir, 'after.png'), V);
  if (b.missing.length > a.missing.length || a.trees !== b.trees) return { ok: false, why: 'the new map does not look like the old one', missing: b.missing, trees: [a.trees, b.trees] };
  if (JSON.stringify(b.turrets) !== JSON.stringify(a.turrets)) return { ok: false, why: 'the turrets are not where the old map had them', turrets: [a.turrets, b.turrets] };
  return { ok: true, name: id, map: file, play: mix, checks, changed: made.log.level, towers: b.towers, turrets: b.turrets, sameAsBefore: { trees: b.trees, picturesMissing: b.missing.length }, pictures: [...a.pictures, ...b.pictures], next: 'look at before and after side by side. Nobody has played it yet' };
}
