import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url);
const study = 'updateforclaude/research/tunnel-study/';
const reports = 'updateforclaude/reports/';
const read = path => readFileSync(new URL(path, root), 'utf8').replace(/^\uFEFF/, '');
const tagged = JSON.parse(read(study + 'tagged.json'));
const styles = JSON.parse(read(study + 'bridge-out.json')).styles;
const measures = read(reports + 'FU-03_tunnel_measurements.txt');
const cell = value => String(value ?? 'UNKNOWN').replace(/[\r\n]+/g, ' ').replaceAll('|', '\\|').trim() || 'UNKNOWN';
const lines = ['# Stock tunnel evidence index', '',
  'Material and style tags are research observations. Dimensions are offline measurements. Tank passage and crouch clearance require gameplay evidence.', '',
  '| Map / source | Mesh | Style | Floor | Wall | Roof | Props / lighting notes |', '|---|---|---|---|---|---|---|'];
const tally = new Map();
const seen = new Set();
for (const row of tagged) {
  const source = String(row.source ?? '').replaceAll('\\', '/');
  if (!/^updateforclaude\/research\/tunnel-study\/in\/[\w.-]+\.md$/.test(source) || !existsSync(new URL(source, root))) continue;
  const mesh = String(row.evidence ?? '').match(/^\|\s*([^|]+?\.w3d)\s*\|/i)?.[1];
  if (!mesh) continue;
  const key = [source, mesh, row.style, row.floor, row.wall, row.roof, row.extras].join('|');
  if (seen.has(key)) continue;
  seen.add(key);
  if (row.style) tally.set(row.style, (tally.get(row.style) ?? 0) + 1);
  lines.push('| ' + [source, mesh, row.style, row.floor, row.wall, row.roof, row.extras].map(cell).join(' | ') + ' |');
}
lines.push('', '## Measured examples', '',
  'Source: ' + reports + 'FU-03_tunnel_measurements.txt', '',
  '| Map | Mesh group | Width Ã— height (m) | Tank passable | Crouch spots |', '|---|---|---|---|---|');
const measured = [...measures.matchAll(/^(\S+)\s+(\S+)\s+meshes[^\r\n]*\r?\n\s+width\s+([\d.]+)\s+m[^\r\n]*?\bheight\s+([\d.]+)\s+m/gm)];
for (const [, map, group, width, height] of measured) lines.push('| ' + [map, group, width + ' Ã— ' + height, 'UNKNOWN', 'UNKNOWN'].map(cell).join(' | ') + ' |');
lines.push('', '## Style tags', '');
for (const [style, count] of [...tally].sort(([a], [b]) => a.localeCompare(b))) lines.push('- ' + cell(style) + ' (' + count + '): ' + cell(styles[style]?.look));
lines.push('', 'Reference: bible/core/TUNNEL-STUDY.md. Style descriptions: ' + study + 'bridge-out.json.', '');
if (!seen.size || !measured.length) throw new Error('Tunnel sources had no usable index entries');
const output = new URL(reports + 'tunnel-index.md', root);
const content = lines.join('\n');
if (!existsSync(output) || read(reports + 'tunnel-index.md') !== content) writeFileSync(output, content);
console.log(seen.size + ' tagged tunnel meshes; ' + measured.length + ' measured examples');