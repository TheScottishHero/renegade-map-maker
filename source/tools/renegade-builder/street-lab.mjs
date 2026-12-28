// street-lab.mjs (8 Dec 2026, the owner: "rebuild them as our own so we can copy the style and learn to place things better").
// The local model lays out a street from the measurements map-breakdown.mjs read off real city maps; the code refuses what
// breaks a placing rule and says what would work. Saved in streets/made/, pictured in streets/pictures/.
//   node street-lab.mjs batch <n> | make "<wish>" | keep <name> | bin <name> "why"
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderSheet } from './house-view.mjs';
import { scene } from './preset-view.mjs';
import { driver } from './ai-build.mjs';
import { quick } from './idea.mjs';
import { streets, HALF_ROAD, HALF, FACES, SIDE, HUT, width, length, placed, lampsAt, design } from './city-street.mjs';
import { allLessons } from './map-breakdown.mjs';
import { RULES as OWNERS } from './rules.mjs';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
export { HALF, FACES, placed, lampsAt, design };
const LONG = 2 * HALF;

export function faults(spec, others = []) {
  const out = [], rows = Object.keys(SIDE).map((side) => [side, Array.isArray(spec[side]) ? spec[side] : []]);
  for (const [side, row] of rows) {
    if (row.length < 2 || row.length > 4) out.push(`${side}: a row of 2 to 4 pieces, you sent ${row.length}`);
    row.forEach((p, i) => {
      const name = `${side} piece ${i + 1} (${p.kind})`;
      if (!(p.kind in FACES) && p.kind !== 'hut') out.push(name + ': kind must be "office", "tower" or "hut"');
      if (p.kind !== 'hut' && !(p.width >= 10 && p.width <= 24)) out.push(name + ': width is 10 to 24 m');
      if (p.kind !== 'hut' && !(p.height >= 10 && p.height <= 34)) out.push(name + ': height is 10 to 34 m');
      if (i && !(p.gap >= 4 && p.gap <= 16)) out.push(name + ': gap (the space before it) is 4 to 16 m so infantry get between');
    });
    const long = length(row);
    if (long > LONG) out.push(`${side}: the row is ${long} m long and the street is ${LONG} m: take off ${long - LONG} m by removing a piece or making pieces narrower`);
  }
  const high = rows.flatMap(([, row]) => row).filter((p) => p.kind !== 'hut').map((p) => p.height);
  if (high.length < 3) out.push('use at least 3 offices or towers');
  else if (Math.max(...high) - Math.min(...high) < 10) out.push('the skyline is flat: make the tallest building at least 10 m higher than the lowest');
  if (!(spec.lampsApart >= 20 && spec.lampsApart <= 36)) out.push('lampsApart is one number from 20 to 36');
  const shape = (s) => JSON.stringify([s.north, s.south]);
  if (!out.length && others.some((o) => shape(o) === shape(spec))) out.push('this is the same layout as one already made; change the pieces, sizes or order');
  return out;
}

export function draw(spec, out) {
  const night = 0.55, groups = new Map();
  const add = (group, passes, pts, want, light) => {
    const key = passes.map((p) => p.tex + (p.add ? '*' : '')).join('+');
    const m = groups.get(key) ?? groups.set(key, { v: [], t: [], names: [], layers: passes.map((p) => ({ texture: p.tex, uvs: [], alpha: [], add: p.add })), light: [] }).get(key);
    const [a, b, c] = pts, u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const order = n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? [a, c, b] : [a, b, c], at = m.v.length;
    for (const p of order) { m.v.push(p); passes.forEach((s, k) => { m.layers[k].uvs.push(s.uv(p, n)); m.layers[k].alpha.push(s.a ? s.a(p) : 1); }); const l = light(p) * night; m.light.push([l, l, l * 1.15]); }
    m.t.push([at, at + 1, at + 2]);
  };
  const cx = -40, d = design(spec);
  streets([{ c: [cx, 0], length: 2 * HALF, ...d }], { add });
  const ground = [{ tex: 'l05_grass.tga', uv: (p) => [p[0] / 10, p[1] / 10] }];
  add('G', ground, [[-75, -32, 0], [-5, -32, 0], [-5, 32, 0]], [0, 0, 1], () => 0.8);
  add('G', ground, [[-75, -32, 0], [-5, 32, 0], [-75, 32, 0]], [0, 0, 1], () => 0.8);
  const placed = scene({ parts: d.lamps.flatMap((x) => [-1, 1].map((s) => ({ from: 'C&C_City', model: 'streetlamp', offset: [cx + x, s * (HALF_ROAD + 0.8)], yaw: s > 0 ? 1 : 3 }))), props: [] });
  return renderSheet([{ meshes: [...groups.values(), ...placed.out], eye: [-82, -14, 16], look: [-45, 2, 4] }], placed.texture, out, 1100, 700, [0], 1, 0);
}

const lessonFile = here('streets/lessons.jsonl');
const past = () => (fs.existsSync(lessonFile) ? fs.readFileSync(lessonFile, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const learn = (l) => { fs.mkdirSync(here('streets'), { recursive: true }); fs.appendFileSync(lessonFile, JSON.stringify(l) + '\n'); };
const made = () => (fs.existsSync(here('streets/made')) ? fs.readdirSync(here('streets/made')).map((f) => JSON.parse(fs.readFileSync(here('streets/made/' + f), 'utf8'))).filter((m) => m.status !== 'binned') : []);

export function prompt(wish) {
  const seen = allLessons().filter((l) => /buildings|lamp/.test(l));
  const taught = past().filter((l) => l.verdict === 'keep' || l.verdict === 'bin').slice(-6).map((l) => `${l.verdict}: ${l.why}`);
  return `You lay out one street of a night city for a game map. The wish: ${wish}.
The street is ${LONG} m long. Give the north side and the south side each as a row of pieces from west to east.
Measured on real city maps:
${seen.join('\n')}
Rules: 2 to 4 pieces a side; kind "office" or "tower" (width 10 to 24 m, height 10 to 34 m) or "hut" (an arched army hut, always 10 m wide); "gap" is the space before a piece, 4 to 16 m; a row with its gaps is ${LONG} m at most (three pieces of 14 m with two gaps of 8 m is 58 m); heights very different; lampsApart 20 to 36.
${taught.length ? 'What the owner and the reviewer said before:\n' + taught.join('\n') + '\n' : ''}the owner's rules for everything built:
${OWNERS.join('\n')}
Reply with JSON only:
{"action":"street","title":"short name","north":[{"kind":"office","width":16,"height":14},{"kind":"tower","width":12,"height":30,"gap":8}],"south":[{"kind":"hut"},{"kind":"office","width":20,"height":18,"gap":6}],"lampsApart":28}`;
}

export async function make(wish, think, by, say = console.log) {
  const talk = [{ role: 'user', content: prompt(wish) }];
  for (let i = 1; i <= 5; i++) {
    const spec = await think(talk);
    if (spec.action === 'unreadable') { say('  the model did not answer: ' + spec.why); break; }
    const why = faults(spec, made());
    if (why.length) {
      say('  try ' + i + ' refused: ' + why.join('; '));
      learn({ verdict: 'refused', wish, why: why.join('; ') });
      talk.push({ role: 'assistant', content: JSON.stringify(spec) }, { role: 'user', content: 'refused: ' + why.join('; ') + '. Send the whole corrected JSON.' });
      continue;
    }
    fs.mkdirSync(here('streets/made'), { recursive: true });
    fs.mkdirSync(here('streets/pictures'), { recursive: true });
    const base = String(spec.title ?? 'street').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'street';
    let name = base;
    for (let n = 2; fs.existsSync(here('streets/made/' + name + '.json')); n++) name = base + '-' + n;
    const { action, ...kept } = spec;
    fs.writeFileSync(here('streets/made/' + name + '.json'), JSON.stringify({ id: name, wish, by, status: 'new', made: new Date().toISOString().slice(0, 10), tries: i, ...kept }, null, 1) + '\n');
    draw(spec, here('streets/pictures/' + name + '.png'));
    say('  made ' + name + ' (try ' + i + ')');
    return name;
  }
  return null;
}

export const WISHES = ['the high street, tall and busy', 'a back street with army huts', 'the street in front of a Tiberium works', 'a market street with low shops and one tower'];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, arg, why] = process.argv.slice(2);
  if (what === 'keep' || what === 'bin') {
    const file = here('streets/made/' + arg + '.json'), m = JSON.parse(fs.readFileSync(file, 'utf8'));
    m.status = what === 'keep' ? 'kept' : 'binned';
    fs.writeFileSync(file, JSON.stringify(m, null, 1) + '\n');
    learn({ verdict: what, name: arg, why: why ?? '' });
    console.log(arg + ' ' + m.status);
  } else if (what === 'batch' || what === 'make') {
    const model = await driver(process.env.OLLAMA_HOST_URL ?? 'http://127.0.0.1:11434', quick, process.env, console.log);
    console.log('MODEL: ' + model.name);
    const wishes = what === 'make' ? [arg] : Array.from({ length: +arg || 4 }, (_, i) => WISHES[i % WISHES.length]);
    for (const wish of wishes) { console.log('WISH: ' + wish); await make(wish, model.think, model.name); }
  } else console.log('usage: node street-lab.mjs batch <n> | make "<wish>" | keep <name> | bin <name> "why"');
}
