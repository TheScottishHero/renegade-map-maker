// texture-log.mjs (7 Dec 2026, the owner: "ensure we are saving and logging textures so we can reuse them by the local AI").
// One tracked list, texture-log.json: what each texture is for and what the owner thought of it. Any AI reads it before picking a texture
// and adds to it after a verdict.
//   node texture-log.mjs                  everything
//   node texture-log.mjs bunker           textures for one use
//   node texture-log.mjs add <name.tga> <use|avoid> "<use1,use2>" "<note>"
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('texture-log.json', import.meta.url));
export const readLog = () => JSON.parse(readFileSync(FILE, 'utf8'));
export const forUse = (use, log = readLog()) => Object.entries(log.textures).filter(([, e]) => e.verdict === 'use' && e.uses.includes(use)).map(([name]) => name);

export function record(log, name, verdict, uses, note, date = new Date().toISOString().slice(0, 10)) {
  if (!/^[\w\-+.]+\.tga$/i.test(name)) throw new Error('texture name must end .tga: ' + name);
  if (verdict !== 'use' && verdict !== 'avoid') throw new Error('verdict must be use or avoid');
  if (!note) throw new Error('say why in the note');
  log.textures[name.toLowerCase()] = { verdict, uses, note, date };
  return log;
}

if (process.argv[1] && /texture-log\.mjs$/.test(process.argv[1])) {
  const [first, ...rest] = process.argv.slice(2);
  if (first === 'add') {
    const [name, verdict, uses = '', note = ''] = rest;
    writeFileSync(FILE, JSON.stringify(record(readLog(), name, verdict, uses.split(',').filter(Boolean), note), null, 1) + '\n');
    console.log('logged ' + name);
  } else {
    for (const [name, e] of Object.entries(readLog().textures)) if (!first || e.uses.includes(first)) console.log(`${name.padEnd(20)} ${e.verdict.padEnd(6)} ${e.uses.join(',').padEnd(30)} ${e.note}`);
  }
}
