// build-map.mjs - build a test map from a spec file. Wraps the verified tools; writes only new files.
// Usage: node build-map.mjs <spec.json>
// Spec (JSON):
// {
//   "name": "C&C_TestSpawn",                 // level name (mix file and internal names must match)
//   "source": "<dir with C&C_TestSpawn.ldd, .lsd, .dep, .ddb, manifest.json>",
//   "work": "<output dir for this build>",
//   "terrain": { "png": "<heightmap.png>", "zmin": 0, "zmax": 40, "texture": "l03_wetdrt.tga" } | null,
//   "spawners": [ { "node": 100117, "x": -88, "y": -120, "z": 31.7 } ],   // absolute positions
//   "buildings": [ { "node": 1563414, "x": -185, "y": -54, "z": 7.3 } ],   // absolute positions (optional)
//   "mix": "<output .mix path>"
// }
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';

const specPath = process.argv[2];
if (!specPath) { console.error('usage: node build-map.mjs <spec.json>'); process.exit(1); }
const spec = JSON.parse(readFileSync(specPath, 'utf8'));
const T = dirname(decodeURIComponent(new URL(import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1'));
const tool = (f) => join(T, '..', 'renegade-tools', f);
const run = (f, args) => execFileSync('node', [tool(f), ...args], { encoding: 'utf8' }).trim();

mkdirSync(spec.work, { recursive: true });
const report = { name: spec.name, steps: [] };

// 1. Level data: start from the source level data, copy it to the work folder
const srcLdd = join(spec.source, spec.name + '.ldd');
const workLdd = join(spec.work, 'level.ldd');
copyFileSync(srcLdd, join(spec.work, 'source.ldd'));
let cur = join(spec.work, 'source.ldd');

// 2. Spawners: absolute positions -> move file -> ldd-spawners --move
// A spawner with no "z" takes its height from spec.ground (terrain W3D, pick "top" or "bottom", plus "lift").
if (spec.spawners && spec.spawners.length) {
  let spawners = spec.spawners;
  const needGround = spawners.filter((s) => s.z === undefined || s.z === null);
  if (needGround.length) {
    if (!spec.ground) throw new Error('spawners without z need a "ground" block in the spec');
    const { loadGround } = await import(new URL('./ground-height.mjs', import.meta.url));
    const g = loadGround(spec.ground.terrain);
    spawners = spawners.map((s) => {
      if (s.z !== undefined && s.z !== null) return s;
      const z = g.height(s.x, s.y, spec.ground.pick || 'top', s.z_ref ?? null);
      if (z === null) throw new Error(`no ground at spawner ${s.node} (${s.x}, ${s.y})`);
      return { ...s, z: +(z + (spec.ground.lift ?? 1.5)).toFixed(3) };
    });
    report.steps.push(`ground: ${needGround.length} spawner heights from ${spec.ground.terrain}`);
  }
  const movesFile = join(spec.work, 'spawner-moves.json');
  writeFileSync(movesFile, JSON.stringify(spawners));
  const out = join(spec.work, 'level-spawners.ldd');
  report.steps.push('spawners: ' + run('ldd-spawners.mjs', ['--move', cur, out, movesFile]));
  cur = out;
}

// 3. Buildings: absolute positions -> ldd-move-buildings
if (spec.buildings && spec.buildings.length) {
  const movesFile = join(spec.work, 'building-moves.json');
  writeFileSync(movesFile, JSON.stringify(spec.buildings));
  const out = join(spec.work, 'level-buildings.ldd');
  report.steps.push('buildings: ' + run('ldd-move-buildings.mjs', [cur, out, movesFile]));
  cur = out;
}
copyFileSync(cur, workLdd);

// 4. Terrain: heightmap -> W3D (or keep stock terrain of the source archive)
const manifest = JSON.parse(readFileSync(join(spec.source, 'manifest.json'), 'utf8'));
let terrainW3D = null;
if (spec.terrain) {
  terrainW3D = join(spec.work, 'terrain.w3d');
  report.steps.push('terrain: ' + run('heightmap-terrain.mjs', [spec.terrain.png, terrainW3D,
    '--texture', spec.terrain.texture, '--name', spec.name, '--zmin', String(spec.terrain.zmin), '--zmax', String(spec.terrain.zmax)]));
}

// 5. Manifest: point the level and terrain entries at the new files
for (const e of manifest) {
  if (e.name === spec.name + '.ldd') e.path = workLdd;
  if (terrainW3D && e.name.endsWith('mp_under.w3d')) e.path = terrainW3D;
  if (spec.terrain_w3d && e.name.endsWith('mp_under.w3d')) e.path = spec.terrain_w3d;
}
// Textures by look: "textures": { "l03_wetdrt.dds": "grass" } swaps that texture for a catalog texture with the tag
if (spec.textures) {
  const cat = JSON.parse(readFileSync(join(T, 'textures-catalog.json'), 'utf8'));
  const archive = join(T, '..', 'game-data', 'Archive', 'always');
  for (const [slot, tag] of Object.entries(spec.textures)) {
    const pick = (cat.tags[tag] || [])[0];
    if (!pick) throw new Error(`no catalog texture tagged "${tag}"`);
    let e = manifest.find((x) => x.name.toLowerCase() === slot.toLowerCase());
    if (!e) { e = { name: slot, path: '' }; manifest.push(e); }
    e.path = join(archive, pick);
    report.steps.push(`texture: ${slot} <- ${tag} (${pick})`);
  }
}
const manifestPath = join(spec.work, 'manifest.json');
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));

// 6. Pack the mix
report.steps.push('mix: ' + run('mix-write.mjs', [spec.mix, manifestPath]));
writeFileSync(join(spec.work, 'build-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
