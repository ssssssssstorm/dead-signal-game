'use strict';
// ===== v1.18: minigame help — first-run tutorials, real move hints, dead-end detection, redrawn Snow and Puzzle =====
const MGP = {
  tutSeen(k) { try { return localStorage.getItem('pgw_tut_' + k) === '1'; } catch (e) { return false; } },
  tutMark(k) { try { localStorage.setItem('pgw_tut_' + k, '1'); } catch (e) {} },
  // has = kinds with a real "show me the move" hint; tut = kinds with a first-run tutorial (MGP.TUT is filled by mg_look2.js)
  has(k) { return k === 'snow' || k === 'puzzle' || k === 'match3' || k === 'arrows' || k === 'paint'; },
  TUT: { snow: ['tutSnowH', 'tutSnowP'], puzzle: ['tutPuzzH', 'tutPuzzP'] },
  DEMO: {}, HINT: {},
  tut(k) { return !!this.TUT[k]; },
  ensure() {
    const el = MG.el; if (!el || el.querySelector('#mg-tut')) return;
    const add = (html) => { const d = document.createElement('div'); d.innerHTML = html; const n = d.firstElementChild; el.appendChild(n); return n; };
    add(`<div id="mg-tut" class="hidden"><div class="mg-card"><h2 id="mg-tut-h"></h2><canvas id="mg-tut-cv" width="360" height="150"></canvas><p id="mg-tut-p"></p><div class="mg-askbtns"><button type="button" class="btn pri" id="mg-tut-ok"></button></div></div></div>`);
    add(`<div id="mg-banner" class="hidden"><div class="mg-card"><div class="mg-win-mark">!</div><h2 id="mg-ban-h"></h2><p id="mg-ban-p"></p><div class="mg-askbtns"><button type="button" class="btn pri" id="mg-ban-undo"></button><button type="button" class="btn" id="mg-ban-re"></button></div></div></div>`);
    add(`<div id="mg-note" class="hidden"></div>`);
    const acts = el.querySelector('.mg-acts');
    const q = document.createElement('button'); q.type = 'button'; q.className = 'btn sm mg-qbtn'; q.id = 'mg-qbtn'; q.textContent = '?';
    acts.insertBefore(q, acts.firstChild);
    q.onclick = () => this.showTut(MG.kind, true);
    el.querySelector('#mg-tut-ok').onclick = () => { this.tutMark(MG.kind); el.querySelector('#mg-tut').classList.add('hidden'); ev && ev('click'); };
    el.querySelector('#mg-ban-undo').onclick = () => { this.hideBanner(); MG.undo(); this.check(); };
    el.querySelector('#mg-ban-re').onclick = () => { this.hideBanner(); MG.restart(); };
  },
  lang() {
    const el = MG.el; if (!el) return; const $ = (s) => el.querySelector(s);
    $('#mg-tut-ok').textContent = T('mgGotIt'); $('#mg-ban-h').textContent = T('mgNoMoves'); $('#mg-ban-p').textContent = T('mgNoMovesP');
    $('#mg-ban-undo').textContent = T('mgUndoBtn'); $('#mg-ban-re').textContent = T('mgRestartBtn');
    const hb = $('#mg-hintbtn'); if (hb) hb.textContent = this.has(MG.kind) ? T('mgShowMe') : T('mgHint');
    const q = $('#mg-qbtn'); if (q) q.style.display = this.tut(MG.kind) ? '' : 'none';
  },
  showTut(k, force) {
    if (!this.tut(k) || (!force && this.tutSeen(k))) return;
    const el = MG.el; el.querySelector('#mg-tut-h').textContent = T(this.TUT[k][0]);
    el.querySelector('#mg-tut-p').textContent = T(this.TUT[k][1]);
    el.querySelector('#mg-tut').classList.remove('hidden'); this.tutT = 0;
  },
  showBanner() { MG.el.querySelector('#mg-banner').classList.remove('hidden'); ev && ev('deny'); },
  hideBanner() { MG.el && MG.el.querySelector('#mg-banner').classList.add('hidden'); },
  note(txt) { const n = MG.el && MG.el.querySelector('#mg-note'); if (!n) return; if (!txt) { n.classList.add('hidden'); return; } n.textContent = txt; n.classList.remove('hidden'); },
  // after every move: dead end → banner; still moves but no way to finish → a soft warning
  check() {
    const st = MG.st; if (!st || st.won) { this.note(null); return; }
    if (MG.kind === 'snow') {
      const left = MGGen.snCount(st.snow);
      if (left > 0 && !MGGen.snAllMoves(st.snow, st.rock, st.N).length) { this.note(null); this.showBanner(); return; }
      const sol = left > 0 ? snFind(st.snow, st.rock, st.N) : 1;
      this.note(!sol ? T('mgNoHint') : null);
    }
  },
  hint() {
    const st = MG.st; if (!st || st.won) return;
    if (this.HINT[MG.kind]) { this.HINT[MG.kind](st); return; }
    if (MG.kind === 'snow') {
      const mv = snFind(st.snow, st.rock, st.N);
      if (!mv || !mv.run) { this.note(T('mgNoHint')); ev && ev('deny'); return; }
      st.hint = { run: mv.run, t: 2.6 }; ev && ev('blip');
    } else if (MG.kind === 'puzzle') {
      const j = pzHintMove(st.tiles, st.n);
      if (j < 0) return; st.hint = { i: j, t: 2.6 }; ev && ev('blip');
    }
  },
  drawTut(dt) {
    const el = MG.el; if (!el) return; const box = el.querySelector('#mg-tut'); if (!box || box.classList.contains('hidden')) return;
    this.tutT = (this.tutT || 0) + dt; const cv = el.querySelector('#mg-tut-cv'); const ctx = cv.getContext('2d'); const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H); const t = this.tutT % 3;
    if (this.DEMO[MG.kind]) { this.DEMO[MG.kind](ctx, W, H, t); return; }
    if (MG.kind === 'snow') {
      const ts = 64, x0 = (W - ts * 4) / 2, y0 = (H - ts) / 2 - 6;
      const prog = clamp((t - 0.5) / 1.4, 0, 1);
      for (let i = 0; i < 4; i++) {
        snCellGround(ctx, x0 + i * ts, y0, ts, i * 7 + 3);
        if (i === 3) { snRock(ctx, x0 + i * ts, y0, ts, 5); continue; }
        const passed = prog * 3.2 > i + 0.5; const k = i === 1 ? (passed ? 1 : 2) : (passed ? 0 : 1);
        if (k > 0) snSnow(ctx, x0 + i * ts, y0, ts, k, i * 3 + 1, 0);
      }
      if (t > 0.4 && t < 2.1) { ctx.strokeStyle = 'rgba(232,180,90,.9)'; ctx.lineWidth = 3; ctx.strokeRect(x0 + 3, y0 + 3, ts * 3 - 6, ts - 6); }
      mgHand(ctx, x0 + ts * 0.5 + prog * ts * 2, y0 + ts * 0.72, t > 0.4 && t < 2.1);
    } else {
      const ts = 58, x0 = (W - ts * 3) / 2, y0 = (H - ts * 2) / 2;
      const pic = pzPicture(240); const k = clamp((t - 0.8) / 0.5, 0, 1);
      const cells = [[0, 0, 0], [1, 0, 1], [2, 0, 2], [0, 1, 3], [1, 1, -1], [2, 1, 5]];
      for (const [c, r, v] of cells) {
        const x = x0 + c * ts, y = y0 + r * ts;
        if (v < 0) { ctx.fillStyle = '#120d09'; ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4); continue; }
        if (v === 5) continue;
        pzTile(ctx, pic, v, 3, x + 2, y + 2, ts - 4, v === 0 || v === 1 || v === 2 || v === 3);
      }
      // tile 4 slides from the right cell into the gap
      const fx = x0 + 2 * ts, tx = x0 + 1 * ts, xx = fx + (tx - fx) * (k * k * (3 - 2 * k));
      pzTile(ctx, pic, 4, 3, xx + 2, y0 + ts + 2, ts - 4, k >= 1);
      if (t < 0.9) mgHand(ctx, fx + ts * 0.55, y0 + ts * 1.62, t > 0.5);
      if (k > 0 && k < 1) { ctx.fillStyle = 'rgba(232,180,90,.9)'; ctx.beginPath(); ctx.moveTo(tx + ts * 0.5, y0 + ts * 1.5); ctx.lineTo(tx + ts * 0.75, y0 + ts * 1.35); ctx.lineTo(tx + ts * 0.75, y0 + ts * 1.65); ctx.fill(); }
    }
  }
};

// ---------- shared drawing helpers ----------
function mgHash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function mgHand(ctx, x, y, press) {
  ctx.save(); ctx.translate(x, y); const s = press ? 0.92 : 1; ctx.scale(s, s);
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(4, 26, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2d2b0'; ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-5, -8, 10, 22, 5) : ctx.rect(-5, -8, 10, 22); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9, 6, 22, 18, 7) : ctx.rect(-9, 6, 22, 18); ctx.fill(); ctx.stroke();
  if (press) { ctx.strokeStyle = 'rgba(255,230,160,.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -10, 9, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
function snCellGround(ctx, x, y, s, seed) {
  const g = ctx.createLinearGradient(x, y, x, y + s); g.addColorStop(0, '#4c5e48'); g.addColorStop(1, '#3a4a38');
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s);
  for (let i = 0; i < 6; i++) { const a = mgHash(seed, i), b = mgHash(seed + 9, i); ctx.fillStyle = i % 2 ? 'rgba(120,140,100,.35)' : 'rgba(20,28,18,.35)'; ctx.fillRect(x + a * (s - 4), y + b * (s - 4), 2 + (i % 3), 1.5); }
  ctx.strokeStyle = 'rgba(10,16,10,.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
}
function snRock(ctx, x, y, s, seed) {
  const cx = x + s / 2, cy = y + s * 0.55, r = s * 0.36;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx + 2, cy + r * 0.55, r * 1.05, r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); const n = 9;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * (0.82 + mgHash(seed, i) * 0.3); const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.78; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r); g.addColorStop(0, '#a8a296'); g.addColorStop(0.55, '#77716a'); g.addColorStop(1, '#4a4642');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#26221f'; ctx.lineWidth = Math.max(1.2, s * 0.03); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.32, r * 0.16, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(110,140,70,.7)'; ctx.beginPath(); ctx.ellipse(cx + r * 0.25, cy + r * 0.3, r * 0.22, r * 0.1, 0.3, 0, Math.PI * 2); ctx.fill();
  // a cap of snow on the rock
  ctx.fillStyle = 'rgba(244,248,252,.85)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.05, cy - r * 0.62, r * 0.5, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
}
function snSnow(ctx, x, y, s, k, seed, sel) {
  const p = s * 0.07, h = k > 1 ? s * 0.1 : s * 0.04, bx = x + p, by = y + p, bw = s - p * 2, bh = s - p * 2;
  // side (thickness)
  ctx.fillStyle = k > 1 ? '#9fb2c8' : '#b8c6d6'; mgRound(ctx, bx, by + h, bw, bh - h * 0.2, s * 0.16); ctx.fill();
  // top with soft bumps
  const g = ctx.createLinearGradient(bx, by, bx, by + bh); g.addColorStop(0, '#ffffff'); g.addColorStop(1, k > 1 ? '#d6e2ee' : '#e6edf4');
  ctx.fillStyle = g; mgRound(ctx, bx, by, bw, bh - h, s * 0.18); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  for (let i = 0; i < 4; i++) { const a = mgHash(seed, i), b = mgHash(seed + 3, i); ctx.beginPath(); ctx.arc(bx + bw * (0.2 + a * 0.6), by + (bh - h) * (0.2 + b * 0.35), s * (0.08 + a * 0.06), 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = 'rgba(120,150,190,.22)'; ctx.beginPath(); ctx.ellipse(bx + bw * 0.6, by + (bh - h) * 0.75, bw * 0.3, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = k > 1 ? 'rgba(70,100,140,.75)' : 'rgba(90,110,140,.45)'; ctx.lineWidth = k > 1 ? Math.max(1.5, s * 0.04) : 1; mgRound(ctx, bx, by, bw, bh - h, s * 0.18); ctx.stroke();
  if (k > 1) { // packed snow: frame + crust lines + sparkle
    ctx.strokeStyle = 'rgba(120,150,190,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + bw * 0.2, by + bh * 0.5); ctx.lineTo(bx + bw * 0.45, by + bh * 0.42); ctx.lineTo(bx + bw * 0.7, by + bh * 0.52); ctx.stroke();
    const tw = (Math.sin(((typeof G !== 'undefined' ? G.t : 0) * 3) + seed) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,255,${0.5 + tw * 0.5})`; const sx = bx + bw * 0.75, sy = by + bh * 0.25, r = s * 0.06;
    ctx.beginPath(); ctx.moveTo(sx, sy - r * 2); ctx.lineTo(sx + r * 0.4, sy); ctx.lineTo(sx, sy + r * 2); ctx.lineTo(sx - r * 0.4, sy); ctx.fill();
    ctx.beginPath(); ctx.moveTo(sx - r * 2, sy); ctx.lineTo(sx, sy + r * 0.4); ctx.lineTo(sx + r * 2, sy); ctx.lineTo(sx, sy - r * 0.4); ctx.fill();
  }
  if (sel) { ctx.strokeStyle = sel; ctx.lineWidth = Math.max(2.5, s * 0.07); mgRound(ctx, bx - 1, by - 1, bw + 2, bh + 2 - h, s * 0.18); ctx.stroke(); }
}
function snCleared(ctx, x, y, s, seed) {
  ctx.fillStyle = 'rgba(160,150,120,.25)'; mgRound(ctx, x + s * 0.1, y + s * 0.1, s * 0.8, s * 0.8, s * 0.2); ctx.fill();
  ctx.fillStyle = 'rgba(235,242,250,.7)';
  for (let i = 0; i < 3; i++) { const a = mgHash(seed, i + 20), b = mgHash(seed + 5, i + 20); ctx.beginPath(); ctx.arc(x + s * (0.15 + a * 0.7), y + s * (0.15 + b * 0.7), s * 0.035, 0, Math.PI * 2); ctx.fill(); }
}

// ---------- Snow: solver ----------
// Exact solver. Moves commute (each only lowers counts), and any straight run of 2+ splits into runs of 2 and 3,
// so a board is clearable iff it decomposes into straight 2/3-runs. The first snowy cell (row-major) can only be
// the start of a run going right or down — branching ≤ 4, memoised. Returns the first run of a solution or null.
function snFind(snow0, rock, N) {
  const g = snow0.map(r => r.slice()); const dead = new Set(); let nodes = 0; let first = null;
  const key = () => g.map(r => r.join('')).join('|');
  const rec = (start, depth) => {
    let i = start; while (i < N * N && g[(i / N) | 0][i % N] === 0) i++;
    if (i >= N * N) return true;
    if (++nodes > 150000) return null;
    const k = key(); if (dead.has(k)) return false;
    const r = (i / N) | 0, c = i % N;
    for (const [dr, dc] of [[0, 1], [1, 0]]) for (const len of [3, 2]) {
      const cells = []; let ok = true;
      for (let t = 0; t < len; t++) { const y = r + dr * t, x = c + dc * t; if (y >= N || x >= N || rock[y][x] || g[y][x] <= 0) { ok = false; break; } cells.push([y, x]); }
      if (!ok) continue;
      for (const [y, x] of cells) g[y][x]--;
      const res = rec(i, depth + 1);
      for (const [y, x] of cells) g[y][x]++;
      if (res === null) return null;
      if (res) { if (depth === 0) first = { run: cells }; return true; }
    }
    dead.add(k); return false;
  };
  const res = rec(0, 0);
  if (res === null) return { run: null, unknown: 1 };
  return res ? first : null;
}

MG.register('snow', {
  undo: 1,
  start(seed) {
    const b = MGGen.build('snow', seed);
    const cells = b.snow.flat().filter(v => v > 0).length;
    return { N: b.N, rock: b.rock, snow: b.snow.map(r => r.slice()), tot: b.tot, cells, moves: 0, won: 0 };
  },
  snap(st) { return { snow: st.snow.map(r => r.slice()), moves: st.moves }; },
  restore(st, s) { st.snow = s.snow.map(r => r.slice()); st.moves = s.moves || 0; st.won = MGGen.snCount(st.snow) === 0; st.hint = null; },
  stat(st) {
    const left = st.snow.flat().filter(v => v > 0).length;
    return T('mgCells') + ' ' + (st.cells - left) + '/' + st.cells + ' · ' + MGGen.snCount(st.snow) + ' ' + T('mgLayers');
  },
  draw(ctx, st, L) {
    const N = st.N, f = mgFit(N, N, L, Math.max(10, Math.min(L.w, L.h) * 0.05));
    st.fit = f;
    // board frame
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(f.x - 6, f.y - 4, f.bw + 12, f.bh + 12);
    ctx.fillStyle = '#5a4630'; ctx.fillRect(f.x - 6, f.y - 6, f.bw + 12, f.bh + 12);
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; ctx.strokeRect(f.x - 6, f.y - 6, f.bw + 12, f.bh + 12);
    const runSet = new Set(((st.swipe && st.swipe.run) || []).map(([y, x]) => y * N + x));
    const hint = st.hint && st.hint.t > 0 ? new Set(st.hint.run.map(([y, x]) => y * N + x)) : null;
    const pulse = 0.5 + 0.5 * Math.sin(st.t * 8);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, id = r * N + c;
      snCellGround(ctx, x, y, f.ts, id);
      if (st.rock[r][c]) snRock(ctx, x, y, f.ts, id);
      else if (st.snow[r][c] > 0) snSnow(ctx, x, y, f.ts, st.snow[r][c], id, runSet.has(id) ? 'rgba(232,180,90,.95)' : hint && hint.has(id) ? `rgba(120,220,255,${0.5 + pulse * 0.5})` : null);
      else snCleared(ctx, x, y, f.ts, id);
    }
    if (st.hint && st.hint.t > 0) {
      st.hint.t -= 1 / 60; const a = st.hint.run[0], b = st.hint.run[st.hint.run.length - 1];
      const ax = f.x + (a[1] + 0.5) * f.ts, ay = f.y + (a[0] + 0.5) * f.ts, bx = f.x + (b[1] + 0.5) * f.ts, by = f.y + (b[0] + 0.5) * f.ts;
      const k = (st.t * 0.8) % 1; mgHand(ctx, ax + (bx - ax) * k, ay + (by - ay) * k + f.ts * 0.15, true);
    }
  },
  pointer(st, type, x, y) {
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y);
    if (type === 'down') { st.swipe = { r0: r, c0: c, run: null }; return; }
    if (!st.swipe) return;
    if (type === 'move') {
      let dr = r - st.swipe.r0, dc = c - st.swipe.c0;
      if (!dr && !dc) { st.swipe.run = null; return; }
      // forgiving: follow the dominant axis instead of rejecting a slightly diagonal swipe
      if (Math.abs(dr) >= Math.abs(dc)) { dc = 0; dr = Math.sign(dr); } else { dr = 0; dc = Math.sign(dc); }
      if (st.swipe.r0 < 0 || st.swipe.c0 < 0 || st.swipe.r0 >= st.N || st.swipe.c0 >= st.N) return;
      const len = Math.max(Math.abs(r - st.swipe.r0), Math.abs(c - st.swipe.c0)) + 1;
      const run = MGGen.snRun(st.snow, st.rock, st.N, st.swipe.r0, st.swipe.c0, dr, dc).slice(0, Math.max(2, len));
      st.swipe.run = run.length >= 2 ? run : null;
      return;
    }
    if (type === 'up') {
      const run = st.swipe && st.swipe.run; st.swipe = null;
      if (!run || run.length < 2) { if (run) MG.bump(0); return; }
      MG.pushHist(); st.hint = null; st.moves++;
      for (const [yy, xx] of run) { st.snow[yy][xx] = Math.max(0, st.snow[yy][xx] - 1); MG.spark(f.x + (xx + 0.5) * f.ts, f.y + (yy + 0.5) * f.ts, '#f0f4f8'); }
      MG.bump(1);
      if (MGGen.snCount(st.snow) === 0) st.won = 1;
      setTimeout(() => MGP.check(), 0);
    }
  }
});

// ---------- Puzzle: picture painted in code, sample, glowing placed tiles, IDA* hints ----------
const PZ_PIC = {};
function pzPicture(S) {
  S = Math.max(64, Math.round(S)); if (PZ_PIC[S]) return PZ_PIC[S];
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); const u = S / 100;
  // dusk sky
  let g = c.createLinearGradient(0, 0, 0, S * 0.62); g.addColorStop(0, '#2c3a6e'); g.addColorStop(0.45, '#c86a5a'); g.addColorStop(0.8, '#f2b25e'); g.addColorStop(1, '#f6d488');
  c.fillStyle = g; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(255,250,230,${0.3 + mgHash(i, 1) * 0.6})`; c.fillRect(mgHash(i, 2) * S, mgHash(i, 3) * S * 0.25, u * 0.6, u * 0.6); }
  // sun with glow
  g = c.createRadialGradient(72 * u, 44 * u, 2 * u, 72 * u, 44 * u, 26 * u); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.3, 'rgba(255,200,110,.8)'); g.addColorStop(1, 'rgba(255,160,80,0)');
  c.fillStyle = g; c.fillRect(40 * u, 14 * u, 60 * u, 60 * u);
  c.fillStyle = '#fff2c8'; c.beginPath(); c.arc(72 * u, 44 * u, 8 * u, 0, Math.PI * 2); c.fill();
  // clouds
  c.fillStyle = 'rgba(255,220,200,.55)';
  for (const [x, y, w] of [[18, 18, 20], [50, 10, 16], [84, 24, 14]]) { c.beginPath(); c.ellipse(x * u, y * u, w * u, 2.6 * u, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse((x + 4) * u, (y - 2) * u, w * 0.5 * u, 2.6 * u, 0, 0, Math.PI * 2); c.fill(); }
  // mountain layers
  const ridge = (y0, amp, col, seed) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, S); for (let x = 0; x <= 100; x += 2) { const h = Math.sin(x * 0.07 + seed) * amp + Math.sin(x * 0.19 + seed * 2) * amp * 0.45; c.lineTo(x * u, (y0 - h) * u); } c.lineTo(S, S); c.fill(); };
  ridge(52, 6, '#8a5a6e', 1); ridge(57, 4, '#5e4660', 3);
  // radio tower on the left hill with a red light
  c.strokeStyle = '#1e1a26'; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(20 * u, 56 * u); c.lineTo(24 * u, 22 * u); c.lineTo(28 * u, 56 * u); c.stroke();
  for (let i = 0; i < 6; i++) { const y = 26 + i * 5, w = 1 + i * 0.65; c.beginPath(); c.moveTo((24 - w) * u, y * u); c.lineTo((24 + w) * u, (y + 5) * u); c.moveTo((24 + w) * u, y * u); c.lineTo((24 - w) * u, (y + 5) * u); c.stroke(); }
  g = c.createRadialGradient(24 * u, 21 * u, 0, 24 * u, 21 * u, 4 * u); g.addColorStop(0, 'rgba(255,80,60,1)'); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.fillRect(19 * u, 16 * u, 10 * u, 10 * u);
  // lake with reflection
  g = c.createLinearGradient(0, 60 * u, 0, 78 * u); g.addColorStop(0, '#f0b070'); g.addColorStop(0.4, '#8a6a8a'); g.addColorStop(1, '#2e3a5a');
  c.fillStyle = g; c.beginPath(); c.ellipse(60 * u, 68 * u, 46 * u, 9 * u, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,235,180,.75)'; for (let i = 0; i < 6; i++) c.fillRect((66 + mgHash(i, 7) * 10) * u, (61 + i * 1.6) * u, (4 + mgHash(i, 8) * 6) * u, 0.6 * u);
  // far pine line
  const pine = (x, y, h, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x * u, (y - h) * u); c.lineTo((x + h * 0.28) * u, y * u); c.lineTo((x - h * 0.28) * u, y * u); c.fill(); };
  for (let i = 0; i < 24; i++) pine(i * 4.4 + mgHash(i, 4) * 2, 60, 6 + mgHash(i, 5) * 5, '#2a3a34');
  // foreground meadow
  g = c.createLinearGradient(0, 74 * u, 0, S); g.addColorStop(0, '#4a6a3a'); g.addColorStop(1, '#2a3e24'); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, 74 * u); c.quadraticCurveTo(40 * u, 70 * u, 100 * u, 76 * u); c.lineTo(S, S); c.lineTo(0, S); c.fill();
  // cabin with lit window and chimney smoke
  const cx = 38, cy = 84;
  c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse((cx + 8) * u, (cy + 1) * u, 16 * u, 2.4 * u, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6a4428'; c.fillRect((cx - 6) * u, (cy - 12) * u, 28 * u, 12 * u);
  c.strokeStyle = '#3a2414'; c.lineWidth = 0.6 * u; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo((cx - 6) * u, (cy - 12 + i * 2) * u); c.lineTo((cx + 22) * u, (cy - 12 + i * 2) * u); c.stroke(); }
  c.fillStyle = '#4a2a1c'; c.beginPath(); c.moveTo((cx - 9) * u, (cy - 11) * u); c.lineTo((cx + 8) * u, (cy - 22) * u); c.lineTo((cx + 25) * u, (cy - 11) * u); c.fill();
  c.fillStyle = '#5a5050'; c.fillRect((cx + 14) * u, (cy - 23) * u, 3 * u, 7 * u);
  for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(220,210,220,${0.45 - i * 0.07})`; c.beginPath(); c.arc((cx + 15.5 + i * 2.4) * u, (cy - 26 - i * 3.6) * u, (1.6 + i * 0.8) * u, 0, Math.PI * 2); c.fill(); }
  g = c.createRadialGradient((cx + 2) * u, (cy - 6) * u, 0, (cx + 2) * u, (cy - 6) * u, 9 * u); g.addColorStop(0, 'rgba(255,200,110,.7)'); g.addColorStop(1, 'rgba(255,180,80,0)'); c.fillStyle = g; c.fillRect((cx - 8) * u, (cy - 15) * u, 20 * u, 20 * u);
  c.fillStyle = '#ffd27a'; c.fillRect((cx - 1) * u, (cy - 8) * u, 6 * u, 4.5 * u); c.strokeStyle = '#3a2414'; c.lineWidth = 0.7 * u; c.strokeRect((cx - 1) * u, (cy - 8) * u, 6 * u, 4.5 * u);
  c.beginPath(); c.moveTo((cx + 2) * u, (cy - 8) * u); c.lineTo((cx + 2) * u, (cy - 3.5) * u); c.stroke();
  c.fillStyle = '#3a2414'; c.fillRect((cx + 12) * u, (cy - 8) * u, 5 * u, 8 * u);
  // big foreground pines (left and right) and a campfire
  for (const [x, h] of [[6, 30], [13, 22], [90, 34], [82, 24]]) { c.fillStyle = '#1e2c22'; for (let k = 0; k < 4; k++) { const y = 98 - k * h * 0.2, w = h * (0.34 - k * 0.06); c.beginPath(); c.moveTo(x * u, (y - h * 0.32) * u); c.lineTo((x + w) * u, y * u); c.lineTo((x - w) * u, y * u); c.fill(); } }
  g = c.createRadialGradient(66 * u, 88 * u, 0, 66 * u, 88 * u, 9 * u); g.addColorStop(0, 'rgba(255,190,90,.8)'); g.addColorStop(1, 'rgba(255,140,60,0)'); c.fillStyle = g; c.fillRect(56 * u, 78 * u, 20 * u, 20 * u);
  c.fillStyle = '#ff9a3a'; c.beginPath(); c.moveTo(64 * u, 90 * u); c.quadraticCurveTo(66 * u, 82 * u, 68 * u, 90 * u); c.fill(); c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(65.2 * u, 90 * u); c.quadraticCurveTo(66 * u, 86 * u, 66.8 * u, 90 * u); c.fill();
  c.strokeStyle = '#3a2414'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(62 * u, 91 * u); c.lineTo(70 * u, 89.5 * u); c.moveTo(62 * u, 89.5 * u); c.lineTo(70 * u, 91 * u); c.stroke();
  // flowers
  for (let i = 0; i < 30; i++) { c.fillStyle = ['#e8d060', '#e07a8a', '#f2f2f2'][i % 3]; c.fillRect(mgHash(i, 11) * S, (80 + mgHash(i, 12) * 18) * u, 0.9 * u, 0.9 * u); }
  // vignette
  g = c.createRadialGradient(S / 2, S / 2, S * 0.35, S / 2, S / 2, S * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  PZ_PIC[S] = cv; return cv;
}
function pzTile(ctx, pic, v, n, x, y, s, placed) {
  const cs = pic.width / n, sx = (v % n) * cs, sy = ((v / n) | 0) * cs, r = Math.max(3, s * 0.07);
  ctx.save(); mgRound(ctx, x, y, s, s, r); ctx.clip(); ctx.drawImage(pic, sx, sy, cs, cs, x, y, s, s);
  // bevel
  const g = ctx.createLinearGradient(x, y, x + s, y + s); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.28)');
  ctx.fillStyle = g; ctx.fillRect(x, y, s, s); ctx.restore();
  ctx.strokeStyle = placed ? 'rgba(110,230,120,.95)' : 'rgba(20,14,8,.85)'; ctx.lineWidth = placed ? Math.max(2, s * 0.045) : 1.5; mgRound(ctx, x + 0.5, y + 0.5, s - 1, s - 1, r); ctx.stroke();
  if (placed) { // small check mark in the corner
    const cx = x + s - s * 0.16, cy = y + s * 0.16, rr = s * 0.1;
    ctx.fillStyle = 'rgba(40,120,50,.9)'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#eaffea'; ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.beginPath(); ctx.moveTo(cx - rr * 0.5, cy); ctx.lineTo(cx - rr * 0.1, cy + rr * 0.4); ctx.lineTo(cx + rr * 0.55, cy - rr * 0.4); ctx.stroke();
  }
}
// next tile to move (index of the cell next to the gap) along an optimal solution; IDA* with Manhattan distance
// Hint: weighted A* (Manhattan + linear conflict) finds a full solution in a few ms; the path is cached by
// state so following the hints never re-searches, and any deviation simply re-plans from the new state.
const PZ_PLAN = new Map();
function pzH(t, n) {
  let s = 0;
  for (let i = 0; i < t.length; i++) { const v = t[i]; if (v < 0) continue; s += Math.abs(((v / n) | 0) - ((i / n) | 0)) + Math.abs((v % n) - (i % n)); }
  for (let r = 0; r < n; r++) for (let a = 0; a < n; a++) { const va = t[r * n + a]; if (va < 0 || ((va / n) | 0) !== r) continue;
    for (let b = a + 1; b < n; b++) { const vb = t[r * n + b]; if (vb >= 0 && ((vb / n) | 0) === r && vb < va) s += 2; } }
  for (let c = 0; c < n; c++) for (let a = 0; a < n; a++) { const va = t[a * n + c]; if (va < 0 || va % n !== c) continue;
    for (let b = a + 1; b < n; b++) { const vb = t[b * n + c]; if (vb >= 0 && vb % n === c && vb < va) s += 2; } }
  return s;
}
function pzPlan(tiles, n) {
  const start = tiles.slice(), sk = start.join(',');
  const heap = []; const push = (x) => { heap.push(x); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p].f <= x.f) break; heap[i] = heap[p]; i = p; } heap[i] = x; };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let i = 0; for (;;) { let l = i * 2 + 1, r = l + 1, m = i; if (l < heap.length && heap[l].f < (m === i ? last.f : heap[m].f)) m = l; if (r < heap.length && heap[r].f < (m === i ? last.f : heap[m].f)) m = r; if (m === i) break; heap[i] = heap[m]; i = m; } heap[i] = last; } return top; };
  const par = new Map([[sk, null]]);
  push({ t: start, k: sk, g: 0, f: pzH(start, n) * 3, e: start.indexOf(-1) });
  let nodes = 0;
  while (heap.length && nodes++ < 120000) {
    const cur = pop();
    if (MGGen.pzSolved(cur.t, n)) {
      const keys = []; let k = cur.k; while (k != null) { keys.push(k); k = par.get(k); } keys.reverse();
      for (let i = 0; i + 1 < keys.length; i++) { const nx = keys[i + 1].split(',').map(Number); PZ_PLAN.set(keys[i], nx.indexOf(-1)); }
      return true;
    }
    for (const j of MGGen.pzNeighbors(cur.e, n)) {
      const t = cur.t.slice(); t[cur.e] = t[j]; t[j] = -1; const k = t.join(',');
      if (par.has(k)) continue; par.set(k, cur.k);
      push({ t, k, g: cur.g + 1, f: cur.g + 1 + pzH(t, n) * 3, e: j });
    }
  }
  return false;
}
function pzHintMove(tiles, n) {
  if (MGGen.pzSolved(tiles, n)) return -1;
  const k = tiles.join(',');
  if (!PZ_PLAN.has(k)) { if (PZ_PLAN.size > 4000) PZ_PLAN.clear(); pzPlan(tiles, n); }
  if (PZ_PLAN.has(k)) return PZ_PLAN.get(k);
  let best = -1, bh = Infinity; const e = tiles.indexOf(-1);
  for (const j of MGGen.pzNeighbors(e, n)) { const q = tiles.slice(); q[e] = q[j]; q[j] = -1; const hv = pzH(q, n); if (hv < bh) { bh = hv; best = j; } }
  return best;
}
function pzLayout(st, L) {
  const pad = Math.max(10, Math.min(L.w, L.h) * 0.04), portrait = L.h >= L.w * 1.05;
  let pv, area;
  if (portrait) { const ps = Math.min(L.w * 0.34, L.h * 0.22); pv = { x: (L.w - ps) / 2, y: pad, s: ps }; area = { x: pad, y: pad + ps + pad * 1.6, w: L.w - pad * 2, h: L.h - ps - pad * 3.6 }; }
  else { const ps = Math.min(L.h * 0.38, L.w * 0.24); pv = { x: pad, y: pad + 18, s: ps }; area = { x: pad * 2 + ps, y: pad, w: L.w - ps - pad * 3, h: L.h - pad * 2 }; }
  const ts = Math.max(18, Math.floor(Math.min(area.w, area.h) / st.n));
  const bw = ts * st.n;
  return { pv, fit: { ts, x: Math.round(area.x + (area.w - bw) / 2), y: Math.round(area.y + (area.h - bw) / 2), bw, bh: bw } };
}
MG.register('puzzle', {
  undo: 1,
  start(seed) { const b = MGGen.build('puzzle', seed); return { n: b.n, tiles: b.tiles.slice(), moves: 0, won: 0 }; },
  snap(st) { return { tiles: st.tiles.slice(), moves: st.moves }; },
  restore(st, s) { st.tiles = s.tiles.slice(); st.moves = s.moves || 0; st.won = MGGen.pzSolved(st.tiles, st.n); st.hint = null; },
  stat(st) {
    let good = 0; for (let i = 0; i < st.n * st.n - 1; i++) if (st.tiles[i] === i) good++;
    return T('pzRight') + ' ' + good + '/' + (st.n * st.n - 1) + ' · ' + T('mgMoves') + ' ' + (st.moves || 0);
  },
  draw(ctx, st, L) {
    const n = st.n, lay = pzLayout(st, L), f = lay.fit, pv = lay.pv; st.fit = f;
    const pic = pzPicture(Math.min(1024, f.bw));
    // sample picture
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(pv.x - 3, pv.y - 1, pv.s + 6, pv.s + 6);
    ctx.fillStyle = '#c4a06a'; ctx.fillRect(pv.x - 4, pv.y - 4, pv.s + 8, pv.s + 8);
    ctx.drawImage(pic, pv.x, pv.y, pv.s, pv.s);
    ctx.fillStyle = '#e8d8b8'; ctx.font = `600 ${Math.max(11, Math.round(pv.s * 0.1))}px Oswald, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    const lab = T('pzGoal').toUpperCase();
    if (L.h >= L.w * 1.05) { ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('', 0, 0); }
    ctx.save(); ctx.fillStyle = 'rgba(20,14,8,.8)'; const tw = ctx.measureText(lab).width + 12, th = Math.max(14, pv.s * 0.13);
    ctx.fillRect(pv.x + pv.s / 2 - tw / 2, pv.y + pv.s - th, tw, th); ctx.fillStyle = '#f2e0b8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, pv.x + pv.s / 2, pv.y + pv.s - th / 2 + 1); ctx.restore();
    // board
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(f.x - 6, f.y - 4, f.bw + 12, f.bh + 12);
    ctx.fillStyle = '#4a3622'; ctx.fillRect(f.x - 6, f.y - 6, f.bw + 12, f.bh + 12); ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 2; ctx.strokeRect(f.x - 6, f.y - 6, f.bw + 12, f.bh + 12);
    ctx.fillStyle = '#16100b'; ctx.fillRect(f.x, f.y, f.bw, f.bh);
    // ghost of the target picture under the tiles
    ctx.globalAlpha = 0.18; ctx.drawImage(pic, f.x, f.y, f.bw, f.bh); ctx.globalAlpha = 1;
    const hintI = st.hint && st.hint.t > 0 ? st.hint.i : -1; if (st.hint && st.hint.t > 0) st.hint.t -= 1 / 60;
    const pulse = 0.5 + 0.5 * Math.sin(st.t * 8), g = Math.max(2, f.ts * 0.03);
    for (let i = 0; i < n * n; i++) {
      const r = (i / n) | 0, c = i % n, x = f.x + c * f.ts, y = f.y + r * f.ts, v = st.tiles[i];
      if (v < 0) { if (!st.won) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + g, y + g, f.ts - g * 2, f.ts - g * 2); } continue; }
      pzTile(ctx, pic, v, n, x + g, y + g, f.ts - g * 2, v === i);
      ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.font = `600 ${Math.max(9, Math.round(f.ts * 0.15))}px Oswald, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText(String(v + 1), x + g + f.ts * 0.07 + 1, y + g + f.ts * 0.05 + 1); ctx.fillStyle = 'rgba(255,245,225,.85)'; ctx.fillText(String(v + 1), x + g + f.ts * 0.07, y + g + f.ts * 0.05);
      if (i === hintI) { ctx.strokeStyle = `rgba(120,220,255,${0.55 + pulse * 0.45})`; ctx.lineWidth = Math.max(3, f.ts * 0.07); mgRound(ctx, x + g, y + g, f.ts - g * 2, f.ts - g * 2, 6); ctx.stroke(); mgHand(ctx, x + f.ts * 0.55, y + f.ts * 0.62, pulse > 0.5); }
    }
    if (st.won) { const last = n * n - 1, x = f.x + (last % n) * f.ts, y = f.y + ((last / n) | 0) * f.ts; pzTile(ctx, pic, last, n, x + g, y + g, f.ts - g * 2, true); }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    const f = st.fit; if (!f) return;
    const { r, c } = mgCell(f, x, y); const n = st.n, i = r * n + c;
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    const empty = st.tiles.indexOf(-1);
    // tap any tile in the gap's row / column: slide the whole line like a real 15-puzzle
    const er = (empty / n) | 0, ec = empty % n;
    if (i === empty || (r !== er && c !== ec)) { MG.bump(0); return; }
    MG.pushHist(); st.hint = null;
    const step = r === er ? Math.sign(c - ec) : Math.sign(r - er) * n; let e = empty;
    while (e !== i) { const j = e + step; st.tiles[e] = st.tiles[j]; st.tiles[j] = -1; e = j; st.moves = (st.moves || 0) + 1; }
    MG.bump(1);
    if (MGGen.pzSolved(st.tiles, n)) st.won = 1;
  }
});

(function hookMG() {
  const _start = MG.start.bind(MG);
  MG.start = function (id, opt) {
    _start(id, opt); MGP.ensure(); MGP.hideBanner(); MGP.note(null); MGP.lang();
    if (MGP.tut(id)) setTimeout(() => MGP.showTut(id, false), 150);
    else MG.el.querySelector('#mg-tut').classList.add('hidden');
  };
  const _hint = MG.showHint.bind(MG);
  MG.showHint = function () { if (MGP.has(this.kind)) { MGP.hint(); return; } _hint(); };
  const _tick = MG.tick.bind(MG);
  MG.tick = function (dt) { _tick(dt); MGP.drawTut(dt); };
  const _undo = MG.undo.bind(MG);
  MG.undo = function () { _undo(); if (MGP.has(this.kind)) { MGP.hideBanner(); MGP.check(); } };
  const _close = MG.close.bind(MG);
  MG.close = function () { MGP.hideBanner(); MGP.note(null); const t = MG.el && MG.el.querySelector('#mg-tut'); if (t) t.classList.add('hidden'); _close(); };
  const _win = MG.onWin.bind(MG);
  MG.onWin = function () {
    const st = this.st, k = this.kind; _win();
    if ((k === 'snow' || k === 'puzzle') && st) { MGP.note(null); const p = this.el.querySelector('#mg-win-p'); p.textContent = T('mgWinGood') + ' ' + T('mgMoves') + ': ' + (st.moves || 0) + '. ' + p.textContent; }
  };
})();
