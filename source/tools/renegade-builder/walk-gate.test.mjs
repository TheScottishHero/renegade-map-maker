import test from 'node:test'; import assert from 'node:assert/strict';
import { walkDoors, walkFaults, RULE } from './walk-gate.mjs'; import { doorFile, FIRST_DEF } from './tank-gate.mjs'; import { putReal } from './real-pieces.mjs';
const gate = (x, y, yaw) => ({ ...putReal('rl-telepad', x, y, yaw, 0), teleporter: 'a' });
const design = (yaw = 2) => ({ extent: { x: 360, y: 220 }, terrain: { cell: 4, floor_z: 0, open: [{ ellipse: { c: [0, 0], r: [600, 320] } }], mounds: [], rocks: [], roads: [], tunnels: [], bumps: 0 }, extra_models: [gate(-120, -100, 0), gate(-40, 100, yaw)] });
// what the map holds when all is well
const built = (l) => l.map((w) => ({ model: w.model, at: w.at, number: 1, push: true, defPush: true, runs: true, known: true, hasModel: true, locked: false, plays: w.model + '.' + w.model, trigger: w.trigger, blocks: w.blocks.map((b, i) => ({ solid: true, jumps: true, jump: b.jump, at: w.keys[i], ...b.box })) }));
test('30 Dec, "I couldn\'t run into some": both faces of both gates work however they stand, and nobody runs back into the gate he came from', () => {
  for (const yaw of [0, 1, 2, 3]) { const l = walkDoors(design(yaw)); assert.equal(l.length, 4); assert.deepEqual(walkFaults(built(l), l), []);
    for (const w of l) for (const late of [RULE.from - RULE.see - RULE.body, RULE.from - RULE.body]) { const p = [w.to[0] + w.heads[0] * late, w.to[1] + w.heads[1] * late], off = (p[0] - w.gate[0]) * w.heads[0] + (p[1] - w.gate[1]) * w.heads[1]; assert.ok(Math.hypot(p[0] - w.gate[0], p[1] - w.gate[1]) > RULE.see + RULE.body && (yaw % 2 || off > 0), yaw + ' ' + off); } }
  const l = walkDoors(design()), back = structuredClone(l); back[0].heads = back[0].heads.map((v) => -v); assert.match(walkFaults(built(l), back).join(), /straight back/);
});
test('played on 30 Dec: a running soldier is seen, and all three jumps come in one moment', () => {
  assert.ok(RULE.see >= 2 && RULE.reach > RULE.see + RULE.body + 0.4); assert.equal(new Set(RULE.keys).size, 1);
  const l = walkDoors(design()), slow = built(l); slow[0].blocks.forEach((b, i) => { b.at = 1 + i * 5; }); assert.match(walkFaults(slow, l).join(), /hurt as by a fall/);
  const thin = built(l); thin[0].trigger = { c: [0, 0, 1], e: [0.25, 1.4, 1] }; assert.match(walkFaults(thin, l).join(), /does not see who runs/);
});
test('the recording uses the numbers that the game reads: 0, 1 and 2 for x, y and z', () => {
  for (const q of walkDoors(design())) { const b = doorFile(q).data, seen = []; (function go(p, end) { while (p + 8 <= end) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), a = p + 8, e = a + (raw & 0x7fffffff); if (t === 0x282) seen.push(b[a + 7]); else if (raw >>> 31) go(a, e); p = e; } })(0, b.length); assert.ok(seen.length >= 3); assert.ok(seen.every((v) => v <= 2), seen.join()); }
  const l = walkDoors(design()), dead = built(l); dead[1].blocks[0].jump = [0, 0, 0]; assert.match(walkFaults(dead, l).join(), /does not move/);
});
test('the numbers of the doors belong to nobody else: not to the rockets, not to the zones of the game', () => { assert.ok(FIRST_DEF + 199 < 82059601 && FIRST_DEF > 82059361); });

test('played on 30 Dec: a block that ends at its trigger is a wall before the runner', () => { const l = walkDoors(design()), bad = built(l); bad[0].blocks[0].e = bad[0].blocks[0].e.map((v, k) => (k < 2 ? bad[0].trigger.e[k] + 0.35 : v)); assert.match(walkFaults(bad, l).join(), /wall nobody sees/); assert.deepEqual(walkFaults(built(l), l), []); });
