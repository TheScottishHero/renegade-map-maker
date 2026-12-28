# What the two city maps teach us

## Stock C&C City

The stock terrain groups buildings, streets, base floors, barriers and underground pieces into large meshes. The breakdown counts only six meshes in its main building group and 19 in its skyscraper group. A building mesh can contain a whole frontage, so these counts are useful for understanding how the map is assembled. The streets are broken into 13 large road meshes. Sandbag runs, barricades and hedgehogs divide the wide ground into shorter crossings. There are 45 lamp meshes with a typical nearest-neighbour distance of 36 m. The underground meshes and their separate lights give the lower route a distinct look.

The terrain references `cc_road2` and `cc_road3` for roads, `cc_rdsign` for markings, `cc_conc1` through `cc_conc4` for concrete, and `cc_bldg1` through `cc_bldg4` for building surfaces. It also references the `mp_city+` numbered baked light textures, `emp_bags` for cover, and materials such as `ref_cemnt` alongside the faction building textures.

## Metropolis

Metropolis breaks the frontage into smaller buildings with room for alleys. The breakdown groups 22 buildings, typically about 40 m wide and 30 m deep, with heights from about 10 to 34 m. The typical footprint gap is about 16 m. Its 58 lamp meshes are typically around 28 m apart. The street pictures show ribbon windows, darker ground floors, pavement and railings along the canal. Manholes, signals, power lines, graffiti and air conditioners make particular parts of the street recognizable.

The Metropolis terrain references `ack_road`, `ack_dtconcrete`, `ack_ltconcrete`, `ack_glass`, `ack_glass1`, `ack_glass2` and `cc_bldg2`. These are names read from the terrain file. Some surfaces combine several layers.

## How the builder uses those measurements

The city profile lays out several parallel avenues and connecting side streets on paved ground. Street Lab sizes the facades, leaves alleys and positions lamps behind the curb. The terrain maker reuses the stock road, concrete and facade materials over new geometry. Sandbags, desks, desk chairs and filing cabinets come from the existing prop library. The populated office opens onto the sidewalk, with furniture against the sides to leave a clear entrance.

Both teams get the same street layout and furnishings. The road layout leaves room for the faction compounds and the central service underpass. That underpass uses the builder's existing ramp and tunnel mesh. The source layouts and street measurements are in `city/LAYOUT.md` and `metropolis/LAYOUT.md`.
