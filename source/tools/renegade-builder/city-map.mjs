import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { HALF, HALF_ROAD, PAVEMENT, design } from './city-street.mjs';
import { faults } from './street-lab.mjs';
import { strip } from './proving-ground.mjs';
import { dress } from './themes.mjs';
import { ask, QWEN } from './ai-build.mjs';
import { qwenSettings } from '../local-ai/which-model.mjs';
import { RULES } from './rules.mjs';

const read = (path) => JSON.parse(fs.readFileSync(new URL(path, import.meta.url), 'utf8'));
const profile = read('styles/city-profile.json');
const designFile = (name) => new URL('designs/' + name + '.design.json', import.meta.url);

export function cityDesign(base, name, plan) {
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(name)) throw new Error('invalid design name');
  if (plan?.action !== 'city') throw new Error('expected a city plan');
  const errors = faults(plan);
  if (errors.length) throw new Error(errors.join('\n'));
  const avenues = Array.isArray(plan.avenues) ? [...plan.avenues].sort((a, b) => a - b) : [];
  if (avenues.length !== 4 || avenues.some((y, i) =>
    !Number.isInteger(y) || y < 30 || y > 174 || (i && y - avenues[i - 1] < profile.avenueSpacing))) {
    throw new Error('city requires four avenue offsets from 30 to 174, at least 44 m apart');
  }
  const city = dress(strip(base), 'city', 'day');
  city.name = name;
  city.note = String(plan.title ?? name) + '. ' + String(plan.rationale ?? '');
  city.cityPlan = plan;
  city.setting = 'An urban district with mirrored military compounds and a central service underpass.';
  city.look.pavedCity = true;
  city.terrain.layers.ground = 'ref_cemnt.tga';
  const network = city.terrain.network;
  Object.assign(network, { patches: 0, borderRun: profile.borderRun, ridges: [], rocks: [], lookouts: [], clear: [] });
  delete network.tunnels.caves;
  // Put the existing service underpass under the open midfield corridor.
  for (const part of [...network.tunnels.halls, ...network.tunnels.ramps]) {
    part.min[1] -= 30;
    part.max[1] -= 30;
  }
  const row = design(plan);
  const ys = avenues.flatMap((y) => [-y, y]).sort((a, b) => a - b);
  const streets = ys.flatMap((y) => {
    const centres = Math.abs(y) >= profile.outerMinY ? [...profile.centres, ...profile.outerCentres] : profile.centres;
    return centres.map((x) => {
      // The paired forecourts leave a firing lane across the southern approach to the plants.
      const forecourt = y === -avenues[0] && x === profile.centres.at(-1);
      const byRamp = Math.abs(y) === avenues[0] && x === profile.centres.at(-1);
      return { c: [x, y], length: 2 * HALF, ...row,
        ...(forecourt && { blocks: [], huts: [] }),
        ...(byRamp && { lamps: row.lamps.filter((offset) => offset !== 0) }),
        ...(x === profile.centres[0] && { walkIn: 0 }),
      };
    });
  });
  const curb = HALF_ROAD + PAVEMENT;
  network.streets = [...streets];
  const empty = { blocks: [], huts: [], lamps: [] };
  for (const y of ys) {
    const centres = streets.filter((street) => street.c[1] === y).map((street) => street.c[0]);
    for (let i = 1; i < centres.length; i++) {
      network.streets.push({ c: [(centres[i - 1] + centres[i]) / 2, y],
        length: centres[i - 1] - centres[i] - 2 * HALF, ...empty });
    }
    network.streets.push({ c: [0, y], length: -2 * centres[0] - 2 * HALF,
      once: true, ...empty });
  }
  // The vertical connectors stop at the curb so there are no stacked road surfaces.
  for (const x of [0, ...profile.crossStreets]) {
    for (let i = 1; i < ys.length; i++) {
      if (x && ys[i - 1] < 0 && ys[i] > 0) continue;
      network.streets.push({
        c: [x, (ys[i] + ys[i - 1]) / 2], length: ys[i] - ys[i - 1] - 2 * curb,
        cross: true, once: x === 0, ...empty,
      });
    }
  }
  // The underground ramps have a reserved corridor. Keep loose pieces off of it.
  city.extra_models = streets.flatMap(({ c: [x, y], lamps }) => lamps.flatMap((along) =>
    [-1, 1].flatMap((side) => [-1, 1].map((mirror) => ({
      ...profile.lamp, at: [mirror * (x + along), y + side * (HALF_ROAD + 0.8)],
      yaw: (side > 0) === (mirror < 0) ? 1 : 3, z: 0.2, solid: true,
    })))));
  city.object_areas = streets.flatMap(({ c: [x, y] }) => [-1, 1].map((mirror) => ({
    kind: 'city', min: [mirror * x - HALF, y - curb], max: [mirror * x + HALF, y + curb],
  })));
  city.models = ys.flatMap((y) => [-1, 1].map((side) => ({
    model: profile.cover, at: [side * 14, y + 15], deg: 90,
  })));
  for (const { c: [x, y], walkIn } of streets.filter((street) => street.walkIn !== undefined)) {
    const [left, right, side] = row.blocks[walkIn];
    for (const mirror of [-1, 1]) for (const item of profile.furniture) {
      city.models.push({ model: item.model, deg: mirror < 0 ? item.yaw : (180 - item.yaw + 360) % 360,
        under: 0, z: 0, sink: 0,
        at: [mirror * (x + (left + right) / 2 + item.along), y + side * (curb + item.depth)] });
    }
  }
  city.props = [];
  city.spawners = [];
  city.turrets = [];
  city.pickups = ys.filter((y) => Math.abs(y) >= 74).map((y) => [-10, y]);
  return city;
}

export async function planCity(wish, think, validate) {
  const messages = [{ role: 'user', content: [
    'Design an original full-size city (840 by 440 m) for a mirrored two-team game.',
    'Reply with one JSON object. Keys: action (city), title, rationale, avenues, north, south, lampsApart.',
    'avenues: four integers in 30 to 174, at least 44 apart. Example offsets: 34, 78, 122, 166.',
    'north and south: three entries each, kind office or tower, width 10–16 m, height 10–34 m.',
    'Every entry has all four keys. The first gap is ignored. Widths plus the gaps before entries two and three must fit 60 m.',
    'Example of a whole row: [{"kind":"office","width":14,"height":14,"gap":4},{"kind":"tower","width":16,"height":32,"gap":6},{"kind":"office","width":15,"height":18,"gap":5}].',
    'Vary the building heights by at least 10 m. Pick lampsApart from 23 to 32 m.',
    'The builder mirrors the plan, opens and furnishes offices, keeps base courts open, and places a midfield service underpass.',
    ...RULES, wish,
  ].join('\n') }];
  for (let i = 0; i < 3; i++) {
    const plan = await think(messages);
    if (plan.action === 'unreadable') throw new Error(plan.why);
    try {
      return { plan, city: validate(plan) };
    } catch (error) {
      if (i === 2) throw error;
      messages.push({ role: 'assistant', content: JSON.stringify(plan) },
        { role: 'user', content: 'Correct the full JSON. ' + error.message });
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [name, planFile, ...wish] = process.argv.slice(2);
  if (!planFile) throw new Error('usage: node city-map.mjs <name> <plan.json> | <name> --qwen "<wish>"');
  const base = JSON.parse(fs.readFileSync(designFile(profile.base), 'utf8'));
  const validate = (plan) => cityDesign(base, name, plan);
  let city;
  if (planFile === '--qwen') {
    const model = process.env.CITY_QWEN_MODEL;
    const endpoint = process.env.CITY_QWEN_URL;
    const local = model && endpoint ? { url: endpoint, model } : QWEN;
    const send = async (url, options) => {
      const body = JSON.parse(options.body);
      const signal = AbortSignal.timeout(90000);
      if (local === QWEN) return fetch(url, { ...options, signal,
        body: JSON.stringify({ ...body, ...qwenSettings('low'), max_tokens: 1200 }),
      });
      const response = await fetch(local.url + '/api/chat', { ...options, signal,
        body: JSON.stringify({ ...body, think: false, format: 'json', options: { num_predict: 1200 } }),
      });
      const result = await response.json();
      return { json: async () => result.error ? result : { choices: [{ message: result.message }] } };
    };
    const result = await planCity(wish.join(' '), (messages) => ask('', messages, send, local), validate);
    city = result.city;
    city.cityPlan = { ...result.plan, model: local.model };
  } else city = validate(JSON.parse(fs.readFileSync(planFile, 'utf8')));
  fs.writeFileSync(designFile(name), JSON.stringify(city, null, 2) + '\n', { flag: 'wx' });
  console.log('Created ' + name);
}
