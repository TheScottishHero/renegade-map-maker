import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cityDesign, planCity } from './city-map.mjs';
import { streets } from './city-street.mjs';
import { lookOf } from './themes.mjs';
import { cityOccluders, siege } from './siege-check.mjs';
import { heightAt } from './terrain-field.mjs';
import { limitStreetLamps } from './object-rules.mjs';
import { cityMissionCheck } from './audit-level-statics.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/mb-round-snow-single-1-1.design.json', import.meta.url), 'utf8'));
const plan = {
  action: 'city', title: 'Fixture',
  avenues: [34, 78, 122, 166], lampsApart: 28,
  north: [{ kind: 'office', width: 14, height: 14 }, { kind: 'tower', width: 16, height: 32, gap: 6 }],
  south: [{ kind: 'office', width: 16, height: 19 }, { kind: 'tower', width: 16, height: 28, gap: 6 }],
};

test('a city covers both flanks and preserves the base and underpass', () => {
  const city = cityDesign(base, 'test-city', plan);
  assert.deepEqual(city.extent, { x: 420, y: 220 });
  assert.deepEqual(city.pads, base.pads);
  assert.deepEqual(new Set(city.terrain.network.streets.filter((s) => s.walkIn === 0).map((s) => s.c[1])),
    new Set([-166, -122, -78, -34, 34, 78, 122, 166]));
  assert.equal(lookOf(city).ground, 'ref_cemnt.tga');
  assert.deepEqual(city.terrain.network.tunnels.halls[0].min, [-170, -6]);
  for (const model of [...city.models, ...city.extra_models]) {
    assert.ok([...city.models, ...city.extra_models].some((other) => other.model === model.model &&
      other.at[0] === -model.at[0] && other.at[1] === model.at[1]));
  }
});

test('a cross street is rotated with matching road UVs', () => {
  const points = [];
  streets([{ c: [-84, 60], cross: true, length: 40, blocks: [], lamps: [], huts: [] }], {
    add(group, passes, triangle) {
      if (group === 'SR') points.push(...triangle.map((point) => [point, passes[0].uv(point)]));
    },
  });
  assert.ok(points.some(([[x, y], [u]]) => x === -91 && y === 40 && u === 1));
  assert.ok(points.some(([[x, y], [u]]) => x === 91 && y === 40 && u === 1));
  assert.ok(points.every(([, [u]]) => u >= 0 && u <= 1));
});

test('siege checks see mirrored city walls at their real height', () => {
  const [east, west] = cityOccluders([{ c: [-42, 34], blocks: [[-12, 4, 1, 28]] }]);
  assert.deepEqual([west.min, west.max, west.height], [[-54, 45], [-38, 56], 28]);
  assert.deepEqual([east.min, east.max, east.height], [[38, 45], [54, 56], 28]);
});

test('the base forecourts provide firing lanes on both teams', () => {
  const city = cityDesign(base, 'test-city', plan);
  const forecourt = city.terrain.network.streets.find((s) => s.c[0] === -208 && s.c[1] === -34);
  assert.deepEqual(forecourt.blocks, []);
  const rampSide = city.terrain.network.streets.find((s) => s.c[0] === -208 && s.c[1] === 34);
  assert.ok(!forecourt.lamps.includes(0) && !rampSide.lamps.includes(0));
  assert.ok(city.terrain.network.streets.find((s) => s.c[0] === -126 && s.c[1] === 34).lamps.includes(0));
  assert.deepEqual(siege(city).problems, []);
});

test('avenues have pavement and asphalt through the joints, and a midfield crossing', () => {
  const city = cityDesign(base, 'test-city', plan);
  const roads = city.terrain.network.streets;
  const joint = roads.find((s) => s.c[0] === -84 && s.c[1] === 34);
  assert.equal(joint.length, 24);
  assert.deepEqual(joint.blocks, []);
  assert.ok(roads.some((s) => s.cross && s.once && s.c[0] === 0 && s.c[1] === 0));
});

test('outer streets stay at grade and office furniture is seated below the roof', () => {
  const city = cityDesign(base, 'test-city', { ...plan, avenues: [38, 82, 126, 174] });
  const desks = city.models.filter((m) => m.model === 'dsp_desk');
  assert.ok(desks.length);
  for (const desk of desks) {
    assert.equal(desk.under, 0);
    assert.equal(desk.z, 0);
    assert.equal(heightAt(city, ...desk.at), 0);
  }
  for (const lamp of city.extra_models) assert.equal(heightAt(city, ...lamp.at), 0);
});

test('the packer keeps city lamps and the static audit matches donor-relative transforms', () => {
  const city = cityDesign(base, 'test-city', plan);
  assert.equal(limitStreetLamps(structuredClone(city)).extra_models.length, city.extra_models.length);
  const object = { name: 'STREETLAMP.LAMP_02', at: [37.31, 25.05, 3.82] };
  const expected = { name: object.name, transform: [0,-1,0,37.311,1,0,0,25.05,0,0,1,3.82] };
  const result = cityMissionCheck([object], [expected, { ...expected, name: 'streetlamp.other' }]);
  assert.ok(result.matched.has(object));
  assert.equal(result.missing.length, 1);
});

test('the planner repairs avenue spacing through the model', async () => {
  let attempts = 0;
  const result = await planCity('fixture', async (messages) => {
    if (attempts++ === 0) return { ...plan, avenues: [34, 48, 122, 166] };
    assert.match(messages.at(-1).content, /44 m apart/);
    return plan;
  }, (value) => cityDesign(base, 'test-city', value));
  assert.equal(attempts, 2);
  assert.equal(result.city.name, 'test-city');
});
