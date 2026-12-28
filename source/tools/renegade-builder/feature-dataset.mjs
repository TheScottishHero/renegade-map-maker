import { KIT_ROOT } from './kit-root.mjs';
// feature-dataset.mjs - break every stock map down into a tagged dataset of what it is built from, for map design (22 Nov).
// Per map: ground height grid (8 m), height/slope statistics, every scenery group classified (rock, plant, tunnel, bridge, wall/barrier,
// bunker, lamp, water, tiberium, road/floor, mountain, building) with size, height above the ground under it, underground flag, textures
// and surface types; Tiberium fields with their height/slope; building ground heights (plateaus). Plus an SVG overview per map.
// Output: game-data/catalog/features/<map>.json, <map>.svg, and features-summary.md / features-all.json.
// Usage: node feature-dataset.mjs [C&C_Under ...]   (default: all 10 stock maps)
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
import { loadGround } from './ground-height.mjs';
import { terrainFile } from './structure-kits.mjs';

const T = (KIT_ROOT + '/tools');
const OUT = T + '/game-data/catalog/features';
const S = T + '/map-system/stock/';
const CATS = [            // first match wins; order matters
  ['building', /^(MGPWR|MNPWR|MGREF|MNREF|MGBAR|MNHND|MGWEP|MNATR|MNOBL|MGAGD|MNAGD)/],
  ['tiberium', /TIB|CRYSTAL/],
  ['water', /WATER|WTR|OCEAN|OCEAEN|RIVER|LAKE|WAVE/],
  ['tunnel', /TUN|TUNNEL|CAVE|INNERHALL|HALL|PASSAGE|PASS\d|SEWER|UNDER/],
  ['bridge', /BRIDGE|BRDGE|^BR$|GIRDER|TRESTLE/],
  ['bunker', /BUNK|^BK$|PILLBOX|SNIPER|TOWER/],
  ['wall_barrier', /WALL|BARR|FENCE|SANDBAG|HEDGHOG|^HOG|^JAM|GATE|FOOTBLCK|BLOCK|COLLAR|WIRE|POST/],
  ['plant', /TREE|PINE|PALM|BUSH|CACTUS|JOSHUA|GRASS|SHRUB|PLANT|FERN|LEAF|LOG/],
  ['rock', /ROCK|RCK|^LRG|^MED|^SML|BOULD|STONE|CLIFF/],
  ['lamp', /LAMP|LIT|LITE|LIGHT|BEACON/],
  ['road_floor', /ROAD|FLR|FLOOR|TARMAK|PAVE|PATH|PAD|DIRT/],
  ['mountain_ground', /^(MNT|MT|GRND|GROUND|TER|TERRAIN|HILL|V_MNT|V_GRND|MAIN|SAND|SNOW|BASE|TOP|MID)/],
];
const catOf = (group, tex, surf) => { for (const [c, re] of CATS) if (re.test(group)) return c; if (surf[27]) return 'water'; if (surf[16]) return 'tiberium'; if (tex.some((t) => /tree|pine|palm|leaf|bush/i.test(t))) return 'plant'; if (tex.some((t) => /rock|rck|cliff/i.test(t))) return 'rock'; return 'other'; };
const kidsOf = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function meshInfo(b, m) {
  const tex = new Set(), surf = {}; let tris = 0;
  (function w(s, e) { for (const k of kidsOf(b, s, e)) { if (k.t === 0x32 && !k.c) tex.add(b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '').toLowerCase()); else if (k.t === 0x20 && !k.c) { for (let q = k.ds; q + 32 <= k.de; q += 32) { const a = b.readUInt32LE(q + 12); surf[a] = (surf[a] || 0) + 1; tris++; } } else if (k.c || [0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(k.t)) w(k.ds, k.de); } })(m.ds, m.de);
  return { tex: [...tex].filter((t) => !/\+/.test(t)), surf, tris };
}
function tiberiumZones(map) {
  const f = readdirSync(S + map).find((x) => /\.ldd$/i.test(x)); if (!f) return [];
  const b = readFileSync(S + map + '/' + f); let k = { ds: 0, de: b.length };
  for (const id of [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]) { k = kidsOf(b, k.ds, k.de).find((x) => x.t === id); if (!k) return []; }
  const out = [];
  for (const r of kidsOf(b, k.ds, k.de).filter((x) => x.t === 0x40122)) {
    let pre = null, z = null; (function w(c) { if (c.t === 0x364ca02f) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 2) pre = b.readUInt32LE(q + 2); q += 2 + b[q + 1]; } } if (c.t === 0x3703bcbf) { let q = c.ds; while (q + 2 <= c.de) { if (b[q] === 1 && b[q + 1] === 60) z = q + 2; q += 2 + b[q + 1]; } } if (c.c) for (const x of kidsOf(b, c.ds, c.de)) w(x); })(r);
    if (pre === 82060004 && z) out.push({ pos: [9, 10, 11].map((i) => +b.readFloatLE(z + i * 4).toFixed(1)), half: [12, 13, 14].map((i) => +b.readFloatLE(z + i * 4).toFixed(1)) });
  }
  return out;
}
const buildingsOf = (map) => readFileSync(T + '/game-data/catalog/lvl-building-placements.csv', 'utf8').trim().split(String.fromCharCode(10)).slice(1).map((l) => l.split(',')).filter((r) => r[0] === map.toUpperCase() && !/SFX/.test(r[1])).map((r) => ({ type: r[4].replace('mp_', ''), pos: [+r[6], +r[7], +r[8]] }));
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) * p)] : null; };

function survey(map) {
  const file = terrainFile(map); const b = readFileSync(file); const meshes = listMeshes(b);
  // ground = terrain-like groups only (no buildings or props) so heights describe the land
  const groups = [...new Set(meshes.map((m) => (m.name.match(/^([A-Za-z_]+)/) || ['', '?'])[1].toUpperCase().replace(/_$/, '')))];
  const groundGroups = groups.filter((g) => CATS.find(([c]) => c === 'mountain_ground')[1].test(g) || /^(V|FLOOR|GRND|GROUND)/.test(g));
  const G = loadGround(file, { groups: groundGroups.length ? groundGroups : undefined }); const Gall = loadGround(file);
  const mn = [0, 1, 2].map((a) => Math.min(...meshes.filter((m) => Math.max(...m.size) < 2000).map((m) => m.min[a]))), mx = [0, 1, 2].map((a) => Math.max(...meshes.filter((m) => Math.max(...m.size) < 2000).map((m) => m.max[a])));
  const step = 8, grid = [], layers = []; const hs = [];
  for (let y = mn[1]; y <= mx[1]; y += step) { const row = [], lrow = []; for (let x = mn[0]; x <= mx[0]; x += step) { const h = Gall.height(x, y, 'top'); row.push(h === null ? null : +h.toFixed(1)); if (h !== null) hs.push(h); const sf = Gall.surfaces(x, y); const dd = []; for (const v of sf) if (!dd.length || v - dd[dd.length - 1] > 1) dd.push(v); lrow.push(dd.slice(-8).map((v) => +v.toFixed(1))); } grid.push(row); layers.push(lrow); }
  const slopes = []; for (let j = 1; j < grid.length; j++) for (let i = 1; i < grid[j].length; i++) { const a = grid[j][i], l = grid[j][i - 1], d = grid[j - 1][i]; if (a !== null && l !== null && d !== null) slopes.push(Math.atan(Math.hypot(a - l, a - d) / step) * 180 / Math.PI); }
  // scenery groups: cluster each name group's meshes like structure-kits (14 m), classify, measure height above the ground below
  const items = [];
  const byGroup = {}; for (const m of meshes) { if (Math.max(...m.size) > 1500) continue; const g = (m.name.match(/^([A-Za-z_]+)/) || ['', '?'])[1].toUpperCase().replace(/_$/, ''); (byGroup[g] = byGroup[g] || []).push(m); }
  for (const [g, list] of Object.entries(byGroup)) {
    const parent = list.map((_, i) => i); const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (Math.hypot(list[i].centre[0] - list[j].centre[0], list[i].centre[1] - list[j].centre[1]) < 14) parent[find(i)] = find(j);
    const cl = {}; list.forEach((m, i) => (cl[find(i)] = cl[find(i)] || []).push(m));
    for (const c of Object.values(cl)) {
      const lo = [0, 1, 2].map((a) => Math.min(...c.map((m) => m.min[a]))), hi = [0, 1, 2].map((a) => Math.max(...c.map((m) => m.max[a])));
      const info = c.map((m) => meshInfo(b, m)); const tex = [...new Set(info.flatMap((x) => x.tex))]; const surf = {}; for (const x of info) for (const [k, v] of Object.entries(x.surf)) surf[k] = (surf[k] || 0) + v;
      const cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2; const gTop = G.height(cx, cy, 'top');
      const cat = catOf(g, tex, surf);
      items.push({ group: g, cat, meshes: c.length, tris: info.reduce((s, x) => s + x.tris, 0), centre: [+cx.toFixed(1), +cy.toFixed(1), +((lo[2] + hi[2]) / 2).toFixed(1)], size: [0, 1, 2].map((a) => +(hi[a] - lo[a]).toFixed(1)),
        base_above_ground: gTop === null ? null : +(lo[2] - gTop).toFixed(1), underground: gTop !== null && hi[2] < gTop - 1, textures: tex.slice(0, 8), surface_types: surf });
    }
  }
  const tib = tiberiumZones(map).map((z) => { const hh = []; for (let dx = -z.half[0]; dx <= z.half[0]; dx += 4) for (let dy = -z.half[1]; dy <= z.half[1]; dy += 4) { const h = Gall.height(z.pos[0] + dx, z.pos[1] + dy, 'top'); if (h !== null) hh.push(h); } return { ...z, ground_min: +Math.min(...hh).toFixed(1), ground_max: +Math.max(...hh).toFixed(1), rise_across_m: +(Math.max(...hh) - Math.min(...hh)).toFixed(1) }; });
  const bld = buildingsOf(map).map((x) => ({ ...x, ground: Gall.height(x.pos[0], x.pos[1], 'top') }));
  const counts = {}; for (const it of items) counts[it.cat] = (counts[it.cat] || 0) + 1;
  return { map, extent: { min: mn.map((v) => +v.toFixed(0)), max: mx.map((v) => +v.toFixed(0)), size_m: [+(mx[0] - mn[0]).toFixed(0), +(mx[1] - mn[1]).toFixed(0)] },
    heights: { min: +Math.min(...hs).toFixed(1), p10: +pct(hs, 0.1).toFixed(1), median: +median(hs).toFixed(1), p90: +pct(hs, 0.9).toFixed(1), max: +Math.max(...hs).toFixed(1) },
    slopes_deg: { median: +median(slopes).toFixed(1), p90: +pct(slopes, 0.9).toFixed(1), steep_over_35_pct: +(100 * slopes.filter((s) => s > 35).length / slopes.length).toFixed(1) },
    category_counts: counts, tiberium_fields: tib, buildings: bld, grid: { step, origin: [mn[0], mn[1]], rows: grid, layers }, items };
}
const COL = { building: '#d33', tiberium: '#3c3', water: '#39f', tunnel: '#f0f', bridge: '#fa0', bunker: '#f60', wall_barrier: '#aaa', plant: '#160', rock: '#865', lamp: '#ff6', road_floor: '#777', mountain_ground: 'none', other: '#444' };
function svg(d) {
  const { step, origin, rows } = d.grid, W = rows[0].length, H = rows.length, sc = 3, lo = d.heights.p10, hi = d.heights.p90 || lo + 1;
  const cells = []; rows.forEach((r, j) => r.forEach((h, i) => { if (h === null) return; const v = Math.max(0, Math.min(1, (h - lo) / (hi - lo))); const g = Math.round(40 + v * 190); cells.push(`<rect x="${i * sc}" y="${(H - 1 - j) * sc}" width="${sc}" height="${sc}" fill="rgb(${g},${g},${g})"/>`); }));
  const P = (x, y) => [((x - origin[0]) / step) * sc, (H - 1 - (y - origin[1]) / step) * sc];
  const marks = d.items.filter((it) => COL[it.cat] !== 'none').map((it) => { const [x, y] = P(it.centre[0], it.centre[1]); const r = Math.max(1.5, Math.min(8, Math.max(it.size[0], it.size[1]) / step * sc / 2)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${COL[it.cat]}" fill-opacity="0.75"${it.underground ? ' stroke="#fff" stroke-dasharray="2 1"' : ''}><title>${it.cat} ${it.group} ${it.size.join('x')} m, base ${it.base_above_ground} m above ground</title></circle>`; });
  const tib = d.tiberium_fields.map((z) => { const [x, y] = P(z.pos[0] - z.half[0], z.pos[1] + z.half[1]); return `<rect x="${x}" y="${y}" width="${(2 * z.half[0] / step) * sc}" height="${(2 * z.half[1] / step) * sc}" fill="none" stroke="#3c3" stroke-width="2"/>`; });
  const legend = Object.entries(COL).filter(([, c]) => c !== 'none').map(([k, c], i) => `<rect x="${W * sc + 10}" y="${10 + i * 16}" width="10" height="10" fill="${c}"/><text x="${W * sc + 26}" y="${19 + i * 16}" font-size="11" fill="#ddd">${k}</text>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * sc + 140}" height="${Math.max(H * sc, 220)}" style="background:#111"><g>${cells.join('')}</g>${tib.join('')}${marks.join('')}${legend.join('')}<text x="4" y="12" font-size="12" fill="#fff">${d.map} ${d.extent.size_m.join('x')} m, height ${d.heights.min}..${d.heights.max}</text></svg>`;
}
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('feature-dataset.mjs')) {
  mkdirSync(OUT, { recursive: true });
  const maps = process.argv.slice(2).length ? process.argv.slice(2) : ['C&C_Under', 'C&C_Canyon', 'C&C_City', 'C&C_Complex', 'C&C_Field', 'C&C_Hourglass', 'C&C_Islands', 'C&C_Mesa', 'C&C_Volcano', 'C&C_Walls'];
  const all = [];
  for (const m of maps) { const d = survey(m); writeFileSync(`${OUT}/${m.replace('C&C_', '')}.json`, JSON.stringify(d)); writeFileSync(`${OUT}/${m.replace('C&C_', '')}.svg`, svg(d)); const { grid, ...rest } = d; all.push(rest); console.log(`${m.padEnd(14)} ${d.extent.size_m.join('x').padEnd(9)} h ${d.heights.min}..${d.heights.max} (median ${d.heights.median})  slope median ${d.slopes_deg.median} deg  ${JSON.stringify(d.category_counts)}`); }
  writeFileSync(`${OUT}/features-all.json`, JSON.stringify(all));
}
