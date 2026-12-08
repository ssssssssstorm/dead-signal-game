'use strict';
// ===== v1.19 gameplay fixes from the 2.5 h client playtest =====
// camera zoom (+/-, wheel, keys) with shooting range held to the old view, achievements window from the menu,
// worn weapons crossed out and sold for 1 coin, trader budgets 500-1000, board games at NPCs start again,
// mortal dog that keeps 1-2 m away, own hotbar layout, flashlight "Equip", map pieces / UFO crews, cheaper revive,
// interstitial after a minigame win, no ride duplicates at home, a horse is fed once, picked stamps vanish,
// battle and UFO sites on the map.
(function () {
  const RU = () => LANG === 'ru';

  const css = document.createElement('style');
  css.textContent = `
  #zoomctl{display:flex;gap:.3em;margin-top:.35em;pointer-events:auto}
  #zoomctl .ibtn{width:2.2em;height:2.2em;font:700 1.25em/1 var(--stamp);color:#e2dccb;position:relative}
  #zoomctl .ibtn svg{width:58%;height:58%}
  #zoomctl .ibtn b{position:absolute;right:.12em;bottom:.02em;font-size:.62em;line-height:1;color:#ffd27a;text-shadow:0 1px 1px #000}
  #zoomctl .ibtn.dis{opacity:.42;pointer-events:none}
  body.hud-off #zoomctl, body.panel-open #zoomctl{visibility:hidden}
  body.touch #zoomctl .ibtn{width:2.05em;height:2.05em}
  .slot .wx{position:absolute;inset:9%;pointer-events:none;z-index:3;
    background:linear-gradient(45deg,transparent calc(50% - .17em),#5a0606 calc(50% - .17em),#8e1212 calc(50% - .08em),#8e1212 calc(50% + .08em),#5a0606 calc(50% + .17em),transparent calc(50% + .17em)),
    linear-gradient(-45deg,transparent calc(50% - .17em),#5a0606 calc(50% - .17em),#8e1212 calc(50% - .08em),#8e1212 calc(50% + .08em),#5a0606 calc(50% + .17em),transparent calc(50% + .17em));
    filter:drop-shadow(0 0 .08em rgba(0,0,0,.85))}
  .slot.worn119 img{filter:grayscale(.55) brightness(.8)}
  .det .big{position:relative}
  .det .big .wx{position:absolute;inset:10%;pointer-events:none;
    background:linear-gradient(45deg,transparent calc(50% - .3em),#5a0606 calc(50% - .3em),#8e1212 calc(50% - .14em),#8e1212 calc(50% + .14em),#5a0606 calc(50% + .3em),transparent calc(50% + .3em)),
    linear-gradient(-45deg,transparent calc(50% - .3em),#5a0606 calc(50% - .3em),#8e1212 calc(50% - .14em),#8e1212 calc(50% + .14em),#5a0606 calc(50% + .3em),transparent calc(50% + .3em))}
  .wtag{display:inline-block;margin-left:.35em;padding:0 .35em;border-radius:.2em;background:#6e0c0c;color:#ffd9d0;font-family:var(--stamp);font-size:.78em;letter-spacing:.05em;text-transform:uppercase;vertical-align:middle}
  .trow.worn119 .pr{color:#8e1212;font-weight:700}
  .barpick{display:flex;flex-wrap:wrap;gap:.3em;margin-top:.45em;justify-content:center}
  .barpick .bp{position:relative;width:2.5em;height:2.5em;border-radius:.25em;border:.12em solid rgba(216,197,149,.5);background:radial-gradient(circle,#3c3e2c,#1c1d14);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .barpick .bp img{width:78%;height:78%}
  .barpick .bp i{position:absolute;left:.18em;top:.04em;font:600 .62em/1 var(--stamp);color:#ffd27a;font-style:normal;text-shadow:0 1px 1px #000}
  .barpick .bp.cur{border-color:var(--amber);box-shadow:0 0 0 .1em rgba(255,178,62,.6)}
  .barpick .bph{width:100%;text-align:center;font-family:var(--stamp);font-size:.78em;color:#6a5a3a;letter-spacing:.04em}
  .inv-drag{position:fixed;z-index:99999;width:3.4em;height:3.4em;pointer-events:none;transform:translate(-50%,-50%) scale(1.08);opacity:.92;filter:drop-shadow(0 .3em .4em rgba(0,0,0,.6))}
  .grid .slot.dropok{box-shadow:0 0 0 .16em #ffd27a,inset 0 0 .8em rgba(255,210,122,.35)}
  .grid.dragging{touch-action:none}
  #journal.achonly .tabs{display:none}
  #mapsheet .mapleg [data-k=ufo] i{background:#7dffb0;border-radius:50% 50% 30% 30%/70% 70% 30% 30%}
  #mapsheet .mapleg [data-k=battle] i{background:linear-gradient(45deg,transparent 40%,#b01e18 40%,#b01e18 60%,transparent 60%),linear-gradient(-45deg,#f2e6c8 40%,#b01e18 40%,#b01e18 60%,#f2e6c8 60%)}
  #mg-pick-p.warn{color:#ffb0a0;font-weight:600}
  `;
  document.head.appendChild(css);

  // ---------------------------------------------------------------- 1. camera zoom
  const ZOOM = { lv: MOBILE ? [0.7, 0.8, 0.9, 1, 1.15, 1.3] : [0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3], k: 1 };
  try { const z = parseFloat(localStorage.getItem('pgw_zoom')); if (z > 0) ZOOM.k = z; } catch (e) {}
  if (!SMOOTH) ZOOM.k = 1;
  ZOOM.k = ZOOM.lv.reduce((b, v) => Math.abs(v - ZOOM.k) < Math.abs(b - ZOOM.k) ? v : b, 1);
  window.ZOOM119 = ZOOM;
  const CH_BASE = CH.max;
  function chunkBudget() {
    const c = G.cam; if (!c || !c.w) return;
    const pad = MOBILE ? 300 : 420, nx = Math.ceil((c.w + pad * 2) / CS) + 1, ny = Math.ceil((c.h + pad * 2) / CS) + 1;
    CH.max = Math.max(CH_BASE, nx * ny + 2);
  }
  const _rr = resizeRender;
  resizeRender = function (pw, ph, P) {
    const k = SMOOTH ? ZOOM.k : 1;
    const r = _rr(pw, ph, P * k);
    RES.last = [pw, ph, P]; // keep the un-zoomed scale: resTick() calls resizeRender again with RES.last
    chunkBudget();
    return r;
  };
  function setZoom(k, silent) {
    if (!SMOOTH) return;
    k = clamp(k, ZOOM.lv[0], ZOOM.lv[ZOOM.lv.length - 1]); if (Math.abs(k - ZOOM.k) < 1e-3) return;
    ZOOM.k = k; try { localStorage.setItem('pgw_zoom', String(k)); } catch (e) {}
    const v = RES.last; if (v) resizeRender(v[0], v[1], v[2]);
    G.camSnap = 1; if (!silent && typeof ev === 'function') ev('click');
    zoomUI();
  }
  function zoomStep(d) { const i = ZOOM.lv.indexOf(ZOOM.k), j = clamp((i < 0 ? ZOOM.lv.indexOf(1) : i) + d, 0, ZOOM.lv.length - 1); setZoom(ZOOM.lv[j]); }
  window.zoomStep119 = zoomStep;
  const MAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10" cy="10" r="6.2"/><path d="M14.6 14.6L20.5 20.5"/>';
  function zoomUI() {
    const host = document.getElementById('hud-left'); if (!host || !SMOOTH) return;
    let el = document.getElementById('zoomctl');
    if (!el) {
      el = document.createElement('div'); el.id = 'zoomctl';
      el.innerHTML = `<button type="button" class="ibtn" id="zm-out">${MAG}<path d="M7 10h6"/></svg><b>−</b></button><button type="button" class="ibtn" id="zm-in">${MAG}<path d="M7 10h6M10 7v6"/></svg><b>+</b></button>`;
      host.appendChild(el);
      const tap = (id, d) => { const b = el.querySelector(id); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAudio(); zoomStep(d); }); b.addEventListener('click', (e) => e.stopPropagation()); };
      tap('#zm-out', -1); tap('#zm-in', 1);
      if (UI.measureHud) setTimeout(() => UI.measureHud(), 0);
    }
    const o = el.querySelector('#zm-out'), n = el.querySelector('#zm-in');
    o.title = T('zoomOut'); n.title = T('zoomIn'); o.setAttribute('aria-label', T('zoomOut')); n.setAttribute('aria-label', T('zoomIn'));
    o.classList.toggle('dis', ZOOM.k <= ZOOM.lv[0] + 1e-3); n.classList.toggle('dis', ZOOM.k >= ZOOM.lv[ZOOM.lv.length - 1] - 1e-3);
  }
  // wheel = zoom (capture on window so the old "wheel cycles the hotbar" handler on the canvas never sees it)
  window.addEventListener('wheel', (e) => {
    if (!G.started || G.uiOpen || G.minigame || G.dead) return;
    if (e.target && e.target.id !== 'screen') return;
    e.stopPropagation(); if (e.cancelable) e.preventDefault();
    const now = performance.now(); if (now - (ZOOM._wt || 0) < 110) return; ZOOM._wt = now;
    zoomStep(e.deltaY > 0 ? -1 : 1);
  }, { capture: true, passive: false });
  window.addEventListener('keydown', (e) => {
    if (!G.started || G.uiOpen || G.minigame || G.dead || e.repeat) return;
    const t = e.target; if (t && /INPUT|TEXTAREA/.test(t.tagName)) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomStep(1);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomStep(-1);
  });

  // shooting / auto-aim never reaches past what the un-zoomed camera showed
  function shotBox() {
    const c = G.cam, k = SMOOTH ? ZOOM.k : 1;
    return [Math.max(120, c.w * k * 0.5 * 1.15), Math.max(120, c.h * k * 0.5 * 1.15)];
  }
  function inShotBox(e, p) { const [hx, hy] = shotBox(); return Math.abs(e.x - p.x) <= hx && Math.abs((e.y - 10) - (p.y - 12)) <= hy; }
  const _ft = findTarget;
  findTarget = function (range, anyDir) {
    if (range <= 60) return _ft(range, anyDir);
    const p = G.player, keep = [];
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && !inShotBox(e, p)) { keep.push(e); e.kind = 'enemy_far119'; }
    try { return _ft(range, anyDir); } finally { for (const e of keep) e.kind = 'enemy'; }
  };
  const _fs = fireShot;
  fireShot = function (id, dmg, aim) {
    const n0 = G.parts.length;
    if (aim && !aim.dead && !inShotBox(aim, G.player)) aim = null;
    const r = _fs.call(this, id, dmg, aim);
    const p = G.player, [hx, hy] = shotBox();
    for (let i = n0; i < G.parts.length; i++) { const q = G.parts[i]; if (q.k !== 'tracer') continue;
      const dx = q.x2 - q.x, dy = q.y2 - q.y; let t = 1;
      const lx = (p.x + Math.sign(dx || 1) * hx - q.x), ly = (p.y - 12 + Math.sign(dy || 1) * hy - q.y);
      if (Math.abs(dx) > 1e-3) t = Math.min(t, lx / dx); if (Math.abs(dy) > 1e-3) t = Math.min(t, ly / dy);
      t = clamp(t, 0, 1); q.x2 = q.x + dx * t; q.y2 = q.y + dy * t; }
    return r;
  };

  // ---------------------------------------------------------------- 4. menu windows (achievements, stats)
  const _tg = UI.toggle.bind(UI);
  UI.toggle = function (name) {
    if (G.uiOpen === 'menu' && (name === 'stats' || name === 'journal')) {
      UI.prevMenu = true; UI.$('#menu').classList.remove('open'); document.body.classList.add('hud-off');
      if (name === 'stats') { G.uiOpen = null; _tg('stats'); return; }
      UI.openModal(name); ev('open'); return;
    }
    return _tg(name);
  };
  UI.openAch = function () {
    const fromMenu = G.uiOpen === 'menu';
    if (!fromMenu && G.uiOpen) UI.closePanel();
    UI.jtab = 'ach';
    const j = UI.$('#journal'); if (j) { j.classList.add('achonly'); const t = j.querySelector('.ph span'); if (t) t.textContent = T('achTab'); }
    if (fromMenu) { UI.prevMenu = true; UI.$('#menu').classList.remove('open'); document.body.classList.add('hud-off'); }
    UI.openModal('journal'); ev('open');
  };
  const _cp = UI.closePanel.bind(UI);
  UI.closePanel = function () {
    const j = UI.$ && UI.$('#journal');
    if (j && j.classList.contains('achonly')) { j.classList.remove('achonly'); const t = j.querySelector('.ph span'); if (t) t.textContent = T('journal'); UI.jtab = 'a'; }
    return _cp();
  };
  const _om = UI.openMenu.bind(UI);
  UI.openMenu = function () {
    _om();
    const b = UI.$('#mn-ach'); if (b) b.onclick = () => { ev('click'); UI.openAch(); };
    const s = UI.$('#mn-stats'); if (s) s.onclick = () => { ev('click'); UI.toggle('stats'); };
  };

  // ---------------------------------------------------------------- 7/8/23. worn weapons, trader
  const isWorn = (sl) => !!(sl && ITEMS[sl.id] && ITEMS[sl.id].w && sl.dur != null && sl.dur <= 0);
  window.isWorn119 = isWorn;
  function crossSlot(el, worn) {
    if (!el) return; el.classList.toggle('worn119', !!worn);
    const has = el.querySelector(':scope > .wx'); if (worn && !has) { const i = document.createElement('i'); i.className = 'wx'; el.appendChild(i); } else if (!worn && has) has.remove();
  }
  function markHotbar() { const s = document.getElementById('slots'); if (!s) return; s.querySelectorAll('[data-q]').forEach(el => crossSlot(el, isWorn(G.inv[+el.dataset.q]))); }
  const _ref = UI.refresh.bind(UI);
  UI.refresh = function () { const r = _ref.apply(UI, arguments); try { markHotbar(); } catch (e) {} return r; };
  const _ts = traderState;
  traderState = function (e) {
    const s = _ts(e);
    if (s && s._b119 !== s.tday) { s._b119 = s.tday; s.budget = 500 + Math.floor(hash2((e.id || 'x').length * 31 + (e.id || 'x').charCodeAt(0), G.day, 919) * 501); }
    if (s && s.budget > 1000) s.budget = 1000;
    return s;
  };
  tradeSell = function (e, idx) {
    const s = traderState(e), sl = G.inv[idx]; if (!sl || !ITEMS[sl.id] || ITEMS[sl.id].story) return;
    const worn = isWorn(sl), p = worn ? 1 : sellPrice(sl.id);
    if (s.budget < p) { UI.toast(T('noBudget'), 'red'); ev('deny'); return; }
    const id = sl.id; sl.n -= 1; if (sl.n <= 0) G.inv[idx] = null; // sell exactly this slot (a worn bat, not a fresh one)
    if (G.armor && !invHas(G.armor)) G.armor = null;
    G.coins += p; s.budget -= p; ev('coin'); UI.toast(T('sold') + ': ' + NM(ITEMS[id]) + (worn ? ' (' + T('wornTag').toLowerCase() + ')' : '') + ' +' + p, 'gold'); UI.refresh(); saveSoon();
  };
  const _rt = UI.renderTrader.bind(UI);
  UI.renderTrader = function () {
    _rt();
    const b = UI.$('#trade .pbody'); if (!b) return;
    b.querySelectorAll('[data-sell]').forEach(btn => {
      const sl = G.inv[+btn.dataset.sell]; if (!isWorn(sl)) return; const row = btn.closest('.trow'); if (!row) return;
      row.classList.add('worn119'); crossSlot(row.querySelector('.slot'), true);
      const pr = row.querySelector('.pr'); if (pr) pr.innerHTML = SVG.coin + '1';
      const sm = row.querySelector('.nm small'); if (sm) sm.innerHTML = `<span class="wtag" style="margin-left:0">${T('wornTag')}</span>`;
    });
  };
  if (UI.renderStash) { const _rs = UI.renderStash.bind(UI); UI.renderStash = function () { _rs(); const b = UI.$('#stashp .pbody'); if (b) b.querySelectorAll('[data-put]').forEach(x => { const sl = G.inv[+x.dataset.put]; if (isWorn(sl)) crossSlot(x.closest('.trow') && x.closest('.trow').querySelector('.slot'), true); }); }; }

  // ---------------------------------------------------------------- 12/13. inventory: own hotbar layout, equip a light
  const LIGHTS = ['flashlight', 'torch'];
  function moveToBar(from, to) { if (from === to) return; [G.inv[to], G.inv[from]] = [G.inv[from], G.inv[to]]; UI.sel = to; G.sel = to; G.fishing = null; ev('equip'); UI.refresh(); if (G.uiOpen === 'inv') UI.renderInv(); saveSoon(); }
  function moveOffBar(from) { let to = -1; for (let i = HOTBAR; i < invCap(); i++) if (!G.inv[i]) { to = i; break; } if (to < 0) { UI.toast(T('invFull'), 'red'); ev('deny'); return; } G.inv[to] = G.inv[from]; G.inv[from] = null; UI.sel = to; ev('click'); UI.refresh(); if (G.uiOpen === 'inv') UI.renderInv(); saveSoon(); }
  const _ri = UI.renderInv.bind(UI);
  UI.renderInv = function () {
    _ri();
    const b = UI.$('#inv .pbody'); if (!b) return;
    b.querySelectorAll('.grid [data-i]').forEach(el => crossSlot(el, isWorn(G.inv[+el.dataset.i])));
    const sel = UI.sel, s = G.inv[sel], det = b.querySelector('.det'); if (!s || !det) { bindDrag(b); return; }
    if (isWorn(s)) { crossSlot(det.querySelector('.big'), true); const h3 = det.querySelector('h3'); if (h3 && !h3.querySelector('.wtag')) h3.insertAdjacentHTML('beforeend', `<span class="wtag">${T('wornTag')}</span>`);
      det.querySelectorAll('.row').forEach(r => { const c = r.querySelector('.coinline'); if (c) c.innerHTML = SVG.coin + '1'; }); }
    const btns = det.querySelector('.ibtns'); if (!btns) { bindDrag(b); return; }
    const old = btns.querySelector('[data-a="hot"]'); if (old) old.remove();
    const add = (html, first) => { const t = document.createElement('div'); t.innerHTML = html; const el = t.firstElementChild; if (first) btns.prepend(el); else btns.insertBefore(el, btns.querySelector('[data-a="drop"]')); return el; };
    if (LIGHTS.includes(s.id)) {
      const held = sel < HOTBAR && G.sel === sel;
      const eb = add(`<button class="btn sm ${held ? '' : 'pri'}" data-a119="equip">${held ? T('equippedL') + ' ✓' : T('equipL')}</button>`, true);
      eb.onclick = () => { if (held) return; let to = sel; if (sel >= HOTBAR) { const f = G.inv.findIndex((x, k) => k < HOTBAR && !x); to = f >= 0 ? f : G.sel; } moveToBar(sel, to); UI.toast(T('lightHeld'), 'gold'); };
    }
    if (sel >= HOTBAR) {
      const tb = add(`<button class="btn sm" data-a119="bar">${T('toBar')} ▲</button>`);
      tb.onclick = () => { ev('click'); UI._barPick = !UI._barPick; UI.renderInv(); };
    } else {
      const ob = add(`<button class="btn sm" data-a119="off">${T('offBar')} ▼</button>`);
      ob.onclick = () => moveOffBar(sel);
    }
    if (UI._barPick && sel >= HOTBAR) {
      let h = `<div class="barpick"><div class="bph">${T('barPick')}</div>`;
      for (let i = 0; i < HOTBAR; i++) { const q = G.inv[i]; h += `<button type="button" class="bp${i === G.sel ? ' cur' : ''}" data-bp="${i}"><i>${i + 1}</i>${q ? `<img src="${ICON_URL[q.id]}" alt="">` : ''}</button>`; }
      btns.insertAdjacentHTML('afterend', h + '</div>');
      const bp = det.querySelector('.barpick'); if (bp && bp.scrollIntoView) try { bp.scrollIntoView({ block: 'nearest' }); } catch (e) {}
      det.querySelectorAll('[data-bp]').forEach(x => x.onclick = () => { UI._barPick = false; moveToBar(sel, +x.dataset.bp); UI.toast(T('barPut') + ' ' + (+x.dataset.bp + 1), 'gold'); });
    }
    bindDrag(b);
  };
  // drag & drop between inventory cells (mouse: drag; touch: hold ~0.3 s, then drag) — the first row(s) are the hotbar
  function bindDrag(b) {
    const grid = b.querySelector('.grid'); if (!grid || grid._dnd) return; grid._dnd = 1;
    let st = null;
    const cellAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest && el.closest('.grid [data-i]'); };
    const end = (drop) => {
      if (!st) return; clearTimeout(st.tm); const s0 = st; st = null; grid.classList.remove('dragging');
      if (s0.ghost) s0.ghost.remove(); grid.querySelectorAll('.dropok').forEach(x => x.classList.remove('dropok'));
      if (drop && s0.on) { const c = cellAt(drop[0], drop[1]); if (c) { const to = +c.dataset.i; if (to !== s0.from) { [G.inv[to], G.inv[s0.from]] = [G.inv[s0.from], G.inv[to]]; UI.sel = to; if (to < HOTBAR) G.sel = to; ev('equip'); UI._noClick = performance.now(); UI.refresh(); UI.renderInv(); saveSoon(); } } }
    };
    const begin = () => { if (!st || st.on) return; st.on = 1; grid.classList.add('dragging'); const sl = G.inv[st.from]; const g = document.createElement('img'); g.className = 'inv-drag'; g.src = ICON_URL[sl.id]; g.style.left = st.x + 'px'; g.style.top = st.y + 'px'; document.body.appendChild(g); st.ghost = g; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} };
    grid.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('[data-i]'); if (!c || !G.inv[+c.dataset.i] || e.button > 0) return;
      st = { from: +c.dataset.i, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== 'mouse', on: 0 };
      if (st.touch) st.tm = setTimeout(begin, 280);
    });
    grid.addEventListener('pointermove', (e) => {
      if (!st || e.pointerId !== st.id) return; st.x = e.clientX; st.y = e.clientY; const d = Math.hypot(st.x - st.x0, st.y - st.y0);
      if (!st.on) { if (st.touch) { if (d > 10) { clearTimeout(st.tm); st = null; } return; } if (d > 7) begin(); else return; }
      if (st.ghost) { st.ghost.style.left = st.x + 'px'; st.ghost.style.top = st.y + 'px'; }
      grid.querySelectorAll('.dropok').forEach(x => x.classList.remove('dropok')); const c = cellAt(st.x, st.y); if (c) c.classList.add('dropok');
    });
    grid.addEventListener('touchmove', (e) => { if (st && st.on && e.cancelable) e.preventDefault(); }, { passive: false });
    window.addEventListener('pointerup', (e) => { if (st && e.pointerId === st.id) end(st.on ? [e.clientX, e.clientY] : null); });
    window.addEventListener('pointercancel', (e) => { if (st && e.pointerId === st.id) end(null); });
    grid.addEventListener('click', (e) => { if (UI._noClick && performance.now() - UI._noClick < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  // ---------------------------------------------------------------- 9. board games: the confirm dialog was hidden under the picker
  if (typeof BoardUI !== 'undefined') {
    BoardUI.confirm = function (id, e) {
      const stake = BG_STAKE[id];
      if ((G.coins || 0) < stake) {
        ev && ev('deny');
        const p = MG.el && MG.el.querySelector('#mg-pick-p');
        if (p) { p.textContent = T('bgNeedShort') + ' ' + T(id) + ' — ' + stake + ' ' + T('bgCoins') + ' · ' + (G.coins || 0); p.classList.add('warn'); }
        UI.toast(T('bgNeed') + ' ' + stake + ' ' + T('bgCoins') + '.', 'gold');
        return;
      }
      const p = MG.el && MG.el.querySelector('#mg-pick-p'); if (p) p.classList.remove('warn');
      this.begin(id, e || this.host, stake);
    };
  }

  // ---------------------------------------------------------------- 10/18/21. dog
  const _ka = knockAlly;
  knockAlly = function (e, src) {
    if (e && e.companion && e.key === 'dog') { dogDies(e, src); return; }
    return _ka(e, src);
  };
  function dogDies(e, src) {
    e.dead = true; e.deadT = 0; e.down = false; e.hp = 0; e.anim = 'idle'; e.atk = 0; e.stance = null; e._tgt = null; e.threat = null;
    e.fall = src && src.x <= e.x ? 1 : -1;
    e.companion = 0; e.persist = 0; e.id = 'dog_dead_' + Math.round(G.t * 100);
    G.dog = null; G.dogDeadDay = G.day;
    ev('die', e.x, e.y, { key: 'dog' }); G.floats.push({ x: e.x, y: e.y - 30, txt: T('dogDied'), col: '#ff9a8a', life: 2 });
    UI.toast('✝ ' + T('dogDiedT'), 'red'); saveSoon();
  }
  const _ua = updateAlly;
  updateAlly = function (e, dt, p) {
    if (!(e && e.companion && e.key === 'dog') || e.dead || e.down) return _ua(e, dt, p);
    // a foe left behind outside (or already dead) is no target any more
    if (e._tgt && (e._tgt.dead || e._tgt.down || !G.ents.includes(e._tgt))) { e._tgt = null; if (e.stance === 'fight') e.stance = null; }
    if (e.threat && (e.threat.dead || !G.ents.includes(e.threat))) e.threat = null;
    if (e.stance === 'fight' && e._tgt) return _ua(e, dt, p);
    const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy) || 0.01;
    if (d > 260 || (e._stuck || 0) > 1.6) return _ua(e, dt, p); // far / wedged: stage-2 logic teleports it next to the player
    ensureAlly(e); e._scanT = 1; if (e.hit > 0) e.hit -= dt;
    // a spot 1.5 m beside / behind the player, on the side the dog already is
    const sd = e._side || (dx >= 0 ? 1 : -1); e._side = sd;
    let tx = p.x + sd * 30, ty = p.y + 6;
    if (p.dir === 'side') { const back = p.flip ? 1 : -1; tx = p.x + back * 32; ty = p.y + 5; e._side = back; }
    else if (p.dir === 'up') ty = p.y + 16; else if (p.dir === 'down') ty = p.y - 2;
    const dd = Math.hypot(tx - e.x, ty - e.y);
    if (d < 20) { steer(e, e.x + dx / d * 30, e.y + dy / d * 22, 52, dt); e.anim = 'walk'; e.run = false; e.at += dt * 10; e._fol = 0; return; }
    if (e._fol ? dd > 6 : (d > 46 || dd > 24)) {
      e._fol = 1; const moved = steer(e, tx, ty, d > 70 ? 112 : 76, dt); e.anim = 'walk'; e.run = d > 70; e.at += dt * 12;
      e._stuck = moved < 0.3 ? (e._stuck || 0) + dt : 0; if (dd <= 6) e._fol = 0; return;
    }
    e._fol = 0; e._stuck = 0; e.anim = 'idle'; e.at += dt * 2.2; faceTo(e, p.x - e.x, p.y - e.y);
  };
  const _es = enterScene;
  enterScene = function (S, door) {
    const r = _es(S, door);
    const p = G.player; for (const e of G.ents) if (e.companion && e.key === 'dog') { e._tgt = null; e.stance = null; e.threat = null; e.x = p.x - 30; e.y = p.y + 12; if (typeof boxFree === 'function' && !boxFree(e.x, e.y) && typeof nudgeToFree === 'function') nudgeToFree(e, p); }
    return r;
  };
  const _xs = exitScene;
  exitScene = function () { const r = _xs(); for (const e of G.ents) if (e.companion && e.key === 'dog') { e._tgt = null; e.stance = null; e.threat = null; } dedupeRides(); return r; };

  // ---------------------------------------------------------------- 24/25. rides
  // only rides already standing at this door get tidied around it — the rest of the world's horses and cars stay where they are
  parkRidesAt = function (door, list) {
    const ents = list || (G.scene === WORLD ? G.ents : (G.worldEnts || G.ents)) || [];
    if (!door) return;
    let i = 0;
    for (const e of ents) {
      if (!e || e.kind !== 'ride' || e.dead) continue;
      if (Math.hypot(e.x - door.x, e.y - door.y) > 140) continue;
      const a = i * 1.15; i++;
      e.x = door.x + Math.cos(a) * (30 + (i % 3) * 12); e.y = door.y + 24 + Math.sin(a) * 10;
      if (typeof nudgeToFree === 'function') nudgeToFree(e, { x: door.x, y: door.y + 24 });
    }
  };
  function dedupeRides() {
    for (const L of [G.ents, G.worldEnts]) {
      if (!L) continue; const seen = new Set();
      for (let i = 0; i < L.length; i++) { const e = L[i]; if (!e || e.kind !== 'ride') continue;
        const k = e.id || (e.key + Math.round(e.x / 8) + '_' + Math.round(e.y / 8));
        if (seen.has(k) && e !== G.mount) { L.splice(i, 1); i--; continue; } seen.add(k); }
    }
  }
  const _sync = syncWorldEnts;
  syncWorldEnts = function () { const r = _sync(); dedupeRides(); return r; };
  G.fedHorses = G.fedHorses || {};
  const _mr = mountRide;
  mountRide = function (e) {
    if (e && e.ride === 'horse' && !e.dead && G.fedHorses && G.fedHorses[e.id]) {
      if (!invHas('saddle')) { UI.toast(T('needSaddle'), 'red'); ev('deny'); return; }
      G.mount = e; G.player.x = e.x; G.player.y = e.y + 1; G.player.anim = 'sit'; ev('roar', e.x, e.y, { key: 'horse' });
      G.camSnap = 1; saveSoon(); UI.refresh(); return;
    }
    const r = _mr(e);
    if (e && e.ride === 'horse' && G.mount === e) { G.fedHorses = G.fedHorses || {}; if (!G.fedHorses[e.id]) { G.fedHorses[e.id] = 1; UI.toast(T('horseFed'), 'green'); } }
    return r;
  };

  // ---------------------------------------------------------------- 14. map pieces from UFO crews
  // was: 30 % per alien kill, UFO crew back 2 in-game days after it was killed. now: 60 % with a pity (never 3 misses in a row), crew back in 12 h.
  const MAP_DROP119 = 0.6;
  alienDrop = function (e) {
    if (!e || !e.def || !e.def.alien) return;
    if (e.def.boss || e.key === 'alienBoss') return;
    if (G.alienStory && (G.alienStory.done || mapCount() >= MAP_N)) return;
    G.mapMiss = G.mapMiss || 0;
    if (G.mapMiss >= 2 || Math.random() < MAP_DROP119) { G.mapMiss = 0; grantMapPiece(); } else G.mapMiss++;
  };
  const _dr = deadRecent;
  deadRecent = function (id) {
    if (typeof id === 'string' && /^ufo-?\d/.test(id)) return G.deaths[id] !== undefined && nowMin() - G.deaths[id] < 720;
    return _dr(id);
  };

  // ---------------------------------------------------------------- 14/30. UFO + battle sites on the map
  const _poi = mapPoi;
  mapPoi = function (wx, wy, rad, all) {
    const out = _poi(wx, wy, rad, all);
    try {
      const S = stage2Sites(), inR = (x, y) => Math.hypot(x - wx, y - wy) < rad;
      const seen = (x, y) => mapHas(Math.floor(x / CS), Math.floor(y / CS));
      const wantUfo = !(G.alienStory && G.alienStory.done) && mapCount() < MAP_N;
      if (wantUfo) for (const u of S.ufos || []) if (all || inR(u.x, u.y)) out.push({ k: 'ufo', x: u.x, y: u.y });
      for (const b of S.battles || []) if ((all ? seen(b.x, b.y) : inR(b.x, b.y)) && !(G.battleCd && G.day < G.battleCd['bt' + b.id])) out.push({ k: 'battle', x: b.x, y: b.y });
    } catch (e) {}
    return out;
  };
  const _mi = mapIcon;
  mapIcon = function (ctx, k, x, y, s) {
    if (k === 'ufo') {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = 'rgba(120,255,170,0.28)'; ctx.beginPath(); ctx.arc(0, 0, s * 1.15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#b8c4c8'; ctx.strokeStyle = '#14201a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(0, s * 0.12, s * 0.95, s * 0.36, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#7dffb0'; ctx.beginPath(); ctx.ellipse(0, -s * 0.12, s * 0.42, s * 0.36, 0, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.restore(); return;
    }
    if (k === 'battle') {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#f2e6c8'; ctx.strokeStyle = '#3a1a10'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.rect(-s * 0.62, -s * 0.8, s * 1.24, s * 1.6); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#b01e18'; ctx.lineWidth = Math.max(1, s * 0.22); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.5); ctx.lineTo(s * 0.4, s * 0.5); ctx.moveTo(s * 0.4, -s * 0.5); ctx.lineTo(-s * 0.4, s * 0.5); ctx.stroke();
      ctx.restore(); return;
    }
    return _mi(ctx, k, x, y, s);
  };
  if (UI.renderMap) { const _rm = UI.renderMap.bind(UI); UI.renderMap = function () { const r = _rm.apply(UI, arguments); const leg = UI.$('.mapleg'); if (leg && !leg.querySelector('[data-k="ufo"]')) leg.insertAdjacentHTML('beforeend', `<li data-k="ufo"><i></i><span>${T('mapUfo')}</span></li><li data-k="battle"><i></i><span>${T('mapBattle')}</span></li>`); return r; }; }

  // ---------------------------------------------------------------- 20. interstitial after a finished minigame (Bridge build): win, loss or draw, not a cancel / «Нет» before play
  const AD119 = { last: 0 };
  async function adAfterWin() {
    if (!PLATFORM || PLATFORM.name !== 'bridge' || G.dead) return;   // Bridge build: same points as the other builds
    const now = Date.now(); if (PLATFORM.name !== 'bridge' && now - AD119.last < 65000) return;   // Bridge holds back / spaces interstitials itself: no own timer on top // SDK allows one fullscreen ad per ~60 s; don't even ask sooner
    AD119.last = now;
    G.adPause = true; G.keys = {}; applyAudioState();
    try { await PLATFORM.showInterstitial(); } catch (e) {} finally { G.adPause = false; G.keys = {}; applyAudioState(); }
  }
  window.adAfterWin119 = adAfterWin;
  window.AD119 = AD119;
  if (typeof MG !== 'undefined') {
    const markAd = () => { MG._ad119 = 1; };
    const _st = MG.start.bind(MG); MG.start = function () { MG._ad119 = 0; return _st.apply(MG, arguments); };
    const _w = MG.onWin.bind(MG); MG.onWin = function () { const first = !this._won; const r = _w.apply(MG, arguments); if (first) markAd(); return r; };
    const _l = MG.onLose.bind(MG); MG.onLose = function () { const first = !this._won; const r = _l.apply(MG, arguments); if (first) markAd(); return r; };
    const _d = MG.onDraw.bind(MG); MG.onDraw = function () { const first = !this._won; const r = _d.apply(MG, arguments); if (first) markAd(); return r; };
    if (MG.showEnd) { const _se = MG.showEnd.bind(MG); MG.showEnd = function (result) { if (result === 'win' || result === 'loss' || result === 'draw') markAd(); return _se.apply(MG, arguments); }; }
    if (MG.settle) { const _sv = MG.settle.bind(MG); MG.settle = function (result) { if (this.kind && (result === 'win' || result === 'loss' || result === 'draw')) markAd(); return _sv.apply(MG, arguments); }; }
    const _c = MG.close.bind(MG); MG.close = function () { const want = MG._ad119; MG._ad119 = 0; const r = _c.apply(MG, arguments); if (want) setTimeout(adAfterWin, 60); return r; };
  }

  // ---------------------------------------------------------------- 28. picked stamps / cards leave the ground
  const _int = interact;
  interact = function () {
    const it = !G.dead && !G.dialog ? nearestInteract() : null;
    const r = _int.apply(this, arguments);
    if (it && (it.k === 'stamp' || it.k === 'card') && it.hidden) {
      const c = chunkAt(it.x, it.y) || null;
      if (c) { if (it.o) c.objs = c.objs.filter(o => o !== it.o); c.inter = c.inter.filter(x => x !== it); }
    }
    return r;
  };

  // ---------------------------------------------------------------- save
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); s.fedHorses = G.fedHorses || {}; s.dogDeadDay = G.dogDeadDay == null ? null : G.dogDeadDay; s.mapMiss = G.mapMiss || 0; return s; };
  applySave = function (s) { G.fedHorses = (s && s.fedHorses) || {}; G.dogDeadDay = s && s.dogDeadDay != null ? s.dogDeadDay : null; G.mapMiss = (s && s.mapMiss) || 0; return _apply(s); };
  newGame = function (seed) { G.fedHorses = {}; G.dogDeadDay = null; G.mapMiss = 0; return _new(seed); };

  // v1.18.4: a stray dog always follows you for food (the 'come back tomorrow' block is gone)

  // boot: zoom control into the HUD once the UI exists
  const _init = UI.init.bind(UI);
  UI.init = function () { const r = _init.apply(UI, arguments); zoomUI(); return r; };
  if (UI.root) zoomUI();
  const _al = UI.applyLang.bind(UI); UI.applyLang = function () { const r = _al.apply(UI, arguments); zoomUI(); return r; };
})();
