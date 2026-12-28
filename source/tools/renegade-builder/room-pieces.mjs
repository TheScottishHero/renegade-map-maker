// room-pieces.mjs (8 Dec 2026, the owner: "terminals that are display we can add them to a bunker research... immersive"): wall screens
// and control panels from the game's own display textures, and the walls of a room. Each is centred on 0,0, foot at height 0,
// screens facing -y. Place with from "M01".
const FRAME = 'gd_metl.tga', WALL = 'gd_top2.tga';
// concrete tiles for rooms people work in, steel tread plate where heavy things are kept

// a picture on a stand: w x h metres, its lower edge 1.1 m up; uv picks the part of the texture [u0, v0, u1, v1]
const screen = (tex, w, h, [u0, v0, u1, v1] = [0, 0, 1, 1], low = 1.1) => ({ face, box }) => {
  box(-w / 2 - 0.12, w / 2 + 0.12, 0, 0.14, low - 0.12, low + h + 0.12, FRAME, true, FRAME);
  face(tex, [[-w / 2, -0.01, low], [w / 2, -0.01, low], [w / 2, -0.01, low + h], [-w / 2, -0.01, low + h]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  for (const x of [-w / 2 + 0.2, w / 2 - 0.2]) box(x - 0.08, x + 0.08, 0.02, 0.12, 0, low - 0.12, FRAME, false, FRAME);
};

export const ROOM_PIECES = {
  'screen-map': { title: 'Big wall display: world map', make: screen('com-map.tga', 4, 2, [0, 0.5, 1, 1]) },
  'screen-charts': { title: 'Wall display: charts', make: screen('com-map.tga', 3, 1.5, [0, 0, 1, 0.5]) },
  'screen-green': { title: 'Wall screen with green read-out', make: screen('18_scrnwrdsgrn.tga', 1.8, 1.4) },
  'screen-red': { title: 'Wall screen with red read-out', make: screen('atr_scrnwrds-a.tga', 1.8, 1.4) },
  'screen-blue': { title: 'Wall screen with blue read-out', make: screen('atr_scrnwrds-b.tga', 1.8, 1.4) },
  'panel-bank': { title: 'Bank of control panels', make: (s) => {
    s.box(-1.6, 1.6, 0, 0.7, 0, 2.2, FRAME, false, FRAME);
    for (const x of [-1.55, 0.05]) s.face('pwr_con-panel01.tga', [[x, -0.01, 0.1], [x + 1.5, -0.01, 0.1], [x + 1.5, -0.01, 2.1], [x, -0.01, 2.1]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  } },
};

// "room-10x8" or "room-10x8s" (steel floor): floor and walls 3.2 m high, open at the top, a 3 m doorway in the middle of the -y wall
export function roomShell(name) {
  const m = /^room-(\d{1,2})x(\d{1,2})(s)?$/.exec(name);
  if (!m) return null;
  const x = +m[1] / 2, y = +m[2] / 2, floor = m[3] ? 'hpad_floor1.tga' : 'atr_floor.tga';
  return { title: 'Walls and floor of a ' + m[1] + ' by ' + m[2] + ' m room', make: ({ box, face }) => {
    face(floor, [[-x, -y, 0.06], [x, -y, 0.06], [x, y, 0.06], [-x, y, 0.06]], [[0, 0], [x, 0], [x, y], [0, y]]);
    box(-x - 0.3, x + 0.3, y, y + 0.3, 0, 3.2, WALL);
    for (const s of [-1, 1]) box(s * x + (s > 0 ? 0 : -0.3), s * x + (s > 0 ? 0.3 : 0), -y, y, 0, 3.2, WALL);
    for (const [a, b] of [[-x - 0.3, -1.5], [1.5, x + 0.3]]) box(a, b, -y - 0.3, -y, 0, 3.2, WALL);
  } };
}
