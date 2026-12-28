// chunk-dump.mjs - dump the chunk tree of a Renegade .LVL / .ldd / .lsd file (Westwood chunk format).
// Each chunk: uint32 LE type, uint32 LE size. Top bit of size = container (holds sub-chunks).
// Usage: node chunk-dump.mjs <file> [maxDepth=8] [--summary]
// Output: indented tree to stdout. --summary prints counts per chunk type at each depth.

import { readFileSync } from 'node:fs';

const [file, maxDepthArg, flag] = process.argv.slice(2);
if (!file) { console.error('usage: node chunk-dump.mjs <file> [maxDepth] [--summary]'); process.exit(1); }
const maxDepth = Number(maxDepthArg || 8);
const summary = flag === '--summary' || maxDepthArg === '--summary';
const buf = readFileSync(file);

const hex = n => '0x' + (n >>> 0).toString(16).padStart(8, '0');
const counts = new Map();
let problems = [];
let lines = [];

// --spawners: spawner chunk 0x00050022 holds CHUNKID_VARIABLES (0x10251200) with micro-chunks;
// micro-chunk 0x01 (VARID_SPAWN_POINT) is a 48-byte Matrix3D (3 rows x 4 floats), position in column 4.
const SPAWNERS = process.argv.includes('--spawners');
const spawners = [];
let spawnerIndex = 0;

function readSpawnPoints(start, end, spawnerNo) {
  let p = start;
  while (p + 2 <= end) {
    const id = buf.readUInt8(p);
    const size = buf.readUInt8(p + 1);
    if (p + 2 + size > end) break;
    if (id === 0x01 && size === 48) {
      const f = (i) => buf.readFloatLE(p + 2 + i * 4);
      spawners[spawnerNo - 1].points.push({ x: f(3), y: f(7), z: f(11) });
    }
    p += 2 + size;
  }
}

function walk(start, end, depth, parent = 0) {
  let pos = start;
  while (pos + 8 <= end) {
    const type = buf.readUInt32LE(pos);
    const rawSize = buf.readUInt32LE(pos + 4);
    const isContainer = (rawSize & 0x80000000) !== 0;
    const size = rawSize & 0x7fffffff;
    const dataStart = pos + 8;
    const dataEnd = dataStart + size;
    if (dataEnd > end) {
      problems.push(`chunk ${hex(type)} at ${pos} overruns parent (size ${size}, room ${end - dataStart})`);
      return;
    }
    const key = `${'  '.repeat(depth)}${hex(type)}`;
    const c = counts.get(`${depth}:${hex(type)}`) || { depth, type: hex(type), n: 0, bytes: 0, container: isContainer };
    c.n += 1; c.bytes += size;
    counts.set(`${depth}:${hex(type)}`, c);
    if (!summary) lines.push(`${key}  size=${size}${isContainer ? ' [container]' : ''}  @${pos}`);
    if (SPAWNERS && type === 0x00050022) { spawnerIndex += 1; spawners.push({ no: spawnerIndex, points: [] }); }
    // Structure: 0x00050022 > 0x00100101 (wrapper) > 0x10251200 (variables). Accept that wrapper only.
    if (SPAWNERS && type === 0x10251200 && (parent === 0x00100101 || parent === 0x00050022)) readSpawnPoints(dataStart, dataEnd, spawnerIndex);
    if (isContainer && depth < maxDepth) walk(dataStart, dataEnd, depth + 1, type);
    pos = dataEnd;
  }
  if (pos !== end && pos < end) problems.push(`${end - pos} trailing bytes after chunk list at depth ${depth}`);
}

walk(0, buf.length, 0);

if (SPAWNERS && process.argv.includes('--json')) {
  // Points for visualize.mjs: every spawn point, coloured by spawner.
  const cols = ['yellow', 'magenta', 'cyan', 'green', 'red', 'white'];
  const pts = [];
  for (const s of spawners) s.points.forEach((p, i) => pts.push({ x: p.x, y: p.y, z: p.z, color: cols[(s.no - 1) % cols.length], label: `spawner ${s.no} point ${i + 1}` }));
  console.log(JSON.stringify(pts, null, 1));
} else if (SPAWNERS) {
  let total = 0;
  for (const s of spawners) {
    total += s.points.length;
    const pts = s.points.map(p => `(${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})`).join(' ');
    console.log(`spawner ${s.no}: ${s.points.length} spawn points ${pts}`);
  }
  console.log(`# spawners=${spawners.length} spawn points=${total}`);
} else if (summary) {
  const rows = [...counts.values()].sort((a, b) => a.depth - b.depth || b.bytes - a.bytes);
  for (const r of rows) console.log(`depth=${r.depth}  ${r.type}  count=${r.n}  bytes=${r.bytes}${r.container ? '  [container]' : ''}`);
} else {
  console.log(lines.join('\n'));
}
if (!process.argv.includes('--json')) {
  console.log(`\n# file=${file} bytes=${buf.length} problems=${problems.length}`);
  for (const p of problems.slice(0, 20)) console.log('# problem: ' + p);
}
