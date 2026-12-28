// build-spawn-dyn.mjs - build a Renegade spawn .dyn from a stock spawner template.
// The stock map's spawner blocks have the correct framing (verified by chunk-dump). This script keeps
// that framing and writes new spawn points (micro-chunk 0x01 + size 0x30 + 48-byte Matrix3D).
// Spawner node transform is copied from the template (so the spawner node sits at the template spot).
// Usage: node build-spawn-dyn.mjs <template.LVL> <out.dyn> <spec.json>
// spec.json: [{ "name": "GDI", "points": [[x,y,z], ...] }, ...]

import { readFileSync, writeFileSync } from 'node:fs';

const [tplPath, outPath, specPath] = process.argv.slice(2);
if (!tplPath || !outPath || !specPath) { console.error('usage: node build-spawn-dyn.mjs <template.LVL> <out.dyn> <spec.json>'); process.exit(1); }
const buf = readFileSync(tplPath);
const spec = JSON.parse(readFileSync(specPath, 'utf8').replace(/^﻿/, '')); // tolerate a BOM

const SPAWNER = 0x00050022, WRAP = 0x00100101, BASE = 0x10251201, VARS = 0x10251200, HEAD = 0x00100100;

// Find the first stock spawner block (search top-down, first 0x00050022 container with 5+ spawn points)
function findSpawnerBlock() {
  const stack = [[0, buf.length]];
  let found = null;
  function walk(start, end) {
    let p = start;
    while (p + 8 <= end && !found) {
      const type = buf.readUInt32LE(p);
      const raw = buf.readUInt32LE(p + 4);
      const size = raw & 0x7fffffff;
      const isC = (raw & 0x80000000) !== 0;
      const ds = p + 8, de = ds + size;
      if (de > end) return;
      if (type === SPAWNER && isC) { found = { off: p, size }; return; }
      if (isC) walk(ds, de);
      p = de;
    }
  }
  walk(0, buf.length);
  return found;
}

function childrenOf(start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    const type = buf.readUInt32LE(p);
    const raw = buf.readUInt32LE(p + 4);
    const size = raw & 0x7fffffff;
    out.push({ type, off: p, size, container: (raw & 0x80000000) !== 0, total: 8 + size });
    p += 8 + size;
  }
  return out;
}

function header(type, size, container) {
  const b = Buffer.alloc(8);
  b.writeUInt32LE(type >>> 0, 0);
  b.writeUInt32LE(((size & 0x7fffffff) | (container ? 0x80000000 : 0)) >>> 0, 4);
  return b;
}

// Matrix3D as stored: 3 rows x 4 floats, row-major, translation in column 4.
function matrix3d(x, y, z) {
  const m = Buffer.alloc(48);
  const vals = [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
  vals.forEach((v, i) => m.writeFloatLE(v, i * 4));
  return m;
}

const tpl = findSpawnerBlock();
if (!tpl) { console.error('no stock spawner block found in template'); process.exit(2); }
const tplKids = childrenOf(tpl.off + 8, tpl.off + 8 + tpl.size);
const headKid = tplKids.find(k => k.type === HEAD);
const wrapKid = tplKids.find(k => k.type === WRAP);
if (!headKid || !wrapKid) { console.error('template spawner structure not as expected'); process.exit(3); }
const wrapKids = childrenOf(wrapKid.off + 8, wrapKid.off + 8 + wrapKid.size);
const baseKid = wrapKids.find(k => k.type === BASE);
if (!baseKid) { console.error('template has no base-class block'); process.exit(4); }

const headBytes = buf.subarray(headKid.off, headKid.off + headKid.total);
const baseBytes = buf.subarray(baseKid.off, baseKid.off + baseKid.total);

function buildSpawner(points) {
  const varData = Buffer.concat(points.map(p => Buffer.concat([Buffer.from([0x01, 0x30]), matrix3d(p[0], p[1], p[2])])));
  const varsChunk = Buffer.concat([header(VARS, varData.length, false), varData]);
  const wrapData = Buffer.concat([baseBytes, varsChunk]);
  const wrapChunk = Buffer.concat([header(WRAP, wrapData.length, true), wrapData]);
  const spawnerData = Buffer.concat([headBytes, wrapChunk]);
  return Buffer.concat([header(SPAWNER, spawnerData.length, true), spawnerData]);
}

const blocks = spec.map(s => {
  if (!Array.isArray(s.points) || s.points.length === 0) throw new Error('spawner ' + s.name + ' has no points');
  return buildSpawner(s.points);
});
const rootData = Buffer.concat([header(0x00000100, 0, false), header(0x00000101, blocks.reduce((n, b) => n + b.length, 0), true), ...blocks]);
const dyn = Buffer.concat([header(0x00050009, rootData.length, true), rootData]);
writeFileSync(outPath, dyn);
console.log(`wrote ${outPath} (${dyn.length} bytes): ${spec.length} spawner(s), ${spec.reduce((n, s) => n + s.points.length, 0)} spawn point(s)`);
