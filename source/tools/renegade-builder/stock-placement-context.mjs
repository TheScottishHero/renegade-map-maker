import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { listMeshes } from './w3d-move.mjs';
import { readMix } from './mix-lib.mjs';
import { readStatics } from './lsd-statics-survey.mjs';
import { soundObjects } from './lsd-sounds.mjs';
import { readStockDynamics } from './stock-runtime-details.mjs';

const stock = join(import.meta.dirname, '../map-system/stock');
const missions = join(import.meta.dirname, '../game-data/mixes');
const nodes = join(import.meta.dirname, '../game-data/catalog/lvl-nodes');
const out = join(import.meta.dirname, '../../updateforclaude/research/stock-placement-context');
const targets = {
  M00_Tutorial: /^tut_lm|^mg.*_int/i,
  M01: /^(lvl_01_ext|l01-tunnel|cave001)/i,
  M02: /^l02(a|b|_dam|_tram)\.w3d$/i,
  M03: /^l03\.w3d$/i,
  M04: /^l4_(ext|sr)/i,
  M05: /^l05(_ints)?\.w3d$/i,
  M06: /^cht_(ext|int)/i,
  M07: /^l07(?!.*emis).*\.w3d$/i,
  M08: /^(l08_cave|terr_sun|l08_dome)/i,
  M09: /^l09_.*\.w3d$/i,
  M10: /^l10(_ints)?\.w3d$/i,
  M13: /^l00\.w3d$/i,
  M11: /^l11\.w3d$/i,
  'C&C_CITY': /^mp_city\.w3d$/i,
  'C&C_CANYON': /^mp_canyon\.w3d$/i,
  'C&C_FIELD': /^mp_field\.w3d$/i,
  'C&C_COMPLEX': /^mp_complex.w3d$/i,
  'C&C_HOURGLASS': /^mp_hrglas.w3d$/i,
  'C&C_ISLANDS': /^(mp_islands_sun|tunnels_lm).w3d$/i,
  'C&C_MESA': /^mp_mesa_lm.w3d$/i,
  'C&C_VOLCANO': /^mp_volcano.w3d$/i,
  'C&C_WALLS': /^mp_walls.w3d$/i,
  'C&C_CITY_FLYING': /^(cityfly_lm|mpcity_airfix|mp_city_add).w3d$/i,
  'C&C_GLACIER_FLYING': /^glaciert2.w3d$/i,
  'C&C_WALLS_FLYING': /^(mpwalls_airfix|mp_wall_add|wallfly_ramp).w3d$/i,
  'C&C_UNDER': /^mp_under\.w3d$/i,
};
const catalogue = join(import.meta.dirname, '../game-data/catalog');
const featuresDir = join(catalogue, 'features');
const linkedDir = join(featuresDir, 'placement-context');
mkdirSync(linkedDir, { recursive: true });
const textureCatalogue = new Set(JSON.parse(readFileSync(join(catalogue, 'texture-catalog.json'), 'utf8')).map(t => t.texture.toLowerCase()));
const tunnels = JSON.parse(readFileSync(join(featuresDir, 'tunnels.json'), 'utf8'));
const dynamics = JSON.parse(readFileSync(join(featuresDir, 'dynamics.json'), 'utf8'));
const evidence = [];
const summary = [];
const stockDirs = new Map(readdirSync(stock).map(d => [d.toUpperCase(), d]));

function csvFields(line) {
  return [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)]
    .map(m => m[1]?.replaceAll('""', '"') ?? m[2]);
}

function readMeshTextures(data, start, end, names) {
  for (let p = start; p + 8 <= end;) {
    const type = data.readUInt32LE(p);
    const raw = data.readUInt32LE(p + 4);
    const body = p + 8;
    const next = body + (raw & 0x7fffffff);
    if (next > end) break;
    if (type === 0x32) {
      const name = data.toString('latin1', body, next).split('\0')[0].toLowerCase();
      if (/^[a-z0-9_. -]+\.(tga|dds)$/.test(name) && !/lm\d|_lm/.test(name)) names.add(name);
    } else if (type !== 0x25 && type !== 0x26 &&
      ((raw >>> 31) || [0x24, 0x28, 0x2a, 0x2b, 0x30, 0x31, 0x38, 0x48].includes(type))) {
      readMeshTextures(data, body, next, names);
    }
    p = next;
  }
}

function readMeshes(folder, pattern, packageEntries) {
  const files = packageEntries
    ? packageEntries.filter(entry => pattern.test(entry.name)).map(entry => [entry.name, entry.data])
    : readdirSync(folder).filter(file => pattern.test(file)).map(file => [file, readFileSync(join(folder, file))]);
  return files.flatMap(([file, data]) => {
    return listMeshes(data).filter(m => m.min.every(Number.isFinite) && m.max.every(Number.isFinite)).flatMap(m => {
      const names = new Set();
      readMeshTextures(data, m.ds, m.de, names);
      return names.size ? [{ ...m, file, textures: [...names] }] : [];
    });
  });
}

function tags(name) {
  return [
    ['cave-or-tunnel', /cave|tunn?el|(?:^|[_ .])tun\d*\b|sewer|innerhall|(?:^|[_ .])tun(?=[_-])/i],
    ['lighting', /lamp|light|emiss|(?:^|[_ .])emis|beacon|(?:^|[_ .])lite/i],
    ['effect', /smoke|snowblow|particle|fire|steam|flare|spark|fog/i],
    ['trigger-candidate', /trigger|script.?zone|switch|alarm|lock|key.?card/i],
  ].filter(([, pattern]) => pattern.test(name)).map(([tag]) => tag);
}

function near(mesh, point) {
  const gaps = point.map((v, a) => Math.max(mesh.min[a] - v, 0, v - mesh.max[a]));
  return [Math.hypot(...gaps), Math.hypot(...point.map((v, a) => v - mesh.centre[a]))];
}

for (const [map, pattern] of Object.entries(targets)) {
  const dir = stockDirs.has(map) ? join(stock, stockDirs.get(map)) : join(missions, map + '__Data');
  const nodeFile = map === 'M00_Tutorial' ? 'MTU.csv' : map + '.csv';
  const path = join(nodes, nodeFile);
  const meshSources = map === 'C&C_UNDER' ? join(import.meta.dirname, '../game-data/Archive/always') : dir;
  const lsd = existsSync(dir) ? readdirSync(dir).find(name => /\.lsd$/i.test(name)) : null;
  const ldd = existsSync(dir) ? readdirSync(dir).find(name => /\.ldd$/i.test(name)) : null;
  const packageName = stockDirs.get(map) ?? map;
  const packagePath = map === 'M09'
    ? join(import.meta.dirname, '../map-system/fds-play/data/M09.mix')
    : join(catalogue, '../Renegade-install/Data', packageName + '.mix');
  const packageEntries = (!lsd || !ldd || !existsSync(meshSources)) && existsSync(packagePath)
    ? readMix(packagePath).entries : [];
  const packagedLsd = packageEntries.find(entry => /\.lsd$/i.test(entry.name));
  const staticData = lsd ? readFileSync(join(dir, lsd)) : packagedLsd?.data;
  const packagedLdd = packageEntries.find(entry => /\.ldd$/i.test(entry.name));
  const dynamicData = ldd ? readFileSync(join(dir, ldd)) : packagedLdd?.data;
  const statics = staticData ? readStatics(staticData) : [];
  const sounds = staticData ? soundObjects(staticData).map(({ name, pos, radius }) => ({ name, point: pos, radius })) : [];
  const { scripts, zones } = readStockDynamics(dynamicData);
  const meshes = existsSync(meshSources) ? readMeshes(meshSources, pattern)
    : readMeshes(meshSources, pattern, packageEntries);
  const [, ...lines] = existsSync(path) ? readFileSync(path, 'utf8').split(/\r?\n/) : [];
  const objects = lines.map(csvFields)
    .filter(row => row[4] && row[2] !== 'vis_point' && row.slice(6, 9).length === 3 &&
      row.slice(6, 9).every(v => v.trim() && Number.isFinite(Number(v))))
    .map(row => ({ type: row[2], name: row[3], node: row[4], preset: row[5], point: row.slice(6, 9).map(Number), rotation: row.slice(9, 18).map(Number) }))
    .filter(o => o.point.some(v => v !== 0));
  for (const item of statics) {
    const point = [item.t[3], item.t[7], item.t[11]];
    if (!point.every(Number.isFinite) || !point.some(value => value !== 0)) continue;
    objects.push({ type: 'runtime_static', name: item.name, node: 'lsd:' + item.p, preset: null, point, rotation: [0, 1, 2, 4, 5, 6, 8, 9, 10].map(i => item.t[i]) });
  }
  const start = evidence.length;
  for (const object of objects) {
    const candidates = meshes.map(mesh => {
      const [boundsDistance, centreDistance] = near(mesh, object.point);
      return { mesh, boundsDistance, centreDistance };
    }).filter(x => x.boundsDistance <= 8 && x.centreDistance <= 35)
      .sort((a, b) => a.boundsDistance - b.boundsDistance || a.centreDistance - b.centreDistance)
      .slice(0, 4);
    const nearObjects = objects.filter(o => o !== object).map(o => ({
      node: o.node, distance: Math.hypot(...o.point.map((v, axis) => v - object.point[axis])),
    })).filter(o => o.distance <= 25).sort((a, b) => a.distance - b.distance).slice(0, 4)
      .map(o => ({ node: o.node, distance: +o.distance.toFixed(2) }));
    evidence.push({ map, ...object, tags: tags(object.name), nearObjects, nearby: candidates.map(({mesh, boundsDistance, centreDistance}) => ({
      file: mesh.file, mesh: mesh.name, textures: mesh.textures,
      boundsDistance: +boundsDistance.toFixed(2), centreDistance: +centreDistance.toFixed(2),
    })) });
  }
  const featureName = stockDirs.get(map)?.replace(/^C&C_/, '') + '.json';
  const status = !meshes.length ? 'missing-geometry' : !existsSync(path) ? (statics.length ? 'runtime-statics-only' : 'geometry-only') : 'joined';
    const entry = { map, status,
    runtimeStaticSource: lsd ? lsd : packagedLsd ? packageName + '.mix:' + packagedLsd.name : null,
    geometrySource: map === 'M09' ? 'tools/map-system/fds-play/data/M09.mix' : null,
    nodeSource: existsSync(path) ? 'lvl-nodes/' + nodeFile : null,
    featureDataset: existsSync(join(featuresDir, featureName)) ? '../' + featureName : null,
    file: map.replaceAll('&', '') + '.json' };
  const placementDetails = evidence.slice(start);
  const meshDetails = meshes.map(m => ({
    file: m.file, container: m.container, mesh: m.name, tags: tags(m.name), centre: m.centre, min: m.min, max: m.max,
    textures: m.textures.map(name => ({ name, catalogueKey: textureCatalogue.has(name) ? name : null })),
  }));
  const stockName = map.replace(/^C&C_/, '').toUpperCase();
  const tunnelGroups = tunnels.filter(item => item.map.toUpperCase() === stockName);
  const baseDynamics = dynamics.find(item => item.map.toUpperCase() === stockName) ?? null;
  const bakedLightingFiles = [
    ...(existsSync(dir) ? readdirSync(dir) : []),
    ...packageEntries.map(item => item.name),
  ].filter(name => /\.wlt$/i.test(name));
  const runtime = { dynamicSource: ldd ?? packagedLdd?.name ?? null, sounds, scripts, zones,
    bakedLightingFiles: [...new Set(bakedLightingFiles)], tunnelGroups, baseDynamics };
  writeFileSync(join(linkedDir, entry.file), JSON.stringify({ ...entry, runtime, objects: placementDetails, meshes: meshDetails }));
  summary.push({ ...entry, runtimeCounts: { sounds: sounds.length, scripts: scripts.length, zones: zones.length, tunnelGroups: tunnelGroups.length, bakedLightingFiles: runtime.bakedLightingFiles.length }, files: [...new Set(meshes.map(m => m.file))], texturedMeshes: meshes.length,
    objects: objects.length, withNearby: evidence.slice(start).filter(x => x.nearby.length).length,
    snowHouseMeshes: meshes.filter(m => m.textures.includes('l02_hauswd02.tga')).map(m => ({
      file: m.file, mesh: m.name, centre: m.centre.map(v => +v.toFixed(2)), textures: m.textures,
    })),
  });
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'neighbourhoods.json'), JSON.stringify(evidence, null, 2));
writeFileSync(join(out, 'coverage.json'), JSON.stringify(summary, null, 2));
const missingSources = [
  { map: 'M12', reason: 'no extracted map geometry or editor nodes found' },
];
writeFileSync(join(linkedDir, 'index.json'), JSON.stringify({
  schemaVersion: 2, textureCatalogue: '../../texture-catalog.json',
  maxMeshBoundsDistance: 8, maxMeshCentreDistance: 35, maxObjectDistance: 25,
  maps: summary, missingSources,
}, null, 2));
console.log(summary.map(m => m.map + ': ' + m.withNearby + '/' + m.objects + ' objects matched; ' + m.texturedMeshes + ' meshes').join('\n'));
