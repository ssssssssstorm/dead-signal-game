'use strict';
const GAME_VER = 'v1.18.20-pg';
// ===== DOM UI: HUD, objectives, compass, hotbar, inventory, journal, trader, bestiary, settings, menu, welcome, death screen =====
const SVG = { food: ico('meat'), play2: ico('tv'), shield: ico('shield', 'shield'), bag: ico('bag'), book: ico('book'), skull: ico('skull'), gear: ico('gear'), sndOn: ico('sndOn'), sndOff: ico('sndOff'), pause: ico('pause'), play: ico('play'),
  heart: ico('heart'), coin: ico('coin', 'coin'), ammo: ico('ammo', 'ammo'), trash: ico('trash'), signal: ico('signal'), sword: ico('knife'), moon: ico('moon'), sun: ico('sun'), hand: ico('hand'), star: ico('star'), close: ico('close'), map: ico('map'), skill: ico('skill'), wheel: ico('wheel') };
const QICON_K = { kill: 'target', fish: 'fish', water: 'drop', feed: 'bowl', bring: 'box', harvest: 'tomato', gather: 'mushroom', clear: 'swords' };
const QICON = new Proxy({}, { get: (o, k) => ico(QICON_K[k] || 'flag') });
const UI = {
  muted: false, musicOn: true, el: {},
  init(v) {
    try { UI.muted = localStorage.getItem('ds_mute') === '1'; UI.musicOn = localStorage.getItem('ds_music') !== '0'; } catch (e) {}
    const root = document.getElementById('ui'); KIT.init();
    root.innerHTML = `
    <div id="hud">
      <div id="hud-left">
      <div id="obj"><div class="loc"></div><div class="ph"><span data-t="objectives"></span></div><ul></ul></div>
      <div id="minimap">
        <canvas id="mini-cv" width="180" height="180"></canvas>
        <button type="button" class="mini-hide" id="b-map-hide" title="-">–</button>
        <button type="button" class="mini-icon ibtn" id="b-map-icon" title="+">${SVG.map}<span class="mini-plus" aria-hidden="true">+</span></button>
      </div>
      </div>
      <div id="bossbar"><div class="nm"></div><div class="bb"><i></i></div></div>
      <div id="compass" class="pe-none"><div class="dial"><i></i></div><span></span></div>
      <div id="clock"><div class="cpanel"><div class="leds"><i class="g on"></i><i class="dng"></i></div><div class="tm"><span class="moon"></span><span class="tt"><b>08:00</b><small></small></span></div></div>
        <div class="tools"><button class="ibtn" data-open="inv" title="I">${SVG.bag}</button><button class="ibtn" data-open="journal" title="J">${SVG.book}</button><button class="ibtn" data-open="bestiary" title="B">${SVG.skull}</button><button class="ibtn mapbtn" id="b-map" title="M">${SVG.map}</button><button class="ibtn" data-open="skills" title="K" id="b-skills">${SVG.skill}</button><button class="ibtn" data-open="wheel" title="" id="b-wheel">${SVG.wheel}</button><button class="ibtn" id="b-snd">${SVG.sndOn}</button><button class="ibtn" id="b-menu" title="Esc">${SVG.pause}</button></div>
        <div class="adbtns"><button class="btn sm adbtn" id="b-ad">${SVG.play2}<span></span></button><button class="btn sm adbtn" id="b-home">${SVG.play2}<span></span></button></div><div class="build" id="build">${GAME_VER}</div></div>
      <div id="bottom"><div id="stats"><div class="hp">${SVG.heart}<div class="bar"><i></i></div><span class="num"></span></div><div class="hp stam" id="s-stam" title="">${ico('bolt')}<div class="bar"><i></i></div></div><div class="hp food">${SVG.food}<div class="bar"><i></i></div></div><div class="stat lvl" id="s-lvl" title="K">${SVG.star}<b></b><i><em></em></i></div><div class="stat">${SVG.coin}<b id="s-coins"></b></div><div class="stat ammo" id="s-ammowrap" title=""><em id="s-akind"></em>${SVG.ammo}<b id="s-ammo"></b></div><div class="stat" id="s-arm" style="display:none">${SVG.shield}<b></b></div></div><div id="slots"></div></div>
      <div id="touch"><div id="joy-zone"><div id="joy-base"><div id="joy-knob"></div></div></div><div id="tbtns"><button class="tb" id="btn-act" aria-label="E" title="E"><span class="ekey">E</span></button><button class="tb" id="btn-atk">${SVG.sword}</button></div></div>
    </div>
    <div id="toasts" class="pe-none"></div>
    <div id="sink" hidden><div class="bar"><i></i></div><span></span></div>
    <div id="flyfx" class="pe-none"></div>
    <div id="dialog"><div class="por"><canvas width="96" height="84"></canvas></div><div style="flex:1;min-width:0"><div class="dn"></div><div class="dt"></div><div class="db"></div></div></div>
    <div class="modal" id="m-inv"><div class="panel" id="inv"><div class="ph"><span data-t="inventory"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-journal"><div class="panel" id="journal" style="width:min(34em,96vw)"><div class="ph"><span data-t="journal"></span><span class="x" data-close>${SVG.close}</span></div><div class="tabs"><div class="tab on" data-jt="a" data-t="active"></div><div class="tab" data-jt="all" data-t="allq"></div><div class="tab" data-jt="ach" data-t="achTab"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-craft"><div class="panel" id="craft" style="width:min(31em,96vw)"><div class="ph"><span data-t="workbench"></span><span class="x" data-close>${SVG.close}</span></div><div class="tabs"><div class="tab on" data-ct="c" data-t="craftT"></div><div class="tab" data-ct="u" data-t="upgT"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-stash"><div class="panel" id="stashp"><div class="ph"><span data-t="stashT"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-trader"><div class="panel" id="trade"><div class="ph"><span data-t="trader"></span><span id="tr-name" style="font-family:var(--hand);font-size:1.35em;font-weight:700;color:#f0e2c0;text-shadow:0 1px 0 #000"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-bestiary"><div class="panel" id="best"><div class="ph"><span data-t="bestiary"></span><span class="x" data-close>${SVG.close}</span></div><div class="tabs"><div class="tab on" data-bt="chars" data-t="chars"></div><div class="tab" data-bt="animals" data-t="animals"></div><div class="tab" data-bt="monsters" data-t="monsters"></div><div class="tab" data-bt="items" data-t="items"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-map"><div class="panel" id="mapsheet"><div class="ph"><span data-t="map"></span><span class="x" data-close>${SVG.close}</span></div>
      <div class="mapbody"><canvas id="map-cv"></canvas>
        <div class="maptools"><button type="button" class="ibtn" id="map-zout">−</button><button type="button" class="ibtn" id="map-me">${ico('compass')}</button><button type="button" class="ibtn" id="map-goal" hidden>${ico('flag')}</button><button type="button" class="ibtn" id="map-zin">+</button></div>
        <ul class="mapleg"></ul>
      </div></div></div>
    <div class="modal" id="m-skills"><div class="panel" id="skillp"><div class="ph"><span data-t="skillTree"></span><span class="skpts" id="sk-pts"></span><span class="x" data-close>${SVG.close}</span></div><div class="tabs sktabs"><div class="tab on" data-sk="f" data-t="skBr_f"></div><div class="tab" data-sk="s" data-t="skBr_s"></div><div class="tab" data-sk="t" data-t="skBr_t"></div></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-wheel"><div class="panel" id="wheelp"><div class="ph"><span data-t="whTitle"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-settings"><div class="panel" id="settings"><div class="ph"><span data-t="settings"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div></div>
    <div class="modal" id="m-paper"><div class="panel" id="paperp"><div class="ph"><span id="paper-t"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody" id="paper-b"></div></div></div>
    <div class="modal" id="m-pause"><div class="panel" id="pausep"><div class="ph"><span data-t="paused"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"><button class="btn pri" id="p-resume" data-t="resume"></button><button class="btn" id="p-settings" data-t="settings"></button><button class="btn" id="p-menu" data-t="menu"></button><div class="build">${GAME_VER}</div></div></div></div>
    <div class="modal" id="m-welcome"><div class="panel" id="welcome"><div class="nails"><i></i><i></i></div><div class="wb"><h2 data-t="welcomeTitle"></h2><p data-t="welcome"></p><button class="btn pri" id="w-go" data-t="go"></button></div><div class="nails" style="padding:0 .7em .55em"><i></i><i></i></div></div></div>
    <div id="death"><div class="dbox"><div class="lost" data-t="sigLost"></div><h1 data-t="died"></h1><p data-t="diedSub"></p><div class="dstat"></div><button class="btn pri" id="d-revive">${SVG.play2}<span data-t="revive"></span></button><button class="btn" id="d-revive-coin"><span data-t="reviveCoin"></span><small></small></button><button class="btn" id="d-restart"><span data-t="restart"></span><small data-t="restartSub"></small></button></div></div>
    <div id="menu"><div class="gear"><button class="ibtn langtg" id="mn-lang">EN</button><button class="ibtn" id="mn-snd">${SVG.sndOn}</button><button class="ibtn" id="mn-gear">${SVG.gear}</button></div>
      <div class="center"><div class="logo"><span class="l1">PG</span><i class="lbar"></i><span class="l2">WORLD</span></div>
        <div class="tune pe-none"><canvas class="scope" width="320" height="64"></canvas><div class="freq"><i></i></div><div class="fl"><span class="fs" data-t="scanning"></span><b class="fq">104.7 MHz</b></div></div>
        <div class="tagline" data-t="tagline"></div><div class="mb"><button class="btn pri" id="mn-start"></button><button class="btn" id="mn-wheel">${SVG.wheel}<span data-t="whTitle"></span></button><button class="btn" id="mn-best" data-t="bestiary"></button></div><div class="mstat"></div></div>
      <div class="author" data-t="author"></div><div class="ver">${GAME_VER}</div></div>`;
    const $ = (s) => root.querySelector(s); UI.$ = $; UI.root = root;
    root.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { ev('click'); UI.toggle(b.dataset.open); });
    root.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { ev('click'); UI.closePanel(); });
    root.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', (e) => { if (e.target === m) UI.closePanel(); }));
    root.querySelectorAll('[data-jt]').forEach(t => t.onclick = () => { UI.jtab = t.dataset.jt; UI.renderJournal(); });
    root.querySelectorAll('[data-ct]').forEach(t => t.onclick = () => { UI.ctab = t.dataset.ct; UI.renderCraft(); });
    root.querySelectorAll('[data-bt]').forEach(t => t.onclick = () => { UI.btab = t.dataset.bt; UI.renderBestiary(); });
    $('#b-snd').onclick = () => UI.setMute(!UI.muted); $('#mn-snd').onclick = () => UI.setMute(!UI.muted);
    const aw = $('#s-ammowrap'); if (aw) aw.onclick = () => { ev('click'); if (typeof cycleRifleAmmo === 'function') cycleRifleAmmo(); };
    $('#b-menu').onclick = () => { ev('click'); UI.openModal('pause'); };
    $('#p-resume').onclick = () => { ev('click'); UI.closePanel(); }; $('#p-settings').onclick = () => { ev('click'); UI.openModal('settings'); }; $('#p-menu').onclick = () => { ev('click'); UI.closePanel(); saveNow(); UI.openMenu(); };
    $('#b-ad').onclick = () => { ev('click'); adReward(G.hp < G.maxHp * 0.5 ? 'medkit' : 'coins'); };
    $('#b-home').onclick = () => { ev('click'); adReward('home'); };
    $('#mn-lang').onclick = () => UI.setLang(LANG === 'ru' ? 'en' : 'ru');
    $('#mn-gear').onclick = () => { ev('click'); UI.toggle('settings'); };
    $('#mn-start').onclick = () => UI.startGame();
    $('#mn-best').onclick = () => { ev('click'); UI.toggle('bestiary'); };
    $('#mn-wheel').onclick = () => { ev('click'); UI.toggle('wheel'); };
    $('#s-lvl').onclick = () => { if (!G.started || G.dead) return; ev('click'); UI.toggle('skills'); };
    UI.sktab = 'f';
    root.querySelectorAll('[data-sk]').forEach(t => t.onclick = () => { UI.sktab = t.dataset.sk; UI.renderSkills(); });
    $('#w-go').onclick = () => { ev('click'); UI.closePanel(); };
    $('#d-revive').onclick = () => { ev('click'); reviveWithAd(); };
    $('#d-revive-coin').onclick = () => { ev('click'); reviveWithCoins(); };
    $('#d-restart').onclick = () => { ev('click'); restartWithAd(); };
    UI.jtab = 'a'; UI.btab = 'chars'; UI.sel = 0;
    UI.resize(v); UI.applyLang(); UI.setMute(UI.muted); UI.refresh(); if (typeof MAP !== 'undefined') MAP.init();
    const touch = MOBILE || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
    G.touchMode = touch; document.body.classList.toggle('touch', touch);
    document.getElementById('loading').classList.add('hide');
  },
  resize(v) { const s = Math.min(v.cssW, v.cssH); const dpr = v.pw / v.cssW; let u = clamp(9 + s * 0.009, 13, 22); if (dpr < 1.5) u = s >= 860 ? 20 : s >= 620 ? 16 : 14; if (v.cssH < 430) u = Math.min(u, 12.5); if (v.cssW <= 360 && v.cssH < 700) u = Math.min(u, 13);
    document.documentElement.style.setProperty('--u', u + 'px');
    const px = Math.max(1, (v.P || 3) / 2 / dpr); document.documentElement.style.setProperty('--px', (Math.round(px * 4) / 4) + 'px');
    const st = document.documentElement.style;
    st.setProperty('--vvw', v.cssW + 'px'); st.setProperty('--vvh', v.cssH + 'px');
    st.setProperty('--vv-left', (v.offX || 0) + 'px'); st.setProperty('--vv-top', (v.offY || 0) + 'px');
    document.body.classList.toggle('narrow', v.cssW < 560); document.body.classList.toggle('short', v.cssH < 430);
    document.body.classList.toggle('portrait', v.cssH > v.cssW + 1); document.body.classList.toggle('compact', v.cssH < 640 || v.cssW < 380); document.body.classList.toggle('tiny', v.cssW < 348);
    UI.pixelFrames(); UI.measureHud(); },
  pixelFrames() { if (UI._pf) return; UI._pf = 1; const mk = (n, outer, hi, lo, fill, inner) => { const c = document.createElement('canvas'); c.width = c.height = n * 2 + 1; const x = c.getContext('2d'); const W = c.width; x.fillStyle = fill; x.fillRect(1, 1, W - 2, W - 2);
      x.fillStyle = outer; x.fillRect(1, 0, W - 2, 1); x.fillRect(1, W - 1, W - 2, 1); x.fillRect(0, 1, 1, W - 2); x.fillRect(W - 1, 1, 1, W - 2);
      x.fillStyle = hi; x.fillRect(1, 1, W - 2, 1); x.fillRect(1, 1, 1, W - 2); x.fillStyle = lo; x.fillRect(1, W - 2, W - 2, 1); x.fillRect(W - 2, 2, 1, W - 3);
      if (n >= 3 && inner) { x.fillStyle = inner; x.fillRect(2, 2, W - 4, 1); x.fillRect(2, 2, 1, W - 4); x.fillRect(2, W - 3, W - 4, 1); x.fillRect(W - 3, 2, 1, W - 4); x.fillStyle = fill; x.fillRect(3, 3, W - 6, W - 6); }
      return `url(${c.toDataURL()})`; };
    const st = document.documentElement.style;
    st.setProperty('--pf', mk(3, '#0b0807', '#8a6a44', '#2e2016', 'rgba(24,19,15,0.95)', '#4a3828'));
    st.setProperty('--pfs', mk(3, '#0b0807', '#4a3a2a', '#1a120c', 'rgba(14,11,9,0.88)', '#2a2018'));
    st.setProperty('--pfr', mk(3, '#0b0807', '#c05030', '#4a120c', 'rgba(38,14,12,0.92)', '#7a2818'));
    st.setProperty('--pfb', mk(2, '#0b0807', '#7a6040', '#241a12', '#3a2e22'));
    st.setProperty('--pfo', mk(2, '#0b0807', '#ffd27a', '#8a4a14', '#c8822c'));
    st.setProperty('--pfd', mk(2, '#0b0807', '#e07a6a', '#4a120c', '#8a2e24'));
    st.setProperty('--pfs2', mk(2, '#0b0807', '#3a3026', '#120e0a', 'rgba(10,8,7,0.85)'));
    st.setProperty('--pf1', mk(2, '#0b0807', '#6cc04a', '#24481a', 'rgba(14,22,10,0.88)'));
    st.setProperty('--pf2', mk(2, '#0b0807', '#4aa2f0', '#16385a', 'rgba(10,16,26,0.88)'));
    st.setProperty('--pfn', mk(3, '#04060b', '#5a6c8e', '#121826', 'rgba(16,22,38,0.84)', '#283450'));
    st.setProperty('--pfnb', mk(2, '#04060b', '#b8c0cc', '#353c4a', '#232a38'));
    st.setProperty('--pfno', mk(2, '#04060b', '#ffe2a0', '#7a5418', '#34301f'));
    st.setProperty('--pf3', mk(2, '#0b0807', '#f2a83a', '#5a3410', 'rgba(28,18,8,0.88)')); },
  measureHud() {
    const hud = document.getElementById('hud');
    const vv = window.visualViewport;
    const VW = vv ? vv.width : window.innerWidth, VH = vv ? vv.height : window.innerHeight;
    const ox = vv ? vv.offsetLeft : 0, oy = vv ? vv.offsetTop : 0;
    const hide = !hud || document.body.classList.contains('hud-off') || document.body.classList.contains('panel-open');
    const vis = (el) => {
      if (hide || !el) return false;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
      const r = el.getBoundingClientRect(); return r.width >= 4 && r.height >= 4;
    };
    const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - ox, t: r.top - oy, r: r.right - ox, b: r.bottom - oy }; };
    const boxes = [];
    let b = 10, tpad = 12;
    const skipDialog = document.body.classList.contains('dialog-open');
    const mid = VW / 2;
    for (const sel of skipDialog ? ['#hud-left', '#clock', '#compass', '#bossbar'] : ['#hud-left', '#clock', '#compass', '#bossbar', '#bottom', '#joy-zone', '#tbtns']) {
      const el = document.querySelector(sel);
      if (!vis(el)) continue;
      const x = box(el); boxes.push(x);
      if (sel === '#bottom' || sel === '#joy-zone' || sel === '#tbtns') b = Math.max(b, VH - x.t + 8);
      else if (x.l < mid + 48 && x.r > mid - 48) tpad = Math.max(tpad, x.b + 8);
      else tpad = Math.max(tpad, Math.min(x.b + 8, 36));
    }
    G.hudPad = { t: tpad, b, l: 10, r: 10, boxes, vw: VW, vh: VH };
    document.documentElement.style.setProperty('--hud-b', b + 'px');
  },
  flyIcon(id, fromEl) {
    const layer = document.getElementById('flyfx'); if (!layer) return;
    const dst = document.querySelector('#inv .tcol h4 .coinline') || document.querySelector('#clock [data-open="inv"]') || document.querySelector('#bottom') || document.querySelector('#s-coins');
    const sr = (fromEl && fromEl.getBoundingClientRect) ? fromEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0 };
    const dr = dst ? dst.getBoundingClientRect() : { left: window.innerWidth - 48, top: 36, width: 36, height: 36 };
    const el = document.createElement('div'); el.className = 'fly';
    const ic = (typeof ICON !== 'undefined' && ICON[id]) ? ICON[id] : null;
    if (ic) { const c = document.createElement('canvas'); c.width = 80; c.height = 80; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(ic, 0, 0, 80, 80); el.appendChild(c); }
    el.style.left = (sr.left + sr.width / 2 - 20) + 'px'; el.style.top = (sr.top + sr.height / 2 - 20) + 'px';
    layer.appendChild(el);
    const dx = (dr.left + dr.width / 2) - (sr.left + sr.width / 2);
    const dy = (dr.top + dr.height / 2) - (sr.top + sr.height / 2);
    requestAnimationFrame(() => { el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.4)'; el.style.opacity = '0.15'; });
    setTimeout(() => el.remove(), 620);
  },
  applyLang() { UI.root.querySelectorAll('[data-t]').forEach(e => e.textContent = T(e.dataset.t)); document.title = T('title'); { const b1 = UI.$('#mn-stats'), b2 = UI.$('#mn-ach'); if (b1) b1.textContent = T('statsTitle'); if (b2) b2.textContent = T('achTab'); } document.documentElement.lang = LANG; UI.$('#mn-lang').textContent = LANG === 'ru' ? 'EN' : 'RU'; UI.$('#mn-start').textContent = G.everStarted ? T('cont') : T('start'); UI._loc = null; UI.refresh(); if (G.uiOpen && G.uiOpen !== 'menu') UI.renderPanel(G.uiOpen); },
  setLang(l) { LANG = l; try { localStorage.setItem('ds_lang', l); } catch (e) {} ev('click'); UI.applyLang(); },
  setMute(m) { UI.muted = m; try { localStorage.setItem('ds_mute', m ? '1' : '0'); } catch (e) {} applyAudioState(); const ic = m ? SVG.sndOff : SVG.sndOn; UI.$('#b-snd').innerHTML = ic; UI.$('#mn-snd').innerHTML = ic; if (G.uiOpen === 'settings') UI.renderSettings(); },
  setMusic(m) { UI.musicOn = !!m; try { localStorage.setItem('ds_music', UI.musicOn ? '1' : '0'); } catch (e) {} applyAudioState(); if (typeof saveSoon === 'function') saveSoon(); if (G.uiOpen === 'settings') UI.renderSettings(); },
  openMenu() { G.uiOpen = 'menu'; G.started = false; UI.$('#menu').classList.add('open'); document.body.classList.add('hud-off'); UI.$('#mn-start').textContent = G.everStarted ? T('cont') : T('start');
    UI.$('#menu .mstat').innerHTML = G.killsTotal ? `${SVG.skull}<span>${T('kills')}: <b>${G.killsTotal}</b></span>` : ''; PLATFORM.gameplayStop(); },
  startGame() { unlockAudio(); ev('click'); UI.$('#menu').classList.remove('open'); document.body.classList.remove('hud-off'); G.uiOpen = null; G.camOverride = null; G.camSnap = 1; const first = !G.everStarted; G.everStarted = true; G.started = true; PLATFORM.gameplayStart(); if (first) setTimeout0(0.3, () => { if (G.uiOpen === 'gender') return; UI.welcome(); }); saveSoon(); },
  welcome() { UI.openModal('welcome'); ev('paper'); },
  syncChrome() { const open = !!(G.uiOpen && G.uiOpen !== 'menu'); document.body.classList.toggle('panel-open', open); document.body.classList.toggle('dialog-open', !!G.dialog); UI.measureHud(); },
  openModal(name) { UI.root.querySelectorAll('.modal').forEach(m => m.classList.remove('open')); const m = UI.$('#m-' + name); if (!m) return; m.classList.add('open'); G.uiOpen = name; UI.renderPanel(name); if (typeof PLATFORM !== 'undefined') PLATFORM.gameplayStop(); UI.syncChrome(); if (typeof applyAudioState === 'function') applyAudioState(); },
  toggle(name) { if (G.uiOpen === name) { UI.closePanel(); return; } if (G.dead) return; if (G.uiOpen === 'menu' && name !== 'settings' && name !== 'bestiary' && name !== 'wheel') return; UI.prevMenu = G.uiOpen === 'menu'; if (UI.prevMenu) UI.$('#menu').classList.remove('open'); UI.openModal(name); ev('open'); },
  closePanel() { UI.root.querySelectorAll('.modal').forEach(m => m.classList.remove('open')); G.uiOpen = null; UI.trader = null; if (UI.prevMenu) { UI.prevMenu = false; UI.openMenu(); } else if (G.started && !G.dead && typeof PLATFORM !== 'undefined') PLATFORM.gameplayStart(); UI.syncChrome(); if (typeof applyAudioState === 'function') applyAudioState(); },
  renderPanel(n) { if (n === 'inv') UI.renderInv(); if (n === 'journal') UI.renderJournal(); if (n === 'trader') UI.renderTrader(); if (n === 'bestiary') UI.renderBestiary(); if (n === 'settings') UI.renderSettings(); if (n === 'craft') UI.renderCraft(); if (n === 'stash') UI.renderStash(); if (n === 'map') UI.renderMap(); if (n === 'skills') UI.renderSkills(); if (n === 'wheel') WHEEL.render(); if (n === 'paper') UI.renderPaper(); },
  openPaper(k) { UI.paperK = k === 'robots' ? 'robots' : 'virus'; ev('paper'); UI.openModal('paper'); },
  renderPaper() { const k = UI.paperK === 'robots' ? 'robots' : 'virus'; const title = T(k === 'robots' ? 'paperRobotT' : 'paperVirusT'); const body = T(k === 'robots' ? 'paperRobot' : 'paperVirus'); const ht = UI.$('#paper-t'); if (ht) ht.textContent = title; const b = UI.$('#paper-b'); if (b) b.innerHTML = '<p>' + body.replace(/\n/g, '</p><p>') + '</p>'; },
  slotHTML(id, n, extra = '') { if (!id) return `<div class="slot empty ${extra}"></div>`; const it = ITEMS[id]; return `<div class="slot r${it.r} ${extra}" title="${NM(it)}"><img src="${ICON_URL[id]}" alt="">${n > 1 ? `<span class="n">${n}</span>` : ''}</div>`; },
  toast(txt, cls = '') { if (!UI.$) return; const box = UI.$('#toasts'); const raw = String(txt); const last = box && box.lastElementChild; if (last && last._raw === raw && last._exp > G.t) return; const d = document.createElement('div'); d.className = 'toast ' + cls; d.innerHTML = glyphs(txt); d._exp = G.t + 2.6; d._raw = raw; box.appendChild(d); while (box.children.length > 4) box.firstChild.remove(); },
  fade(fn) {
    const el = document.getElementById('fade');
    if (!el) { if (fn) fn(); return Promise.resolve(); }
    el.classList.add('on');
    return new Promise((res) => {
      setTimeout(() => { if (fn) fn(); requestAnimationFrame(() => { el.classList.remove('on'); setTimeout(res, 360); }); }, 360);
    });
  },

  refresh() {
    if (!UI.$ || !G.player) return; const $ = UI.$;
    const ul = $('#obj ul'); ul.innerHTML = glyphsHTML(storyLi()) + G.quests.slice(0, G.story && G.story.step < 5 ? 3 : 4).map(q => { const Q = QBY[q.id]; const pr = Q.n ? `${Math.min(q.prog || 0, Q.n)}/${Q.n}` : (q.done ? '' : '+' + (typeof questReward === 'function' ? questReward(Q) : Q.reward)); return `<li class="${q.done ? 'done' : ''}"><span class="cb">${q.done ? ico('check') : QICON[Q.t]}</span><span>${NM(Q)}</span><span class="pr">${pr}</span></li>`; }).join('') || `<li style="color:var(--dim)">${T('empty')}</li>`;
    const lv = $('#s-lvl'); lv.querySelector('b').textContent = G.level || 1; lv.querySelector('em').style.width = Math.round(100 * (G.xp || 0) / xpNeed(G.level || 1)) + '%';
    $('#s-coins').textContent = G.coins; const am = ammoFor(heldId()); $('#s-ammo').textContent = am ? invCount(am) : '—';
    const ak = $('#s-akind'); if (ak) { ak.textContent = am === 'ammoRD' ? T('ammoRDShort') : am === 'ammoR' ? T('ammoRShort') : am === 'ammo' ? T('ammoPistolShort') : ''; ak.classList.toggle('hi', am === 'ammoRD'); }
    const aw = $('#s-ammowrap'); if (aw) { aw.classList.toggle('can', !!(heldId() && ammoKinds(heldId()).length > 1)); aw.classList.toggle('none', !am); }
    const arm = $('#s-arm'); arm.style.display = G.armor ? '' : 'none'; if (G.armor) arm.querySelector('b').textContent = Math.round(ITEMS[G.armor].armor * 100) + '%';
    let h = ''; for (let i = 0; i < HOTBAR; i++) { const s = G.inv[i]; h += UI.slotHTML(s ? s.id : null, s ? s.n : 0, i === G.sel ? 'act' : '').replace('<div class="slot', `<div data-q="${i}" class="slot`).replace(/<\/div>$/, `<span class="k">${i + 1}</span></div>`); }
    $('#slots').innerHTML = h; $('#slots').querySelectorAll('[data-q]').forEach(s => s.onclick = () => { const i = +s.dataset.q; if (G.sel === i) playerAttack(); else selectSlot(i); });
    if (G.uiOpen === 'inv') UI.renderInv(); if (G.uiOpen === 'trader') UI.renderTrader(); if (G.uiOpen === 'craft') UI.renderCraft(); if (G.uiOpen === 'stash') UI.renderStash(); if (G.uiOpen === 'journal') UI.renderJournal(); if (G.uiOpen === 'skills') UI.renderSkills();
  },
  frame() {
    if (!UI.$ || !G.player) return; const $ = UI.$;
    const hh = Math.floor(G.time / 60) % 24, m = Math.floor(G.time % 60); const ts = String(hh).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    if (UI._ts !== ts) { UI._ts = ts; $('#clock .tm b').textContent = ts; $('#clock .tm small').textContent = T('day') + ' ' + G.day; const w = typeof AMB !== 'undefined' ? AMB.wx : null, wk = w && G.scene === WORLD ? (w.storm > 0.3 ? 'bolt' : (w.snow || 0) > 0.25 ? 'snow' : w.rain > 0.2 ? 'rain' : w.fog > 0.25 ? 'fog' : '') : '', night = (wk || (nightK() > 0.5 ? 'moon' : 'sun')); if (UI._night !== night) { UI._night = night; $('#clock .moon').innerHTML = ico(night); } }
    const hp = Math.round(G.hp); if (UI._hp !== hp) { UI._hp = hp; $('.hp .bar i').style.width = (G.hp / G.maxHp * 100) + '%'; $('.hp .num').textContent = hp; }
    const fd = Math.round(G.food); if (UI._fd !== fd) { UI._fd = fd; const fb = $('.food .bar i'); fb.style.width = fd + '%'; $('.food').classList.toggle('low', fd < 20); }
    const stEl = $('.hp.stam'); if (stEl) { const sm = Math.max(0, Math.min(100, G.stam == null ? 100 : G.stam)); const si = stEl.querySelector('.bar i'); if (si) si.style.width = sm + '%'; stEl.classList.toggle('lock', !!G.stamLock); stEl.classList.toggle('low', sm < 25); }
    // location name
    if (G.frame % 20 === 0) { const p = G.player; let loc; if (G.scene !== WORLD) loc = G.scene.kind === 'cave' ? T('caveName') : (G.scene.kind === 'lab' ? T('labName') : ((G.scene.b && G.scene.b.village ? NM({ ru: G.scene.b.village.name[0], en: G.scene.b.village.name[1] }) + ' · ' : '') + T('house'))); else { const v = villagesNear(p.x, p.y, 0)[0]; loc = v ? T('village') + ' ' + NM({ ru: v.name[0], en: v.name[1] }) : T(biomeName(p.x, p.y) === 'rocky' ? 'wild' : biomeName(p.x, p.y)); } if (loc !== UI._loc) { UI._loc = loc; $('#obj .loc').textContent = loc; } }
    // boss bar
    const boss = G.ents.find(e => e.key === 'boss' && !e.dead); const show = !!boss && Math.hypot(boss.x - G.player.x, boss.y - G.player.y) < 260; const bb = $('#bossbar'); if (show !== UI._bs) { UI._bs = show; bb.style.display = show ? 'block' : 'none'; $('#bossbar .nm').textContent = T('boss') + ' · ' + NM({ ru: CHARS.boss.name[0], en: CHARS.boss.name[1] }).replace(/^Босс: |^Boss: /, ''); } if (show) $('#bossbar .bb i').style.width = (boss.hp / boss.maxHp * 100) + '%';
    for (const d of [...$('#toasts').children]) { if (G.t > d._exp) d.classList.add('out'); if (G.t > d._exp + 0.45) d.remove(); }
    $('#btn-act').classList.toggle('ready', !!G.prompt);
    // quest compass
    const cp = $('#compass'); const tq = G.scene === WORLD && G.started && !G.uiOpen ? questTarget() : null;
    if (tq) { const p = G.player, dx = tq.x - p.x, dy = tq.y - p.y, d = Math.hypot(dx, dy); if (d > 90) { cp.style.display = 'flex'; cp.querySelector('i').style.transform = `rotate(${Math.atan2(dy, dx)}rad)`; const lab = (tq.story ? 'signal' : tq.giver ? 'box' : 'swords') + '|' + Math.round(d / 10); if (cp._l !== lab) { cp._l = lab; cp.querySelector('span').innerHTML = ico(tq.story ? 'signal' : tq.giver ? 'box' : 'swords') + Math.round(d / 10) + ' ' + T('mU'); } } else cp.style.display = 'none'; } else cp.style.display = 'none';
    // ad button
    const ab = $('#b-ad'); const lowHp = G.hp < G.maxHp * 0.5; const lab = (G.adCd > 0 ? Math.ceil(G.adCd) + T('secU') : lowHp ? '+' + NM(ITEMS.medkit) : T('adCoins')); if (ab._l !== lab) { ab._l = lab; ab.querySelector('span').textContent = lab; ab.classList.toggle('cd', G.adCd > 0); }
    const hb = $('#b-home'); if (hb) { const busy = homeAdBusy(); const hlab = (G.adCd > 0 ? Math.ceil(G.adCd) + T('secU') : T('adHome')); if (hb._l !== hlab) { hb._l = hlab; hb.querySelector('span').textContent = hlab; } hb.classList.toggle('cd', G.adCd > 0 || !!busy); hb.disabled = false; }
    const dng = G.ents.some(e => e.kind === 'enemy' && !e.dead && e.state === 'chase'); if (dng !== UI._dng) { UI._dng = dng; $('#clock .leds .dng').classList.toggle('on', dng); }
    if (G.uiOpen === 'menu') { const lk = KIT.scope(UI._scope || (UI._scope = $('#menu .scope')), G.t); const f = 0.5 + Math.sin(G.t * 0.21) * 0.32 + Math.sin(G.t * 0.77) * 0.05; $('#menu .freq i').style.transform = `translateX(${(f - 0.5) * 16}em)`;
      const st = lk > 0.6 ? 'sigFound' : 'scanning'; if (UI._sst !== st) { UI._sst = st; $('#menu .fs').textContent = T(st); } if (G.frame % 8 === 0) $('#menu .fq').textContent = (88 + f * 20).toFixed(1) + ' MHz'; }
    if (G.uiOpen === 'bestiary') UI.animBestiary();
    if (UI.dlgPortrait) UI.drawPortrait();
    if (typeof MAP !== 'undefined') MAP.frame();
    if (typeof WHEEL !== 'undefined') WHEEL.frame();
    if (G.started && G.player) {
      const foe = G.ents.find(e => e.kind === 'enemy' && !e.dead && ((e.def && e.def.boss) || e.elite) && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 280);
      if (foe && UI._bossHint !== foe.id) { UI._bossHint = foe.id; ev('roar', foe.x, foe.y, { key: 'boss' }); UI.toast(T(foe.mini || foe.elite && !foe.def.boss ? 'miniNear' : 'bossNear'), 'red'); }
    }
  },
  // ---------- dialog ----------
  dialog(name, text, opts, key) { const d = UI.$('#dialog'); d.classList.add('open'); G.dialog = { opts }; UI.syncChrome(); d.querySelector('.dn').innerHTML = glyphs(name); d.querySelector('.db').innerHTML = ''; UI.dlgPortrait = key; UI.typeText(d.querySelector('.dt'), text);
    opts.forEach((o, i) => { const b = document.createElement('button'); b.className = 'btn sm' + (i === 0 ? ' pri' : ''); b.textContent = o.t; b.onclick = () => { ev('click'); UI.closeDialog(); o.f(); }; d.querySelector('.db').appendChild(b); }); },
  typeText(el, text) { clearInterval(UI._tt); const plain = text.replace(EMO_RE, '').replace(/^ +/gm, ''); let i = 0; el.textContent = ''; const fin = () => { clearInterval(UI._tt); el.innerHTML = glyphs(text); };
    if (RECORD) { fin(); return; } UI._tt = setInterval(() => { i += 2; el.textContent = plain.slice(0, i); if (i % 6 === 0) ev('blip'); if (i >= plain.length) fin(); }, 18); },
  closeDialog() { if (!UI.$) return; UI.$('#dialog').classList.remove('open'); G.dialog = null; UI.dlgPortrait = null; UI.syncChrome(); },
  portraitKey(k) { if ((k === 'player' || k === 'playerF') && typeof playerGender === 'function') { const f = playerGender() === 'f' && typeof CHARS !== 'undefined' && CHARS.playerF; return f ? 'playerF' : 'player'; } return k; },
  drawPortrait() { const cv = UI.$('#dialog canvas'), x = cv.getContext('2d'); if (!cv || !x) return; x.clearRect(0, 0, cv.width, cv.height); const pk = UI.portraitKey(UI.dlgPortrait); const fr = charFrame(pk, 'down', 'idle', G.t * 2.5); if (!fr || !fr.c) return; x.imageSmoothingEnabled = SMOOTH; x.imageSmoothingQuality = 'high'; const typ = CHARS[pk].type; const tall = typ !== 'h' && (fr.ay > fr.h * 0.55 || (CHARS[pk].top || 0) > 50); if (tall) { const s = Math.min((cv.height - 4) / Math.max(24, fr.ay), (cv.width - 6) / fr.w); x.drawImage(fr.c, 0, 0, fr.w, fr.h, Math.round(cv.width / 2 - fr.ax * s), cv.height - 2 - fr.ay * s, fr.w * s, fr.h * s); return; } const s = typ === 'h' ? 4 : 2, rows = typ === 'h' ? 22 : 40; x.drawImage(fr.c, 0, 0, fr.c.width, rows * fr.c.height / fr.h, Math.round(48 - fr.ax * s), cv.height - 2 - rows * s, fr.w * s, rows * s); },
  skillName(id) { return ({ f_dmg: T('sk_f_dmg'), f_crit: T('sk_f_crit'), f_spd: T('sk_f_spd'), f_stun: T('sk_f_stun'), f_ammo: T('sk_f_ammo'), s_hp: T('sk_s_hp'), s_hunger: T('sk_s_hunger'), s_regen: T('sk_s_regen'), s_forage: T('sk_s_forage'), s_move: T('sk_s_move'), t_price: T('sk_t_price'), t_loot: T('sk_t_loot'), t_rare: T('sk_t_rare'), t_bag: T('sk_t_bag') })[id] || id; },
  skillDesc(id) { return ({ f_dmg: T('sk_f_dmg_d'), f_crit: T('sk_f_crit_d'), f_spd: T('sk_f_spd_d'), f_stun: T('sk_f_stun_d'), f_ammo: T('sk_f_ammo_d'), s_hp: T('sk_s_hp_d'), s_hunger: T('sk_s_hunger_d'), s_regen: T('sk_s_regen_d'), s_forage: T('sk_s_forage_d'), s_move: T('sk_s_move_d'), t_price: T('sk_t_price_d'), t_loot: T('sk_t_loot_d'), t_rare: T('sk_t_rare_d'), t_bag: T('sk_t_bag_d') })[id] || ''; },
  renderSkills() {
    const b = UI.$('#skillp .pbody'); if (!b) return;
    const pts = UI.$('#sk-pts'); if (pts) pts.textContent = T('skillPts') + ': ' + (G.skillPts || 0);
    const wide = window.innerWidth >= 720 && window.innerHeight >= 500;
    UI.$('#skillp').classList.toggle('wide', wide);
    const tabs = UI.$('#m-skills .sktabs'); if (tabs) tabs.style.display = wide ? 'none' : '';
    UI.root.querySelectorAll('[data-sk]').forEach(t => t.classList.toggle('on', t.dataset.sk === UI.sktab));
    const rowsOf = (br) => SKILL_DEF.filter(s => s.br === br).map(s => {
      const r = sk(s.id), lock = !skillUnlocked(s), can = skillCanBuy(s.id);
      const pips = Array.from({ length: s.max }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('');
      let why = ''; if (lock && s.req) why = T('skNeed'); else if (r >= s.max) why = T('skMax');
      return `<div class="skrow ${lock ? 'lock' : ''} ${can ? 'can' : ''}">
        <div class="sknm"><b>${UI.skillName(s.id)}</b><small>${UI.skillDesc(s.id)}${why ? ' · ' + why : ''}</small></div>
        <div class="skpips">${pips}<span>${r}/${s.max}</span></div>
        <button class="btn sm ${can ? 'pri' : ''}" data-skbuy="${s.id}" ${can ? '' : 'disabled'}>+</button>
      </div>`;
    }).join('');
    const body = wide
      ? `<div class="skcols">${SKILL_BR.map(br => `<div class="skcol"><div class="skhd">${T('skBr_' + br)}</div>${rowsOf(br)}</div>`).join('')}</div>`
      : `<div class="sklist">${rowsOf(UI.sktab || 'f')}</div>`;
    b.innerHTML = `<div class="skhint">${T('skHint')}</div>${body}
      <div class="skfoot"><button class="btn" id="sk-respec">${T('skRespec')} · ${SKILL_RESPEC} ¢</button></div>`;
    b.querySelectorAll('[data-skbuy]').forEach(btn => btn.onclick = () => { ev('click'); buySkill(btn.dataset.skbuy); });
    const rs = b.querySelector('#sk-respec'); if (rs) rs.onclick = () => { ev('click'); respecSkills(); };
  },
  // ---------- inventory ----------
  renderInv() { const b = UI.$('#inv .pbody'); const slots = [];
    for (let i = 0; i < invCap(); i++) { const s = G.inv[i]; slots.push((s ? UI.slotHTML(s.id, s.n, (i === UI.sel ? 'sel' : '') + (i < HOTBAR ? ' hb' : '') + (s.id === G.armor ? ' worn' : '')) : `<div class="slot empty${i < HOTBAR ? ' hb' : ''}${i === UI.sel ? ' sel' : ''}"></div>`).replace('<div class="slot', `<div data-i="${i}" class="slot`)); }
    const s = G.inv[UI.sel]; let det = '';
    if (s) { const it = ITEMS[s.id]; const R2 = RARITY[it.r]; const btns = [];
      if (it.armor) btns.push(G.armor === s.id ? `<button class="btn sm" data-a="unequip">${T('unequip')}</button>` : `<button class="btn sm pri" data-a="equip">${T('equip')}</button>`);
      if (it.food || (it.hp && s.id !== 'medkit') || s.id === 'medkit') btns.push(`<button class="btn sm pri" data-a="use">${it.food ? T('eat') : T('use')}</button>`);
      if (s.id === 'ammoR' || s.id === 'ammoRD') btns.push(`<button class="btn sm pri" data-a="ammo">${T('ammoSet')}</button>`);
      if (UI.sel >= HOTBAR && (it.w || it.tool || it.food || it.hp)) btns.push(`<button class="btn sm" data-a="hot">${T('inHand')} ▲</button>`);
      btns.push(`<button class="btn sm danger" data-a="drop">${T('drop')}</button>`);
      det = `<div class="big" style="border-color:${R2.col}"><img src="${ICON_URL[s.id]}"></div><h3 style="color:${R2.col}">${NM(it)}</h3><div class="rar" style="color:${R2.col}">${NM(R2)}${s.id === G.armor ? ' · ' + T('equipped') : ''}</div><p>${LANG === 'ru' ? it.dru : it.den}</p>${it.w ? `<div class="row"><span>${T('dmg')}</span><span>${it.w.dmg}${it.w.burst ? ' ×' + it.w.burst : ''}</span></div>` : ''}${it.armor ? `<div class="row"><span>${T('defense')}</span><span>${Math.round(it.armor * 100)}%</span></div>` : ''}<div class="row"><span>${T('price')}</span><span class="coinline">${SVG.coin}${(typeof listPrice === 'function' ? listPrice(s.id) : it.p)}</span></div><div class="ibtns">${btns.join('')}</div>`; }
    b.innerHTML = `<div class="inv-main"><div class="grid">${slots.join('')}</div><div class="legend">${RARITY.map(r => `<span><i style="border-color:${r.col};background:${rgba(r.col, 0.25)}"></i>${NM(r)}</span>`).join('')}</div><div class="adrow"><button class="btn sm adbtn" data-ad="coins">${SVG.play2}${T('adCoins')}</button><button class="btn sm adbtn" data-ad="medkit">${SVG.play2}+${NM(ITEMS.medkit)}</button></div></div><div class="det${s ? ' on' : ''}">${det}</div>`;
    b.querySelectorAll('[data-i]').forEach(e => e.onclick = () => { const i = +e.dataset.i; if (UI.sel === i && i < HOTBAR) { selectSlot(i); } UI.sel = i; ev('click'); UI.renderInv(); });
    b.querySelectorAll('[data-ad]').forEach(e => e.onclick = () => adReward(e.dataset.ad));
    b.querySelectorAll('[data-a]').forEach(e => e.onclick = () => { const a = e.dataset.a; ev('click');
      if (a === 'equip') { G.armor = s.id; ev('equip'); } else if (a === 'unequip') G.armor = null; else if (a === 'use') useConsumable(s.id); else if (a === 'ammo') { G.ammoActive = s.id; ev('click'); UI.toast(T('ammoSet') + ': ' + NM(it), 'gold'); }
      else if (a === 'hot') { const to = G.inv.findIndex((x, k) => k < HOTBAR && !x); const t2 = to >= 0 ? to : G.sel; [G.inv[t2], G.inv[UI.sel]] = [G.inv[UI.sel], G.inv[t2]]; UI.sel = t2; G.sel = t2; }
      else if (a === 'drop') { const id = s.id, n = s.n; G.inv[UI.sel] = null; if (G.armor === id && !invHas(id)) G.armor = null; dropItem(id, n, G.player.x + 14, G.player.y + 4).age = -1.5; ev('trash'); }
      UI.refresh(); UI.renderInv(); saveSoon(); });
  },
  // ---------- journal ----------
  renderJournal() { const b = UI.$('#journal .pbody'); UI.root.querySelectorAll('[data-jt]').forEach(t => t.classList.toggle('on', t.dataset.jt === UI.jtab));
    if (UI.jtab === 'a') { b.innerHTML = glyphsHTML(storyCard()) + (G.quests.length ? G.quests.map((q, i) => { const Q = QBY[q.id]; const who = q.gname ? NM({ ru: q.gname[0], en: q.gname[1] }) : ''; const st = q.done ? '✔ ' + T('doneq') : (Q.n ? `${q.prog || 0}/${Q.n} · ` : '') + (LANG === 'ru' ? 'Выдал: ' : 'From: ') + who + (Q.t === 'bring' ? ' · ' + (LANG === 'ru' ? (q.ggender === 'f' ? 'отнеси ей' : 'отнеси ему') : 'bring it back') : '') + (Q.t === 'clear' && q.target ? ' · ' + Math.round(Math.hypot(q.target.x - G.player.x, q.target.y - G.player.y) / 10) + T('mU') : '');
      return `<div class="q ${q.done ? 'done' : ''}"><div class="qi">${QICON[Q.t]}</div><div class="qt"><b>${NM(Q)}</b><small>${st}</small></div><div class="rw coinline">${SVG.coin}${typeof questReward === 'function' ? questReward(Q) : Q.reward}</div><button class="ibtn del" data-del="${i}" title="${T('del')}">${SVG.trash}</button></div>`; }).join('') : `<div style="color:var(--dim);padding:1em">${T('empty')}</div>`);
      b.querySelectorAll('[data-del]').forEach(e => e.onclick = () => { const i = +e.dataset.del; if (UI._delArm !== i) { UI._delArm = i; e.classList.add('arm'); e.title = T('delQ'); UI.toast(T('delQ') + ' ⟶ 🗑', ''); return; } UI._delArm = null; G.quests.splice(i, 1); ev('trash'); UI.refresh(); UI.renderJournal(); saveSoon(); }); }
    else if (UI.jtab === 'ach') { const n = ACH.filter(a => G.ach && G.ach[a.id]).length; b.innerHTML = `<div class="achsum">${T('achTab')}: <b>${n} / ${ACH.length}</b></div><div class="achs">` + ACH.map(a => { const got = G.ach && G.ach[a.id]; const pr = !got && a.pr ? a.pr() : null; return `<div class="patch ${got ? '' : 'lock'}"><div class="pt">${glyphs(a.ic)}</div><b>${T('a_' + a.id)}</b><small>${T('a_' + a.id + '_d')}${pr ? ' · ' + Math.min(pr[0], pr[1]) + '/' + pr[1] : ''}</small></div>`; }).join('') + '</div>'; }
    else b.innerHTML = QUESTS.map(Q => `<div class="q"><span class="num">${Q.id}.</span><div class="qi">${QICON[Q.t]}</div><div class="qt"><b>${NM(Q)}</b><small>${Q.give ? '+ ' + NM(ITEMS[Q.give]) : '&nbsp;'}</small></div><div class="rw coinline">${SVG.coin}${typeof questReward === 'function' ? questReward(Q) : Q.reward}</div></div>`).join(''); },
  // ---------- trader ----------
  openTrader(e) { UI.trader = e; UI.$('#tr-name').textContent = T('tt_' + (e.ttype || 'general')) + ' · ' + NM({ ru: e.name[0], en: e.name[1] }); UI.openModal('trader'); },
  renderTrader() { const e = UI.trader; if (!e) return; const s = traderState(e), b = UI.$('#trade .pbody');
    b.innerHTML = `<div class="tcol"><h4><span>${T('goods')}</span><span class="coinline">${T('coins')}: ${SVG.coin}${G.coins}</span></h4>${s.stock.map(id => { const n = buyPack(id), c = ITEMS[id].comes; return `<div class="trow">${UI.slotHTML(id, n)}<div class="nm">${NM(ITEMS[id])}${n > 1 ? ' ×' + n : ''}<small style="color:${RARITY[ITEMS[id].r].col}">${NM(RARITY[ITEMS[id].r])}${c ? ' · +' + c[1] + ' ' + NM(ITEMS[c[0]]) : ''}</small></div><span class="pr coinline">${SVG.coin}${buyPrice(id)}</span><button class="btn sm pri" data-buy="${id}">${T('buy')}</button></div>`; }).join('')}</div>
    <div class="tcol"><h4><span>${T('yourItems')}</span><span class="coinline">${T('budget')}: ${SVG.coin}${s.budget}</span></h4>${G.inv.map((sl, i) => sl ? `<div class="trow">${UI.slotHTML(sl.id, sl.n)}<div class="nm">${NM(ITEMS[sl.id])}<small style="color:${RARITY[ITEMS[sl.id].r].col}">${NM(RARITY[ITEMS[sl.id].r])}</small></div><span class="pr coinline">${SVG.coin}${sellPrice(sl.id)}</span><button class="btn sm" data-sell="${i}">${T('sell')}</button></div>` : '').join('')}</div>`;
    b.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => tradeBuy(e, x.dataset.buy));
    b.querySelectorAll('[data-sell]').forEach(x => x.onclick = () => tradeSell(e, +x.dataset.sell)); },
  // ---------- workbench: crafting + home upgrades ----------
  renderCraft() { const b = UI.$('#craft .pbody'), tab = UI.ctab || 'c'; UI.root.querySelectorAll('[data-ct]').forEach(t => t.classList.toggle('on', t.dataset.ct === tab));
    const mats = (need) => Object.entries(need).map(([id, n]) => { const have = invCount(id) + ((G.base.stash.find(s => s.id === id) || { n: 0 }).n); return `<span class="mat ${have >= n ? '' : 'no'}">${NM(ITEMS[id])} ${Math.min(have, n)}/${n}</span>`; }).join('');
    if (tab === 'c') b.innerHTML = `<div class="tcol" style="width:100%">` + RECIPES.map((R0, i) => { const lock = R0.lv && !G.base.up.bench, ok = !lock && haveAll(R0.need); return `<div class="trow" style="opacity:${lock ? 0.5 : 1}">${UI.slotHTML(R0.id, R0.n)}<div class="nm">${NM(ITEMS[R0.id])}${R0.n > 1 ? ' ×' + R0.n : ''}<small>${lock ? `<span class="locknote">${ico('lock')} ${T('needBench')}</span>` : `<span class="mats">${mats(R0.need)}</span>`}</small></div><button class="btn sm ${ok ? 'pri' : ''}" data-craft="${i}">${T('craftB')}</button></div>`; }).join('') + `<small style="color:var(--dim);padding:.3em">${T('craftHint')}</small></div>`;
    else b.innerHTML = `<div class="tcol" style="width:100%"><h4><span>${T('upgT')}</span><span class="coinline">${SVG.coin}${G.coins}</span></h4>` + UPGRADES.map(U => { const done = G.base.up[U.k]; return `<div class="trow"><div class="nm"><b>${T('up_' + U.k)}</b><small>${T('up_' + U.k + '_d')}${done ? '' : `<span class="mats">${mats(U.need)}</span>`}</small></div>${done ? `<span class="pr">${ico('check')}</span>` : `<span class="pr coinline">${SVG.coin}${U.cost}</span><button class="btn sm pri" data-up="${U.k}">${T('build')}</button>`}</div>`; }).join('') + '</div>';
    b.querySelectorAll('[data-craft]').forEach(x => x.onclick = () => craft(+x.dataset.craft)); b.querySelectorAll('[data-up]').forEach(x => x.onclick = () => upgrade(x.dataset.up)); },
  renderStash() { const b = UI.$('#stashp .pbody'), S = G.base.stash;
    b.innerHTML = `<div class="tcol"><h4><span>${T('stashT')}</span><span>${S.length}/${stashCap()}</span></h4>${S.map((e, k) => `<div class="trow">${UI.slotHTML(e.id, e.n)}<div class="nm">${NM(ITEMS[e.id])}</div><button class="btn sm" data-take="${k}">${T('takeB')}</button></div>`).join('') || `<div style="color:var(--dim);padding:.6em">${T('empty')}</div>`}</div>
    <div class="tcol"><h4><span>${T('yourItems')}</span></h4>${G.inv.map((sl, i) => sl ? `<div class="trow">${UI.slotHTML(sl.id, sl.n)}<div class="nm">${NM(ITEMS[sl.id])}</div><button class="btn sm" data-put="${i}">${T('putB')}</button></div>` : '').join('')}</div>`;
    b.querySelectorAll('[data-take]').forEach(x => x.onclick = () => stashTake(+x.dataset.take)); b.querySelectorAll('[data-put]').forEach(x => x.onclick = () => stashPut(+x.dataset.put)); },
  renderMap() {
    const leg = UI.$('.mapleg');
    if (leg) {
      const items = [['you', T('mapYou')], ['home', T('mapHome')], ['tower', T('mapTower')], ['trader', T('mapTrader')], ['cave', T('mapCave')], ['camp', T('mapCamp')], ['quest', T('mapQuest')]];
      if (G.finalQ && G.finalQ.step === 1) items.push(['factory', T('mapFactory')]);
      leg.innerHTML = items.map(([k, lab]) => `<li data-k="${k}"><i></i><span>${lab}</span></li>`).join('');
    }
    if (typeof MAP !== 'undefined') MAP.open();
  },
  // ---------- settings ----------
  renderSettings() { const b = UI.$('#settings .pbody');
    const mm = G.minimap !== false;
    b.innerHTML = `<div class="srow"><span>${T('sound')}</span><div class="seg"><button class="btn sm ${!UI.muted ? 'on' : ''}" data-snd="1">${T('on')}</button><button class="btn sm ${UI.muted ? 'on' : ''}" data-snd="0">${T('off')}</button></div></div>
    <div class="srow"><span>${T('music')}</span><div class="seg"><button class="btn sm ${UI.musicOn !== false ? 'on' : ''}" data-mus="1">${T('on')}</button><button class="btn sm ${UI.musicOn === false ? 'on' : ''}" data-mus="0">${T('off')}</button></div></div>
    <div class="srow"><span>${T('minimap')}</span><div class="seg"><button class="btn sm ${mm ? 'on' : ''}" data-mm="1">${T('on')}</button><button class="btn sm ${!mm ? 'on' : ''}" data-mm="0">${T('off')}</button></div></div>
    <div class="srow"><span>${T('lang')}</span><div class="seg"><button class="btn sm ${LANG === 'ru' ? 'on' : ''}" data-lg="ru">RU</button><button class="btn sm ${LANG === 'en' ? 'on' : ''}" data-lg="en">EN</button></div></div>
    <div class="srow" style="border:none"><span></span><button class="btn sm danger" id="st-reset">${T('reset')}</button></div><div id="st-confirm"></div>`;
    b.querySelectorAll('[data-snd]').forEach(e => e.onclick = () => { UI.setMute(e.dataset.snd === '0'); UI.renderSettings(); });
    b.querySelectorAll('[data-mus]').forEach(e => e.onclick = () => { UI.setMusic(e.dataset.mus === '1'); UI.renderSettings(); });
    b.querySelectorAll('[data-mm]').forEach(e => e.onclick = () => { setMinimap(e.dataset.mm === '1'); setMapCollapsed(false); UI.renderSettings(); });
    b.querySelectorAll('[data-lg]').forEach(e => e.onclick = () => UI.setLang(e.dataset.lg));
    b.querySelector('#st-reset').onclick = () => { b.querySelector('#st-confirm').innerHTML = `<p style="font-size:.85em;color:#ffb0a0;margin:.4em 0">${T('resetQ')}</p><div style="display:flex;gap:.5em"><button class="btn sm danger" id="st-y">${T('yes')}</button><button class="btn sm" id="st-n">${T('no')}</button></div>`;
      b.querySelector('#st-y').onclick = () => { resetProgress(); UI.hideDeath(); UI.closePanel(); UI.prevMenu = false; UI.openMenu(); UI.toast('✔ ' + T('reset'), 'gold'); }; b.querySelector('#st-n').onclick = () => UI.renderSettings(); }; },
  // ---------- death ----------
  syncReviveCoin() {
    const b = UI.$('#d-revive-coin'); if (!b) return;
    const cost = typeof REVIVE_COIN_COST === 'number' ? REVIVE_COIN_COST : 1000;
    const ok = (G.coins || 0) >= cost;
    const hc = typeof packDiff === 'function' && packDiff() === 'hardcore';
    b.classList.toggle('off', !ok);
    b.style.display = hc ? 'none' : '';
    const sm = b.querySelector('small'); if (sm) sm.textContent = ok || hc ? '' : T('reviveCoinNeed');
  },
  deathScreen() { UI.closePanel(); const d = UI.$('#death'); d.classList.add('open'); G.uiOpen = 'death'; d.querySelector('.dstat').innerHTML = `${ico('sun')} ${T('day')} ${G.day} &nbsp;${ico('skull')} ${G.kills} &nbsp;${SVG.coin}${G.coins}`; UI.syncReviveCoin(); PLATFORM.gameplayStop(); UI.syncChrome(); },
  hideDeath() { UI.$('#death').classList.remove('open'); if (G.uiOpen === 'death') G.uiOpen = null; PLATFORM.gameplayStart(); UI.syncChrome(); },
  // ---------- bestiary ----------
  renderBestiary() { const b = UI.$('#best .pbody'); UI.root.querySelectorAll('[data-bt]').forEach(t => t.classList.toggle('on', t.dataset.bt === UI.btab));
    const groups = { chars: ['player', 'playerF', 'civilian', 'trader', 'bandit', 'survivorA', 'survivorB', 'military'], animals: ['wolf', 'bear', 'tiger', 'boar', 'cow', 'dog', 'cat', 'horse'], monsters: ['boss', 'zombie', 'mutant', 'mutdog', 'skeleton', 'gargoyle', 'ghoul', 'leshy', 'dino', 'robot', 'alien', 'alien2', 'alien3', 'alienBoss'] };
    if (UI.btab === 'items') { b.innerHTML = [3, 2, 1, 0].map(r => `<div class="rsec"><h4 style="color:${RARITY[r].col}">${NM(RARITY[r])}<i></i></h4><div class="icons">${Object.keys(ITEMS).filter(id => ITEMS[id].r === r).map(id => `<div class="it">${UI.slotHTML(id, 1)}<span>${NM(ITEMS[id])}</span><em>${ITEMS[id].p} ¢</em></div>`).join('')}</div></div>`).join(''); UI.bcards = []; return; }
    const keys = groups[UI.btab].filter(k => CHARS[k]); const sub = (k) => { const d = ENEMY[k]; if (k === 'cow' || k === 'dog' || k === 'cat') return LANG === 'ru' ? 'ферма · питомец' : 'farm · pet'; if (!d) return LANG === 'ru' ? 'нейтральный' : 'neutral'; return `${T('hp')} ${d.hp} · ${T('dmg')} ${d.dmg}`; };
    b.innerHTML = `<div class="cards">${keys.map(k => `<div class="card ${k === 'boss' || k === 'alienBoss' ? 'boss' : ''}"><canvas width="${k === 'boss' || k === 'alienBoss' ? 480 : 240}" height="${k === 'boss' || k === 'alienBoss' ? 480 : 240}" data-k="${k}"></canvas><b>${LANG === 'ru' ? CHARS[k].name[0] : CHARS[k].name[1]}</b><small>${sub(k)}</small></div>`).join('')}</div>`;
    UI.bcards = [...b.querySelectorAll('canvas')]; },
  animBestiary() { if (!UI.bcards || !UI.bcards.length) return; const t = G.t;
    for (const cv of UI.bcards) { const k = cv.dataset.k, x = cv.getContext('2d'), CW = cv.width; x.clearRect(0, 0, CW, CW); const def = CHARS[k]; const cyc = (t * 0.5) % 3; const anim = cyc < 1 ? 'idle' : cyc < 2 ? 'walk' : 'attack'; const ft = anim === 'idle' ? t * 3 : anim === 'walk' ? t * 10 : t * 7; const dirs = def.type === 'h' ? ['down', 'side'] : ['side']; const dir = dirs[Math.floor(t * 0.5 / 3) % dirs.length];
      const S = SPR[k] && SPR[k][dir]; const an = def.type === 'h' && S && S.attack === S.idle && anim === 'attack' ? 'run' : anim; const fr = charFrame(k, dir, an, an === 'run' ? t * 12 : ft); const ref = charFrame(k, dir, 'idle', 0);
      let sc, X, Y, w, h;
      if (def.type === 'x') {
        const visH = Math.max(28, (typeof charTop === 'function' ? charTop(k) : ref.ay * 0.7) + 18);
        const visW = Math.min(ref.w * 0.78, visH * 1.15);
        const padT = 16, padB = 22;
        sc = Math.min((CW - 24) / visW, (CW - padT - padB) / visH);
        w = fr.w * sc; h = fr.h * sc;
        X = CW / 2 - fr.ax * sc;
        Y = padT - (fr.ay - visH) * sc;
      } else {
        sc = Math.max(1, Math.floor(Math.min((CW - 16) / (ref.w * (def.type === 'h' ? 1.9 : 1.15)), (CW - 30) / (ref.h * (def.type === 'h' ? 1.3 : 1.1)))));
        w = fr.w * sc; h = fr.h * sc;
        X = Math.round(CW / 2 - fr.ax * sc); Y = Math.round(CW - 18 - fr.ay * sc);
      }
      x.fillStyle = 'rgba(0,0,0,0.4)'; const sw = Math.round(charShadow(k) * PD * sc); if (SMOOTH) { x.beginPath(); x.ellipse(CW / 2, CW - 18, sw, sw * 0.32, 0, 0, 7); x.fill(); } else for (let i = 0; i < 3; i++) { const ww = sw * (1 - i * 0.22); x.fillRect(Math.round(CW / 2 - ww), CW - 18 - sc * (2 - i) + sc, Math.round(ww * 2), sc); }
      x.imageSmoothingEnabled = SMOOTH; x.imageSmoothingQuality = "high"; x.drawImage(fr.c, X, Y, w, h);
      x.fillStyle = 'rgba(230,210,170,0.55)'; x.font = SMOOTH ? `600 ${CW > 300 ? 26 : 13}px ${WFONT}, sans-serif` : `${CW > 300 ? 32 : 16}px Tiny5, monospace`; x.textAlign = 'right'; x.fillText(T('an_' + an), CW - 8, CW > 300 ? 34 : 20); }
  },
};
