# DEAD SIGNAL

Top-down post-apocalyptic survival game for the browser (Yandex Games first, other portals through a small adapter layer).
Plain HTML5 Canvas + vanilla JS, no build step, no external assets: every sprite, tile and sound is generated in code at boot.
Fonts: Rubik and Tiny5 (SIL OFL, see `fonts/`).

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

## Controls
PC: WASD / arrows move, Shift run, Space or left click attack (click aims), E interact, 1-8 / wheel / Q hotbar,
I or Tab inventory, J journal, B bestiary, M mute, Esc pause.
Mobile: left joystick (push to the edge to run), attack button (hold to keep swinging/shooting), E button; the HUD is tap-driven.

## Code layout (load order = `index.html`)
```
js/engine/   util.js (canvas + drawing helpers, RNG, noise, style switch), audio.js (procedural sound engine)
js/data/     items.js (40 items, 4 rarities, loot tables), quests.js (20 quests), enemies.js (stats), strings.js (RU/EN text, names)
js/art/      procedural sprites: characters, beasts, environment, camp, item icons; style.js (bloom); pixel variants
js/platform/ platform.js – the only place that talks to a portal SDK (Yandex v2 adapter + local stub). See docs/SDK.md
js/world/    gen.js (pure functions of seed+position: roads, rivers/lakes, biomes, villages, sites), chunks.js (512-unit chunks:
             props, collision, spawns), ground.js (chunk ground painter), interiors.js (house / cave scenes)
js/game/     state.js (G, inventory), scene.js (spawning, scene switching), player.js (movement, combat), ai.js (enemy AI),
             interact.js (doors, loot, fishing, garden, traders), quests.js, survival.js (hunger, death, revive, new game),
             save.js (local + cloud autosave), update.js (main update, chunk streaming)
js/render/   render.js (camera, depth-sorted world, lighting, glow, death animations), pixel.js (pixel-style conversion)
js/ui/       ui.js (DOM HUD, modals, menu, death screen)
js/main.js   boot, loop, input
```

## Adding content
* Item: add an entry to `ITEMS` in `js/data/items.js` and an icon painter to `ICON_DRAW` (`js/art/art_items*.js`).
* Quest: add to `QUESTS` in `js/data/quests.js` (types: kill, fish, water, feed, bring, harvest, gather, clear).
* Enemy: stats in `js/data/enemies.js`, sprite in `js/art/art_beasts.js` / `art_chars.js`, spawn rules in `js/world/chunks.js` (`wildSpawns`, sites).

## Yandex build
`tools/build-yandex.sh` → `dead-signal-yandex.zip` with `index.html` at the root (upload it as the game archive).
In the Yandex console create a leaderboard with the technical name **`kills`**.

## Milestone 2 additions
- Main story "Мёртвый сигнал / Dead Signal" (`js/game/story.js`): walkie-talkie → 2 batteries → 3 antenna parts (bandit camps, caves, bosses) → start the radio tower (fixed per world seed) → hold it through 3 waves → epilogue; endless play continues.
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
