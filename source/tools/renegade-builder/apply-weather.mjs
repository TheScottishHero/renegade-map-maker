import { KIT_ROOT } from './kit-root.mjs';
// apply-weather.mjs (26 Nov 2026, the owner: heavy snowfall option): set the weather of a design from a preset. Usage: node apply-weather.mjs <design name> <clear|light|heavy|blizzard|whiteout>
// Adds/replaces the dp88_randomWeather script on Nod_Obelisk in design.npc_spawners (params order: see bible/core/MAP-TEXTURE-GUIDELINES.md). fog start/end in metres, snow density 0-20, wind speed.
import { readFileSync, writeFileSync } from 'node:fs';
const P = { // update_min,max,prob_change, fogStart min,max, fogEnd min,max, snow,rain,ash, dens min,max, lightning normal,blitz, lint min,max, lstart min,max, lend min,max, lhead min,max, ldist min,max, wind head min,max, speed min,max, var min,max
  clear:    [30, 60, 100, 120, 160, 400, 600, 100, 0, 0, 0, 0, 0, 0, 0.2, 0.4, 0.2, 0.8, 0.4, 1.0, 0, 359, 0.1, 1.0, 0, 359, 0, 1, 0.1, 0.3],
  light:    [20, 40, 100, 50, 70, 160, 230, 100, 0, 0, 4, 7, 0, 0, 0.2, 0.4, 0.2, 0.8, 0.4, 1.0, 0, 359, 0.1, 1.0, 0, 359, 1, 4, 0.2, 0.6],
  heavy:    [15, 30, 100, 20, 35, 90, 130, 100, 0, 0, 12, 18, 0, 0, 0.2, 0.4, 0.2, 0.8, 0.4, 1.0, 0, 359, 0.1, 1.0, 0, 359, 4, 8, 0.4, 0.9],
  blizzard: [10, 20, 100, 8, 16, 55, 80, 100, 0, 0, 18, 20, 0, 0, 0.2, 0.4, 0.2, 0.8, 0.4, 1.0, 0, 359, 0.1, 1.0, 0, 359, 7, 12, 0.6, 1.0],
  whiteout: [10, 20, 100, 3, 8, 30, 45, 100, 0, 0, 20, 20, 0, 0, 0.2, 0.4, 0.2, 0.8, 0.4, 1.0, 0, 359, 0.1, 1.0, 0, 359, 9, 14, 0.8, 1.0] };
const [name, preset] = process.argv.slice(2); if (!P[preset]) { console.log('usage: node apply-weather.mjs <design> <' + Object.keys(P).join('|') + '>'); process.exit(1); }
const f = (KIT_ROOT + '/tools/renegade-builder/designs/') + name + '.design.json', d = JSON.parse(readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
d.npc_spawners = (d.npc_spawners || []).filter((s) => s.script !== 'dp88_randomWeather'); d.npc_spawners.push({ on: 'Nod_Obelisk', script: 'dp88_randomWeather', params: P[preset].join(',') });
// 27 Nov: dp88_randomWeather ramps the fog slowly (the heavy preset showed no fog 2.5 min into the map), so JFW_Fog_Create (Fog_Enable, Start, End, Delay, OnCreate, OnDestroy) sets the fog IMMEDIATELY when the map starts. Not for 'clear'.
d.npc_spawners = d.npc_spawners.filter((q) => q.script !== 'JFW_Fog_Create'); if (preset !== 'clear') d.npc_spawners.push({ on: 'Nod_Obelisk', script: 'JFW_Fog_Create', params: '1,' + P[preset][4] + ',' + P[preset][6] + ',0,1,0' }); d.weather = preset;
writeFileSync(f, JSON.stringify(d, null, 2)); console.log(name + ': weather ' + preset + ' (fog ' + P[preset][3] + '-' + P[preset][4] + ' m start, ' + P[preset][5] + '-' + P[preset][6] + ' m end, snow density ' + P[preset][10] + '-' + P[preset][11] + ')');
