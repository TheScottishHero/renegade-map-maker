// Match live template pickup spawners to distinct design positions.
export function pickupAssignments(positions, pickupNames, pickupsOff = []) {
  const live = pickupNames.filter((name) => !pickupsOff.some((off) => name.includes(off)));
  if (positions.length < live.length) {
    throw new Error(`pickup stacking: ${positions.length} positions for ${live.length} live pickups`);
  }
  return live.map((name, index) => ({ name, position: positions[index] }));
}

// Read the pickup spawner transforms back from the LDD that the builder wrote.
export function placedPickupsFromLevel(buffer, pickupNodeIds) {
  const pickupIds = new Set(pickupNodeIds);
  const placed = [];
  const marker = 0x3c7f88ce;
  for (let p = 0; p + 8 <= buffer.length; p++) {
    if (buffer.readUInt32LE(p) !== marker) continue;
    const end = p + 8 + (buffer.readUInt32LE(p + 4) & 0x7fffffff);
    if (end > buffer.length) continue;
    let node = null, transform = null;
    for (let q = p + 8; q + 2 <= end;) {
      const id = buffer[q], size = buffer[q + 1], data = q + 2;
      if (data + size > end) break;
      if (id === 1 && size === 4) node = buffer.readUInt32LE(data);
      if (id === 2 && size === 48) transform = data;
      q = data + size;
    }
    if (pickupIds.has(node) && transform !== null) {
      placed.push([buffer.readFloatLE(transform + 12), buffer.readFloatLE(transform + 28)]);
    }
  }
  return placed;
}
