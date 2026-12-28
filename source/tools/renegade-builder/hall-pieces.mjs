// hall-pieces.mjs (8 Dec 2026, the owner's picture: "an example of a base into the mountain"): a steel hall inside the rock - girder
// pillars and roof beams, a slab floor with a rounded edge, green Tiberium liquid beside it, and side decks with walk-up ramps.
// Textures are the game's own (power plant girder, mission M01 Tiberium water). Place with from "M01". Each piece is centred on 0,0.
const GIRDER = 'pwr_mtl_beam01.tga', SLAB = 'atr_floor.tga', PLATE = 'hpad_floor1.tga', PIPES = 'com_wall_pipes.tga', LIQUID = 'l01-tib-water1.tga';

export const HALL = { length: 40, width: 32, lane: 12, deck: 2.4 };

// a flat shape seen from above, corners anticlockwise
const floor = (face, tex, z, corners, size) => face(tex, corners.map(([x, y]) => [x, y, z]), corners.map(([x, y]) => [x / size, y / size]));
// an upright face from a to b, drawn on the right-hand side going a -> b; the picture repeats every uw along and vh up
const side = (face, tex, a, b, z0, z1, uw, vh) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  face(tex, [[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [[0, 0], [len / uw, 0], [len / uw, (z1 - z0) / vh], [0, (z1 - z0) / vh]]);
};

// the lane's edge on one side: straight at the ends, swelling out round the pillars in the middle
const EDGE = [[-20, 6], [-15, 6.2], [-13, 7.6], [-10, 8.4], [10, 8.4], [13, 7.6], [15, 6.2], [20, 6]];

export const HALL_PIECES = {
  'hall-floor': { title: 'Hall floor: slab lane with a rounded edge and Tiberium liquid both sides', make: ({ face }) => {
    for (const s of [-1, 1]) {
      const edge = EDGE.map(([x, y]) => [x, s * y]);
      for (let i = 0; i + 1 < edge.length; i++) {
        const [a, b] = [edge[i], edge[i + 1]];
        const lane = [[a[0], 0], [b[0], 0], b, a], pool = [a, b, [b[0], s * 15.6], [a[0], s * 15.6]];
        floor(face, SLAB, 0.14, s > 0 ? lane : [...lane].reverse(), 6);
        floor(face, LIQUID, 0.07, s > 0 ? pool : [...pool].reverse(), 9);
        // the plate rim along the edge of the slab
        const rim = [[a[0], a[1] - s * 0.5], [b[0], b[1] - s * 0.5], b, a];
        floor(face, PLATE, 0.16, s > 0 ? rim : [...rim].reverse(), 2);
      }
    }
  } },
  'girder-frame': { title: 'Two girder pillars and the roof beam across them', make: ({ face }) => {
    for (const y of [-6.8, 6.8]) {
      const c = [[-0.6, y - 0.6], [0.6, y - 0.6], [0.6, y + 0.6], [-0.6, y + 0.6]];
      for (let i = 0; i < 4; i++) side(face, GIRDER, c[i], c[(i + 1) % 4], 0, 8.2, 1.2, 2.4);
      face(GIRDER, c.map(([a, b]) => [a, b, 8.2]), [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]]);
    }
    // the beam runs into the rock both sides; its picture is turned to lie along it
    const [x, y, z0, z1] = [0.35, 15.2, 7, 8.2], run = 2 * y / 2.4;
    const along = (corners) => face(GIRDER, corners, [[0, 0], [0, run], [1, run], [1, 0]]);
    along([[x, -y, z0], [x, y, z0], [x, y, z1], [x, -y, z1]]);
    face(GIRDER, [[-x, y, z0], [-x, -y, z0], [-x, -y, z1], [-x, y, z1]], [[0, 0], [0, run], [1, run], [1, 0]]);
    along([[-x, -y, z0], [-x, y, z0], [x, y, z0], [x, -y, z0]]); along([[x, -y, z1], [x, y, z1], [-x, y, z1], [-x, -y, z1]]);
    for (const s of [-1, 1]) face(GIRDER, [[-x * s, s * -y, z0], [x * s, s * -y, z0], [x * s, s * -y, z1], [-x * s, s * -y, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  } },
  'side-deck': { title: 'Raised steel deck with a walk-up ramp at each end', make: ({ face }) => {
    const H = HALL.deck, hy = 2, flat = 9, foot = 17;
    floor(face, PLATE, H, [[-flat, -hy], [flat, -hy], [flat, hy], [-flat, hy]], 2);
    side(face, PIPES, [-flat, -hy], [flat, -hy], 0, H, H, H);
    side(face, PIPES, [flat, hy], [-flat, hy], 0, H, H, H);
    for (const s of [-1, 1]) {
      const top = [[s * flat, -s * hy, H], [s * flat, s * hy, H]], low = [[s * foot, s * hy, 0.02], [s * foot, -s * hy, 0.02]];
      face(PLATE, [top[0], low[1], low[0], top[1]], [[0, 0], [4, 0], [4, 2], [0, 2]]);
      // the two triangles under the ramp
      face(PIPES, [[s * flat, -s * hy, 0], [s * foot, -s * hy, 0.02], [s * flat, -s * hy, H]], [[0, 0], [3, 0], [0, 1]]);
      face(PIPES, [[s * foot, s * hy, 0.02], [s * flat, s * hy, 0], [s * flat, s * hy, H]], [[3, 0], [0, 0], [0, 1]]);
    }
  } },
};
