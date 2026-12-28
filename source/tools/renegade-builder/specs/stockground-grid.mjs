import { KIT_ROOT } from '../kit-root.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { loadGround } from '../stock-ground.mjs';
const g = loadGround((KIT_ROOT + '/tools/game-data/Archive/always/mp_under.w3d'));
const moves = JSON.parse(readFileSync('specs/flat-spawners.json', 'utf8'));
let missing = 0;
const out = moves.map((m, i) => {
  const z = g.height(m.x, m.y);
  if (z === null) { missing++; return null; }
  return { node: m.node, x: m.x, y: m.y, z: +(z + 1.5).toFixed(3) };
}).filter(Boolean);
writeFileSync('specs/stockground-spawners.json', JSON.stringify(out));
console.log('placed', out.length, 'missing ground', missing);
