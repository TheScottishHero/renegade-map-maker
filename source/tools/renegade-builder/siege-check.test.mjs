// siege-check.test.mjs: a base that can be attacked passes; one shut away behind rock does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { siege } from './siege-check.mjs';
import { shape } from './base-shape.mjs';

const base = JSON.parse(fs.readFileSync(new URL('designs/mb-round-snow-single-1-1.design.json', import.meta.url), 'utf8').replace(/^﻿/, ''));

test('the shaped bases can still be attacked, both of them', () => assert.deepEqual(siege(shape(base).design).problems, []));

test('a Power Plant out of reach of every spot outside the base is refused', () => {
  const d = shape(base).design;
  d.pads.GDI_Power_Plant = [-470, 40];   // further than anything can shoot
  assert.ok(siege(d).problems.some((p) => /nowhere to shoot/.test(p)), siege(d).problems.join());
});

test('a defence that sees everything round the plant leaves no way in', () => {
  const d = shape(base).design;
  d.terrain.flat = [];
  d.terrain.network = { floor: -9, tunnels: { kinds: {}, halls: [], ramps: [], caves: { h: 6, halls: [], mouths: [] } }, ridges: [], rocks: [], lookouts: [], tracks: [], clear: [] };
  d.pads.GDI_Advanced_Guard_Tower = [d.pads.GDI_Power_Plant[0] + 20, d.pads.GDI_Power_Plant[1]];
  assert.equal(siege(d).GDI.sneakIn, false);
});
