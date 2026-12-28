# Adding textures, presets and rules

After every addition: `node map.mjs test`, then make one map and look at its pictures.

| What | Where | How |
|---|---|---|
| A texture | `textures/` | Put in a `.dds` or `.tga` picture, sides 64 to 1024 (each a power of two), a new name of at most 27 letters. Run `node map.mjs setup`. It travels inside every map that uses it |
| A ground made with it | `presets/grounds.json` | under `grounds`, a look, then a name: `"desert": { "my sand": { "ground": "mysand.tga" } }`. Always write `.tga`, also for a `.dds`: that is how the game asks for it. Parts: ground, dirt, gravel, rock, caveFloor, caveRock . Then write its name in `presets/real-life.json` too, under `looks`, the look, `grounds`: maps take turns through that list, and a ground that is not in it is never used |
| An idea for a map | `presets/ideas.json` | copy an entry |
| A scene or room | `presets/structures.json` | copy an entry; `node map.mjs structures guide` writes the guide again |
| A big place, a ground plan, a theme | `presets/places.json`, `shapes.json`, `themes.json` | copy an entry; look at a plan with `node map.mjs routes <shape>` |
| A rule: what fits which theme | `rules/theme-fit.json` | one list for each look |
| A rule: doors, roads and solids of the bases | `rules/base-*.json` | measured from the game: change them only when a measurement was wrong |
| What to do when a check fails | `rules/fixes.json` | one entry for each check |
| A lesson | `guides/LESSONS.md` | what went wrong, the real cause, the fix |
| A new object | `source/tools/renegade-builder/cool-*.mjs` | `AGENTS.md`, "Adding things" |

Only add pictures you made or may share. Never put a game file in this folder.
