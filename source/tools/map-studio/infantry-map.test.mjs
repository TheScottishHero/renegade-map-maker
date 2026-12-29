// 29 Dec, the owner: "infantry only which would be ref power plant and bar/hand"
import test from 'node:test'; import assert from 'node:assert/strict'; import { onFoot, wantsInfantry } from './infantry-map.mjs'; import { brief, themeOf } from './expand.mjs'; import { GONE, isSmall, missingFrom, OWN } from '../renegade-builder/small-base.mjs';
const full = () => ({ pads: { GDI_Refinery: [-260, -4], GDI_Power_Plant: [-252, 40], GDI_Barracks: [-212, 50], GDI_War_Factory: [-250, -60], GDI_Advanced_Guard_Tower: [-176, 0], Nod_Refinery: [260, -4], Nod_Power_Plant: [252, 40], Hand_of_Nod: [212, 50], Nod_Airstrip: [260, -84], Nod_Obelisk: [176, 0] },
  turrets: [[-120, -12], [-166, -78]], spawners: [{ preset: 'CnC_Spawner_Crate', at: [0, 0] }], npc_spawners: [{ on: 'Nod_Obelisk', script: 'x' }], extra_models: [{ model: 'rl-lamp', at: [-250, -40], serves: 'War_Factory' }, { model: 'rl-genset', at: [-250, 60], serves: 'Power_Plant' }] });
test('an infantry map: Power Plant, Refinery, Barracks or Hand of Nod, the guns stay, one harvester each', () => {
  const was = full(), d = onFoot(was); assert.deepEqual(Object.keys(d.pads).sort(), ['GDI_Barracks', 'GDI_Power_Plant', 'GDI_Refinery', 'Hand_of_Nod', 'Nod_Power_Plant', 'Nod_Refinery']); assert.ok(isSmall(d)); assert.deepEqual(missingFrom(d), GONE); assert.deepEqual(d.turrets, was.turrets);
  const h = d.spawners.filter((s) => /Harvester/.test(s.preset)); assert.deepEqual(h.map((s) => s.at), [[-250, -60], [260, -84]]); for (const s of h) assert.ok(OWN.some((o) => o.name === s.preset)); assert.deepEqual(d.extra_models.map((m) => m.model), ['rl-genset']); assert.equal(d.npc_spawners[0].on, 'Nod_Refinery');
  assert.deepEqual(was, full(), 'the layout it is made from stays as it was'); assert.deepEqual(onFoot(d), d, 'twice is once'); assert.throws(() => onFoot({ pads: {} }), /full bases/);
});
test('the words for it', () => {
  for (const w of ['a desert, infantry only', 'infantry-only map in the snow', 'only infantry please', 'a jungle without vehicles', 'a city, no tanks', 'an infantry map at night', 'soldiers only']) assert.ok(wantsInfantry(w), w);
  for (const w of ['tunnels for soldiers', 'a tunnel for infantry only soldiers use'.replace(' only', ''), 'two ways for tanks', 'no tank traps', 'a green valley', 'a road without tank wrecks']) assert.ok(!wantsInfantry(w), w);
  assert.equal(brief('a snowy valley with a castle, infantry only', {}).infantry, true); assert.equal(brief('a snowy valley', {}).infantry, undefined);
});
test('Tiberium silos do not turn a land into a Tiberium waste', () => { assert.equal(themeOf('a volcano with tiberium silos in the bases'), 'ash-land'); assert.equal(themeOf('a tiberium waste with silos'), 'tiberium-waste'); });
// 29 Dec: the first infantry map failed because the spawn check asked for spawns in a War Factory that is not there
test('no spawns are asked for in a building the map does not have', async () => { const src = (await import('node:fs')).readFileSync(new URL('../renegade-builder/check-spawns.mjs', import.meta.url), 'utf8'); assert.match(src, /!missingFrom\(d\)\.includes\(f\.key\)/); });
test('infantry only is kept when the AI forgets it', async () => { const { keepInfantry, wantsInfantry } = await import('./infantry-map.mjs'); assert.ok(wantsInfantry(keepInfantry('a snow map, infantry only', 'a snowy forest'))); assert.equal(keepInfantry('a snow map', 'a snowy forest'), 'a snowy forest'); });
