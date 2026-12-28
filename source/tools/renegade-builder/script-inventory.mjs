import { closeSync, existsSync, readFileSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('../../', import.meta.url);
const rows = [];
for (const [dir, extension] of [['ollama-package/work/', '.ps1'], ['tools/renegade-builder/', '.mjs']]) {
  for (const entry of readdirSync(new URL(dir, root), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(extension)) continue;
    const path = join(dir, entry.name).replaceAll('\\', '/');
    const fd = openSync(new URL(path, root), 'r');
    const buffer = Buffer.alloc(4096);
    let count;
    try { count = readSync(fd, buffer, 0, buffer.length, 0); } finally { closeSync(fd); }
    const lines = buffer.subarray(0, count).toString('utf8').replace(/^\uFEFF/, '').split(/\r?\n/, 3);
    const header = lines.some(line => /^\s*(?:#|\/\/|\/\*|<#)/.test(line));
    rows.push({ path, header, line: lines[0].slice(0, 140).replaceAll('|', '\\|') });
  }
}
rows.sort((a, b) => Number(a.header) - Number(b.header) || a.path.localeCompare(b.path));
const md = ['# Script inventory', '', '| File | Header comment | First line |', '|---|---|---|',
  ...rows.map(row => '| ' + row.path + ' | ' + (row.header ? 'yes' : 'no') + ' | ' + row.line + ' |'), ''];
const target = new URL('updateforclaude/reports/script-inventory.md', root);
const content = md.join('\n');
if (!existsSync(target) || readFileSync(target, 'utf8') !== content) writeFileSync(target, content);
console.log(rows.length + ' scripts inventoried');