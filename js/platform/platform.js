'use strict';
// ===== Platform layer: one small interface the game talks to; one adapter per portal SDK. =====
// The game only ever calls PLATFORM.* (never a portal SDK directly). To add another portal
// write an adapter with the same methods and register it in PLATFORM_ADAPTERS below. This branch ships the Playgama Bridge adapter (CrazyGames + GameDistribution).
//
// Interface (all async methods resolve, never reject):
//   init()                    -> Promise<void>      load / initialise the SDK (called once at boot)
//   ready()                                         game finished loading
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
    let left = rewarded ? 3 : 2; d.innerHTML = `<div><b>${rewarded ? 'Rewarded ad' : 'Advertisement'}</b><small>stub · outside a portal</small><span>${left}</span></div>`; document.body.appendChild(d);
    const iv = setInterval(() => { left--; d.querySelector('span').textContent = left; if (left <= 0) { clearInterval(iv); d.remove(); this.resumeFns.forEach(f => f()); res(true); } }, 1000); }); },
  async showInterstitial() { await this._fakeAd(false); },
  async showRewarded() { return await this._fakeAd(true); },
  async loadCloud() { return null; },
  async saveCloud() {},
  submitScore(board, v) { try { const k = 'ds_lb_' + board; if (v > (+localStorage.getItem(k) || 0)) localStorage.setItem(k, v); } catch (e) {} },
  lang() { const q = (/[?&]lang=(ru|en)\b/.exec(location.search) || [])[1]; return q || null; }, // no portal language → stays Russian
  onPause(fn) { this.pauseFns.push(fn); }, onResume(fn) { this.resumeFns.push(fn); },
};

// pick the adapter: the Playgama Bridge adapter (js/platform/bridge_adapter.js) when index.html of the Bridge build set window.PGW_BRIDGE, else the local stub
let PLATFORM = PLATFORM_ADAPTERS.local;
async function platformInit() {
  const cand = window.PGW_BRIDGE && PLATFORM_ADAPTERS.bridge ? PLATFORM_ADAPTERS.bridge : PLATFORM_ADAPTERS.local;
  try { await Promise.race([cand.init(), new Promise((_, rej) => setTimeout(() => rej(new Error('sdk timeout')), 6000))]); PLATFORM = cand; }
  catch (e) { console.warn('platform init failed, using local stub', e); PLATFORM = PLATFORM_ADAPTERS.local; }
  console.log('platform:', PLATFORM.name);
}
