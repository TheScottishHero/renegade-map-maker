import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ownBreakdown } from '../map-lab/metrics.mjs';

export function checkBuildMetrics(mix, { run = execFileSync, reserve = dir => mkdirSync(dir, { recursive: true }) } = {}) {
  const name = 'ours_' + basename(dirname(resolve(mix))).toLowerCase();
  const dir = ownBreakdown(name);
  const lab = script => join(import.meta.dirname, '../map-lab', script);
  const command = (script, ...args) => run(process.execPath, [script, ...args], { encoding: 'utf8', windowsHide: true });
  reserve(dir);
  command(join(import.meta.dirname, 'mix-inspect.mjs'), resolve(mix), dir);
  command(lab('learn-maps.mjs'), '--measure-own', name);
  command(lab('measure-more.mjs'), '--own', name);
  return JSON.parse(command(lab('metrics.mjs'), 'check', name));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(JSON.stringify(checkBuildMetrics(process.argv[2])));
}
