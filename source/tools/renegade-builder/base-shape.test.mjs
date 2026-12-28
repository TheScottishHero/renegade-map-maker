// base-shape.test.mjs: both bases get the same ways in and the same defences, nothing is dug under the map, and nothing is placed badly.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { shape, MOUTHS } from './base-shape.mjs';
import { heightAt } from './terrain-field.mjs';
import { footing } from './mission-footing.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/mb-round-snow-single-1-1.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''));
const { design: d, skipped } = shape(base);
const N = d.terrain.network, CH = N.tunnels.caves.h;

test('tunnels go into the side of hills: nothing is dug below the ground', () => {
  assert.deepEqual(N.tunnels.ramps, []);
  assert.deepEqual(N.tunnels.halls, []);
  assert.ok(N.tunnels.caves.halls.length >= 3);
});

test('every tunnel mouth is level, and there is hill over every tunnel', () => {
  for (const side of [-1, 1]) {
    for (const m of N.tunnels.caves.mouths) {
      const x = side * Math.abs((m.min[0] + m.max[0]) / 2), y = (m.min[1] + m.max[1]) / 2;
      assert.ok(Math.abs(heightAt(d, x, y)) < 0.4, 'mouth ' + [x, y] + ' at ' + heightAt(d, x, y));
    }
    for (const c of N.tunnels.caves.halls) {
      const x = side * Math.abs((c.min[0] + c.max[0]) / 2), y = (c.min[1] + c.max[1]) / 2;
      assert.ok(heightAt(d, x, y) > CH, 'thin roof at ' + [x, y] + ' ' + heightAt(d, x, y));
    }
  }
});

test('GDI and Nod get the same ways in and the same defences', () => {
  const at = (side, rule) => d.extra_models.filter((m) => rule.test(m.model) && Math.sign(m.at[0]) === side).map((m) => Math.abs(m.at[0]) + ',' + m.at[1]).sort();
  assert.deepEqual(at(-1, /tower/), at(1, /tower/));
  assert.equal(at(-1, /tower/).length, 2);
  assert.deepEqual(at(-1, /^wall-/), at(1, /^wall-/));
  for (let x = 190; x < 230; x += 4) for (let y = -120; y <= 100; y += 4) assert.ok(Math.abs(heightAt(d, -x, y) - heightAt(d, x, y)) < 0.01);
});

test('the front of the base is closed except at the road gate and the tunnel', () => {
  const closed = (y) => [-214, -208, -202, -196, -190].some((x) => heightAt(d, x, y) > 4) || d.extra_models.some((m) => /wall|tower/.test(m.model) && m.at[0] < 0 && Math.abs(m.at[0] + 206) < 6 && Math.abs(m.at[1] - y) < 7);
  const open = [];
  for (let y = -100; y <= 80; y += 4) if (!closed(y)) open.push(y);
  assert.ok(open.every((y) => (y >= -96 && y <= -70) || (y >= 22 && y <= 38)), 'open at ' + open);
});

test('towers, turrets and mouths are on flat ground, near enough for the base defence', () => {
  for (const m of d.extra_models.filter((q) => /tower/.test(q.model))) assert.ok(Math.abs(heightAt(d, ...m.at)) < 0.5, 'tower ' + m.at);
  for (const t of d.turrets) assert.ok(Math.abs(heightAt(d, t[0], t[1])) < 0.6, 'turret ' + t + ' at ' + heightAt(d, t[0], t[1]));
  for (const [x, y] of MOUTHS) assert.ok(Math.hypot(x - d.pads.GDI_Advanced_Guard_Tower[0], y - d.pads.GDI_Advanced_Guard_Tower[1]) < 150, 'mouth out of range ' + [x, y]);
});

test('both pockets are filled, with tents by the barracks, on flat ground and clear of buildings', () => {
  assert.deepEqual(skipped, []);
  for (const side of [-1, 1]) assert.ok(d.extra_models.filter((m) => m.model === 'cut-2eb44e5b' && Math.sign(m.at[0]) === side).length >= 2);
  const pads = d.terrain.flat.filter((f) => !/tib|spawn/.test(f.key));
  for (const m of d.models.filter((q) => q.pocket)) {
    assert.ok(Math.abs(heightAt(d, ...m.at)) < 0.4, m.model + ' on a slope ' + m.at);
    assert.ok(!pads.some((f) => m.at[0] > f.min[0] && m.at[0] < f.max[0] && m.at[1] > f.min[1] && m.at[1] < f.max[1]), m.model + ' inside a building pad ' + m.at);
  }
});

test('nothing loose is left inside a pocket, towers stand on flat ground all over, and both teams\' tower doors face into base', () => {
  for (const m of d.models.filter((q) => q.pocket)) assert.ok(!d.models.some((o) => !o.pocket && /rock|pine/i.test(o.model) && Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]) < 3), 'rock or tree in ' + m.model + ' ' + m.at);
  assert.deepEqual(footing(d), []);
  for (const m of d.extra_models.filter((q) => /tower/.test(q.model))) assert.equal(m.yaw, m.at[0] < 0 ? 0 : 2);
});

test('nothing is put where Nod\'s airstrip building reaches past its pad (to y -37)', () => {
  assert.deepEqual(d.models.filter((q) => q.pocket && Math.abs(q.at[0]) > 334 && q.at[1] < -36), []);
});
