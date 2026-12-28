// texture-breakdown.mjs: reads every map record in learnings-out/results and writes one table of
// texture -> how much area, on which uses, in how many maps (plain code, no AI). Run: node texture-breakdown.mjs
import fs from 'node:fs';
import path from 'node:path';
const out = path.resolve('downloads/to-learn/learnings-out');
const dir = path.join(out, 'results');
const byTex = new Map();
let maps = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json'))) {
  const r = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (r.status !== 'done') continue;
  maps++;
  for (const t of r.textures ?? []) {
    const e = byTex.get(t.texture) ?? { texture: t.texture, maps: 0, areaM2: 0, uses: {}, builderUse: t.builderUse ?? null };
    e.maps++;
    e.areaM2 += t.areaM2 ?? 0;
    for (const [u, a] of Object.entries(t.usesM2 ?? {})) e.uses[u] = (e.uses[u] ?? 0) + a;
    byTex.set(t.texture, e);
  }
}
const rows = [...byTex.values()].sort((a, b) => b.maps - a.maps || b.areaM2 - a.areaM2);
fs.writeFileSync(path.join(out, 'breakdown', 'textures.json'), JSON.stringify({ mapsMeasured: maps, textures: rows }, null, 2));
const lines = [`# Texture breakdown (${maps} measured maps)`, '', '| texture | maps | total m2 | main uses | our builder use |', '|---|---|---|---|---|'];
for (const r of rows.slice(0, 200)) {
  const main = Object.entries(r.uses).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([u]) => u).join(', ');
  lines.push(`| ${r.texture} | ${r.maps} | ${Math.round(r.areaM2)} | ${main} | ${r.builderUse ? JSON.stringify(r.builderUse) : '-'} |`);
}
fs.writeFileSync(path.join(out, 'breakdown', 'TEXTURES.md'), lines.join('\n') + '\n');
console.log(`maps ${maps}, textures ${rows.length}`);
