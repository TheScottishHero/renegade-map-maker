# Changes

## 1.1.0 (28 December 2026)

- **A map from a drawing.** `ask "..." picture=plan.jpg`: an AI on your own computer that can see reads the plan, the program turns it into metres, builds the map and says what is as drawn and what is not. `drawing` only looks. Plans can be corrected or written by hand.
- Sides that answer each other turned half round (blue Tiberium north for one team, south for the other) by the lake.
- `guides/THINK-LIKE-THIS.md`: how Claude thinks from a drawing to a map, written down for any local AI.
- **The check of the spawn points is real now.** The old one could not fail. Every point must be in the level, on a floor, with room to stand; every building of both teams needs three; Nod's airstrip crew comes to life in the control tower, never on the runway.
- Review pictures show what stands on one side only, for both teams.
- `drawing exam`: any model takes a reading test: it reads the example drawings and gets points for what it saw, missed and made up. The reader also works with the small `qwen3.5:9b`.
- Ways into the ground by the lake: one stone for every wall, a straight top edge, no bare rock over the door, and level ground in front. A new fault, "the ground lies ... m high across the way into the ground", stops any map where it happens again.
- Every crystal lights its surroundings in its own colour, and blue Tiberium has blue ground.
- The check for holes in the ground follows the real ground, looks at the hills of both sides, and no longer takes the floor of a barn for a hole.
- Nothing is put down in the water, and boats, jetties and harbour things stand within 12 m of a real shore. Every plant is held against the finished ground of its own side.
- The report of a drawing no longer says "as drawn" of rivers, waterfalls or a hall that nobody drew, and says so when a frozen lake was asked for: the lake is open water.
- A drawn bunker in a city map is now a pillbox by the road (it was left out). No fir trees round a waterfall in a desert or a city.
- **Bases are plain.** Buildings, defences, a gate and lights. Cranes, racks, tanks and huts come into the yard only when a base style is asked for ("a repair yard base", `base=airbase`).
- The lake barn has a floor and no bushes in it; the corn store stands on a base of stone.

## 1.0.0 (28 December 2026)

First version as a package of its own.

- Set up from your own copy of the game with one command and one `config.json`. No game files are included.
- One sentence becomes a finished map: `node map.mjs make`, or `node map.mjs ask` with an AI on your own computer (Ollama, or any program with an OpenAI-style address).
- More than 30 checks on the finished file, automatic repair, and pictures of every place.
- Folders for guides, presets, rules, textures and tables, so more can be added: `guides/ADDING-THINGS.md`, `guides/UPDATING.md`.
- What was asked for and is not on the map is named by the program itself, not left to the AI.

Not known yet: how the maps play. No map made with this version has been played by people.
