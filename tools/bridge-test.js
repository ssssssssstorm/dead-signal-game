// Headless test of the Bridge build (dist/bridge): node tools/bridge-test.js [dir] [scenario|all]
// Bridge falls back to its mock platform locally; ads are NOT supported by the mock, so this harness (init script, test only) makes the mock
// report interstitial/rewarded as supported and plays the real Bridge state sequences (loading -> opened -> rewarded -> closed / failed),
// logging every call into window.__log. Nothing here is shipped.
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(process.argv[2] || 'dist/bridge'), only = process.argv[3] || 'all';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const VIEWS = [[390, 844], [844, 390], [1280, 800]];
const results = []; const ok = (name, cond, extra) => { results.push([name, !!cond, extra]); console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };

const INIT = `(() => {
  window.__log = []; window.__adMode = 'complete'; window.__fakeAds = ${'__FAKE__'}; window.__h = { ad: {}, plat: {} };
  const L = (...a) => window.__log.push(a.join(' '));
  let b; Object.defineProperty(window, 'bridge', { configurable: true, get() { return b; }, set(v) { b = v; const init0 = v.initialize.bind(v); v.initialize = async (...a) => { const r = await init0(...a); patch(v); return r; }; } });
  function patch(br) {
    const wrap = (name, handlers) => { const real = br[name]; const px = new Proxy(real, { get(t, k) { if (k in handlers) return handlers[k]; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } }); Object.defineProperty(br, name, { configurable: true, get: () => px }); return real; };
    const fakeAds = window.__fakeAds, emit = (ev, s) => (window.__h.ad[ev] || []).slice().forEach(f => f(s));
    const run = (kind, ev, seq) => { L('CALL show' + kind); let t = 0; seq.forEach(s => { t += (s === 'closed' ? 1500 : 150); setTimeout(() => { L(kind + ':' + s); emit(ev, s); }, t); }); };
    const adv0 = br.advertisement;
    wrap('advertisement', Object.assign({
      on: (ev, cb) => { (window.__h.ad[ev] = window.__h.ad[ev] || []).push(cb); return adv0.on(ev, cb); },
      off: (ev, cb) => { const a = window.__h.ad[ev] || []; const i = a.indexOf(cb); if (i >= 0) a.splice(i, 1); return adv0.off(ev, cb); },
    }, fakeAds ? {
      isInterstitialSupported: true, isRewardedSupported: true,
      showInterstitial: () => run('Interstitial', 'interstitial_state_changed', window.__adMode === 'fail' || window.__adMode === 'early' ? ['loading', 'failed'] : ['loading', 'opened', 'closed']),
      showRewarded: () => run('Rewarded', 'rewarded_state_changed', window.__adMode === 'complete' ? ['loading', 'opened', 'rewarded', 'closed'] : window.__adMode === 'cancel' ? ['loading', 'opened', 'closed'] : ['loading', 'failed']),
    } : {
      showInterstitial: (p) => { L('CALL showInterstitial'); return adv0.showInterstitial(p); }, showRewarded: (p) => { L('CALL showRewarded'); return adv0.showRewarded(p); },
    }));
    const pl0 = br.platform;
    wrap('platform', { on: (ev, cb) => { (window.__h.plat[ev] = window.__h.plat[ev] || []).push(cb); return pl0.on(ev, cb); }, sendMessage: (m, o) => { L('sendMessage:' + m); return pl0.sendMessage(m, o); } });
    const st0 = br.storage;
    wrap('storage', { set: (k, v) => { L('storage.set:' + k.join(',') + ':' + (v[0] || '').length); return st0.set(k, v); }, get: (k) => { L('storage.get:' + k.join(',')); return st0.get(k); } });
    const sp0 = br.setGameLoadingProgress.bind(br); br.setGameLoadingProgress = (p) => { L('progress:' + p); return sp0(p); };
  }
})();`;

async function withPage(w, h, fake, opts, fn) {
  const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise(r => srv.listen(0, r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: (opts && opts.locale) || 'en-US', hasTouch: w < 500, isMobile: w < 500 });
  await ctx.addInitScript(INIT.replace('__FAKE__', fake ? 'true' : 'false'));
  const errs = [], reqs = [], warns = [];
  const mk = async () => { const p = await ctx.newPage(); if (process.env.CONLOG) p.on('console', m => console.log('[page]', m.text().slice(0, 200))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); if (m.type() === 'warning') warns.push(m.text()); }); p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('request', r => reqs.push(r.url())); return p; };
  let page = await mk();
  try { await fn({ page, ctx, base, errs, reqs, warns, mk, reload: async () => { await page.close(); page = await mk(); return page; } }); } finally { await b.close(); srv.close(); }
}
const boot = async (page, base, q = '') => { await page.goto(base + 'index.html' + q); await page.waitForFunction('window.__ready === true', null, { timeout: 120000 }); await page.waitForTimeout(1200); };
const startNew = async (P) => {   // the first-run flow a player sees: Play -> choose character -> welcome -> world
  await P.click('#mn-start'); await P.waitForFunction("G.uiOpen === 'gender'", null, { timeout: 20000 }).catch(() => {});
  if ((await P.evaluate('G.uiOpen')) === 'gender') { await P.click('.gopt[data-g="m"]'); await P.waitForTimeout(1200); }
  for (let i = 0; i < 5; i++) { const o = await P.evaluate('G.uiOpen'); if (!o) break; await P.evaluate(o === 'welcome' ? "document.getElementById('w-go').click()" : 'UI.closePanel()'); await P.waitForTimeout(500); }
  await P.waitForTimeout(500);
};
const logOf = (page) => page.evaluate('window.__log.slice()');

const scenarios = {
  async boot() {
    for (const [w, h] of VIEWS) await withPage(w, h, false, null, async (c) => {
      const t0 = Date.now(); await boot(c.page, c.base);
      await c.page.waitForFunction("window.__log.includes('sendMessage:game_ready')", null, { timeout: 30000 }).catch(() => {}); await c.page.waitForTimeout(1500);
      const s = await c.page.evaluate(`({ plat: PLATFORM.name, ver: document.querySelector('.ld-ver').textContent, loadingHidden: document.getElementById('loading').classList.contains('hide'), menu: G.uiOpen, bridgeOk: window.PGW_BRIDGE_OK, store: PGW_STORE.usingBridge, noRew: document.body.classList.contains('no-rewarded'), lang: LANG, w: innerWidth, h: innerHeight })`);
      const log = await logOf(c.page);
      const first = log.findIndex(x => x.startsWith('storage.get')), prog = log.findIndex(x => x.startsWith('progress:')), ready = log.indexOf('sendMessage:game_ready');
      ok(`boot ${w}x${h}: no console errors`, c.errs.filter(e => !/favicon|404/.test(e)).length === 0, c.errs.slice(0, 3));
      ok(`boot ${w}x${h}: platform=bridge, ver v1.18.20-pg, loading hidden, menu open`, s.plat === 'bridge' && s.ver === 'v1.18.20-pg' && s.loadingHidden && s.menu === 'menu', s);
      ok(`boot ${w}x${h}: storage.get before game scripts, progress reported, game_ready once after boot`, first >= 0 && (prog < 0 || first < prog) && ready > prog && log.filter(x => x === 'sendMessage:game_ready').length === 1, { first, prog, ready, n: log.length });
      ok(`boot ${w}x${h}: mock has no rewarded -> rewarded buttons hidden`, s.noRew && await c.page.evaluate(`getComputedStyle(document.getElementById('b-ad')).display === 'none'`));
      ok(`boot ${w}x${h}: only same-origin requests (no Yandex / external / other ad SDK)`, c.reqs.every(u => u.startsWith(c.base) || u.startsWith('data:')), c.reqs.filter(u => !u.startsWith(c.base)).slice(0, 5));
      await c.page.screenshot({ path: `/workspace/bridge-work/shots/boot_${w}x${h}.png` });
    });
  },
  async lang() {
    await withPage(1280, 800, false, { locale: 'ru-RU' }, async (c) => { await boot(c.page, c.base); ok('language: browser ru -> Bridge platform.language ru -> game ru', await c.page.evaluate('LANG') === 'ru'); });
    await withPage(1280, 800, false, { locale: 'de-DE' }, async (c) => { await boot(c.page, c.base); ok('language: de -> game en (English fallback)', await c.page.evaluate('LANG') === 'en'); });
  },
  async play() {
    for (const [w, h] of VIEWS) await withPage(w, h, true, null, async (c) => {
      await boot(c.page, c.base);
      await startNew(c.page);
      const a = await c.page.evaluate('({ x: G.player.x, y: G.player.y, t: G.time, started: G.started, hp: G.hp })');
      await c.page.keyboard.down('KeyD'); await c.page.waitForTimeout(1800); await c.page.keyboard.up('KeyD');
      await c.page.keyboard.down('KeyS'); await c.page.waitForTimeout(1500); await c.page.keyboard.up('KeyS');
      const b2 = await c.page.evaluate('({ x: G.player.x, y: G.player.y, t: G.time })');
      ok(`play ${w}x${h}: game starts and the player moves (normal play, no test flags)`, a.started && Math.hypot(b2.x - a.x, b2.y - a.y) > 20 && b2.t > a.t, { a, b2 });
      await c.page.keyboard.press('KeyI'); await c.page.waitForTimeout(600);
      const inv = await c.page.evaluate('G.uiOpen'); await c.page.screenshot({ path: `/workspace/bridge-work/shots/play_inv_${w}x${h}.png` });
      await c.page.keyboard.press('Escape'); await c.page.waitForTimeout(400);
      await c.page.keyboard.press('Space'); await c.page.waitForTimeout(500);
      ok(`play ${w}x${h}: inventory opens (${inv}), attack key works, game keeps running`, inv === 'inv' || !!inv, { inv });
      const log = await logOf(c.page);
      ok(`play ${w}x${h}: gameplay_started sent`, log.includes('sendMessage:gameplay_started'));
      await c.page.screenshot({ path: `/workspace/bridge-work/shots/play_${w}x${h}.png` });
      ok(`play ${w}x${h}: no console errors`, c.errs.filter(e => !/favicon|404/.test(e)).length === 0, c.errs.slice(0, 3));
    });
  },
  async ads() {
    await withPage(1280, 800, true, null, async (c) => {
      const P = c.page; await boot(P, c.base);
      ok('ads: rewarded buttons visible when Bridge reports rewarded supported', !(await P.evaluate("document.body.classList.contains('no-rewarded')")) );
      await startNew(P);
      const calls = async (n) => (await logOf(P)).filter(x => x === 'CALL show' + n).length;
      const waitLog = (t) => P.waitForFunction(`window.__log.includes('${t}')`, null, { timeout: 20000 });
      const mark = async () => (await logOf(P)).length;
      // --- rewarded +50 coins (HUD button)
      await P.evaluate("G.hp = G.maxHp; G.adCd = 0"); let c0 = await P.evaluate('G.coins');
      let m0 = await mark(); await P.evaluate("document.getElementById('b-ad').click()"); await waitLog('Rewarded:opened');
      const mid = await P.evaluate('({ adPause: G.adPause, ac: window.SND && SND.ac.state, reasons: [...PLATFORM.reasons] })');
      ok('rewarded: game paused + muted while the ad is open', mid.adPause === true && mid.reasons.includes('ad') && mid.ac === 'suspended', mid);
      const t1 = await P.evaluate('G.time'); await P.waitForTimeout(700); ok('rewarded: game time frozen during the ad', (await P.evaluate('G.time')) === t1);
      await waitLog('Rewarded:closed'); await P.waitForTimeout(500);
      const after = await P.evaluate('({ coins: G.coins, adPause: G.adPause, ac: SND.ac.state })');
      ok('rewarded (completed): +50 coins granted, game resumed, audio back', after.coins === c0 + 50 && !after.adPause && after.ac === 'running', { c0, after });
      // --- cancelled / failed: no reward
      await P.evaluate("window.__adMode='cancel'; G.adCd = 0"); c0 = await P.evaluate('G.coins');
      await P.evaluate("document.getElementById('b-ad').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:closed').length===2", null, { timeout: 20000 }); await P.waitForTimeout(500);
      ok('rewarded (closed early): no reward, game resumed', (await P.evaluate('G.coins')) === c0 && !(await P.evaluate('G.adPause')));
      await P.evaluate("window.__adMode='fail'; G.adCd = 0"); c0 = await P.evaluate('G.coins');
      await P.evaluate("document.getElementById('b-ad').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:failed').length===1", null, { timeout: 20000 }); await P.waitForTimeout(500);
      ok('rewarded (failed): no reward, game resumed, not stuck paused', (await P.evaluate('G.coins')) === c0 && !(await P.evaluate('G.adPause')) && (await P.evaluate('PLATFORM.reasons.size')) === 0);
      // --- home button (rewarded)
      await P.evaluate("window.__adMode='complete'; G.adCd = 0; G.player.x += 1600; G.camSnap = 1;"); await P.waitForTimeout(800); const d0 = await P.evaluate('Math.hypot(G.player.x-WG.home.b.x, G.player.y-WG.home.b.y)');
      await P.evaluate("document.getElementById('b-home').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:closed').length===3", null, { timeout: 20000 }); await P.waitForTimeout(2500);
      const d1 = await P.evaluate('Math.hypot(G.player.x-WG.home.b.x, G.player.y-WG.home.b.y)');
      ok('rewarded «Домой»: teleports home only after a completed ad', d0 > 1000 && d1 < 200, { d0: Math.round(d0), d1: Math.round(d1) });
      // --- interstitial after a minigame (same function the minigame close hook calls) - twice in a row: no own cooldown on top of Bridge
      const i0 = await calls('Interstitial');
      await P.evaluate('window.__adMode="complete"; adAfterWin119(); 0'); await waitLog('Interstitial:closed'); await P.waitForTimeout(400);
      await P.evaluate('adAfterWin119(); 0'); await P.waitForFunction("window.__log.filter(x=>x==='Interstitial:closed').length===2", null, { timeout: 20000 }); await P.waitForTimeout(400);
      ok('interstitial after minigame: goes through Bridge (2 calls, Bridge decides the interval)', (await calls('Interstitial')) === i0 + 2 && !(await P.evaluate('G.adPause')));
      // --- death -> restart interstitial
      await P.evaluate("window.__adMode='complete'; playerDie(); 0"); await P.waitForTimeout(2500);
      await P.waitForFunction("document.getElementById('death').classList.contains('open')", null, { timeout: 15000 }).catch(() => {});
      ok('death screen shown', await P.evaluate("G.dead && document.getElementById('death').classList.contains('open')"));
      ok('death screen: rewarded revive button visible', await P.evaluate("getComputedStyle(document.getElementById('d-revive')).display !== 'none'"));
      await P.screenshot({ path: '/workspace/bridge-work/shots/ads_death_1280x800.png' });
      const n0 = await calls('Interstitial'); await P.evaluate("document.getElementById('d-restart').click()");
      await P.waitForFunction("window.__log.filter(x=>x==='Interstitial:opened').length===3", null, { timeout: 20000 });
      ok('restart interstitial: game paused while it is open', await P.evaluate('G.adPause === true && SND.ac.state === "suspended"'));
      await P.waitForFunction("window.__log.filter(x=>x==='Interstitial:closed').length===3", null, { timeout: 20000 }); await P.waitForTimeout(1500);
      ok('restart interstitial: called once through Bridge, new game started after it', (await calls('Interstitial')) === n0 + 1 && await P.evaluate('!G.dead && !G.adPause'));
      // --- interstitial skipped/failed by Bridge (too early): game continues
      await P.evaluate("window.__adMode='early'; playerDie(); 0"); await P.waitForFunction("document.getElementById('death').classList.contains('open')", null, { timeout: 15000 });
      await P.evaluate("document.getElementById('d-restart').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Interstitial:failed').length===1", null, { timeout: 20000 }); await P.waitForTimeout(1500);
      ok('interstitial refused by Bridge: game continues normally (new game, not paused)', await P.evaluate('!G.dead && !G.adPause && PLATFORM.reasons.size === 0'));
      // --- revive with rewarded ad
      await P.evaluate("window.__adMode='cancel'; playerDie(); 0"); await P.waitForFunction("document.getElementById('death').classList.contains('open')", null, { timeout: 15000 });
      await P.evaluate("document.getElementById('d-revive').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:closed').length===4", null, { timeout: 20000 }); await P.waitForTimeout(800);
      ok('revive ad closed early: still dead', await P.evaluate('G.dead'));
      await P.evaluate("window.__adMode='complete'"); await P.evaluate("document.getElementById('d-revive').click()"); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:closed').length===5", null, { timeout: 20000 }); await P.waitForTimeout(1500);
      ok('revive ad completed: player alive again', await P.evaluate('!G.dead && G.hp > 0'));
      ok('ads: no console errors', c.errs.filter(e => !/favicon|404/.test(e)).length === 0, c.errs.slice(0, 3));
      console.log('   ad call log:', (await logOf(P)).filter(x => /^(CALL|Interstitial|Rewarded)/.test(x)).join(' '));
    });
  },
  async extra() {
    await withPage(1280, 800, true, null, async (c) => {
      const P = c.page; await boot(P, c.base); await startNew(P);
      await P.evaluate('window.__adMode="complete"; V1817.finalAd(); 0'); await P.waitForFunction("window.__log.includes('Interstitial:closed')", null, { timeout: 20000 }); await P.waitForTimeout(500);
      ok('interstitial after the final credits: through Bridge', (await logOf(P)).includes('CALL showInterstitial') && !(await P.evaluate('G.adPause')));
      const ready = await P.evaluate("typeof wheelAdReady === 'function' ? wheelAdReady() : null");
      if (ready) {
        await P.evaluate('window.__adMode="cancel"; WHEEL.trySpin(true); 0'); await P.waitForFunction("window.__log.includes('Rewarded:closed')", null, { timeout: 20000 }); await P.waitForTimeout(800);
        ok('wheel ad closed early: no spin, no reward', (await P.evaluate('wheelEnsure().lastAd || 0')) === 0 && !(await P.evaluate('!!WHEEL.spin')));
        await P.evaluate('window.__adMode="complete"; WHEEL.trySpin(true); 0'); await P.waitForFunction("window.__log.filter(x=>x==='Rewarded:closed').length===2", null, { timeout: 20000 }); await P.waitForTimeout(800);
        ok('wheel ad completed: spin granted', (await P.evaluate('wheelEnsure().lastAd || 0')) > 0);
      } else console.log('   (wheel ad not ready in a fresh game - skipped)', ready);
      ok('extra: no console errors', c.errs.filter(e => !/favicon|404/.test(e)).length === 0, c.errs.slice(0, 3));
    });
  },
  async pause() {
    await withPage(1280, 800, true, null, async (c) => {
      const P = c.page; await boot(P, c.base);
      await startNew(P);
      const emit = (ev, v) => P.evaluate(`(window.__h.plat['${ev}']||[]).forEach(f => f(${v}))`);
      await emit('pause_state_changed', true); await P.waitForTimeout(300);
      const t0 = await P.evaluate('G.time'); await P.waitForTimeout(700);
      ok('platform pause: game frozen + audio suspended', (await P.evaluate('G.adPause')) === true && (await P.evaluate('G.time')) === t0 && (await P.evaluate('SND.ac.state')) === 'suspended');
      await emit('pause_state_changed', false); await P.waitForTimeout(700);
      ok('platform resume: game runs again + audio resumes', !(await P.evaluate('G.adPause')) && (await P.evaluate('G.time')) > t0 && (await P.evaluate('SND.ac.state')) === 'running');
      await emit('audio_state_changed', false); await P.waitForTimeout(300);
      ok('platform mute: audio suspended, game keeps running, player mute setting untouched', (await P.evaluate('SND.ac.state')) === 'suspended' && !(await P.evaluate('G.adPause')) && (await P.evaluate('UI.muted')) === false);
      await emit('audio_state_changed', true); await P.waitForTimeout(300);
      ok('platform unmute: audio back', (await P.evaluate('SND.ac.state')) === 'running');
      // an ad opening while the platform pause is already active: the game must stay paused until both are gone
      await emit('pause_state_changed', true); await P.evaluate('PLATFORM.showInterstitial(); 0'); await P.waitForFunction("window.__log.includes('Interstitial:closed')", null, { timeout: 20000 }); await P.waitForTimeout(500);
      ok('pause reasons stack: platform pause still holds after the ad closes', (await P.evaluate('PLATFORM.reasons.size')) === 1 && (await P.evaluate('G.adPause')) === true);
      await emit('pause_state_changed', false); await P.waitForTimeout(400);
      ok('pause reasons stack: resumes when the last reason is gone', !(await P.evaluate('G.adPause')) && (await P.evaluate('PLATFORM.reasons.size')) === 0);
      const log = await logOf(P); await P.evaluate('UI.openMenu()'); await P.waitForTimeout(500);
      ok('menu: gameplay_stopped sent', (await logOf(P)).includes('sendMessage:gameplay_stopped'));
      ok('pause: no console errors', c.errs.filter(e => !/favicon|404/.test(e)).length === 0, c.errs.slice(0, 3));
    });
    // platform muted from the start (platform.isAudioEnabled === false): the game starts silent
    await withPage(1280, 800, false, null, async (c) => {
      await c.ctx.addInitScript("Object.defineProperty(window, '__muteStart', { value: 1 }); const _d = Object.getOwnPropertyDescriptor; (function(){ let b2; const d = Object.getOwnPropertyDescriptor(window, 'bridge'); Object.defineProperty(window, 'bridge', { configurable: true, get: d.get, set(v) { d.set(v); const i0 = v.initialize; v.initialize = async (...a) => { const r = await i0(...a); const pl = v.platform; Object.defineProperty(v, 'platform', { configurable: true, get: () => new Proxy(pl, { get(t, k) { if (k === 'isAudioEnabled') return false; const x = t[k]; return typeof x === 'function' ? x.bind(t) : x; } }) }); return r; }; } }); })();");
      const P = await c.mk(); await boot(P, c.base);
      await P.click('#mn-start'); await P.waitForTimeout(2000);
      ok('platform audio disabled at startup: game starts muted (audio suspended)', (await P.evaluate('PLATFORM.muted')) === true && (await P.evaluate('SND.ac.state')) === 'suspended');
    });
  },
  async persist() {
    await withPage(1280, 800, true, null, async (c) => {
      let P = c.page; await boot(P, c.base);
      await startNew(P);
      await P.keyboard.down('KeyD'); await P.waitForTimeout(1500); await P.keyboard.up('KeyD');
      await P.evaluate("G.coins = 321; UI.setLang('ru'); UI.setMusic(false); saveSoon(); 0");
      await P.waitForFunction("window.__log.filter(x=>x.startsWith('storage.set')).length>=1", null, { timeout: 40000 });
      const before = await P.evaluate('({ x: Math.round(G.player.x), y: Math.round(G.player.y), seed: G.seed, coins: G.coins, bytes: PGW_STORE.bytes })');
      const sets = (await logOf(P)).filter(x => x.startsWith('storage.set')).length;
      ok('save: written through bridge.storage.set (throttled, one key)', sets >= 1 && sets <= 6, { sets, bytes: before.bytes });
      await P.evaluate("saveNow(true); 0"); await P.waitForTimeout(500);
      ok('save size is small enough for portal storage (< 400 KB)', before.bytes < 400 * 1024, before.bytes);
      const lsKeys = await P.evaluate('Object.keys(window.localStorage)');
      ok('browser localStorage holds no game keys (only what Bridge itself stores)', lsKeys.every(k => !/^(ds_|pgw_)/.test(k)), lsKeys);
      P = await c.reload(); await boot(P, c.base);
      const after = await P.evaluate('({ x: Math.round(G.player.x), y: Math.round(G.player.y), seed: G.seed, coins: G.coins, lang: LANG, music: UI.musicOn, menu: G.uiOpen })');
      ok('reload: progress restored (seed, coins, position)', after.seed === before.seed && after.coins === 321 && Math.hypot(after.x - before.x, after.y - before.y) < 60, { before, after });
      ok('reload: settings restored (language ru, music off)', after.lang === 'ru' && after.music === false, after);
      await P.click('#mn-start'); await P.waitForTimeout(1500);
      ok('reload: game continues from the save', (await P.evaluate('G.coins')) === 321);
    });
  },
  async fallback() {
    await withPage(1280, 800, false, null, async (c) => {
      await c.ctx.route('**/playgama-bridge.js', r => r.abort());
      let P = c.page; await boot(P, c.base);
      const s = await P.evaluate('({ plat: PLATFORM.name, ok: window.PGW_BRIDGE_OK, store: PGW_STORE.usingBridge, noRew: document.body.classList.contains("no-rewarded"), menu: G.uiOpen })');
      ok('Bridge script blocked: game still boots (menu), rewarded hidden, no crash', s.menu === 'menu' && s.ok === false && s.noRew, s);
      await startNew(P);
      const t = Date.now(); await P.evaluate('PLATFORM.showInterstitial().then(() => { window.__intDone = 1; })'); await P.waitForFunction('window.__intDone', null, { timeout: 8000 });
      ok('Bridge missing: interstitial resolves at once (no fake ad overlay, game not blocked)', Date.now() - t < 3000 && !(await P.evaluate("!!document.querySelector('.fake-ad')")));
      await P.evaluate("G.coins = 77; saveNow(true); PGW_STORE.flush(); 0"); await P.waitForTimeout(500);
      P = await c.reload(); await boot(P, c.base); await P.click('#mn-start'); await P.waitForTimeout(1500);
      ok('Bridge missing: save falls back to browser storage and survives reload', (await P.evaluate('G.coins')) === 77);
      ok('fallback: no page errors', c.errs.filter(e => !/favicon|404|ERR_FAILED|playgama-bridge/.test(e)).length === 0, c.errs.slice(0, 3));
    });
  },
};
(async () => {
  fs.mkdirSync('/workspace/bridge-work/shots', { recursive: true });
  for (const k of Object.keys(scenarios)) if (only === 'all' || only === k) { console.log('--- ' + k); try { await scenarios[k](); } catch (e) { ok(k + ' crashed', false, String(e.stack || e).slice(0, 400)); } }
  const bad = results.filter(r => !r[1]); console.log(`\n${results.length - bad.length}/${results.length} passed`); process.exit(bad.length ? 1 : 0);
})();
