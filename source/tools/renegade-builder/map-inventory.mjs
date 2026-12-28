import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, readdir, rename, writeFile } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

export const share = process.platform === 'win32' ? '//the-server/YourDrive' : '/Volumes/YourDrive';
const here = (path) => fileURLToPath(new URL(path, import.meta.url));
export const projectRoot = here('../../');
export const localOut = here('downloads/to-learn/learnings-out');
const community = 'tools/renegade-builder/downloads/to-learn/share-maps';
const localSources = [community, 'tools/renegade-builder/downloads'];
const localComparison = ['tools/map-system/out', 'tools/map-system/newmap', 'tools/map-system/old-installs',
  'tools/map-system/fds-play/data', 'tools/map-system/tt-server/serverfiles/data', 'map-versions/RELEASED',
  'tools/renegade-builder/out', 'tools/renegade-builder/map-system/out', 'tools/renegade-builder/ollama-jungle-run-vp-mid',
  'tools/renegade-builder/tools/renegade-builder/designs'];
const primary = ['maps', 'RenegadeCentral', 'Renegade Maps', 'MapBuilder'];
export const suspicious = /\.(?:mix\.[^.]+|locked|encrypted|crypt|lockbit|enc)$|(?:readme|how.to|recover|restore|decrypt).*(?:ransom|decrypt|recover|restore)|(?:ransom|decrypt)[ _.-].*\.(?:txt|html|hta)$/i;

export async function hashFile(path) {
  const hash = createHash('sha256');
  let size = 0;
  for await (const bytes of createReadStream(path)) {
    size += bytes.length;
    hash.update(bytes);
  }
  return { size, sha256: hash.digest('hex') };
}

async function walk(root, folder, files, guard, skip = new Set()) {
  for (const item of await readdir(folder, { withFileTypes: true })) {
    if (item.name.startsWith('._')) continue;
    const path = join(folder, item.name);
    if (skip.has(path)) continue;
    if (guard && suspicious.test(item.name)) throw new Error('STOP: possible encryption, renamed file or ransom note at ' + path);
    if (item.isDirectory()) await walk(root, path, files, guard, skip);
    else if (item.isFile() && (/\.mix$/i.test(item.name) || (
      /\.zip$/i.test(item.name) && !(basename(root) === 'Renegade Data' && /^archive[\\/]/i.test(relative(root, path)))
    ))) files.push(path);
  }
}

export async function checkMixHeader(path) {
  const fd = await open(path, 'r');
  try {
    const header = Buffer.alloc(4);
    await fd.read(header, 0, 4, 0);
    if (header.toString() !== 'MIX1') {
      throw Object.assign(new Error('STOP: unexpected MIX header (possible corruption or encryption) at ' + path), { code: 'NOT_MIX1' });
    }
  } finally {
    await fd.close();
  }
}

export async function save(path, content) {
  const temp = path + '.' + randomUUID() + '.tmp';
  await writeFile(temp, content, { flag: 'wx' });
  await rename(temp, path);
}

export const json = (value) => JSON.stringify(value, null, 2) + '\n';

export async function inventory({ base, out, sources = primary, backups = ['Renegade Data'], ignored = [], reportInvalidBackups = false, stockDir = here('../map-system/stock'), stockMix = here('../../Mix Base maps/') }) {
  const roots = [...sources.map((source) => ({ source, backup: false })), ...backups.map((source) => ({ source, backup: true }))];
  const work = [], zipPaths = [];
  for (const root of roots) {
    const folder = resolve(base, root.source);
    const files = [];
    const skip = new Set([...roots.map((r) => resolve(base, r.source)), ...ignored.map((p) => resolve(base, p)), resolve(out)].filter((p) => p !== folder));
    await walk(folder, folder, files, true, skip);
    for (const path of files.sort()) {
      if (/\.zip$/i.test(path)) zipPaths.push(path);
      else work.push({ ...root, path, relativePath: relative(base, path).split(/[\\/]/).join('/') });
    }
  }
  const stockNames = new Set((await readdir(stockDir)).map((n) => n.replace(/\.mix$/i, '').toLowerCase()));
  const stockPaths = [];
  await walk(stockMix, stockMix, stockPaths, false);
  const stockHashes = new Set();
  for (const path of stockPaths.filter((p) => /\.mix$/i.test(p))) {
    stockNames.add(basename(path).replace(/\.mix$/i, '').toLowerCase());
    stockHashes.add((await hashFile(path)).sha256);
  }
  const groups = new Map();
  const invalidMixPaths = [];
  const unreadableMixPaths = [];
  for (const row of work) {
    try {
      await checkMixHeader(row.path);
      Object.assign(row, await hashFile(row.path));
    }
    catch (error) {
      if (!reportInvalidBackups || !row.backup) throw error;
      if (error.code === 'NOT_MIX1') invalidMixPaths.push(row.relativePath);
      else if (['EACCES', 'EPERM'].includes(error.code)) unreadableMixPaths.push(row.relativePath);
      else throw error;
      continue;
    }
    row.stockNameMatch = stockNames.has(basename(row.path).replace(/\.mix$/i, '').toLowerCase());
    if (!groups.has(row.sha256)) groups.set(row.sha256, []);
    groups.get(row.sha256).push(row);
  }
  const maps = [...groups].map(([sha256, copies]) => ({
    sha256,
    classification: stockHashes.has(sha256) ? 'stock' : copies.some((c) => c.stockNameMatch) ? 'stock-name-variant' : 'custom',
    eligible: copies.some((c) => !c.backup),
    copies,
  }));
  const counts = {
    mixPaths: work.length,
    primaryPaths: work.filter((r) => !r.backup).length,
    backupPaths: work.filter((r) => r.backup).length,
    uniqueHashes: maps.length,
    duplicatePaths: work.length - invalidMixPaths.length - unreadableMixPaths.length - maps.length,
    uniqueCustomMaps: maps.filter((m) => m.eligible && m.classification === 'custom').length,
    primaryStockNameVariants: maps.filter((m) => m.eligible && m.classification === 'stock-name-variant').length,
    primaryStock: maps.filter((m) => m.eligible && m.classification === 'stock').length,
    backupOnlyHashes: maps.filter((m) => !m.eligible).length,
  };
  const result = { version: 1, base, sources, backups, ignored, counts, zipPaths, invalidMixPaths, unreadableMixPaths, maps };
  const allCustom = maps.filter((m) => m.classification === 'custom').length;
  await mkdir(out, { recursive: true });
  await save(join(out, 'inventory.json'), json(result));
  await save(join(out, 'INVENTORY.md'), '# MIX inventory\n\n' +
    Object.entries(counts).map(([k, v]) => `- ${k} — ${v}\n`).join('') +
    `\n${allCustom} unique custom hashes across readable MIX1 files.\n\n${zipPaths.length} ZIP paths, ${invalidMixPaths.length} comparison paths without a MIX1 header and ${unreadableMixPaths.length} unreadable comparison paths listed separately. Counts use byte-identical SHA-256 groups. Stock-name variants require review. Backup-only hashes are inventory only.\n`);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    base: { type: 'string' }, out: { type: 'string' }, source: { type: 'string', multiple: true },
  } });
  const base = values.base ?? projectRoot;
  const result = await inventory({
    base, out: values.out ?? (values.base ? join(base, 'maps-learnings') : localOut),
    ...(values.source ? { sources: values.source, backups: [] } :
      values.base ? {} : { sources: localSources, backups: localComparison, reportInvalidBackups: true,
        ignored: ['tools/map-system/out/mb-round-snow-offline-1-1-idfix9/export/C&C_RNSFIXED.mix.old'] }),
  });
  console.log('Unique custom hashes across all scanned roots:', result.maps.filter((m) => m.classification === 'custom').length);
  console.log(result.counts);
}
