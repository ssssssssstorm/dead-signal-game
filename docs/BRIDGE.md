# Playgama Bridge build (CrazyGames + GameDistribution) — branch `bridge`

One build, one SDK: [Playgama Bridge](https://wiki.playgama.com/playgama) picks the portal at runtime (CrazyGames, GameDistribution, and others) and loads that portal's own SDK itself.

```
sh tools/build-bridge.sh [out.zip] [unpacked-dir]     # default: pg-world-bridge.zip + dist/bridge
node tools/bridge-test.js dist/bridge [boot|lang|play|ads|pause|persist|fallback|all]   # headless checks against Bridge's mock platform
```

* Version label: `v1.18.20-pg` (`GAME_VER` in js/ui/ui.js, `ld-ver` in index.html).
* Bridge file: tools/bridge/playgama-bridge.js (release v2.5.1) + tools/bridge/playgama-bridge-config.json (**GameDistribution game id** under `platforms.game_distribution.gameId`). Both end up next to index.html in the zip.
* Startup order (Bridge requirement): `playgama-bridge.js` is the first script in `<head>` → `js/platform/bridge_boot.js` runs `bridge.initialize()`, reads the progress with one `bridge.storage.get`, then loads the game scripts (list written into index.html by the build as `window.PGW_SCRIPTS`), reports loading progress, and `js/platform/bridge_adapter.js` sends `game_ready` after the first playable frame.
* Saves: the build rewrites every `localStorage` in the game files to `PGW_STORE` (in-memory map persisted as one Bridge key `pgw`, written at most every ~8 s and on pause / page hide). Only if Bridge cannot start does it fall back to the browser's storage.
* Ads: interstitials at the game's existing points (death → restart, after a minigame, after the final credits) and rewarded ads (+50 coins, «Домой», revive, wheel) go through `bridge.advertisement`. The game has no own interstitial timer in this build (Bridge spaces them). A reward is given only when the rewarded state is `rewarded`. Rewarded buttons are hidden where the portal has no rewarded ads.
* Pause / mute: Bridge `PAUSE_STATE_CHANGED` / `AUDIO_STATE_CHANGED` and the ad's opened/closed states are combined; the game stops and the audio context is suspended while any reason holds.
* Language: `bridge.platform.language` (ru/be/kk/uk/uz… → Russian, everything else → English; English when unknown). A language chosen in settings wins.
* The Yandex adapter is removed from platform.js on this branch; nothing Yandex or YouTube ships in the archive.
* Updating to a new game version: `git merge main` into `bridge` (only the version label lines conflict), rebuild, rerun the tests.
