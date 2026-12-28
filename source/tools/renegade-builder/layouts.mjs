// layouts.mjs (7 Dec 2026, the owner: no wall up the middle, no bunker in the middle; walls repeat along the sides, the tower goes at a
// corner or the entrance). Where things stand is decided here by rule. The AI only has a say in WHICH building fills a slot.
// Front of every place is -y (the entrance). Each entry: { ref: { id } or { from, model }, at: [x, y], yaw } or { ..., face: degrees }
// where face is the way the building's door should point (turned into yaw once the door side is known).

const piece = (model, x, y, yaw = 0) => ({ ref: { from: 'M01', model }, at: [x, y], yaw });
const TOWER = { from: 'M06', model: 'gdi-tower' };
const prop = (model, x, y, yaw = 0) => ({ ref: { prop: model }, at: [x, y], yaw });
const PINE = { from: 'M01', model: 'pine_grn' };

// what a farm is dressed with, each beside the thing it belongs to: hay by the barn, drums and crates by the shed, logs by the house
export const farmThings = () => [
  prop('dsp_haybail', -21, -14), prop('dsp_haybail', -17, -14), prop('dsp_haybail2', -13, -14), prop('dsp_haybail2', -19, -19),
  prop('dsp_metdrum01', 19, -12), prop('dsp_metdrum01', 20.4, -12), prop('dsp_metdrum01', 19.7, -13.4),
  prop('dsp_srcrate', 14, -12), prop('dsp_srcrate', 14, -13.4), prop('dsp_woodpallet', 11, -13),
  piece('log-pile', -11, 19),
  ...[[-34, 34], [-11, 36], [13, 35], [35, 31], [-36, 6], [36, -4]].map(([x, y]) => ({ ref: PINE, at: [x, y], yaw: 0 })),
];

// wooden fence all round, open at the front
export const woodFence = (half) => fence(half).map((p) => ({ ...p, ref: { from: 'M01', model: 'fence-wood' } }));

// the walled square already used by the concrete base: corners, two wall lengths a side, a gate in the front
export const perimeter = () => [
  piece('wall-corner', -14, -14, 0), piece('wall-corner', 14, -14, 1), piece('wall-corner', 14, 14, 2), piece('wall-corner', -14, 14, 3),
  piece('wall-gate', 0, -17.5), piece('wall-post', -10, -17.5), piece('wall-post', 10, -17.5),
  piece('wall-short', -5, 17.5), piece('wall-short', 5, 17.5),
  piece('wall-short', -17.5, -5, 1), piece('wall-short', -17.5, 5, 1), piece('wall-short', 17.5, -5, 1), piece('wall-short', 17.5, 5, 1),
];

// 7 Dec (the owner: not three towers; one at the entrance or two on the walls, with the wall built round them, and the yard a prison):
// two towers stand IN the front wall either side of the gate, the side walls run into them, and the cells are against the back wall.
export const outpost = () => [
  ...perimeter().filter((p) => !(p.at[1] <= -14 && (p.ref.model === 'wall-corner' || p.ref.model === 'wall-post'))),
  { ref: TOWER, at: [-13.4, -17.5], yaw: 3 }, { ref: TOWER, at: [13.4, -17.5], yaw: 3 },
  piece('wall-short', -17.5, -10, 1), piece('wall-short', 17.5, -10, 1),
  piece('prison-cells', 0, 13.6),
  piece('barrier-low', -4, -23), piece('barrier-low', 4, -23),
];

// low wall all round, evenly spaced, open at the front
export function fence(half) {
  const out = [], along = [];
  for (let v = -half + 2; v <= half - 2 + 0.01; v += 4) along.push(v);
  for (const v of along) {
    out.push(piece('barrier-low', v, half), piece('barrier-low', -half, v, 1), piece('barrier-low', half, v, 1));
    if (Math.abs(v) > 5) out.push(piece('barrier-low', v, -half));
  }
  return out;
}

export const SLOTS = {
  outpost: {},
  farm: { house: /\bhouse/i,barn: /barn|red wooden shed/i, shed: /shed/i, bench: /bench/i },
  village: { home: /\bhouse|cabin|shed|church/i, bench: /bench/i },
};

// objects: ready library parts. variant picks the next candidate, so two tries differ.
export function choose(objects, wanted, variant) {
  const list = Object.entries(objects).filter(([, o]) => wanted.test(o.title) && !/fragment|panel|wall section|barricade/i.test(o.title)).map(([id]) => id);
  return list.length ? { id: list[variant % list.length] } : null;
}

export function layout(kind, objects, variant = 0) {
  const pick = (slot, n = 0) => choose(objects, SLOTS[kind][slot], variant + n);
  const put = (ref, x, y, face) => (ref ? [{ ref, at: [x, y], face }] : []);
  if (kind === 'outpost') return outpost();
  if (kind === 'farm') return [
    ...woodFence(26), ...farmThings(),
    { ref: { from: 'M01', model: 'l01-f_house' }, at: [0, 15], face: 270 }, ...put(pick('barn'), -15, -3, 0), ...put(pick('shed', 1), 15, -3, 180),
    ...put(pick('bench'), 8, 10, 270),
  ];
  if (kind === 'village') return [-18, 0, 18].flatMap((y, i) => [
    ...put(pick('home', i * 2), -13, y, 0), ...put(pick('home', i * 2 + 1), 13, y, 180),
    ...(i === 1 ? [...put(pick('bench'), -6, 9, 0), ...put(pick('bench', 1), 6, -9, 180)] : []),
  ]);
  throw new Error('layouts: ' + Object.keys(SLOTS).join(', '));
}

// quarter turns that point a door (shipped facing `door` degrees) at `face`
export const yawFor = (door, face) => (door === null ? 0 : ((Math.round((face - door) / 90) % 4) + 4) % 4);
