import { KIT_ROOT } from './kit-root.mjs';
// mesh-flags-study.mjs (25 Nov 2026): research R2 (why the player stops at our tunnel mouth). Lists stock terrain meshes (tools/game-data/Archive/always/mp_under.w3d) with their W3D collision attributes
// (MESH_HEADER3 attributes u32, bits: 0x1 geometry type, 0x10 collision physical, 0x20 collision projectile, 0x40 collision visibility, 0x80 collision camera, 0x1000 hide, 0x2000 two-sided, ...) and prints the attribute value per mesh-name family,
// then compares with the attributes of our PW_ meshes in a built terrain (default: the newest canyon d1 build output if found). Usage: node mesh-flags-study.mjs [file.w3d]
import { readFileSync, writeFileSync } from 'node:fs';
import { listMeshes } from './w3d-move.mjs';
const f = process.argv[2] || (KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d');
const buf = readFileSync(f); const metas = listMeshes(buf);
const attrOf = (m) => { let p = m.ds; while (p + 8 <= m.de) { const t = buf.readUInt32LE(p), raw = buf.readUInt32LE(p + 4), size = raw & 0x7fffffff; if (t === 0x1f) return buf.readUInt32LE(p + 8 + 4); p += 8 + size; } return null; };
const fam = (n) => String(n).replace(/[0-9_]+$/g, '').replace(/\d+/g, '#');
const by = new Map(); for (const m of metas) { const a = attrOf(m); const k = fam(m.name) + ' | 0x' + (a === null ? 'null' : a.toString(16)); by.set(k, (by.get(k) || 0) + 1); }
const rows = [...by.entries()].sort((a, b) => b[1] - a[1]); const lines = [`# Mesh attribute study of ${f.split('/').pop()}: ${metas.length} meshes`, '', '| name family | attributes | count |', '|---|---|---|', ...rows.map(([k, c]) => `| ${k.split(' | ')[0]} | ${k.split(' | ')[1]} | ${c} |`)];
const dist = new Map(); for (const m of metas) { const a = attrOf(m); dist.set(a, (dist.get(a) || 0) + 1); } lines.push('', '## Attribute value distribution', ...[...dist.entries()].sort((a, b) => b[1] - a[1]).map(([a, c]) => `- 0x${a === null ? 'null' : a.toString(16)}: ${c} meshes`));
const tun = metas.filter((m) => /TUN|TNL|CAVE|TUBE|PIPE|RAMP|STAIR|FLR|FLOOR/i.test(m.name)).slice(0, 40); lines.push('', '## Tunnel/ramp/floor-like meshes (first 40)', ...tun.map((m) => `- ${m.name}: attr 0x${(attrOf(m) ?? 0).toString(16)}, size ${m.size.map((x) => x.toFixed(1)).join(' x ')}`));
writeFileSync((KIT_ROOT + '/updateforclaude/reports/mesh-flags-under.md'), lines.join('\n')); console.log(lines.slice(0, 40).join('\n'));
