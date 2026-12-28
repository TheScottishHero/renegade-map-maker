// dep-merge.mjs - a level's dependency list (.dep): the files the game preloads for the map.
// Format (stock Under): one chunk 0x04020527 holding micro pairs: micro 1 = file name (zero ended), micro 1 = extension (".w3d").
// Our editor export lists almost nothing, so building parts such as PCT_ZONE.w3d (purchase terminals) were never loaded.
// mergeDep(ours, stock, drop) -> ours + every stock entry not already present and not matching drop (map-specific files).
const TYPE = 0x04020527;
function entries(b) {
  if (b.readUInt32LE(0) !== TYPE) throw new Error('not a .dep file');
  const end = 8 + (b.readUInt32LE(4) & 0x7fffffff); const out = []; let q = 8;
  while (q + 2 <= end) { const id = b[q], len = b[q + 1]; out.push(Buffer.from(b.subarray(q, q + 2 + len))); q += 2 + len; }
  const pairs = []; for (let i = 0; i + 1 < out.length; i += 2) pairs.push([out[i], out[i + 1]]);
  return pairs;
}
const nameOf = (pair) => pair[0].toString('latin1', 2, 2 + pair[0][1]).replace(/\0.*$/, '');
export function mergeDep(ours, stock, drop = /under/i) {
  const a = entries(ours), have = new Set(a.map((p) => nameOf(p).toLowerCase()));
  const add = entries(stock).filter((p) => { const n = nameOf(p).toLowerCase(); return !have.has(n) && !drop.test(n); });
  const body = Buffer.concat([...a, ...add].flat());
  const h = Buffer.alloc(8); h.writeUInt32LE(TYPE, 0); h.writeUInt32LE(body.length, 4);
  return { data: Buffer.concat([h, body]), kept: a.length, added: add.length };
}
