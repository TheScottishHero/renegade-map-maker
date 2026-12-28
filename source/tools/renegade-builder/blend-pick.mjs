import { KIT_ROOT } from './kit-root.mjs';
// Propose unused, theme-allowed accent textures whose brightness and scale fit
// the current terrain layers. This is a shortlist, not an automatic design edit.
import { readFileSync } from 'node:fs';

const root = (KIT_ROOT + '/');
const readJson = (path) => JSON.parse(readFileSync(root + path, 'utf8'));

export function rankAccents({ design, pairs, meta, limit = 3 }) {
  const layers = design.terrain?.layers || {};
  const used = new Set(Object.values(layers).filter(Boolean).map((t) => t.toLowerCase()));
  const neighbors = [layers.ground, layers.rock, layers.dirt, layers.accent2, layers.accent3].filter(Boolean);
  if (!neighbors.length) throw new Error('design has no terrain textures to match');
  const theme = design.theme || (/snow|ice/i.test(layers.ground || '') ? 'snow' : /sand|des/i.test(layers.ground || '') ? 'desert' : /grs|grass/i.test(layers.ground || '') ? 'green' : 'city');
  const rows = neighbors.map((name) => pairs.textures[name.toLowerCase()]).filter(Boolean);
  const avg = (arr) => arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0;
  const targetBrightness = avg(rows.map((x) => x.brightness));
  const targetScale = avg(rows.map((x) => avg(x.scale || [])));
  const ranked = Object.entries(pairs.textures).flatMap(([name, p]) => {
    const info = meta[name];
    if (!info || used.has(name.toLowerCase()) || !(p.allowed || []).includes(theme) ||
        !(info.db?.allowed || []).includes(theme) || !(info.bridge?.game_uses || []).some((u) => /ground/i.test(u)) ||
        (info.bridge?.avoid || []).includes(theme)) return [];
    const scale = avg(p.scale || []), brightnessGap = Math.abs(p.brightness - targetBrightness), scaleGap = Math.abs(scale - targetScale);
    const score = brightnessGap + 40 * scaleGap;
    return [{ texture: name, score: +score.toFixed(2), brightness: p.brightness, scale, brightnessGap: +brightnessGap.toFixed(1), scaleGap: +scaleGap.toFixed(3), reason: `theme ${theme}; brightness ${p.brightness.toFixed(1)} vs neighbours ${targetBrightness.toFixed(1)} (gap ${brightnessGap.toFixed(1)}); scale ${scale.toFixed(3)} vs ${targetScale.toFixed(3)} (gap ${scaleGap.toFixed(3)})` }];
  }).sort((a, b) => a.score - b.score || a.texture.localeCompare(b.texture));
  return { theme, neighbors, targetBrightness: +targetBrightness.toFixed(1), targetScale: +targetScale.toFixed(3), proposals: ranked.slice(0, limit) };
}

if (process.argv[1]?.toLowerCase().endsWith('blend-pick.mjs')) {
  const name = process.argv[2];
  if (!name) { console.error('usage: node blend-pick.mjs <design-name>'); process.exit(2); }
  const design = readJson(`tools/renegade-builder/designs/${name}.design.json`);
  const result = rankAccents({ design, pairs: readJson('tools/game-data/catalog/blend-pairs.json'), meta: readJson('tools/game-data/catalog/texture-meta.json') });
  console.log(`${name} accent proposals (${result.theme}; brightness target ${result.targetBrightness}, scale target ${result.targetScale}):`);
  result.proposals.forEach((p, i) => console.log(`  ${i + 1}. ${p.texture} score ${p.score}: ${p.reason}`));
}
