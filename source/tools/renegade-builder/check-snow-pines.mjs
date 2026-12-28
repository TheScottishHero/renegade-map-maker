// Snow pine statics should each place the complete model with its trunk on the ground.
import { readFileSync } from 'node:fs';
import { readMix } from './mix-lib.mjs';
import { listMeshes } from './w3d-move.mjs';
import { loadGround } from './ground-height.mjs';
import { readStatics } from './lsd-statics-survey.mjs';

const mix = readMix(process.argv[2]);
const terrain = mix.entries.find(e => /^c&c_.*\.w3d$/i.test(e.name));
const level = mix.entries.find(e => /\.lsd$/i.test(e.name));
const statics = readStatics(Buffer.from(level.data));
const asset = mix.entries.find(e => /^pine_sno\.w3d$/i.test(e.name))?.data ?? readFileSync(new URL('../game-data/Archive/always/pine_sno.w3d', import.meta.url));
const meshes = listMeshes(Buffer.from(asset));
const trunk = meshes.find(m => /^TRUNK_PINESNO$/i.test(m.name));
const foliage = meshes.filter(m => /^PINESNO_FOL$|^PINE_SNOW$/i.test(m.name));
const ground = loadGround(Buffer.from(terrain.data));   // 7 Dec: the PW_T filter sampled nothing; the plain built terrain samples every pine
const trees = statics.filter(s => /^PINE_SNO$/i.test(s.name));
const loose = statics.filter(s => /^PINESNO_FOL$|^PINE_SNOW$|^PINE_SNO\./i.test(s.name));
const gaps = trunk ? trees.map(({ t }) => {
  const x = t[3], y = t[7], z = t[11] + trunk.min[2], gz = ground.height(x, y);
  return { x, y, gap: gz === null ? null : +(z - gz).toFixed(3) };
}) : [];
const floating = gaps.filter(p => p.gap === null || p.gap > 0.3 || p.gap < -2.5);   // 7 Dec: a trunk on a slope is bedded below its centre ground; floating sides are checked by rim-gap.mjs
console.log(JSON.stringify({ trees: trees.length, trunk: trunk?.name ?? null, foliage: foliage.map(m => m.name), loose: loose.length, floating, trunkGapM: gaps.length ? [Math.min(...gaps.map(p => p.gap)), Math.max(...gaps.map(p => p.gap))] : [] }));
if (!trunk || foliage.length !== 2 || !trees.length || loose.length || floating.length) process.exitCode = 1;
