# Adding to the package and uploading it

Everything can grow: build scripts, presets, rules, textures, guides. Where each goes: `guides/ADDING-THINGS.md`.

| New | Folder |
|---|---|
| A build, check or review script | `source/tools/renegade-builder/`, with a test beside it: `<name>.test.mjs` |
| A command of `map.mjs` | `source/tools/map-studio/`, called from `studio.mjs`, and one line in `CAN-DO.md` |
| The layout of a map worth keeping as an example | `git add -f source/tools/renegade-builder/designs/<name>.design.json` |
| Presets, rules, textures, guides | the folder of that name |

## Every time

1. `node map.mjs ready`: no game files, nothing private, no broken JSON. `ok` must be true.
2. `node map.mjs test`, and `node map.mjs test tools` after a change to a script.
3. Make one map and look at its pictures.
4. Write one line in `CHANGELOG.md`.
5. Upload:

       git add -A
       git commit -m "what is new"
       git push

An AI asks the person before step 5.

## A version that stays as it is

A release is a fixed copy people can download. The folder can go on changing without touching it.

       node map.mjs pack
       gh release create v1.1.0 output/renegade-map-maker.zip --title "1.1.0" --notes "what is new"

First number: something old stops working. Second: something new. Third: a repair.

## Getting the newest

`git pull`, then `node map.mjs setup`. Your `config.json`, your game data and your maps stay.

## The guide for people

`START-HERE.pdf` is printed from `guides/start-here.html`. New themes, structures or objects: `node source/tools/map-studio/catalogue-data.mjs` lists what is in stock now. Bring the catalogue in the `.html` up to date with it, open it in Chrome and print it as a PDF (no headers and footers of the browser, background graphics on).
