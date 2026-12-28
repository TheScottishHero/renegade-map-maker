// 28 Dec (the owner, in the game: "the waterfall is flowing the wrong way"). With a scroll below 0 a picture moves to where V grows: V must grow downhill.
import test from 'node:test'; import assert from 'node:assert/strict';
import { waterfalls } from './waterfall.mjs'; import { curtains, water } from './valley.mjs'; import { loadDesignFile } from './check-object-placement.mjs'; import { layout } from './network-map.mjs';
const collect = (run) => { const T = []; run((group, passes, tri, want) => T.push({ group, passes, tri, want })); return T; };
const span = (t, k) => Math.max(...t.tri.map((p) => p[k])) - Math.min(...t.tri.map((p) => p[k]));
const falling = (T) => T.filter((t) => t.passes[0].scroll && span(t, 2) > 1 && span(t, 2) > (t.group === 'WF' ? span(t, 1) : 0));   // not the flat lip on top, where it runs forward
const runsDown = (T) => { let n = 0; for (const { passes, tri } of T) for (const p of passes) { const s = [...tri].sort((a, b) => a[2] - b[2]), low = p.uv(s[0], [0, 0, 1])[1], high = p.uv(s[2], [0, 0, 1])[1]; assert.ok((low - high) * -p.scroll > 0, 'water runs uphill at ' + s[0]); n++; } return n; };
test('a waterfall on a rock face runs down', () => { const T = falling(collect((add) => waterfalls([{ c: [-60, 80], w: 36, h: 26, fall: 9 }], { add, heightAt: () => 0 }))); assert.ok(runsDown(T) > 100); });
test('the free falls of a valley run down, their streams run to the edge, and the lake is one layer thick away from the shore', () => {
  const L = layout(loadDesignFile('twinfalls10')), V = L.N?.valley ?? L.valley ?? L.network?.valley; assert.ok(V?.curtains?.length, 'the design has free falls');
  const T = collect((add) => curtains(V, { add, heightAt: L.height })); assert.ok(runsDown(falling(T)) > 100);
  const f = V.curtains[0], streams = T.filter((t) => t.passes[0].scroll === -0.4); assert.ok(streams.some((t) => t.tri[0][0] > 0) && streams.some((t) => t.tri[0][0] < 0));
  for (const t of streams) { const s = [...t.tri].sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])); if (Math.abs(s[2][0]) - Math.abs(s[0][0]) > 0.1) for (const p of t.passes) assert.ok(p.uv(s[0])[1] > p.uv(s[2])[1], 'the stream runs away from the edge'); }
  const lake = collect((add) => water(V, { add })); assert.ok(lake.filter((t) => t.passes.length === 1).length > lake.length * 0.3); assert.ok(lake.every((t) => t.passes.length <= 2));
});
