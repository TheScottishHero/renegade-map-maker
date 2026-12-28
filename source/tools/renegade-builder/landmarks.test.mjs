// landmarks.test.mjs: every saved landmark keeps the map rules, and is the shape it says it is.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { addLandmark, landmarkProblems, preset, presets as everyPlace, check, footprint, SITES } from './landmarks.mjs';
import { problems, vary, BASE } from './vary-map.mjs';
import { shape } from './base-shape.mjs';
import { checkPlacement } from './check-object-placement.mjs';
import { heightAt } from './terrain-field.mjs';
import { networkMeshes, caveFloor } from './network-map.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''));
// the places of the map studio are made for shaped maps and are checked on every finished map; here, the saved ones on the base map
const presets = () => everyPlace().filter((q) => q.byTask !== 'studio');
const shaped = shape(base).design;
const on = (name) => addLandmark(shaped, preset(name));

test('every saved landmark keeps the map rules: attackable, drivable, nothing floating or buried', () => {
  assert.ok(presets().length >= 15);
  for (const p of presets()) {
    const d = addLandmark(shaped, p);
    assert.deepEqual([...problems(d), ...landmarkProblems(d), ...checkPlacement(d).filter((q) => /float|sunk|uneven/.test(q.kind))], [], p.name);
    assert.ok(p.use.length > 5, p.name);
  }
});

test('a crater is a sunken floor inside a higher rim, open on two sides, on both halves of the map', () => {
  const d = on('impact-crater'), [x, y] = SITES.north;
  for (const side of [-1, 1]) {
    const h = (dx, dy) => heightAt(d, side * Math.abs(x + dx), y + dy);
    assert.ok(h(0, 0) < -2);
    assert.ok(h(0, 30) > 1 && h(0, -30) > 1, 'rim ' + [h(0, 30), h(0, -30)]);
    assert.ok(h(-30, 0) < 1 && h(30, 0) < 1, 'ways in ' + [h(-30, 0), h(30, 0)]);
  }
  assert.ok(networkMeshes(d).some((m) => /^PW_TIBGLOW/.test(m.name)));
});

test('the harvest crater moves the field into it and gives the harvester its way there', () => {
  const d = on('walled-harvest');
  assert.deepEqual(d.tiberium.slice(0, 2), [-135, -142]);
  assert.equal(d.harvester_via.GDI_Refinery.length, 2);
  assert.deepEqual(d.harvester_via.Nod_Refinery, d.harvester_via.GDI_Refinery.map(([a, b]) => [-a, b]));
  assert.ok(Math.abs(heightAt(d, -135, -142) - d.tiberium[2]) < 0.2);
});

test('a winding tunnel dips, turns, and its floor has no step anywhere along it', () => {
  const d = on('mountain-pass-tunnel'), halls = d.terrain.network.tunnels.caves.halls.filter((h) => h.z);
  assert.equal(halls.length, 5);
  for (let i = 0; i + 1 < halls.length; i++) {
    const a = halls[i], b = halls[i + 1];
    const x = Math.max(a.min[0], b.min[0]), y = (Math.max(a.min[1], b.min[1]) + Math.min(a.max[1], b.max[1])) / 2;
    assert.ok(Math.abs(caveFloor(a, x, y) - caveFloor(b, x, y)) < 0.01, 'step between part ' + i + ' and ' + (i + 1));
  }
  assert.equal(Math.min(...halls.flatMap((h) => h.z)), -3);
  assert.ok(new Set(halls.map((h) => (h.min[1] + h.max[1]) / 2)).size > 1, 'it turns');
  const floors = networkMeshes(d).filter((m) => /^PW_CF/.test(m.name)).flatMap((m) => m.verts.map((v) => v[2]));
  assert.ok(Math.min(...floors) < -2.9);
});

test('a road climbs and comes down, and one that is too steep is caught', () => {
  const d = on('high-causeway');
  const [cx, cy] = SITES['north middle'];
  assert.ok(heightAt(d, cx, cy) > 4.5 && Math.abs(heightAt(d, cx - 40, cy)) < 0.3);
  d.terrain.network.drives[0].z = [0, 40, 40, 0];
  assert.deepEqual(landmarkProblems(structuredClone(d)), ['road too steep to drive']);
});

test('numbers out of range, wrong sites and overlaps are refused', () => {
  assert.throws(() => check({ kind: 'tiberium crater', site: 'north', numbers: { radius: 90 } }), /radius must be/);
  assert.throws(() => check({ kind: 'harvest crater', site: 'north' }), /goes at/);
  assert.throws(() => check({ kind: 'volcano', site: 'north' }), /unknown kind/);
  assert.throws(() => addLandmark(on('impact-crater'), preset('rolling-track')), /overlap/);
  assert.equal(footprint(preset('tib-grove')).length, 4);
});

test('random maps carry two or three landmarks, or exactly the ones asked for', () => {
  const d = vary(base, 3).design;
  assert.ok(d.vary.landmarks.length >= 2 && d.vary.landmarks.length <= 3, d.vary.landmarks.join());
  assert.deepEqual(vary(base, 3, { landmarks: 'volcano-overlook,deep-cutting' }).design.vary.landmarks, ['volcano-overlook', 'deep-cutting']);
  assert.deepEqual(vary(base, 3, { landmarks: 'none' }).design.vary.landmarks, []);
});

test('two named landmarks wanting the same spot both get a place, and the command line lists them', async () => {
  const d = vary(base, 4, { theme: 'snow', time: 'day', landmarks: 'impact-crater,volcano-overlook,walled-harvest' }).design;
  assert.equal(d.landmarks.length, 3);
  assert.equal(new Set(d.landmarks.map((l) => l.site)).size, 3);
  const { spawnSync } = await import('node:child_process');
  const r = spawnSync(process.execPath, ['landmarks.mjs', 'list'], { cwd: new URL('.', import.meta.url), encoding: 'utf8' });
  assert.equal(r.status, 0);
  assert.match(r.stdout, /walled-harvest/);
});

test('crystals and Tiberium trees in a crater stand on level ground, whatever the numbers', () => {
  for (const radius of [28, 30, 36]) for (const juts of [2, 6]) {
    const d = addLandmark(shaped, { title: 'x', kind: 'tiberium crater', site: 'north', numbers: { radius, juts, rim: 8, trees: 3, crystals: 16 } });
    assert.equal(d.models.filter((q) => q.landmark && q.at[0] < 0 && /rock/.test(q.model)).length, juts);
    for (const m of d.models.filter((q) => q.landmark && q.at[0] < 0 && !/rock/.test(q.model))) {
      const reach = /tree/.test(m.model) ? 4.5 : 0.6;
      const h = [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => heightAt(d, m.at[0] + a * reach, m.at[1] + b * reach)));
      assert.ok(Math.max(...h) - Math.min(...h) < 0.3, radius + '/' + juts + ' ' + m.model + ' ' + m.at + ' ' + (Math.max(...h) - Math.min(...h)).toFixed(2));
    }
  }
});

test('a high road has a lip on both edges, a face too steep to climb, and drivable ends', () => {
  for (const [kind, x] of [['ridge road', -30], ['firing ledge', -45]]) for (const site of ['north of middle', 'south of middle']) {
    const d = addLandmark(shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design, { title: 't', kind, site, numbers: {} });
    const y = SITES[site][1], road = d.terrain.network.drives.at(-1), half = road.w / 2;
    for (const side of [1, -1]) {
      assert.ok(Math.abs(heightAt(d, x, y) - 6) < 0.05, kind + ' deck height');
      assert.ok(heightAt(d, x, y + side * (half + 1.8)) >= 6.9, kind + ' lip');
      assert.ok(heightAt(d, x, y + side * (half + 2.4 + 5)) < 1.5, kind + ' drop');
    }
    assert.ok(Math.abs(heightAt(d, -x, y) - 6) < 0.05, 'the other team gets the same');
    assert.deepEqual(landmarkProblems(d), []);
  }
});

test('a tunnel by the side of the map runs back into the side hill, not a block standing alone', async () => {
  const { heightAt } = await import('./terrain-field.mjs');
  for (const p of presets().filter((q) => ['open tunnel', 'mountain base', 'open cave', 'tiberium cavern'].includes(q.kind) && /^(north|south)( middle)?$/.test(q.site))) {
    const d = addLandmark(shaped, p), hall = d.terrain.network.tunnels.caves.halls.at(-1);
    const x = (hall.min[0] + hall.max[0]) / 2, side = Math.sign(hall.min[1]), behind = side > 0 ? hall.max[1] : hall.min[1];
    for (let y = Math.abs(behind) + 2; y <= 205; y += 3) assert.ok(heightAt(d, x, side * y) > 3.5, `${p.name}: open ground behind it at ${x}, ${side * y} (${heightAt(d, x, side * y).toFixed(1)} m)`);
  }
});
