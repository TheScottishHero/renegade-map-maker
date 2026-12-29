# Structures: what to put where

Written by `node map.mjs structures guide` from `presets/structures.json`. Change the data, not this file.

694 ready-made groups. The program picks ones that suit the ground and the spot, and puts what belongs together near each other. Name one in the wish ("with an oil field and a pit head") and it is placed first.

## One map, one story

A standing stone, a moon rover and a catapult do not meet on one map. Structures with a `story` come only when the wish names that story (or the structure), or as the one story of a map of the right land. Everyday things have no story and fit any map of their land. The finished layout is read back: something from the wrong land or a second story is a fault.

| Story | What it says | Words in a wish | Lands where it may come unasked | Most on one map |
|---|---|---|---|---|
| ancient | an old people lived here: stone, temples, tombs | temple, pyramid, ancient, tomb, ruined city, pharaoh | desert, grass | 3 |
| old war | war before gunpowder: castles, catapults | castle, medieval, knight, siege | grass, village | 2 |
| space | something came down from the sky, or people sent it up | space, crashed ship, meteor, satellite, launch, alien, lander | desert, snow | 2 |
| railway | a railway works here | trains, railway, locomotive, rail yard | city, town | 4 |
| strange | things nobody can explain: only where the wish asks for it | strange, magic, giant mushroom, fairy, weird | none | 1 |
| volcano | the ground is alive: fire and lava | volcano, volcanic, lava, fire mountain, magma | none | 2 |

Words that steer the choice (scenes with that need are tried first): **farm**: farm, fields, mill, windmill, barn, harvest, orchard, sheep, cattle; **water**: lake, harbour, harbor, fishing, river, coast, sea, seaside; **street**: street, market, shops, square; **mine**: mine, mining, quarry.

## Where each kind may stand

| Place | What that means | How many |
|---|---|---|
| `road` | beside a road, facing it | 439 |
| `ramp` | beside a road where it climbs or falls | 50 |
| `bridge` | near the end of a bridge or on a canyon rim | 39 |
| `mouth` | outside, beside a tunnel mouth | 48 |
| `field` | near a Tiberium field | 20 |
| `end` | the far end of the map, where a road stops | 223 |
| `tunnel` | inside a tunnel, against the wall. At most 9 m long and 2.4 m deep: vehicles need the rest | 43 |
| `cavern` | inside a big cave, beside the road through it. At most 13 x 7 m | 65 |
| `base` | in both base yards, by the building named in `by` | 67 |

## A reason to be there

Nothing is placed to fill ground. Each structure names what must really be near it (`needs`, one of them is enough). If nothing on the map gives it a reason, it is left out, and the answer says so.

| Needs | What the program looks for on the map |
|---|---|
| `guard` | something worth guarding within 40 m: a bridge, a tunnel mouth, a pass, a ramp, a Tiberium field or the way into a base |
| `end` | the far end of a road |
| `partner` | a structure it belongs beside is already there |
| `height` | high ground, a cliff edge or the top of a ramp |
| `open` | wide open ground, 9 m or more from any cliff |
| `crossing` | two roads meet here |
| `street` | houses and a street within 45 m |
| `farm` | open country in a green or village map |
| `ramp` | the road climbs here |
| `bridge` | a bridge or a canyon rim within 24 m |
| `mouth` | a tunnel mouth within 26 m |
| `field` | Tiberium within 26 m |
| `water` | a waterfall, a dam or a lake within 45 m |
| `mine` | a mine or its tunnel within 55 m |
| `site` | a building site within 62 m: a scene with `site`, where something is being built |

## Where things belong

Checked for every scene, also the ones you write.

- **a digger, bulldozer, roller, mixer, dump truck, crusher or cement silo**: machines that build or dig stand where something is being built or dug. Needs: site or mine.
- **a boat, a jetty, a dam or a harbour thing**: what floats, holds back water or loads a ship is at the edge of water. Needs: water or bridge or mine or street.
- **a watch tower**: a tower stands on a hill, where it sees far. Needs: height or guard or bridge or ramp. Looks first for: height.
- **a lookout, or a tank dug in**: it goes on high ground; only where the wish asks for it and there is no hill does it stand elsewhere. Looks first for: height.

## What suits which surroundings

### Snow and mountains (`snow`)

- **road:** patrol camp, field kitchen, camp stores, command tent, listening tent, dug-in camp, winter camp, gun position, ammunition point, lookout post, concrete watch, road block, signal station, pipe yard, valve station, container yard, road building site, weigh point, pit head, cooling yard, power crossing, goods siding, timber landing, saw yard, harvester stop, tank traps, old defence line, mortar pit, wire and traps, crossfire post, sniper steps, burnt house, ruined post, boat yard, fishing camp, sledge camp, ice road stores, mountain rescue, field hangar, radar post, repair point, convoy halt, dropped stores, training ground, drill site, plank store, pump station, spoil heaps, rail works, field gun post, searchlight post, lakeside lighthouse, shell stack, flak gun, net radar, supply lorry, first aid post, ground works, dead tank, dud bomb, mine wire, machine gun nest, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, pontoon park, mine smelter, coal loading, stone crusher, digging works, quarry haul, main valve, pit cage, works engine, end of the line, engine water crane, level crossing, cable laying, lake jetty, fish racks, axe and stump, ice spires, igloo camp, stilt cabin, log cabin, round stone tower, covered bridge, fishing boat ashore, sheep pen, frozen waterfall, lifeboat station, harbour anchor, sea buoy, lobster pots, snowman, ski rack, small railway halt, wagon turntable, pipe train, oil train, pile driver, settling tank, lime kiln, truck weighbridge, tipped ore wagon, road drill gang, road rolling, tunnel ring yard, drill jumbo, gold sluice, watch cabin, rail trolley, air cowls, log wall, hot spring, mast trailer, blast wall, sand revetment, washing gate, farm cookhouse, timber bunkhouse, camp wash house, roadside tank dock, tank cleaning basin, shell dump, fuel bags, bridge building store, bridge laying tank, dug in tank, thrown track, recovery tank, mine roller tank, tank transporter, burnt transporter, dummy tank, steel tank gates, border post, border tower, roadside phone, snow plough, salt store, plough depot, switch yard gantry, cooling pipe rack, loading hopper, hook block stand, log sauna, avalanche fence, ice core drill, ice research camp, old chair lift, door under the snow, pass weather station, telemetry stop, research cable trench, boat slipway, fish smokehouse, net loft, mooring dolphins, harbour light, cart shed, inn at the crossing, ship inn, pub with a cellar, village school, doctor's house, village post office
- **ramp:** listening tent, gun position, lookout post, concrete watch, signal station, road building site, power crossing, timber landing, ramp foot, ramp rail, held-up bank, snow gate, ramp guard, hairpin camp, timber chute, canyon lookout, rockfall works, old defence line, mortar pit, sniper steps, ruined post, sledge camp, mountain rescue, avalanche wall, radar post, ramp works, ramp traps, old wall, hill observatory, ice spires, round stone tower, frozen waterfall, stone columns, mast trailer, recovery tank, roadside phone, snow plough, avalanche fence, old chair lift, pass weather station
- **bridge:** gun position, lookout post, concrete watch, road block, valve station, bridge guard, bridge rail, demolition point, bridge lights, canyon lookout, tank traps, old defence line, crossfire post, sniper steps, ruined post, boat yard, fishing camp, bridge traps, bridge builders, searchlight post, machine gun nest, pontoon park, round stone tower, pile driver, bridge building store, bridge laying tank, steel tank gates, border post, border tower
- **mouth:** concrete watch, weigh point, pit head, mouth guard, mouth lamps, mine mouth stores, mouth fans, rail portal yard, sandbag mouth, rockfall works, bunker porch, tank traps, wire and traps, avalanche wall, spoil heaps, rail works, dug earth, trapped mouth, winter mouth, tunnel borer, machine gun nest, mine smelter, coal loading, quarry haul, pit cage, works engine, tunnel signal, engine water crane, ice spires, frozen waterfall, wagon turntable, pipe train, oil train, tipped ore wagon, loading gauge, tunnel ring yard, drill jumbo, battery engine, rail trolley, air cowls, washing gate, tunnel air tower, tunnel control hut, avalanche fence, door under the snow
- **field:** Tiberium samples, Tiberium lab tent, harvester stop, spill barrier, Tiberium pump, Tiberium fence, Tiberium drill, Tiberium extractor, giant crystals, changed tree, washing gate, tank cleaning basin, Tiberium column yard, Tiberium core drill, wash arch by the field, field sensor ring
- **end:** patrol camp, field kitchen, camp stores, command tent, listening tent, dug-in camp, winter camp, ammunition point, lookout post, mortar pit, burnt house, boat yard, fishing camp, sledge camp, field hangar, radar post, dropped stores, missile site, field gun post, fallen meteor, lakeside lighthouse, shell stack, flak gun, rocket battery, net radar, supply lorry, first aid post, dead tank, dud bomb, mine wire, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, helicopter wreck, jet wreck, hill observatory, fallen satellite, landed pod, lost rover, old lander, strange probe, lake jetty, fish racks, axe and stump, ice spires, igloo camp, stilt cabin, log cabin, round stone tower, covered bridge, fishing boat ashore, sheep pen, frozen waterfall, lifeboat station, harbour anchor, sea buoy, lobster pots, snowman, ski rack, living dome, natural arch, log wall, fallen walker, rocket stage, stone columns, fire mountain, hot spring, moon car, farm cookhouse, timber bunkhouse, camp wash house, roadside tank dock, shell dump, fuel bags, dug in tank, mine roller tank, tank transporter, dummy tank, border tower, salt store, plough depot, switch yard gantry, cooling pipe rack, loading hopper, hook block stand, ice core drill, ice research camp, old chair lift, door under the snow, air bag landing, crashed rocket engine, heat shield piece, telemetry stop, research cable trench, boat slipway, fish smokehouse, net loft, mooring dolphins, harbour light, fishing hamlet, pub with a cellar, village school, doctor's house, village post office
- **tunnel:** tunnel fan, cable run, tunnel rack, drill point, ore tubs, pit props, tunnel barricade, sandbag wall, pipe joint, water in the tunnel, drum rack bay, Tiberium leak, plank bay, night watch, tunnel lockers, tunnel rubble, gas store, sledge bay, battery bay, server row, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, plant rack, sample store, suit room, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone, tunnel cold tanks, tunnel glove box, tunnel laser bench
- **cavern:** ore works, cave store, hidden camp, cave garage, cave pump house, Tiberium cellar, smugglers cave, cave power room, cave ammunition, cave lift, cave hospital, cave workshop, boat cave, last stand, Tiberium dig, specimen lab, cave loader, Tiberium vat, beam laboratory, server row, planning table, sleeping capsules, giant crystals, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, ring machine, crystal geode, egg nest, plasma core, spin room, gold maker, plant rack, sample store, suit room, microscope room, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove, containment hall, laser room, glove box room, cold sample store, computer aisle, round door post, case scanner hall
- **base:** fuel depot, power corner, tank park, barracks square, tent lines, stores yard, guarded store, radio corner, camp washing place, yard rail, trap line, mortar corner, base hangar, timber yard, water point, lifting bay, sledge park, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, distillation unit, cooling tower, refinery flare, lone pylon, transformer bay, tesla yard, pipe crossing, press shop, raised scissor lift, hose cart, fusion ring, robot loader, drone pad, solar tree, engine hoist, track rack, spare turret, tyre bay, welding screens, ammunition trolley, ore bench, valve manifold, knock out drum, oil separator, loading arm, heat exchanger, breaker yard, busbar frame, generator container, turbine rotor, assault wall, climbing ropes, parade stand, field showers, kit drying, dog kennels, monkey bars, tank repair dock, fuel bag park, recovery bay, refinery core table, tiberium silo

### Desert and canyon (`desert`)

- **road:** patrol camp, field kitchen, camp stores, command tent, listening tent, dug-in camp, desert bivouac, gun position, ammunition point, lookout post, concrete watch, road block, signal station, solar field, oil field, pipe yard, valve station, container yard, road building site, weigh point, quarry loading, pit head, vehicle garage, filling station, power crossing, wind pump field, water tower yard, water stop, scrap corner, harvester stop, tank traps, old defence line, mortar pit, wire and traps, crossfire post, sniper steps, burnt house, ruined yard, ruined post, well of the lost village, hay trailer, cattle stop, water works, field hangar, radar post, repair point, convoy halt, dropped stores, training ground, drill site, pump station, spoil heaps, rail works, field gun post, searchlight post, standing stone, ruined arch, shell stack, flak gun, net radar, supply lorry, first aid post, ground works, dead tank, dud bomb, mine wire, machine gun nest, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, pontoon park, mine smelter, coal loading, stone crusher, digging works, quarry haul, main valve, pit cage, works engine, end of the line, engine water crane, level crossing, stone yard crane, cable laying, stone circle, broken colonnade, temple fires, old catapult, giant crossbow, camp cauldron, stranded ship, petrol stop, roller door garage, grape vines, palm trees, cactus group, small railway halt, wagon turntable, pipe train, oil train, wooden derrick, pile driver, settling tank, lime kiln, truck weighbridge, tipped ore wagon, road drill gang, road rolling, tunnel ring yard, drill jumbo, gold sluice, watch cabin, rail trolley, air cowls, ruined temple gate, siege tower, winged lion, ram at the gate, horned skull, hanging cage, mast trailer, blast wall, sand revetment, washing gate, camp cookhouse, camp bunkhouse, camp wash house, roadside tank dock, tank cleaning basin, shell dump, fuel bags, bridge building store, bridge laying tank, dug in tank, thrown track, recovery tank, mine roller tank, tank transporter, burnt transporter, dummy tank, steel tank gates, border post, border tower, roadside phone, canopy filling station, switch yard gantry, cooling pipe rack, loading hopper, gun shop, golden dome mosque, nomad camp, caravan halt, salt pans, salt loading, dry river gauge, flood warning, lifting pole well, wind tower house, fog net, telemetry stop, research cable trench, broken aqueduct, shot down watch tower, breach in the wall, temple stair, fallen columns, fallen colossus, dry stream bridge, open air theatre, stone thrower, siege shields, grain elevator, hardware shop, metal workshop
- **ramp:** listening tent, gun position, lookout post, concrete watch, signal station, road building site, power crossing, ramp foot, ramp rail, held-up bank, brake stop, ramp guard, hairpin camp, road menders, canyon lookout, rockfall works, old defence line, mortar pit, sniper steps, ruined post, cattle stop, radar post, ramp works, ramp traps, old wall, giant crossbow, hill observatory, grape vines, cactus group, stone columns, balancing rock, mast trailer, recovery tank, roadside phone, fog net
- **bridge:** gun position, lookout post, concrete watch, road block, valve station, bridge guard, bridge rail, bridge repairs, demolition point, bridge lights, canyon lookout, tank traps, old defence line, crossfire post, sniper steps, ruined post, water works, bridge traps, bridge builders, searchlight post, machine gun nest, pontoon park, pile driver, bridge building store, bridge laying tank, steel tank gates, border post, border tower, dry river gauge, flood warning
- **mouth:** concrete watch, weigh point, quarry loading, pit head, mouth guard, mouth lamps, mine mouth stores, mouth fans, sandbag mouth, rockfall works, bunker porch, tank traps, wire and traps, spoil heaps, rail works, dug earth, trapped mouth, tunnel borer, machine gun nest, mine smelter, coal loading, quarry haul, pit cage, works engine, tunnel signal, engine water crane, wagon turntable, pipe train, oil train, tipped ore wagon, loading gauge, tunnel ring yard, drill jumbo, battery engine, rail trolley, air cowls, washing gate, tunnel air tower, tunnel control hut
- **field:** Tiberium samples, Tiberium lab tent, harvester stop, spill barrier, Tiberium pump, Tiberium fence, Tiberium drill, Tiberium extractor, giant crystals, palm trees, cactus group, changed tree, washing gate, tank cleaning basin, Tiberium column yard, Tiberium core drill, wash arch by the field, field sensor ring
- **end:** patrol camp, field kitchen, camp stores, command tent, listening tent, dug-in camp, desert bivouac, ammunition point, lookout post, mortar pit, burnt house, well of the lost village, field hangar, radar post, dropped stores, missile site, field gun post, fallen meteor, standing stone, ruined arch, shell stack, flak gun, rocket battery, net radar, supply lorry, first aid post, dead tank, dud bomb, mine wire, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, helicopter wreck, jet wreck, stone circle, stepped pyramid, broken colonnade, opened tomb, old altar, beast bones, old catapult, camp cauldron, stranded ship, hill observatory, fallen satellite, landed pod, lost rover, old lander, strange probe, palm trees, cactus group, ruined temple gate, living dome, natural arch, siege tower, hill tomb, fallen walker, rocket stage, stone columns, winged lion, fallen king, lost throne, balancing rock, fire mountain, horned skull, moon car, clay pots, hanging cage, camp cookhouse, camp bunkhouse, camp wash house, roadside tank dock, shell dump, fuel bags, dug in tank, mine roller tank, tank transporter, dummy tank, border tower, canopy filling station, switch yard gantry, cooling pipe rack, loading hopper, golden dome mosque, nomad camp, caravan halt, salt pans, lifting pole well, wind tower house, fog net, air bag landing, crashed rocket engine, heat shield piece, telemetry stop, research cable trench, broken aqueduct, shot down watch tower, breach in the wall, temple stair, fallen columns, shaken temple, fallen colossus, dry stream bridge, open air theatre, stone thrower, siege camp, grain elevator
- **tunnel:** tunnel fan, cable run, tunnel rack, drill point, ore tubs, pit props, tunnel barricade, sandbag wall, pipe joint, water in the tunnel, drum rack bay, Tiberium leak, plank bay, night watch, tunnel lockers, tunnel rubble, gas store, battery bay, server row, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, weapon rack, plant rack, sample store, suit room, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone, tunnel cold tanks, tunnel glove box, tunnel laser bench
- **cavern:** ore works, cave store, hidden camp, cave garage, cave pump house, Tiberium cellar, smugglers cave, cave power room, cave ammunition, cave lift, cave hospital, cave workshop, last stand, Tiberium dig, specimen lab, cave loader, Tiberium vat, beam laboratory, server row, planning table, sleeping capsules, giant crystals, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, ring machine, lost throne, crystal geode, egg nest, plasma core, spin room, clay pots, hidden treasure, old weapon room, gold maker, plant rack, sample store, suit room, microscope room, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove, containment hall, laser room, glove box room, cold sample store, computer aisle, round door post, case scanner hall
- **base:** fuel depot, power corner, tank park, barracks square, tent lines, stores yard, guarded store, radio corner, camp washing place, yard rail, trap line, mortar corner, base hangar, water point, lifting bay, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, distillation unit, gas sphere, cooling tower, refinery flare, lone pylon, transformer bay, tesla yard, pipe crossing, press shop, raised scissor lift, hose cart, fusion ring, robot loader, drone pad, solar tree, engine hoist, track rack, spare turret, tyre bay, welding screens, ammunition trolley, ore bench, valve manifold, knock out drum, oil separator, loading arm, heat exchanger, breaker yard, busbar frame, generator container, turbine rotor, assault wall, climbing ropes, parade stand, field showers, kit drying, dog kennels, monkey bars, tank repair dock, fuel bag park, recovery bay, refinery core table, tiberium silo

### Green valley and jungle (`grass`)

- **road:** patrol camp, field kitchen, camp stores, command tent, dug-in camp, forest camp, gun position, ammunition point, lookout post, concrete watch, road block, signal station, road building site, quarry loading, pit head, power crossing, goods siding, timber landing, saw yard, farmyard, wind pump field, hay field, water tower yard, harvester stop, tank traps, old defence line, mortar pit, wire and traps, crossfire post, sniper steps, burnt house, ruined yard, ruined farm, ruined post, well of the lost village, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, carpenter yard, boat yard, fishing camp, water works, field hangar, radar post, convoy halt, dropped stores, training ground, drill site, plank store, pump station, spoil heaps, rail works, field gun post, searchlight post, ruined arch, lakeside lighthouse, old windmill, shell stack, flak gun, net radar, supply lorry, first aid post, ground works, dead tank, dud bomb, mine wire, machine gun nest, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, pontoon park, mine smelter, coal loading, stone crusher, digging works, quarry haul, main valve, pit cage, works engine, end of the line, engine water crane, level crossing, cable laying, stone circle, broken colonnade, totem clearing, temple fires, old catapult, giant crossbow, village smithy, camp cauldron, stranded ship, stone chapel, old cannon, bandstand green, big red barn, tractor yard, plough corner, round haystacks, dovecote yard, water mill, lake jetty, boat cradle, fish racks, garden bridge, storm tree, axe and stump, giant mushrooms, thatched cottage, stilt cabin, log cabin, round stone tower, covered bridge, village gate, fishing boat ashore, combine harvester, horse stable, tree house, garden pergola, garden hedge gate, grape vines, hay wagon, sheep pen, pig sty, field sprayer, rope ferry, beaver dam, lobster pots, milk stand, orchard picking, round flower bed, small railway halt, wagon turntable, pipe train, oil train, wooden derrick, pile driver, settling tank, lime kiln, truck weighbridge, tipped ore wagon, road drill gang, road rolling, tunnel ring yard, drill jumbo, gold sluice, watch cabin, rail trolley, air cowls, ruined temple gate, siege tower, log wall, winged lion, sundial square, ram at the gate, hot spring, garden lanterns, hanging cage, mast trailer, blast wall, sand revetment, washing gate, farm cookhouse, timber bunkhouse, town wash house, castle keep, roadside tank dock, tank cleaning basin, shell dump, fuel bags, bridge building store, bridge laying tank, dug in tank, thrown track, recovery tank, mine roller tank, tank transporter, burnt transporter, dummy tank, steel tank gates, border post, border tower, town park, slide and seesaw, duck pond, fog net, rope bridge path, ranger tower, ranger camp, rubber tapper, honey stand, charcoal burner, telemetry stop, research cable trench, broken aqueduct, shot down watch tower, ruined church, church and cloister, breach in the wall, temple stair, fallen columns, dry stream bridge, old well house, open air theatre, stone thrower, siege shields, stone in the roots, jungle temple gate, boat slipway, fish smokehouse, net loft, mooring dolphins, old harbour crane, harbour light, canal lock, stream ford, village washing place, cider yard, grain elevator, sheep dip, threshing barn, cart shed, granary on stones, harvest yard, inn at the crossing, ship inn, pub with a cellar, chapel with pews, village school, blacksmith's cottage, castle gatehouse, castle great hall
- **ramp:** gun position, lookout post, concrete watch, signal station, road building site, power crossing, timber landing, ramp foot, ramp rail, held-up bank, brake stop, ramp guard, hairpin camp, road menders, timber chute, canyon lookout, rockfall works, old defence line, mortar pit, sniper steps, ruined post, cattle stop, radar post, ramp works, ramp traps, old wall, giant crossbow, hill observatory, storm tree, round stone tower, grape vines, stone columns, balancing rock, mast trailer, recovery tank, fog net, ranger tower
- **bridge:** gun position, lookout post, concrete watch, road block, bridge guard, bridge rail, bridge repairs, demolition point, canyon lookout, ferry stores, tank traps, old defence line, crossfire post, sniper steps, ruined post, boat yard, fishing camp, water works, toll house, bridge traps, bridge builders, searchlight post, machine gun nest, pontoon park, old cannon, round stone tower, pile driver, garden lanterns, bridge building store, bridge laying tank, steel tank gates, border post, border tower, canal lock, stream ford
- **mouth:** concrete watch, quarry loading, pit head, mouth guard, mouth lamps, mine mouth stores, rail portal yard, sandbag mouth, rockfall works, smugglers door, tank traps, wire and traps, spoil heaps, rail works, dug earth, trapped mouth, village tunnel, tunnel borer, machine gun nest, mine smelter, coal loading, quarry haul, pit cage, works engine, tunnel signal, engine water crane, wagon turntable, pipe train, oil train, tipped ore wagon, loading gauge, tunnel ring yard, drill jumbo, battery engine, rail trolley, air cowls, washing gate, tunnel air tower, tunnel control hut
- **field:** Tiberium samples, Tiberium lab tent, harvester stop, Tiberium fence, Tiberium drill, overgrown greenhouse, Tiberium extractor, giant crystals, giant mushrooms, changed tree, washing gate, tank cleaning basin, Tiberium column yard, Tiberium core drill, wash arch by the field, field sensor ring
- **end:** patrol camp, field kitchen, camp stores, command tent, dug-in camp, forest camp, ammunition point, lookout post, mortar pit, burnt house, ruined farm, well of the lost village, boat yard, fishing camp, field hangar, radar post, dropped stores, missile site, field gun post, fallen meteor, ruined arch, lakeside lighthouse, old windmill, shell stack, flak gun, rocket battery, net radar, supply lorry, first aid post, dead tank, dud bomb, mine wire, hidden bunker, hidden lorry, shooting range, climbing wall, air drop, helicopter wreck, jet wreck, stone circle, stepped pyramid, broken colonnade, totem clearing, opened tomb, old altar, old catapult, camp cauldron, stranded ship, hill observatory, fallen satellite, landed pod, strange probe, stone chapel, old cannon, bandstand green, big red barn, tractor yard, plough corner, round haystacks, dovecote yard, water mill, lake jetty, boat cradle, fish racks, garden bridge, storm tree, axe and stump, giant mushrooms, thatched cottage, stilt cabin, log cabin, round stone tower, covered bridge, fishing boat ashore, combine harvester, horse stable, tree house, garden pergola, hay wagon, sheep pen, pig sty, field sprayer, rope ferry, beaver dam, lobster pots, orchard picking, round flower bed, ruined temple gate, natural arch, siege tower, log wall, hill tomb, fallen walker, rocket stage, stone columns, winged lion, lost throne, balancing rock, fire mountain, hot spring, clay pots, hanging cage, farm cookhouse, timber bunkhouse, town wash house, castle keep, roadside tank dock, shell dump, fuel bags, dug in tank, mine roller tank, tank transporter, dummy tank, border tower, town park, slide and seesaw, duck pond, fog net, rope bridge path, ranger tower, ranger camp, rubber tapper, honey stand, charcoal burner, air bag landing, crashed rocket engine, heat shield piece, telemetry stop, research cable trench, broken aqueduct, shot down watch tower, ruined church, lost graveyard, church and cloister, breach in the wall, last wall of the castle, temple stair, fallen columns, shaken temple, dry stream bridge, old well house, open air theatre, stone thrower, siege camp, stone in the roots, jungle temple gate, lost city square, boat slipway, fish smokehouse, net loft, mooring dolphins, old harbour crane, harbour light, fishing hamlet, grain elevator, sheep dip, threshing barn, old farm steading, harvest yard, pub with a cellar, chapel with pews, village school, blacksmith's cottage, castle gatehouse, castle great hall
- **tunnel:** tunnel fan, cable run, tunnel rack, drill point, ore tubs, pit props, tunnel barricade, sandbag wall, water in the tunnel, Tiberium leak, plank bay, night watch, tunnel rubble, gas store, battery bay, server row, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, weapon rack, plant rack, sample store, suit room, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone, tunnel cold tanks, tunnel glove box, tunnel laser bench
- **cavern:** ore works, cave store, hidden camp, cave pump house, Tiberium cellar, smugglers cave, cave lift, cave hospital, boat cave, mushroom farm, last stand, Tiberium dig, specimen lab, cave loader, Tiberium vat, beam laboratory, server row, planning table, sleeping capsules, giant crystals, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, ring machine, lost throne, crystal geode, egg nest, plasma core, spin room, clay pots, hidden treasure, old weapon room, gold maker, plant rack, sample store, suit room, microscope room, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove, containment hall, laser room, glove box room, cold sample store, computer aisle, round door post, case scanner hall
- **base:** fuel depot, power corner, barracks square, tent lines, guarded store, radio corner, camp washing place, trap line, mortar corner, memorial yard, timber yard, water point, lifting bay, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, distillation unit, gas sphere, cooling tower, refinery flare, lone pylon, transformer bay, tesla yard, pipe crossing, press shop, raised scissor lift, hose cart, fusion ring, robot loader, drone pad, solar tree, engine hoist, track rack, spare turret, tyre bay, welding screens, ammunition trolley, ore bench, valve manifold, knock out drum, oil separator, loading arm, heat exchanger, breaker yard, busbar frame, generator container, turbine rotor, assault wall, climbing ropes, parade stand, field showers, kit drying, dog kennels, monkey bars, tank repair dock, fuel bag park, recovery bay, refinery core table, tiberium silo

### City and factory (`city`)

- **road:** refugee stop, ruined checkpoint camp, gun position, concrete watch, pipe yard, valve station, container yard, house building site, road building site, crane yard, site cabin yard, weigh point, vehicle garage, filling station, cooling yard, power crossing, goods siding, market row, bus stop square, street corner, scrap corner, harvester stop, tank traps, mortar pit, wire and traps, crossfire post, barricaded street, sniper steps, ruined yard, shelled corner, memorial square, playground, back alley, telephone corner, town water works, news stand, water works, field hangar, radar post, repair point, dropped stores, plank store, pump station, rail works, searchlight post, fountain square, flak gun, net radar, supply lorry, first aid post, ground works, dead tank, dud bomb, machine gun nest, climbing wall, old brickworks, coal loading, digging works, concrete works, boiler yard, main valve, end of the line, level crossing, stone yard crane, cable laying, clock tower square, old cannon, street kiosk, parked bus, parked car, delivery stop, petrol stop, corner shop, roller door garage, old tram, food cart, cafe tables, lifeboat station, harbour anchor, sea buoy, bicycle rack, street scooter, street clock, small railway halt, wagon turntable, pipe train, oil train, bottle kiln, cement silos, pile driver, settling tank, lime kiln, truck weighbridge, road drill gang, road rolling, high work lift, tunnel ring yard, drill jumbo, watch cabin, air cowls, brick delivery, mast trailer, blast wall, sand revetment, washing gate, town cookhouse, camp bunkhouse, town wash house, roadside tank dock, tank cleaning basin, shell dump, fuel bags, bridge building store, bridge laying tank, thrown track, recovery tank, tank transporter, burnt transporter, steel tank gates, border post, border tower, roadside phone, lit tram stop, lit news stand, canopy filling station, phone box row, phone boxes and papers, broken flyover, burnt tram, tram stopped at its stop, lit site hoarding, switch yard gantry, cooling pipe rack, loading hopper, hook block stand, neon bar front, neon corner, all-night diner, food shop, self-service laundrette, games arcade, bar and arcade, small cinema, street police station, corner bank, street clinic, station hotel, barber shop, gun shop, town swimming pool, log sauna, weights gym, red light nightclub, red light house, town bakery, street butcher, flower shop, town post office, old schoolroom, town chapel, radio studio, street casino, motorbike garage, record shop, town hall, town centre, golden dome mosque, town park, slide and seesaw, duck pond, old bookshop, bus depot gate, bus depot yard, dug-up water main, street with fallen plant, lit traffic gantry, telemetry stop, research cable trench, mooring dolphins, public library, town museum, pet shop, toy shop, tailor shop, shoe shop, town pharmacy, dentist room, pizza kitchen, corner cafe, noodle bar, ice cream parlour, sweet shop, hardware shop, paint shop, television shop, photo studio, art gallery, piano bar, small theatre, jeweller shop, clock shop, pawn shop, newspaper office, print shop, street office, travel agency, taxi office, ticket hall, fire station, undertaker room, animal doctor, day nursery, block of flats, small brewery, fish shop, fighting school, metal workshop, burger bar, sushi bar, fried chicken shop, phone shop, eye doctor, tattoo studio, computer cafe, charity shop, carpet shop, furniture shop, karaoke bar, betting shop, tea room, sports shop, town court, car showroom
- **ramp:** gun position, concrete watch, road building site, power crossing, ramp foot, ramp rail, brake stop, ramp guard, road menders, mortar pit, sniper steps, radar post, ramp works, ramp traps, mast trailer, recovery tank, roadside phone
- **bridge:** gun position, concrete watch, valve station, bridge guard, bridge rail, bridge repairs, bridge lights, tank traps, crossfire post, sniper steps, water works, toll house, bridge traps, bridge builders, searchlight post, machine gun nest, old cannon, pile driver, bridge building store, bridge laying tank, steel tank gates, border post, border tower
- **mouth:** concrete watch, weigh point, mouth guard, mouth lamps, mouth fans, rail portal yard, bunker porch, tank traps, wire and traps, rail works, trapped mouth, tunnel borer, machine gun nest, coal loading, tunnel signal, wagon turntable, pipe train, oil train, loading gauge, tunnel ring yard, drill jumbo, battery engine, air cowls, washing gate, tunnel air tower, tunnel control hut
- **field:** Tiberium samples, harvester stop, spill barrier, Tiberium pump, Tiberium fence, Tiberium drill, Tiberium extractor, giant crystals, changed tree, washing gate, tank cleaning basin, Tiberium column yard, Tiberium core drill, wash arch by the field, field sensor ring
- **end:** refugee stop, mortar pit, field hangar, radar post, dropped stores, flak gun, net radar, supply lorry, first aid post, dead tank, dud bomb, climbing wall, helicopter wreck, clock tower square, old cannon, lifeboat station, harbour anchor, sea buoy, fallen walker, town cookhouse, camp bunkhouse, town wash house, roadside tank dock, shell dump, fuel bags, tank transporter, border tower, canopy filling station, broken flyover, burnt tram, tram stopped at its stop, switch yard gantry, cooling pipe rack, loading hopper, hook block stand, town hall, town centre, golden dome mosque, town park, slide and seesaw, duck pond, bus depot gate, bus depot yard, street with fallen plant, lit traffic gantry, telemetry stop, research cable trench, mooring dolphins
- **tunnel:** tunnel fan, cable run, tunnel rack, tunnel barricade, sandbag wall, pipe joint, water in the tunnel, drum rack bay, Tiberium leak, plank bay, night watch, tunnel lockers, tunnel rubble, gas store, battery bay, server row, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, plant rack, sample store, suit room, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone, tunnel cold tanks, tunnel glove box, tunnel laser bench
- **cavern:** cave store, cave garage, cave pump house, Tiberium cellar, cave power room, cave ammunition, cave lift, cave hospital, cave workshop, last stand, Tiberium dig, specimen lab, cave loader, Tiberium vat, beam laboratory, server row, planning table, sleeping capsules, giant crystals, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, ring machine, crystal geode, egg nest, plasma core, spin room, plant rack, sample store, suit room, microscope room, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove, containment hall, laser room, glove box room, cold sample store, computer aisle, round door post, case scanner hall
- **base:** fuel depot, power corner, tank park, stores yard, guarded store, radio corner, yard rail, trap line, mortar corner, base hangar, water point, lifting bay, bin store, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, distillation unit, gas sphere, cooling tower, refinery flare, lone pylon, transformer bay, tesla yard, pipe crossing, press shop, raised scissor lift, hose cart, fusion ring, robot loader, drone pad, solar tree, engine hoist, track rack, spare turret, tyre bay, welding screens, ammunition trolley, ore bench, valve manifold, knock out drum, oil separator, loading arm, heat exchanger, breaker yard, busbar frame, generator container, turbine rotor, assault wall, climbing ropes, parade stand, field showers, kit drying, dog kennels, monkey bars, tank repair dock, recovery bay, refinery core table, tiberium silo

### Old town (`town`)

- **road:** refugee stop, ruined checkpoint camp, gun position, concrete watch, road block, house building site, road building site, site cabin yard, vehicle garage, filling station, power crossing, goods siding, village green, market row, bus stop square, street corner, water tower yard, scrap corner, harvester stop, tank traps, mortar pit, barricaded street, sniper steps, burnt house, ruined yard, shelled corner, greenhouse row, orchard store, memorial square, playground, back alley, telephone corner, town water works, carpenter yard, news stand, boat yard, water works, dropped stores, plank store, searchlight post, ruined arch, fountain square, supply lorry, first aid post, dud bomb, machine gun nest, old brickworks, digging works, concrete works, boiler yard, end of the line, engine water crane, level crossing, stone yard crane, cable laying, village smithy, clock tower square, stone chapel, old cannon, bandstand green, street kiosk, parked bus, parked car, delivery stop, post box corner, petrol stop, dovecote yard, water mill, lake jetty, boat cradle, garden bridge, corner shop, roller door garage, round stone tower, market hall, village gate, fishing boat ashore, old tram, food cart, cafe tables, garden pergola, garden hedge gate, rope ferry, lifeboat station, harbour anchor, sea buoy, lobster pots, bicycle rack, street scooter, street clock, round flower bed, small railway halt, bottle kiln, cement silos, pile driver, settling tank, truck weighbridge, road drill gang, road rolling, high work lift, tunnel ring yard, drill jumbo, watch cabin, air cowls, brick delivery, winged lion, sundial square, garden lanterns, mast trailer, blast wall, sand revetment, washing gate, town cookhouse, camp bunkhouse, town wash house, castle keep, tank cleaning basin, bridge building store, thrown track, recovery tank, tank transporter, steel tank gates, border post, border tower, roadside phone, lit tram stop, lit news stand, canopy filling station, phone box row, phone boxes and papers, burnt tram, tram stopped at its stop, lit site hoarding, switch yard gantry, hook block stand, all-night diner, food shop, self-service laundrette, small cinema, street police station, corner bank, station hotel, barber shop, gun shop, town swimming pool, log sauna, weights gym, town bakery, street butcher, flower shop, radio studio, street casino, motorbike garage, record shop, town hall, town centre, golden dome mosque, town park, slide and seesaw, duck pond, old bookshop, bus depot gate, bus depot yard, dug-up water main, lit traffic gantry, telemetry stop, research cable trench, ruined church, church and cloister, breach in the wall, old well house, open air theatre, boat slipway, fish smokehouse, net loft, mooring dolphins, old harbour crane, harbour light, canal lock, village washing place, grain elevator, inn at the crossing, ship inn, pub with a cellar, chapel with pews, village school, doctor's house, village post office, blacksmith's cottage, castle gatehouse, castle great hall, public library, town museum, pet shop, toy shop, tailor shop, shoe shop, town pharmacy, dentist room, pizza kitchen, corner cafe, noodle bar, ice cream parlour, sweet shop, hardware shop, paint shop, television shop, photo studio, art gallery, piano bar, small theatre, jeweller shop, clock shop, pawn shop, newspaper office, print shop, street office, travel agency, taxi office, ticket hall, fire station, undertaker room, animal doctor, day nursery, small brewery, fish shop, fighting school, metal workshop, burger bar, sushi bar, fried chicken shop, phone shop, eye doctor, tattoo studio, computer cafe, charity shop, carpet shop, furniture shop, karaoke bar, betting shop, tea room, sports shop, town court, car showroom
- **ramp:** gun position, concrete watch, road building site, power crossing, ramp foot, ramp rail, held-up bank, road menders, mortar pit, sniper steps, ramp works, old wall, round stone tower, mast trailer, recovery tank, roadside phone
- **bridge:** gun position, concrete watch, road block, bridge guard, bridge rail, bridge repairs, ferry stores, tank traps, sniper steps, boat yard, water works, toll house, bridge builders, searchlight post, machine gun nest, old cannon, round stone tower, pile driver, garden lanterns, bridge building store, steel tank gates, border post, border tower, canal lock
- **mouth:** concrete watch, mouth guard, mouth lamps, rail portal yard, smugglers door, tank traps, trapped mouth, village tunnel, machine gun nest, tunnel signal, engine water crane, loading gauge, tunnel ring yard, drill jumbo, battery engine, air cowls, washing gate, tunnel air tower, tunnel control hut
- **field:** Tiberium samples, harvester stop, spill barrier, Tiberium drill, overgrown greenhouse, washing gate, tank cleaning basin, Tiberium core drill, wash arch by the field
- **end:** refugee stop, mortar pit, burnt house, boat yard, dropped stores, ruined arch, supply lorry, first aid post, dud bomb, clock tower square, stone chapel, old cannon, bandstand green, dovecote yard, water mill, lake jetty, boat cradle, garden bridge, round stone tower, market hall, fishing boat ashore, garden pergola, rope ferry, lifeboat station, harbour anchor, sea buoy, lobster pots, round flower bed, winged lion, town cookhouse, camp bunkhouse, town wash house, castle keep, tank transporter, border tower, canopy filling station, burnt tram, tram stopped at its stop, switch yard gantry, hook block stand, town hall, town centre, golden dome mosque, town park, slide and seesaw, duck pond, bus depot gate, bus depot yard, lit traffic gantry, telemetry stop, research cable trench, ruined church, church and cloister, breach in the wall, old well house, open air theatre, boat slipway, fish smokehouse, net loft, mooring dolphins, old harbour crane, harbour light, fishing hamlet, grain elevator, pub with a cellar, chapel with pews, village school, doctor's house, village post office, blacksmith's cottage, castle gatehouse, castle great hall
- **tunnel:** tunnel fan, cable run, tunnel rack, tunnel barricade, sandbag wall, pipe joint, water in the tunnel, Tiberium leak, plank bay, night watch, tunnel rubble, gas store, battery bay, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone
- **cavern:** cave store, Tiberium cellar, smugglers cave, cave hospital, boat cave, mushroom farm, Tiberium dig, cave loader, Tiberium vat, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove
- **base:** fuel depot, power corner, barracks square, stores yard, mortar corner, memorial yard, water point, bin store, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, lone pylon, solar tree, tiberium silo

### Village and hills (`village`)

- **road:** field kitchen, forest camp, refugee stop, gun position, lookout post, road block, house building site, road building site, pit head, power crossing, timber landing, saw yard, farmyard, wind pump field, hay field, village green, market row, water tower yard, harvester stop, tank traps, old defence line, mortar pit, burnt house, ruined yard, ruined farm, well of the lost village, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, memorial square, playground, town water works, carpenter yard, boat yard, fishing camp, water works, dropped stores, spoil heaps, field gun post, ruined arch, lakeside lighthouse, old windmill, shell stack, supply lorry, first aid post, ground works, dud bomb, machine gun nest, hidden lorry, shooting range, pontoon park, mine smelter, digging works, concrete works, pit cage, works engine, end of the line, engine water crane, level crossing, cable laying, old catapult, giant crossbow, village smithy, camp cauldron, clock tower square, stone chapel, old cannon, bandstand green, parked bus, parked car, delivery stop, post box corner, petrol stop, big red barn, tractor yard, plough corner, round haystacks, dovecote yard, water mill, lake jetty, boat cradle, fish racks, garden bridge, storm tree, axe and stump, giant mushrooms, thatched cottage, corner shop, roller door garage, stilt cabin, log cabin, round stone tower, market hall, covered bridge, village gate, fishing boat ashore, combine harvester, horse stable, tree house, food cart, cafe tables, garden pergola, garden hedge gate, grape vines, hay wagon, sheep pen, pig sty, field sprayer, rope ferry, lifeboat station, harbour anchor, sea buoy, lobster pots, bicycle rack, street scooter, milk stand, street clock, orchard picking, round flower bed, small railway halt, bottle kiln, pile driver, settling tank, truck weighbridge, tipped ore wagon, road drill gang, road rolling, tunnel ring yard, drill jumbo, gold sluice, watch cabin, rail trolley, air cowls, brick delivery, siege tower, log wall, sundial square, ram at the gate, garden lanterns, hanging cage, mast trailer, blast wall, sand revetment, washing gate, farm cookhouse, timber bunkhouse, town wash house, castle keep, bridge building store, dug in tank, thrown track, recovery tank, mine roller tank, tank transporter, dummy tank, steel tank gates, border post, border tower, slide and seesaw, duck pond, dug-up water main, honey stand, broken aqueduct, shot down watch tower, ruined church, church and cloister, breach in the wall, dry stream bridge, old well house, stone thrower, siege shields, boat slipway, fish smokehouse, net loft, old harbour crane, harbour light, canal lock, stream ford, village washing place, cider yard, grain elevator, sheep dip, threshing barn, cart shed, granary on stones, harvest yard, inn at the crossing, ship inn, pub with a cellar, chapel with pews, village school, doctor's house, village post office, blacksmith's cottage, castle gatehouse, castle great hall
- **ramp:** gun position, lookout post, road building site, power crossing, timber landing, ramp foot, held-up bank, road menders, timber chute, rockfall works, old defence line, mortar pit, cattle stop, old wall, giant crossbow, storm tree, round stone tower, grape vines, mast trailer, recovery tank
- **bridge:** gun position, lookout post, road block, bridge rail, ferry stores, tank traps, old defence line, boat yard, fishing camp, water works, toll house, machine gun nest, pontoon park, old cannon, round stone tower, pile driver, garden lanterns, bridge building store, steel tank gates, border post, border tower, canal lock, stream ford
- **mouth:** pit head, mouth lamps, mine mouth stores, rockfall works, smugglers door, tank traps, spoil heaps, dug earth, village tunnel, machine gun nest, mine smelter, pit cage, works engine, tunnel signal, engine water crane, tipped ore wagon, loading gauge, tunnel ring yard, drill jumbo, battery engine, rail trolley, air cowls, washing gate
- **field:** Tiberium samples, harvester stop, overgrown greenhouse, giant mushrooms, washing gate
- **end:** field kitchen, forest camp, refugee stop, lookout post, mortar pit, burnt house, ruined farm, well of the lost village, boat yard, fishing camp, dropped stores, field gun post, ruined arch, lakeside lighthouse, old windmill, shell stack, supply lorry, first aid post, dud bomb, hidden lorry, shooting range, old catapult, camp cauldron, clock tower square, stone chapel, old cannon, bandstand green, big red barn, tractor yard, plough corner, round haystacks, dovecote yard, water mill, lake jetty, boat cradle, fish racks, garden bridge, storm tree, axe and stump, giant mushrooms, thatched cottage, stilt cabin, log cabin, round stone tower, market hall, covered bridge, fishing boat ashore, combine harvester, horse stable, tree house, garden pergola, hay wagon, sheep pen, pig sty, field sprayer, rope ferry, lifeboat station, harbour anchor, sea buoy, lobster pots, orchard picking, round flower bed, siege tower, log wall, hanging cage, farm cookhouse, timber bunkhouse, town wash house, castle keep, dug in tank, mine roller tank, tank transporter, dummy tank, border tower, slide and seesaw, duck pond, honey stand, broken aqueduct, shot down watch tower, ruined church, lost graveyard, church and cloister, breach in the wall, last wall of the castle, dry stream bridge, old well house, stone thrower, siege camp, boat slipway, fish smokehouse, net loft, old harbour crane, harbour light, fishing hamlet, grain elevator, sheep dip, threshing barn, old farm steading, harvest yard, pub with a cellar, chapel with pews, village school, doctor's house, village post office, blacksmith's cottage, castle gatehouse, castle great hall
- **tunnel:** tunnel rack, drill point, ore tubs, pit props, tunnel barricade, sandbag wall, Tiberium leak, plank bay, night watch, tunnel rubble, battery bay, drill corner, mending bench, welding place, fire point, tunnel switchboard, tunnel pump, covered load, boot rack wall, drinks machine, fuse cupboard, air filter, stretcher wait, locked rifles, orders board, miners stove, emergency phone
- **cavern:** ore works, cave store, hidden camp, Tiberium cellar, smugglers cave, boat cave, mushroom farm, Tiberium dig, cave loader, Tiberium vat, hammer forge, turning shop, packing line, cave control room, battery engine, welding place, fire point, safety shower, tunnel switchboard, covered load, hospital ward, operating room, command office, briefing room, signals room, guard room, bag check, weapon store, off duty corner, miners stove
- **base:** fuel depot, barracks square, camp washing place, memorial yard, timber yard, water point, parked scout, lorry park, fuel delivery, camp speakers, alarm tower, lone pylon, tiberium silo

## Every structure

### Encampment

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| patrol camp | two tents and a fire, stores by the road | a patrol stops where the road is seen from both sides | road, end | guard or end or partner | snow, desert, grass | 17 x 11 m | field kitchen, lookout post |
| field kitchen | a kitchen under a sheet, firewood and a table of stores | behind the tents, near the road so food can come up | road, end | partner | snow, desert, grass, village | 9 x 7 m | patrol camp, camp stores |
| camp stores | one tent and the stores of the camp | the side of a camp a lorry can reach | road, end | partner | snow, desert, grass | 11 x 10 m | patrol camp |
| command tent | a tent with a radio mast, a generator and a flag | the middle of a big camp | road, end | partner | snow, desert, grass | 14 x 10 m | patrol camp, listening tent |
| listening tent | a dish and a tent on high ground | a hill with a clear view of the sky | road, end, ramp | height | snow, desert | 15 x 10 m | command tent |
| dug-in camp | a camp behind sandbags | the last post before the enemy | road, end | guard or end or partner | snow, desert, grass | 13 x 14 m | patrol camp, gun position |
| winter camp | a hut half buried in snow, firewood stacked by the door, road markers | a pass that closes in winter | road, end | guard or end | snow | 15 x 12 m | patrol camp, snow gate |
| desert bivouac | tents, water drums and a drum rack in the sun | a dry valley near a well | road, end | end or partner | desert | 12 x 10 m | oil field, water stop |
| forest camp | a tent among the bushes, logs to sit on | a clearing at the edge of a wood | road, end | end or guard | grass, village | 15 x 11 m | timber landing |
| refugee stop | a tent, a well-used fire and what people could carry | the edge of a town people have left | road, end | street or end | city, town, village | 12 x 11 m | bus stop square |
| ruined checkpoint camp | blocks across half the road, a hut and a fire drum | the way into a town | road | street or mouth or crossing | city, town | 9 x 7 m | refugee stop |
| gun position | a ring of sandbags with ammunition behind | a bend, a bridge or a hill top that must be held | road, ramp, bridge | guard or end or partner | all | 8 x 4 m | dug-in camp, ammunition point |
| ammunition point | an earth-covered store with a warning board | well away from the tents | road, end | partner | snow, desert, grass | 13 x 6 m | gun position |
| field gun post | a field gun with its shells beside it | where the crew sees the road from both sides | road, end | guard or end or height | snow, desert, grass, village | 5 x 11 m | patrol camp, shell stack |
| shell stack | big shells ready beside a gun | next to a gun position | road, end | partner | snow, desert, grass, village | 5 x 5 m | - |
| first aid post | an ambulance and two stretchers | close behind the fighting | road, end | guard or end | all | 6 x 6 m | - |
| hidden lorry | a net on poles with an army car beside it | hidden from the air | road, end | guard or end | snow, desert, grass, village | 9 x 7 m | - |
| camp cauldron | a big iron pot over a fire, firewood next to it | where many people eat together out of doors | road, end | street or farm or end | desert, grass, village | 9 x 3 m | - |
| igloo camp | an igloo you can walk into, a sledge outside | out on the ice, a day from the next house | road, end | end or guard or open | snow | 6 x 10 m | ice spires |

### Post

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| lookout post | a timber lookout with sandbags at its foot | a bend or a hill top | road, ramp, bridge, end | guard or height | snow, desert, grass, village | 8 x 7 m | patrol camp, gun position |
| concrete watch | a pillbox that covers the road | a pass, a bridge head, a tunnel mouth | road, bridge, ramp, mouth | guard or height | snow, desert, grass, city, town | 6 x 7 m | gun position, bridge guard |
| road block | logs and stakes across half the road | in front of a village or a bridge | road, bridge | guard or height | grass, town, village, desert, snow | 6 x 5 m | lookout post |
| signal station | a radio mast, a generator and a cabin | high ground between two valleys | road, ramp | height | snow, desert, grass | 15 x 8 m | solar field |
| solar field | two rows of solar panels | flat dry ground, where no wire goes | road | open | desert | 15 x 7 m | signal station |
| searchlight post | a searchlight and a hut watching the way | at a bridge or a gate | road, bridge | guard or bridge | snow, desert, grass, city, town | 4 x 8 m | field gun post |
| hill observatory | a round house with a telescope under a dome | on a hill far from the lamps of a town | end, ramp | height | snow, desert, grass | 7 x 8 m | - |
| round stone tower | an old round tower with a flag on top | a hill, or where a road had to be watched | road, ramp, bridge, end | height or bridge or guard | snow, grass, town, village | 6 x 6 m | village gate |
| living dome | a round white house with an airlock | a base where nothing grows | end | open or end | snow, desert | 9 x 11 m | - |
| moon car | an open car with two seats and a dish | test ground for space cars | end | open or end | snow, desert | 5 x 3 m | - |
| border post | a booth under a roof, the barrier up, the light on green | beside a road at a border, a bridge or a base | road, bridge | guard or crossing or bridge | all | 9 x 5 m | border tower, steel tank gates |
| border tower | a glass cabin on a concrete shaft, a searchlight on its roof | where a road crosses a border | road, end, bridge | height or guard | all | 5 x 5 m | border post |
| dry river gauge | a gauge hut and measuring boards, the last flood left its wood there | where a road crosses a dry river bed | road, bridge | bridge or open or water | desert | 12 x 6 m | flood warning |
| flood warning | a warning sign before the river gauge | a low road that a storm can wash away | road, bridge | bridge or open | desert | 12 x 8 m | dry river gauge |
| ranger tower | a tall tower with a glass cabin and a map board at its foot | a hill top over a wood | road, ramp, end | height | grass | 7 x 6 m | ranger camp |
| ranger camp | the fire watch with its tent and firewood | where the forest road ends | road, end | height | grass | 13 x 14 m | ranger tower |
| telemetry stop | a van with its dish up and its screens on | near a crash site or on high ground with a clear sky | road, end | open or height or end | snow, desert, grass, city, town | 7 x 4 m | air bag landing |

### Industry

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| oil field | two pumpjacks and their drums | a dry basin, always more than one well | road | open | desert | 17 x 5 m | pipe yard, desert bivouac |
| pipe yard | pipes, a pipe rack and a valve on the line | beside a pipeline still being laid | road | partner or water | desert, city, snow | 13 x 9 m | oil field, valve station |
| valve station | the pipeline comes up to a valve, fenced on one side | every few kilometres along a pipeline | road, bridge | partner or open | desert, snow, city | 13 x 4 m | pipe yard |
| container yard | stacked containers and a loading ramp | a harbour, a railhead or a depot | road | street or crossing | city, snow, desert | 15 x 11 m | crane yard, weigh point |
| house building site | a house going up: scaffold, a concrete mixer, bricks and planks | a gap in a street | road | street | city, town, village | 13 x 7 m | concrete works, digging works |
| road building site | a roller, a digger and a heap of earth where a new road is being laid | where a road meets another or climbs, and gets wider | road, ramp | crossing or ramp | all | 16 x 8 m | ground works, digging works, road rolling |
| crane yard | a tower crane over scaffold and bricks | a building site in a city | road | street | city | 30 x 9 m | site cabin yard |
| site cabin yard | the cabin, a skip and a screen of steel sheets | the edge of a building site | road | street or partner | city, town | 13 x 10 m | crane yard |
| weigh point | a hut and a barrier where lorries are weighed | the way out of a quarry or a depot | road, mouth | crossing or mouth | city, desert, snow | 6 x 7 m | container yard, quarry loading |
| quarry loading | a conveyor, a heap of rock and an ore tub | below a quarry face | road, mouth | mine | desert, grass | 14 x 14 m | pit head, weigh point |
| pit head | the wheel over the shaft with tubs and pit props | right above a mine, near its tunnel | road, mouth | mine | desert, grass, snow, village | 11 x 8 m | quarry loading, mine mouth stores |
| vehicle garage | an open workshop, tyres and a fuel tank | a road that carries heavy traffic | road | street or crossing | desert, city, town | 9 x 12 m | filling station |
| filling station | a covered fuel island with drums and a lamp | beside the main road | road | street or crossing | city, town, desert | 9 x 11 m | vehicle garage |
| cooling yard | two cooling units and a substation | beside a power station | road | street or partner | city, snow | 15 x 5 m | power crossing |
| power crossing | a power line and the substation that feeds it | where the wires cross the road | road, ramp | crossing or height | all | 30 x 5 m | cooling yard |
| goods siding | a wagon at its buffer and the ramp to unload it | the end of a branch line | road | street or mouth | city, snow, grass, town | 12 x 8 m | container yard |
| drill site | a lifting tripod over a hole, pipes and a generator | looking for water, oil or ore | road | mine or open | desert, grass, snow | 8 x 8 m | oil field, pit head |
| plank store | sawn planks and pallets by a cabin | a building site or a mill | road | street or partner | city, town, grass, snow | 10 x 7 m | site cabin yard, saw yard |
| pump station | a pump house and a tank | every pipeline has one | road | water or partner | desert, city, grass, snow | 10 x 14 m | valve station, pipe yard |
| spoil heaps | two heaps of rock and a skip | beside any tunnel being dug | road, mouth | mine or mouth | desert, grass, snow, village | 13 x 8 m | pit head, quarry loading |
| rail works | sleepers, tools and a tub | a line being laid | road, mouth | mouth | city, desert, grass, snow | 8 x 5 m | goods siding |
| tunnel borer | the machine that dug the tunnel, parked outside | beside a tunnel mouth | mouth | mouth or mine | snow, desert, grass, city | 10 x 5 m | - |
| ground works | a bulldozer and a heap of rock | where a road or a base is being built | road | site or mine | snow, desert, grass, city, village | 6 x 9 m | - |
| old brickworks | a tall chimney and stacks of building stuff | at the edge of an old town, by the road | road | street | city, town | 6 x 8 m | - |
| mine smelter | a small furnace with a heap of ore beside it | near the mine, so that the ore is not carried far | road, mouth | mine | snow, desert, grass, village | 6 x 9 m | - |
| coal loading | a coal hopper: carts and lorries fill up below the chute | the yard of a mine, beside the way out | road, mouth | mine | snow, desert, grass, city | 12 x 5 m | - |
| stone crusher | breaks big rocks and carries them up to a heap | a quarry, close to where the rock is dug | road | mine | snow, desert, grass | 10 x 3 m | - |
| digging works | an excavator beside the earth it has dug out | where a road is cut into a slope, or at a mine | road | site or mine | all | 9 x 9 m | - |
| quarry haul | a big dump truck, loaded and ready to go | the haul road of a quarry or a mine | road, mouth | mine | snow, desert, grass | 8 x 4 m | - |
| concrete works | a concrete mixer with sand, bags and boards | a building site in a street | road | site | city, town, village | 10 x 7 m | - |
| boiler yard | an old steam boiler with its gauges and a heap of fuel | behind a factory or a laundry in a town | road | street | city, town | 9 x 6 m | - |
| main valve | the big valve that shuts the water pipe | below a dam or beside a lake | road | water or partner | snow, desert, grass, city | 6 x 4 m | - |
| pit cage | the cage that takes miners down, under its wheel | over the shaft, in the middle of a mine yard | road, mouth | mine | snow, desert, grass, village | 11 x 7 m | - |
| works engine | a small steam engine on a piece of track | outside a tunnel or a mine, waiting for wagons | mouth, road | mouth or mine | snow, desert, grass, village | 8 x 3 m | - |
| end of the line | the rails stop here at a buffer | the last metres of a siding | road | mouth or end | all | 7 x 3 m | - |
| tunnel signal | a railway signal that says stop before the tunnel | a few steps before a railway tunnel | mouth | mouth | all | 3 x 2 m | - |
| engine water crane | a water crane that fills steam engines | beside the rails at a small station or a mine | road, mouth | mouth or mine | snow, desert, grass, town, village | 11 x 4 m | - |
| level crossing | the gate, the cross and the red lamps of a crossing | where a road and a railway meet, near the tunnel | road | mouth or crossing | all | 7 x 2 m | - |
| stone yard crane | a low crane on wheels that lifts heavy loads | a goods yard or a stone yard by the road | road | street or crossing | city, town, desert | 11 x 5 m | - |
| cable laying | two reels of cable, and the coil that is left | where a new power or telephone line is laid along a road | road | street or crossing | all | 7 x 3 m | - |
| small railway halt | a platform with a shelter, a bench and a clock | the only stop of a small railway, near its tunnel | road | mouth | all | 12 x 7 m | - |
| wagon turntable | a round table that turns wagons to another track | a small railway yard in front of a tunnel or a mine | road, mouth | mouth or mine | snow, desert, grass, city | 11 x 9 m | - |
| pipe train | a flat wagon with a load of steel pipes | a siding near a tunnel mouth | road, mouth | mouth | snow, desert, grass, city | 11 x 3 m | - |
| oil train | a railway tank wagon on a piece of track | a siding near a tunnel mouth, waiting to be filled | road, mouth | mouth | snow, desert, grass, city | 9 x 3 m | - |
| wooden derrick | an old wooden drilling tower and its engine hut | an oil field, on open ground | road | open | desert, grass | 7 x 5 m | - |
| bottle kiln | a tall round kiln with its fires burning | an old pottery or brickworks at the edge of a town | road | street | town, village, city | 9 x 7 m | - |
| cement silos | two silos of cement with a filling screw | a building site or a concrete works by the road | road | site or mine | city, town | 7 x 4 m | - |
| pile driver | a rig that hammers a pile into the ground | where a bridge is being built | road, bridge | bridge | all | 7 x 3 m | - |
| settling tank | a round tank where dirt sinks out of the water | a waterworks below a dam or by a lake | road | water | all | 12 x 10 m | - |
| lime kiln | a long drum that turns over a fire | a cement or lime works beside its quarry | road | mine | desert, grass, city, snow | 12 x 3 m | - |
| truck weighbridge | lorries stop here and are weighed | at the way out of a mine or a goods yard | road | mine or crossing | all | 12 x 7 m | - |
| tipped ore wagon | an ore wagon that has just been tipped out | the yard of a mine | road, mouth | mine | snow, desert, grass, village | 12 x 4 m | - |
| loading gauge | an iron bow that shows if a load fits the tunnel | before a railway tunnel | mouth | mouth | all | 5 x 4 m | - |
| road drill gang | an air compressor with a hammer on its hose | where a road is being mended | road | crossing or street | all | 8 x 3 m | - |
| road rolling | a road roller beside a new piece of road | where a road is being made | road | site | all | 5 x 3 m | - |
| high work lift | a platform on a long arm | a street where lamps or walls need work | road | street or crossing | city, town | 6 x 4 m | - |
| tunnel ring yard | concrete rings ready to line a tunnel | outside a tunnel that is being made | road, mouth | mouth | all | 8 x 2 m | - |
| drill jumbo | a machine with two long drills | outside a tunnel, before the next metres are dug | mouth, road | mouth or mine | all | 9 x 3 m | - |
| gold sluice | a wooden trough that washes ore out of sand | by the water below a mine | road | water or mine | snow, desert, grass, village | 9 x 3 m | - |
| watch cabin | a glass cabin on legs that looks over the yard | over a crossing or by a goods yard | road | crossing or guard | all | 7 x 4 m | - |
| rail trolley | a small trolley that two people pump by hand | on the rails outside a tunnel or a mine | mouth, road | mouth or mine | snow, desert, grass, village | 4 x 3 m | - |
| air cowls | three air pipes that come up from below | above a bunker or a tunnel | road, mouth | mouth | all | 4 x 2 m | - |
| brick delivery | three stacks of new bricks | a street where somebody is building | road | street | city, town, village | 4 x 2 m | - |
| lit site hoarding | a covered footway of boards with lamps along it | before a house that is pulled down or built | road | street or crossing | city, town | 11 x 7 m | dug-up water main |
| switch yard gantry | a steel gantry, insulators and breakers | where power comes into a town or a works | road, end | guard or end or open | city, town, desert, snow | 12 x 5 m | cooling pipe rack |
| cooling pipe rack | big cooling pipes with valves and lit gauges | beside a power station or a dock | road, end | guard or end or water | city, desert, snow | 11 x 4 m | switch yard gantry |
| loading hopper | a hopper on legs feeds a belt | a quay or a quarry | road, end | mine or water or end | city, desert, snow | 12 x 4 m | hook block stand |
| hook block stand | the hook of a big crane, hung on a stand for repair | a harbour quay | road, end | water or site | city, town, snow | 11 x 3 m | loading hopper |
| dug-up water main | a burst pipe in a shored pit, barriers and work lights | a street closed for repairs | road | street or crossing | city, town, village | 9 x 7 m | lit site hoarding |
| salt pans | water dries in flat basins, the salt stands in white cones | flat hot ground beside a salt lake | road, end | open or end or water | desert | 12 x 9 m | salt loading |
| salt loading | salt pans with a cart waiting for the sacks | where the salt road begins | road | open or crossing | desert | 12 x 12 m | salt pans |
| charcoal burner | wood smoulders under earth, the burner sleeps in the hut beside it | a clearing in a wood | road, end | farm or end or open | grass | 12 x 6 m | forest camp, axe and stump |
| research cable trench | a cable trench with its lids off and a lit junction box | between the buildings of a research base | road, end | partner or crossing | snow, desert, grass, city, town | 12 x 5 m | telemetry stop |

### Farm

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| timber landing | logs stacked beside the road, ready to go | the edge of a wood | road, ramp | farm or ramp | snow, grass, village | 12 x 8 m | saw yard, forest camp |
| saw yard | the saw bench, its logs and the firewood it makes | near water or a road, below a wood | road | farm or partner | snow, grass, village | 12 x 9 m | timber landing |
| farmyard | a silo, hay and a fence | the middle of the fields | road | farm | grass, village | 16 x 11 m | wind pump field, hay field, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, tractor yard, plough corner, dovecote yard, axe and stump, combine harvester, hay wagon, sheep pen, pig sty, field sprayer, milk stand |
| wind pump field | a wind pump inside a fence | a field without a stream | road | farm | grass, village, desert | 13 x 7 m | farmyard |
| hay field | bales in a row and a scarecrow | after the harvest | road | farm | grass, village | 13 x 6 m | farmyard |
| village green | the well, a bench and a notice board | the middle of a village | road | street or farm | village, town | 8 x 5 m | market row |
| hen yard | a hen house, a trough and a fence | behind a farm house | road | partner | grass, village | 9 x 5 m | farmyard |
| bee garden | four hives behind a fence | near fruit trees, away from the house | road | partner | grass, village | 6 x 3 m | hay field, greenhouse row |
| greenhouse row | two greenhouses with their pump house | behind a farm, near water | road | partner | grass, village, town | 16 x 6 m | bee garden |
| hay trailer | a loaded trailer and bales waiting | the edge of a field at harvest | road | partner | grass, village, desert | 11 x 4 m | hay field, farmyard |
| cattle stop | a trough with fences either side | a track up to the pastures | road, ramp | partner | grass, village, desert | 12 x 4 m | wind pump field |
| orchard store | a notice, crates and a hand cart | beside an orchard | road | partner | grass, village, town | 9 x 6 m | bee garden |
| old windmill | a stone mill with four sails and a trailer of hay | on a rise in farm country | road, end | farm | grass, village | 9 x 10 m | big red barn, tractor yard, plough corner, round haystacks, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, dovecote yard, axe and stump, combine harvester, hay wagon, sheep pen, pig sty, field sprayer, milk stand |
| big red barn | a big red barn you can drive through | a farm in open country | road, end | farm | grass, village | 13 x 12 m | tractor yard, plough corner, round haystacks, old windmill, hen yard, farmyard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, dovecote yard, axe and stump, combine harvester, hay wagon, sheep pen, pig sty, field sprayer, milk stand |
| tractor yard | a tractor and its trailer | a farmyard, close to the barn | road, end | partner | grass, village | 12 x 3 m | big red barn, plough corner, round haystacks, old windmill |
| plough corner | a plough left at the edge of the field, a fence behind | where the field meets the road | road, end | partner | grass, village | 6 x 4 m | big red barn, tractor yard, round haystacks, old windmill |
| round haystacks | two round haystacks in a mown field | a field after the hay is cut | road, end | farm | grass, village | 13 x 5 m | big red barn, tractor yard, plough corner, old windmill |
| dovecote yard | a round stone house for doves with a water trough | the yard of an old farm or a big house | road, end | partner or street | grass, town, village | 5 x 7 m | big red barn |
| combine harvester | a big harvester waiting for the corn | a field at harvest time | road, end | partner | grass, village | 8 x 6 m | big red barn, hay wagon |
| horse stable | three boxes, two horses looking out | a farmyard | road, end | farm | grass, village | 10 x 9 m | hay wagon, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, tractor yard, plough corner, dovecote yard, axe and stump, combine harvester, sheep pen, pig sty, field sprayer, milk stand |
| grape vines | two rows of grapes on wires | a sunny slope by a village | road, ramp | farm or ramp or street | desert, grass, village | 10 x 4 m | hay wagon |
| hay wagon | a wooden wagon loaded with hay | a field road at harvest time | road, end | partner | grass, village | 7 x 3 m | round haystacks, big red barn |
| sheep pen | three sheep in a wooden pen, the gate open | a hill farm | road, end | partner or height | snow, grass, village | 7 x 7 m | pig sty |
| pig sty | a low stone sty with two pigs | behind a farm house | road, end | partner | grass, village | 6 x 4 m | sheep pen |
| field sprayer | a tank on wheels with two long arms | a big field | road, end | partner | grass, village | 11 x 5 m | tractor yard |
| milk stand | milk churns waiting for the milk lorry | where the farm track meets the road | road | partner or crossing | grass, village | 4 x 1 m | dovecote yard |
| orchard picking | an apple tree with a ladder and full crates | an orchard in autumn | road, end | farm or street | grass, village | 5 x 4 m | tree house |
| lifting pole well | a long pole lifts water from the well onto three green beds | the edge of a desert village | road, end | open or end or crossing | desert | 10 x 6 m | wind tower house, nomad camp |
| fog net | a net takes water out of the morning fog and fills a tank | a dry hill where fog comes up from the sea | road, ramp, end | height or ramp or open | desert, grass | 13 x 6 m | wind tower house |
| rubber tapper | two tapped trees, a press and sheets of rubber hung up to dry | a jungle road | road, end | farm or open or end | grass | 13 x 5 m | rope bridge path |
| honey stand | log hives under a straw roof and jars of honey on a table | a meadow beside a country road | road, end | farm or crossing | grass, village | 10 x 4 m | bee garden |
| cider yard | a press, a stone mill and the apples of the year | behind an orchard | road | farm or partner | grass, village | 8 x 5 m | orchard picking, cart shed, farmyard |
| grain elevator | a high red store with a shed to drive through | where the corn of a whole valley comes together | road, end | farm or end | grass, village, town, desert | 10 x 8 m | combine harvester, small railway halt |
| sheep dip | a long bath, one sheep swims and two wait | a hill farm | road, end | farm or partner | grass, village | 12 x 7 m | sheep pen, stream ford |
| threshing barn | thatch and stone, the big doors stand open | an old farm between its corn fields | road, end | farm | grass, village | 12 x 9 m | granary on stones, cart shed, round haystacks |
| cart shed | three open bays, a cart and tools stand dry | one side of a farmyard | road | farm or partner | snow, grass, village | 11 x 6 m | threshing barn, farmyard, horse stable |
| granary on stones | a small timber corn store on a stone base | the yard of an old farm | road | farm or partner | grass, village | 6 x 7 m | threshing barn, dovecote yard |
| old farm steading | a barn, the corn store and a cart shed round one yard | the end of a farm road | end | farm or end | grass, village | 18 x 17 m | round haystacks, cider yard |
| harvest yard | wagons bring the corn to the high store | beside the fields when the corn is cut | road, end | farm | grass, village | 10 x 12 m | combine harvester, threshing barn |

### Town

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| market row | three stalls side by side | a square or a wide street | road | street or crossing | town, village, city | 15 x 7 m | village green, bus stop square |
| bus stop square | a shelter, a bench and a lamp | a street where people wait | road | street or crossing | town, city | 10 x 8 m | market row, street corner |
| street corner | traffic lights, a hydrant and two posts to keep cars off | where two streets meet | road | street or crossing | city, town | 7 x 3 m | bus stop square |
| water tower yard | the tower that gives the place its water | the highest spot in the place | road | street or farm | grass, town, village, desert | 5 x 7 m | village green, farmyard |
| water stop | a water tower and drums to fill | a dry road between two places | road | crossing or end | desert | 12 x 8 m | desert bivouac |
| scrap corner | tyres, a skip and a burnt-out car | behind a garage, at the edge of town | road | street or partner | city, town, desert | 9 x 9 m | vehicle garage |
| memorial square | a stone memorial with benches | the middle of a town | road | street or crossing | town, village, city | 8 x 6 m | village green, market row |
| playground | swings, a bench and a lamp | behind the houses | road | street or farm | town, village, city | 6 x 7 m | bus stop square |
| back alley | two bins, old pallets and a drum | behind shops | road | street | city, town | 7 x 6 m | street corner |
| telephone corner | a telephone box, a lamp and a bench | a street corner | road | street or crossing | city, town | 6 x 6 m | bus stop square, memorial square |
| town water works | a pump house beside the water tower | near a river or a spring | road | street or water | town, city, village | 5 x 10 m | water tower yard |
| carpenter yard | planks, a saw bench and firewood | the edge of a village | road | street or farm | town, village, grass | 10 x 8 m | saw yard |
| news stand | a stall, a notice board and a bin | a busy street | road | street | city, town | 12 x 3 m | telephone corner |
| fountain square | a fountain with running water and two benches | the middle of a square | road | street | town, city | 8 x 9 m | - |
| village smithy | a forge with an anvil, firewood beside it | on the village street, where horses and carts stop | road | street or farm | village, town, grass | 13 x 3 m | - |
| clock tower square | a tall stone clock tower with a bench on each side | the middle of an old town | road, end | street or crossing | city, town, village | 11 x 7 m | bandstand green, post box corner |
| stone chapel | a small stone chapel with coloured windows, a bench by the path | the edge of a village or a quiet hill | road, end | street or farm or height | grass, town, village | 9 x 10 m | old wall |
| old cannon | an old cannon on a stone base with a flag behind | a town square, or a fort above a bridge | road, bridge, end | street or bridge or height | grass, city, town, village | 5 x 7 m | clock tower square |
| bandstand green | a round open bandstand with benches to listen from | a park or a village green | road, end | street | grass, town, village | 8 x 10 m | old cannon |
| street kiosk | a kiosk that sold papers, a bench and a lamp | a busy corner of a town | road | street or crossing | city, town | 6 x 9 m | post box corner, parked bus |
| parked bus | a bus standing by its shelter | a bus stop, left when the people went away | road | street | city, town, village | 11 x 7 m | street kiosk |
| parked car | a car left under a street lamp | any street with houses | road | street | city, town, village | 5 x 7 m | post box corner |
| delivery stop | a delivery van and the boxes it brought | behind a shop or a workshop | road | street | city, town, village | 6 x 6 m | back alley |
| post box corner | a red post box and a bench | a street corner or a village green | road | street or crossing | town, village | 6 x 2 m | telephone corner |
| petrol stop | two old petrol pumps with a car waiting | a small garage by the road | road | street or crossing | desert, city, town, village | 6 x 5 m | scrap corner |
| thatched cottage | a small thatched house with flower boxes and a bench | a village street or alone by a field | road, end | street or farm | grass, village | 9 x 9 m | garden hedge gate, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, tractor yard, plough corner, dovecote yard, axe and stump, combine harvester, hay wagon, sheep pen, pig sty, field sprayer, milk stand |
| corner shop | a shop with a striped awning and fruit outside | a street where people lived | road | street | city, town, village | 8 x 7 m | cafe tables, bicycle rack |
| roller door garage | a garage with two roller doors and old tyres | the edge of a town, by the road | road | street or crossing | desert, city, town, village | 10 x 11 m | petrol stop |
| market hall | a big roof on posts where the market was held | the market square of an old town | road, end | street or crossing | town, village | 11 x 7 m | clock tower square, milk stand |
| village gate | a stone gate with two round towers beside the road | where the old road came into a town | road | street or crossing | grass, town, village | 12 x 4 m | round stone tower |
| old tram | an old tram on what is left of its track | a wide street of a big town | road | street | city, town | 11 x 3 m | street clock, street kiosk |
| food cart | a cart that sold hot food, and a bench | a square or a busy corner | road | street or crossing | city, town, village | 5 x 5 m | cafe tables |
| cafe tables | three tables under umbrellas | a square or a harbour front | road | street | city, town, village | 9 x 3 m | corner shop, street scooter |
| bicycle rack | two bicycles left in a rack under a lamp | outside a station, a school or a shop | road | street | city, town, village | 3 x 7 m | parked bus |
| street scooter | a motor scooter on its stand | beside a cafe or a front door | road | street | city, town, village | 3 x 1 m | cafe tables |
| street clock | an iron clock on a post and a bench | a station front or a shopping street | road | street or crossing | city, town, village | 3 x 4 m | old tram |
| sundial square | a big stone sundial with benches behind it | an old square or a garden | road | street or crossing | town, village, grass | 8 x 8 m | - |
| garden lanterns | two stone lanterns beside the way | a path, a bridge or a quiet pond | road, bridge | street or water or bridge | town, village, grass | 8 x 2 m | - |
| farm cookhouse | a timber house, stove, sink and laid tables inside; the door stands open | a farm, a village or a mountain camp | road, end | farm or street or crossing or guard | snow, grass, village | 11 x 9 m | timber bunkhouse |
| town cookhouse | a stone-built house, stove, sink and laid tables inside; the door stands open | a street, near where people work | road, end | street or crossing | town, city | 11 x 9 m | town wash house |
| camp cookhouse | an army hut, stove, sink and laid tables inside; the door stands open | a camp beside the road | road, end | crossing or guard or open | desert | 11 x 9 m | camp bunkhouse |
| timber bunkhouse | a timber house, beds, a stove and chests inside; the door stands open | beside a farm, a mine or a camp | road, end | farm or mine or crossing or guard or street | snow, grass, village | 11 x 8 m | farm cookhouse |
| camp bunkhouse | an army hut, beds, a stove and chests inside; the door stands open | a camp beside the road | road, end | crossing or guard or open or mine or street | desert, city, town | 11 x 8 m | camp cookhouse, camp wash house |
| town wash house | a stone-built house, showers, basins, toilets and washing machines inside; the door stands open | behind the houses of a street or a farm | road, end | street or farm or crossing | town, city, village, grass | 12 x 9 m | town cookhouse |
| camp wash house | an army hut, showers, basins, toilets and washing machines inside; the door stands open | beside the huts where people sleep | road, end | crossing or guard or open | snow, desert | 12 x 9 m | camp bunkhouse |
| castle keep | a stone tower you can walk into: the great hall, long tables and a hearth to cook on | the middle of a castle | road, end | farm or height or crossing or guard | grass, village, town | 12 x 12 m | - |
| lit tram stop | a lit shelter on a platform, the track before it | a main street of a big town | road | street or crossing | city, town | 12 x 6 m | burnt tram, lit news stand |
| lit news stand | papers under a striped awning, the lamps still on | a street corner or a station front | road | street or crossing | city, town | 10 x 3 m | lit tram stop, phone box row |
| canopy filling station | four pumps under a lit roof | the edge of town, where cars leave | road, end | street or crossing or open | city, town, desert | 13 x 8 m | bus depot gate |
| phone box row | three lit phone boxes, one door hanging open | a square or a station front | road | street or crossing | city, town | 5 x 3 m | lit news stand |
| phone boxes and papers | phone boxes beside a news stand | the front of a station | road | street or crossing | city, town | 11 x 3 m | bus depot gate |
| broken flyover | a high road that came down, a work light where they searched | a city after the shelling | road, end | open or crossing or end | city | 13 x 8 m | burnt tram, street with fallen plant |
| burnt tram | a burnt-out tram, warning lamps at both ends | a street that was fought over | road, end | street or crossing or end | city, town | 12 x 4 m | lit tram stop, broken flyover |
| tram stopped at its stop | the tram burnt just behind its own stop | a main street after the fighting | road, end | street or open | city, town | 12 x 11 m | lit news stand |
| neon bar front | the door stands open under the neon; glass each side, tables and a bar inside | a ruined shopping street | road | street or crossing | city | 9 x 8 m | phone box row, street with fallen plant |
| neon corner | a bar with its sign on, a phone box row beside it | the last lit corner of a street | road | street or crossing | city | 16 x 8 m | burnt tram |
| all-night diner | a diner you can walk into: red booths by the glass, a counter with stools, the grill behind it | a main street or a stop on a long road | road | street or crossing | city, town | 9 x 8 m | neon bar front, canopy filling station |
| food shop | a shop you can walk into: full shelves, cold cases, a till by the door | the corner everybody walks to | road | street or crossing | city, town | 9 x 8 m | phone box row, self-service laundrette |
| self-service laundrette | a laundrette you can walk into: a row of washers, dryers two high, a bench to wait on | a back street between blocks of flats | road | street | city, town | 9 x 8 m | food shop, back alley |
| games arcade | an arcade you can walk into: ten lit machines and a pool table | a street that never slept | road | street or crossing | city | 9 x 8 m | neon bar front |
| bar and arcade | two open doors side by side under neon: a bar and a games arcade | the street people went to at night | road | street | city | 21 x 8 m | all-night diner |
| small cinema | a cinema you can walk into: red seats, a bright screen, popcorn by the door | a square people came to in the evening | road | street or crossing | city, town | 9 x 8 m | all-night diner |
| street police station | a police station you can walk into: a desk, files, and a cell with its gate open | a street with trouble | road | street or crossing | city, town | 9 x 8 m | corner bank |
| corner bank | a bank you can walk into: tellers behind glass and an open vault with gold | the corner of a main street | road | street or crossing | city, town | 9 x 8 m | street police station |
| street clinic | a clinic you can walk into: a desk, waiting chairs, two beds and a curtain | a street near the fighting | road | street or crossing | city | 9 x 8 m | food shop |
| station hotel | a hotel lobby you can walk into: a desk with keys, sofas, a lift | a square or a street by the station | road | street or crossing | city, town | 9 x 8 m | small cinema |
| barber shop | a barber you can walk into: three chairs before the mirrors, a striped pole outside | a side street | road | street or crossing | city, town | 9 x 8 m | food shop |
| gun shop | a gun shop you can walk into: rifles on the wall, pistols under glass | a street where people stopped trusting the police | road | street or crossing | city, town, desert | 9 x 8 m | street police station |
| town swimming pool | a pool you can walk into and wade through: lanes, a guard's chair, loungers | a town with a school and a park | road | street or crossing | city, town | 9 x 8 m | log sauna |
| log sauna | a sauna you can walk into: wooden steps, a stove with hot stones, a cold barrel | a cold country, or behind the swimming pool | road | street or crossing | snow, city, town | 9 x 8 m | town swimming pool |
| weights gym | a gym you can walk into: running belts, weights, a punch bag | a city street, or beside a barracks | road | street or crossing | city, town | 9 x 8 m | street clinic |
| red light nightclub | a nightclub you can walk into: a red dance floor, big speakers, a small bar | a street that never slept | road | street or crossing | city | 9 x 8 m | neon bar front |
| red light house | a house you can walk into: red lamps, velvet sofas, heavy curtains, three closed doors | the red-light street of a city | road | street or crossing | city | 9 x 8 m | red light nightclub |
| town bakery | a bakery you can walk into: a brick oven alight, shelves of bread, two tables | a corner of an old town | road | street or crossing | city, town | 9 x 8 m | street butcher |
| street butcher | a butcher you can walk into: meat on hooks, a block with a cleaver, a cold case | a market street | road | street or crossing | city, town | 9 x 8 m | town bakery |
| flower shop | a flower shop you can walk into: buckets of flowers, hanging baskets | a street by a park or a church | road | street or crossing | city, town | 9 x 8 m | town chapel |
| town post office | a post office you can walk into: counters behind glass, letters in pigeon holes, sacks of mail | a square or a main street | road | street or crossing | city | 9 x 8 m | corner bank |
| old schoolroom | a schoolroom you can walk into: desks before a blackboard, a map, a globe | near houses and a park | road | street or crossing | city | 9 x 8 m | old bookshop |
| town chapel | a chapel you can walk into: pews, candles, windows of coloured glass | a quiet corner of a town, or beside graves | road | street or crossing | city | 9 x 8 m | flower shop |
| radio studio | a radio station you can walk into: a mixing desk, a microphone, turntables, records | a city street under a tall mast | road | street or crossing | city, town | 9 x 8 m | record shop |
| street casino | a casino you can walk into: slot machines, a card table, a wheel | a bright street of a city at night | road | street or crossing | city, town | 9 x 8 m | red light nightclub |
| motorbike garage | a garage you can walk into: a motorbike on its stand, tools on the wall, tyres | a side street, or a road out of town | road | street or crossing | city, town | 9 x 8 m | record shop |
| record shop | a record shop you can walk into: boxes of records, guitars on the wall | a street with a club and a bar | road | street or crossing | city, town | 9 x 8 m | radio studio |
| town hall | a town hall you can walk into: a desk, a council table, flags, and a clock tower over it | the main square of a town | road, end | street or crossing or open | city, town | 13 x 10 m | fountain square |
| town centre | the main square: a fountain between two benches, the town hall with its clock tower behind it | where the streets of a town meet | road, end | street or crossing or open | city, town | 16 x 18 m | market row, post box corner |
| golden dome mosque | a mosque you can walk into: a golden dome, a minaret, a red carpet, a ring of lamps | a quiet corner of a town, with a yard before it | road, end | street or crossing or open | city, town, desert | 12 x 10 m | fountain square |
| town park | a park: its gate, a pond with ducks, a broad tree with a round bench, a bandstand | between the houses of a town | road, end | street or crossing or open | city, town, grass | 17 x 18 m | playground |
| slide and seesaw | a slide and a seesaw, with a bench under a broad tree | a park, or behind houses | road, end | street or crossing or open | city, town, grass, village | 6 x 10 m | town park |
| duck pond | a round pond with ducks, reeds and lilies, two benches beside it | a park or a village green | road, end | street or crossing or open | city, town, grass, village | 8 x 8 m | town park |
| old bookshop | a bookshop you can walk into: shelves to the ceiling, a reading chair | an old street by a school | road | street or crossing | city, town | 9 x 8 m | barber shop |
| bus depot gate | a lit sign with a clock and the times of the buses | the way into a depot | road, end | street or crossing | city, town | 6 x 2 m | canopy filling station, parked bus |
| bus depot yard | the sign in front, a bus behind it | a depot at the edge of town | road, end | street or open or end | city, town | 11 x 7 m | canopy filling station |
| street with fallen plant | a cooling plant that fell off a roof, with a piece of the roof under it | below a tall building that was hit | road, end | street or end | city | 9 x 6 m | neon bar front, broken flyover |
| lit traffic gantry | the lights of a wide street, still changing over an empty lane | before a crossing of a big city | road, end | crossing or street | city, town | 12 x 2 m | broken flyover |
| wind tower house | a mud house with a dome, its tower catches the wind | an old desert village | road, end | open or end or crossing | desert | 10 x 8 m | lifting pole well |
| inn at the crossing | the sign of The Ship, a bench under it | an inn where two roads meet | road | crossing or street | snow, grass, village, town | 6 x 2 m | thatched cottage, stream ford, village green |
| ship inn | a cottage that sells beer, its sign by the road | the first house of a harbour village | road | street or water | snow, grass, village, town | 9 x 10 m | net loft, village washing place |
| pub with a cellar | a stone and timber pub you can walk into: bar, casks, a hatch to the cellar, tables by the fire, a front and a back door | the middle of a village, by the green or a crossing | road, end | street or crossing or farm | village, grass, snow, town | 13 x 11 m | village post office, village green |
| chapel with pews | a chapel you can walk into: pews, an altar with candles, coloured windows and a bell over the door | a village or a quiet hill above it | road, end | street or farm or height | village, grass, town | 10 x 12 m | old wall |
| village school | one school room you can walk into: desks before the blackboard, coats on their hooks, a bell on the roof | a village, a little way back from the road | road, end | street or farm or crossing | village, town, grass, snow | 12 x 11 m | playground, doctor's house |
| doctor's house | a white house with a waiting room and a practice behind it: couch, medicines, scales; two doors | near the middle of a village or a small town | road, end | street or crossing or farm | village, town, snow | 12 x 11 m | village school |
| village post office | a post office you can walk into: a counter with brass bars, pigeon holes, parcels, a letter box outside | the main street | road, end | street or crossing | village, town, snow | 12 x 11 m | post box corner, pub with a cellar |
| blacksmith's cottage | a thatched cottage with the smith's open workshop beside it: forge, anvil, bed and hearth | the edge of a village, where carts and horses pass | road, end | street or farm or crossing | village, grass, town | 13 x 11 m | horse stable |
| castle gatehouse | a gatehouse people walk through, with guard room, stairs, a drop gate and holes over the passage; too narrow for a tank, so it stands beside the road | the way into a castle | road, end | guard or height or crossing or farm | grass, village, town | 13 x 9 m | castle keep, castle great hall |
| castle great hall | a hall you can walk into: a long laid table, a great hearth, high seats and a gallery with stairs | inside the walls of a castle | road, end | height or farm or guard or crossing | grass, village, town | 11 x 12 m | castle gatehouse, castle keep |
| public library | a public library you can walk into: tall shelves, a reading table and a desk | a square, or a street by a school | road | street or crossing | city, town | 9 x 8 m | - |
| town museum | a town museum you can walk into: a bust, a vase, a crystal under glass and old paintings | a square with a statue or a fountain | road | street or crossing | city, town | 9 x 8 m | - |
| pet shop | a pet shop you can walk into: cages, a tank of fish, sacks of feed | a street with small shops | road | street or crossing | city, town | 9 x 8 m | - |
| toy shop | a toy shop you can walk into: bears, a rocking horse, shelves of boxes | a street with a cinema or a square | road | street or crossing | city, town | 9 x 8 m | - |
| tailor shop | a tailor shop you can walk into: coats on a rail, two dummies, a mirror and cloth | a side street in a town | road | street or crossing | city, town | 9 x 8 m | - |
| shoe shop | a shoe shop you can walk into: shelves of boots and shoes, a bench to try them on | a shopping street | road | street or crossing | city, town | 9 x 8 m | - |
| town pharmacy | a town pharmacy you can walk into: jars to the ceiling and a long counter | a street by a clinic | road | street or crossing | city, town | 9 x 8 m | - |
| dentist room | a dentist room you can walk into: two chairs under their lamps, a sink, seats to wait on | a street with offices | road | street or crossing | city, town | 9 x 8 m | - |
| pizza kitchen | a pizza kitchen you can walk into: a brick oven alight, tables and flour | a street with a cinema and a club | road | street or crossing | city, town | 9 x 8 m | - |
| corner cafe | a corner cafe you can walk into: small tables, a cake counter, a red sofa | a corner by a square or a station | road | street or crossing | city, town | 9 x 8 m | - |
| noodle bar | a noodle bar you can walk into: steaming pots behind a long counter with stools | a narrow street of a city at night | road | street or crossing | city, town | 9 x 8 m | - |
| ice cream parlour | an ice cream parlour you can walk into: a long cold case of ice cream, stools, small tables | a street by a park or the water | road | street or crossing | city, town | 9 x 8 m | - |
| sweet shop | a sweet shop you can walk into: jars of sweets on every wall | a street by a school | road | street or crossing | city, town | 9 x 8 m | - |
| hardware shop | a hardware shop you can walk into: a bench of tools, crates, barrels of nails | a street near a building site | road | street or crossing | city, town, desert | 9 x 8 m | - |
| paint shop | a paint shop you can walk into: tins of every colour and a table to mix them | a side street near a building site | road | street or crossing | city, town | 9 x 8 m | - |
| television shop | a television shop you can walk into: rows of screens, all of them on | a bright shopping street | road | street or crossing | city, town | 9 x 8 m | - |
| photo studio | a photo studio you can walk into: a camera on its legs before a cloth, lamps, prints on the wall | a street with offices and shops | road | street or crossing | city, town | 9 x 8 m | - |
| art gallery | an art gallery you can walk into: paintings on white walls, two easels, a bust | a quiet street of old houses | road | street or crossing | city, town | 9 x 8 m | - |
| piano bar | a piano bar you can walk into: a piano, small tables, red curtains | a street with a theatre or a hotel | road | street or crossing | city, town | 9 x 8 m | - |
| small theatre | a small theatre you can walk into: a stage with red curtains and rows of seats | a square people came to in the evening | road | street or crossing | city, town | 9 x 8 m | - |
| jeweller shop | a jeweller shop you can walk into: gold under glass, a safe behind the counter | the best street of a city | road | street or crossing | city, town | 9 x 8 m | - |
| clock shop | a clock shop you can walk into: tall clocks and wall clocks, all at the same hour | an old street | road | street or crossing | city, town | 9 x 8 m | - |
| pawn shop | a pawn shop you can walk into: a tall clock, a rocking horse, old things people gave up | a poor street of a city | road | street or crossing | city, town | 9 x 8 m | - |
| newspaper office | a newspaper office you can walk into: desks with screens, papers in bales, a wall of notes | a city street with offices | road | street or crossing | city, town | 9 x 8 m | - |
| print shop | a print shop you can walk into: two presses, bales of paper, prints drying | a street of workshops | road | street or crossing | city, town | 9 x 8 m | - |
| street office | a street office you can walk into: desks, files, a map and a sofa | a city street, over the shops | road | street or crossing | city, town | 9 x 8 m | - |
| travel agency | a travel agency you can walk into: a big map, posters of far places, two desks | a street by the station | road | street or crossing | city, town | 9 x 8 m | - |
| taxi office | a taxi office you can walk into: a radio desk, a street map, a sofa for the drivers | a corner by a station or a club | road | street or crossing | city, town | 9 x 8 m | - |
| ticket hall | a ticket hall you can walk into: ticket windows, a big clock, benches | beside a railway or a tram line | road | street or crossing | city, town | 9 x 8 m | - |
| fire station | a fire station you can walk into: coats and helmets on hooks, hoses, a pole from upstairs | a wide street near the middle of a city | road | street or crossing | city, town | 9 x 8 m | - |
| undertaker room | an undertaker room you can walk into: two coffins, tall lamps, heavy curtains | a street by a chapel or a graveyard | road | street or crossing | city, town | 9 x 8 m | - |
| animal doctor | an animal doctor you can walk into: cages, a steel table, a shelf of jars | a street by a park, or a farm road | road | street or crossing | city, town | 9 x 8 m | - |
| day nursery | a day nursery you can walk into: cots, toys on a rug, a rocking horse | a quiet street with houses | road | street or crossing | city, town | 9 x 8 m | - |
| block of flats | a block of flats you can walk into: post boxes, a bench and a lift | a city street | road | street or crossing | city | 9 x 8 m | - |
| small brewery | a small brewery you can walk into: two tall copper vats, barrels and a tasting bar | a street by a pub or the water | road | street or crossing | city, town | 9 x 8 m | - |
| fish shop | a fish shop you can walk into: fish on ice, a tank, barrels | a street by a harbour or a market | road | street or crossing | city, town | 9 x 8 m | - |
| fighting school | a fighting school you can walk into: a red mat, punch bags and lockers | an upper street of a city | road | street or crossing | city, town | 9 x 8 m | - |
| metal workshop | a metal workshop you can walk into: lathes, a bench of tools, crates | a street of workshops, or behind a factory | road | street or crossing | city, town, desert | 9 x 8 m | - |
| burger bar | a burger bar you can walk into: a hot plate, a counter and red benches | a corner by a car park or a cinema | road | street or crossing | city, town | 9 x 8 m | - |
| sushi bar | a sushi bar you can walk into: a long counter, stools and fish on ice | a lane with lights at night | road | street or crossing | city, town | 9 x 8 m | - |
| fried chicken shop | a fried chicken shop you can walk into: fryers, a hot counter and high stools | a busy street that is open late | road | street or crossing | city, town | 9 x 8 m | - |
| phone shop | a phone shop you can walk into: glass counters and lit screens | a shopping street | road | street or crossing | city, town | 9 x 8 m | - |
| eye doctor | an eye doctor you can walk into: a test chart, a big chair and shelves of glasses | a street with a chemist | road | street or crossing | city, town | 9 x 8 m | - |
| tattoo studio | a tattoo studio you can walk into: a reclining chair, drawings on the wall and a lamp | a street of bars | road | street or crossing | city, town | 9 x 8 m | - |
| computer cafe | a computer cafe you can walk into: two rows of screens and a coffee counter | a side street near a school | road | street or crossing | city, town | 9 x 8 m | - |
| charity shop | a charity shop you can walk into: second-hand coats, books and old lamps | a quiet shopping street | road | street or crossing | city, town | 9 x 8 m | - |
| carpet shop | a carpet shop you can walk into: rolls and rugs laid out | a market street | road | street or crossing | city, town | 9 x 8 m | - |
| furniture shop | a furniture shop you can walk into: sofas, beds and tall clocks for sale | a wide shopping street | road | street or crossing | city, town | 9 x 8 m | - |
| karaoke bar | a karaoke bar you can walk into: a small stage, a big screen and sofas | a street of bars | road | street or crossing | city, town | 9 x 8 m | - |
| betting shop | a betting shop you can walk into: screens with the races and a pay desk | a street with a pub | road | street or crossing | city, town | 9 x 8 m | - |
| tea room | a tea room you can walk into: round tables, a cake counter and a tall clock | a square or a street by a park | road | street or crossing | city, town | 9 x 8 m | - |
| sports shop | a sports shop you can walk into: shoes, track suits and a punch bag | a shopping street or by a gym | road | street or crossing | city, town | 9 x 8 m | - |
| town court | a town court you can walk into: the bench of the judge and rows of seats | a square beside the town hall | road | street or crossing | city, town | 9 x 8 m | - |
| car showroom | a car showroom you can walk into: a shining car, a desk and keys | a wide road by a petrol station | road | street or crossing | city, town | 9 x 8 m | - |

### Ramp

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| ramp foot | a steep hill sign and blocks at the bottom of the slope | where a road begins to climb | ramp | ramp | all | 7 x 3 m | ramp rail |
| ramp rail | guard rail along the open side | the outside of a slope or a bend | ramp | ramp | snow, desert, grass, city, town | 13 x 1 m | ramp foot |
| held-up bank | cages of rock hold the bank beside the road | a road cut into a slope | ramp | ramp | desert, grass, town, village, snow | 13 x 2 m | ramp rail |
| snow gate | tall markers and a barrier for when the pass is shut | the foot of a mountain pass | ramp | ramp | snow | 13 x 7 m | winter camp |
| brake stop | spare tyres, drums and a lamp at the top of a long hill | before a long way down | ramp | ramp | desert, city, grass | 6 x 7 m | ramp foot |
| ramp guard | a pillbox that looks down the slope | the top of a road into a base | ramp | ramp | snow, desert, grass, city | 7 x 8 m | ramp foot, gun position |
| hairpin camp | sandbags and a lookout on the bend | the bend halfway up | ramp | ramp | snow, desert, grass | 12 x 7 m | ramp guard |
| road menders | cones, a saw horse and bricks where the edge has slipped | after rain on a slope | ramp | ramp | grass, town, village, desert, city | 11 x 6 m | held-up bank |
| timber chute | logs waiting at the bottom of the slope | below a wood on a hill | ramp | ramp | snow, grass, village | 10 x 8 m | timber landing |
| ramp works | planks, cones and a lifting tripod | a ramp being built | ramp | ramp | snow, desert, grass, city, town | 9 x 6 m | road menders |
| ramp traps | steel traps at the foot of the slope | where a tank must slow down | ramp | ramp | snow, desert, grass, city | 7 x 5 m | ramp guard, tank traps |
| old wall | a broken wall beside the climb | a road older than the war | ramp | ramp | grass, town, village, desert, snow | 14 x 4 m | held-up bank |
| roadside phone | help is one call away | beside a lonely mountain road or before a tunnel | road, ramp | ramp or mouth | snow, desert, city, town | 2 x 1 m | - |

### Bridge

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| bridge guard | a hut, a barrier and a lamp at the bridge head | each end of a bridge that matters | bridge | bridge | snow, desert, grass, city, town | 6 x 7 m | concrete watch |
| bridge rail | rails that lead onto the bridge | the last metres before a bridge | bridge | bridge | all | 13 x 3 m | bridge guard |
| bridge repairs | scaffold, bricks and pipes for the bridge | under or beside an old bridge | bridge | bridge | desert, city, town, grass | 11 x 6 m | bridge rail |
| demolition point | drums and wire where somebody meant to blow it up | one end of a bridge in a war | bridge | bridge | snow, desert, grass | 9 x 6 m | bridge guard |
| bridge lights | a floodlight over the crossing | a bridge used at night | bridge | bridge | city, snow, desert | 4 x 4 m | bridge guard |
| canyon lookout | a platform with steps to see down into the canyon | the rim of a canyon | bridge, ramp | bridge or height | desert, grass, snow | 12 x 7 m | bridge rail |
| ferry stores | crates and rope left where the ferry was | an old crossing beside the new bridge | bridge | water | grass, town, village | 6 x 7 m | bridge guard |
| toll house | a small stone house and a barrier | an old bridge you once paid to cross | bridge | bridge | grass, town, village, city | 5 x 6 m | bridge guard |
| bridge traps | steel traps and a mortar pit | a bridge somebody means to keep | bridge | bridge | snow, desert, grass, city | 7 x 8 m | bridge guard, tank traps |
| bridge builders | planks, a tripod and logs | a bridge just finished | bridge | bridge | snow, desert, grass, city, town | 9 x 8 m | bridge repairs |
| bridge building store | steel frames, beams and planks for a field bridge | near a river or a canyon, where engineers will build | bridge, road | bridge or water | all | 8 x 3 m | bridge laying tank |
| bridge laying tank | a tank that lays a road over a gap, its bridge half open | close to a canyon or a river | bridge, road | bridge or water | snow, desert, grass, city | 10 x 4 m | bridge building store |

### Entrance

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| mouth guard | a hut, blocks and a floodlight beside the way in | every tunnel somebody uses for war | mouth | mouth | snow, desert, grass, city, town | 9 x 7 m | concrete watch |
| mouth lamps | a lamp and road markers so drivers find the way in | a road tunnel | mouth | mouth | all | 7 x 5 m | mouth guard |
| mine mouth stores | tubs, pit props and a heap of rock outside a mine | a mine with a track going in | mouth | mine | desert, grass, snow, village | 12 x 8 m | pit head |
| mouth fans | a fan, a generator and pipes that keep the air good | a long tunnel | mouth | mouth | city, snow, desert | 7 x 5 m | mouth lamps |
| rail portal yard | a wagon and a lamp by an old railway tunnel | where the track goes into the hill | mouth | mouth | grass, town, city, snow | 12 x 7 m | goods siding |
| sandbag mouth | sandbags in front, crates behind | a tunnel that was fought over | mouth | mouth | snow, desert, grass | 8 x 5 m | mouth guard |
| rockfall works | cages and rubble where the hill came down | under a steep cliff | mouth, ramp | mouth or ramp | desert, grass, snow, village | 10 x 5 m | held-up bank |
| smugglers door | a few crates and drums nobody should see | a small way in, away from the road | mouth | mouth | grass, village, town | 6 x 6 m | - |
| bunker porch | steel posts, a warning board and a cooling unit | a bunker cut into a hill | mouth | mouth | snow, desert, city | 10 x 5 m | mouth fans |
| dug earth | a heap of rock, planks and a lamp by a new tunnel | a tunnel dug this year | mouth | mouth | snow, desert, grass, village | 12 x 9 m | spoil heaps, mine mouth stores |
| trapped mouth | steel traps and a lookout at the way in | a tunnel into a base | mouth | mouth | snow, desert, grass, city, town | 9 x 8 m | mouth guard |
| village tunnel | a notice, a bench and a lamp | a foot tunnel people use every day | mouth | mouth | grass, village, town | 8 x 5 m | mouth lamps |
| winter mouth | a sledge, firewood and road markers | a tunnel under a pass | mouth | mouth | snow | 9 x 4 m | snow gate |
| tunnel air tower | the bad air of the tunnel leaves here | beside a road tunnel | mouth | mouth | snow, desert, grass, city, town | 6 x 6 m | tunnel control hut |
| tunnel control hut | people watch the air, the lights and the traffic in the tunnel | outside a tunnel mouth | mouth | mouth | snow, desert, grass, city, town | 7 x 5 m | tunnel air tower |

### Field

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| Tiberium samples | barrels, a warning board and a tank of the stuff | the edge of a Tiberium field | field | field | all | 6 x 5 m | Tiberium lab tent |
| Tiberium lab tent | a tent for the people who study it | upwind of a field | field | field | snow, desert, grass | 11 x 9 m | Tiberium samples |
| harvester stop | spare tyres, fuel and a lamp for the harvesters | the road between a field and a refinery | field, road | field | all | 8 x 7 m | Tiberium samples |
| spill barrier | blocks and barrels to keep it from spreading | where Tiberium came too close to a road | field | field | city, snow, town, desert | 7 x 3 m | Tiberium samples |
| Tiberium pump | a storage tank with its pipe rack | beside a big field | field | field | desert, snow, city | 10 x 13 m | pipe yard |
| Tiberium fence | wire round the edge with warning boards | a field too close to people | field | field | snow, desert, grass, city | 7 x 4 m | Tiberium samples |
| Tiberium drill | a tripod over the crystal with barrels to carry it | the middle of a study | field | field | snow, desert, grass, city, town | 9 x 3 m | Tiberium lab tent |
| overgrown greenhouse | a greenhouse where the wrong thing grew | a farm the field reached | field | field | grass, village, town | 7 x 8 m | Tiberium fence |
| Tiberium extractor | a pump that draws crystal into a glowing tank | on the edge of a Tiberium field | field | field | snow, desert, grass, city | 6 x 5 m | - |
| giant crystals | Tiberium crystals as high as a house | the oldest part of a Tiberium field | field, cavern | field | snow, desert, grass, city | 7 x 7 m | - |
| changed tree | a tree with glowing pods and crystals at its roots | the edge of a Tiberium field | field | field | grass, desert, snow, city | 6 x 5 m | - |
| Tiberium column yard | a tall column with glowing glass parts the crystal by heat; steam at the top | beside a big Tiberium field | field | field | snow, desert, grass, city | 6 x 6 m | Tiberium core drill |
| Tiberium core drill | a drill and a table with cores, the last ones glow | the edge of a Tiberium field | field | field | snow, desert, grass, city, town | 9 x 4 m | wash arch by the field |
| wash arch by the field | who comes out of the field walks through and is washed | the path between a Tiberium field and its laboratory | field | field | snow, desert, grass, city, town | 8 x 4 m | Tiberium core drill |
| field sensor ring | six sensors round a mast listen to the ground | beside a Tiberium field that is still growing | field | field | snow, desert, grass, city | 10 x 11 m | Tiberium core drill |

### Tunnel

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| tunnel fan | a fan on a stand and its fuse box | every long road tunnel | tunnel | - | snow, desert, city, grass, town | 6 x 2 m | cable run |
| cable run | coils of cable and a toolbox | a tunnel being wired | tunnel | - | snow, desert, city, grass, town | 9 x 2 m | tunnel fan |
| tunnel rack | a steel shelf of stores | a tunnel used as a shelter | tunnel | - | all | 7 x 2 m | - |
| drill point | a compressor, bottles and broken rock | the end of a tunnel still being dug | tunnel | - | desert, grass, snow, village | 8 x 2 m | ore tubs |
| ore tubs | a tub on its track | a mine | tunnel | - | desert, grass, snow, village | 8 x 2 m | drill point |
| pit props | firewood and props kept dry | a mine or an old tunnel | tunnel | - | desert, grass, snow, village | 8 x 2 m | ore tubs |
| tunnel barricade | logs and stakes someone fought behind | the narrow part of a tunnel | tunnel | - | all | 8 x 2 m | sandbag wall |
| sandbag wall | a low wall of sandbags against the side | halfway along, where both ends are seen | tunnel | - | all | 8 x 2 m | tunnel barricade |
| pipe joint | a length of thick pipe on the floor with a toolbox | a tunnel with services | tunnel | - | snow, desert, city, town | 9 x 2 m | cable run |
| water in the tunnel | a pump and drums, because every tunnel leaks | the lowest part | tunnel | - | snow, desert, city, grass, town | 9 x 2 m | pipe joint |
| drum rack bay | fuel on a rack, away from the rain | near a garage or a base | tunnel | - | snow, desert, city | 9 x 2 m | tunnel rack |
| Tiberium leak | a spill with barrels round it | a tunnel close under a field | tunnel | - | all | 8 x 2 m | - |
| plank bay | sawn planks for the walls | a tunnel being lined | tunnel | - | all | 7 x 2 m | pit props |
| night watch | a table, a stool and a crate | where a guard sits all night | tunnel | - | all | 9 x 2 m | - |
| tunnel lockers | lockers and a bench | a shift changes here | tunnel | - | snow, desert, city | 8 x 1 m | - |
| tunnel rubble | rock and broken wall swept aside | an old tunnel that has fallen in before | tunnel | - | all | 7 x 2 m | tunnel barricade |
| gas store | bottles in a row with a drum | near where men cut or weld | tunnel | - | snow, desert, city, grass, town | 7 x 1 m | cable run |
| sledge bay | a sledge out of the snow | the first part of a tunnel in a pass | tunnel | - | snow | 6 x 2 m | winter mouth |
| battery bay | racks of batteries that keep the lamps on | a side bay of a long tunnel or a bunker | tunnel | - | all | 5 x 1 m | - |
| server row | five computer racks with green lamps | the computer room of a bunker | tunnel, cavern | - | snow, desert, grass, city | 5 x 1 m | - |
| drill corner | a drill on a pillar and a tool box | a small workshop in a side bay | tunnel | - | all | 4 x 2 m | - |
| mending bench | a workbench with a vice and its tools | a side bay where tunnel machines are mended | tunnel | - | all | 3 x 2 m | - |
| welding place | welding bottles and a steel table | where pipes and rails are mended | tunnel, cavern | - | all | 3 x 2 m | - |
| fire point | buckets of sand and bottles against fire | every long tunnel and every store has one | tunnel, cavern | - | all | 3 x 1 m | - |
| tunnel switchboard | dials, lamps and big levers for the power | the power bay of a tunnel or a bunker | tunnel, cavern | - | all | 4 x 2 m | - |
| tunnel pump | an electric pump that keeps the tunnel dry | the lowest place of a tunnel | tunnel | - | all | 4 x 2 m | - |
| covered load | something under a sheet, tied down with ropes | left in a side bay until the lorry comes | tunnel, cavern | - | all | 4 x 3 m | - |
| weapon rack | spears, swords and shields in a rack | the guard room of an old tunnel | tunnel | - | desert, grass | 3 x 1 m | - |
| suit room | two lockers with space suits | beside the airlock of a rocket base | tunnel, cavern | - | snow, desert, grass, city | 7 x 2 m | - |
| boot rack wall | wet coats and boots come off here | a tunnel, just inside | tunnel | - | all | 3 x 1 m | - |
| drinks machine | somebody always wants something | a lit tunnel with people in it | tunnel | - | all | 5 x 1 m | - |
| fuse cupboard | the lights of this tunnel hang on it | a tunnel wall | tunnel | - | all | 2 x 1 m | - |
| air filter | keeps gas out and air coming | a tunnel wall | tunnel | - | all | 3 x 1 m | - |
| stretcher wait | left ready for the next one | a tunnel to a sick bay | tunnel | - | all | 3 x 1 m | - |
| locked rifles | a locker near the way out | a tunnel wall by a guard | tunnel | - | all | 2 x 2 m | - |
| orders board | the map and what to do today | a tunnel wall where people pass | tunnel | - | all | 3 x 1 m | - |
| emergency phone | a telephone and two fire bottles in a red cabinet | every road tunnel has them along its wall | tunnel | - | all | 2 x 1 m | - |
| tunnel cold tanks | a row of cold tanks along the wall | a side bay of a laboratory tunnel | tunnel | - | snow, desert, grass, city | 6 x 2 m | tunnel glove box |
| tunnel glove box | a lit glove box with a crystal in it | a laboratory tunnel, out of the way of the vehicles | tunnel | - | snow, desert, grass, city | 4 x 2 m | tunnel cold tanks |
| tunnel laser bench | a bench where a beam is tested | a laboratory tunnel: a long dark place is good for light | tunnel | - | snow, desert, grass, city | 4 x 2 m | tunnel cold tanks |

### Cavern

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| ore works | a tub on its track, a heap of rock and a compressor | a big cave in a working mine | cavern | - | desert, grass, snow, village | 10 x 8 m | drill point |
| cave store | two steel shelves and pallets | a dry cave near a road | cavern | - | all | 10 x 5 m | tunnel rack |
| hidden camp | a tent, a fire and firewood out of the weather | a cave with an open mouth | cavern | - | snow, desert, grass, village | 13 x 7 m | patrol camp |
| cave garage | a wrecked tank being taken apart for its parts | a cave a tank could be towed into | cavern | - | snow, desert, city | 10 x 7 m | drum rack bay |
| cave pump house | a cooling unit, a pipe and a set of steps | a cave with water in it | cavern | - | snow, desert, grass, city | 9 x 7 m | water in the tunnel |
| Tiberium cellar | vats and barrels in rows | below a Tiberium field | cavern | - | all | 13 x 7 m | Tiberium leak |
| smugglers cave | crates and a hand truck nobody should see | a cave near a border | cavern | - | grass, village, town, desert, snow | 12 x 6 m | smugglers door |
| cave power room | generators and a substation behind warning boards | a bunker under a hill | cavern | - | snow, desert, city | 8 x 7 m | cable run |
| cave ammunition | missile racks and long crates | deep in, behind a door | cavern | - | snow, desert, city | 11 x 5 m | ammunition point |
| cave lift | a tripod over a shaft, planks and a heap of rock | where a mine goes deeper | cavern | - | desert, grass, snow, city | 11 x 7 m | ore works |
| cave hospital | beds in a row and lockers | a cave used as a shelter | cavern | - | snow, desert, grass, city, town | 11 x 5 m | - |
| cave workshop | a saw bench, planks and tools | a big project under a hill | cavern | - | snow, desert, city | 7 x 8 m | cave garage |
| boat cave | boats pulled up out of sight | a cave near water | cavern | water | snow, grass, village, town | 11 x 6 m | smugglers cave |
| mushroom farm | beds of earth, a trough and crates | a cool cave near a village | cavern | - | grass, village, town | 7 x 7 m | cave store |
| last stand | a mortar pit and its ammunition | the deepest cave of a base | cavern | - | snow, desert, grass, city | 12 x 5 m | cave ammunition |
| Tiberium dig | a tripod, a tub and glowing crystals | a cave that broke into a field | cavern | - | all | 10 x 7 m | Tiberium cellar |
| specimen lab | three specimens in green fluid with a rack behind | a secret laboratory under a mountain | cavern | - | snow, desert, grass, city | 9 x 5 m | - |
| cave loader | a fork lift between shelves | a store under a hill | cavern | - | all | 5 x 5 m | - |
| Tiberium vat | a glowing vat, with a walkway to look into it | a hidden works where Tiberium is made ready | cavern | - | all | 10 x 5 m | - |
| beam laboratory | a beam machine on a bench, computers behind it | a secret laboratory under a mountain | cavern | - | snow, desert, grass, city | 5 x 4 m | - |
| planning table | a round table with a glowing map, computers behind it | the command room of a bunker | cavern | - | snow, desert, grass, city | 5 x 6 m | - |
| sleeping capsules | three capsules, somebody sleeps in each | a secret laboratory deep under a hill | cavern | - | snow, desert, grass, city | 10 x 2 m | - |
| hammer forge | a steam hammer with hot iron on its anvil | a hidden works in a big cave | cavern | - | all | 11 x 4 m | - |
| turning shop | a lathe and the shelf with its metal | a workshop in a big cave | cavern | - | all | 7 x 5 m | - |
| packing line | crates roll along a line to be packed | a store hidden in a big cave | cavern | - | all | 9 x 6 m | - |
| cave control room | a control desk with its screens and map | a command post deep in the rock | cavern | - | all | 5 x 5 m | - |
| battery engine | a small battery engine that pulls ore wagons | in a mine, or just outside it | cavern, mouth | mine or mouth | all | 6 x 3 m | - |
| safety shower | a shower and an eye bath beside the drums | wherever Tiberium is handled | cavern | - | all | 4 x 2 m | - |
| ring machine | a big frame of glowing bars with its control desk | a secret laboratory deep under a mountain | cavern | - | snow, desert, grass, city | 8 x 5 m | - |
| crystal geode | a split stone full of green crystals | broken out of the wall of a cave | cavern | - | snow, desert, grass, city | 5 x 4 m | - |
| egg nest | seven eggs as big as a man, one is open | the back of a cave nobody visits | cavern | - | snow, desert, grass, city | 5 x 5 m | - |
| plasma core | a ball of green plasma between three claws | the core of a secret power plant | cavern | - | snow, desert, grass, city | 5 x 7 m | - |
| spin room | a long arm that spins a cabin | where pilots are tested | cavern | - | snow, desert, grass, city | 8 x 7 m | - |
| hidden treasure | a chest full of gold, coins on the ground | the end of a cave robbers used | cavern | - | desert, grass | 4 x 4 m | - |
| old weapon room | armour, spears and shields | the store of a castle under a hill | cavern | - | desert, grass | 10 x 2 m | - |
| gold maker | a bench with flasks, books and a still | the cellar of somebody who looks for gold | cavern | - | desert, grass, snow | 3 x 1 m | - |
| plant rack | green plants under lamps, a water tank beside them | fresh food for people who live under the ground | cavern, tunnel | - | snow, desert, grass, city | 4 x 1 m | - |
| sample store | a cold case with glowing samples | a laboratory under guard | cavern, tunnel | - | snow, desert, grass, city | 3 x 2 m | - |
| microscope room | an electron microscope, a cold case behind it | a clean room in a secret laboratory | cavern | - | snow, desert, grass, city | 4 x 5 m | - |
| hospital ward | beds with a drip, a wheelchair and the medicine cupboard | a big room marked with a cross | cavern | - | all | 11 x 4 m | - |
| operating room | table, lamp and x-ray pictures | a big room beside the ward | cavern | - | all | 5 x 5 m | - |
| command office | desk, files, safe and the map | a big room deep inside | cavern | - | all | 9 x 5 m | - |
| briefing room | chairs before a screen: where the orders are given | a big room near the way out | cavern | - | all | 3 x 6 m | - |
| signals room | radio desks and the fuse cupboard | a big room, high up or near the way out | cavern | - | all | 7 x 4 m | - |
| guard room | keys, a locker of rifles and a cell | a big room beside the way in | cavern | - | all | 7 x 6 m | - |
| bag check | everything that comes in goes through here | a big room just inside the way in | cavern | - | all | 4 x 4 m | - |
| weapon store | ammunition on racks, rifles locked away | a big room behind a door | cavern | - | all | 11 x 5 m | - |
| off duty corner | cards, a drink from the machine and a warm stove | a big room where people wait | cavern | - | all | 5 x 6 m | - |
| miners stove | warmth and a coat hook at the end of a shift | an old mine tunnel | tunnel, cavern | - | all | 2 x 2 m | - |
| containment hall | a green core held by three steel rings, and the desk that watches it | the deepest room of a Tiberium laboratory | cavern | - | snow, desert, grass, city | 13 x 6 m | laser room, computer aisle |
| laser room | a red beam goes from mirror to mirror and splits green in a crystal | a laboratory under a mountain | cavern | - | snow, desert, grass, city | 10 x 2 m | containment hall |
| glove box room | crystals are handled through thick gloves; the finished samples stand in the cold | a Tiberium laboratory under a mountain | cavern | - | snow, desert, grass, city | 10 x 5 m | cold sample store |
| cold sample store | four cold tanks, one open and steaming | beside a laboratory, where samples are kept | cavern | - | snow, desert, grass, city | 11 x 2 m | glove box room |
| computer aisle | two rows of computers with a lit walk between them, and a desk to run them | a control bunker inside a mountain | cavern | - | snow, desert, grass, city | 11 x 6 m | containment hall |
| round door post | a heavy round door stands open, the wash arch is beside it | where the laboratory part of a cave begins | cavern | - | snow, desert, grass, city | 13 x 4 m | computer aisle, case scanner hall |
| case scanner hall | cases of crystal ride through a scanner and are stacked on a shelf | where samples from the field come into the laboratory | cavern | - | snow, desert, grass, city | 10 x 6 m | cold sample store |

### Base yard

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| fuel depot | a storage tank with its drum rack and warning board | beside the refinery, away from the huts | base (Refinery) | - | all | 10 x 12 m | - |
| power corner | a substation, a cooling unit and the warning board | against the power plant | base (Power Plant) | - | snow, desert, grass, city, town | 15 x 7 m | - |
| tank park | an open workshop and tyre stacks | near the war factory door, off its road | base (War Factory) | - | snow, desert, city | 9 x 12 m | - |
| barracks square | a flag, a notice board and benches | in front of the barracks | base (Barracks) | - | snow, desert, grass, town, village | 11 x 2 m | - |
| tent lines | two tents in a line with a kitchen | behind the barracks | base (Barracks) | - | snow, desert, grass | 17 x 11 m | - |
| stores yard | a container beside a loading ramp | the side a lorry can reach | base (War Factory) | - | snow, city, desert, town | 8 x 8 m | - |
| guarded store | an ammunition store with a pillbox over it | the quietest corner | base (back) | - | snow, desert, grass, city | 14 x 5 m | - |
| radio corner | a mast, a dish and a generator | the highest or the farthest corner | base (back) | - | snow, desert, grass, city | 14 x 9 m | - |
| camp washing place | toilets, a water tower and firewood | the edge of the living quarters | base (back) | - | snow, desert, grass, village | 9 x 8 m | - |
| yard rail | a wagon and a lamp at the end of a siding | along the back fence | base (back) | - | snow, city, desert | 12 x 7 m | - |
| trap line | steel traps along the edge of the yard | inside the front wall | base (Advanced Guard Tower) | - | snow, desert, grass, city | 15 x 2 m | - |
| mortar corner | a mortar pit beside its ammunition store | the back of the yard | base (back) | - | snow, desert, grass, city, town | 14 x 5 m | - |
| base hangar | an open hangar with a drum rack | flat ground, off the vehicle roads | base (back) | - | snow, desert, city | 10 x 14 m | - |
| memorial yard | a stone memorial and benches | in front of the barracks | base (Barracks) | - | grass, town, village | 8 x 6 m | - |
| timber yard | planks, logs and a saw bench | the edge of the yard | base (back) | - | snow, grass, village | 11 x 9 m | - |
| water point | a pump house and a trough | near the barracks | base (Barracks) | - | all | 11 x 4 m | - |
| lifting bay | a tripod and tyres for quick repairs | near the war factory | base (War Factory) | - | snow, desert, grass, city | 8 x 3 m | - |
| sledge park | three sledges in a row | near the barracks | base (Barracks) | - | snow | 13 x 2 m | - |
| bin store | bins and a pump house | against a back wall | base (back) | - | city, town | 13 x 4 m | - |
| parked scout | an open army car by the barracks | in front of the barracks | base (Barracks) | - | all | 5 x 2 m | - |
| lorry park | an army lorry waiting for its load | near the war factory | base (War Factory) | - | all | 7 x 3 m | - |
| fuel delivery | a fuel lorry beside the refinery | where fuel is fetched | base (Refinery) | - | all | 7 x 3 m | - |
| camp speakers | loudspeakers on a pole | the yard of the barracks | base (Barracks) | - | all | 2 x 2 m | - |
| alarm tower | an air raid siren on legs | near the power plant | base (Power Plant) | - | all | 2 x 3 m | - |
| distillation unit | a tall column that parts the oil, with its pipes | the working side of every refinery | base (Refinery) | - | snow, desert, grass, city | 7 x 4 m | - |
| gas sphere | a ball-shaped tank for gas under pressure | beside the refinery | base (Refinery) | - | desert, city, grass | 7 x 9 m | - |
| cooling tower | a tower that cools the water of the power plant | beside a power plant | base (Power Plant) | - | snow, desert, grass, city | 8 x 9 m | - |
| refinery flare | burns off the gas a refinery cannot use | at the edge of a refinery, away from the tanks | base (Refinery) | - | desert, snow, city, grass | 6 x 4 m | - |
| lone pylon | the pylon where the power leaves the base | beside the power plant | base (Power Plant) | - | all | 7 x 4 m | - |
| transformer bay | a transformer behind its warning signs | beside a power plant, where the lines leave | base (Power Plant) | - | snow, desert, grass, city | 6 x 6 m | - |
| tesla yard | a tesla coil and its generator | a test yard beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 10 x 4 m | - |
| pipe crossing | three pipes that cross high over a path | between the parts of a refinery | base (Refinery) | - | snow, desert, grass, city | 11 x 5 m | - |
| press shop | a big press that makes parts | beside a war factory | base (War Factory) | - | snow, desert, grass, city | 5 x 3 m | - |
| raised scissor lift | a lift for work high up | beside a war factory, under its doors and lamps | base (War Factory) | - | snow, desert, grass, city | 3 x 2 m | - |
| hose cart | a fire hose on two wheels | beside the tanks of a refinery | base (Refinery) | - | snow, desert, grass, city | 5 x 2 m | - |
| fusion ring | a round power machine with red and gold magnets | beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 8 x 9 m | - |
| robot loader | a red robot arm beside a load under its cover | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 9 x 3 m | - |
| drone pad | a scout drone on its pad | behind the barracks, near the staff | base (Barracks) | - | snow, desert, grass, city | 4 x 4 m | - |
| solar tree | a steel tree with solar panels as leaves | a base that saves its fuel | base (Power Plant) | - | snow, desert, grass, city, town | 5 x 5 m | - |
| engine hoist | an engine on its way out of a tank | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 4 x 3 m | - |
| track rack | spare tracks and a wheel | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 6 x 2 m | - |
| spare turret | waiting for a hull | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 7 x 3 m | - |
| tyre bay | for the trucks | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 6 x 3 m | - |
| welding screens | so nobody looks into the light | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 4 x 3 m | - |
| ammunition trolley | on its way to the tanks | beside the war factory | base (War Factory) | - | snow, desert, grass, city | 4 x 2 m | - |
| ore bench | every load is tested | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 5 x 3 m | - |
| valve manifold | sends each oil to its own tank | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 7 x 2 m | - |
| knock out drum | catches oil before the flare | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 7 x 3 m | - |
| oil separator | cleans the water that runs off | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 8 x 4 m | - |
| loading arm | fills the tankers | beside the refinery, reached by a road | base (Refinery) | - | snow, desert, grass, city | 6 x 5 m | - |
| heat exchanger | hot oil warms the cold | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 6 x 3 m | - |
| breaker yard | switches for the high voltage | beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 6 x 3 m | - |
| busbar frame | where the lines come together | beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 8 x 4 m | - |
| generator container | takes over when the plant fails | beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 7 x 4 m | - |
| turbine rotor | out for repair | beside the power plant | base (Power Plant) | - | snow, desert, grass, city | 7 x 3 m | - |
| assault wall | over it, every morning | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 8 x 4 m | - |
| climbing ropes | arms like ropes | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 6 x 4 m | - |
| parade stand | flags and a place to shout from | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 7 x 3 m | - |
| field showers | one minute each | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 5 x 2 m | - |
| kit drying | after a wet march | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 4 x 2 m | - |
| dog kennels | the guard dogs | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 7 x 4 m | - |
| monkey bars | part of the training ground | beside the barracks | base (Barracks) | - | snow, desert, grass, city | 6 x 2 m | - |
| tank repair dock | a tank on a raised dock, its turret hanging from a yellow gantry | beside the War Factory | base (War Factory) | - | snow, desert, grass, city | 11 x 6 m | - |
| fuel bag park | fuel for the tanks before the next drive | beside the Refinery | base (Refinery) | - | snow, desert, grass | 11 x 7 m | - |
| recovery bay | the recovery tank waits for a call | beside the War Factory | base (War Factory) | - | snow, desert, grass, city | 9 x 4 m | - |
| refinery core table | a drill rig with its cores, ready to go out to the field | beside the refinery | base (Refinery) | - | snow, desert, grass, city | 5 x 4 m | - |
| tiberium silo | a Tiberium silo in the colours of each team | beside the refinery, never by itself | base (Refinery) | - | all | 15 x 13 m | - |

### Defence

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| tank traps | steel traps in a row with a warning sign | in front of anything worth holding | road, bridge, mouth | guard | all | 11 x 2 m | old defence line, gun position |
| old defence line | concrete teeth from an older war, half grown over | a valley floor between two hills | road, ramp, bridge | guard | snow, desert, grass, village | 13 x 2 m | tank traps, concrete watch |
| mortar pit | a round pit of sandbags with its ammunition | just behind a rise, out of sight | road, ramp, end | guard | all | 15 x 5 m | dug-in camp, ammunition point |
| wire and traps | razor wire with steel traps in front | the last metres before a base | road, mouth | guard | snow, desert, grass, city | 7 x 5 m | tank traps |
| crossfire post | a pillbox beside a mortar pit | a crossing covered from two sides | road, bridge | guard | snow, desert, grass, city | 12 x 5 m | mortar pit, concrete watch |
| barricaded street | rubbish bins and logs dragged across half a street | a town that expected trouble | road | street | city, town | 9 x 5 m | street corner |
| sniper steps | a platform with steps behind rock cages | anywhere with a long view | road, ramp, bridge | guard | snow, desert, grass, city, town | 7 x 5 m | lookout post |
| flak gun | a twin gun against aircraft with its shells | open ground near a depot | road, end | open or height or end | snow, desert, grass, city | 4 x 8 m | - |
| mine wire | wire with warning boards round a few mines | open ground nobody should cross | road, end | open or end | snow, desert, grass | 7 x 3 m | - |
| machine gun nest | a machine gun behind sandbags | covers a bridge, a gate or a tunnel | road, bridge, mouth | guard or bridge or mouth | all | 4 x 3 m | - |
| dug in tank | only the turret shows over the bank of earth | open ground or a height with a long view of the road | road, end | height or open or end | snow, desert, grass, village | 10 x 11 m | dummy tank |
| steel tank gates | two steel gates on rollers, ready to be pushed across | beside the way into a base, a town or over a bridge | road, bridge | guard or bridge | all | 7 x 4 m | border post |

### Ruin

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| burnt house | a chimney and one corner still standing | a village that was in the way | road, end | street or farm | grass, village, town, desert, snow | 11 x 4 m | ruined yard, village green |
| ruined yard | broken walls with a skip half filled | where somebody began to clear up | road | street or farm | grass, village, town, city, desert | 12 x 10 m | burnt house, site cabin yard |
| ruined farm | a broken wall, a trailer nobody came back for | the edge of the fields | road, end | street or farm | grass, village | 11 x 8 m | farmyard, burnt house |
| shelled corner | a house corner, a bent street and a telephone box still standing | a city street after the guns | road | street | city, town | 6 x 7 m | street corner, barricaded street |
| ruined post | a broken wall and sandbags somebody reused | a guard post that changed hands | road, ramp, bridge | guard | snow, desert, grass | 6 x 7 m | gun position |
| well of the lost village | a well and a chimney, nothing else | a village long gone | road, end | street or farm | grass, village, desert | 8 x 3 m | burnt house |
| fallen meteor | a meteorite, still glowing and smoking | far out on open ground | end | open or end | snow, desert, grass | 7 x 7 m | - |
| standing stone | a carved stone with a gold tip | beside an old desert road | road, end | guard or crossing or end | desert | 3 x 3 m | ruined arch |
| ruined arch | what is left of an old gate | by an old road or on a rise | road, end | height or end or crossing | desert, grass, town, village | 10 x 5 m | - |
| dead tank | the turret of a tank, thrown off | where a tank met a mine | road, end | guard or end | snow, desert, grass, city | 7 x 4 m | - |
| dud bomb | a big bomb that never went off, fenced on one side | a field or a street after an air raid | road, end | open or street or end or farm | all | 4 x 6 m | - |
| helicopter wreck | a helicopter that came down hard | open ground far from the road | end | end or open | snow, desert, grass, city | 10 x 7 m | - |
| jet wreck | the tail of an aeroplane in the ground | where it hit | end | end or open | snow, desert, grass | 7 x 5 m | - |
| stone circle | a ring of old stones, some with a beam across | on open high ground, far from any village | end, road | open or height or end | grass, desert | 9 x 9 m | - |
| stepped pyramid | a small pyramid with a temple on top | in an old holy place in the desert or the jungle | end | open or end | desert, grass | 11 x 11 m | - |
| broken colonnade | five old columns, only two still carry their beam | beside a road that is older than the war | road, end | height or crossing or end | desert, grass | 12 x 4 m | - |
| totem clearing | a carved pole with bushes round it | a clearing where people used to meet | road, end | height or crossing or end | grass | 10 x 3 m | - |
| opened tomb | a stone coffin with a fire bowl on each side | a tomb that robbers found first | end | end | desert, grass | 13 x 4 m | - |
| temple fires | two big fire bowls in front of old columns | both sides of the way into an old temple | road | guard or crossing | desert, grass | 12 x 8 m | - |
| old altar | a stone altar with bowls and a carved back | in a temple ruin or a holy cave | end | height or end | desert, grass | 5 x 3 m | - |
| beast bones | the ribs and skull of a huge old beast | out in the dry desert where nobody buried it | end | open or end | desert | 12 x 4 m | - |
| old catapult | a wooden catapult and its stones | left where an old army stood before a gate | road, end | guard or open | desert, grass, village | 6 x 3 m | - |
| giant crossbow | a big crossbow on a frame, spare bolts in crates | covers a gate or a pass, as in old times | road, ramp | guard or ramp | desert, grass, village | 10 x 5 m | - |
| fallen satellite | a satellite with bent wings in burnt earth | wherever it came down: far out on open ground | end | open or end | snow, desert, grass | 10 x 5 m | - |
| landed pod | a small escape pod, its hatch open | open ground, a long way from help | end | open or end | snow, desert, grass | 5 x 6 m | - |
| lost rover | a six-wheeled rover that stopped here | test ground for space cars: dry, empty land | end | open or end | snow, desert | 5 x 4 m | - |
| old lander | a moon lander on its four legs | a space test site far from any road | end | open or end | snow, desert | 7 x 7 m | - |
| strange probe | a dark probe stuck in the ground, still glowing | nobody knows who sent it: far out on open ground | end | open or end | snow, desert, grass | 5 x 4 m | - |
| ruined temple gate | two stone towers with a beam, one half fallen | the way into an old temple | road, end | crossing or height or end | desert, grass | 11 x 5 m | - |
| natural arch | a stone arch cut by wind and water | dry canyons and old coasts | end | open or end | desert, grass, snow | 12 x 5 m | - |
| siege tower | a high wooden tower on wheels | left before the wall it was built for | road, end | guard or open | desert, grass, village | 6 x 7 m | - |
| log wall | pointed logs with a gate standing open | round an old camp in the woods | road, end | guard or farm or end | snow, grass, village | 12 x 3 m | - |
| hill tomb | a tomb built into a small hill, two fire bowls | a valley where old kings lie | end | height or end | desert, grass | 10 x 9 m | - |
| fallen walker | a robot on four legs, one leg torn off | where the last fight was | end | open or end | snow, desert, grass, city | 7 x 7 m | - |
| rocket stage | a burnt piece of a rocket with its engine | far out, under the path of old rockets | end | open or end | snow, desert, grass | 10 x 6 m | - |
| stone columns | six-sided columns of old lava, like stairs | hills and coasts made by a volcano | end, ramp | height or end or water | snow, desert, grass | 9 x 7 m | - |
| winged lion | a stone lion with wings on a plinth | watches over an old road or a gate | road, end | guard or crossing or height | desert, grass, town | 4 x 4 m | - |
| fallen king | a giant stone head and a hand in the sand | all that is left of a huge statue | end | end | desert | 6 x 4 m | - |
| lost throne | a stone throne between two fire bowls | the hall of a king that nobody remembers | cavern, end | height or end | desert, grass | 4 x 4 m | - |
| ram at the gate | a battering ram under a roof | before a gate, as in old wars | road | guard | desert, grass, village | 7 x 4 m | - |
| balancing rock | a huge rock on a thin foot | deserts and moors where the wind never stops | end, ramp | open or height or end | desert, grass | 6 x 4 m | - |
| fire mountain | a small volcano with streams of lava | black ground that is still hot | end | open or end | desert, snow, grass | 7 x 6 m | - |
| horned skull | the skull of a dinosaur with three horns | dry cliffs where bones come out | end, road | end or height | desert | 6 x 4 m | - |
| clay pots | old pots in a row, one is broken | the store room of a tomb | cavern, end | end | desert, grass | 5 x 2 m | - |
| hanging cage | an iron cage on a post, somebody is still in it | a crossing where robbers were punished | road, end | crossing or end | desert, grass, village | 3 x 2 m | - |
| burnt transporter | the lorry and its tank burned out before they got there | on the way to a pass or a gate | road | guard or open | snow, desert, grass, city | 13 x 4 m | - |
| air bag landing | a capsule on its air bags, the parachute behind it, the hatch open | open ground, a long way from help | end | open or end | snow, desert, grass | 5 x 9 m | telemetry stop |
| crashed rocket engine | a big engine dug into its own crater, still hot | under the path of a rocket that failed | end | open or end | snow, desert, grass | 7 x 7 m | heat shield piece, telemetry stop |
| heat shield piece | burnt tiles on a bent steel shell, stuck in the ground | a crash site, some way from the engine | end | open or end | snow, desert, grass | 7 x 7 m | crashed rocket engine |
| broken aqueduct | two high stone arches that carried water, one end has fallen | crosses open country on the way to an old town | road, end | open or end or farm | desert, grass, village | 13 x 6 m | - |
| shot down watch tower | the round foot of a stone tower, open to the front | a rise beside an old road | road, end | guard or height or end | grass, village, desert | 11 x 11 m | - |
| ruined church | the end wall with its tall window still stands, the roof is gone | the edge of a village that was shelled | road, end | farm or street or end | village, grass, town | 11 x 9 m | - |
| lost graveyard | a stone tomb house, its door stands open and a lamp burns inside | behind an old church, where the road stops | end | end or partner | village, grass | 6 x 7 m | ruined church |
| church and cloister | three pointed arches round a small stone yard | beside a church, where monks walked | end, road | partner or end or crossing | village, grass, town | 12 x 9 m | ruined church |
| breach in the wall | a piece of high wall with a hole that soldiers can run through | the old edge of a town or a castle | road, end | guard or crossing or end | grass, village, town, desert | 12 x 6 m | - |
| last wall of the castle | a shot through wall and behind it the stump of a tower | what is left of a castle that fell | end | height or end or open | grass, village | 12 x 18 m | - |
| temple stair | a wide stair, four pillars and two fire bowls | the end of an old holy road | road, end | end or crossing or height | desert, grass | 12 x 10 m | - |
| fallen columns | three long columns that fell in a row, good low cover | beside an old road, where the earth shook | road, end | crossing or open or end | desert, grass | 12 x 9 m | temple stair |
| shaken temple | fallen columns before a stair with broken pillars | a holy place that an earthquake threw down | end | open or end | desert, grass | 12 x 21 m | - |
| fallen colossus | two stone feet on a block, the giant lies beside them | out in the desert, where nobody knows his name | end, road | open or end | desert | 12 x 6 m | - |
| dry stream bridge | an old stone bridge, soldiers can walk over it or hide under it | a low place where a stream used to run | road, end | farm or open or end | grass, village, desert | 13 x 6 m | - |
| old well house | a stone well under a shingle roof, a bucket and a lantern | where the ways of an old village meet | road, end | street or farm or crossing | village, town, grass | 5 x 5 m | - |
| open air theatre | five rows of stone seats in a bow, a high wall behind | the edge of an old town, its open side to the road | end, road | open or end or height | desert, grass, town | 13 x 7 m | - |
| stone thrower | a tall wooden thrower with its arm drawn down, stones ready | before a wall, left by an old army | road, end | guard or open | grass, village, desert | 10 x 7 m | siege shields |
| siege shields | three thick wooden shields on wheels, soldiers can stand behind them | pushed towards a gate long ago | road | guard or open | grass, village, desert | 12 x 3 m | stone thrower |
| siege camp | shields in front, the stone thrower behind them | where an old army lay before a castle | end | open or guard or end | grass, village, desert | 12 x 11 m | - |
| stone in the roots | a carved king in the grip of a dead fig tree | an old path that the jungle took back | road, end | crossing or height or end | grass | 6 x 4 m | - |
| jungle temple gate | a stepped arch between two stone faces, roots over the roof | the way into a lost city | road, end | guard or crossing or end | grass | 11 x 7 m | stone in the roots |
| lost city square | a stone gate, before it a carved king on each side | deep in the jungle, where the path stops | end | end or open | grass | 14 x 12 m | - |

### Water

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| boat yard | two boats out of the water, planks to mend them | beside a lake or a fjord | road, bridge, end | water | grass, town, village, snow | 11 x 5 m | ferry stores |
| fishing camp | a boat, a tent and a fire | the bank of a lake | road, bridge, end | water | grass, snow, village | 11 x 11 m | boat yard |
| water works | a pump house with a length of pipeline | where a river is used | road, bridge | water | grass, desert, city, town, village | 19 x 4 m | valve station |
| lakeside lighthouse | a striped lighthouse and a boat | on the shore of a lake | road, end | water | snow, grass, village | 6 x 9 m | - |
| pontoon park | a bridge boat on its trailer | near a river crossing | road, bridge | water or bridge | snow, desert, grass, village | 8 x 3 m | - |
| stranded ship | half a wooden ship, its ribs bare | on the shore of a lake that dried out | end, road | water | desert, grass | 13 x 6 m | - |
| water mill | a mill wheel turned by water from a wooden channel, planks beside it | a stream below a dam or a waterfall | road, end | water | grass, town, village | 9 x 6 m | garden bridge |
| lake jetty | a wooden jetty with a small boat beside it | the shore of a lake | road, end | water | snow, grass, town, village | 9 x 6 m | boat cradle, fish racks |
| boat cradle | a sailing boat out of the water, resting on beams | a harbour or a lake shore in winter | road, end | water | grass, town, village | 6 x 6 m | lake jetty |
| fish racks | fish and a net hung up to dry | a fishing place on the shore | road, end | water | snow, grass, village | 6 x 7 m | lake jetty |
| stilt cabin | a cabin on posts, with stairs up to its porch | wet ground beside a lake | road, end | water | snow, grass, village | 6 x 8 m | lake jetty, lobster pots |
| covered bridge | a short red wooden bridge with a roof | over a brook on an old side road | road, end | water | snow, grass, village | 12 x 5 m | water mill |
| fishing boat ashore | a fishing boat on wooden blocks with lobster pots in front | a harbour or a lake shore | road, end | water | snow, grass, town, village | 10 x 6 m | lake jetty, sea buoy |
| rope ferry | a raft of logs that was pulled along a rope | where a road meets the water | road, end | water | grass, town, village | 11 x 4 m | stilt cabin |
| lifeboat station | a lifeboat hanging ready on its davits | a harbour or beside a dam | road, end | water | snow, city, town, village | 7 x 3 m | harbour anchor |
| harbour anchor | an old ship anchor on a stone base, two benches | a harbour front | road, end | water | snow, city, town, village | 8 x 4 m | sea buoy |
| sea buoy | a red buoy brought ashore with its chain | a harbour yard | road, end | water | snow, city, town, village | 5 x 3 m | fishing boat ashore |
| lobster pots | a stack of lobster pots and their floats | a jetty | road, end | water | snow, grass, town, village | 5 x 1 m | fish racks |
| hot spring | water blown high out of white steps | steaming ground in the mountains | end, road | water or open | snow, grass | 7 x 7 m | - |
| boat slipway | a boat on its cradle, the winch above it | the edge of a lake or a river, where boats are pulled out | road, end | water | snow, grass, village, town | 12 x 4 m | lake jetty, fish smokehouse, boat yard |
| fish smokehouse | the door is open, the catch hangs in the smoke | a fishing village, a little away from the houses | road, end | water or partner | snow, grass, village, town | 7 x 11 m | net loft, fish racks, boat slipway |
| net loft | nets are mended upstairs and let down by a hoist | behind the quay of a fishing village | road, end | water or street | snow, grass, village, town | 7 x 12 m | fish smokehouse, harbour light |
| mooring dolphins | two groups of piles with a gangway, ships tie up here | before a quay, in the deep water | road, end | water | grass, town, city, snow | 10 x 3 m | old harbour crane, harbour light |
| old harbour crane | men walk in the wheels and the load goes up | on the quay of an old harbour | road, end | water or partner | grass, village, town | 6 x 10 m | mooring dolphins, net loft, harbour light |
| harbour light | a small red and white light on its stone pier | the end of a harbour wall | end, road | water | snow, grass, village, town | 9 x 6 m | net loft, boat slipway |
| canal lock | two gates hold the high water back | where a canal goes past a weir | road, bridge | water or bridge | grass, village, town | 13 x 10 m | village washing place |
| stream ford | posts show how deep it is, planks for who walks | a small road through a stream | road, bridge | water or farm | grass, village | 12 x 9 m | sheep dip, inn at the crossing |
| village washing place | a stone basin under a roof, washing on the line | by the spring of a village | road | street or water | grass, village, town | 8 x 7 m | village green, canal lock |
| fishing hamlet | a net loft and a smokehouse side by side | a shore where the road stops | end | water | snow, grass, village, town | 15 x 9 m | boat slipway, lake jetty |

### Winter

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| sledge camp | two cargo sledges and a tent | the last stop before the ice | road, end, ramp | guard or end | snow | 8 x 10 m | winter camp |
| ice road stores | sledges, fuel and tall markers | beside a road over the ice | road | guard or end | snow | 9 x 4 m | snow gate, winter camp |
| mountain rescue | a hut, a sledge and a radio mast | the top of a pass | road, ramp | height | snow | 7 x 14 m | snow gate |
| avalanche wall | rock cages and concrete teeth that stop the snow | below a steep slope | ramp, mouth | ramp or mouth | snow | 13 x 5 m | held-up bank |
| snow plough | blade down, its back full of salt | a mountain road in winter | road, ramp | ramp or crossing or mouth | snow | 9 x 4 m | salt store |
| salt store | an open shed with a hill of salt and a spare blade | where the plough loads, near a crossing | road, end | crossing or ramp or street | snow | 11 x 7 m | snow plough |
| plough depot | the plough stands before its salt store | the end of a winter road or before a tunnel | end, road | end or mouth | snow | 11 x 12 m | - |
| avalanche fence | a steel fence holds back a deep bank of snow | below a steep slope | ramp, mouth, road | ramp or mouth | snow | 13 x 9 m | avalanche wall |
| ice core drill | a drill in a wind screen, the ice cores lie on a table | open ice, far from any smoke | road, end | open or end | snow | 10 x 7 m | ice research camp, pass weather station |
| ice research camp | the ice drill, a sledge and a tent | the last camp before the ice | road, end | open or end | snow | 13 x 15 m | ice core drill |
| old chair lift | a lift wheel, a pylon and two empty chairs, nobody skis here now | the foot of a ski slope | road, ramp, end | height or ramp or end | snow | 13 x 7 m | ski rack |
| door under the snow | a steel door in a timber shelter, the station lies under the snow | a pass that is closed in winter | road, mouth, end | guard or mouth or end | snow | 11 x 10 m | avalanche fence, pass weather station |
| pass weather station | a wind mast, a white thermometer box and a snow gauge | the top of a pass | road, ramp | height or ramp or open | snow | 10 x 6 m | mountain rescue, snow gate |

### Military

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| field hangar | an open hangar with fuel beside it | flat ground beside a strip | road, end | open | snow, desert, grass, city | 10 x 14 m | radar post, vehicle garage |
| radar post | a dish, a generator and tank traps | a height near an airfield | road, ramp, end | height | snow, desert, grass, city | 12 x 8 m | field hangar, signal station |
| repair point | a lifting tripod, tools and a wrecked scout car | a road with heavy traffic | road | crossing or street | snow, desert, city | 6 x 10 m | vehicle garage |
| convoy halt | a wrecked carrier, its load beside it and a kitchen | a wide place in the road | road | crossing | snow, desert, grass | 13 x 8 m | field kitchen |
| dropped stores | long crates and pallets as they came down | open ground | road, end | open | all | 12 x 6 m | camp stores |
| training ground | barricades and a tower to practise on | behind a barracks | road | open | snow, grass, desert | 14 x 8 m | patrol camp |
| missile site | a missile raised on its trailer, a generator and crates | far from the front, at the end of a road | end | end | snow, desert, grass | 9 x 7 m | field gun post |
| rocket battery | a rocket launcher and its loader | far behind the front | end | end | snow, desert, grass | 8 x 6 m | - |
| net radar | a radar with its generator | a height with a clear view | road, end | height or end or open | snow, desert, grass, city | 6 x 7 m | - |
| supply lorry | a lorry that stopped, two crates down | beside the road | road, end | guard or end | all | 7 x 6 m | - |
| hidden bunker | a hatch and a periscope: the rest is below | on quiet ground with a view | road, end | height or end or guard | snow, desert, grass | 3 x 3 m | - |
| shooting range | three targets in front of straw | behind a camp | road, end | end or guard | snow, desert, grass, village | 7 x 2 m | - |
| climbing wall | a wall with ropes to train on | behind a camp | road, end | end or guard | snow, desert, grass, city | 5 x 3 m | shooting range |
| air drop | a crate under its parachute | open ground | road, end | open or end | snow, desert, grass | 7 x 4 m | - |
| roadside tank dock | a repair dock of the army far from its base | where a road ends or opens out, behind the front | road, end | end or open | snow, desert, grass, city | 11 x 6 m | recovery tank |
| tank cleaning basin | a basin of water with two water guns: the mud and the green dust come off here | where tanks leave a field for the hard road | road, field | field or crossing | snow, desert, grass, city, town | 12 x 9 m | - |
| shell dump | shells and boxes under a roof, earth walls on three sides | far from everybody, at the end of a road | road, end | end | snow, desert, grass, city | 13 x 10 m | mortar pit |
| fuel bags | two big fuel bags in a ring of sandbags, a pump and two filling posts | where tanks stop to fill up, far from a depot | road, end | crossing or open or end | snow, desert, grass, city | 11 x 7 m | tank transporter |
| thrown track | a tank lost its track; the crew has laid it out to mend it | beside a steep or a busy road | road | ramp or crossing or open | all | 11 x 5 m | recovery tank |
| recovery tank | its frame lifts engines, its winch pulls stuck tanks out | where tanks break down: a slope or a crossing | road, ramp | ramp or crossing | all | 9 x 4 m | thrown track |
| mine roller tank | heavy rollers in front set the mines off, not the tank | before a pass, a tunnel or a mine field | road, end | guard or open | snow, desert, grass, village | 10 x 5 m | mine wire |
| tank transporter | a tank rides to the front, chained to a low lorry | on a main road, near a crossing or a town | road, end | crossing or street or end | all | 13 x 4 m | fuel bags |
| dummy tank | boards and canvas: from the air it looks real | open ground, away from the real tanks | road, end | open or height | snow, desert, grass, village | 9 x 5 m | dug in tank |

### Nature

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| garden bridge | a small red arched bridge with bushes behind | over a brook in a park or a garden | road, end | water or street | grass, town, village | 8 x 6 m | bandstand green |
| storm tree | a big tree the storm pulled out, roots and all | a wood beside an old road | road, ramp, end | farm or ramp or height | grass, village | 12 x 10 m | axe and stump |
| axe and stump | a tree stump with the axe still in it and a pile of firewood | behind a house or in a clearing | road, end | partner or street or end | snow, grass, village | 4 x 6 m | storm tree, forest camp |
| giant mushrooms | mushrooms taller than a soldier | damp ground beside Tiberium, where things grow too big | road, end, field | field or water | grass, village | 7 x 4 m | storm tree |
| ice spires | a cluster of tall sharp ice | a glacier or a frozen pass | road, ramp, mouth, end | height or ramp or mouth or end | snow | 7 x 5 m | igloo camp |
| log cabin | a cabin of round logs with firewood beside it | a clearing or a mountain pass | road, end | height or end or farm | snow, grass, village | 8 x 9 m | axe and stump, hen yard, bee garden, greenhouse row, hay trailer, cattle stop, orchard store, tractor yard, plough corner, dovecote yard, combine harvester, hay wagon, sheep pen, pig sty, field sprayer, milk stand |
| tree house | a small house up in a big tree, with a ladder and a swing | the edge of a wood behind a farm | road, end | farm or street | grass, village | 9 x 8 m | orchard picking |
| garden pergola | white posts with climbing plants, a bench behind | a park or a big garden | road, end | street | grass, town, village | 7 x 6 m | round flower bed |
| garden hedge gate | a clipped hedge with a white gate | in front of a house | road | street | grass, town, village | 8 x 3 m | thatched cottage |
| palm trees | three palms among stones | a dry valley where there is water below | road, end, field | water or open or end or height | desert | 10 x 7 m | cactus group |
| frozen waterfall | a waterfall turned to ice | a cliff in the mountains | road, ramp, mouth, end | height or water | snow | 7 x 4 m | ice spires |
| beaver dam | a dam of sticks, with a beaver on top | a brook in a wood | road, end | water | grass | 10 x 6 m | storm tree |
| snowman | a snowman with a hat, a scarf and a broom | near a house or a camp | road, end | end or guard or street | snow | 3 x 2 m | ski rack |
| ski rack | five pairs of skis and a sledge | outside a mountain hut | road, end | height | snow | 4 x 5 m | log cabin |
| cactus group | three tall cactus and some round ones | a dry valley | road, ramp, end, field | open or height or ramp or end | desert | 6 x 3 m | palm trees |
| round flower bed | a round bed of flowers with a stone urn | a park or the front of a big house | road, end | street | grass, town, village | 4 x 4 m | bandstand green, garden pergola |
| rope bridge path | a rope bridge hangs over a brook, one plank is new | a footpath through the jungle | road, end | open or end or water | grass | 13 x 5 m | rubber tapper |

### Camp

| Name | What it is | Where you find it in real life | Place | Needs near it | Surroundings | Size | Goes beside |
|---|---|---|---|---|---|---|---|
| mast trailer | a radio mast that comes on wheels | high ground or a guard post | road, ramp | height or guard | all | 5 x 4 m | - |
| blast wall | stops what comes along the road | before a gate, a bridge or a post | road | guard | all | 8 x 2 m | - |
| sand revetment | a parking place that stops splinters | near a post or a base road | road | guard | all | 9 x 8 m | - |
| washing gate | everything that was near Tiberium is washed here | before a tunnel or beside a Tiberium field | mouth, road, field | mouth or field | all | 8 x 3 m | - |
| nomad camp | a striped tent with carpets under its awning, a pot over the fire place | a dry plain near a well | road, end | open or end or crossing | desert | 8 x 8 m | lifting pole well, caravan halt |
| caravan halt | a nomad tent, a loaded cart and water jars | one day of walking from the last well | road, end | open or end | desert | 14 x 12 m | nomad camp |

## The ways into a base

| Tunnel front (`entrance=`) | What it is | Surroundings |
|---|---|---|
| concrete | a poured concrete road tunnel: hazard strip, lamps, wing walls, asphalt and a broken line inside | snow, desert, grass, city, town |
| brick | an old railway tunnel: cut stone, a true arch with a keystone, brick walls and a track inside | desert, grass, city, town, village |
| timber | a mine: whole trunks and planks holding back the rock, a lantern, a track | snow, desert, grass, village |
| blast | a bunker: riveted steel, a roller shutter pulled up, warning lamps, steel floor | snow, desert, city |
| rockcut | a tunnel cut into bare rock: a steel frame, stone buttresses, rock bolts, flood lights on arms, a fence above that catches loose stones | snow, desert, grass |
| highway | a road tunnel for tanks: white tiles, a kerb on both sides, light strips, cable trays, emergency points and fans under the roof | city |
| ice | a tunnel through frozen rock: steel ribs, icicles, drifted snow, heating pipes along one wall | snow |
| vault | an old vaulted stone tunnel: stone ribs, iron lanterns in niches, a stone foot along the walls | grass, town, village |

| Gate (`gate=`) | What it is | Surroundings |
|---|---|---|
| bunkers | two pillboxes looking down the road, guard rail and blocks | snow, desert, grass, city |
| logs | barricades of logs and stakes, a lookout and firewood | snow, grass, village |
| pass | a mountain gate: barrier, tall markers, a hut and rock cages | snow, desert, grass |
| street | a town gate: traffic lights, steel posts and lamps | city, town, village |
| checkpoint | guard hut, two barriers with their arms up, a lamp and road markers | snow, desert, grass, city, town, village |
| gantry | a steel gantry with lights right over the road | snow, desert, city, town |
| chicane | concrete blocks set in turn, so nobody drives straight in | snow, desert, grass, town, village |
| strongpoint | walls with razor wire closing in on the road, floodlights behind | snow, desert, grass, city |
| searchpoint | a checkpoint where every lorry is searched: two rows of concrete teeth set in turn, a glass watch cabin, a net to wait under | snow, desert, grass, city, town |
| blastgate | a sliding blast gate standing open: steel leaves slid back between concrete posts, a girder with lamps over the road, a guard hut and road markers | snow, desert, city |

| Base (`base=`) | What it is | Surroundings |
|---|---|---|
| railhead | the end of a railway: goods wagons, a loading ramp, a water tower, containers, a site cabin | snow, desert, city, town |
| quarry | a mine works: conveyor with its heap, ore tubs, a crusher yard, drum racks, a saw bench | desert, grass |
| construction | a base still being built: tower crane, scaffold, skips, stacked pipes, a cabin, steel fence | city, town |
| fieldcamp | a tented camp: rows of tents, an ammunition store, field toilets, water, a flagpole, lookouts | snow, desert, grass, village |
| motorpool | a garage for tanks: open workshop, marked bays, fuel, tyre stacks, drum racks, a loading ramp | snow, desert, city |
| poweryard | a power station: substations, cooling units, power lines, a wind turbine, a pipe rack | snow, grass, city |
| sawmill | a timber yard: saw bench, log stacks, a loading ramp, wood fences, huts | grass, village |
| townbase | a base in a town square: cobbles, market stalls, bus shelter, benches, traffic lights, lamps | town, village |
| freight | a freight yard: stacked shipping containers, a site cabin, a generator, tarmac and bays | snow, desert, city, town |
| science | a research post: dish aerials, solar panels, a storage tank, cabins, a flagpole | snow, desert, grass |
| farmstead | a base on an old farm: grain silo, wind pump, water tower, log stacks, rail fences, huts | grass, village |
| works | an industrial base: substation, storage tank, pipe rack, stores hut, tarmac | snow, desert, city, town |
| airbase | a landing base: helicopter pad, radio mast, fuel island, floodlights | snow, desert, grass, city, town |
| depot | a supply base: rows of steel huts, fuel, parking bays, paved yard | snow, desert, grass, city, town, village |
| outpost | a front-line base: wooden lookouts, razor-wire walls, huts, a radio mast, no tarmac | snow, desert, grass, village |
| cementworks | a concrete works that feeds the bunkers: two silos, a conveyor with its heap, a rock crusher, an excavator, a dump truck and a mixer | snow, desert, city, town |
| salvage | a repair yard for shot-up tanks: a turret on its stand, an engine on a hoist, racks of tracks, welding screens, a low gantry crane, a fire point | snow, desert, grass, city |

## Add your own

1. Copy an entry in `presets/structures.json` and give it a new name.
2. Write its `rows` from the road to the back. A space leaves 1.7 m, `+` makes two pieces touch, `_3` leaves 3 m, `@90` turns a piece. No coordinates.
3. Say `at` (the places above), `needs` (the reasons above: be strict, a boat yard needs `water`), `looks`, `says`, `found` and `next_to`.
4. `node map.mjs structures` checks it: every piece exists, it fits its place, plants suit the ground, and nobody can get stuck between two pieces.
5. `node map.mjs structures guide` writes this page again.

## Rules the program keeps by itself

- Roads stay clear; in a tunnel 7 m stay open for vehicles.
- In a base a tank still gets round every building and the harvester road keeps its room, or the group goes somewhere else.
- Both teams get the same things in their base.
- A group that makes the way longer for one team is taken out.
- Everything stands on level enough ground, or it is not placed.

## The built pieces

- `rl-tibsilo` Tiberium silo of GDI: beside the Refinery: it keeps the Tiberium the harvester brings
- `rl-tibsilonod` Tiberium silo of Nod: beside the Refinery: it keeps the Tiberium the harvester brings
- `rl-telepad` Ring gate, a teleporter that works: one of a pair: a soldier walks up into the blue, presses E and steps out of the other one
- `rl-tankgate` Big ring gate for tanks, a teleporter that works: one of a pair: drive in from either side, a Mammoth fits, and drive on out of the other one
- `rl-villagepub` Village pub, bar, hearth and cellar hatch inside: the middle of a village, by the green or a crossing
- `rl-pewchapel` Chapel, pews and altar inside, bell over the door: a village, a hill above it or beside a graveyard
- `rl-schoolroom` Village school, desks and blackboard inside: a village or a small town, a little way back from the road
- `rl-doctorhouse` Doctor's house, waiting room and practice inside: a village or a small town, near the middle
- `rl-postoffice` Post office, counter and parcels inside: the main street of a village or a town
- `rl-smithhouse` Blacksmith's cottage with his open workshop: the edge of a village, by the road where the horses pass
- `rl-castlegate` Castle gatehouse, guard room and murder holes inside: the way into a castle, or across an old road
- `rl-greathall` Castle great hall, long table, hearth and gallery: inside the walls of a castle, behind its gatehouse
- `rl-slipway` Slipway, a boat on its cradle and the winch: the edge of a lake, a river or a harbour: boats are pulled out here
- `rl-smokehouse` Fish smokehouse, the door open: a fishing village or a shore: the catch hangs in the smoke
- `rl-netloft` Net loft with an outside stair and a hoist: behind the quay of a fishing village: nets are dried and mended upstairs
- `rl-dolphin` Two mooring dolphins and their gangway: in the water before a quay: ships tie up here
- `rl-lockgate` Canal lock gates between stone walls: on a canal or a river: boats are lifted past a weir
- `rl-ford` Ford with depth posts and a foot bridge: where a road goes through a stream: carts drive, people walk over the planks
- `rl-ciderpress` Cider press with its apple mill: an orchard or a farmyard in autumn
- `rl-grainelev` Grain elevator, 13 m, with its drive-in shed: where the corn of a whole valley is stored: beside a railway or a farm road
- `rl-sheepdip` Sheep dip with three sheep: a hill farm: once a year every sheep swims through
- `rl-threshbarn` Threshing barn, stone and thatch: an old farm: the corn is beaten out between the two big doors
- `rl-cartshed` Open cart shed with three bays: a farmyard: carts and tools stand dry
- `rl-innsign` Inn sign: The Ship, with a bench: before an inn where two roads meet
- `rl-staddle` Granary on a stone base: a farmyard: the high floor keeps the corn dry
- `rl-lavoir` Village washing place under a roof: by a spring or a stream: people wash their clothes here
- `rl-harbcrane` Old harbour crane with treadwheels, 9 m: on a quay: men walk in the wheels and the load goes up
- `rl-pierlight` Harbour light on the pier head: the end of a harbour wall: ships find the way in at night
- `rl-aqueduct` Broken aqueduct, two arches: carried water to an old town: across a road or a dry valley; drive through under it
- `rl-towerstump` Stump of a round tower, open at the front: a watch tower that was shot down: on a rise, a corner of an old wall; stand inside behind 1 m of stone
- `rl-churchruin` Ruined church, end wall with its tall window: at the edge of a lost village or by an old graveyard: walk in from the front
- `rl-wallbreach` City wall with a breach shot through it: the old wall of a town or a castle: soldiers go through the hole, 3.4 m wide
- `rl-drybridge` Old stone bridge over a dry bed: where a stream used to run: walk over it, or hide under the arch; 2.9 m wide on top
- `rl-fallencols` Fallen columns, their drums in a row: a temple an earthquake threw down: low cover all along a road or a square
- `rl-templestair` Temple stair with broken pillars: all that still stands of a big temple: end of an old road; high ground for soldiers, cover behind the pillars
- `rl-colossus` Fallen stone giant beside his own feet: a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank
- `rl-wellhouse` Well house, a roof over an old stone well: the middle of an old town, a castle yard or a crossroads: water and cover
- `rl-amphitheatre` Part of an old open theatre, stone seats: at the edge of an old town, open to the road: soldiers climb the rows and look over the top
- `rl-crypt` Stone tomb house, its door stands open: an old graveyard, beside a ruined church or under castle walls: one room, 3 m wide, a coffin at the back
- `rl-trebuchet` Big stone thrower, arm drawn down: where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling
- `rl-rootstele` Carved stone in the grip of roots: the jungle took it back: by an old path, a temple or a clearing
- `rl-mantlets` Three siege shields on wheels: pushed towards a wall by an old army: low cover in a row, 2 m apart
- `rl-cloister` Corner of a ruined cloister, pointed arches: where monks walked: beside a ruined church, in an old town or a garden; openings 2 m wide
- `rl-junglegate` Jungle temple gate, stepped arch: the way into a lost city: across a path in the jungle, 2.4 m wide, 3 m high
- `rl-crystalcage` Containment ring with a glowing core: the heart of a Tiberium laboratory: three rings hold the core in its place
- `rl-decontarch` Decontamination arch with spray heads: where people walk through and are washed clean: before a laboratory or beside a field
- `rl-tibcolumn` Tiberium refinery column, its glass glowing: beside a refinery or a large Tiberium field: parts the raw crystal by heat
- `rl-sensorring` Sensor mast in a ring of six, 10 m: listens to the ground and the air: round a crash site or beside a field
- `rl-glovebox` Glove box with a crystal inside: a laboratory: work on Tiberium without touching it
- `rl-cryotanks` Row of four cold tanks, one open: a laboratory under a mountain: samples are kept in the cold
- `rl-laserbench` Laser test bench with mirrors: a laboratory: a beam goes from mirror to mirror through a crystal
- `rl-cabletrench` Cable trench with its junction box, lids off: between the buildings of a research base: somebody is laying a new cable
- `rl-landpod` Landing capsule on its air bags: came down on soft bags on open ground: the hatch is open, the crew has left
- `rl-enginebell` Broken rocket engine in its crater: a crash site: the heavy engine dug itself in
- `rl-heatshield` Piece of a heat shield, on its edge: a crash site: the burnt tiles still glow at the break
- `rl-telemvan` Telemetry van with its dish up: follows rockets and falling things: a crash site, a hill or a rocket field
- `rl-samplebelt` Sample line: cases go through a scanner: the way from the field into the laboratory: every case is looked through
- `rl-pressdoor` Pressure door, standing open: the way into a laboratory or a bunker: the round door is swung back
- `rl-serveraisle` Aisle between two rows of computers: a control bunker or a laboratory under a mountain: people walk down the middle
- `rl-corerig` Core drill with trays of glowing samples: beside a Tiberium field: how deep has the crystal grown?
- `rl-nomadtent` Nomad tent with an awning and carpets: a family rests here with its animals: beside a desert road, near a well
- `rl-saltworks` Salt pans with cones of salt: sea or lake water dries in the sun here: flat hot ground beside a road
- `rl-wadigauge` River gauge in a dry river bed: measures a river that only runs after a storm: where a road crosses a dry bed
- `rl-shadoof` Well with a long lifting pole: lifts water by hand onto a small field: a desert village or an oasis
- `rl-windcatch` Mud house with a wind tower: the tower catches the wind and cools the room: an old desert village
- `rl-fognet` Net that catches water from fog: dry hills where the only water is the morning fog: on a height beside a road
- `rl-ropebridge` Rope bridge between two frames: a footpath crosses a brook in the jungle or a green valley
- `rl-rangertower` Ranger tower with a glass cabin, 11 m: a ranger looks for forest fires: a hill top in a green valley or a wood
- `rl-rubbershed` Shed of a rubber tapper: white sap drips into cups and dries as sheets: a jungle road
- `rl-beeshed` Bee-keeper's stand with log hives: at a flowery meadow or the edge of the jungle, honey for sale by the road
- `rl-charcoal` Charcoal burner's mound and hut: wood smoulders under earth for a week: a clearing beside a forest road
- `rl-avafence` Avalanche fence full of snow: holds the snow on a steep slope above a road or a tunnel mouth
- `rl-icecore` Ice core drill with a wind screen: scientists read old weather from the ice: open snow by a camp
- `rl-chairlift` Old chair lift: wheel, pylon and two chairs: a mountain without skiers since the war: beside a road in the snow
- `rl-snowdoor` Way in under the snow, with a shelter: a station or a store lies under the snow: only its door is seen
- `rl-weatherbox` Weather station in the snow: reads wind, snow and cold for the road below: a pass or a hill
- `rl-tramstop` Tram stop, lit shelter and track: beside a city street, night or day
- `rl-newsstand` News stand, open and lit: a street corner or a station front at night
- `rl-fillstation` Petrol station canopy with four pumps: by the road at the edge of a city
- `rl-phonerow` Three phone boxes in a row, lit: a square, a station or a harbour front
- `rl-lightgantry` Traffic lights on a gantry: over a wide city street: drive under it
- `rl-flyover` Broken flyover, one end fallen: a ruined city: cover, and a ramp of concrete
- `rl-burnttram` Burnt-out tram on its rails: a street that was fought over
- `rl-sitehoard` Building-site hoarding with a lit footway: along a street, before a house that is being built or pulled down
- `rl-switchyard` Switch-yard gantry, 6 m: a power station, a works or the edge of a city
- `rl-coolpipes` Cooling pipes with gauges and valves: beside a power station, a dock or a works hall
- `rl-hopperbelt` Loading hopper on legs with its belt: a quay, a works or a quarry
- `rl-hookblock` Crane hook block on its stand: a harbour quay, a shipyard or a crane under repair
- `rl-neonshop` Bar with a neon sign: door open, glass each side, tables and a bar inside: a street of a ruined city at night
- `rl-busdepot` Bus depot sign, clock and waiting board: the way into a depot or a bus station
- `rl-mainpit` Burst water main, dug up, with work lights: a street that is closed for repairs
- `rl-roofplant` Roof-top air plant, fallen in the street: below a tall building that was hit
- `rl-diner` Diner, booths, counter and grill inside, door open: a city street or a road stop at night
- `rl-foodshop` Food shop, full shelves, cold cases and a till inside, door open: a city street that still has something to sell
- `rl-laundrette` Laundrette, washers, dryers and a bench inside, door open: a back street between blocks of flats
- `rl-arcade` Games arcade, lit machines and a pool table inside, door open: a street that never slept, before the war
- `rl-cinema` Small cinema, the film still running, door open: a square or a main street that people came to in the evening
- `rl-police` Police station, desk, files and an open cell inside, door open: a city street with trouble
- `rl-bank` Bank, tellers behind glass and an open vault, door open: the corner of a main street
- `rl-clinic` Clinic, desk, waiting chairs and two beds inside, door open: a city street near the fighting
- `rl-hotel` Hotel lobby, desk with keys, sofas and a lift, door open: a square or a street by the station
- `rl-barber` Barber, three chairs before the mirrors, door open: a side street in a town
- `rl-gunshop` Gun shop, rifles on the wall and a glass counter, door open: a street where people stopped trusting the police
- `rl-swimhall` Swimming pool, water to wade in, door open: a town with a school and a park
- `rl-sauna` Sauna, hot stones and wooden steps to sit on, door open: a cold country, or a street behind the swimming pool
- `rl-gym` Gym, weights, running belts and a punch bag inside, door open: a city street, or beside a barracks
- `rl-nightclub` Nightclub, lit dance floor, big speakers and a small bar, door open: a street that never slept
- `rl-rouge` House with the red lights, velvet sofas and heavy curtains inside, door open: the red-light street of a city at night
- `rl-bookshop` Bookshop, shelves to the ceiling and a reading chair, door open: an old street by a school
- `rl-bakery` Bakery, brick oven alight and shelves of bread, door open: a corner of an old town, near the market
- `rl-butcher` Butcher, meat on hooks, block and cold case, door open: a market street
- `rl-flowers` Flower shop, buckets and hanging baskets, door open: a street by a park, a church or a hospital
- `rl-post` Post office, counters, sorting shelves and sacks of mail, door open: a square or a main street
- `rl-school` Schoolroom, desks before the blackboard, door open: a town, near houses and a park
- `rl-citychapel` Chapel, pews, candles and a coloured window, door open: a quiet corner of a town, or beside graves
- `rl-radio` Radio station, mixing desk, microphones and records, door open: a city street under a tall mast
- `rl-casino` Casino, card table, wheel and slot machines, door open: a bright street of a city at night
- `rl-bikegarage` Bike garage, a motorbike on the stand and tools on the wall, door open: a side street, or a road out of town
- `rl-records` Record shop, boxes of records and guitars on the wall, door open: a street with a club and a bar
- `rl-publilibrary` Public library, door open: a square, or a street by a school
- `rl-townmuseum` Town museum, door open: a square with a statue or a fountain
- `rl-petshop` Pet shop, door open: a street with small shops
- `rl-toyshop` Toy shop, door open: a street with a cinema or a square
- `rl-tailorshop` Tailor shop, door open: a side street in a town
- `rl-shoeshop` Shoe shop, door open: a shopping street
- `rl-townpharmacy` Town pharmacy, door open: a street by a clinic
- `rl-dentistroom` Dentist room, door open: a street with offices
- `rl-pizzakitchen` Pizza kitchen, door open: a street with a cinema and a club
- `rl-cornercafe` Corner cafe, door open: a corner by a square or a station
- `rl-noodlebar` Noodle bar, door open: a narrow street of a city at night
- `rl-icecrparlour` Ice cream parlour, door open: a street by a park or the water
- `rl-sweetshop` Sweet shop, door open: a street by a school
- `rl-hardwareshop` Hardware shop, door open: a street near a building site
- `rl-paintshop` Paint shop, door open: a side street near a building site
- `rl-televisishop` Television shop, door open: a bright shopping street
- `rl-photostudio` Photo studio, door open: a street with offices and shops
- `rl-artgallery` Art gallery, door open: a quiet street of old houses
- `rl-pianobar` Piano bar, door open: a street with a theatre or a hotel
- `rl-smalltheatre` Small theatre, door open: a square people came to in the evening
- `rl-jewellershop` Jeweller shop, door open: the best street of a city
- `rl-clockshop` Clock shop, door open: an old street
- `rl-pawnshop` Pawn shop, door open: a poor street of a city
- `rl-newspaoffice` Newspaper office, door open: a city street with offices
- `rl-printshop` Print shop, door open: a street of workshops
- `rl-streetoffice` Street office, door open: a city street, over the shops
- `rl-travelagency` Travel agency, door open: a street by the station
- `rl-taxioffice` Taxi office, door open: a corner by a station or a club
- `rl-tickethall` Ticket hall, door open: beside a railway or a tram line
- `rl-firestation` Fire station, door open: a wide street near the middle of a city
- `rl-undertakroom` Undertaker room, door open: a street by a chapel or a graveyard
- `rl-animaldoctor` Animal doctor, door open: a street by a park, or a farm road
- `rl-daynursery` Day nursery, door open: a quiet street with houses
- `rl-blockofflats` Block of flats, door open: a city street
- `rl-smallbrewery` Small brewery, door open: a street by a pub or the water
- `rl-fishshop` Fish shop, door open: a street by a harbour or a market
- `rl-fightischool` Fighting school, door open: an upper street of a city
- `rl-metaworkshop` Metal workshop, door open: a street of workshops, or behind a factory
- `rl-burgerbar` Burger bar, door open: a corner by a car park or a cinema
- `rl-sushibar` Sushi bar, door open: a lane with lights at night
- `rl-friedchishop` Fried chicken shop, door open: a busy street that is open late
- `rl-phoneshop` Phone shop, door open: a shopping street
- `rl-eyedoctor` Eye doctor, door open: a street with a chemist
- `rl-tattoostudio` Tattoo studio, door open: a street of bars
- `rl-computercafe` Computer cafe, door open: a side street near a school
- `rl-charityshop` Charity shop, door open: a quiet shopping street
- `rl-carpetshop` Carpet shop, door open: a market street
- `rl-furniturshop` Furniture shop, door open: a wide shopping street
- `rl-karaokebar` Karaoke bar, door open: a street of bars
- `rl-bettingshop` Betting shop, door open: a street with a pub
- `rl-tearoom` Tea room, door open: a square or a street by a park
- `rl-sportsshop` Sports shop, door open: a shopping street or by a gym
- `rl-towncourt` Town court, door open: a square beside the town hall
- `rl-carshowroom` Car showroom, door open: a wide road by a petrol station
- `rl-townhall` Town hall with a clock tower, doors open: the middle of a town, on the main square
- `rl-mosque` Mosque with a golden dome and a minaret, open: a quiet corner of a town, with a yard before it
- `rl-parkgate` Park gate, brick posts and iron rails, open: the way into a park
- `rl-parkpond` Park pond with ducks and reeds: the middle of a park
- `rl-parktree` Broad tree with a round bench: a park or a square, for shade
- `rl-parkslide` Playground slide and seesaw: a park, or behind houses
- `rl-tower24` Office block, 24 m: along a big street
- `rl-tower34` Tall office tower, 34 m: along a big street
- `rl-hoteltower` Tall hotel, 34 m, its name in lights: one in a city: every other tower stays without a name
- `rl-tower16` Flats over a shop front, 16 m: along a street
- `rl-halfbuilt` Half-built block: bare floors, a ramp up, steel bars: a building site; players walk in and up
- `rl-avenuelamp` Tall street light with two arms: the middle or the edge of a wide road
- `rl-streettree` Street tree in its iron grid: along a pavement or in a park, where many trees stand
- `rl-quayrail` Railing beside water or a drop, 18 m: along a quay, or beside a road that goes down
- `rl-trashcan` Street litter bin: on a pavement by a crossing, a bench or a shop
- `rl-alleybins` Bins and rubbish bags in an alley: behind shops
- `rl-meter` Two parking meters: beside parked cars
- `rl-tramwires` Tram pole with its wires: the middle of a street with tram rails
- `rl-tunnelsign` Road tunnel sign over the way in, with lights: over the start of a road tunnel
- `rl-cityarch` Arch over the street: the name of the town in lights: where the main street of a town begins
- `rl-missile` Missile on its launcher trailer: hidden behind a base or at the far end of a road; two crews guard it
- `rl-fieldgun` Field gun with its shield: on a rise or behind a camp, facing the way the enemy comes
- `rl-searchlt` Searchlight on a tripod: at a gate, a bridge or a prison: sweeps the way in at night
- `rl-borer` Tunnel boring machine, 9 m: where a new tunnel is being driven: against a rock wall or in a mine
- `rl-tibpump` Tiberium extractor with a glowing tank: beside a Tiberium field: draws the crystal out of the ground
- `rl-specimen` Specimen tank in green fluid: in a laboratory cave or a science post: something grows in it
- `rl-meteor` Meteorite, still glowing: in a crater or far out on open ground, with burnt earth round it
- `rl-obelisk` Carved standing stone, 7 m: an old desert people set it up: by a road, a pass or a temple
- `rl-archruin` Broken stone arch, 8 m wide: all that is left of an old gate: across a path or on a hill
- `rl-fountain` Stone fountain with running water: the middle of a town square or a courtyard
- `rl-lighthouse` Lighthouse, 15 m: by a lake or a river: seen from the whole map
- `rl-windmill` Old stone windmill with four sails: on a rise in farm country or behind a village
- `rl-shells` Stack of big shells: beside a gun or an ammunition store
- `rl-aagun` Twin anti-aircraft gun: on open ground near an airfield or a depot
- `rl-rockets` Rocket launcher with twelve tubes: behind the front, on hard ground
- `rl-radar` Radar with a curved net: a height near an airfield or a base
- `rl-jeep` Open army car: parked in a base, a camp or by a checkpoint
- `rl-truck` Army lorry with a canvas roof: on a road, by a depot or in a camp
- `rl-tanker` Fuel lorry: by a refinery, a fuel island or on the road
- `rl-ambulance` Ambulance: by a hospital tent or a barracks
- `rl-forklift` Fork lift with a pallet: in a store, a depot or a big cave
- `rl-bulldozer` Bulldozer: where ground is being moved: a new road, a base, a quarry
- `rl-turretoff` Tank turret blown off: beside a burnt tank or a mined road
- `rl-bomb` Big bomb that did not go off: stuck in the ground of a town, a field or an airfield
- `rl-minefield` Marked minefield, 6 m of wire: across open ground nobody should cross
- `rl-mgnest` Machine gun behind sandbags: covers a gate, a bridge or a tunnel mouth
- `rl-hatch` Bunker hatch with a periscope: over a hidden bunker: only this shows
- `rl-speakers` Pole with four loudspeakers: a parade ground, a camp, a prison or a town square
- `rl-siren` Air raid siren: on open ground in a base or a town
- `rl-camonet` Camouflage net on poles, 6 x 5 m: hides a vehicle or stores; drive in underneath
- `rl-targets` Three shooting targets: a training ground behind the barracks
- `rl-climbwall` Climbing wall with ropes: a training ground
- `rl-stretcher` Stretchers beside a medicine chest: near a hospital tent or a wrecked convoy
- `rl-airdrop` Stores under a fallen parachute: came down from the air: open ground
- `rl-heliwreck` Helicopter that came down: out on open ground, still smoking
- `rl-jetwreck` Tail of a crashed aeroplane: where it ploughed into the ground
- `rl-pontoon` Bridge boat on a trailer: by a river, waiting to be used
- `rl-refcol` Refinery column with ladder and pipes: in a refinery or by an oil depot
- `rl-spheretank` Ball-shaped gas tank: in a refinery, a gas works or a depot
- `rl-cooltower` Small cooling tower: by a power plant or a refinery
- `rl-chimstack` Tall brick factory chimney: a factory, a brickworks or an old power house
- `rl-furnace` Small furnace with a glowing mouth: a workshop, a smelter or a mine yard
- `rl-coalbunk` Coal hopper on legs with a chute: a mine yard, a railway or a power plant
- `rl-crusher` Rock crusher with a conveyor: a quarry or a mine yard
- `rl-digger` Excavator: where ground is being moved: a quarry, a trench, a new road
- `rl-dumptruck` Quarry dump truck: a quarry, a mine yard or a haul road
- `rl-mixer` Concrete mixer: a building site or a base being built
- `rl-boiler` Steam boiler with gauges: a factory, a boiler house or a mine
- `rl-bigvalve` Big pipe valve with a wheel: on a pipeline, by a refinery or a dam
- `rl-gasflare` Flare stack: a refinery or an oil field, well away from the rest
- `rl-pylon` Steel power pylon: carries power lines across open ground
- `rl-transform` Transformer with insulators: a substation or beside a power plant
- `rl-batteries` Racks of batteries: a power room, a bunker or a radio post
- `rl-reactvat` Glowing vat with a walkway: a laboratory or a refinery that works with Tiberium
- `rl-minecage` Pit cage under its winding wheel: over the shaft of a mine
- `rl-locomotive` Small works locomotive: on its rails: a mine, a goods yard or a tunnel mouth
- `rl-bufferstop` Buffer stop at the end of the rails: where a railway ends: a goods yard, a station or a mine
- `rl-railsignal` Railway signal with an arm: beside a railway, before a station or a tunnel
- `rl-watercrane` Railway water crane: beside the rails of a station, a mine or a goods yard
- `rl-crossgate` Level crossing gate: where a road crosses a railway
- `rl-gantrycr` Low gantry crane: over a goods yard, a stone yard or a depot; drive through underneath
- `rl-cablereel` Big cable reels: a building site, a depot or a new power line
- `rl-clocktower` Stone clock tower: the middle of a town square
- `rl-chapel` Small stone chapel: on a quiet hill or at the edge of a village
- `rl-oldcannon` Old cannon on a stone plinth: a town square, a harbour or a fort
- `rl-bandstand` Round bandstand with a roof: a park, a village green or a square by the water
- `rl-kiosk` Street kiosk: a street corner, a square or a station front
- `rl-bus` Parked bus: a bus stop, a square or left beside the road
- `rl-car` Parked car: beside a street, a house or a filling station
- `rl-van` Delivery van: by a shop, a store or a workshop
- `rl-postbox` Pillar post box: a street corner or a village green
- `rl-petrolpump` Two petrol pumps on an island: a filling station or a garage by the road
- `rl-barn` Big barn, drive through: a farm: open at both ends, 5.4 m wide
- `rl-tractor` Farm tractor: a farmyard or a field
- `rl-plough` Three-share plough: a field edge or a farmyard
- `rl-haystack` Round haystack: a mown field
- `rl-dovecote` Round dovecote: the yard of an old farm or a big house
- `rl-waterwheel` Mill wheel in its frame: beside a stream, a dam or a waterfall
- `rl-jetty` Wooden jetty, 8 m: at the edge of a lake; walk up from the shore end
- `rl-sailboat` Sailing boat on a cradle: pulled out of the water for the winter
- `rl-fishrack` Fish drying rack with a net: by a boat yard or on the shore
- `rl-gardenbridge` Small arched garden bridge: over a stream or a dip in a park; walk over it
- `rl-fallentree` Fallen tree with its roots: a wood after a storm, or across an old track
- `rl-stump` Tree stump with an axe: a wood, a saw yard or behind a house
- `rl-mushrooms` Giant mushrooms: a damp wood, or grown big beside Tiberium
- `rl-icespires` Cluster of ice spires: a glacier, a frozen pass or a cold cave
- `rl-igloo` Igloo with an entrance: on snow, near a camp or a frozen lake; go in
- `rl-stonecircle` Ring of standing stones, 9 m: an old holy place: on a rise or alone in open country
- `rl-steppyramid` Stepped pyramid with a small temple: the holy hill of an old people: can be climbed
- `rl-columns` Row of old columns, some broken: what is left of a temple: by an old road or on a rise
- `rl-totem` Carved totem pole: set up by the people who lived here: a clearing or an old village
- `rl-sarcophagus` Stone coffin with its lid pushed aside: in a tomb, or dug up beside one
- `rl-brazier` Bronze fire bowl on a stand: at both sides of an old gate or temple stair
- `rl-altar` Stone altar with bowls: before a temple, in a ruin or in a ring of stones
- `rl-giantribs` Ribs of a huge old beast: bleached by the sun: far out in the desert; walk through between them
- `rl-catapult` Wooden catapult: an old siege line: aimed at a gate, or left standing in a field
- `rl-ballista` Giant crossbow on a frame: on a wall, a ramp or before an old gate
- `rl-smithy` Forge with bellows and an anvil: a village smith works here, or an old workshop
- `rl-cauldron` Iron cauldron over a fire place: a camp or an old kitchen: something cooks in it
- `rl-shipwreck` Wooden ship, its stern torn off: where the water has gone: a dry lake or a shore
- `rl-telescope` Observatory with its dome open: on high ground, far from lamps
- `rl-satellite` Satellite that fell from the sky: far out on open ground, its solar wings bent
- `rl-escapepod` Escape pod with its hatch open: came down in a hurry: the crew is gone
- `rl-rover` Six-wheeled space rover: at a science post, or lost on open ground
- `rl-lander` Moon lander on four legs: on open ground, where nobody expected visitors
- `rl-probe` Strange probe, not made by people: stuck in the ground far out; it still hums
- `rl-teslacoil` Tesla coil, 6 m: a power laboratory or beside a power plant
- `rl-labbeam` Beam machine on a laboratory bench: in a secret laboratory: cuts crystal with light
- `rl-servers` Row of five computer racks: a control room, a bunker or a laboratory
- `rl-holotable` Round planning table with a glowing map: a command post: the staff stands round it
- `rl-cryopod` Sleeping capsule with a glowing window: in a secret laboratory: somebody is still inside
- `rl-tibcluster` Giant Tiberium crystals, 5 m high: the heart of a Tiberium field or a cave full of it
- `rl-platform` Station platform with a shelter: beside a railway, near a tunnel or a mine
- `rl-wagontable` Turntable for wagons: where two railway lines meet in a small yard
- `rl-pipewagon` Flat wagon loaded with pipes: on its rails: a goods yard or a tunnel mouth
- `rl-tankwagon` Railway tank wagon: on its rails: by a refinery, a goods yard or a tunnel mouth
- `rl-pipebridge` Pipe bridge with a bend: a refinery or a pump station: pipes cross over a path
- `rl-derrick` Wooden oil derrick: an oil field, on open ground
- `rl-kiln` Bottle-shaped brick kiln: an old brickworks or pottery at the edge of a town
- `rl-cemsilo` Two cement silos: a building site or a concrete works
- `rl-pilerig` Pile-driving rig: where a bridge, a quay or a big building is begun
- `rl-settletank` Round settling tank for water: a waterworks beside a dam, a lake or a river
- `rl-rotarykiln` Long turning kiln: a cement or lime works
- `rl-weighbr` Weighbridge with its cabin: beside the road into a mine, a quarry or a goods yard
- `rl-tipwagon` Tipping ore wagon, just emptied: on narrow rails at a mine or a quarry
- `rl-loadgauge` Loading gauge over the rails: at the way out of a goods yard: shows if a load fits the tunnel
- `rl-forgehammer` Steam hammer with hot iron on the anvil: a forge, a works hall or a big cave
- `rl-lathe` Metal lathe: a workshop, a works hall or a cave workshop
- `rl-boxline` Roller line with crates: a store, a packing hall or a depot
- `rl-press` Big metal press: a works hall, a factory yard or a big cave
- `rl-ctrldesk` Control desk in three parts: a control room, a bunker or a works hall
- `rl-compressor` Air compressor on wheels: by road works, at a mine or in a tunnel
- `rl-roller` Road roller: where a road is being laid
- `rl-scissorlift` Scissor lift, raised: a store, a tunnel or under a lamp that needs mending
- `rl-cherrypick` Lifting platform on a long arm: below lamps, power lines and high walls that need work
- `rl-tunnelrings` Concrete rings that line a tunnel: outside a tunnel that is being dug
- `rl-drilljumbo` Drilling machine for tunnels: outside a tunnel mouth or a mine
- `rl-battloco` Battery locomotive for a mine: on its rails in a mine, a tunnel or at its mouth
- `rl-sluice` Wooden sluice for washing ore: beside water near a mine
- `rl-watchcabin` Glass control cabin on legs: over a yard, a crossing or a gate: somebody watches from here
- `rl-railtrolley` Hand-pumped rail trolley: on its rails at a mine, a station or a tunnel mouth
- `rl-pillardrill` Pillar drill: a workshop, a works hall or a cave workshop
- `rl-workbench` Workbench with a vice and tools: a workshop, a garage or a mine
- `rl-weldset` Welding bottles on a trolley: where steel is mended: a workshop, a wreck or a pipeline
- `rl-firepoint` Fire point with buckets and bottles: beside fuel, stores and workshops
- `rl-eyeshower` Safety shower with an eye bath: where acids or Tiberium are handled
- `rl-hosereel` Hose reel on two wheels: by a fire point, a tank or a pump house
- `rl-switchbrd` Switchboard with dials and levers: a power room, a bunker or a cave
- `rl-cowl` Three air cowls: above a bunker, a tunnel or a cave: only the air pipes show
- `rl-pumpset` Electric pump on its frame: a pump house, a tunnel that takes water, a refinery
- `rl-brickstack` Stacks of new bricks: a building site, a kiln or a brickworks
- `rl-tarpload` Load under a tarpaulin: beside a road, in a camp, a depot or a tunnel
- `rl-cottage` Thatched cottage: a village street or alone by a field
- `rl-shop` Corner shop with an awning: a town street
- `rl-garage` Garage with two roller doors: a filling station, a depot or the edge of a town
- `rl-lakecabin` Cabin on stilts: wet ground, a lake shore or a slope; stairs go up
- `rl-logcabin` Log cabin: a clearing in a wood or a mountain pass
- `rl-roundtower` Round stone watch tower: a hill, a coast or the old wall of a town
- `rl-markethall` Open market hall: the market square of an old town; walk in from all sides
- `rl-coverbridge` Covered wooden bridge, 9 m: over a stream or a dip; walk through, 2.8 m wide
- `rl-gatearch` Village gate with two towers: where the road enters an old town; 4.4 m wide
- `rl-trawler` Small fishing boat, hauled out: a harbour or a lake shore, on blocks
- `rl-combine` Combine harvester: a corn field or beside a barn
- `rl-tram` Old tram on a piece of track: a street of a big old town
- `rl-stable` Stable with three boxes: a farmyard or an old barracks
- `rl-treehouse` Tree house in a big oak: a wood or a garden; a ladder leads up
- `rl-foodcart` Food cart with a striped roof: a market, a square or a street corner
- `rl-cafe` Cafe tables under umbrellas: a square, a harbour front or a street
- `rl-pergola` Garden pergola with climbers: a park or the garden of a big house; walk under it
- `rl-hedgegate` Garden hedge with a white gate: in front of a house or round a garden
- `rl-vines` Two rows of grape vines: a sunny slope by a village
- `rl-haywagon` Loaded hay wagon: a field road or a farmyard at harvest time
- `rl-sheeppen` Sheep pen with three sheep: a hill farm; the gate stands open
- `rl-pigsty` Pig sty with two pigs: behind a farm house
- `rl-sprayer` Field sprayer, arms out: a big field; 10 m wide
- `rl-ferry` Rope ferry on logs: where a road meets the water and there is no bridge
- `rl-palms` Three palm trees: a desert well, a dry valley or a warm shore
- `rl-icefall` Frozen waterfall: against a cliff in the snow or in a cold cave
- `rl-beaverdam` Beaver dam and lodge: across a brook in a wood
- `rl-lifeboat` Lifeboat hanging on its davits: a harbour, a jetty or a dam
- `rl-anchor` Old ship anchor on a base: a harbour front or a sea town square
- `rl-buoy` Sea buoy brought ashore: a harbour yard or a lake shore
- `rl-lobsterpots` Stack of lobster pots: a jetty or a boat yard
- `rl-bikerack` Bicycles in a rack: a station, a school or a shop
- `rl-scooter` Motor scooter: a street, a square or beside a cafe
- `rl-milkchurns` Milk churns on their stand: where the farm track meets the road
- `rl-snowman` Snowman: any snowy yard or street
- `rl-skirack` Skis and poles in a rack: outside a mountain hut
- `rl-streetclock` Iron street clock: a square, a station or a shopping street
- `rl-appletree` Apple tree, ladder and crates: an orchard or a garden at picking time
- `rl-cactus` Group of tall cactus: a desert valley
- `rl-flowerbed` Round flower bed with an urn: a park, a square or in front of a big house
- `rl-templegate` Gate of a ruined temple: the way into an old holy place: across a path
- `rl-habdome` Living dome with an airlock: a base on empty ground, where nothing grows
- `rl-ringgate` Machine with a big glowing frame: nobody knows where it leads: a secret laboratory or a far place
- `rl-fusionring` Fusion ring with its magnets: the heart of a big power plant or a laboratory hall
- `rl-rockarch` Natural arch of stone, 10 m: the wind cut it out: desert, coast or a canyon
- `rl-siegetower` Siege tower on wheels, 9 m: rolled against a wall long ago and left there
- `rl-palisade` Wall of pointed logs with a gate: round an old camp or a village in the woods
- `rl-tombdoor` Tomb under a hill, its door closed: somebody old and important lies here: desert or a grass valley
- `rl-tibtree` Tree changed by Tiberium, 6 m: near a Tiberium field: nothing else lives there
- `rl-walker` Broken robot walker on four legs: a machine that fell here: on open ground after a fight
- `rl-rocketpart` Burnt rocket stage with its engine: fell back from the sky: far out on open ground
- `rl-basaltrocks` Six-sided stone columns: old lava that cooled slowly: a coast, a gorge or a hill
- `rl-guardian` Winged lion of stone on a plinth: watches over an old gate, a tomb or a stair
- `rl-gianthead` Head of a fallen giant statue: half in the sand: all that is left of a king
- `rl-sundial` Great sundial of stone: an old square, a garden or a temple yard
- `rl-throne` Stone throne on steps: the hall of an old king, or what is left of it
- `rl-batram` Battering ram under its roof: before an old gate that held, or did not
- `rl-balancerock` Huge boulder on a thin foot: wind and sand made it: a desert or a high moor
- `rl-geode` Split stone full of crystals: broken out of a mine or a cave wall
- `rl-eggs` Nest of giant eggs, one broken open: deep in a cave or by a Tiberium field
- `rl-lavavent` Small fire mountain, 3 m: ground that is not at rest: a lava field or black desert
- `rl-geyser` Hot spring that blows up water: steaming ground in the mountains or on cold plains
- `rl-dinoskull` Skull of a horned dinosaur: dug out of a cliff, or lying in dry ground
- `rl-moonbuggy` Open moon car with two seats: beside a lander or a dome on empty ground
- `rl-plasmaball` Ball of plasma held by three claws: the core of a secret power plant or a laboratory
- `rl-centrifuge` Big arm that spins a cabin: where pilots are tested: a laboratory or a big cave
- `rl-robotarm` Robot arm that lifts a crate: a factory hall, a store or a building yard
- `rl-dronepad` Scout drone on its landing pad: in a base, on a roof or by a command post
- `rl-solartree` Tree of solar panels, 5 m: a science park, a base yard or a camp far from any wire
- `rl-lantern` Stone garden lantern, 2 m: beside a path, a stair or a quiet pond
- `rl-urns` Row of old clay pots: a tomb, a store room or a market of long ago
- `rl-treasure` Open chest full of gold: at the end of a cave, or in a tomb
- `rl-cage` Iron cage hung from a post: by the wall of an old castle or a robber camp
- `rl-armour` Suit of armour on a stand: a castle hall, an old weapon room or a museum
- `rl-weaponrack` Rack with spears, swords and shields: an old guard room or the yard of a castle
- `rl-alchemy` Old bench with flasks and books: the cellar of somebody who looks for gold
- `rl-growrack` Rack where plants grow under lamps: food for a dome, a bunker or a deep cave
- `rl-samplefridge` Cold case with glowing samples: a laboratory, a sick bay or a cave under guard
- `rl-suitlocker` Locker with a space suit: beside an airlock or in a rocket base
- `rl-microscope` Electron microscope on its desk: a clean laboratory room or a sick bay
- `rl-enginehoist` Engine hanging from a hoist: beside a war factory: an engine has just come out of a tank
- `rl-trackrack` Rack with tank tracks and spare wheels: beside a war factory, where tanks get new tracks
- `rl-spareturret` Tank turret on a stand: beside a war factory: it waits for its tank
- `rl-tyrebay` Tyre changer and inflation cage: beside a war factory: lorries get new tyres here
- `rl-weldscreen` Red welding screens round a steel bench: beside a war factory: the screens keep the bright light in
- `rl-orebench` Bench with ore samples and scales: beside a refinery: every load of ore is tested
- `rl-manifold` Pipe manifold with five valves: beside a refinery: it sends each oil to its own tank
- `rl-knockdrum` Drum that catches oil before the flare: beside a refinery, between its pipes and the flare
- `rl-oilsep` Open tank that parts oil from water: beside a refinery: dirty water is cleaned here
- `rl-loadarm` Filling stand for tank lorries: beside a refinery: lorries stop under its arm
- `rl-heatexch` Two heat exchangers in a frame: beside a refinery: hot oil warms the cold oil here
- `rl-breakers` Three high voltage switches: beside a power plant or a substation
- `rl-busbars` Steel frame with bus bars: beside a power plant: it carries the current out
- `rl-gencontain` Emergency generator in a steel box: beside a power plant: it starts when the plant stops
- `rl-turbrotor` Spare turbine rotor on its cradles: beside a power plant, ready for the next repair
- `rl-assaultwall` Assault course walls: beside a barracks: soldiers climb over and through them
- `rl-ropeframe` Rope climbing frame: beside a barracks, where soldiers train
- `rl-drillflags` Saluting stand with three flags: beside a barracks, at the edge of the drill ground
- `rl-fieldshower` Field shower with canvas walls: beside a barracks or the tents
- `rl-dryrack` Uniforms and boots hung up to dry: beside a barracks
- `rl-kennels` Guard dog kennels, three runs: beside a barracks: the dogs of the night guard
- `rl-monkeybars` Hanging ladder of a training course: beside a barracks, on the training ground
- `rl-mastcart` Aerial mast on a trailer: in the back of a base: it talks to the patrols
- `rl-blastwall` Row of concrete blast walls: in the back of a base: it stops splinters
- `rl-revetment` Earth bank to hide a vehicle: in the back of a base: a lorry or tank stands safe inside
- `rl-decontam` Washing frame for vehicles: in the back of a base: Tiberium dust is washed off here
- `rl-ammotrolley` Trolley loaded with ammunition: in the back of a base, on its way to the guns
- `rl-bunkbed` Steel bunk bed, made up: the wall of a barrack room or a shelter
- `rl-footlockers` Three foot lockers, one open: at the end of the beds in a barrack room
- `rl-washbasins` Three wash basins with mirrors: the wash room of a barracks or a works
- `rl-showers` Two shower stalls: the wash room of a barracks, a works or a mine
- `rl-cubicles` Three toilet cubicles, one open: the wash room of a barracks, a station or an office
- `rl-bootrack` Coats on hooks over a boot rack: the way into a barracks, a mine or a workshop
- `rl-cardtable` Card table with four stools: where soldiers or miners rest
- `rl-stove` Kitchen range with pots and a hood: the kitchen of a barracks, an inn or a camp
- `rl-sinkunit` Steel sink with the washing up: the kitchen of a barracks or an inn
- `rl-fridge` Big kitchen fridge, one door open: the kitchen of a barracks, a shop or an inn
- `rl-servery` Serving counter with trays and hot food: the mess of a barracks or a works
- `rl-messtable` Mess table with two benches: where a whole crew eats: a barracks, a mine or a camp
- `rl-foodshelf` Food store shelf: the store behind a kitchen, a shop or a shelter
- `rl-coffee` Coffee corner: an office, a guard room or a waiting room
- `rl-officedesk` Office desk with chair and lamp: the office of a base, a police post or a works
- `rl-filing` Filing cabinets, one drawer open: an office, a store or a police post
- `rl-mapboard` Map board with pins and string: where an attack or a rescue is planned
- `rl-radiodesk` Radio desk with headset: the signals room of a base or a ship
- `rl-projector` Projector and screen: the briefing room of a base or a school
- `rl-briefing` Folding chairs before a speaker's desk: the briefing room of a base, a hall or a shelter
- `rl-safe` Heavy steel safe: the pay office, the bank or the store of secret papers
- `rl-watercool` Water cooler with cups: an office, a guard room or a waiting room
- `rl-vending` Two vending machines: a station, a works or the passage of a barracks
- `rl-hospbed` Hospital bed with a drip: a sick bay, a field hospital or a clinic
- `rl-optable` Operating table under its lamp: a field hospital or a clinic
- `rl-medcabinet` Medicine cabinet, one door open: a sick bay, a clinic or a laboratory
- `rl-xrayview` X-ray pictures on a light screen: a hospital or a clinic
- `rl-wheelchair` Wheelchair: a hospital, a clinic or a station
- `rl-trolley` Stretcher trolley with an oxygen bottle: the way into a hospital or a first aid post
- `rl-turnstile` Two turnstiles: the way into a works, a station or a guarded building
- `rl-keydesk` Guard's desk with a key board: a guard room, a prison or a hotel
- `rl-gunlocker` Weapon locker with five rifles: the armoury of a barracks or a guard room
- `rl-ammorack` Ammunition rack: the armoury or the store of a base
- `rl-bagscan` Baggage X-ray machine: the guarded way into a base, a port or an office
- `rl-cell` Prison cell with its door open: a police post, a prison or a guard room
- `rl-laundry` Washing machines and a linen basket: the laundry of a barracks, a hospital or a hotel
- `rl-potstove` Iron stove with coal and logs: the warm corner of a hut, a barrack room or a shelter
- `rl-airfilter` Air filter unit with its drums: a bunker, a shelter or a long tunnel
- `rl-fusebox` Fuse cupboard, doors open: the wall of a power room, a workshop or a tunnel
- `rl-roomtile7` White tiled room, 7 m wide: a kitchen, a wash room or a hospital inside a mountain
- `rl-roomtile9` White tiled room, 9 m wide: a kitchen, a wash room or a hospital inside a mountain
- `rl-roomtile12` White tiled room, 12 m wide: a kitchen, a wash room or a hospital inside a mountain
- `rl-roomarmy7` Army room, 7 m wide: an office, a radio room, a guard room or a store inside a mountain
- `rl-roomarmy9` Army room, 9 m wide: an office, a radio room, a guard room or a store inside a mountain
- `rl-roomarmy12` Army room, 12 m wide: an office, a radio room, a guard room or a store inside a mountain
- `rl-roomwood7` Boarded room, 7 m wide: where people eat, sleep and rest inside a mountain
- `rl-roomwood9` Boarded room, 9 m wide: where people eat, sleep and rest inside a mountain
- `rl-roomwood12` Boarded room, 12 m wide: where people eat, sleep and rest inside a mountain
- `rl-cookbrick` Brick cookhouse, stove and tables inside: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rl-cookwood` Timber cookhouse, stove and tables inside: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rl-cookarmy` Army cookhouse, stove and tables inside: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rl-bunkwood` Timber bunkhouse, beds and a stove inside: where people sleep: beside a farm, a works or a camp
- `rl-bunkarmy` Army bunkhouse, beds and a stove inside: where people sleep: beside a farm, a works or a camp
- `rl-washbrick` Brick wash house, showers and laundry inside: beside the houses where people sleep
- `rl-washarmy` Army wash house, showers and laundry inside: beside the houses where people sleep
- `rl-keep` Castle keep, great hall and kitchen inside: the heart of a castle: people cook and eat here
- `rl-blastgate` Sliding blast gate, standing open, 26 m: across the way into a base: two tanks pass side by side between its leaves
- `rl-tankdock` Tank repair dock, the turret lifted by its gantry: by the War Factory or a repair point beside a road: the crew works under the tank and lifts its turret off
- `rl-tankwash` Tank wash with water guns: where tanks leave soft ground for the hard road: the mud comes off here
- `rl-ammodump` Shell store between earth walls: at the back of a base or the far end of a road: if it blows up, the banks throw the blast upwards
- `rl-fuelbag` Two fuel bags in a sandbag ring, with pump and hoses: where tanks stop to fill up far from a depot: beside a road, a refinery or a camp
- `rl-bridgestack` Stack of field bridge sections: beside a river or canyon road, where engineers mean to build a bridge
- `rl-tankscrape` Tank dug in behind a bank of earth: on open ground or a height, facing the road the enemy takes: only its turret shows
- `rl-throwntrack` Tank with its track off, the crew mending it: beside a road or a mine field: this is how far it got
- `rl-bridgelayer` Bridge-laying tank, its bridge half unfolded: near a river, a canyon or a broken bridge: it lays a road over the gap
- `rl-recoverytank` Recovery tank with its lifting frame up: where tanks break down: a repair point, a steep road or a battlefield
- `rl-mineroller` Mine-clearing tank with heavy rollers: before a mine field or a pass: the rollers set the mines off, not the tank
- `rl-transporter` Tank transporter, loaded: on a main road or by a base gate: tanks ride to the front, their tracks would ruin the road
- `rl-dummytank` Dummy tank of boards and canvas: on open ground or a height, to be seen from the air: the enemy wastes his bombs on it
- `rl-belgate` Two steel gates against tanks, on rollers: beside a road into a base or a town: rolled across it when tanks come
- `rl-borderpost` Border post with a booth under its roof: beside a road at a border, a bridge or a base: the driver shows his papers here
- `rl-bordertower` Concrete border tower with a glass cabin: where a road crosses a border or a height looks far over open land
- `rl-ventshaft` Ventilation tower of a tunnel: over or beside a road tunnel: bad air goes out at the top
- `rl-tunnelctrl` Control hut of a road tunnel: outside a tunnel mouth: people here watch the air, the lights and the traffic in it
- `rl-sosphone` Emergency telephone with fire bottles: in a road tunnel or beside a lonely road: help is one call away
- `rl-snowplough` Snow-plough lorry with a salt spreader: on a mountain road in winter, where it climbs or meets another
- `rl-saltstore` Salt store with a spare plough blade: beside a winter road or a town street: the plough loads its salt here
- `rl-lamp` Lamp post: lights a road or a yard
- `rl-flood` Floodlight mast: lights a whole yard
- `rl-powerline` Two power poles with their wires: brings power to a base, a village or a site
- `rl-hut` Guard hut: where the sentry at a gate stands
- `rl-barrier` Road barrier, arm up: stops traffic at a checkpoint
- `rl-block` Concrete road barrier, 3 m: slows vehicles down, cover for soldiers
- `rl-gantry` Steel gantry over a road, 24 m: signs and lights over the way into a base
- `rl-hazard` Hazard board: warns of fuel, gas or Tiberium
- `rl-chevron` Striped road marker: marks a bend or a narrow place
- `rl-fuel` Fuel island with a roof: where vehicles are filled up
- `rl-substation` Substation: power for the base
- `rl-tank` Storage tank in a low wall: fuel or water for the base
- `rl-piperack` Pipe rack, 12 m: carries fuel and steam between buildings; walk and drive beneath
- `rl-mast` Radio mast with its hut: talks to the rest of the army
- `rl-helipad` Helicopter landing pad: where the transports set down
- `rl-nissen` Half-round steel hut, 6 x 9 m: where a base sleeps or keeps its stores (the campaign has them too)
- `rl-perim` Perimeter panel, 6 m, with buttresses and razor wire: the edge of a base, after the buttressed lines in the campaign
- `rl-lookout` Wooden lookout: a sentry can see over the wall from here
- `rl-pipes` Stack of concrete pipes: drainage waiting to be laid
- `rl-pumpjack` Oil pump: pumps oil: desert fields look like this
- `rl-well` Village well: water for a farm or village
- `rl-shelter` Bus shelter: a stop on a town road
- `rl-hoarding` Steel fence panel, 6 m: closes off a works yard
- `rl-container` Shipping container, 6 m: stores that came by lorry or ship; good cover
- `rl-stack` Three shipping containers, one on top: a freight yard
- `rl-crane` Tower crane, 22 m: stands over a building site or a freight yard
- `rl-office` Site cabin with steps: the office of a yard, a mine or a building site
- `rl-skip` Rubble skip: waste from a building site
- `rl-scaffold` Scaffold, two lifts: a wall going up or coming down
- `rl-silo` Grain silo with its auger: a farm stores its corn here
- `rl-windpump` Farm wind pump with its trough: pumps water for the animals
- `rl-fence` Wooden rail fence, 6 m: the edge of a field
- `rl-scarecrow` Scarecrow: keeps the birds off a field
- `rl-watertower` Water tower: water for a village, a railway or a works
- `rl-cart` Ore tub on its rails: brings the rock out of a mine
- `rl-conveyor` Conveyor with its heap: a mine or quarry loads its rock here
- `rl-logs` Stack of logs between posts: timber waiting for the saw
- `rl-dish` Big dish aerial: listens to satellites: a science post or an airfield
- `rl-solar` Row of solar panels: quiet power for a post far from the wires
- `rl-turbine` Wind turbine, 24 m: power on an open hill or a snowfield
- `rl-signals` Traffic lights: a crossroads in a town
- `rl-bench` Bench and litter bin: a street or a square
- `rl-hydrant` Fire hydrant: a street corner
- `rl-billboard` Billboard, bare: beside the road into a town; its poster is gone
- `rl-stall` Market stall: a village square
- `rl-genset` Generator on a trailer: power for lights, pumps or a camp
- `rl-pipeline` Pipeline with a valve, 12 m: oil or water crossing the land; step or drive round it
- `rl-flag` Flagpole on a stone foot: the parade ground of a base
- `rl-tent` Army tent, 5 x 6 m: a camp sleeps, eats or mends its wounded here
- `rl-workshop` Open vehicle workshop, 8 x 7 m: where tanks and trucks are mended; drive in at the front
- `rl-wagon` Goods wagon at the end of its line, 12 m: a railway brought the stores
- `rl-tyres` Stacks of old tyres: by a garage; soft cover
- `rl-latrine` Two field toilets: every camp has them, at its edge
- `rl-cooler` Cooling unit with two fans: hums beside a power yard or a factory
- `rl-sawbench` Saw bench under a roof: a sawmill cuts its logs here
- `rl-notice` Notice board with a map: by a barracks or a gate
- `rl-bollards` Five steel posts: keeps vehicles off a door, lets soldiers by
- `rl-ammo` Ammunition store under earth and sandbags: kept low and away from the huts
- `rl-drumrack` Fuel drums on a rack: fuel for the vehicles
- `rl-flatbed` Loading ramp with crates: lorries back up to it
- `rl-guardrail` Steel guard rail, 6 m: on the outside of a ramp, a bend or a bridge head
- `rl-lightrail` Tunnel rail with lights that face inside, 6 m: only where the side of a tunnel is open; its lit face (the front) looks into the tunnel
- `rl-snowpole` Three tall road markers: show where a mountain road is when snow covers it
- `rl-steepsign` Steep hill sign: at the foot and the top of a ramp
- `rl-gabion` Wall of rock-filled cages, 6 m: holds a bank up beside a ramp; good cover
- `rl-pillbox` Concrete pillbox: watches a bridge, a pass or a tunnel mouth
- `rl-kitchen` Field kitchen under a sheet: every camp eats; between the tents
- `rl-campfire` Fire ring with log seats: the middle of a camp
- `rl-woodpile` Split firewood under a small roof: by a hut or a camp where it is cold
- `rl-headframe` Pit head with its wheel, 9 m: over a mine shaft: seen from far off
- `rl-orepile` Heap of broken rock: by a mine or a quarry; low cover
- `rl-jetfan` Tunnel fan on a stand: blows the fumes out of a long tunnel
- `rl-rack` Steel shelf with stores, 4 m: along the wall of a cave store or a tunnel
- `rl-steps` Steel steps to a platform: against a bank, a tank or a cave wall: soldiers can stand on top
- `rl-barricade` Barricade of logs and stakes, 5 m: closes half a road; quick cover
- `rl-hedgehog` Three steel tank traps: in front of a gate or a tunnel, beside the road
- `rl-teeth` Row of concrete teeth: an old defence line across open ground
- `rl-gunpit` Round sandbag pit with a mortar: behind a camp or on a rise
- `rl-ruinwall` Broken corner of a house: all that a shell left standing; good cover
- `rl-chimney` Chimney of a burnt house: where a village stood
- `rl-greenhouse` Greenhouse, 4 x 6 m: behind a farm; plants inside
- `rl-phonebox` Telephone box: on a street corner
- `rl-swings` Playground swings: a village green or behind houses
- `rl-boat` Rowing boat on trestles: by water, or waiting for paint
- `rl-trailer` Farm trailer with hay: left in a field or a yard
- `rl-trough` Water trough with a hand pump: where animals drink
- `rl-hives` Four bee hives: at the edge of a field or an orchard
- `rl-coop` Hen house with its ramp: a farm yard
- `rl-pumphouse` Small brick pump house: by water, a well or a pipeline
- `rl-dumpster` Large rubbish bin: behind shops and flats
- `rl-monument` Stone memorial: the middle of a square or a village
- `rl-hangar` Open drive-through hangar, 9 x 10 m: a tank or an aircraft stands under it
- `rl-tripod` Lifting tripod with a chain: over a hole, an engine or a load
- `rl-sledge` Cargo sledge: moves stores over snow
- `rl-planks` Stack of sawn planks: a saw mill, a building site or a mine
- `rl-apron` Concrete yard, 12 x 9 m: hard standing in front of a building
- `rl-tarmac` Tarmac yard, 12 x 9 m: hard standing for vehicles
- `rl-bay` Marked parking bay, 6 x 9 m: a vehicle stands here
- `rl-paved` Cobbled square, 12 x 9 m: the middle of a village
- `rs-villagepub` Village pub, bar, hearth and cellar hatch inside, under snow: the middle of a village, by the green or a crossing
- `rd-villagepub` Village pub, bar, hearth and cellar hatch inside, dusty with desert sand: the middle of a village, by the green or a crossing
- `rm-villagepub` Village pub, bar, hearth and cellar hatch inside, grown over with moss: the middle of a village, by the green or a crossing
- `rb-villagepub` Village pub, bar, hearth and cellar hatch inside, burnt out: the middle of a village, by the green or a crossing
- `rs-pewchapel` Chapel, pews and altar inside, bell over the door, under snow: a village, a hill above it or beside a graveyard
- `rd-pewchapel` Chapel, pews and altar inside, bell over the door, dusty with desert sand: a village, a hill above it or beside a graveyard
- `rm-pewchapel` Chapel, pews and altar inside, bell over the door, grown over with moss: a village, a hill above it or beside a graveyard
- `rb-pewchapel` Chapel, pews and altar inside, bell over the door, burnt out: a village, a hill above it or beside a graveyard
- `rs-schoolroom` Village school, desks and blackboard inside, under snow: a village or a small town, a little way back from the road
- `rd-schoolroom` Village school, desks and blackboard inside, dusty with desert sand: a village or a small town, a little way back from the road
- `rm-schoolroom` Village school, desks and blackboard inside, grown over with moss: a village or a small town, a little way back from the road
- `rb-schoolroom` Village school, desks and blackboard inside, burnt out: a village or a small town, a little way back from the road
- `rs-doctorhouse` Doctor's house, waiting room and practice inside, under snow: a village or a small town, near the middle
- `rd-doctorhouse` Doctor's house, waiting room and practice inside, dusty with desert sand: a village or a small town, near the middle
- `rm-doctorhouse` Doctor's house, waiting room and practice inside, grown over with moss: a village or a small town, near the middle
- `rb-doctorhouse` Doctor's house, waiting room and practice inside, burnt out: a village or a small town, near the middle
- `rs-postoffice` Post office, counter and parcels inside, under snow: the main street of a village or a town
- `rd-postoffice` Post office, counter and parcels inside, dusty with desert sand: the main street of a village or a town
- `rm-postoffice` Post office, counter and parcels inside, grown over with moss: the main street of a village or a town
- `rb-postoffice` Post office, counter and parcels inside, burnt out: the main street of a village or a town
- `rs-smithhouse` Blacksmith's cottage with his open workshop, under snow: the edge of a village, by the road where the horses pass
- `rd-smithhouse` Blacksmith's cottage with his open workshop, dusty with desert sand: the edge of a village, by the road where the horses pass
- `rm-smithhouse` Blacksmith's cottage with his open workshop, grown over with moss: the edge of a village, by the road where the horses pass
- `rb-smithhouse` Blacksmith's cottage with his open workshop, burnt out: the edge of a village, by the road where the horses pass
- `rs-castlegate` Castle gatehouse, guard room and murder holes inside, under snow: the way into a castle, or across an old road
- `rd-castlegate` Castle gatehouse, guard room and murder holes inside, dusty with desert sand: the way into a castle, or across an old road
- `rm-castlegate` Castle gatehouse, guard room and murder holes inside, grown over with moss: the way into a castle, or across an old road
- `rs-greathall` Castle great hall, long table, hearth and gallery, under snow: inside the walls of a castle, behind its gatehouse
- `rd-greathall` Castle great hall, long table, hearth and gallery, dusty with desert sand: inside the walls of a castle, behind its gatehouse
- `rm-greathall` Castle great hall, long table, hearth and gallery, grown over with moss: inside the walls of a castle, behind its gatehouse
- `rs-slipway` Slipway, a boat on its cradle and the winch, under snow: the edge of a lake, a river or a harbour: boats are pulled out here
- `rd-slipway` Slipway, a boat on its cradle and the winch, dusty with desert sand: the edge of a lake, a river or a harbour: boats are pulled out here
- `rm-slipway` Slipway, a boat on its cradle and the winch, grown over with moss: the edge of a lake, a river or a harbour: boats are pulled out here
- `rs-smokehouse` Fish smokehouse, the door open, under snow: a fishing village or a shore: the catch hangs in the smoke
- `rd-smokehouse` Fish smokehouse, the door open, dusty with desert sand: a fishing village or a shore: the catch hangs in the smoke
- `rm-smokehouse` Fish smokehouse, the door open, grown over with moss: a fishing village or a shore: the catch hangs in the smoke
- `rb-smokehouse` Fish smokehouse, the door open, burnt out: a fishing village or a shore: the catch hangs in the smoke
- `rs-netloft` Net loft with an outside stair and a hoist, under snow: behind the quay of a fishing village: nets are dried and mended upstairs
- `rd-netloft` Net loft with an outside stair and a hoist, dusty with desert sand: behind the quay of a fishing village: nets are dried and mended upstairs
- `rm-netloft` Net loft with an outside stair and a hoist, grown over with moss: behind the quay of a fishing village: nets are dried and mended upstairs
- `rb-netloft` Net loft with an outside stair and a hoist, burnt out: behind the quay of a fishing village: nets are dried and mended upstairs
- `rs-dolphin` Two mooring dolphins and their gangway, under snow: in the water before a quay: ships tie up here
- `rd-dolphin` Two mooring dolphins and their gangway, dusty with desert sand: in the water before a quay: ships tie up here
- `rm-dolphin` Two mooring dolphins and their gangway, grown over with moss: in the water before a quay: ships tie up here
- `rb-dolphin` Two mooring dolphins and their gangway, burnt out: in the water before a quay: ships tie up here
- `rs-lockgate` Canal lock gates between stone walls, under snow: on a canal or a river: boats are lifted past a weir
- `rd-lockgate` Canal lock gates between stone walls, dusty with desert sand: on a canal or a river: boats are lifted past a weir
- `rm-lockgate` Canal lock gates between stone walls, grown over with moss: on a canal or a river: boats are lifted past a weir
- `rs-ford` Ford with depth posts and a foot bridge, under snow: where a road goes through a stream: carts drive, people walk over the planks
- `rd-ford` Ford with depth posts and a foot bridge, dusty with desert sand: where a road goes through a stream: carts drive, people walk over the planks
- `rm-ford` Ford with depth posts and a foot bridge, grown over with moss: where a road goes through a stream: carts drive, people walk over the planks
- `rb-ford` Ford with depth posts and a foot bridge, burnt out: where a road goes through a stream: carts drive, people walk over the planks
- `rs-ciderpress` Cider press with its apple mill, under snow: an orchard or a farmyard in autumn
- `rd-ciderpress` Cider press with its apple mill, dusty with desert sand: an orchard or a farmyard in autumn
- `rm-ciderpress` Cider press with its apple mill, grown over with moss: an orchard or a farmyard in autumn
- `rb-ciderpress` Cider press with its apple mill, burnt out: an orchard or a farmyard in autumn
- `rs-grainelev` Grain elevator, 13 m, with its drive-in shed, under snow: where the corn of a whole valley is stored: beside a railway or a farm road
- `rd-grainelev` Grain elevator, 13 m, with its drive-in shed, dusty with desert sand: where the corn of a whole valley is stored: beside a railway or a farm road
- `rm-grainelev` Grain elevator, 13 m, with its drive-in shed, grown over with moss: where the corn of a whole valley is stored: beside a railway or a farm road
- `rb-grainelev` Grain elevator, 13 m, with its drive-in shed, burnt out: where the corn of a whole valley is stored: beside a railway or a farm road
- `rs-sheepdip` Sheep dip with three sheep, under snow: a hill farm: once a year every sheep swims through
- `rd-sheepdip` Sheep dip with three sheep, dusty with desert sand: a hill farm: once a year every sheep swims through
- `rm-sheepdip` Sheep dip with three sheep, grown over with moss: a hill farm: once a year every sheep swims through
- `rb-sheepdip` Sheep dip with three sheep, burnt out: a hill farm: once a year every sheep swims through
- `rs-threshbarn` Threshing barn, stone and thatch, under snow: an old farm: the corn is beaten out between the two big doors
- `rd-threshbarn` Threshing barn, stone and thatch, dusty with desert sand: an old farm: the corn is beaten out between the two big doors
- `rm-threshbarn` Threshing barn, stone and thatch, grown over with moss: an old farm: the corn is beaten out between the two big doors
- `rb-threshbarn` Threshing barn, stone and thatch, burnt out: an old farm: the corn is beaten out between the two big doors
- `rs-cartshed` Open cart shed with three bays, under snow: a farmyard: carts and tools stand dry
- `rd-cartshed` Open cart shed with three bays, dusty with desert sand: a farmyard: carts and tools stand dry
- `rm-cartshed` Open cart shed with three bays, grown over with moss: a farmyard: carts and tools stand dry
- `rb-cartshed` Open cart shed with three bays, burnt out: a farmyard: carts and tools stand dry
- `rs-innsign` Inn sign: The Ship, with a bench, under snow: before an inn where two roads meet
- `rd-innsign` Inn sign: The Ship, with a bench, dusty with desert sand: before an inn where two roads meet
- `rm-innsign` Inn sign: The Ship, with a bench, grown over with moss: before an inn where two roads meet
- `rb-innsign` Inn sign: The Ship, with a bench, burnt out: before an inn where two roads meet
- `rs-staddle` Granary on a stone base, under snow: a farmyard: the high floor keeps the corn dry
- `rd-staddle` Granary on a stone base, dusty with desert sand: a farmyard: the high floor keeps the corn dry
- `rm-staddle` Granary on a stone base, grown over with moss: a farmyard: the high floor keeps the corn dry
- `rb-staddle` Granary on a stone base, burnt out: a farmyard: the high floor keeps the corn dry
- `rs-lavoir` Village washing place under a roof, under snow: by a spring or a stream: people wash their clothes here
- `rd-lavoir` Village washing place under a roof, dusty with desert sand: by a spring or a stream: people wash their clothes here
- `rm-lavoir` Village washing place under a roof, grown over with moss: by a spring or a stream: people wash their clothes here
- `rb-lavoir` Village washing place under a roof, burnt out: by a spring or a stream: people wash their clothes here
- `rs-harbcrane` Old harbour crane with treadwheels, 9 m, under snow: on a quay: men walk in the wheels and the load goes up
- `rd-harbcrane` Old harbour crane with treadwheels, 9 m, dusty with desert sand: on a quay: men walk in the wheels and the load goes up
- `rm-harbcrane` Old harbour crane with treadwheels, 9 m, grown over with moss: on a quay: men walk in the wheels and the load goes up
- `rb-harbcrane` Old harbour crane with treadwheels, 9 m, burnt out: on a quay: men walk in the wheels and the load goes up
- `rs-pierlight` Harbour light on the pier head, under snow: the end of a harbour wall: ships find the way in at night
- `rd-pierlight` Harbour light on the pier head, dusty with desert sand: the end of a harbour wall: ships find the way in at night
- `rm-pierlight` Harbour light on the pier head, grown over with moss: the end of a harbour wall: ships find the way in at night
- `rs-aqueduct` Broken aqueduct, two arches, under snow: carried water to an old town: across a road or a dry valley; drive through under it
- `rd-aqueduct` Broken aqueduct, two arches, dusty with desert sand: carried water to an old town: across a road or a dry valley; drive through under it
- `rm-aqueduct` Broken aqueduct, two arches, grown over with moss: carried water to an old town: across a road or a dry valley; drive through under it
- `rs-towerstump` Stump of a round tower, open at the front, under snow: a watch tower that was shot down: on a rise, a corner of an old wall; stand inside behind 1 m of stone
- `rd-towerstump` Stump of a round tower, open at the front, dusty with desert sand: a watch tower that was shot down: on a rise, a corner of an old wall; stand inside behind 1 m of stone
- `rm-towerstump` Stump of a round tower, open at the front, grown over with moss: a watch tower that was shot down: on a rise, a corner of an old wall; stand inside behind 1 m of stone
- `rs-churchruin` Ruined church, end wall with its tall window, under snow: at the edge of a lost village or by an old graveyard: walk in from the front
- `rd-churchruin` Ruined church, end wall with its tall window, dusty with desert sand: at the edge of a lost village or by an old graveyard: walk in from the front
- `rm-churchruin` Ruined church, end wall with its tall window, grown over with moss: at the edge of a lost village or by an old graveyard: walk in from the front
- `rs-wallbreach` City wall with a breach shot through it, under snow: the old wall of a town or a castle: soldiers go through the hole, 3.4 m wide
- `rd-wallbreach` City wall with a breach shot through it, dusty with desert sand: the old wall of a town or a castle: soldiers go through the hole, 3.4 m wide
- `rm-wallbreach` City wall with a breach shot through it, grown over with moss: the old wall of a town or a castle: soldiers go through the hole, 3.4 m wide
- `rs-drybridge` Old stone bridge over a dry bed, under snow: where a stream used to run: walk over it, or hide under the arch; 2.9 m wide on top
- `rd-drybridge` Old stone bridge over a dry bed, dusty with desert sand: where a stream used to run: walk over it, or hide under the arch; 2.9 m wide on top
- `rm-drybridge` Old stone bridge over a dry bed, grown over with moss: where a stream used to run: walk over it, or hide under the arch; 2.9 m wide on top
- `rs-fallencols` Fallen columns, their drums in a row, under snow: a temple an earthquake threw down: low cover all along a road or a square
- `rd-fallencols` Fallen columns, their drums in a row, dusty with desert sand: a temple an earthquake threw down: low cover all along a road or a square
- `rm-fallencols` Fallen columns, their drums in a row, grown over with moss: a temple an earthquake threw down: low cover all along a road or a square
- `rs-templestair` Temple stair with broken pillars, under snow: all that still stands of a big temple: end of an old road; high ground for soldiers, cover behind the pillars
- `rd-templestair` Temple stair with broken pillars, dusty with desert sand: all that still stands of a big temple: end of an old road; high ground for soldiers, cover behind the pillars
- `rm-templestair` Temple stair with broken pillars, grown over with moss: all that still stands of a big temple: end of an old road; high ground for soldiers, cover behind the pillars
- `rs-colossus` Fallen stone giant beside his own feet, under snow: a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank
- `rd-colossus` Fallen stone giant beside his own feet, dusty with desert sand: a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank
- `rm-colossus` Fallen stone giant beside his own feet, grown over with moss: a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank
- `rb-colossus` Fallen stone giant beside his own feet, burnt out: a king who wanted to be remembered: alone in the desert or in an old square; the body is cover for a tank
- `rs-wellhouse` Well house, a roof over an old stone well, under snow: the middle of an old town, a castle yard or a crossroads: water and cover
- `rd-wellhouse` Well house, a roof over an old stone well, dusty with desert sand: the middle of an old town, a castle yard or a crossroads: water and cover
- `rm-wellhouse` Well house, a roof over an old stone well, grown over with moss: the middle of an old town, a castle yard or a crossroads: water and cover
- `rb-wellhouse` Well house, a roof over an old stone well, burnt out: the middle of an old town, a castle yard or a crossroads: water and cover
- `rs-amphitheatre` Part of an old open theatre, stone seats, under snow: at the edge of an old town, open to the road: soldiers climb the rows and look over the top
- `rd-amphitheatre` Part of an old open theatre, stone seats, dusty with desert sand: at the edge of an old town, open to the road: soldiers climb the rows and look over the top
- `rm-amphitheatre` Part of an old open theatre, stone seats, grown over with moss: at the edge of an old town, open to the road: soldiers climb the rows and look over the top
- `rs-crypt` Stone tomb house, its door stands open, under snow: an old graveyard, beside a ruined church or under castle walls: one room, 3 m wide, a coffin at the back
- `rd-crypt` Stone tomb house, its door stands open, dusty with desert sand: an old graveyard, beside a ruined church or under castle walls: one room, 3 m wide, a coffin at the back
- `rm-crypt` Stone tomb house, its door stands open, grown over with moss: an old graveyard, beside a ruined church or under castle walls: one room, 3 m wide, a coffin at the back
- `rs-trebuchet` Big stone thrower, arm drawn down, under snow: where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling
- `rd-trebuchet` Big stone thrower, arm drawn down, dusty with desert sand: where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling
- `rm-trebuchet` Big stone thrower, arm drawn down, grown over with moss: where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling
- `rb-trebuchet` Big stone thrower, arm drawn down, burnt out: where an old army stood before a castle: aimed at a gate or a wall, its next stone in the sling
- `rs-rootstele` Carved stone in the grip of roots, under snow: the jungle took it back: by an old path, a temple or a clearing
- `rd-rootstele` Carved stone in the grip of roots, dusty with desert sand: the jungle took it back: by an old path, a temple or a clearing
- `rm-rootstele` Carved stone in the grip of roots, grown over with moss: the jungle took it back: by an old path, a temple or a clearing
- `rb-rootstele` Carved stone in the grip of roots, burnt out: the jungle took it back: by an old path, a temple or a clearing
- `rs-mantlets` Three siege shields on wheels, under snow: pushed towards a wall by an old army: low cover in a row, 2 m apart
- `rd-mantlets` Three siege shields on wheels, dusty with desert sand: pushed towards a wall by an old army: low cover in a row, 2 m apart
- `rm-mantlets` Three siege shields on wheels, grown over with moss: pushed towards a wall by an old army: low cover in a row, 2 m apart
- `rb-mantlets` Three siege shields on wheels, burnt out: pushed towards a wall by an old army: low cover in a row, 2 m apart
- `rs-cloister` Corner of a ruined cloister, pointed arches, under snow: where monks walked: beside a ruined church, in an old town or a garden; openings 2 m wide
- `rd-cloister` Corner of a ruined cloister, pointed arches, dusty with desert sand: where monks walked: beside a ruined church, in an old town or a garden; openings 2 m wide
- `rm-cloister` Corner of a ruined cloister, pointed arches, grown over with moss: where monks walked: beside a ruined church, in an old town or a garden; openings 2 m wide
- `rs-junglegate` Jungle temple gate, stepped arch, under snow: the way into a lost city: across a path in the jungle, 2.4 m wide, 3 m high
- `rd-junglegate` Jungle temple gate, stepped arch, dusty with desert sand: the way into a lost city: across a path in the jungle, 2.4 m wide, 3 m high
- `rm-junglegate` Jungle temple gate, stepped arch, grown over with moss: the way into a lost city: across a path in the jungle, 2.4 m wide, 3 m high
- `rs-crystalcage` Containment ring with a glowing core, under snow: the heart of a Tiberium laboratory: three rings hold the core in its place
- `rd-crystalcage` Containment ring with a glowing core, dusty with desert sand: the heart of a Tiberium laboratory: three rings hold the core in its place
- `rm-crystalcage` Containment ring with a glowing core, grown over with moss: the heart of a Tiberium laboratory: three rings hold the core in its place
- `rb-crystalcage` Containment ring with a glowing core, burnt out: the heart of a Tiberium laboratory: three rings hold the core in its place
- `rs-decontarch` Decontamination arch with spray heads, under snow: where people walk through and are washed clean: before a laboratory or beside a field
- `rd-decontarch` Decontamination arch with spray heads, dusty with desert sand: where people walk through and are washed clean: before a laboratory or beside a field
- `rm-decontarch` Decontamination arch with spray heads, grown over with moss: where people walk through and are washed clean: before a laboratory or beside a field
- `rb-decontarch` Decontamination arch with spray heads, burnt out: where people walk through and are washed clean: before a laboratory or beside a field
- `rs-tibcolumn` Tiberium refinery column, its glass glowing, under snow: beside a refinery or a large Tiberium field: parts the raw crystal by heat
- `rd-tibcolumn` Tiberium refinery column, its glass glowing, dusty with desert sand: beside a refinery or a large Tiberium field: parts the raw crystal by heat
- `rm-tibcolumn` Tiberium refinery column, its glass glowing, grown over with moss: beside a refinery or a large Tiberium field: parts the raw crystal by heat
- `rb-tibcolumn` Tiberium refinery column, its glass glowing, burnt out: beside a refinery or a large Tiberium field: parts the raw crystal by heat
- `rs-sensorring` Sensor mast in a ring of six, 10 m, under snow: listens to the ground and the air: round a crash site or beside a field
- `rd-sensorring` Sensor mast in a ring of six, 10 m, dusty with desert sand: listens to the ground and the air: round a crash site or beside a field
- `rm-sensorring` Sensor mast in a ring of six, 10 m, grown over with moss: listens to the ground and the air: round a crash site or beside a field
- `rb-sensorring` Sensor mast in a ring of six, 10 m, burnt out: listens to the ground and the air: round a crash site or beside a field
- `rs-glovebox` Glove box with a crystal inside, under snow: a laboratory: work on Tiberium without touching it
- `rd-glovebox` Glove box with a crystal inside, dusty with desert sand: a laboratory: work on Tiberium without touching it
- `rm-glovebox` Glove box with a crystal inside, grown over with moss: a laboratory: work on Tiberium without touching it
- `rb-glovebox` Glove box with a crystal inside, burnt out: a laboratory: work on Tiberium without touching it
- `rs-cryotanks` Row of four cold tanks, one open, under snow: a laboratory under a mountain: samples are kept in the cold
- `rd-cryotanks` Row of four cold tanks, one open, dusty with desert sand: a laboratory under a mountain: samples are kept in the cold
- `rm-cryotanks` Row of four cold tanks, one open, grown over with moss: a laboratory under a mountain: samples are kept in the cold
- `rb-cryotanks` Row of four cold tanks, one open, burnt out: a laboratory under a mountain: samples are kept in the cold
- `rs-laserbench` Laser test bench with mirrors, under snow: a laboratory: a beam goes from mirror to mirror through a crystal
- `rd-laserbench` Laser test bench with mirrors, dusty with desert sand: a laboratory: a beam goes from mirror to mirror through a crystal
- `rm-laserbench` Laser test bench with mirrors, grown over with moss: a laboratory: a beam goes from mirror to mirror through a crystal
- `rb-laserbench` Laser test bench with mirrors, burnt out: a laboratory: a beam goes from mirror to mirror through a crystal
- `rs-cabletrench` Cable trench with its junction box, lids off, under snow: between the buildings of a research base: somebody is laying a new cable
- `rd-cabletrench` Cable trench with its junction box, lids off, dusty with desert sand: between the buildings of a research base: somebody is laying a new cable
- `rm-cabletrench` Cable trench with its junction box, lids off, grown over with moss: between the buildings of a research base: somebody is laying a new cable
- `rs-landpod` Landing capsule on its air bags, under snow: came down on soft bags on open ground: the hatch is open, the crew has left
- `rd-landpod` Landing capsule on its air bags, dusty with desert sand: came down on soft bags on open ground: the hatch is open, the crew has left
- `rm-landpod` Landing capsule on its air bags, grown over with moss: came down on soft bags on open ground: the hatch is open, the crew has left
- `rb-landpod` Landing capsule on its air bags, burnt out: came down on soft bags on open ground: the hatch is open, the crew has left
- `rs-enginebell` Broken rocket engine in its crater, under snow: a crash site: the heavy engine dug itself in
- `rd-enginebell` Broken rocket engine in its crater, dusty with desert sand: a crash site: the heavy engine dug itself in
- `rm-enginebell` Broken rocket engine in its crater, grown over with moss: a crash site: the heavy engine dug itself in
- `rb-enginebell` Broken rocket engine in its crater, burnt out: a crash site: the heavy engine dug itself in
- `rs-heatshield` Piece of a heat shield, on its edge, under snow: a crash site: the burnt tiles still glow at the break
- `rd-heatshield` Piece of a heat shield, on its edge, dusty with desert sand: a crash site: the burnt tiles still glow at the break
- `rm-heatshield` Piece of a heat shield, on its edge, grown over with moss: a crash site: the burnt tiles still glow at the break
- `rb-heatshield` Piece of a heat shield, on its edge, burnt out: a crash site: the burnt tiles still glow at the break
- `rs-telemvan` Telemetry van with its dish up, under snow: follows rockets and falling things: a crash site, a hill or a rocket field
- `rd-telemvan` Telemetry van with its dish up, dusty with desert sand: follows rockets and falling things: a crash site, a hill or a rocket field
- `rm-telemvan` Telemetry van with its dish up, grown over with moss: follows rockets and falling things: a crash site, a hill or a rocket field
- `rb-telemvan` Telemetry van with its dish up, burnt out: follows rockets and falling things: a crash site, a hill or a rocket field
- `rs-samplebelt` Sample line: cases go through a scanner, under snow: the way from the field into the laboratory: every case is looked through
- `rd-samplebelt` Sample line: cases go through a scanner, dusty with desert sand: the way from the field into the laboratory: every case is looked through
- `rm-samplebelt` Sample line: cases go through a scanner, grown over with moss: the way from the field into the laboratory: every case is looked through
- `rb-samplebelt` Sample line: cases go through a scanner, burnt out: the way from the field into the laboratory: every case is looked through
- `rs-pressdoor` Pressure door, standing open, under snow: the way into a laboratory or a bunker: the round door is swung back
- `rd-pressdoor` Pressure door, standing open, dusty with desert sand: the way into a laboratory or a bunker: the round door is swung back
- `rm-pressdoor` Pressure door, standing open, grown over with moss: the way into a laboratory or a bunker: the round door is swung back
- `rb-pressdoor` Pressure door, standing open, burnt out: the way into a laboratory or a bunker: the round door is swung back
- `rs-serveraisle` Aisle between two rows of computers, under snow: a control bunker or a laboratory under a mountain: people walk down the middle
- `rd-serveraisle` Aisle between two rows of computers, dusty with desert sand: a control bunker or a laboratory under a mountain: people walk down the middle
- `rm-serveraisle` Aisle between two rows of computers, grown over with moss: a control bunker or a laboratory under a mountain: people walk down the middle
- `rb-serveraisle` Aisle between two rows of computers, burnt out: a control bunker or a laboratory under a mountain: people walk down the middle
- `rs-corerig` Core drill with trays of glowing samples, under snow: beside a Tiberium field: how deep has the crystal grown?
- `rd-corerig` Core drill with trays of glowing samples, dusty with desert sand: beside a Tiberium field: how deep has the crystal grown?
- `rm-corerig` Core drill with trays of glowing samples, grown over with moss: beside a Tiberium field: how deep has the crystal grown?
- `rb-corerig` Core drill with trays of glowing samples, burnt out: beside a Tiberium field: how deep has the crystal grown?
- `rs-nomadtent` Nomad tent with an awning and carpets, under snow: a family rests here with its animals: beside a desert road, near a well
- `rd-nomadtent` Nomad tent with an awning and carpets, dusty with desert sand: a family rests here with its animals: beside a desert road, near a well
- `rm-nomadtent` Nomad tent with an awning and carpets, grown over with moss: a family rests here with its animals: beside a desert road, near a well
- `rb-nomadtent` Nomad tent with an awning and carpets, burnt out: a family rests here with its animals: beside a desert road, near a well
- `rs-saltworks` Salt pans with cones of salt, under snow: sea or lake water dries in the sun here: flat hot ground beside a road
- `rd-saltworks` Salt pans with cones of salt, dusty with desert sand: sea or lake water dries in the sun here: flat hot ground beside a road
- `rm-saltworks` Salt pans with cones of salt, grown over with moss: sea or lake water dries in the sun here: flat hot ground beside a road
- `rb-saltworks` Salt pans with cones of salt, burnt out: sea or lake water dries in the sun here: flat hot ground beside a road
- `rs-wadigauge` River gauge in a dry river bed, under snow: measures a river that only runs after a storm: where a road crosses a dry bed
- `rd-wadigauge` River gauge in a dry river bed, dusty with desert sand: measures a river that only runs after a storm: where a road crosses a dry bed
- `rm-wadigauge` River gauge in a dry river bed, grown over with moss: measures a river that only runs after a storm: where a road crosses a dry bed
- `rs-shadoof` Well with a long lifting pole, under snow: lifts water by hand onto a small field: a desert village or an oasis
- `rd-shadoof` Well with a long lifting pole, dusty with desert sand: lifts water by hand onto a small field: a desert village or an oasis
- `rm-shadoof` Well with a long lifting pole, grown over with moss: lifts water by hand onto a small field: a desert village or an oasis
- `rb-shadoof` Well with a long lifting pole, burnt out: lifts water by hand onto a small field: a desert village or an oasis
- `rs-windcatch` Mud house with a wind tower, under snow: the tower catches the wind and cools the room: an old desert village
- `rd-windcatch` Mud house with a wind tower, dusty with desert sand: the tower catches the wind and cools the room: an old desert village
- `rm-windcatch` Mud house with a wind tower, grown over with moss: the tower catches the wind and cools the room: an old desert village
- `rb-windcatch` Mud house with a wind tower, burnt out: the tower catches the wind and cools the room: an old desert village
- `rs-fognet` Net that catches water from fog, under snow: dry hills where the only water is the morning fog: on a height beside a road
- `rd-fognet` Net that catches water from fog, dusty with desert sand: dry hills where the only water is the morning fog: on a height beside a road
- `rm-fognet` Net that catches water from fog, grown over with moss: dry hills where the only water is the morning fog: on a height beside a road
- `rb-fognet` Net that catches water from fog, burnt out: dry hills where the only water is the morning fog: on a height beside a road
- `rs-ropebridge` Rope bridge between two frames, under snow: a footpath crosses a brook in the jungle or a green valley
- `rd-ropebridge` Rope bridge between two frames, dusty with desert sand: a footpath crosses a brook in the jungle or a green valley
- `rm-ropebridge` Rope bridge between two frames, grown over with moss: a footpath crosses a brook in the jungle or a green valley
- `rb-ropebridge` Rope bridge between two frames, burnt out: a footpath crosses a brook in the jungle or a green valley
- `rs-rangertower` Ranger tower with a glass cabin, 11 m, under snow: a ranger looks for forest fires: a hill top in a green valley or a wood
- `rd-rangertower` Ranger tower with a glass cabin, 11 m, dusty with desert sand: a ranger looks for forest fires: a hill top in a green valley or a wood
- `rm-rangertower` Ranger tower with a glass cabin, 11 m, grown over with moss: a ranger looks for forest fires: a hill top in a green valley or a wood
- `rb-rangertower` Ranger tower with a glass cabin, 11 m, burnt out: a ranger looks for forest fires: a hill top in a green valley or a wood
- `rs-rubbershed` Shed of a rubber tapper, under snow: white sap drips into cups and dries as sheets: a jungle road
- `rd-rubbershed` Shed of a rubber tapper, dusty with desert sand: white sap drips into cups and dries as sheets: a jungle road
- `rm-rubbershed` Shed of a rubber tapper, grown over with moss: white sap drips into cups and dries as sheets: a jungle road
- `rb-rubbershed` Shed of a rubber tapper, burnt out: white sap drips into cups and dries as sheets: a jungle road
- `rs-beeshed` Bee-keeper's stand with log hives, under snow: at a flowery meadow or the edge of the jungle, honey for sale by the road
- `rd-beeshed` Bee-keeper's stand with log hives, dusty with desert sand: at a flowery meadow or the edge of the jungle, honey for sale by the road
- `rm-beeshed` Bee-keeper's stand with log hives, grown over with moss: at a flowery meadow or the edge of the jungle, honey for sale by the road
- `rb-beeshed` Bee-keeper's stand with log hives, burnt out: at a flowery meadow or the edge of the jungle, honey for sale by the road
- `rs-charcoal` Charcoal burner's mound and hut, under snow: wood smoulders under earth for a week: a clearing beside a forest road
- `rd-charcoal` Charcoal burner's mound and hut, dusty with desert sand: wood smoulders under earth for a week: a clearing beside a forest road
- `rm-charcoal` Charcoal burner's mound and hut, grown over with moss: wood smoulders under earth for a week: a clearing beside a forest road
- `rb-charcoal` Charcoal burner's mound and hut, burnt out: wood smoulders under earth for a week: a clearing beside a forest road
- `rs-avafence` Avalanche fence full of snow, under snow: holds the snow on a steep slope above a road or a tunnel mouth
- `rd-avafence` Avalanche fence full of snow, dusty with desert sand: holds the snow on a steep slope above a road or a tunnel mouth
- `rm-avafence` Avalanche fence full of snow, grown over with moss: holds the snow on a steep slope above a road or a tunnel mouth
- `rb-avafence` Avalanche fence full of snow, burnt out: holds the snow on a steep slope above a road or a tunnel mouth
- `rs-icecore` Ice core drill with a wind screen, under snow: scientists read old weather from the ice: open snow by a camp
- `rd-icecore` Ice core drill with a wind screen, dusty with desert sand: scientists read old weather from the ice: open snow by a camp
- `rm-icecore` Ice core drill with a wind screen, grown over with moss: scientists read old weather from the ice: open snow by a camp
- `rb-icecore` Ice core drill with a wind screen, burnt out: scientists read old weather from the ice: open snow by a camp
- `rs-chairlift` Old chair lift: wheel, pylon and two chairs, under snow: a mountain without skiers since the war: beside a road in the snow
- `rd-chairlift` Old chair lift: wheel, pylon and two chairs, dusty with desert sand: a mountain without skiers since the war: beside a road in the snow
- `rm-chairlift` Old chair lift: wheel, pylon and two chairs, grown over with moss: a mountain without skiers since the war: beside a road in the snow
- `rb-chairlift` Old chair lift: wheel, pylon and two chairs, burnt out: a mountain without skiers since the war: beside a road in the snow
- `rs-snowdoor` Way in under the snow, with a shelter, under snow: a station or a store lies under the snow: only its door is seen
- `rd-snowdoor` Way in under the snow, with a shelter, dusty with desert sand: a station or a store lies under the snow: only its door is seen
- `rm-snowdoor` Way in under the snow, with a shelter, grown over with moss: a station or a store lies under the snow: only its door is seen
- `rb-snowdoor` Way in under the snow, with a shelter, burnt out: a station or a store lies under the snow: only its door is seen
- `rs-weatherbox` Weather station in the snow, under snow: reads wind, snow and cold for the road below: a pass or a hill
- `rd-weatherbox` Weather station in the snow, dusty with desert sand: reads wind, snow and cold for the road below: a pass or a hill
- `rm-weatherbox` Weather station in the snow, grown over with moss: reads wind, snow and cold for the road below: a pass or a hill
- `rb-weatherbox` Weather station in the snow, burnt out: reads wind, snow and cold for the road below: a pass or a hill
- `rs-tramstop` Tram stop, lit shelter and track, under snow: beside a city street, night or day
- `rd-tramstop` Tram stop, lit shelter and track, dusty with desert sand: beside a city street, night or day
- `rm-tramstop` Tram stop, lit shelter and track, grown over with moss: beside a city street, night or day
- `rb-tramstop` Tram stop, lit shelter and track, burnt out: beside a city street, night or day
- `rs-newsstand` News stand, open and lit, under snow: a street corner or a station front at night
- `rd-newsstand` News stand, open and lit, dusty with desert sand: a street corner or a station front at night
- `rm-newsstand` News stand, open and lit, grown over with moss: a street corner or a station front at night
- `rb-newsstand` News stand, open and lit, burnt out: a street corner or a station front at night
- `rs-fillstation` Petrol station canopy with four pumps, under snow: by the road at the edge of a city
- `rd-fillstation` Petrol station canopy with four pumps, dusty with desert sand: by the road at the edge of a city
- `rm-fillstation` Petrol station canopy with four pumps, grown over with moss: by the road at the edge of a city
- `rb-fillstation` Petrol station canopy with four pumps, burnt out: by the road at the edge of a city
- `rs-phonerow` Three phone boxes in a row, lit, under snow: a square, a station or a harbour front
- `rd-phonerow` Three phone boxes in a row, lit, dusty with desert sand: a square, a station or a harbour front
- `rm-phonerow` Three phone boxes in a row, lit, grown over with moss: a square, a station or a harbour front
- `rb-phonerow` Three phone boxes in a row, lit, burnt out: a square, a station or a harbour front
- `rs-lightgantry` Traffic lights on a gantry, under snow: over a wide city street: drive under it
- `rd-lightgantry` Traffic lights on a gantry, dusty with desert sand: over a wide city street: drive under it
- `rm-lightgantry` Traffic lights on a gantry, grown over with moss: over a wide city street: drive under it
- `rb-lightgantry` Traffic lights on a gantry, burnt out: over a wide city street: drive under it
- `rs-flyover` Broken flyover, one end fallen, under snow: a ruined city: cover, and a ramp of concrete
- `rd-flyover` Broken flyover, one end fallen, dusty with desert sand: a ruined city: cover, and a ramp of concrete
- `rm-flyover` Broken flyover, one end fallen, grown over with moss: a ruined city: cover, and a ramp of concrete
- `rs-burnttram` Burnt-out tram on its rails, under snow: a street that was fought over
- `rd-burnttram` Burnt-out tram on its rails, dusty with desert sand: a street that was fought over
- `rm-burnttram` Burnt-out tram on its rails, grown over with moss: a street that was fought over
- `rb-burnttram` Burnt-out tram on its rails, burnt out: a street that was fought over
- `rs-sitehoard` Building-site hoarding with a lit footway, under snow: along a street, before a house that is being built or pulled down
- `rd-sitehoard` Building-site hoarding with a lit footway, dusty with desert sand: along a street, before a house that is being built or pulled down
- `rm-sitehoard` Building-site hoarding with a lit footway, grown over with moss: along a street, before a house that is being built or pulled down
- `rb-sitehoard` Building-site hoarding with a lit footway, burnt out: along a street, before a house that is being built or pulled down
- `rs-switchyard` Switch-yard gantry, 6 m, under snow: a power station, a works or the edge of a city
- `rd-switchyard` Switch-yard gantry, 6 m, dusty with desert sand: a power station, a works or the edge of a city
- `rm-switchyard` Switch-yard gantry, 6 m, grown over with moss: a power station, a works or the edge of a city
- `rs-coolpipes` Cooling pipes with gauges and valves, under snow: beside a power station, a dock or a works hall
- `rd-coolpipes` Cooling pipes with gauges and valves, dusty with desert sand: beside a power station, a dock or a works hall
- `rm-coolpipes` Cooling pipes with gauges and valves, grown over with moss: beside a power station, a dock or a works hall
- `rb-coolpipes` Cooling pipes with gauges and valves, burnt out: beside a power station, a dock or a works hall
- `rs-hopperbelt` Loading hopper on legs with its belt, under snow: a quay, a works or a quarry
- `rd-hopperbelt` Loading hopper on legs with its belt, dusty with desert sand: a quay, a works or a quarry
- `rm-hopperbelt` Loading hopper on legs with its belt, grown over with moss: a quay, a works or a quarry
- `rb-hopperbelt` Loading hopper on legs with its belt, burnt out: a quay, a works or a quarry
- `rs-hookblock` Crane hook block on its stand, under snow: a harbour quay, a shipyard or a crane under repair
- `rd-hookblock` Crane hook block on its stand, dusty with desert sand: a harbour quay, a shipyard or a crane under repair
- `rm-hookblock` Crane hook block on its stand, grown over with moss: a harbour quay, a shipyard or a crane under repair
- `rb-hookblock` Crane hook block on its stand, burnt out: a harbour quay, a shipyard or a crane under repair
- `rs-neonshop` Bar with a neon sign: door open, glass each side, tables and a bar inside, under snow: a street of a ruined city at night
- `rd-neonshop` Bar with a neon sign: door open, glass each side, tables and a bar inside, dusty with desert sand: a street of a ruined city at night
- `rm-neonshop` Bar with a neon sign: door open, glass each side, tables and a bar inside, grown over with moss: a street of a ruined city at night
- `rb-neonshop` Bar with a neon sign: door open, glass each side, tables and a bar inside, burnt out: a street of a ruined city at night
- `rs-busdepot` Bus depot sign, clock and waiting board, under snow: the way into a depot or a bus station
- `rd-busdepot` Bus depot sign, clock and waiting board, dusty with desert sand: the way into a depot or a bus station
- `rm-busdepot` Bus depot sign, clock and waiting board, grown over with moss: the way into a depot or a bus station
- `rb-busdepot` Bus depot sign, clock and waiting board, burnt out: the way into a depot or a bus station
- `rs-mainpit` Burst water main, dug up, with work lights, under snow: a street that is closed for repairs
- `rd-mainpit` Burst water main, dug up, with work lights, dusty with desert sand: a street that is closed for repairs
- `rm-mainpit` Burst water main, dug up, with work lights, grown over with moss: a street that is closed for repairs
- `rb-mainpit` Burst water main, dug up, with work lights, burnt out: a street that is closed for repairs
- `rs-roofplant` Roof-top air plant, fallen in the street, under snow: below a tall building that was hit
- `rd-roofplant` Roof-top air plant, fallen in the street, dusty with desert sand: below a tall building that was hit
- `rm-roofplant` Roof-top air plant, fallen in the street, grown over with moss: below a tall building that was hit
- `rb-roofplant` Roof-top air plant, fallen in the street, burnt out: below a tall building that was hit
- `rs-diner` Diner, booths, counter and grill inside, door open, under snow: a city street or a road stop at night
- `rd-diner` Diner, booths, counter and grill inside, door open, dusty with desert sand: a city street or a road stop at night
- `rm-diner` Diner, booths, counter and grill inside, door open, grown over with moss: a city street or a road stop at night
- `rs-foodshop` Food shop, full shelves, cold cases and a till inside, door open, under snow: a city street that still has something to sell
- `rd-foodshop` Food shop, full shelves, cold cases and a till inside, door open, dusty with desert sand: a city street that still has something to sell
- `rm-foodshop` Food shop, full shelves, cold cases and a till inside, door open, grown over with moss: a city street that still has something to sell
- `rs-laundrette` Laundrette, washers, dryers and a bench inside, door open, under snow: a back street between blocks of flats
- `rd-laundrette` Laundrette, washers, dryers and a bench inside, door open, dusty with desert sand: a back street between blocks of flats
- `rm-laundrette` Laundrette, washers, dryers and a bench inside, door open, grown over with moss: a back street between blocks of flats
- `rb-laundrette` Laundrette, washers, dryers and a bench inside, door open, burnt out: a back street between blocks of flats
- `rs-arcade` Games arcade, lit machines and a pool table inside, door open, under snow: a street that never slept, before the war
- `rd-arcade` Games arcade, lit machines and a pool table inside, door open, dusty with desert sand: a street that never slept, before the war
- `rm-arcade` Games arcade, lit machines and a pool table inside, door open, grown over with moss: a street that never slept, before the war
- `rb-arcade` Games arcade, lit machines and a pool table inside, door open, burnt out: a street that never slept, before the war
- `rs-cinema` Small cinema, the film still running, door open, under snow: a square or a main street that people came to in the evening
- `rd-cinema` Small cinema, the film still running, door open, dusty with desert sand: a square or a main street that people came to in the evening
- `rm-cinema` Small cinema, the film still running, door open, grown over with moss: a square or a main street that people came to in the evening
- `rb-cinema` Small cinema, the film still running, door open, burnt out: a square or a main street that people came to in the evening
- `rs-police` Police station, desk, files and an open cell inside, door open, under snow: a city street with trouble
- `rd-police` Police station, desk, files and an open cell inside, door open, dusty with desert sand: a city street with trouble
- `rm-police` Police station, desk, files and an open cell inside, door open, grown over with moss: a city street with trouble
- `rs-bank` Bank, tellers behind glass and an open vault, door open, under snow: the corner of a main street
- `rd-bank` Bank, tellers behind glass and an open vault, door open, dusty with desert sand: the corner of a main street
- `rm-bank` Bank, tellers behind glass and an open vault, door open, grown over with moss: the corner of a main street
- `rs-clinic` Clinic, desk, waiting chairs and two beds inside, door open, under snow: a city street near the fighting
- `rd-clinic` Clinic, desk, waiting chairs and two beds inside, door open, dusty with desert sand: a city street near the fighting
- `rm-clinic` Clinic, desk, waiting chairs and two beds inside, door open, grown over with moss: a city street near the fighting
- `rs-hotel` Hotel lobby, desk with keys, sofas and a lift, door open, under snow: a square or a street by the station
- `rd-hotel` Hotel lobby, desk with keys, sofas and a lift, door open, dusty with desert sand: a square or a street by the station
- `rm-hotel` Hotel lobby, desk with keys, sofas and a lift, door open, grown over with moss: a square or a street by the station
- `rb-hotel` Hotel lobby, desk with keys, sofas and a lift, door open, burnt out: a square or a street by the station
- `rs-barber` Barber, three chairs before the mirrors, door open, under snow: a side street in a town
- `rd-barber` Barber, three chairs before the mirrors, door open, dusty with desert sand: a side street in a town
- `rm-barber` Barber, three chairs before the mirrors, door open, grown over with moss: a side street in a town
- `rs-gunshop` Gun shop, rifles on the wall and a glass counter, door open, under snow: a street where people stopped trusting the police
- `rd-gunshop` Gun shop, rifles on the wall and a glass counter, door open, dusty with desert sand: a street where people stopped trusting the police
- `rm-gunshop` Gun shop, rifles on the wall and a glass counter, door open, grown over with moss: a street where people stopped trusting the police
- `rb-gunshop` Gun shop, rifles on the wall and a glass counter, door open, burnt out: a street where people stopped trusting the police
- `rs-swimhall` Swimming pool, water to wade in, door open, under snow: a town with a school and a park
- `rd-swimhall` Swimming pool, water to wade in, door open, dusty with desert sand: a town with a school and a park
- `rm-swimhall` Swimming pool, water to wade in, door open, grown over with moss: a town with a school and a park
- `rs-sauna` Sauna, hot stones and wooden steps to sit on, door open, under snow: a cold country, or a street behind the swimming pool
- `rd-sauna` Sauna, hot stones and wooden steps to sit on, door open, dusty with desert sand: a cold country, or a street behind the swimming pool
- `rm-sauna` Sauna, hot stones and wooden steps to sit on, door open, grown over with moss: a cold country, or a street behind the swimming pool
- `rb-sauna` Sauna, hot stones and wooden steps to sit on, door open, burnt out: a cold country, or a street behind the swimming pool
- `rs-gym` Gym, weights, running belts and a punch bag inside, door open, under snow: a city street, or beside a barracks
- `rd-gym` Gym, weights, running belts and a punch bag inside, door open, dusty with desert sand: a city street, or beside a barracks
- `rm-gym` Gym, weights, running belts and a punch bag inside, door open, grown over with moss: a city street, or beside a barracks
- `rb-gym` Gym, weights, running belts and a punch bag inside, door open, burnt out: a city street, or beside a barracks
- `rs-nightclub` Nightclub, lit dance floor, big speakers and a small bar, door open, under snow: a street that never slept
- `rd-nightclub` Nightclub, lit dance floor, big speakers and a small bar, door open, dusty with desert sand: a street that never slept
- `rm-nightclub` Nightclub, lit dance floor, big speakers and a small bar, door open, grown over with moss: a street that never slept
- `rb-nightclub` Nightclub, lit dance floor, big speakers and a small bar, door open, burnt out: a street that never slept
- `rs-rouge` House with the red lights, velvet sofas and heavy curtains inside, door open, under snow: the red-light street of a city at night
- `rd-rouge` House with the red lights, velvet sofas and heavy curtains inside, door open, dusty with desert sand: the red-light street of a city at night
- `rm-rouge` House with the red lights, velvet sofas and heavy curtains inside, door open, grown over with moss: the red-light street of a city at night
- `rb-rouge` House with the red lights, velvet sofas and heavy curtains inside, door open, burnt out: the red-light street of a city at night
- `rs-bookshop` Bookshop, shelves to the ceiling and a reading chair, door open, under snow: an old street by a school
- `rd-bookshop` Bookshop, shelves to the ceiling and a reading chair, door open, dusty with desert sand: an old street by a school
- `rm-bookshop` Bookshop, shelves to the ceiling and a reading chair, door open, grown over with moss: an old street by a school
- `rb-bookshop` Bookshop, shelves to the ceiling and a reading chair, door open, burnt out: an old street by a school
- `rs-bakery` Bakery, brick oven alight and shelves of bread, door open, under snow: a corner of an old town, near the market
- `rd-bakery` Bakery, brick oven alight and shelves of bread, door open, dusty with desert sand: a corner of an old town, near the market
- `rm-bakery` Bakery, brick oven alight and shelves of bread, door open, grown over with moss: a corner of an old town, near the market
- `rb-bakery` Bakery, brick oven alight and shelves of bread, door open, burnt out: a corner of an old town, near the market
- `rs-butcher` Butcher, meat on hooks, block and cold case, door open, under snow: a market street
- `rd-butcher` Butcher, meat on hooks, block and cold case, door open, dusty with desert sand: a market street
- `rm-butcher` Butcher, meat on hooks, block and cold case, door open, grown over with moss: a market street
- `rs-flowers` Flower shop, buckets and hanging baskets, door open, under snow: a street by a park, a church or a hospital
- `rd-flowers` Flower shop, buckets and hanging baskets, door open, dusty with desert sand: a street by a park, a church or a hospital
- `rm-flowers` Flower shop, buckets and hanging baskets, door open, grown over with moss: a street by a park, a church or a hospital
- `rb-flowers` Flower shop, buckets and hanging baskets, door open, burnt out: a street by a park, a church or a hospital
- `rs-post` Post office, counters, sorting shelves and sacks of mail, door open, under snow: a square or a main street
- `rd-post` Post office, counters, sorting shelves and sacks of mail, door open, dusty with desert sand: a square or a main street
- `rm-post` Post office, counters, sorting shelves and sacks of mail, door open, grown over with moss: a square or a main street
- `rs-school` Schoolroom, desks before the blackboard, door open, under snow: a town, near houses and a park
- `rd-school` Schoolroom, desks before the blackboard, door open, dusty with desert sand: a town, near houses and a park
- `rm-school` Schoolroom, desks before the blackboard, door open, grown over with moss: a town, near houses and a park
- `rb-school` Schoolroom, desks before the blackboard, door open, burnt out: a town, near houses and a park
- `rs-citychapel` Chapel, pews, candles and a coloured window, door open, under snow: a quiet corner of a town, or beside graves
- `rd-citychapel` Chapel, pews, candles and a coloured window, door open, dusty with desert sand: a quiet corner of a town, or beside graves
- `rm-citychapel` Chapel, pews, candles and a coloured window, door open, grown over with moss: a quiet corner of a town, or beside graves
- `rs-radio` Radio station, mixing desk, microphones and records, door open, under snow: a city street under a tall mast
- `rd-radio` Radio station, mixing desk, microphones and records, door open, dusty with desert sand: a city street under a tall mast
- `rm-radio` Radio station, mixing desk, microphones and records, door open, grown over with moss: a city street under a tall mast
- `rb-radio` Radio station, mixing desk, microphones and records, door open, burnt out: a city street under a tall mast
- `rs-casino` Casino, card table, wheel and slot machines, door open, under snow: a bright street of a city at night
- `rd-casino` Casino, card table, wheel and slot machines, door open, dusty with desert sand: a bright street of a city at night
- `rm-casino` Casino, card table, wheel and slot machines, door open, grown over with moss: a bright street of a city at night
- `rb-casino` Casino, card table, wheel and slot machines, door open, burnt out: a bright street of a city at night
- `rs-bikegarage` Bike garage, a motorbike on the stand and tools on the wall, door open, under snow: a side street, or a road out of town
- `rd-bikegarage` Bike garage, a motorbike on the stand and tools on the wall, door open, dusty with desert sand: a side street, or a road out of town
- `rm-bikegarage` Bike garage, a motorbike on the stand and tools on the wall, door open, grown over with moss: a side street, or a road out of town
- `rs-records` Record shop, boxes of records and guitars on the wall, door open, under snow: a street with a club and a bar
- `rd-records` Record shop, boxes of records and guitars on the wall, door open, dusty with desert sand: a street with a club and a bar
- `rm-records` Record shop, boxes of records and guitars on the wall, door open, grown over with moss: a street with a club and a bar
- `rb-records` Record shop, boxes of records and guitars on the wall, door open, burnt out: a street with a club and a bar
- `rs-publilibrary` Public library, door open, under snow: a square, or a street by a school
- `rd-publilibrary` Public library, door open, dusty with desert sand: a square, or a street by a school
- `rm-publilibrary` Public library, door open, grown over with moss: a square, or a street by a school
- `rb-publilibrary` Public library, door open, burnt out: a square, or a street by a school
- `rs-townmuseum` Town museum, door open, under snow: a square with a statue or a fountain
- `rd-townmuseum` Town museum, door open, dusty with desert sand: a square with a statue or a fountain
- `rm-townmuseum` Town museum, door open, grown over with moss: a square with a statue or a fountain
- `rs-petshop` Pet shop, door open, under snow: a street with small shops
- `rd-petshop` Pet shop, door open, dusty with desert sand: a street with small shops
- `rm-petshop` Pet shop, door open, grown over with moss: a street with small shops
- `rb-petshop` Pet shop, door open, burnt out: a street with small shops
- `rs-toyshop` Toy shop, door open, under snow: a street with a cinema or a square
- `rd-toyshop` Toy shop, door open, dusty with desert sand: a street with a cinema or a square
- `rm-toyshop` Toy shop, door open, grown over with moss: a street with a cinema or a square
- `rb-toyshop` Toy shop, door open, burnt out: a street with a cinema or a square
- `rs-tailorshop` Tailor shop, door open, under snow: a side street in a town
- `rd-tailorshop` Tailor shop, door open, dusty with desert sand: a side street in a town
- `rm-tailorshop` Tailor shop, door open, grown over with moss: a side street in a town
- `rb-tailorshop` Tailor shop, door open, burnt out: a side street in a town
- `rs-shoeshop` Shoe shop, door open, under snow: a shopping street
- `rd-shoeshop` Shoe shop, door open, dusty with desert sand: a shopping street
- `rm-shoeshop` Shoe shop, door open, grown over with moss: a shopping street
- `rs-townpharmacy` Town pharmacy, door open, under snow: a street by a clinic
- `rd-townpharmacy` Town pharmacy, door open, dusty with desert sand: a street by a clinic
- `rm-townpharmacy` Town pharmacy, door open, grown over with moss: a street by a clinic
- `rs-dentistroom` Dentist room, door open, under snow: a street with offices
- `rd-dentistroom` Dentist room, door open, dusty with desert sand: a street with offices
- `rm-dentistroom` Dentist room, door open, grown over with moss: a street with offices
- `rs-pizzakitchen` Pizza kitchen, door open, under snow: a street with a cinema and a club
- `rd-pizzakitchen` Pizza kitchen, door open, dusty with desert sand: a street with a cinema and a club
- `rm-pizzakitchen` Pizza kitchen, door open, grown over with moss: a street with a cinema and a club
- `rs-cornercafe` Corner cafe, door open, under snow: a corner by a square or a station
- `rd-cornercafe` Corner cafe, door open, dusty with desert sand: a corner by a square or a station
- `rm-cornercafe` Corner cafe, door open, grown over with moss: a corner by a square or a station
- `rb-cornercafe` Corner cafe, door open, burnt out: a corner by a square or a station
- `rs-noodlebar` Noodle bar, door open, under snow: a narrow street of a city at night
- `rd-noodlebar` Noodle bar, door open, dusty with desert sand: a narrow street of a city at night
- `rm-noodlebar` Noodle bar, door open, grown over with moss: a narrow street of a city at night
- `rb-noodlebar` Noodle bar, door open, burnt out: a narrow street of a city at night
- `rs-icecrparlour` Ice cream parlour, door open, under snow: a street by a park or the water
- `rd-icecrparlour` Ice cream parlour, door open, dusty with desert sand: a street by a park or the water
- `rm-icecrparlour` Ice cream parlour, door open, grown over with moss: a street by a park or the water
- `rs-sweetshop` Sweet shop, door open, under snow: a street by a school
- `rd-sweetshop` Sweet shop, door open, dusty with desert sand: a street by a school
- `rm-sweetshop` Sweet shop, door open, grown over with moss: a street by a school
- `rb-sweetshop` Sweet shop, door open, burnt out: a street by a school
- `rs-hardwareshop` Hardware shop, door open, under snow: a street near a building site
- `rd-hardwareshop` Hardware shop, door open, dusty with desert sand: a street near a building site
- `rm-hardwareshop` Hardware shop, door open, grown over with moss: a street near a building site
- `rb-hardwareshop` Hardware shop, door open, burnt out: a street near a building site
- `rs-paintshop` Paint shop, door open, under snow: a side street near a building site
- `rd-paintshop` Paint shop, door open, dusty with desert sand: a side street near a building site
- `rm-paintshop` Paint shop, door open, grown over with moss: a side street near a building site
- `rs-televisishop` Television shop, door open, under snow: a bright shopping street
- `rd-televisishop` Television shop, door open, dusty with desert sand: a bright shopping street
- `rm-televisishop` Television shop, door open, grown over with moss: a bright shopping street
- `rb-televisishop` Television shop, door open, burnt out: a bright shopping street
- `rs-photostudio` Photo studio, door open, under snow: a street with offices and shops
- `rd-photostudio` Photo studio, door open, dusty with desert sand: a street with offices and shops
- `rm-photostudio` Photo studio, door open, grown over with moss: a street with offices and shops
- `rs-artgallery` Art gallery, door open, under snow: a quiet street of old houses
- `rd-artgallery` Art gallery, door open, dusty with desert sand: a quiet street of old houses
- `rm-artgallery` Art gallery, door open, grown over with moss: a quiet street of old houses
- `rs-pianobar` Piano bar, door open, under snow: a street with a theatre or a hotel
- `rd-pianobar` Piano bar, door open, dusty with desert sand: a street with a theatre or a hotel
- `rm-pianobar` Piano bar, door open, grown over with moss: a street with a theatre or a hotel
- `rb-pianobar` Piano bar, door open, burnt out: a street with a theatre or a hotel
- `rs-smalltheatre` Small theatre, door open, under snow: a square people came to in the evening
- `rd-smalltheatre` Small theatre, door open, dusty with desert sand: a square people came to in the evening
- `rm-smalltheatre` Small theatre, door open, grown over with moss: a square people came to in the evening
- `rb-smalltheatre` Small theatre, door open, burnt out: a square people came to in the evening
- `rs-jewellershop` Jeweller shop, door open, under snow: the best street of a city
- `rd-jewellershop` Jeweller shop, door open, dusty with desert sand: the best street of a city
- `rm-jewellershop` Jeweller shop, door open, grown over with moss: the best street of a city
- `rb-jewellershop` Jeweller shop, door open, burnt out: the best street of a city
- `rs-clockshop` Clock shop, door open, under snow: an old street
- `rd-clockshop` Clock shop, door open, dusty with desert sand: an old street
- `rm-clockshop` Clock shop, door open, grown over with moss: an old street
- `rb-clockshop` Clock shop, door open, burnt out: an old street
- `rs-pawnshop` Pawn shop, door open, under snow: a poor street of a city
- `rd-pawnshop` Pawn shop, door open, dusty with desert sand: a poor street of a city
- `rm-pawnshop` Pawn shop, door open, grown over with moss: a poor street of a city
- `rb-pawnshop` Pawn shop, door open, burnt out: a poor street of a city
- `rs-newspaoffice` Newspaper office, door open, under snow: a city street with offices
- `rd-newspaoffice` Newspaper office, door open, dusty with desert sand: a city street with offices
- `rm-newspaoffice` Newspaper office, door open, grown over with moss: a city street with offices
- `rs-printshop` Print shop, door open, under snow: a street of workshops
- `rd-printshop` Print shop, door open, dusty with desert sand: a street of workshops
- `rm-printshop` Print shop, door open, grown over with moss: a street of workshops
- `rs-streetoffice` Street office, door open, under snow: a city street, over the shops
- `rd-streetoffice` Street office, door open, dusty with desert sand: a city street, over the shops
- `rm-streetoffice` Street office, door open, grown over with moss: a city street, over the shops
- `rb-streetoffice` Street office, door open, burnt out: a city street, over the shops
- `rs-travelagency` Travel agency, door open, under snow: a street by the station
- `rd-travelagency` Travel agency, door open, dusty with desert sand: a street by the station
- `rm-travelagency` Travel agency, door open, grown over with moss: a street by the station
- `rb-travelagency` Travel agency, door open, burnt out: a street by the station
- `rs-taxioffice` Taxi office, door open, under snow: a corner by a station or a club
- `rd-taxioffice` Taxi office, door open, dusty with desert sand: a corner by a station or a club
- `rm-taxioffice` Taxi office, door open, grown over with moss: a corner by a station or a club
- `rb-taxioffice` Taxi office, door open, burnt out: a corner by a station or a club
- `rs-tickethall` Ticket hall, door open, under snow: beside a railway or a tram line
- `rd-tickethall` Ticket hall, door open, dusty with desert sand: beside a railway or a tram line
- `rm-tickethall` Ticket hall, door open, grown over with moss: beside a railway or a tram line
- `rb-tickethall` Ticket hall, door open, burnt out: beside a railway or a tram line
- `rs-firestation` Fire station, door open, under snow: a wide street near the middle of a city
- `rd-firestation` Fire station, door open, dusty with desert sand: a wide street near the middle of a city
- `rm-firestation` Fire station, door open, grown over with moss: a wide street near the middle of a city
- `rs-undertakroom` Undertaker room, door open, under snow: a street by a chapel or a graveyard
- `rd-undertakroom` Undertaker room, door open, dusty with desert sand: a street by a chapel or a graveyard
- `rm-undertakroom` Undertaker room, door open, grown over with moss: a street by a chapel or a graveyard
- `rb-undertakroom` Undertaker room, door open, burnt out: a street by a chapel or a graveyard
- `rs-animaldoctor` Animal doctor, door open, under snow: a street by a park, or a farm road
- `rd-animaldoctor` Animal doctor, door open, dusty with desert sand: a street by a park, or a farm road
- `rm-animaldoctor` Animal doctor, door open, grown over with moss: a street by a park, or a farm road
- `rs-daynursery` Day nursery, door open, under snow: a quiet street with houses
- `rd-daynursery` Day nursery, door open, dusty with desert sand: a quiet street with houses
- `rm-daynursery` Day nursery, door open, grown over with moss: a quiet street with houses
- `rb-daynursery` Day nursery, door open, burnt out: a quiet street with houses
- `rs-blockofflats` Block of flats, door open, under snow: a city street
- `rd-blockofflats` Block of flats, door open, dusty with desert sand: a city street
- `rm-blockofflats` Block of flats, door open, grown over with moss: a city street
- `rs-smallbrewery` Small brewery, door open, under snow: a street by a pub or the water
- `rd-smallbrewery` Small brewery, door open, dusty with desert sand: a street by a pub or the water
- `rm-smallbrewery` Small brewery, door open, grown over with moss: a street by a pub or the water
- `rs-fishshop` Fish shop, door open, under snow: a street by a harbour or a market
- `rd-fishshop` Fish shop, door open, dusty with desert sand: a street by a harbour or a market
- `rm-fishshop` Fish shop, door open, grown over with moss: a street by a harbour or a market
- `rb-fishshop` Fish shop, door open, burnt out: a street by a harbour or a market
- `rs-fightischool` Fighting school, door open, under snow: an upper street of a city
- `rd-fightischool` Fighting school, door open, dusty with desert sand: an upper street of a city
- `rm-fightischool` Fighting school, door open, grown over with moss: an upper street of a city
- `rb-fightischool` Fighting school, door open, burnt out: an upper street of a city
- `rs-metaworkshop` Metal workshop, door open, under snow: a street of workshops, or behind a factory
- `rd-metaworkshop` Metal workshop, door open, dusty with desert sand: a street of workshops, or behind a factory
- `rm-metaworkshop` Metal workshop, door open, grown over with moss: a street of workshops, or behind a factory
- `rs-burgerbar` Burger bar, door open, under snow: a corner by a car park or a cinema
- `rd-burgerbar` Burger bar, door open, dusty with desert sand: a corner by a car park or a cinema
- `rm-burgerbar` Burger bar, door open, grown over with moss: a corner by a car park or a cinema
- `rb-burgerbar` Burger bar, door open, burnt out: a corner by a car park or a cinema
- `rs-sushibar` Sushi bar, door open, under snow: a lane with lights at night
- `rd-sushibar` Sushi bar, door open, dusty with desert sand: a lane with lights at night
- `rm-sushibar` Sushi bar, door open, grown over with moss: a lane with lights at night
- `rb-sushibar` Sushi bar, door open, burnt out: a lane with lights at night
- `rs-friedchishop` Fried chicken shop, door open, under snow: a busy street that is open late
- `rd-friedchishop` Fried chicken shop, door open, dusty with desert sand: a busy street that is open late
- `rm-friedchishop` Fried chicken shop, door open, grown over with moss: a busy street that is open late
- `rb-friedchishop` Fried chicken shop, door open, burnt out: a busy street that is open late
- `rs-phoneshop` Phone shop, door open, under snow: a shopping street
- `rd-phoneshop` Phone shop, door open, dusty with desert sand: a shopping street
- `rm-phoneshop` Phone shop, door open, grown over with moss: a shopping street
- `rs-eyedoctor` Eye doctor, door open, under snow: a street with a chemist
- `rd-eyedoctor` Eye doctor, door open, dusty with desert sand: a street with a chemist
- `rm-eyedoctor` Eye doctor, door open, grown over with moss: a street with a chemist
- `rs-tattoostudio` Tattoo studio, door open, under snow: a street of bars
- `rd-tattoostudio` Tattoo studio, door open, dusty with desert sand: a street of bars
- `rm-tattoostudio` Tattoo studio, door open, grown over with moss: a street of bars
- `rb-tattoostudio` Tattoo studio, door open, burnt out: a street of bars
- `rs-computercafe` Computer cafe, door open, under snow: a side street near a school
- `rd-computercafe` Computer cafe, door open, dusty with desert sand: a side street near a school
- `rm-computercafe` Computer cafe, door open, grown over with moss: a side street near a school
- `rs-charityshop` Charity shop, door open, under snow: a quiet shopping street
- `rd-charityshop` Charity shop, door open, dusty with desert sand: a quiet shopping street
- `rm-charityshop` Charity shop, door open, grown over with moss: a quiet shopping street
- `rb-charityshop` Charity shop, door open, burnt out: a quiet shopping street
- `rs-carpetshop` Carpet shop, door open, under snow: a market street
- `rd-carpetshop` Carpet shop, door open, dusty with desert sand: a market street
- `rm-carpetshop` Carpet shop, door open, grown over with moss: a market street
- `rb-carpetshop` Carpet shop, door open, burnt out: a market street
- `rs-furniturshop` Furniture shop, door open, under snow: a wide shopping street
- `rd-furniturshop` Furniture shop, door open, dusty with desert sand: a wide shopping street
- `rm-furniturshop` Furniture shop, door open, grown over with moss: a wide shopping street
- `rs-karaokebar` Karaoke bar, door open, under snow: a street of bars
- `rd-karaokebar` Karaoke bar, door open, dusty with desert sand: a street of bars
- `rm-karaokebar` Karaoke bar, door open, grown over with moss: a street of bars
- `rb-karaokebar` Karaoke bar, door open, burnt out: a street of bars
- `rs-bettingshop` Betting shop, door open, under snow: a street with a pub
- `rd-bettingshop` Betting shop, door open, dusty with desert sand: a street with a pub
- `rm-bettingshop` Betting shop, door open, grown over with moss: a street with a pub
- `rb-bettingshop` Betting shop, door open, burnt out: a street with a pub
- `rs-tearoom` Tea room, door open, under snow: a square or a street by a park
- `rd-tearoom` Tea room, door open, dusty with desert sand: a square or a street by a park
- `rm-tearoom` Tea room, door open, grown over with moss: a square or a street by a park
- `rb-tearoom` Tea room, door open, burnt out: a square or a street by a park
- `rs-sportsshop` Sports shop, door open, under snow: a shopping street or by a gym
- `rd-sportsshop` Sports shop, door open, dusty with desert sand: a shopping street or by a gym
- `rm-sportsshop` Sports shop, door open, grown over with moss: a shopping street or by a gym
- `rs-towncourt` Town court, door open, under snow: a square beside the town hall
- `rd-towncourt` Town court, door open, dusty with desert sand: a square beside the town hall
- `rm-towncourt` Town court, door open, grown over with moss: a square beside the town hall
- `rs-carshowroom` Car showroom, door open, under snow: a wide road by a petrol station
- `rd-carshowroom` Car showroom, door open, dusty with desert sand: a wide road by a petrol station
- `rm-carshowroom` Car showroom, door open, grown over with moss: a wide road by a petrol station
- `rb-carshowroom` Car showroom, door open, burnt out: a wide road by a petrol station
- `rs-townhall` Town hall with a clock tower, doors open, under snow: the middle of a town, on the main square
- `rd-townhall` Town hall with a clock tower, doors open, dusty with desert sand: the middle of a town, on the main square
- `rm-townhall` Town hall with a clock tower, doors open, grown over with moss: the middle of a town, on the main square
- `rs-mosque` Mosque with a golden dome and a minaret, open, under snow: a quiet corner of a town, with a yard before it
- `rd-mosque` Mosque with a golden dome and a minaret, open, dusty with desert sand: a quiet corner of a town, with a yard before it
- `rm-mosque` Mosque with a golden dome and a minaret, open, grown over with moss: a quiet corner of a town, with a yard before it
- `rs-parkgate` Park gate, brick posts and iron rails, open, under snow: the way into a park
- `rd-parkgate` Park gate, brick posts and iron rails, open, dusty with desert sand: the way into a park
- `rm-parkgate` Park gate, brick posts and iron rails, open, grown over with moss: the way into a park
- `rs-parkpond` Park pond with ducks and reeds, under snow: the middle of a park
- `rd-parkpond` Park pond with ducks and reeds, dusty with desert sand: the middle of a park
- `rm-parkpond` Park pond with ducks and reeds, grown over with moss: the middle of a park
- `rb-parkpond` Park pond with ducks and reeds, burnt out: the middle of a park
- `rs-parktree` Broad tree with a round bench, under snow: a park or a square, for shade
- `rd-parktree` Broad tree with a round bench, dusty with desert sand: a park or a square, for shade
- `rm-parktree` Broad tree with a round bench, grown over with moss: a park or a square, for shade
- `rb-parktree` Broad tree with a round bench, burnt out: a park or a square, for shade
- `rs-parkslide` Playground slide and seesaw, under snow: a park, or behind houses
- `rd-parkslide` Playground slide and seesaw, dusty with desert sand: a park, or behind houses
- `rm-parkslide` Playground slide and seesaw, grown over with moss: a park, or behind houses
- `rb-parkslide` Playground slide and seesaw, burnt out: a park, or behind houses
- `rs-tower24` Office block, 24 m, under snow: along a big street
- `rd-tower24` Office block, 24 m, dusty with desert sand: along a big street
- `rm-tower24` Office block, 24 m, grown over with moss: along a big street
- `rb-tower24` Office block, 24 m, burnt out: along a big street
- `rs-tower34` Tall office tower, 34 m, under snow: along a big street
- `rd-tower34` Tall office tower, 34 m, dusty with desert sand: along a big street
- `rm-tower34` Tall office tower, 34 m, grown over with moss: along a big street
- `rb-tower34` Tall office tower, 34 m, burnt out: along a big street
- `rs-hoteltower` Tall hotel, 34 m, its name in lights, under snow: one in a city: every other tower stays without a name
- `rd-hoteltower` Tall hotel, 34 m, its name in lights, dusty with desert sand: one in a city: every other tower stays without a name
- `rm-hoteltower` Tall hotel, 34 m, its name in lights, grown over with moss: one in a city: every other tower stays without a name
- `rb-hoteltower` Tall hotel, 34 m, its name in lights, burnt out: one in a city: every other tower stays without a name
- `rs-tower16` Flats over a shop front, 16 m, under snow: along a street
- `rd-tower16` Flats over a shop front, 16 m, dusty with desert sand: along a street
- `rm-tower16` Flats over a shop front, 16 m, grown over with moss: along a street
- `rb-tower16` Flats over a shop front, 16 m, burnt out: along a street
- `rs-halfbuilt` Half-built block: bare floors, a ramp up, steel bars, under snow: a building site; players walk in and up
- `rd-halfbuilt` Half-built block: bare floors, a ramp up, steel bars, dusty with desert sand: a building site; players walk in and up
- `rm-halfbuilt` Half-built block: bare floors, a ramp up, steel bars, grown over with moss: a building site; players walk in and up
- `rs-avenuelamp` Tall street light with two arms, under snow: the middle or the edge of a wide road
- `rd-avenuelamp` Tall street light with two arms, dusty with desert sand: the middle or the edge of a wide road
- `rm-avenuelamp` Tall street light with two arms, grown over with moss: the middle or the edge of a wide road
- `rb-avenuelamp` Tall street light with two arms, burnt out: the middle or the edge of a wide road
- `rs-streettree` Street tree in its iron grid, under snow: along a pavement or in a park, where many trees stand
- `rd-streettree` Street tree in its iron grid, dusty with desert sand: along a pavement or in a park, where many trees stand
- `rm-streettree` Street tree in its iron grid, grown over with moss: along a pavement or in a park, where many trees stand
- `rb-streettree` Street tree in its iron grid, burnt out: along a pavement or in a park, where many trees stand
- `rs-quayrail` Railing beside water or a drop, 18 m, under snow: along a quay, or beside a road that goes down
- `rd-quayrail` Railing beside water or a drop, 18 m, dusty with desert sand: along a quay, or beside a road that goes down
- `rm-quayrail` Railing beside water or a drop, 18 m, grown over with moss: along a quay, or beside a road that goes down
- `rb-quayrail` Railing beside water or a drop, 18 m, burnt out: along a quay, or beside a road that goes down
- `rs-trashcan` Street litter bin, under snow: on a pavement by a crossing, a bench or a shop
- `rd-trashcan` Street litter bin, dusty with desert sand: on a pavement by a crossing, a bench or a shop
- `rm-trashcan` Street litter bin, grown over with moss: on a pavement by a crossing, a bench or a shop
- `rb-trashcan` Street litter bin, burnt out: on a pavement by a crossing, a bench or a shop
- `rs-alleybins` Bins and rubbish bags in an alley, under snow: behind shops
- `rd-alleybins` Bins and rubbish bags in an alley, dusty with desert sand: behind shops
- `rm-alleybins` Bins and rubbish bags in an alley, grown over with moss: behind shops
- `rb-alleybins` Bins and rubbish bags in an alley, burnt out: behind shops
- `rs-meter` Two parking meters, under snow: beside parked cars
- `rd-meter` Two parking meters, dusty with desert sand: beside parked cars
- `rm-meter` Two parking meters, grown over with moss: beside parked cars
- `rb-meter` Two parking meters, burnt out: beside parked cars
- `rs-tramwires` Tram pole with its wires, under snow: the middle of a street with tram rails
- `rd-tramwires` Tram pole with its wires, dusty with desert sand: the middle of a street with tram rails
- `rm-tramwires` Tram pole with its wires, grown over with moss: the middle of a street with tram rails
- `rb-tramwires` Tram pole with its wires, burnt out: the middle of a street with tram rails
- `rs-tunnelsign` Road tunnel sign over the way in, with lights, under snow: over the start of a road tunnel
- `rd-tunnelsign` Road tunnel sign over the way in, with lights, dusty with desert sand: over the start of a road tunnel
- `rm-tunnelsign` Road tunnel sign over the way in, with lights, grown over with moss: over the start of a road tunnel
- `rb-tunnelsign` Road tunnel sign over the way in, with lights, burnt out: over the start of a road tunnel
- `rs-cityarch` Arch over the street: the name of the town in lights, under snow: where the main street of a town begins
- `rd-cityarch` Arch over the street: the name of the town in lights, dusty with desert sand: where the main street of a town begins
- `rm-cityarch` Arch over the street: the name of the town in lights, grown over with moss: where the main street of a town begins
- `rb-cityarch` Arch over the street: the name of the town in lights, burnt out: where the main street of a town begins
- `rs-missile` Missile on its launcher trailer, under snow: hidden behind a base or at the far end of a road; two crews guard it
- `rd-missile` Missile on its launcher trailer, dusty with desert sand: hidden behind a base or at the far end of a road; two crews guard it
- `rm-missile` Missile on its launcher trailer, grown over with moss: hidden behind a base or at the far end of a road; two crews guard it
- `rb-missile` Missile on its launcher trailer, burnt out: hidden behind a base or at the far end of a road; two crews guard it
- `rs-fieldgun` Field gun with its shield, under snow: on a rise or behind a camp, facing the way the enemy comes
- `rd-fieldgun` Field gun with its shield, dusty with desert sand: on a rise or behind a camp, facing the way the enemy comes
- `rm-fieldgun` Field gun with its shield, grown over with moss: on a rise or behind a camp, facing the way the enemy comes
- `rb-fieldgun` Field gun with its shield, burnt out: on a rise or behind a camp, facing the way the enemy comes
- `rs-searchlt` Searchlight on a tripod, under snow: at a gate, a bridge or a prison: sweeps the way in at night
- `rd-searchlt` Searchlight on a tripod, dusty with desert sand: at a gate, a bridge or a prison: sweeps the way in at night
- `rm-searchlt` Searchlight on a tripod, grown over with moss: at a gate, a bridge or a prison: sweeps the way in at night
- `rb-searchlt` Searchlight on a tripod, burnt out: at a gate, a bridge or a prison: sweeps the way in at night
- `rs-borer` Tunnel boring machine, 9 m, under snow: where a new tunnel is being driven: against a rock wall or in a mine
- `rd-borer` Tunnel boring machine, 9 m, dusty with desert sand: where a new tunnel is being driven: against a rock wall or in a mine
- `rm-borer` Tunnel boring machine, 9 m, grown over with moss: where a new tunnel is being driven: against a rock wall or in a mine
- `rb-borer` Tunnel boring machine, 9 m, burnt out: where a new tunnel is being driven: against a rock wall or in a mine
- `rs-tibpump` Tiberium extractor with a glowing tank, under snow: beside a Tiberium field: draws the crystal out of the ground
- `rd-tibpump` Tiberium extractor with a glowing tank, dusty with desert sand: beside a Tiberium field: draws the crystal out of the ground
- `rm-tibpump` Tiberium extractor with a glowing tank, grown over with moss: beside a Tiberium field: draws the crystal out of the ground
- `rb-tibpump` Tiberium extractor with a glowing tank, burnt out: beside a Tiberium field: draws the crystal out of the ground
- `rs-specimen` Specimen tank in green fluid, under snow: in a laboratory cave or a science post: something grows in it
- `rd-specimen` Specimen tank in green fluid, dusty with desert sand: in a laboratory cave or a science post: something grows in it
- `rm-specimen` Specimen tank in green fluid, grown over with moss: in a laboratory cave or a science post: something grows in it
- `rb-specimen` Specimen tank in green fluid, burnt out: in a laboratory cave or a science post: something grows in it
- `rs-meteor` Meteorite, still glowing, under snow: in a crater or far out on open ground, with burnt earth round it
- `rd-meteor` Meteorite, still glowing, dusty with desert sand: in a crater or far out on open ground, with burnt earth round it
- `rm-meteor` Meteorite, still glowing, grown over with moss: in a crater or far out on open ground, with burnt earth round it
- `rs-obelisk` Carved standing stone, 7 m, under snow: an old desert people set it up: by a road, a pass or a temple
- `rd-obelisk` Carved standing stone, 7 m, dusty with desert sand: an old desert people set it up: by a road, a pass or a temple
- `rm-obelisk` Carved standing stone, 7 m, grown over with moss: an old desert people set it up: by a road, a pass or a temple
- `rs-archruin` Broken stone arch, 8 m wide, under snow: all that is left of an old gate: across a path or on a hill
- `rd-archruin` Broken stone arch, 8 m wide, dusty with desert sand: all that is left of an old gate: across a path or on a hill
- `rm-archruin` Broken stone arch, 8 m wide, grown over with moss: all that is left of an old gate: across a path or on a hill
- `rs-fountain` Stone fountain with running water, under snow: the middle of a town square or a courtyard
- `rd-fountain` Stone fountain with running water, dusty with desert sand: the middle of a town square or a courtyard
- `rm-fountain` Stone fountain with running water, grown over with moss: the middle of a town square or a courtyard
- `rs-lighthouse` Lighthouse, 15 m, under snow: by a lake or a river: seen from the whole map
- `rd-lighthouse` Lighthouse, 15 m, dusty with desert sand: by a lake or a river: seen from the whole map
- `rm-lighthouse` Lighthouse, 15 m, grown over with moss: by a lake or a river: seen from the whole map
- `rb-lighthouse` Lighthouse, 15 m, burnt out: by a lake or a river: seen from the whole map
- `rs-windmill` Old stone windmill with four sails, under snow: on a rise in farm country or behind a village
- `rd-windmill` Old stone windmill with four sails, dusty with desert sand: on a rise in farm country or behind a village
- `rm-windmill` Old stone windmill with four sails, grown over with moss: on a rise in farm country or behind a village
- `rb-windmill` Old stone windmill with four sails, burnt out: on a rise in farm country or behind a village
- `rs-shells` Stack of big shells, under snow: beside a gun or an ammunition store
- `rd-shells` Stack of big shells, dusty with desert sand: beside a gun or an ammunition store
- `rm-shells` Stack of big shells, grown over with moss: beside a gun or an ammunition store
- `rb-shells` Stack of big shells, burnt out: beside a gun or an ammunition store
- `rs-aagun` Twin anti-aircraft gun, under snow: on open ground near an airfield or a depot
- `rd-aagun` Twin anti-aircraft gun, dusty with desert sand: on open ground near an airfield or a depot
- `rm-aagun` Twin anti-aircraft gun, grown over with moss: on open ground near an airfield or a depot
- `rb-aagun` Twin anti-aircraft gun, burnt out: on open ground near an airfield or a depot
- `rs-rockets` Rocket launcher with twelve tubes, under snow: behind the front, on hard ground
- `rd-rockets` Rocket launcher with twelve tubes, dusty with desert sand: behind the front, on hard ground
- `rm-rockets` Rocket launcher with twelve tubes, grown over with moss: behind the front, on hard ground
- `rb-rockets` Rocket launcher with twelve tubes, burnt out: behind the front, on hard ground
- `rs-radar` Radar with a curved net, under snow: a height near an airfield or a base
- `rd-radar` Radar with a curved net, dusty with desert sand: a height near an airfield or a base
- `rm-radar` Radar with a curved net, grown over with moss: a height near an airfield or a base
- `rb-radar` Radar with a curved net, burnt out: a height near an airfield or a base
- `rs-jeep` Open army car, under snow: parked in a base, a camp or by a checkpoint
- `rd-jeep` Open army car, dusty with desert sand: parked in a base, a camp or by a checkpoint
- `rm-jeep` Open army car, grown over with moss: parked in a base, a camp or by a checkpoint
- `rb-jeep` Open army car, burnt out: parked in a base, a camp or by a checkpoint
- `rs-truck` Army lorry with a canvas roof, under snow: on a road, by a depot or in a camp
- `rd-truck` Army lorry with a canvas roof, dusty with desert sand: on a road, by a depot or in a camp
- `rm-truck` Army lorry with a canvas roof, grown over with moss: on a road, by a depot or in a camp
- `rb-truck` Army lorry with a canvas roof, burnt out: on a road, by a depot or in a camp
- `rs-tanker` Fuel lorry, under snow: by a refinery, a fuel island or on the road
- `rd-tanker` Fuel lorry, dusty with desert sand: by a refinery, a fuel island or on the road
- `rm-tanker` Fuel lorry, grown over with moss: by a refinery, a fuel island or on the road
- `rb-tanker` Fuel lorry, burnt out: by a refinery, a fuel island or on the road
- `rs-ambulance` Ambulance, under snow: by a hospital tent or a barracks
- `rd-ambulance` Ambulance, dusty with desert sand: by a hospital tent or a barracks
- `rm-ambulance` Ambulance, grown over with moss: by a hospital tent or a barracks
- `rb-ambulance` Ambulance, burnt out: by a hospital tent or a barracks
- `rs-forklift` Fork lift with a pallet, under snow: in a store, a depot or a big cave
- `rd-forklift` Fork lift with a pallet, dusty with desert sand: in a store, a depot or a big cave
- `rm-forklift` Fork lift with a pallet, grown over with moss: in a store, a depot or a big cave
- `rb-forklift` Fork lift with a pallet, burnt out: in a store, a depot or a big cave
- `rs-bulldozer` Bulldozer, under snow: where ground is being moved: a new road, a base, a quarry
- `rd-bulldozer` Bulldozer, dusty with desert sand: where ground is being moved: a new road, a base, a quarry
- `rm-bulldozer` Bulldozer, grown over with moss: where ground is being moved: a new road, a base, a quarry
- `rb-bulldozer` Bulldozer, burnt out: where ground is being moved: a new road, a base, a quarry
- `rs-turretoff` Tank turret blown off, under snow: beside a burnt tank or a mined road
- `rd-turretoff` Tank turret blown off, dusty with desert sand: beside a burnt tank or a mined road
- `rm-turretoff` Tank turret blown off, grown over with moss: beside a burnt tank or a mined road
- `rb-turretoff` Tank turret blown off, burnt out: beside a burnt tank or a mined road
- `rs-bomb` Big bomb that did not go off, under snow: stuck in the ground of a town, a field or an airfield
- `rd-bomb` Big bomb that did not go off, dusty with desert sand: stuck in the ground of a town, a field or an airfield
- `rm-bomb` Big bomb that did not go off, grown over with moss: stuck in the ground of a town, a field or an airfield
- `rb-bomb` Big bomb that did not go off, burnt out: stuck in the ground of a town, a field or an airfield
- `rs-minefield` Marked minefield, 6 m of wire, under snow: across open ground nobody should cross
- `rd-minefield` Marked minefield, 6 m of wire, dusty with desert sand: across open ground nobody should cross
- `rm-minefield` Marked minefield, 6 m of wire, grown over with moss: across open ground nobody should cross
- `rb-minefield` Marked minefield, 6 m of wire, burnt out: across open ground nobody should cross
- `rs-mgnest` Machine gun behind sandbags, under snow: covers a gate, a bridge or a tunnel mouth
- `rd-mgnest` Machine gun behind sandbags, dusty with desert sand: covers a gate, a bridge or a tunnel mouth
- `rm-mgnest` Machine gun behind sandbags, grown over with moss: covers a gate, a bridge or a tunnel mouth
- `rb-mgnest` Machine gun behind sandbags, burnt out: covers a gate, a bridge or a tunnel mouth
- `rs-hatch` Bunker hatch with a periscope, under snow: over a hidden bunker: only this shows
- `rd-hatch` Bunker hatch with a periscope, dusty with desert sand: over a hidden bunker: only this shows
- `rm-hatch` Bunker hatch with a periscope, grown over with moss: over a hidden bunker: only this shows
- `rs-speakers` Pole with four loudspeakers, under snow: a parade ground, a camp, a prison or a town square
- `rd-speakers` Pole with four loudspeakers, dusty with desert sand: a parade ground, a camp, a prison or a town square
- `rm-speakers` Pole with four loudspeakers, grown over with moss: a parade ground, a camp, a prison or a town square
- `rb-speakers` Pole with four loudspeakers, burnt out: a parade ground, a camp, a prison or a town square
- `rs-siren` Air raid siren, under snow: on open ground in a base or a town
- `rd-siren` Air raid siren, dusty with desert sand: on open ground in a base or a town
- `rm-siren` Air raid siren, grown over with moss: on open ground in a base or a town
- `rb-siren` Air raid siren, burnt out: on open ground in a base or a town
- `rs-camonet` Camouflage net on poles, 6 x 5 m, under snow: hides a vehicle or stores; drive in underneath
- `rd-camonet` Camouflage net on poles, 6 x 5 m, dusty with desert sand: hides a vehicle or stores; drive in underneath
- `rm-camonet` Camouflage net on poles, 6 x 5 m, grown over with moss: hides a vehicle or stores; drive in underneath
- `rb-camonet` Camouflage net on poles, 6 x 5 m, burnt out: hides a vehicle or stores; drive in underneath
- `rs-targets` Three shooting targets, under snow: a training ground behind the barracks
- `rd-targets` Three shooting targets, dusty with desert sand: a training ground behind the barracks
- `rm-targets` Three shooting targets, grown over with moss: a training ground behind the barracks
- `rb-targets` Three shooting targets, burnt out: a training ground behind the barracks
- `rs-climbwall` Climbing wall with ropes, under snow: a training ground
- `rd-climbwall` Climbing wall with ropes, dusty with desert sand: a training ground
- `rm-climbwall` Climbing wall with ropes, grown over with moss: a training ground
- `rb-climbwall` Climbing wall with ropes, burnt out: a training ground
- `rs-stretcher` Stretchers beside a medicine chest, under snow: near a hospital tent or a wrecked convoy
- `rd-stretcher` Stretchers beside a medicine chest, dusty with desert sand: near a hospital tent or a wrecked convoy
- `rm-stretcher` Stretchers beside a medicine chest, grown over with moss: near a hospital tent or a wrecked convoy
- `rb-stretcher` Stretchers beside a medicine chest, burnt out: near a hospital tent or a wrecked convoy
- `rs-airdrop` Stores under a fallen parachute, under snow: came down from the air: open ground
- `rd-airdrop` Stores under a fallen parachute, dusty with desert sand: came down from the air: open ground
- `rm-airdrop` Stores under a fallen parachute, grown over with moss: came down from the air: open ground
- `rb-airdrop` Stores under a fallen parachute, burnt out: came down from the air: open ground
- `rs-heliwreck` Helicopter that came down, under snow: out on open ground, still smoking
- `rd-heliwreck` Helicopter that came down, dusty with desert sand: out on open ground, still smoking
- `rm-heliwreck` Helicopter that came down, grown over with moss: out on open ground, still smoking
- `rb-heliwreck` Helicopter that came down, burnt out: out on open ground, still smoking
- `rs-jetwreck` Tail of a crashed aeroplane, under snow: where it ploughed into the ground
- `rd-jetwreck` Tail of a crashed aeroplane, dusty with desert sand: where it ploughed into the ground
- `rm-jetwreck` Tail of a crashed aeroplane, grown over with moss: where it ploughed into the ground
- `rb-jetwreck` Tail of a crashed aeroplane, burnt out: where it ploughed into the ground
- `rs-pontoon` Bridge boat on a trailer, under snow: by a river, waiting to be used
- `rd-pontoon` Bridge boat on a trailer, dusty with desert sand: by a river, waiting to be used
- `rm-pontoon` Bridge boat on a trailer, grown over with moss: by a river, waiting to be used
- `rb-pontoon` Bridge boat on a trailer, burnt out: by a river, waiting to be used
- `rs-refcol` Refinery column with ladder and pipes, under snow: in a refinery or by an oil depot
- `rd-refcol` Refinery column with ladder and pipes, dusty with desert sand: in a refinery or by an oil depot
- `rm-refcol` Refinery column with ladder and pipes, grown over with moss: in a refinery or by an oil depot
- `rb-refcol` Refinery column with ladder and pipes, burnt out: in a refinery or by an oil depot
- `rs-spheretank` Ball-shaped gas tank, under snow: in a refinery, a gas works or a depot
- `rd-spheretank` Ball-shaped gas tank, dusty with desert sand: in a refinery, a gas works or a depot
- `rm-spheretank` Ball-shaped gas tank, grown over with moss: in a refinery, a gas works or a depot
- `rb-spheretank` Ball-shaped gas tank, burnt out: in a refinery, a gas works or a depot
- `rs-cooltower` Small cooling tower, under snow: by a power plant or a refinery
- `rd-cooltower` Small cooling tower, dusty with desert sand: by a power plant or a refinery
- `rm-cooltower` Small cooling tower, grown over with moss: by a power plant or a refinery
- `rs-chimstack` Tall brick factory chimney, under snow: a factory, a brickworks or an old power house
- `rd-chimstack` Tall brick factory chimney, dusty with desert sand: a factory, a brickworks or an old power house
- `rm-chimstack` Tall brick factory chimney, grown over with moss: a factory, a brickworks or an old power house
- `rs-furnace` Small furnace with a glowing mouth, under snow: a workshop, a smelter or a mine yard
- `rd-furnace` Small furnace with a glowing mouth, dusty with desert sand: a workshop, a smelter or a mine yard
- `rm-furnace` Small furnace with a glowing mouth, grown over with moss: a workshop, a smelter or a mine yard
- `rs-coalbunk` Coal hopper on legs with a chute, under snow: a mine yard, a railway or a power plant
- `rd-coalbunk` Coal hopper on legs with a chute, dusty with desert sand: a mine yard, a railway or a power plant
- `rm-coalbunk` Coal hopper on legs with a chute, grown over with moss: a mine yard, a railway or a power plant
- `rb-coalbunk` Coal hopper on legs with a chute, burnt out: a mine yard, a railway or a power plant
- `rs-crusher` Rock crusher with a conveyor, under snow: a quarry or a mine yard
- `rd-crusher` Rock crusher with a conveyor, dusty with desert sand: a quarry or a mine yard
- `rm-crusher` Rock crusher with a conveyor, grown over with moss: a quarry or a mine yard
- `rb-crusher` Rock crusher with a conveyor, burnt out: a quarry or a mine yard
- `rs-digger` Excavator, under snow: where ground is being moved: a quarry, a trench, a new road
- `rd-digger` Excavator, dusty with desert sand: where ground is being moved: a quarry, a trench, a new road
- `rm-digger` Excavator, grown over with moss: where ground is being moved: a quarry, a trench, a new road
- `rb-digger` Excavator, burnt out: where ground is being moved: a quarry, a trench, a new road
- `rs-dumptruck` Quarry dump truck, under snow: a quarry, a mine yard or a haul road
- `rd-dumptruck` Quarry dump truck, dusty with desert sand: a quarry, a mine yard or a haul road
- `rm-dumptruck` Quarry dump truck, grown over with moss: a quarry, a mine yard or a haul road
- `rb-dumptruck` Quarry dump truck, burnt out: a quarry, a mine yard or a haul road
- `rs-mixer` Concrete mixer, under snow: a building site or a base being built
- `rd-mixer` Concrete mixer, dusty with desert sand: a building site or a base being built
- `rm-mixer` Concrete mixer, grown over with moss: a building site or a base being built
- `rb-mixer` Concrete mixer, burnt out: a building site or a base being built
- `rs-boiler` Steam boiler with gauges, under snow: a factory, a boiler house or a mine
- `rd-boiler` Steam boiler with gauges, dusty with desert sand: a factory, a boiler house or a mine
- `rm-boiler` Steam boiler with gauges, grown over with moss: a factory, a boiler house or a mine
- `rb-boiler` Steam boiler with gauges, burnt out: a factory, a boiler house or a mine
- `rs-bigvalve` Big pipe valve with a wheel, under snow: on a pipeline, by a refinery or a dam
- `rd-bigvalve` Big pipe valve with a wheel, dusty with desert sand: on a pipeline, by a refinery or a dam
- `rm-bigvalve` Big pipe valve with a wheel, grown over with moss: on a pipeline, by a refinery or a dam
- `rb-bigvalve` Big pipe valve with a wheel, burnt out: on a pipeline, by a refinery or a dam
- `rs-gasflare` Flare stack, under snow: a refinery or an oil field, well away from the rest
- `rd-gasflare` Flare stack, dusty with desert sand: a refinery or an oil field, well away from the rest
- `rm-gasflare` Flare stack, grown over with moss: a refinery or an oil field, well away from the rest
- `rb-gasflare` Flare stack, burnt out: a refinery or an oil field, well away from the rest
- `rs-pylon` Steel power pylon, under snow: carries power lines across open ground
- `rd-pylon` Steel power pylon, dusty with desert sand: carries power lines across open ground
- `rm-pylon` Steel power pylon, grown over with moss: carries power lines across open ground
- `rb-pylon` Steel power pylon, burnt out: carries power lines across open ground
- `rs-transform` Transformer with insulators, under snow: a substation or beside a power plant
- `rd-transform` Transformer with insulators, dusty with desert sand: a substation or beside a power plant
- `rm-transform` Transformer with insulators, grown over with moss: a substation or beside a power plant
- `rb-transform` Transformer with insulators, burnt out: a substation or beside a power plant
- `rs-batteries` Racks of batteries, under snow: a power room, a bunker or a radio post
- `rd-batteries` Racks of batteries, dusty with desert sand: a power room, a bunker or a radio post
- `rm-batteries` Racks of batteries, grown over with moss: a power room, a bunker or a radio post
- `rb-batteries` Racks of batteries, burnt out: a power room, a bunker or a radio post
- `rs-reactvat` Glowing vat with a walkway, under snow: a laboratory or a refinery that works with Tiberium
- `rd-reactvat` Glowing vat with a walkway, dusty with desert sand: a laboratory or a refinery that works with Tiberium
- `rm-reactvat` Glowing vat with a walkway, grown over with moss: a laboratory or a refinery that works with Tiberium
- `rb-reactvat` Glowing vat with a walkway, burnt out: a laboratory or a refinery that works with Tiberium
- `rs-minecage` Pit cage under its winding wheel, under snow: over the shaft of a mine
- `rd-minecage` Pit cage under its winding wheel, dusty with desert sand: over the shaft of a mine
- `rm-minecage` Pit cage under its winding wheel, grown over with moss: over the shaft of a mine
- `rb-minecage` Pit cage under its winding wheel, burnt out: over the shaft of a mine
- `rs-locomotive` Small works locomotive, under snow: on its rails: a mine, a goods yard or a tunnel mouth
- `rd-locomotive` Small works locomotive, dusty with desert sand: on its rails: a mine, a goods yard or a tunnel mouth
- `rm-locomotive` Small works locomotive, grown over with moss: on its rails: a mine, a goods yard or a tunnel mouth
- `rb-locomotive` Small works locomotive, burnt out: on its rails: a mine, a goods yard or a tunnel mouth
- `rs-bufferstop` Buffer stop at the end of the rails, under snow: where a railway ends: a goods yard, a station or a mine
- `rd-bufferstop` Buffer stop at the end of the rails, dusty with desert sand: where a railway ends: a goods yard, a station or a mine
- `rm-bufferstop` Buffer stop at the end of the rails, grown over with moss: where a railway ends: a goods yard, a station or a mine
- `rb-bufferstop` Buffer stop at the end of the rails, burnt out: where a railway ends: a goods yard, a station or a mine
- `rs-railsignal` Railway signal with an arm, under snow: beside a railway, before a station or a tunnel
- `rd-railsignal` Railway signal with an arm, dusty with desert sand: beside a railway, before a station or a tunnel
- `rm-railsignal` Railway signal with an arm, grown over with moss: beside a railway, before a station or a tunnel
- `rb-railsignal` Railway signal with an arm, burnt out: beside a railway, before a station or a tunnel
- `rs-watercrane` Railway water crane, under snow: beside the rails of a station, a mine or a goods yard
- `rd-watercrane` Railway water crane, dusty with desert sand: beside the rails of a station, a mine or a goods yard
- `rm-watercrane` Railway water crane, grown over with moss: beside the rails of a station, a mine or a goods yard
- `rb-watercrane` Railway water crane, burnt out: beside the rails of a station, a mine or a goods yard
- `rs-crossgate` Level crossing gate, under snow: where a road crosses a railway
- `rd-crossgate` Level crossing gate, dusty with desert sand: where a road crosses a railway
- `rm-crossgate` Level crossing gate, grown over with moss: where a road crosses a railway
- `rb-crossgate` Level crossing gate, burnt out: where a road crosses a railway
- `rs-gantrycr` Low gantry crane, under snow: over a goods yard, a stone yard or a depot; drive through underneath
- `rd-gantrycr` Low gantry crane, dusty with desert sand: over a goods yard, a stone yard or a depot; drive through underneath
- `rm-gantrycr` Low gantry crane, grown over with moss: over a goods yard, a stone yard or a depot; drive through underneath
- `rb-gantrycr` Low gantry crane, burnt out: over a goods yard, a stone yard or a depot; drive through underneath
- `rs-cablereel` Big cable reels, under snow: a building site, a depot or a new power line
- `rd-cablereel` Big cable reels, dusty with desert sand: a building site, a depot or a new power line
- `rm-cablereel` Big cable reels, grown over with moss: a building site, a depot or a new power line
- `rb-cablereel` Big cable reels, burnt out: a building site, a depot or a new power line
- `rs-clocktower` Stone clock tower, under snow: the middle of a town square
- `rd-clocktower` Stone clock tower, dusty with desert sand: the middle of a town square
- `rm-clocktower` Stone clock tower, grown over with moss: the middle of a town square
- `rs-chapel` Small stone chapel, under snow: on a quiet hill or at the edge of a village
- `rd-chapel` Small stone chapel, dusty with desert sand: on a quiet hill or at the edge of a village
- `rm-chapel` Small stone chapel, grown over with moss: on a quiet hill or at the edge of a village
- `rs-oldcannon` Old cannon on a stone plinth, under snow: a town square, a harbour or a fort
- `rd-oldcannon` Old cannon on a stone plinth, dusty with desert sand: a town square, a harbour or a fort
- `rm-oldcannon` Old cannon on a stone plinth, grown over with moss: a town square, a harbour or a fort
- `rs-bandstand` Round bandstand with a roof, under snow: a park, a village green or a square by the water
- `rd-bandstand` Round bandstand with a roof, dusty with desert sand: a park, a village green or a square by the water
- `rm-bandstand` Round bandstand with a roof, grown over with moss: a park, a village green or a square by the water
- `rb-bandstand` Round bandstand with a roof, burnt out: a park, a village green or a square by the water
- `rs-kiosk` Street kiosk, under snow: a street corner, a square or a station front
- `rd-kiosk` Street kiosk, dusty with desert sand: a street corner, a square or a station front
- `rm-kiosk` Street kiosk, grown over with moss: a street corner, a square or a station front
- `rb-kiosk` Street kiosk, burnt out: a street corner, a square or a station front
- `rs-bus` Parked bus, under snow: a bus stop, a square or left beside the road
- `rd-bus` Parked bus, dusty with desert sand: a bus stop, a square or left beside the road
- `rm-bus` Parked bus, grown over with moss: a bus stop, a square or left beside the road
- `rb-bus` Parked bus, burnt out: a bus stop, a square or left beside the road
- `rs-car` Parked car, under snow: beside a street, a house or a filling station
- `rd-car` Parked car, dusty with desert sand: beside a street, a house or a filling station
- `rm-car` Parked car, grown over with moss: beside a street, a house or a filling station
- `rb-car` Parked car, burnt out: beside a street, a house or a filling station
- `rs-van` Delivery van, under snow: by a shop, a store or a workshop
- `rd-van` Delivery van, dusty with desert sand: by a shop, a store or a workshop
- `rm-van` Delivery van, grown over with moss: by a shop, a store or a workshop
- `rb-van` Delivery van, burnt out: by a shop, a store or a workshop
- `rs-postbox` Pillar post box, under snow: a street corner or a village green
- `rd-postbox` Pillar post box, dusty with desert sand: a street corner or a village green
- `rm-postbox` Pillar post box, grown over with moss: a street corner or a village green
- `rb-postbox` Pillar post box, burnt out: a street corner or a village green
- `rs-petrolpump` Two petrol pumps on an island, under snow: a filling station or a garage by the road
- `rd-petrolpump` Two petrol pumps on an island, dusty with desert sand: a filling station or a garage by the road
- `rm-petrolpump` Two petrol pumps on an island, grown over with moss: a filling station or a garage by the road
- `rb-petrolpump` Two petrol pumps on an island, burnt out: a filling station or a garage by the road
- `rs-barn` Big barn, drive through, under snow: a farm: open at both ends, 5.4 m wide
- `rd-barn` Big barn, drive through, dusty with desert sand: a farm: open at both ends, 5.4 m wide
- `rm-barn` Big barn, drive through, grown over with moss: a farm: open at both ends, 5.4 m wide
- `rb-barn` Big barn, drive through, burnt out: a farm: open at both ends, 5.4 m wide
- `rs-tractor` Farm tractor, under snow: a farmyard or a field
- `rd-tractor` Farm tractor, dusty with desert sand: a farmyard or a field
- `rm-tractor` Farm tractor, grown over with moss: a farmyard or a field
- `rb-tractor` Farm tractor, burnt out: a farmyard or a field
- `rs-plough` Three-share plough, under snow: a field edge or a farmyard
- `rd-plough` Three-share plough, dusty with desert sand: a field edge or a farmyard
- `rm-plough` Three-share plough, grown over with moss: a field edge or a farmyard
- `rb-plough` Three-share plough, burnt out: a field edge or a farmyard
- `rs-haystack` Round haystack, under snow: a mown field
- `rd-haystack` Round haystack, dusty with desert sand: a mown field
- `rm-haystack` Round haystack, grown over with moss: a mown field
- `rb-haystack` Round haystack, burnt out: a mown field
- `rs-dovecote` Round dovecote, under snow: the yard of an old farm or a big house
- `rd-dovecote` Round dovecote, dusty with desert sand: the yard of an old farm or a big house
- `rm-dovecote` Round dovecote, grown over with moss: the yard of an old farm or a big house
- `rs-waterwheel` Mill wheel in its frame, under snow: beside a stream, a dam or a waterfall
- `rd-waterwheel` Mill wheel in its frame, dusty with desert sand: beside a stream, a dam or a waterfall
- `rm-waterwheel` Mill wheel in its frame, grown over with moss: beside a stream, a dam or a waterfall
- `rb-waterwheel` Mill wheel in its frame, burnt out: beside a stream, a dam or a waterfall
- `rs-jetty` Wooden jetty, 8 m, under snow: at the edge of a lake; walk up from the shore end
- `rd-jetty` Wooden jetty, 8 m, dusty with desert sand: at the edge of a lake; walk up from the shore end
- `rm-jetty` Wooden jetty, 8 m, grown over with moss: at the edge of a lake; walk up from the shore end
- `rb-jetty` Wooden jetty, 8 m, burnt out: at the edge of a lake; walk up from the shore end
- `rs-sailboat` Sailing boat on a cradle, under snow: pulled out of the water for the winter
- `rd-sailboat` Sailing boat on a cradle, dusty with desert sand: pulled out of the water for the winter
- `rm-sailboat` Sailing boat on a cradle, grown over with moss: pulled out of the water for the winter
- `rb-sailboat` Sailing boat on a cradle, burnt out: pulled out of the water for the winter
- `rs-fishrack` Fish drying rack with a net, under snow: by a boat yard or on the shore
- `rd-fishrack` Fish drying rack with a net, dusty with desert sand: by a boat yard or on the shore
- `rm-fishrack` Fish drying rack with a net, grown over with moss: by a boat yard or on the shore
- `rb-fishrack` Fish drying rack with a net, burnt out: by a boat yard or on the shore
- `rs-gardenbridge` Small arched garden bridge, under snow: over a stream or a dip in a park; walk over it
- `rd-gardenbridge` Small arched garden bridge, dusty with desert sand: over a stream or a dip in a park; walk over it
- `rm-gardenbridge` Small arched garden bridge, grown over with moss: over a stream or a dip in a park; walk over it
- `rb-gardenbridge` Small arched garden bridge, burnt out: over a stream or a dip in a park; walk over it
- `rs-fallentree` Fallen tree with its roots, under snow: a wood after a storm, or across an old track
- `rd-fallentree` Fallen tree with its roots, dusty with desert sand: a wood after a storm, or across an old track
- `rm-fallentree` Fallen tree with its roots, grown over with moss: a wood after a storm, or across an old track
- `rb-fallentree` Fallen tree with its roots, burnt out: a wood after a storm, or across an old track
- `rs-stump` Tree stump with an axe, under snow: a wood, a saw yard or behind a house
- `rd-stump` Tree stump with an axe, dusty with desert sand: a wood, a saw yard or behind a house
- `rm-stump` Tree stump with an axe, grown over with moss: a wood, a saw yard or behind a house
- `rb-stump` Tree stump with an axe, burnt out: a wood, a saw yard or behind a house
- `rs-mushrooms` Giant mushrooms, under snow: a damp wood, or grown big beside Tiberium
- `rd-mushrooms` Giant mushrooms, dusty with desert sand: a damp wood, or grown big beside Tiberium
- `rm-mushrooms` Giant mushrooms, grown over with moss: a damp wood, or grown big beside Tiberium
- `rb-mushrooms` Giant mushrooms, burnt out: a damp wood, or grown big beside Tiberium
- `rs-stonecircle` Ring of standing stones, 9 m, under snow: an old holy place: on a rise or alone in open country
- `rd-stonecircle` Ring of standing stones, 9 m, dusty with desert sand: an old holy place: on a rise or alone in open country
- `rm-stonecircle` Ring of standing stones, 9 m, grown over with moss: an old holy place: on a rise or alone in open country
- `rs-steppyramid` Stepped pyramid with a small temple, under snow: the holy hill of an old people: can be climbed
- `rd-steppyramid` Stepped pyramid with a small temple, dusty with desert sand: the holy hill of an old people: can be climbed
- `rm-steppyramid` Stepped pyramid with a small temple, grown over with moss: the holy hill of an old people: can be climbed
- `rs-columns` Row of old columns, some broken, under snow: what is left of a temple: by an old road or on a rise
- `rd-columns` Row of old columns, some broken, dusty with desert sand: what is left of a temple: by an old road or on a rise
- `rm-columns` Row of old columns, some broken, grown over with moss: what is left of a temple: by an old road or on a rise
- `rs-totem` Carved totem pole, under snow: set up by the people who lived here: a clearing or an old village
- `rd-totem` Carved totem pole, dusty with desert sand: set up by the people who lived here: a clearing or an old village
- `rm-totem` Carved totem pole, grown over with moss: set up by the people who lived here: a clearing or an old village
- `rb-totem` Carved totem pole, burnt out: set up by the people who lived here: a clearing or an old village
- `rs-sarcophagus` Stone coffin with its lid pushed aside, under snow: in a tomb, or dug up beside one
- `rd-sarcophagus` Stone coffin with its lid pushed aside, dusty with desert sand: in a tomb, or dug up beside one
- `rm-sarcophagus` Stone coffin with its lid pushed aside, grown over with moss: in a tomb, or dug up beside one
- `rs-brazier` Bronze fire bowl on a stand, under snow: at both sides of an old gate or temple stair
- `rd-brazier` Bronze fire bowl on a stand, dusty with desert sand: at both sides of an old gate or temple stair
- `rm-brazier` Bronze fire bowl on a stand, grown over with moss: at both sides of an old gate or temple stair
- `rb-brazier` Bronze fire bowl on a stand, burnt out: at both sides of an old gate or temple stair
- `rs-altar` Stone altar with bowls, under snow: before a temple, in a ruin or in a ring of stones
- `rd-altar` Stone altar with bowls, dusty with desert sand: before a temple, in a ruin or in a ring of stones
- `rm-altar` Stone altar with bowls, grown over with moss: before a temple, in a ruin or in a ring of stones
- `rs-giantribs` Ribs of a huge old beast, under snow: bleached by the sun: far out in the desert; walk through between them
- `rd-giantribs` Ribs of a huge old beast, dusty with desert sand: bleached by the sun: far out in the desert; walk through between them
- `rm-giantribs` Ribs of a huge old beast, grown over with moss: bleached by the sun: far out in the desert; walk through between them
- `rb-giantribs` Ribs of a huge old beast, burnt out: bleached by the sun: far out in the desert; walk through between them
- `rs-catapult` Wooden catapult, under snow: an old siege line: aimed at a gate, or left standing in a field
- `rd-catapult` Wooden catapult, dusty with desert sand: an old siege line: aimed at a gate, or left standing in a field
- `rm-catapult` Wooden catapult, grown over with moss: an old siege line: aimed at a gate, or left standing in a field
- `rb-catapult` Wooden catapult, burnt out: an old siege line: aimed at a gate, or left standing in a field
- `rs-ballista` Giant crossbow on a frame, under snow: on a wall, a ramp or before an old gate
- `rd-ballista` Giant crossbow on a frame, dusty with desert sand: on a wall, a ramp or before an old gate
- `rm-ballista` Giant crossbow on a frame, grown over with moss: on a wall, a ramp or before an old gate
- `rb-ballista` Giant crossbow on a frame, burnt out: on a wall, a ramp or before an old gate
- `rs-smithy` Forge with bellows and an anvil, under snow: a village smith works here, or an old workshop
- `rd-smithy` Forge with bellows and an anvil, dusty with desert sand: a village smith works here, or an old workshop
- `rm-smithy` Forge with bellows and an anvil, grown over with moss: a village smith works here, or an old workshop
- `rb-smithy` Forge with bellows and an anvil, burnt out: a village smith works here, or an old workshop
- `rs-cauldron` Iron cauldron over a fire place, under snow: a camp or an old kitchen: something cooks in it
- `rd-cauldron` Iron cauldron over a fire place, dusty with desert sand: a camp or an old kitchen: something cooks in it
- `rm-cauldron` Iron cauldron over a fire place, grown over with moss: a camp or an old kitchen: something cooks in it
- `rb-cauldron` Iron cauldron over a fire place, burnt out: a camp or an old kitchen: something cooks in it
- `rs-shipwreck` Wooden ship, its stern torn off, under snow: where the water has gone: a dry lake or a shore
- `rd-shipwreck` Wooden ship, its stern torn off, dusty with desert sand: where the water has gone: a dry lake or a shore
- `rm-shipwreck` Wooden ship, its stern torn off, grown over with moss: where the water has gone: a dry lake or a shore
- `rb-shipwreck` Wooden ship, its stern torn off, burnt out: where the water has gone: a dry lake or a shore
- `rs-telescope` Observatory with its dome open, under snow: on high ground, far from lamps
- `rd-telescope` Observatory with its dome open, dusty with desert sand: on high ground, far from lamps
- `rm-telescope` Observatory with its dome open, grown over with moss: on high ground, far from lamps
- `rb-telescope` Observatory with its dome open, burnt out: on high ground, far from lamps
- `rs-satellite` Satellite that fell from the sky, under snow: far out on open ground, its solar wings bent
- `rd-satellite` Satellite that fell from the sky, dusty with desert sand: far out on open ground, its solar wings bent
- `rm-satellite` Satellite that fell from the sky, grown over with moss: far out on open ground, its solar wings bent
- `rb-satellite` Satellite that fell from the sky, burnt out: far out on open ground, its solar wings bent
- `rs-escapepod` Escape pod with its hatch open, under snow: came down in a hurry: the crew is gone
- `rd-escapepod` Escape pod with its hatch open, dusty with desert sand: came down in a hurry: the crew is gone
- `rm-escapepod` Escape pod with its hatch open, grown over with moss: came down in a hurry: the crew is gone
- `rb-escapepod` Escape pod with its hatch open, burnt out: came down in a hurry: the crew is gone
- `rs-rover` Six-wheeled space rover, under snow: at a science post, or lost on open ground
- `rd-rover` Six-wheeled space rover, dusty with desert sand: at a science post, or lost on open ground
- `rm-rover` Six-wheeled space rover, grown over with moss: at a science post, or lost on open ground
- `rb-rover` Six-wheeled space rover, burnt out: at a science post, or lost on open ground
- `rs-lander` Moon lander on four legs, under snow: on open ground, where nobody expected visitors
- `rd-lander` Moon lander on four legs, dusty with desert sand: on open ground, where nobody expected visitors
- `rm-lander` Moon lander on four legs, grown over with moss: on open ground, where nobody expected visitors
- `rb-lander` Moon lander on four legs, burnt out: on open ground, where nobody expected visitors
- `rs-probe` Strange probe, not made by people, under snow: stuck in the ground far out; it still hums
- `rd-probe` Strange probe, not made by people, dusty with desert sand: stuck in the ground far out; it still hums
- `rm-probe` Strange probe, not made by people, grown over with moss: stuck in the ground far out; it still hums
- `rb-probe` Strange probe, not made by people, burnt out: stuck in the ground far out; it still hums
- `rs-teslacoil` Tesla coil, 6 m, under snow: a power laboratory or beside a power plant
- `rd-teslacoil` Tesla coil, 6 m, dusty with desert sand: a power laboratory or beside a power plant
- `rm-teslacoil` Tesla coil, 6 m, grown over with moss: a power laboratory or beside a power plant
- `rb-teslacoil` Tesla coil, 6 m, burnt out: a power laboratory or beside a power plant
- `rs-labbeam` Beam machine on a laboratory bench, under snow: in a secret laboratory: cuts crystal with light
- `rd-labbeam` Beam machine on a laboratory bench, dusty with desert sand: in a secret laboratory: cuts crystal with light
- `rm-labbeam` Beam machine on a laboratory bench, grown over with moss: in a secret laboratory: cuts crystal with light
- `rb-labbeam` Beam machine on a laboratory bench, burnt out: in a secret laboratory: cuts crystal with light
- `rs-servers` Row of five computer racks, under snow: a control room, a bunker or a laboratory
- `rd-servers` Row of five computer racks, dusty with desert sand: a control room, a bunker or a laboratory
- `rm-servers` Row of five computer racks, grown over with moss: a control room, a bunker or a laboratory
- `rb-servers` Row of five computer racks, burnt out: a control room, a bunker or a laboratory
- `rs-holotable` Round planning table with a glowing map, under snow: a command post: the staff stands round it
- `rd-holotable` Round planning table with a glowing map, dusty with desert sand: a command post: the staff stands round it
- `rm-holotable` Round planning table with a glowing map, grown over with moss: a command post: the staff stands round it
- `rb-holotable` Round planning table with a glowing map, burnt out: a command post: the staff stands round it
- `rs-cryopod` Sleeping capsule with a glowing window, under snow: in a secret laboratory: somebody is still inside
- `rd-cryopod` Sleeping capsule with a glowing window, dusty with desert sand: in a secret laboratory: somebody is still inside
- `rm-cryopod` Sleeping capsule with a glowing window, grown over with moss: in a secret laboratory: somebody is still inside
- `rb-cryopod` Sleeping capsule with a glowing window, burnt out: in a secret laboratory: somebody is still inside
- `rs-tibcluster` Giant Tiberium crystals, 5 m high, under snow: the heart of a Tiberium field or a cave full of it
- `rd-tibcluster` Giant Tiberium crystals, 5 m high, dusty with desert sand: the heart of a Tiberium field or a cave full of it
- `rm-tibcluster` Giant Tiberium crystals, 5 m high, grown over with moss: the heart of a Tiberium field or a cave full of it
- `rb-tibcluster` Giant Tiberium crystals, 5 m high, burnt out: the heart of a Tiberium field or a cave full of it
- `rs-platform` Station platform with a shelter, under snow: beside a railway, near a tunnel or a mine
- `rd-platform` Station platform with a shelter, dusty with desert sand: beside a railway, near a tunnel or a mine
- `rm-platform` Station platform with a shelter, grown over with moss: beside a railway, near a tunnel or a mine
- `rb-platform` Station platform with a shelter, burnt out: beside a railway, near a tunnel or a mine
- `rs-wagontable` Turntable for wagons, under snow: where two railway lines meet in a small yard
- `rd-wagontable` Turntable for wagons, dusty with desert sand: where two railway lines meet in a small yard
- `rm-wagontable` Turntable for wagons, grown over with moss: where two railway lines meet in a small yard
- `rs-pipewagon` Flat wagon loaded with pipes, under snow: on its rails: a goods yard or a tunnel mouth
- `rd-pipewagon` Flat wagon loaded with pipes, dusty with desert sand: on its rails: a goods yard or a tunnel mouth
- `rm-pipewagon` Flat wagon loaded with pipes, grown over with moss: on its rails: a goods yard or a tunnel mouth
- `rb-pipewagon` Flat wagon loaded with pipes, burnt out: on its rails: a goods yard or a tunnel mouth
- `rs-tankwagon` Railway tank wagon, under snow: on its rails: by a refinery, a goods yard or a tunnel mouth
- `rd-tankwagon` Railway tank wagon, dusty with desert sand: on its rails: by a refinery, a goods yard or a tunnel mouth
- `rm-tankwagon` Railway tank wagon, grown over with moss: on its rails: by a refinery, a goods yard or a tunnel mouth
- `rb-tankwagon` Railway tank wagon, burnt out: on its rails: by a refinery, a goods yard or a tunnel mouth
- `rs-pipebridge` Pipe bridge with a bend, under snow: a refinery or a pump station: pipes cross over a path
- `rd-pipebridge` Pipe bridge with a bend, dusty with desert sand: a refinery or a pump station: pipes cross over a path
- `rm-pipebridge` Pipe bridge with a bend, grown over with moss: a refinery or a pump station: pipes cross over a path
- `rb-pipebridge` Pipe bridge with a bend, burnt out: a refinery or a pump station: pipes cross over a path
- `rs-derrick` Wooden oil derrick, under snow: an oil field, on open ground
- `rd-derrick` Wooden oil derrick, dusty with desert sand: an oil field, on open ground
- `rm-derrick` Wooden oil derrick, grown over with moss: an oil field, on open ground
- `rb-derrick` Wooden oil derrick, burnt out: an oil field, on open ground
- `rs-kiln` Bottle-shaped brick kiln, under snow: an old brickworks or pottery at the edge of a town
- `rd-kiln` Bottle-shaped brick kiln, dusty with desert sand: an old brickworks or pottery at the edge of a town
- `rm-kiln` Bottle-shaped brick kiln, grown over with moss: an old brickworks or pottery at the edge of a town
- `rs-cemsilo` Two cement silos, under snow: a building site or a concrete works
- `rd-cemsilo` Two cement silos, dusty with desert sand: a building site or a concrete works
- `rm-cemsilo` Two cement silos, grown over with moss: a building site or a concrete works
- `rs-pilerig` Pile-driving rig, under snow: where a bridge, a quay or a big building is begun
- `rd-pilerig` Pile-driving rig, dusty with desert sand: where a bridge, a quay or a big building is begun
- `rm-pilerig` Pile-driving rig, grown over with moss: where a bridge, a quay or a big building is begun
- `rb-pilerig` Pile-driving rig, burnt out: where a bridge, a quay or a big building is begun
- `rs-settletank` Round settling tank for water, under snow: a waterworks beside a dam, a lake or a river
- `rd-settletank` Round settling tank for water, dusty with desert sand: a waterworks beside a dam, a lake or a river
- `rm-settletank` Round settling tank for water, grown over with moss: a waterworks beside a dam, a lake or a river
- `rb-settletank` Round settling tank for water, burnt out: a waterworks beside a dam, a lake or a river
- `rs-rotarykiln` Long turning kiln, under snow: a cement or lime works
- `rd-rotarykiln` Long turning kiln, dusty with desert sand: a cement or lime works
- `rm-rotarykiln` Long turning kiln, grown over with moss: a cement or lime works
- `rb-rotarykiln` Long turning kiln, burnt out: a cement or lime works
- `rs-weighbr` Weighbridge with its cabin, under snow: beside the road into a mine, a quarry or a goods yard
- `rd-weighbr` Weighbridge with its cabin, dusty with desert sand: beside the road into a mine, a quarry or a goods yard
- `rm-weighbr` Weighbridge with its cabin, grown over with moss: beside the road into a mine, a quarry or a goods yard
- `rb-weighbr` Weighbridge with its cabin, burnt out: beside the road into a mine, a quarry or a goods yard
- `rs-tipwagon` Tipping ore wagon, just emptied, under snow: on narrow rails at a mine or a quarry
- `rd-tipwagon` Tipping ore wagon, just emptied, dusty with desert sand: on narrow rails at a mine or a quarry
- `rm-tipwagon` Tipping ore wagon, just emptied, grown over with moss: on narrow rails at a mine or a quarry
- `rb-tipwagon` Tipping ore wagon, just emptied, burnt out: on narrow rails at a mine or a quarry
- `rs-loadgauge` Loading gauge over the rails, under snow: at the way out of a goods yard: shows if a load fits the tunnel
- `rd-loadgauge` Loading gauge over the rails, dusty with desert sand: at the way out of a goods yard: shows if a load fits the tunnel
- `rm-loadgauge` Loading gauge over the rails, grown over with moss: at the way out of a goods yard: shows if a load fits the tunnel
- `rs-forgehammer` Steam hammer with hot iron on the anvil, under snow: a forge, a works hall or a big cave
- `rd-forgehammer` Steam hammer with hot iron on the anvil, dusty with desert sand: a forge, a works hall or a big cave
- `rm-forgehammer` Steam hammer with hot iron on the anvil, grown over with moss: a forge, a works hall or a big cave
- `rb-forgehammer` Steam hammer with hot iron on the anvil, burnt out: a forge, a works hall or a big cave
- `rs-lathe` Metal lathe, under snow: a workshop, a works hall or a cave workshop
- `rd-lathe` Metal lathe, dusty with desert sand: a workshop, a works hall or a cave workshop
- `rm-lathe` Metal lathe, grown over with moss: a workshop, a works hall or a cave workshop
- `rb-lathe` Metal lathe, burnt out: a workshop, a works hall or a cave workshop
- `rs-boxline` Roller line with crates, under snow: a store, a packing hall or a depot
- `rd-boxline` Roller line with crates, dusty with desert sand: a store, a packing hall or a depot
- `rm-boxline` Roller line with crates, grown over with moss: a store, a packing hall or a depot
- `rb-boxline` Roller line with crates, burnt out: a store, a packing hall or a depot
- `rs-press` Big metal press, under snow: a works hall, a factory yard or a big cave
- `rd-press` Big metal press, dusty with desert sand: a works hall, a factory yard or a big cave
- `rm-press` Big metal press, grown over with moss: a works hall, a factory yard or a big cave
- `rb-press` Big metal press, burnt out: a works hall, a factory yard or a big cave
- `rs-ctrldesk` Control desk in three parts, under snow: a control room, a bunker or a works hall
- `rd-ctrldesk` Control desk in three parts, dusty with desert sand: a control room, a bunker or a works hall
- `rm-ctrldesk` Control desk in three parts, grown over with moss: a control room, a bunker or a works hall
- `rb-ctrldesk` Control desk in three parts, burnt out: a control room, a bunker or a works hall
- `rs-compressor` Air compressor on wheels, under snow: by road works, at a mine or in a tunnel
- `rd-compressor` Air compressor on wheels, dusty with desert sand: by road works, at a mine or in a tunnel
- `rm-compressor` Air compressor on wheels, grown over with moss: by road works, at a mine or in a tunnel
- `rb-compressor` Air compressor on wheels, burnt out: by road works, at a mine or in a tunnel
- `rs-roller` Road roller, under snow: where a road is being laid
- `rd-roller` Road roller, dusty with desert sand: where a road is being laid
- `rm-roller` Road roller, grown over with moss: where a road is being laid
- `rb-roller` Road roller, burnt out: where a road is being laid
- `rs-scissorlift` Scissor lift, raised, under snow: a store, a tunnel or under a lamp that needs mending
- `rd-scissorlift` Scissor lift, raised, dusty with desert sand: a store, a tunnel or under a lamp that needs mending
- `rm-scissorlift` Scissor lift, raised, grown over with moss: a store, a tunnel or under a lamp that needs mending
- `rb-scissorlift` Scissor lift, raised, burnt out: a store, a tunnel or under a lamp that needs mending
- `rs-cherrypick` Lifting platform on a long arm, under snow: below lamps, power lines and high walls that need work
- `rd-cherrypick` Lifting platform on a long arm, dusty with desert sand: below lamps, power lines and high walls that need work
- `rm-cherrypick` Lifting platform on a long arm, grown over with moss: below lamps, power lines and high walls that need work
- `rb-cherrypick` Lifting platform on a long arm, burnt out: below lamps, power lines and high walls that need work
- `rs-tunnelrings` Concrete rings that line a tunnel, under snow: outside a tunnel that is being dug
- `rd-tunnelrings` Concrete rings that line a tunnel, dusty with desert sand: outside a tunnel that is being dug
- `rm-tunnelrings` Concrete rings that line a tunnel, grown over with moss: outside a tunnel that is being dug
- `rs-drilljumbo` Drilling machine for tunnels, under snow: outside a tunnel mouth or a mine
- `rd-drilljumbo` Drilling machine for tunnels, dusty with desert sand: outside a tunnel mouth or a mine
- `rm-drilljumbo` Drilling machine for tunnels, grown over with moss: outside a tunnel mouth or a mine
- `rb-drilljumbo` Drilling machine for tunnels, burnt out: outside a tunnel mouth or a mine
- `rs-battloco` Battery locomotive for a mine, under snow: on its rails in a mine, a tunnel or at its mouth
- `rd-battloco` Battery locomotive for a mine, dusty with desert sand: on its rails in a mine, a tunnel or at its mouth
- `rm-battloco` Battery locomotive for a mine, grown over with moss: on its rails in a mine, a tunnel or at its mouth
- `rb-battloco` Battery locomotive for a mine, burnt out: on its rails in a mine, a tunnel or at its mouth
- `rs-sluice` Wooden sluice for washing ore, under snow: beside water near a mine
- `rd-sluice` Wooden sluice for washing ore, dusty with desert sand: beside water near a mine
- `rm-sluice` Wooden sluice for washing ore, grown over with moss: beside water near a mine
- `rb-sluice` Wooden sluice for washing ore, burnt out: beside water near a mine
- `rs-watchcabin` Glass control cabin on legs, under snow: over a yard, a crossing or a gate: somebody watches from here
- `rd-watchcabin` Glass control cabin on legs, dusty with desert sand: over a yard, a crossing or a gate: somebody watches from here
- `rm-watchcabin` Glass control cabin on legs, grown over with moss: over a yard, a crossing or a gate: somebody watches from here
- `rb-watchcabin` Glass control cabin on legs, burnt out: over a yard, a crossing or a gate: somebody watches from here
- `rs-railtrolley` Hand-pumped rail trolley, under snow: on its rails at a mine, a station or a tunnel mouth
- `rd-railtrolley` Hand-pumped rail trolley, dusty with desert sand: on its rails at a mine, a station or a tunnel mouth
- `rm-railtrolley` Hand-pumped rail trolley, grown over with moss: on its rails at a mine, a station or a tunnel mouth
- `rb-railtrolley` Hand-pumped rail trolley, burnt out: on its rails at a mine, a station or a tunnel mouth
- `rs-pillardrill` Pillar drill, under snow: a workshop, a works hall or a cave workshop
- `rd-pillardrill` Pillar drill, dusty with desert sand: a workshop, a works hall or a cave workshop
- `rm-pillardrill` Pillar drill, grown over with moss: a workshop, a works hall or a cave workshop
- `rb-pillardrill` Pillar drill, burnt out: a workshop, a works hall or a cave workshop
- `rs-workbench` Workbench with a vice and tools, under snow: a workshop, a garage or a mine
- `rd-workbench` Workbench with a vice and tools, dusty with desert sand: a workshop, a garage or a mine
- `rm-workbench` Workbench with a vice and tools, grown over with moss: a workshop, a garage or a mine
- `rb-workbench` Workbench with a vice and tools, burnt out: a workshop, a garage or a mine
- `rs-weldset` Welding bottles on a trolley, under snow: where steel is mended: a workshop, a wreck or a pipeline
- `rd-weldset` Welding bottles on a trolley, dusty with desert sand: where steel is mended: a workshop, a wreck or a pipeline
- `rm-weldset` Welding bottles on a trolley, grown over with moss: where steel is mended: a workshop, a wreck or a pipeline
- `rb-weldset` Welding bottles on a trolley, burnt out: where steel is mended: a workshop, a wreck or a pipeline
- `rs-firepoint` Fire point with buckets and bottles, under snow: beside fuel, stores and workshops
- `rd-firepoint` Fire point with buckets and bottles, dusty with desert sand: beside fuel, stores and workshops
- `rm-firepoint` Fire point with buckets and bottles, grown over with moss: beside fuel, stores and workshops
- `rb-firepoint` Fire point with buckets and bottles, burnt out: beside fuel, stores and workshops
- `rs-eyeshower` Safety shower with an eye bath, under snow: where acids or Tiberium are handled
- `rd-eyeshower` Safety shower with an eye bath, dusty with desert sand: where acids or Tiberium are handled
- `rm-eyeshower` Safety shower with an eye bath, grown over with moss: where acids or Tiberium are handled
- `rb-eyeshower` Safety shower with an eye bath, burnt out: where acids or Tiberium are handled
- `rs-hosereel` Hose reel on two wheels, under snow: by a fire point, a tank or a pump house
- `rd-hosereel` Hose reel on two wheels, dusty with desert sand: by a fire point, a tank or a pump house
- `rm-hosereel` Hose reel on two wheels, grown over with moss: by a fire point, a tank or a pump house
- `rb-hosereel` Hose reel on two wheels, burnt out: by a fire point, a tank or a pump house
- `rs-switchbrd` Switchboard with dials and levers, under snow: a power room, a bunker or a cave
- `rd-switchbrd` Switchboard with dials and levers, dusty with desert sand: a power room, a bunker or a cave
- `rm-switchbrd` Switchboard with dials and levers, grown over with moss: a power room, a bunker or a cave
- `rb-switchbrd` Switchboard with dials and levers, burnt out: a power room, a bunker or a cave
- `rs-cowl` Three air cowls, under snow: above a bunker, a tunnel or a cave: only the air pipes show
- `rd-cowl` Three air cowls, dusty with desert sand: above a bunker, a tunnel or a cave: only the air pipes show
- `rm-cowl` Three air cowls, grown over with moss: above a bunker, a tunnel or a cave: only the air pipes show
- `rb-cowl` Three air cowls, burnt out: above a bunker, a tunnel or a cave: only the air pipes show
- `rs-pumpset` Electric pump on its frame, under snow: a pump house, a tunnel that takes water, a refinery
- `rd-pumpset` Electric pump on its frame, dusty with desert sand: a pump house, a tunnel that takes water, a refinery
- `rm-pumpset` Electric pump on its frame, grown over with moss: a pump house, a tunnel that takes water, a refinery
- `rb-pumpset` Electric pump on its frame, burnt out: a pump house, a tunnel that takes water, a refinery
- `rs-brickstack` Stacks of new bricks, under snow: a building site, a kiln or a brickworks
- `rd-brickstack` Stacks of new bricks, dusty with desert sand: a building site, a kiln or a brickworks
- `rm-brickstack` Stacks of new bricks, grown over with moss: a building site, a kiln or a brickworks
- `rb-brickstack` Stacks of new bricks, burnt out: a building site, a kiln or a brickworks
- `rs-tarpload` Load under a tarpaulin, under snow: beside a road, in a camp, a depot or a tunnel
- `rd-tarpload` Load under a tarpaulin, dusty with desert sand: beside a road, in a camp, a depot or a tunnel
- `rm-tarpload` Load under a tarpaulin, grown over with moss: beside a road, in a camp, a depot or a tunnel
- `rb-tarpload` Load under a tarpaulin, burnt out: beside a road, in a camp, a depot or a tunnel
- `rs-cottage` Thatched cottage, under snow: a village street or alone by a field
- `rd-cottage` Thatched cottage, dusty with desert sand: a village street or alone by a field
- `rm-cottage` Thatched cottage, grown over with moss: a village street or alone by a field
- `rs-shop` Corner shop with an awning, under snow: a town street
- `rd-shop` Corner shop with an awning, dusty with desert sand: a town street
- `rm-shop` Corner shop with an awning, grown over with moss: a town street
- `rs-garage` Garage with two roller doors, under snow: a filling station, a depot or the edge of a town
- `rd-garage` Garage with two roller doors, dusty with desert sand: a filling station, a depot or the edge of a town
- `rm-garage` Garage with two roller doors, grown over with moss: a filling station, a depot or the edge of a town
- `rb-garage` Garage with two roller doors, burnt out: a filling station, a depot or the edge of a town
- `rs-lakecabin` Cabin on stilts, under snow: wet ground, a lake shore or a slope; stairs go up
- `rd-lakecabin` Cabin on stilts, dusty with desert sand: wet ground, a lake shore or a slope; stairs go up
- `rm-lakecabin` Cabin on stilts, grown over with moss: wet ground, a lake shore or a slope; stairs go up
- `rb-lakecabin` Cabin on stilts, burnt out: wet ground, a lake shore or a slope; stairs go up
- `rs-logcabin` Log cabin, under snow: a clearing in a wood or a mountain pass
- `rd-logcabin` Log cabin, dusty with desert sand: a clearing in a wood or a mountain pass
- `rm-logcabin` Log cabin, grown over with moss: a clearing in a wood or a mountain pass
- `rb-logcabin` Log cabin, burnt out: a clearing in a wood or a mountain pass
- `rs-roundtower` Round stone watch tower, under snow: a hill, a coast or the old wall of a town
- `rd-roundtower` Round stone watch tower, dusty with desert sand: a hill, a coast or the old wall of a town
- `rm-roundtower` Round stone watch tower, grown over with moss: a hill, a coast or the old wall of a town
- `rs-markethall` Open market hall, under snow: the market square of an old town; walk in from all sides
- `rd-markethall` Open market hall, dusty with desert sand: the market square of an old town; walk in from all sides
- `rm-markethall` Open market hall, grown over with moss: the market square of an old town; walk in from all sides
- `rb-markethall` Open market hall, burnt out: the market square of an old town; walk in from all sides
- `rs-coverbridge` Covered wooden bridge, 9 m, under snow: over a stream or a dip; walk through, 2.8 m wide
- `rd-coverbridge` Covered wooden bridge, 9 m, dusty with desert sand: over a stream or a dip; walk through, 2.8 m wide
- `rm-coverbridge` Covered wooden bridge, 9 m, grown over with moss: over a stream or a dip; walk through, 2.8 m wide
- `rb-coverbridge` Covered wooden bridge, 9 m, burnt out: over a stream or a dip; walk through, 2.8 m wide
- `rs-gatearch` Village gate with two towers, under snow: where the road enters an old town; 4.4 m wide
- `rd-gatearch` Village gate with two towers, dusty with desert sand: where the road enters an old town; 4.4 m wide
- `rm-gatearch` Village gate with two towers, grown over with moss: where the road enters an old town; 4.4 m wide
- `rs-trawler` Small fishing boat, hauled out, under snow: a harbour or a lake shore, on blocks
- `rd-trawler` Small fishing boat, hauled out, dusty with desert sand: a harbour or a lake shore, on blocks
- `rm-trawler` Small fishing boat, hauled out, grown over with moss: a harbour or a lake shore, on blocks
- `rb-trawler` Small fishing boat, hauled out, burnt out: a harbour or a lake shore, on blocks
- `rs-combine` Combine harvester, under snow: a corn field or beside a barn
- `rd-combine` Combine harvester, dusty with desert sand: a corn field or beside a barn
- `rm-combine` Combine harvester, grown over with moss: a corn field or beside a barn
- `rb-combine` Combine harvester, burnt out: a corn field or beside a barn
- `rs-tram` Old tram on a piece of track, under snow: a street of a big old town
- `rd-tram` Old tram on a piece of track, dusty with desert sand: a street of a big old town
- `rm-tram` Old tram on a piece of track, grown over with moss: a street of a big old town
- `rb-tram` Old tram on a piece of track, burnt out: a street of a big old town
- `rs-stable` Stable with three boxes, under snow: a farmyard or an old barracks
- `rd-stable` Stable with three boxes, dusty with desert sand: a farmyard or an old barracks
- `rm-stable` Stable with three boxes, grown over with moss: a farmyard or an old barracks
- `rb-stable` Stable with three boxes, burnt out: a farmyard or an old barracks
- `rs-treehouse` Tree house in a big oak, under snow: a wood or a garden; a ladder leads up
- `rd-treehouse` Tree house in a big oak, dusty with desert sand: a wood or a garden; a ladder leads up
- `rm-treehouse` Tree house in a big oak, grown over with moss: a wood or a garden; a ladder leads up
- `rb-treehouse` Tree house in a big oak, burnt out: a wood or a garden; a ladder leads up
- `rs-foodcart` Food cart with a striped roof, under snow: a market, a square or a street corner
- `rd-foodcart` Food cart with a striped roof, dusty with desert sand: a market, a square or a street corner
- `rm-foodcart` Food cart with a striped roof, grown over with moss: a market, a square or a street corner
- `rb-foodcart` Food cart with a striped roof, burnt out: a market, a square or a street corner
- `rs-cafe` Cafe tables under umbrellas, under snow: a square, a harbour front or a street
- `rd-cafe` Cafe tables under umbrellas, dusty with desert sand: a square, a harbour front or a street
- `rm-cafe` Cafe tables under umbrellas, grown over with moss: a square, a harbour front or a street
- `rb-cafe` Cafe tables under umbrellas, burnt out: a square, a harbour front or a street
- `rs-pergola` Garden pergola with climbers, under snow: a park or the garden of a big house; walk under it
- `rd-pergola` Garden pergola with climbers, dusty with desert sand: a park or the garden of a big house; walk under it
- `rm-pergola` Garden pergola with climbers, grown over with moss: a park or the garden of a big house; walk under it
- `rb-pergola` Garden pergola with climbers, burnt out: a park or the garden of a big house; walk under it
- `rs-hedgegate` Garden hedge with a white gate, under snow: in front of a house or round a garden
- `rd-hedgegate` Garden hedge with a white gate, dusty with desert sand: in front of a house or round a garden
- `rm-hedgegate` Garden hedge with a white gate, grown over with moss: in front of a house or round a garden
- `rb-hedgegate` Garden hedge with a white gate, burnt out: in front of a house or round a garden
- `rs-vines` Two rows of grape vines, under snow: a sunny slope by a village
- `rd-vines` Two rows of grape vines, dusty with desert sand: a sunny slope by a village
- `rm-vines` Two rows of grape vines, grown over with moss: a sunny slope by a village
- `rb-vines` Two rows of grape vines, burnt out: a sunny slope by a village
- `rs-haywagon` Loaded hay wagon, under snow: a field road or a farmyard at harvest time
- `rd-haywagon` Loaded hay wagon, dusty with desert sand: a field road or a farmyard at harvest time
- `rm-haywagon` Loaded hay wagon, grown over with moss: a field road or a farmyard at harvest time
- `rb-haywagon` Loaded hay wagon, burnt out: a field road or a farmyard at harvest time
- `rs-sheeppen` Sheep pen with three sheep, under snow: a hill farm; the gate stands open
- `rd-sheeppen` Sheep pen with three sheep, dusty with desert sand: a hill farm; the gate stands open
- `rm-sheeppen` Sheep pen with three sheep, grown over with moss: a hill farm; the gate stands open
- `rb-sheeppen` Sheep pen with three sheep, burnt out: a hill farm; the gate stands open
- `rs-pigsty` Pig sty with two pigs, under snow: behind a farm house
- `rd-pigsty` Pig sty with two pigs, dusty with desert sand: behind a farm house
- `rm-pigsty` Pig sty with two pigs, grown over with moss: behind a farm house
- `rs-sprayer` Field sprayer, arms out, under snow: a big field; 10 m wide
- `rd-sprayer` Field sprayer, arms out, dusty with desert sand: a big field; 10 m wide
- `rm-sprayer` Field sprayer, arms out, grown over with moss: a big field; 10 m wide
- `rb-sprayer` Field sprayer, arms out, burnt out: a big field; 10 m wide
- `rs-ferry` Rope ferry on logs, under snow: where a road meets the water and there is no bridge
- `rd-ferry` Rope ferry on logs, dusty with desert sand: where a road meets the water and there is no bridge
- `rm-ferry` Rope ferry on logs, grown over with moss: where a road meets the water and there is no bridge
- `rb-ferry` Rope ferry on logs, burnt out: where a road meets the water and there is no bridge
- `rs-palms` Three palm trees, under snow: a desert well, a dry valley or a warm shore
- `rd-palms` Three palm trees, dusty with desert sand: a desert well, a dry valley or a warm shore
- `rm-palms` Three palm trees, grown over with moss: a desert well, a dry valley or a warm shore
- `rb-palms` Three palm trees, burnt out: a desert well, a dry valley or a warm shore
- `rs-icefall` Frozen waterfall, under snow: against a cliff in the snow or in a cold cave
- `rd-icefall` Frozen waterfall, dusty with desert sand: against a cliff in the snow or in a cold cave
- `rm-icefall` Frozen waterfall, grown over with moss: against a cliff in the snow or in a cold cave
- `rb-icefall` Frozen waterfall, burnt out: against a cliff in the snow or in a cold cave
- `rs-beaverdam` Beaver dam and lodge, under snow: across a brook in a wood
- `rd-beaverdam` Beaver dam and lodge, dusty with desert sand: across a brook in a wood
- `rm-beaverdam` Beaver dam and lodge, grown over with moss: across a brook in a wood
- `rb-beaverdam` Beaver dam and lodge, burnt out: across a brook in a wood
- `rs-lifeboat` Lifeboat hanging on its davits, under snow: a harbour, a jetty or a dam
- `rd-lifeboat` Lifeboat hanging on its davits, dusty with desert sand: a harbour, a jetty or a dam
- `rm-lifeboat` Lifeboat hanging on its davits, grown over with moss: a harbour, a jetty or a dam
- `rb-lifeboat` Lifeboat hanging on its davits, burnt out: a harbour, a jetty or a dam
- `rs-anchor` Old ship anchor on a base, under snow: a harbour front or a sea town square
- `rd-anchor` Old ship anchor on a base, dusty with desert sand: a harbour front or a sea town square
- `rm-anchor` Old ship anchor on a base, grown over with moss: a harbour front or a sea town square
- `rs-buoy` Sea buoy brought ashore, under snow: a harbour yard or a lake shore
- `rd-buoy` Sea buoy brought ashore, dusty with desert sand: a harbour yard or a lake shore
- `rm-buoy` Sea buoy brought ashore, grown over with moss: a harbour yard or a lake shore
- `rb-buoy` Sea buoy brought ashore, burnt out: a harbour yard or a lake shore
- `rs-lobsterpots` Stack of lobster pots, under snow: a jetty or a boat yard
- `rd-lobsterpots` Stack of lobster pots, dusty with desert sand: a jetty or a boat yard
- `rm-lobsterpots` Stack of lobster pots, grown over with moss: a jetty or a boat yard
- `rb-lobsterpots` Stack of lobster pots, burnt out: a jetty or a boat yard
- `rs-bikerack` Bicycles in a rack, under snow: a station, a school or a shop
- `rd-bikerack` Bicycles in a rack, dusty with desert sand: a station, a school or a shop
- `rm-bikerack` Bicycles in a rack, grown over with moss: a station, a school or a shop
- `rb-bikerack` Bicycles in a rack, burnt out: a station, a school or a shop
- `rs-scooter` Motor scooter, under snow: a street, a square or beside a cafe
- `rd-scooter` Motor scooter, dusty with desert sand: a street, a square or beside a cafe
- `rm-scooter` Motor scooter, grown over with moss: a street, a square or beside a cafe
- `rb-scooter` Motor scooter, burnt out: a street, a square or beside a cafe
- `rs-milkchurns` Milk churns on their stand, under snow: where the farm track meets the road
- `rd-milkchurns` Milk churns on their stand, dusty with desert sand: where the farm track meets the road
- `rm-milkchurns` Milk churns on their stand, grown over with moss: where the farm track meets the road
- `rb-milkchurns` Milk churns on their stand, burnt out: where the farm track meets the road
- `rs-snowman` Snowman, under snow: any snowy yard or street
- `rd-snowman` Snowman, dusty with desert sand: any snowy yard or street
- `rm-snowman` Snowman, grown over with moss: any snowy yard or street
- `rb-snowman` Snowman, burnt out: any snowy yard or street
- `rs-skirack` Skis and poles in a rack, under snow: outside a mountain hut
- `rd-skirack` Skis and poles in a rack, dusty with desert sand: outside a mountain hut
- `rm-skirack` Skis and poles in a rack, grown over with moss: outside a mountain hut
- `rb-skirack` Skis and poles in a rack, burnt out: outside a mountain hut
- `rs-streetclock` Iron street clock, under snow: a square, a station or a shopping street
- `rd-streetclock` Iron street clock, dusty with desert sand: a square, a station or a shopping street
- `rm-streetclock` Iron street clock, grown over with moss: a square, a station or a shopping street
- `rb-streetclock` Iron street clock, burnt out: a square, a station or a shopping street
- `rs-appletree` Apple tree, ladder and crates, under snow: an orchard or a garden at picking time
- `rd-appletree` Apple tree, ladder and crates, dusty with desert sand: an orchard or a garden at picking time
- `rm-appletree` Apple tree, ladder and crates, grown over with moss: an orchard or a garden at picking time
- `rb-appletree` Apple tree, ladder and crates, burnt out: an orchard or a garden at picking time
- `rs-cactus` Group of tall cactus, under snow: a desert valley
- `rd-cactus` Group of tall cactus, dusty with desert sand: a desert valley
- `rm-cactus` Group of tall cactus, grown over with moss: a desert valley
- `rb-cactus` Group of tall cactus, burnt out: a desert valley
- `rs-flowerbed` Round flower bed with an urn, under snow: a park, a square or in front of a big house
- `rd-flowerbed` Round flower bed with an urn, dusty with desert sand: a park, a square or in front of a big house
- `rm-flowerbed` Round flower bed with an urn, grown over with moss: a park, a square or in front of a big house
- `rs-templegate` Gate of a ruined temple, under snow: the way into an old holy place: across a path
- `rd-templegate` Gate of a ruined temple, dusty with desert sand: the way into an old holy place: across a path
- `rm-templegate` Gate of a ruined temple, grown over with moss: the way into an old holy place: across a path
- `rs-habdome` Living dome with an airlock, under snow: a base on empty ground, where nothing grows
- `rd-habdome` Living dome with an airlock, dusty with desert sand: a base on empty ground, where nothing grows
- `rm-habdome` Living dome with an airlock, grown over with moss: a base on empty ground, where nothing grows
- `rb-habdome` Living dome with an airlock, burnt out: a base on empty ground, where nothing grows
- `rs-ringgate` Machine with a big glowing frame, under snow: nobody knows where it leads: a secret laboratory or a far place
- `rd-ringgate` Machine with a big glowing frame, dusty with desert sand: nobody knows where it leads: a secret laboratory or a far place
- `rm-ringgate` Machine with a big glowing frame, grown over with moss: nobody knows where it leads: a secret laboratory or a far place
- `rb-ringgate` Machine with a big glowing frame, burnt out: nobody knows where it leads: a secret laboratory or a far place
- `rs-fusionring` Fusion ring with its magnets, under snow: the heart of a big power plant or a laboratory hall
- `rd-fusionring` Fusion ring with its magnets, dusty with desert sand: the heart of a big power plant or a laboratory hall
- `rm-fusionring` Fusion ring with its magnets, grown over with moss: the heart of a big power plant or a laboratory hall
- `rb-fusionring` Fusion ring with its magnets, burnt out: the heart of a big power plant or a laboratory hall
- `rs-rockarch` Natural arch of stone, 10 m, under snow: the wind cut it out: desert, coast or a canyon
- `rd-rockarch` Natural arch of stone, 10 m, dusty with desert sand: the wind cut it out: desert, coast or a canyon
- `rm-rockarch` Natural arch of stone, 10 m, grown over with moss: the wind cut it out: desert, coast or a canyon
- `rs-siegetower` Siege tower on wheels, 9 m, under snow: rolled against a wall long ago and left there
- `rd-siegetower` Siege tower on wheels, 9 m, dusty with desert sand: rolled against a wall long ago and left there
- `rm-siegetower` Siege tower on wheels, 9 m, grown over with moss: rolled against a wall long ago and left there
- `rb-siegetower` Siege tower on wheels, 9 m, burnt out: rolled against a wall long ago and left there
- `rs-palisade` Wall of pointed logs with a gate, under snow: round an old camp or a village in the woods
- `rd-palisade` Wall of pointed logs with a gate, dusty with desert sand: round an old camp or a village in the woods
- `rm-palisade` Wall of pointed logs with a gate, grown over with moss: round an old camp or a village in the woods
- `rb-palisade` Wall of pointed logs with a gate, burnt out: round an old camp or a village in the woods
- `rs-tombdoor` Tomb under a hill, its door closed, under snow: somebody old and important lies here: desert or a grass valley
- `rd-tombdoor` Tomb under a hill, its door closed, dusty with desert sand: somebody old and important lies here: desert or a grass valley
- `rm-tombdoor` Tomb under a hill, its door closed, grown over with moss: somebody old and important lies here: desert or a grass valley
- `rb-tombdoor` Tomb under a hill, its door closed, burnt out: somebody old and important lies here: desert or a grass valley
- `rs-tibtree` Tree changed by Tiberium, 6 m, under snow: near a Tiberium field: nothing else lives there
- `rd-tibtree` Tree changed by Tiberium, 6 m, dusty with desert sand: near a Tiberium field: nothing else lives there
- `rm-tibtree` Tree changed by Tiberium, 6 m, grown over with moss: near a Tiberium field: nothing else lives there
- `rb-tibtree` Tree changed by Tiberium, 6 m, burnt out: near a Tiberium field: nothing else lives there
- `rs-walker` Broken robot walker on four legs, under snow: a machine that fell here: on open ground after a fight
- `rd-walker` Broken robot walker on four legs, dusty with desert sand: a machine that fell here: on open ground after a fight
- `rm-walker` Broken robot walker on four legs, grown over with moss: a machine that fell here: on open ground after a fight
- `rb-walker` Broken robot walker on four legs, burnt out: a machine that fell here: on open ground after a fight
- `rs-rocketpart` Burnt rocket stage with its engine, under snow: fell back from the sky: far out on open ground
- `rd-rocketpart` Burnt rocket stage with its engine, dusty with desert sand: fell back from the sky: far out on open ground
- `rm-rocketpart` Burnt rocket stage with its engine, grown over with moss: fell back from the sky: far out on open ground
- `rb-rocketpart` Burnt rocket stage with its engine, burnt out: fell back from the sky: far out on open ground
- `rs-basaltrocks` Six-sided stone columns, under snow: old lava that cooled slowly: a coast, a gorge or a hill
- `rd-basaltrocks` Six-sided stone columns, dusty with desert sand: old lava that cooled slowly: a coast, a gorge or a hill
- `rm-basaltrocks` Six-sided stone columns, grown over with moss: old lava that cooled slowly: a coast, a gorge or a hill
- `rs-guardian` Winged lion of stone on a plinth, under snow: watches over an old gate, a tomb or a stair
- `rd-guardian` Winged lion of stone on a plinth, dusty with desert sand: watches over an old gate, a tomb or a stair
- `rm-guardian` Winged lion of stone on a plinth, grown over with moss: watches over an old gate, a tomb or a stair
- `rs-gianthead` Head of a fallen giant statue, under snow: half in the sand: all that is left of a king
- `rd-gianthead` Head of a fallen giant statue, dusty with desert sand: half in the sand: all that is left of a king
- `rm-gianthead` Head of a fallen giant statue, grown over with moss: half in the sand: all that is left of a king
- `rb-gianthead` Head of a fallen giant statue, burnt out: half in the sand: all that is left of a king
- `rs-sundial` Great sundial of stone, under snow: an old square, a garden or a temple yard
- `rd-sundial` Great sundial of stone, dusty with desert sand: an old square, a garden or a temple yard
- `rm-sundial` Great sundial of stone, grown over with moss: an old square, a garden or a temple yard
- `rs-throne` Stone throne on steps, under snow: the hall of an old king, or what is left of it
- `rd-throne` Stone throne on steps, dusty with desert sand: the hall of an old king, or what is left of it
- `rm-throne` Stone throne on steps, grown over with moss: the hall of an old king, or what is left of it
- `rs-batram` Battering ram under its roof, under snow: before an old gate that held, or did not
- `rd-batram` Battering ram under its roof, dusty with desert sand: before an old gate that held, or did not
- `rm-batram` Battering ram under its roof, grown over with moss: before an old gate that held, or did not
- `rb-batram` Battering ram under its roof, burnt out: before an old gate that held, or did not
- `rs-balancerock` Huge boulder on a thin foot, under snow: wind and sand made it: a desert or a high moor
- `rd-balancerock` Huge boulder on a thin foot, dusty with desert sand: wind and sand made it: a desert or a high moor
- `rm-balancerock` Huge boulder on a thin foot, grown over with moss: wind and sand made it: a desert or a high moor
- `rb-balancerock` Huge boulder on a thin foot, burnt out: wind and sand made it: a desert or a high moor
- `rs-geode` Split stone full of crystals, under snow: broken out of a mine or a cave wall
- `rd-geode` Split stone full of crystals, dusty with desert sand: broken out of a mine or a cave wall
- `rm-geode` Split stone full of crystals, grown over with moss: broken out of a mine or a cave wall
- `rb-geode` Split stone full of crystals, burnt out: broken out of a mine or a cave wall
- `rs-eggs` Nest of giant eggs, one broken open, under snow: deep in a cave or by a Tiberium field
- `rd-eggs` Nest of giant eggs, one broken open, dusty with desert sand: deep in a cave or by a Tiberium field
- `rm-eggs` Nest of giant eggs, one broken open, grown over with moss: deep in a cave or by a Tiberium field
- `rb-eggs` Nest of giant eggs, one broken open, burnt out: deep in a cave or by a Tiberium field
- `rs-lavavent` Small fire mountain, 3 m, under snow: ground that is not at rest: a lava field or black desert
- `rd-lavavent` Small fire mountain, 3 m, dusty with desert sand: ground that is not at rest: a lava field or black desert
- `rm-lavavent` Small fire mountain, 3 m, grown over with moss: ground that is not at rest: a lava field or black desert
- `rs-geyser` Hot spring that blows up water, under snow: steaming ground in the mountains or on cold plains
- `rd-geyser` Hot spring that blows up water, dusty with desert sand: steaming ground in the mountains or on cold plains
- `rm-geyser` Hot spring that blows up water, grown over with moss: steaming ground in the mountains or on cold plains
- `rb-geyser` Hot spring that blows up water, burnt out: steaming ground in the mountains or on cold plains
- `rs-dinoskull` Skull of a horned dinosaur, under snow: dug out of a cliff, or lying in dry ground
- `rd-dinoskull` Skull of a horned dinosaur, dusty with desert sand: dug out of a cliff, or lying in dry ground
- `rm-dinoskull` Skull of a horned dinosaur, grown over with moss: dug out of a cliff, or lying in dry ground
- `rb-dinoskull` Skull of a horned dinosaur, burnt out: dug out of a cliff, or lying in dry ground
- `rs-moonbuggy` Open moon car with two seats, under snow: beside a lander or a dome on empty ground
- `rd-moonbuggy` Open moon car with two seats, dusty with desert sand: beside a lander or a dome on empty ground
- `rm-moonbuggy` Open moon car with two seats, grown over with moss: beside a lander or a dome on empty ground
- `rb-moonbuggy` Open moon car with two seats, burnt out: beside a lander or a dome on empty ground
- `rs-plasmaball` Ball of plasma held by three claws, under snow: the core of a secret power plant or a laboratory
- `rd-plasmaball` Ball of plasma held by three claws, dusty with desert sand: the core of a secret power plant or a laboratory
- `rm-plasmaball` Ball of plasma held by three claws, grown over with moss: the core of a secret power plant or a laboratory
- `rb-plasmaball` Ball of plasma held by three claws, burnt out: the core of a secret power plant or a laboratory
- `rs-centrifuge` Big arm that spins a cabin, under snow: where pilots are tested: a laboratory or a big cave
- `rd-centrifuge` Big arm that spins a cabin, dusty with desert sand: where pilots are tested: a laboratory or a big cave
- `rm-centrifuge` Big arm that spins a cabin, grown over with moss: where pilots are tested: a laboratory or a big cave
- `rb-centrifuge` Big arm that spins a cabin, burnt out: where pilots are tested: a laboratory or a big cave
- `rs-robotarm` Robot arm that lifts a crate, under snow: a factory hall, a store or a building yard
- `rd-robotarm` Robot arm that lifts a crate, dusty with desert sand: a factory hall, a store or a building yard
- `rm-robotarm` Robot arm that lifts a crate, grown over with moss: a factory hall, a store or a building yard
- `rb-robotarm` Robot arm that lifts a crate, burnt out: a factory hall, a store or a building yard
- `rs-dronepad` Scout drone on its landing pad, under snow: in a base, on a roof or by a command post
- `rd-dronepad` Scout drone on its landing pad, dusty with desert sand: in a base, on a roof or by a command post
- `rm-dronepad` Scout drone on its landing pad, grown over with moss: in a base, on a roof or by a command post
- `rb-dronepad` Scout drone on its landing pad, burnt out: in a base, on a roof or by a command post
- `rs-solartree` Tree of solar panels, 5 m, under snow: a science park, a base yard or a camp far from any wire
- `rd-solartree` Tree of solar panels, 5 m, dusty with desert sand: a science park, a base yard or a camp far from any wire
- `rm-solartree` Tree of solar panels, 5 m, grown over with moss: a science park, a base yard or a camp far from any wire
- `rb-solartree` Tree of solar panels, 5 m, burnt out: a science park, a base yard or a camp far from any wire
- `rs-lantern` Stone garden lantern, 2 m, under snow: beside a path, a stair or a quiet pond
- `rd-lantern` Stone garden lantern, 2 m, dusty with desert sand: beside a path, a stair or a quiet pond
- `rm-lantern` Stone garden lantern, 2 m, grown over with moss: beside a path, a stair or a quiet pond
- `rs-urns` Row of old clay pots, under snow: a tomb, a store room or a market of long ago
- `rd-urns` Row of old clay pots, dusty with desert sand: a tomb, a store room or a market of long ago
- `rm-urns` Row of old clay pots, grown over with moss: a tomb, a store room or a market of long ago
- `rs-treasure` Open chest full of gold, under snow: at the end of a cave, or in a tomb
- `rd-treasure` Open chest full of gold, dusty with desert sand: at the end of a cave, or in a tomb
- `rm-treasure` Open chest full of gold, grown over with moss: at the end of a cave, or in a tomb
- `rb-treasure` Open chest full of gold, burnt out: at the end of a cave, or in a tomb
- `rs-cage` Iron cage hung from a post, under snow: by the wall of an old castle or a robber camp
- `rd-cage` Iron cage hung from a post, dusty with desert sand: by the wall of an old castle or a robber camp
- `rm-cage` Iron cage hung from a post, grown over with moss: by the wall of an old castle or a robber camp
- `rb-cage` Iron cage hung from a post, burnt out: by the wall of an old castle or a robber camp
- `rs-armour` Suit of armour on a stand, under snow: a castle hall, an old weapon room or a museum
- `rd-armour` Suit of armour on a stand, dusty with desert sand: a castle hall, an old weapon room or a museum
- `rm-armour` Suit of armour on a stand, grown over with moss: a castle hall, an old weapon room or a museum
- `rb-armour` Suit of armour on a stand, burnt out: a castle hall, an old weapon room or a museum
- `rs-weaponrack` Rack with spears, swords and shields, under snow: an old guard room or the yard of a castle
- `rd-weaponrack` Rack with spears, swords and shields, dusty with desert sand: an old guard room or the yard of a castle
- `rm-weaponrack` Rack with spears, swords and shields, grown over with moss: an old guard room or the yard of a castle
- `rb-weaponrack` Rack with spears, swords and shields, burnt out: an old guard room or the yard of a castle
- `rs-alchemy` Old bench with flasks and books, under snow: the cellar of somebody who looks for gold
- `rd-alchemy` Old bench with flasks and books, dusty with desert sand: the cellar of somebody who looks for gold
- `rm-alchemy` Old bench with flasks and books, grown over with moss: the cellar of somebody who looks for gold
- `rb-alchemy` Old bench with flasks and books, burnt out: the cellar of somebody who looks for gold
- `rs-growrack` Rack where plants grow under lamps, under snow: food for a dome, a bunker or a deep cave
- `rd-growrack` Rack where plants grow under lamps, dusty with desert sand: food for a dome, a bunker or a deep cave
- `rm-growrack` Rack where plants grow under lamps, grown over with moss: food for a dome, a bunker or a deep cave
- `rb-growrack` Rack where plants grow under lamps, burnt out: food for a dome, a bunker or a deep cave
- `rs-samplefridge` Cold case with glowing samples, under snow: a laboratory, a sick bay or a cave under guard
- `rd-samplefridge` Cold case with glowing samples, dusty with desert sand: a laboratory, a sick bay or a cave under guard
- `rm-samplefridge` Cold case with glowing samples, grown over with moss: a laboratory, a sick bay or a cave under guard
- `rb-samplefridge` Cold case with glowing samples, burnt out: a laboratory, a sick bay or a cave under guard
- `rs-suitlocker` Locker with a space suit, under snow: beside an airlock or in a rocket base
- `rd-suitlocker` Locker with a space suit, dusty with desert sand: beside an airlock or in a rocket base
- `rm-suitlocker` Locker with a space suit, grown over with moss: beside an airlock or in a rocket base
- `rb-suitlocker` Locker with a space suit, burnt out: beside an airlock or in a rocket base
- `rs-microscope` Electron microscope on its desk, under snow: a clean laboratory room or a sick bay
- `rd-microscope` Electron microscope on its desk, dusty with desert sand: a clean laboratory room or a sick bay
- `rm-microscope` Electron microscope on its desk, grown over with moss: a clean laboratory room or a sick bay
- `rb-microscope` Electron microscope on its desk, burnt out: a clean laboratory room or a sick bay
- `rs-enginehoist` Engine hanging from a hoist, under snow: beside a war factory: an engine has just come out of a tank
- `rd-enginehoist` Engine hanging from a hoist, dusty with desert sand: beside a war factory: an engine has just come out of a tank
- `rm-enginehoist` Engine hanging from a hoist, grown over with moss: beside a war factory: an engine has just come out of a tank
- `rb-enginehoist` Engine hanging from a hoist, burnt out: beside a war factory: an engine has just come out of a tank
- `rs-trackrack` Rack with tank tracks and spare wheels, under snow: beside a war factory, where tanks get new tracks
- `rd-trackrack` Rack with tank tracks and spare wheels, dusty with desert sand: beside a war factory, where tanks get new tracks
- `rm-trackrack` Rack with tank tracks and spare wheels, grown over with moss: beside a war factory, where tanks get new tracks
- `rb-trackrack` Rack with tank tracks and spare wheels, burnt out: beside a war factory, where tanks get new tracks
- `rs-spareturret` Tank turret on a stand, under snow: beside a war factory: it waits for its tank
- `rd-spareturret` Tank turret on a stand, dusty with desert sand: beside a war factory: it waits for its tank
- `rm-spareturret` Tank turret on a stand, grown over with moss: beside a war factory: it waits for its tank
- `rb-spareturret` Tank turret on a stand, burnt out: beside a war factory: it waits for its tank
- `rs-tyrebay` Tyre changer and inflation cage, under snow: beside a war factory: lorries get new tyres here
- `rd-tyrebay` Tyre changer and inflation cage, dusty with desert sand: beside a war factory: lorries get new tyres here
- `rm-tyrebay` Tyre changer and inflation cage, grown over with moss: beside a war factory: lorries get new tyres here
- `rb-tyrebay` Tyre changer and inflation cage, burnt out: beside a war factory: lorries get new tyres here
- `rs-weldscreen` Red welding screens round a steel bench, under snow: beside a war factory: the screens keep the bright light in
- `rd-weldscreen` Red welding screens round a steel bench, dusty with desert sand: beside a war factory: the screens keep the bright light in
- `rm-weldscreen` Red welding screens round a steel bench, grown over with moss: beside a war factory: the screens keep the bright light in
- `rb-weldscreen` Red welding screens round a steel bench, burnt out: beside a war factory: the screens keep the bright light in
- `rs-orebench` Bench with ore samples and scales, under snow: beside a refinery: every load of ore is tested
- `rd-orebench` Bench with ore samples and scales, dusty with desert sand: beside a refinery: every load of ore is tested
- `rm-orebench` Bench with ore samples and scales, grown over with moss: beside a refinery: every load of ore is tested
- `rb-orebench` Bench with ore samples and scales, burnt out: beside a refinery: every load of ore is tested
- `rs-manifold` Pipe manifold with five valves, under snow: beside a refinery: it sends each oil to its own tank
- `rd-manifold` Pipe manifold with five valves, dusty with desert sand: beside a refinery: it sends each oil to its own tank
- `rm-manifold` Pipe manifold with five valves, grown over with moss: beside a refinery: it sends each oil to its own tank
- `rb-manifold` Pipe manifold with five valves, burnt out: beside a refinery: it sends each oil to its own tank
- `rs-knockdrum` Drum that catches oil before the flare, under snow: beside a refinery, between its pipes and the flare
- `rd-knockdrum` Drum that catches oil before the flare, dusty with desert sand: beside a refinery, between its pipes and the flare
- `rm-knockdrum` Drum that catches oil before the flare, grown over with moss: beside a refinery, between its pipes and the flare
- `rb-knockdrum` Drum that catches oil before the flare, burnt out: beside a refinery, between its pipes and the flare
- `rs-oilsep` Open tank that parts oil from water, under snow: beside a refinery: dirty water is cleaned here
- `rd-oilsep` Open tank that parts oil from water, dusty with desert sand: beside a refinery: dirty water is cleaned here
- `rm-oilsep` Open tank that parts oil from water, grown over with moss: beside a refinery: dirty water is cleaned here
- `rs-loadarm` Filling stand for tank lorries, under snow: beside a refinery: lorries stop under its arm
- `rd-loadarm` Filling stand for tank lorries, dusty with desert sand: beside a refinery: lorries stop under its arm
- `rm-loadarm` Filling stand for tank lorries, grown over with moss: beside a refinery: lorries stop under its arm
- `rb-loadarm` Filling stand for tank lorries, burnt out: beside a refinery: lorries stop under its arm
- `rs-heatexch` Two heat exchangers in a frame, under snow: beside a refinery: hot oil warms the cold oil here
- `rd-heatexch` Two heat exchangers in a frame, dusty with desert sand: beside a refinery: hot oil warms the cold oil here
- `rm-heatexch` Two heat exchangers in a frame, grown over with moss: beside a refinery: hot oil warms the cold oil here
- `rb-heatexch` Two heat exchangers in a frame, burnt out: beside a refinery: hot oil warms the cold oil here
- `rs-breakers` Three high voltage switches, under snow: beside a power plant or a substation
- `rd-breakers` Three high voltage switches, dusty with desert sand: beside a power plant or a substation
- `rm-breakers` Three high voltage switches, grown over with moss: beside a power plant or a substation
- `rb-breakers` Three high voltage switches, burnt out: beside a power plant or a substation
- `rs-busbars` Steel frame with bus bars, under snow: beside a power plant: it carries the current out
- `rd-busbars` Steel frame with bus bars, dusty with desert sand: beside a power plant: it carries the current out
- `rm-busbars` Steel frame with bus bars, grown over with moss: beside a power plant: it carries the current out
- `rb-busbars` Steel frame with bus bars, burnt out: beside a power plant: it carries the current out
- `rs-gencontain` Emergency generator in a steel box, under snow: beside a power plant: it starts when the plant stops
- `rd-gencontain` Emergency generator in a steel box, dusty with desert sand: beside a power plant: it starts when the plant stops
- `rm-gencontain` Emergency generator in a steel box, grown over with moss: beside a power plant: it starts when the plant stops
- `rb-gencontain` Emergency generator in a steel box, burnt out: beside a power plant: it starts when the plant stops
- `rs-turbrotor` Spare turbine rotor on its cradles, under snow: beside a power plant, ready for the next repair
- `rd-turbrotor` Spare turbine rotor on its cradles, dusty with desert sand: beside a power plant, ready for the next repair
- `rm-turbrotor` Spare turbine rotor on its cradles, grown over with moss: beside a power plant, ready for the next repair
- `rb-turbrotor` Spare turbine rotor on its cradles, burnt out: beside a power plant, ready for the next repair
- `rs-assaultwall` Assault course walls, under snow: beside a barracks: soldiers climb over and through them
- `rd-assaultwall` Assault course walls, dusty with desert sand: beside a barracks: soldiers climb over and through them
- `rm-assaultwall` Assault course walls, grown over with moss: beside a barracks: soldiers climb over and through them
- `rs-ropeframe` Rope climbing frame, under snow: beside a barracks, where soldiers train
- `rd-ropeframe` Rope climbing frame, dusty with desert sand: beside a barracks, where soldiers train
- `rm-ropeframe` Rope climbing frame, grown over with moss: beside a barracks, where soldiers train
- `rb-ropeframe` Rope climbing frame, burnt out: beside a barracks, where soldiers train
- `rs-drillflags` Saluting stand with three flags, under snow: beside a barracks, at the edge of the drill ground
- `rd-drillflags` Saluting stand with three flags, dusty with desert sand: beside a barracks, at the edge of the drill ground
- `rm-drillflags` Saluting stand with three flags, grown over with moss: beside a barracks, at the edge of the drill ground
- `rb-drillflags` Saluting stand with three flags, burnt out: beside a barracks, at the edge of the drill ground
- `rs-fieldshower` Field shower with canvas walls, under snow: beside a barracks or the tents
- `rd-fieldshower` Field shower with canvas walls, dusty with desert sand: beside a barracks or the tents
- `rm-fieldshower` Field shower with canvas walls, grown over with moss: beside a barracks or the tents
- `rb-fieldshower` Field shower with canvas walls, burnt out: beside a barracks or the tents
- `rs-dryrack` Uniforms and boots hung up to dry, under snow: beside a barracks
- `rd-dryrack` Uniforms and boots hung up to dry, dusty with desert sand: beside a barracks
- `rm-dryrack` Uniforms and boots hung up to dry, grown over with moss: beside a barracks
- `rb-dryrack` Uniforms and boots hung up to dry, burnt out: beside a barracks
- `rs-kennels` Guard dog kennels, three runs, under snow: beside a barracks: the dogs of the night guard
- `rd-kennels` Guard dog kennels, three runs, dusty with desert sand: beside a barracks: the dogs of the night guard
- `rm-kennels` Guard dog kennels, three runs, grown over with moss: beside a barracks: the dogs of the night guard
- `rb-kennels` Guard dog kennels, three runs, burnt out: beside a barracks: the dogs of the night guard
- `rs-monkeybars` Hanging ladder of a training course, under snow: beside a barracks, on the training ground
- `rd-monkeybars` Hanging ladder of a training course, dusty with desert sand: beside a barracks, on the training ground
- `rm-monkeybars` Hanging ladder of a training course, grown over with moss: beside a barracks, on the training ground
- `rb-monkeybars` Hanging ladder of a training course, burnt out: beside a barracks, on the training ground
- `rs-mastcart` Aerial mast on a trailer, under snow: in the back of a base: it talks to the patrols
- `rd-mastcart` Aerial mast on a trailer, dusty with desert sand: in the back of a base: it talks to the patrols
- `rm-mastcart` Aerial mast on a trailer, grown over with moss: in the back of a base: it talks to the patrols
- `rb-mastcart` Aerial mast on a trailer, burnt out: in the back of a base: it talks to the patrols
- `rs-blastwall` Row of concrete blast walls, under snow: in the back of a base: it stops splinters
- `rd-blastwall` Row of concrete blast walls, dusty with desert sand: in the back of a base: it stops splinters
- `rm-blastwall` Row of concrete blast walls, grown over with moss: in the back of a base: it stops splinters
- `rs-revetment` Earth bank to hide a vehicle, under snow: in the back of a base: a lorry or tank stands safe inside
- `rd-revetment` Earth bank to hide a vehicle, dusty with desert sand: in the back of a base: a lorry or tank stands safe inside
- `rm-revetment` Earth bank to hide a vehicle, grown over with moss: in the back of a base: a lorry or tank stands safe inside
- `rb-revetment` Earth bank to hide a vehicle, burnt out: in the back of a base: a lorry or tank stands safe inside
- `rs-decontam` Washing frame for vehicles, under snow: in the back of a base: Tiberium dust is washed off here
- `rd-decontam` Washing frame for vehicles, dusty with desert sand: in the back of a base: Tiberium dust is washed off here
- `rm-decontam` Washing frame for vehicles, grown over with moss: in the back of a base: Tiberium dust is washed off here
- `rb-decontam` Washing frame for vehicles, burnt out: in the back of a base: Tiberium dust is washed off here
- `rs-ammotrolley` Trolley loaded with ammunition, under snow: in the back of a base, on its way to the guns
- `rd-ammotrolley` Trolley loaded with ammunition, dusty with desert sand: in the back of a base, on its way to the guns
- `rm-ammotrolley` Trolley loaded with ammunition, grown over with moss: in the back of a base, on its way to the guns
- `rb-ammotrolley` Trolley loaded with ammunition, burnt out: in the back of a base, on its way to the guns
- `rs-bunkbed` Steel bunk bed, made up, under snow: the wall of a barrack room or a shelter
- `rd-bunkbed` Steel bunk bed, made up, dusty with desert sand: the wall of a barrack room or a shelter
- `rm-bunkbed` Steel bunk bed, made up, grown over with moss: the wall of a barrack room or a shelter
- `rb-bunkbed` Steel bunk bed, made up, burnt out: the wall of a barrack room or a shelter
- `rs-footlockers` Three foot lockers, one open, under snow: at the end of the beds in a barrack room
- `rd-footlockers` Three foot lockers, one open, dusty with desert sand: at the end of the beds in a barrack room
- `rm-footlockers` Three foot lockers, one open, grown over with moss: at the end of the beds in a barrack room
- `rb-footlockers` Three foot lockers, one open, burnt out: at the end of the beds in a barrack room
- `rs-washbasins` Three wash basins with mirrors, under snow: the wash room of a barracks or a works
- `rd-washbasins` Three wash basins with mirrors, dusty with desert sand: the wash room of a barracks or a works
- `rm-washbasins` Three wash basins with mirrors, grown over with moss: the wash room of a barracks or a works
- `rb-washbasins` Three wash basins with mirrors, burnt out: the wash room of a barracks or a works
- `rs-showers` Two shower stalls, under snow: the wash room of a barracks, a works or a mine
- `rd-showers` Two shower stalls, dusty with desert sand: the wash room of a barracks, a works or a mine
- `rm-showers` Two shower stalls, grown over with moss: the wash room of a barracks, a works or a mine
- `rb-showers` Two shower stalls, burnt out: the wash room of a barracks, a works or a mine
- `rs-cubicles` Three toilet cubicles, one open, under snow: the wash room of a barracks, a station or an office
- `rd-cubicles` Three toilet cubicles, one open, dusty with desert sand: the wash room of a barracks, a station or an office
- `rm-cubicles` Three toilet cubicles, one open, grown over with moss: the wash room of a barracks, a station or an office
- `rb-cubicles` Three toilet cubicles, one open, burnt out: the wash room of a barracks, a station or an office
- `rs-bootrack` Coats on hooks over a boot rack, under snow: the way into a barracks, a mine or a workshop
- `rd-bootrack` Coats on hooks over a boot rack, dusty with desert sand: the way into a barracks, a mine or a workshop
- `rm-bootrack` Coats on hooks over a boot rack, grown over with moss: the way into a barracks, a mine or a workshop
- `rb-bootrack` Coats on hooks over a boot rack, burnt out: the way into a barracks, a mine or a workshop
- `rs-cardtable` Card table with four stools, under snow: where soldiers or miners rest
- `rd-cardtable` Card table with four stools, dusty with desert sand: where soldiers or miners rest
- `rm-cardtable` Card table with four stools, grown over with moss: where soldiers or miners rest
- `rb-cardtable` Card table with four stools, burnt out: where soldiers or miners rest
- `rs-stove` Kitchen range with pots and a hood, under snow: the kitchen of a barracks, an inn or a camp
- `rd-stove` Kitchen range with pots and a hood, dusty with desert sand: the kitchen of a barracks, an inn or a camp
- `rm-stove` Kitchen range with pots and a hood, grown over with moss: the kitchen of a barracks, an inn or a camp
- `rb-stove` Kitchen range with pots and a hood, burnt out: the kitchen of a barracks, an inn or a camp
- `rs-sinkunit` Steel sink with the washing up, under snow: the kitchen of a barracks or an inn
- `rd-sinkunit` Steel sink with the washing up, dusty with desert sand: the kitchen of a barracks or an inn
- `rm-sinkunit` Steel sink with the washing up, grown over with moss: the kitchen of a barracks or an inn
- `rb-sinkunit` Steel sink with the washing up, burnt out: the kitchen of a barracks or an inn
- `rs-fridge` Big kitchen fridge, one door open, under snow: the kitchen of a barracks, a shop or an inn
- `rd-fridge` Big kitchen fridge, one door open, dusty with desert sand: the kitchen of a barracks, a shop or an inn
- `rm-fridge` Big kitchen fridge, one door open, grown over with moss: the kitchen of a barracks, a shop or an inn
- `rb-fridge` Big kitchen fridge, one door open, burnt out: the kitchen of a barracks, a shop or an inn
- `rs-servery` Serving counter with trays and hot food, under snow: the mess of a barracks or a works
- `rd-servery` Serving counter with trays and hot food, dusty with desert sand: the mess of a barracks or a works
- `rm-servery` Serving counter with trays and hot food, grown over with moss: the mess of a barracks or a works
- `rb-servery` Serving counter with trays and hot food, burnt out: the mess of a barracks or a works
- `rs-messtable` Mess table with two benches, under snow: where a whole crew eats: a barracks, a mine or a camp
- `rd-messtable` Mess table with two benches, dusty with desert sand: where a whole crew eats: a barracks, a mine or a camp
- `rm-messtable` Mess table with two benches, grown over with moss: where a whole crew eats: a barracks, a mine or a camp
- `rb-messtable` Mess table with two benches, burnt out: where a whole crew eats: a barracks, a mine or a camp
- `rs-foodshelf` Food store shelf, under snow: the store behind a kitchen, a shop or a shelter
- `rd-foodshelf` Food store shelf, dusty with desert sand: the store behind a kitchen, a shop or a shelter
- `rm-foodshelf` Food store shelf, grown over with moss: the store behind a kitchen, a shop or a shelter
- `rb-foodshelf` Food store shelf, burnt out: the store behind a kitchen, a shop or a shelter
- `rs-coffee` Coffee corner, under snow: an office, a guard room or a waiting room
- `rd-coffee` Coffee corner, dusty with desert sand: an office, a guard room or a waiting room
- `rm-coffee` Coffee corner, grown over with moss: an office, a guard room or a waiting room
- `rb-coffee` Coffee corner, burnt out: an office, a guard room or a waiting room
- `rs-officedesk` Office desk with chair and lamp, under snow: the office of a base, a police post or a works
- `rd-officedesk` Office desk with chair and lamp, dusty with desert sand: the office of a base, a police post or a works
- `rm-officedesk` Office desk with chair and lamp, grown over with moss: the office of a base, a police post or a works
- `rb-officedesk` Office desk with chair and lamp, burnt out: the office of a base, a police post or a works
- `rs-filing` Filing cabinets, one drawer open, under snow: an office, a store or a police post
- `rd-filing` Filing cabinets, one drawer open, dusty with desert sand: an office, a store or a police post
- `rm-filing` Filing cabinets, one drawer open, grown over with moss: an office, a store or a police post
- `rb-filing` Filing cabinets, one drawer open, burnt out: an office, a store or a police post
- `rs-mapboard` Map board with pins and string, under snow: where an attack or a rescue is planned
- `rd-mapboard` Map board with pins and string, dusty with desert sand: where an attack or a rescue is planned
- `rm-mapboard` Map board with pins and string, grown over with moss: where an attack or a rescue is planned
- `rb-mapboard` Map board with pins and string, burnt out: where an attack or a rescue is planned
- `rs-radiodesk` Radio desk with headset, under snow: the signals room of a base or a ship
- `rd-radiodesk` Radio desk with headset, dusty with desert sand: the signals room of a base or a ship
- `rm-radiodesk` Radio desk with headset, grown over with moss: the signals room of a base or a ship
- `rb-radiodesk` Radio desk with headset, burnt out: the signals room of a base or a ship
- `rs-projector` Projector and screen, under snow: the briefing room of a base or a school
- `rd-projector` Projector and screen, dusty with desert sand: the briefing room of a base or a school
- `rm-projector` Projector and screen, grown over with moss: the briefing room of a base or a school
- `rb-projector` Projector and screen, burnt out: the briefing room of a base or a school
- `rs-briefing` Folding chairs before a speaker's desk, under snow: the briefing room of a base, a hall or a shelter
- `rd-briefing` Folding chairs before a speaker's desk, dusty with desert sand: the briefing room of a base, a hall or a shelter
- `rm-briefing` Folding chairs before a speaker's desk, grown over with moss: the briefing room of a base, a hall or a shelter
- `rb-briefing` Folding chairs before a speaker's desk, burnt out: the briefing room of a base, a hall or a shelter
- `rs-safe` Heavy steel safe, under snow: the pay office, the bank or the store of secret papers
- `rd-safe` Heavy steel safe, dusty with desert sand: the pay office, the bank or the store of secret papers
- `rm-safe` Heavy steel safe, grown over with moss: the pay office, the bank or the store of secret papers
- `rb-safe` Heavy steel safe, burnt out: the pay office, the bank or the store of secret papers
- `rs-watercool` Water cooler with cups, under snow: an office, a guard room or a waiting room
- `rd-watercool` Water cooler with cups, dusty with desert sand: an office, a guard room or a waiting room
- `rm-watercool` Water cooler with cups, grown over with moss: an office, a guard room or a waiting room
- `rb-watercool` Water cooler with cups, burnt out: an office, a guard room or a waiting room
- `rs-vending` Two vending machines, under snow: a station, a works or the passage of a barracks
- `rd-vending` Two vending machines, dusty with desert sand: a station, a works or the passage of a barracks
- `rm-vending` Two vending machines, grown over with moss: a station, a works or the passage of a barracks
- `rb-vending` Two vending machines, burnt out: a station, a works or the passage of a barracks
- `rs-hospbed` Hospital bed with a drip, under snow: a sick bay, a field hospital or a clinic
- `rd-hospbed` Hospital bed with a drip, dusty with desert sand: a sick bay, a field hospital or a clinic
- `rm-hospbed` Hospital bed with a drip, grown over with moss: a sick bay, a field hospital or a clinic
- `rb-hospbed` Hospital bed with a drip, burnt out: a sick bay, a field hospital or a clinic
- `rs-optable` Operating table under its lamp, under snow: a field hospital or a clinic
- `rd-optable` Operating table under its lamp, dusty with desert sand: a field hospital or a clinic
- `rm-optable` Operating table under its lamp, grown over with moss: a field hospital or a clinic
- `rb-optable` Operating table under its lamp, burnt out: a field hospital or a clinic
- `rs-medcabinet` Medicine cabinet, one door open, under snow: a sick bay, a clinic or a laboratory
- `rd-medcabinet` Medicine cabinet, one door open, dusty with desert sand: a sick bay, a clinic or a laboratory
- `rm-medcabinet` Medicine cabinet, one door open, grown over with moss: a sick bay, a clinic or a laboratory
- `rb-medcabinet` Medicine cabinet, one door open, burnt out: a sick bay, a clinic or a laboratory
- `rs-xrayview` X-ray pictures on a light screen, under snow: a hospital or a clinic
- `rd-xrayview` X-ray pictures on a light screen, dusty with desert sand: a hospital or a clinic
- `rm-xrayview` X-ray pictures on a light screen, grown over with moss: a hospital or a clinic
- `rb-xrayview` X-ray pictures on a light screen, burnt out: a hospital or a clinic
- `rs-wheelchair` Wheelchair, under snow: a hospital, a clinic or a station
- `rd-wheelchair` Wheelchair, dusty with desert sand: a hospital, a clinic or a station
- `rm-wheelchair` Wheelchair, grown over with moss: a hospital, a clinic or a station
- `rb-wheelchair` Wheelchair, burnt out: a hospital, a clinic or a station
- `rs-trolley` Stretcher trolley with an oxygen bottle, under snow: the way into a hospital or a first aid post
- `rd-trolley` Stretcher trolley with an oxygen bottle, dusty with desert sand: the way into a hospital or a first aid post
- `rm-trolley` Stretcher trolley with an oxygen bottle, grown over with moss: the way into a hospital or a first aid post
- `rb-trolley` Stretcher trolley with an oxygen bottle, burnt out: the way into a hospital or a first aid post
- `rs-turnstile` Two turnstiles, under snow: the way into a works, a station or a guarded building
- `rd-turnstile` Two turnstiles, dusty with desert sand: the way into a works, a station or a guarded building
- `rm-turnstile` Two turnstiles, grown over with moss: the way into a works, a station or a guarded building
- `rb-turnstile` Two turnstiles, burnt out: the way into a works, a station or a guarded building
- `rs-keydesk` Guard's desk with a key board, under snow: a guard room, a prison or a hotel
- `rd-keydesk` Guard's desk with a key board, dusty with desert sand: a guard room, a prison or a hotel
- `rm-keydesk` Guard's desk with a key board, grown over with moss: a guard room, a prison or a hotel
- `rb-keydesk` Guard's desk with a key board, burnt out: a guard room, a prison or a hotel
- `rs-gunlocker` Weapon locker with five rifles, under snow: the armoury of a barracks or a guard room
- `rd-gunlocker` Weapon locker with five rifles, dusty with desert sand: the armoury of a barracks or a guard room
- `rm-gunlocker` Weapon locker with five rifles, grown over with moss: the armoury of a barracks or a guard room
- `rb-gunlocker` Weapon locker with five rifles, burnt out: the armoury of a barracks or a guard room
- `rs-ammorack` Ammunition rack, under snow: the armoury or the store of a base
- `rd-ammorack` Ammunition rack, dusty with desert sand: the armoury or the store of a base
- `rm-ammorack` Ammunition rack, grown over with moss: the armoury or the store of a base
- `rb-ammorack` Ammunition rack, burnt out: the armoury or the store of a base
- `rs-bagscan` Baggage X-ray machine, under snow: the guarded way into a base, a port or an office
- `rd-bagscan` Baggage X-ray machine, dusty with desert sand: the guarded way into a base, a port or an office
- `rm-bagscan` Baggage X-ray machine, grown over with moss: the guarded way into a base, a port or an office
- `rb-bagscan` Baggage X-ray machine, burnt out: the guarded way into a base, a port or an office
- `rs-cell` Prison cell with its door open, under snow: a police post, a prison or a guard room
- `rd-cell` Prison cell with its door open, dusty with desert sand: a police post, a prison or a guard room
- `rm-cell` Prison cell with its door open, grown over with moss: a police post, a prison or a guard room
- `rs-laundry` Washing machines and a linen basket, under snow: the laundry of a barracks, a hospital or a hotel
- `rd-laundry` Washing machines and a linen basket, dusty with desert sand: the laundry of a barracks, a hospital or a hotel
- `rm-laundry` Washing machines and a linen basket, grown over with moss: the laundry of a barracks, a hospital or a hotel
- `rb-laundry` Washing machines and a linen basket, burnt out: the laundry of a barracks, a hospital or a hotel
- `rs-potstove` Iron stove with coal and logs, under snow: the warm corner of a hut, a barrack room or a shelter
- `rd-potstove` Iron stove with coal and logs, dusty with desert sand: the warm corner of a hut, a barrack room or a shelter
- `rm-potstove` Iron stove with coal and logs, grown over with moss: the warm corner of a hut, a barrack room or a shelter
- `rb-potstove` Iron stove with coal and logs, burnt out: the warm corner of a hut, a barrack room or a shelter
- `rs-airfilter` Air filter unit with its drums, under snow: a bunker, a shelter or a long tunnel
- `rd-airfilter` Air filter unit with its drums, dusty with desert sand: a bunker, a shelter or a long tunnel
- `rm-airfilter` Air filter unit with its drums, grown over with moss: a bunker, a shelter or a long tunnel
- `rb-airfilter` Air filter unit with its drums, burnt out: a bunker, a shelter or a long tunnel
- `rs-fusebox` Fuse cupboard, doors open, under snow: the wall of a power room, a workshop or a tunnel
- `rd-fusebox` Fuse cupboard, doors open, dusty with desert sand: the wall of a power room, a workshop or a tunnel
- `rm-fusebox` Fuse cupboard, doors open, grown over with moss: the wall of a power room, a workshop or a tunnel
- `rb-fusebox` Fuse cupboard, doors open, burnt out: the wall of a power room, a workshop or a tunnel
- `rs-roomtile7` White tiled room, 7 m wide, under snow: a kitchen, a wash room or a hospital inside a mountain
- `rd-roomtile7` White tiled room, 7 m wide, dusty with desert sand: a kitchen, a wash room or a hospital inside a mountain
- `rm-roomtile7` White tiled room, 7 m wide, grown over with moss: a kitchen, a wash room or a hospital inside a mountain
- `rs-roomtile9` White tiled room, 9 m wide, under snow: a kitchen, a wash room or a hospital inside a mountain
- `rd-roomtile9` White tiled room, 9 m wide, dusty with desert sand: a kitchen, a wash room or a hospital inside a mountain
- `rm-roomtile9` White tiled room, 9 m wide, grown over with moss: a kitchen, a wash room or a hospital inside a mountain
- `rs-roomtile12` White tiled room, 12 m wide, under snow: a kitchen, a wash room or a hospital inside a mountain
- `rd-roomtile12` White tiled room, 12 m wide, dusty with desert sand: a kitchen, a wash room or a hospital inside a mountain
- `rm-roomtile12` White tiled room, 12 m wide, grown over with moss: a kitchen, a wash room or a hospital inside a mountain
- `rs-roomarmy7` Army room, 7 m wide, under snow: an office, a radio room, a guard room or a store inside a mountain
- `rd-roomarmy7` Army room, 7 m wide, dusty with desert sand: an office, a radio room, a guard room or a store inside a mountain
- `rm-roomarmy7` Army room, 7 m wide, grown over with moss: an office, a radio room, a guard room or a store inside a mountain
- `rb-roomarmy7` Army room, 7 m wide, burnt out: an office, a radio room, a guard room or a store inside a mountain
- `rs-roomarmy9` Army room, 9 m wide, under snow: an office, a radio room, a guard room or a store inside a mountain
- `rd-roomarmy9` Army room, 9 m wide, dusty with desert sand: an office, a radio room, a guard room or a store inside a mountain
- `rm-roomarmy9` Army room, 9 m wide, grown over with moss: an office, a radio room, a guard room or a store inside a mountain
- `rb-roomarmy9` Army room, 9 m wide, burnt out: an office, a radio room, a guard room or a store inside a mountain
- `rs-roomarmy12` Army room, 12 m wide, under snow: an office, a radio room, a guard room or a store inside a mountain
- `rd-roomarmy12` Army room, 12 m wide, dusty with desert sand: an office, a radio room, a guard room or a store inside a mountain
- `rm-roomarmy12` Army room, 12 m wide, grown over with moss: an office, a radio room, a guard room or a store inside a mountain
- `rb-roomarmy12` Army room, 12 m wide, burnt out: an office, a radio room, a guard room or a store inside a mountain
- `rs-roomwood7` Boarded room, 7 m wide, under snow: where people eat, sleep and rest inside a mountain
- `rd-roomwood7` Boarded room, 7 m wide, dusty with desert sand: where people eat, sleep and rest inside a mountain
- `rm-roomwood7` Boarded room, 7 m wide, grown over with moss: where people eat, sleep and rest inside a mountain
- `rb-roomwood7` Boarded room, 7 m wide, burnt out: where people eat, sleep and rest inside a mountain
- `rs-roomwood9` Boarded room, 9 m wide, under snow: where people eat, sleep and rest inside a mountain
- `rd-roomwood9` Boarded room, 9 m wide, dusty with desert sand: where people eat, sleep and rest inside a mountain
- `rm-roomwood9` Boarded room, 9 m wide, grown over with moss: where people eat, sleep and rest inside a mountain
- `rb-roomwood9` Boarded room, 9 m wide, burnt out: where people eat, sleep and rest inside a mountain
- `rs-roomwood12` Boarded room, 12 m wide, under snow: where people eat, sleep and rest inside a mountain
- `rd-roomwood12` Boarded room, 12 m wide, dusty with desert sand: where people eat, sleep and rest inside a mountain
- `rm-roomwood12` Boarded room, 12 m wide, grown over with moss: where people eat, sleep and rest inside a mountain
- `rb-roomwood12` Boarded room, 12 m wide, burnt out: where people eat, sleep and rest inside a mountain
- `rs-cookbrick` Brick cookhouse, stove and tables inside, under snow: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rd-cookbrick` Brick cookhouse, stove and tables inside, dusty with desert sand: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rm-cookbrick` Brick cookhouse, stove and tables inside, grown over with moss: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rs-cookwood` Timber cookhouse, stove and tables inside, under snow: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rd-cookwood` Timber cookhouse, stove and tables inside, dusty with desert sand: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rm-cookwood` Timber cookhouse, stove and tables inside, grown over with moss: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rb-cookwood` Timber cookhouse, stove and tables inside, burnt out: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rs-cookarmy` Army cookhouse, stove and tables inside, under snow: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rd-cookarmy` Army cookhouse, stove and tables inside, dusty with desert sand: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rm-cookarmy` Army cookhouse, stove and tables inside, grown over with moss: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rb-cookarmy` Army cookhouse, stove and tables inside, burnt out: where the food is cooked and eaten: a farm, a village or beside the huts of a camp
- `rs-bunkwood` Timber bunkhouse, beds and a stove inside, under snow: where people sleep: beside a farm, a works or a camp
- `rd-bunkwood` Timber bunkhouse, beds and a stove inside, dusty with desert sand: where people sleep: beside a farm, a works or a camp
- `rm-bunkwood` Timber bunkhouse, beds and a stove inside, grown over with moss: where people sleep: beside a farm, a works or a camp
- `rb-bunkwood` Timber bunkhouse, beds and a stove inside, burnt out: where people sleep: beside a farm, a works or a camp
- `rs-bunkarmy` Army bunkhouse, beds and a stove inside, under snow: where people sleep: beside a farm, a works or a camp
- `rd-bunkarmy` Army bunkhouse, beds and a stove inside, dusty with desert sand: where people sleep: beside a farm, a works or a camp
- `rm-bunkarmy` Army bunkhouse, beds and a stove inside, grown over with moss: where people sleep: beside a farm, a works or a camp
- `rb-bunkarmy` Army bunkhouse, beds and a stove inside, burnt out: where people sleep: beside a farm, a works or a camp
- `rs-washbrick` Brick wash house, showers and laundry inside, under snow: beside the houses where people sleep
- `rd-washbrick` Brick wash house, showers and laundry inside, dusty with desert sand: beside the houses where people sleep
- `rm-washbrick` Brick wash house, showers and laundry inside, grown over with moss: beside the houses where people sleep
- `rs-washarmy` Army wash house, showers and laundry inside, under snow: beside the houses where people sleep
- `rd-washarmy` Army wash house, showers and laundry inside, dusty with desert sand: beside the houses where people sleep
- `rm-washarmy` Army wash house, showers and laundry inside, grown over with moss: beside the houses where people sleep
- `rb-washarmy` Army wash house, showers and laundry inside, burnt out: beside the houses where people sleep
- `rs-keep` Castle keep, great hall and kitchen inside, under snow: the heart of a castle: people cook and eat here
- `rd-keep` Castle keep, great hall and kitchen inside, dusty with desert sand: the heart of a castle: people cook and eat here
- `rm-keep` Castle keep, great hall and kitchen inside, grown over with moss: the heart of a castle: people cook and eat here
- `rs-blastgate` Sliding blast gate, standing open, 26 m, under snow: across the way into a base: two tanks pass side by side between its leaves
- `rd-blastgate` Sliding blast gate, standing open, 26 m, dusty with desert sand: across the way into a base: two tanks pass side by side between its leaves
- `rm-blastgate` Sliding blast gate, standing open, 26 m, grown over with moss: across the way into a base: two tanks pass side by side between its leaves
- `rb-blastgate` Sliding blast gate, standing open, 26 m, burnt out: across the way into a base: two tanks pass side by side between its leaves
- `rs-tankdock` Tank repair dock, the turret lifted by its gantry, under snow: by the War Factory or a repair point beside a road: the crew works under the tank and lifts its turret off
- `rd-tankdock` Tank repair dock, the turret lifted by its gantry, dusty with desert sand: by the War Factory or a repair point beside a road: the crew works under the tank and lifts its turret off
- `rm-tankdock` Tank repair dock, the turret lifted by its gantry, grown over with moss: by the War Factory or a repair point beside a road: the crew works under the tank and lifts its turret off
- `rb-tankdock` Tank repair dock, the turret lifted by its gantry, burnt out: by the War Factory or a repair point beside a road: the crew works under the tank and lifts its turret off
- `rs-tankwash` Tank wash with water guns, under snow: where tanks leave soft ground for the hard road: the mud comes off here
- `rd-tankwash` Tank wash with water guns, dusty with desert sand: where tanks leave soft ground for the hard road: the mud comes off here
- `rm-tankwash` Tank wash with water guns, grown over with moss: where tanks leave soft ground for the hard road: the mud comes off here
- `rb-tankwash` Tank wash with water guns, burnt out: where tanks leave soft ground for the hard road: the mud comes off here
- `rs-ammodump` Shell store between earth walls, under snow: at the back of a base or the far end of a road: if it blows up, the banks throw the blast upwards
- `rd-ammodump` Shell store between earth walls, dusty with desert sand: at the back of a base or the far end of a road: if it blows up, the banks throw the blast upwards
- `rm-ammodump` Shell store between earth walls, grown over with moss: at the back of a base or the far end of a road: if it blows up, the banks throw the blast upwards
- `rb-ammodump` Shell store between earth walls, burnt out: at the back of a base or the far end of a road: if it blows up, the banks throw the blast upwards
- `rs-fuelbag` Two fuel bags in a sandbag ring, with pump and hoses, under snow: where tanks stop to fill up far from a depot: beside a road, a refinery or a camp
- `rd-fuelbag` Two fuel bags in a sandbag ring, with pump and hoses, dusty with desert sand: where tanks stop to fill up far from a depot: beside a road, a refinery or a camp
- `rm-fuelbag` Two fuel bags in a sandbag ring, with pump and hoses, grown over with moss: where tanks stop to fill up far from a depot: beside a road, a refinery or a camp
- `rb-fuelbag` Two fuel bags in a sandbag ring, with pump and hoses, burnt out: where tanks stop to fill up far from a depot: beside a road, a refinery or a camp
- `rs-bridgestack` Stack of field bridge sections, under snow: beside a river or canyon road, where engineers mean to build a bridge
- `rd-bridgestack` Stack of field bridge sections, dusty with desert sand: beside a river or canyon road, where engineers mean to build a bridge
- `rm-bridgestack` Stack of field bridge sections, grown over with moss: beside a river or canyon road, where engineers mean to build a bridge
- `rb-bridgestack` Stack of field bridge sections, burnt out: beside a river or canyon road, where engineers mean to build a bridge
- `rs-tankscrape` Tank dug in behind a bank of earth, under snow: on open ground or a height, facing the road the enemy takes: only its turret shows
- `rd-tankscrape` Tank dug in behind a bank of earth, dusty with desert sand: on open ground or a height, facing the road the enemy takes: only its turret shows
- `rm-tankscrape` Tank dug in behind a bank of earth, grown over with moss: on open ground or a height, facing the road the enemy takes: only its turret shows
- `rb-tankscrape` Tank dug in behind a bank of earth, burnt out: on open ground or a height, facing the road the enemy takes: only its turret shows
- `rs-throwntrack` Tank with its track off, the crew mending it, under snow: beside a road or a mine field: this is how far it got
- `rd-throwntrack` Tank with its track off, the crew mending it, dusty with desert sand: beside a road or a mine field: this is how far it got
- `rm-throwntrack` Tank with its track off, the crew mending it, grown over with moss: beside a road or a mine field: this is how far it got
- `rb-throwntrack` Tank with its track off, the crew mending it, burnt out: beside a road or a mine field: this is how far it got
- `rs-bridgelayer` Bridge-laying tank, its bridge half unfolded, under snow: near a river, a canyon or a broken bridge: it lays a road over the gap
- `rd-bridgelayer` Bridge-laying tank, its bridge half unfolded, dusty with desert sand: near a river, a canyon or a broken bridge: it lays a road over the gap
- `rm-bridgelayer` Bridge-laying tank, its bridge half unfolded, grown over with moss: near a river, a canyon or a broken bridge: it lays a road over the gap
- `rb-bridgelayer` Bridge-laying tank, its bridge half unfolded, burnt out: near a river, a canyon or a broken bridge: it lays a road over the gap
- `rs-recoverytank` Recovery tank with its lifting frame up, under snow: where tanks break down: a repair point, a steep road or a battlefield
- `rd-recoverytank` Recovery tank with its lifting frame up, dusty with desert sand: where tanks break down: a repair point, a steep road or a battlefield
- `rm-recoverytank` Recovery tank with its lifting frame up, grown over with moss: where tanks break down: a repair point, a steep road or a battlefield
- `rb-recoverytank` Recovery tank with its lifting frame up, burnt out: where tanks break down: a repair point, a steep road or a battlefield
- `rs-mineroller` Mine-clearing tank with heavy rollers, under snow: before a mine field or a pass: the rollers set the mines off, not the tank
- `rd-mineroller` Mine-clearing tank with heavy rollers, dusty with desert sand: before a mine field or a pass: the rollers set the mines off, not the tank
- `rm-mineroller` Mine-clearing tank with heavy rollers, grown over with moss: before a mine field or a pass: the rollers set the mines off, not the tank
- `rb-mineroller` Mine-clearing tank with heavy rollers, burnt out: before a mine field or a pass: the rollers set the mines off, not the tank
- `rs-transporter` Tank transporter, loaded, under snow: on a main road or by a base gate: tanks ride to the front, their tracks would ruin the road
- `rd-transporter` Tank transporter, loaded, dusty with desert sand: on a main road or by a base gate: tanks ride to the front, their tracks would ruin the road
- `rm-transporter` Tank transporter, loaded, grown over with moss: on a main road or by a base gate: tanks ride to the front, their tracks would ruin the road
- `rb-transporter` Tank transporter, loaded, burnt out: on a main road or by a base gate: tanks ride to the front, their tracks would ruin the road
- `rs-dummytank` Dummy tank of boards and canvas, under snow: on open ground or a height, to be seen from the air: the enemy wastes his bombs on it
- `rd-dummytank` Dummy tank of boards and canvas, dusty with desert sand: on open ground or a height, to be seen from the air: the enemy wastes his bombs on it
- `rm-dummytank` Dummy tank of boards and canvas, grown over with moss: on open ground or a height, to be seen from the air: the enemy wastes his bombs on it
- `rb-dummytank` Dummy tank of boards and canvas, burnt out: on open ground or a height, to be seen from the air: the enemy wastes his bombs on it
- `rs-belgate` Two steel gates against tanks, on rollers, under snow: beside a road into a base or a town: rolled across it when tanks come
- `rd-belgate` Two steel gates against tanks, on rollers, dusty with desert sand: beside a road into a base or a town: rolled across it when tanks come
- `rm-belgate` Two steel gates against tanks, on rollers, grown over with moss: beside a road into a base or a town: rolled across it when tanks come
- `rb-belgate` Two steel gates against tanks, on rollers, burnt out: beside a road into a base or a town: rolled across it when tanks come
- `rs-borderpost` Border post with a booth under its roof, under snow: beside a road at a border, a bridge or a base: the driver shows his papers here
- `rd-borderpost` Border post with a booth under its roof, dusty with desert sand: beside a road at a border, a bridge or a base: the driver shows his papers here
- `rm-borderpost` Border post with a booth under its roof, grown over with moss: beside a road at a border, a bridge or a base: the driver shows his papers here
- `rb-borderpost` Border post with a booth under its roof, burnt out: beside a road at a border, a bridge or a base: the driver shows his papers here
- `rs-bordertower` Concrete border tower with a glass cabin, under snow: where a road crosses a border or a height looks far over open land
- `rd-bordertower` Concrete border tower with a glass cabin, dusty with desert sand: where a road crosses a border or a height looks far over open land
- `rm-bordertower` Concrete border tower with a glass cabin, grown over with moss: where a road crosses a border or a height looks far over open land
- `rs-ventshaft` Ventilation tower of a tunnel, under snow: over or beside a road tunnel: bad air goes out at the top
- `rd-ventshaft` Ventilation tower of a tunnel, dusty with desert sand: over or beside a road tunnel: bad air goes out at the top
- `rm-ventshaft` Ventilation tower of a tunnel, grown over with moss: over or beside a road tunnel: bad air goes out at the top
- `rs-tunnelctrl` Control hut of a road tunnel, under snow: outside a tunnel mouth: people here watch the air, the lights and the traffic in it
- `rd-tunnelctrl` Control hut of a road tunnel, dusty with desert sand: outside a tunnel mouth: people here watch the air, the lights and the traffic in it
- `rm-tunnelctrl` Control hut of a road tunnel, grown over with moss: outside a tunnel mouth: people here watch the air, the lights and the traffic in it
- `rb-tunnelctrl` Control hut of a road tunnel, burnt out: outside a tunnel mouth: people here watch the air, the lights and the traffic in it
- `rs-sosphone` Emergency telephone with fire bottles, under snow: in a road tunnel or beside a lonely road: help is one call away
- `rd-sosphone` Emergency telephone with fire bottles, dusty with desert sand: in a road tunnel or beside a lonely road: help is one call away
- `rm-sosphone` Emergency telephone with fire bottles, grown over with moss: in a road tunnel or beside a lonely road: help is one call away
- `rb-sosphone` Emergency telephone with fire bottles, burnt out: in a road tunnel or beside a lonely road: help is one call away
- `rs-snowplough` Snow-plough lorry with a salt spreader, under snow: on a mountain road in winter, where it climbs or meets another
- `rd-snowplough` Snow-plough lorry with a salt spreader, dusty with desert sand: on a mountain road in winter, where it climbs or meets another
- `rm-snowplough` Snow-plough lorry with a salt spreader, grown over with moss: on a mountain road in winter, where it climbs or meets another
- `rb-snowplough` Snow-plough lorry with a salt spreader, burnt out: on a mountain road in winter, where it climbs or meets another
- `rs-saltstore` Salt store with a spare plough blade, under snow: beside a winter road or a town street: the plough loads its salt here
- `rd-saltstore` Salt store with a spare plough blade, dusty with desert sand: beside a winter road or a town street: the plough loads its salt here
- `rm-saltstore` Salt store with a spare plough blade, grown over with moss: beside a winter road or a town street: the plough loads its salt here
- `rb-saltstore` Salt store with a spare plough blade, burnt out: beside a winter road or a town street: the plough loads its salt here
- `rs-lamp` Lamp post, under snow: lights a road or a yard
- `rd-lamp` Lamp post, dusty with desert sand: lights a road or a yard
- `rm-lamp` Lamp post, grown over with moss: lights a road or a yard
- `rb-lamp` Lamp post, burnt out: lights a road or a yard
- `rs-flood` Floodlight mast, under snow: lights a whole yard
- `rd-flood` Floodlight mast, dusty with desert sand: lights a whole yard
- `rm-flood` Floodlight mast, grown over with moss: lights a whole yard
- `rb-flood` Floodlight mast, burnt out: lights a whole yard
- `rs-powerline` Two power poles with their wires, under snow: brings power to a base, a village or a site
- `rd-powerline` Two power poles with their wires, dusty with desert sand: brings power to a base, a village or a site
- `rm-powerline` Two power poles with their wires, grown over with moss: brings power to a base, a village or a site
- `rb-powerline` Two power poles with their wires, burnt out: brings power to a base, a village or a site
- `rs-hut` Guard hut, under snow: where the sentry at a gate stands
- `rd-hut` Guard hut, dusty with desert sand: where the sentry at a gate stands
- `rm-hut` Guard hut, grown over with moss: where the sentry at a gate stands
- `rb-hut` Guard hut, burnt out: where the sentry at a gate stands
- `rs-barrier` Road barrier, arm up, under snow: stops traffic at a checkpoint
- `rd-barrier` Road barrier, arm up, dusty with desert sand: stops traffic at a checkpoint
- `rm-barrier` Road barrier, arm up, grown over with moss: stops traffic at a checkpoint
- `rb-barrier` Road barrier, arm up, burnt out: stops traffic at a checkpoint
- `rs-block` Concrete road barrier, 3 m, under snow: slows vehicles down, cover for soldiers
- `rd-block` Concrete road barrier, 3 m, dusty with desert sand: slows vehicles down, cover for soldiers
- `rm-block` Concrete road barrier, 3 m, grown over with moss: slows vehicles down, cover for soldiers
- `rs-gantry` Steel gantry over a road, 24 m, under snow: signs and lights over the way into a base
- `rd-gantry` Steel gantry over a road, 24 m, dusty with desert sand: signs and lights over the way into a base
- `rm-gantry` Steel gantry over a road, 24 m, grown over with moss: signs and lights over the way into a base
- `rb-gantry` Steel gantry over a road, 24 m, burnt out: signs and lights over the way into a base
- `rs-hazard` Hazard board, under snow: warns of fuel, gas or Tiberium
- `rd-hazard` Hazard board, dusty with desert sand: warns of fuel, gas or Tiberium
- `rm-hazard` Hazard board, grown over with moss: warns of fuel, gas or Tiberium
- `rb-hazard` Hazard board, burnt out: warns of fuel, gas or Tiberium
- `rs-chevron` Striped road marker, under snow: marks a bend or a narrow place
- `rd-chevron` Striped road marker, dusty with desert sand: marks a bend or a narrow place
- `rm-chevron` Striped road marker, grown over with moss: marks a bend or a narrow place
- `rb-chevron` Striped road marker, burnt out: marks a bend or a narrow place
- `rs-fuel` Fuel island with a roof, under snow: where vehicles are filled up
- `rd-fuel` Fuel island with a roof, dusty with desert sand: where vehicles are filled up
- `rm-fuel` Fuel island with a roof, grown over with moss: where vehicles are filled up
- `rb-fuel` Fuel island with a roof, burnt out: where vehicles are filled up
- `rs-substation` Substation, under snow: power for the base
- `rd-substation` Substation, dusty with desert sand: power for the base
- `rm-substation` Substation, grown over with moss: power for the base
- `rb-substation` Substation, burnt out: power for the base
- `rs-tank` Storage tank in a low wall, under snow: fuel or water for the base
- `rd-tank` Storage tank in a low wall, dusty with desert sand: fuel or water for the base
- `rm-tank` Storage tank in a low wall, grown over with moss: fuel or water for the base
- `rb-tank` Storage tank in a low wall, burnt out: fuel or water for the base
- `rs-piperack` Pipe rack, 12 m, under snow: carries fuel and steam between buildings; walk and drive beneath
- `rd-piperack` Pipe rack, 12 m, dusty with desert sand: carries fuel and steam between buildings; walk and drive beneath
- `rm-piperack` Pipe rack, 12 m, grown over with moss: carries fuel and steam between buildings; walk and drive beneath
- `rb-piperack` Pipe rack, 12 m, burnt out: carries fuel and steam between buildings; walk and drive beneath
- `rs-mast` Radio mast with its hut, under snow: talks to the rest of the army
- `rd-mast` Radio mast with its hut, dusty with desert sand: talks to the rest of the army
- `rm-mast` Radio mast with its hut, grown over with moss: talks to the rest of the army
- `rb-mast` Radio mast with its hut, burnt out: talks to the rest of the army
- `rs-helipad` Helicopter landing pad, under snow: where the transports set down
- `rd-helipad` Helicopter landing pad, dusty with desert sand: where the transports set down
- `rm-helipad` Helicopter landing pad, grown over with moss: where the transports set down
- `rs-nissen` Half-round steel hut, 6 x 9 m, under snow: where a base sleeps or keeps its stores (the campaign has them too)
- `rd-nissen` Half-round steel hut, 6 x 9 m, dusty with desert sand: where a base sleeps or keeps its stores (the campaign has them too)
- `rm-nissen` Half-round steel hut, 6 x 9 m, grown over with moss: where a base sleeps or keeps its stores (the campaign has them too)
- `rb-nissen` Half-round steel hut, 6 x 9 m, burnt out: where a base sleeps or keeps its stores (the campaign has them too)
- `rs-perim` Perimeter panel, 6 m, with buttresses and razor wire, under snow: the edge of a base, after the buttressed lines in the campaign
- `rd-perim` Perimeter panel, 6 m, with buttresses and razor wire, dusty with desert sand: the edge of a base, after the buttressed lines in the campaign
- `rm-perim` Perimeter panel, 6 m, with buttresses and razor wire, grown over with moss: the edge of a base, after the buttressed lines in the campaign
- `rs-lookout` Wooden lookout, under snow: a sentry can see over the wall from here
- `rd-lookout` Wooden lookout, dusty with desert sand: a sentry can see over the wall from here
- `rm-lookout` Wooden lookout, grown over with moss: a sentry can see over the wall from here
- `rb-lookout` Wooden lookout, burnt out: a sentry can see over the wall from here
- `rs-pipes` Stack of concrete pipes, under snow: drainage waiting to be laid
- `rd-pipes` Stack of concrete pipes, dusty with desert sand: drainage waiting to be laid
- `rm-pipes` Stack of concrete pipes, grown over with moss: drainage waiting to be laid
- `rs-pumpjack` Oil pump, under snow: pumps oil: desert fields look like this
- `rd-pumpjack` Oil pump, dusty with desert sand: pumps oil: desert fields look like this
- `rm-pumpjack` Oil pump, grown over with moss: pumps oil: desert fields look like this
- `rb-pumpjack` Oil pump, burnt out: pumps oil: desert fields look like this
- `rs-well` Village well, under snow: water for a farm or village
- `rd-well` Village well, dusty with desert sand: water for a farm or village
- `rm-well` Village well, grown over with moss: water for a farm or village
- `rb-well` Village well, burnt out: water for a farm or village
- `rs-shelter` Bus shelter, under snow: a stop on a town road
- `rd-shelter` Bus shelter, dusty with desert sand: a stop on a town road
- `rm-shelter` Bus shelter, grown over with moss: a stop on a town road
- `rb-shelter` Bus shelter, burnt out: a stop on a town road
- `rs-hoarding` Steel fence panel, 6 m, under snow: closes off a works yard
- `rd-hoarding` Steel fence panel, 6 m, dusty with desert sand: closes off a works yard
- `rm-hoarding` Steel fence panel, 6 m, grown over with moss: closes off a works yard
- `rb-hoarding` Steel fence panel, 6 m, burnt out: closes off a works yard
- `rs-container` Shipping container, 6 m, under snow: stores that came by lorry or ship; good cover
- `rd-container` Shipping container, 6 m, dusty with desert sand: stores that came by lorry or ship; good cover
- `rm-container` Shipping container, 6 m, grown over with moss: stores that came by lorry or ship; good cover
- `rb-container` Shipping container, 6 m, burnt out: stores that came by lorry or ship; good cover
- `rs-stack` Three shipping containers, one on top, under snow: a freight yard
- `rd-stack` Three shipping containers, one on top, dusty with desert sand: a freight yard
- `rm-stack` Three shipping containers, one on top, grown over with moss: a freight yard
- `rb-stack` Three shipping containers, one on top, burnt out: a freight yard
- `rs-crane` Tower crane, 22 m, under snow: stands over a building site or a freight yard
- `rd-crane` Tower crane, 22 m, dusty with desert sand: stands over a building site or a freight yard
- `rm-crane` Tower crane, 22 m, grown over with moss: stands over a building site or a freight yard
- `rb-crane` Tower crane, 22 m, burnt out: stands over a building site or a freight yard
- `rs-office` Site cabin with steps, under snow: the office of a yard, a mine or a building site
- `rd-office` Site cabin with steps, dusty with desert sand: the office of a yard, a mine or a building site
- `rm-office` Site cabin with steps, grown over with moss: the office of a yard, a mine or a building site
- `rb-office` Site cabin with steps, burnt out: the office of a yard, a mine or a building site
- `rs-skip` Rubble skip, under snow: waste from a building site
- `rd-skip` Rubble skip, dusty with desert sand: waste from a building site
- `rm-skip` Rubble skip, grown over with moss: waste from a building site
- `rb-skip` Rubble skip, burnt out: waste from a building site
- `rs-scaffold` Scaffold, two lifts, under snow: a wall going up or coming down
- `rd-scaffold` Scaffold, two lifts, dusty with desert sand: a wall going up or coming down
- `rm-scaffold` Scaffold, two lifts, grown over with moss: a wall going up or coming down
- `rb-scaffold` Scaffold, two lifts, burnt out: a wall going up or coming down
- `rs-silo` Grain silo with its auger, under snow: a farm stores its corn here
- `rd-silo` Grain silo with its auger, dusty with desert sand: a farm stores its corn here
- `rm-silo` Grain silo with its auger, grown over with moss: a farm stores its corn here
- `rb-silo` Grain silo with its auger, burnt out: a farm stores its corn here
- `rs-windpump` Farm wind pump with its trough, under snow: pumps water for the animals
- `rd-windpump` Farm wind pump with its trough, dusty with desert sand: pumps water for the animals
- `rm-windpump` Farm wind pump with its trough, grown over with moss: pumps water for the animals
- `rb-windpump` Farm wind pump with its trough, burnt out: pumps water for the animals
- `rs-fence` Wooden rail fence, 6 m, under snow: the edge of a field
- `rd-fence` Wooden rail fence, 6 m, dusty with desert sand: the edge of a field
- `rm-fence` Wooden rail fence, 6 m, grown over with moss: the edge of a field
- `rb-fence` Wooden rail fence, 6 m, burnt out: the edge of a field
- `rs-scarecrow` Scarecrow, under snow: keeps the birds off a field
- `rd-scarecrow` Scarecrow, dusty with desert sand: keeps the birds off a field
- `rm-scarecrow` Scarecrow, grown over with moss: keeps the birds off a field
- `rb-scarecrow` Scarecrow, burnt out: keeps the birds off a field
- `rs-watertower` Water tower, under snow: water for a village, a railway or a works
- `rd-watertower` Water tower, dusty with desert sand: water for a village, a railway or a works
- `rm-watertower` Water tower, grown over with moss: water for a village, a railway or a works
- `rb-watertower` Water tower, burnt out: water for a village, a railway or a works
- `rs-cart` Ore tub on its rails, under snow: brings the rock out of a mine
- `rd-cart` Ore tub on its rails, dusty with desert sand: brings the rock out of a mine
- `rm-cart` Ore tub on its rails, grown over with moss: brings the rock out of a mine
- `rb-cart` Ore tub on its rails, burnt out: brings the rock out of a mine
- `rs-conveyor` Conveyor with its heap, under snow: a mine or quarry loads its rock here
- `rd-conveyor` Conveyor with its heap, dusty with desert sand: a mine or quarry loads its rock here
- `rm-conveyor` Conveyor with its heap, grown over with moss: a mine or quarry loads its rock here
- `rb-conveyor` Conveyor with its heap, burnt out: a mine or quarry loads its rock here
- `rs-logs` Stack of logs between posts, under snow: timber waiting for the saw
- `rd-logs` Stack of logs between posts, dusty with desert sand: timber waiting for the saw
- `rm-logs` Stack of logs between posts, grown over with moss: timber waiting for the saw
- `rb-logs` Stack of logs between posts, burnt out: timber waiting for the saw
- `rs-dish` Big dish aerial, under snow: listens to satellites: a science post or an airfield
- `rd-dish` Big dish aerial, dusty with desert sand: listens to satellites: a science post or an airfield
- `rm-dish` Big dish aerial, grown over with moss: listens to satellites: a science post or an airfield
- `rb-dish` Big dish aerial, burnt out: listens to satellites: a science post or an airfield
- `rs-solar` Row of solar panels, under snow: quiet power for a post far from the wires
- `rd-solar` Row of solar panels, dusty with desert sand: quiet power for a post far from the wires
- `rm-solar` Row of solar panels, grown over with moss: quiet power for a post far from the wires
- `rb-solar` Row of solar panels, burnt out: quiet power for a post far from the wires
- `rs-turbine` Wind turbine, 24 m, under snow: power on an open hill or a snowfield
- `rd-turbine` Wind turbine, 24 m, dusty with desert sand: power on an open hill or a snowfield
- `rm-turbine` Wind turbine, 24 m, grown over with moss: power on an open hill or a snowfield
- `rs-signals` Traffic lights, under snow: a crossroads in a town
- `rd-signals` Traffic lights, dusty with desert sand: a crossroads in a town
- `rm-signals` Traffic lights, grown over with moss: a crossroads in a town
- `rb-signals` Traffic lights, burnt out: a crossroads in a town
- `rs-bench` Bench and litter bin, under snow: a street or a square
- `rd-bench` Bench and litter bin, dusty with desert sand: a street or a square
- `rm-bench` Bench and litter bin, grown over with moss: a street or a square
- `rb-bench` Bench and litter bin, burnt out: a street or a square
- `rs-hydrant` Fire hydrant, under snow: a street corner
- `rd-hydrant` Fire hydrant, dusty with desert sand: a street corner
- `rm-hydrant` Fire hydrant, grown over with moss: a street corner
- `rb-hydrant` Fire hydrant, burnt out: a street corner
- `rs-billboard` Billboard, bare, under snow: beside the road into a town; its poster is gone
- `rd-billboard` Billboard, bare, dusty with desert sand: beside the road into a town; its poster is gone
- `rm-billboard` Billboard, bare, grown over with moss: beside the road into a town; its poster is gone
- `rb-billboard` Billboard, bare, burnt out: beside the road into a town; its poster is gone
- `rs-stall` Market stall, under snow: a village square
- `rd-stall` Market stall, dusty with desert sand: a village square
- `rm-stall` Market stall, grown over with moss: a village square
- `rb-stall` Market stall, burnt out: a village square
- `rs-genset` Generator on a trailer, under snow: power for lights, pumps or a camp
- `rd-genset` Generator on a trailer, dusty with desert sand: power for lights, pumps or a camp
- `rm-genset` Generator on a trailer, grown over with moss: power for lights, pumps or a camp
- `rb-genset` Generator on a trailer, burnt out: power for lights, pumps or a camp
- `rs-pipeline` Pipeline with a valve, 12 m, under snow: oil or water crossing the land; step or drive round it
- `rd-pipeline` Pipeline with a valve, 12 m, dusty with desert sand: oil or water crossing the land; step or drive round it
- `rm-pipeline` Pipeline with a valve, 12 m, grown over with moss: oil or water crossing the land; step or drive round it
- `rb-pipeline` Pipeline with a valve, 12 m, burnt out: oil or water crossing the land; step or drive round it
- `rs-flag` Flagpole on a stone foot, under snow: the parade ground of a base
- `rd-flag` Flagpole on a stone foot, dusty with desert sand: the parade ground of a base
- `rm-flag` Flagpole on a stone foot, grown over with moss: the parade ground of a base
- `rs-tent` Army tent, 5 x 6 m, under snow: a camp sleeps, eats or mends its wounded here
- `rd-tent` Army tent, 5 x 6 m, dusty with desert sand: a camp sleeps, eats or mends its wounded here
- `rm-tent` Army tent, 5 x 6 m, grown over with moss: a camp sleeps, eats or mends its wounded here
- `rb-tent` Army tent, 5 x 6 m, burnt out: a camp sleeps, eats or mends its wounded here
- `rs-workshop` Open vehicle workshop, 8 x 7 m, under snow: where tanks and trucks are mended; drive in at the front
- `rd-workshop` Open vehicle workshop, 8 x 7 m, dusty with desert sand: where tanks and trucks are mended; drive in at the front
- `rm-workshop` Open vehicle workshop, 8 x 7 m, grown over with moss: where tanks and trucks are mended; drive in at the front
- `rb-workshop` Open vehicle workshop, 8 x 7 m, burnt out: where tanks and trucks are mended; drive in at the front
- `rs-wagon` Goods wagon at the end of its line, 12 m, under snow: a railway brought the stores
- `rd-wagon` Goods wagon at the end of its line, 12 m, dusty with desert sand: a railway brought the stores
- `rm-wagon` Goods wagon at the end of its line, 12 m, grown over with moss: a railway brought the stores
- `rb-wagon` Goods wagon at the end of its line, 12 m, burnt out: a railway brought the stores
- `rs-tyres` Stacks of old tyres, under snow: by a garage; soft cover
- `rd-tyres` Stacks of old tyres, dusty with desert sand: by a garage; soft cover
- `rm-tyres` Stacks of old tyres, grown over with moss: by a garage; soft cover
- `rb-tyres` Stacks of old tyres, burnt out: by a garage; soft cover
- `rs-latrine` Two field toilets, under snow: every camp has them, at its edge
- `rd-latrine` Two field toilets, dusty with desert sand: every camp has them, at its edge
- `rm-latrine` Two field toilets, grown over with moss: every camp has them, at its edge
- `rb-latrine` Two field toilets, burnt out: every camp has them, at its edge
- `rs-cooler` Cooling unit with two fans, under snow: hums beside a power yard or a factory
- `rd-cooler` Cooling unit with two fans, dusty with desert sand: hums beside a power yard or a factory
- `rm-cooler` Cooling unit with two fans, grown over with moss: hums beside a power yard or a factory
- `rb-cooler` Cooling unit with two fans, burnt out: hums beside a power yard or a factory
- `rs-sawbench` Saw bench under a roof, under snow: a sawmill cuts its logs here
- `rd-sawbench` Saw bench under a roof, dusty with desert sand: a sawmill cuts its logs here
- `rm-sawbench` Saw bench under a roof, grown over with moss: a sawmill cuts its logs here
- `rb-sawbench` Saw bench under a roof, burnt out: a sawmill cuts its logs here
- `rs-notice` Notice board with a map, under snow: by a barracks or a gate
- `rd-notice` Notice board with a map, dusty with desert sand: by a barracks or a gate
- `rm-notice` Notice board with a map, grown over with moss: by a barracks or a gate
- `rb-notice` Notice board with a map, burnt out: by a barracks or a gate
- `rs-ammo` Ammunition store under earth and sandbags, under snow: kept low and away from the huts
- `rd-ammo` Ammunition store under earth and sandbags, dusty with desert sand: kept low and away from the huts
- `rm-ammo` Ammunition store under earth and sandbags, grown over with moss: kept low and away from the huts
- `rs-drumrack` Fuel drums on a rack, under snow: fuel for the vehicles
- `rd-drumrack` Fuel drums on a rack, dusty with desert sand: fuel for the vehicles
- `rm-drumrack` Fuel drums on a rack, grown over with moss: fuel for the vehicles
- `rb-drumrack` Fuel drums on a rack, burnt out: fuel for the vehicles
- `rs-flatbed` Loading ramp with crates, under snow: lorries back up to it
- `rd-flatbed` Loading ramp with crates, dusty with desert sand: lorries back up to it
- `rm-flatbed` Loading ramp with crates, grown over with moss: lorries back up to it
- `rs-guardrail` Steel guard rail, 6 m, under snow: on the outside of a ramp, a bend or a bridge head
- `rd-guardrail` Steel guard rail, 6 m, dusty with desert sand: on the outside of a ramp, a bend or a bridge head
- `rm-guardrail` Steel guard rail, 6 m, grown over with moss: on the outside of a ramp, a bend or a bridge head
- `rb-guardrail` Steel guard rail, 6 m, burnt out: on the outside of a ramp, a bend or a bridge head
- `rs-steepsign` Steep hill sign, under snow: at the foot and the top of a ramp
- `rd-steepsign` Steep hill sign, dusty with desert sand: at the foot and the top of a ramp
- `rm-steepsign` Steep hill sign, grown over with moss: at the foot and the top of a ramp
- `rb-steepsign` Steep hill sign, burnt out: at the foot and the top of a ramp
- `rs-gabion` Wall of rock-filled cages, 6 m, under snow: holds a bank up beside a ramp; good cover
- `rd-gabion` Wall of rock-filled cages, 6 m, dusty with desert sand: holds a bank up beside a ramp; good cover
- `rm-gabion` Wall of rock-filled cages, 6 m, grown over with moss: holds a bank up beside a ramp; good cover
- `rs-pillbox` Concrete pillbox, under snow: watches a bridge, a pass or a tunnel mouth
- `rd-pillbox` Concrete pillbox, dusty with desert sand: watches a bridge, a pass or a tunnel mouth
- `rm-pillbox` Concrete pillbox, grown over with moss: watches a bridge, a pass or a tunnel mouth
- `rs-kitchen` Field kitchen under a sheet, under snow: every camp eats; between the tents
- `rd-kitchen` Field kitchen under a sheet, dusty with desert sand: every camp eats; between the tents
- `rm-kitchen` Field kitchen under a sheet, grown over with moss: every camp eats; between the tents
- `rb-kitchen` Field kitchen under a sheet, burnt out: every camp eats; between the tents
- `rs-campfire` Fire ring with log seats, under snow: the middle of a camp
- `rd-campfire` Fire ring with log seats, dusty with desert sand: the middle of a camp
- `rm-campfire` Fire ring with log seats, grown over with moss: the middle of a camp
- `rb-campfire` Fire ring with log seats, burnt out: the middle of a camp
- `rs-woodpile` Split firewood under a small roof, under snow: by a hut or a camp where it is cold
- `rd-woodpile` Split firewood under a small roof, dusty with desert sand: by a hut or a camp where it is cold
- `rm-woodpile` Split firewood under a small roof, grown over with moss: by a hut or a camp where it is cold
- `rb-woodpile` Split firewood under a small roof, burnt out: by a hut or a camp where it is cold
- `rs-headframe` Pit head with its wheel, 9 m, under snow: over a mine shaft: seen from far off
- `rd-headframe` Pit head with its wheel, 9 m, dusty with desert sand: over a mine shaft: seen from far off
- `rm-headframe` Pit head with its wheel, 9 m, grown over with moss: over a mine shaft: seen from far off
- `rb-headframe` Pit head with its wheel, 9 m, burnt out: over a mine shaft: seen from far off
- `rs-orepile` Heap of broken rock, under snow: by a mine or a quarry; low cover
- `rd-orepile` Heap of broken rock, dusty with desert sand: by a mine or a quarry; low cover
- `rm-orepile` Heap of broken rock, grown over with moss: by a mine or a quarry; low cover
- `rs-jetfan` Tunnel fan on a stand, under snow: blows the fumes out of a long tunnel
- `rd-jetfan` Tunnel fan on a stand, dusty with desert sand: blows the fumes out of a long tunnel
- `rm-jetfan` Tunnel fan on a stand, grown over with moss: blows the fumes out of a long tunnel
- `rb-jetfan` Tunnel fan on a stand, burnt out: blows the fumes out of a long tunnel
- `rs-rack` Steel shelf with stores, 4 m, under snow: along the wall of a cave store or a tunnel
- `rd-rack` Steel shelf with stores, 4 m, dusty with desert sand: along the wall of a cave store or a tunnel
- `rm-rack` Steel shelf with stores, 4 m, grown over with moss: along the wall of a cave store or a tunnel
- `rb-rack` Steel shelf with stores, 4 m, burnt out: along the wall of a cave store or a tunnel
- `rs-steps` Steel steps to a platform, under snow: against a bank, a tank or a cave wall: soldiers can stand on top
- `rd-steps` Steel steps to a platform, dusty with desert sand: against a bank, a tank or a cave wall: soldiers can stand on top
- `rm-steps` Steel steps to a platform, grown over with moss: against a bank, a tank or a cave wall: soldiers can stand on top
- `rb-steps` Steel steps to a platform, burnt out: against a bank, a tank or a cave wall: soldiers can stand on top
- `rs-barricade` Barricade of logs and stakes, 5 m, under snow: closes half a road; quick cover
- `rd-barricade` Barricade of logs and stakes, 5 m, dusty with desert sand: closes half a road; quick cover
- `rm-barricade` Barricade of logs and stakes, 5 m, grown over with moss: closes half a road; quick cover
- `rb-barricade` Barricade of logs and stakes, 5 m, burnt out: closes half a road; quick cover
- `rs-hedgehog` Three steel tank traps, under snow: in front of a gate or a tunnel, beside the road
- `rd-hedgehog` Three steel tank traps, dusty with desert sand: in front of a gate or a tunnel, beside the road
- `rm-hedgehog` Three steel tank traps, grown over with moss: in front of a gate or a tunnel, beside the road
- `rb-hedgehog` Three steel tank traps, burnt out: in front of a gate or a tunnel, beside the road
- `rs-teeth` Row of concrete teeth, under snow: an old defence line across open ground
- `rd-teeth` Row of concrete teeth, dusty with desert sand: an old defence line across open ground
- `rm-teeth` Row of concrete teeth, grown over with moss: an old defence line across open ground
- `rs-gunpit` Round sandbag pit with a mortar, under snow: behind a camp or on a rise
- `rd-gunpit` Round sandbag pit with a mortar, dusty with desert sand: behind a camp or on a rise
- `rm-gunpit` Round sandbag pit with a mortar, grown over with moss: behind a camp or on a rise
- `rb-gunpit` Round sandbag pit with a mortar, burnt out: behind a camp or on a rise
- `rs-ruinwall` Broken corner of a house, under snow: all that a shell left standing; good cover
- `rd-ruinwall` Broken corner of a house, dusty with desert sand: all that a shell left standing; good cover
- `rm-ruinwall` Broken corner of a house, grown over with moss: all that a shell left standing; good cover
- `rs-chimney` Chimney of a burnt house, under snow: where a village stood
- `rd-chimney` Chimney of a burnt house, dusty with desert sand: where a village stood
- `rm-chimney` Chimney of a burnt house, grown over with moss: where a village stood
- `rs-greenhouse` Greenhouse, 4 x 6 m, under snow: behind a farm; plants inside
- `rd-greenhouse` Greenhouse, 4 x 6 m, dusty with desert sand: behind a farm; plants inside
- `rm-greenhouse` Greenhouse, 4 x 6 m, grown over with moss: behind a farm; plants inside
- `rs-phonebox` Telephone box, under snow: on a street corner
- `rd-phonebox` Telephone box, dusty with desert sand: on a street corner
- `rm-phonebox` Telephone box, grown over with moss: on a street corner
- `rb-phonebox` Telephone box, burnt out: on a street corner
- `rs-swings` Playground swings, under snow: a village green or behind houses
- `rd-swings` Playground swings, dusty with desert sand: a village green or behind houses
- `rm-swings` Playground swings, grown over with moss: a village green or behind houses
- `rb-swings` Playground swings, burnt out: a village green or behind houses
- `rs-boat` Rowing boat on trestles, under snow: by water, or waiting for paint
- `rd-boat` Rowing boat on trestles, dusty with desert sand: by water, or waiting for paint
- `rm-boat` Rowing boat on trestles, grown over with moss: by water, or waiting for paint
- `rb-boat` Rowing boat on trestles, burnt out: by water, or waiting for paint
- `rs-trailer` Farm trailer with hay, under snow: left in a field or a yard
- `rd-trailer` Farm trailer with hay, dusty with desert sand: left in a field or a yard
- `rm-trailer` Farm trailer with hay, grown over with moss: left in a field or a yard
- `rb-trailer` Farm trailer with hay, burnt out: left in a field or a yard
- `rs-trough` Water trough with a hand pump, under snow: where animals drink
- `rd-trough` Water trough with a hand pump, dusty with desert sand: where animals drink
- `rm-trough` Water trough with a hand pump, grown over with moss: where animals drink
- `rs-hives` Four bee hives, under snow: at the edge of a field or an orchard
- `rd-hives` Four bee hives, dusty with desert sand: at the edge of a field or an orchard
- `rm-hives` Four bee hives, grown over with moss: at the edge of a field or an orchard
- `rb-hives` Four bee hives, burnt out: at the edge of a field or an orchard
- `rs-coop` Hen house with its ramp, under snow: a farm yard
- `rd-coop` Hen house with its ramp, dusty with desert sand: a farm yard
- `rm-coop` Hen house with its ramp, grown over with moss: a farm yard
- `rb-coop` Hen house with its ramp, burnt out: a farm yard
- `rs-pumphouse` Small brick pump house, under snow: by water, a well or a pipeline
- `rd-pumphouse` Small brick pump house, dusty with desert sand: by water, a well or a pipeline
- `rm-pumphouse` Small brick pump house, grown over with moss: by water, a well or a pipeline
- `rb-pumphouse` Small brick pump house, burnt out: by water, a well or a pipeline
- `rs-dumpster` Large rubbish bin, under snow: behind shops and flats
- `rd-dumpster` Large rubbish bin, dusty with desert sand: behind shops and flats
- `rm-dumpster` Large rubbish bin, grown over with moss: behind shops and flats
- `rb-dumpster` Large rubbish bin, burnt out: behind shops and flats
- `rs-monument` Stone memorial, under snow: the middle of a square or a village
- `rd-monument` Stone memorial, dusty with desert sand: the middle of a square or a village
- `rm-monument` Stone memorial, grown over with moss: the middle of a square or a village
- `rs-hangar` Open drive-through hangar, 9 x 10 m, under snow: a tank or an aircraft stands under it
- `rd-hangar` Open drive-through hangar, 9 x 10 m, dusty with desert sand: a tank or an aircraft stands under it
- `rm-hangar` Open drive-through hangar, 9 x 10 m, grown over with moss: a tank or an aircraft stands under it
- `rb-hangar` Open drive-through hangar, 9 x 10 m, burnt out: a tank or an aircraft stands under it
- `rs-tripod` Lifting tripod with a chain, under snow: over a hole, an engine or a load
- `rd-tripod` Lifting tripod with a chain, dusty with desert sand: over a hole, an engine or a load
- `rm-tripod` Lifting tripod with a chain, grown over with moss: over a hole, an engine or a load
- `rb-tripod` Lifting tripod with a chain, burnt out: over a hole, an engine or a load
- `rs-sledge` Cargo sledge, under snow: moves stores over snow
- `rd-sledge` Cargo sledge, dusty with desert sand: moves stores over snow
- `rm-sledge` Cargo sledge, grown over with moss: moves stores over snow
- `rb-sledge` Cargo sledge, burnt out: moves stores over snow
- `rs-planks` Stack of sawn planks, under snow: a saw mill, a building site or a mine
- `rd-planks` Stack of sawn planks, dusty with desert sand: a saw mill, a building site or a mine
- `rm-planks` Stack of sawn planks, grown over with moss: a saw mill, a building site or a mine
- `rb-planks` Stack of sawn planks, burnt out: a saw mill, a building site or a mine
