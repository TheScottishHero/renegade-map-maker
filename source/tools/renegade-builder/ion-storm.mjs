// ion-storm.mjs (29 Dec 2026, the owner: "a neutral ion cannon beam, a storm of ion cannons around the map that does damage time to time, both nod and gdi take damage, but not base
// buildings", "no beeps, just the animations, about 20 in the map, different staggered timings"). It works in the game as it is sold: nobody downloads anything.
// Every strike point is a spawner of the map's own. It makes an object nobody sees, and that object plays a film: a text file in the map, for the game's own script Test_Cinematic.
//   the film: wait -> a beacon stands there, silent -> 4 s later the game's own ion cannon starts to gather -> 10.7 s later (as with a real beacon) the beam, the blast, the shock wave
//   when the film ends its object is gone, and the spawner makes the next one after a time that is a little different each time. So it goes on as long as the game does
// The blast is the last thing that must happen: it may take the film's own object away, and then nothing after it is done
// What the game's own source says (Combat: spawn.cpp, explosion.cpp, scriptcommands.cpp; Scripts: Test_Cinematic.cpp):
//   all spawners start in the same second, so the first wait stands in the film
//   an explosion hurts everything with a body within its reach, soldiers and vehicles, of whichever team when nobody owns it. Base buildings have no body: only a real beacon asks for them
//   a sound a script makes is heard on the server only. A sound that belongs to an object goes to every player: so the shot sits on a strike object of our own
import { definitions } from './vaults.mjs';
import { changed } from './tank-gate.mjs';

export const RULE = { beacon: 4, gather: 10.7, end: 12, reach: 15, first: 30, apart: 15, vary: 40 };
const FIRST = 82059901, BLAST = 82059961, STRIKE = 82059962, NOBODY = 81960033, SHOT = 163842229;
export const NAMES = { gather: 'Beacon_Ion_Cannon_Anim_Pre', strike: 'Ion_Storm_Strike', blast: 'Ion_Storm_Blast', beacon: 'w_ionb_open' };
const two = (i) => String(i + 1).padStart(2, '0'), u32 = (v) => { const b = Buffer.alloc(4); b.writeUInt32LE(v >>> 0); return b; }, text = (s) => Buffer.from(s + '\0', 'latin1');
export const fileOf = (i) => 'ionstorm' + two(i) + '.txt';
// design.ion_storm: [{ at: [x, y], wait }]
export const pointsOf = (d) => d?.ion_storm ?? [];
const round = (d) => pointsOf(d).length * RULE.apart + RULE.first + RULE.beacon + RULE.gather + RULE.end - 5;   // every point strikes once in this many seconds

export const LONG = RULE.beacon + RULE.gather + RULE.end;
export function film({ wait }) {
  const t = (s) => (wait + s).toFixed(2), hit = RULE.beacon + RULE.gather;
  return ['; ion storm: one strike. Times are seconds', t(0) + ' Create_Object, 1, "' + NAMES.beacon + '"', t(RULE.beacon) + ' Create_Real_Object, 2, "' + NAMES.gather + '"', t(hit) + ' Destroy_Object, 1', t(hit) + ' Create_Real_Object, 3, "' + NAMES.strike + '"',
    t(hit) + ' Create_Explosion, "' + NAMES.blast + '", 2, "ROOTTRANSFORM"', t(hit + RULE.end) + ' Destroy_Object, 2', t(hit + RULE.end) + ' Destroy_Object, 3', ''].join('\r\n');
}
export const stormFiles = (d) => pointsOf(d).map((p, i) => ({ name: fileOf(i), data: Buffer.from(film(p), 'latin1') }));
export const stormSpawners = (d) => pointsOf(d).map((p, i) => ({ name: 'Ion_Storm_' + two(i), id: FIRST + i, pool: [NOBODY], respawn: Math.max(10, (p.round ?? round(d)) - p.wait - LONG), vary: p.round ? 4 : RULE.vary, scripts: [['Test_Cinematic', fileOf(i)]] }));
// the strike that everybody hears, and the blast without a second shot for the player who runs the game
export function stormDefs(d) {
  if (!pointsOf(d).length) return []; const { b, byId, byName } = definitions(), get = (n) => { const r = byId.get(byName.get(n)); if (!r) throw new Error('ion storm: the game has no ' + n); return r; };
  return [changed(b, get('Beacon_Ion_Cannon_Anim_Post'), { 0x100100: u32(0x0b500000), 0x100: { 1: u32(STRIKE), 3: text(NAMES.strike) }, 0x18ea3426: { 1: u32(SHOT), 2: text('ROOTTRANSFORM') } }),
    changed(b, get('Explosion_IonCannonBeacon'), { 0x100100: u32(0x0b500010), 0x100: { 1: u32(BLAST), 3: text(NAMES.blast) }, 0x33c0355: { 2: u32(0) } })];
}
export const stormItems = (d, zAt) => pointsOf(d).map((p, i) => { const at = [p.at[0], p.at[1], zAt(...p.at) + 0.05]; return { preset: FIRST + i, node: 1870001 + i, pos: at, points: [at] }; });
export const isStorm = (preset) => preset >= FIRST && preset < FIRST + 60;
export const OWN = { [STRIKE]: NAMES.strike, [BLAST]: NAMES.blast };
