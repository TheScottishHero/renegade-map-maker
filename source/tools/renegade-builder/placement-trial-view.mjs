import { writeFileSync } from 'node:fs';
import { propBounds } from './prop-bounds.mjs';
import { layout } from './network-map.mjs';

const colors = { crate: '#f9a825', tree: '#1b5e20', rock: '#8d6e63', prop: '#0277bd' };
function kind(p) { return /crate|pallet|barrel|container/i.test(p.model ?? p.group ?? '') ? 'crate'
  : /pine|tree|bush/i.test(p.model ?? '') ? 'tree' : /rock/i.test(p.model ?? '') ? 'rock' : 'prop'; }
export function renderPlacementView(d, file, title) {
  const items = [...(d.models ?? []), ...(d.props ?? [])].filter(p => Array.isArray(p.at));
  const W = d.extent.x, H = d.extent.y, sx = 900 / (2 * W), sy = 520 / (2 * H), s = Math.min(sx, sy);
  const x = v => 450 + v * s, y = v => 260 - v * s;
  const circles = items.map(p => `<circle cx="${x(p.at[0]).toFixed(1)}" cy="${y(p.at[1]).toFixed(1)}" r="${Math.max(1.4, Math.min(4, propBounds(p).max[0]-propBounds(p).min[0]) * s / 2).toFixed(1)}" fill="${colors[kind(p)]}" opacity=".72"><title>${p.model ?? p.group}</title></circle>`).join('');
  const bases = Object.entries(d.pads ?? {}).map(([name, p]) => `<rect x="${x(p[0])-5}" y="${y(p[1])-5}" width="10" height="10" fill="${name.startsWith('GDI') ? '#c9a227' : '#b71c1c'}" opacity=".75"><title>${name}</title></rect>`).join('');
  const roads = (d.terrain.network.clear ?? []).filter(r => r.w > 0).map(r => `<polyline points="${r.path.map(p => `${x(p[0])},${y(p[1])}`).join(' ')}" fill="none" stroke="#5b91cf" stroke-width="${Math.max(1, r.w*s)}" opacity=".25"/>`).join('');
  const legend = Object.entries(colors).map(([k,c],i) => `<circle cx="18" cy="${30+i*16}" r="4" fill="${c}"/><text x="28" y="${34+i*16}" font-size="11">${k}</text>`).join('');
  writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="520" viewBox="0 0 900 520"><rect width="900" height="520" fill="#eef1f4"/>${roads}${bases}${circles}<text x="12" y="16" font-size="12">${title}</text>${legend}</svg>\n`);
}
