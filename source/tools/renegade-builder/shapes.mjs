// shapes.mjs (8 Dec 2026): every saved recipe in shapes/<name>.json is a model piece and a landmark kind "shape <name>".
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { draw, placeProps, reach } from './shape-check.mjs';
import { BRIDGE_PIECES } from './bridge-pieces.mjs';
import { DAM_PIECES } from './dam-pieces.mjs';
import { LAKE_PIECES } from './lake-pieces.mjs';
import { WONDER_PIECES } from './wonder-pieces.mjs';
import { WONDER2_PIECES } from './wonder-pieces-2.mjs';
import { ROCKET_PIECES } from './rocket-pieces.mjs';
import { SHIP_PIECES } from './ship-pieces.mjs';

const dir = new URL('shapes/', import.meta.url);
export const saved = () => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ name: f.slice(0, -5), recipe: JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')) })) : []);

// the game keeps 15 characters of a model name, and an idea's name is longer than that
export const modelOf = (name) => 'sh-' + createHash('md5').update(name).digest('hex').slice(0, 8);

export const pieceOf = (name, recipe) => ({ title: recipe.title, make: ({ face }) => draw(recipe, face) });
export const kindOf = (name, recipe) => ({
  for: recipe.use ?? recipe.title,
  numbers: {},
  make: () => {
    const [x, y] = reach(recipe);
    return {
      box: [x + 5, y + 5],
      drives: [{ path: [[-x - 1, 0], [x + 1, 0]], w: y * 2 + 2, z: [0, 0] }],      // level ground under it
      pieces: [{ from: 'M03', model: modelOf(name), at: [0, 0], yaw: 0, z: 0, anchor: [0, 0, 0] }],
      turn: true,
      set: placeProps(recipe),
    };
  },
});

export const SHAPE_PIECES = { ...BRIDGE_PIECES, ...DAM_PIECES, ...SHIP_PIECES, ...ROCKET_PIECES, ...LAKE_PIECES, ...WONDER_PIECES, ...WONDER2_PIECES, ...Object.fromEntries(saved().map((s) => [modelOf(s.name), pieceOf(s.name, s.recipe)])) };
export const SHAPE_KINDS = Object.fromEntries(saved().map((s) => ['shape ' + s.name, kindOf(s.name, s.recipe)]));
