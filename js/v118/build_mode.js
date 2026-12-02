'use strict';
// ===== v1.18: placement mode for home builds — ghost preview (green / red), rotate, confirm / cancel, footprint checks =====
const BUILD_KIT = { barricade: 'barricade', turretkit: 'turret', bedkit: 'bed', chestkit: 'chest' };
// footprints relative to the build's base point (x, y = where the sprite stands on the ground)
function buildFoot(k, rot) {
  if (k === 'barricade') return rot ? { x0: -6, x1: 6, y0: -29, y1: 1 } : { x0: -15, x1: 15, y0: -7, y1: 1 };
  if (k === 'turret') return { x0: -8, x1: 8, y0: -6, y1: 1 };
  if (k === 'bed') return { x0: -16, x1: 16, y0: -10, y1: 2 };
  return { x0: -9, x1: 9, y0: -8, y1: 1 }; // chest
}
function buildRect(b) { const f = buildFoot(b.k, b.rot); return { x0: b.x + f.x0, x1: b.x + f.x1, y0: b.y + f.y0, y1: b.y + f.y1 }; }
const rectHit = (a, b, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.y0 - pad < b.y1 && a.y1 + pad > b.y0;
// solid test for a single build (used by the collision wrapper in pack17)
function buildSolidAt(b, x, y) { if (b.k !== 'barricade') return false; const r = buildRect(b); return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1; }
function drawBuildSprite(ctx, k, x, y, rot, b) {
  if (k === 'barricade') {
    if (rot) { ctx.save(); ctx.translate(x, y - 14); ctx.rotate(Math.PI / 2); packSprBarricade(ctx, 0, 11); ctx.restore(); }
    else packSprBarricade(ctx, x, y);
  } else if (k === 'turret') packSprTurret(ctx, x, y);
  else if (k === 'bed') packSprBed(ctx, x, y, b);
  else if (ENV.chest) drawSpr(ctx, ENV.chest, x, y);
}

const BM = {
  on: false, id: null, k: null, rot: 0, x: 0, y: 0, ok: false, why: '', t0: 0, lastPlace: -9, mouse: null,
  start(id) {
    const k = BUILD_KIT[id]; if (!k) return;
    if (G.scene !== WORLD || !inHomeArea(G.player.x, G.player.y, 20)) { UI.toast(T('buildHere'), ''); ev('deny'); return; }
    this.on = true; this.id = id; this.k = k; if (k !== 'barricade') this.rot = 0; this.t0 = G.t; this.track(); this.bar(true); ev('click');
  },
  stop() { this.on = false; this.bar(false); },
  rotate() { if (!this.on || this.k !== 'barricade') return; this.rot = this.rot ? 0 : 1; ev('click'); this.track(); },
  // ghost position: mouse (desktop, near the player) or a step in front of the player
  track() {
    const p = G.player, f = buildFoot(this.k, this.rot);
    let x, y;
    const m = this.mouse;
    if (m && !G.touchMode && G.t - m.t < 3 && Math.hypot(m.x - p.x, m.y - p.y) < 90) { x = m.x; y = m.y + (f.y1 - f.y0) / 2; }
    else {
      const dx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, dy = p.dir === 'up' ? -1 : p.dir === 'down' ? 1 : 0;
      // keep a 5px gap between the player's box and the footprint
      if (dx > 0) { x = p.x + 6 + 5 - f.x0; y = p.y + 2; }
      else if (dx < 0) { x = p.x - 6 - 5 - f.x1; y = p.y + 2; }
      else if (dy < 0) { x = p.x; y = p.y - 5 - 5 - f.y1; }
      else { x = p.x; y = p.y + 3 + 5 - f.y0; }
    }
    this.x = Math.round(x / 2) * 2; this.y = Math.round(y / 2) * 2;
    const why = this.check(this.x, this.y);
    this.ok = !why; this.why = why || 'bmOk';
    const lab = document.getElementById('bm-lab'); if (lab) { lab.textContent = T(this.why); lab.classList.toggle('bad', !this.ok); }
    const pb = document.getElementById('bm-place'); if (pb) pb.classList.toggle('dis', !this.ok);
  },
  check(x, y) {
    const b = { k: this.k, rot: this.rot, x, y }, r = buildRect(b);
    if (!inHomeArea(x, y, 8)) return 'bmBadYard';
    if (((G.base && G.base.builds) || []).length >= 10) return 'bmBadMax';
    const p = G.player, pr = { x0: p.x - 6, x1: p.x + 6, y0: p.y - 5, y1: p.y + 4 };
    if (rectHit(r, pr, 1)) return 'bmBadPlayer';
    for (let yy = r.y0; yy <= r.y1; yy += 3) for (let xx = r.x0; xx <= r.x1; xx += 3) if (solidAt(xx, yy)) return 'bmBadSolid';
    for (const o of (G.base.builds || [])) if (rectHit(r, buildRect(o), 2)) return 'bmBadSolid';
    if (typeof packTreeNear === 'function' && packTreeNear(x, y - 4, 16)) return 'bmBadSolid';
    for (const e of G.ents) { if (e === G.player || e.dead || !(e.kind === 'npc' || e.kind === 'pet' || e.kind === 'ride' || e.kind === 'enemy')) continue; const rr = e.kind === 'ride' ? (e.ride === 'car' ? 24 : 16) : 8; if (rectHit(r, { x0: e.x - rr, x1: e.x + rr, y0: e.y - 8, y1: e.y + 4 }, 2)) return 'bmBadEnt'; }
    // doors, stash, bed, chests and other interactables stay reachable
    for (const c of visibleChunks(40)) for (const it of (c.inter || [])) { if (it.k === 'card' || it.k === 'stamp') continue; if (rectHit(r, { x0: it.x - 12, x1: it.x + 12, y0: it.y - 14, y1: it.y + 10 })) return 'bmBadDoor'; }
    for (const o of (G.base.builds || [])) if (o.k === 'chest' || o.k === 'bed') { if (rectHit(r, { x0: o.x - 14, x1: o.x + 14, y0: o.y - 6, y1: o.y + 16 })) return 'bmBadDoor'; }
    return null;
  },
  place() {
    if (!this.on) return;
    if (G.t - this.t0 < 0.25 || G.t - this.lastPlace < 0.35) return; // a held attack button doesn't spam builds
    this.track();
    if (!this.ok) { UI.toast(T(this.why), ''); ev('deny'); return; }
    if (!invTake(this.id, 1)) { this.stop(); return; }
    packInitRun();
    const b = { k: this.k, x: this.x, y: this.y, rot: this.rot || 0, hp: this.k === 'barricade' ? 90 : this.k === 'turret' ? 60 : 40, id: 'bld' + Date.now() + Math.round(Math.random() * 99) };
    if (this.k === 'bed') { b.picked = 0; b.wet = 0; }
    G.base.builds.push(b); this.lastPlace = G.t;
    ev('chest', b.x, b.y); UI.toast('🏠 ' + T('buildOk'), 'gold'); if (typeof startAction === 'function') startAction('fist'); UI.refresh(); saveSoon();
    if (!invHas(this.id)) this.stop(); else this.track();
  },
  bar(show) {
    let el = document.getElementById('buildbar');
    if (!el && show) {
      el = document.createElement('div'); el.id = 'buildbar';
      el.innerHTML = `<div class="bm-top"><b id="bm-name"></b><span id="bm-lab"></span></div><div class="bm-btns"><button class="btn" id="bm-rot"><span class="ic">⟳</span><span data-t="bmRotate"></span></button><button class="btn pri" id="bm-place"><span class="ic">✓</span><span data-t="bmPlace"></span></button><button class="btn" id="bm-cancel"><span class="ic">✕</span><span data-t="bmCancel"></span></button></div><div class="bm-hint" id="bm-hint"></div>`;
      document.body.appendChild(el);
      const tap = (id, f) => el.querySelector(id).addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); f(); });
      tap('#bm-rot', () => this.rotate()); tap('#bm-place', () => { this.lastPlace = -9; this.t0 = -9; this.place(); }); tap('#bm-cancel', () => { ev('click'); this.stop(); });
    }
    if (!el) return;
    el.classList.toggle('show', !!show);
    if (show) {
      el.querySelectorAll('[data-t]').forEach(n => n.textContent = T(n.dataset.t));
      el.querySelector('#bm-name').textContent = NM(ITEMS[this.id]) + ' ×' + invCount(this.id);
      el.querySelector('#bm-rot').style.display = this.k === 'barricade' ? '' : 'none';
      el.querySelector('#bm-hint').textContent = G.touchMode ? T('bmHintTouch') : T('bmHintPc');
    }
    if (show) this.place_bar(el);
    document.body.classList.toggle('building', !!show);
  },
  // sit just above the vitals bar / hotbar, whatever the layout
  place_bar(el) {
    el = el || document.getElementById('buildbar'); if (!el) return;
    const hud = document.getElementById('hud'); if (hud) el.style.fontSize = getComputedStyle(hud).fontSize;
    const ck = document.querySelector('#clock .cpanel') || document.getElementById('clock'); const r = ck && ck.offsetParent ? ck.getBoundingClientRect() : null;
    el.style.top = Math.max(8, (r ? r.bottom : 0) + 6) + 'px'; el.style.bottom = 'auto';
  },
  draw(ctx) {
    if (!this.on || G.scene !== WORLD) return;
    const r = buildRect({ k: this.k, rot: this.rot, x: this.x, y: this.y });
    const col = this.ok ? [90, 220, 120] : [235, 70, 60], pulse = 0.5 + 0.5 * Math.sin(G.t * 6);
    ctx.save();
    ctx.fillStyle = `rgba(${col},${0.22 + pulse * 0.12})`; ctx.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0);
    ctx.globalAlpha = 0.62; drawBuildSprite(ctx, this.k, this.x, this.y, this.rot, null);
    ctx.restore(); ctx.save();
    ctx.strokeStyle = `rgba(${col},0.95)`; ctx.lineWidth = 1; ctx.setLineDash([3, 2]); ctx.lineDashOffset = -G.t * 8;
    ctx.strokeRect(r.x0 + 0.5, r.y0 + 0.5, r.x1 - r.x0 - 1, r.y1 - r.y0 - 1);
    ctx.restore();
  },
  tick() {
    if (!this.on) return;
    if (G.dead || G.uiOpen || G.dialog || G.minigame || G.scene !== WORLD || G.mount || !invHas(this.id) || heldId() !== this.id) { this.stop(); return; }
    if (G.frame % 3 === 0) this.track();
    if (G.frame % 30 === 0) this.place_bar();
  }
};
function invCount(id) { let n = 0; for (const s of G.inv) if (s && s.id === id) n += s.n || 1; return n; }

(function hookBuildMode() {
  // pressing attack with a kit in hand opens placement; pressing again places
  packPlaceBuild = function (id) { if (BM.on && BM.id === id) BM.place(); else BM.start(id); };
  const _draw = packDrawBuilds;
  packDrawBuilds = function (ctx) { _draw(ctx); BM.draw(ctx); };
  const _upd = update;
  update = function (dt, inp) { _upd(dt, inp); BM.tick(); };
  addEventListener('keydown', (e) => {
    if (!BM.on) return;
    if (e.code === 'KeyR') { BM.rotate(); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.code === 'Escape') { BM.stop(); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.code === 'Enter') { BM.place(); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  const scr = document.getElementById('screen');
  const mw = (e) => { const c = G.cam, r = scr.getBoundingClientRect(); if (!c || !r.width) return null; return { x: c.x + (e.clientX - r.left) / r.width * c.w, y: c.y + (e.clientY - r.top) / r.height * c.h, t: G.t }; };
  if (scr) {
    scr.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') BM.mouse = mw(e); });
    scr.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { BM.mouse = mw(e); if (BM.on) { BM.track(); if (e.button === 2) BM.stop(); } } }, true);
  }
})();
