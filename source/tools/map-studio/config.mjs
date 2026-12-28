// config.mjs (28 Dec 2026): what differs from one computer to the next stands in config.json, never in a script. config.example.json explains each line
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
export const CONFIG_FILE = fileURLToPath(new URL('../../../config.json', import.meta.url)), EXAMPLE = fileURLToPath(new URL('../../../config.example.json', import.meta.url));
const EMPTY = { gameFolder: '', localAi: { address: 'http://localhost:11434', model: '' } };
export function readConfig(file = CONFIG_FILE) {
  if (!fs.existsSync(file)) return EMPTY;
  let c; try { c = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { throw new Error('config.json cannot be read: ' + e.message + '. In a Windows path write / or \\\\ and not a single \\'); }
  return { ...EMPTY, ...c, localAi: { ...EMPTY.localAi, ...c.localAi } };
}
export function saveGame(folder, file = CONFIG_FILE) { const c = fs.existsSync(file) ? readConfig(file) : JSON.parse(fs.readFileSync(EXAMPLE, 'utf8')); c.gameFolder = folder.replace(/\\/g, '/'); fs.writeFileSync(file, JSON.stringify(c, null, 2) + '\n'); }
// what a person sets in the window. Everything else in the file stays as it is
export function saveSettings({ gameFolder, address, model } = {}, file = CONFIG_FILE) { const c = JSON.parse(fs.readFileSync(fs.existsSync(file) ? file : EXAMPLE, 'utf8').replace(/^\uFEFF/, '')); c.localAi = { ...EMPTY.localAi, ...c.localAi }; if (gameFolder !== undefined) c.gameFolder = gameFolder.replace(/\\/g, '/'); if (address !== undefined) c.localAi.address = address; if (model !== undefined) c.localAi.model = model; fs.writeFileSync(file, JSON.stringify(c, null, 2) + '\n'); return c; }
