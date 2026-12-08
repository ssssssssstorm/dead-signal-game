'use strict';
// ===== Playgama Bridge boot (CrazyGames + GameDistribution build, v1.18.20-pg). Loaded only by tools/build-bridge.sh. =====
// Order is the one Bridge requires for plain-JS games:
//   1. playgama-bridge.js (first <script> in <head>) -> bridge.initialize()
//   2. progress storage is read once (one bridge.storage.get) into PGW_STORE
//   3. only then the game scripts are loaded (window.PGW_SCRIPTS, written into index.html by the build), progress -> bridge.setGameLoadingProgress
//   4. game_ready is sent by the platform adapter (js/platform/bridge_adapter.js) after the first playable frame
//
// PGW_STORE replaces localStorage for the whole game (the build rewrites every `localStorage` in the game files to PGW_STORE):
// an in-memory key/value map persisted as ONE Bridge storage key ('pgw'), written at most every ~8 s and on pause / page hide.
// Only when Bridge cannot start at all (script blocked, init failed) it falls back to the browser localStorage so the game still saves.
(function () {
  const KEY = 'pgw', WRITE_EVERY = 8000, INIT_TIMEOUT = 15000;
  let real = null; try { real = window.localStorage; } catch (e) { real = null; }   // fallback only; never touched while Bridge works
  const kv = {};
  let useBridge = false, dirty = false, timer = null, lastWrite = 0, lastErr = null;
  const B = () => (typeof window.bridge !== 'undefined' ? window.bridge : null);

  function serialize() { return JSON.stringify({ v: 1, kv }); }
  function hydrate(raw) {
    let o = raw; if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    if (o && o.v === 1 && o.kv && typeof o.kv === 'object') for (const k in o.kv) if (typeof o.kv[k] === 'string') kv[k] = o.kv[k];
  }
  function writeReal() { try { if (real) real.setItem(KEY, serialize()); } catch (e) {} }
  function persist() {
    dirty = false; lastWrite = Date.now(); if (timer) { clearTimeout(timer); timer = null; }
    if (!useBridge) { writeReal(); return Promise.resolve(); }
    try {
      return Promise.resolve(B().storage.set([KEY], [serialize()])).then(() => { lastErr = null; }, (e) => { lastErr = e; console.warn('bridge storage.set failed', e); writeReal(); });
    } catch (e) { lastErr = e; writeReal(); return Promise.resolve(); }
  }
  function touch() { dirty = true; if (timer) return; timer = setTimeout(persist, Math.max(300, WRITE_EVERY - (Date.now() - lastWrite))); }
  function flush() {
    if (!dirty && !timer) return Promise.resolve();
    const p = persist();
    try { if (useBridge && B().storage.flush) Promise.resolve(B().storage.flush()).catch(() => {}); } catch (e) {}
    return p;
  }

  window.PGW_STORE = {   // same shape the game used with localStorage
    getItem(k) { return Object.prototype.hasOwnProperty.call(kv, k) ? kv[k] : null; },
    setItem(k, v) { v = String(v); if (kv[k] === v) return; kv[k] = v; touch(); },
    removeItem(k) { if (k in kv) { delete kv[k]; touch(); } },
    clear() { for (const k in kv) delete kv[k]; touch(); },
    key(i) { return Object.keys(kv)[i] || null; },
    get length() { return Object.keys(kv).length; },
    flush,
    get usingBridge() { return useBridge; },
    get bytes() { return serialize().length; },
  };
  window.addEventListener('pagehide', () => { flush(); });
  window.addEventListener('beforeunload', () => { flush(); });

  let loadSeen = false; window.addEventListener('load', () => { loadSeen = true; });
  const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(what + ' timeout')), ms))]);
  let bridgeOk = false, total = 1, loaded = 0;
  function progress(pct) { if (!bridgeOk) return; try { B().setGameLoadingProgress(Math.max(0, Math.min(100, Math.round(pct)))); } catch (e) {} }
  window.PGW_PROGRESS = progress;

  function loadScripts(list) {
    return new Promise((resolve) => {
      total = list.length; let pending = list.length; if (!pending) return resolve();
      list.forEach((src) => {   // async=false: all requested at once, executed strictly in list order
        const s = document.createElement('script'); s.src = src; s.async = false;
        const done = () => { loaded++; progress(loaded / total * 50); if (--pending === 0) resolve(); };
        s.onload = done; s.onerror = () => { console.error('script failed: ' + src); done(); };
        document.body.appendChild(s);
      });
    });
  }

  async function main() {
    try { await withTimeout(B().initialize(), INIT_TIMEOUT, 'bridge.initialize'); bridgeOk = true; }
    catch (e) { console.warn('Bridge unavailable, running without platform services', e); }
    window.PGW_BRIDGE_OK = bridgeOk;
    useBridge = bridgeOk;
    let raw = null;
    if (bridgeOk) {
      try { const r = await withTimeout(B().storage.get([KEY]), 8000, 'storage.get'); raw = r && r[0]; } catch (e) { console.warn('bridge storage.get failed', e); useBridge = false; }
    }
    if (raw == null && real) { try { raw = real.getItem(KEY); } catch (e) {} }   // Bridge down / empty: whatever the browser kept
    hydrate(raw);
    document.documentElement.classList.add('pgw-ready');   // the game's own loading screen appears only now, after Bridge init
    await loadScripts(window.PGW_SCRIPTS || []);
    if (loadSeen) window.dispatchEvent(new Event('load'));   // main.js boots on window 'load'; it already fired while Bridge was initialising
  }
  main().catch((e) => console.error('bridge boot failed', e));
})();
