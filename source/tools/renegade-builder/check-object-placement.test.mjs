// check-object-placement.test.mjs (7 Dec 2026): the placement checker must catch a rock lifted off the ground, and must report
// the airstrip touching the refinery as a pad gap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadDesignFile, checkPlacement } from './check-object-placement.mjs';

const base = loadDesignFile('mb-round-snow-single-1-1');

test('a rock lifted 6 m off the ground is reported as floating', () => {
  const d = structuredClone(base);
  const rock = d.models.find((m) => /^dsp_rock[1-4]$/.test(m.model));
  assert.ok(rock, 'design has a rock');
  rock.z = (rock.z ?? 0) + 6;
  const hits = checkPlacement(d).filter((p) => p.kind === 'floating' && p.what === rock.model);
  assert.ok(hits.length >= 1, 'the lifted rock must be reported as floating');
});

test('pads closer than 8 m are reported', () => {
  const d = structuredClone(base);
  const air = d.terrain.flat.find((f) => f.key === 'Nod_Airstrip');
  const ref = d.terrain.flat.find((f) => f.key === 'Nod_Refinery');
  const shift = ref.min[1] - air.max[1] + 2;          // put the airstrip 2 m from the refinery
  air.min[1] += shift; air.max[1] += shift;
  assert.ok(checkPlacement(d).some((p) => p.kind === 'pad-gap'), 'a 2 m pad gap must be reported');
});

test('the current design runs through the checker and returns a list', () => {
  const out = checkPlacement(base);
  assert.ok(Array.isArray(out));
});
