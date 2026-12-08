'use strict';
// ===== Playgama Bridge adapter (CrazyGames + GameDistribution). Registered after platform.js; chosen by platformInit() when window.PGW_BRIDGE is set. =====
// No portal SDK is called directly: everything goes through window.bridge (playgama-bridge.js).
//   interstitial  -> bridge.advertisement.showInterstitial()   (Bridge decides when an ad is really shown; no extra timers here)
//   rewarded      -> bridge.advertisement.showRewarded()       (true only when the state became 'rewarded')
//   pause / mute  -> bridge.platform PAUSE_STATE_CHANGED / AUDIO_STATE_CHANGED + the ad's own opened/closed states
//   saves         -> PGW_STORE (js/platform/bridge_boot.js) -> bridge.storage
//   language      -> bridge.platform.language (ru-family -> ru, everything else -> en; English when unknown)
//   game_ready    -> bridge.platform.sendMessage('game_ready') when the first playable frame is on screen
(function () {
  const B = () => (window.PGW_BRIDGE_OK && typeof window.bridge !== 'undefined' ? window.bridge : null);
  const RU = ['ru', 'be', 'kk', 'uk', 'uz', 'ky', 'hy', 'az', 'tg', 'tk', 'mo'];
  const log = (...a) => { if (/[?&]bridgelog\b/.test(location.search) || window.PGW_DEBUG) console.log('[bridge]', ...a); };

  PLATFORM_ADAPTERS.bridge = {
    name: 'bridge', pauseFns: [], resumeFns: [], reasons: new Set(), muted: false, _gp: false, _readyDone: false,

    async init() {
      const b = B();
      // rewarded buttons are hidden where the platform has no rewarded ads (Bridge required step 8)
      const st = document.createElement('style'); st.textContent = 'body.no-rewarded #b-ad,body.no-rewarded #b-home,body.no-rewarded #d-revive,body.no-rewarded [data-ad],body.no-rewarded #wh-ad{display:none!important}'; document.head.appendChild(st);
      if (!b || !this._rewardedOk()) document.body.classList.add('no-rewarded');
      if (!b) return;
      try { this.muted = !b.platform.isAudioEnabled; } catch (e) { this.muted = false; }   // a game started while the platform is muted stays silent
      try { b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, (on) => { this.muted = !on; log('audio', on); this._applyAudio(); }); } catch (e) {}
      try { b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, (paused) => { log('pause', paused); this._reason('platform', !!paused); }); } catch (e) {}
      try { if (b.platform.isPaused) this._reason('platform', true); } catch (e) {}
      log('init ok; platform', b.platform.id, 'lang', b.platform.language, 'interstitial', b.advertisement.isInterstitialSupported, 'rewarded', b.advertisement.isRewardedSupported);
    },

    // ---- pause: a set of reasons (platform pause, interstitial open, rewarded open); the game pauses on the first, resumes when the last one is gone ----
    _reason(r, on) {
      const was = this.reasons.size > 0; if (on) this.reasons.add(r); else this.reasons.delete(r);
      const now = this.reasons.size > 0; if (was === now) return;
      if (now) { this._gpSet(false); this.pauseFns.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); }
      else { this.resumeFns.forEach(f => { try { f(); } catch (e) { console.warn(e); } }); this._gpSet(true); }
      if (typeof PGW_STORE !== 'undefined' && now) PGW_STORE.flush();
    },
    _applyAudio() { try { if (typeof applyAudioState === 'function') applyAudioState(); } catch (e) {} },
    onPause(fn) { this.pauseFns.push(fn); if (this.reasons.size) { try { fn(); } catch (e) {} } },
    onResume(fn) { this.resumeFns.push(fn); },

    // ---- loading / gameplay events ----
    ready() {
      if (this._readyDone) return; this._readyDone = true;
      const send = () => { const b = B(); if (!b) return; try { b.platform.sendMessage('game_ready'); log('game_ready'); } catch (e) {} };
      const t0 = Date.now();
      const poll = () => {   // boot() calls ready() before the loading overlay is faded out: wait for the first playable frame
        const ld = document.getElementById('loading'), shown = ld && !ld.classList.contains('hide');
        if (window.__ready === true && !shown) { setTimeout(() => requestAnimationFrame(send), 650); return; }
        if (Date.now() - t0 > 20000) return send();
        setTimeout(poll, 100);
      };
      poll();
    },
    _gpSet(on) {
      const b = B(); if (!b) return;
      try {
        if (on) { if (this._gp || this.reasons.size || typeof G === 'undefined' || !G.started || G.dead || document.body.classList.contains('hud-off')) return; this._gp = true; b.platform.sendMessage('gameplay_started'); log('gameplay_started'); }
        else { if (!this._gp) return; this._gp = false; b.platform.sendMessage('gameplay_stopped'); log('gameplay_stopped'); }
      } catch (e) {}
    },
    gameplayStart() { this._gpSet(true); },
    gameplayStop() { this._gpSet(false); },

    // ---- ads ----
    _interOk() { try { const b = B(); return !!(b && b.advertisement.isInterstitialSupported); } catch (e) { return false; } },
    _rewardedOk() { try { const b = B(); return !!(b && b.advertisement.isRewardedSupported); } catch (e) { return false; } },
    // Runs one full-screen ad. kind: 'interstitial' | 'rewarded'. Resolves true when the reward was given (rewarded) / the ad was shown.
    _runAd(kind) {
      return new Promise((res) => {
        const b = B(); const rew = kind === 'rewarded';
        if (!b || !(rew ? this._rewardedOk() : this._interOk())) return res(false);
        const adv = b.advertisement, EV = rew ? b.EVENT_NAME.REWARDED_STATE_CHANGED : b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED;
        let done = false, opened = false, rewarded = false, seen = false, t1 = null, t2 = null;
        const fin = () => {
          if (done) return; done = true; clearTimeout(t1); clearTimeout(t2); try { adv.off(EV, on); } catch (e) {}
          if (opened) this._reason('ad', false);
          log(kind, 'finished; opened', opened, 'rewarded', rewarded);
          res(rew ? rewarded : opened);
          setTimeout(() => { if (this.reasons.size) this.pauseFns.forEach(f => { try { f(); } catch (e) {} }); }, 0);   // the game's own ad wrapper un-pauses; keep a platform pause that is still active
        };
        const on = (s) => {
          log(kind, 'state', s); if (!seen) { seen = true; clearTimeout(t1); t1 = setTimeout(() => { if (!opened) fin(); }, 45000); }   // the request was accepted: give the ad time to open
          if (s === 'opened') { clearTimeout(t1); if (!opened) { opened = true; this._reason('ad', true); } }
          else if (s === 'rewarded') rewarded = true;
          else if (s === 'closed' || s === 'failed') fin();
        };
        try { adv.on(EV, on); } catch (e) { return res(false); }
        t1 = setTimeout(() => { if (!opened) fin(); }, 6000);   // Bridge ignores a request while another ad runs: no event at all -> do not hang
        t2 = setTimeout(fin, 10 * 60 * 1000);
        try { log(kind, 'request'); if (rew) adv.showRewarded(); else adv.showInterstitial(); } catch (e) { fin(); }
      });
    },
    async showInterstitial() { await this._runAd('interstitial'); },
    async showRewarded() { return await this._runAd('rewarded'); },

    // ---- saves: PGW_STORE already holds everything (hydrated before the game started); these just force a write ----
    async loadCloud() { return null; },
    async saveCloud() { try { if (typeof PGW_STORE !== 'undefined') await PGW_STORE.flush(); } catch (e) {} },
    submitScore() {},
    lang() {
      try { const l = String((B() && B().platform.language) || '').toLowerCase().slice(0, 2); return RU.includes(l) ? 'ru' : 'en'; } catch (e) { return 'en'; }
    },
  };
})();
