import { readMix, writeMix } from './mix-lib.mjs';
import { objectIds, collisions } from './id-collision-check.mjs';
import { pathToFileURL } from 'node:url';

export function fixEntries(entries) {
  const duplicates = collisions(entries);
  const unsupported = duplicates.filter(x => x.type !== 0xdc2f95);
  if (unsupported.length) throw Error(`${unsupported.length} collision(s) outside static object IDs; refusing unsafe rewrite`);
  const used = new Set(objectIds(entries).map(x => x.id));
  const result = entries.map(x => ({ ...x, data: Buffer.from(x.data) }));
  let next = 0x40000000, changed = 0;
  for (const group of duplicates) for (const row of group.rows.slice(1)) {
    const presentAnywhere = value => {
      const bytes = Buffer.alloc(4); bytes.writeUInt32LE(value);
      return entries.some(x => x.data.includes(bytes));
    };
    while (used.has(next) || presentAnywhere(next)) next++;
    result.find(x => x.name === row.file).data.writeUInt32LE(next, row.offset);
    used.add(next++); changed++;
  }
  return { entries: result, changed };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [src, dst] = process.argv.slice(2);
    if (!src || !dst || src === dst) throw Error('usage: node id-collision-fix.mjs input.mix output.mix (distinct paths)');
    const mix = readMix(src), fixed = fixEntries(mix.entries);
    writeMix(dst, fixed.entries);
    console.log(`ID collision fix: changed ${fixed.changed} duplicate static object ID(s); wrote ${dst}`);
  } catch (e) { console.error(`ID collision fix failed: ${e.message}`); process.exitCode = 1; }
}
