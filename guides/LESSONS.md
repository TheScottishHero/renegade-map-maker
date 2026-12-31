# What went wrong before, and what fixed it

For any AI or person who changes the program. Read the row before you touch that part. To add one: what was seen, the real cause, the fix, the check that now catches it.

| Seen | Real cause | Fix | Caught by |
|---|---|---|---|
| Both halves of a map the same | one half was written and mirrored | `compose.mjs` makes west and east apart (`half`, `joinHalves`) | `halves-check.mjs` |
| A step in the ground on the middle line | each half had its own hills there | within 34 m of the middle the east takes the west's height (`N.join`) | `halves-check.mjs` |
| Hard zig-zag line on the middle line | each half mixed its pictures alone | `networkMeshes` copies the west's mix, point for point | `ground-joins.mjs` |
| Crack high in the mountain on the middle line | one half skipped hidden triangles the other drew | nothing is skipped within 40 m of the middle | `halves-check.mjs`, `cracks` |
| Snow against dark rock looks jagged | one 4 m triangle went from white to dark | rock is spread over 7.5 m on snow, 5.5 m on sand (`SPREAD`) | `blend-score.mjs` |
| Smeared cliff pictures | three rock pictures covered each other | each gets the share that is left (`looks`) | `texture-joins.mjs` |
| Daylight rocks on a night map | the darkening step refused most models and only wrote a line in the log | it now also renames the click box and animation; borrowed parts stay | `theme-check.mjs`, `tooBright` |
| A city without a street | the cave took the only spot | in a city the street is placed first | `askedButLeftOut` in the answer |
| Waterfall maps never passed | the water sheet was judged as ground | water is left out, the rock behind it is judged | `sound-check.mjs` |
| "Infantry cannot get to the Power Plant" on a good map | the check began inside a bunker | it begins on open ground | `siege-check.mjs` |
| Pointed tips in the ground | two hills met in a point | `rollGround` keeps the old ground there | `peak-check.mjs` |
| Rock pattern jumps at a cavern roof | wall and roof counted from different heights | the wall starts from the roof's own picture | `texture-joins.test.mjs` |
| Old tests failed though maps were better | they compared with a recording from before a repair | recorded again, and they now also test the thing that matters | `test-baselines/` |
| "They seem to be open", every map one square field | roads 50 to 80 m wide ran into each other: 68 % open | roads 14 to 26 m wide with arenas (`presets/shapes.json`), rock between them | `routes-check.mjs` |
| Two paths into the base meant nothing | the hill in front of the base could be walked over anywhere | a sheer rampart with a gate, a tunnel and a back road (`RAMPART`) | `routes-check.mjs` |
| The same square road behind every base | one fixed road for all shapes | each shape has its own (`back`) | look at the picture |
| Smeared rock where a cliff turns a tight corner | the picture was chosen point by point, the triangle faced another way | that triangle takes the picture that faces it (`turned` in `network-map.mjs`) | `texture-joins.mjs` |
| The local AI's maps kept failing on "too open" | its helper asked for something big on every card | the biggest places nobody asked for are left out early, and the report says so (`compose`) | `routes-check.mjs` |
| "It would reach over the middle line", and no place at all on one side | the first spot was tried, then it gave up | that spot is passed over for the next one (`allowed` in `addPlaces`) | "the east half has no place of its own" |
| "Did not finish" for every layout | too many maps made at once | make at most two at once; a layout also takes less than half the time now | `node map.mjs explain <name>` |
| Bridge, towers and walls lit like day on a night map | built pieces give off their own light, and nothing darkened them | those outdoors are darkened (`outdoorPieces`); rooms and cave pieces keep their light | `theme-check.mjs` reads the real colours |
| A change to the builder did nothing | `peniswar-build.mjs` holds a stray byte, so `grep` skips it and shows the old `footing-candidate` copy | search with `grep -a`, change `peniswar-build.mjs` only | prove a new check on an old, bad map first |
| "pickup stacking": a good layout that could not be built | big places covered every bend, the only spots tried for weapons | spots along the roads are tried too (`layRoads`) | "fewer than three places a side" |
| Tunnels with bare walls, a post in a doorway, posts hanging in the air | the fittings did not know which way a tunnel runs, how deep its floor is or how high its roof is | all three are worked out per hall (`cave-dress.mjs`) | `cave-dress.test.mjs`, "every kind of passage" |
| A tank cannot get in by a way that looks open | a steep bank or a tree at the tunnel mouth | levelled and cleared (`layRoads`); each way is driven on its own | `tank-ways.mjs`: two tank ways and an infantry tunnel, or the layout is refused |
| Different maps looked the same from above | one rectangle, one course for the wall and one way round big places for all of them | tall shapes, three walls (`WALLS`), three ways round (`ROUNDS`) in `compose.mjs` | `studio.test.mjs`, "outlines" |
| The local AI never used the newest ideas | its list was cut at 6000 letters | shorter list, more room (`ROOM` in `ask-agent.mjs`) | "sees every idea" |
| Pointed snow cones in the middle of a canyon | a road and its mirror image ran 20 m from the middle line, leaving a sliver between | keep a road on the line, or at least 40 m from it | look at the picture |
| A square stub of rock outside the map | the middle 80 m were always drawn | left out when neither half needs it (`networkMeshes`) | `halves-check.mjs` |
| Tan rocks on blue night ground | objects were dimmed evenly, the ground is lit blue | `HUES` in `tint-names.mjs` | "colour of the moonlight" |
| Base tunnels and gates looked alike on every map | one bare-rock tunnel and one gate | four built styles each, chosen by wish or seed (`realism.mjs`) | `realism.test.mjs` |
| A tunnel front "9 m into the ground" | the check measured the hill it is built into | built pieces are judged where they touch the ground, fronts at their opening (`realFooting`) | "hangs or is buried" |
| Hardly anything beside the roads | one scene was tried at a time, and one that fitted nowhere kept the rest away | every scene is tried at every spot (`field-dress.mjs`) | `beside_the_roads` in the answer |
| A piece stood right for one team and in the hill for the other | a turned twin covers slightly different ground | both are looked at together (`ok` in `realism.mjs`) | `mission-footing.mjs` |
| A layout took four minutes | slow distance sums, asked for millions of times | same answers to the last bit, three times as fast (`segDist`, `rectDist`) | compare heights before and after such a change |
| City tunnels had a black floor with red spots | the theme's floor picture was a lens flare | real floor tiles (`themes.mjs`) | "painted with a glow" |
| One shape failed every time in one theme, always at the same spot | a cliff made for the usual map size crossed the back road of a tall map | the cliff ends at its own plot (`setShape`), and a spike is brought down (`N.blunt`) | the same fault on every seed means a cause in the program, not bad luck |
| A gap under a city house | a hill had grown into it | such houses are left out on both sides (`clearHouses`) | "a house inside a hill" |
| Lamp posts dark at night | the whole post was darkened | its glass keeps its light (`glassMesh`) | "one lit glass" |
| Pictures showed a hollow War Factory, no inside, no big door | the reader of object names did not know `#` and `^`, so the game's own interiors were skipped by the pictures and by every check that lists objects; the map itself had them | the names are read now (`list-static-objects.mjs`) | `whole-check.mjs` on every map: each building has its walls, its inside and its doors, and the doors touch the walls |
| A bench too near a hydrant, a skip too near a cabin | scenes were placed by eye | every pair of built pieces in a scene is measured | "a soldier fits, or there is no gap at all" |
| Tanks could not get between the Refinery and the Power Plant on any map | objects were kept off roads, but nobody drove round the buildings | an object is placed only if a tank still gets round every building it could go round before, and the harvester road has 4.5 m on each side (`yard-lanes.mjs`) | "tanks get round every building, harvester roads are clear", on every map |
| Tunnel walls were bare in some maps | a corner was tried at one spot, and a support post stood there | it is moved up to 4.5 m along, and the next kind is tried | `structures.caves_and_tunnels` in the answer |
| Things asked for were not on the map | groups could only stand right beside a road | what the wish names is placed on open ground too | `structures.askedButNoRoom` in the answer |
| Two pieces 0.9 to 1.1 m apart held a soldier fast | spacing was measured on the picture, not on the solid parts | the library is checked with the same measure as a finished map | `node map.mjs structures` |


## 27 Dec: a kitchen in a tunnel (the owner: "it be in a house or the castle")

- Fault: every room scene was marked for caves, so a word like "canteen", or no word at all, put stoves, tables and beds on a cave floor.
- Fix: `cool-homes.mjs` has houses you walk into (cookhouse, bunkhouse, wash house, castle keep). `inside` lists the furniture, so one object holds the whole room. The same word brings the house that suits the land (`called` in `structures.json`).
- Command, radio, briefing, armoury, guard, hospital and laboratory stay under the rock, and stand in a room with floor, walls and lamps (`rooms` in `structures.json`, shells in `cool-wonders-3.mjs`).
- Rule: `ROADMAP.md`, part 1. The test "home rooms are in houses" guards it.

## How to work

1. Read the exact fault: `node map.mjs explain <name>`, then `logs/<name>/checks.log`.
2. Go to that spot in the finished map and find out why. Do not guess.
3. Fix the cause in the program, not in one map.
4. If a check was wrong, prove it with a picture or a measurement before you change it.
5. When a step can be skipped without anyone noticing, add a check for it.
6. Run `node map.mjs test`, then make one map in each look.
7. Look at the picture. A pass is not the same as good.

See a finished map from any side (in `source/tools/renegade-builder`):

    node look.mjs <name> ../../../output/maps/<name>/C&C_<Name>.mix out.png 0,-200,110 0,20,5

## 27 December: reasons, pictures and joined tunnels
- the owner: things must stand where they make sense, not to fill ground. Groups used to land in the base yards because any open spot counted. Each one now has `needs`, tested against the real map, and none of a half's own groups stands inside a base.
- the owner: look at every picture. It caught two missing textures (pink), a four-poster bed in a sick bay, and a support post in a doorway. No check had seen any of them.
- Doors side by side in front of a hall inside a cliff leave sheer rock between them: that is how a gallery gets an open side with real pillars.
- A roof under open ground needs no hill. Raising one over it (as for the old caves) buried the way in.
- Linking tunnels with straight walks of 170 m broke an old rule of the owner's (too long to resurface). Links over 95 m now need a way up, or they are not made.
- Lockers stood with their doors to the wall. Four of the game's 66 objects in the library have their front on the back or the side; `FRONT` in `structures.mjs` turns them. Draw a new object from all sides before using it.
- The hole check put its camera inside a 44 m mountain and reported sky. The camera is now lifted above the ground. It still finds every hole cut on purpose. No view is skipped.
- Night maps were almost black underground: the lamps now let in only part of the night's blue.
- The gallery had slits beside its pillars: the ground there crosses the floor and roof lines inside one wall. Such a wall is now split at each crossing (`wall` in `network-map.mjs`), and a test guards it.
- An ordinary wish with a sunken court failed on every try as too open. The limit stayed. On 26 shapes only five leave room for so wide a place (`ROOMY` in `studio.mjs`); `make` now uses those for it, and tries them by itself when everything else is too open.
- The package did not start on a new computer: a new import read the game data before `setup` had linked it. A test now runs help and setup in a folder without the data.

## 27 Dec 2026: the crashed ship, thick walls, honest pictures

- Curved faces of the ship were inside out: corners go round the face as seen from the side that is drawn. Only a picture shows this; every check passed.
- The picture tool left out any face with a corner behind the camera, so rooms looked open to the sky. It cuts the face at the camera now (`house-view.mjs`).
- Every built piece is looked at along thousands of lines (`node source/tools/renegade-builder/piece-gaps.mjs <piece>`). It found real gaps in the ship, a hut, a girder and signs that no other check saw. A new piece with rooms also goes into `INSIDE` there.
- A link between tunnels came up inside a base, behind the defences. It may not any more (`join-up.mjs`).
- Fire, smoke, steam and light come by themselves on every map (`effects.mjs`): camp fires burn, wrecks smoulder, pipes and coolers steam, and lamps and fires light the ground (lamps only at dusk and night).
- A flame must be IN or ON the thing that burns. Loose flames on open sand looked like floating bits. Old smoke from a wreck that was long gone was on every map; `effectFaults` now refuses an effect that belongs to nothing.
- An effect has no shape, so "stand it on its lowest point" gave it no height at all. It now starts exactly where it is put.
- A wall of one height and one width along straight lines looks square however good the rock is. Vary the line, the thickness and the crest together.
- "With a lab inside it" means the ship's lab. A second lab took the room of the tunnel that was asked for (`expand.mjs`).
- A small model copies a ready idea word for word. The tool sends that back once and names what is missing (`ask-agent.mjs`).

## 27 Dec 2026: the lake valley, timber tunnels and floors under daylight

- **A big place must not lower the mountains round it.** The valley took 6 m off everything, so rock 12 m high became a hill people walk over and the map was 66 % open. Only the ground falls now (`floorDrop` fades out between 3 and 9 m height).
- **A place as big as the field draws its own ground.** Give the shape a `plot`: then the strokes decide what is open, not the whole rectangle.
- **A hard square on a floor has three causes.** Different texture, different brightness, different light colour. Print the numbers on both sides of the edge; do not guess. All three must be equal at the edge and fade from there.
- **What grows under a roof?** Not grass and not snow. A timber tunnel takes the trodden dirt of that country; in a desert the sand runs through.
- **Rails belong only where a side is open**, with the lit, smooth face to the inside (`rl-lightrail`). the owner does not want boards on a tunnel roof.
- **Look before you build.** Drawing a layout takes a few seconds, a build takes minutes. Bad stripes in the water, dark lamp glass and a pale rock were all found that way.
- **A lamp's glass must show the whole picture of the lamp**: 0 to 1 across each side, not metres.
- **Nothing under a bridge may be cut.** The builder cuts the ground away under every placed house. It did so under the bridges too and left strips of nothing in the river bed. Pieces that hang over something are named in `SPANS` (`lake-pieces.mjs`).
- **Rock that stands on a slope needs roots.** A waterfall made for flat ground showed its lower edge in the valley. It now goes 9 m further down there (`sink`).
- **A piece can be too low to block anyone** (a camp fire). Then it has no blocks, and "the lowest ground under it" came out as infinite. Always count its own spot too.
- **Measure how far an effect spreads before using it.** The camp fire flames stood 6 m from the camp fire. `particlesOf(name, [0, 0, 0])` gives every flame's place.
- **Steam also fits where a waterfall lands and over a chimney.** Nowhere else without a cause.
- **Which model wears which texture?** `node source/tools/texture-lookup.mjs <name>`. The lists come from https://onoes.uk/projects/texturedb/ ; the remade textures there need a login and their maker's yes.
- **How to make a centrepiece.** Copy the plan in `WONDER` (`wonder-pieces.mjs`): a tank road 10 m wide and 6.4 m high through the middle, a room on one side with a door to each team and one to the road, a ramp each side with a slope under 0.45. Only the look on top is new. Then: `piece-gaps.mjs <piece>`, a picture from outside and from every room, a kind in `deep-kinds.mjs`, a card and a place in `presets/`, a map in the land it belongs to.
- **The figures are a guide (the owner, 27 Dec).** Open ground: aim for 60 %, up to 65 % is only a note. Gaps, floating things, stuck players and blocked roads are never a matter of figures: those stay strict.
- **To mend one thing in a finished map, copy its design under a new name and run `build`.** `make` may choose other places. Twin Falls 10 is Twin Falls 8 with only the glow changed.
- **An answer remembered too early is wrong for good.** The cave floor asked how strong the road picture was before the rock pieces were known. Remember only what cannot change.
- **One plan, many looks.** Six centrepieces share the plan in `wonder-pieces.mjs` (`plinth` builds road, room, ramps and deck). A new one needs only its pictures and its crown. Give every land its own: temple (desert), dish (snow), foundry (industry), castle (green), reactor (waste, night), station (city).
- **A picture from one mission only** (such as `l01-brick`, M01) needs `from: 'M01'` on the piece, then the builder packs it. A quick preview shows it pink; the finished map does not.
- **A curved roof is easy to build inside out.** `piece-gaps.mjs` said 3817 lines saw through the station's glass vault: the faces ran the wrong way round.
- **New objects people remember** are in `cool-pieces.mjs`: missile, field gun, searchlight, tunnel borer, Tiberium extractor, specimen tank, meteorite, standing stone, ruined arch, fountain, lighthouse, windmill. Name their scene in the wish ("with a fallen meteor") and it is placed first; it still needs its reason (a lighthouse needs water).
- **One design, five lands.** `finishes.mjs` lays snow, sand or moss on every upward face that nothing covers, and chars the burnt version. Same size and foot, so a layout never changes. Never draw a snowy copy by hand.
- **A tube of no length gives numbers that are not numbers**, and the object silently never appears on a map. The test "new objects" and a look at `realSize()` find it.
- **Cloth that is bent** must fold the same way on both sides: use `two()` in `cool-draw.mjs`, or you see through it.
- **A hill on the back road closes the infantry tunnel.** The "mountain base" did it on two shapes; the rule in `compose.mjs` now covers all.
- **The name of a scene is no wish for a place** ("tunnel borer" is not "tunnel"): give a new scene `"whole_name": true`.
- **A tube with four sides stands on its corner.** For a square tower use `shaft()` in `cool-pieces.mjs`, or a carving on its front ends up on an edge.
- **One room in one place.** A cave preset with its own `room-WxL` keeps it: `fit-out.mjs` no longer puts a second room on top, which left a monitor and a mug in the air.
- **No needle hills.** A small patch between three roads became a cone 12 m high and 8 m wide beside the lake. Fill such a patch with a short stroke in the shape.
- **Look at a texture before you use it.** The game's lava picture is a splash on black: only its bright middle is used, and it glows at night (`GLASS` in `tint-names.mjs`).
- **A green Tiberium glow lies on the ground's own triangles.** A flat disc on a slope hung up to 1.75 m in the air and made the check call crystals sunk. Only the harvesters' level field still has its own patch.
- **The same fault in two maps comes from the recipe, not the map.** A barrel stood 3 m from a boulder in one cave entrance: moved in the recipe, gone everywhere.
- **Try a new place in every land, and with fewer words.** The lake worked in green only. In snow and desert: (1) the wish without the word "tunnel" gave a plain bridge instead of the lake, because "bridge" and "lake" scored the same: on a tie the named place wins; (2) the tank check sent tanks up the river banks: a road bridge is now driven over; (3) the hill of a second place stood on the back road: such a place is left out.
- **When a guess fails, let the check draw what it sees.** Widening 17 roads one by one changed nothing. A map of the ground the check could reach showed both causes at once.
- **A camp fire burns on its logs.** A real-life piece is placed by the middle of its outline and by its foot; its flame, steam and lamp are measured from its own zero. `zero()` in `effects.mjs` turns one into the other. Half a metre looks wrong at once.
- **Hundreds of objects need a rule for what belongs together.** With 340 designs one map could have held a moon rover, a catapult and a standing stone. Scenes now carry a `story`, a map tells one, and `senseFaults` reads the finished layout back. Rooms have a `dress`, so a brick mine gets no sleeping capsules. What burns or is hot gets no snow or sand on it.
- **The words of a wish that are no name still count.** "A mill and fields" matched no scene, so the village got a railway. `leans` in `structures.json` turns such words into a need (farm, water, street, mine) that is tried first.
- **Read what the game uses an effect for, not its name.** `e_perm_steam` is the puff of a bullet that hits a steam pipe (`surfaceeffects.ini`), 9 puffs and gone; for days it stood in our maps as "steam that never stops". The number `most` in the file says it: 0 lasts, anything else ends. Lasting ones: `e_whitesmoke1` (mist), `e_dsp_steam` (wisp), `e_dsp_fire` (torch), `e_tib_low-mist`, `e_volc-smoke`.
- **A harbour is a thing, not a land.** "A fishing harbour in green hills" became an industrial city because the word counted as much as a land.
- **A map without sound feels empty.** Until 27 Dec only the Tiberium field hummed. `sounds.mjs` now moves sound records out of the game's own maps (wave, loudness and reach as its makers used them) to things that make that sound; `heard-check.mjs` compares the finished file with the design. New kinds go in `SOUNDS` and `HEARD`, and only waves that some map of the game places.
- **Furniture needs a walking width too.** Two pieces 0.4 to 1.2 m apart trap a soldier; `_1.5` between them, or let them touch.
- **Two copies of the builder exist.** `peniswar-build.mjs` is the one that runs; grep needs `-a` on it, or it looks empty.
- **See that the program can do a task before you blame the model.** 27 Dec: three of four test tasks named a hospital, a wash room or a radio room, and the program dropped them without a word, because only the exact scene name counted. Plain words now work, and what does not fit is reported.
- **A check may be wrong too.** Smoke of a long kiln stood 5 m from its middle and failed as belonging to nothing. The check now reads the piece's own list instead of getting a wider limit.
- **A hole in a far hill was the picture, not the map.** The review pictures drew only 120 m, so a hill was cut into pieces. They now draw 600 m. Take a second picture before you change a map.
- **A hole in the ground is not an entrance** (the owner, 27 Dec). Every ramp was a slot with a grass edge, because the tunnel dresser skipped all halls without a roof. `way-down.mjs` now builds a house over a foot ramp and a wall, cap, posts and portal round a tank ramp or a court, all from the hall's own size. Look at an entrance from the field at eye height as well as from inside.
- **Measure the ride, do not guess it.** Every check passed, yet our roads were 14 m wide where the game's own are 18, with squeezes of up to 36 m. `tank-study.mjs` drives the finished file. It found a wild rock edge that ate 5 m off a road, stores on both walls of a tunnel, and huts in the lane.
- **Test the ruler too.** The first measure used a grid of 2 m, so a tunnel 10.5 m clear counted as 9, and every map seemed to have a squeeze of 55 m. Cut one slice through the finished map and count by hand before you change a map because of a number.
- **Infinity is within 6 % of Infinity.** GDI had no way for tanks to the middle of `castlehall`, and the fairness check passed it. Look for `Infinity` and `null` in the numbers of a check that says PASS.
- **Look for a fault as early as it can be seen.** Two halves that are copies were found after a build of ten minutes, though the layout alone shows it. The same measure now runs while the layout is made.
- **A place called by its whole name is that place.** "A sunken crossing" became a canyon bridge because "crossing" is a word of the bridges card.
- **A mound over a tunnel spills.** It filled the floor of a canyon beside it by 3 m. A link that would do so is not made (`buries` in `join-up.mjs`).
- **A time limit must count work, not the clock.** With several maps at once a good layout got half a processor and was thrown away as "did not finish". `run` in `studio.mjs` now looks at the load; four times the limit is still the end.
- **A camera has to look first.** One review picture in six showed the inside of a wall, so nobody saw the thing it was meant to show. `clearEye` in `pictures.mjs` goes round the thing until the view is free.
- **A small model drops words.** It built three maps without the hospital that was asked for, ten minutes each. `forgotten` in `ask-agent.mjs` compares the request with the wish before anything is built.
- **Try another spot before you give up a layout.** A side road cut through the hill of a tunnel and all three layouts failed. The placer now sees it and moves on. What does not fit is named in `askedButLeftOut`.

## 28 December: two faults only a whole map showed

- **A strip of sky beside the canal lock.** The builder takes the ground away under a floor. The bent underside of the lock gate, 30 cm down in the ground, was split into triangles and one came out facing up, so it was taken for a floor. Now a face below the ground is never a floor for our own objects (`ground-cut.mjs`, `mission-models.mjs`). When "open edge" names a spot, look first at which object stands there.
- **Roof pattern crosswise on a steep way down.** The length of a tunnel was counted only as far as its roof stayed within 1.5 m of the start, so a steep one seemed wider than long. Each step is now compared with the step before (`ceilingUv` in `network-map.mjs`). `shipinn2` went from 173 m of broken pattern to 104 m.
- Build one map with every new set of objects. The check of a single object found neither fault.
- **A lorry's nose in a way down.** The test for a free spot asked only about the middle of a thing. `reaches` in `field-dress.mjs` now takes its whole footprint.
- **Nobody was shown the bases.** The review pictures left out the tunnel fronts, the gate and the yards. `pictures` now has them ("tunnel front", "gate of the base", "yard of the base"): look at them on every map.
- **A test run that is stopped tells nothing.** `node map.mjs test` runs every test by itself, several at once: 8 minutes, not more than 17. A test that does not report back counts as failed.
- **A step 0.8 m high across every map.** The builder keeps 2 m of ground over a cave. A small tunnel buried under the field had only 1.2 m, so the field was lifted all along it, and tanks had to go round. It had been there on almost every map. No check saw it, because they read the ground from the design and not from the finished map. Now 0.6 m is enough over a buried tunnel (`lip` in `network-map.mjs`, test in `pit-wall.test.mjs`). A thin strip of rock in the snow or sand of a picture means a step: measure it.
- **A buried tunnel is not a wall.** The check of tank ways took a foot tunnel 5 m down for a wall on the field above and threw good layouts away (`tank-ways.mjs`).
- **Grey blocks in a red canyon.** The walls of an open pit now have the rock or the lining of their own tunnel (`pitWall` in `network-map.mjs`).
- **Look at a new tunnel from the inside before you build.** A hall for tanks that runs front to back must be 1.5 times as long as wide, or it is dressed across the way and a post stands in the opening.
- **A guard post is 16 m long and its doors 3 m deep.** A shorter room stays empty, and in a shorter door the walking check finds too little floor.
- **Give every hall its `dress`.** Without one the look is chosen by chance: a green Tiberium door stood in a grey tunnel.
- **Try the measuring tool on a known fault first.** The first count of these steps said 0 on a map where the step was plain to see. The tool was wrong, not the map.
- **A picture that is not in the game comes out plain grey.** `l02_ice.tga` and `l01-brick.tga` are named in the program but showed as flat grey on a sheet of samples. Look at a texture on such a sheet before you build a wall with it.
- **Fixtures and loose things do not share a wall.** A tunnel with kerbs, piers or drifts along both walls gets no loose stores (`fitted` in `fit-out.mjs`), or a drum stands in the kerb.
- **The name of a tunnel is not the land.** "A desert with an ice tunnel" became a snow map, because "ice" is a word for snow. `themeOf` now reads the land first.
- **A step of 2.8 m across the road in front of a tunnel.** The rounded shoulder of the hill over a tunnel, and the foot of its mountain, also lay across the road straight ahead of the opening. A tank could not get in, and between two such openings a player was caught ("a player can get stuck", 3000 to 5000 m2). The ground is now cut through straight ahead of every opening (`aprons` in `network-map.mjs`). 219 of 599 older designs have a step of 1.5 m or more outside some opening; they get the fix only when built again.
- **The same trap with the same size on different shapes comes from the place, not the shape.** Try an old shape first, before you draw the new one again.
- **Look at a new shape from the air, both halves together.** `routes` said ok to a paw that looked like a face.
- **Run the tests before you build a map with a new shape.** A shape that is too much like an old one fails there, and the map has to be built again.
- **Leave 1.5 m between two things in a scene.** Turned on a real map, a gap of 1.2 m came out as 1.05 m, and a soldier needs 1.1 m. Write `_1.5` between them in `rows`.
- **Why Twin Falls stuttered.** It drew 4,704 pieces and 649,374 layers (a layer is one triangle painted once); the game's own maps draw about 1,000 to 1,400 pieces and 21,000 to 32,000 layers. Nothing in our maps hides what is behind a wall, so in a tunnel and by the lake in the middle the whole map is still drawn. A third of the ground's layers were fully transparent, level ground lay in strips a hand wide, and the lake was three moving pictures on top of each other. It was not snow and hardly the effects: there were 11. `lighter-ground.mjs` joins and cleans the ground, `valley.mjs` has one layer of water, and `draw-work.mjs` checks every map. Bushes still cost ten pieces each: use few.
- **Water ran uphill.** With a scroll below 0 a picture moves to where its second number (V) grows. V must grow the way the water runs: down a fall, towards the edge in a stream. `water-flow.test.mjs` checks it. A still picture cannot show this: only the game or this test does.
- **A water tower in a doorway.** No check knew where the doors of the base buildings are. `rules/base-doors.json` has them all, read from finished maps, and `base-doors.mjs` keeps 6 m clear outside every door, and every tunnel and gate into a base. Every step that puts something down asks it.
- **Nothing small stands by itself.** One crate or one drum with nothing beside it goes, anywhere on the map. A place that is an area of its own (digger site, med bay) with its things round it is right. Generators and lamp posts may stand alone. Things for one building stand together.
- **No name twice.** Pieces of ground joined together got a name another piece had. The game finds a piece by its name, so one of the two could be missing. Only a test found it.
- **A dam holds water back.** It stands at the end of a lake. Diggers, rollers and mixers stand on a building site or in a mine, boats at water, watch towers and dug-in tanks on a height first (`belongs` in `presets/structures.json`).
- **Two things of round solids or off-centre models** may look apart in the plan and touch on the map: measure from the real middle, and let no solid be longer than what is drawn.
- **Tidying was the wrong answer.** the owner said three times that the bases had random things in them. Each time the heaps were moved beside a building, and they were still random. The cause was a list: every kind of base brought drum racks, tyres, notice boards and logs. Now `in_a_base` in `presets/real-life.json` says what may stand in a base: buildings and works, floors, lamps, generators. When someone says the same thing twice, look for the list it comes from.
- **A bush was ten pieces.** 57 bushes were 570 calls to the graphics card. `one-mesh.mjs` gives the map the same bush in one piece. When a map is heavy, count pieces, not only triangles.
- **Plants lean on something.** Behind a hut, along a wall, round a boulder: `planting.mjs`. Never before a door, on a road, in water or alone in the open. Both bases get the same.
- **Teaching a small model: do its sums.** qwen3.5:9b drew a good market stall with 12 cm gaps and could not close them in five tries. Now the program closes small gaps, scales what is a little too big, joins roads that nearly meet, and says exactly where a beam can rest. The idea stays the model's.
- **A form that lets a field out loses it.** Shapes came without their height until every number was asked for.
- **A pass is not sense.** The first practice run passed a fishing spot with a cooling tower and a lookout with a garden lantern. Asked thing by thing "would you meet this there?", the same model named each of them. Many small questions beat one big one; and look at the pictures.
- **Never import studio.mjs from inside a command.** It is still waiting for that command, so both wait for ever. Hand the function over instead (`drawShape`).
- **Clean the list before the first draft.** The word search offered a moon car for a fishing spot. The model now sorts the list first (15 things at a time: could this be in the photograph?), and coded names are told in plain words (`names` in `presets/workshop.json`). The third practice run passed 7 of the 8 tasks it finished: 3 of 3 objects, 2 of 3 scenes, 2 of 2 bases. The land and outline tasks of that run were stopped unfinished.
- **Nothing grows round what people shoot out of, or against what drives away.** A bush hid a pillbox's door and slits: its door is at the back. `LOOKS_OUT` and `MOVES` in `planting.mjs`.

## Changing a finished map (Hourglass, 28 December)

How it is done: `EDIT-A-MAP.md`. What went wrong on the way:

- **Light pictures lost their names.** Unpacking turned the `\` in `mp_hrglas+\28.dds` into `_`; 69 pictures would not have been found in the game. `unpacked()` puts the names back.
- **The unseen wall was forgotten.** A second scenery file (`_emis`) held the wall players walk against and the Barracks' wire.
- **Rock pulled three times as wide** behind the base, because the gap was opened only in the middle. Now it is spread over the whole cliff.
- **The floor looked wrong, and it was the picture.** Drawn without its upper layers, soft brown ground became hard patches, a palm became a bush and a tower floated. `map-look.mjs` draws layers, shadows and joints. When a person says a thing looks wrong, draw the original the same way first.
- **The repair pad would not have mended anything.** It looked right, but its zone and its definition were missing. A thing that must *do* something is checked by what the game needs for it, not by how it looks. The game's published source tells.
- **Only one side got the pad.** Asked for GDI, it left Nod worse off. When one base gets something, ask or say so at once, and test both bases with the same checks.
- **The old name inside the level file.** The game would have loaded the layout of the old Hourglass.
- **Towers put at the back**, read from two dots on a drawing. A defence belongs beside the main tower at the front. When a mark can mean two things, say which one was taken.

- **"Nod's two turrets are missing."** They were in the map all along. The picture tool drew the guard towers but not the turrets, so nobody could see them. Guns are objects of the level (`.ldd`), not statics: `map-look.mjs` draws both kinds now, the edit refuses a map whose turrets differ from the original, and a test counts them on both sides. When something is said to be missing, look in the file first: adding two more would have given Nod four.

## Teaching the local model (28 December)

- **It finds something odd where nothing is.** Asked which things do not belong, it named a machine gun at a lookout post and a road roller at a road repair. Without anything to compare with, it also let an office safe pass at a road repair. So two real misfits now stand among the things, it is asked twice, the second time in the other order, and only what is odd both times counts (`oddOnes`): 6 of 96 wrongly thrown out, none of 16 misfits let through.
- **A wrong verdict became a lesson.** "Does not belong at ..." was kept and told to it at every later task. What is odd at one place is right at another, so it is not kept any more.
- **Measure a question before changing it.** Two new wordings that sounded better were worse (41 and 30 right of 49, the old one 47).
- **"Add a repair pad to Field" was not seen as a wish for the original map**, and when the model stopped, the program told it to call `make_map`. `wantsOriginal` knows everyday words now, and for an original map with no ready change the program answers itself.
- **"Passed" is not "looked at".** The road crew with the office safe had full marks. Look at the pictures after every change to the marking.
- **The oil wells of the wish had no room, because scenes nobody asked for were put down first.** What the wish names is now placed before anything else (`dressField`).
- **A task marks only what its `must` names.** Two tasks asked for a security gate and nothing looked for it. Every thing in the request needs its own mark.
- **A "fuel stop" that was only a lamp post.** It stood 3 m from the middle line, in the way of its own mirror image, so both were cleared; the lamp and the name in the report stayed. Scenes keep 9 m from the middle line now, and a last look (`stillThere`) takes away what is left of an empty scene and reports only what stands there.
- **A bridge was asked for and none of the fifty pictures showed it.** Every big place under the open sky has its own picture now (`pictures.mjs`).
- **"A water tower" brought a waterfall, and no water tower.** The word "water" answered the card about water, and the tower only stood beside farms. Names of roadside scenes are taken out before the cards read the wish (`scene-names.mjs`), and a scene asked for by name may stand anywhere people pass.
- **A fuel station is pumps under a roof**, not a crate and a drum. Where the big one has no room, the scene has a `small` one.

## Maps from a drawing (28 December)

- **A check that cannot fail is worse than none.** `check-spawns.mjs` looked for open ground under people who are indoors, found 0 of 99 and passed. Break a good map on purpose and see the check say no before you trust it.
- **The hand-made map was less like the drawing than the program's.** Claude drew the west half and mirrored it, so blue Tiberium, the barn and both bunkers stood on the wrong side for Nod. Look for the twin of a thing before you design (`THINK-LIKE-THIS.md`, step 3).
- **"Missing" was a wrong search.** The mirrored bunker is called `rm-pillbox`. Look by place, not by name.
- **A model sees more with one question at a time.** The lake with a bridge across was missed until water had a question of its own.
- **The frame of the map is read too small**, as if it were only the bases. It is widened to hold everything that was seen.
- **"As drawn" was said of a field on the other end of the map.** The report compares the spot now, and every size of a drawn thing is tried on its own spot before another spot is.
- **Give each kind of answer its own scale.** `qwen3.5:9b` counts things to 100 and water to 1000 in the same reading. Each answer is scaled by itself.
- **Twins mark the middle best**: a field here and one there. A small model puts a lake 6 % beside the middle and still has every pair of fields right.
- **Test a model with drawings, not with one lucky picture**: `node map.mjs drawing exam`.
- **Stand in every way in.** From above, the tunnel by the lake looked odd; from inside it had three wall stones, bare rock over the door, a top edge in steps and 4 m of hill across the ramp. All checks had passed. Natural bumps are laid on every piece of ground that nobody levels, so level the ground (`drives`) in front of anything people walk out of.
- **A false alarm costs as much as a miss.** The hole check called the floor of a barn a hole, and a good map was built all over again.
- **"In the same valley" is not "at the water".** Mooring posts stood on dry grass 40 m from the lake and a hatch lay in the pool of a waterfall: all checks passed, the pictures showed it. A reason to stand somewhere needs a distance that a person would accept.
- **Do not credit yourself with what nobody asked for.** The lake valley always brings waterfalls and a hall. When they are not in the drawing the report calls them extras.
- **A base is a place to fight in, not a shelf.** Each thing in the yard had a reason and stood by the right building, and together they were clutter. Without a request the yard stays empty.
- **A city was a third too heavy, and nobody could see the reason.** A drawn shop is made of boxes, and many of their faces lie against something: the bottom of a tin on a shelf, the back of a cupboard. `unseen-faces.mjs` leaves those out, and gives small patches a picture the piece already uses. Measure which piece costs most (its triangles times how often it stands there) before taking anything off the map: 74 lamp posts cost more than a town hall.
- **Name a thing once.** Thirteen towers all said HOTEL. A sign that stands out belongs on one building in each half.
- **No factory, no harvester.** With only three buildings a base needs a harvester spawner of its own (`small-base.mjs`).
- **"At random" in the game means random things, not random places.** The game picks the place furthest from the nearest player. Give a spawner places far apart.
- **A test can see a trap that is none.** Steel bars on a pillar left no room to stand, so the floor there counted as a hole. Find out where the fault is before you change the building.
- **A pink object in a picture is not always a fault of the map.** The drawer could not read a packed .tga; the game can. Look the texture up first.
- **A door that is drawn open must lead somewhere.** The bar had a wall 1.4 m behind its door. Whoever draws a shop or a house draws the room too, checks it with `walkIn`, and uses `X.pane` for glass people should look through (`X.window` is dark glass that hides the inside).
- **Check what is in the finished map, not the list you meant to put in.** All 71 start points on the list were right. Two more, left over from the blank level, pointed into the middle of the map, and no check looked at them. Read the `.mix` back and judge every one it holds.
- **Leaving out faces nobody can see: be sure nobody can.** The first version called a face hidden when something stood close to it, and 184 pieces had slits you could look through. Now a face goes only when 25 sight lines from many places on it are all blocked. After any change to how pieces are drawn: `node map.mjs gaps`.
- **Blue squares on the overview, under the gate towers, are no holes.** The ground is cut away there on purpose, and the tower's own floor fills it. The overview does not draw the towers.

## Tiberium silos: a building the game did not have in these maps (29 December)

- **Say "tiberium silos" in the wish, and only then.** The program puts one in each base beside the Refinery. Never place one by hand anywhere else: it belongs to the Refinery.
- `cool-silos.mjs` draws it, `silos.mjs` makes it work. The walls must be named `MGSIL^...` or `MNSIL^...`: that is how the building finds its own walls (within 50 m).
- It is building type 12, not 3. With type 3 the game may take the silo for the Refinery and send the harvester to it.
- 500 health as every building. Its armour is that of a terminal (30), because C4 does only a tenth of its damage to the outer wall of a big building, and a silo has no inside to put it in.
- The ten frames of the light model are the ten stages of damage. Frames 5 to 9 are "no power" or "destroyed": lights out, dark windows, smoke.
- The silo stands as level with the middle of the Refinery as there is room for (`"level": true` in `structures.json`). The game turns Nod's Refinery round and does not mirror it: at one end, one team would stand by the round tank and get pipes, and the other would not.
- Pipes to the Refinery: only if a solid wall of it is within 20 m of the dome, 6 m above the ground or higher, and square to the pipe. No such wall, no pipes. The build says which: look for "Tiberium silos:" in `build.log`.


## Lines in the ground, and pictures that show the wrong thing (29 December)

- **Two checks said the ground was fine, and the owner saw lines.** Both read the design. The straight edge at every tunnel mouth was only seen when the finished file was read, with every picture, its fading and its light. A check must read what the player gets.
- **A check that reads half of a file raises false alarms.** With only the first picture of each piece it found 177 lines in a clean map. Before you mend 177 things, look at one of them.
- **Lines in a photograph can be the camera.** From inside a hill one sees the edges of its skin as bright streaks. `outside()` in `look.mjs` lifts such a camera out.
- **An average can look right while a piece is wrong.** At one tunnel corner the wall and the ceiling differed, their average was fine, and the line stayed. Measure each piece.
- **Mend one thing after the other.** Melting ground and rock together in one go pulled two points half a metre apart to different sides, and made new strips. First everything runs into the ground, then the rest melts.
- **The build counts what it placed** (`load` in its answer, `draw-work.mjs`): things, triangles, layers, in percent of the most we allow. Over 100% it takes the tufts and every second plant with its twin away and builds once more. Cover, roads, buildings and rooms stay. Our limits are far above the game's own maps (21,000 to 32,000 layers), so "light" does not promise a smooth game.
- **A building that is taken away leaves its roads behind.** On infantry maps the Airstrip's harvester road was given to the nearest building, so Nod's harvester was sent past the Hand of Nod and a tent there stood in its way. Now it drives from the empty yard, where it starts. Look at `routes.json` after any change to the bases.
- **New decoration costs drawing work.** Tufts pushed a full city over the limit. Street cities get none.
- **Grass grows in clumps, at the foot of a wall.** Single tufts spread evenly over a slope look like darts.
- **Never put a stand-in on the screen.** Four lands showed the city until their own pictures were ready, and the owner saw it first. `landpicture check` refuses that now.

## Teleporters: made from the game's own ladders (29 December)

- **The look is the blue ring gate (`rl-telepad`), always.** The owner chose it. Do not draw another pad.
- **Only when somebody asks.** "with teleporters": each half gets two pairs at most, base to middle, and middle (beside a tunnel if there is room) to the far flank across the map. Never more: the owner does not want a map full of gates. With harvester or tank gates only the first pair. The ground for the second pair is reserved before anything else is placed (`reservePads`). "with teleporters from the base to the castle": the gates stand there. The program places them last, on ground that is still free.
- **Run in, never press E (30 December).** A pair is four unseen doors, one for each face of each gate (`walk-gate.mjs`). A runner keeps his heading, so each door sets him down on the side he is heading for. In a soldier gate all three jumps come in one picture: with time between them a soldier falls from the sky and dies.
- **Vehicles need time, soldiers need a hop (30 December).** The game only notices in the next picture that a vehicle was moved. With all jumps in one picture a harvester hung in the air over its gate until it blew up. So the big gate (`tank-gate.mjs`) makes a small hop first, then goes up, across and down with three pictures between. Not more: it falls meanwhile, and must still end above the ground. A soldier's fall is counted from the hop, so he lives.
- **A closed door has solid blocks too, high in the sky (30 December).** The one that pushes down waits twice as high as the way across. One of them barred the way home for the harvester, which fell and blew up. The program now looks for a height where nothing is in the way (`restHits`), and the map check asks again.
- **After any change to a gate, watch both a soldier and a harvester go through it in the game.** What helps one can break the other.
- **The game sees the whole figure, gun included.** A soldier sets off a door 1.3 m before his body is there. The unseen lift must reach at least 2 m past its trigger, or it comes up in front of him as a wall and stays (played on 30 December). The check of every finished map asks for this.
- **A list has a function called `at`.** `t.at ?? t` on `[x, y]` gives that function and not the place. The guns of the bases were invisible to six rules because of it. Write `Array.isArray(t) ? t : t.at`.
- **A finished map:** `node map.mjs teleporter <map>` lists its places. Then `node map.mjs teleporter <map> from="base" to="castle" name=<new name>`. A place is a word from that list or two numbers x,y in metres. `try=yes` only tries; `both=no` makes one pair for everybody; `keep=yes` keeps the gates that are there.
- **Inside a base the base's own rules count first**: 4.5 m free beside every harvester road, no door blocked, tanks can still drive round every building. The placer asks them before it puts a gate down. Before it did, 4 of 5 layouts of "from the base to the castle" were thrown away.
- **A place can have no room.** The answer names what is in the way (steep ground, a road tanks need, a building). Tell the person that, and offer a place that works. A new map then has its gates in the usual places, and `askedButLeftOut` says so: never report such a map as "with a gate to the castle".
- **No player downloads anything.** Before you say "the game cannot do that", read its source: a ladder is a box that says "who presses E here stands there", and it never asks how far away "there" is. A pair of gates is one ladder with its two ends at two places (`telepads.mjs`).
- The game's scripts can move a player too, but only those of the single player missions, to spots of those missions. They are no use here.
- **Four things from the game's code. Break one and somebody is trapped:**
  1. Who arrives hangs on a ladder and has no weight. Round every arrival there must be a box that lets go, for up and for down.
  2. E counts as long as it is held. The spot where he is let go must lie outside the gate, or he goes back and forth.
  3. The ladder number must be -1. With any other number only one player at a time gets on.
  4. Nothing asks whether the arrival is free. We do: 5 m of level ground in front of each gate.
- **How it plays:** run into the blue: it opens by itself. Pressing E works too. A very short tap can leave a player holding on: one step forward and he stands on the ground. Vehicles cannot use it. Soldiers walk through each other on the ground between two linked gates; bullets and tanks hit them as always.
- **Anybody may use any gate.** That is meant: a gate left alone brings the enemy close to your base. In the usual places never into it; a gate somebody chose may lead there.
- `teleport-check.mjs` reads the gates from the finished file and tries the ground there. It judges the file. Whether it feels right only a game with players can tell.

### Gates for tanks (`rl-tankgate`)

- **How it moves a tank.** A ladder moves soldiers only. Scenery that moves pushes what it runs into, by exactly the way it went itself. So a tank gate is a door of the game that opens for vehicles, and its opening is three unseen blocks that jump one after the other: up, across, down.
- **Both sides are alike.** The owner: "back needs to be same as the front". A wall stands in the middle, each side has a door of its own, and a tank keeps its heading. The two gates of a pair stand parallel.
- **The game sees a tank before it is there.** The door looks at the box round the whole vehicle, gun and all: 11 m ahead of a medium tank, 3 m ahead of a Mammoth. The blocks are as long as the longest box. With short ones a medium tank opens the gate too early, stands against the block and bars the gate. Never shorten them.
- **It makes its own ground.** No map had a level strip of 53 m left over. `tank-gates.mjs` cuts a plot (`outline.needs`) and lays it level (`network.level`), then drives a Mammoth to both sides before it says yes.
- **Whoever stands within 12 m in front goes along** when a tank drives in. That is how it is built, not a fault. So a tank comes out 24.6 m from the gate: a Mammoth that waited at the far end must not come down on the wall. The check found this in the first two maps.
- **The upper half of the ring stops shots only** (the mark `^` behind the name of the picture): a tank goes up through it. The packing step made everything solid again until the check found it. Trust the finished file, not the drawing.
- **Every copy of a stock door needs its own instance number** (0x660055, value 7), or the players see another door open than the host. `lsd-gen.mjs` gives them out (`ownNumbers`).
- `tank-gate-check.mjs` reads the doors from the finished file and moves a Mammoth through them. Only a game with players can tell how it feels.

## Smooth maps: hide only what is hidden (29 December)

The owner: "ensure that the fps on maps is high else it's unplayable", and "no loss in game textures just increased performance".

- **Why our maps were slow.** The game's own maps carry a table: "from this tile you can see these objects". Ours had none, so the game drew the whole map through every hill.
- **What the program does now**, by itself, after the spawns: it lays tiles over every floor, looks round from many points on each, and writes the table. An object is left out only when rock, walls or houses stand in front of all of it, from every one of those points and from the eight tiles next door.
- **What it may never do:** leave something out because it is small or far away. We tried that: people see it. The rule was taken out.
- **300 metres is not 300 metres.** The game stops drawing at 300 m straight ahead, measured flat like a pane of glass. In the corners of the picture one sees nearly twice as far. With a limit of 310 m, whole hills were missing there. It is 600 m now.
- **How it was proved:** thousands of objects asked from 420 places in each map (`faster-check.mjs`, in every build), and full-size pictures from random places counted point by point (`pixel-check.mjs`, in every build). It passes 1 point in 100,000, the edge of a far hill, and fails more.
- **Bigger safety costs little.** Leaving out the neighbour tiles won 3% more and lost up to 3,800 points in a picture. Not worth it.
- **What it wins:** a valley or desert has 4 to 16% less to draw at its fullest place, and up to a quarter less at a usual place. A city wins almost nothing from its roofs, for there one really sees everything. Only fewer things make that lighter.
- It is counted, not timed. Nobody has measured frames per second in the game yet: never promise a number.
- The table goes stale when something is added afterwards. Change the design and build again, or use `node map.mjs edit`, which works the table out anew.

## One list for everything that has a number (30 December)

- **What happened.** Warpzone 3 passed every check and stopped the game while loading: "Object ID collision found, unable to continue". Two Tiberium silos had the numbers 1700001 and 1700002, which the base turrets have.
- **Why no check saw it.** One check compared parts with parts, another compared objects with objects. The game puts both into one list: every game object (`0x364ca02f`, value 3) and every part that moves or can be destroyed (`0x660055`, value 7; not plain parts, class `0x20109`).
- **The ranges.** Pasted turrets from 1700001, spawn and other objects from 1760001, harvester ways from 1800001, silos from 1890001, gates from 1895001, copies of moving parts from 1980001. A new kind takes a new range and a line in `own-numbers.test.mjs`.
- **A file that reads well is not a map that loads.** All our maps with gates were judged from the file. Open a map in the game before you call a new kind of object finished.
- **The file and what is in it have one name.** A `.mix` that was only renamed gives "Failed to load level". `node map.mjs edit` renames the inside too.
- **How to open a map straight away, for a test:** `game2.exe -launcher -map C&C_Name`, without `.mix`. The monitor must be on and somebody signed in.

## Effects and weather (29 December)

- **Falling snow killed the frame rate in the game**, and no check of ours had seen it: we count what stands on the ground. Our maps asked for a snow chance of 100 with a thickness of 0. "Off" must mean that nothing is there, not a zero in one of two fields. New maps have no weather script at all.
- **Everything of an effect belongs in the map file.** A film, its skeleton and its definitions travel in the `.mix`; the rest must be in the game as it is sold. The check asks for every single name.
- **Look which object is hurt by its own blast.** The object that plays the film of a strike can be blown up with it. Every hit lies further away than its blast reaches.
- **Planes need air.** An A-10 at 52 m found no place on most maps, at 75 m on every one.
- **Two lists, one number.** Definitions of strikes first had the numbers of the silos. Before you take a number, search the whole folder for it.
- **Tell the AI what the program did.** Qwen called a meteor shower "a crashed spaceship", because the answer it got did not name the effects. They are in `mapEffects` now, and the person gets them from the program too.
- **Loose words are heard twice.** "Pillbox gate" was a gate, a guarded cave and a bunker. A choice from a list is now a line of its own (`Gate of the bases: pillbox gate.`) that is read exactly.
- **Count what you mean.** The defence check told a small base by its six buildings. Two silos made eight, and a good map was turned away twice. Count by what a thing is, not by how many there are.
- **A new shape:** draw it in `presets/shapes.json`, `node map.mjs routes <shape>`, then lay out a whole map on it in a wide land (a green valley) as well as a desert. A shape that is 49% open on paper can still be 67% open with its places on it (65% at most). Thin side roads (7 m) and an arena of 20 m, not 28, bring it down.
- **Name a shape so that no thing has its name.** "Eye" took the eye doctor and "ladder" would take every ladder: it is `eye-shape`, `ladder-shape`. The page and `Shape of the map: eye` still find it.
- **A check needs a body too.** The camera of a tank is 4.5 m up, a tunnel 3.6 m high: the check looked from inside the rock and saw the whole map "missing". When a check fails at one spot only, look at what is above and below that spot first.

## Adding to a finished map (30 December)

- **A player asked for a silo between two buildings, and we said it cannot be done.** Whatever the map maker can put into a new map, people will want in a map they have.
- **Do not work out anew what the map already knows.** The first way rebuilt the table of what is seen from where and failed on five maps of the game. New parts with the number 0 are always drawn, and the old table stays.
- **Ask a small AI for words, never for a place.** It said "Refinery, Power Plant" to nearly every picture. Laying the marked picture over our own is exact and takes seconds.
- **The name that is said beats the map that is open.** "Add a pad to C&C Field" with Hourglass on the screen went into Hourglass. The test found it.
- **A file that only reads words must not import the builder.** The builder needs the game's data at once, and setup runs before that is there. `add-words.mjs` reads the preset file itself. The test "setup can start on a computer that has no game data yet" catches it.

## Harvesters, gates and tunnel entrances (30 December 2026)

**Plan the harvester's roads and Tiberium field first, then build the map around them.** On 30 December 2026 a player's harvester hit the foot of the ring 4.4 m to the right of the middle at the harvester gate. A harvester is a truck with a turning circle of about 12 m and cannot turn on the spot, and the game counts a road point as reached when the harvester is 5.4 m from it, including sideways distance. One sharp corner 30 m before the gate was too late for the truck to straighten out. The player's idea was the answer: lay the harvester's roads and its Tiberium field before anything else, using a gentle curve of close points that ends straight in front of the gate, and on the way home the harvester first drives to the far end of its field, turns round there, and comes in straight. The relevant files are map-studio/harvester-gates.mjs (reserveField) and renegade-builder/harvester-gate.mjs (wayIn, homeRound). The far gate and the field need 54 m between them, and the ground 26 m to both sides has to be level: that is what a turning truck takes. The harvester only visits a strip 6 m wide (`harvest_band`), or it would need more. Check with harvester-gate-check.mjs, which drives the harvester on paper with turning circles of 8, 12 and 14 m.

**Nothing may stand in a tunnel entrance.** A player found barbed wire placed across a tunnel doorway. The rule clears 6 m in front of the entrance, 1.5 m beside it, and 3 m inside. This rule runs last, after everything has been placed, because later steps would otherwise put objects back into the doorway. The file is map-studio/clear-doorways.mjs, and design-check.mjs reports an error if anything violates the clearance.

**A road has two numbers, and the game looks it up by its ID.** This was the real reason why harvesters got stuck: in the level file a road carries the address it was saved at (micro 1) and its ID (micro 3). The path data named the address. The game says nothing, uses an empty road, and the harvester drives in a straight line from the factory to the field. The old check read the file with the same mistake and passed. `lsd-waypaths.mjs` returns both (`ids` are addresses, `names` are IDs); path data takes `names`. When something drives in a straight line although it has a road, look here first.

**A check that shares a mistake with the program finds nothing.** Compare what we write with the same thing in one of the game's own maps, byte for byte, and watch it once in the game.

**White pictures from the game mean a sleeping screen, not a broken map.** Wake the screen before a test, and try a map that is known to work before you blame the new one.

**An animation may only use channels 0, 1, 2 and 6 for moving and turning.** Channels 7, 8 and 9 are skipped by the game without any warning. The tank and harvester gates before version 1.13 looked fine and moved nobody. Check: `tank-gate-check.mjs` reads the channels in the finished file.

**The area that opens a gate has to be deep enough for a runner.** The game looks at a door only every 0.3 seconds, so a player who runs through a thin area is not seen. Make it as deep as somebody runs in that time.

**A soldier is moved by three jumps in the same picture; a tank needs the jumps one after another.** One jump at a time makes a soldier fall and lose health on the way; all three in one picture do not. A tank that gets all three at once stays where it is.

**Soldiers do not need to press E any more; they run through open gates.** The E key still works, but is no longer required.

**A check on paper that lets a truck turn on the spot says "fine" when the game says "stuck."** Checks have to follow the game's own rules, and a gate is only proven when it has been watched working in the actual game.

**Plan the strip in the base as well.** The harvester comes from the dock and from the factory, and both ways have to end straight in front of the ring. The spot that suits both teams is the wide main way into the base (about 160, -60). `wayIn` drives four widths of curve on paper for every spot and takes the best. A wall that stands there goes, a tower moves beside it.

**Passages under the field are dug later.** One came up in the middle of the ground that was kept for the harvester. Whatever is kept has to be told to every later step: `join-up.mjs` now keeps its slopes and its way up off that ground.

**"The AI is too dumb" was a missing tool.** A player could not get one tree removed, and the answer was always the same sentence: the package had no way to remove anything. Before blaming the model, look whether the thing can be done at all. The basics (take out, move, wider) come before anything clever.

**When faces are made smaller, always split the longest edge.** Splitting the edge that bends most left long thin slivers that never ended, and the program ran out of memory.

**A new program file goes into `presets/package-files.json` the moment it is made.** Three new files were missing there. Here everything worked; the download would not even have started. `node map.mjs test` finds it, so never publish before it has passed.

**Moving a building: the ground is the hard part, not the building.** Three faults showed only in pictures taken from close by: hairlines of light where a cut corner touched a neighbour's edge, a bright rim at the foot of the wall, and the old shadow left lying on the ground. Look from 10 metres away, not only from above.

**"Power plant" is not a plant.** The words "remove the power plant" would have taken out every bush. A word inside the name of something else must be taken away before the words are read.

**A building that was in the file, and not in the game.** The first Refinery we moved passed every check and looked right in our own pictures. In the game only its ramp and floor were there: it still hung in the box of its old place, and the game looks into those boxes first. Now every change of a finished map ends with `fitBoxes`, and `strays` finds what hangs wrong. Our pictures read the file, not the game: what moves must be seen in the game once before it is published.

**The harvester that went out and never came home.** After the swap it drove to the field on its new road. On its way back it left the road, cut across the base and stopped for good behind a guard tower. We had moved the points of the road and not its doors in the drive net, so the road no longer led to the dock. `wayHome` in `drive-net.mjs` checks this. The first repair crashed the game while it loaded: doors are found by counting from 64000 in the order of the file, so after taking one out all are numbered again (`doorsInOrder`). One look at a harvester that drives off proves nothing: watch it until it has unloaded and has driven out again. Ours delivered once and then stood in its dock for good: the rooms of the Power Plant were still in the net under the new dock, and none of them has a way out for a vehicle.

## What a player found on Keyvalley (31 December 2026)

Every one of these passed all the checks we had. Look for them yourself on every new map; `player-finds-check.mjs` looks too.

- **Hard squares in the ground, though the file was right.** The game keeps one set of fades for each mesh. With three or four layers it uses the last fade for all of them. So a mesh has a bottom picture and ONE fade; every further fade is a mesh of its own on the same triangles (`ground-layers.mjs`). Our own pictures of a map did not show it: they drew what the file says, not what the game does.
- **Green ground that did not hurt.** The glow is only light and nobody stands on it. The ground under it must be of the kind Tiberium (16).
- **A wall that flickers.** Two pictures lay in the same plane, a door frame and its wall. The smaller one now comes forward by a finger's width by itself (`flush-faces.mjs`). When you draw a new piece, let a frame stand out from the wall.
- **Smoke from nowhere.** A machine in a room under the grass gave off gas, which came up through the earth. Nothing that smokes or steams goes under the ground (`FUMES` in `effects.mjs`).
- **A statue alone in a field.** One odd thing is no scene. It comes only when the wish names it (`only_asked` in `presets/structures.json`).
- **Cannons in a heap.** When a place is not free, do not take the nearest one: three of them end up side by side. Each cannon has its own hill beside a road, 45 m from the next (`gun-hills.mjs`).
- **Consoles and pickups belong in houses.** A console on the grass looks lost, and an empty house is a let-down (`house-goods.mjs`).
