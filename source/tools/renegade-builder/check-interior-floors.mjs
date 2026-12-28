// Compare the level's installed interior surfaces to the exported heightfield.
// Usage: node check-interior-floors.mjs <map.mix>
import { existsSync, readFileSync } from 'node:fs';
import { basename, extname } from 'node:path';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { loadGround } from './ground-height.mjs';

const packs = ['MGAGD', 'MGBAR', 'MGPWR', 'MGREF', 'MGWEP', 'MNATR', 'MNHND', 'MNOBL', 'MNPWR', 'MNREF'];
const mixPath = process.argv[2];
const mix = readMix(mixPath);
const stem = basename(mixPath, extname(mixPath)).toLowerCase();
function entry(ext) {
  const found = mix.entries.find(e => e.name.toLowerCase() === `${stem}.${ext}`);
  if (!found) throw new Error(`archive has no ${stem}.${ext}`);
  return Buffer.from(found.data);
}

const ground = loadGround(entry('w3d'), { meshFilter: name => /^PW_T(?:\d|UN\d+_LID)/.test(name) });
const statics = readStatics(entry('lsd'));
const stockStatics = readStatics(readFileSync(new URL('../map-system/stock/C&C_Under/c&c_under.lsd', import.meta.url)));
const report = [];
for (const prefix of packs) {
  const placed = statics.filter(s => s.name.toUpperCase().startsWith(`${prefix}_INT_N`));
  const names = new Set(placed.map(s => s.name.toUpperCase()));
  const missing = [...new Set(stockStatics.map(s => s.name.toUpperCase()).filter(name => name.startsWith(`${prefix}_INT_N`) && !names.has(name)))];
  const models = new Map();
  let samples = 0, covered = 0, worst = Infinity;
  const buried = new Map();
  for (const { name, t } of placed) {
    const [model, part] = name.toLowerCase().split('.');
    if (!models.has(model)) {
      const path = ['always', 'Always2', 'always3'].map(folder => new URL(`../game-data/Archive/${folder}/${model}.w3d`, import.meta.url)).find(existsSync);
      if (!path) throw new Error(`missing interior asset ${model}`);
      models.set(model, readFileSync(path));
    }
    loadGround(models.get(model), {
      meshFilter: mesh => mesh.toLowerCase() === part,
      onTriangle(mesh, vertices) {
        const [a, b, c] = vertices;
        const twiceArea = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (twiceArea < 0.16 || vertices.some(v => Math.abs(v[2]) > 0.18)) return;
        const intervals = Math.max(3, Math.ceil(Math.max(...vertices.map((v, i) => Math.hypot(v[0] - vertices[(i + 1) % 3][0], v[1] - vertices[(i + 1) % 3][1]))) / 2));
        for (let i = 1; i < intervals; i++) for (let j = 1; j <= intervals - i; j++) {
          const u = i / (intervals + 1), v = j / (intervals + 1);
          const p = a.map((x, k) => x * (1 - u - v) + b[k] * u + c[k] * v);
          const [x, y, z] = [0, 4, 8].map(k => t[k] * p[0] + t[k + 1] * p[1] + t[k + 2] * p[2] + t[k + 3]);
          const terrain = ground.height(x, y);
          samples++;
          if (terrain === null) continue;
          const gap = z - terrain;
          worst = Math.min(worst, gap);
          if (gap >= 0.02) continue;
          covered++;
          buried.set(mesh, (buried.get(mesh) ?? 0) + 1);
        }
      },
    });
  }
  report.push({ building: prefix, components: placed.length, missing, samples, covered, minimumClearanceM: Number.isFinite(worst) ? +worst.toFixed(3) : null, buried: Object.fromEntries(buried) });
}
console.log(JSON.stringify(report));
if (report.some(row => !row.samples || row.covered || row.missing.length)) process.exitCode = 1;
