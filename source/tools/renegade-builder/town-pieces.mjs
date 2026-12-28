// town-pieces.mjs (7 Dec 2026, the owner: "stitch the house textures together so there are no blank spots"; "water you can't get to,
// just a barrier"). The mission 7 houses are street fronts with open backs, so these walls close them in, in the town's own stone,
// plaster and timber. water-fence is a closed low wall round a pond. Used like any base piece (from "M07").
import { fileURLToPath } from 'node:url';
import { meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';

const TEMPLATE = fileURLToPath(new URL('../game-data/Archive/always/mp_under.w3d', import.meta.url));
const STONE = 'l07_stnwall01.tga', PLASTER = 'l07_ongstc04.tga', TIMBER = 'l07_wood01.tga', CONCRETE = 'gd_top2.tga';

// an upright face from a to b between two heights; the texture repeats every `tile` metres along it
function side(meshes, texture, a, b, z0, z1, tile = z1 - z0) {
  if (!meshes.has(texture)) meshes.set(texture, { verts: [], tris: [], uvs: [] });
  const m = meshes.get(texture), n = m.verts.length, u = Math.hypot(b[0] - a[0], b[1] - a[1]) / tile, v = (z1 - z0) / tile;
  m.verts.push([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]);
  m.uvs.push([0, 0], [u, 0], [u, v], [0, v]);
  m.tris.push([n, n + 1, n + 2], [n, n + 2, n + 3]);
}
// a flat top given anticlockwise
function top(meshes, texture, corners) {
  if (!meshes.has(texture)) meshes.set(texture, { verts: [], tris: [], uvs: [] });
  const m = meshes.get(texture), n = m.verts.length;
  m.verts.push(...corners); m.uvs.push(...corners.map((c) => [c[0] / 3, c[1] / 3]));
  m.tris.push([n, n + 1, n + 2], [n, n + 2, n + 3]);
}
// bands: [texture, from height, to height]. ring: outline going anticlockwise, so every face looks outwards
function prism(meshes, ring, bands, cap) {
  for (let i = 0; i < ring.length; i++) for (const [t, z0, z1] of bands) side(meshes, t, ring[i], ring[(i + 1) % ring.length], z0, z1, 3);
  if (cap) top(meshes, cap, ring.map(([x, y]) => [x, y, bands.at(-1)[2]]));
}
const houseWall = (length) => (meshes) => {
  const x = length / 2;
  prism(meshes, [[-x, -0.4], [x, -0.4], [x, 0.4], [-x, 0.4]], [[STONE, 0, 3], [TIMBER, 3, 3.4], [PLASTER, 3.4, 8.6], [TIMBER, 8.6, 9]], TIMBER);
};
const fence = (radius, height) => (meshes) => {
  const at = (r, i) => [r * Math.cos(i * Math.PI / 16), r * Math.sin(i * Math.PI / 16)];
  for (let i = 0; i < 32; i++) {
    const a = at(radius, i), b = at(radius, i + 1), c = at(radius - 0.6, i + 1), d = at(radius - 0.6, i);
    side(meshes, CONCRETE, a, b, 0, height, 2);
    side(meshes, CONCRETE, c, d, 0, height, 2);
    top(meshes, CONCRETE, [a, b, c, d].map(([x, y]) => [x, y, height]));
  }
};

// Whole town houses with every side textured and a closed roof, so there is nothing blank from any direction.
const BAY = 3.5, DEPTH = 8;
const STYLES = {
  orange: { door: 'l07_stuc05.tga', foot: 'l07_stuc07.tga', upper: 'l07_ongstc04.tga', plain: 'l07_ongstc02.tga', roof: 'l05_shng01.tga' },
  white: { door: 'l07_stuc05.tga', foot: 'l07_stuc07.tga', upper: 'l07_stuc04.tga', plain: 'l07_stuc06.tga', roof: 'l05_shng02.tga' },
  tan: { door: 'l07_stuc05.tga', foot: 'l07_stuc07.tga', upper: 'l07_stuc09.tga', plain: 'l07_stuc08.tga', roof: 'l05_shng02.tga' },
};
function face(meshes, texture, corners, uvs) {
  if (!meshes.has(texture)) meshes.set(texture, { verts: [], tris: [], uvs: [] });
  const m = meshes.get(texture), n = m.verts.length;
  m.verts.push(...corners); m.uvs.push(...uvs);
  for (let i = 1; i + 1 < corners.length; i++) m.tris.push([n, n + i, n + i + 1]);
}
function house(meshes, x0, bays, floors, style) {
  const t = STYLES[style], x1 = x0 + bays * BAY, y = DEPTH / 2, h = floors * BAY, ridge = h + 3.2;
  // the four walls, bay by bay; doors on both long sides
  const walls = [[[x0, -y], [x1, -y], bays], [[x1, y], [x0, y], bays], [[x1, -y], [x1, y], 2], [[x0, y], [x0, -y], 2]];
  walls.forEach(([a, b, n], w) => {
    for (let i = 0; i < n; i++) {
      const at = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      for (let z = 0; z < floors; z++) side(meshes, z > 0 ? t.upper : w < 2 && i === 1 ? t.door : t.foot, at(i), at(i + 1), z * BAY, (z + 1) * BAY, BAY);
    }
  });
  const slope = [[0, 0], [bays, 0], [bays, 1.6], [0, 1.6]];
  face(meshes, t.roof, [[x0, -y, h], [x1, -y, h], [x1, 0, ridge], [x0, 0, ridge]], slope);
  face(meshes, t.roof, [[x1, y, h], [x0, y, h], [x0, 0, ridge], [x1, 0, ridge]], slope);
  face(meshes, t.plain, [[x1, -y, h], [x1, y, h], [x1, 0, ridge]], [[0, 0], [2, 0], [1, 0.9]]);
  face(meshes, t.plain, [[x0, y, h], [x0, -y, h], [x0, 0, ridge]], [[0, 0], [2, 0], [1, 0.9]]);
}
// houses joined side by side: [bays wide, storeys, style]
const terrace = (list) => (meshes) => {
  let x = -list.reduce((sum, [bays]) => sum + bays, 0) * BAY / 2;
  for (const [bays, floors, style] of list) { house(meshes, x, bays, floors, style); x += bays * BAY; }
};

export const TOWN_PIECES = {
  'town-row-a': { title: 'Terrace of three town houses, 31 m', build: terrace([[3, 3, 'orange'], [3, 2, 'white'], [3, 3, 'tan']]) },
  'town-row-b': { title: 'Terrace of three town houses, 31 m, other order', build: terrace([[3, 2, 'tan'], [3, 3, 'white'], [3, 2, 'orange']]) },
  'town-wall': { title: 'Old town wall, 36 m long, 9 m high', build: houseWall(36) },
  'town-wall-end': { title: 'Old town wall, 20 m long', build: houseWall(20) },
  'water-fence': { title: 'Low wall all round a pond, 21 m radius', build: fence(21, 1.4) },
};

export function townPiece(name, stem) {
  const piece = TOWN_PIECES[name];
  if (!piece) throw new Error('no town piece called ' + name);
  const meshes = new Map();
  piece.build(meshes);
  const tpl = { ...loadTemplates(TEMPLATE), flatMaterials: true, meshAttributes: 0xb0 };
  return Buffer.concat([...meshes].map(([texture, m], i) => meshChunk({ ...m, name: 'PIECE' + i, container: stem.toUpperCase(), texture, surface: 1 }, tpl)));
}
