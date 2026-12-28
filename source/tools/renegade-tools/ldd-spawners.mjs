import { KIT_ROOT } from '../renegade-builder/kit-root.mjs';
// ldd-spawners.mjs - read, check and move spawner records in a level's dynamic data (.ldd), in place.
// Spawner record (verified on stock C&C_Under.ldd: 103 of 103 match the .LVL spawner nodes):
//   chunk 0x3C7F88CE, body = micro-chunks (1-byte id, 1-byte size, data):
//     0x01 (4)  node ID (u32)
//     0x02 (48) transform, Matrix3D row-major 3x4; translation = floats at body offsets 12, 28, 44 of the 48 bytes
//     0x03 (4)  preset ID (u32), e.g. 82050363 = CnC_Spawner_Crate
//     0x07 (48) spawn point transforms (one per spawn point), same translation layout
// Moving a spawner moves its transform and shifts every spawn point by the same offset.
// Usage:
//   node ldd-spawners.mjs --check <level.ldd> <LEVEL>             compare with .LVL spawner positions
//   node ldd-spawners.mjs --move <in.ldd> <out.ldd> <moves.json>  moves.json: [{"node":1500284,"x":..,"y":..,"z":..}]
import { readFileSync, writeFileSync } from 'node:fs';
const CAT = (KIT_ROOT + '/tools/game-data/catalog/');
const SPAWNER = 0x3c7f88ce;
const TR = [12, 28, 44];

function records(buf) {
  const out = [];
  for (let p = 0; p + 8 <= buf.length; p++) {
    if (buf.readUInt32LE(p) !== SPAWNER) continue;
    const sz = buf.readUInt32LE(p + 4) & 0x7fffffff;
    const b = p + 8, e = b + sz;
    const rec = { p, b, e, node: null, pres: null, xform: null, spawns: [] };
    let r = b;
    while (r + 2 <= e) {
      const id = buf[r], s = buf[r + 1], d = r + 2;
      if (id === 1 && s === 4) rec.node = buf.readUInt32LE(d);
      if (id === 3 && s === 4) rec.pres = buf.readUInt32LE(d);
      if (id === 2 && s === 48) rec.xform = d;
      if (id === 7 && s === 48) rec.spawns.push(d);
      r = d + s;
    }
    if (rec.node !== null && rec.xform !== null) out.push(rec);
  }
  return out;
}
const readT = (buf, d) => TR.map((o) => buf.readFloatLE(d + o));

if (process.argv[2] === '--check') {
  const [, , , file, level] = process.argv;
  const buf = readFileSync(file);
  const lvl = readFileSync(CAT + 'lvl-spawner-placements.csv', 'utf8').trim().split('\n').slice(1)
    .map((l) => l.split(',')).filter((r) => r[0].toUpperCase() === level.toUpperCase());
  const byNode = new Map(lvl.map((r) => [Number(r[2]), r]));
  const recs = records(buf);
  let matched = 0;
  for (const rc of recs) {
    const t = readT(buf, rc.xform), L = byNode.get(rc.node);
    const d = L ? Math.hypot(t[0] - Number(L[6]), t[1] - Number(L[7]), t[2] - Number(L[8])) : NaN;
    if (d < 0.05) matched++;
  }
  console.log(`${file}: ${recs.length} spawner records, ${matched} match an LVL spawner node within 0.05 units`);
} else if (process.argv[2] === '--move') {
  const [, , , inF, outF, movesF] = process.argv;
  const buf = Buffer.from(readFileSync(inF));
  const moves = new Map(JSON.parse(readFileSync(movesF, 'utf8')).map((m) => [m.node, m]));
  let done = 0;
  for (const rc of records(buf)) {
    const m = moves.get(rc.node); if (!m) continue;
    const old = readT(buf, rc.xform);
    const dx = m.x - old[0], dy = m.y - old[1], dz = m.z - old[2];
    const shift = (d) => { TR.forEach((o, i) => buf.writeFloatLE(buf.readFloatLE(d + o) + [dx, dy, dz][i], d + o)); };
    shift(rc.xform);
    for (const sp of rc.spawns) shift(sp);
    // 28 Dec: a single spawn point far from its spawner is a leftover of the blank level (it stood in the middle of the city): it goes to the spawner
    if (rc.spawns.length === 1) { const p = readT(buf, rc.spawns[0]); if (Math.hypot(p[0] - m.x, p[1] - m.y) > 20) TR.forEach((o, i) => buf.writeFloatLE([m.x, m.y, m.z][i], rc.spawns[0] + o)); }
    done++;
    console.log(`spawner ${rc.node}: (${old.map((x) => x.toFixed(2)).join(', ')}) -> (${m.x}, ${m.y}, ${m.z}), ${rc.spawns.length} spawn points shifted`);
  }
  if (done !== moves.size) { console.error(`moved ${done} of ${moves.size}`); process.exit(2); }
  writeFileSync(outF, buf);
  console.log(`wrote ${outF}: ${done} spawner(s) moved, same size (${buf.length} bytes)`);
} else {
  console.error('usage: node ldd-spawners.mjs --check <level.ldd> <LEVEL> | --move <in.ldd> <out.ldd> <moves.json>');
  process.exit(1);
}
