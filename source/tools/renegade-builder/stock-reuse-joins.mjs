import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const dir = join(import.meta.dirname, '../game-data/catalog/features/placement-context');
const load = name => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const index = load('index.json');
const maps = index.maps.map(({ file, map }) => {
  const { runtime, meshes } = load(file);
  const zoneScripts = runtime.zones.map(zone => ({
    ...zone, scripts: runtime.scripts.filter(script => script.linkVerified && script.ownerPersistId === zone.owner)
      .map(({ name, parameters, linkId }) => ({ name, parameters, linkId })),
  }));
  const tunnelMeshes = meshes.filter(mesh => mesh.tags.includes('cave-or-tunnel'));
  const soundCandidates = runtime.sounds.filter(sound => sound.point?.every(Number.isFinite) && sound.radius > 0).flatMap(sound => {
    const nearby = tunnelMeshes.flatMap(mesh => {
      const distance = Math.hypot(...sound.point.map((p, i) => Math.max(mesh.min[i] - p, 0, p - mesh.max[i])));
      return distance <= Math.min(sound.radius, 10) ? [{ file: mesh.file, mesh: mesh.mesh, distance, textures: mesh.textures.map(t => t.name) }] : [];
    }).sort((a, b) => a.distance - b.distance).slice(0, 3);
    return nearby.length ? [{ ...sound, nearby }] : [];
  });
  return { map, zoneScripts: zoneScripts.filter(zone => zone.scripts.length), soundCandidates };
});
writeFileSync(join(dir, 'reuse-joins.json'), JSON.stringify({ maps }, null, 2));
console.log('Maps', maps.length, 'Zones with linked scripts', maps.reduce((n, m) => n + m.zoneScripts.length, 0),
  'Nearby tunnel sound candidates', maps.reduce((n, m) => n + m.soundCandidates.length, 0));
