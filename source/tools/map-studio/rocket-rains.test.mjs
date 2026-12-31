// the rocket bombardment: asked for by the words people use, every rocket ends where its burst is, and the check notices when it does not
import test from 'node:test';
import assert from 'node:assert/strict';
import { expand } from './expand.mjs';
import { salvosIn, wantsRain } from './rocket-words.mjs';
import { NAMES, RULE, film, noseDown, rainFiles, rainSpawners, salvoFile } from '../renegade-builder/rocket-rain.mjs';
import { judge, readSalvo } from '../renegade-builder/rocket-rain-check.mjs';

const hits = Array.from({ length: RULE.rockets }, (_, k) => [10 * Math.cos(k * 0.3927), 10 * Math.sin(k * 0.3927)]), west = { at: [-80, 40], wait: 40, from: [0.866, 0.5], hits }, east = { at: [80, 40], wait: 62, from: [-0.866, 0.5], hits: hits.map(([x, y]) => [-x, y]) }, d = { rocket_rain: [west, east] };
const read = (p, i) => ({ at: [...p.at, 0], delay: 20, vary: 40, off: false, scripts: [['Test_Cinematic', 'x']], film: film(p, i).split('\r\n').filter((l) => l && l[0] !== ';').map((l) => { const [, time, what, rest] = /^(\S+)\s+(\w+),?\s*(.*)$/.exec(l); return { time: +time, what, say: rest.split(',').map((v) => v.trim().replace(/^"|"$/g, '')), long: l.length }; }) });
const world = { asked: 2, known: () => true, height: () => 0, inBase: () => false, model: (m) => readSalvo(salvoFile(d.rocket_rain[+m.slice(-2) - 1], +m.slice(-2) - 1).data) }, both = () => d.rocket_rain.map(read);
test('the words', () => {
  for (const w of ['a desert with an MRLS bombardment', 'a rocket barrage', 'a snow map with rocket rain', 'missile strikes on the roads', 'a city shelled, a barrage of rockets', 'falling rockets', 'rocket artillery barrage']) assert.ok(wantsRain(w), w); assert.equal(wantsRain('an artillery barrage'), false, 'shells, not rockets');
  for (const w of ['a rocket launch pad', 'a desert with an ion storm', 'no rocket barrage', 'lots of rockets lying about', 'a missile silo', 'rain and snow']) assert.ok(!wantsRain(w), w);
  assert.equal(salvosIn('a rocket barrage on 8 places'), 8); assert.equal(expand('a desert with a rocket bombardment').rocketRain, 24); assert.equal(expand('a desert with a rocket launch pad').rocketRain, undefined); assert.equal(expand('a desert', { gates: 'a desert with a rocket bombardment' }).rocketRain, 24);
});
test('every rocket flies nose first and is on the ground the moment it bursts', () => {
  const s = readSalvo(salvoFile(west, 0, (k) => k / 4).data), n = noseDown(west.from); assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-9); assert.equal(s.hung.length, RULE.rockets);
  for (let k = 0; k < RULE.rockets; k++) { const t = RULE.hit + RULE.gap * k, g = s.at('HIT' + (k + 1), 0), r = s.at('ROCKET' + (k + 1), t), b = s.at('ROCKET' + (k + 1), t - 1), v = r.map((q, i) => q - b[i]); assert.ok(Math.hypot(...r.map((q, i) => q - g[i])) < 0.1); assert.ok(Math.abs(Math.hypot(...v) - RULE.speed) < 0.1); assert.ok(v[2] < 0 && Math.abs(v[0] / v[1] - 0.866 / 0.5) < 0.01); }
  assert.ok(rainFiles(d, () => 0).every((f) => f.name.length <= 16)); assert.ok(rainSpawners(d).every((s) => s.respawn >= 10)); assert.equal(rainFiles({}, () => 0).length, 0);
});
test('a good one passes, and every fault is named', () => {
  assert.deepEqual(judge(both(), { ...world }).bad, []);
  const says = (p, w) => judge(p, { ...world, ...w }).bad.join(); assert.match(says(both(), { height: () => 3 }), /over the ground/); assert.match(says(both(), { inBase: () => true }), /into a base/); assert.match(says(both(), { known: (n) => n !== NAMES.blast }), /the game has no/); assert.match(says(both().slice(1), {}), /asked for/); assert.match(says(both(), { model: () => null }), /not in the map/);
  const late = both(); for (const l of late[0].film) if (l.what === 'Create_Explosion' || l.say[3]) l.time += 1; assert.match(says(late, {}), /away when it bursts/);
});
