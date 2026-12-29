// themes.mjs (8 Dec 2026, the owner: design the textures round the type of place - snow, city, desert, town, villages, dusk, night,
// grass fields). One table per place type, read by network-map.mjs (textures and light) and vary-map.mjs (trees, clutter).
// Only textures in the base game's own archive are used, so a map ships nothing extra. Texture choices start from
// updateforclaude/research/theme-textures/TEXTURES-PER-THEME.md; the owner's verdicts in texture-uses.json outrank them. None of the
// non-snow ones has been seen in game.
// Dusk and night colour the GROUND ONLY: the sky, buildings and props keep daylight.
//   node themes.mjs <design> <theme> <day|dusk|night> <new design name>
import { readFileSync } from 'node:fs';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packGrounds } from './texture-pack.mjs';
import { heightAt } from './terrain-field.mjs';   // only used inside dress(), so the import loop through network-map is harmless

const SNOW = {
  ground: 'l02_snow.tga', rock: 'l05_snwmnt01.tga', dirt: 'l01-harddirt.tga', gravel: 'l05_gravel.tga', stone: 'l05_stone06.tga',
  conc: 'l02_drtconc.tga', tib: 'l03_tibgrnd.tga', caveFloor: 'l03_wetdrt.tga', caveRock: 'l01-cavetx.tga',
};
// patches: how much of the open ground shows the dirt texture. trees: what stands where the snow pines did, and every how many.
// fill: what suits the empty pockets of a base in this kind of place (names from zones.mjs THINGS).
export const THEMES = {
  snow: { tex: SNOW, patches: 0.45, trees: ['pine_sno'], every: 1,
    fill: ['tent', 'barracks tent', 'generator', 'drum stack', 'drums', 'tyres', 'pallets', 'crates', 'sandbags', 'ammo', 'campfire', 'logs', 'shed'] },
  desert: { tex: { ...SNOW, ground: 'l10_sandsmth.tga', rock: 'l10_cliff1.tga', dirt: 'lv8_dirt2.tga', conc: 'l05_gravel.tga', caveFloor: 'l11_gravel.tga', caveRock: 'l10_botcliff.tga' }, patches: 0.55,
    trees: ['dsp_dead_bush'], every: 2,
    fill: ['tent', 'barracks tent', 'drum stack', 'drums', 'tyres', 'water tower', 'sandbags', 'ammo', 'crates', 'rocks', 'generator'] },
  grass: { tex: { ...SNOW, ground: 'cc_grass1.tga', rock: 'cc_mnt1.tga', dirt: 'l01-harddirt.tga' }, patches: 0.4,
    trees: ['dsp_large_bush', 'dsp_small_bush'], every: 1,
    fill: ['tent', 'barracks tent', 'hay', 'logs', 'campfire', 'crates', 'pallets', 'sandbags', 'ammo', 'shed', 'rocks'] },
  city: { tex: { ...SNOW, ground: 'cht_earthflr.tga', rock: 'l05_stone01.tga', dirt: 'l05_gravel.tga', conc: 'cement5.tga', caveFloor: 'lv8_flr3.tga', caveRock: 'hnd_cmnt.tga' }, patches: 0.6,
    trees: ['dsp_dead_bush'], every: 5,
    fill: ['rubble', 'bricks', 'generator', 'drum stack', 'drums', 'tyres', 'pallets', 'crates', 'sandbags', 'ammo', 'benches', 'medical tent'] },
  town: { tex: { ...SNOW, ground: 'l05_grass.tga', rock: 'cc_mnt1.tga', dirt: 'l05_cbble02.tga' }, patches: 0.5,
    trees: ['dsp_large_bush', 'dsp_small_bush'], every: 3,
    fill: ['benches', 'shed', 'crates', 'pallets', 'water tower', 'bricks', 'drums', 'medical tent', 'sandbags', 'generator'] },
  village: { tex: { ...SNOW, ground: 'l05_grass.tga', rock: 'cc_mnt1.tga', dirt: 'l01-harddirt.tga', caveRock: 'l01-cavetx.tga' }, patches: 0.65,
    trees: ['dsp_large_bush', 'dsp_small_bush'], every: 2,
    fill: ['hay', 'logs', 'shed', 'water tower', 'benches', 'campfire', 'crates', 'pallets', 'tent', 'sandbags'] },
};
// 25 Dec 2026: the second ground texture of each place. dress() used to drop it for everything but snow, which left those maps with one
// flat ground texture. Each is allowed in its theme by texture-meta.json and close to the ground in colour, so the join is a drift, not a line.
export const BLEND = { snow: 'cht_cornsnow2.tga', desert: 'lv8_sand3.tga', grass: 'l07_dedgrs.tga', city: 'l01-cement.tga', town: 'cc_grass1.tga', village: 'l07_dedgrs.tga' };
// the better blending: switched on by the design studio, so maps made before it keep their look
export function blendGround(design, theme = design.look?.theme ?? 'snow') {
  const d = structuredClone(design);
  d.terrain.layers = { ...d.terrain.layers, accent2: BLEND[theme] };
  d.terrain.network.blend = 2;
  if (theme === 'snow') d.terrain.network.rock_max = 0.55;   // snow lies on the rock too: bare dark rock against white drew hard lines
  return d;
}
// 25 Dec: low sun is warm where it lands and blue in the shade. One flat orange over everything turned snow into mud
export const LIGHT = { day: null, dusk: { shade: [0.62, 0.68, 0.92], sun: [1, 0.92, 0.85] }, night: { shade: [0.3, 0.37, 0.6], sun: [0.46, 0.54, 0.76] } };
// 27 Dec 2026 (the owner: "need more textures"): other ground for the same kind of place (design.look.ground). Each cliff was measured against the
// boulders theme-fit.json allows there (colour-of.mjs), so loose rocks still match.
export const GROUNDS = {
  snow: { 'grey peaks': { rock: 'l02_mnt02.tga', gravel: 'l03_wetdrt.tga' }, 'dark crags': { rock: '0201mountn.tga', dirt: 'l03_rock02.tga' } },
  desert: { 'red canyon': { rock: 'lv8_rock.tga', dirt: 'l10_sandruff.tga', caveRock: 'lv8_rock.tga' }, 'dry hills': { ground: 'l10_sandruff.tga', dirt: 'l03_bchsnd.tga' } },
  grass: { 'mossy hills': { rock: 'l03_mossrock.tga', dirt: 'l03_wetdrt.tga', caveRock: 'l03_mossrock.tga' }, 'muddy valley': { dirt: 'l03_mud.tga', rock: 'l03_rock02.tga' },
    'autumn moor': { ground: 'l03_wetdrt.tga', dirt: 'l11_gravel.tga', rock: 'cc_mnt1.tga', gravel: 'l03_wetdrt.tga', caveFloor: 'l03_wetdrt.tga', caveRock: 'l01-rock2.tga' } },
  city: { tarmac: { dirt: 'l02_road01.tga', conc: 'cement5.tga' }, 'old quarter': { dirt: 'l05_cbble01.tga', rock: 'l03_rock02.tga' },
    'ash land': { ground: 'l03_lvrock.tga', dirt: 'cc_lavarck.tga', gravel: 'cc_lavarck.tga', rock: 'l01-rock2.tga', caveFloor: 'l03_lvrock.tga', caveRock: 'l01-rock2.tga' } },
  town: { cobbles: { dirt: 'l05_cbble01.tga', rock: 'l03_rock02.tga' } },
  village: { 'mossy hills': { rock: 'l03_mossrock.tga', dirt: 'l03_wetdrt.tga' }, 'muddy lanes': { dirt: 'l03_mud.tga', rock: 'l03_rock02.tga' } },
};
// grounds made in the workshop and approved (presets/grounds.json)
for (const [look, G] of Object.entries(JSON.parse(readFileSync(new URL('../../../presets/grounds.json', import.meta.url), 'utf8')).grounds)) GROUNDS[look] = { ...G, ...GROUNDS[look] };
// grounds made with a pack of pictures that this person downloaded (texture-pack.mjs)
for (const [look, G] of Object.entries(packGrounds())) GROUNDS[look] = { ...G, ...GROUNDS[look] };
export const TIMES = { day: [1, 1, 1], dusk: [1, 0.7, 0.52], night: [0.34, 0.42, 0.62] };

export function lookOf(d) {
  const theme = THEMES[d.look?.theme ?? 'snow'], tint = TIMES[d.look?.time ?? 'day'];
  if (!theme || !tint) throw new Error('unknown look: ' + JSON.stringify(d.look));
  return { ...theme.tex, ...GROUNDS[d.look?.theme ?? 'snow']?.[d.look?.ground], tint, tone: d.terrain?.network?.blend === 2 ? LIGHT[d.look?.time ?? 'day'] : null, ...(d.look?.pavedCity && d.look.theme === 'city' ? {
    ground: 'ref_cemnt.tga', dirt: 'ref_cemnt.tga', gravel: 'ref_cemnt.tga',
  } : {}) };
}

// a pine's trunk hides a slope under it; a bush or small plant does not, so it only goes on near-level ground
const gentle = (d, [x, y]) => { const h = [-2, 0, 2].flatMap((a) => [-2, 0, 2].map((b) => heightAt(d, x + a, y + b))); return Math.max(...h) - Math.min(...h) < 0.25; };

export function dress(design, theme = 'snow', time = 'day') {
  const t = THEMES[theme];
  if (!t) throw new Error('unknown theme ' + theme + ' (' + Object.keys(THEMES).join(', ') + ')');
  if (!TIMES[time]) throw new Error('unknown time ' + time + ' (' + Object.keys(TIMES).join(', ') + ')');
  const d = structuredClone(design);
  d.look = { theme, time };
  if (theme === 'snow') return d;
  d.terrain.layers = { ground: t.tex.ground, rock: t.tex.rock };     // drops the snow blend layer
  if (d.terrain.network) { d.terrain.network.patches = t.patches; d.terrain.network.snow_piles = []; }
  // the snow pines go; what suits the place stands on every nth of their spots
  let n = 0, k = 0;
  d.models = (d.models ?? []).flatMap((m) => {
    if (m.model !== 'pine_sno') return [m];
    if (!gentle(d, m.at)) return [];
    return n++ % t.every === 0 ? [{ ...m, model: t.trees[k++ % t.trees.length] }] : [];
  });
  d.weather = 'clear';
  d.setting = 'A ' + theme + ' map by ' + time;
  return d;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [from, theme, time, name] = process.argv.slice(2);
  const file = (n) => fileURLToPath(new URL('designs/' + n + '.design.json', import.meta.url));
  try {
    if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name ?? '')) throw new Error('usage: node themes.mjs <design> <theme> <day|dusk|night> <new design name>');
    if (fs.existsSync(file(name))) throw new Error('design ' + name + ' already exists (use a new name)');
    const d = dress(JSON.parse(fs.readFileSync(file(from), 'utf8').replace(/^﻿/, '')), theme, time);
    d.name = name;
    fs.writeFileSync(file(name), JSON.stringify(d, null, 1));
    console.log('wrote designs/' + name + '.design.json');
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
