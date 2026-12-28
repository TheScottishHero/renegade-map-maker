// sounds.mjs (27 Dec 2026): what a map sounds like. Before this a finished map had one hum over the Tiberium and was silent everywhere else.
// Each sound is a record the game's makers placed in one of their own maps, moved to our spot: the wave file is on every player's disk, nothing is packed.
// Every sound belongs to something that makes it (wind over open ground, water at a fall, a hum by crystals). Both halves follow the same rules.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { soundObjects } from './lsd-sounds.mjs';
import { baseName } from './finishes.mjs';
const MIXES = fileURLToPath(new URL('../game-data/mixes/', import.meta.url));
// wave -> a map of the game that has it, how far it is heard (m), how loud, and what it is for. Reach and loudness are within what the game itself uses
export const SOUNDS = {
  'wndcold1.wav': ['C&C_Under', 50, 0.09, 'wind over snow'], 'wndcold2.wav': ['C&C_Under', 50, 0.09, 'wind over snow'], 'wndcold3.wav': ['C&C_Under', 50, 0.08, 'wind over snow'], 'wndcold4.wav': ['C&C_Under', 50, 0.09, 'wind over snow'],
  'wndlite1.wav': ['C&C_Field', 50, 0.2, 'light wind over sand and grass'], 'wndmed2.wav': ['M03', 50, 0.2, 'wind on open ground'], 'wndmedhi1.wav': ['C&C_City', 50, 0.2, 'wind between houses and on heights'],
  'wndtunnel1.wav': ['C&C_Under', 30, 0.14, 'the draught in a tunnel'], 'wndtunnel2.wav': ['C&C_Canyon', 30, 0.13, 'the draught in a tunnel'], 'wdrip1.wav': ['C&C_Glacier_Flying', 10, 0.5, 'water dripping in a cave or an old mine'],
  'wndspooky2.wav': ['C&C_Glacier_Flying', 20, 0.4, 'a temple, a tomb, old stones'], 'ambcrick1.wav': ['M01', 15, 0.3, 'crickets in the grass, at dusk and at night'],
  'amb_water_st.wav': ['M04', 45, 0.25, 'running water: a waterfall, a mill'], 'ambgull.wav': ['M03', 50, 0.4, 'gulls where boats are'], 'ambtiberium2.wav': ['C&C_Under', 25, 0.25, 'the hum of Tiberium'],
  'flowing_lava_02.wav': ['M03', 45, 0.6, 'lava and molten metal'], 'mresteam2.wav': ['M03', 20, 0.5, 'steam: a boiler, a cooling tower, a hot spring'], 'amb_flies1.wav': ['M01', 8, 0.4, 'flies on bones and at a sty'],
  'ambdogs1.wav': ['M05', 30, 0.25, 'dogs in their kennels'], 'radior1.wav': ['M01', 10, 0.35, 'a radio set'], 'comm_roommix.wav': ['M03', 14, 0.4, 'the machines of a laboratory or a control room'],
};
const WIND = { snow: ['wndcold1.wav', 'wndcold3.wav', 'wndcold2.wav', 'wndcold4.wav'], desert: ['wndlite1.wav', 'wndmed2.wav'], grass: ['wndlite1.wav'], village: ['wndlite1.wav'], city: ['wndmedhi1.wav'], town: ['wndmedhi1.wav', 'wndlite1.wav'] };
// built things that are heard: wave, how high above its foot, at most so many in each half
const HEARD = [
  [/^rl-(jetty|trawler|sailboat|lifeboat|lighthouse|ferry|boat|fishrack)$/, 'ambgull.wav', 8, 1], [/^rl-(giantribs|dinoskull|pigsty|cattleskull)$/, 'amb_flies1.wav', 1, 2], [/^rl-kennels$/, 'ambdogs1.wav', 1, 1],
  [/^rl-(boiler|cooltower|geyser|forgehammer)$/, 'mresteam2.wav', 2, 2], [/^rl-(radiodesk|radiotruck)$/, 'radior1.wav', 1, 2], [/^rl-lavavent$/, 'flowing_lava_02.wav', 1, 1], [/^rl-(tibcluster|tibtree|tibpump|specimen|reactvat)$/, 'ambtiberium2.wav', 1.5, 3],
  [/^rl-(waterwheel|fountain)$/, 'amb_water_st.wav', 1, 1], [/^rl-(ctrldesk|servers|holotable|labbeam|plasmaball|centrifuge)$/, 'comm_roommix.wav', 1.5, 1],
];
const PLACES = [[/spill|crater|grove/, 'ambtiberium2.wav', 1.5], [/forge/, 'flowing_lava_02.wav', 2], [/temple|tomb/, 'wndspooky2.wav', 3], [/reactor/, 'mresteam2.wav', 3]];
export const MOST = 26;   // in each half

export function soundsFor(d) {
  const out = [], look = LOOK(d), dark = (d.look?.time ?? 'day') !== 'day', far = (list, x, y, g) => list.every((q) => Math.hypot(q[0] - x, q[1] - y) >= g);
  for (const s of [-1, 1]) {
    const N = (s > 0 && d.terrain?.network?.east) || d.terrain?.network; if (!N) return [];
    let n = 0; const put = (wav, x, y, more) => { if (n >= MOST) return false; n++; const [, reach, volume, why] = SOUNDS[wav]; out.push({ wav, at: [+(s * Math.abs(x)).toFixed(1), +y.toFixed(1)], reach, volume, why, ...more }); return true; };
    // water first: it is what a player looks for
    for (const f of N.falls ?? []) if (f.c[0] <= 0) put('amb_water_st.wav', Math.max(Math.abs(f.c[0]), 5), f.c[1] - 4, { z: +((f.z ?? 0) + 3).toFixed(1) });
    for (const c of N.valley?.curtains ?? []) put('amb_water_st.wav', c.x + c.out, c.y, { up: 2 });
    const mine = (at) => (s < 0 ? at[0] < 0 : at[0] >= 0);
    // a place on the middle line is one place: it is heard once. The others stand in the half their box is in
    for (const [re, wav, up] of PLACES) for (const l of (d.landmarks ?? []).filter((q) => re.test(q.kind)).slice(0, 3)) { const x = (l.box[0] + l.box[1]) / 2, y = (l.box[2] + l.box[3]) / 2; if (Math.abs(x) < 6 ? s < 0 : mine([x])) put(wav, x, y, { up }); }
    for (const [re, wav, up, most] of HEARD) { const got = []; for (const m of (d.extra_models ?? []).filter((q) => q.at && Number.isFinite(q.z) && mine(q.at) && re.test(baseName(q.model)))) if (got.length < most && far(got, ...m.at, 25)) { got.push(m.at); put(wav, m.at[0], m.at[1], { z: +(m.z + up).toFixed(1) }); } }
    { const lab = (d.extra_models ?? []).find((m) => m.fit === 'research' && mine(m.at)); if (lab) put('comm_roommix.wav', ...lab.at, { z: +((lab.z ?? 0) + 2).toFixed(1) }); }
    // the draught in the tunnels, a drip in the old ones
    const halls = (N.tunnels?.caves?.halls ?? []).filter((h) => !h.open && h.max[0] < 0 && h.min[0] > -200), airs = [], drips = [];
    for (const h of halls) { const x = (h.min[0] + h.max[0]) / 2, y = (h.min[1] + h.max[1]) / 2, z = +((((h.z?.[0] ?? 0) + (h.z?.[1] ?? 0)) / 2) + 2.5).toFixed(1);
      if (airs.length < 6 && far(airs, x, y, 34)) { airs.push([x, y]); put(airs.length % 2 ? 'wndtunnel2.wav' : 'wndtunnel1.wav', x, y, { z }); }
      if (/mine|brickwork/.test(h.dress ?? '') && drips.length < 2 && far(drips, x, y, 40)) { drips.push([x, y]); put('wdrip1.wav', x + 3, y, { z }); } }
    // wind along the open roads, crickets in the grass when it is dark
    const winds = [], crick = [], wind = WIND[look] ?? WIND.grass;
    for (const t of N.tracks ?? []) for (const p of t.path ?? []) { const [x, y] = p; if (x > -12 || halls.some((h) => x > h.min[0] - 6 && x < h.max[0] + 6 && y > h.min[1] - 6 && y < h.max[1] + 6)) continue;
      if (winds.length < 6 && far(winds, x, y, 62)) { put(wind[winds.length % wind.length], x, y, { up: 9 }); winds.push([x, y]); }
      else if (dark && /grass|village/.test(look) && crick.length < 4 && far(crick, x, y, 45)) { put('ambcrick1.wav', x, y + 5, { up: 0.6 }); crick.push([x, y]); } }
    if (far(winds, -165, 0, 50)) put(wind[winds.length % wind.length], -165, 0, { up: 9 });
  }
  return out;
}
const LOOK = (d) => (['snow', 'desert', 'grass', 'village', 'city', 'town'].includes(d.theme) ? d.theme : /snow|alpine|fjord/.test(d.theme ?? '') ? 'snow' : /desert|storm/.test(d.theme ?? '') ? 'desert' : 'grass');

export function soundFaults(d) {
  const bad = []; for (const q of d.sounds ?? []) {
    if (!SOUNDS[q.wav]) bad.push(q.wav + ' is no sound of the list'); if (!q.at?.every(Number.isFinite) || !(Number.isFinite(q.z) || Number.isFinite(q.up))) bad.push(q.wav + ' has no place');
    else if (Math.abs(q.at[0]) > (d.extent?.x ?? 360) || Math.abs(q.at[1]) > (d.extent?.y ?? 220)) bad.push(q.wav + ' is outside the map');
  } return bad;
}
// the game's own record of a wave, to be moved (lsd-sounds.mjs addSounds)
const had = new Map();
export function recordOf(wav) {
  if (had.has(wav)) return had.get(wav); const dir = path.join(MIXES, SOUNDS[wav][0] + '__Data'), f = fs.readdirSync(dir).find((q) => /\.lsd$/i.test(q)), r = soundObjects(fs.readFileSync(path.join(dir, f))).find((q) => q.name.toLowerCase() === wav && q.pos);
  if (!r) throw new Error(wav + ' is not in ' + SOUNDS[wav][0]); had.set(wav, r); return r;
}
// ground(x, y) gives the height of the built ground
export const soundItems = (d, ground) => (d.sounds ?? []).map((q) => ({ raw: recordOf(q.wav).raw, pos: [...q.at, Number.isFinite(q.z) ? q.z : (ground(...q.at) ?? 0) + q.up], radius: q.reach, volume: q.volume }));
