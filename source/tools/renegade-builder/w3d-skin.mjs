// w3d-skin.mjs (7 Dec 2026): a re-textured copy of a mission building under its own model name, so two looks of one house can share a map.
// The name is derived from the model and the swaps, so every machine produces the same bytes.
import { createHash } from 'node:crypto';
const CONTAINERS = new Set([0x00, 0x23, 0x24, 0x25, 0x26, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48]);

export const skinAlias = (model, skin) => 'pws' + createHash('sha1').update(model.toLowerCase() + JSON.stringify(Object.entries(skin).sort())).digest('hex').slice(0, 8);

export function skinW3d(source, model, skin) {
  const alias = skinAlias(model, skin).toUpperCase(), swaps = new Map(Object.entries(skin).map(([a, b]) => [a.toLowerCase(), b])), used = new Set();
  const walk = (start, end) => {
    const parts = [];
    for (let p = start; p < end;) {
      const type = source.readUInt32LE(p), raw = source.readUInt32LE(p + 4), body = p + 8, next = body + (raw & 0x7fffffff);
      let payload;
      if (type === 0x32) {
        const name = source.toString('latin1', body, next).split('\0')[0].toLowerCase();
        if (swaps.has(name)) { used.add(name); payload = Buffer.from(swaps.get(name) + '\0', 'latin1'); } else payload = source.subarray(body, next);
      } else if ((raw >>> 31) || CONTAINERS.has(type)) payload = walk(body, next);
      else {
        payload = Buffer.from(source.subarray(body, next));
        const rename = (off, len) => {
          const old = payload.toString('latin1', off, off + len).split('\0')[0], dot = old.indexOf('.');
          if ((dot < 0 ? old : old.slice(0, dot)).toLowerCase() !== model.toLowerCase()) return;
          payload.fill(0, off, off + len); payload.write(alias + (dot < 0 ? '' : old.slice(dot)), off, len - 1, 'latin1');
        };
        if (type === 0x1f) rename(24, 16);
        else if (type === 0x101) rename(4, 16);
        else if (type === 0x701) { rename(8, 16); rename(24, 16); }
        else if (type === 0x704) rename(4, 32);
      }
      const header = Buffer.alloc(8);
      header.writeUInt32LE(type, 0); header.writeUInt32LE((payload.length | (raw & 0x80000000)) >>> 0, 4);
      parts.push(header, payload); p = next;
    }
    return Buffer.concat(parts);
  };
  const data = walk(0, source.length);
  const missing = [...swaps.keys()].filter((k) => !used.has(k));
  if (missing.length === swaps.size) throw new Error(model + ': none of these textures are on the model: ' + missing.join(', '));
  return data;
}
