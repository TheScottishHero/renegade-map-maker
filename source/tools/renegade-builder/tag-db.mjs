import { KIT_ROOT } from './kit-root.mjs';
// tag-db.mjs - THE tagging database for textures, models and objects; grows over time (22 Nov).
// game-data/catalog/tags-db.json = { textures: {name: rec}, models: {name: rec}, objects: {name: rec}, environments: {map: env}, log: [...] }
// Automatic fields come from the catalogues and are refreshed by `build`:
//   textures: material, theme, role, main_use, used_as, colour (name + rgb + brightness + contrast, from the real .dds pixels),
//             maps, environments, examples (map + mesh), pairs_with (textures used on the same meshes = blend partners / joins), in_archive
//   models:   kind, maps / missions, count, file size, above_ground;   objects: tag, class, preset, model, missions, example
// Added tags (from people, Ollama, vision models, the owner AI, Codex) live in rec.added[] = { tags: {...}, note, source, model, confidence, date }
// and are NEVER overwritten by build.  Commands:
//   node tag-db.mjs build                         rebuild the automatic part (keeps every added tag)
//   node tag-db.mjs merge <file.json> [source]    add tags: [{ kind: "texture"|"model"|"object", name, tags: {...}, note, model, confidence }]
//   node tag-db.mjs find <words...>               search names and tags (e.g. "brown cliff desert", "metal floor", "tree snow")
//   node tag-db.mjs show <name>                   one record in full
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { decodeDDS } from './dds-to-png.mjs';
const T = (KIT_ROOT + '/tools'), C = T + '/game-data/catalog/', A = T + '/game-data/Archive/always/', DB = C + 'tags-db.json';
const load = (f, d) => { try { return JSON.parse(readFileSync(C + f, 'utf8')); } catch { return d; } };
const db = existsSync(DB) ? JSON.parse(readFileSync(DB, 'utf8')) : { textures: {}, models: {}, objects: {}, environments: {}, log: [] };
// environments of every map / mission (edit freely: build keeps what is here and only adds missing ones)
const ENV = { Under: 'snow, mountain, night', Mesa: 'snow, mesa plateau', Glacier_Flying: 'snow, glacier', Canyon: 'desert canyon', Walls: 'desert, walled valley', Walls_Flying: 'desert, walled valley',
  Hourglass: 'desert, hills', Complex: 'industrial, desert', Volcano: 'volcanic, jungle', City: 'urban city', City_Flying: 'urban city', Field: 'green, river valley', Islands: 'tropical islands, beach, water',
  M00_Tutorial: 'training base', M01: 'green coast, village', M02: 'snow, mountain base', M03: 'tropical beach, island base', M04: 'ship interior (metal)', M05: 'village, church, snow', M06: 'city ruins, church',
  M07: 'snow, mountain village', M08: 'desert, temple, alien lab', M09: 'lab interior', M10: 'industrial base', M11: 'GDI base interior', M13: 'Nod temple, final base' };
for (const [k, v] of Object.entries(ENV)) db.environments[k] ||= v;
const cmd = process.argv[2];
const colourName = ([r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2 / 255, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255) || 1);
  if (l > 0.85) return 'white'; if (l < 0.15) return 'black'; if (s < 0.15) return l > 0.6 ? 'light grey' : l > 0.35 ? 'grey' : 'dark grey';
  let h = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; h = (h * 60 + 360) % 360;
  const base = h < 15 || h >= 345 ? 'red' : h < 40 ? (l < 0.45 ? 'brown' : 'orange') : h < 65 ? (l < 0.45 ? 'olive' : s < 0.35 ? 'tan' : 'yellow') : h < 160 ? 'green' : h < 200 ? 'teal' : h < 260 ? 'blue' : h < 300 ? 'purple' : 'pink';
  return (l < 0.35 ? 'dark ' : l > 0.7 ? 'light ' : '') + base; };
const colourOf = (tex) => { const f = A + tex.replace(/\.(tga|dds)$/i, '') + '.dds'; if (!existsSync(f)) return null; try { const im = decodeDDS(readFileSync(f)); let r = 0, g = 0, b = 0, n = 0, l2 = 0; const step = Math.max(1, Math.floor(im.w * im.h / 4096));
  for (let i = 0; i < im.w * im.h; i += step) { const R = im.rgb[i * 3], G = im.rgb[i * 3 + 1], B = im.rgb[i * 3 + 2]; r += R; g += G; b += B; l2 += ((R + G + B) / 3) ** 2; n++; }
  const rgb = [r / n, g / n, b / n].map(Math.round), lum = (rgb[0] + rgb[1] + rgb[2]) / 3; return { name: colourName(rgb), rgb, brightness: +(lum / 255).toFixed(2), contrast: +(Math.sqrt(Math.max(0, l2 / n - lum * lum)) / 128).toFixed(2) }; } catch { return null; } };
if (cmd === 'build') {
  const keepAdded = (bucket, name) => (db[bucket][name] && db[bucket][name].added) || [];
  for (const t of load('texture-catalog.json', [])) { const maps = Object.keys(t.used_in || {}).map((m) => m.replace('C&C_', '')); db.textures[t.texture] = { kind: 'texture', name: t.texture, material: t.material, theme: t.theme, role: t.role, main_use: t.main_use, used_as: t.used_as,
    colour: colourOf(t.texture) || (db.textures[t.texture] && db.textures[t.texture].colour) || null, maps, environments: [...new Set(maps.map((m) => db.environments[m]).filter(Boolean))], examples: t.examples, pairs_with: t.pairs_with, m2: t.m2, in_archive: t.in_archive, added: keepAdded('textures', t.texture) }; }
  for (const m of load('model-catalog.json', [])) db.models[m.model] = { kind: 'model', name: m.model, type: m.kind, maps: Object.keys(m.maps || {}), environments: [...new Set(Object.keys(m.maps || {}).map((x) => db.environments[x.replace('C&C_', '')]).filter(Boolean))], count: m.count, file_bytes: m.file, above_ground: m.above_ground, examples: m.samples, added: keepAdded('models', m.model) };
  for (const o of load('mission-objects.json', [])) { const n = o.key.replace(/^(static|dynamic):/, ''); const bucket = o.layer === 'static' ? 'models' : 'objects';
    const prev = db[bucket][n] || {}; db[bucket][n] = { ...prev, kind: bucket === 'models' ? 'model' : 'object', name: n, type: bucket === 'models' && prev.type && prev.type !== prev.tag ? prev.type : o.tag, tag: o.tag, cls: o.cls, preset: o.preset, model: o.model, missions: Object.keys(o.missions || {}).map((m) => m.replace(/__backup.*/, '')), environments: [...new Set(Object.keys(o.missions || {}).map((m) => db.environments[m.replace(/__backup.*/, '')]).filter(Boolean))], count: (prev.count || 0) + o.count, examples: [...(prev.examples || []), o.example].filter(Boolean).slice(0, 4), added: keepAdded(bucket, n) }; }
  db.log.push({ date: new Date().toISOString(), action: 'build', textures: Object.keys(db.textures).length, models: Object.keys(db.models).length, objects: Object.keys(db.objects).length });
  writeFileSync(DB, JSON.stringify(db, null, 1));
  const byCol = {}; for (const t of Object.values(db.textures)) if (t.colour) (byCol[t.colour.name] ||= []).push(t.name);
  console.log(`tags-db: ${Object.keys(db.textures).length} textures (${Object.values(db.textures).filter((t) => t.colour).length} with colour), ${Object.keys(db.models).length} models, ${Object.keys(db.objects).length} objects\ncolours: ` + Object.entries(byCol).sort((a, b) => b[1].length - a[1].length).map(([c, l]) => c + ' ' + l.length).join(', '));
} else if (cmd === 'merge') {
  const items = JSON.parse(readFileSync(process.argv[3], 'utf8')), source = process.argv[4] || process.argv[3]; let n = 0, miss = [];
  for (const it of Array.isArray(items) ? items : items.items || []) { const bucket = { texture: 'textures', model: 'models', object: 'objects' }[it.kind] || 'textures'; const name = String(it.name || it.texture || it.model || '').toLowerCase();
    const key = Object.keys(db[bucket]).find((k) => k.toLowerCase() === name || k.toLowerCase() === name + '.tga'); if (!key) { miss.push(name); continue; }
    db[bucket][key].added.push({ tags: it.tags || {}, note: it.note || null, source, model: it.model_used || it.model || null, confidence: it.confidence ?? null, date: new Date().toISOString().slice(0, 10) }); n++; }
  db.log.push({ date: new Date().toISOString(), action: 'merge', source, added: n, unknown: miss.length }); writeFileSync(DB, JSON.stringify(db, null, 1));
  console.log(`merged ${n} tag sets from ${source}${miss.length ? '; unknown names: ' + miss.slice(0, 20).join(', ') : ''}`);
} else if (cmd === 'find') {
  const words = process.argv.slice(3).join(' ').toLowerCase().split(/\s+/).filter(Boolean); const all = [...Object.values(db.textures), ...Object.values(db.models), ...Object.values(db.objects)];
  const sc = all.map((r) => { const s = JSON.stringify([r.name, r.material, r.theme, r.main_use, r.type, r.tag, r.colour && r.colour.name, r.environments, r.maps, r.missions, r.added]).toLowerCase(); return { r, k: words.filter((w) => s.includes(w)).length }; }).filter((x) => x.k).sort((a, b) => b.k - a.k || (b.r.m2 || b.r.count || 0) - (a.r.m2 || a.r.count || 0));
  for (const { r, k } of sc.slice(0, 30)) console.log(`[${k}/${words.length}] ${r.kind} ${r.name}: ${[r.material, r.colour && r.colour.name, r.main_use || r.type, r.theme, (r.maps || r.missions || []).slice(0, 4).join('/'), r.added && r.added.length ? r.added.length + ' added tags' : ''].filter(Boolean).join(', ')}`);
} else if (cmd === 'show') { const n = (process.argv[3] || '').toLowerCase(); for (const b of ['textures', 'models', 'objects']) for (const [k, r] of Object.entries(db[b])) if (k.toLowerCase() === n || k.toLowerCase() === n + '.tga') console.log(JSON.stringify(r, null, 1)); }
else console.log('usage: node tag-db.mjs build | merge <file.json> [source] | find <words> | show <name>');
