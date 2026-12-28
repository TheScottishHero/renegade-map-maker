// catalogue-data.mjs (28 Dec 2026): what is in stock, read from the package's own lists, for the catalogue in START-HERE.pdf.   node catalogue-data.mjs > catalogue.json
import fs from 'node:fs';
import { ALL } from './structures.mjs';
import { REAL_PIECES } from '../renegade-builder/real-pieces.mjs';
import { RECIPES } from '../renegade-builder/furniture.mjs';
const read = (f) => JSON.parse(fs.readFileSync(new URL('../../../presets/' + f, import.meta.url), 'utf8')), group = (list, key, val) => { const o = {}; for (const q of list) (o[key(q)] ??= []).push(val(q)); return o; };
const themes = read('themes.json'), shapes = read('shapes.json'), places = Object.values(read('places.json').places);
const plain = Object.entries(REAL_PIECES).filter(([n]) => n.startsWith('rl-'));
console.log(JSON.stringify({
  themes: Object.entries(themes.themes ?? themes).filter(([, t]) => t.says).map(([n, t]) => [n, t.says, t.time]),
  shapes: Object.entries(shapes.shapes ?? shapes).filter(([, s]) => s.says).map(([n, s]) => [n, s.says]),
  places: [...new Set(places.map((p) => p.kind))], placeCount: places.length, ideas: read('ideas.json').ideas.map((i) => i.name),
  structures: group(Object.entries(ALL), ([, s]) => s.kind, ([n]) => n), buildings: Object.keys(RECIPES),
  walkIn: plain.filter(([, p]) => /inside|door open|open door|walk in/i.test(p.title)).length, objects: plain.map(([, p]) => p.title), allObjects: Object.keys(REAL_PIECES).length,
}));
