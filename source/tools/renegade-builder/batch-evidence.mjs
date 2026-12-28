import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const builder = fileURLToPath(new URL('./', import.meta.url));
export const root = resolve(builder, '../..');
export const readJson = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
export const config = readJson(join(builder, 'batch-signoff.json'));
export const evidence = join(root, 'tools/map-system/out/cx20-batch-signoff');

export function pipeline() {
  const home = process.env.MAPBUILDER_HOME || '//the-server/YourDrive/MapBuilder';
  const kit = join(home, '00-kit/stages.json');
  if (existsSync(kit)) return readJson(kit);
  return { kit: 'cx20-offline', order: config.stages.map(name => ({ name, script: `stages/${name}.mjs` })) };
}

export function fingerprint(list) {
  const hash = createHash('sha256');
  hash.update(JSON.stringify(list));
  const seen = new Set();
  function add(path, folder = root) {
    const absolute = resolve(folder, path);
    if (seen.has(absolute)) return;
    seen.add(absolute);
    const data = readFileSync(absolute);
    hash.update(JSON.stringify(path));
    hash.update(createHash('sha256').update(data).digest());
    if (/\.(mjs|js|cjs|ps1)$/.test(path)) {
      for (const [reference] of data.toString().matchAll(/(?:\.\.?\/)?[\w/-]+\.(?:mjs|js|cjs|ps1|json)\b/g)) {
        const parent = resolve(absolute, '..');
        const base = reference.startsWith('.') ? parent : builder;
        if (existsSync(resolve(base, reference))) add(reference, base);
      }
    }
  }
  for (const path of ['batch-signoff.mjs', 'batch-evidence.mjs', 'batch-signoff.json', 'mapbuilder.mjs', 'stages/signoff.mjs']) add(path, builder);
  for (const path of ['autofix-map.mjs', 'autofix-visual.mjs', 'autofix.mjs']) add(path, builder);
  for (const path of ['ollama-package/work/auto-runner.ps1', 'ollama-package/work/run-viewpoint-test.ps1',
    'ollama-package/hub/renegade-hub.mjs', 'ollama-package/agent/renegade-agent.mjs']) add(path);
  for (const stage of list.order.filter(stage => !stage.off && !config.excludedStages.includes(stage.name))) add(stage.script, builder);
  for (const name of [...config.templates, config.reference]) add(`tools/renegade-builder/designs/${name}.design.json`);
  add('ollama-package/work/build-maps.ps1');
  add('tools/game-data/catalog/blend-pairs.json');
  add('blend-photo-reference.ps1', builder);
  for (const photo of ['good-blend.jpg', 'square.jpg', 'square-2.jpg', 'rock-edge.jpg']) {
    const path = `updateforclaude/staging/cx13-tunnels/${photo}`;
    if (existsSync(join(root, path))) add(path);
    else hash.update(`missing photo: ${path}`);
  }
  return hash.digest('hex');
}

export function signoff(selector) {
  if (!existsSync(evidence)) return { pass: false, reason: 'no batch evidence' };
  const current = fingerprint(pipeline());
  const files = readdirSync(evidence).filter(name => name.endsWith('.receipt.json')).sort().reverse();
  for (const file of files) {
    const receipt = readJson(join(evidence, file));
    if (![selector, 'all'].includes(receipt.selector)) continue;
    if (receipt.status !== 'complete') return { pass: false, reason: `latest batch ${receipt.status}` };
    if (receipt.fingerprint !== current) return { pass: false, reason: 'builder, batch inputs or stage list changed' };
    if (receipt.maps.length < config.minimumMaps + 1 || !receipt.pass) return { pass: false, reason: 'latest batch missed its pass marks' };
    return { pass: true, reason: file };
  }
  return { pass: false, reason: 'no matching batch evidence' };
}
