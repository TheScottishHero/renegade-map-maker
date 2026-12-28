// cave-styles.test.mjs (28 Dec 2026): the tunnels with their own fixtures (highway, ice, vault): the way through is clear, both walls are dressed,
// lamps are evenly spaced and face in, side passages stay open, every block is closed
import test from 'node:test';
import assert from 'node:assert/strict';
import { brief, CARDS } from '../map-studio/expand.mjs';
import { REAL, kindsFor, lineSystems } from '../map-studio/realism.mjs';
import { TUNNEL } from '../map-studio/fit-out.mjs';
import { STYLES, dressParts, lamps, sources, fitted, bays } from './cave-dress.mjs';

const NEW = Object.keys(STYLES).filter((k) => STYLES[k].fit), side = { kind: 'cave', min: [-44, 12], max: [-39, 24], h: 4, dress: 'steel' };
const build = (hall, others = []) => { const got = []; dressParts([hall, ...others], { add: (g, passes, tri, want, light) => { tri.forEach((p) => assert.ok(p.every(Number.isFinite) && Number.isFinite(light(p)) && passes[0].uv(p, want).every(Number.isFinite))); got.push({ g, tex: passes[0].tex, tri, want }); }, roof: () => hall.h, rock: 'rock.tga', high: hall.h }); return got; };
const tunnel = (dress, w = 12, h = 6) => ({ kind: 'cave', min: [-60, 0], max: [-22, w], h, dress });

test('there are three', () => assert.deepEqual(NEW, ['highway', 'ice', 'vault']));
for (const dress of NEW) {
  test(dress + ': 9.6 m wide and 5.5 m high stays clear, and both walls are dressed', () => {
    const pts = build(tunnel(dress)).filter((q) => q.tex !== STYLES[dress].line).flatMap((q) => q.tri);
    assert.deepEqual(pts.filter((p) => Math.abs(p[1] - 6) < 4.79 && p[2] < 5.5), []);
    assert.ok(pts.every((p) => p[2] > -0.6 && p[2] < 6.8));
    for (const s of [-1, 1]) for (let x = -58; x < -23; x += 5) assert.ok(pts.some((p) => s * (p[1] - 6) > 4.8 && Math.abs(p[0] - x) < 4), 'bare wall at ' + x);
  });
  test(dress + ': lamps at even spacing, their light in front of the glass, the glass facing in', () => {
    const c = tunnel(dress), { step } = bays(c); assert.ok(fitted(c));
    for (const s of [-1, 1]) { const at = lamps(c).filter((l) => Math.sign(l[1]) === s).map((l) => l[0]), gaps = at.slice(1).map((v, i) => v - at[i]); assert.ok(at.length >= 3 && gaps.every((g) => Math.abs(g - gaps[0]) < 0.05 && g <= 2 * step + 0.05), String(gaps)); }
    assert.equal(sources(c).length, lamps(c).length);
    const lit = build(c).filter((q) => q.tex === 'pwr_emisv_light01.tga'); assert.ok(lit.length);
    for (const l of lamps(c)) assert.ok(lit.some((q) => q.want[1] * l[1] < 0 && q.tri.every((p) => Math.abs(p[0] + 41 - l[0]) < 1.6 && Math.sign(p[1] - 6) === Math.sign(l[1]))), 'no lit face at ' + l);
  });
  test(dress + ': a side passage stays open', () => {
    const pts = build(tunnel(dress), [side]).filter((q) => q.tri.some((p) => p[0] > -43.9 && p[0] < -39.1 && p[1] > 10.7 && p[1] < 12.4 && p[2] < 4)); assert.equal(pts.length, 0);
  });
  test(dress + ': narrow tunnels too, both team sides alike', () => {
    for (const [w, h] of [[4, 4], [8, 5]]) { const c = tunnel(dress, w, h), pts = build(c).filter((q) => q.tex !== STYLES[dress].line).flatMap((q) => q.tri); assert.deepEqual(pts.filter((p) => Math.abs(p[1] - w / 2) < w * 0.38 && p[2] < h * 0.8), []); assert.equal(build({ ...c, min: [22, 0], max: [60, w] }).length, build(c).length); }
  });
}

test('no pipe and no cable ends in the air: beside a way through and at the end of the tunnel stands a box or a pier', () => {
  for (const [dress, tex, box] of [['highway', 'ref_pipe.tga', 'l01-metal-dark.tga'], ['ice', 'ref_pipe.tga', 'pwr_mtl_beam01.tga']]) for (const w of [12, 4]) {
    const got = build(tunnel(dress, w, w > 5 ? 6 : 3.6), [{ ...side, min: [-44, w], max: [-39, w + 12] }]);
    const blocks = got.filter((q) => q.tex === box).flatMap((q) => q.tri), faces = {};
    // above 4.9 m are the fans, and beyond the wall is the side passage with pipes of its own
    for (const q of got) if (q.tex === tex && Math.abs(q.want[0]) > 0.5 && q.tri[0][2] < 4.9 && q.tri.every((p) => p[1] < w + 0.06)) (faces[Math.sign(q.tri[0][1] - w / 2) + ' ' + q.tri[0][0]] ??= new Set()).add(Math.sign(q.want[0]));
    const loose = Object.entries(faces).filter(([, to]) => to.size === 1).map(([k]) => k.split(' ').map(Number));   // where one length ends and no other begins
    assert.ok(loose.length >= (dress === 'ice' ? 4 : 6), dress + ' ' + loose.length);
    for (const [s, x] of loose) assert.ok(blocks.some((p) => Math.sign(p[1] - w / 2) === s && Math.abs(p[0] - x) < 0.02), dress + ' ' + w + ' m: a loose end at ' + x);
  }
});
test('the same tunnel goes on in the next hall: no box in the middle of the run', () => {
  const a = { ...tunnel('ice'), z: [0, 0] }, b = { ...a, min: [-22, 0], max: [-10, 12] }, box = (others) => build(a, others).filter((q) => q.tex === 'pwr_mtl_beam01.tga' && q.tri.some((p) => Math.abs(p[2] - 1.32) < 0.01 && p[0] > -23 && p[0] < -21.9)).length;
  assert.ok(box([]) > 0); assert.equal(box([b]), 0);
});
test('a guard room and a wide hall keep the plain posts and lamps', () => { for (const dress of NEW) { assert.ok(!fitted({ ...tunnel(dress, 8, 4), room: true })); assert.ok(!fitted(tunnel(dress, 24, 8))); assert.ok(TUNNEL[dress].length); } });
test('every word of a style brings that style, on a land it suits', () => {
  for (const dress of NEW) { const words = CARDS.entrance.options[dress].words; assert.ok(words.length > 8, dress);
    for (const w of words) { const b = brief('a snow map with a ' + w); assert.deepEqual([b.cards.entrance.pick, b.cards.entrance.from], [dress, 'wish'], w); assert.equal(kindsFor(b, 3).entrance, dress); assert.equal(b.look, 'snow', w); } }
  assert.equal(brief('a road tunnel in the desert').cards.entrance.pick, 'concrete'); assert.equal(brief('an old tunnel in the hills').cards.entrance.pick, 'brick');
});
test('an ice tunnel is only for snow, and the land in the wish stays the land', () => {
  const b = brief('a desert with an ice tunnel'); assert.equal(b.look, 'desert'); assert.notEqual(kindsFor(b, 3).entrance, 'ice'); for (const [look, L] of Object.entries(REAL.looks)) if (look !== 'snow') assert.ok(!L.entrances.includes('ice'), look);
});
test('asked for by name, a whole tunnel system wears the style; its slime cave and the caves outside it do not', () => {
  const hall = (x, dress) => ({ kind: 'cave', min: [x, 0], max: [x + 10, 12], dress }), make = () => ({ landmarks: [{ kind: 'twin tunnel', box: [-100, -50, -10, 30] }, { kind: 'open cave', box: [-40, -10, -10, 30] }], terrain: { network: { tunnels: { caves: { halls: [hall(-90, 'military'), hall(-70, 'military'), hall(-60, 'tiberium'), hall(-30, 'mine')] } } } } });
  const looks = (d) => d.terrain.network.tunnels.caves.halls.map((h) => h.dress), d = make();
  assert.deepEqual(lineSystems(d, brief('a snow map with an ice tunnel')), ['twin tunnel']); assert.deepEqual(looks(d), ['ice', 'ice', 'tiberium', 'mine']);
  const e = make(); assert.deepEqual(lineSystems(e, brief('a snow map with a road tunnel')), []); assert.deepEqual(looks(e), looks(make()));
});
test('two kinds in one wish: the first for the bases, the second for the tunnels between them', () => {
  const b = brief('a snow map with a highway tunnel into each base and an ice tunnel between them, a twin tunnel'); assert.equal(b.cards.entrance.pick, 'highway'); assert.equal(b.between, 'ice'); assert.equal(b.look, 'snow'); assert.equal(b.cards.tunnels.pick, 'twin');
  const d = { landmarks: [{ kind: 'twin tunnel', box: [-100, -50, -10, 30] }], terrain: { network: { tunnels: { caves: { halls: [{ kind: 'cave', min: [-90, 0], max: [-80, 12], dress: 'military' }] } } } } }; lineSystems(d, b); assert.equal(d.terrain.network.tunnels.caves.halls[0].dress, 'ice');
  assert.equal(brief('a snow map with an ice tunnel').between, undefined);
});
