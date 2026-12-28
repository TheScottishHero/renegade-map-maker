import { readMix } from './mix-lib.mjs';
import { pathToFileURL } from 'node:url';

// Saved object IDs are micro 0 in these leaves. Micros 1/2 of 0x660055
// repeat the same physics ID within one object; they are not new objects.
const TYPES = new Set([0x660055, 0x555040, 0xdc2f95, 0x364ca02f]);
export function objectIds(entries) {
  const found = [];
  for (const entry of entries) {
    if (!/\.(ldd|lsd|w3d)$/i.test(entry.name)) continue;
    const b = entry.data;
    function walk(start, end) {
      for (let p = start; p + 8 <= end;) {
        const type = b.readUInt32LE(p), raw = b.readUInt32LE(p + 4);
        const size = raw & 0x7fffffff, next = p + 8 + size;
        if (next > end || next <= p) break;
        if (raw >>> 31) walk(p + 8, next);
        else if (type === 0x100100 && size === 4) found.push({ file: entry.name, type, id: b.readUInt32LE(p + 8), offset: p + 8 });
        else if (TYPES.has(type)) {
          for (let q = p + 8; q + 2 <= next;) {
            const id = b[q], len = b[q + 1], valueAt = q + 2;
            if (valueAt + len > next) break;
            if (len === 4 && (id === 0 && type !== 0x364ca02f || id === 3 && type === 0x364ca02f)) found.push({ file: entry.name, type, id: b.readUInt32LE(valueAt), offset: valueAt });
            q = valueAt + len;
          }
        }
        p = next;
      }
    }
    walk(0, b.length);
  }
  return found;
}
export function collisions(entries) {
  const byId = new Map();
  for (const row of objectIds(entries)) {
    const key = `${row.type}:${row.id}`;
    if (!byId.has(key)) byId.set(key, []);
    byId.get(key).push(row);
  }
  return [...byId].filter(([, rows]) => rows.length > 1).map(([, rows]) => ({ id: rows[0].id, type: rows[0].type, rows }));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const file = process.argv[2]; if (!file) throw Error('usage: node id-collision-check.mjs file.mix');
    const mix = readMix(file), rows = collisions(mix.entries);
    for (const c of rows) console.log(`collision ${c.id} (0x${c.id.toString(16)}): ${c.rows.map(r => `${r.file}:${r.offset}:0x${r.type.toString(16)}`).join(', ')}`);
    console.log(`ID collision check: ${rows.length} collision(s)`);
    if (rows.length) process.exitCode = 1;
  } catch (e) { console.error(`ID collision check failed: ${e.message}`); process.exitCode = 2; }
}
