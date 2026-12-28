import { KIT_ROOT } from './kit-root.mjs';
// model-catalog.mjs - every STANDALONE model the stock maps place as a static object (trees, bushes, smoke, fire, wrecks, signs...) (22 Nov).
// A static object whose name has no "." is a whole W3D model from the game archive (e.g. PINE_SNO, DSP_PEDISTAL); it can be placed in
// our maps by name with design.models / terrain.scatter {model}. Per model: maps, count, size of the model file, kind guess, and how
// high above the ground stock puts it (z minus ground: ~0 = standing on the ground).
// Writes game-data/catalog/model-catalog.json and prints a summary. Usage: node model-catalog.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { readStatics } from './lsd-statics-survey.mjs';
import { loadGround } from './ground-height.mjs';
import { terrainFile } from './structure-kits.mjs';
const T = (KIT_ROOT + '/tools'), A = T + '/game-data/Archive/always/', S = T + '/map-system/stock/';
const kind = (n) => (/smoke|steam|dust/i.test(n) ? 'smoke' : /fire|flame|burn/i.test(n) ? 'fire' : /tree|pine|palm/i.test(n) ? 'tree' : /bush|grass|plant|shrub/i.test(n) ? 'bush' : /wreck|dest|dmg|crash|hulk/i.test(n) ? 'wreck' : /lamp|light|lite/i.test(n) ? 'light' : /^e_/i.test(n) ? 'effect' : 'object');
const cat = {};
for (const map of readdirSync(S)) {
  const dir = S + map + '/'; if (!statSync(dir).isDirectory()) continue; const f = readdirSync(dir).find((n) => /\.lsd$/i.test(n)); if (!f) continue;
  let st; try { st = readStatics(readFileSync(dir + f)); } catch { continue; }
  let G = null; try { G = loadGround(terrainFile(map)); } catch {}
  for (const s of st) { if (s.name.includes('.')) continue; const n = s.name.toLowerCase(), x = s.t[3], y = s.t[7], z = s.t[11];
    const g = G ? G.height(x, y, 'top') : null; const e = (cat[n] ||= { model: n, kind: kind(n), maps: {}, count: 0, file: existsSync(A + n + '.w3d') ? statSync(A + n + '.w3d').size : 0, above_ground: [], samples: [] });
    e.count++; e.maps[map] = (e.maps[map] || 0) + 1; if (g !== null) e.above_ground.push(+(z - g).toFixed(1)); if (e.samples.length < 3) e.samples.push({ map, at: [+x.toFixed(1), +y.toFixed(1), +z.toFixed(1)] }); }
}
const list = Object.values(cat).map((e) => { const a = e.above_ground.sort((p, q) => p - q); return { ...e, above_ground: a.length ? a[a.length >> 1] : null, in_archive: e.file > 0 }; }).sort((a, b) => b.count - a.count);
writeFileSync(T + '/game-data/catalog/model-catalog.json', JSON.stringify(list, null, 1));
const by = {}; for (const e of list) (by[e.kind] ||= []).push(e);
for (const [k, v] of Object.entries(by)) console.log(`${k.padEnd(7)} ${v.length}: ` + v.slice(0, 18).map((e) => `${e.model}(${e.count}${e.in_archive ? '' : ' NOT IN ARCHIVE'}, ${Object.keys(e.maps).map((m) => m.replace('C&C_', '')).join('/')})`).join(' '));
console.log(`\n${list.length} standalone models -> game-data/catalog/model-catalog.json`);
