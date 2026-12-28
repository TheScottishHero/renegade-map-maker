// 28 Dec 2026, the owner: "use more plants and bushes around things".
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { growRound, LOOKS_OUT, MOVES, PLANT } from './planting.mjs'; import { boxOf } from './fit-out.mjs'; import { misfits } from '../renegade-builder/theme-check.mjs'; import { doorWays, overlap } from '../renegade-builder/base-doors.mjs';
const read = (n) => JSON.parse(fs.readFileSync(new URL('../renegade-builder/designs/' + n + '.design.json', import.meta.url), 'utf8'));
for (const n of ['twinfalls18', 'pawfactory2']) test(n + ': plants lean on something, stand in no door, belong there, and the bases match', () => {
  const d = read(n), { design, report } = growRound(d, d.look.theme), P = design.models.filter((m) => m.plant), old = [...d.models, ...(d.extra_models ?? [])].filter((m) => m.at && m.under === undefined);
  assert.ok(P.length > 60 && P.length === report.plants, String(P.length)); assert.deepEqual(design.extra_models, d.extra_models); assert.equal(design.models.length, d.models.length + P.length);
  assert.deepEqual(misfits(d.look.theme, P.map((m) => ({ model: m.model, at: m.at })), []), []);
  const pads = d.terrain.flat.map((f) => [(f.min[0] + f.max[0]) / 2, (f.min[1] + f.max[1]) / 2, (f.max[0] - f.min[0]) / 2 + 7, (f.max[1] - f.min[1]) / 2 + 7]);
  for (const m of P) { assert.ok(PLANT.test(m.model)); const near = old.some((o) => Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]) < 16) || pads.some(([x, y, w, h]) => Math.abs(m.at[0] - x) < w && Math.abs(m.at[1] - y) < h); assert.ok(near, m.model + ' at ' + m.at + ' leans on nothing'); }
  for (const o of old.filter((q) => LOOKS_OUT.test(q.model ?? ''))) assert.ok(!P.some((m) => Math.hypot(o.at[0] - m.at[0], o.at[1] - m.at[1]) < 4), 'a plant before ' + o.model + ' at ' + o.at);
  for (const m of P) { const o = old.filter((q) => !PLANT.test(q.model ?? '')).map((q) => [Math.hypot(q.at[0] - m.at[0], q.at[1] - m.at[1]), q.model]).sort((x, y) => x[0] - y[0])[0]; assert.ok(!(o[0] < 2 && MOVES.test(o[1] ?? '')), 'a plant against ' + o[1]); }
  const ways = doorWays(d); for (const m of P) { const b = boxOf(m), r = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]]; assert.ok(!ways.some((w) => overlap(r, w.points)), 'in a door way: ' + m.at); }
  const yard = (s) => P.filter((m) => m.at[0] * s > 138 && Math.abs(m.at[1]) < 135).length; assert.equal(yard(1), yard(-1));
  assert.deepEqual(growRound(d, d.look.theme).design, design, 'the same map gives the same plants');
});
