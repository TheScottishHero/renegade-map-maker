import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeAlpha } from './dds-to-png.mjs';
import { library, measure } from './build-mode.mjs';

test('the wire picture has a clear middle and a solid ring', () => {
  const a = decodeAlpha(fs.readFileSync(new URL('../game-data/Archive/always/razorw.dds', import.meta.url)));
  assert.ok(a[128 * 256 + 128] < 40, 'middle is see-through');
  assert.ok(a.filter((v) => v > 200).length > 1000, 'the ring is solid');
});

test('the builder has the five barbed wire pieces, each standing about head high or less', () => {
  const items = library();
  for (const n of ['barbwire-block', 'barbwire-run', 'barbwire-coils', 'barbwire-fence', 'barbwire-xposts']) {
    assert.ok(items.has(n), n);
    const b = measure(items.get(n));
    assert.ok(b[1] - b[0] < 24 && b[3] - b[2] < 24, n + ' is a placeable size');
  }
});
