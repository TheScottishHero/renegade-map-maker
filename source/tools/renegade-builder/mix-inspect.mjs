import { KIT_ROOT } from './kit-root.mjs';
// mix-inspect.mjs - break down ANY Renegade map package (.mix), e.g. a custom map someone made, to learn how it was built (22 Nov).
// Extracts it to <out>/files, then reports: entries; geometry (meshes, mesh name groups, triangles, size, heights, slopes, which
// textures are stock vs NEW custom ones, blended layers); static objects (.lsd: models placed by name, compared with the stock catalogue);
// dynamic objects (.ldd: presets by name/class, spawners, buildings); a top-down picture. Writes <out>/REPORT.md and report.json.
// Usage: node mix-inspect.mjs <map.mix> <out-dir>        (put downloaded maps in C:\CHATGPT\Projects\Renegade\custom-maps-inbox\)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, basename } from 'node:path';
import { readMix } from './mix-lib.mjs';
import { listMeshes } from './w3d-move.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
const T = (KIT_ROOT + '/tools'), A = T + '/game-data/Archive/always/';
const [mixFile, out] = process.argv.slice(2); if (!mixFile || !out) { console.log('usage: node mix-inspect.mjs <map.mix> <out-dir>'); process.exit(1); }
mkdirSync(join(out, 'files'), { recursive: true });
const { entries } = readMix(mixFile); for (const e of entries) writeFileSync(join(out, 'files', e.name.replace(/[\\/:]/g, '_')), e.data);
const R = { map: basename(mixFile), entries: entries.map((e) => ({ name: e.name, bytes: e.data.length })) };
const L = []; const say = (s) => L.push(s);
say(`# ${R.map}\n\n${entries.length} files: ` + entries.map((e) => `${e.name} (${(e.data.length / 1024).toFixed(0)} KB)`).join(', '));
// geometry
const texCat = new Map(JSON.parse(readFileSync(T + '/game-data/catalog/texture-catalog.json', 'utf8')).map((t) => [t.texture, t]));
const w3ds = entries.filter((e) => /\.w3d$/i.test(e.name)).sort((a, b) => b.data.length - a.data.length);
for (const e of w3ds.slice(0, 6)) {
  const ms = listMeshes(e.data), grp = {}; for (const m of ms) { const g = m.name.toUpperCase().replace(/[^A-Z_^#]/g, '').replace(/_+$/, ''); grp[g] = (grp[g] || 0) + 1; }
  const tex = [...new Set((e.data.toString('latin1').match(/[A-Za-z0-9_\-+\\]{2,40}\.(tga|dds)/gi) || []).map((s) => s.toLowerCase()))];
  const stock = tex.filter((t) => texCat.has(t) || existsSync(A + t.replace(/\.(tga|dds)$/, '') + '.dds')), custom = tex.filter((t) => !stock.includes(t) && !/\+\\/.test(t));   // "<map>+\N" = baked lightmaps, not custom art
  R[e.name] = { meshes: ms.length, groups: grp, textures: tex, custom_textures: custom };
  say(`\n## Geometry ${e.name}: ${ms.length} meshes\nMesh groups: ${Object.entries(grp).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([g, n]) => g + ' ' + n).join(', ')}\nTextures (${tex.length}): stock ${stock.length}, NEW/custom ${custom.length}${custom.length ? ': ' + custom.slice(0, 40).join(', ') : ''}\nStock textures by use: ` + stock.slice(0, 40).map((t) => { const c = texCat.get(t); return c ? `${t} (${c.main_use || c.role}, ${c.theme})` : t; }).join(', '));
}
if (w3ds[0]) { try { const s = execFileSync(process.execPath, [join(import.meta.dirname, 'terrain-study.mjs'), 'ours:' + join(out, 'files', w3ds[0].name), '--png=' + out, '--top'], { encoding: 'utf8' }); say('\n## Terrain measures (terrain-study)\n```\n' + s.trim() + '\n```'); } catch (e) { say('terrain-study failed: ' + e.message.slice(0, 200)); } }
// statics
const lsd = entries.find((e) => /\.lsd$/i.test(e.name)); const mcat = new Set(JSON.parse(readFileSync(T + '/game-data/catalog/model-catalog.json', 'utf8')).map((m) => m.model));
if (lsd) { try { const st = readStatics(lsd.data), by = {}; for (const s of st) { const n = s.name.includes('.') ? s.name.split('.')[0] + '.*' : s.name; by[n] = (by[n] || 0) + 1; }
  R.statics = by; say(`\n## Static objects (.lsd): ${st.length}\n` + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 80).map(([n, c]) => `- ${n} x${c}${!n.includes('.*') && !mcat.has(n.toLowerCase()) ? ' (not in our model catalogue)' : ''}`).join('\n')); } catch (e) { say('lsd read failed: ' + e.message); } }
// dynamic objects: preset names from presets-index.csv
const ldd = entries.find((e) => /\.ldd$/i.test(e.name));
if (ldd) { const presets = {}; for (const l of readFileSync(T + '/game-data/catalog/presets-index.csv', 'latin1').split('\n').slice(1)) { const m = l.match(/^([^,]*),"([^"]*)",(\d+),([^,]*),([^,]*)/); if (m) presets[+m[3]] = m[2] + (m[5] ? ' [' + m[5] + ']' : ''); }
  const b = ldd.data, cnt = {}; for (let p = 0; p + 6 <= b.length; p++) { if (b[p] === 2 && b[p + 1] === 4 && p > 8) { const v = b.readUInt32LE(p + 2); if (presets[v] && (b.readUInt32LE(p - 8) === 0x364ca02f || b.readUInt32LE(p - 6) === 0x364ca02f || true)) { } } }
  // robust count: spawner records (0x3c7f88ce micro 3) + object preset micros inside 0x364ca02f
  for (let p = 0; p + 8 <= b.length; p++) { const t = b.readUInt32LE(p); if (t !== 0x364ca02f && t !== 0x3c7f88ce) continue; const sz = b.readUInt32LE(p + 4) & 0x7fffffff; let q = p + 8; while (q + 2 <= p + 8 + sz && q + 2 <= b.length) { const id = b[q], len = b[q + 1]; if (((t === 0x364ca02f && id === 2) || (t === 0x3c7f88ce && id === 3)) && len === 4) { const v = b.readUInt32LE(q + 2), n = (t === 0x3c7f88ce ? 'spawner: ' : '') + (presets[v] || 'preset ' + v); cnt[n] = (cnt[n] || 0) + 1; } q += 2 + len; } }
  R.dynamic = cnt; say(`\n## Dynamic objects (.ldd): ${Object.values(cnt).reduce((s, v) => s + v, 0)}\n` + Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 80).map(([n, c]) => `- ${n} x${c}`).join('\n')); }
say(`\nTop-down picture: ${out}/ours_*.png. Extracted files: ${out}/files/.`);
writeFileSync(join(out, 'REPORT.md'), L.join('\n')); writeFileSync(join(out, 'report.json'), JSON.stringify(R, null, 1));
console.log(L.slice(0, 3).join('\n') + `\n... full report: ${out}/REPORT.md`);
