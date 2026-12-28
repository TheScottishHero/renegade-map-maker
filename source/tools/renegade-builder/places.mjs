// places.mjs (7 Dec 2026, the owner: improve the code so the local AI can do its job). Set layouts for places, so the AI picks WHICH
// place and never has to decide where each thing stands. Front is -y: the way in stays clear, the middle stays open, things sit
// along the sides beside what they belong to.
//   node places.mjs list
//   node places.mjs save <new preset name> <place>        writes preset-library/<name>.json (never overwrites)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { perimeter, outpost, woodFence, fence } from './layouts.mjs';

const prop = (model, x, y, deg = 0) => ({ model, offset: [x, y], deg });
const row = (model, n, x, y, dx, dy, deg = 0) => Array.from({ length: n }, (_, i) => prop(model, +(x + i * dx).toFixed(2), +(y + i * dy).toFixed(2), deg));
const piece = (model, x, y, yaw = 0) => ({ from: 'M01', model, offset: [x, y], yaw });
const parts = (list) => list.map((p) => ({ from: p.ref.from, model: p.ref.model, offset: p.at, yaw: p.yaw ?? 0 }));
const drums = (x, y, n, rows = 3) => Array.from({ length: rows }, (_, j) => row('dsp_metdrum0' + (1 + (j % 3)), n, x, y + j * 1.6, 1.3, 0)).flat();
const pines = (spots) => spots.map(([x, y]) => ({ from: 'M01', model: 'pine_grn', offset: [x, y], yaw: 0 }));
// sandbags lying along x, in an unbroken line
const bags = (x, y, n) => row('dsp_sandbags', n, x, y, 2.4, 0, 90);

export const PLACES = {
  'fuel depot': () => ({
    parts: parts(perimeter()),
    props: [...drums(-12, -6, 6), ...drums(-12, 3, 6), ...drums(5.5, -6, 6), ...drums(5.5, 3, 6), ...row('dsp_woodpallet', 3, -9, 11, 3, 0), ...row('dsp_srcrate', 3, 7, 11, 1.4, 0)],
  }),
  'ammo dump': () => ({
    parts: parts(fence(18)),
    props: [-9, 9].flatMap((x) => [...[-6, 0, 6].flatMap((y) => [...row('dsp_srcrate', 3, x - 1.4, y, 1.4, 0), prop('dsp_srcrate', x, y + 1.3)]), ...bags(x - 2.4, -10, 3), ...bags(x - 2.4, 10, 3)]),
  }),
  'lumber camp': () => ({
    parts: [...parts(woodFence(22)), ...[-10, -2, 6].flatMap((y) => [piece('log-pile', -12, y), piece('log-pile', -7, y)]), ...pines([[-30, 24], [-12, 30], [8, 31], [28, 22], [-31, -4], [31, -2]])],
    props: [...row('dsp_woodpallet', 3, 9, -8, 0, 4), ...row('dsp_srcrate', 3, 13, 6, 1.4, 0), ...row('dsp_metdrum01', 2, 13, 9, 1.4, 0)],
  }),
  checkpoint: () => ({
    parts: [piece('wall-gate', 0, 0), { from: 'M06', model: 'gdi-tower', offset: [-13.4, 0], yaw: 3 }, piece('barrier-low', -3, -9), piece('barrier-low', 3, 9), piece('wall-short', 14, 0)],
    props: [...bags(5, -5, 3), ...bags(-9.8, 6, 3), ...row('dsp_srcrate', 3, 7, 4, 1.4, 0), ...row('dsp_metdrum01', 2, 11.8, 4, 0, 1.4)],
  }),
  'motor pool': () => ({
    parts: parts(fence(22)),
    props: [prop('dsp_container', -14, -5), prop('dsp_container', -14, 8), prop('dsp_container2', 14, -5), prop('dsp_container2', 14, 8), ...drums(-7, 15, 4, 2), ...row('dsp_woodpallet', 3, 4, 16, 3, 0)],
  }),
  'supply drop': () => ({
    parts: [],
    props: [...[-7, 5].flatMap((x) => [...row('dsp_woodpallet', 2, x, 2, 2.4, 0), ...row('dsp_srcrate', 2, x, 5, 1.4, 0), ...row('dsp_srcrate', 2, x, 6.3, 1.4, 0)]), ...row('dsp_metdrum03', 3, -1.4, 10, 1.4, 0)],
  }),
  'sandbag line': () => ({
    parts: [],
    props: [...bags(-17, -4, 5), ...bags(7.4, -4, 5), ...bags(-4, 6, 4), ...row('dsp_srcrate', 3, -14, -1.5, 1.4, 0), ...row('dsp_srcrate', 3, 11, -1.5, 1.4, 0), ...row('dsp_metdrum01', 3, -2, 8.5, 1.4, 0)],
  }),
  'spill site': () => ({
    parts: [piece('barrier-low', -8, -12), piece('barrier-low', 8, -12), piece('barrier-low', -14, 0, 1), piece('barrier-low', 14, 0, 1), piece('barrier-low', -8, 12), piece('barrier-low', 8, 12)],
    props: [prop('dsp_tibspill', -5, 1), prop('dsp_tibspill', 3, -3, 90), prop('dsp_tibspill', 2, 5, 200), ...drums(-10, 5, 3, 2), prop('dsp_metdrum04', -2, -1), prop('dsp_metdrum05', 6, 2), ...row('dsp_tibtreesm', 3, 7, 6, 1.5, 1)],
  }),
  'containment camp': () => ({
    parts: parts(perimeter()),
    props: [...row('dsp_tibvattall', 3, -8, 10, 8, 0), ...row('dsp_tibvat', 3, -11, -4, 0, 4), prop('dsp_tibmachine', 10, 0), ...drums(7, -9, 4, 2), prop('dsp_tib_basin', 10, 6)],
  }),
  'prison outpost': () => ({ parts: parts(outpost()), props: [] }),
};

export const kindOf = (words) => Object.keys(PLACES).find((k) => k.replaceAll(' ', '-') === words.toLowerCase().trim().replaceAll(' ', '-')) ?? null;

export function placePreset(id, words) {
  const kind = kindOf(words);
  if (!kind) throw new Error('no set layout for "' + words + '". There are: ' + Object.keys(PLACES).join(', '));
  return { id, kind: 'buildings', title: kind, tags: ['set-layout'], radius: 30, minRadius: 30, ...PLACES[kind]() };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, id, ...words] = process.argv.slice(2);
  try {
    if (what === 'list') console.log(Object.keys(PLACES).join(', '));
    else {
      if (what !== 'save' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(id ?? '') || !words.length) throw new Error('usage: node places.mjs list | save <new preset name> <place>');
      const file = new URL('preset-library/' + id + '.json', import.meta.url), preset = placePreset(id, words.join(' '));
      if (fs.existsSync(file)) throw new Error('preset ' + id + ' already exists (use a new name)');
      fs.writeFileSync(file, JSON.stringify(preset, null, 1));
      console.log('saved preset ' + id + ' (' + preset.title + ')');
    }
  } catch (e) { console.log('FAILED: ' + e.message); process.exit(1); }
}
