'use strict';
// ===== Platform layer: one small interface the game talks to; one adapter per portal SDK. =====
// The game only ever calls PLATFORM.* (never a portal SDK directly). To add another portal (VK Play, CrazyGames, GameDistribution, Poki...)
// write an adapter with the same methods and register it in PLATFORM_ADAPTERS below. See docs/SDK.md.
//
// Interface (all async methods resolve, never reject):
//   init()                    -> Promise<void>      load / initialise the SDK (called once at boot)
//   ready()                                         game finished loading (Yandex LoadingAPI.ready)
//   gameplayStart() / gameplayStop()                player is actively playing / in a menu or paused
//   showInterstitial()        -> Promise<void>      fullscreen ad between sessions (death -> restart)
//   showRewarded()            -> Promise<boolean>   rewarded video; true only if the reward must be granted
//   loadCloud()               -> Promise<object|null>
//   saveCloud(data)           -> Promise<void>
//   submitScore(board, value)                       leaderboard
//   lang()                    -> 'ru' | 'en' | null portal language if known
//   onPause(fn) / onResume(fn)                      portal asks to pause (ad shown, tab hidden...)
const PLATFORM_ADAPTERS = {};

// ---------- local stub: used outside any portal (direct link, Render, localhost). Ads are simulated. ----------
PLATFORM_ADAPTERS.local = {
  name: 'local', pauseFns: [], resumeFns: [],
  async init() {},
  ready() {}, gameplayStart() {}, gameplayStop() {},
  _fakeAd(rewarded) { return new Promise((res) => { this.pauseFns.forEach(f => f()); const d = document.createElement('div'); d.className = 'fake-ad';
    let left = rewarded ? 3 : 2; d.innerHTML = `<div><b>${rewarded ? 'Rewarded ad' : 'Advertisement'}</b><small>stub · outside Yandex Games</small><span>${left}</span></div>`; document.body.appendChild(d);
    const iv = setInterval(() => { left--; d.querySelector('span').textContent = left; if (left <= 0) { clearInterval(iv); d.remove(); this.resumeFns.forEach(f => f()); res(true); } }, 1000); }); },
  async showInterstitial() { await this._fakeAd(false); },
  async showRewarded() { return await this._fakeAd(true); },
  async loadCloud() { return null; },
  async saveCloud() {},
  submitScore(board, v) { try { const k = 'ds_lb_' + board; if (v > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, v); } catch (e) {} },
  lang() { const q = (/[?&]lang=(ru|en)\b/.exec(location.search) || [])[1]; if (q) return q; const n = String((typeof navigator !== 'undefined' && navigator.language) || 'en').toLowerCase(); return /^(ru|be|kk|uk|uz)\b/.test(n) ? 'ru' : 'en'; },
  onPause(fn) { this.pauseFns.push(fn); }, onResume(fn) { this.resumeFns.push(fn); },
};

// ---------- Yandex Games SDK v2 ----------
PLATFORM_ADAPTERS.yandex = {
  name: 'yandex', ysdk: null, player: null, pauseFns: [], resumeFns: [], adOpen: false,
  async init() {
    this.ysdk = await YaGames.init();
    const y = this.ysdk;
    // Item 2.14: read environment.i18n.lang immediately after init, before LoadingAPI.ready / getPlayer.
    try { const i18n = y.environment.i18n; this._sdkLang = i18n && i18n.lang; } catch (e) { this._sdkLang = null; }
    try { y.on('game_api_pause', () => this.pauseFns.forEach(f => f())); y.on('game_api_resume', () => this.resumeFns.forEach(f => f())); } catch (e) {}
    try { this.player = await y.getPlayer({ scopes: false }); } catch (e) { this.player = null; }
  },
  ready() { try { this.ysdk.features.LoadingAPI && this.ysdk.features.LoadingAPI.ready(); } catch (e) {} },
  gameplayStart() { try { this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.start(); } catch (e) {} },
  gameplayStop() { try { this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.stop(); } catch (e) {} },
  _gameplay(on) {
    try {
      const api = this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI; if (!api) return;
      if (on) { if (typeof G !== 'undefined' && G.started && !G.dead && !document.body.classList.contains('hud-off')) api.start(); }
      else api.stop();
    } catch (e) {}
  },
  showInterstitial() { return new Promise((res) => { let done = false; const fin = () => { if (done) return; done = true; if (this.adOpen) { this.adOpen = false; this.resumeFns.forEach(f => f()); } this._gameplay(true); res(); };
    try { this._gameplay(false); this.ysdk.adv.showFullscreenAdv({ callbacks: { onOpen: () => { this.adOpen = true; this.pauseFns.forEach(f => f()); }, onClose: fin, onError: fin, onOffline: fin } }); } catch (e) { fin(); } }); },
  showRewarded() { return new Promise((res) => { let rewarded = false, done = false; const fin = () => { if (done) return; done = true; if (this.adOpen) { this.adOpen = false; this.resumeFns.forEach(f => f()); } this._gameplay(true); res(rewarded); };
    try { this._gameplay(false); this.ysdk.adv.showRewardedVideo({ callbacks: { onOpen: () => { this.adOpen = true; this.pauseFns.forEach(f => f()); }, onRewarded: () => { rewarded = true; }, onClose: fin, onError: fin } }); } catch (e) { fin(); } }); },
  async loadCloud() { try { if (!this.player) return null; const d = await this.player.getData(['save']); return d && d.save ? d.save : null; } catch (e) { return null; } },
  async saveCloud(data) { try { if (this.player) await this.player.setData({ save: data }, false); } catch (e) {} },
  submitScore(board, v) { try { const y = this.ysdk; Promise.resolve(y.isAvailableMethod('leaderboards.setScore')).then(ok => { if (ok) y.leaderboards.setScore(board, v); }).catch(() => {}); } catch (e) {} },
  lang() { try { const i18n = this.ysdk.environment.i18n; const l = (i18n && i18n.lang) || this._sdkLang;
    if (!l) return 'en';
    return l === 'ru' || l === 'be' || l === 'kk' || l === 'uk' || l === 'uz' ? 'ru' : 'en'; } catch (e) {
    const l = this._sdkLang; if (!l) return 'en';
    return l === 'ru' || l === 'be' || l === 'kk' || l === 'uk' || l === 'uz' ? 'ru' : 'en'; } },
  onPause(fn) { this.pauseFns.push(fn); }, onResume(fn) { this.resumeFns.push(fn); },
};

// pick the adapter: Yandex when its SDK script loaded (index.html includes /sdk.js, which only exists on Yandex hosting), else the stub
let PLATFORM = PLATFORM_ADAPTERS.local;
async function platformInit() {
  const want = (/[?&]platform=(\w+)/.exec(location.search) || [])[1];
  const cand = want && PLATFORM_ADAPTERS[want] ? PLATFORM_ADAPTERS[want] : (typeof YaGames !== 'undefined' ? PLATFORM_ADAPTERS.yandex : PLATFORM_ADAPTERS.local);
  const hasYa = typeof YaGames !== 'undefined';
  try { await Promise.race([cand.init(), new Promise((_, rej) => setTimeout(() => rej(new Error('sdk timeout')), hasYa ? 15000 : 6000))]); PLATFORM = cand; }
  catch (e) {
    if (hasYa && cand === PLATFORM_ADAPTERS.yandex) {
      console.warn('platform init retry', e);
      try { await cand.init(); PLATFORM = cand; } catch (e2) { console.warn('platform init failed, using local stub', e2); PLATFORM = PLATFORM_ADAPTERS.local; }
    } else { console.warn('platform init failed, using local stub', e); PLATFORM = PLATFORM_ADAPTERS.local; }
  }
  console.log('platform:', PLATFORM.name);
}
