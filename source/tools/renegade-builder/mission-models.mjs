import { panelTexture, PANEL_TEXTURE } from './panel-texture.mjs';
import { trimChunk, lineTexture, LINE_TEXTURE } from './trim-lines.mjs';
import { basePiece, pieceFor } from './base-pieces.mjs';
import { bounds, moveMeshes, dropAbove, dropBelow, renameMesh } from './w3d-stack.mjs';
// Portable, world-authored mission mesh groups. Keep W3D and baked lighting bytes intact.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { crcStringi } from './mix-lib.mjs';
import { listMeshes, setMeshAttributes } from './w3d-move.mjs';
import { skinW3d, skinAlias } from './w3d-skin.mjs';
import { ladderRecords } from './ldd-ladders.mjs';
import { floorFaces, triangles } from './ground-cut.mjs';
import { UNDER_HOLES } from './underground.mjs';
import { levelsHoles } from './bunker-floors.mjs';
import { VAULT_HOLES } from './vault-pieces.mjs';

const LEGACY_CONTAINERS = new Set([0x00, 0x23, 0x24, 0x25, 0x26,
  0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48]);
const STATIC_TOP_LEVEL = new Set([0x00, 0x100, 0x700]);

function textureNames(data, label) {
  const names = new Set();
  function walk(start, end, depth) {
    if (depth > 64) throw new Error(label + ': excessive chunk nesting');
    for (let p = start; p < end;) {
      if (p + 8 > end) throw new Error(label + ': truncated chunk header at ' + p);
      const type = data.readUInt32LE(p), raw = data.readUInt32LE(p + 4);
      const body = p + 8, next = body + (raw & 0x7fffffff);
      if (next > end) throw new Error(label + ': truncated chunk body at ' + p);
      if (!depth && !STATIC_TOP_LEVEL.has(type)) {
        throw new Error(label + ': unsupported top-level W3D chunk 0x' + type.toString(16) + ' at ' + p);
      }
      if (type === 0x32) {
        const name = data.toString('latin1', body, next).split('\0', 1)[0].toLowerCase();
        if (name && !/^[a-z0-9_# .+-]+(?:\+\\[0-9]+)?\.(tga|dds)$/.test(name)) {
          throw new Error(label + ': unsupported texture name ' + name + ' at ' + body);
        }
        if (name) names.add(name);
      } else if ((raw >>> 31) || LEGACY_CONTAINERS.has(type)) {
        walk(body, next, depth + 1);
      }
      p = next;
    }
  }
  walk(0, data.length, 0);
  return names;
}

// 7 Dec (the owner: houses had no outside walls): a mission building model is only the INSIDE. Its outside is a set of meshes in the
// mission's level file, at the same coordinates. They are copied into the building's own file so both move together.
export const SHELLS = { 'l01-f_house': /^AR2-E_FRM/i, barn001: /^AR2-E_BARN/i, cabin001: /^AR4-CABIN/i, 'l01-church02': /^CH-E_/i };
const SHELL_FILE = 'lvl_01_ext011.w3d';
export const TWO_SIDED = new Set(['q_hut002', 'canyon-gdibunk', 'canyon-nodbunk', 'town-timber', 'town-round', 'town-tall', 'town-pair', 'town-gable']);   // no outside meshes exist for this one: draw its walls from both sides

// 7 Dec (the owner: "sink it so the entrance is flush"): how far a building's entrance floor stands above its lowest floor
// gdi-tower (8 Dec): sunk so its concrete floor is level with the ground and the rim wearing wall panels is under it
export const SINK = { 'gdi-tower': 0.26, cabin001: 0.4, 'field-bunker': 1, 'mesa-bunker': 1, 'canyon-gdibunk': 0.8 };

// copy mesh chunks out of a level file and give them the preset's own container name
export function liftMeshes(donor, picked, stem) {
  return Buffer.concat(picked.map((m) => {
    const c = Buffer.from(donor.subarray(m.ds - 8, m.de));
    for (let p = 8; p + 8 <= c.length; p += 8 + (c.readUInt32LE(p + 4) & 0x7fffffff)) {
      if (c.readUInt32LE(p) === 0x1f) { c.fill(0, p + 32, p + 48); c.write(stem.toUpperCase(), p + 32, 15, 'latin1'); }
    }
    return c;
  }));
}

// A composed building. cutAbove: drop the first part's faces above that height. A later part may come from another mission (from), and
// `on: height` stands it on the first part, centred, turned `turn` quarter turns. Heights are measured from the first part's bottom.
function compose(cut, from, stem, key, sourceOf) {
  let base;
  return Buffer.concat([cut, ...(cut.extra ?? [])].map((part) => {
    const donor = readFileSync(sourceOf(part.from ?? from).get(part.file)), wanted = new Set(part.meshes), picked = listMeshes(donor).filter((q) => wanted.has(q.name));
    if (picked.length < wanted.size) throw new Error(key + ': meshes missing from ' + part.file);
    let data = liftMeshes(donor, picked, stem);
    if (!base) {
      base = bounds(data);
      return cut.cutAbove === undefined ? data : dropAbove(data, base.lo[2] + cut.cutAbove);
    }
    // keepAbove + lift: only the faces above that height, raised by lift (a roof taken off one tower and set higher)
    if (part.as) data = renameMesh(data, part.as);
    if (part.keepAbove !== undefined) data = dropBelow(data, base.lo[2] + part.keepAbove);
    if (part.lift !== undefined) return moveMeshes(data, [0, 0, 0], [0, 0, part.lift]);
    if (part.on === undefined) return data;
    const own = bounds(data), mid = (b) => [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2];
    return moveMeshes(data, [...mid(own), own.lo[2]], [...mid(base), base.lo[2] + part.on], part.turn ?? 0);
  }));
}

// presets cut out of mission level files by mission-lift.mjs: "M05:name" -> { file, meshes }
let catalogue;
export function lifted() {
  // composed.json is written by hand: buildings whose outside and inside live in different mission files
  if (!catalogue) catalogue = Object.assign({}, ...['lifted.json', 'composed.json'].map((n) => new URL('preset-library/' + n, import.meta.url)).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, 'utf8'))));
  return catalogue;
}

export function withShell(inside, model, donor) {
  const want = SHELLS[model.toLowerCase()];
  if (!want) return { data: inside, shell: new Set() };
  const picked = listMeshes(donor).filter((m) => want.test(m.name));
  if (!picked.length) throw new Error(model + ': outside shell meshes not found');
  return { data: Buffer.concat([inside, liftMeshes(donor, picked, model)]), shell: new Set(picked.map((m) => m.name.toUpperCase())) };
}

export function loadMissionModels(spec = [], gameData) {
  if (!Array.isArray(spec)) throw new Error('extra_models must be an array');
  const sources = new Map(), models = new Map(), files = new Map();
  const archive = ['always', 'Always2', 'always3'].map((d) => join(gameData, 'Archive', d));
  function add(name, data) {
    const key = name.toLowerCase(), previous = files.get(key);
    if (previous && !previous.data.equals(data)) throw new Error('extra_models filename conflict: ' + name);
    if (!previous) files.set(key, { name, data });
  }
  const placements = spec.map((m, i) => {
    const label = 'extra_models[' + i + ']';
    if (!m || typeof m.from !== 'string' || !/^(M\d{2}|M00_TUTORIAL|C&C_[A-Z_]+)$/i.test(m.from)
        || typeof m.model !== 'string' || !/^[a-z0-9_-]+$/i.test(m.model)
        || !Array.isArray(m.at) || m.at.length !== 2 || !m.at.every(Number.isFinite)
        || (m.yaw !== undefined && (!Number.isFinite(m.yaw) || m.yaw < 0 || m.yaw >= 4))
        || (m.z !== undefined && !Number.isFinite(m.z))
        || (m.anchor !== undefined && (!Array.isArray(m.anchor) || m.anchor.length !== 3
          || !m.anchor.every(Number.isFinite)))) {
      throw new Error(label + ': invalid from, model, at, yaw, z or anchor');
    }
    const from = m.from.toUpperCase(), original = m.model.toLowerCase(), stem = m.skin ? skinAlias(original, m.skin) : original, key = from + ':' + stem;
    const sourceOf = (mission) => {
      if (!sources.has(mission)) {
        const dir = join(gameData, 'mixes', mission + '__Data');
        sources.set(mission, new Map(readdirSync(dir).map((f) => [f.toLowerCase(), join(dir, f)])));
      }
      return sources.get(mission);
    };
    const source = sourceOf(from);
    if (!models.has(key)) {
      const file = source.get(original + '.w3d');
      const cut = file ? null : pieceFor(original) ? { made: original } : lifted()[from + ':' + original];
      if (!file && !cut) throw new Error(key + ': mission W3D missing');
      let built;
      if (cut) {
        const data = cut.made ? basePiece(cut.made, stem) : compose(cut, from, stem, key, sourceOf);
        // lines: true draws dark strips along the corners and openings (they do not count for where the building stands)
        built = cut.lines ? { data: Buffer.concat([data, trimChunk(data, stem)]), shell: new Set(['TRIMLINES']) } : { data, shell: new Set() };
      } else built = withShell(readFileSync(file), original, SHELLS[original] ? readFileSync(source.get(SHELL_FILE)) : null);
      const data = m.skin ? skinW3d(built.data, original, m.skin) : built.data, refs = textureNames(data, key);
      const meshes = listMeshes(data);
      const meshNames = new Set(meshes.map((mesh) => (mesh.container + '.' + mesh.name).toUpperCase()));
      if (!meshes.length || meshNames.size !== meshes.length || meshes.some((mesh) =>
        mesh.container.toLowerCase() !== stem || !mesh.name
        || mesh.min.some((v, axis) => !Number.isFinite(v) || !Number.isFinite(mesh.max[axis]) || v > mesh.max[axis]))) {
        throw new Error(key + ': expected distinct named meshes in the model container');
      }

      // Resolve the same way as terrain packaging, with the donor mission taking precedence.
      add(stem + '.w3d', data);
      const wlt = source.get(original + '.wlt');
      if (wlt) add(stem + '.wlt', readFileSync(wlt));
      for (const ref of refs) {
        if (ref.toLowerCase() === LINE_TEXTURE) { add('pws_line.dds', lineTexture()); continue; }
        if (ref.toLowerCase() === PANEL_TEXTURE) { add('pws_conc.dds', panelTexture()); continue; }
        const base = ref.replace(/\.(tga|dds)$/, '');
        const names = [base + '.dds', base + '.tga'];
        const extracted = (n) => n.replaceAll('\\', '_');
        // textures may sit in the mission a borrowed part came from
        const where = [source, ...(cut?.extra ?? []).filter((q) => q.from).map((q) => sourceOf(q.from))];
        const lender = where.find((w) => names.some((n) => w.has(extracted(n)))) ?? source;
        const local = names.find((n) => lender.has(extracted(n)));
        // a skin may use a texture only one mission ships (7 Dec: the braced M03 bunker panels on the M06 tower)
        const swapped = !local && m.skin && Object.values(m.skin).some((v) => v.toLowerCase() === ref.toLowerCase());
        // 7 Dec: any texture the donor mission and the archive both lack is borrowed from whichever map ships it
        const nowhere = !local && !archive.some((dir) => names.some((n) => existsSync(join(dir, extracted(n)))));
        const lent = swapped || nowhere ? readdirSync(join(gameData, 'mixes')).flatMap((d) => names.map((n) => [n, join(gameData, 'mixes', d, extracted(n))])).find(([, f]) => existsSync(f)) : null;
        if (local) add(local, readFileSync(lender.get(extracted(local))));
        else if (lent) add(lent[0], readFileSync(lent[1]));
        else if (!archive.some((dir) => names.some((n) => existsSync(join(dir, extracted(n)))))) {
          throw new Error(key + ': missing texture ' + ref);
        }
      }
      if (TWO_SIDED.has(original)) for (const mesh of meshes) { const old = setMeshAttributes(data, mesh.ds, mesh.de, 0x2000); setMeshAttributes(data, mesh.ds, mesh.de, old | 0x2000); }
      const inside = meshes.filter((mesh) => !built.shell.has(mesh.name.toUpperCase()));   // the anchor stays where it was
      const min = [0, 1, 2].map((a) => Math.min(...inside.map((mesh) => mesh.min[a])));
      const max = [0, 1, 2].map((a) => Math.max(...inside.map((mesh) => mesh.max[a])));
      // 7 Dec (the owner: cannot climb the ladders): the mission's invisible climb objects standing inside this building
      const faces = triangles(data);
      const ladders = (/^M\d/.test(from) && !pieceFor(original) ? ladderRecords(from) : []).filter((r) => [0, 1, 2].every((a) => r.transform[3 + a * 4] > min[a] - 1 && r.transform[3 + a * 4] < max[a] + 1)
        // a ring of walls has a big box with other buildings inside it: the climb object must also stand beside this model's own faces
        && faces.some((t) => [0, 1].every((a) => r.transform[3 + a * 4] > Math.min(t.v[0][a], t.v[1][a], t.v[2][a]) - 1.5 && r.transform[3 + a * 4] < Math.max(t.v[0][a], t.v[1][a], t.v[2][a]) + 1.5)));
      if (!ladders.length && cut?.ladders) ladders.push(...cut.ladders);
      models.set(key, { stem, meshes, ladders, made: !!cut?.made, sink: SINK[original] ?? 0, anchor: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, min[2]] });
    }
    return { ...m, ...models.get(key), anchor: m.anchor ?? models.get(key).anchor, key };
  });
  // solid: true (7 Dec): mission houses ship with no collision flags, so players walk through them. Add physical + projectile + camera
  // bits (0xb0, as our terrain uses) to the packed copy, keeping the mesh's other flags.
  // 29 Dec: a piece we drew says itself what is solid (base-pieces.mjs). Made solid once more, the light of a gate and the water of a pool were walls, and no tank came up through its ring
  for (const p of placements.filter((q) => q.solid && !q.made)) {
    const file = files.get(p.stem + '.w3d'), data = Buffer.from(file.data);
    for (const mesh of p.meshes.filter((q) => q.name !== 'TRIMLINES')) { const old = setMeshAttributes(data, mesh.ds, mesh.de, 0xb0); setMeshAttributes(data, mesh.ds, mesh.de, old | 0xb0); }
    file.data = data;
  }
  for (const p of placements) p.floors = [...floorFaces(files.get(p.stem + '.w3d').data, p.anchor[2], p.sink, p.real ? -(p.z ?? 0) - 0.01 : -0.45), ...(UNDER_HOLES[p.model.toLowerCase()] ?? VAULT_HOLES[p.model.toLowerCase()] ?? levelsHoles(p.model.toLowerCase()))];
  return { placements, files: [...files.values()] };
}

// ground level beside a building (the ground under it may be cut away): middle value of samples just outside its walls
function seat(ground, { meshes, anchor, at, yaw = 0 }) {
  const r = Math.max(...meshes.flatMap((q) => [0, 1].flatMap((a) => [Math.abs(q.min[a] - anchor[a]), Math.abs(q.max[a] - anchor[a])]))) + 1;
  const hs = [-1, 0, 1].flatMap((i) => [-1, 0, 1].filter((j) => i || j).map((j) => ground.height(at[0] + i * r, at[1] + j * r, 'top'))).filter(Number.isFinite).sort((a, b) => a - b);
  return hs.length ? hs[Math.floor(hs.length / 2)] : ground.height(...at, 'top');
}

// yaw is in quarter turns; part of one is any angle (0.5 = 45 degrees) (8 Dec, the owner: things need not be square)
const heading = (yaw) => (Number.isInteger(yaw) ? [[1, 0, -1, 0][yaw], [0, 1, 0, -1][yaw]] : [Math.cos(yaw * Math.PI / 2), Math.sin(yaw * Math.PI / 2)]);

// world (x, y) floor triangles of every placement: the ground is removed under them
export function missionGroundCuts(placements) {
  return placements.flatMap(({ floors = [], anchor, at, yaw = 0 }) => {
    const [c, s] = heading(yaw);
    return floors.map((t) => t.map(([x, y]) => [at[0] + c * (x - anchor[0]) - s * (y - anchor[1]), at[1] + s * (x - anchor[0]) + c * (y - anchor[1])]));
  });
}

export function missionObjects(placements, ground) {
  return placements.flatMap((p) => {
    const { key, meshes, anchor, at, yaw = 0, sink = 0, z = seat(ground, p) - sink } = p;
    if (!Number.isFinite(z)) throw new Error(key + ': placement needs terrain at at or an explicit z');
    const [c, s] = heading(yaw);
    const tx = at[0] - c * anchor[0] + s * anchor[1];
    const ty = at[1] - s * anchor[0] - c * anchor[1];
    const tz = z - anchor[2];
    const transform = [c, -s, 0, tx, s, c, 0, ty, 0, 0, 1, tz];
    return meshes.map(({ container, name, min, max }) => {
      const corners = [[min[0], min[1]], [max[0], min[1]], [min[0], max[1]], [max[0], max[1]]];
      const x = corners.map(([a, b]) => c * a - s * b + tx);
      const y = corners.map(([a, b]) => s * a + c * b + ty);
      return { name: container + '.' + name, transform, box: {
        min: [Math.min(...x), Math.min(...y), min[2] + tz],
        max: [Math.max(...x), Math.max(...y), max[2] + tz],
      } };
    });
  });
}

// the climb objects moved with their building: same turn and shift as missionObjects() gives its meshes
export function missionLadders(placements, ground) {
  return placements.flatMap((p) => {
    const { ladders = [], anchor, at, yaw = 0, sink = 0, z = seat(ground, p) - sink } = p;
    const [c, s] = heading(yaw);
    const t = [at[0] - c * anchor[0] + s * anchor[1], at[1] - s * anchor[0] - c * anchor[1], z - anchor[2]];
    return ladders.map(({ preset, transform: m }) => ({ preset, transform: [
      c * m[0] - s * m[4], c * m[1] - s * m[5], c * m[2] - s * m[6], c * m[3] - s * m[7] + t[0],
      s * m[0] + c * m[4], s * m[1] + c * m[5], s * m[2] + c * m[6], s * m[3] + c * m[7] + t[1],
      m[8], m[9], m[10], m[11] + t[2]] }));
  });
}

export function appendMissionFiles(out, files) {
  const byCrc = new Map(out.map((e) => [e.crc ?? crcStringi(e.name), e]));
  for (const file of files) {
    const crc = crcStringi(file.name), existing = byCrc.get(crc);
    if (existing) {
      if (existing.name.toLowerCase() !== file.name.toLowerCase() || !existing.data.equals(file.data)) {
        throw new Error('extra_models MIX conflict: ' + file.name + ' vs ' + existing.name);
      }
    } else {
      out.push(file);
      byCrc.set(crc, file);
    }
  }
}
