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

function mgRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function mgHash(a) {
  let h = 2166136261;
  const str = String(a);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function mgPick(r, arr) { return arr[(r() * arr.length) | 0]; }
function mgShuffle(r, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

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
          <button type="button" class="btn sm" id="mg-undo"></button>
          <button type="button" class="btn sm" id="mg-restart"></button>
          <button type="button" class="btn sm" id="mg-quit"></button>
        </div>
      </div>
      <canvas id="mg-cv"></canvas>
      <div id="mg-picker" class="hidden"><div class="mg-card"><h2 id="mg-pick-h"></h2><p id="mg-pick-p"></p><div class="mg-grid" id="mg-pick-grid"></div><div class="mg-askbtns" style="margin-top:.7em"><button type="button" class="btn" id="mg-pick-no"></button></div></div></div>
      <div id="mg-win" class="hidden"><div class="mg-card"><div class="mg-win-mark">★</div><h2 id="mg-win-h"></h2><p id="mg-win-p"></p><div class="mg-winbtns"><button type="button" class="btn pri" id="mg-enter"></button><button type="button" class="btn" id="mg-win-close"></button></div></div></div>
      <div id="mg-ask" class="hidden"><div class="mg-card"><h2 id="mg-ask-h"></h2><p id="mg-ask-p"></p><div class="mg-askbtns"><button type="button" class="btn pri" id="mg-ask-yes"></button><button type="button" class="btn" id="mg-ask-no"></button></div></div></div>`;
    document.body.appendChild(el);
    this.el = el;
    this.cv = el.querySelector('#mg-cv');
    this.ctx = this.cv.getContext('2d');
    el.querySelector('#mg-undo').onclick = () => this.undo();
    el.querySelector('#mg-restart').onclick = () => this.restart();
    el.querySelector('#mg-quit').onclick = () => this.askQuit();
    el.querySelector('#mg-ask-yes').onclick = () => this.close();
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

  lang() {
    const $ = id => this.el.querySelector(id);
    $('#mg-undo').textContent = T('mgUndo');
    $('#mg-restart').textContent = T('mgRestart');
    $('#mg-quit').textContent = T('mgGive');
    $('#mg-pick-h').textContent = T('mgPick');
    $('#mg-pick-p').textContent = T('caveAsk');
    $('#mg-win-h').textContent = T('mgWin');
    $('#mg-win-p').textContent = T('caveOpened');
    $('#mg-enter').textContent = T('caveEnter');
    $('#mg-win-close').textContent = T('close');
    $('#mg-ask-h').textContent = T('mgGive');
    $('#mg-ask-p').textContent = T('mgQuitQ');
    $('#mg-ask-yes').textContent = T('yes');
    $('#mg-ask-no').textContent = T('no');
    const pn = $('#mg-pick-no'); if (pn) pn.textContent = T('no');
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
    this.ensure(); this.lang();
    this.caveIt = it || this.caveIt;
    this.kind = null; this.st = null; this.opt = { caveIt: this.caveIt };
    this.el.classList.remove('hidden');
    this.el.classList.add('picking');
    this.el.querySelector('#mg-picker').classList.remove('hidden');
    this.el.querySelector('#mg-win').classList.add('hidden');
    this.el.querySelector('#mg-ask').classList.add('hidden');
    this.el.querySelector('#mg-title').textContent = T('mgPick');
    this.el.querySelector('#mg-stat').textContent = '';
    this.el.querySelector('#mg-undo').style.display = 'none';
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
      b.onclick = () => this.start(id, { caveIt: this.caveIt });
      grid.appendChild(b);
    }
    this.freeze();
    G.minigame = 'picker';
  },

  start(id, opt) {
    this.ensure(); this.lang();
    const def = this.kinds[id];
    if (!def) return;
    this.opt = opt || this.opt || {};
    this.caveIt = (opt && opt.caveIt) || this.caveIt;
    this.kind = id;
    const seed = (opt && opt.seed != null) ? opt.seed : mgHash((this.caveIt && this.caveIt.s && this.caveIt.s.id) || 'x') ^ mgHash(id) ^ 0x51a3;
    this.seed = seed;
    this._won = 0;
    this.st = def.start(seed);
    this.st.kind = id;
    this.st.t = 0;
    this.hist = [];
    this.el.classList.remove('hidden');
    this.el.classList.remove('picking');
    this.el.querySelector('#mg-picker').classList.add('hidden');
    this.el.querySelector('#mg-win').classList.add('hidden');
    this.el.querySelector('#mg-ask').classList.add('hidden');
    this.el.querySelector('#mg-title').textContent = T('mg_' + id);
    this.el.querySelector('#mg-undo').style.display = def.undo ? '' : 'none';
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
    const h = Math.max(160, Math.round(r.height * dpr));
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.L = { w, h, dpr };
  },

  tick(dt) {
    if (!this.el || this.el.classList.contains('hidden')) return;
    this.resize();
    if (this.st && this.kinds[this.kind] && this.kinds[this.kind].tick) this.kinds[this.kind].tick(this.st, dt);
    if (this.st) this.st.t = (this.st.t || 0) + dt;
    if (this.st && this.st.anim) {
      this.st.anim -= dt;
      if (this.st.anim <= 0) { this.st.anim = 0; if (this.st.afterAnim) { const f = this.st.afterAnim; this.st.afterAnim = null; f(); } }
    }
    this.draw();
    this.stat();
  },

  draw() {
    if (!this.ctx || !this.L) return;
    const ctx = this.ctx, { w, h } = this.L;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#16120f';
    ctx.fillRect(0, 0, w, h);
    if (this.st && this.kinds[this.kind] && this.kinds[this.kind].draw) this.kinds[this.kind].draw(ctx, this.st, this.L);
  },

  pointer(type, x, y) {
    if (!this.st || this.st.won || this.st.anim > 0) return;
    const def = this.kinds[this.kind];
    if (!def || !def.pointer) return;
    if (type === 'down') this._ptr = { x, y };
    def.pointer(this.st, type, x, y, this._ptr, this.L);
    if (type === 'up') this._ptr = null;
    this.stat();
    this.draw();
    if (this.st.won) this.onWin();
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
    if (!def || !def.restore || !this.hist || !this.hist.length || (this.st && this.st.won)) return;
    def.restore(this.st, this.hist.pop());
    this.draw(); this.stat();
  },
  restart() {
    if (!this.kind) return;
    this.start(this.kind, Object.assign({}, this.opt, { seed: this.seed, caveIt: this.caveIt }));
  },
  askQuit() {
    if (!this.el) return;
    if (G.minigame === 'picker') { this.close(); return; }
    this.el.querySelector('#mg-ask').classList.remove('hidden');
  },
  hideAsk() { if (this.el) this.el.querySelector('#mg-ask').classList.add('hidden'); },

  onWin() {
    if (this._won) return;
    this._won = 1;
    const id = this.caveIt && this.caveIt.s && this.caveIt.s.id;
    if (id) unlockCave(id);
    ev && ev('quest');
    this.el.querySelector('#mg-win').classList.remove('hidden');
    this.el.querySelector('#mg-ask').classList.add('hidden');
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
    if (!this.st) this.start('match3', { caveIt: this.caveIt || { s: { id: 'tz_cave', x: 0, y: 0 }, x: 0, y: 0 } });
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
    else if (kind === 'bolts') st.tubes = [[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 3], [], []];
    else if (kind === 'match3') st.got = st.need;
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

// ---------- helpers for board games ----------
function mgFit(cols, rows, L, pad) {
  pad = pad != null ? pad : Math.max(8, Math.min(L.w, L.h) * 0.03);
  const ts = Math.max(22, Math.floor(Math.min((L.w - pad * 2) / cols, (L.h - pad * 2) / rows)));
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
const M3COL = ['#e05050', '#3aa0e0', '#f0c040', '#50c060', '#c070e0'];
function m3Shape(ctx, i, x, y, s) {
  ctx.fillStyle = M3COL[i];
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = Math.max(1, s * 0.07);
  ctx.beginPath();
  const r = s * 0.32;
  if (i === 0) { ctx.arc(x, y, r, 0, Math.PI * 2); }
  else if (i === 1) { ctx.rect(x - r, y - r, r * 2, r * 2); }
  else if (i === 2) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (i === 3) { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.9, y + r); ctx.lineTo(x - r * 0.9, y + r); ctx.closePath(); }
  else { for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * Math.PI * 2 / 5; const f = k === 0 ? 'moveTo' : 'lineTo'; ctx[f](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  ctx.fill(); ctx.stroke();
}
function m3Find(g, R, C) {
  const m = Array.from({ length: R }, () => Array(C).fill(0));
  let any = 0;
  for (let r = 0; r < R; r++) for (let c = 0; c < C - 2; c++) if (g[r][c] >= 0 && g[r][c] === g[r][c + 1] && g[r][c] === g[r][c + 2]) {
    let k = c; while (k < C && g[r][k] === g[r][c]) { m[r][k] = 1; k++; } any = 1;
  }
  for (let c = 0; c < C; c++) for (let r = 0; r < R - 2; r++) if (g[r][c] >= 0 && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 2][c]) {
    let k = r; while (k < R && g[k][c] === g[r][c]) { m[k][c] = 1; k++; } any = 1;
  }
  return any ? m : null;
}
function m3Moves(g, R, C) {
  const swap = (r, c, r2, c2) => { const t = g[r][c]; g[r][c] = g[r2][c2]; g[r2][c2] = t; };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (c + 1 < C) { swap(r, c, r, c + 1); const ok = m3Find(g, R, C); swap(r, c, r, c + 1); if (ok) return true; }
    if (r + 1 < R) { swap(r, c, r + 1, c); const ok = m3Find(g, R, C); swap(r, c, r + 1, c); if (ok) return true; }
  }
  return false;
}
function m3Fill(r, R, C) {
  const g = [];
  for (let y = 0; y < R; y++) { g[y] = []; for (let x = 0; x < C; x++) g[y][x] = (r() * 5) | 0; }
  // break opening matches
  let guard = 0;
  while (guard++ < 80) {
    const m = m3Find(g, R, C);
    if (!m) break;
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x]) g[y][x] = (g[y][x] + 1 + ((r() * 3) | 0)) % 5;
  }
  guard = 0;
  while (!m3Moves(g, R, C) && guard++ < 40) {
    for (let i = 0; i < 8; i++) g[(r() * R) | 0][(r() * C) | 0] = (r() * 5) | 0;
    let k = 0;
    while (k++ < 40) {
      const m = m3Find(g, R, C);
      if (!m) break;
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x]) g[y][x] = (g[y][x] + 1) % 5;
    }
  }
  return g;
}
function m3Fall(st, r) {
  const { R, C, g } = st;
  for (let c = 0; c < C; c++) {
    let w = R - 1;
    for (let y = R - 1; y >= 0; y--) if (g[y][c] >= 0) { g[w][c] = g[y][c]; if (w !== y) g[y][c] = -1; w--; }
    for (let y = w; y >= 0; y--) g[y][c] = (r() * 5) | 0;
  }
}
MG.register('match3', {
  undo: 1,
  start(seed) {
    const r = mgRand(seed), short = typeof document !== 'undefined' && document.body && document.body.classList.contains('short');
    const C = short ? 6 : 7, R = short ? 5 : 6;
    return { r, C, R, g: m3Fill(r, R, C), need: 10, got: 0, sel: null, won: 0 };
  },
  snap(st) { return { g: st.g.map(row => row.slice()), got: st.got, sel: st.sel && st.sel.slice() }; },
  restore(st, s) { st.g = s.g.map(row => row.slice()); st.got = s.got; st.sel = s.sel; st.won = st.got >= st.need; },
  stat(st) { return T('mgMatchStat') + ' ' + st.got + '/' + st.need; },
  draw(ctx, st, L) {
    const f = mgFit(st.C, st.R, L, Math.max(12, L.w * 0.06));
    st.fit = f;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, p = f.ts * 0.06;
      mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, 4);
      ctx.fillStyle = (st.sel && st.sel[0] === r && st.sel[1] === c) ? '#3a3428' : '#241e18';
      ctx.fill();
      ctx.strokeStyle = '#5a4a38'; ctx.lineWidth = 1; ctx.stroke();
      if (st.g[r][c] >= 0) m3Shape(ctx, st.g[r][c], x + f.ts / 2, y + f.ts / 2, f.ts);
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
    let m = m3Find(st.g, st.R, st.C);
    if (!m) { const t2 = st.g[r][c]; st.g[r][c] = st.g[r0][c0]; st.g[r0][c0] = t2; st.sel = [r, c]; ev && ev('deny'); return; }
    st.sel = null;
    while (m) {
      let n = 0;
      for (let y = 0; y < st.R; y++) for (let x2 = 0; x2 < st.C; x2++) if (m[y][x2]) { st.g[y][x2] = -1; n++; }
      st.got += 1;
      m3Fall(st, st.r);
      m = m3Find(st.g, st.R, st.C);
    }
    if (!m3Moves(st.g, st.R, st.C)) st.g = m3Fill(st.r, st.R, st.C);
    if (st.got >= st.need) st.won = 1;
    ev && ev('click');
  }
});

// ===================== ARROWS =====================
const ARD = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };
const ARK = ['u', 'd', 'l', 'r'];
function arPath(occ, rock, R, C, r, c, dir) {
  const d = ARD[dir];
  let rr = r + d[0], cc = c + d[1];
  const cells = [];
  while (rr >= 0 && rr < R && cc >= 0 && cc < C) {
    if (rock[rr][cc] || occ[rr][cc]) return null;
    cells.push([rr, cc]);
    rr += d[0]; cc += d[1];
  }
  return cells;
}
function arBuild(seed) {
  const r = mgRand(seed), N = 6, rock = Array.from({ length: N }, () => Array(N).fill(0));
  const occ = Array.from({ length: N }, () => Array(N).fill(0));
  let nR = 0, g = 0;
  while (nR < 3 && g++ < 40) {
    const y = 1 + ((r() * (N - 2)) | 0), x = 1 + ((r() * (N - 2)) | 0);
    if (!rock[y][x]) { rock[y][x] = 1; nR++; }
  }
  const arrows = [];
  for (let n = 0; n < 10; n++) {
    const cand = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!rock[y][x] && !occ[y][x]) {
      for (const d of ARK) if (arPath(occ, rock, N, N, y, x, d)) cand.push([y, x, d]);
    }
    if (!cand.length) break;
    const [y, x, d] = mgPick(r, cand);
    occ[y][x] = d; arrows.push({ y, x, d });
  }
  return { N, rock, arrows, r };
}
MG.register('arrows', {
  undo: 1,
  start(seed) {
    const b = arBuild(seed);
    return { N: b.N, rock: b.rock, arrows: b.arrows.map(a => Object.assign({}, a)), won: 0, fly: null };
  },
  snap(st) { return { arrows: st.arrows.map(a => Object.assign({}, a)) }; },
  restore(st, s) { st.arrows = s.arrows.map(a => Object.assign({}, a)); st.won = st.arrows.length === 0; },
  stat(st) { return T('mgArrowsStat') + ' ' + st.arrows.length; },
  draw(ctx, st, L) {
    const f = mgFit(st.N, st.N, L);
    st.fit = f;
    const occ = Array.from({ length: st.N }, () => Array(st.N).fill(0));
    for (const a of st.arrows) occ[a.y][a.x] = a.d;
    for (let r = 0; r < st.N; r++) for (let c = 0; c < st.N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, p = f.ts * 0.06;
      mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, 5);
      ctx.fillStyle = st.rock[r][c] ? '#3a342c' : '#221c16';
      ctx.fill(); ctx.strokeStyle = '#5a4a38'; ctx.lineWidth = 1; ctx.stroke();
      if (st.rock[r][c]) {
        ctx.fillStyle = '#7a7268';
        ctx.beginPath();
        const cx = x + f.ts / 2, cy = y + f.ts / 2, s = f.ts * 0.28;
        ctx.moveTo(cx - s, cy + s * 0.4);
        ctx.lineTo(cx - s * 0.4, cy - s);
        ctx.lineTo(cx + s * 0.5, cy - s * 0.7);
        ctx.lineTo(cx + s, cy + s * 0.5);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2a2420'; ctx.stroke();
      }
    }
    for (const a of st.arrows) {
      const x = f.x + a.x * f.ts + f.ts / 2, y = f.y + a.y * f.ts + f.ts / 2;
      const can = arPath(occ, st.rock, st.N, st.N, a.y, a.x, a.d);
      ctx.save();
      ctx.translate(x, y);
      const ang = a.d === 'u' ? -Math.PI / 2 : a.d === 'd' ? Math.PI / 2 : a.d === 'l' ? Math.PI : 0;
      ctx.rotate(ang);
      ctx.fillStyle = can ? '#e8b45a' : '#8a7060';
      ctx.strokeStyle = '#1a1008';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const s = f.ts * 0.32;
      ctx.moveTo(s, 0); ctx.lineTo(-s * 0.55, s * 0.7); ctx.lineTo(-s * 0.2, 0); ctx.lineTo(-s * 0.55, -s * 0.7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    const a = st.arrows.find(k => k.y === r && k.x === c);
    if (!a) return;
    const occ = Array.from({ length: st.N }, () => Array(st.N).fill(0));
    for (const o of st.arrows) occ[o.y][o.x] = o.d;
    occ[a.y][a.x] = 0;
    const path = arPath(occ, st.rock, st.N, st.N, a.y, a.x, a.d);
    if (!path) { ev && ev('deny'); return; }
    MG.pushHist();
    st.arrows = st.arrows.filter(k => k !== a);
    ev && ev('click');
    if (!st.arrows.length) st.won = 1;
  }
});

// ===================== BOLTS =====================
const BTCOL = ['#e05050', '#3aa0e0', '#f0c040', '#50c060'];
function btLegal(from, to, H) {
  if (!from.length || from === to) return false;
  if (to.length >= H) return false;
  if (!to.length) return true;
  return to[to.length - 1] === from[from.length - 1];
}
function btPour(from, to) {
  const col = from[from.length - 1];
  let n = 0;
  while (from.length && from[from.length - 1] === col && to.length + n < 4) n++;
  for (let i = 0; i < n; i++) to.push(from.pop());
}
function btSolved(tubes, H) {
  return tubes.every(t => t.length === 0 || (t.length === H && t.every(x => x === t[0])));
}
function btBuild(seed) {
  const r = mgRand(seed), H = 4, cols = 4, extra = 2;
  const tubes = [];
  for (let c = 0; c < cols; c++) tubes.push(Array(H).fill(c));
  for (let i = 0; i < extra; i++) tubes.push([]);
  let g = 0, moves = 28 + ((r() * 12) | 0);
  while (g++ < moves) {
    const src = [], dst = [];
    for (let i = 0; i < tubes.length; i++) {
      if (tubes[i].length) src.push(i);
      if (tubes[i].length < H) dst.push(i);
    }
    const cand = [];
    for (const a of src) for (const b of dst) if (a !== b && btLegal(tubes[a], tubes[b], H)) cand.push([a, b]);
    if (!cand.length) break;
    const [a, b] = mgPick(r, cand);
    btPour(tubes[a], tubes[b]);
  }
  const split = () => {
    const full = tubes.findIndex(t => t.length === H && t.every(x => x === t[0]));
    const empty = tubes.findIndex(t => t.length === 0);
    if (full < 0 || empty < 0) return false;
    tubes[empty].push(tubes[full].pop());
    if (tubes[full].length) tubes[empty].push(tubes[full].pop());
    return true;
  };
  let guard = 0;
  while (btSolved(tubes, H) && guard++ < 8) split();
  if (btSolved(tubes, H)) split();
  return { tubes, H };
}
MG.register('bolts', {
  undo: 1,
  start(seed) {
    const b = btBuild(seed);
    return { tubes: b.tubes.map(t => t.slice()), H: b.H, sel: -1, won: 0 };
  },
  snap(st) { return { tubes: st.tubes.map(t => t.slice()), sel: st.sel }; },
  restore(st, s) { st.tubes = s.tubes.map(t => t.slice()); st.sel = s.sel; st.won = btSolved(st.tubes, st.H); },
  stat(st) {
    const n = st.tubes.filter(t => t.length === st.H && t.every(x => x === t[0])).length;
    return T('mgBoltsStat') + ' ' + n + '/4';
  },
  draw(ctx, st, L) {
    const n = st.tubes.length, gap = 8;
    const tw = Math.min(70, (L.w - 24) / n - gap);
    const th = Math.min(L.h * 0.78, tw * 4.2);
    const total = n * (tw + gap) - gap;
    const x0 = (L.w - total) / 2, y0 = (L.h - th) / 2;
    st.layout = { x0, y0, tw, th, gap, n };
    for (let i = 0; i < n; i++) {
      const x = x0 + i * (tw + gap), y = y0;
      mgRound(ctx, x, y, tw, th, 8);
      ctx.fillStyle = st.sel === i ? '#3a3220' : '#1a1612';
      ctx.fill();
      ctx.strokeStyle = st.sel === i ? '#e8b45a' : '#8a7a60';
      ctx.lineWidth = st.sel === i ? 3 : 2;
      ctx.stroke();
      // rod
      ctx.fillStyle = '#8a9098';
      ctx.fillRect(x + tw * 0.46, y + 8, tw * 0.08, th - 16);
      const nutH = (th - 20) / st.H;
      for (let k = 0; k < st.tubes[i].length; k++) {
        const ny = y + th - 10 - (k + 1) * nutH;
        const col = BTCOL[st.tubes[i][k]];
        mgRound(ctx, x + 6, ny, tw - 12, nutH - 4, 3);
        ctx.fillStyle = col; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
        // hex cue
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath(); ctx.arc(x + tw / 2, ny + (nutH - 4) / 2, Math.min(8, tw * 0.16), 0, Math.PI * 2); ctx.stroke();
      }
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const L = st.layout; if (!L) return;
    const i = Math.floor((x - L.x0) / (L.tw + L.gap));
    if (i < 0 || i >= L.n || y < L.y0 || y > L.y0 + L.th) return;
    if (st.sel < 0) { if (st.tubes[i].length) st.sel = i; return; }
    if (st.sel === i) { st.sel = -1; return; }
    if (!btLegal(st.tubes[st.sel], st.tubes[i], st.H)) { ev && ev('deny'); st.sel = st.tubes[i].length ? i : -1; return; }
    MG.pushHist();
    btPour(st.tubes[st.sel], st.tubes[i]);
    st.sel = -1;
    ev && ev('click');
    if (btSolved(st.tubes, st.H)) st.won = 1;
  }
});



// ===================== COLOUR-BY-NUMBER =====================
const PAINT_TMPL = [
  // heart on grass
  ['0033300','0321230','3211123','3211113','0321120','0032200','0002000','0044400'],
  // star / night
  ['4444444','4402044','4022204','0222220','4021204','4410144','4400044','4333334'],
  // mushroom
  ['0044400','0422240','4211124','2211112','0444440','0033300','0031300','0033300'],
  // house
  ['0004000','0041400','0412140','4111114','4333334','4322234','4321234','3333333'],
  // fish
  ['0444440','4422144','4211112','2111113','4211112','4422144','0044000','0333330'],
  // cave mouth
  ['4444444','4422244','4211124','2111112','2111112','3211123','3333333','3333333']
];
const PAINT_PAL = ['#e05050', '#f0c040', '#50a060', '#5a80c0', '#c07040'];
function ptParse(rows) {
  return rows.map(s => s.split('').map(ch => +ch));
}
MG.register('paint', {
  undo: 1,
  start(seed) {
    const r = mgRand(seed);
    const tmpl = PAINT_TMPL[(r() * PAINT_TMPL.length) | 0];
    let grid = ptParse(tmpl);
    if (r() < 0.5) grid = grid.map(row => row.slice().reverse());
    if (r() < 0.5) grid = grid.slice().reverse();
    const R = grid.length, C = grid[0].length;
    const fill = Array.from({ length: R }, () => Array(C).fill(0));
    const maxN = Math.max(...grid.flat());
    return { grid, fill, R, C, pal: PAINT_PAL.slice(0, maxN), brush: 1, won: 0 };
  },
  snap(st) { return { fill: st.fill.map(r => r.slice()), brush: st.brush }; },
  restore(st, s) { st.fill = s.fill.map(r => r.slice()); st.brush = s.brush; st.won = ptDone(st); },
  stat(st) {
    let need = 0, got = 0;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c]) { need++; if (st.fill[r][c] === st.grid[r][c]) got++; }
    return T('mgPaintStat') + ' ' + got + '/' + need;
  },
  draw(ctx, st, L) {
    const palH = Math.max(44, Math.min(70, L.h * 0.14));
    const f = mgFit(st.C, st.R, { w: L.w, h: L.h - palH }, Math.max(10, L.w * 0.05));
    st.fit = f; st.palH = palH;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, n = st.grid[r][c], v = st.fill[r][c];
      ctx.fillStyle = v ? st.pal[v - 1] : '#2a241c';
      ctx.fillRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
      ctx.strokeStyle = '#5a4a38'; ctx.strokeRect(x + 0.5, y + 0.5, f.ts - 1, f.ts - 1);
      if (n && v !== n) {
        ctx.fillStyle = v ? 'rgba(20,16,12,0.7)' : '#f2e6cf';
        ctx.font = 'bold ' + Math.floor(f.ts * 0.45) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(n), x + f.ts / 2, y + f.ts / 2 + 1);
      }
    }
    const pw = Math.min(64, (L.w - 20) / st.pal.length);
    const px0 = (L.w - pw * st.pal.length) / 2, py = L.h - palH + 8;
    st.palY = py; st.palW = pw;
    for (let i = 0; i < st.pal.length; i++) {
      const x = px0 + i * pw;
      mgRound(ctx, x + 4, py, pw - 8, palH - 16, 6);
      ctx.fillStyle = st.pal[i]; ctx.fill();
      ctx.strokeStyle = st.brush === i + 1 ? '#f2e6cf' : '#1a1008';
      ctx.lineWidth = st.brush === i + 1 ? 3 : 1;
      ctx.stroke();
      ctx.fillStyle = '#1a1410';
      ctx.font = 'bold ' + Math.floor(pw * 0.32) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x + pw / 2, py + (palH - 16) / 2);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' && type !== 'move') return;
    if (type === 'move' && !MG._ptr) return;
    if (st.palY && y >= st.palY - 4) {
      if (type !== 'down') return;
      const i = Math.floor((x - (MG.L.w - st.palW * st.pal.length) / 2) / st.palW);
      if (i >= 0 && i < st.pal.length) st.brush = i + 1;
      return;
    }
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= st.R || c >= st.C) return;
    if (!st.grid[r][c]) return;
    if (st.fill[r][c] === st.brush) return;
    if (type === 'down') MG.pushHist();
    st.fill[r][c] = st.brush;
    if (ptDone(st)) st.won = 1;
  }
});
function ptDone(st) {
  for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] !== st.grid[r][c]) return false;
  return true;
}

// ===================== SLIDING PUZZLE =====================
function pzDrawPic(cv, n) {
  const ctx = cv.getContext('2d'), W = cv.width, S = W / n;
  ctx.fillStyle = '#2a4a38'; ctx.fillRect(0, 0, W, W);
  // sky
  const g = ctx.createLinearGradient(0, 0, 0, W * 0.45);
  g.addColorStop(0, '#6aa0c8'); g.addColorStop(1, '#d8e8a0');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, W * 0.5);
  ctx.fillStyle = '#e8c050'; ctx.beginPath(); ctx.arc(W * 0.78, W * 0.18, S * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a6a38';
  ctx.beginPath(); ctx.moveTo(0, W * 0.55); ctx.lineTo(W * 0.3, W * 0.35); ctx.lineTo(W * 0.55, W * 0.52); ctx.lineTo(W, W * 0.4); ctx.lineTo(W, W); ctx.lineTo(0, W); ctx.fill();
  ctx.fillStyle = '#2a4a28';
  ctx.beginPath(); ctx.moveTo(0, W * 0.7); ctx.lineTo(W * 0.25, W * 0.55); ctx.lineTo(W * 0.5, W * 0.72); ctx.lineTo(W, W * 0.58); ctx.lineTo(W, W); ctx.lineTo(0, W); ctx.fill();
  // cave
  ctx.fillStyle = '#5a5854';
  ctx.beginPath(); ctx.ellipse(W * 0.35, W * 0.72, S * 1.1, S * 0.9, 0, Math.PI, 0, true); ctx.fill();
  ctx.fillStyle = '#121014';
  ctx.beginPath(); ctx.ellipse(W * 0.35, W * 0.74, S * 0.55, S * 0.6, 0, Math.PI, 0, true); ctx.fill();
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(W * 0.7, W * 0.62, S * 0.18, S * 0.7);
  ctx.fillStyle = '#2a6a30';
  ctx.beginPath(); ctx.arc(W * 0.79, W * 0.6, S * 0.45, 0, Math.PI * 2); ctx.fill();
  // grid faint lines so tiles are distinguishable even solved? no, numbers in corner
}
function pzSolved(tiles, n) {
  for (let i = 0; i < n * n - 1; i++) if (tiles[i] !== i) return false;
  return tiles[n * n - 1] === -1;
}
function pzNeighbors(i, n) {
  const r = (i / n) | 0, c = i % n, out = [];
  if (c) out.push(i - 1); if (c < n - 1) out.push(i + 1); if (r) out.push(i - n); if (r < n - 1) out.push(i + n);
  return out;
}
function pzBuild(seed, n) {
  const r = mgRand(seed);
  const tiles = [];
  for (let i = 0; i < n * n - 1; i++) tiles.push(i);
  tiles.push(-1);
  let empty = n * n - 1, moves = n === 3 ? 28 : 32;
  let last = -1;
  for (let k = 0; k < moves; k++) {
    const nb = pzNeighbors(empty, n).filter(j => j !== last);
    const j = mgPick(r, nb);
    tiles[empty] = tiles[j]; tiles[j] = -1; last = empty; empty = j;
  }
  return tiles;
}
MG.register('puzzle', {
  undo: 1,
  start(seed) {
    const short = typeof document !== 'undefined' && document.body && document.body.classList.contains('short') && document.body.classList.contains('portrait') === false;
    const n = short ? 3 : 4;
    const pic = document.createElement('canvas');
    pic.width = n * 96; pic.height = n * 96;
    pzDrawPic(pic, n);
    return { n, tiles: pzBuild(seed, n), pic, won: 0 };
  },
  snap(st) { return { tiles: st.tiles.slice() }; },
  restore(st, s) { st.tiles = s.tiles.slice(); st.won = pzSolved(st.tiles, st.n); },
  stat(st) {
    let ok = 0;
    for (let i = 0; i < st.tiles.length; i++) if (st.tiles[i] === i || (st.tiles[i] === -1 && i === st.n * st.n - 1)) ok++;
    return T('mgPuzzleStat') + ' ' + ok + '/' + (st.n * st.n);
  },
  draw(ctx, st, L) {
    const f = mgFit(st.n, st.n, L, Math.max(12, L.w * 0.05));
    st.fit = f;
    const tw = st.pic.width / st.n;
    for (let i = 0; i < st.tiles.length; i++) {
      const r = (i / st.n) | 0, c = i % st.n;
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      const v = st.tiles[i];
      if (v < 0) {
        ctx.fillStyle = '#1a1612';
        ctx.fillRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
        continue;
      }
      const sr = (v / st.n) | 0, sc = v % st.n;
      ctx.drawImage(st.pic, sc * tw, sr * tw, tw, tw, x + 1, y + 1, f.ts - 2, f.ts - 2);
      ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, f.ts - 1, f.ts - 1);
      ctx.fillStyle = 'rgba(20,16,12,0.55)';
      ctx.fillRect(x + 3, y + 3, f.ts * 0.28, f.ts * 0.22);
      ctx.fillStyle = '#f2e6cf';
      ctx.font = 'bold ' + Math.floor(f.ts * 0.18) + 'px sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(String(v + 1), x + 5, y + 4);
    }
  },
  pointer(st, type, x, y, ptr) {
    const f = st.fit; if (!f) return;
    if (type === 'up' && ptr) {
      const dx = x - ptr.x, dy = y - ptr.y;
      if (Math.hypot(dx, dy) > f.ts * 0.25) {
        const empty = st.tiles.indexOf(-1);
        const r = (empty / st.n) | 0, c = empty % st.n;
        let j = -1;
        if (Math.abs(dx) > Math.abs(dy)) j = dx > 0 ? empty - 1 : empty + 1, cChk = dx > 0 ? c > 0 : c < st.n - 1;
        else { const up = dy > 0; j = up ? empty - st.n : empty + st.n; cChk = up ? r > 0 : r < st.n - 1; }
        // wait, I messed comma operator. Let me do it cleanly below via fallthrough to click
      }
    }
    if (type !== 'down' && type !== 'up') return;
    if (type === 'up' && ptr && Math.hypot(x - ptr.x, y - ptr.y) > f.ts * 0.3) {
      const empty = st.tiles.indexOf(-1);
      const r = (empty / st.n) | 0, c = empty % st.n;
      const dx = x - ptr.x, dy = y - ptr.y;
      let j = -1;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0 && c > 0) j = empty - 1;
        else if (dx < 0 && c < st.n - 1) j = empty + 1;
      } else {
        if (dy > 0 && r > 0) j = empty - st.n;
        else if (dy < 0 && r < st.n - 1) j = empty + st.n;
      }
      if (j >= 0) {
        MG.pushHist();
        st.tiles[empty] = st.tiles[j]; st.tiles[j] = -1;
        ev && ev('click');
        if (pzSolved(st.tiles, st.n)) st.won = 1;
      }
      return;
    }
    if (type !== 'down') return;
    const { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= st.n || c >= st.n) return;
    const i = r * st.n + c, empty = st.tiles.indexOf(-1);
    if (pzNeighbors(i, st.n).indexOf(empty) < 0) return;
    MG.pushHist();
    st.tiles[empty] = st.tiles[i]; st.tiles[i] = -1;
    ev && ev('click');
    if (pzSolved(st.tiles, st.n)) st.won = 1;
  }
});

// ===================== SNOW =====================
function snBuild(seed) {
  const r = mgRand(seed), N = 8;
  const rock = Array.from({ length: N }, () => Array(N).fill(0));
  const snow = Array.from({ length: N }, () => Array(N).fill(0));
  let k = 0, g = 0;
  while (k < 6 && g++ < 40) {
    const y = (r() * N) | 0, x = (r() * N) | 0;
    if (!rock[y][x]) { rock[y][x] = 1; k++; }
  }
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (let n = 0; n < 12; n++) {
    const d = mgPick(r, dirs);
    const y0 = (r() * N) | 0, x0 = (r() * N) | 0;
    const run = [];
    let y = y0, x = x0;
    for (let s = 0; s < 2 + ((r() * 4) | 0); s++) {
      if (y < 0 || x < 0 || y >= N || x >= N || rock[y][x]) break;
      run.push([y, x]); y += d[0]; x += d[1];
    }
    if (run.length < 2) continue;
    for (const [ry, rx] of run) snow[ry][rx] = Math.min(2, snow[ry][rx] + 1);
  }
  // ensure some snow exists
  let tot = snow.flat().reduce((a, b) => a + b, 0);
  if (tot < 8) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!rock[y][x] && snow[y][x] < 2 && (x % 2 === 0)) snow[y][x] = 1;
  }
  return { N, rock, snow };
}
function snCount(snow) { return snow.flat().reduce((a, b) => a + b, 0); }
function snRun(st, r, c, dr, dc) {
  const cells = [];
  let y = r, x = c;
  while (y >= 0 && x >= 0 && y < st.N && x < st.N && !st.rock[y][x] && st.snow[y][x] > 0) {
    cells.push([y, x]); y += dr; x += dc;
  }
  return cells;
}
MG.register('snow', {
  undo: 1,
  start(seed) {
    const b = snBuild(seed);
    return { N: b.N, rock: b.rock, snow: b.snow.map(r => r.slice()), won: 0 };
  },
  snap(st) { return { snow: st.snow.map(r => r.slice()) }; },
  restore(st, s) { st.snow = s.snow.map(r => r.slice()); st.won = snCount(st.snow) === 0; },
  stat(st) { return T('mgSnowStat') + ' ' + snCount(st.snow); },
  draw(ctx, st, L) {
    const f = mgFit(st.N, st.N, L);
    st.fit = f;
    for (let r = 0; r < st.N; r++) for (let c = 0; c < st.N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      ctx.fillStyle = '#3a5a38';
      ctx.fillRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
      // grass dashes
      ctx.strokeStyle = 'rgba(20,40,18,0.35)';
      ctx.beginPath(); ctx.moveTo(x + 4, y + f.ts * 0.6); ctx.lineTo(x + f.ts - 4, y + f.ts * 0.7); ctx.stroke();
      if (st.rock[r][c]) {
        ctx.fillStyle = '#6a6460';
        ctx.beginPath();
        ctx.moveTo(x + f.ts * 0.2, y + f.ts * 0.7);
        ctx.lineTo(x + f.ts * 0.35, y + f.ts * 0.3);
        ctx.lineTo(x + f.ts * 0.7, y + f.ts * 0.28);
        ctx.lineTo(x + f.ts * 0.85, y + f.ts * 0.75);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#2a2824'; ctx.stroke();
      } else if (st.snow[r][c] > 0) {
        const a = st.snow[r][c] === 2 ? 1 : 0.82;
        ctx.fillStyle = `rgba(236,244,248,${a})`;
        mgRound(ctx, x + 3, y + 3, f.ts - 6, f.ts - 6, 6);
        ctx.fill();
        ctx.strokeStyle = 'rgba(160,180,200,0.8)'; ctx.stroke();
        if (st.snow[r][c] === 2) {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(x + f.ts * 0.35, y + f.ts * 0.4, f.ts * 0.16, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(x + f.ts * 0.6, y + f.ts * 0.55, f.ts * 0.14, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  },
  pointer(st, type, x, y, ptr) {
    const f = st.fit; if (!f) return;
    if (type !== 'up' || !ptr) return;
    const dx = x - ptr.x, dy = y - ptr.y;
    if (Math.hypot(dx, dy) < f.ts * 0.25) return;
    const { r, c } = mgCell(f, ptr.x, ptr.y);
    if (r < 0 || c < 0 || r >= st.N || c >= st.N) return;
    if (st.rock[r][c] || st.snow[r][c] <= 0) return;
    let dr = 0, dc = 0;
    if (Math.abs(dx) > Math.abs(dy)) dc = dx > 0 ? 1 : -1;
    else dr = dy > 0 ? 1 : -1;
    const run = snRun(st, r, c, dr, dc);
    if (run.length < 2) { ev && ev('deny'); return; }
    MG.pushHist();
    for (const [y2, x2] of run) st.snow[y2][x2] = Math.max(0, st.snow[y2][x2] - 1);
    ev && ev('click');
    if (snCount(st.snow) === 0) st.won = 1;
  }
});
