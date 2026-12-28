import { KIT_ROOT } from './kit-root.mjs';
// tunnel-study.mjs (25 Nov 2026): STEP 1 of the tunnel study workflow (bible\core\TUNNEL-STUDY.md). Pure extraction, no AI, so the local AI / chat bridge can run it alone.
// Reads every stock W3D (multiplayer maps in map-system\stock, mission maps M00..M13 in game-data\mixes) and writes ONE small markdown file per map into
// updateforclaude\research\tunnel-study\in\<map>.md listing the tunnel / cave / tube / sewer / mine style pieces: file, size, triangles, bounding box, textures, mesh names,
// plus the level's dependency list lines that look like tunnel furniture (lights, pipes, doors, vents, crates...). The AI step tags each piece (stone / metal / concrete / cave rock ...).
// Usage: node tunnel-study.mjs [map folder names...]     (default: all)
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';
const T = (KIT_ROOT + '/tools/'), OUT = (KIT_ROOT + '/updateforclaude/research/tunnel-study/in/');
mkdirSync(OUT, { recursive: true });
const SRC = []; for (const d of readdirSync(T + 'map-system/stock')) if (existsSync(join(T + 'map-system/stock', d)) && /^C&C_/.test(d)) SRC.push({ map: d, dir: join(T + 'map-system/stock', d) });
for (const d of readdirSync(T + 'game-data/mixes')) if (/^M\d\d.*__Data$/.test(d) || /^Skirmish/.test(d)) SRC.push({ map: d.replace(/__Data$/, ''), dir: join(T + 'game-data/mixes', d) });
const want = process.argv.slice(2);
const TUN = /tun|cave|tube|sewer|mine|tnl|corridor|vent|duct|culvert|bunker|catacomb|pipe/i, FURN = /light|lamp|pipe|vent|door|crate|barrel|fan|grate|cable|lift|torch|fire|sign|beam|rail|cart/i;
const kids = (b, s, e) => { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; };
function meshInfo(b, m) { const tex = new Set(); let tris = 0, passes = 0, lights = 0;
  (function w(s, e) { for (const k of kids(b, s, e)) { if (k.t === 0x32) tex.add(b.toString('latin1', k.ds, k.de).replace(/\0.*$/, '').toLowerCase()); if (k.t === 0x20) tris += (k.de - k.ds) / 32; if (k.t === 0x38) passes++; if (k.t === 0x1f && b.readUInt32LE(k.ds + 12) & 0x4) lights++; if (k.c) w(k.ds, k.de); } })(m.ds, m.de);
  return { tex: [...tex], tris, passes }; }
let totalFiles = 0;
for (const { map, dir } of SRC) { if (want.length && !want.includes(map)) continue;
  const rows = []; let w3ds = 0;
  for (const f of readdirSync(dir).filter((n) => /\.w3d$/i.test(n))) { w3ds++; let b, ms; try { b = readFileSync(join(dir, f)); ms = listMeshes(b); } catch { continue; }
    const named = ms.filter((m) => TUN.test(m.name) || TUN.test(m.container || '')), fileHit = TUN.test(f), pick = fileHit ? ms : named; if (!pick.length) continue;
    const tex = new Set(); let tris = 0, passes = 0; const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const m of pick) { const i = meshInfo(b, m); i.tex.forEach((x) => tex.add(x)); tris += i.tris; passes = Math.max(passes, i.passes); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], m.min[k]); mx[k] = Math.max(mx[k], m.max[k]); } }
    rows.push({ f, kb: Math.round(b.length / 1024), meshes: pick.length, of: ms.length, tris: Math.round(tris), dims: mx.map((v, k) => +(v - mn[k]).toFixed(1)), tex: [...tex].slice(0, 12), names: pick.slice(0, 6).map((m) => m.name) }); }
  let dep = []; for (const f of readdirSync(dir).filter((n) => /\.dep$/i.test(n))) dep = dep.concat((readFileSync(join(dir, f), "latin1").match(/[A-Za-z0-9_+#-]+\.(?:w3d|tga|dds)/g) || []).filter((t) => FURN.test(t) || TUN.test(t)));   // the .dep file is binary: take the file-name tokens
  dep = [...new Set(dep)].slice(0, 40); totalFiles += rows.length;
  const md = [`# Tunnel-style pieces in ${map}`, '', `${w3ds} W3D files in the archive; ${rows.length} contain tunnel / cave / tube / sewer / mine style meshes (matched by name). Dimensions are x,y,z in metres. Textures are the texture names the pieces use.`, '',
    rows.length ? '| file | KB | meshes (of file) | triangles | size x,y,z | textures | mesh names |\n|---|---|---|---|---|---|---|\n' + rows.map((r) => `| ${r.f} | ${r.kb} | ${r.meshes} (${r.of}) | ${r.tris} | ${r.dims.join(', ')} | ${r.tex.join(' ')} | ${r.names.join(' ')} |`).join('\n') : '(no tunnel-style meshes found by name)', '',
    '## Dependency list lines that look like tunnel furniture (lights, pipes, doors, vents, crates ...)', '', dep.length ? dep.map((d) => '- ' + d).join('\n') : '(none)', ''].join('\n');
  writeFileSync(OUT + map.replace(/[^\w.-]/g, '_') + '.md', md); console.log(map.padEnd(20), 'w3d', String(w3ds).padStart(3), 'tunnel-style files', rows.length, 'dep lines', dep.length); }
console.log('files written to', OUT, '| tunnel-style files total', totalFiles);
