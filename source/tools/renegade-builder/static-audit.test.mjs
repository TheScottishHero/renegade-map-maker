import { KIT_ROOT } from './kit-root.mjs';
// static-audit.test.mjs (7 Dec 2026): regression tests for list-static-objects.mjs and audit-level-statics.mjs.
// Fixture: the offline13 build (skipped when the build is not present). Known values: 50 rocks (DSP_ROCK1-4 = 12+10+14+14),
// the stock pedestal at (271.97, 31.65, 4.08) is floating (4.08 m above ground, flagged).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listStaticObjects } from './list-static-objects.mjs';
import { auditStatics, isFreeProp } from './audit-level-statics.mjs';
import { loadDesignFile } from './check-object-placement.mjs';

const MIX = (KIT_ROOT + '/tools/map-system/out/mb-round-snow-single-1-1-offline13/with-base-spawns/C&C_Peniswar.mix');
const present = fs.existsSync(MIX);
const skip = !present && 'offline13 build not present';

test('static reader finds the rocks and pedestals of the offline13 build', { skip }, () => {
  const lsd = readMix(MIX).entries.find((x) => /\.lsd$/i.test(x.name));
  const objs = listStaticObjects(Buffer.from(lsd.data));
  const count = (p) => objs.filter((o) => o.model.startsWith(p)).length;
  assert.equal(count('DSP_ROCK'), 50, 'rock count');
  assert.equal(count('DSP_PEDISTAL'), 2, 'pedestal count');
  const ped = objs.find((o) => o.model === 'DSP_PEDISTAL' && Math.abs(o.at[0] - 271.97) < 0.05);
  assert.ok(ped, 'pedestal at 271.97 is present');
  assert.ok(Math.abs(ped.at[2] - 4.08) < 0.05, 'pedestal height 4.08');
});

test('the audit flags the floating pedestal and ignores building parts by default', { skip }, () => {
  const lsd = readMix(MIX).entries.find((x) => /\.lsd$/i.test(x.name));
  const objs = listStaticObjects(Buffer.from(lsd.data));
  const d = loadDesignFile('mb-round-snow-single-1-1');
  const flags = auditStatics(objs.filter(isFreeProp), d, {});
  assert.ok(flags.some((f) => f.model === 'DSP_PEDISTAL' && f.kind === 'floating'), 'floating pedestal flagged');
  assert.ok(!flags.some((f) => /^(MG|MN|MP)/.test(f.model)), 'no building parts in default output');
});

test('isFreeProp keeps props and drops building parts', () => {
  assert.equal(isFreeProp({ model: 'DSP_ROCK1' }), true);
  assert.equal(isFreeProp({ model: 'PINE_SNO' }), false);   // 7 Dec: pines are checked by their trunk (check-snow-pines.mjs)
  assert.equal(isFreeProp({ model: 'MGREF_AG_1' }), false);
  assert.equal(isFreeProp({ model: 'MNATR_LT' }), false);
});

// Terrain poking into an object (ground above the object's underside by more than 1.4 m) is the SUNK rule.
// The six pines on offline13 sit 1.5-2.8 m into the ground and must stay flagged.
test('mesh-bottom audit flags no pines (their trunk check covers them)', { skip }, () => {
  const lsd = readMix(MIX).entries.find((x) => /\.lsd$/i.test(x.name));
  const objs = listStaticObjects(Buffer.from(lsd.data)).filter(isFreeProp);
  const d = loadDesignFile('mb-round-snow-single-1-1');
  const flags = auditStatics(objs, d, {});
  const sunkPines = flags.filter((f) => f.model === 'PINE_SNO' && f.kind === 'sunk');
  assert.equal(sunkPines.length, 0, 'pines are excluded from the mesh-bottom audit');
});
