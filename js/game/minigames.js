'use strict';
// ===== Modular minigame framework (Stage 3a cave entry; reused by Stage 3b board games) =====

function caveOpen(id) { return !!(id && G.openCaves && G.openCaves[id]); }
function unlockCave(id) {
  if (!id) return;
  G.openCaves = G.openCaves || {};
  G.openCaves[id] = 1;
  if (typeof saveSoon === 'function') saveSoon();
}
function offerCave(it) {
  if (!it || !it.s) return;
  if (caveOpen(it.s.id)) { enterScene(buildCave(it.s), { x: it.x, y: it.y }); return; }
  UI.dialog(T('caveTitle'), T('caveAsk'), [
    { t: T('yes'), f: () => MG.picker(it) },
    { t: T('no'), f: () => {} }
  ], (G.player && G.player.key) || 'player');
}
function drawCaveBoards(ctx) {
  if (G.scene !== WORLD || !CH || !CH.map) return;
  for (const c of CH.map.values()) {
    if (!c.inter) continue;
    for (const it of c.inter) {
      if (it.k !== 'cave' || !it.s || caveOpen(it.s.id)) continue;
      const x = it.s.x, y = it.s.y;
      ctx.save();
      ctx.translate(x, y);
      const boards = [[-20, -6, 40, 6, 0.08], [-18, -16, 36, 6, -0.07], [-20, -26, 40, 6, 0.05], [-16, -36, 32, 5.5, -0.1]];
      for (const [bx, by, bw, bh, rot] of boards) {
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2);
        ctx.rotate(rot);
        D.rr(ctx, -bw / 2, -bh / 2, bw, bh, 0.8, '#6a4a28', '#2a1a10', 0.95);
        D.line(ctx, [[-bw / 2 + 3, -1], [bw / 2 - 3, 1]], 'rgba(255,220,170,0.22)', 0.6);
        ctx.restore();
      }
      for (const [nx, ny] of [[-16, -6], [16, -6], [-14, -16], [14, -16], [-16, -26], [14, -36], [0, -16]]) {
        D.ell(ctx, nx, ny, 1.15, 1.15, '#c8a050', '#3a2a10', 0.5);
      }
      D.rr(ctx, -6, -24, 12, 10, 1.2, '#4a4a46', '#1a1a16', 0.9);
      D.ell(ctx, 0, -26, 3.2, 3.4, 'rgba(0,0,0,0)', '#d0b050', 1.4);
      D.ell(ctx, 0, -22, 1.1, 1.1, '#d0b050', null);
      ctx.restore();
    }
  }
}

const MG = {
  kinds: {},
  el: null,
  st: null,
  opt: null,
  kind: null,
  caveIt: null,
  _ptr: null,
  register(id, def) { this.kinds[id] = def; },

  ensure() {
    if (this.el) return this.el;
    const el = document.createElement('div');
    el.id = 'mg';
    el.className = 'hidden';
    el.innerHTML = `
      <div class="mg-bar">
        <div class="mg-title" id="mg-title"></div>
        <div class="mg-stat" id="mg-stat"></div>
        <div class="mg-acts">
          <button type="button" class="btn sm mg-hintbtn" id="mg-hintbtn"></button>
          <button type="button" class="btn sm" id="mg-undo"></button>
          <button type="button" class="btn sm" id="mg-restart"></button>
          <button type="button" class="btn sm" id="mg-quit"></button>
        </div>
      </div>
      <div class="mg-rules" id="mg-rules"></div>
      <div id="mg-side" class="hidden"><div id="mg-inspect" class="hidden"></div><div id="mg-blog"></div></div>
      <canvas id="mg-cv"></canvas>
      <div id="mg-picker" class="hidden"><div class="mg-card"><h2 id="mg-pick-h"></h2><p id="mg-pick-p"></p><div class="mg-grid" id="mg-pick-grid"></div><div class="mg-askbtns" style="margin-top:.7em"><button type="button" class="btn" id="mg-pick-no"></button></div></div></div>
      <div id="mg-win" class="hidden"><div class="mg-card"><div class="mg-win-mark" id="mg-win-mark">★</div><h2 id="mg-win-h"></h2><p id="mg-win-p"></p><div class="mg-winbtns"><button type="button" class="btn pri" id="mg-enter"></button><button type="button" class="btn" id="mg-win-close"></button></div></div></div>
      <div id="mg-ask" class="hidden"><div class="mg-card"><h2 id="mg-ask-h"></h2><p id="mg-ask-p"></p><div class="mg-askbtns"><button type="button" class="btn pri" id="mg-ask-yes"></button><button type="button" class="btn" id="mg-ask-no"></button></div></div></div>
      <div id="mg-hint" class="hidden"><div class="mg-card"><h2 id="mg-hint-h"></h2><p id="mg-hint-p"></p><div class="mg-askbtns"><button type="button" class="btn pri" id="mg-hint-ok"></button></div></div></div>`;
    document.body.appendChild(el);
    this.el = el;
    this.cv = el.querySelector('#mg-cv');
    this.ctx = this.cv.getContext('2d');
    el.querySelector('#mg-undo').onclick = () => this.undo();
    el.querySelector('#mg-restart').onclick = () => this.restart();
    el.querySelector('#mg-quit').onclick = () => this.askQuit();
    el.querySelector('#mg-hintbtn').onclick = () => this.showHint();
    el.querySelector('#mg-hint-ok').onclick = () => this.hideHint();
    el.querySelector('#mg-ask-yes').onclick = () => this.confirmQuit();
    el.querySelector('#mg-ask-no').onclick = () => this.hideAsk();
    el.querySelector('#mg-enter').onclick = () => this.enterCave();
    el.querySelector('#mg-win-close').onclick = () => this.close();
    el.querySelector('#mg-pick-no').onclick = () => this.close();
    const ptr = (type, ev) => {
      if (ev.cancelable) ev.preventDefault();
      const t = ev.touches ? ev.touches[0] || ev.changedTouches[0] : ev;
      if (!t) return;
      const r = this.cv.getBoundingClientRect();
      const x = (t.clientX - r.left) * (this.cv.width / Math.max(1, r.width));
      const y = (t.clientY - r.top) * (this.cv.height / Math.max(1, r.height));
      this.pointer(type, x, y);
    };
    this.cv.addEventListener('pointerdown', e => { this.cv.setPointerCapture(e.pointerId); ptr('down', e); });
    this.cv.addEventListener('pointermove', e => { if (e.buttons || this._ptr) ptr('move', e); });
    this.cv.addEventListener('pointerup', e => ptr('up', e));
    this.cv.addEventListener('pointercancel', e => ptr('up', e));
    this.cv.addEventListener('touchstart', e => ptr('down', e), { passive: false });
    this.cv.addEventListener('touchmove', e => ptr('move', e), { passive: false });
    this.cv.addEventListener('touchend', e => ptr('up', e), { passive: false });
    return el;
  },

  isBoard() { return !!(this.opt && this.opt.mode === 'board'); },
  isBattle() { return !!(this.opt && this.opt.mode === 'battle') || this.kind === 'battle'; },
  ruleKey() {
    if (!this.kind) return '';
    if (this.isBattle()) return 'bt_r';
    if (this.isBoard() || (this.kind && this.kind.indexOf('bg_') === 0)) return this.kind + '_r';
    return 'mg_' + this.kind + '_r';
  },

  lang() {
    const $ = id => this.el.querySelector(id);
    $('#mg-undo').textContent = T('mgUndo');
    $('#mg-restart').textContent = T('mgRestart');
    $('#mg-quit').textContent = this.isBattle() ? T('btFlee') : (this.isBoard() ? T('bgGive') : T('mgGive'));
    $('#mg-hintbtn').textContent = T('mgHint');
    $('#mg-hint-h').textContent = T('mgHint');
    $('#mg-hint-ok').textContent = T('close');
    $('#mg-pick-h').textContent = this.isBoard() ? T('bgPick') : T('mgPick');
    $('#mg-pick-p').textContent = this.isBoard() ? T('bgAsk') : T('caveAsk');
    $('#mg-win-h').textContent = T('mgWin');
    $('#mg-win-p').textContent = T('caveOpened');
    $('#mg-enter').textContent = T('caveEnter');
    $('#mg-win-close').textContent = T('close');
    $('#mg-ask-h').textContent = this.isBattle() ? T('btFlee') : (this.isBoard() ? T('bgGive') : T('mgGive'));
    $('#mg-ask-p').textContent = this.isBattle() ? T('btFleeQ') : (this.isBoard() ? T('bgGiveQ') : T('mgQuitQ'));
    $('#mg-ask-yes').textContent = T('yes');
    $('#mg-ask-no').textContent = T('no');
    const pn = $('#mg-pick-no'); if (pn) pn.textContent = T('no');
    this.syncRules();
  },
  syncRules() {
    const el = this.el && this.el.querySelector('#mg-rules');
    if (!el) return;
    const k = this.ruleKey();
    if (this.isBattle() && typeof T === 'function') {
      el.textContent = T('btHint');
      const hp = this.el.querySelector('#mg-hint-p');
      if (hp) hp.textContent = T('bt_r');
      return;
    }
    el.textContent = (this.kind && k && typeof T === 'function') ? T(k) : '';
    const hp = this.el.querySelector('#mg-hint-p');
    if (hp) hp.textContent = el.textContent;
  },

  freeze() {
    G.minigame = G.minigame || 1;
    G.uiOpen = 'minigame';
    G.paused = 1;
    if (UI.syncChrome) UI.syncChrome();
  },
  unfreeze() {
    G.minigame = null;
    if (G.uiOpen === 'minigame') G.uiOpen = null;
    G.paused = 0;
    if (UI.syncChrome) UI.syncChrome();
  },

  picker(it) {
    this.ensure();
    this.opt = { mode: 'cave' };
    this.lang();
    this.caveIt = it || this.caveIt;
    this.kind = null; this.st = null; this.opt = { caveIt: this.caveIt, mode: 'cave' };
    this.el.classList.remove('hidden');
    this.el.classList.add('picking');
    this.el.querySelector('#mg-picker').classList.remove('hidden');
    this.el.querySelector('#mg-win').classList.add('hidden');
    this.el.querySelector('#mg-ask').classList.add('hidden');
    this.el.querySelector('#mg-hint').classList.add('hidden');
    this.el.querySelector('#mg-title').textContent = T('mgPick');
    this.el.querySelector('#mg-stat').textContent = '';
    this.el.querySelector('#mg-undo').style.display = 'none';
    this.el.querySelector('#mg-restart').style.display = 'none';
    this.el.querySelector('#mg-hintbtn').style.display = 'none';
    const grid = this.el.querySelector('#mg-pick-grid');
    grid.innerHTML = '';
    const ids = ['match3', 'arrows', 'bolts', 'paint', 'puzzle', 'snow'];
    for (const id of ids) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mg-pick';
      b.innerHTML = '<b></b><small></small>';
      b.querySelector('b').textContent = T('mg_' + id);
      b.querySelector('small').textContent = T('mg_' + id + '_d');
      b.onclick = () => this.start(id, { caveIt: this.caveIt, mode: 'cave' });
      grid.appendChild(b);
    }
    this.freeze();
    G.minigame = 'picker';
  },

  start(id, opt) {
    this.ensure();
    const def = this.kinds[id];
    if (!def) return;
    this.opt = opt || this.opt || {};
    this.caveIt = (opt && opt.caveIt) || this.caveIt;
    this.kind = id;
    this.lang();
    const seed = (opt && opt.seed != null) ? opt.seed : (typeof MGGen !== 'undefined' ? MGGen.hash((this.caveIt && this.caveIt.s && this.caveIt.s.id) || 'x') ^ MGGen.hash(id) ^ 0x51a3 : (Date.now() & 0xffff));
    this.seed = seed;
    this._won = 0;
    this._settled = 0;
    this.st = def.start(seed, this.opt);
    this.st.kind = id;
    this.st.t = 0;
    this.st.fx = [];
    this.st.confetti = [];
    this.st.shake = 0;
    this.hist = [];
    this.el.classList.remove('hidden');
    this.el.classList.remove('picking');
    this.el.querySelector('#mg-picker').classList.add('hidden');
    this.el.querySelector('#mg-win').classList.add('hidden');
    this.el.querySelector('#mg-ask').classList.add('hidden');
    this.el.querySelector('#mg-hint').classList.add('hidden');
    this.el.classList.toggle('battle', this.isBattle());
    const side = this.el.querySelector('#mg-side');
    if (side) side.classList.toggle('hidden', !this.isBattle());
    this.el.classList.toggle('board', this.isBoard() && !this.isBattle());
    const titleKey = this.isBattle() ? 'btTitle' : ((id.indexOf('bg_') === 0 || this.isBoard()) ? id : ('mg_' + id));
    this.el.querySelector('#mg-title').textContent = T(titleKey);
    this.el.querySelector('#mg-undo').style.display = def.undo ? '' : 'none';
    this.el.querySelector('#mg-restart').style.display = (this.isBoard() || this.isBattle()) ? 'none' : '';
    this.el.querySelector('#mg-hintbtn').style.display = '';
    this.syncRules();
    this.freeze();
    G.minigame = id;
    this.resize();
    this.draw();
    this.stat();
  },

  resize() {
    if (!this.cv) return;
    const r = this.cv.getBoundingClientRect();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.max(160, Math.round(r.width * dpr));
    const h = Math.max(120, Math.round(r.height * dpr));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.L = { w, h, dpr };
  },

  tick(dt) {
    if (!this.el || this.el.classList.contains('hidden')) return;
    this.resize();
    if (this.st && this.kinds[this.kind] && this.kinds[this.kind].tick) this.kinds[this.kind].tick(this.st, dt);
    if (this.st) {
      this.st.t = (this.st.t || 0) + dt;
      if (this.st.shake) this.st.shake = Math.max(0, this.st.shake - dt * 8);
      if (typeof this.st.anim === 'number') {
        this.st.anim -= dt;
        if (this.st.anim <= 0) { this.st.anim = 0; if (this.st.afterAnim) { const f = this.st.afterAnim; this.st.afterAnim = null; f(); } }
      }
      if (this.st.fx) this.st.fx = this.st.fx.filter(p => { p.t -= dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; return p.t > 0; });
      if (this.st.confetti) this.st.confetti.forEach(p => { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.rot += p.spin * dt; });
      if (this.st.floaters) this.st.floaters = this.st.floaters.filter(p => { p.t -= dt; p.y += (p.vy || -24) * dt; return p.t > 0; });
    }
    this.draw();
    this.stat();
    if (this.st && !this._won) {
      if (this.st.won) this.onWin();
      else if (this.st.lost) this.onLose();
      else if (this.st.drawGame) this.onDraw();
    }
  },

  drawBg(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#3a2c1c');
    g.addColorStop(0.5, '#24180f');
    g.addColorStop(1, '#16100b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(80,55,30,0.18)';
    for (let y = 0; y < h; y += 14) ctx.fillRect(0, y, w, 2);
    ctx.strokeStyle = 'rgba(196,160,106,0.28)';
    ctx.lineWidth = 3;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.strokeStyle = 'rgba(20,14,8,0.7)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    const rivet = (x, y) => {
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#8a8070'; ctx.fill();
      ctx.strokeStyle = '#2a2418'; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(x - 1, y - 1, 1.2, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,240,210,0.5)'; ctx.fill();
    };
    rivet(16, 16); rivet(w - 16, 16); rivet(16, h - 16); rivet(w - 16, h - 16);
  },
  drawFx(ctx) {
    if (!this.st) return;
    if (this.st.fx) for (const p of this.st.fx) {
      ctx.globalAlpha = Math.max(0, p.t / (p.life || 0.4));
      ctx.fillStyle = p.c || '#e8b45a';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r || 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (this.st.confetti) for (const p of this.st.confetti) {
      if (p.t <= 0) continue;
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.min(1, p.t / 0.4);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  },

  draw() {
    if (!this.ctx || !this.L) return;
    const ctx = this.ctx, { w, h } = this.L;
    ctx.clearRect(0, 0, w, h);
    this.drawBg(ctx, w, h);
    ctx.save();
    if (this.st && this.st.shake) {
      const s = this.st.shake * 6;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    if (this.st && this.kinds[this.kind] && this.kinds[this.kind].draw) this.kinds[this.kind].draw(ctx, this.st, this.L);
    ctx.restore();
    this.drawFx(ctx);
  },

  pointer(type, x, y) {
    if (!this.st || this.st.won || this.st.lost || (this.st.anim > 0 && type === 'down')) return;
    const def = this.kinds[this.kind];
    if (!def || !def.pointer) return;
    if (type === 'down') this._ptr = { x, y };
    def.pointer(this.st, type, x, y, this._ptr, this.L);
    if (type === 'up') this._ptr = null;
    this.stat();
    this.draw();
    if (this.st.won) this.onWin();
    else if (this.st.lost) this.onLose();
    else if (this.st.drawGame) this.onDraw();
  },

  bump(ok) {
    if (ok) ev && ev('mgmove');
    else { ev && ev('deny'); if (this.st) this.st.shake = 1; }
  },
  spark(x, y, c) {
    if (!this.st) return;
    this.st.fx = this.st.fx || [];
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 80;
      this.st.fx.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0.35, life: 0.35, r: 2 + Math.random() * 3, c: c || '#e8b45a' });
    }
  },
  burstConfetti() {
    if (!this.st || !this.L) return;
    const cols = ['#e8b45a', '#f2e6cf', '#d06050', '#5aa0d0', '#6cbf6a', '#c080e0'];
    this.st.confetti = [];
    for (let i = 0; i < 70; i++) {
      this.st.confetti.push({
        x: Math.random() * this.L.w, y: -10 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 160,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8,
        rot: Math.random() * 6, spin: (Math.random() - 0.5) * 8,
        t: 2 + Math.random(), c: cols[i % cols.length]
      });
    }
  },

  pushHist() {
    if (!this.st) return;
    const def = this.kinds[this.kind];
    if (!def || !def.snap) return;
    this.hist = this.hist || [];
    this.hist.push(def.snap(this.st));
    if (this.hist.length > 40) this.hist.shift();
  },
  undo() {
    const def = this.kinds[this.kind];
    if (!def || !def.restore || !this.hist || !this.hist.length || (this.st && (this.st.won || this.st.lost))) return;
    def.restore(this.st, this.hist.pop());
    ev && ev('click');
    this.draw(); this.stat();
  },
  restart() {
    if (!this.kind || this.isBoard() || this.isBattle()) return;
    this.start(this.kind, Object.assign({}, this.opt, { seed: this.seed, caveIt: this.caveIt }));
  },
  showHint() {
    if (!this.el) return;
    this.syncRules();
    this.el.querySelector('#mg-hint').classList.remove('hidden');
  },
  hideHint() { if (this.el) this.el.querySelector('#mg-hint').classList.add('hidden'); },
  askQuit() {
    if (!this.el) return;
    if (G.minigame === 'picker' || G.minigame === 'bg_picker') { this.close(); return; }
    this.el.querySelector('#mg-ask').classList.remove('hidden');
  },
  hideAsk() { if (this.el) this.el.querySelector('#mg-ask').classList.add('hidden'); },
  confirmQuit() {
    this.hideAsk();
    if ((this.isBoard() || this.isBattle()) && !this._settled && !this._won) this.settle('loss');
    this.close();
  },

  settle(result) {
    if (this._settled) return;
    this._settled = 1;
    if (this.opt && typeof this.opt.onSettle === 'function') this.opt.onSettle(result, this.opt);
  },
  showEnd(result, title, body, mark) {
    const win = this.el.querySelector('#mg-win');
    win.classList.remove('hidden', 'loss', 'draw');
    if (result === 'loss') win.classList.add('loss');
    if (result === 'draw') win.classList.add('draw');
    this.el.querySelector('#mg-win-mark').textContent = mark || (result === 'win' ? '★' : result === 'draw' ? '◑' : '×');
    this.el.querySelector('#mg-win-h').textContent = title;
    this.el.querySelector('#mg-win-p').textContent = body;
    const enter = this.el.querySelector('#mg-enter');
    enter.style.display = (result === 'win' && !this.isBoard() && !this.isBattle() && this.caveIt) ? '' : 'none';
    this.el.querySelector('#mg-ask').classList.add('hidden');
    this.el.querySelector('#mg-hint').classList.add('hidden');
  },
  onWin() {
    if (this._won) return;
    this._won = 1;
    if (this.st) this.st.won = 1;
    this.burstConfetti();
    ev && ev('mgwin');
    if (this.isBattle()) {
      this.settle('win');
      if (this.opt && !this.opt.rewardText && typeof btWinText === 'function') this.opt.rewardText = btWinText(this.st);
      this.showEnd('win', T('btWin'), (this.opt && this.opt.rewardText) || T('btWinPay'), '★');
      return;
    }
    if (this.isBoard()) {
      this.settle('win');
      const stake = (this.opt && this.opt.stake) || 0;
      this.showEnd('win', T('mgWin'), T('bgWinPay') + ' ' + (stake * 2) + ' ' + T('bgCoins'), '★');
      return;
    }
    const id = this.caveIt && this.caveIt.s && this.caveIt.s.id;
    if (id) unlockCave(id);
    this.showEnd('win', T('mgWin'), T('caveOpened'), '★');
  },
  onLose() {
    if (this._won) return;
    this._won = 1;
    ev && ev('deny');
    if (this.isBattle()) {
      this.settle('loss');
      this.showEnd('loss', T('btLose'), T('btLosePay'), '×');
      return;
    }
    if (this.isBoard()) this.settle('loss');
    this.showEnd('loss', T('bgLosePay'), T('bgLosePay'), '×');
  },
  onDraw() {
    if (this._won) return;
    this._won = 1;
    ev && ev('click');
    if (this.isBoard()) this.settle('draw');
    this.showEnd('draw', T('bgDrawPay'), T('bgDrawPay'), '◑');
  },
  enterCave() {
    const it = this.caveIt;
    this.close();
    if (it && it.s) enterScene(buildCave(it.s), { x: it.x, y: it.y });
  },
  close() {
    this._won = 0;
    this.st = null; this.kind = null;
    if (this.el) {
      this.el.classList.add('hidden');
      this.el.classList.remove('picking');
      this.el.querySelector('#mg-win').classList.add('hidden');
      this.el.querySelector('#mg-ask').classList.add('hidden');
      this.el.querySelector('#mg-picker').classList.add('hidden');
      this.el.querySelector('#mg-hint').classList.add('hidden');
    }
    this.unfreeze();
  },
  stat() {
    if (!this.el) return;
    const def = this.kinds[this.kind];
    const el = this.el.querySelector('#mg-stat');
    el.textContent = (def && def.stat && this.st) ? def.stat(this.st) : '';
  },
  debugWin() { this.forceComplete(); },
  forceComplete() {
    if (!this.st) this.start('match3', { caveIt: this.caveIt || { s: { id: 'tz_cave', x: 0, y: 0 }, x: 0, y: 0 }, mode: 'cave' });
    const st = this.st, kind = this.kind;
    if (kind === 'paint') {
      for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c]) st.fill[r][c] = st.grid[r][c];
    } else if (kind === 'puzzle') {
      const n = st.n, tiles = [];
      for (let i = 0; i < n * n - 1; i++) tiles.push(i);
      tiles.push(-1); st.tiles = tiles;
    } else if (kind === 'snow') {
      for (let r = 0; r < st.N; r++) for (let c = 0; c < st.N; c++) st.snow[r][c] = 0;
    } else if (kind === 'arrows') st.arrows = [];
    else if (kind === 'bolts') {
      st.tubes = [];
      for (let c = 0; c < (st.colors || 5); c++) st.tubes.push(Array(st.H || 4).fill(c));
      st.tubes.push([]); st.tubes.push([]);
    } else if (kind === 'match3') st.got = st.need;
    else st.won = 1;
    st.won = 1;
    this._won = 0;
    this.draw(); this.stat();
    this.onWin();
  }
};

(function wrapClose() {
  if (!UI || !UI.closePanel) return;
  const _c = UI.closePanel;
  UI.closePanel = function () {
    if (G.minigame) return;
    _c.apply(this, arguments);
  };
})();

function mgFit(cols, rows, L, pad) {
  pad = pad != null ? pad : Math.max(10, Math.min(L.w, L.h) * 0.06);
  const ts = Math.max(18, Math.floor(Math.min((L.w - pad * 2) / cols, (L.h - pad * 2) / rows)));
  const bw = ts * cols, bh = ts * rows;
  return { ts, x: (L.w - bw) / 2, y: (L.h - bh) / 2, bw, bh, pad };
}
function mgCell(fit, x, y) {
  const c = Math.floor((x - fit.x) / fit.ts), r = Math.floor((y - fit.y) / fit.ts);
  return { r, c };
}
function mgRound(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// ===================== MATCH 3 =====================
const M3COL = ['#e05050', '#3aa0e0', '#f0c040', '#50c060', '#c070e0', '#f08040'];
function m3Shape(ctx, i, x, y, s) {
  ctx.fillStyle = M3COL[i % M3COL.length];
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = Math.max(1, s * 0.07);
  ctx.beginPath();
  const r = s * 0.32;
  if (i === 0) ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (i === 1) ctx.rect(x - r, y - r, r * 2, r * 2);
  else if (i === 2) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (i === 3) { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.9, y + r); ctx.lineTo(x - r * 0.9, y + r); ctx.closePath(); }
  else if (i === 4) { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; ctx[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  else { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.7, y - r * 0.2); ctx.lineTo(x + r * 0.7, y + r * 0.2); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.7, y + r * 0.2); ctx.lineTo(x - r * 0.7, y - r * 0.2); ctx.closePath(); }
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
}
MG.register('match3', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('match3', seed);
    return { r: b.r, C: b.C, R: b.R, g: b.g, need: b.need, got: 0, sel: null, won: 0 };
  },
  snap(st) { return { g: st.g.map(row => row.slice()), got: st.got, sel: st.sel && st.sel.slice() }; },
  restore(st, s) { st.g = s.g.map(row => row.slice()); st.got = s.got; st.sel = s.sel; st.won = st.got >= st.need; },
  stat(st) { return T('mgMatchStat') + ' ' + st.got + '/' + st.need; },
  draw(ctx, st, L) {
    const f = mgFit(st.C, st.R, L);
    st.fit = f;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, p = f.ts * 0.06;
      mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, 4);
      const sel = st.sel && st.sel[0] === r && st.sel[1] === c;
      const flash = st.flash && st.flash[r] && st.flash[r][c];
      ctx.fillStyle = flash ? '#5a4830' : sel ? '#4a3e2c' : '#2a2218';
      ctx.fill();
      ctx.strokeStyle = sel ? '#e8b45a' : '#6a5438'; ctx.lineWidth = sel ? 2 : 1; ctx.stroke();
      if (st.g[r][c] >= 0) m3Shape(ctx, st.g[r][c], x + f.ts / 2, y + f.ts / 2, f.ts * (flash ? 0.8 : 1));
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= st.R || c >= st.C) return;
    if (!st.sel) { st.sel = [r, c]; return; }
    const [r0, c0] = st.sel;
    if (r0 === r && c0 === c) { st.sel = null; return; }
    if (Math.abs(r - r0) + Math.abs(c - c0) !== 1) { st.sel = [r, c]; return; }
    MG.pushHist();
    const t = st.g[r][c]; st.g[r][c] = st.g[r0][c0]; st.g[r0][c0] = t;
    let m = MGGen.m3Find(st.g, st.R, st.C);
    if (!m) { const t2 = st.g[r][c]; st.g[r][c] = st.g[r0][c0]; st.g[r0][c0] = t2; st.sel = [r, c]; MG.bump(0); return; }
    st.sel = null;
    while (m) {
      for (let y = 0; y < st.R; y++) for (let x2 = 0; x2 < st.C; x2++) if (m[y][x2]) {
        MG.spark(f.x + (x2 + 0.5) * f.ts, f.y + (y + 0.5) * f.ts, M3COL[st.g[y][x2] % M3COL.length]);
        st.g[y][x2] = -1;
      }
      st.got += 1;
      MGGen.m3Fall(st.g, st.R, st.C, st.r);
      m = MGGen.m3Find(st.g, st.R, st.C);
    }
    if (!MGGen.m3MovesList(st.g, st.R, st.C).length) st.g = MGGen.m3Fill(st.r, st.R, st.C);
    if (st.got >= st.need) st.won = 1;
    MG.bump(1);
  }
});

// ===================== ARROWS =====================
MG.register('arrows', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('arrows', seed);
    return { N: b.N, rock: b.rock, arrows: b.arrows.map(a => Object.assign({}, a)), won: 0, total: b.n };
  },
  snap(st) { return { arrows: st.arrows.map(a => Object.assign({}, a)) }; },
  restore(st, s) { st.arrows = s.arrows.map(a => Object.assign({}, a)); st.won = !st.arrows.length; },
  stat(st) { return T('mgArrowsStat') + ' ' + st.arrows.length + '/' + st.total; },
  draw(ctx, st, L) {
    const N = st.N, f = mgFit(N, N, L);
    st.fit = f;
    const occ = Array.from({ length: N }, () => Array(N).fill(0));
    for (const a of st.arrows) occ[a.y][a.x] = a.d;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, p = f.ts * 0.06;
      mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, 3);
      ctx.fillStyle = ((r + c) & 1) ? '#2c2418' : '#241c14';
      ctx.fill();
      ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 1; ctx.stroke();
      if (st.rock[r][c]) {
        ctx.fillStyle = '#5a5450';
        ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.28, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a2624'; ctx.stroke();
      }
    }
    for (const a of st.arrows) {
      const x = f.x + (a.x + 0.5) * f.ts, y = f.y + (a.y + 0.5) * f.ts;
      occ[a.y][a.x] = 0;
      const free = !!MGGen.arPath(occ, st.rock, N, a.y, a.x, a.d);
      occ[a.y][a.x] = a.d;
      ctx.save();
      ctx.translate(x, y);
      const ang = { u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 }[a.d];
      ctx.rotate(ang);
      const s = f.ts * 0.38;
      ctx.shadowColor = free ? 'rgba(255,210,120,0.35)' : 'transparent';
      ctx.shadowBlur = free ? 8 : 0;
      ctx.fillStyle = free ? '#c9a15a' : '#8a6a48';
      ctx.strokeStyle = free ? '#f2e0b0' : '#3a2a18';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, s * 0.7); ctx.lineTo(-s * 0.3, 0); ctx.lineTo(-s * 0.6, -s * 0.7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    const i = st.arrows.findIndex(a => a.y === r && a.x === c);
    if (i < 0) return;
    const N = st.N, a = st.arrows[i];
    const occ = Array.from({ length: N }, () => Array(N).fill(0));
    for (const b of st.arrows) occ[b.y][b.x] = b.d;
    occ[a.y][a.x] = 0;
    if (!MGGen.arPath(occ, st.rock, N, a.y, a.x, a.d)) { MG.bump(0); return; }
    MG.pushHist();
    const d = MGGen.ARD[a.d];
    MG.spark(f.x + (a.x + 0.5) * f.ts, f.y + (a.y + 0.5) * f.ts, '#e8c878');
    st.fx = st.fx || [];
    st.fx.push({ x: f.x + (a.x + 0.5) * f.ts, y: f.y + (a.y + 0.5) * f.ts, vx: d[1] * 280, vy: d[0] * 280, t: 0.35, life: 0.35, r: f.ts * 0.2, c: '#e8c878' });
    st.arrows.splice(i, 1);
    if (!st.arrows.length) st.won = 1;
    MG.bump(1);
  }
});



// ===================== BOLTS (nuts on bolts) =====================
const BTCOL = ['#c44a4a', '#3a8ad0', '#d4a020', '#3aaa5a', '#8a5ad0'];
function drawNut(ctx, x, y, r, col, ang) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang || 0);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3;
    ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, shadeHex(col, 0.35));
  g.addColorStop(0.5, col);
  g.addColorStop(1, shadeHex(col, -0.35));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2418';
  ctx.fill();
  ctx.strokeStyle = shadeHex(col, 0.2);
  ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = '#c8b090';
  ctx.fill();
  ctx.restore();
}
function shadeHex(c, a) {
  const n = parseInt(c.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, r + (a > 0 ? (255 - r) * a : r * a)));
  g = Math.max(0, Math.min(255, g + (a > 0 ? (255 - g) * a : g * a)));
  b = Math.max(0, Math.min(255, b + (a > 0 ? (255 - b) * a : b * a)));
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
MG.register('bolts', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('bolts', seed);
    return { tubes: b.tubes.map(t => t.slice()), H: b.H, colors: b.colors, sel: -1, won: 0, moves: 0 };
  },
  snap(st) { return { tubes: st.tubes.map(t => t.slice()), sel: st.sel, moves: st.moves }; },
  restore(st, s) { st.tubes = s.tubes.map(t => t.slice()); st.sel = s.sel; st.moves = s.moves; st.won = MGGen.btSolved(st.tubes, st.H); },
  stat(st) {
    const done = st.tubes.filter(t => t.length === st.H && t.every(x => x === t[0])).length;
    return T('mgBoltsStat') + ' ' + done + '/' + st.colors;
  },
  draw(ctx, st, L) {
    const n = st.tubes.length, gap = 10;
    const short = L.w > L.h * 1.3;
    const padX = Math.max(16, L.w * 0.06);
    const tw = (L.w - padX * 2 - gap * (n - 1)) / n;
    const bw = Math.min(tw * 0.72, L.h * 0.3);
    const nutGap = 2.15;
    let nutR = Math.min(bw * 0.45, 20);
    const cap = 36;
    let rodH = st.H * (nutR * nutGap) + cap;
    const maxH = L.h - (short ? 16 : 24);
    if (rodH > maxH) {
      nutR = Math.max(6, (maxH - cap) / (st.H * nutGap));
      rodH = st.H * (nutR * nutGap) + cap;
    }
    const top = (L.h - rodH) / 2;
    const bot = top + rodH;
    st.fit = { n, tw, th: rodH, padX, padY: top, gap, bw, nutR, top, bot };
    for (let i = 0; i < n; i++) {
      const cx = padX + i * (tw + gap) + tw / 2;
      const shaftTop = top + 6, shaftBot = bot - 14;
      ctx.fillStyle = '#8a8074';
      ctx.fillRect(cx - bw * 0.16, shaftTop, bw * 0.32, shaftBot - shaftTop);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(cx - bw * 0.16, shaftTop, bw * 0.08, shaftBot - shaftTop);
      const threads = st.H + 1;
      for (let k = 0; k < threads; k++) {
        ctx.strokeStyle = 'rgba(40,30,20,0.35)';
        ctx.lineWidth = 1;
        const yy = shaftTop + 6 + k * ((shaftBot - shaftTop - 12) / Math.max(1, threads));
        ctx.beginPath(); ctx.moveTo(cx - bw * 0.16, yy); ctx.lineTo(cx + bw * 0.16, yy + 3); ctx.stroke();
      }
      ctx.fillStyle = st.sel === i ? '#d4b060' : '#6a6054';
      mgRound(ctx, cx - bw * 0.55, bot - 14, bw * 1.1, 16, 3);
      ctx.fill();
      ctx.strokeStyle = '#2a2418'; ctx.stroke();
      const tube = st.tubes[i];
      for (let k = 0; k < st.H; k++) {
        const ny = bot - 28 - k * (nutR * nutGap);
        if (k < tube.length) drawNut(ctx, cx, ny, nutR, BTCOL[tube[k] % BTCOL.length], k * 0.12);
        else {
          ctx.beginPath(); ctx.arc(cx, ny, nutR * 0.7, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(200,180,140,0.2)'; ctx.lineWidth = 1; ctx.stroke();
        }
      }
      if (st.sel === i) {
        ctx.strokeStyle = '#e8b45a';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - bw * 0.65, top, bw * 1.3, bot - top + 6);
      }
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    let hit = -1;
    for (let i = 0; i < st.tubes.length; i++) {
      const cx = f.padX + i * (f.tw + f.gap) + f.tw / 2;
      if (Math.abs(x - cx) <= f.tw * 0.5 && y >= f.padY && y <= f.padY + f.th) hit = i;
    }
    if (hit < 0) { st.sel = -1; return; }
    if (st.sel < 0) { st.sel = hit; return; }
    if (st.sel === hit) { st.sel = -1; return; }
    if (!MGGen.btLegal(st.tubes[st.sel], st.tubes[hit], st.H)) { MG.bump(0); return; }
    MG.pushHist();
    MGGen.btPour(st.tubes[st.sel], st.tubes[hit], st.H);
    st.moves++;
    st.sel = -1;
    MG.bump(1);
    if (MGGen.btSolved(st.tubes, st.H)) st.won = 1;
  }
});

// ===================== PAINT =====================
const PAINTCOL = [null, '#c45a4a', '#e8c040', '#4a8a4a', '#8a5a32', '#3a6aaa', '#f2efe6'];
MG.register('paint', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('paint', seed);
    return { grid: b.grid, fill: b.fill.map(r => r.slice()), R: b.R, C: b.C, palN: b.palN, brush: 1, won: 0, need: b.need };
  },
  snap(st) { return { fill: st.fill.map(r => r.slice()), brush: st.brush }; },
  restore(st, s) {
    st.fill = s.fill.map(r => r.slice()); st.brush = s.brush;
    let n = 0; for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] === st.grid[r][c]) n++;
    st.won = n >= st.need;
  },
  stat(st) {
    let n = 0;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] === st.grid[r][c]) n++;
    return T('mgPaintStat') + ' ' + n + '/' + st.need;
  },
  draw(ctx, st, L) {
    const palH = Math.max(36, Math.min(56, L.h * 0.12));
    const f = mgFit(st.C, st.R, { w: L.w, h: L.h - palH, dpr: L.dpr }, Math.max(10, L.w * 0.05));
    f.y += 4;
    st.fit = f; st.palH = palH;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      const need = st.grid[r][c], got = st.fill[r][c];
      ctx.fillStyle = got ? PAINTCOL[got] : '#d8d0c4';
      ctx.fillRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
      ctx.strokeStyle = 'rgba(40,30,20,0.25)';
      ctx.strokeRect(x + 0.5, y + 0.5, f.ts - 1, f.ts - 1);
      if (need && got !== need) {
        ctx.fillStyle = got ? 'rgba(40,20,10,0.7)' : '#4a3a28';
        ctx.font = 'bold ' + Math.floor(f.ts * 0.45) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(need), x + f.ts / 2, y + f.ts / 2 + 1);
      }
    }
    const pw = Math.min(L.w * 0.8, palH * 6.5);
    const ps = pw / st.palN;
    const px = (L.w - pw) / 2, py = L.h - palH + 6;
    st.pal = { x: px, y: py, s: ps, h: palH - 10 };
    for (let i = 1; i <= st.palN; i++) {
      const x = px + (i - 1) * ps;
      mgRound(ctx, x + 4, py, ps - 8, palH - 12, 6);
      ctx.fillStyle = PAINTCOL[i];
      ctx.fill();
      ctx.strokeStyle = st.brush === i ? '#e8b45a' : '#2a2418';
      ctx.lineWidth = st.brush === i ? 3 : 1;
      ctx.stroke();
      ctx.fillStyle = i === 6 ? '#333' : '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i), x + ps / 2, py + (palH - 12) / 2);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const pal = st.pal, f = st.fit;
    if (pal && y >= pal.y && x >= pal.x && x < pal.x + pal.s * st.palN) {
      const i = 1 + Math.floor((x - pal.x) / pal.s);
      if (i >= 1 && i <= st.palN) { st.brush = i; ev && ev('click'); }
      return;
    }
    if (!f) return;
    const { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= st.R || c >= st.C) return;
    if (!st.grid[r][c]) { MG.bump(0); return; }
    if (st.fill[r][c] === st.brush) return;
    if (st.grid[r][c] !== st.brush) { MG.bump(0); return; }
    MG.pushHist();
    st.fill[r][c] = st.brush;
    MG.spark(f.x + (c + 0.5) * f.ts, f.y + (r + 0.5) * f.ts, PAINTCOL[st.brush]);
    MG.bump(1);
    let n = 0;
    for (let y2 = 0; y2 < st.R; y2++) for (let x2 = 0; x2 < st.C; x2++) if (st.grid[y2][x2] && st.fill[y2][x2] === st.grid[y2][x2]) n++;
    if (n >= st.need) st.won = 1;
  }
});

// ===================== PUZZLE =====================
function pzArt(ctx, v, n, x, y, s) {
  const tr = (v / n) | 0, tc = v % n;
  const g = ctx.createLinearGradient(x, y, x + s, y + s);
  g.addColorStop(0, '#6a8a4a');
  g.addColorStop(0.45, '#c9b060');
  g.addColorStop(1, '#4a6a8a');
  ctx.fillStyle = g;
  ctx.fillRect(x, y, s, s);
  // simple landscape tiles so the picture is readable when assembled
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, s, s); ctx.clip();
  const ox = x - tc * s, oy = y - tr * s, W = n * s, H = n * s;
  ctx.fillStyle = '#7eb4d4';
  ctx.fillRect(ox, oy, W, H * 0.45);
  ctx.fillStyle = '#e8c040';
  ctx.beginPath(); ctx.arc(ox + W * 0.75, oy + H * 0.22, W * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a9a4a';
  ctx.fillRect(ox, oy + H * 0.45, W, H * 0.55);
  ctx.fillStyle = '#8a4a2a';
  ctx.fillRect(ox + W * 0.3, oy + H * 0.4, W * 0.4, H * 0.4);
  ctx.fillStyle = '#a03020';
  ctx.beginPath(); ctx.moveTo(ox + W * 0.25, oy + H * 0.42); ctx.lineTo(ox + W * 0.5, oy + H * 0.22); ctx.lineTo(ox + W * 0.75, oy + H * 0.42); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,14,8,0.45)';
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
  ctx.fillStyle = 'rgba(20,14,8,0.55)';
  ctx.font = Math.floor(s * 0.22) + 'px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(String(v + 1), x + 4, y + 3);
}
MG.register('puzzle', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('puzzle', seed);
    return { n: b.n, tiles: b.tiles.slice(), won: 0 };
  },
  snap(st) { return { tiles: st.tiles.slice() }; },
  restore(st, s) { st.tiles = s.tiles.slice(); st.won = MGGen.pzSolved(st.tiles, st.n); },
  stat(st) {
    let ok = 0;
    for (let i = 0; i < st.tiles.length; i++) if (st.tiles[i] === i || (i === st.n * st.n - 1 && st.tiles[i] < 0)) ok++;
    if (st.tiles[st.n * st.n - 1] === -1) { /* empty is correct only if in last cell, already counted via second clause? */ }
    let good = 0;
    for (let i = 0; i < st.n * st.n - 1; i++) if (st.tiles[i] === i) good++;
    if (st.tiles[st.n * st.n - 1] === -1) good++;
    return T('mgPuzzleStat') + ' ' + good + '/' + (st.n * st.n);
  },
  draw(ctx, st, L) {
    const n = st.n, f = mgFit(n, n, L);
    st.fit = f;
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0, c = i % n;
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      if (st.tiles[i] < 0) {
        ctx.fillStyle = '#1a140e';
        ctx.fillRect(x + 2, y + 2, f.ts - 4, f.ts - 4);
        ctx.strokeStyle = '#5a4630';
        ctx.strokeRect(x + 2, y + 2, f.ts - 4, f.ts - 4);
      } else pzArt(ctx, st.tiles[i], n, x + 2, y + 2, f.ts - 4);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    const n = st.n, i = r * n + c;
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    const empty = st.tiles.indexOf(-1);
    const nb = MGGen.pzNeighbors(empty, n);
    if (nb.indexOf(i) < 0) { MG.bump(0); return; }
    MG.pushHist();
    st.tiles[empty] = st.tiles[i];
    st.tiles[i] = -1;
    MG.bump(1);
    if (MGGen.pzSolved(st.tiles, n)) st.won = 1;
  }
});

// ===================== SNOW =====================
MG.register('snow', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('snow', seed);
    return { N: b.N, rock: b.rock, snow: b.snow.map(r => r.slice()), tot: b.tot, won: 0 };
  },
  snap(st) { return { snow: st.snow.map(r => r.slice()) }; },
  restore(st, s) { st.snow = s.snow.map(r => r.slice()); st.won = MGGen.snCount(st.snow) === 0; },
  stat(st) { return T('mgSnowStat') + ' ' + MGGen.snCount(st.snow) + '/' + st.tot; },
  draw(ctx, st, L) {
    const N = st.N, f = mgFit(N, N, L);
    st.fit = f;
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, p = 1;
      ctx.fillStyle = '#4a6a4a';
      ctx.fillRect(x, y, f.ts, f.ts);
      if (st.rock[r][c]) {
        ctx.fillStyle = '#5a5450';
        ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2a2624'; ctx.stroke();
      } else if (st.snow[r][c] > 0) {
        const k = st.snow[r][c];
        ctx.fillStyle = k > 1 ? '#f4f7fb' : '#d4dce6';
        mgRound(ctx, x + 2, y + 2, f.ts - 4, f.ts - 4, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath(); ctx.arc(x + f.ts * 0.35, y + f.ts * 0.35, f.ts * 0.12, 0, Math.PI * 2); ctx.fill();
        if (k > 1) {
          ctx.strokeStyle = 'rgba(80,100,130,0.35)';
          ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(20,30,20,0.2)';
      ctx.strokeRect(x + 0.5, y + 0.5, f.ts - 1, f.ts - 1);
    }
    if (st.swipe && st.swipe.run) {
      ctx.strokeStyle = 'rgba(232,180,90,0.8)';
      ctx.lineWidth = 3;
      for (const [y, x] of st.swipe.run) {
        ctx.strokeRect(f.x + x * f.ts + 2, f.y + y * f.ts + 2, f.ts - 4, f.ts - 4);
      }
    }
  },
  pointer(st, type, x, y, ptr) {
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    if (type === 'down') { st.swipe = { r0: r, c0: c, run: null }; return; }
    if (!st.swipe) return;
    if (type === 'move') {
      const dr = Math.sign(r - st.swipe.r0), dc = Math.sign(c - st.swipe.c0);
      if (!dr && !dc) return;
      if (dr && dc) return; // need axis-aligned
      if (st.swipe.r0 < 0 || st.swipe.c0 < 0 || st.swipe.r0 >= st.N || st.swipe.c0 >= st.N) return;
      const run = MGGen.snRun(st.snow, st.rock, st.N, st.swipe.r0, st.swipe.c0, dr, dc);
      st.swipe.run = run.length >= 2 ? run : null;
      return;
    }
    if (type === 'up') {
      const run = st.swipe && st.swipe.run;
      st.swipe = null;
      if (!run || run.length < 2) return;
      MG.pushHist();
      for (const [yy, xx] of run) {
        st.snow[yy][xx] = Math.max(0, st.snow[yy][xx] - 1);
        MG.spark(f.x + (xx + 0.5) * f.ts, f.y + (yy + 0.5) * f.ts, '#f0f4f8');
      }
      MG.bump(1);
      if (MGGen.snCount(st.snow) === 0) st.won = 1;
    }
  }
});
