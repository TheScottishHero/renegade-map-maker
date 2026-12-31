import { readMix } from './mix-lib.mjs';
import { listMeshes } from './w3d-move.mjs';
import { baseOf, fadesOf, joinLayers, OVER } from '../renegade-tools/ground-layers.mjs';

function chunks(buffer) {
  const result = [];
  for (let offset = 0; offset < buffer.length;) {
    if (offset + 8 > buffer.length) throw Error('Truncated W3D chunk header');
    const type = buffer.readUInt32LE(offset);
    const end = offset + 8 + (buffer.readUInt32LE(offset + 4) & 0x7fffffff);
    if (end > buffer.length) throw Error('Truncated W3D chunk data');
    result.push({ type, data: buffer.subarray(offset + 8, end) });
    offset = end;
  }
  return result;
}

const get = (entries, type) => entries.find(entry => entry.type === type)?.data;

export function packageGroundMaterials(file, which = /^PW_T(?:\d|UN\d+_LID)/i) {
  const entry = readMix(file).entries.find(item => /^c&c_.*\.w3d$/i.test(item.name));
  if (!entry) throw Error('Package terrain W3D is missing');
  const buffer = Buffer.from(entry.data);
  const meshes = listMeshes(buffer).filter(mesh => which.test(OVER.test(mesh.name) ? baseOf(mesh.name) : mesh.name));
  if (!meshes.length) throw Error('Package contains no generated ground meshes');
  // fades: how many of its layers have a fade of their own, before the loose layers are laid back on it. The game can draw one
  return joinLayers(meshes.map(({ name, ds, de }) => {
    const mesh = chunks(buffer.subarray(ds, de));
    const vertices = get(mesh, 2);
    const triangles = get(mesh, 0x20);
    const materials = chunks(get(mesh, 0x24) ?? buffer.subarray(ds, de));
    const textureTable = get(materials, 0x30);
    if (!textureTable) throw Error(`Missing texture table in ${name}`);
    const textures = chunks(textureTable).filter(({ type }) => type === 0x31).map(({ data }) =>
      get(chunks(data), 0x32)?.toString('latin1').split('\0', 1)[0]);
    if (!vertices?.length || vertices.length % 12 || !triangles?.length || triangles.length % 32) {
      throw Error(`Invalid exported ground geometry in ${name}`);
    }
    const verts = Array.from({ length: vertices.length / 12 }, (_, i) =>
      [0, 4, 8].map(axis => vertices.readFloatLE(i * 12 + axis)));
    const tris = Array.from({ length: triangles.length / 32 }, (_, i) =>
      [0, 4, 8].map(index => triangles.readUInt32LE(i * 32 + index)));
    const passes = materials.filter(({ type }) => type === 0x38).map(({ data }, i) => {
      const pass = chunks(data);
      const stages = pass.filter(({ type }) => type === 0x48);
      const ids = stages.length === 1 && get(chunks(stages[0].data), 0x49);
      const texture = ids?.length === 4 && textures[ids.readUInt32LE(0)];
      const colours = get(pass, 0x3b);
      if (!texture || (i > 0 && colours?.length !== verts.length * 4)) {
        throw Error(`Unsupported material pass ${i} in ${name}`);
      }
      const alpha = i === 0 && !OVER.test(name) ? undefined : Array.from({ length: verts.length }, (_, v) => colours[4 * v + 3] / 255);
      return { texture, alpha };
    });
    if (!passes.length) throw Error(`Missing material passes in ${name}`);
    const lit = materials.filter(({ type }) => type === 0x38).map(({ data }) => get(chunks(data), 0x3b))[0], light = lit?.length === verts.length * 4 ? verts.map((_, v) => [0, 1, 2].map((k) => lit[4 * v + k] / 255)) : null;
    return { name, verts, tris, passes, light, fades: fadesOf({ passes }) };
  }));
}
