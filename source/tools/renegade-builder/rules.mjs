// rules.mjs: the owner's building rules, read from jobs/RULES.md so every AI tool is told the same ones
import fs from 'node:fs';

export const RULES = fs.readFileSync(new URL('jobs/RULES.md', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
