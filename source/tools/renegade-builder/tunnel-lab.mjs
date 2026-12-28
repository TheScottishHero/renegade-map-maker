import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { generateDesign } from './design-gen.mjs';
import { writeMix } from './mix-lib.mjs';
import { auditTunnelGeometry } from './tunnel-geometry-checks.mjs';

const layouts = {
  bend: 'Supported within one path, with both bends in the covered section.',
  split: 'Unsupported. Separate paths cannot share a portal or open a branch in a wall.',
  junction: 'Unsupported. Crossing paths do not cut intersecting walls or merge their floors and roofs.',
  loop: 'Unsupported. A closed path generates two coincident mouths, with no connected route choice.'
};

function designFor(seed) {
  let state = seed;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
  const pick = values => values[Math.floor(random() * values.length)];
  const vehicle = pick([true, false]);
  const bend = pick([0, 12, 24, 36]);
  const shift = pick([0, 0.5, 1, 1.5]);
  const mirror = pick([true, false]);
  const w = vehicle ? pick([8, 10, 12, 14]) : pick([3, 4, 5, 6]);
  const h = vehicle ? pick([5, 6, 7]) : pick([3, 3.5, 4]);
  const style = pick(['metal', 'concrete', 'stone', 'cave']);
  const portal_barrier = pick([true, false]);
  const span = pick([94, 98, 102]);
  const path = [[-78 + shift, -span], [-78 + shift, span]];
  if (bend) path.splice(1, 0, [-78 + shift, -22], [-78 + shift + bend, 22]);
  return {
    name: 'mb-lab-' + seed,
    extent: { x: mirror ? 120 : 112, y: 148 },
    terrain: {
      cell: 4, floor_z: 0, bumps: 0, wobble: 0,
      layers: { ground: pick(['l01-harddirt.tga', 'l02_snow.tga']) },
      open: [{ ellipse: { c: [0, 0], r: [1000, 1000] } }],
      tunnels: [{
        name: 'lab', path, mirror, w, h, style, size_class: vehicle ? 'vehicle' : 'infantry',
        depth: -h - pick([2.5, 3.5, 5]), ramp_deg: pick([14, 17, 20, 23]),
        alcoves: pick([true, false]), alcoves_vehicle: vehicle, alcove_every: pick([20, 24, 28]),
        portal_barrier, barrier_height: pick([1.4, 1.8, 2.2]),
        barrier_inset: portal_barrier ? pick([0, 0.05, 0.10]) : 0,
        barrier_sink: portal_barrier ? pick([0, 0.08, 0.16]) : 0,
        portal_barrier_tex: pick(['l05_stone06.tga', 'cht_steel_1.tga'])
      }]
    }
  };
}

function run(seed, work, design = designFor(seed)) {
  const file = join(work, design.name + '.design.json');
  const mix = join(work, design.name + '.mix');
  try {
    const { data, stats } = generateDesign(structuredClone(design));
    writeFileSync(file, JSON.stringify(design));
    writeMix(mix, [{ name: 'c&c_lab.w3d', data }]);
    const { checks, proximity } = auditTunnelGeometry(design, file, mix);
    return {
      seed, pass: checks.every(check => check.pass), design, checks, proximity,
      meshes: stats.meshes, triangles: stats.tris
    };
  } catch (error) {
    return { seed, pass: false, design, error: error.message };
  } finally {
    rmSync(file, { force: true });
    rmSync(mix, { force: true });
  }
}

function probePieces(seed, work) {
  const piecePaths = {
    bend: [[[-72, -100], [-72, -24], [-54, 24], [-54, 100]]],
    split: [[[0, -92], [0, -24], [-60, 24], [-60, 92]], [[0, -92], [0, -24], [60, 24], [60, 92]]],
    junction: [[[-92, 0], [92, 0]], [[0, -92], [0, 92]]],
    loop: [[[-52, -72], [-52, 72], [52, 72], [52, -72], [-52, -72]]]
  };
  return Object.entries(piecePaths).map(([piece, paths]) => {
    const design = designFor(seed);
    design.name = 'mb-lab-' + piece;
    design.extent = { x: 144, y: 148 };
    design.terrain.tunnels = paths.map((path, i) => ({
      name: piece + (i + 1), path, w: 12, h: 7, depth: -12, ramp_deg: 20, size_class: 'vehicle',
      style: 'stone', alcoves: false, portal_barrier: true
    }));
    return { piece, support: layouts[piece], ...run(seed, work, design) };
  });
}

function summarize(variants) {
  const failures = {};
  for (const row of variants) {
    const names = row.error ? ['geometry build error'] : row.checks.filter(check => !check.pass).map(check => check.name);
    for (const name of names) (failures[name] ??= []).push(row.seed);
  }
  const settings = ['size_class', 'w', 'h', 'depth', 'ramp_deg', 'mirror', 'style',
    'alcoves', 'portal_barrier', 'barrier_height', 'barrier_inset', 'barrier_sink', 'bend'];
  const bySetting = Object.fromEntries(settings.map(key => [key, {}]));
  for (const row of variants) {
    const [tunnel] = row.design.terrain.tunnels;
    for (const key of settings) {
      const value = key === 'bend' ? tunnel.path.length > 2 : tunnel[key];
      const counts = bySetting[key][value] ??= { total: 0, failed: 0 };
      counts.total++;
      if (!row.pass) counts.failed++;
    }
  }
  const passed = variants.filter(row => row.pass).length;
  return { passed, total: variants.length, passRate: passed / variants.length, failures, bySetting };
}

if (!isMainThread) {
  for (const seed of workerData.seeds) parentPort.postMessage(run(seed, workerData.work));
} else {
  const { values } = parseArgs({ options: {
    seed: { type: 'string', default: '20261203' }, count: { type: 'string', default: '100' },
    workers: { type: 'string', default: '4' }, out: { type: 'string', default: 'tunnel-lab-results.json' }
  } });
  const seed = Number(values.seed), count = Number(values.count), workers = Number(values.workers);
  if (!/^[0-9]+$/.test(values.seed) || !Number.isSafeInteger(seed) ||
      !Number.isSafeInteger(count) || count < 1 || count > 10000 || seed + count - 1 > 0xffffffff ||
      !Number.isSafeInteger(workers) || workers < 1 || workers > 16) {
    throw new Error('Use --seed 0..4294967295 --count 1..10000 --workers 1..16 --out results.json');
  }
  const output = resolve(values.out);
  mkdirSync(dirname(output), { recursive: true });
  const work = mkdtempSync(join(dirname(output), 'mb-lab-'));
  const variants = [];
  try {
    const groups = Array.from({ length: Math.min(workers, count) }, () => []);
    for (let i = 0; i < count; i++) groups[i % groups.length].push(seed + i);
    const jobs = groups.map(seeds => {
      const worker = new Worker(new URL(import.meta.url), { workerData: { seeds, work } });
      return new Promise((resolve, reject) => {
        worker.on('message', row => {
          variants.push(row);
          if (variants.length % 10 === 0 || variants.length === count) {
            console.log(`Checked ${variants.length}/${count} variants`);
          }
        });
        worker.once('error', reject);
        worker.once('exit', code => code === 0 ? resolve() : reject(new Error(`Lab worker exited ${code}`)));
      });
    });
    const outcomes = await Promise.allSettled(jobs);
    const failed = outcomes.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
    variants.sort((a, b) => a.seed - b.seed);
    if (variants.length !== count) throw new Error('Lab did not return every seeded variant');
    const summary = summarize(variants);
    const temporary = join(work, 'results.json');
    const pieceProbes = probePieces(seed, work);
    writeFileSync(temporary, JSON.stringify({ seed, ...summary, pieceProbes, variants }, null, 2) + '\n');
    renameSync(temporary, output);
    console.log(`${summary.passed}/${count} variants passed. ${output}`);
    if (summary.passed !== count) process.exitCode = 2;
  } finally {
    // Each worker removes its own fixtures before it exits.
    rmSync(work, { recursive: true, force: true });
  }
}
