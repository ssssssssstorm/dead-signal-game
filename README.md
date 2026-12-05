# PG WORLD

Top-down post-apocalyptic survival game (**PG WORLD**) for the browser. **This branch (`playables`) is the YouTube Playables build** (`v1.18.15-yt`); the Yandex Games build is on `main`. The GitHub repo and Render URLs still use the earlier project name `dead-signal-game`.
Plain HTML5 Canvas + vanilla JS, no build step. Sprites, tiles, music and most sounds are generated in code at boot; the only files are the CC0 gunshot recordings in `sfx/guns/` (see LICENSES.md).
Fonts: Rubik, Tiny5, Oswald and Caveat (all SIL OFL, no Reserved Font Names; see `fonts/`).

## Run locally
Any static server from the repo root, e.g. `python3 -m http.server 8080`, then open http://localhost:8080/.
(`file://` also works in Chrome with `--allow-file-access-from-files`.)

Useful URL flags:

| flag | effect |
|---|---|
| `?style=pixel` | pixel-art look (default is the smooth style) |
| `?lang=ru` / `?lang=en` | force language (otherwise portal language → saved choice → browser) |
| `?new` | ignore the save, start a new world · `?seed=123` fixed world seed |
| `?play` | skip the menu |
| `?fps=1` | FPS / frame-time overlay · `?res=0.8` pin the render scale |
| `?platform=local` | force the SDK stub (simulated ads) |
| `?touch` | force touch controls on desktop |
| `?wx=rain` / `fog` / `storm` / `clear` | force the weather (otherwise a per-seed daily plan) |

## Controls
PC: WASD / arrows move, Shift run, Space or left click attack (click aims), E interact, 1-8 / wheel / Q hotbar,
I or Tab inventory, J journal, B bestiary, M mute, Esc pause.
Mobile: left joystick (push to the edge to run), attack button (hold to keep swinging/shooting), E button; the HUD is tap-driven.

## Code layout (load order = `index.html`)
```
js/engine/   util.js (canvas + drawing helpers, RNG, noise, style switch), audio.js (procedural sound engine)
js/data/     items.js (40 items, 4 rarities, loot tables), quests.js (20 quests), enemies.js (stats), strings.js (RU/EN text, names)
js/art/      procedural sprites: characters, beasts, environment, camp, props (poles, signs, junk), item icons; style.js (bloom); pixel variants
js/platform/ platform.js – the only place that talks to the YouTube Playables SDK (ytgame) + PGSTORE save store. See docs/SDK.md
js/world/    gen.js (pure functions of seed+position: roads, rivers/lakes, biomes, villages, sites), chunks.js (512-unit chunks:
             props, collision, spawns), ground.js (chunk ground painter), interiors.js (house / cave scenes)
js/game/     state.js (G, inventory), scene.js (spawning, scene switching), player.js (movement, combat), ai.js (enemy AI),
             interact.js (doors, loot, fishing, garden, traders), quests.js, survival.js (hunger, death, revive, new game),
             save.js (local + cloud autosave), update.js (main update, chunk streaming)
js/render/   render.js (camera, depth-sorted world, lighting, glow, death animations), ambient.js (wind, weather, crows, butterflies,
             motes, footprints, fish, wires), pixel.js (pixel-style conversion)
js/ui/       icons.js (stencil SVG icon set + emoji→icon swap), kit.js (field-kit textures, menu oscilloscope), ui.js (DOM HUD, modals, menu, death screen)
css/         ui.css (the field-kit skin; see docs/UI_STYLE.md), ui_pixel.css (pixel-style font override)
js/main.js   boot, loop, input
```

## Adding content
* Item: add an entry to `ITEMS` in `js/data/items.js` and an icon painter to `ICON_DRAW` (`js/art/art_items*.js`).
* Quest: add to `QUESTS` in `js/data/quests.js` (types: kill, fish, water, feed, bring, harvest, gather, clear).
* Enemy: stats in `js/data/enemies.js`, sprite in `js/art/art_beasts.js` / `art_chars.js`, spawn rules in `js/world/chunks.js` (`wildSpawns`, sites).

## YouTube Playables build
`tools/build-playables.sh` → `pg-world-playables.zip` with `index.html` at the root (upload it in the YouTube Playables developer portal).

## Milestone 2 additions
- Main story quest "Мёртвый сигнал / Dead Signal" (plot title, not the game name; `js/game/story.js`): walkie-talkie → 2 batteries → 3 antenna parts (bandit camps, caves, bosses) → start the radio tower (fixed per world seed) → hold it through 3 waves → epilogue; endless play continues.
- Survivor rank: XP from kills, quests and story steps; each rank gives +10 max HP and +5% damage.
- Boss phases and telegraphed attacks (`js/game/boss.js`), fishing timing mini-game, 3 trader types, 9 interior themes.
- Video recorder for the milestone: `SHOTS=dir node tools/rec_m2.js out.mp4`.

## Milestone 3 additions
- Home cabin next to the start (`js/game/base.js`): bed (sleep 19:00–05:00 → 07:00, full heal, cloud save), stash (12 → 24 slots), workbench with 8 recipes (bandage, 9mm ammo, bear trap, medkit, stew; tier II: 5.45 ammo, spiked bat, body armor) and 3 home upgrades (garden, big stash, workbench II).
- Bear traps: placeable outdoors (max 6), 45 damage + root.
- Long sessions (`js/game/achieve.js`): threat grows from day 3 to day 20 (elite enemies with gold HP bars, extra pack members, more night roamers); loot rarity rises with distance from the start; 20 lifetime achievements (+25 coins each) with a journal tab.
- Radio tower is now 120–220 m from the start, has a supply cache, and the camera lifts to frame it.
- Tiny5 (OFL, no reserved name) is patched: wider lowercase "ю" for the pixel style.
- Tools: `node tools/check-strings.js` (RU/EN key check), `SHOTS=dir node tools/rec_m3.js out.mp4` (milestone video).

## Milestone 4 additions (visual pass)
- New UI art direction **"Field kit"**: olive webbing + gunmetal frames, masking-tape stencil labels (Oswald), handwritten notebook (Caveat), amber radio-receiver HUD clock with weather glyph, brass compass, pouch hotbar with rarity tabs, telex toasts, Polaroid dialog portraits, embroidered achievement patches, "signal lost" death screen, oscilloscope main menu. 50+ stencil SVG icons replace emoji everywhere. Style guide: `docs/UI_STYLE.md`.
- Living world (`js/render/ambient.js`): travelling wind gusts that bend grass/bushes/trees (and part around the player), blown leaves, crows that take off when you come close / shoot, butterflies by day, flies over corpses, dust motes, footprints and wet steps, splashes in puddles and shallows, jumping fish, chimney smoke from lived-in houses, per-seed weather (morning fog, rain, thunderstorms with lightning) with rain/thunder/crow/wing sounds.
- Detail: utility poles with sagging, swaying wires (some broken), rusty road signs with bullet holes, kilometre posts, roadside junk (tyres, drums, scrap, mattresses, cones…), extra wildflowers, puddles, litter, tyre tracks, potholes, oil stains, crumbling asphalt edges, boarded-up abandoned houses, dirt/moss/stains on facades, cracked windshields and dents on wrecks, secondary motion on all characters (lean, step bob, breathing, hit squash).
- Performance: everything is baked once or drawn as batched paths; particle/ambient budgets drop with the adaptive render scale; no filters or shadowBlur.
