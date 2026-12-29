# A whole city

`node map.mjs city "grand theft" name=<new name>` designs, builds and checks a city in under a minute. `map=C&C_<Name>` gives the finished file exactly that name.

The city is 816 x 338 m: a base at each end, twelve blocks for each team, a river in the middle with two bridges for tanks, and a road tunnel under the river. The program draws streets, pavements, crossings, tram rails, street lights and traffic lights. It also puts down the cars people can drive, wrecks, guns to man and power-ups. **You only say what stands in each block.**

## Plan your own city, step by step

1. Open `presets/cities.json`. Copy the whole of `"grand theft"` and give the copy a new name.
2. Change `says` (one sentence) and `time` (`day`, `dusk`, `night`).
3. Go through the blocks. Rows: `top`, `north`, `south`, `bottom`. In each row: `A` by the river, `B`, `C` by the base. `west` is GDI, `east` is Nod.
4. For each block choose `is`, and write names from `node map.mjs structures` in `shops`.
5. `node map.mjs city "<your city>" name=<new name>`. Read `ok`. If it is false, read `why` or run `node map.mjs explain <name>`.
6. `node map.mjs pictures <name>` and look.

| `is` | What it is | Shops that fit |
|---|---|---|
| `shops` | shops round the edge, towers behind | 10 in north and south, 5 in top and bottom |
| `square` | town hall, fountain, benches | none |
| `park` | trees, playground, bandstand | none |
| `site` | half-built block people can walk up, crane, bulldozer, digger, roller, mixer | none |
| `battle` | wrecked tanks, a crashed helicopter, ruins | 4 |
| `garage`, `carpark`, `works` | fuel station, parked cars, a factory yard | works 4 |
| `market`, `church`, `mosque`, `station`, `hospital`, `school` | that place with what belongs to it | 5, 5, 3, 2, 2, 1 |

## How to think

- **Give both teams the same weight.** Different shops are fine. A park against ten shops is not: shops are cover.
- **Block `south A` decides the game.** Give it the same kind on both sides.
- **Use a shop once in each half.** Two shoe shops look like a copy.
- **Towers behind shops, never in front.**
- **Everything costs drawing work.** The check "light enough to draw" stops a city that is too heavy. Then take out shops with many small things (shoe shop, book shop, flower shop) before you take out streets.

## Small bases

A design with `"base": "small"` has three buildings for each team: Power Plant, Refinery with its Tiberium right behind it, and Barracks or Hand of Nod. The base entrance is guarded by two guard towers (GDI) and two turrets (Nod). There is no Weapons Factory, Airstrip, Obelisk or Advanced Guard Tower. The harvester has a spawner of its own (`small-base.mjs`), because without a factory the game has nowhere to build one. Vehicles are found in the streets.

## Where players come to life

Always inside the buildings of their own base: Power Plant, Refinery, Barracks or Hand of Nod. Never in a shop, a street or the yard. The program does it, and `check-spawns.mjs` refuses a map with a start point anywhere else.

## Power-ups at random

`City_Supplies` (health, armour, ammunition), `City_Weapons` and `City_Surprise` are in `small-base.mjs`. The game draws **what** comes from the list each time. It chooses **where** by itself: the place of that spawner that is furthest from the nearest player. So give a spawner several places far apart, in shops and in the street, and it moves about. All places of one spawner stay in one half, and both halves get the same number.

## A lighter city

`node map.mjs city "grand theft light" name=<new name>`. In `presets/cities.json` it is one line: `{ "of": "grand theft", "light": true }`. It keeps at most two shops side by side and every second parked car, tree and flower bed. At its fullest place it has a sixth less to draw. The same line works for a city of your own.
