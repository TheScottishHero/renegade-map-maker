// building-view.mjs (28 Dec 2026): node map.mjs building "<name>" photographs one building or object without making a map: from the street, from the door and from the back of the room.
// It also walks into it: insideM2 = floor a player can reach, trapM2 = floor a player can fall into and not leave (must be 0).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { basePiece } from '../renegade-builder/base-pieces.mjs'; import { meshes, renderSheet } from '../renegade-builder/house-view.mjs'; import { scene } from '../renegade-builder/preset-view.mjs'; import { solidTris, walkIn } from '../renegade-builder/walk-in.mjs';
import { REAL_PIECES, realSize } from '../renegade-builder/real-pieces.mjs'; import { pieceFor } from './city-map.mjs';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export function building(words) {
  const name = words.trim().toLowerCase(), model = REAL_PIECES[name] ? name : REAL_PIECES['rl-' + name] ? 'rl-' + name : pieceFor(name);
  if (!REAL_PIECES[model]) return { ok: false, why: 'no building or object called ' + name + '. node map.mjs structures and guides/OBJECTS.md list them' };
  const data = Buffer.from(basePiece(model, model)), list = meshes(data), walk = walkIn(solidTris(data), 0), { lo, hi } = realSize(model), dir = path.join(ROOT, 'output/buildings', model); fs.mkdirSync(dir, { recursive: true });
  const tex = scene({ props: [{ model: 'dsp_rock2', offset: [0, 0], deg: 0, up: 0 }] }).texture, wide = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2]), shop = walk.insideM2 > 15 && hi[0] - lo[0] < 13;
  const far = Math.max(12, wide * 1.6), views = [['front', [-far * 0.5, lo[1] - far * 0.8, hi[2] * 0.6 + 1.5], [0, 0, hi[2] * 0.42]], ...(shop ? [['from-the-door', [0, -1.9, 1.9], [-0.6, 3, 1.1]], ['room', [3, 0.6, 2.1], [-2.5, -0.2, 0.9]]] : [['back', [far * 0.5, hi[1] + far * 0.8, hi[2] * 0.6 + 1.5], [0, 0, hi[2] * 0.42]]])];
  const grass = []; for (let x = -24; x < 24; x += 4) for (let y = -24; y < 24; y += 4) grass.push({ name: 'G', v: [[x, y, 0], [x + 4, y, 0], [x + 4, y + 4, 0], [x, y + 4, 0]], t: [[0, 1, 2], [0, 2, 3]], names: [], layers: [{ texture: 'l02_road01.tga', uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] }], light: [1, 2, 3, 4].map(() => [0.7, 0.68, 0.64]), ground: true });
  for (const [n, eye, look] of views) renderSheet([{ meshes: [...list, ...grass], eye, look }], tex, path.join(dir, n + '.png'), 900, 600, [0], 1, 0);
  return { ok: walk.trapM2 === 0, building: model, is: REAL_PIECES[model].title, metres: [0, 1, 2].map((k) => +(hi[k] - lo[k]).toFixed(1)), triangles: list.reduce((a, m) => a + m.t.length, 0), pictures: list.length, insideM2: walk.insideM2, trapM2: walk.trapM2, ...(walk.trapM2 && { why: 'a player can fall in there and not get out' }), look: views.map(([n]) => 'output/buildings/' + model + '/' + n + '.png') };
}
