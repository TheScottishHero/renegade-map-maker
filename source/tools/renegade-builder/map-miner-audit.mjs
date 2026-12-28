import { readFile, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { crcStringi } from './mix-lib.mjs';
import { meshes } from './house-view.mjs';
import { chunks } from './extra-defences.mjs';

export const maxMixBytes = 128 * 1024 * 1024;

export async function checkSize(path) {
  const file = await stat(path);
  if (!file.isFile()) throw Error('Source is not a regular file');
  if (file.size > maxMixBytes) throw Error('MIX exceeds 128 MiB mining input limit');
}

// Validate offsets before slicing. A short subarray would silently hide damage.
export async function readAuditMix(path) {
  await checkSize(path);
  const bytes = await readFile(path);
  if (bytes.length < 16 || bytes.toString('ascii', 0, 4) !== 'MIX1') throw Error('Invalid or truncated MIX1 header');
  const directory = bytes.readUInt32LE(4), names = bytes.readUInt32LE(8);
  if (directory < 16 || directory + 4 > names || names + 4 > bytes.length) throw Error('MIX table offset outside archive');
  const count = bytes.readUInt32LE(directory);
  if (count > (names - directory - 4) / 12 || count > 100000) throw Error('Invalid MIX directory count');
  const byCrc = new Map();
  const nameCount = bytes.readUInt32LE(names);
  if (nameCount > bytes.length - names - 4 || nameCount > 100000) throw Error('Invalid MIX name count');
  let cursor = names + 4;
  for (let i = 0; i < nameCount; i++) {
    const length = bytes[cursor++];
    if (!length || cursor + length > bytes.length) throw Error('Truncated MIX name table');
    const name = bytes.toString('latin1', cursor, cursor + length).replace(/\0+$/, '');
    const crc = crcStringi(name);
    if (!byCrc.has(crc)) byCrc.set(crc, new Set());
    byCrc.get(crc).add(name);
    cursor += length;
  }
  const entries = [];
  let unnamed = 0;
  for (let i = 0; i < count; i++) {
    const row = directory + 4 + i * 12;
    const crc = bytes.readUInt32LE(row), offset = bytes.readUInt32LE(row + 4), size = bytes.readUInt32LE(row + 8);
    if (offset < 16 || offset + size > directory) throw Error('MIX member outside data region at index ' + i);
    const aliases = [...(byCrc.get(crc) ?? [])];
    if (aliases.length !== 1) unnamed++;
    entries.push({ name: aliases.length === 1 ? aliases[0] : 'unnamed_' + crc.toString(16), crc, offset, aliases, data: bytes.subarray(offset, offset + size) });
  }
  return { entries, unnamed };
}

export function chunkSchema(data) {
  const groups = new Map();
  function visit(start, end, parent, depth) {
    if (depth > 32) throw Error('Chunk nesting exceeds 32 levels');
    for (const item of chunks(data, start, end)) {
      const path = [...parent, item.t.toString(16)];
      const key = path.join('/');
      if (!groups.has(key)) groups.set(key, { path, count: 0, payloadBytes: 0, containers: 0 });
      const row = groups.get(key);
      row.count++;
      row.payloadBytes += item.de - item.ds;
      row.containers += item.c;
      if (item.c) visit(item.ds, item.de, path, depth + 1);
    }
  }
  visit(0, data.length, [], 0);
  return [...groups.values()];
}

const kind = (entry) => {
  const extension = extname(entry.name).toLowerCase().slice(1);
  if (extension) return extension;
  if (entry.data.length >= 8 && entry.data.readUInt32LE(0) === 0x800) return 'wlt-signature';
  return 'unknown';
};

function summarizeMesh(m) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let finiteVertices = 0;
  for (const v of m.v) {
    if (!v.every(Number.isFinite)) continue;
    finiteVertices++;
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], v[i]);
      max[i] = Math.max(max[i], v[i]);
    }
  }
  return {
    name: m.name ?? null, flags: m.attr ?? null, vertices: m.v.length, finiteVertices, triangles: m.t.length,
    invalidTriangles: m.t.filter((tri) => tri.some((i) => i >= m.v.length)).length,
    bounds: finiteVertices ? { min, max, size: max.map((v, i) => v - min[i]) } : null,
    textures: [...new Set(m.names)], uvCount: m.uv?.length ?? 0, textureIdCount: m.texIds?.length ?? 0,
    waterNameCandidate: /water|river|lake|ocean|canal/i.test([m.name, ...m.names].join(' ')),
  };
}

export function archiveAudit(entries) {
  return entries.map((e) => {
    const type = kind(e), data = e.data;
    const row = { name: e.name, type, crc: e.crc, offset: e.offset, aliases: e.aliases, bytes: data.length };
    try {
      if (['w3d', 'ldd', 'lsd', 'wlt', 'wlt-signature', 'ddb', 'cdb'].includes(type)) {
        try { row.chunks = chunkSchema(data); }
        catch (error) { row.chunkError = error.message; }
      }
      if (type === 'w3d') row.meshes = meshes(data).map(summarizeMesh);
      if (type === 'dds' && data.length >= 128 && data.toString('ascii', 0, 4) === 'DDS ') {
        row.image = { width: data.readUInt32LE(16), height: data.readUInt32LE(12), mipCount: data.readUInt32LE(28),
          fourCC: data.toString('latin1', 84, 88).replace(/\0+$/, ''), bitsPerPixel: data.readUInt32LE(88) };
      }
      if (type === 'tga' && data.length >= 18) {
        row.image = { width: data.readUInt16LE(12), height: data.readUInt16LE(14), bitsPerPixel: data[16], imageType: data[2] };
      }
    } catch (error) {
      row.decodeError = error.message;
    }
    return row;
  });
}
