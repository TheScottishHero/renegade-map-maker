import test from 'node:test';
import assert from 'node:assert/strict';
import { streets, BLOCKS, HUTS, HALF_ROAD, PAVEMENT } from './city-street.mjs';

const drawn = () => {
  const out = [];
  streets([{ c: [-40, 10], length: 60 }], { add: (group, passes, points) => out.push({ group, passes, points }) });
  return out;
};

test('the street is the same for both teams', () => {
  const key = (t, flip) => t.points.map(([x, y, z]) => `${(flip ? -x : x).toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`).sort().join('|');
  const all = drawn(), have = new Set(all.map((t) => key(t, false)));
  assert.deepEqual(all.filter((t) => !have.has(key(t, true))).length, 0);
});

test('nothing solid stands on the road', () => {
  for (const t of drawn()) {
    if (t.passes[0].add) continue;   // light on the road is driven through
    const on = t.points.some(([, y]) => Math.abs(y - 10) < HALF_ROAD - 0.1);
    assert.ok(!on || t.points.every(([, , z]) => z < 0.1), JSON.stringify(t.points));
  }
});

test('buildings stand behind the pavement and do not overlap', () => {
  const spans = [...BLOCKS.map(([a, b, side]) => [a, b, side]), ...HUTS.map(([m, side]) => [m - 5, m + 5, side])];
  for (const [i, [a, b, side]] of spans.entries()) for (const [c, d, other] of spans.slice(i + 1)) assert.ok(side !== other || b <= c || d <= a, `${a},${b} over ${c},${d}`);
  for (const t of drawn().filter((t) => t.group === 'SB' || t.group === 'SH')) for (const [, y] of t.points) assert.ok(Math.abs(y - 10) >= HALF_ROAD + PAVEMENT - 0.1);
});

test('the city street is a place a map can hold, the same for both teams, its lamps clear of the road', async () => {
  const { footprint, addLandmark } = await import('./landmarks.mjs');
  const { DEEP_KINDS } = await import('./deep-kinds.mjs');
  const preset = JSON.parse((await import('node:fs')).readFileSync(new URL('landmarks/city-street.json', import.meta.url), 'utf8'));
  const part = DEEP_KINDS['city street'].make({}, preset);
  assert.ok(part.streets[0].blocks.length >= 3, 'the AI street is used');
  for (const p of part.pieces) assert.ok(Math.abs(p.at[1]) > HALF_ROAD && Math.abs(p.at[1]) < HALF_ROAD + PAVEMENT);
  assert.ok(footprint(preset));
});

test('the bar is open: people walk in through the door, and its glass can be looked through', async () => {
  const { basePiece } = await import('./base-pieces.mjs'), { solidTris, walkIn } = await import('./walk-in.mjs'), { meshes } = await import('./house-view.mjs');
  const b = Buffer.from(basePiece('rl-neonshop', 'rl-neonshop')), w = walkIn(solidTris(b), 0), glass = meshes(b).filter((m) => m.layers?.[0]?.add);
  assert.ok(w.insideM2 > 25, 'room to walk: ' + w.insideM2); assert.equal(w.trapM2, 0); assert.equal(glass.length, 1);
  const x = glass[0].v.map((p) => p[0]); assert.ok(Math.min(...x) < -3 && Math.max(...x) > 3, 'glass on both sides of the door');
});

test('every shop of cool-shops.mjs can be walked into, shows its inside through the glass, has a lamp and a preset', async () => {
  const A = await import('./cool-shops.mjs'), B = await import('./cool-shops-2.mjs'), C = await import('./cool-shops-3.mjs'), D = await import('./cool-shops-4.mjs'), SHOPS = { ...A.SHOPS, ...B.SHOPS_2, ...C.SHOPS_3, ...D.SHOPS_4 }, SHOP_GLOW = { lamps: { ...A.SHOP_GLOW.lamps, ...B.SHOP_GLOW_2.lamps, ...C.SHOP_GLOW_3.lamps, ...D.SHOP_GLOW_4.lamps } }, { basePiece } = await import('./base-pieces.mjs'), { solidTris, walkIn } = await import('./walk-in.mjs'), { meshes } = await import('./house-view.mjs'), { ALL, wished } = await import('../map-studio/structures.mjs');
  for (const n of Object.keys(SHOPS)) { const b = Buffer.from(basePiece(n, n)), w = walkIn(solidTris(b), 0); assert.ok(w.insideM2 > 25 && !w.trapM2, n + ' ' + JSON.stringify([w.insideM2, w.trapM2])); assert.ok(meshes(b).some((m) => m.layers?.[0]?.add), n); assert.ok(SHOP_GLOW.lamps[n], n);
    // 28 Dec: round things (flower heads, a globe, lamps) were left 1.85 m behind when the room was moved back, and hung outside the back wall
    for (const m of meshes(b)) for (const v of m.v) assert.ok(Math.abs(v[0]) < 4.5 && v[1] > -3.7 && v[1] < 3.65 && v[2] < 4.6, n + ' has something outside its walls at ' + v.map((q) => q.toFixed(2)));
    assert.ok(Object.values(ALL).some((s) => JSON.stringify(s.rows).includes(n)), n); }
  // 28 Dec: a new chapel and a new garage took the names of old ones, and the old ones were built in their place
  { const { REAL_PIECES } = await import('./real-pieces.mjs'); for (const [n, p] of Object.entries(SHOPS)) assert.equal(REAL_PIECES[n]?.title, p.title, n + ': another piece has this name already'); }
  for (const [w, n] of Object.entries({ cinema: 'small cinema', 'police station': 'street police station', bank: 'corner bank', clinic: 'street clinic', hotel: 'station hotel', barber: 'barber shop', 'gun shop': 'gun shop', 'swimming pool': 'town swimming pool', sauna: 'log sauna', gym: 'weights gym', nightclub: 'red light nightclub', bookshop: 'old bookshop', 'red light house': 'red light house', bakery: 'town bakery', butcher: 'street butcher', 'flower shop': 'flower shop', 'post office': 'town post office', school: 'old schoolroom', chapel: 'town chapel', 'radio station': 'radio studio', casino: 'street casino', garage: 'motorbike garage', 'record shop': 'record shop' })) assert.ok(wished('a ruined city with a ' + w, 'city').includes(n), w);
  for (const w of ['post office', 'school', 'chapel', 'clinic', 'bakery', 'flower shop', 'garage', 'record shop']) assert.equal(wished('a ruined city with a ' + w, 'city').length, 1, w + ' brings one building, not two: ' + wished('a ruined city with a ' + w, 'city'));
  for (const w of ['a river bank', 'sandbanks', 'a power bank', 'a bank of earth']) assert.ok(!wished(w, 'city').includes('corner bank'), w);
  const got = wished('a city street with a bar, a diner, a food shop, a laundrette and a games arcade', 'city'); for (const n of ['neon bar front', 'all-night diner', 'food shop', 'self-service laundrette', 'games arcade']) assert.ok(got.includes(n), n + ': ' + got);
});
