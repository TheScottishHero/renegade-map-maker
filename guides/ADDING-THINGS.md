# Adding textures, presets and rules

After every addition: `node map.mjs test`, then make one map and look at its pictures.

| What | Where | How |
|---|---|---|
| A texture | `textures/` | Put in a `.dds` or `.tga` picture, sides 64 to 1024 (each a power of two), a new name of at most 27 letters. Run `node map.mjs setup`. It travels inside every map that uses it |
| A pack of pictures by other people | `presets/texture-packs.json` | names only, never the pictures: `guides/TEXTURES.md` |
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

## A building without drawing

Most shops need no drawing at all: they are one entry in `presets/buildings.json`. The first line of that file, `_about`, explains every word.

1. Copy an entry that comes close and give it a new name of two or three words.
2. Change `sign` (up to 8 letters), the materials, `storeys`, and the list `inside`. Each thing inside is `[what, x, y, turn, options]`.
3. Keep x -0.8 to 0.8 free from the door to y 2.3, or nobody gets in.
4. `node map.mjs building "<name>"`. `ok` must be true, `insideM2` above 20 and `trapM2` 0.
5. Open the three pictures. Ask of each thing: would I meet this in such a shop?
6. `node map.mjs structures guide` writes it into the guides.

If a word of the new name already calls up another building, add `"over": ["<the other name>"]`.

## A shop people can walk into

Only for a building that the list of furniture cannot make.

`source/tools/renegade-builder/cool-shops.mjs`. `front()` draws the whole building: door open, glass you can look through, neon sign. You give:

1. The word on the sign (letters that exist: A B C D E F G H I K L M N O P R S T U W Y; add a letter to `GL` as strokes).
2. The materials: `wall`, `pier`, `frame`, `trim`, `door`, `inner`, `floor`.
3. What stands inside. The floor is at height 0.16, the room goes from x -4 to 4 and y -0.2 to 5. Keep x -0.8 to 0.8 free from the door to y 2.3.
4. A lamp in `SHOP_GLOW`, and a preset with its words in `presets/structures.json`.

Then `cd source/tools/renegade-builder && node --test city-street.test.mjs`: it walks into every shop and looks through its glass. Look at a picture before you call it done.
