import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inRock } from './in-rock.mjs';
import { addLandmark, presets } from './landmarks.mjs';
import { shape } from './base-shape.mjs';
import { BASE } from './vary-map.mjs';

test('the room in the research cave stands clear of the rock behind it', () => {
  const base = shape(JSON.parse(fs.readFileSync(new URL('designs/' + BASE + '.design.json', import.meta.url), 'utf8'))).design;
  assert.deepEqual(inRock(addLandmark(base, presets().find((p) => p.name === 'research-cave'))), []);
});
