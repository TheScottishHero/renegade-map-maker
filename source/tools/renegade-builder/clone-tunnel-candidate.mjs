// Create a fresh local-model design for a measured tunnel floor repair.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [source, target, tunnel, value] = process.argv.slice(2);
const margin = Number(value);
if (!/^[a-z0-9][a-z0-9_-]*$/i.test(source ?? '') || !/^ollama-[a-z0-9][a-z0-9_-]*$/i.test(target ?? '') ||
    !tunnel || !Number.isFinite(margin) || margin < 0.3 || margin > 1) {
  throw new Error('Expected <source stem> <new ollama-stem> <tunnel name> <cut floor margin from 0.3 to 1 m>');
}
const design = JSON.parse(readFileSync(join(import.meta.dirname, 'designs', source + '.design.json'), 'utf8').replace(/^\uFEFF/, ''));
const selected = (design.terrain?.tunnels ?? []).filter(item => item.name === tunnel);
if (selected.length !== 1) throw new Error('The named tunnel must exist exactly once in the source design');
const before = selected[0].cut_floor_margin ?? 0.3;
selected[0].cut_floor_margin = margin;
design.terrain.floor_volume_audit = 'strict';
const path = join('designs', target + '.design.json');
writeFileSync(join(import.meta.dirname, path), JSON.stringify(design, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ path, source, tunnel, before, cut_floor_margin: margin }));
