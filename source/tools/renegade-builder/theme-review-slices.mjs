import { KIT_ROOT } from './kit-root.mjs';
// theme-review-slices.mjs: cut theme-db.json into small review files for local AI (tools/game-data/catalog/theme-review/).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const db = JSON.parse(readFileSync(CAT + 'theme-db.json', 'utf8').replace(/^\uFEFF/, ''));
mkdirSync(CAT + 'theme-review', { recursive: true });
for (const th of db.themes) {
  const nat = Object.entries(db.textures).filter(([, v]) => !v.universal && v.allowed.includes(th));
  const plants = Object.entries(db.models).filter(([, v]) => v.plant && v.allowed.includes(th));
  const L = [`# Review slice: theme ${th}`, '', `Natural textures allowed in ${th} (name | material | colour | own theme | why):`, ...nat.map(([n, v]) => `- ${n} | ${v.material} | ${v.colour || 'unknown'} | ${v.own_theme} | ${v.why}`), '', `Plant models allowed in ${th}:`, ...plants.map(([n, v]) => `- ${n} | ${v.why}`)];
  writeFileSync(CAT + `theme-review/${th}.md`, L.join('\n'));
}
const un = Object.entries(db.textures).filter(([, v]) => !v.universal && !v.colour);
writeFileSync(CAT + 'theme-review/unknown-colour.md', ['# Natural textures with unknown colour', '', ...un.map(([n, v]) => `- ${n} | ${v.material} | own theme ${v.own_theme} | allowed ${v.allowed.join(',')}`)].join('\n'));
const pl = Object.entries(db.models).filter(([, v]) => v.plant);
writeFileSync(CAT + 'theme-review/plants.md', ['# All plant models and their allowed themes', '', ...pl.map(([n, v]) => `- ${n} | allowed: ${v.allowed.join(',') || 'NONE'} | ${v.why}`)].join('\n'));
console.log('slices written');