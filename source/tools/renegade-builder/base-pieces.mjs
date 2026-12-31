// base-pieces.mjs (7 Dec 2026, the owner: "base objects like these around, high walls etc that we can make and create"). Our own concrete
// pieces, written with the same mesh writer as the terrain. Wall faces use gd_top2 (rivets, hazard stripe at the foot, lip on top);
// tops, ends and barriers use the plain grey gd_metl. A piece sits centred on 0,0 with its foot at height 0, long side along x.
import { lift } from './flush-faces.mjs';
import { fileURLToPath } from 'node:url';
import { meshChunk, loadTemplates } from '../renegade-tools/w3d-write.mjs';

import { TOWN_PIECES, townPiece } from './town-pieces.mjs';
import { UNDER_PIECES } from './underground.mjs';
import { levelsPiece } from './bunker-floors.mjs';
import { VAULT_PIECES } from './vault-pieces.mjs';
import { SHAPE_PIECES } from './shapes.mjs';
import { HALL_PIECES } from './hall-pieces.mjs';
import { ROOM_PIECES, roomShell } from './room-pieces.mjs';
import { REAL_PIECES } from './real-pieces.mjs';

// a piece by name: the fixed list, or one made to order (bunker-floors.mjs: lv-cbl and so on)
export const pieceFor = (name) => PIECES[name] ?? REAL_PIECES[name] ?? levelsPiece(name) ?? roomShell(name);

const TEMPLATE = fileURLToPath(new URL('../game-data/Archive/always/mp_under.w3d', import.meta.url));
const CONCRETE = 'gd_top2.tga', GREY = 'gd_metl.tga', SURFACE_CONCRETE = 1;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

function shapes() {
  const meshes = new Map();
  // corners in order round the face, seen from the side that is drawn
  const face = (texture, corners, uvs) => {
    if (!meshes.has(texture)) meshes.set(texture, { verts: [], tris: [], uvs: [] });
    const m = meshes.get(texture), n = m.verts.length;
    m.verts.push(...corners); m.uvs.push(...uvs);
    for (let i = 1; i + 1 < corners.length; i++) m.tris.push([n, n + i, n + i + 1]);
  };
  // an upright face: one texture height covers the whole face, repeating along it
  const upright = (corners, lo, hi, texture) => {
    const along = sub(corners[1], corners[0]), len = Math.hypot(along[0], along[1]) || 1, h = hi - lo;
    face(texture, corners, corners.map((c) => [(sub(c, corners[0])[0] * along[0] + sub(c, corners[0])[1] * along[1]) / len / h, (c[2] - lo) / h]));
  };
  const flat = (corners, texture = GREY) => face(texture, corners, corners.map((c) => [c[0] / 4, c[1] / 4]));
  // a block. side: texture of the long faces (whichever way it runs); ends and top are plain grey
  const box = (x0, x1, y0, y1, z0, z1, side = CONCRETE, underside = false, ends = GREY) => {
    const alongY = y1 - y0 > x1 - x0, ys = alongY ? ends : side, xs = alongY ? side : ends;
    upright([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], z0, z1, ys);
    upright([[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]], z0, z1, ys);
    upright([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], z0, z1, xs);
    upright([[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]], z0, z1, xs);
    flat([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], ends);
    if (underside) flat([[x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [x0, y0, z0]]);
  };
  // a ramp rising along +x from z 0 at x0 to height at x1
  const ramp = (x0, x1, y0, y1, height) => {
    flat([[x0, y0, 0], [x1, y0, height], [x1, y1, height], [x0, y1, 0]]);
    upright([[x0, y0, 0], [x1, y0, 0], [x1, y0, height]], 0, height, GREY);
    upright([[x1, y1, 0], [x0, y1, 0], [x1, y1, height]], 0, height, GREY);
  };
  // a team badge on both long faces of a wall, just proud of it (GDI: skin gdi-logo)
  const badge = (half, z0, size) => {
    const a = size / 2, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    face('ref_nodlogo.tga', [[-a, -half, z0], [a, -half, z0], [a, -half, z0 + size], [-a, -half, z0 + size]], uv);
    face('ref_nodlogo.tga', [[a, half, z0], [-a, half, z0], [-a, half, z0 + size], [a, half, z0 + size]], uv);
  };
  return { meshes, face, box, ramp, badge };
}

export const PIECES = {
  ...TOWN_PIECES,
  ...UNDER_PIECES,
  ...VAULT_PIECES,
  ...SHAPE_PIECES,
  ...HALL_PIECES,
  ...ROOM_PIECES,
  ...REAL_PIECES,
  'wall-logo': { title: 'High wall with the team badge on both sides', make: ({ box, badge }) => { box(-6, 6, -0.5, 0.5, 0, 6); badge(0.53, 2.2, 3); } },
  'barrier-logo': { title: 'Low cover barrier with the team badge', make: ({ box, badge }) => { box(-2, 2, -0.4, 0.4, 0, 1.2, GREY); badge(0.43, 0.1, 1); } },
  'wall-high': { title: 'High wall, 12 m long, 6 m high', make: ({ box }) => box(-6, 6, -0.5, 0.5, 0, 6) },
  'wall-short': { title: 'High wall, 10 m long', make: ({ box }) => box(-5, 5, -0.5, 0.5, 0, 6) },
  'wall-half': { title: 'High wall, 5 m long, to fill a short side', make: ({ box }) => box(-2.5, 2.5, -0.5, 0.5, 0, 6) },
  'wall-gate': { title: 'Gateway: 18 m of high wall with an 8 m opening for tanks', make: ({ box }) => {
    // 8 Dec (the owner): the entrance stands high - an arch 3 m above the wall, in the same line as the wall (1 m thick), not set back
    box(-9, -4, -0.5, 0.5, 0, 9); box(4, 9, -0.5, 0.5, 0, 9); box(-4, 4, -0.5, 0.5, 6, 9, undefined, true);
  } },
  'wall-corner': { title: 'Corner of the high wall, 8 m each way', make: ({ box }) => { box(-4, 4, -4, -3, 0, 6); box(-4, -3, -3, 4, 0, 6); } },
  // 7 Dec (the owner: farm things): textures from mission M01, so place these with from "M01"
  'fence-wood': { title: 'Wooden farm fence, 4 m', make: ({ box }) => {
    const W = 'l01-woodplanks.tga';
    for (const x of [-1.9, 0, 1.9]) box(x - 0.1, x + 0.1, -0.1, 0.1, 0, 1.3, W, false, W);
    for (const z of [0.5, 1]) box(-2, 2, -0.06, 0.06, z, z + 0.16, W, true, W);
  } },
  'log-pile': { title: 'Stack of cut logs', make: ({ box }) => {
    const W = 'l01-woodplanks.tga';
    [4, 3, 2].forEach((count, row) => { for (let i = 0; i < count; i++) { const y = (i - (count - 1) / 2) * 0.46; box(-1.2, 1.2, y - 0.2, y + 0.2, row * 0.42, row * 0.42 + 0.4, 'bark_pine.tga', row > 0, W); } });
  } },
  'wall-post': { title: 'Square post to join walls, a little taller', make: ({ box }) => box(-1, 1, -1, 1, 0, 7) },
  'barrier-low': { title: 'Low cover barrier, 4 m long, chest high', make: ({ box }) => box(-2, 2, -0.4, 0.4, 0, 1.2, GREY) },
  // 7 Dec (the owner: the yard can be a prison): three cells, barred fronts to -y, a doorway into each
  'prison-cells': { title: 'Prison block: three barred cells under one roof', make: ({ box }) => {
    box(-6, 6, 2.6, 3, 0, 3);                                                  // back wall
    for (const x of [-6, -2.2, 1.8, 5.6]) box(x, x + 0.4, -3, 2.6, 0, 3);      // ends and dividers
    box(-6, 6, -3, 3, 3, 3.3, GREY, true);                                     // roof
    for (const left of [-5.6, -1.8, 2.2]) for (let x = left + 0.2; x < left + 3.4; x += 0.4) {
      if (x < left + 1.1 || x > left + 2.5) box(x - 0.05, x + 0.05, -2.9, -2.8, 0, 3, GREY);   // bars, door gap in the middle
    }
  } },
  'deck-ramp': { title: 'Raised firing deck, 3 m up, with a walk-up ramp and a parapet', make: ({ box, ramp }) => {
    box(0, 8, -3, 3, 0, 3); ramp(-7, 0, -1.5, 1.5, 3);
    box(7.6, 8, -3, 3, 3, 4.1, GREY); box(0, 7.6, -3, -2.6, 3, 4.1, GREY); box(0, 7.6, 2.6, 3, 3, 4.1, GREY);
  } },
};

// the mesh chunks of one piece, in a container called stem (as a lifted mission model is)
export function basePiece(name, stem) {
  if (TOWN_PIECES[name]) return townPiece(name, stem);
  const piece = pieceFor(name);
  if (!piece) throw new Error('no base piece called ' + name);
  const s = shapes();
  piece.make(s); lift(s.meshes instanceof Map ? [...s.meshes] : s.meshes);
  const tpl = { ...loadTemplates(TEMPLATE), flatMaterials: true, meshAttributes: 0xb0 };
  // 28 Dec: a picture with a star behind its name is glass: drawn as light over what stands behind it, last of all
  // with a wave after the star it is water to wade in: seen, and nobody runs into it
  // 29 Dec: with = and a wave it is a gate one walks into: blue light, waves of light that run over it, and a white burst in the middle
  // with a roof mark (^) it stops shots and nobody else: the upper half of the tank gate, through which a tank is lifted (tank-gate.mjs)
  const gate = (m) => [{ texture: 'bluetibeffect.tga', uvs: m.uvs }, { texture: 'e_beam_noise.tga', uvs: m.uvs.map(([u, v]) => [u * 2.6, v * 2.6]), add: true, scroll: -0.11 }, { texture: 'e_beam_noise.tga', uvs: m.uvs.map(([u, v]) => [v * 1.7 + 0.3, -u * 1.7]), add: true, scroll: -0.07 }, { texture: 'w_bluflare.tga', uvs: m.uvs.map(([u, v]) => [(u - 0.5) * 0.98 + 0.5, (v - 0.5) * 0.98 + 0.5]), add: true }];
  const glass = (q) => q.includes('*'), list = [...s.meshes].sort((p, q) => glass(p[0]) - glass(q[0]));
  return Buffer.concat(list.map(([texture, m], i) => { const name = texture.replace(/[*~=^]/g, ''); return meshChunk({ ...m, name: 'PIECE' + i, container: stem.toUpperCase(), texture: name, surface: SURFACE_CONCRETE, ...(glass(texture) && { passes: [{ texture: name, uvs: m.uvs, alpha: m.verts.map(() => 0.4), add: true }] }), ...(texture.includes('=') && { passes: gate(m) }) }, texture.endsWith('~') ? { ...tpl, meshAttributes: 0 } : texture.endsWith('^') ? { ...tpl, meshAttributes: 0x20 } : tpl); }));
}
