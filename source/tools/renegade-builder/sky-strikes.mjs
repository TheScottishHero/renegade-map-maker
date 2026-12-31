// sky-strikes.mjs (29 Dec 2026, the owner: "a section for map effects ... what else can we make that has damage map wide", "has to be in the map itself").
// Four more things that come down on a map, made as the rocket bombardment is (rocket-rain.mjs, read that first): a spawner of the map's own plays a film for the game's own script
// Test_Cinematic. Everything is in the .mix, and every model and sound but our own small skeletons is the game's: nobody downloads anything.
//   meteor     rocks that burn, one after another, each with a wide blast
//   gas        shells with Tiberium gas: the cloud stays where it burst and hurts whoever walks through it, soldiers most
//   airstrike  the A-10 of the game flies over in a straight line and lays six bombs along the ground. A bomb leaves the plane as fast as the plane flies, so the plane is right above it when it hits
//   barrage    artillery: shells that walk over the field, one after another in a line
//   napalm     the A-10 lays a strip of fire. It burns for a while and closes that way
//   eruption   the ground breaks open and lets out Tiberium gas, which stays for most of a minute
//   volcano    lava bombs thrown up out of the ground; they come down all round
//   quake      an earthquake: the ground shakes and rocks fall
//   mines      a plane scatters mines. Whoever steps on one is blown up; what is left blows up by itself after a while
//   supply     a plane drops crates on parachutes: armour, health and a weapon for whoever is first. It hurts nobody
//   nuke       the missile of the nuclear beacon, its mushroom cloud, and one big blast. Seldom, with seven seconds of warning
// Learned on the way: the hits stay further from the middle than a blast reaches (the object that plays the film stands there); the missile of the beacon is a film of its own (104 pictures, 15 a
// second), hung on a bone with Attach_To_Bone; Shake_Camera is felt within 100 m of the object it names
import { definitions } from './vaults.mjs';
import { changed } from './tank-gate.mjs';
import { box, chunk, hlod, noseDown, tree, two } from './rocket-rain.mjs';

const FIRST = 82059301, DEFS = 82059361, MORE = 82059501, NOBODY = 81960033, G = 9.81;
// blast: metres and damage at its middle; ring: how far from the middle the hits lie; apart: seconds between two of a kind on the map; space: metres between two places
export const KINDS = {
  meteor: { says: 'a meteor shower', one: 'burning meteors', n: 3, speed: 46, dive: 58, warn: 1.2, hit: 5, gap: 1.3, end: 3, blast: [12, 200], base: 'Explosion_Shell_Artillery', ring: [14, 18], apart: 32, first: 45, places: 8, space: 44, hang: ['DSP_ROCK3', 'e_VolFire', 'e_LavBallFire_1'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex16.w3d', 2234], call: 163841607, shake: [0.35, 0.8] },
  gas: { says: 'Tiberium gas shells', one: 'gas shells', n: 4, speed: 62, dive: 52, warn: 0.6, hit: 4.2, gap: 0.7, end: 14, blast: [6, 30], base: 'Explosion_Barrel_Toxic', ring: [9, 13], apart: 34, first: 55, places: 8, space: 36, hang: ['AG_ROCKETL'], burst: ['always\\explosions\\ag_chemwar_exp1.w3d', 163849518], call: 163841607, cloud: { hurts: 9, every: 1.5, for: 12 } },
  airstrike: { says: 'air strikes', one: 'bombs from an A-10', n: 6, speed: 62, alt: 75, over: 7, end: 5, blast: [9, 150], base: 'Explosion_Shell_Artillery', line: [-26, -18.5, -11, 11, 18.5, 26], apart: 45, first: 50, places: 6, space: 50, hang: ['W_A-10BOMB'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex12.w3d', 163842200], call: 163842231, engine: 2600, shake: [0.2, 1.4] },
  barrage: { says: 'artillery barrages', one: 'a line of eight shells', n: 8, speed: 75, dive: 62, warn: 0.4, hit: 3.8, gap: 0.55, end: 3, blast: [7, 120], base: 'Explosion_Shell_Artillery', line: [-35, -25, -15, -5, 5, 15, 25, 35], side: 8.5, apart: 34, first: 45, places: 8, space: 46, hang: ['AG_ROCKETL'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex10.w3d', 163842201], call: 163841607, shake: [0.2, 0.5] },
  napalm: { says: 'napalm runs', one: 'a strip of fire from an A-10', n: 7, speed: 62, alt: 75, over: 7, end: 15, blast: [5.5, 60], base: 'Explosion_Shell_Artillery', line: [-21, -14, -7, 0, 7, 14, 21], side: 7, apart: 48, first: 60, places: 6, space: 50, hang: ['W_A-10BOMB'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex16.w3d', 2234], call: 163842231, engine: 2600, cloud: { hurts: 14, every: 1, for: 14, what: 'the fire burns', look: [['e_19_fire5', [0, 0, 0.4]], ['e_19_fire5', [2.6, 1, 0.2]], ['e_19_fire5', [-2.4, 1.6, 0.2]], ['e_19_smoke1', [0, -1.6, 1]]], sound: 163840819 } },
  eruption: { says: 'Tiberium eruptions', one: 'a crack that lets out Tiberium gas', n: 5, warn: 0.1, hit: 3, gap: 0.45, end: 46, blast: [6, 25], base: 'Explosion_Barrel_Toxic', ring: [7.5, 11], apart: 50, first: 70, places: 4, space: 70, burst: ['always\\explosions\\ag_chemwar_exp1.w3d', 163849518], call: 163840322, rumble: [0.3, 2.6], cloud: { hurts: 9, every: 2, for: 45 } },
  volcano: { says: 'volcano eruptions', one: 'lava bombs out of the ground', n: 8, lob: 34, fly: 3.1, warn: 0.1, hit: 5, gap: 0.4, end: 4, blast: [7, 110], base: 'Explosion_Shell_Artillery', ring: [11, 30], apart: 45, first: 60, places: 4, space: 80, hang: ['DSP_ROCK3', 'e_LavBallFire_1'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex16.w3d', 163841606], call: 163841605, rumble: [0.4, 3], smoke: 'e_volc-smoke' },
  quake: { says: 'earthquakes', one: 'a quake with falling rocks', n: 6, speed: 26, dive: 84, warn: 0.1, hit: 3, gap: 0.8, end: 3, blast: [5, 90], base: 'Explosion_Shell_Artillery', ring: [8, 15], apart: 55, first: 80, places: 6, space: 60, cliff: true, hang: ['DSP_ROCK3'], burst: ['always\\explosions\\ag_0_rockexp01.w3d', 2637], call: 163840322, rumble: [0.7, 7] },
  mines: { says: 'mine drops', one: 'seven mines from a plane', n: 7, speed: 62, alt: 75, over: 7, end: 55, blast: [6, 110], base: 'Explosion_Mine_Proximity_01', line: [-24, -16, -8, 0, 8, 16, 24], side: 8, weave: [0, 5, 1, 6, 2, 5, 0], apart: 60, first: 50, places: 6, space: 50, hang: ['W_A-10BOMB'], burst: ['always\\explosions\\fiery_explosions\\ag_fiery_ex10.w3d', 163842200], call: 163842231, engine: 2600, stay: 45 },
  supply: { says: 'supply drops', one: 'three crates on parachutes', n: 3, speed: 50, alt: 75, over: 8, sink: 9, plane: 'V_NOD_CARGOP_SM', end: 70, blast: [0, 0], line: [-9, 0, 9], side: 0, apart: 80, first: 40, places: 2, space: 60, burst: [null, 163841602], call: 163841601, engine: 2600, gives: [['POW_Armor_100'], ['POW_Health_100'], ['POW_RocketLauncher_Player', 'POW_Chaingun_Player', 'POW_RepairGun_Player', 'POW_SniperRifle_Player', 'POW_GrenadeLauncher_Player', 'POW_LaserRifle_Player']], stay: 60 },
  nuke: { says: 'nuclear strikes', one: 'a nuclear missile', n: 1, hit: 6.87, warn: 0.1, end: 6, blast: [26, 600], base: 'Explosion_NukeBeacon', ring: [31, 31], apart: 120, first: 100, places: 4, space: 90, burst: [null, 163849351], call: 163849350, shake: [0.9, 3] },
};
// the first four kept the numbers they had before 31 Dec
const ORDER = ['meteor', 'gas', 'airstrike', 'nuke', 'barrage', 'napalm', 'eruption', 'volcano', 'quake', 'mines', 'supply'], idOf = (kind, k) => { const i = ORDER.indexOf(kind); return (i < 4 ? DEFS + i * 8 : MORE + (i - 4) * 8) + k; }, cap = (s) => s[0].toUpperCase() + s.slice(1);
export const nameOf = (kind, part) => 'Sky_' + cap(kind) + '_' + part;   // Blast, Burst, Call, Cloud, Engine
export const fall = (K) => (K.sink ? K.alt / K.sink : Math.sqrt(2 * K.alt / G)), TOUCHED = 1000000025;   // the game's own message: somebody walked into it (CUSTOM_EVENT_POWERUP_GRANTED)
// where the hits lie, along the way it flies (w) or in a ring round the middle
export function hitsOf(kind, w, s = 0) { const K = KINDS[kind]; if (K.line) return K.line.map((v, k) => { const o = (K.side ?? 0) + (K.weave?.[k] ?? 0); return [v * w[0] - o * w[1], v * w[1] + o * w[0]]; }); return Array.from({ length: K.n }, (_, k) => { const a = s * 6.28 + k * 2 * Math.PI / K.n + 0.2 * Math.sin(k * 2.4), r = K.ring[0] + (K.ring[1] - K.ring[0]) * ((k * 0.618 + s) % 1); return [r * Math.cos(a), r * Math.sin(a)]; }); }
export const hitAt = (kind, k) => { const K = KINDS[kind]; return K.sink ? +(K.over + K.line[k] / K.speed + fall(K)).toFixed(3) : K.alt ? +(K.over + K.line[k] / K.speed).toFixed(3) : K.hit + (K.gap ?? 0) * k; };
// a mine blows up long after it came down
export const blastAt = (kind, k) => +(hitAt(kind, k) + (KINDS[kind].stay && KINDS[kind].base ? KINDS[kind].stay + k * 0.6 : 0)).toFixed(3);
export const long = (kind) => hitAt(kind, KINDS[kind].n - 1) + KINDS[kind].end;
export const reach = (kind) => { const K = KINDS[kind]; return Math.max(...hitsOf(kind, [1, 0]).map(([x, y]) => Math.hypot(x, y)), K.ring?.[1] ?? 0) + K.blast[0]; };
// design.sky_strikes: [{ kind, at: [x, y], wait, from: [x, y] the way it flies, hits: [[x, y] from the middle, ...] }]
export const pointsOf = (d) => d?.sky_strikes ?? [];
export const fileOf = (i) => 'skystrike' + two(i) + '.txt', modelOf = (i) => 'SKYST' + two(i);
const round = (d, kind) => pointsOf(d).filter((p) => p.kind === kind).length * KINDS[kind].apart + KINDS[kind].first;
const u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; }, text = (s) => Buffer.from(s + '\0', 'latin1');

export function film(p, i) {
  const K = KINDS[p.kind], m = modelOf(i), out = [], at = (s, l) => out.push([+(p.wait + s).toFixed(2), l]), end = long(p.kind), N = (part) => '"' + nameOf(p.kind, part) + '"'; let slot = 1; const last = [1];
  const make = (s, what, bone, till = end) => { at(s, 'Create_Real_Object, ' + ++slot + ', ' + N(what) + (bone ? ', 1, "' + bone + '"' : '')); at(till, 'Destroy_Object, ' + slot); return slot; };
  at(0, 'Create_Object, 1, "' + m + '"'); at(0, 'Play_Animation, 1, "' + m + '.' + m + '", 0');
  make(K.sink ? K.over : K.alt ? hitAt(p.kind, 0) - 3 : K.warn, 'Call'); if (K.rumble) for (let s = 0.1; s < Math.max(2, hitAt(p.kind, K.n - 1)); s += K.rumble[1]) at(s, 'Shake_Camera, 1, ' + K.rumble.join(', ')); if (K.engine) { const e = make(0.1, 'Engine', 'PLANE'); at(0.1, 'Attach_To_Bone, ' + e + ', 1, "PLANE"'); }
  if (p.kind === 'nuke') { const a = ++slot, b = ++slot; at(0, 'Create_Object, ' + a + ', "XG_AG_Nuke"'); at(0, 'Attach_To_Bone, ' + a + ', 1, "HIT1"'); at(0, 'Play_Animation, ' + a + ', "Nuke_Missle.Nuke_Missle", 0'); at(K.hit, 'Destroy_Object, ' + a); at(K.hit, 'Create_Object, ' + b + ', "XG_AG_Nukecloud"'); at(K.hit, 'Attach_To_Bone, ' + b + ', 1, "HIT1"'); at(K.hit, 'Play_Animation, ' + b + ', "Nuke_cloud.Nuke_cloud", 0'); at(K.hit + 5, 'Destroy_Object, ' + b); }
  if (K.sink) p.hits.forEach((_, k) => { const t = hitAt(p.kind, k), g = K.gives[k], c = ++slot; at(t, 'Create_Real_Object, ' + c + ', "' + g[(i + k) % g.length] + '", 1, "HIT' + (k + 1) + '"'); at(t + K.stay, 'Destroy_Object, ' + c); make(t, 'Burst', 'HIT' + (k + 1), t + 4); });
  // a mine is a thing to pick up, and picking it up is what sets it off. It must lie still before the script is put on it: the blast comes where it lay then
  else if (K.stay) p.hits.forEach((_, k) => { const t = hitAt(p.kind, k), b = 'HIT' + (k + 1), c = ++slot, off = t + K.stay + k * 0.6; at(t, 'Create_Real_Object, ' + c + ', ' + N('Cloud') + ', 1, "' + b + '"'); at(t + 0.1, 'Attach_Script, ' + c + ', "M00_Explosion_Create_RMV", "0,1,' + TOUCHED + ',0,' + nameOf(p.kind, 'Blast') + ',0 0 0,0"'); at(off, 'Destroy_Object, ' + c); make(off, 'Burst', b); at(off, 'Create_Explosion, ' + N('Blast') + ', 1, "' + b + '"'); });
  else p.hits.forEach((_, k) => { const t = hitAt(p.kind, k), b = 'HIT' + (k + 1); make(t, 'Burst', b); at(t, 'Create_Explosion, ' + N('Blast') + ', 1, "' + b + '"'); if (K.shake && (k === 0 || K.gap)) at(t, 'Shake_Camera, 1, ' + K.shake.join(', ')); if (K.cloud) { make(t + 0.2, 'Cloud', b, t + K.cloud.for); for (let s = K.cloud.every; s < K.cloud.for; s += K.cloud.every) at(t + s, 'Create_Explosion, ' + N('Haze') + ', 1, "' + b + '"'); } });
  at(end, 'Destroy_Object, 1'); return ['; ' + K.says + '. Times are seconds', ...out.map((l, k) => [...l, k]).sort((a, b) => a[0] - b[0] || a[2] - b[2]).map(([t, l]) => t.toFixed(2) + ' ' + l), ''].join('\r\n');
}
// ---- the model: a skeleton of ours; what hangs on it is the game's. rise(k): how high the ground lies under hit k over the middle
const RATE = 30, turn = ([x, y]) => { const a = Math.atan2(y, x) / 2; return [0, 0, Math.sin(a), Math.cos(a)]; }, DOWN = [0, Math.sin(0.35), 0, Math.cos(0.35)];
const line = (bone, type, keys) => chunk(0x282, [u32(keys.length), Buffer.from([bone, 0, 1, type]), ...keys.flatMap(([t, v]) => [u32(Math.round(t * RATE)), f32(v)])]);   // type: 0 along its own x, 2 up; the numbers are 0, 1 and 2 for x, y and z. 7, 8 and 9 are in the file format too, but the game skips those without a word: until 31 Dec nothing of this fell or flew, only the bursts were seen
export function strikeFile(p, i, rise = () => 0) {
  const K = KINDS[p.kind], m = modelOf(i), end = long(p.kind), frames = Math.ceil(end * RATE) + 1, last = (frames - 1) / RATE, ground = p.hits.map(([x, y], k) => [x, y, rise(k)]), hits = ground.map((g, k) => ['HIT' + (k + 1), g, [0, 0, 0, 1]]);
  let bones = [], lines = [], hang = [], c = [0, 0, 20], e = [60, 60, 40];
  if (K.alt) {
    // the plane, then for every bomb a bone that falls and one on it that points down. The bomb goes with the plane, inside it, until it is let go
    const q = turn(p.from), x = (t) => K.speed * (t - K.over), T = fall(K), aside = (v) => [-v * p.from[1], v * p.from[0]], sideOf = (k) => p.hits[k][1] * p.from[0] - p.hits[k][0] * p.from[1], S = aside((K.side ?? 0) * Math.sign(sideOf(0) || 1)); bones = [['PLANE', [S[0], S[1], K.alt], q]]; lines = [line(1, 0, [[0, x(0)], [last, x(last)]])]; hang = [[1, K.plane ?? 'VF_GDI A10']];
    ground.forEach((g, k) => { const b = bones.length + 1, hit = hitAt(p.kind, k), go = hit - T; const o = aside(sideOf(k));   // read from the hits: on the other half of the map the strip lies on the other side of the plane's way
      if (K.sink) { bones.push(['BOMB' + (k + 1), [o[0], o[1], 0], q], ['BOMBN' + (k + 1), [0, 0, 1], [0, 0, 0, 1], b]); hang.push([b + 1, 'X5D_PARACHUTE'], [b + 1, 'O_CRATE_MD']); lines.push(line(b, 0, [[0, x(0)], [go, K.line[k] - 8], [hit, K.line[k]], [last, K.line[k]]]), line(b, 2, [[0, K.alt], [go, K.alt], [hit, g[2]], [hit + 1, g[2] - 12], [last, g[2] - 12]])); return; }
      bones.push(['BOMB' + (k + 1), [o[0], o[1], 0], q], ['BOMBN' + (k + 1), [0, 0, 0], DOWN, b]); hang.push([b + 1, K.hang[0]]);
      lines.push(line(b, 0, [[0, x(0)], [hit, K.line[k]], [last, K.line[k]]]), line(b, 2, [[0, K.alt], [go, K.alt], ...[1, 2, 3, 4, 5, 6, 7].map((s) => [go + T * s / 8, K.alt - (K.alt - g[2]) * (s / 8) ** 2]), [hit, g[2]], [hit + 0.2, g[2] - 12], [last, g[2] - 12]])); });
    const far = K.speed * K.over + 12; c = [0, 0, K.alt / 2]; e = [far, far, K.alt / 2 + 8];
  } else if (K.lob) {
    // thrown up out of the middle: along its own way over the ground evenly, up and down as a thing that is thrown
    ground.forEach((g, k) => { const b = bones.length + 1, hit = hitAt(p.kind, k), go = hit - K.fly, far = Math.hypot(g[0], g[1]); bones.push(['LAVA' + (k + 1), [0, 0, 0], turn(g)]); for (const h of K.hang) hang.push([b, h]);
      lines.push(line(b, 0, [[0, 0], [go, 0], [hit, far], [last, far]]), line(b, 2, [[0, -12], [go - 0.1, -12], [go, -1], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => { const u = s / 10; return [go + K.fly * u, 4 * K.lob * u * (1 - u) + g[2] * u]; }), [hit, g[2]], [hit + 0.2, g[2] - 12], [last, g[2] - 12]])); });
    if (K.smoke) { bones.push(['SMOKE', [0, 0, 0], [0, 0, 0, 1]]); hang.push([bones.length, K.smoke]); } c = [0, 0, K.lob / 2]; e = [K.ring[1] + 10, K.ring[1] + 10, K.lob / 2 + 14];
  } else if (K.hang) {
    const q = noseDown(p.from, K.dive), dive = K.dive * Math.PI / 180, far = Math.cos(dive) * 100, high = Math.sin(dive) * 100; bones = ground.map((g, k) => ['FALL' + (k + 1), g, q]); hang = ground.flatMap((_, k) => K.hang.map((h) => [k + 1, h]));
    lines = ground.map((_, k) => line(k + 1, 0, [[0, -K.speed * hitAt(p.kind, k)], [last, K.speed * (last - hitAt(p.kind, k))]])); c = [-p.from[0] * far / 2, -p.from[1] * far / 2, high / 2 - 2]; e = [far / 2 + 20, far / 2 + 20, high / 2 + 4];
  }
  bones.push(...hits); const anim = chunk(0x280, [chunk(0x281, [u32(1), Buffer.concat([Buffer.from(m), Buffer.alloc(16 - m.length)]), Buffer.concat([Buffer.from(m), Buffer.alloc(16 - m.length)]), u32(frames), Buffer.from([RATE, 0, 0, 0])]), ...lines], true);
  return { name: m.toLowerCase() + '.w3d', data: Buffer.concat([tree(m, bones), anim, box(m, c, e), hlod(m, hang)]) };
}
const small = (name, hang) => ({ name: name.toLowerCase() + '.w3d', data: Buffer.concat([tree(name, hang.map(([, at], k) => ['B' + (k + 1), at, [0, 0, 0, 1]])), box(name, [0, 0, 2], [6, 6, 5]), hlod(name, hang.map(([what], k) => [k + 1, what]))]) });
// 31 Dec: the gas was one puff of half a metre, in a cloud that hurts at 6 m. It is as wide as it hurts now
const MIST = [[0, 0], [3, 1], [-2.6, 2], [0.8, -3.2], [-3, -2], [2.6, 3.4], [3.6, -2.4]], GASES = [...MIST.map(([x, y]) => ['e_tib_low-mist', [x, y, 0.4]]), ...MIST.slice(0, 5).map(([x, y]) => ['E_DSP_TibGas', [x * 0.8, y * 0.8, 0.3]])], cloudOf = (kind) => (KINDS[kind].cloud?.look ? 'SKY' + kind.slice(0, 6).toUpperCase() : 'SKYGAS');
// a mine: a bomb with its nose in the ground. The box is what a player has to touch
const mineFile = () => { const m = 'SKYMINE'; return { name: 'skymine.w3d', data: Buffer.concat([tree(m, [['B1', [0, 0, 0.5], [0, Math.SQRT1_2, 0, Math.SQRT1_2]]]), box(m, [0, 0, 0.8], [1.1, 1.1, 0.9]), hlod(m, [[1, 'W_A-10BOMB']])]) }; };
export const strikeFiles = (d, zAt) => (pointsOf(d).length ? [small('SKYNONE', []), ...(pointsOf(d).some((p) => KINDS[p.kind].stay && !KINDS[p.kind].sink) ? [mineFile()] : []), ...[...new Set(pointsOf(d).filter((p) => KINDS[p.kind].cloud).map((p) => cloudOf(p.kind)))].map((n) => small(n, ORDER.map((k) => KINDS[k]).find((K) => K.cloud?.look && cloudOf(ORDER.find((k) => KINDS[k] === K)) === n)?.cloud.look ?? GASES)), ...pointsOf(d).flatMap((p, i) => { const z = zAt(...p.at); return [{ name: fileOf(i), data: Buffer.from(film(p, i), 'latin1') }, strikeFile(p, i, (k) => zAt(p.at[0] + p.hits[k][0], p.at[1] + p.hits[k][1]) - z)]; })] : []);
export const strikeSpawners = (d) => pointsOf(d).map((p, i) => ({ name: 'Sky_Strike_' + two(i), id: FIRST + i, pool: [NOBODY], respawn: Math.max(10, (p.round ?? round(d, p.kind)) - p.wait - long(p.kind)), vary: p.round ? 4 : KINDS[p.kind].apart, scripts: [['Test_Cinematic', fileOf(i)]] }));
export function strikeDefs(d) {
  const kinds = ORDER.filter((k) => pointsOf(d).some((p) => p.kind === k)); if (!kinds.length) return [];
  const { b, byId, byName } = definitions(), get = (n) => { const r = byId.get(typeof n === 'number' ? n : byName.get(n)); if (!r) throw new Error('sky strikes: the game has no ' + n); return r; }; let n = 0; const mark = () => u32(0x0b520000 + ++n * 16);
  const looks = (id, file) => changed(b, get(327820052), { 0x100100: mark(), 0x100: { 1: u32(id) }, 0x55ffe08: { 1: text(file) }, 0x1f4ade72: { 2: text('') } }), thing = (id, name, look, wav) => changed(b, get('Beacon_Ion_Cannon_Anim_Post'), { 0x100100: mark(), 0x100: { 1: u32(id), 3: text(name) }, 0x363d5ee9: { 18: u32(look) }, 0x18ea3426: { 1: u32(wav), 2: text('ROOTTRANSFORM') } });
  const blast = (id, name, base, far, much, more = {}) => changed(b, get(base), { 0x100100: mark(), 0x100: { 1: u32(id), 3: text(name) }, 0x33c0355: { 2: u32(0), 3: f32(far), 4: f32(much), ...more } }), none = DEFS + 32;
  // the health of the game without the health: taken by whoever touches it, always, without a sound or a turn of its own. Field 18 is two things there: 4 bytes the look, 1 byte "always"
  const mine = (id, name, look) => { const q = changed(b, get('POW_Health_025'), { 0x100100: mark(), 0x100: { 1: u32(id), 3: text(name) }, 0x363d5ee9: { 6: f32(0), 14: u32(0), 15: text('') } }), go = (s, e) => { for (let a = s; a + 8 <= e;) { const t = q.readUInt32LE(a), raw = q.readUInt32LE(a + 4), end = a + 8 + (raw & 0x7fffffff); if (t === 0x363d5ee9) for (let i = a + 8; i + 2 <= end; i += 2 + q[i + 1]) { if (q[i] === 18) { if (q[i + 1] === 4) q.writeUInt32LE(look, i + 2); else q[i + 2] = 1; } } else if (raw >>> 31) go(a + 8, end); a = end; } }; go(0, q.length); return q; };
  return [looks(none, 'tiles\\skynone.w3d'), ...kinds.flatMap((k) => { const K = KINDS[k], id = (j) => idOf(k, j); return [...(K.burst[0] ? [looks(id(0), K.burst[0])] : []), thing(id(1), nameOf(k, 'Burst'), K.burst[0] ? id(0) : none, K.burst[1]), thing(id(2), nameOf(k, 'Call'), none, K.call), ...(K.base ? [blast(id(3), nameOf(k, 'Blast'), K.base, ...K.blast)] : []), ...(k === 'mines' ? [looks(id(5), 'tiles\\skymine.w3d'), mine(id(6), nameOf(k, 'Cloud'), id(5))] : []),
    ...(K.engine ? [thing(id(4), nameOf(k, 'Engine'), none, K.engine)] : []), ...(K.cloud ? [looks(id(5), 'tiles\\' + cloudOf(k).toLowerCase() + '.w3d'), thing(id(6), nameOf(k, 'Cloud'), id(5), K.cloud.sound ?? 163849353), blast(id(7), nameOf(k, 'Haze'), K.base, K.blast[0], K.cloud.hurts, { 1: u32(0), 7: text('') })] : [])]; })];
}
// a strike that is called by a switch or a spot (map-events.mjs) has its film in the map and no spawner in the level: nothing starts it but a player
export const strikeItems = (d, zAt) => pointsOf(d).flatMap((p, i) => { if (p.called) return []; const at = [p.at[0], p.at[1], zAt(...p.at) + 0.05]; return [{ preset: FIRST + i, node: 1870201 + i, pos: at, points: [at] }]; });
export const isStrike = (preset) => preset >= FIRST && preset < FIRST + 60;
// 29 Dec: the game puts an object to sleep after a second with no player near (field 22 of PhysicalGameObjDef). A flash or a sound that sleeps may never be seen or heard, so nothing of an effect sleeps
export function awake(record) {
  const b = Buffer.from(record), go = (s, e) => { for (let p = s; p + 8 <= e;) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), end = p + 8 + (raw & 0x7fffffff); if (end > e) return; if (t === 0x363d5ee9) { for (let q = p + 8; q + 2 <= end; q += 2 + b[q + 1]) if (b[q] === 22) b[q + 2] = 0; } else if (raw >>> 31) go(p + 8, end); p = end; } };
  go(0, b.length); return b;
}
