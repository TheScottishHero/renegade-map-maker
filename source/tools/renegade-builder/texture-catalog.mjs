import { KIT_ROOT } from './kit-root.mjs';
// texture-catalog.mjs - every texture used on stock map and single-player mission geometry, TAGGED by what it is used for (22 Nov).
// Scans every .w3d of map-system/stock/* and game-data/mixes/M*__Data. Per texture: maps/missions, surface area, slope share (flat <12,
// gentle 12-30, steep 30-55, cliff >55 deg), role (ground / slope / cliff-wall / mixed), material guess from the name (rock, sand, snow,
// grass, dirt, road, concrete, metal, wood, water, tiberium, glass, light, sign...), theme guess, and whether it is in the game archive
// (always.dat: usable by name in any map) or must be packed from a map package (the build does that automatically).
// Writes game-data/catalog/texture-catalog.json and prints a summary by material.  Usage: node texture-catalog.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
const T = (KIT_ROOT + '/tools'), A = T + '/game-data/Archive/always/';
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
const CONT = new Set([0x0, 0x24, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48]);
const MAT = [['tiberium', /tib/], ['water', /wat|wtr|water|caustic|ocean|river/], ['road', /road|asph|tarm|runway|street/], ['snow', /snow|sno|ice/],
  ['sand', /sand|snd|dune|desert|dsrt/], ['grass', /grass|grs|gras|turf|lawn|bush|moss/], ['dirt', /dirt|drt|mud|gravel|grvl|earth|ground|grnd/],
  ['rock', /rock|rck|cliff|clf|mnt|stone|boulder|lava|cave/], ['concrete', /conc|cnc|cemnt|cement|con_|ref_|wall|bldg|brick|plaster/],
  ['metal', /mtl|metal|steel|grate|pipe|plate|bolt|panel|hpad|beam|rust/], ['wood', /wood|wd|plank|log|bark|crate/], ['glass', /glass|gls|window|wndw/],
  ['light', /light|lite|lamp|glow|emis/], ['sign', /sign|logo|decal|poster|text/], ['foliage', /tree|leaf|palm|pine|plant|fern|vine/]];
const THEME = [['snow', /snow|sno|ice|l02_|winter/], ['desert', /sand|desert|dune|l10_|cactus|cc_mnt/], ['city', /^cc_|city|street|road|bldg/], ['green', /grass|moss|l03_|forest|jungle/], ['base', /^(gdi|nod|mg|mn|hnd|pwr|ref|bar|wep|atr|obl|agd|con|com)_|hpad|stp_/]];
const cat = {};
const scan = (file, where) => { let b; try { b = readFileSync(file); } catch { return; }
  (function walk(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0) { let v, t, mname = ''; const names = [];
    (function inner(s2, e2, skip) { for (const c of kids(b, s2, e2)) { if (c.t === 0x1f) mname = b.toString('latin1', c.ds + 8, c.ds + 24).replace(/\0.*$/, '').toUpperCase(); if (c.t === 2 && !v) v = c; if (c.t === 0x20 && !t) t = c; if (c.t === 0x32 && !skip) names.push(b.toString('latin1', c.ds, c.de).replace(/\0.*$/, '').toLowerCase()); if (c.c || CONT.has(c.t)) inner(c.ds, c.de, skip || c.t === 0x25 || c.t === 0x26); } })(k.ds, k.de, false);
    if (!v || !t || !names.length) continue; const V = []; for (let q = v.ds; q + 12 <= v.de; q += 12) V.push([b.readFloatLE(q), b.readFloatLE(q + 4), b.readFloatLE(q + 8)]);
    const area = { flat: 0, gentle: 0, steep: 0, cliff: 0 };
    for (let q = t.ds; q + 32 <= t.de; q += 32) { const [i0, i1, i2] = [0, 4, 8].map((o) => b.readUInt32LE(q + o)); if (i0 >= V.length || i1 >= V.length || i2 >= V.length) continue; const A0 = V[i0], B = V[i1], C = V[i2], u = B.map((x, j) => x - A0[j]), w = C.map((x, j) => x - A0[j]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...n); if (L < 1e-6) continue; const sl = Math.acos(Math.min(1, Math.abs(n[2]) / L)) * 180 / Math.PI; area[sl < 12 ? 'flat' : sl < 30 ? 'gentle' : sl < 55 ? 'steep' : 'cliff'] += L / 2; }
    for (const [i, n] of [...new Set(names)].entries()) { if (/\+\\|\+_|lm\d|_lm/.test(n)) continue; const e = (cat[n] ||= { texture: n, area: { flat: 0, gentle: 0, steep: 0, cliff: 0 }, where: {}, meshes: 0, as_base_layer: 0 });
      e.meshes++; const grp = mname.replace(/[^A-Z_]/g, '').replace(/_+$/, '') || '?'; (e.mesh_names ||= {})[grp] = (e.mesh_names[grp] || 0) + 1; for (const o of new Set(names)) if (o !== n && !/\+\\|\+_|lm\d|_lm/.test(o)) (e.pairs ||= {})[o] = (e.pairs[o] || 0) + 1; (e.examples ||= []).length < 6 && e.examples.push({ where, mesh: mname }); if (i === 0) e.as_base_layer++; e.where[where] = (e.where[where] || 0) + 1; for (const c in area) e.area[c] += area[c] / names.length; } } else if (k.c) walk(k.ds, k.de); } })(0, b.length); };
for (const d of readdirSync(T + '/map-system/stock')) { const dir = T + '/map-system/stock/' + d; if (!statSync(dir).isDirectory()) continue; for (const f of readdirSync(dir).filter((n) => /\.w3d$/i.test(n))) scan(dir + '/' + f, d.replace('C&C_', '')); }
for (const d of readdirSync(T + '/game-data/mixes').filter((n) => /^M\d/.test(n))) { const dir = T + '/game-data/mixes/' + d; for (const f of readdirSync(dir).filter((n) => /\.w3d$/i.test(n))) scan(dir + '/' + f, d.replace('__Data', '').replace(/__backup.*/, '')); }
const list = Object.values(cat).map((e) => { const tot = Object.values(e.area).reduce((s, v) => s + v, 0) || 1, sh = Object.fromEntries(Object.entries(e.area).map(([k, v]) => [k, +(v / tot).toFixed(2)]));
  // USE from the names of the meshes it is on (the map makers named them WALL, ROOF, BRDG, ROAD ...)
  const U = [['bridge', /BRDG|BRIDGE|BRG/], ['tunnel', /TUN|CAVE|HALL/], ['road', /ROAD|RD_|STREET|PATH/], ['roof', /ROOF|CEIL|TOP/], ['floor', /FLR|FLOOR/], ['wall', /WALL|WAL_|FENCE|RAIL/], ['building', /BLDG|HOUSE|HUT|BARN|CABIN|SHACK|CHURCH|TOWER|BUNK|^M[GN][A-Z]{3}|BASE/], ['cliff', /CLIFF|MNT|ROCK|RCK|MOUNT/], ['ground', /GRND|GROUND|TER|VIS|^V_/], ['water', /WAT|WTR|RIVER/], ['ramp/stairs', /RAMP|STAIR|STEP/], ['foliage', /TREE|BUSH|PLANT|PALM|PINE/]];
  const used_as = {}; for (const [g, n] of Object.entries(e.mesh_names || {})) { const u = (U.find(([, r]) => r.test(g)) || ['other'])[0]; used_as[u] = (used_as[u] || 0) + n; }
  const role = sh.flat + sh.gentle > 0.75 ? 'ground' : sh.steep + sh.cliff > 0.7 ? 'cliff-wall' : sh.gentle + sh.steep > 0.5 ? 'slope' : 'mixed';
  const base = e.texture.replace(/\.(tga|dds)$/, ''); return { texture: e.texture, material: (MAT.find(([, r]) => r.test(base)) || ['other'])[0], theme: (THEME.find(([, r]) => r.test(base)) || ['general'])[0], role, m2: Math.round(tot), slope_share: sh,
    used_as: Object.fromEntries(Object.entries(used_as).sort((a, b) => b[1] - a[1])), main_use: Object.entries(used_as).filter(([u]) => u !== 'other').sort((a, b) => b[1] - a[1])[0]?.[0] || null, pairs_with: Object.entries(e.pairs || {}).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, k]) => ({ texture: t, meshes: k })), examples: e.examples || [], mesh_groups: Object.entries(e.mesh_names || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g]) => g), used_in: e.where, meshes: e.meshes, base_layer_share: +(e.as_base_layer / e.meshes).toFixed(2), in_archive: existsSync(A + base + '.dds') || existsSync(A + base + '.tga') }; }).sort((a, b) => b.m2 - a.m2);
writeFileSync(T + '/game-data/catalog/texture-catalog.json', JSON.stringify(list, null, 1));
// PRESETS: theme x use -> the most used textures (game-data/catalog/texture-presets.json), e.g. desert / cliff, base / roof, general / bridge
const P = {}; for (const e of list) { const use = e.main_use || (e.role === 'cliff-wall' ? 'cliff' : e.role === 'ground' ? 'ground' : null); if (!use) continue; ((P[e.theme] ||= {})[use] ||= []).push({ texture: e.texture, m2: e.m2, maps: Object.keys(e.used_in).slice(0, 6), in_archive: e.in_archive }); }
for (const th in P) for (const u in P[th]) P[th][u] = P[th][u].sort((a, b) => b.m2 - a.m2).slice(0, 12);
writeFileSync(T + '/game-data/catalog/texture-presets.json', JSON.stringify(P, null, 1));
console.log('## PRESETS (theme / use: top textures)\n' + Object.entries(P).map(([th, us]) => Object.entries(us).map(([u, l]) => '- ' + th + ' / ' + u + ': ' + l.slice(0, 5).map((x) => x.texture).join(', ')).join('\n')).join('\n'));
const by = {}; for (const e of list) (by[e.material] ||= []).push(e);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].length - a[1].length)) console.log(`\n## ${k} (${v.length})\n` + v.slice(0, 14).map((e) => `- ${e.texture}: ${e.role}, ${e.theme}, ${e.m2} m2, ${Object.keys(e.used_in).slice(0, 5).join('/')}${e.in_archive ? '' : ' (packed from map)'}`).join('\n'));
console.log(`\n${list.length} textures -> game-data/catalog/texture-catalog.json`);
