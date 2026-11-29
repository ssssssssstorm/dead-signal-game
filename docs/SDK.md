# Platform SDKs

The game never calls a portal SDK directly. Everything goes through the global `PLATFORM` object
(`js/platform/platform.js`), chosen once at boot by `platformInit()`:

1. `?platform=<name>` in the URL, if an adapter with that name exists;
2. otherwise `yandex` if `window.YaGames` exists (the `<script src="/sdk.js">` in `index.html` only resolves on Yandex hosting);
3. otherwise `local` – a stub with simulated ads and a localStorage leaderboard.

If an adapter's `init()` throws or times out (15 s when `YaGames` is present, otherwise 6 s) the game falls back to `local`, so it always starts. On Yandex hosting the first timeout is retried once before that fallback, so a slow `YaGames.init()` does not silently drop real ads.

## Interface

| method | when the game calls it | notes |
|---|---|---|
| `init()` → Promise | once, before anything else | load / init the SDK, get the player |
| `ready()` | after assets are baked and the world is generated | Yandex: `LoadingAPI.ready()` |
| `gameplayStart()` / `gameplayStop()` | leaving / entering menu, full-screen modals, death, and immediately around every ad | Yandex: `GameplayAPI` |
| `showInterstitial()` → Promise | "Start over" on the death screen | must resolve even on error |
| `showRewarded()` → Promise<bool> | revive with items, +50 coins, free medkit, Home teleport | resolve `true` only when the reward is earned |
| `loadCloud()` → Promise<obj\|null> | boot (newest of cloud / local save wins) | |
| `saveCloud(obj)` | at most every 30 s, and on tab hide / death / quest completion | |
| `submitScore(board, value)` | each kill (`'kills'`, total kills) | |
| `lang()` → `'ru'|'en'|null` | boot (only if the player didn't pick a language) | |
| `onPause(fn)` / `onResume(fn)` | registered once | the game pauses simulation and mutes audio between them; call them around every ad |

Rules: never reject a promise (resolve with a neutral value), call `pause` before an ad is shown and `resume` after it closes.

## Adding a portal (example: CrazyGames)

```js
// js/platform/crazygames.js  (load it after platform.js in index.html, plus the portal's own SDK script)
PLATFORM_ADAPTERS.crazygames = {
  name: 'crazygames', pauseFns: [], resumeFns: [],
  async init() { await window.CrazyGames.SDK.init(); this.sdk = window.CrazyGames.SDK; },
  ready() { this.sdk.game.loadingStop(); },
  gameplayStart() { this.sdk.game.gameplayStart(); }, gameplayStop() { this.sdk.game.gameplayStop(); },
  showInterstitial() { return new Promise(res => this.sdk.ad.requestAd('midgame', {
    adStarted: () => this.pauseFns.forEach(f => f()), adFinished: () => { this.resumeFns.forEach(f => f()); res(); }, adError: () => { this.resumeFns.forEach(f => f()); res(); } })); },
  showRewarded() { return new Promise(res => this.sdk.ad.requestAd('rewarded', {
    adStarted: () => this.pauseFns.forEach(f => f()), adFinished: () => { this.resumeFns.forEach(f => f()); res(true); }, adError: () => { this.resumeFns.forEach(f => f()); res(false); } })); },
  async loadCloud() { try { return JSON.parse(this.sdk.data.getItem('save') || 'null'); } catch (e) { return null; } },
  async saveCloud(d) { try { this.sdk.data.setItem('save', JSON.stringify(d)); } catch (e) {} },
  submitScore() {}, lang() { return null; },
  onPause(fn) { this.pauseFns.push(fn); }, onResume(fn) { this.resumeFns.push(fn); },
};
```

Then make detection pick it: in `platformInit()` add e.g. `window.CrazyGames ? PLATFORM_ADAPTERS.crazygames : ...`,
or ship that portal's build with `?platform=crazygames` in its launch URL. VK Play, GameDistribution, Poki, GamePix follow the same pattern.

## Language (item 2.14)

After `YaGames.init()`, the Yandex adapter reads `ysdk.environment.i18n.lang` immediately (before `getPlayer` and before `LoadingAPI.ready()`). Codes `ru`, `be`, `kk`, `uk`, `uz` map to the Russian pack; every other code (Yandex default is `en`) maps to English. A language the player saved in `localStorage` (`ds_lang`) may override this, but the SDK property is still read at every launch so the debug-panel 文 indicator stays green. The local stub uses `?lang=` or `navigator.language`.
