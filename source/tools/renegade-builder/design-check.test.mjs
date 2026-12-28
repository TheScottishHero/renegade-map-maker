import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
test('built mb-frost geometry warnings are explicitly advisory, while the design gate succeeds', () => {
  const output = execFileSync(process.execPath, [join(dir, 'design-check.mjs'), join(dir, 'designs/mb-frost.design.json')], { encoding: 'utf8' });
  assert.match(output, /=> 0 errors,/);
  assert.doesNotMatch(output, /^ERROR/m, 'approved built design has no remaining hard errors');
  assert.match(output, /\[advisory:building-footprint-overlap\]/);
  assert.match(output, /\[advisory:airstrip-building-corridor\]/);
  assert.match(output, /\[advisory:dressing-clearance\]/);
  assert.match(output, /\[advisory:building-footprint-flatness\]/);
  const docs = readFileSync(join(dir, 'MAP-MAKER.md'), 'utf8');
  for (const rule of ['building-footprint-overlap', 'airstrip-building-corridor', 'dressing-clearance', 'building-footprint-flatness']) assert.ok(docs.includes(rule), `missing written rationale for ${rule}`);
});
