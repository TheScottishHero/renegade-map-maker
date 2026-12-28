import { KIT_ROOT } from './kit-root.mjs';
// texture-match.mjs - pick the best textures for a map's slots (rock, ground, accent, road, tib) from the tag database, thinking like a
// mapper (22 Nov): stay in the theme (snow never gets desert sand), satisfy what the map needs (tanks -> a road; city -> asphalt with
// markings; village -> cobbles), prefer textures stock maps really BLEND together (pairs_with), and, given a reference picture, match
// its colours. Output: ranked candidates per slot + a ready `terrain.layers` block, with the reasons.
// Usage: node texture-match.mjs --theme snow [--needs tanks,road-markings,cobbles,dirt-tracks] [--image ref.png|tex.dds] [--json]
//   themes: desert, snow, green, city, volcanic, tropical, industrial, village
import { readFileSync, existsSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { decodeDDS } from './dds-to-png.mjs';
const DB = JSON.parse(readFileSync((KIT_ROOT + '/tools/game-data/catalog/tags-db.json'), 'utf8'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const theme = arg('--theme', 'desert'), needs = (arg('--needs', '') || '').split(',').filter(Boolean), img = arg('--image', null);
// THEME RULES: what fits (environment / theme / name words) and what must never appear
const RULES = {
  desert: { want: /desert|canyon|sand|l10_|lv8_|cc_mnt|hourglass|walls/, never: /snow|sno\b|ice|l02_|glacier|ocean|wtr|water|moss|grass1/ },
  snow: { want: /snow|sno|ice|l02_|l01-rock|glacier|mesa|under|mountain/, never: /sand|desert|l10_|lv8_|cactus|lava|palm|beach|bchsnd/ },
  green: { want: /green|grass|moss|l03_|field|river|forest|wetdrt|gravel/, never: /snow|sno\b|ice|desert|l10_sand|lava/ },
  city: { want: /city|urban|cc_|conc|road|bldg|asph/, never: /snow|desert sand|lava|cactus/ },
  volcanic: { want: /volcan|lava|cc_mnt|jungle|cc_grass/, never: /snow|ice|l02_/ },
  tropical: { want: /tropical|island|beach|snd|bchsnd|palm|grn|ocean/, never: /snow|ice|l02_|lava/ },
  industrial: { want: /industrial|complex|tarmak|conc|metal|ref_|stp_/, never: /snow|ice/ },
  village: { want: /village|cbble|wood|church|l05_|l07_|grass|gravel/, never: /lava|alien/ } }[theme] || { want: /./, never: /^$/ };
// SLOT RULES: which roles / materials suit each terrain layer
const SLOT = {
  rock: (t) => (t.role === 'cliff-wall' || t.main_use === 'cliff' || t.material === 'rock' ? 3 : 0) + (t.role === 'mixed' ? 1 : 0),
  ground: (t) => (t.role === 'ground' ? 3 : 0) + (/sand|snow|dirt|grass/.test(t.material) ? 2 : 0) + (t.main_use === 'ground' ? 1 : 0),
  accent: (t) => (/grass|dirt|snow|sand/.test(t.material) ? 2 : 0) + (t.role === 'ground' ? 1 : 0),
  road: (t) => (t.material === 'road' || t.main_use === 'road' ? 4 : 0) + (/gravel|wetdrt|cbble|tarmak/.test(t.name) ? 2 : 0),
  tib: (t) => (t.material === 'tiberium' && t.role === 'ground' ? 5 : t.material === 'tiberium' ? 2 : 0) };
// NEEDS: what the map's play asks for
const NEED = { tanks: { road: 2 }, 'road-markings': { road: (t) => (/cc_road2|road01/.test(t.name) ? 4 : 0) }, cobbles: { road: (t) => (/cbble/.test(t.name) ? 5 : 0) },
  'dirt-tracks': { road: (t) => (/wetdrt|gravel|dirt|lv8_sand3/.test(t.name) ? 4 : 0) }, asphalt: { road: (t) => (/cc_road|tarmak|road01/.test(t.name) ? 4 : 0) } };
// reference picture palette (PNG 8-bit RGB/RGBA, or a .dds)
function palette(file) { const b = readFileSync(file); let w, h, px, ch = 3;
  if (/\.dds$/i.test(file)) { const d = decodeDDS(b); w = d.w; h = d.h; px = d.rgb; }
  else { let p = 8, idat = []; while (p < b.length) { const len = b.readUInt32BE(p), type = b.toString('latin1', p + 4, p + 8); if (type === 'IHDR') { w = b.readUInt32BE(p + 8); h = b.readUInt32BE(p + 12); ch = { 2: 3, 6: 4 }[b[p + 17]] || 3; } if (type === 'IDAT') idat.push(b.subarray(p + 8, p + 8 + len)); p += 12 + len; }
    const raw = inflateSync(Buffer.concat(idat)), st = w * ch; px = Buffer.alloc(w * h * 3); const prev = Buffer.alloc(st), cur = Buffer.alloc(st);
    for (let y = 0; y < h; y++) { const f = raw[y * (st + 1)]; for (let x = 0; x < st; x++) { const a = x >= ch ? cur[x - ch] : 0, up = prev[x], c = x >= ch ? prev[x - ch] : 0, v = raw[y * (st + 1) + 1 + x];
      const pa = Math.abs(up - c), pb = Math.abs(a - c), pc = Math.abs(a + up - 2 * c); cur[x] = (v + [0, a, up, (a + up) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? up : c][f]) & 255; }
      for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) px[(y * w + x) * 3 + k] = cur[x * ch + k]; cur.copy(prev); } }
  // 5 dominant colours by coarse binning
  const bins = new Map(); for (let i = 0; i < w * h; i += Math.max(1, Math.floor(w * h / 20000))) { const k = [0, 1, 2].map((c) => px[i * 3 + c] >> 5).join(','); bins.set(k, (bins.get(k) || 0) + 1); }
  return [...bins.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => ({ rgb: k.split(',').map((v) => +v * 32 + 16), share: n })); }
const pal = img && existsSync(img) ? palette(img) : null;
const near = (rgb) => (pal ? Math.min(...pal.map((p) => Math.hypot(...p.rgb.map((v, i) => v - rgb[i])))) : null);
const txt = (t) => [t.name, t.theme, t.material, (t.environments || []).join(' '), (t.maps || []).join(' '), ...(t.added || []).map((a) => JSON.stringify(a.tags))].join(' ').toLowerCase();
const all = Object.values(DB.textures).filter((t) => !/\+|lm\d/.test(t.name));
const out = {}, chosen = {};
for (const slot of ['rock', 'ground', 'road', 'accent', 'tib']) {
  const rows = [];
  for (const t of all) { const s = txt(t), self = [t.name, t.theme, t.material].join(' ').toLowerCase(); if (slot !== 'tib' && RULES.never.test(self)) continue; let sc = SLOT[slot](t); if (!sc) continue; const why = [`${slot} fit ${sc}`];
    if (slot !== 'tib') { if (RULES.want.test(self)) { sc += 4; why.push('theme ' + theme); } else if (RULES.want.test(s)) { sc += 1; why.push('used on ' + theme + ' maps'); } else { sc -= 2; why.push('off theme'); } }
    for (const n of needs) { const r = NEED[n] && NEED[n][slot]; if (r) { const v = typeof r === 'function' ? r(t) : r; if (v) { sc += 2 * v; why.push('need ' + n); }   /* what the person asked for counts double */ } }
    if (chosen.rock && slot !== 'rock' && (chosen.rock.pairs_with || []).some((p) => p.texture === t.name)) { sc += 3; why.push('stock maps blend it with ' + chosen.rock.name); }
    if (pal && t.colour) { const dd = near(t.colour.rgb); sc += Math.max(0, 3 - dd / 40); why.push('colour distance ' + dd.toFixed(0)); }
    if (t.colour && t.colour.contrast > 0.45 && slot !== 'road') { sc -= 1; why.push('busy (contrast ' + t.colour.contrast + ')'); }
    sc += Math.min(2, Math.log10((t.m2 || 1) + 1) / 3); if (!t.in_archive) { sc -= 1; why.push('packed from a map (build copies it)'); }
    // the theme's own ground material wins the ground / accent slots (snow -> snow, desert -> sand ...)
    const MAT = { snow: /snow/, desert: /sand/, green: /grass|dirt/, city: /concrete|grass/, volcanic: /dirt|grass/, tropical: /sand|grass/, industrial: /concrete|road/, village: /grass|dirt/ }[theme];
    if ((slot === 'ground' || slot === 'accent') && MAT) { if (MAT.test(t.material)) { sc += 3; why.push('theme material ' + t.material); } else sc -= 2; }
    if (slot === 'tib' && /tibgrnd/.test(t.name)) { sc += 5; why.push('stock Tiberium ground'); } if (slot === 'tib' && /water|wtr/.test(t.name)) sc -= 4;
    rows.push({ texture: t.name, score: +sc.toFixed(1), colour: t.colour && t.colour.name, maps: (t.maps || []).slice(0, 4), why });
  }
  if (slot === 'accent' && chosen.ground) for (const r of rows) if (r.texture === chosen.ground.name) r.score -= 10;
  rows.sort((a, b) => b.score - a.score); out[slot] = rows.slice(0, 6); if (rows[0]) chosen[slot] = DB.textures[rows[0].texture];
}
const layers = Object.fromEntries(Object.entries(out).filter(([, r]) => r[0]).map(([k, r]) => [k, r[0].texture]));
if (process.argv.includes('--json')) console.log(JSON.stringify({ theme, needs, palette: pal, layers, candidates: out }, null, 1));
else { console.log(`theme ${theme}${needs.length ? ', needs ' + needs.join(', ') : ''}${pal ? ', picture palette ' + pal.map((p) => 'rgb(' + p.rgb + ')').join(' ') : ''}`);
  for (const [k, r] of Object.entries(out)) console.log(`\n${k}:\n` + r.slice(0, 4).map((x) => `  ${x.score.toString().padStart(5)} ${x.texture} (${x.colour || '?'}; ${x.maps.join('/')}) - ${x.why.join(', ')}`).join('\n'));
  console.log('\nterrain.layers = ' + JSON.stringify(layers)); }
