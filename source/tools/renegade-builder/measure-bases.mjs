// measure-bases.mjs (25 Dec 2026): the real outline of every base building and the real harvester roads, read from a finished map.
// Base clutter used to be kept off the pads only, and only off GDI's; the airstrip reaches 16 m past its pad, so crates ended up inside it.
// Both sides are folded onto the west half, because clutter is placed there and mirrored. Usage: node measure-bases.mjs <map folder>
import fs from 'node:fs';
import path from 'node:path';
import { readMix } from './mix-lib.mjs';
import { drawnMeshes } from './drawn-meshes.mjs';
const dir = process.argv[2], mix = fs.readdirSync(dir).find((f) => /^C&C_.*\.mix$/.test(f) && !/before-id-fix/.test(f)), m = readMix(path.join(dir, mix));
const cells = new Set();
for (const q of drawnMeshes(Buffer.from(m.entries.find((e) => /^c&c_.*\.w3d$/i.test(e.name)).data))) if (/^M[NG][A-Z]{3}/i.test(q.name)) for (const t of q.tris) {
  const v = t.map((i) => q.verts[i]); if (Math.min(...v.map((p) => p[2])) > 4 || Math.max(...v.map((p) => p[2])) < 0.1) continue;   // roofs overhead and buried floors do not matter
  const L = Math.max(...[[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(v[a][0] - v[b][0], v[a][1] - v[b][1]))), n = Math.max(1, Math.ceil(L / 0.7));
  for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { const a = i / n, b = j / n, c = 1 - a - b, p = [0, 1].map((k) => v[0][k] * a + v[1][k] * b + v[2][k] * c); cells.add(Math.floor(-Math.abs(p[0])) + ',' + Math.floor(p[1])); }
}
const roads = JSON.parse(fs.readFileSync(path.join(dir, 'routes.json'), 'utf8')).filter((r) => /Tiberium|War_Factory|Airstrip|Refinery/.test(r.label)).map((r) => ({ label: r.label.split(' (')[0], path: r.points.map((p) => [+(-Math.abs(p[0])).toFixed(1), +p[1].toFixed(1)]) }));
fs.writeFileSync(new URL('../../../rules/base-solids.json', import.meta.url), JSON.stringify({ _about: 'measured by measure-bases.mjs from a finished map; west half, both sides folded together. cells are 1 m squares a building stands on', cells: [...cells], roads }));
console.log(cells.size + ' squares, ' + roads.length + ' roads: ' + roads.map((r) => r.label).join('; '));
