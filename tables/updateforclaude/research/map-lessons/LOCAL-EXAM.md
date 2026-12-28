# Fixed local AI exam

Updated 2026-12-04T04:21:06.848Z

Held-out correct/eligible cases, baseline → candidate. Errors count as wrong. n/a means the installed model lacks vision. Mean seconds are shown per variant for completed held-out requests, including model loading and request time.

Kit items use owner play-test decisions applied to proposed verdicts. The trial kit file has no signed verdicts. VISION-COMPARE.md keeps the historical filename-based 35-image run.

| Host | Model | Picture | Texture | Kit contradiction | Map tool | Mean seconds | Errors |
|---|---|---:|---:|---:|---:|---:|---|
| mac | gemma4:12b | 0/3 → 0/3 | 0/3 → 0/3 | 0/3 → 0/3 | 0/3 → 0/3 | — → — | 32 |
| mac | gpt-oss:20b | n/a → n/a | n/a → n/a | 0/3 → 0/3 | 0/3 → 0/3 | — → — | 16 |
| mac | qwen2.5-coder:14b | n/a → n/a | n/a → n/a | 0/3 → 0/3 | 0/3 → 0/3 | — → — | 16 |
| mac | qwen3-vl:8b | 0/3 → 2/3 | 1/3 → 0/3 | 0/3 → 0/3 | 0/3 → 0/3 | 27.58 → 27.04 | 29 |
| mac | qwen3-vl:8b-instruct | 3/3 → 3/3 | 1/3 → 1/3 | 3/3 → 3/3 | 3/3 → 3/3 | 3.69 → 3.36 | 1 |
| mac | qwen3:14b | n/a → n/a | n/a → n/a | 0/3 → 0/3 | 0/3 → 0/3 | — → — | 16 |
| mac | qwen3:4b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 1/3 → 3/3 | 11.62 → 25.15 | 0 |
| mac | qwen3:4b-omb-64k | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 1/3 → 3/3 | 4.71 → 2.35 | 1 |
| the-pc | gemma4:12b | 2/3 → 2/3 | 3/3 → 2/3 | 3/3 → 3/3 | 3/3 → 3/3 | 1.66 → 1.96 | 0 |
| the-pc | gpt-oss:20b | n/a → n/a | n/a → n/a | 1/3 → 2/3 | 0/3 → 1/3 | 12.84 → 18.33 | 11 |
| the-pc | qwen2.5-coder:14b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 2/3 → 3/3 | 16.61 → 11.22 | 0 |
| the-pc | qwen2.5-coder:7b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 3/3 → 3/3 | 1.35 → 1.41 | 0 |
| the-pc | qwen2.5vl:7b | 3/3 → 2/3 | 1/3 → 1/3 | 3/3 → 3/3 | 2/3 → 3/3 | 1.43 → 7.62 | 0 |
| the-pc | qwen3-coder:30b | n/a → n/a | n/a → n/a | 2/3 → 3/3 | 3/3 → 3/3 | 17.94 → 20.64 | 1 |
| the-pc | qwen3-vl:8b | 2/3 → 1/3 | 1/3 → 1/3 | 0/3 → 0/3 | 0/3 → 0/3 | 4.12 → 4.39 | 26 |
| the-pc | qwen3:14b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 3/3 → 3/3 | 17.09 → 16.91 | 0 |
| the-pc | qwen3:4b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 1/3 → 3/3 | 4.18 → 1.48 | 0 |
| the-server | qwen3:1.7b | n/a → n/a | n/a → n/a | 2/3 → 3/3 | 1/3 → 2/3 | 1.93 → 2.45 | 0 |
| the-server | qwen3:4b | n/a → n/a | n/a → n/a | 3/3 → 3/3 | 1/3 → 3/3 | 4.25 → 5.23 | 0 |

## Complete held-out gains

- mac / qwen3:4b, tool improved from 1 to 3 of 3.
- mac / qwen3:4b-omb-64k, tool improved from 1 to 3 of 3.
- the-pc / qwen2.5-coder:14b, tool improved from 2 to 3 of 3.
- the-pc / qwen2.5vl:7b, tool improved from 2 to 3 of 3.
- the-pc / qwen3-coder:30b, kit improved from 2 to 3 of 3.
- the-pc / qwen3:4b, tool improved from 1 to 3 of 3.
- the-server / qwen3:1.7b, kit improved from 2 to 3 of 3.
- the-server / qwen3:1.7b, tool improved from 1 to 2 of 3.
- the-server / qwen3:4b, tool improved from 1 to 3 of 3.

These comparisons test the exam variants. Production defaults require a paired check of the production task.
