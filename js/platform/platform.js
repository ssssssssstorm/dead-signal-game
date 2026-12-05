'use strict';
// ===== Platform layer: one small interface the game talks to. This build targets YouTube Playables (ytgame SDK). =====
// The game only ever calls PLATFORM.* / PGSTORE.* (never the SDK directly).
//
// Interface (all async methods resolve, never reject):
//   init()                      -> Promise<void>     SDK hooks, loadData (cloud save), getLanguage, audio state
//   firstFrame()                                     loading screen is on screen (ytgame.game.firstFrameReady)
//   ready()                                          main menu is interactive (ytgame.game.gameReady)
//   gameplayStart() / gameplayStop()                 kept for the game code; no-ops here
//   showInterstitial()          -> Promise<void>     ytgame.ads.requestInterstitialAd, errors swallowed
//   showRewarded(rewardId)      -> Promise<boolean>  ytgame.ads.requestRewardedAd; true only if the reward was earned
//   flush()                                          write PGSTORE to ytgame.game.saveData now
//   submitScore(board, value)                        no-op (no leaderboard on this platform)
//   lang()                      -> 'ru' | 'en'       from ytgame.system.getLanguage(), never stored
//   audioOn()                   -> boolean           ytgame.system.isAudioEnabled()
//   onPause(fn) / onResume(fn) / onAudio(fn)         ytgame.system.onPause / onResume / onAudioEnabledChange
//
// Persistence: PGSTORE is an in-memory key/value store (same getItem/setItem/removeItem shape the game used before).
// Its whole content is serialized into ONE string and written with ytgame.game.saveData - the only persistence used.
// Nothing is written before loadData has finished; the string is checked to be well-formed and < 3 MiB.
const PGSTORE_VER = 'pgw-yt-1', PGSTORE_MAX = 3 * 1024 * 1024 - 1024;
const PGSTORE = {
  kv: {}, loaded: false, dirty: false, timer: 0, lastT: 0, lastSize: 0,
  getItem(k) { return Object.prototype.hasOwnProperty.call(this.kv, k) ? this.kv[k] : null; },
  setItem(k, v) { v = String(v); if (this.kv[k] === v) return; this.kv[k] = v; this.touch(); },
  removeItem(k) { if (!Object.prototype.hasOwnProperty.call(this.kv, k)) return; delete this.kv[k]; this.touch(); },
  touch() { this.dirty = true; this.schedule(); },
  // writes are coalesced: at most one saveData every ~5 s unless flushed explicitly (milestones, pause)
  schedule() { if (this.timer || !this.loaded) return; const wait = Math.max(500, 5000 - (Date.now() - this.lastT)); this.timer = setTimeout(() => { this.timer = 0; this.flush(); }, wait); },
  serialize() { return JSON.stringify({ v: PGSTORE_VER, kv: this.kv }); },
  // parse whatever loadData returned; anything unknown / broken / empty -> fresh store
  parse(str) {
    if (!str || typeof str !== 'string') return {};
    try { const o = JSON.parse(str); if (o && o.v === PGSTORE_VER && o.kv && typeof o.kv === 'object') { const r = {}; for (const k in o.kv) if (typeof o.kv[k] === 'string') r[k] = o.kv[k]; return r; } } catch (e) {}
    platformWarn('save data unreadable, starting fresh'); return {};
  },
  byteSize(str) { try { return new TextEncoder().encode(str).length; } catch (e) { return str.length * 3; } },
  flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = 0; }
    if (!this.loaded || !this.dirty) return;
    let str = this.serialize();
    if (typeof str.isWellFormed === 'function' && !str.isWellFormed()) str = str.toWellFormed();
    const size = this.byteSize(str); this.lastSize = size;
    if (size > PGSTORE_MAX) { platformWarn('save too large: ' + size + ' bytes, not written'); return; }
    this.dirty = false; this.lastT = Date.now();
    try { const p = window.ytgame && ytgame.game && ytgame.game.saveData(str); if (p && p.catch) p.catch((e) => { this.dirty = true; platformWarn('saveData failed ' + (e && e.message || e)); }); }
    catch (e) { this.dirty = true; platformWarn('saveData threw ' + (e && e.message || e)); }
  },
};
// preferences that modules read at script-load time re-read here, right after loadData (called from boot)
const PREFS_LOAD = []; function prefsAfterLoad() { PREFS_LOAD.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); }
function platformWarn(msg) { try { if (window.ytgame && ytgame.health) ytgame.health.logWarning(String(msg)); } catch (e) {} }
function platformLangMap(l) { l = String(l || '').toLowerCase().split(/[-_]/)[0]; return l === 'ru' || l === 'be' || l === 'kk' || l === 'uk' || l === 'uz' ? 'ru' : 'en'; }

const PLATFORM = {
  name: 'youtube', sdk: false, pauseFns: [], resumeFns: [], audioFns: [], _lang: 'en', _audio: true, paused: false,
  async init() {
    const yt = window.ytgame; this.sdk = !!(yt && yt.game && yt.system);
    if (!this.sdk) { PGSTORE.loaded = true; return; } // SDK missing: plays fine, nothing persists, ads report "unavailable"
    try { yt.system.onPause(() => { this.paused = true; PGSTORE.flush(); this.pauseFns.forEach(f => { try { f(); } catch (e) {} }); }); } catch (e) {}
    try { yt.system.onResume(() => { this.paused = false; this.resumeFns.forEach(f => { try { f(); } catch (e) {} }); }); } catch (e) {}
    try { this._audio = !!yt.system.isAudioEnabled(); } catch (e) { this._audio = true; }
    try { yt.system.onAudioEnabledChange((on) => { this._audio = !!on; this.audioFns.forEach(f => { try { f(this._audio); } catch (e) {} }); }); } catch (e) {}
    const lang = (async () => { try { this._lang = platformLangMap(await yt.system.getLanguage()); } catch (e) { this._lang = 'en'; } })();
    // a loadData that answers only after the boot timeout is ignored and saving stays off for this session, so a late
    // answer can never be overwritten by the fresh game that started without it
    const data = (async () => { let s = ''; try { s = await yt.game.loadData(); } catch (e) { platformWarn('loadData failed ' + (e && e.message || e)); }
      if (this.timedOut) return; PGSTORE.kv = PGSTORE.parse(s); PGSTORE.loaded = true; })();
    await Promise.all([lang, data]);
  },
  firstFrame() { try { if (window.ytgame) ytgame.game.firstFrameReady(); } catch (e) {} },
  ready() { try { if (window.ytgame) ytgame.game.gameReady(); } catch (e) {} },
  gameplayStart() {}, gameplayStop() {},
  async showInterstitial() {
    try { if (window.ytgame && ytgame.ads && ytgame.ads.requestInterstitialAd) await ytgame.ads.requestInterstitialAd(); } catch (e) {}
  },
  async showRewarded(rewardId) {
    try { if (!(window.ytgame && ytgame.ads && ytgame.ads.requestRewardedAd)) return false; return (await ytgame.ads.requestRewardedAd(String(rewardId || 'pgw-reward'))) === true; }
    catch (e) { return false; }
  },
  flush() { PGSTORE.flush(); },
  submitScore() {},
  lang() { return this._lang; },
  audioOn() { return this._audio; },
  onPause(fn) { this.pauseFns.push(fn); }, onResume(fn) { this.resumeFns.push(fn); }, onAudio(fn) { this.audioFns.push(fn); },
};
async function platformInit() {
  try { await Promise.race([PLATFORM.init(), new Promise((_, rej) => setTimeout(() => rej(new Error('sdk timeout')), 15000))]); }
  catch (e) { PLATFORM.timedOut = true; platformWarn('platform init: ' + (e && e.message || e) + ' - saving disabled this session'); }
}
