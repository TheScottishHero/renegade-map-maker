import { KIT_ROOT } from './kit-root.mjs';
// waypaths.mjs - decode the waypaths a stock level stores in its pathfinding block, and relate them to the Refinery and Tiberium field.
// .lsd 0x20000 > 0x4433221 > 0x1060635 >
//   0x20110 (waypath): 0x100100 id, 0x100101 > 0x4290219 micros: 1 = own id, 2 = flags, 3 = node id, 4 (repeated) = waypoint ids
//   0x20111 (waypoint): 0x100100 id, 0x100101 > 0x4290112 micros: 1 = own id, 2 = flags, 3 = position (12 bytes), 4 = node id, 5 = ?
// Usage: node waypaths.mjs <map folder name, e.g. C&C_Under> [more maps]   prints every path with its points, start/end and what is nearby.
import { readFileSync, readdirSync } from 'node:fs';
const S = (KIT_ROOT + '/tools/map-system/stock/');
function kids(b, s, e) { const o = []; let p = s; while (p + 8 <= e) { const t = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4), sz = raw & 0x7fffffff; if (p + 8 + sz > e) break; o.push({ t, p, ds: p + 8, de: p + 8 + sz, c: raw >>> 31 }); p += 8 + sz; } return o; }
function micros(b, k, out = []) { if (k.c) { for (const c of kids(b, k.ds, k.de)) micros(b, c, out); return out; } let q = k.ds; while (q + 2 <= k.de) { const id = b[q], len = b[q + 1]; if (q + 2 + len > k.de) break; out.push({ chunk: k.t, id, len, off: q + 2 }); q += 2 + len; } return out; }
const chain = (b, ids) => { let k = { ds: 0, de: b.length }; for (const id of ids) { k = kids(b, k.ds, k.de).find((x) => x.t === id); if (!k) return null; } return k; };

export function readWaypaths(lsd) {
  const blk = chain(lsd, [0x20000, 0x4433221, 0x1060635]); if (!blk) return { paths: [], points: new Map() };
  const points = new Map(), paths = [];
  for (const k of kids(lsd, blk.ds, blk.de)) {
    const ms = micros(lsd, k);
    if (k.t === 0x20111) { const id = ms.find((m) => m.id === 1 && m.len === 4), p = ms.find((m) => m.id === 3 && m.len === 12), fl = ms.find((m) => m.id === 2 && m.len === 4);
      if (id && p) points.set(lsd.readUInt32LE(id.off), { pos: [0, 1, 2].map((i) => lsd.readFloatLE(p.off + i * 4)), flags: fl ? lsd.readUInt32LE(fl.off) : 0 }); }
    if (k.t === 0x20110) { const inner = ms.filter((m) => m.chunk === 0x4290219);
      paths.push({ id: lsd.readUInt32LE(inner.find((m) => m.id === 1).off), flags: lsd.readUInt32LE(inner.find((m) => m.id === 2).off), node: (inner.find((m) => m.id === 3) || {}).off ? lsd.readUInt32LE(inner.find((m) => m.id === 3).off) : null, pts: inner.filter((m) => m.id === 4 && m.len === 4).map((m) => lsd.readUInt32LE(m.off)) }); }
  }
  return { paths, points };
}
function places(map) {   // buildings and Tiberium fields of a stock map
  const out = [];
  for (const l of readFileSync((KIT_ROOT + '/tools/game-data/catalog/lvl-building-placements.csv'), 'utf8').trim().split(String.fromCharCode(10)).slice(1)) { const r = l.split(','); if (r[0] === map.toUpperCase() && !/SFX/.test(r[1])) out.push({ name: r[4].replace('mp_', ''), pos: [+r[6], +r[7], +r[8]] }); }
  const f = readdirSync(S + map).find((x) => /\.ldd$/i.test(x)); const b = readFileSync(S + map + '/' + f);
  const list = chain(b, [0x3c51c461, 0x40000, 0x36a82ea6, 0x36a82ea5]);
  for (const r of kids(b, list.ds, list.de).filter((x) => x.t === 0x40122)) { const ms = micros(b, r); const pre = ms.find((m) => m.chunk === 0x364ca02f && m.id === 2); if (!pre || b.readUInt32LE(pre.off) !== 82060004) continue; const z = ms.find((m) => m.chunk === 0x3703bcbf && m.id === 1 && m.len === 60); out.push({ name: 'TIBERIUM_FIELD', pos: [9, 10, 11].map((i) => b.readFloatLE(z.off + i * 4)), half: [12, 13, 14].map((i) => +b.readFloatLE(z.off + i * 4).toFixed(1)) }); }
  return out;
}
const near = (pl, p) => pl.map((x) => ({ x, d: Math.hypot(x.pos[0] - p[0], x.pos[1] - p[1]) })).sort((a, b) => a.d - b.d)[0];
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('waypaths.mjs')) {
  for (const map of process.argv.slice(2)) {
    const f = readdirSync(S + map).find((x) => /\.lsd$/i.test(x)); const { paths, points } = readWaypaths(readFileSync(S + map + '/' + f)); const pl = places(map);
    console.log(`\n=== ${map}: ${paths.length} waypaths, ${points.size} waypoints`);
    for (const t of pl.filter((x) => /TIBERIUM|Refinery/.test(x.name))) console.log(`  ${t.name.padEnd(16)} at ${t.pos.map((v) => v.toFixed(1)).join(', ')}${t.half ? '  half size ' + t.half.join('x') : ''}`);
    for (const w of paths) {
      const pts = w.pts.map((id) => points.get(id)).filter(Boolean); if (!pts.length) continue;
      let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(...[0, 1, 2].map((a) => pts[i].pos[a] - pts[i - 1].pos[a]));
      const a = near(pl, pts[0].pos), z = near(pl, pts[pts.length - 1].pos);
      console.log(`  path ${w.id} flags 0x${w.flags.toString(16)}: ${pts.length} points, ${len.toFixed(0)} m, from near ${a.x.name} (${a.d.toFixed(0)} m) to near ${z.x.name} (${z.d.toFixed(0)} m)`);
      console.log('     ' + pts.map((p) => '(' + p.pos.map((v) => v.toFixed(0)).join(',') + ')').join(' '));
    }
  }
}
