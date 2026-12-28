import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../updateforclaude/', import.meta.url);
const watch = [
  ['B2611280950nv', 'REV-28961', 'Lush forest review'],
  ['B26112809509w', 'DEV-28962', 'Grand Valley approach'],
  ['B2611280950cm', 'RES-28963', 'Snow tracks'],
  ['B261128095063', 'SYS-28964', 'Game status and refill'],
  ['B2611280953n4', 'DEV-28965', 'Wide Snow Valley'],
];

export function publishCycleWatch() {
  const files = ['queue/CYCLE-WATCH.md'];
  const rows = ['# Renegade cycle watch', '', 'Updated (UTC): ' + new Date().toISOString(), '',
    '| Task | Work | State | Lane | Attempts | Report |',
    '|---|---|---|---|---|---|'];
  for (const [board, id, title] of watch) {
    const boardUrl = new URL('hub/boards/' + board + '.json', root);
    const report = ['reports/local/' + id + '.md', 'research/' + board + '/' + id + '.json'].find(path => existsSync(new URL(path, root)) && readFileSync(new URL(path, root), 'utf8').trim());
    let task;
    let state = 'Board unavailable';
    try {
      task = JSON.parse(readFileSync(boardUrl, 'utf8').replace(/^\uFEFF/, '')).tasks.find(item => item.id === id);
      state = task?.state ?? 'Task missing';
    } catch (err) {
      state = err.code === 'ENOENT' ? 'Board missing' : 'Board unreadable';
    }
    const ready = Boolean(report);
    if (ready) files.push(report);
    rows.push('| ' + [id, title, state, task?.lane ?? '-', task?.attempts ?? '-', ready ? '[Open output](' + report.split('/').pop() + ')' : state === 'done' ? 'Missing output' : '-'].join(' | ') + ' |');
  }
  const target = fileURLToPath(new URL(files[0], root));
  const temp = target + '.' + process.pid + '.tmp';
  writeFileSync(temp, rows.join('\n') + '\n');
  renameSync(temp, target);
  return files;
}
