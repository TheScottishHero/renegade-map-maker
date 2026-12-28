# What we measure

Made by tools/map-lab/metrics.mjs; change it there. Measured from level files, not play-tested.
Data: dataset-props-measured.jsonl (one line per prop), map-measures.json, model-norms.json (usual values per model).
Check a map: node tools/map-lab/metrics.mjs check <map> (warnings, not failures).

## Per prop
| field | unit | what it is | how to use it |
|---|---|---|---|
| size | m {w,l,h} | model bounding box | only place where it fits: width under the room width, height under the headroom |
| where | text | outdoors / under cover / indoors / tunnel or underground | keep indoor models indoors and trees outdoors |
| headroomM | m or null | distance to the first surface overhead (null = open sky) | must exceed the model height |
| wallM | m or null | nearest steep surface at chest height within 10 m | low value = placed against a wall or cliff |
| sidesClosed | 0-8 | directions with a wall within 10 m | 5 or more with a roof counts as indoors |
| widthM | m or null | narrowest wall-to-wall distance through the spot (up to 25 m each way) | leave room to pass; vehicles need more than infantry |
| viewM | m, capped 50 | longest clear line at eye height | long view = needs cover; short view = already sheltered |
| aboveMapMiddleM | m | height against the middle ground level | high or low ground |
| floorGapM | m or null | model origin minus the surface below | far from the usual value = floating or sunk |
| slopeDeg | degrees or null | slope of the surface below | do not put upright objects on steeper ground than usual |
| groundTexture | name or null | texture of the surface below | which ground the object belongs on |
| groundMaterialStatus | text | supporting-surface and catalogue coverage category | coverage |
| groundTextureSource | object or null | shared name or map-local packaged texture | provenance |
| groundMaterialInference | object or null | unverified vision material with model | review only |
| groundMaterial | text or null | material of that texture from the game catalogue | theme matching |
| groupSize | count | props in the same 6 m group | size of kit to copy |
| nearestPropM | m or null | distance to the closest other prop | spacing inside a group; avoid overlap |
| propsWithin8m | count | other props within 8 m | single object or part of a cluster |
| toBaseM | m or null | distance to the nearer base centre | base dressing or field dressing |
| baseTeam | GDI / Nod / null | which base is nearer | team styling and balance between sides |
| offRouteM | m or null | distance from the straight line between the bases (not the real path) | near the line = likely combat cover |
| alongRoutePct | 0-100 or null | position along that line, 0 = GDI end, 100 = Nod end | check both halves get similar cover |

## Per map
| field | unit | what it is | how to use it |
|---|---|---|---|
| heightRangeM | m | spread of ground height (2nd to 98th percent) | flat or hilly |
| extentM | m {x,y} | size of the level geometry | compare map scale |
| baseGround | object | per-team sampled elevation, sample counts and missing footprints | coverage of base ground |
| baseHeightDifferenceM | m or null | absolute difference between adequately sampled team ground heights | base elevation comparison |
| baseApartM | m or null | distance between base centres | travel time; ours is far longer than the HD maps |
| props | count | props measured | density |
| indoorPct | percent | props roofed or indoors | how much of the dressing is inside |
| sidePropRatio | 0-1 or null | smaller team side props divided by larger | 1 = even dressing, low = one side bare |
