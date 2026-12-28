import { KIT_ROOT } from './kit-root.mjs';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const OLD = fileURLToPath(new URL('../../../data/test-maps/', import.meta.url));   // old maps kept only for tests
// check-built-objects.test.mjs (7 Dec 2026): the built-map check uses mesh-bottom grounding. It must report a missing rock, must
// report a rock lifted 6 m as floating, and must pass the offline13 rocks (rock3/rock4 carry a bone offset; ignoring it hid a 1.5 m float).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { loadDesignFile } from './check-object-placement.mjs';
import { checkBuiltRocks } from './check-built-objects.mjs';

const d = loadDesignFile('mb-round-snow-single-1-1');
const rock = d.models.find((m) => /^dsp_rock[34]$/i.test(m.model));

test('a rock with no built object at its design spot is reported missing', () => {
  const p = checkBuiltRocks({ ...d, models: [rock] }, [], {});
  assert.equal(p[0].kind, 'missing');
});

test('a built rock lifted 6 m above its design height is reported floating', () => {
  const objs = [{ name: rock.model, model: rock.model.toUpperCase(), at: [rock.at[0], rock.at[1], (rock.z ?? 0) + 6], offset: 1 }];
  const p = checkBuiltRocks({ ...d, models: [rock] }, objs, {});
  assert.ok(p.some((x) => x.kind === 'floating'), JSON.stringify(p));
});

test('offline13 rocks: the dsp_rock3 and dsp_rock4 that hung 1.5 m in the air are now reported (bone offsets applied)', { timeout: 120000, skip: !existsSync(OLD) && 'needs the old test map in data/test-maps' }, () => {
  const mix = (OLD + 'mb-round-snow-single-1-1-offline13/C&C_Peniswar.mix');
  const objs = listStaticObjects(Buffer.from(readMix(mix).entries.find((e) => /.lsd$/i.test(e.name)).data));
  const old = loadDesignFile((OLD + 'mb-round-snow-single-1-1.design.json.bak-bones-20261207'));
  const p = checkBuiltRocks({ ...old, models: old.models.filter((x) => /^dsp_rock[34]$/i.test(x.model)) }, objs, {}).filter((x) => x.kind === 'floating');
  assert.ok(p.length >= 4, JSON.stringify(p.slice(0, 5)));
});

test('a rock on a raised floor is judged against its own floor, not the ground', () => {
  const up = { ...rock, z: 4.1, under: 4.09 };
  const built = (z) => [{ name: rock.model, model: rock.model.toUpperCase(), at: [rock.at[0], rock.at[1], z], offset: 1 }];
  assert.deepEqual(checkBuiltRocks({ ...d, models: [up] }, built(4.1), {}), []);
  assert.equal(checkBuiltRocks({ ...d, models: [up] }, built(9), {})[0].kind, 'floating');
});
