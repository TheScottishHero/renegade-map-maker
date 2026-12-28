// pickups-off.mjs (3 Dec 2026, the owner: too many weapon spawns). design.pickups_off: [name parts] switches those level spawners off.
// Spawner variables chunk 0x3C7F88CE: micro 1 = node id, micro 6 = Enabled (spawn.cpp SpawnerClass::Save).
const SPAWNER = 0x3c7f88ce;

export function switchOff(ldd, nodes) {
  const data = Buffer.from(ldd), want = new Set(nodes), done = new Set();
  for (let p = 0; p + 8 <= data.length; p++) {
    if (data.readUInt32LE(p) !== SPAWNER) continue;
    const end = p + 8 + (data.readUInt32LE(p + 4) & 0x7fffffff);
    if (end > data.length) continue;
    let node = null, enabled = null;
    for (let q = p + 8; q + 2 <= end; q += 2 + data[q + 1]) {
      if (data[q] === 1 && data[q + 1] === 4) node = data.readUInt32LE(q + 2);
      if (data[q] === 6 && data[q + 1] === 1) enabled = q + 2;
    }
    if (want.has(node) && enabled !== null) { data[enabled] = 0; done.add(node); }
  }
  const missed = [...want].filter((n) => !done.has(n));
  if (missed.length) throw new Error('spawners not found: ' + missed.join(', '));
  return { data, off: done.size };
}
