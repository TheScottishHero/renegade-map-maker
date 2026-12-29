# Setting it up

Step by step with a free AI on your own PC: [START-HERE.pdf](START-HERE.pdf).

On Windows, double-click `START.bat`: it does everything on this page and opens the map maker, where you pick your map from pictures. The steps by hand:

You need: C&C Renegade installed, and Node.js 22 or newer (nodejs.org). About 2 GB of free space.

1. Download this folder and open a terminal in it.
2. Say where the game is. That is the folder that holds the folder `Data`:

       node map.mjs setup game="C:/Program Files (x86)/EA Games/Renegade"

   It writes the place into `config.json`, takes copies of what it needs out of your game into `data/`, and checks everything. The game itself is only read. `"ok": true` means ready.
3. Make a map: `node map.mjs make "snowy pass with a lab" name=firstmap`

Moved the game? Change `gameFolder` in `config.json`.

## To play a map

Copy `output/maps/<name>/with-base-spawns/C&C_<Name>.mix` into the game's `Data` folder and start a LAN game with it. Keep the file name.

## With an AI

- **Claude or another AI with a terminal**: open this folder in it and say what map you want. It reads `CLAUDE.md` or `AGENTS.md` by itself.
- **A free AI on your own computer**: install Ollama, then `ollama pull qwen3.5:9b`, then `node map.mjs ask "<what you want>"`. Nothing leaves your computer. LM Studio, llama.cpp, Basalt and others with an OpenAI-style address work too. Another address or model: `localAi` in `config.json`.

## If setup says no

| It says | Do |
|---|---|
| the game was not found | give `game="<folder>"` |
| there is no always.dat in ... | that is not the folder that holds `Data` |
| the game lacks files the map maker needs | the names are in `lacking`: repair the game's installation |
