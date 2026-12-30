import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { strikesIn, wantsStorm } from './storm-words.mjs'; import { addStorm, RULE as PLACE } from './ion-storms.mjs'; import { film, fileOf, NAMES, pointsOf, RULE, stormFiles, stormSpawners } from '../renegade-builder/ion-storm.mjs'; import { judge } from '../renegade-builder/ion-storm-check.mjs'; import { inBase } from './teleporters.mjs'; import { expand } from './expand.mjs'; import { changeMap } from './ask-agent.mjs';
const design = JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/ancientguard.design.json', import.meta.url), 'utf8')) ;
test('an ion storm comes when somebody asks for one, and only then', () => {
  for (const w of ['a snow valley with an ion storm', 'ion cannon strikes around the map', 'a desert with a storm of ion cannons', 'ion cannon beams that fire off']) assert.ok(wantsStorm(w), w);
  for (const w of ['a snow valley, no ion storm', 'an ion rifle in the bunker', 'a snow storm', 'a valley']) assert.ok(!wantsStorm(w), w);
  assert.equal(strikesIn('an ion storm'), 20); assert.equal(strikesIn('an ion storm with 12 strikes'), 12); assert.equal(strikesIn('an ion storm with 99 strikes'), 40);
  assert.equal(expand('a green valley with an ion storm').ionStorm, 20); assert.equal(expand('a green valley').ionStorm, undefined);
});
const storm = addStorm(design), points = pointsOf(storm.design);
test('twenty places, the same on both sides, outside the bases and apart from each other', () => {
  assert.equal(storm.report.made, 20, storm.report.why); assert.equal(pointsOf(design).length, 0, 'the design it came from is as it was');
  for (const { at: [x, y] } of points) { assert.ok(!inBase(x, y, PLACE.base)); assert.ok(points.some((q) => q.at[0] === -x && q.at[1] === y)); assert.ok(points.filter((q) => Math.hypot(q.at[0] - x, q.at[1] - y) < PLACE.apart).length === 1); }
});
test('no strike where an object stands', () => {   // 30 Dec: one of twenty came down on the steel gantry of a switch yard
  const [x, y] = points[0].at, d = { ...design, extra_models: [...(design.extra_models ?? []), { from: 'M01', model: 'rl-switchyard', at: [x, y], yaw: 0, z: 0, solid: true, real: true }] };
  assert.ok(!pointsOf(addStorm(d).design).some((p) => Math.abs(p.at[0]) === Math.abs(x) && p.at[1] === y));
});
test('every first strike has a moment of its own', () => assert.equal(new Set(points.map((p) => p.wait)).size, 20));
test('silent beacon, then the beam gathers, then it strikes: and the blast is the last thing that counts', () => {
  const l = film({ wait: 30 }).split('\r\n').filter((t) => t && t[0] !== ';'), at = (n) => l.findIndex((t) => t.includes(n)), time = (n) => parseFloat(l[at(n)]);
  assert.ok(at(NAMES.beacon) < at(NAMES.gather) && at(NAMES.gather) < at(NAMES.strike) && at(NAMES.strike) < at(NAMES.blast) && at('Destroy_Object, 1') < at(NAMES.blast)); assert.ok(Math.abs(time(NAMES.blast) - time(NAMES.gather) - RULE.gather) < 0.01); assert.ok(!/beep|Play_Audio/i.test(l.join()));
});
const read = () => points.map((p, i) => ({ at: [...p.at, 0], delay: stormSpawners(storm.design)[i].respawn, scripts: stormSpawners(storm.design)[i].scripts, film: film(p).split('\r\n').filter((l) => l && l[0] !== ';').map((l) => { const [, time, what, rest] = /^(\S+)\s+(\w+),?\s*(.*)$/.exec(l); return { time: +time, what, say: rest.split(',').map((v) => v.trim().replace(/^"|"$/g, '')), long: l.length }; }) }));
const how = { asked: 20, waves: true, known: () => true, height: () => 0, inBase: () => false };
test('the check passes a good storm and finds what is wrong with a bad one', () => {
  const good = judge(read(), how); assert.deepEqual(good.bad, []); assert.ok(good.strikes > 30 && good.gap < 90);
  const fails = (change, over = {}) => { const p = read(); change(p); return judge(p, { ...how, ...over }).bad.join(); };
  assert.match(fails((p) => { p[3].film = undefined; }), /no film/); assert.match(fails((p) => p.pop()), /19 places/); assert.match(fails(() => {}, { height: () => 6 }), /covers it/); assert.match(fails(() => {}, { inBase: (x) => Math.abs(x) > 200 }), /into a base/); assert.match(fails(() => {}, { known: (n) => n !== NAMES.strike }), /has no Ion_Storm_Strike/);
  assert.match(fails((p) => { const f = p[0].film, d = f.findIndex((l) => l.what === 'Destroy_Object' && l.say[0] === '1'), [x] = f.splice(d, 1); x.time += 0.1; f.splice(f.findIndex((l) => l.what === 'Create_Explosion') + 1, 0, x); }), /before the rest/);
});
test('each place has its film in the map', () => assert.deepEqual(stormFiles(storm.design).map((f) => f.name), points.map((_, i) => fileOf(i))));
test('"put an ion storm in this map" makes a new map and tells what it does', async () => {
  let got; const r = await changeMap('Put an ion storm in Snowy', { id: 'snowy', title: 'Snowy' }, { change: () => assert.fail(), changes: {}, exists: () => false, storm: async (id, q) => { got = [id, q]; return { ok: true, map: 'C&C_Snowystorm', ionStorm: storm.report }; } });
  assert.ok(r.ok); assert.deepEqual(got, ['snowy', { strikes: 20 }]); assert.match(r.says, /20 random places outside the bases/);
});
