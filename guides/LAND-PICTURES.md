# Pictures for the main screen

Each land on the main screen has its own picture in `pictures/lands/<land>.jpg`. The AI on this computer makes them; a second pair of eyes checks them.

## Do this for one land

1. Take a finished map of that land, one that passed all its checks. None there? `node map.mjs make "<the land and one big thing>, with the old textures" name=<new name>`. "With the old textures" matters: pictures of a texture pack may not go into the package.
2. `node map.mjs landpicture "<land>" map=<name>`. Lands: snow, desert, valley, jungle, volcano, city, tiberium, factory, town, village, moor, fortress.
3. The program walks round every place of the map with a small trial camera and keeps the 8 best: a strip of sky, nothing before the lens, much to see. It throws out a hole, the dark, one colour, and what looks like another land. The AI marks the rest out of 40: does it show the land, is there something worth looking at (counts double), is it clear.
4. **Cross-check.** Open the best three in `output/land-pictures/<land>/` and answer for yourself:
   - Would somebody who sees only this picture name the land?
   - Is there one big thing, with ground and sky round it? One crane in an empty field is a poor picture.
   - Is anything cut off, in the air, or streaked with bright lines?
   Two answers must agree: the marks and your own look. If not, take the next view, or another map.
5. `node map.mjs landpicture "<land>" map=<name> use=<view>`.
   A better view of your own? `use=<file.png>` takes that picture instead.
6. `node map.mjs landpicture check` must say `"ok": true`. It refuses two lands that show the same thing.

Known weak spot of the AI: it gives bare grass 10 for "shows the land", and likes a tree right before the camera. That is why step 4 is there. Of the last nine lands marked on 29 December its first choice held four times (tiberium, jungle, town, valley). The other five had a better view among the same eight. The marks sort out the bad ones; the last choice needs a second look.

Never copy one picture for several lands, not even for the time being.

## What makes a good one

| Land | The big thing |
|---|---|
| snow | a frozen lake, a bridge, a dish |
| desert | a canyon, a temple, oil pumps |
| valley | the stone cliff with grass over it, a waterfall, a farm |
| jungle | a lost temple between trees |
| volcano | black mountains, a launch pad |
| city | streets from above the roofs: `node map.mjs city "grand theft" name=<new name>`, not a wild map with ruins |
| tiberium | crystals that glow, a wreck |
| factory | a big works with chimneys, a reactor |
| town | a street with houses, a church |
| village | houses and a farm under green hills |
| moor | brown grass, a lonely ruin |
| fortress | the castle, whole |
