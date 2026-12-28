import fs from 'node:fs';
import path from 'node:path';

export function publishMap({ outputRoot, name, buildDir, designFile, now = new Date() }) {
  const mixSource = path.join(buildDir, 'C&C_Peniswar.mix');
  if (!fs.existsSync(mixSource)) return null;

  const maps = path.join(outputRoot, 'maps');
  const sources = [
    [mixSource, 'C&C_Peniswar.mix'],
    [path.join(buildDir, 'build-log.txt'), 'build-log.txt'],
    [designFile, `${name}.design.json`],
  ];
  const mixSize = fs.statSync(mixSource).size;
  const info = latest => `Name: ${name}\nUTC: ${now.toISOString()}\nSource build folder: ${buildDir}\n.mix size: ${mixSize} bytes${latest ? '\nLatest: yes' : ''}\n`;
  const fill = (dir, latest) => {
    fs.mkdirSync(dir, { recursive: true });
    for (const [source, file] of sources) fs.copyFileSync(source, path.join(dir, file));
    fs.writeFileSync(path.join(dir, 'INFO.txt'), info(latest));
  };

  fill(path.join(maps, name), false);
  const temp = path.join(maps, `.latest-${process.pid}-${Date.now()}`);
  const latest = path.join(maps, 'latest');
  try {
    fill(temp, true);
    const backup = path.join(maps, `.latest-old-${process.pid}-${Date.now()}`);
    if (fs.existsSync(latest)) {
      fs.renameSync(latest, backup);
      try { fs.renameSync(temp, latest); }
      catch (error) { fs.renameSync(backup, latest); throw error; }
      fs.rmSync(backup, { recursive: true, force: true });
    } else fs.renameSync(temp, latest);
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
  return { folder: path.join(maps, name), latest, mixSize };
}
