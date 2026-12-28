import { KIT_ROOT } from './kit-root.mjs';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { archiveAudit, checkSize, readAuditMix } from './map-miner-audit.mjs';
import { soundObjects } from './lsd-sounds.mjs';
import { kindOf, measure } from './map-breakdown.mjs';
import { meshes, renderSheet } from './house-view.mjs';
import { stretch, LIMITS } from './texture-joins.mjs';
import { holes } from './hole-check.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { familyOf } from './mix-placement.mjs';
import { checkMixHeader, hashFile, json, localOut, projectRoot, save, suspicious } from './map-inventory.mjs';
import { readDynamic, readGameplay, readLighting, readLightDetails, readPresetDefinitions, readWaypoints } from './map-miner-levels.mjs';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
const round = (n) => +n.toFixed(2);
const stem = (s) => s.toLowerCase().replace(/\.(?:dds|tga)$/i, '');
const axes = [0, 1, 2];
const sub = (a, b) => axes.map((i) => a[i] - b[i]);
const xyGap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const valid = (p) => p?.every((v) => Number.isFinite(v) && Math.abs(v) < 10000);
const add = (map, key, value) => map.set(key, (map.get(key) ?? 0) + value);
const bins = (map) => Object.fromEntries([...map].map(([k, v]) => [k, round(v)]));

function bounds(points) {
  const min = axes.map((i) => points.reduce((v, p) => Math.min(v, p[i]), Infinity));
  const max = axes.map((i) => points.reduce((v, p) => Math.max(v, p[i]), -Infinity));
  return { min: min.map(round), max: max.map(round), size: sub(max, min).map(round), centre: min.map((v, i) => round((v + max[i]) / 2)) };
}

function role(name, texture, angle) {
  const label = name + ' ' + texture;
  if (/water|river|lake|ocean|canal/i.test(label)) return 'water';
  if (/tunnel|cave|sewer|culvert|portal/i.test(label)) return 'tunnel';
  if (/roof|ceiling/i.test(label)) return 'roof';
  if (/road|street|asphalt|runway/i.test(label) && angle < 45) return 'road';
  if (/cliff|rock|mountain/i.test(label) && angle >= 40) return 'cliff';
  if (/wall|facade|window|bldg|build|house/i.test(label)) return angle >= 45 ? 'wall' : 'structure-horizontal';
  return angle < 45 ? 'ground-candidate' : 'steep-unclassified';
}

export function geometry(drawn) {
  const textures = new Map(), slopes = new Map(), surfaces = [], parts = [];
  const stretchByKind = new Map();
  let texturedArea = 0, uvArea = 0, stretched = 0;
  for (const mesh of drawn) {
    const points = mesh.v.filter(valid);
    if (!points.length) continue;
    const name = mesh.name ?? '';
    const kind = kindOf(name);
    if (!stretchByKind.has(kind)) stretchByKind.set(kind, { uvSampleM2: 0, areaM2: 0 });
    const sample = stretchByKind.get(kind);
    const part = { name, ...bounds(points), textures: [...new Set(mesh.names.map(stem))] };
    parts.push(part);
    for (const [i, indices] of mesh.t.entries()) {
      const p = indices.map((id) => mesh.v[id]);
      if (!p.every(valid)) continue;
      const [a, b, c] = sub(p[1], p[0]), [d, e, f] = sub(p[2], p[0]);
      const vertical = a * e - b * d, horizontal = Math.hypot(b * f - c * e, c * d - a * f);
      const area = Math.hypot(vertical, horizontal) / 2;
      if (area < 0.00001) continue;
      const angle = Math.atan2(horizontal, Math.abs(vertical)) * 180 / Math.PI;
      const id = mesh.texIds?.[i] ?? mesh.texIds?.[0] ?? 0;
      const texture = stem(mesh.names[id] ?? '');
      const use = role(name, texture, angle);
      if (use === 'ground-candidate' || use === 'road' || use === 'cliff') add(slopes, angle < 10 ? '0-10' : angle < 30 ? '10-30' : angle < 60 ? '30-60' : '60-90', area);
      if (use === 'ground-candidate' || use === 'road') surfaces.push(p);
      if (!texture) continue;
      texturedArea += area;
      if (!textures.has(texture)) textures.set(texture, { roles: new Map(), meshes: new Map() });
      const row = textures.get(texture);
      add(row.roles, use, area);
      add(row.meshes, name, area);
      const uv = (mesh.face?.[i] ?? indices).map((j) => mesh.uv?.[j]);
      if (area >= 0.05 && uv.every(valid)) {
        uvArea += area;
        sample.uvSampleM2 += area;
        if (stretch(p, uv) > 3) {
          stretched += area;
          sample.areaM2 += area;
        }
      }
    }
  }
  return {
    textures: [...textures].map(([texture, row]) => ({ texture, areaM2: round([...row.roles.values()].reduce((a, b) => a + b, 0)), usesM2: bins(row.roles), meshAreasM2: bins(row.meshes) })).sort((a, b) => b.areaM2 - a.areaM2),
    parts, surfaces, slopesM2: bins(slopes), stretchByKind,
    stretch: { areaM2: round(stretched), uvSampleM2: round(uvArea), texturedM2: round(texturedArea), fraction: uvArea ? stretched / uvArea : null },
  };
}

function groundAt(triangles, [x, y, z]) {
  let closest = null;
  for (const [a, b, c] of triangles) {
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u < 0 || v < 0 || u + v > 1) continue;
    const level = u * a[2] + v * b[2] + (1 - u - v) * c[2];
    if (closest === null || Math.abs(z - level) < Math.abs(z - closest)) closest = level;
  }
  return closest;
}

// Four equally scaled 0â€“2 components. Start at 2, giving an integer 2â€“10.
// Reuse rewards repeated spacing, clean rewards sampled UVs within the builder limit,
// rule fit rewards a grounded sample, and size fit rewards a compact footprint.
// A broken or unusable measurement would receive 1 and is omitted from suggestions.
export function score({ count, apart, wide, deep }, stretchShare, suspectGrounding) {
  const parts = {
    reuse: count >= 3 && apart > 0 ? 2 : count >= 2 ? 1 : 0,
    clean: stretchShare === null ? 1 : stretchShare <= LIMITS.streakShare ? 2 : 0,
    rules: suspectGrounding === null ? 1 : suspectGrounding ? 0 : 2,
    size: wide > 0 && deep > 0 && wide <= 60 && deep <= 60 ? 2 : 0,
  };
  const value = 2 + Object.values(parts).reduce((a, b) => a + b, 0);
  return { value, parts, tag: value >= 7 && parts.clean && parts.rules ? 'good' : 'bad-with-lesson', review: 'heuristic; verify gameplay, collision and rule fit before reuse' };
}

async function references() {
  const reference = here('reference-texture-uses.json');
  const catalog = here('../game-data/catalog/texture-uses.json');
  const uses = new Map(Object.entries((await readJson(existsSync(reference) ? reference : catalog)).textures).map(([n, v]) => [stem(n), v]));
  const styleRoot = here('styles');
  const styles = await Promise.all((await readdir(styleRoot)).map(async (n) => {
    const path = join(styleRoot, n, 'layout.json');
    return existsSync(path) ? { name: n, kinds: (await readJson(path)).kinds } : null;
  }));
  return { uses, styles: styles.filter(Boolean), source: existsSync(reference) ? 'reference-texture-uses.json' : 'tools/game-data/catalog/texture-uses.json' };
}

async function vision(picture) {
  const model = 'gemma4:12b';
  try {
    const response = await fetch('http://localhost:11434/api/chat', {
      method: 'POST', signal: AbortSignal.timeout(90000),
      body: JSON.stringify({ model, stream: false, options: { num_predict: 800 }, messages: [{
        role: 'user', content: 'Describe visible layout, theme and render limitations. Do not infer measurements, spawn positions, collision or gameplay.',
        images: [(await readFile(picture)).toString('base64')],
      }] }),
    });
    if (!response.ok) throw new Error('Ollama HTTP ' + response.status);
    const review = await response.json();
    if (typeof review.message?.content !== 'string' || !review.message.content.trim()) throw new Error('Empty Ollama review');
    return { model: review.model ?? model, advisory: review.message.content, verified: false };
  } catch (error) {
    return { requestedModel: model, error: error.message };
  }
}

export async function levelData(entries) {
  const catalog = await readFile(here('../game-data/catalog/presets-index.csv'), 'utf8');
  const names = new Map(catalog.split(/\r?\n/).flatMap((line) => {
    const row = /^[^,]+,"((?:[^"]|"")*)",(\d+),/.exec(line);
    return row ? [[Number(row[2]), row[1].replaceAll('""', '"')]] : [];
  }));
  const inspectEntries = (matches, decode) => entries.filter(matches).map(({ name, data }) => {
    try { return { file: name, ...decode(data) }; }
    catch (error) { return { file: name, error: error.message }; }
  });
  const presetDefinitions = inspectEntries((e) => /\.ddb$/i.test(e.name), (data) => ({ definitions: readPresetDefinitions(data) }));
  for (const { definitions = [] } of presetDefinitions) {
    for (const { id, name } of definitions) names.set(id, name);
  }
  const dynamic = inspectEntries((e) => /\.ldd$/i.test(e.name), (data) => ({ ...readDynamic(data, names), ...readGameplay(data, names) }));
  const lighting = inspectEntries((e) => /\.wlt$/i.test(e.name) ||
    (e.name.startsWith('unnamed_') && e.data.length >= 8 && e.data.readUInt32LE(0) === 0x800),
    (data) => ({ lights: readLighting(data), details: readLightDetails(data) }));
  const staticLevels = inspectEntries((e) => /\.lsd$/i.test(e.name), (data) => ({
    statics: readStatics(data).map(({ name, t, p, cls }) => ({ name, transform: t, offset: p, classId: cls })),
    ...readWaypoints(data),
    sounds: soundObjects(data).map(({ name, pos, radius, lines }) => ({ name, at: pos, radius, fields: lines })),
  }));
  return { dynamic, lighting, staticLevels, presetDefinitions };
}

const EXTRACTED_ROOT = process.env.MIXES_ROOT || (KIT_ROOT + '/tools/game-data/mixes');
const normStem = (x) => x.toLowerCase().replace(/_ai$/, '').replace(/_+/g, '_');
function extractedModels(mixPath) {
  try {
    const stem = normStem(basename(mixPath).replace(/\.mix$/i, ''));
    const folder = readdirSync(EXTRACTED_ROOT).find((n) => n.endsWith('__Data') && normStem(n.replace(/__Data$/, '').replace(/_+$/, '')) === stem);
    if (!folder) return [];
    return readdirSync(join(EXTRACTED_ROOT, folder)).filter((n) => /\.w3d$/i.test(n))
      .map((n) => ({ name: n, data: readFileSync(join(EXTRACTED_ROOT, folder, n)) }));
  } catch { return []; }
}

async function inspect(path, picture, useVision) {
  const { entries, unnamed } = await readAuditMix(path);
  const archive = archiveAudit(entries);
  const assets = { files: archive.map(({name,type,bytes,crc,aliases,decodeError,chunkError}) => ({name,type,bytes,crc,aliases,decodeError,chunkError})), countsByType: Object.fromEntries([...new Set(archive.map((row) => row.type))].sort().map((type) => [type, archive.filter((row) => row.type === type).length])), totalBytes: archive.reduce((sum,row) => sum + row.bytes, 0), entries: archive.length }; 
  const level = await levelData(entries);
  const dynamicSummary = level.dynamic.flatMap((item) => item.objects ?? []);
  const roleCounts = Object.fromEntries([...new Set(dynamicSummary.map((object) => object.roleCandidate).filter(Boolean))].sort().map((role) => [role, dynamicSummary.filter((object) => object.roleCandidate === role).length]));
  const objectTags = { objects: dynamicSummary.length, roleCounts, presets: Object.fromEntries([...new Set(dynamicSummary.map((object) => object.preset).filter(Boolean))].sort().map((preset) => [preset, dynamicSummary.filter((object) => object.preset === preset).length])), scripts: level.dynamic.reduce((n, item) => n + (item.scripts?.length ?? 0), 0), spawners: level.dynamic.reduce((n, item) => n + (item.spawners?.length ?? 0), 0), waypoints: level.staticLevels.reduce((n, item) => n + (item.points?.length ?? 0), 0), sounds: level.staticLevels.reduce((n, item) => n + (item.sounds?.length ?? 0), 0), lights: level.lighting.reduce((n, item) => n + (item.lights?.length ?? 0), 0) };
  const models = entries.filter((e) => /\.w3d$/i.test(e.name)).sort((a, b) => b.data.length - a.data.length);
  // Fallback: a level's models may sit in the game's extracted folder (game-data/mixes/<map>__Data) rather than its own .mix.
  if (!models.length) models.push(...extractedModels(path));
  const main = models.find((e) => !/^(v_|m[gn])/i.test(e.name)) ?? models[0];
  if (!main) return { archive, assets, objectTags, unnamed, ...level, status: 'failed', error: 'No W3D geometry' };
  const drawn = meshes(main.data).filter((m) => !/VIS|COLL/i.test(m.name ?? '') && m.v.length && m.v.every(valid) && m.t.every((t) => t.every((i) => i < m.v.length)));
  const { parts, surfaces, textures, slopesM2, stretch: uvStretch, stretchByKind } = geometry(drawn);
  if (!surfaces.length) return { archive, assets, objectTags, unnamed, ...level, status: 'failed', error: 'No plausible terrain surface in primary W3D' };
  const terrain = bounds(surfaces.flat());
  const layout = measure(parts);
  const reference = await references();
  for (const row of textures) row.builderUse = reference.uses.get(row.texture) ?? null;
  const features = Object.groupBy(parts.filter((p) => /cliff|rock|tunnel|cave|sewer|bldg|build|house|water|river|lamp|light/i.test(p.name)),
    (p) => /cliff|rock/i.test(p.name) ? 'cliffs' : /tunnel|cave|sewer/i.test(p.name) ? 'tunnels' : /water|river/i.test(p.name) ? 'water' : /lamp|light/i.test(p.name) ? 'lights' : /road|street/i.test(p.name) ? 'roads' : 'buildings');
  const statics = level.staticLevels.flatMap((item) => (item.statics ?? []).map((row) => {
    const at = [row.transform[3], row.transform[7], row.transform[11]].map(round);
    const ground = groundAt(surfaces, at);
    return { name: row.name, at, family: familyOf(row.name), originAboveSurfaceM: ground === null ? null : round(at[2] - ground) };
  })).filter((o) => valid(o.at));
  const clusterCounts = new Map();
  for (const row of statics) add(clusterCounts, row.at.slice(0, 2).map((v) => Math.floor(v / 25)).join(','), 1);
  const floatingCandidates = statics.filter((o) => o.originAboveSurfaceM > 2);
  const gameplay = statics.filter((o) => /spawn|objective|base|refinery|barracks|silo|powerplant|airstrip/i.test(o.name));
  const maxRasterCells = surfaces.reduce((total, t) => total + [0, 1].reduce((n, axis) =>
    n * (2 + Math.ceil((Math.max(...t.map((p) => p[axis])) - Math.min(...t.map((p) => p[axis]))) / 2)), 1), 0);
  const [x, y, z] = terrain.centre;
  const holesSample = maxRasterCells <= 500000 ? holes(surfaces, [[x, y]], (a, b) => groundAt(surfaces, [a, b, z]) ?? z) : null;
  const bundledDDS = new Map(entries.filter((e) => /\.dds$/i.test(e.name) && e.data.length >= 128 &&
    e.data.toString('ascii', 0, 4) === 'DDS ' && [12, 16].every((offset) => {
      const size = e.data.readUInt32LE(offset);
      return size > 0 && size <= 4096;
    })).map((e) => [e.name.toLowerCase(), e.data]));
  renderSheet([{ meshes: drawn }], (name) => /^[a-z0-9_+.-]+\.dds$/i.test(name) ? bundledDDS.get(name) : null, picture, 480, 320, [225], 1, 0.8);
  const presets = Object.entries(layout.kinds).filter(([, facts]) => facts.count >= 2 && facts.wide > 0 && facts.deep > 0)
    .map(([kind, facts]) => {
      const { areaM2, uvSampleM2 } = stretchByKind.get(kind);
      const fraction = uvSampleM2 ? areaM2 / uvSampleM2 : null;
      return {
        kind, measurements: facts,
        uvStretch: { areaM2: round(areaM2), uvSampleM2: round(uvSampleM2), fraction },
        benchmark: score(facts, fraction, statics.some((o) => o.originAboveSurfaceM !== null) ? floatingCandidates.length > 0 : null),
        lesson: 'Check repeated spacing and footprint using builder-owned models. Review sampled faults before reuse.',
        styleComparisons: reference.styles.flatMap((style) => style.kinds?.[kind] ? [{ style: style.name, measurements: style.kinds[kind] }] : []),
      };
    });
  const theme = /snow|ice|glacier/i.test(path) ? 'snow/ice' : /desert|sand/i.test(path) ? 'desert' : /metro|city|urban/i.test(path) ? 'urban' : 'unknown';
  return {
    archive, assets, objectTags, primaryModel: main.name, w3dCount: models.length, unnamed, terrain: { ...terrain, slopesM2 }, textures, textureReference: reference.source,
    layout, embeddedParts: parts, features, statics, gameplayCandidates: gameplay, ...level, clusters25M: bins(clusterCounts),
    theme: { guess: theme, evidence: 'filename keywords' },
    faults: { uvStretch, holesSample, floatingCandidates, caveRock: 'unverified; in-rock requires builder design geometry' },
    limits: ['Texture areas cover the first parsed material assignment in one W3D, excluding collision/visibility meshes. Roles use names and face slope.', 'Primary W3D heuristic can omit split geometry. LDD objective roles are candidates. WLT covers bundled world-space light transforms only.', 'LSD origin offsets can reflect pivots. Hole sampling is limited to one centre and can skip elevated views.'],
    presets, picture: basename(picture),
    vision: useVision ? await vision(picture) : { status: 'not requested' },
  };
}

// Immutable numbered claims allow workers to race for the same expiry generation via wx.
// Keep claims as an audit trail. Only the current unexpired winner can publish a result.
export async function claim(root, sha256, worker, leaseMs = 30 * 60 * 1000) {
  const folder = join(root, 'claims', sha256);
  await mkdir(folder, { recursive: true });
  const last = (await readdir(folder)).map((n) => /^(\d+)\.json$/.exec(n)).filter(Boolean).reduce((max, m) => Math.max(max, +m[1]), 0);
  if (last && Date.now() - (await stat(join(folder, last + '.json'))).mtimeMs < leaseMs) return null;
  const path = join(folder, last + 1 + '.json');
  try {
    await writeFile(path, json({ worker, leaseMs, started: new Date().toISOString() }), { flag: 'wx' });
  } catch (error) {
    if (error.code === 'EEXIST') return null;
    throw error;
  }
  const expires = (await stat(path)).mtimeMs + leaseMs;
  return { slot: last + 1, expires };
}

export async function run({ out, base, worker, limit, sha }) {
  const inventoryPath = join(out, 'inventory.json');
  if (!existsSync(inventoryPath)) throw new Error(`Inventory not found: ${inventoryPath}. Run: node tools/renegade-builder/map-inventory.mjs${base !== projectRoot ? ` --base "${base}"` : ''}${out !== localOut ? ` --out "${out}"` : ''}`);
  const inventory = await readJson(inventoryPath);
  const candidates = inventory.maps.filter((m) => m.eligible && m.classification === 'custom' && (!sha || m.sha256 === sha))
    .map((m) => ({ ...m, copy: m.copies.find((c) => !c.backup) }))
    .sort((a, b) => basename(a.copy?.relativePath ?? '').localeCompare(basename(b.copy?.relativePath ?? ''), 'en') ||
      (a.copy?.relativePath ?? '').localeCompare(b.copy?.relativePath ?? '', 'en') || a.sha256.localeCompare(b.sha256));
  if (worker === 'pc') candidates.reverse();
  const dir = join(out, 'results');
  await mkdir(dir, { recursive: true });
  let taken = 0;
  for (const map of candidates) {
    if (taken >= limit || existsSync(join(out, 'STOP'))) break;
    if (!/^[a-f0-9]{64}$/.test(map.sha256)) throw new Error('Invalid inventory SHA-256');
    const file = join(dir, map.sha256 + '.json');
    if (existsSync(file)) continue;
    const lease = await claim(out, map.sha256, worker);
    if (!lease || existsSync(file)) continue;
    taken++;
    const picture = join(dir, map.sha256 + '-' + lease.slot + '.png');
    const provenance = { sha256: map.sha256, path: map.copy.relativePath, worker };
    let result;
    try {
      const source = map.copy?.relativePath;
      if (typeof source !== 'string' || isAbsolute(source) || source.split(/[\\/]/).some((part) => part === '..' || suspicious.test(part)) || !/\.mix$/i.test(source)) {
        throw Error('Unexpected inventory path: ' + source);
      }
      const path = resolve(base, source);
      const inside = relative(resolve(base), path);
      if (isAbsolute(inside) || inside.startsWith('..')) throw Error('Source outside inventory base');
      await checkSize(path);
      await checkMixHeader(path);
      const actual = await hashFile(path);
      if (actual.sha256 !== map.sha256) throw Error('Source hash changed');
      result = { ...provenance, status: 'done', ...await inspect(path, picture, process.env.MINER_VISION === '1') };
    } catch (error) {
      result = { ...provenance, status: 'failed', error: error.message };
    }
    if (Date.now() >= lease.expires) {
      console.warn('Claim expired before publication:', provenance.path);
      continue;
    }
    await save(file, json(result));
    console.log(result.status, file, result.error ?? '');
  }
  return taken;
}

export async function merge(out) {
  const dir = join(out, 'results');
  const results = await Promise.all((await readdir(dir)).filter((n) => /^[a-f0-9]{64}\.json$/.test(n)).sort().map((n) => readJson(join(dir, n))));
  const done = results.filter((r) => r.status === 'done');
  const presets = done.flatMap((r) => r.presets.map((p) => ({ ...p, map: r.path, sha256: r.sha256 }))).sort((a, b) => b.benchmark.value - a.benchmark.value);
  const textures = new Map();
  for (const r of done) for (const t of r.textures) {
    if (!textures.has(t.texture)) textures.set(t.texture, []);
    textures.get(t.texture).push({ map: r.path, usesM2: t.usesM2, builderUse: t.builderUse });
  }
  await save(join(out, 'learnings.json'), json({ results, textures: Object.fromEntries(textures) }));
  await save(join(out, 'presets-ranked.json'), json(presets));
  await save(join(out, 'LEARNINGS.md'), '# Community map learnings\n\n' +
    done.length + ' measured maps, ' + (results.length - done.length) + ' failed, ' + textures.size + ' textures, ' + presets.length + ' candidate presets.\n\n' +
    results.map((r) => '- ' + JSON.stringify(r.path) + ' â€” ' + (r.status === 'done'
      ? r.theme.guess + ' (tentative), ' + r.textures.length + ' measured textures, ' + r.presets.length + ' candidates'
      : 'failed (' + r.error + ')') + ' ([record](results/' + r.sha256 + '.json)' +
      (r.picture ? ', [overview](results/' + r.picture + ')' : '') + ')').join('\n') + '\n');
}

export const usage = `Usage:
  node map-miner.mjs run --worker pc|mac --limit N|all [--base path] [--out path] [--sha hash]
  node map-miner.mjs merge [--out path]
  node map-inventory.mjs [--base path] [--out path]  (run first)
`;

export async function cli(args, io = console) {
  if (args.length === 0 || args.every((arg) => arg === '--help' || arg === '-h')) {
    io.log(usage);
    return 0;
  }
  let parsed;
  try {
    parsed = parseArgs({ args, allowPositionals: true, strict: true, options: {
      base: { type: 'string' }, out: { type: 'string' }, worker: { type: 'string' }, limit: { type: 'string' }, sha: { type: 'string' },
    } });
  } catch (error) {
    io.error(`Invalid arguments: ${error.message}`);
    return 1;
  }
  const { positionals: [action], values } = parsed;
  if (action === '--help' || action === '-h') {
    io.log(usage);
    return 0;
  }
  const out = values.out ?? (values.base ? join(values.base, 'maps-learnings') : localOut);
  try {
    if (action === 'merge' && !values.worker && !values.limit && !values.sha && !values.base) await merge(out);
    else if (action === 'run' && ['pc', 'mac'].includes(values.worker) && (/^[1-9]\d*$/.test(values.limit ?? '') || values.limit === 'all')) {
      io.log('Attempts:', await run({ ...values, base: values.base ?? projectRoot, out, limit: values.limit === 'all' ? Infinity : +values.limit }));
    } else {
      io.error(`Invalid arguments. ${usage.trim().replaceAll('\n', ' ')}`);
      return 1;
    }
    return 0;
  } catch (error) {
    io.error(error.message);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await cli(process.argv.slice(2));
