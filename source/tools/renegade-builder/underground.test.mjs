// underground.test.mjs: a player can walk down to the lab and back, nothing can be fallen into, and the ground is opened only
// over the stair.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadMissionModels, missionGroundCuts } from './mission-models.mjs';
import { solidTris, walkIn } from './walk-in.mjs';
import { UNDER_HOLES, LAB, bunkerPreset } from './underground.mjs';

const gameData = fileURLToPath(new URL('../game-data', import.meta.url));
const load = () => loadMissionModels([{ from: 'M01', model: 'underground-lab', at: [100, 50], z: 0, anchor: [0, 0, 0], solid: true }], gameData);

test('walk down into the lab and back out, no traps', () => {
  const data = load().files.find((f) => f.name.toLowerCase() === 'underground-lab.w3d').data;
  const r = walkIn(solidTris(data), 0, [], UNDER_HOLES['underground-lab']);
  const inLab = r.inside.filter(([x, y, z]) => x > 19 && y > 3 && y < 21 && Math.abs(z - LAB) < 0.1);
  assert.ok(inLab.length * 0.09 > 150, 'lab floor reached: ' + (inLab.length * 0.09).toFixed(0) + ' m2');
  assert.equal(r.trapM2, 0, 'traps at ' + r.trapAt);
});

test('the ground is cut over the open stair and not over the lab', () => {
  const cuts = missionGroundCuts(load().placements);
  const covered = (x, y) => cuts.some(([a, b, c]) => {
    const side = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
    const s = [side(a, b), side(b, c), side(c, a)];
    return s.every((v) => v >= 0) || s.every((v) => v <= 0);
  });
  assert.ok(covered(100.3, 55), 'open stair');
  assert.ok(!covered(126, 62), 'lab roof keeps its snow');
  assert.ok(!covered(100.3, 62), 'landing roof keeps its snow');
});

test('the preset has the yard, the underground piece and lab things below ground', () => {
  const p = bunkerPreset('x');
  assert.ok(p.parts.some((q) => q.model === 'underground-lab' && q.below));
  assert.equal(p.parts.filter((q) => q.model === 'gdi-tower').length, 2);
  assert.ok(p.props.length >= 10 && p.props.every((q) => q.up <= LAB + 1.2));
});

test('lab furniture is checked against the lab floor, not the ground above it', async () => {
  const { checkOpenGround } = await import('./object-ground-check.mjs');
  const prop = { model: 'DSP_LOCKERS', at: [0, 0, -8], rot: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  const run = (designModels, z) => checkOpenGround([{ ...prop, at: [0, 0, z] }], { pads: [], ground: () => 0, boxFor: () => ({ lo: [-1, -1, 0], hi: [1, 1, 2] }), designModels }).flags.map((f) => f.kind);
  assert.deepEqual(run([{ model: 'dsp_lockers', at: [0, 0], under: -8 }], -8), []);
  assert.deepEqual(run([{ model: 'dsp_lockers', at: [0, 0], under: -8 }], -7), ['floating']);
  assert.deepEqual(run([], -8), ['sunk']);
});

test('a placed preset clears the rocks on its site, mirrored, and nothing is scattered back', async () => {
  const { applyPresets, CLUTTER } = await import('./apply-preset.mjs');
  const { loadDesignFile } = await import('./check-object-placement.mjs');
  const { scatterProps } = await import('./prop-scatter.mjs');
  const base = loadDesignFile('mb-desert-codex-placement-check-1');
  const { design, placed } = applyPresets(structuredClone(base), loadDesignFile('mb-desert-codex-placement-check-1'), [{ preset: 'bunker-lab-outpost', side: 'west' }], { level: true });   // no flat 30 m left there since sites keep off rock mounds: it is levelled
  const [{ c, r }] = placed;
  const near = (q) => Math.hypot(Math.abs(q.at[0]) - Math.abs(c[0]), q.at[1] - c[1]) < r;
  assert.ok(base.props.some((q) => CLUTTER.test(q.group) && near(q)), 'the base map has clutter there');
  assert.deepEqual(design.props.filter((q) => CLUTTER.test(q.group) && near(q)), []);
  // a scattered thing disappears once its spot is a preset site
  const spot = scatterProps(structuredClone(base))[0].at;
  const again = scatterProps({ ...structuredClone(base), terrain: { ...structuredClone(base).terrain, clear_sites: [{ c: spot, r: 5 }] } });
  assert.ok(!again.some((q) => Math.hypot(q.at[0] - spot[0], q.at[1] - spot[1]) < 5));
});
