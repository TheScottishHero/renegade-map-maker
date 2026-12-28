// What kind of place is each map (snow, desert, green, rock, volcanic, city), and which objects are used where,
// alongside what our own designs already use. By script from ground textures; no AI.
// Run after learn-maps.mjs: node theme-maps.mjs
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { atomicWrite, readJournal } from './pipeline-io.mjs';
import { decodeDDS } from '../renegade-builder/dds-to-png.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const R = path.join(ROOT, 'updateforclaude/research'), L = path.join(R, 'map-lessons'), SRC = path.join(R, 'map-breakdowns'), RB = path.join(ROOT, 'tools/renegade-builder');
const ARCH = path.join(ROOT, 'tools/game-data/Archive/always');
let catalog;
function loadCatalog() {
  return new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/game-data/catalog/texture-catalog.json'), 'utf8')).map((e) => [e.texture.toLowerCase().replace(/\.(tga|dds)$/, ''), e]));
}
const WORDS = [['snow', /snow|sno|ice|frost|glac/], ['volcanic', /lava|volc/], ['desert', /sand|desert|dune|dsrt/], ['green', /grass|grs|gras|moss|bush|leaf|frst|dirtgr/], ['city', /road|tarma|tarmc|conc|cemnt|cmnt|brick|pave|city|asph/], ['rock', /rock|rck|mnt|clif|mountain|boulder|crag/]];
const cache = new Map();

export function textureTheme(tex, dirs = []) {
  const n = tex.toLowerCase().replace(/^.*[\\/]/, '').replace(/\.(tga|dds)$/, '');
  if (cache.has(n)) return cache.get(n);
  catalog ??= loadCatalog();
  const c = catalog.get(n);
  let theme = WORDS.find((w) => w[1].test(n))?.[0] ?? null;
  if (!theme && c) theme = c.theme === 'base' ? 'base' : ['snow', 'desert', 'green', 'city'].includes(c.theme) ? c.theme : { snow: 'snow', sand: 'desert', grass: 'green', foliage: 'green', rock: 'rock', concrete: 'city', road: 'city' }[c.material] ?? null;
  if (!theme) for (const d of [...dirs, ARCH]) { // last resort: mean colour of the texture
    const f = path.join(d, n + '.dds'); if (!fs.existsSync(f)) continue;
    try { const { rgb } = decodeDDS(fs.readFileSync(f)); let r = 0, g = 0, b = 0; const k = rgb.length / 3; for (let i = 0; i < rgb.length; i += 3) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; } r /= k; g /= k; b /= k;
      theme = Math.min(r, g, b) > 165 && Math.max(r, g, b) - Math.min(r, g, b) < 40 ? 'snow' : g > r * 1.08 && g > b * 1.08 ? 'green' : r > 120 && r > g * 1.08 && g > b * 1.15 ? 'desert' : null; } catch {}
    break;
  }
  cache.set(n, theme); return theme;
}

export function classifyName(name) {
  const n = String(name).toLowerCase().replace(/^.*[\\/]/, '').replace(/\.(tga|dds)$/, '');
  return WORDS.find(([theme, re]) => re.test(n))?.[0] ?? null;
}
// area of flat-ish (ground) triangles per texture
export function accumulateGroundAreas(triangles) {
  const out = {};
  for (const { points: [A, B, C], texture } of triangles) {
    const u = B.map((x, i) => x - A[i]), w = C.map((x, i) => x - A[i]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], len = Math.hypot(...c);
    if (len > 0 && Math.abs(c[2]) / len > 0.7) out[texture] = (out[texture] || 0) + len / 2;
  }
  return out;
}
function groundAreas(file) {
  const b = fs.readFileSync(file), triangles = [];
  function* ch(s, e) { let p = s; while (p + 8 <= e) { const id = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), n = raw & 0x7fffffff; if (p + 8 + n > e) return; yield { id, s: p + 8, e: p + 8 + n, sub: raw >>> 31 }; p += 8 + n; } }
  for (const m of ch(0, b.length)) {
    if (m.id !== 0) continue;
    const tex = []; let v = null, t = null, ids = null;
    const walk = (s, e) => { for (const c of ch(s, e)) { if (c.id === 0x32) tex.push(b.toString('latin1', c.s, c.e).split('\0')[0]); else if (c.id === 0x02) v = c; else if (c.id === 0x20) t = c; else if (c.id === 0x49) ids ??= c; else if (c.sub) walk(c.s, c.e); } };
    walk(m.s, m.e); if (!v || !t || !tex.length) continue;
    const P = (i) => [0, 1, 2].map((k) => b.readFloatLE(v.s + i * 12 + k * 4));
    for (let p = t.s, n = 0; p + 32 <= t.e; p += 32, n++) {
      const [A, B, C] = [0, 4, 8].map((o) => P(b.readUInt32LE(p + o)));
      const matAt = ids && ids.s + (n + 1) * 4 <= ids.e ? ids.s + n * 4 : null, name = tex[matAt === null ? 0 : b.readUInt32LE(matAt)] ?? tex[0];
      triangles.push({ points: [A, B, C], texture: name });
    }
  }
  return accumulateGroundAreas(triangles);
}

// colour tone: a second, independent reading from the texture pixels (not the names)
let texDirs;
const tones = new Map();
function tone(tex, files) {
  const n = tex.toLowerCase().replace(/^.*[\/]/, '').replace(/.(tga|dds)$/, ''), key = files + '|' + n;
  if (tones.has(key)) return tones.get(key);
  let out = null;
  texDirs ??= fs.readdirSync(path.dirname(ARCH), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => path.join(path.dirname(ARCH), d.name));
  const f = [files, ...texDirs].map((d) => path.join(d, n + '.dds')).find((p) => fs.existsSync(p));
  if (f) try { const { rgb } = decodeDDS(fs.readFileSync(f)); const k = rgb.length / 3; let r = 0, g = 0, b = 0; for (let i = 0; i < rgb.length; i += 3) { r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; } r = Math.round(r / k); g = Math.round(g / k); b = Math.round(b / k);
    const light = Math.round((r + g + b) / 3), sat = Math.round((100 * (Math.max(r, g, b) - Math.min(r, g, b))) / Math.max(r, g, b, 1));
    out = { r, g, b, light, sat, band: light >= 140 && sat <= 18 ? 'pale' : light < 55 ? 'dark' : g >= r && g > b * 1.08 ? 'green' : r > g && g > b && sat >= 18 ? 'warm' : 'grey' }; } catch {}
  tones.set(key, out); return out;
}
function palette(areas, files) {
  let total = 0, r = 0, g = 0, b = 0, sat = 0; const bands = {};
  for (const [tex, a] of Object.entries(areas)) { const t = tone(tex, files); if (!t) continue; total += a; r += t.r * a; g += t.g * a; b += t.b * a; sat += t.sat * a; bands[t.band] = (bands[t.band] || 0) + a; }
  if (!total) return null;
  const rgb = [r, g, b].map((v) => Math.round(v / total)), pct = Object.fromEntries(Object.entries(bands).map(([k, a]) => [k, Math.round((100 * a) / total)]));
  const colourTheme = (pct.pale || 0) >= 25 ? 'snow' : (pct.green || 0) >= 30 ? 'green' : (pct.warm || 0) >= 35 ? 'desert' : (pct.dark || 0) >= 50 ? 'dark' : 'rock or city';
  return { rgb, hex: '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join(''), light: Math.round((rgb[0] + rgb[1] + rgb[2]) / 3), saturation: Math.round(sat / total), bandsPct: pct, colourTheme };
}

function main() {
  const dirs = new Map();
  for (const dir of [path.join(SRC, 'community'), SRC]) for (const d of fs.readdirSync(dir, { withFileTypes: true }))
    if (d.isDirectory() && d.name !== 'community' && fs.existsSync(path.join(dir, d.name, 'files'))) dirs.set(d.name.replace(/^c&c_/i, '').toLowerCase(), path.join(dir, d.name, 'files'));

  const themes = {};
  for (const [name, files] of dirs) {
    const w3d = fs.readdirSync(files).filter((f) => /\.w3d$/i.test(f)).sort((a, b) => fs.statSync(path.join(files, b)).size - fs.statSync(path.join(files, a)).size)[0];
    if (!w3d) continue;
    const sum = {}; let total = 0, known = 0;
    const areas = groundAreas(path.join(files, w3d));
    for (const [tex, a] of Object.entries(areas)) { total += a; const th = textureTheme(tex, [files]); if (th) { sum[th] = (sum[th] || 0) + a; if (th !== 'base') known += a; } }
    const share = Object.fromEntries(Object.entries(sum).filter(([k]) => k !== 'base').map(([k, a]) => [k, Math.round((100 * a) / Math.max(known, 1))]).sort((a, b) => b[1] - a[1]));
    // a ground look (snow, desert, green, volcanic) names the map if it is a real part of it; rock and city only if nothing else is
    const look = ['snow', 'desert', 'green', 'volcanic'].filter((k) => (share[k] || 0) >= 20).sort((a, b) => share[b] - share[a])[0];
    const theme = look ?? Object.keys(share)[0] ?? 'unknown';
    const colour = palette(areas, files);
    const agrees = !colour ? null : colour.colourTheme === theme || (colour.colourTheme === 'rock or city' && ['rock', 'city'].includes(theme));
    themes[name] = { theme, colour, agrees, tags: Object.keys(share).filter((k) => share[k] >= 15), sharePct: share, knownGroundPct: Math.round((100 * known) / Math.max(total, 1)) };
  }
  // owner corrections win: theme-overrides.json next to this script, e.g. {"m07": "city"}
  const over = path.join(ROOT, 'tools/map-lab/theme-overrides.json');
  if (fs.existsSync(over)) for (const [n, t] of Object.entries(JSON.parse(fs.readFileSync(over, 'utf8')))) if (themes[n]) Object.assign(themes[n], { theme: t, ownerChecked: true });
  atomicWrite(path.join(L, 'map-themes.json'), JSON.stringify(themes, null, 1));

  // what our own designs and kits use
  const ourModels = new Set();
  for (const d of ['designs', 'recipes']) for (const f of fs.existsSync(path.join(RB, d)) ? fs.readdirSync(path.join(RB, d)) : []) if (f.endsWith('.json')) for (const m of fs.readFileSync(path.join(RB, d, f), 'utf8').matchAll(/"model"\s*:\s*"([^"]+)"/g)) ourModels.add(m[1].toLowerCase());

  const rows = readJournal(path.join(L, 'dataset-props.jsonl'));
  const objects = new Map();
  for (const r of rows) {
    r.theme = themes[r.map]?.theme ?? 'unknown';
    if (r.map.startsWith('ours')) continue;
    const o = objects.get(r.model) ?? { model: r.model, kind: r.kind, stock: r.stock, placed: 0, themes: {}, maps: new Set() };
    o.placed++; o.maps.add(r.map); (o.themes[r.theme] ??= new Set()).add(r.map); objects.set(r.model, o);
  }
  atomicWrite(path.join(L, 'dataset-props.jsonl'), rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
  const list = [...objects.values()].map((o) => ({ ...o, maps: o.maps.size, themes: Object.fromEntries(Object.entries(o.themes).map(([k, v]) => [k, v.size])), usedByUs: ourModels.has(o.model) })).sort((a, b) => b.maps - a.maps || b.placed - a.placed);
  atomicWrite(path.join(L, 'objects-by-theme.jsonl'), list.map((o) => JSON.stringify(o)).join('\n') + '\n');
  const judged = Object.entries(themes).filter(([, t]) => t.agrees !== null);
  const mid = (a) => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : '');
  const bench = {}; for (const [, t] of judged) if (t.agrees || t.ownerChecked) (bench[t.theme] ??= []).push(t.colour);
  atomicWrite(path.join(L, 'COLOUR-TONES.md'), `# Ground colour tones

From ground texture pixels weighted by area; lighting and fog are not counted. Two readings (texture names, colours) agree on ${judged.filter(([, t]) => t.agrees).length} of ${judged.length} maps.

## Benchmarks (maps where both agree or the owner checked)
| theme | maps | brightness | saturation | pale % |
|---|---:|---:|---:|---:|
${Object.entries(bench).map(([k, a]) => `| ${k} | ${a.length} | ${mid(a.map((c) => c.light))} | ${mid(a.map((c) => c.saturation))} | ${mid(a.map((c) => c.bandsPct.pale || 0))} |`).join('\n')}

## Every map
| map | by name | by colour | agree | average | brightness | pale % |
|---|---|---|---|---|---:|---:|
${judged.sort((a, b) => a[1].agrees - b[1].agrees).map(([n, t]) => `| ${n} | ${t.theme} | ${t.colour.colourTheme} | ${t.agrees ? 'yes' : 'NO'} | ${t.colour.hex} | ${t.colour.light} | ${t.colour.bandsPct.pale || 0} |`).join('\n')}
`);
  console.log('colour agrees on', judged.filter(([, t]) => t.agrees).length, 'of', judged.length);
  console.log('disagree:', judged.filter(([, t]) => !t.agrees).map(([n, t]) => `${n} ${t.theme}/${t.colour.colourTheme}`).join(', '));
  const o = themes['ours_mb-labfps']?.colour; if (o) console.log('ours', JSON.stringify(o)); console.log(fs.readFileSync(path.join(L, 'COLOUR-TONES.md'), 'utf8').split('## Every')[0]);
  const byTheme = {}; for (const [n, t] of Object.entries(themes)) (byTheme[t.theme] ??= []).push(n);
  atomicWrite(path.join(L, 'OBJECTS-BY-THEME.md'), `# Maps and objects by theme\n\nTheme is worked out by script from ground textures; check any that look wrong. "ours" = already in one of our designs. Not-stock models are for learning only.\n\n## Maps\n${Object.entries(byTheme).sort((a, b) => b[1].length - a[1].length).map(([t, n]) => `- **${t}** (${n.length}): ${n.sort().join(', ')}`).join('\n')}\n\n## Objects (on 2 or more maps)\n| model | kind | stock | ours | maps | themes (maps) |\n|---|---|---|---|---:|---|\n${list.filter((o) => o.maps >= 2).map((o) => `| ${o.model} | ${o.kind} | ${o.stock ? 'yes' : 'no'} | ${o.usedByUs ? 'yes' : ''} | ${o.maps} | ${Object.entries(o.themes).map(([k, v]) => `${k} ${v}`).join(', ')} |`).join('\n')}\n`);
  console.log(Object.entries(byTheme).map(([t, n]) => `${t} ${n.length}: ${n.join(' ')}`).join('\n'));
  console.log('objects', list.length, 'stock', list.filter((o) => o.stock).length, 'already used by us', list.filter((o) => o.usedByUs).length, 'stock and not yet used', list.filter((o) => o.stock && !o.usedByUs).length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main();
