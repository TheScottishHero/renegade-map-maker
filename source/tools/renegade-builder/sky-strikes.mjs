// sky-strikes.mjs (29 Dec 2026, the owner: "a section for map effects ... what else can we make that has damage map wide", "has to be in the map itself").
// Four more things that come down on a map, made as the rocket bombardment is (rocket-rain.mjs, read that first): a spawner of the map's own plays a film for the game's own script
// Test_Cinematic. Everything is in the .mix, and every model and sound but our own small skeletons is the game's: nobody downloads anything.
//   meteor     rocks that burn, one after another, each with a wide blast
//   gas        shells with Tiberium gas: the cloud stays where it burst and hurts whoever walks through it, soldiers most
//   airstrike  the A-10 of the game flies over in a straight line and lays six bombs along the ground. A bomb leaves the plane as fast as the plane flies, so the plane is right above it when it hits
//   nuke       the missile of the nuclear beacon, its mushroom cloud, and one big blast. Seldom, with seven seconds of warning
// Learned on the way: the hits stay further from the middle than a blast reaches (the object that plays the film stands there); the missile of the beacon is a film of its own (104 pictures, 15 a
// second), hung on a bone with Attach_To_Bone; Shake_Camera is felt within 100 m of the object it names
import { definitions } from './vaults.mjs';
import { changed } from './tank-gate.mjs';
import { box, chunk, hlod, noseDown, tree, two } from './rocket-rain.mjs';

const FIRST = 82059301, DEFS = 82059361, NOBODY = 81960033, G = 9.81;
// blast: metres and damage at its middle; ring: how far from the middle the hits lie; apart: seconds between two of a kind on the map; space: metres between two places
export const KINDS = {
  meteor: { says: 'a meteor shower', one: 'burning meteors', n: 3, speed: 46, dive: 58, warn: 1.2, hit: 5, gap: 1.3, end: 3, blast: [12, 200], base: 'Explosion_Shell_Artillery', ring: [14, 18], apart: 32, first: 45, places: 8, space: 44, hang: ['DSP_ROCK3', 'e_VolFire', 'e_LavBallFire_1'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex16.w3d', 2234], call: 163841607, shake: [0.35, 0.8] },
  gas: { says: 'Tiberium gas shells', one: 'gas shells', n: 4, speed: 62, dive: 52, warn: 0.6, hit: 4.2, gap: 0.7, end: 14, blast: [6, 30], base: 'Explosion_Barrel_Toxic', ring: [9, 13], apart: 34, first: 55, places: 8, space: 36, hang: ['AG_ROCKETL'], burst: ['always\\explosions\\ag_chemwar_exp1.w3d', 163849518], call: 163841607, cloud: { hurts: 9, every: 1.5, for: 12 } },
  airstrike: { says: 'air strikes', one: 'bombs from an A-10', n: 6, speed: 62, alt: 75, over: 7, end: 5, blast: [9, 150], base: 'Explosion_Shell_Artillery', line: [-26, -18.5, -11, 11, 18.5, 26], apart: 45, first: 50, places: 6, space: 50, hang: ['W_A-10BOMB'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex12.w3d', 163842200], call: 163842231, engine: 2600, shake: [0.2, 1.4] },
  nuke: { says: 'nuclear strikes', one: 'a nuclear missile', n: 1, hit: 6.87, warn: 0.1, end: 6, blast: [26, 600], base: 'Explosion_NukeBeacon', ring: [31, 31], apart: 120, first: 100, places: 4, space: 90, burst: [null, 163849351], call: 163849350, shake: [0.9, 3] },
};
const ORDER = Object.keys(KINDS), idOf = (kind, k) => DEFS + ORDER.indexOf(kind) * 8 + k, cap = (s) => s[0].toUpperCase() + s.slice(1);
export const nameOf = (kind, part) => 'Sky_' + cap(kind) + '_' + part;   // Blast, Burst, Call, Cloud, Engine
export const fall = (K) => Math.sqrt(2 * K.alt / G);
export const hitAt = (kind, k) => { const K = KINDS[kind]; return kind === 'airstrike' ? +(K.over + K.line[k] / K.speed).toFixed(3) : K.hit + (K.gap ?? 0) * k; };
export const long = (kind) => hitAt(kind, KINDS[kind].n - 1) + KINDS[kind].end;
export const reach = (kind) => { const K = KINDS[kind]; return Math.max(...(K.line ?? K.ring).map(Math.abs)) + K.blast[0]; };
// design.sky_strikes: [{ kind, at: [x, y], wait, from: [x, y] the way it flies, hits: [[x, y] from the middle, ...] }]
export const pointsOf = (d) => d?.sky_strikes ?? [];
export const fileOf = (i) => 'skystrike' + two(i) + '.txt', modelOf = (i) => 'SKYST' + two(i);
const round = (d, kind) => pointsOf(d).filter((p) => p.kind === kind).length * KINDS[kind].apart + KINDS[kind].first;
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; }, text = (s) => Buffer.from(s + '\0', 'latin1');

export function film(p, i) {
  const K = KINDS[p.kind], m = modelOf(i), out = [], at = (s, l) => out.push([+(p.wait + s).toFixed(2), l]), end = long(p.kind), N = (part) => '"' + nameOf(p.kind, part) + '"'; let slot = 1; const last = [1];
  const make = (s, what, bone, till = end) => { at(s, 'Create_Real_Object, ' + ++slot + ', ' + N(what) + (bone ? ', 1, "' + bone + '"' : '')); at(till, 'Destroy_Object, ' + slot); return slot; };
  at(0, 'Create_Object, 1, "' + m + '"'); at(0, 'Play_Animation, 1, "' + m + '.' + m + '", 0');
  make(p.kind === 'airstrike' ? hitAt(p.kind, 0) - 3 : K.warn, 'Call'); if (K.engine) { const e = make(0.1, 'Engine', 'PLANE'); at(0.1, 'Attach_To_Bone, ' + e + ', 1, "PLANE"'); }
  if (p.kind === 'nuke') { const a = ++slot, b = ++slot; at(0, 'Create_Object, ' + a + ', "XG_AG_Nuke"'); at(0, 'Attach_To_Bone, ' + a + ', 1, "HIT1"'); at(0, 'Play_Animation, ' + a + ', "Nuke_Missle.Nuke_Missle", 0'); at(K.hit, 'Destroy_Object, ' + a); at(K.hit, 'Create_Object, ' + b + ', "XG_AG_Nukecloud"'); at(K.hit, 'Attach_To_Bone, ' + b + ', 1, "HIT1"'); at(K.hit, 'Play_Animation, ' + b + ', "Nuke_cloud.Nuke_cloud", 0'); at(K.hit + 5, 'Destroy_Object, ' + b); }
  p.hits.forEach((_, k) => { const t = hitAt(p.kind, k), b = 'HIT' + (k + 1); make(t, 'Burst', b); at(t, 'Create_Explosion, ' + N('Blast') + ', 1, "' + b + '"'); if (K.shake && (k === 0 || K.gap)) at(t, 'Shake_Camera, 1, ' + K.shake.join(', ')); if (K.cloud) { make(t + 0.2, 'Cloud', b, t + K.cloud.for); for (let s = K.cloud.every; s < K.cloud.for; s += K.cloud.every) at(t + s, 'Create_Explosion, ' + N('Haze') + ', 1, "' + b + '"'); } });
  at(end, 'Destroy_Object, 1'); return ['; ' + K.says + '. Times are seconds', ...out.map((l, k) => [...l, k]).sort((a, b) => a[0] - b[0] || a[2] - b[2]).map(([t, l]) => t.toFixed(2) + ' ' + l), ''].join('\r\n');
}
// ---- the model: a skeleton of ours; what hangs on it is the game's. rise(k): how high the ground lies under hit k over the middle
const RATE = 30, turn = ([x, y]) => { const a = Math.atan2(y, x) / 2; return [0, 0, Math.sin(a), Math.cos(a)]; }, DOWN = [0, Math.sin(0.35), 0, Math.cos(0.35)];
const line = (bone, type, keys) => chunk(0x282, [u32(keys.length), Buffer.from([bone, 0, 1, type]), ...keys.flatMap(([t, v]) => [u32(Math.round(t * RATE)), f32(v)])]);   // 7 along its own x, 9 up
export function strikeFile(p, i, rise = () => 0) {
  const K = KINDS[p.kind], m = modelOf(i), end = long(p.kind), frames = Math.ceil(end * RATE) + 1, last = (frames - 1) / RATE, ground = p.hits.map(([x, y], k) => [x, y, rise(k)]), hits = ground.map((g, k) => ['HIT' + (k + 1), g, [0, 0, 0, 1]]);
  let bones = [], lines = [], hang = [], c = [0, 0, 20], e = [60, 60, 40];
  if (p.kind === 'airstrike') {
    // the plane, then for every bomb a bone that falls and one on it that points down. The bomb goes with the plane, inside it, until it is let go
    const q = turn(p.from), x = (t) => K.speed * (t - K.over), T = fall(K); bones = [['PLANE', [0, 0, K.alt], q]]; lines = [line(1, 7, [[0, x(0)], [last, x(last)]])]; hang = [[1, 'VF_GDI A10']];
    ground.forEach((g, k) => { const b = bones.length + 1, hit = hitAt(p.kind, k), go = hit - T; bones.push(['BOMB' + (k + 1), [0, 0, 0], q], ['BOMBN' + (k + 1), [0, 0, 0], DOWN, b]); hang.push([b + 1, K.hang[0]]);
      lines.push(line(b, 7, [[0, x(0)], [hit, K.line[k]], [last, K.line[k]]]), line(b, 9, [[0, K.alt], [go, K.alt], ...[1, 2, 3, 4, 5, 6, 7].map((s) => [go + T * s / 8, K.alt - (K.alt - g[2]) * (s / 8) ** 2]), [hit, g[2]], [hit + 0.2, g[2] - 12], [last, g[2] - 12]])); });
    const far = K.speed * K.over + 12; c = [0, 0, K.alt / 2]; e = [far, far, K.alt / 2 + 8];
  } else if (K.hang) {
    const q = noseDown(p.from, K.dive), dive = K.dive * Math.PI / 180, far = Math.cos(dive) * 100, high = Math.sin(dive) * 100; bones = ground.map((g, k) => ['FALL' + (k + 1), g, q]); hang = ground.flatMap((_, k) => K.hang.map((h) => [k + 1, h]));
    lines = ground.map((_, k) => line(k + 1, 7, [[0, -K.speed * hitAt(p.kind, k)], [last, K.speed * (last - hitAt(p.kind, k))]])); c = [-p.from[0] * far / 2, -p.from[1] * far / 2, high / 2 - 2]; e = [far / 2 + 20, far / 2 + 20, high / 2 + 4];
  }
  bones.push(...hits); const anim = chunk(0x280, [chunk(0x281, [u32(1), Buffer.concat([Buffer.from(m), Buffer.alloc(16 - m.length)]), Buffer.concat([Buffer.from(m), Buffer.alloc(16 - m.length)]), u32(frames), Buffer.from([RATE, 0, 0, 0])]), ...lines], true);
  return { name: m.toLowerCase() + '.w3d', data: Buffer.concat([tree(m, bones), anim, box(m, c, e), hlod(m, hang)]) };
}
const small = (name, hang) => ({ name: name.toLowerCase() + '.w3d', data: Buffer.concat([tree(name, []), box(name, [0, 0, 2], [5, 5, 4]), hlod(name, hang)]) });
export const strikeFiles = (d, zAt) => (pointsOf(d).length ? [small('SKYNONE', []), ...(pointsOf(d).some((p) => p.kind === 'gas') ? [small('SKYGAS', [[0, 'E_DSP_TibGas']])] : []), ...pointsOf(d).flatMap((p, i) => { const z = zAt(...p.at); return [{ name: fileOf(i), data: Buffer.from(film(p, i), 'latin1') }, strikeFile(p, i, (k) => zAt(p.at[0] + p.hits[k][0], p.at[1] + p.hits[k][1]) - z)]; })] : []);
export const strikeSpawners = (d) => pointsOf(d).map((p, i) => ({ name: 'Sky_Strike_' + two(i), id: FIRST + i, pool: [NOBODY], respawn: Math.max(10, (p.round ?? round(d, p.kind)) - p.wait - long(p.kind)), vary: p.round ? 4 : KINDS[p.kind].apart, scripts: [['Test_Cinematic', fileOf(i)]] }));
export function strikeDefs(d) {
  const kinds = ORDER.filter((k) => pointsOf(d).some((p) => p.kind === k)); if (!kinds.length) return [];
  const { b, byId, byName } = definitions(), get = (n) => { const r = byId.get(typeof n === 'number' ? n : byName.get(n)); if (!r) throw new Error('sky strikes: the game has no ' + n); return r; }; let n = 0; const mark = () => u32(0x0b520000 + ++n * 16);
  const looks = (id, file) => changed(b, get(327820052), { 0x100100: mark(), 0x100: { 1: u32(id) }, 0x55ffe08: { 1: text(file) }, 0x1f4ade72: { 2: text('') } }), thing = (id, name, look, wav) => changed(b, get('Beacon_Ion_Cannon_Anim_Post'), { 0x100100: mark(), 0x100: { 1: u32(id), 3: text(name) }, 0x363d5ee9: { 18: u32(look) }, 0x18ea3426: { 1: u32(wav), 2: text('ROOTTRANSFORM') } });
  const blast = (id, name, base, far, much, more = {}) => changed(b, get(base), { 0x100100: mark(), 0x100: { 1: u32(id), 3: text(name) }, 0x33c0355: { 2: u32(0), 3: f32(far), 4: f32(much), ...more } }), none = DEFS + 32;
  return [looks(none, 'tiles\\skynone.w3d'), ...kinds.flatMap((k) => { const K = KINDS[k], id = (j) => idOf(k, j); return [...(K.burst[0] ? [looks(id(0), K.burst[0])] : []), thing(id(1), nameOf(k, 'Burst'), K.burst[0] ? id(0) : none, K.burst[1]), thing(id(2), nameOf(k, 'Call'), none, K.call), blast(id(3), nameOf(k, 'Blast'), K.base, ...K.blast),
    ...(K.engine ? [thing(id(4), nameOf(k, 'Engine'), none, K.engine)] : []), ...(K.cloud ? [looks(id(5), 'tiles\\skygas.w3d'), thing(id(6), nameOf(k, 'Cloud'), id(5), 163849353), blast(id(7), nameOf(k, 'Haze'), K.base, K.blast[0], K.cloud.hurts, { 1: u32(0), 7: text('') })] : [])]; })];
}
export const strikeItems = (d, zAt) => pointsOf(d).map((p, i) => { const at = [p.at[0], p.at[1], zAt(...p.at) + 0.05]; return { preset: FIRST + i, node: 1870201 + i, pos: at, points: [at] }; });
export const isStrike = (preset) => preset >= FIRST && preset < FIRST + 60;
// 29 Dec: the game puts an object to sleep after a second with no player near (field 22 of PhysicalGameObjDef). A flash or a sound that sleeps may never be seen or heard, so nothing of an effect sleeps
export function awake(record) {
  const b = Buffer.from(record), go = (s, e) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), end = p + 8 + (raw & 0x7fffffff); if (end > e) return; if (t === 0x363d5ee9) { for (let q = p + 8; q + 2 <= end; q += 2 + b[q + 1]) if (b[q] === 22) b[q + 2] = 0; } else if (raw >>> 31) go(p + 8, end); p = end; } };
  go(0, b.length); return b;
}
