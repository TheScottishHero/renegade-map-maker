// blend-score.test.mjs: the scorer must measure freeform terrain (PW_FG and friends), print a real score and report its coverage.
// Added 2026-12-07 with the scorer fix. Uses the offline design mb-round-snow-offline-1-1, which must exist in designs/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const design = join(here, 'designs', 'mb-round-snow-offline-1-1.design.json');

test('blend-score measures the freeform terrain and prints a score and coverage', { skip: !existsSync(design) && 'design not present' , timeout: 240000 }, () => {
  const out = execFileSync(process.execPath, [join(here, 'blend-score.mjs'), 'mb-round-snow-offline-1-1'], { encoding: 'utf8', timeout: 220000 });
  // Measured output: a score out of 100 and a coverage line listing the snow texture. Before the fix this printed 100 with empty coverage.
  assert.match(out, /BLEND SCORE \d+\/100/, 'a measured design must print a numeric score');
  assert.doesNotMatch(out, /NOT MEASURED/);
  assert.match(out, /coverage: .*l02_snow \d+%/, 'coverage must list the snow texture');
});
