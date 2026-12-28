# Local vision models on the same 24 pictures

Current eligible rendered manifests; category truth is limited to plainly named models. Category is not use accuracy. Small sample; guide, not proof.

| model | right | failed requests | seconds per picture |
|---|---:|---:|---:|
| gemma4:12b | 13 of 24 | 0 | 1 |

## gemma4:12b mistakes
- dsp_gtcrys: pipe or machinery (cactus)
- dsp_lit_fixt: furniture or equipment (light fixture)
- dsp_lit_fixt1: furniture or equipment (light fixture)
- dsp_lit_fixt2: furniture or equipment (portal)
- dsp_lit_fixt3: structure (skylight)
- dsp_metdrum03: light (fuel tank)
- dsp_palletbox2: furniture or equipment (wooden crate)
- dsp_rock3: structure (stone pillar)
- vdx_nod_buggy: light (armored vehicle)
- vdx_nod_ltank: tree or plant (armored vehicle)
- vdx_nod_truck: light (truck)

## Historical comparison (superseded sample)
The prior fixed 35-picture run is retained as history: gemma4:12b 22/35 (0 failed); qwen3-vl:8b 14/35 (1 failed). Eleven items from that sample do not have current eligible render manifests, so those scores are not directly comparable with the current 24-picture sample.


## Supersession
The prior table is retained as history, not directly comparable across sample sizes. Per-item journals remain unchanged. Owner labels, when present, take precedence.

Qwen3-vl:8b refresh was attempted against the same images, but local image inference did not complete. Its historical 14/35 result is retained and not superseded.
