import { KIT_ROOT } from './kit-root.mjs';
// make-creative-maps.mjs (25 Nov 2026): new themed designs derived from the proven base designs (the owner: get creative, make some cool things).
//   frozen-gauntlet  (from snow-glacier-pass): lanes narrowed to 60 percent, extra ice ridges and rock walls, stone-style tunnels, campfires and fires along the lanes, a second set of pines
//   tank-graveyard   (from desert-mesa-run): a burning wreck field across the middle of the map (10 wrecks per side with fires and smoke columns), more barrier cover, wide dusty lanes
//   jungle-run       (from grass-rolling-hills): dense palms and bushes, narrow tracks, dark wet ground, more rocks
// Wrecks go to flat legal spots afterwards (fix-wreck-spots.mjs). Everything is mirrored by hand (models are not auto mirrored): x -> -x, deg -> 180 - deg.
// Usage: node make-creative-maps.mjs   -> designs\frozen-gauntlet, tank-graveyard, jungle-run (.design.json), then design-check / fix-wreck-spots / generic viewpoints
import { readFileSync, writeFileSync } from 'node:fs';
const dir = (KIT_ROOT + '/tools/renegade-builder/designs/');
const load = (n) => JSON.parse(readFileSync(dir + n + '.design.json', 'utf8').replace(/^\uFEFF/, ''));
const save = (n, d) => { writeFileSync(dir + n + '.design.json', JSON.stringify(d, null, 1)); console.log('wrote ' + n); };
const mirror = (m) => ({ ...m, at: [-m.at[0], m.at[1]], ...(m.deg !== undefined ? { deg: (180 - m.deg + 360) % 360 } : {}) });
const both = (arr) => arr.flatMap((m) => [m, mirror(m)]);
// 1 frozen-gauntlet
{ const d = load('snow-glacier-pass'); d.name = 'Frozen Gauntlet'; d.note = 'snow map: narrow icy lanes, ice ridges, stone tunnels, campfires';
  d.terrain.open = d.terrain.open.map((o) => (o.path && o.w >= 22 ? { ...o, w: Math.round(o.w * 0.6) } : o));
  d.terrain.mounds = [...d.terrain.mounds, { c: [-70, -30], r: 16, h: 6, top: 5 }, { c: [-45, 78], r: 14, h: 6, top: 4 }, { c: [-20, -48], r: 12, h: 5, top: 4 }];
  d.terrain.rocks = [...d.terrain.rocks, { c: [-60, -20], r: [8, 14], h: 12 }, { c: [-24, 60], r: [9, 10], h: 11 }];
  d.terrain.tunnels = (d.terrain.tunnels || []).map((t) => ({ ...t, style: 'stone' }));
  d.terrain.scatter = [...(d.terrain.scatter || []), { model: 'pine_sno', count: 20, where: 'edge', spacing: 12, radius: 4 }];
  d.models = [...(d.models || []), ...both([{ model: 'dsp_firelog', at: [-38, 18] }, { model: 'cht_fire', at: [-38, 19.5] }, { model: 'dsp_firelog', at: [-70, 62] }, { model: 'cht_fire', at: [-70, 63.5] }])];
  save('frozen-gauntlet', d); }
// 2 tank-graveyard
{ const d = load('desert-mesa-run'); d.name = 'Tank Graveyard'; d.note = 'desert map: a burning wreck field across the middle, smoke columns, cover';
  const kinds = ['VDX_NOD_BUGGY', 'VDX_GDI_HUMVEE', 'VDX_NOD_TRUCK']; const anchors = [[-30, -52], [-45, -30], [-60, -48], [-20, -90], [-70, -100], [-35, 62], [-55, 76], [-15, 82], [-80, 40], [-96, -20]];
  const wr = anchors.flatMap(([x, y], i) => [{ model: kinds[i % 3], at: [x, y], deg: (i * 47) % 360 }, { model: 'cht_fire', at: [x + 1.2, y + 1.2] }, ...(i % 2 ? [{ model: 'e_19_smoke1', at: [x + 3, y + 3] }] : [])]);
  d.models = [...(d.models || []), ...both(wr)]; d.terrain.melt = (d.terrain.melt || 12) + 4; save('tank-graveyard', d); }
// 3 jungle-run
{ const d = load('grass-rolling-hills'); d.name = 'Jungle Run'; d.note = 'grass map: dense foliage, narrow tracks, wet dark ground';
  d.terrain.open = d.terrain.open.map((o) => (o.path && o.w >= 22 ? { ...o, w: Math.round(o.w * 0.75) } : o));
  d.terrain.scatter = (d.terrain.scatter || []).map((s) => (s.model && /palm|bush|tree/i.test(s.model) ? { ...s, count: Math.round(s.count * 2.5) } : s)); d.terrain.scatter.push({ model: 'dsp_large_bush', count: 30, where: 'edge', spacing: 9, radius: 3 }, { model: 'palm_c-l', count: 24, where: 'edge', spacing: 11, radius: 3 });
  d.terrain.rocks = [...d.terrain.rocks, { c: [-50, 0], r: [8, 10], h: 9 }, { c: [-25, -55], r: [9, 8], h: 8 }]; save('jungle-run', d); }
