// rocket-rain.mjs (29 Dec 2026, the owner: "is it possible to use missiles from the MRLS as a bombardment from the game?"). It works in the game as it is sold: nobody downloads anything.
// Every place is a spawner of the map's own, as in the ion storm (ion-storm.mjs). Its object plays a film: a text file for the game's own script Test_Cinematic.
//   the salvo   a small model of ours without a picture of its own. It has a bone for every rocket, and on each hangs the rocket of the game with its smoke trail (ag_rocketl). The bones slide
//               down a straight line, one behind the other, so the rockets come in one after another. Behind the ground they go on: a rocket that stopped there would go on smoking
//   the hits    more bones, still, each on the ground where a rocket comes down. There the film puts the burst everybody sees and hears, and the blast that hurts
// Learned on the way:
//   Explosion_GDI_MRLS is the launcher itself blowing up, with its tracks flying about. The rockets of the MRLS burst as Explosion_Rocket_Heavy: 100 damage, 8 m around
//   the hits lie in a ring, further from the middle than a blast reaches: the object that plays the film stands there, and a film without its object stops
//   the model carries a box named BOUNDINGBOX that holds the ground too: the game draws a model only while its box is in view, and the rockets start 200 m up
//   a blast and a sound a script makes reach the player who runs the game only. So the burst is an object of our own, with a sound of its own, and the blast has none
import { definitions } from './vaults.mjs';
import { changed } from './tank-gate.mjs';

export const RULE = { rockets: 16, speed: 62, dive: 48, whistle: 0.6, hit: 4.2, gap: 0.22, end: 3, blast: 8, ring: [9.5, 16], reach: 24, first: 40, apart: 22, vary: 40, rate: 30 };
const FIRST = 82059801, BLAST = 82059861, BURST = 82059862, CALL = 82059864, PHYS = 82059866, NONE = 82059867, NOBODY = 81960033, BANG = [163842200, 163842201], WHISTLE = 163841607, FIERY = 'always\\explosions\\fiery_explosions\\ag_fiery_ex10.w3d';
export const NAMES = { blast: 'Rocket_Rain_Blast', burst: ['Rocket_Rain_Burst_1', 'Rocket_Rain_Burst_2'], call: 'Rocket_Rain_Incoming', rocket: 'AG_ROCKETL' };
export const two = (i) => String(i + 1).padStart(2, '0'), u32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeUInt32LE(x >>> 0, i * 4)); return b; }, f32 = (...v) => { const b = Buffer.alloc(4 * v.length); v.forEach((x, i) => b.writeFloatLE(x, i * 4)); return b; }, text = (s) => Buffer.from(s + '\0', 'latin1');
export const fileOf = (i) => 'rocketrain' + two(i) + '.txt', modelOf = (i) => 'RRAIN' + two(i), hitAt = (k) => RULE.hit + RULE.gap * k, long = (p) => hitAt((p?.hits?.length ?? RULE.rockets) - 1) + RULE.end;
// design.rocket_rain: [{ at: [x, y], wait, from: [x, y] the way the rockets fly, hits: [[x, y] from the middle, ...] }]
export const pointsOf = (d) => d?.rocket_rain ?? [];
const round = (d) => pointsOf(d).length * RULE.apart + RULE.first;

export function film(p, i) {
  const t = (s) => (p.wait + s).toFixed(2), m = modelOf(i), l = ['; rocket rain: one salvo. Times are seconds', t(0) + ' Create_Object, 1, "' + m + '"', t(0) + ' Play_Animation, 1, "' + m + '.' + m + '", 0', t(RULE.whistle) + ' Create_Real_Object, 2, "' + NAMES.call + '"'];
  p.hits.forEach((_, k) => l.push(t(hitAt(k)) + ' Create_Real_Object, ' + (3 + k) + ', "' + NAMES.burst[k % 2] + '", 1, "HIT' + (k + 1) + '"', t(hitAt(k)) + ' Create_Explosion, "' + NAMES.blast + '", 1, "HIT' + (k + 1) + '"'));
  for (let s = 1; s <= 2 + p.hits.length; s++) l.push(t(long(p)) + ' Destroy_Object, ' + s); return l.concat('').join('\r\n');
}
// ---- the model
export const chunk = (t, body, c = false) => { const d = Buffer.isBuffer(body) ? body : Buffer.concat(body); return Buffer.concat([u32(t, (d.length | (c ? 0x80000000 : 0)) >>> 0), d]); }, str = (s, n) => { if (s.length >= n) throw new Error('name too long: ' + s); const b = Buffer.alloc(n); b.write(s, 'latin1'); return b; };
export const box = (name, c, e) => chunk(0x740, [u32(0x00010000, 1), str(name + '.BOUNDINGBOX', 32), Buffer.from([0x9a, 0xd7, 0xe5, 0]), f32(...c, ...e)]), hlod = (name, borrowed, what = NAMES.rocket) => chunk(0x700, [chunk(0x701, [u32(0x00010000, 1), str(name, 16), str(name, 16)]), chunk(0x702, [chunk(0x703, [u32(1), f32(3.4028234663852886e38)]), chunk(0x704, [u32(0), str(name + '.BOUNDINGBOX', 32)])], true), ...(borrowed.length ? [chunk(0x705, [chunk(0x703, [u32(borrowed.length), f32(3.4028234663852886e38)]), ...borrowed.map((b) => chunk(0x704, [u32(b[0] ?? b), str(b[1] ?? what, 32)]))], true)] : [])], true);
export const tree = (name, bones) => chunk(0x100, [chunk(0x101, [u32(0x00040001), str(name, 16), u32(bones.length + 1), f32(0, 0, 0)]), chunk(0x102, [['ROOTTRANSFORM', -1, [0, 0, 0], [0, 0, 0, 1]], ...bones.map(([n, at, q, up = 0]) => [n, up, at, q])].map(([n, up, at, q]) => { const u = Buffer.alloc(4); u.writeInt32LE(up); return Buffer.concat([str(n, 16), u, f32(...at, 0, 0, 0, ...q)]); })), chunk(0x103, Array.from({ length: bones.length + 1 }, () => f32(1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0)))], true);
// the turn that points +x, the nose of a rocket, along its way down
export function noseDown([hx, hy], dive = RULE.dive) { const y = Math.atan2(hy, hx) / 2, p = dive * Math.PI / 360, [cy, sy, cp, sp] = [Math.cos(y), Math.sin(y), Math.cos(p), Math.sin(p)]; return [-sy * sp, cy * sp, sy * cp, cy * cp]; }
// rise(k): how high the ground lies where rocket k comes down, over the middle of the place
export function salvoFile(p, i, rise = () => 0) {
  const m = modelOf(i), q = noseDown(p.from), n = p.hits.length, ground = p.hits.map(([x, y], k) => [x, y, rise(k)]), frames = Math.ceil(long(p) * RULE.rate) + 1, last = frames - 1;
  const bones = [...ground.map((g, k) => ['ROCKET' + (k + 1), g, q]), ...ground.map((g, k) => ['HIT' + (k + 1), g, [0, 0, 0, 1]])];
  const slide = (k) => chunk(0x282, [u32(2), Buffer.from([k + 1, 0, 1, 0]), u32(0), f32(-RULE.speed * hitAt(k)), u32(last), f32(RULE.speed * (last / RULE.rate - hitAt(k)))]);   // along its own nose: 0 is the ground. In the 4 bytes the numbers are 0, 1 and 2 for x, y and z. 7, 8 and 9 are in the file format too, but the game skips those without a word: until 31 Dec nothing of this fell or flew, only the bursts were seen
  const anim = chunk(0x280, [chunk(0x281, [u32(0x00000001), str(m, 16), str(m, 16), u32(frames), Buffer.from([RULE.rate, 0, 0, 0])]), ...ground.map((_, k) => slide(k))], true), far = Math.cos(RULE.dive * Math.PI / 180) * 90, high = Math.sin(RULE.dive * Math.PI / 180) * 90;
  return { name: m.toLowerCase() + '.w3d', data: Buffer.concat([tree(m, bones), anim, box(m, [-p.from[0] * far / 2, -p.from[1] * far / 2, high / 2 - 2], [far / 2 + 16, far / 2 + 16, high / 2 + 4]), hlod(m, ground.map((_, k) => k + 1))]) };
}
export const rainFiles = (d, zAt) => (pointsOf(d).length ? [{ name: 'rrnone.w3d', data: Buffer.concat([tree('RRNONE', []), box('RRNONE', [0, 0, 1], [1, 1, 1]), hlod('RRNONE', [])]) }, ...pointsOf(d).flatMap((p, i) => { const z = zAt(...p.at); return [{ name: fileOf(i), data: Buffer.from(film(p, i), 'latin1') }, salvoFile(p, i, (k) => zAt(p.at[0] + p.hits[k][0], p.at[1] + p.hits[k][1]) - z)]; })] : []);
export const rainSpawners = (d) => pointsOf(d).map((p, i) => ({ name: 'Rocket_Rain_' + two(i), id: FIRST + i, pool: [NOBODY], respawn: Math.max(10, (p.round ?? round(d)) - p.wait - long(p)), vary: p.round ? 4 : RULE.vary, scripts: [['Test_Cinematic', fileOf(i)]] }));
export function rainDefs(d) {
  if (!pointsOf(d).length) return []; const { b, byId, byName } = definitions(), get = (n) => { const r = byId.get(typeof n === 'number' ? n : byName.get(n)); if (!r) throw new Error('rocket rain: the game has no ' + n); return r; }, mark = (n) => u32(0x0b510000 + n * 16);
  const looks = (n, id, file) => changed(b, get(327820052), { 0x100100: mark(n), 0x100: { 1: u32(id) }, 0x55ffe08: { 1: text(file) }, 0x1f4ade72: { 2: text('') } }), thing = (n, id, name, look, wav) => changed(b, get('Beacon_Ion_Cannon_Anim_Post'), { 0x100100: mark(n), 0x100: { 1: u32(id), 3: text(name) }, 0x363d5ee9: { 18: u32(look) }, 0x18ea3426: { 1: u32(wav), 2: text('ROOTTRANSFORM') } });
  return [looks(1, PHYS, FIERY), looks(2, NONE, 'tiles\\rrnone.w3d'), thing(3, BURST, NAMES.burst[0], PHYS, BANG[0]), thing(4, BURST + 1, NAMES.burst[1], PHYS, BANG[1]), thing(5, CALL, NAMES.call, NONE, WHISTLE), changed(b, get('Explosion_Rocket_Heavy'), { 0x100100: mark(6), 0x100: { 1: u32(BLAST), 3: text(NAMES.blast) }, 0x33c0355: { 2: u32(0) } })];
}
export const rainItems = (d, zAt) => pointsOf(d).map((p, i) => { const at = [p.at[0], p.at[1], zAt(...p.at) + 0.05]; return { preset: FIRST + i, node: 1870101 + i, pos: at, points: [at] }; });
export const isRain = (preset) => preset >= FIRST && preset < FIRST + 60;
