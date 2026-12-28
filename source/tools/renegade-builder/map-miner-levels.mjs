import { chunks, micros } from './extra-defences.mjs';

function childrenAt(data, ids) {
  let entries = chunks(data);
  for (const id of ids) {
    const parent = entries.find((entry) => entry.t === id);
    if (!parent) return [];
    entries = chunks(data, parent.ds, parent.de);
  }
  return entries;
}

const position = (data, offset, offsets = [12, 28, 44]) => {
  const xyz = offsets.map((i) => data.readFloatLE(offset + i));
  return xyz.every(Number.isFinite) ? xyz.map((n) => +n.toFixed(3)) : null;
};

export function readDynamic(data, names) {
  const saved = 0x3c51c461;
  const game = [saved, 0x40000];
  const spawners = childrenAt(data, [...game, 0x36a82ea9]).filter((r) => r.t === 0x3c7f891d).flatMap((r) => {
    const fields = micros(data, r).filter((m) => m.chunk === 0x3c7f88ce);
    const tm = fields.find((m) => m.id === 2 && m.len === 48);
    if (!tm) return [];
    const number = (id) => {
      const field = fields.find((m) => m.id === id && m.len === 4);
      return field ? data.readUInt32LE(field.off) : null;
    };
    const presetId = number(3);
    return [{ node: number(1), presetId, preset: names.get(presetId) ?? null, at: position(data, tm.off),
      spawnPoints: fields.filter((m) => m.id === 7 && m.len === 48).map((m) => position(data, m.off)).filter(Boolean) }];
  });

  const physics = new Map();
  for (const r of childrenAt(data, [saved, 0x20050, 0x7001, 0x890100])) {
    const fields = micros(data, r);
    const ptr = fields.find((m) => m.chunk === 0x660055 && m.id === 0 && m.len === 4);
    const tm = fields.find((m) => m.chunk === 0x555040 && m.id === 2 && m.len === 48);
    if (ptr && tm) physics.set(data.readUInt32LE(ptr.off), position(data, tm.off));
  }

  const objectiveCandidates = childrenAt(data, [...game, 0x36a82ea6, 0x36a82ea5]).flatMap((r) => {
    const fields = micros(data, r);
    const id = fields.find((m) => m.chunk === 0x364ca02f && m.id === 2 && m.len === 4);
    if (!id) return [];
    const presetId = data.readUInt32LE(id.off);
    const preset = names.get(presetId) ?? null;
    const building = r.t >= 0x40133 && r.t <= 0x40141;
    if (!building && !/objective|beacon|capture|flag|control.?point|tiberium/i.test(preset ?? '')) return [];
    const zone = fields.find((m) => m.chunk === 0x3703bcbf && m.id === 1 && m.len === 60);
    const origin = building && fields.find((m) => m.chunk === 0x0c56bd31 && m.id === 1 && m.len === 12);
    const linked = fields.filter((m) => m.len === 4 && m.chunk !== 0x364ca02f)
      .map((m) => physics.get(data.readUInt32LE(m.off))).find(Boolean);
    const at = origin ? position(data, origin.off, [0, 4, 8]) : zone ? position(data, zone.off, [36, 40, 44]) : linked ?? null;
    return [{ presetId, preset, type: building ? 'building' : 'named objective candidate', at,
      positionSource: at && (origin ? 'building position' : zone ? 'zone centre' : 'linked physics transform') }];
  });
  return { spawners, objectiveCandidates };
}

// World-space lights use an instance chunk with a 48-byte row-major transform.
export function readLighting(data) {
  return childrenAt(data, [0x800]).filter((r) => r.t === 0x801).flatMap((r) => {
    const transform = chunks(data, r.ds, r.de).find((c) => c.t === 0x802 && c.de - c.ds === 48);
    const at = transform && position(data, transform.ds);
    return at ? [{ at }] : [];
  });
}
 
// Fields decoded by the corresponding builder writers. Unknown fields retain
// their chunk/micro IDs and lengths without assigning an unverified meaning.
const microFields = (data, record, leaf) => micros(data, record).filter((m) => m.chunk === leaf);
const field = (fields, id, size) => fields.find((m) => m.id === id && (size === undefined || m.len === size));
const unsigned = (data, m) => m ? data.readUInt32LE(m.off) : null;
const string = (data, m) => m ? data.toString('latin1', m.off, m.off + m.len).split('\0')[0] : null;
const matrix = (data, m) => m ? Array.from({ length: 12 }, (_, i) => data.readFloatLE(m.off + i * 4)) : null;
const signature = (fields) => fields.map(({ chunk, id, len }) => [chunk.toString(16), id, len]);
const persistId = (data, record) => {
  const id = chunks(data, record.ds, record.de).find((c) => c.t === 0x100100 && c.de - c.ds === 4);
  return id ? data.readUInt32LE(id.ds) : null;
};

export function readGameplay(data, names) {
  const game = [0x3c51c461, 0x40000];
  const objects = childrenAt(data, [...game, 0x36a82ea6, 0x36a82ea5]).map((record) => {
    const fields = micros(data, record);
    const save = fields.filter((m) => m.chunk === 0x364ca02f);
    const presetId = unsigned(data, field(save, 2, 4));
    const preset = names.get(presetId) ?? null;
    const origin = field(fields.filter((m) => m.chunk === 0x0c56bd31), 1, 12);
    const zone = field(fields.filter((m) => m.chunk === 0x3703bcbf), 1, 60);
    return { classId: record.t.toString(16), persistId: persistId(data, record), node: unsigned(data, field(save, 3, 4)),
      presetId, preset, roleCandidate: gameplayRole(preset),
      at: origin ? position(data, origin.off, [0, 4, 8]) : zone ? position(data, zone.off, [36, 40, 44]) : null,
      zoneValues: zone ? Array.from({ length: 15 }, (_, i) => data.readFloatLE(zone.off + 4 * i)) : null,
      scriptLinks: fields.filter((m) => m.chunk === 0x255f4723 && m.id === 2 && m.len === 4).map((m) => unsigned(data, m)),
      microFields: signature(fields) };
  });
  const scripts = childrenAt(data, [...game, 0x36a82eab]).filter((r) => r.t === 0x7ceeb2e).map((record) => {
    const fields = microFields(data, record, 0x7ceeb2f);
    return { name: string(data, field(fields, 1)), parameters: string(data, field(fields, 2)),
      linkId: unsigned(data, field(fields, 3, 4)), ownerPersistId: unsigned(data, field(fields, 4, 4)),
      serial: unsigned(data, field(fields, 5, 4)), microFields: signature(fields) };
  });
  const spawnerDetails = childrenAt(data, [...game, 0x36a82ea9]).filter((r) => r.t === 0x3c7f891d).map((record) => {
    const fields = microFields(data, record, 0x3c7f88ce);
    const presetId = unsigned(data, field(fields, 3, 4));
    const preset = names.get(presetId) ?? null;
    return { presetId, preset, roleCandidate: gameplayRole(preset), node: unsigned(data, field(fields, 1, 4)),
      transform: matrix(data, field(fields, 2, 48)),
      spawnTransforms: fields.filter((m) => m.id === 7 && m.len === 48).map((m) => matrix(data, m)),
      microFields: signature(fields) };
  });
  const physicsTransforms = childrenAt(data, [0x3c51c461, 0x20050, 0x7001, 0x890100]).flatMap((r) => {
    const fields = micros(data, r);
    const pointer = field(fields.filter((m) => m.chunk === 0x660055), 0, 4);
    const transform = field(fields.filter((m) => m.chunk === 0x555040), 2, 48);
    return transform ? [{ pointer: unsigned(data, pointer), transform: matrix(data, transform) }] : [];
  });
  return { objects, scripts, spawnerDetails, physicsTransforms };
}

function gameplayRole(name) {
  if (!name) return null;
  if (/obelisk|guard.tower|turret|sam.site|gun.emplacement/i.test(name)) return 'defence';
  if (/powerup|pickup|crate|armor|health|weapon|ammo|repair|refill/i.test(name)) return 'pickup';
  if (/turret|gun|defence|defense|sam|guard.tower|obelisk/i.test(name)) return 'defence';
  if (/vehicle|harvester|buggy|humvee|tank|apache|orca|recon.bike/i.test(name)) return 'vehicle';
  if (/spawn|start/i.test(name)) return 'spawn';
  if (/refinery|barracks|silo|powerplant|airstrip|factory/i.test(name)) return 'base';
  return null;
}

export function readWaypoints(data) {
  const decode = (record, leaf) => microFields(data, record, leaf);
  const paths = [], points = [];
  for (const record of childrenAt(data, [0x20000, 0x4433221, 0x1060635])) {
    if (record.t === 0x20110) {
      const f = decode(record, 0x4290219);
      paths.push({ id: unsigned(data, field(f, 1, 4)), flags: unsigned(data, field(f, 2, 4)),
        node: unsigned(data, field(f, 3, 4)), pointIds: f.filter((m) => m.id === 4 && m.len === 4).map((m) => unsigned(data, m)),
        microFields: signature(f) });
    }
    if (record.t === 0x20111) {
      const f = decode(record, 0x4290112), xyz = field(f, 3, 12);
      points.push({ id: unsigned(data, field(f, 1, 4)), flags: unsigned(data, field(f, 2, 4)),
        node: unsigned(data, field(f, 4, 4)), at: xyz ? position(data, xyz.off, [0, 4, 8]) : null,
        extra: unsigned(data, field(f, 5, 4)), microFields: signature(f) });
    }
  }
  const pointIds = new Set(points.map((p) => p.id));
  return { paths, points, missingPointIds: [...new Set(paths.flatMap((p) => p.pointIds).filter((id) => !pointIds.has(id)))] };
}

export function readLightDetails(data) {
  return childrenAt(data, [0x800]).filter((r) => r.t === 0x801).map((r) => {
    const parts = chunks(data, r.ds, r.de);
    const transform = parts.find((c) => c.t === 0x802 && c.de - c.ds === 48);
    return { transform: matrix(data, transform && { off: transform.ds }), chunks: parts.map((c) => ({
      id: c.t.toString(16), bytes: c.de - c.ds,
      ...(c.t !== 0x802 && c.de - c.ds <= 128 ? { hex: data.toString('hex', c.ds, c.de) } : {}),
    })) };
  });
}

export function readPresetDefinitions(data) {
  return childrenAt(data, [0x101, 0x101]).flatMap((record) => {
    const fields = micros(data, record);
    const identity = fields.find((m, i) => m.chunk === 0x100 && m.id === 1 && m.len === 4 &&
      fields[i + 1]?.chunk === 0x100 && fields[i + 1].id === 3 &&
      m.off + m.len + 2 === fields[i + 1].off);
    if (!identity) return [];
    const nameField = fields[fields.indexOf(identity) + 1];
    return [{ classId: record.t.toString(16), persistId: persistId(data, record),
      id: unsigned(data, identity), name: string(data, nameField),
      fields: fields.map((m) => ({ chunk: m.chunk.toString(16), id: m.id, bytes: m.len,
        hex: data.toString('hex', m.off, m.off + m.len) })) }];
  });
}
