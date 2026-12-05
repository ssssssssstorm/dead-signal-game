# Platform layer — YouTube Playables build (branch `playables`)

This branch is the YouTube Playables port of PG WORLD v1.18.15 (label `v1.18.15-yt`).
The Yandex build lives on `main` and is not affected.

Everything platform-specific is in `js/platform/platform.js`:

* `index.html` loads `https://www.youtube.com/game_api/v1` before any game code.
* `PLATFORM.firstFrame()` → `ytgame.game.firstFrameReady()` once the loading screen is painted;
  `PLATFORM.ready()` → `ytgame.game.gameReady()` once the main menu is interactive.
* **Persistence** — `PGSTORE` (in-memory `getItem/setItem/removeItem`) holds the game save and all preferences.
  The whole store is one JSON string `{"v":"pgw-yt-1","kv":{...}}` written with `ytgame.game.saveData`
  (coalesced to one write per ~5 s, immediately on milestones and on `onPause`). Nothing is written before
  `loadData` has resolved; the string is checked to be well-formed and < 3 MiB. Empty / broken / unknown data → new game.
  The language is never stored. No `localStorage` / `sessionStorage` anywhere.
* **Language** — only `ytgame.system.getLanguage()`: ru, be, kk, uk, uz → Russian, everything else → English.
* **Audio** — `isAudioEnabled()` / `onAudioEnabledChange` drive `UI.muted`; when YouTube mute is on the AudioContext
  is suspended and no in-game control can resume it. No overall mute button in the game (music toggle only).
* **Pause** — `onPause`: save is flushed, the main loop, cutscene loops, audio and input stop. `onResume` restarts them.
  No Page Visibility API, no blur / pagehide handlers.
* **Ads** — `showInterstitial()` → `ytgame.ads.requestInterstitialAd()` (death → restart, after a finished mini-game,
  at most once per 65 s); `showRewarded(id)` → `ytgame.ads.requestRewardedAd(id)`, reward only on `true`.
  Reward IDs: `pgw-revive-full-hp`, `pgw-bonus-coins`, `pgw-bonus-medkit`, `pgw-teleport-home`, `pgw-wheel-extra-spin`.
  Any failure → "ad unavailable" toast, the game continues.
* No leaderboard, no payments, no external links or network calls.

Build: `tools/build-playables.sh [out.zip]` — index.html at the zip root; checks file names, sizes and forbidden APIs.
