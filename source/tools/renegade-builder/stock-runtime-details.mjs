// Decode stock runtime metadata without changing the level.
export function readStockDynamics(data) {
  const scripts = [], zones = [], owners = new Map();
  if (!data) return { scripts, zones };
  function children(start, end) {
    const records = [];
    for (let p = start; p + 8 <= end;) {
      const type = data.readUInt32LE(p), raw = data.readUInt32LE(p + 4);
      const body = p + 8, next = body + (raw & 0x7fffffff);
      if (next > end) break;
      records.push({ type, body, next, container: Boolean(raw >>> 31) });
      p = next;
    }
    return records;
  }
  function micros(record) {
    const fields = new Map();
    if (!record) return fields;
    for (let p = record.body; p + 2 <= record.next;) {
      const id = data[p], size = data[p + 1], body = p + 2;
      if (body + size > record.next) break;
      if (!fields.has(id)) fields.set(id, []);
      fields.get(id).push(data.subarray(body, body + size));
      p = body + size;
    }
    return fields;
  }
  function descendants(record, type) {
    if (!record) return [];
    if (record.type === type) return [record];
    return record.container ? children(record.body, record.next).flatMap(r => descendants(r, type)) : [];
  }
  const find = (r, type) => r && children(r.body, r.next).find(child => child.type === type);
  const uint = value => value?.length === 4 ? value.readUInt32LE() : null;
  const string = value => value?.toString('latin1').split('\0')[0] ?? '';
  const root = find({ body: 0, next: data.length }, 0x3c51c461);
  const level = find(root, 0x40000);
  const objects = find(find(level, 0x36a82ea6), 0x36a82ea5);
  for (const record of objects ? children(objects.body, objects.next) : []) {
    const persist = find(record, 0x100100);
    const owner = persist && persist.next - persist.body === 4 ? data.readUInt32LE(persist.body) : null;
    const fields = micros(descendants(record, 0x364ca02f)[0]);
    const node = uint(fields.get(3)?.[0]), preset = uint(fields.get(2)?.[0]);
    const links = descendants(record, 0x255f4723).flatMap(r => micros(r).get(2) ?? []).map(uint);
    if (owner !== null) owners.set(owner, { node, preset, classId: record.type, links });
    if (record.type !== 0x40122) continue;
    const transform = micros(descendants(record, 0x3703bcbf)[0]).get(1)?.[0];
    if (transform?.length !== 60) continue;
    const values = Array.from({ length: 15 }, (_, i) => transform.readFloatLE(i * 4));
    if (!values.every(Number.isFinite)) continue;
    zones.push({ owner, node, preset, rotation: values.slice(0, 9), point: values.slice(9, 12), halfSize: values.slice(12) });
  }
  const scriptList = find(level, 0x36a82eab);
  const scriptRecords = scriptList ? children(scriptList.body, scriptList.next) : [];
  for (const record of scriptRecords.flatMap(r => descendants(r, 0x7ceeb2f))) {
    const fields = micros(record), get = id => fields.get(id)?.[0];
    const name = string(get(1)), ownerPersistId = uint(get(4)), linkId = uint(get(3));
    if (!name) continue;
    const owner = owners.get(ownerPersistId);
    scripts.push({ name, parameters: string(get(2)), ownerPersistId, linkId,
      ownerNode: owner?.node ?? null, ownerPreset: owner?.preset ?? null,
      linkVerified: Boolean(owner && linkId !== null && owner.links.includes(linkId)) });
  }
  return { scripts, zones };
}
