import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { addTurrets, teamOf, turretList, towerFiles } from './turrets.mjs';

const under = () => readFileSync(new URL('../map-system/stock/C&C_Under/c&c_under.ldd', import.meta.url));

test('west positions are GDI turrets and their mirror twins are Nod turrets', () => {
  assert.deepEqual(turretList({ turrets: [[-212, 18]] }), [{ team: 'GDI', at: [-212, 18] }, { team: 'NOD', at: [212, 18] }]);
  assert.deepEqual(turretList({}), []);
});

test('each side gets its own stock tower, on its own team, with its firing script', () => {
  const r = addTurrets(under(), [{ team: 'GDI', pos: [-212, 18, 0] }, { team: 'NOD', pos: [212, 18, 0] }]);
  assert.equal(r.objects, 2);
  assert.equal(r.scripts, 3);
  assert.deepEqual(r.nodes.map((n) => teamOf(r.data, n)), [1, 0]);
  const text = r.data.toString('latin1');
  assert.ok(text.includes('M00_Base_Defense'), 'GDI tower has no firing script');
});

test('the GDI tower model travels with the map', () => {
  assert.deepEqual(towerFiles({ turrets: [[-212, 18]] }).map((f) => f.name), ['gd_tower.w3d']);
  assert.deepEqual(towerFiles({}), []);
});

test('turret_teams keeps only one side, and the GDI model only travels with GDI towers', () => {
  const d = { turrets: [[-212, 18]], turret_teams: ['NOD'] };
  assert.deepEqual(turretList(d), [{ team: 'NOD', at: [212, 18] }]);
  assert.deepEqual(towerFiles(d), []);
});

// every saved object id (0x100100), render-model pointer (0x555040 micro 0) and the animation's pointer to its model (0x364ca0b8 micro 16)
function saved(b) {
  const out = { ids: [], models: [], animModel: [] };
  const walk = (s, e) => {
    for (let p = s; p + 8 <= e;) {
      const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), z = raw & 0x7fffffff;
      if (p + 8 + z > e) return;
      if (raw >>> 31) walk(p + 8, p + 8 + z);
      else if (t === 0x100100 && z === 4) out.ids.push(b.readUInt32LE(p + 8));
      else if (t === 0x555040 || t === 0x364ca0b8) {
        for (let q = p + 8; q + 2 <= p + 8 + z; q += 2 + b[q + 1]) {
          if (b[q + 1] !== 4) continue;
          if (t === 0x555040 && b[q] === 0) out.models.push(b.readUInt32LE(q + 2));
          if (t === 0x364ca0b8 && b[q] === 16 && b.readUInt32LE(q + 2)) out.animModel.push(b.readUInt32LE(q + 2));
        }
      }
      p += 8 + z;
    }
  };
  walk(0, b.length);
  return out;
}
const twice = (list) => list.filter((v, i) => v && list.indexOf(v) !== i);

test('two copies of the same tower never share a saved id, and each stays linked to its own model', () => {
  const before = saved(under());
  const r = addTurrets(under(), [-1, 1].flatMap((s) => [{ team: 'GDI', pos: [-212, s * 40, 0] }, { team: 'NOD', pos: [212, s * 40, 0] }]));
  const after = saved(r.data);
  assert.deepEqual(twice(after.ids), []);
  assert.deepEqual(twice(after.models), twice(before.models));
  const lost = after.animModel.filter((v) => !after.models.includes(v));
  assert.equal(lost.length, before.animModel.filter((v) => !before.models.includes(v)).length, `animations pointing at no model: ${lost}`);
});

test('the saved GDI preset leaves M00_Disable_Transition off (it crashed the game when the tower was shot)', () => {
  const count = (b) => b.toString('latin1').split('M00_Disable_Transition').length;
  const r = addTurrets(under(), [{ team: 'GDI', pos: [-212, 18, 0] }]);
  assert.deepEqual([r.scripts, count(r.data)], [1, count(under())]);
});
