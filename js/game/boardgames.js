'use strict';
// ===== Stage 3b: village board games for coins =====

const BG_STAKE = { bg_ttt: 10, bg_rps: 10, bg_domino: 12, bg_checkers: 15, bg_nardy: 15, bg_durak: 15, bg_chess: 20 };
const BG_LIST = ['bg_checkers', 'bg_chess', 'bg_durak', 'bg_ttt', 'bg_rps', 'bg_nardy', 'bg_domino'];

function bgNpcName(e) {
  const n = e && e.name;
  if (Array.isArray(n)) return (typeof NM === 'function') ? NM({ ru: n[0], en: n[1] }) : (LANG === 'en' ? n[1] : n[0]);
  return n || T('bgOpp');
}
function offerBoard(e) {
  const name = bgNpcName(e);
  UI.dialog(name, T('bgAsk'), [
    { t: T('yes'), f: () => BoardUI.picker(e) },
    { t: T('no'), f: () => {} }
  ], (e && e.key) || 'civilian');
}

const BoardUI = {
  host: null,
  picker(e) {
    this.host = e || this.host;
    MG.ensure();
    MG.opt = { mode: 'board', npc: this.host };
    MG.lang();
    MG.el.classList.remove('hidden');
    MG.el.classList.add('picking');
    MG.el.querySelector('#mg-picker').classList.remove('hidden');
    MG.el.querySelector('#mg-win').classList.add('hidden');
    MG.el.querySelector('#mg-ask').classList.add('hidden');
    MG.el.querySelector('#mg-hint').classList.add('hidden');
    MG.el.querySelector('#mg-pick-h').textContent = T('bgPick');
    const coins = (G.coins || 0);
    MG.el.querySelector('#mg-pick-p').textContent = T('bgAsk') + '  ·  ' + T('bgStake') + ' 10–20 ' + T('bgCoins') + '  ·  ' + coins;
    const grid = MG.el.querySelector('#mg-pick-grid');
    grid.innerHTML = '';
    for (const id of BG_LIST) {
      const stake = BG_STAKE[id];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mg-pick';
      b.innerHTML = '<b></b><small></small><span class="mg-stake"></span>';
      b.querySelector('b').textContent = T(id);
      b.querySelector('small').textContent = T(id + '_d');
      b.querySelector('.mg-stake').textContent = T('bgStake') + ' ' + stake + ' ' + T('bgCoins');
      b.onclick = () => this.confirm(id, e);
      grid.appendChild(b);
    }
    MG.el.querySelector('#mg-pick-no').textContent = T('no');
    MG.freeze();
    G.minigame = 'bg_picker';
  },
  confirm(id, e) {
    const stake = BG_STAKE[id];
    if ((G.coins || 0) < stake) {
      ev && ev('deny');
      const msg = T('bgNeed') + ' ' + stake + ' ' + T('bgCoins') + '.';
      if (typeof MG !== 'undefined' && MG.close) MG.close();
      UI.toast(msg, 'gold');
      UI.dialog(bgNpcName(e), msg, [{ t: T('close'), f: () => this.picker(e) }], (e && e.key) || 'civilian');
      return;
    }
    const name = bgNpcName(e);
    const body = T(id) + '. ' + T('bgStake') + ' ' + stake + ' ' + T('bgCoins') + '.';
    UI.dialog(name, body, [
      { t: T('bgConfirm'), f: () => this.begin(id, e, stake) },
      { t: T('no'), f: () => this.picker(e) }
    ], (e && e.key) || 'civilian');
  },
  begin(id, e, stake) {
    if ((G.coins || 0) < stake) {
      ev && ev('deny');
      UI.toast(T('bgNeed') + ' ' + stake, 'gold');
      return;
    }
    G.coins -= stake;
    if (typeof saveSoon === 'function') saveSoon();
    if (UI.refresh) UI.refresh();
    ev && ev('coin');
    const seed = (Date.now() ^ ((e && e.id) ? MGGen.hash(String(e.id)) : 0)) >>> 0;
    MG.start(id, {
      mode: 'board',
      stake,
      npc: e,
      seed,
      onSettle: (result, opt) => this.settle(result, opt)
    });
  },
  settle(result, opt) {
    if (!opt || opt._paid) return;
    opt._paid = 1;
    const stake = opt.stake || 0;
    if (result === 'win') G.coins = (G.coins || 0) + stake * 2;
    else if (result === 'draw') G.coins = (G.coins || 0) + stake;
    if (typeof saveSoon === 'function') saveSoon();
    if (UI.refresh) UI.refresh();
    if (result === 'win' || result === 'draw') ev && ev('coin');
  }
};

function bgThink(st, delay) {
  st.aiWait = (st.aiWait == null ? delay : st.aiWait) - 1 / 60;
  if (st.aiWait > 0) return;
  st.aiWait = delay;
  if (st.turn !== 1 && !(st.kind === 'bg_rps' && st.turn === 1)) return;
  const stt = BGLogic.status(st.logic);
  if (stt.over) return;
  const mv = BGLogic.move(st.logic, 'ai', (st.seed || 1) + (st.logic.moves || 0) * 13);
  if (!mv) return;
  BGLogic.apply(st.logic, mv, st.seed);
  ev && ev('mgmove');
  bgSyncEnd(st);
}
function bgSyncEnd(st) {
  const s = BGLogic.status(st.logic);
  if (!s.over) return;
  if (s.result === 0) st.won = 1;
  else if (s.result === 1) st.lost = 1;
  else st.drawGame = 1;
}
function bgTurnLabel(st) {
  const s = BGLogic.status(st.logic);
  if (s.over) return '';
  return (st.logic.turn === 0 ? T('bgYourTurn') : T('bgAiTurn'));
}

// shared cell board helper
function bgBoardFit(n, L, extraB, pad) {
  const p = pad != null ? pad : Math.max(10, Math.min(L.w, L.h) * 0.06);
  const bot = extraB || 0;
  return mgFit(n, n, { w: L.w, h: L.h - bot, dpr: L.dpr }, p);
}
function bgRemember(st, mv) {
  if (!mv) return;
  if (mv.r2 != null) st.last = { r: mv.r, c: mv.c, r2: mv.r2, c2: mv.c2 };
  else if (mv.path && mv.path.length) {
    const end = mv.path[mv.path.length - 1];
    st.last = { r: mv.r, c: mv.c, r2: end.r, c2: end.c };
  } else if (mv.i != null) st.last = { i: mv.i };
}

// Code-drawn chess silhouettes (filled + outlined). Coords in a 100-unit box, origin at square centre.
function drawChessPiece(ctx, p, cx, cy, ts, white) {
  const k = (p || '').toLowerCase();
  ctx.save();
  ctx.translate(cx, cy + ts * 0.02);
  // Design box is 80 units tall; scale so the glyph fills ~80% of the square.
  const sc = (ts * 0.80) / 80;
  ctx.scale(sc, sc);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const fill = white ? '#f4ead6' : '#1c1612';
  const stroke = white ? '#2a2218' : '#efe6d4';
  ctx.lineWidth = 4.4;
  const paint = () => { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.stroke(); };
  const foot = (w) => {
    ctx.moveTo(-w, 40); ctx.lineTo(w, 40);
    ctx.lineTo(w - 1.5, 33); ctx.lineTo(-w + 1.5, 33);
    ctx.closePath();
  };
  const collar = (y, w, h) => {
    ctx.moveTo(-w, y + h); ctx.lineTo(w, y + h);
    ctx.quadraticCurveTo(w + 1, y, w - 2, y - h * 0.2);
    ctx.lineTo(-w + 2, y - h * 0.2);
    ctx.quadraticCurveTo(-w - 1, y, -w, y + h);
    ctx.closePath();
  };
  ctx.beginPath();
  if (k === 'p') {
    // Staunton pawn: flared base, slim stem, collar, sphere
    foot(16);
    paint();
    ctx.beginPath();
    collar(14, 9, 4);
    paint();
    ctx.beginPath();
    ctx.moveTo(-4.2, 16); ctx.lineTo(4.2, 16); ctx.lineTo(4.6, 6); ctx.lineTo(-4.6, 6);
    ctx.closePath(); paint();
    ctx.beginPath();
    ctx.arc(0, -2, 9.4, 0, Math.PI * 2);
    paint();
  } else if (k === 'r') {
    // Crenellated tower
    foot(20);
    paint();
    ctx.beginPath();
    ctx.moveTo(-13, 33); ctx.lineTo(13, 33); ctx.lineTo(13, -8); ctx.lineTo(-13, -8);
    ctx.closePath(); paint();
    ctx.beginPath();
    collar(8, 15, 3.5);
    paint();
    // merlons: three battlements, two gaps
    const top = -22, mid = -8, tw = 6.2, gap = 3.2;
    const xs = [-13, -13 + tw + gap, -13 + 2 * (tw + gap)];
    ctx.beginPath();
    ctx.moveTo(-13, mid);
    ctx.lineTo(-13, top);
    ctx.lineTo(-13 + tw, top); ctx.lineTo(-13 + tw, mid + 2);
    ctx.lineTo(xs[1], mid + 2); ctx.lineTo(xs[1], top);
    ctx.lineTo(xs[1] + tw, top); ctx.lineTo(xs[1] + tw, mid + 2);
    ctx.lineTo(xs[2], mid + 2); ctx.lineTo(xs[2], top);
    ctx.lineTo(13, top); ctx.lineTo(13, mid);
    ctx.closePath(); paint();
  } else if (k === 'n') {
    // Horse head in profile, facing right
    foot(18);
    paint();
    ctx.beginPath();
    ctx.moveTo(-12, 33);
    ctx.lineTo(10, 33);
    ctx.lineTo(8, 16);
    ctx.quadraticCurveTo(12, 6, 4, -6);
    // ear
    ctx.lineTo(6, -18);
    ctx.lineTo(1, -26);
    ctx.lineTo(-2, -16);
    // mane / crest
    ctx.lineTo(-8, -28);
    ctx.lineTo(-16, -18);
    ctx.quadraticCurveTo(-22, -4, -14, 10);
    ctx.lineTo(-12, 22);
    ctx.closePath(); paint();
    // muzzle
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.quadraticCurveTo(16, -10, 22, -2);
    ctx.quadraticCurveTo(24, 4, 16, 6);
    ctx.quadraticCurveTo(10, 2, 4, 2);
    ctx.closePath(); paint();
    // eye
    ctx.beginPath(); ctx.arc(2, -8, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = stroke; ctx.fill();
    ctx.beginPath(); ctx.arc(2.6, -8.4, 0.7, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
  } else if (k === 'b') {
    // Mitre with a slit and a finial
    foot(17);
    paint();
    ctx.beginPath();
    collar(16, 10, 3.5);
    paint();
    ctx.beginPath();
    ctx.moveTo(-6, 18); ctx.lineTo(6, 18);
    ctx.quadraticCurveTo(9, 4, 7, -6);
    ctx.quadraticCurveTo(10, -18, 0, -30);
    ctx.quadraticCurveTo(-10, -18, -7, -6);
    ctx.quadraticCurveTo(-9, 4, -6, 18);
    ctx.closePath(); paint();
    // slit
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(0, -6);
    ctx.strokeStyle = stroke; ctx.lineWidth = 3.2; ctx.stroke();
    ctx.lineWidth = 4.4;
    // finial
    ctx.beginPath(); ctx.arc(0, -32, 3.6, 0, Math.PI * 2); paint();
  } else if (k === 'q') {
    // Vase body + coronet with five balls
    foot(19);
    paint();
    ctx.beginPath();
    collar(16, 12, 3.5);
    paint();
    ctx.beginPath();
    ctx.moveTo(-8, 18);
    ctx.lineTo(8, 18);
    ctx.quadraticCurveTo(14, 6, 9, -6);
    ctx.lineTo(14, -10);
    ctx.lineTo(-14, -10);
    ctx.lineTo(-9, -6);
    ctx.quadraticCurveTo(-14, 6, -8, 18);
    ctx.closePath(); paint();
    // coronet spikes
    const pts = [[-16, -10], [-8, -22], [0, -12], [8, -22], [16, -10]];
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(-16, -18);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-8, -26);
    ctx.lineTo(0, -10);
    ctx.lineTo(0, -18);
    ctx.lineTo(8, -10);
    ctx.lineTo(8, -26);
    ctx.lineTo(16, -18);
    ctx.lineTo(14, -10);
    ctx.closePath(); paint();
    for (const [x, y] of [[-16, -20], [-8, -28], [0, -20], [8, -28], [16, -20]]) {
      ctx.beginPath(); ctx.arc(x, y, 3.8, 0, Math.PI * 2); paint();
    }
  } else if (k === 'k') {
    // Taller vase + cross
    foot(19);
    paint();
    ctx.beginPath();
    collar(16, 12, 3.5);
    paint();
    ctx.beginPath();
    ctx.moveTo(-8, 18);
    ctx.lineTo(8, 18);
    ctx.quadraticCurveTo(13, 4, 8, -8);
    ctx.lineTo(11, -14);
    ctx.lineTo(-11, -14);
    ctx.lineTo(-8, -8);
    ctx.quadraticCurveTo(-13, 4, -8, 18);
    ctx.closePath(); paint();
    // cap
    ctx.beginPath();
    ctx.moveTo(-11, -14); ctx.lineTo(11, -14); ctx.lineTo(9, -20); ctx.lineTo(-9, -20);
    ctx.closePath(); paint();
    // cross
    ctx.beginPath();
    ctx.moveTo(-2.4, -20); ctx.lineTo(2.4, -20); ctx.lineTo(2.4, -28); ctx.lineTo(7.5, -28);
    ctx.lineTo(7.5, -33); ctx.lineTo(2.4, -33); ctx.lineTo(2.4, -40); ctx.lineTo(-2.4, -40);
    ctx.lineTo(-2.4, -33); ctx.lineTo(-7.5, -33); ctx.lineTo(-7.5, -28); ctx.lineTo(-2.4, -28);
    ctx.closePath(); paint();
  } else {
    ctx.arc(0, 0, 18, 0, Math.PI * 2); paint();
  }
  ctx.restore();
}

function drawDie(ctx, x, y, s, val, lit) {
  mgRound(ctx, x, y, s, s, Math.max(3, s * 0.16));
  ctx.fillStyle = lit ? '#f4efe4' : '#c8c0b4';
  ctx.fill();
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1.5; ctx.stroke();
  const pip = (px, py) => {
    ctx.beginPath(); ctx.arc(x + px, y + py, Math.max(1.6, s * 0.09), 0, Math.PI * 2);
    ctx.fillStyle = '#1a1410'; ctx.fill();
  };
  const m = s / 2, a = s * 0.28, b = s * 0.5, c = s * 0.72;
  const map = {
    1: [[b, b]],
    2: [[a, a], [c, c]],
    3: [[a, a], [b, b], [c, c]],
    4: [[a, a], [c, a], [a, c], [c, c]],
    5: [[a, a], [c, a], [b, b], [a, c], [c, c]],
    6: [[a, a], [c, a], [a, b], [c, b], [a, c], [c, c]]
  };
  for (const [px, py] of (map[val] || [])) pip(px, py);
}

// -------------------- Checkers --------------------
MG.register('bg_checkers', {
  start(seed) { return { logic: BGLogic.start('bg_checkers', seed), seed, sel: null, aiWait: 0.4, last: null }; },
  stat: bgTurnLabel,
  tick(st, dt) { if (st.logic.turn === 1 && !st.won && !st.lost) { st.aiWait = (st.aiWait || 0.45) - dt; if (st.aiWait <= 0) { st.aiWait = 0.45; const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13); if (mv) { BGLogic.apply(st.logic, mv); bgRemember(st, mv); ev && ev('mgmove'); bgSyncEnd(st); } } } },
  draw(ctx, st, L) {
    const f = bgBoardFit(8, L, 0, Math.max(16, Math.min(L.w, L.h) * 0.08)); st.fit = f;
    const moves = st.logic.turn === 0 ? BGLogic.legal(st.logic) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) dests[m.path[m.path.length - 1].r + ',' + m.path[m.path.length - 1].c] = m;
    st.dests = dests;
    const files = 'abcdefgh';
    ctx.font = Math.max(9, Math.floor(f.ts * 0.26)) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      const dark = (r + c) % 2;
      ctx.fillStyle = dark ? '#6a4a2a' : '#e8d4a8';
      ctx.fillRect(x, y, f.ts, f.ts);
      if (st.last && ((st.last.r === r && st.last.c === c) || (st.last.r2 === r && st.last.c2 === c))) {
        ctx.fillStyle = 'rgba(232,180,90,0.38)'; ctx.fillRect(x, y, f.ts, f.ts);
      }
      if (st.sel && st.sel[0] === r && st.sel[1] === c) { ctx.fillStyle = 'rgba(232,180,90,0.5)'; ctx.fillRect(x, y, f.ts, f.ts); }
      if (dests[r + ',' + c]) {
        ctx.fillStyle = 'rgba(40,80,40,0.4)';
        ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.16, 0, Math.PI * 2); ctx.fill();
      }
      const v = st.logic.b[r][c];
      if (v) {
        const cx = x + f.ts / 2, cy = y + f.ts / 2, rad = f.ts * 0.36;
        ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fillStyle = v > 0 ? '#f4ead8' : '#1c1612';
        ctx.fill();
        ctx.strokeStyle = (st.sel && st.sel[0] === r && st.sel[1] === c) ? '#e8b45a' : (v > 0 ? '#3a2a18' : '#e8d4a8');
        ctx.lineWidth = Math.max(2, f.ts * 0.06); ctx.stroke();
        if (Math.abs(v) === 2) {
          ctx.beginPath(); ctx.arc(cx, cy, rad * 0.48, 0, Math.PI * 2);
          ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      if (r === 7) { ctx.fillStyle = dark ? '#e8d4a8' : '#6a4a2a'; ctx.fillText(files[c], x + f.ts / 2, y + f.ts - 7); }
      if (c === 0) { ctx.fillStyle = dark ? '#e8d4a8' : '#6a4a2a'; ctx.textAlign = 'left'; ctx.fillText(String(8 - r), x + 4, y + 8); ctx.textAlign = 'center'; }
    }
    ctx.fillStyle = '#e8b45a'; ctx.font = '13px sans-serif'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(bgTurnLabel(st), f.x + f.bw / 2, f.y - 6);
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 8 || c >= 8) return;
    if (st.dests && st.dests[r + ',' + c]) {
      const mv = st.dests[r + ',' + c];
      BGLogic.apply(st.logic, mv);
      bgRemember(st, mv);
      st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    const v = st.logic.b[r][c];
    if (v > 0) { st.sel = [r, c]; ev && ev('click'); }
    else { st.sel = null; }
  }
});

// -------------------- Chess --------------------
MG.register('bg_chess', {
  start(seed) { return { logic: BGLogic.start('bg_chess', seed), seed, sel: null, dests: {}, promo: null, aiWait: 0.45, last: null }; },
  stat: bgTurnLabel,
  tick(st, dt) {
    if (st.logic.turn !== 1 || st.won || st.lost || st.drawGame || st.promo) return;
    st.aiWait = (st.aiWait || 0.45) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.45;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); bgRemember(st, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const promoH = st.promo ? 64 : 0;
    const f = bgBoardFit(8, L, promoH, Math.max(18, Math.min(L.w, L.h) * 0.09)); st.fit = f;
    const moves = (st.logic.turn === 0 && !st.promo) ? BGLogic.legal(st.logic) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) {
      const k = m.r2 + ',' + m.c2; (dests[k] = dests[k] || []).push(m);
    }
    st.dests = dests;
    const files = 'abcdefgh';
    // check: king of the side to move
    let checkR = -1, checkC = -1;
    if (typeof BGLogic.inCheck === 'function' && BGLogic.inCheck(st.logic.b, st.logic.turn)) {
      const want = st.logic.turn === 0 ? 'K' : 'k';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (st.logic.b[r][c] === want) { checkR = r; checkC = c; }
    }
    ctx.font = Math.max(9, Math.floor(f.ts * 0.24)) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      const light = (r + c) % 2 === 0;
      ctx.fillStyle = light ? '#eedeb0' : '#6b8f4a';
      ctx.fillRect(x, y, f.ts, f.ts);
      if (st.last && ((st.last.r === r && st.last.c === c) || (st.last.r2 === r && st.last.c2 === c))) {
        ctx.fillStyle = 'rgba(232,180,90,0.42)'; ctx.fillRect(x, y, f.ts, f.ts);
      }
      if (r === checkR && c === checkC) {
        ctx.fillStyle = 'rgba(180,40,30,0.48)'; ctx.fillRect(x, y, f.ts, f.ts);
        ctx.strokeStyle = '#c43028'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
      }
      if (st.sel && st.sel[0] === r && st.sel[1] === c) {
        ctx.fillStyle = 'rgba(232,180,90,0.5)'; ctx.fillRect(x, y, f.ts, f.ts);
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, f.ts - 2, f.ts - 2);
      }
      if (dests[r + ',' + c]) {
        const cap = !!st.logic.b[r][c];
        if (cap) {
          ctx.strokeStyle = 'rgba(40,80,40,0.75)'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.38, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(40,80,40,0.42)';
          ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.14, 0, Math.PI * 2); ctx.fill();
        }
      }
      const p = st.logic.b[r][c];
      if (p) drawChessPiece(ctx, p, x + f.ts / 2, y + f.ts / 2, f.ts, p === p.toUpperCase());
      if (r === 7) { ctx.fillStyle = light ? '#4a3a22' : '#f2ead8'; ctx.fillText(files[c], x + f.ts / 2, y + f.ts - 7); }
      if (c === 0) { ctx.fillStyle = light ? '#4a3a22' : '#f2ead8'; ctx.textAlign = 'left'; ctx.fillText(String(8 - r), x + 4, y + 8); ctx.textAlign = 'center'; }
    }
    ctx.fillStyle = '#e8b45a'; ctx.font = '13px sans-serif'; ctx.textBaseline = 'alphabetic';
    const lab = bgTurnLabel(st) + (checkR >= 0 && !BGLogic.status(st.logic).over ? '  +' : '');
    ctx.fillText(lab, f.x + f.bw / 2, f.y - 6);
    if (st.promo) {
      const opts = ['Q', 'R', 'B', 'N'];
      const pw = Math.min(L.w * 0.9, f.ts * 8), ps = pw / 4, px = (L.w - pw) / 2, py = L.h - promoH + 6;
      st.promoFit = { x: px, y: py, s: ps, h: promoH - 10 };
      ctx.fillStyle = 'rgba(20,14,8,0.85)'; ctx.fillRect(0, py - 6, L.w, promoH + 6);
      ctx.font = '14px sans-serif'; ctx.fillStyle = '#e8b45a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(T('bgPromo'), L.w / 2, py + 8);
      for (let i = 0; i < 4; i++) {
        mgRound(ctx, px + i * ps + 6, py + 16, ps - 12, promoH - 28, 6);
        ctx.fillStyle = '#3a2c1c'; ctx.fill(); ctx.strokeStyle = '#c4a06a'; ctx.stroke();
        drawChessPiece(ctx, opts[i], px + i * ps + ps / 2, py + promoH / 2 + 6, Math.min(ps - 16, promoH - 20), true);
      }
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down') return;
    if (st.promo) {
      const p = st.promoFit; if (!p || y < p.y) return;
      const i = Math.floor((x - p.x) / p.s);
      if (i < 0 || i > 3) return;
      const fl = 'QRBN'.charAt(i);
      const mv = Object.assign({}, st.promo, { flags: fl });
      BGLogic.apply(st.logic, mv); bgRemember(st, mv); st.promo = null; MG.bump(1); bgSyncEnd(st); return;
    }
    if (st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 8 || c >= 8) return;
    if (st.dests && st.dests[r + ',' + c]) {
      const list = st.dests[r + ',' + c];
      const promo = list.filter(m => typeof m.flags === 'string' && 'QRBN'.indexOf(m.flags) >= 0);
      if (promo.length) { st.promo = promo[0]; ev && ev('click'); return; }
      BGLogic.apply(st.logic, list[0]); bgRemember(st, list[0]); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    const p = st.logic.b[r][c];
    if (p && p === p.toUpperCase()) { st.sel = [r, c]; ev && ev('click'); } else st.sel = null;
  }
});

// -------------------- TTT --------------------
MG.register('bg_ttt', {
  start(seed) { return { logic: BGLogic.start('bg_ttt', seed), seed, aiWait: 0.35, last: null }; },
  stat: bgTurnLabel,
  tick(st, dt) {
    if (st.logic.turn !== 1 || st.won || st.lost || st.drawGame) return;
    st.aiWait = (st.aiWait || 0.35) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.35;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); bgRemember(st, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const f = bgBoardFit(3, L); st.fit = f;
    const winLine = (function () {
      const s = BGLogic.status(st.logic);
      if (!s.over || s.result === 'draw' || s.result == null) return null;
      const b = st.logic.b, lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
      for (const ln of lines) if (b[ln[0]] && b[ln[0]] === b[ln[1]] && b[ln[1]] === b[ln[2]]) return ln;
      return null;
    })();
    for (let i = 0; i < 9; i++) {
      const r = (i / 3) | 0, c = i % 3, x = f.x + c * f.ts, y = f.y + r * f.ts;
      ctx.fillStyle = ((r + c) % 2) ? '#3a2c1c' : '#4a3a28';
      ctx.fillRect(x + 3, y + 3, f.ts - 6, f.ts - 6);
      if (st.last && st.last.i === i) { ctx.fillStyle = 'rgba(232,180,90,0.28)'; ctx.fillRect(x + 3, y + 3, f.ts - 6, f.ts - 6); }
    }
    ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 4;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(f.x + i * f.ts, f.y + 4); ctx.lineTo(f.x + i * f.ts, f.y + f.bh - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(f.x + 4, f.y + i * f.ts); ctx.lineTo(f.x + f.bw - 4, f.y + i * f.ts); ctx.stroke();
    }
    ctx.lineWidth = Math.max(6, f.ts * 0.08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 9; i++) {
      const r = (i / 3) | 0, c = i % 3, cx = f.x + (c + 0.5) * f.ts, cy = f.y + (r + 0.5) * f.ts, s = f.ts * 0.28;
      const v = st.logic.b[i];
      if (v === 'X') {
        ctx.strokeStyle = '#e8b45a';
        ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s); ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s); ctx.stroke();
      } else if (v === 'O') {
        ctx.strokeStyle = '#d06050';
        ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke();
      }
    }
    if (winLine) {
      const mid = (i) => { const r = (i / 3) | 0, c = i % 3; return [f.x + (c + 0.5) * f.ts, f.y + (r + 0.5) * f.ts]; };
      const a = mid(winLine[0]), b = mid(winLine[2]);
      ctx.strokeStyle = 'rgba(232,180,90,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    ctx.fillStyle = '#e8b45a'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(bgTurnLabel(st), f.x + f.bw / 2, f.y - 8);
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 3 || c >= 3) return;
    const i = r * 3 + c;
    const mv = BGLogic.legal(st.logic).find(m => m.i === i);
    if (!mv) { MG.bump(0); return; }
    BGLogic.apply(st.logic, mv); bgRemember(st, mv); MG.bump(1); bgSyncEnd(st);
  }
});

// -------------------- RPS --------------------
function rpsIcon(ctx, id, cx, cy, s, col) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = col || '#f2e6cf';
  ctx.fillStyle = col || '#f2e6cf';
  ctx.lineWidth = Math.max(2, s * 0.08);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (id === 'R') {
    ctx.beginPath(); ctx.arc(0, 2, s * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; ctx.stroke();
  } else if (id === 'P') {
    mgRound(ctx, -s * 0.32, -s * 0.4, s * 0.64, s * 0.8, s * 0.12);
    ctx.fill(); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(40,20,10,0.35)'; ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.12, -s * 0.22); ctx.lineTo(i * s * 0.12, s * 0.22); ctx.stroke(); }
  } else {
    // scissors: two blades
    ctx.strokeStyle = col || '#f2e6cf'; ctx.lineWidth = Math.max(3, s * 0.1);
    ctx.beginPath(); ctx.moveTo(-s * 0.28, -s * 0.36); ctx.lineTo(s * 0.32, s * 0.28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s * 0.28, -s * 0.36); ctx.lineTo(-s * 0.32, s * 0.28); ctx.stroke();
    ctx.beginPath(); ctx.arc(-s * 0.22, s * 0.28, s * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.22, s * 0.28, s * 0.14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
MG.register('bg_rps', {
  start(seed) { return { logic: BGLogic.start('bg_rps', seed), seed, pending: null, reveal: 0, last: null, aiWait: 0 }; },
  stat(st) { return T('bgScore') + ' ' + st.logic.score[0] + ':' + st.logic.score[1] + '  ·  ' + (st.won ? T('mgWin') : st.lost ? T('bgLosePay') : T('bgYourTurn')); },
  tick(st, dt) {
    if (st.reveal > 0) {
      st.reveal -= dt;
      if (st.reveal <= 0) { st.reveal = 0; bgSyncEnd(st); }
    }
  },
  draw(ctx, st, L) {
    const ids = ['R', 'P', 'S'], labs = [T('bgRock'), T('bgPaper'), T('bgScissors')];
    ctx.fillStyle = '#e8b45a';
    ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(T('bgScore') + ' ' + st.logic.score[0] + ' : ' + st.logic.score[1], L.w / 2, 32);
    const last = st.logic.hist[st.logic.hist.length - 1];
    const midY = L.h * 0.34;
    if (last) {
      rpsIcon(ctx, last.a, L.w * 0.32, midY, 52, '#f2e6cf');
      rpsIcon(ctx, last.b, L.w * 0.68, midY, 52, '#d8cbb4');
      ctx.fillStyle = '#c4a06a'; ctx.font = '16px sans-serif';
      ctx.fillText(T('bgYou'), L.w * 0.32, midY + 48);
      ctx.fillText(T('bgOpp'), L.w * 0.68, midY + 48);
      const a = last.a, b = last.b;
      const beat = { R: 'S', S: 'P', P: 'R' };
      const res = a === b ? T('bgRoundTie') : (beat[a] === b ? T('bgRoundWin') : T('bgRoundLose'));
      ctx.fillStyle = a === b ? '#d8cbb4' : (beat[a] === b ? '#8ed07a' : '#d06050');
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(res, L.w / 2, midY + 70);
    } else {
      ctx.fillStyle = '#d8cbb4'; ctx.font = '15px sans-serif';
      ctx.fillText(T('bg_rps_r'), L.w / 2, midY);
    }
    const bw = Math.min(120, L.w / 3 - 12), bh = Math.max(64, Math.min(88, L.h * 0.22));
    const total = ids.length * (bw + 10) - 10, x0 = (L.w - total) / 2, y = L.h - bh - 18;
    st.btns = { x0, y, bw, bh, gap: 10 };
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (bw + 10);
      mgRound(ctx, x, y, bw, bh, 8);
      ctx.fillStyle = '#3a2c1c'; ctx.fill();
      ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 2; ctx.stroke();
      rpsIcon(ctx, ids[i], x + bw / 2, y + bh * 0.4, 28, '#f2e6cf');
      ctx.font = '13px sans-serif'; ctx.fillStyle = '#f2e6cf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labs[i], x + bw / 2, y + bh * 0.8);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0 || st.won || st.lost) return;
    const b = st.btns; if (!b || y < b.y || y > b.y + b.bh) return;
    const i = Math.floor((x - b.x0) / (b.bw + b.gap));
    if (i < 0 || i > 2) return;
    const c = ['R', 'P', 'S'][i];
    BGLogic.apply(st.logic, { c });
    if (st.logic.turn === 1 && !BGLogic.status(st.logic).over) {
      const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
      if (mv) BGLogic.apply(st.logic, mv);
    }
    st.reveal = 0.15;
    MG.bump(1); bgSyncEnd(st);
  }
});

// -------------------- Durak --------------------
const DSUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
const DCOL = { s: '#141414', h: '#c41e3a', d: '#c41e3a', c: '#141414' };
function dCardLab(c) { return (c.slice(0, -1)) + DSUIT[c.slice(-1)]; }
function dDrawCard(ctx, x, y, w, h, c, up) {
  mgRound(ctx, x, y, w, h, 6);
  ctx.fillStyle = up ? '#f7f3ea' : '#2e4a30';
  ctx.fill();
  ctx.strokeStyle = '#1a1410'; ctx.lineWidth = 1.6; ctx.stroke();
  if (!up) {
    // back pattern
    ctx.fillStyle = 'rgba(232, 220, 180, 0.18)';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 5, y + 6 + i * (h / 4.2), w - 10, 3);
    return;
  }
  if (!c) return;
  const suit = c.slice(-1), col = DCOL[suit] || '#141414';
  ctx.fillStyle = col;
  ctx.font = 'bold ' + Math.floor(w * 0.3) + 'px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(c.slice(0, -1), x + 5, y + 4);
  ctx.font = Math.floor(w * 0.22) + 'px serif';
  ctx.fillText(DSUIT[suit], x + 5, y + 4 + w * 0.28);
  ctx.font = Math.floor(w * 0.46) + 'px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(DSUIT[suit], x + w / 2, y + h * 0.62);
}
MG.register('bg_durak', {
  start(seed) { return { logic: BGLogic.start('bg_durak', seed), seed, aiWait: 0.5 }; },
  stat(st) {
    const L = st.logic;
    return T('bgTrump') + ' ' + DSUIT[L.trump] + '  ·  ' + (L.deck.length) + '  ·  ' + bgTurnLabel(st);
  },
  tick(st, dt) {
    if (st.won || st.lost || st.drawGame || st.logic.turn !== 1) return;
    st.aiWait = (st.aiWait || 0.55) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.55;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const g = st.logic, hand = g.hands[0], n = hand.length;
    const short = L.w > L.h * 1.25;
    const cw = Math.min(74, Math.max(40, (L.w - 24) / Math.max(6, n + 1)));
    const ch = cw * 1.4;
    const mid = short ? L.h * 0.36 : L.h * 0.38;
    // opponent
    ctx.fillStyle = '#d8cbb4'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(T('bgOpp') + ' — ' + g.hands[1].length + '   ·   ' + bgTurnLabel(st), L.w / 2, 22);
    const ocw = Math.min(40, L.w / Math.max(8, g.hands[1].length + 2));
    const ox0 = (L.w - g.hands[1].length * (ocw + 4)) / 2;
    for (let i = 0; i < g.hands[1].length; i++) dDrawCard(ctx, ox0 + i * (ocw + 4), 28, ocw, ocw * 1.3, null, 0);

    // Deck sits on top of a face-up trump that peeks out to the left
    const dw = cw * 0.85, dh = ch * 0.85;
    const inset = dh * 0.58;
    const deckX = 12 + inset, deckY = mid - dh * 0.35;
    if (g.trumpCard) {
      ctx.save();
      ctx.translate(deckX + 4, deckY + dh * 0.5);
      ctx.rotate(-Math.PI / 2);
      dDrawCard(ctx, -dh * 0.5, -dw * 0.38, dh, dw * 0.76, g.trumpCard, 1);
      ctx.restore();
    }
    const pile = g.deck.length ? Math.min(4, Math.max(1, Math.ceil(g.deck.length / 9))) : 0;
    for (let i = 0; i < pile; i++) dDrawCard(ctx, deckX + 8 + i * 2, deckY - i * 2, dw, dh, null, 0);
    if (!pile && g.trumpCard) {
      ctx.fillStyle = DCOL[g.trump] || '#141414';
      ctx.font = 'bold 18px serif'; ctx.textAlign = 'left';
      ctx.fillText(DSUIT[g.trump], deckX + 12, deckY + dh + 8);
    }
    ctx.fillStyle = '#e8c878'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(String(g.deck.length), deckX + 10, deckY + dh + 14);

    // Table attack / defence pairs
    const pairs = g.table.length;
    const tScale = pairs > 4 ? 0.82 : 1;
    const tcw = cw * tScale, tch = ch * tScale;
    const span = pairs * (tcw + 22);
    const tx0 = Math.max(deckX + dw + 28, (L.w - span) / 2);
    g.table.forEach((p, i) => {
      const x = tx0 + i * (tcw + 22), y = mid - tch * 0.2;
      ctx.fillStyle = 'rgba(20,14,8,0.35)';
      mgRound(ctx, x - 6, y - 8, tcw + 28, tch + 28, 8); ctx.fill();
      dDrawCard(ctx, x, y, tcw, tch, p.a, 1);
      if (p.d) dDrawCard(ctx, x + 14, y + 16, tcw, tch, p.d, 1);
    });

    // Action buttons — reserved strip above the hand
    const legal = g.turn === 0 ? BGLogic.legal(g) : [];
    const acts = [];
    if (legal.some(m => m.t === 'take')) acts.push({ t: 'take', lab: T('bgTake') });
    if (legal.some(m => m.t === 'bito')) acts.push({ t: 'bito', lab: T('bgBito') });
    if (legal.some(m => m.t === 'done')) acts.push({ t: 'done', lab: T('bgPass') });
    const bh = 46, bw = Math.min(120, Math.max(88, L.w * 0.2));
    const hy = L.h - ch - 12;
    const ay = hy - bh - 10;
    st.acts = [];
    if (acts.length) {
      const total = acts.length * (bw + 10) - 10;
      const ax0 = (L.w - total) / 2;
      acts.forEach((a, i) => {
        const x = ax0 + i * (bw + 10);
        mgRound(ctx, x, ay, bw, bh, 8);
        ctx.fillStyle = '#4a3420'; ctx.fill();
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#e8b45a'; ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(a.lab, x + bw / 2, ay + bh / 2);
        st.acts.push({ x, y: ay, w: bw, h: bh, t: a.t });
      });
    }

    // Hand
    const hx0 = (L.w - n * (cw + 6) + 6) / 2;
    st.handFit = { x: hx0, y: hy, w: cw + 6, h: ch, cw, ch };
    const playable = new Set(legal.filter(m => m.c).map(m => m.c));
    hand.forEach((c, i) => {
      const x = hx0 + i * (cw + 6);
      if (playable.has(c)) { ctx.fillStyle = 'rgba(232,180,90,0.4)'; ctx.fillRect(x - 2, hy - 6, cw + 4, ch + 8); }
      dDrawCard(ctx, x, hy, cw, ch, c, 1);
    });
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    if (st.acts) for (const a of st.acts) {
      if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
        const mv = BGLogic.legal(st.logic).find(m => m.t === a.t);
        if (mv) { BGLogic.apply(st.logic, mv); MG.bump(1); bgSyncEnd(st); }
        return;
      }
    }
    const f = st.handFit; if (!f || y < f.y) return;
    const i = Math.floor((x - f.x) / f.w);
    if (i < 0 || i >= st.logic.hands[0].length) return;
    const c = st.logic.hands[0][i];
    const mv = BGLogic.legal(st.logic).find(m => m.c === c);
    if (!mv) { MG.bump(0); return; }
    BGLogic.apply(st.logic, mv); MG.bump(1); bgSyncEnd(st);
  }
});

// -------------------- Long nardy --------------------
// Display map (logic indices unchanged): both sides move counter-clockwise.
// Top, left→right:    12 13 14 15 16 17 | 18 19 20 21 22 23   (P0 head = 23, top-right)
// Bottom, left→right: 11 10  9  8  7  6 |  5  4  3  2  1  0   (P1 head = 11, bottom-left)
MG.register('bg_nardy', {
  start(seed) { return { logic: BGLogic.start('bg_nardy', seed), seed, sel: null, aiWait: 0.02 }; },
  stat(st) {
    const d = st.logic.needRoll ? '—' : (st.logic.dice[0] + ' / ' + st.logic.dice[1] + (st.logic.leftDice && st.logic.leftDice.length ? '  (' + st.logic.leftDice.join(',') + ')' : ''));
    return T('bgYou') + ' ' + st.logic.off[0] + '  ·  ' + T('bgOpp') + ' ' + st.logic.off[1] + '  ·  ' + d + '  ·  ' + bgTurnLabel(st);
  },
  tick(st, dt) {
    if (st.won || st.lost || st.drawGame) return;
    if (st.logic.needRoll) {
      st.aiWait = (st.aiWait || 0.35) - dt;
      if (st.aiWait > 0) return; st.aiWait = 0.4;
      BGLogic.apply(st.logic, { t: 'roll' }, st.seed + st.logic.moves * 3);
      ev && ev('click');
      bgSyncEnd(st);
      return;
    }
    if (st.logic.turn !== 1) return;
    st.aiWait = (st.aiWait || 0.35) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.35;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv, st.seed); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const short = L.w > L.h * 1.25;
    const padX = short ? 16 : 22, padTop = short ? 20 : 26, padBot = short ? 8 : 10;
    const boardW = L.w - padX * 2, boardH = L.h - padTop - padBot;
    const x0 = padX, y0 = padTop;
    const bar = Math.max(36, Math.min(52, boardW * 0.08));
    const colW = (boardW - bar) / 12, rowH = boardH / 2;
    st.geom = { x0, y0, colW, rowH, bar, boardW, boardH };
    const geomOf = (idx) => {
      let col, top;
      if (idx >= 12) { col = idx - 12; top = 1; }      // top L→R: 12..23
      else { col = 11 - idx; top = 0; }                // bottom L→R: 11..0
      const x = x0 + (col >= 6 ? col * colW + bar : col * colW);
      const y = top ? y0 : y0 + rowH;
      return { x, y, top, col };
    };
    st.geomOf = geomOf;
    st.colW = colW; st.rowH = rowH; st.x0 = x0; st.y0 = y0;

    // wood board
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x0 - 6, y0 - 6, boardW + 12, boardH + 12);
    ctx.fillStyle = '#3a2414'; ctx.fillRect(x0, y0, boardW, boardH);
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x0 + 6 * colW, y0, bar, boardH);

    const legal = (!st.logic.needRoll && st.logic.turn === 0) ? BGLogic.legal(st.logic).filter(m => m.t === 'step') : [];
    const canFrom = {}, canTo = {};
    for (const m of legal) {
      canFrom[m.fromN] = 1;
      if (!st.sel || st.sel === m.fromN) canTo[m.destN] = m;
    }
    st.canTo = canTo; st.legal = legal; st.canFrom = canFrom;

    for (let idx = 0; idx < 24; idx++) {
      const g = geomOf(idx);
      const w = colW - 2;
      ctx.beginPath();
      if (g.top) { ctx.moveTo(g.x + 1, g.y); ctx.lineTo(g.x + w / 2, g.y + rowH - 6); ctx.lineTo(g.x + w, g.y); }
      else { ctx.moveTo(g.x + 1, g.y + rowH); ctx.lineTo(g.x + w / 2, g.y + 6); ctx.lineTo(g.x + w, g.y + rowH); }
      ctx.closePath();
      ctx.fillStyle = (idx % 2) ? '#8a5a32' : '#d4b078';
      ctx.fill();
      const nP0 = idx + 1;
      if (canTo[nP0]) {
        ctx.fillStyle = 'rgba(232,180,90,0.55)';
        ctx.fill();
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 3; ctx.stroke();
      } else if (canFrom[nP0] && !st.sel) {
        ctx.fillStyle = 'rgba(232,180,90,0.28)';
        ctx.fill();
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      if (st.sel === nP0) {
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    // Fan-stack inside the triangle; badge when count > 5
    const maxShow = 5;
    const chkR = Math.min(colW * 0.34, (rowH * 0.68) / (maxShow * 1.72));
    const xMin = x0 + chkR + 2, xMax = x0 + boardW - chkR - 2;
    const yMin = y0 + chkR + 2, yMax = y0 + boardH - chkR - 2;
    const drawStack = (idx, p, n) => {
      const g = geomOf(idx);
      const show = Math.min(n, maxShow);
      for (let k = 0; k < show; k++) {
        const along = 8 + k * (chkR * 1.72);
        const t = Math.min(0.85, along / rowH);
        const half = (colW / 2 - 2) * (1 - t * 0.85);
        const fan = (k % 2 ? 1 : -1) * Math.min(chkR * 0.12, Math.max(0, half - chkR));
        const cx = Math.max(xMin, Math.min(xMax, g.x + colW / 2 + fan));
        const cy = Math.max(yMin, Math.min(yMax, g.top ? (g.y + along) : (g.y + rowH - along)));
        ctx.beginPath(); ctx.arc(cx, cy, chkR, 0, Math.PI * 2);
        ctx.fillStyle = p === 0 ? '#f2e6cf' : '#1e1814';
        ctx.fill();
        ctx.strokeStyle = p === 0 ? '#3a2a18' : '#e0d0b0';
        ctx.lineWidth = 1.6; ctx.stroke();
        if (k === show - 1 && n > 5) {
          ctx.fillStyle = p === 0 ? '#3a2a18' : '#f2e6cf';
          ctx.font = 'bold ' + Math.max(10, Math.floor(chkR * 0.95)) + 'px sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(n), cx, cy);
        }
      }
    };
    for (let idx = 0; idx < 24; idx++) {
      const a = st.logic.pts[idx][0], b = st.logic.pts[idx][1];
      if (a) drawStack(idx, 0, a);
      if (b) drawStack(idx, 1, b);
    }

    // Off counts
    ctx.fillStyle = '#e8b45a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(T('bgYou') + ' ' + st.logic.off[0], x0 + boardW * 0.25, y0 - 4);
    ctx.fillText(T('bgOpp') + ' ' + st.logic.off[1], x0 + boardW * 0.75, y0 - 4);
    ctx.fillText(bgTurnLabel(st), x0 + boardW / 2, y0 - 4);

    // Bear-off tray (P0 home is bottom-right)
    if (st.sel && canTo[0]) {
      const bx = x0 + boardW - 4, by = y0 + rowH + 8, bw = 8, bh = rowH - 16;
      ctx.fillStyle = 'rgba(232,180,90,0.5)';
      ctx.fillRect(bx, by, bw, bh);
      st.bearOff = { x: bx - 8, y: by, w: bw + 16, h: bh };
    } else st.bearOff = null;

    // Dice in the bar
    const dice = st.logic.needRoll ? [0, 0] : (st.logic.dice || [0, 0]);
    const left = st.logic.leftDice || [];
    const ds = Math.min(22, bar - 10);
    const dx = x0 + 6 * colW + (bar - ds) / 2;
    const midY = y0 + boardH / 2;
    const used0 = !st.logic.needRoll && left.filter(v => v === dice[0]).length < (dice[0] === dice[1] ? 2 : 1);
    // actually leftover is the remaining dice; light a die if its value is still in leftDice
    const countLeft = (v) => left.filter(x => x === v).length;
    const d0lit = st.logic.needRoll ? 0 : countLeft(dice[0]) > 0;
    const d1lit = st.logic.needRoll ? 0 : (dice[0] === dice[1] ? countLeft(dice[1]) > 1 : countLeft(dice[1]) > 0) || (dice[0] === dice[1] && countLeft(dice[0]) > 0 && dice[0] !== 0);
    // simpler: highlight first N leftover dice matching the pair
    const show = (dice[0] === dice[1] && dice[0]) ? [dice[0], dice[0], dice[0], dice[0]] : [dice[0], dice[1]];
    const nShow = (dice[0] === dice[1] && dice[0] && left.length) ? 4 : 2;
    const gap = ds + 6;
    const stackH = nShow * gap - 6;
    let dy = midY - stackH / 2;
    for (let i = 0; i < nShow; i++) {
      const val = show[i] || 0;
      const lit = st.logic.needRoll ? false : (i < left.length);
      if (val) drawDie(ctx, dx, dy, ds, val, lit);
      else {
        mgRound(ctx, dx, dy, ds, ds, 4);
        ctx.fillStyle = '#5a4a3a'; ctx.fill();
        ctx.strokeStyle = '#2a1c10'; ctx.stroke();
      }
      dy += gap;
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0 || st.logic.needRoll) return;
    const geo = st.geomOf; if (!geo) return;
    const colW = st.colW, rowH = st.rowH;
    if (st.sel && st.canTo && st.canTo[0] && st.bearOff &&
        x >= st.bearOff.x && x <= st.bearOff.x + st.bearOff.w && y >= st.bearOff.y && y <= st.bearOff.y + st.bearOff.h) {
      BGLogic.apply(st.logic, st.canTo[0], st.seed); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    let hit = -1;
    for (let idx = 0; idx < 24; idx++) {
      const g = geo(idx);
      if (x >= g.x && x <= g.x + colW && y >= g.y && y <= g.y + rowH) hit = idx;
    }
    const legal = st.legal || [];
    if (hit < 0) { st.sel = null; return; }
    const pointN = hit + 1;
    if (st.sel && st.canTo && st.canTo[pointN]) {
      BGLogic.apply(st.logic, st.canTo[pointN], st.seed); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    if (legal.some(m => m.fromN === pointN)) { st.sel = pointN; ev && ev('click'); }
    else { st.sel = null; if (st.logic.pts[hit][0]) MG.bump(0); }
  }
});

// -------------------- Domino --------------------
function dmTile(ctx, x, y, w, h, tile, rot) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  if (rot) ctx.rotate(Math.PI / 2);
  const tw = rot ? h : w, th = rot ? w : h;
  // draw in unrotated local? we already rotated so use w,h as horizontal tile
  const W = rot ? h : w, H = rot ? w : h;
  mgRound(ctx, -W / 2, -H / 2, W, H, 4);
  ctx.fillStyle = '#f2ece0'; ctx.fill();
  ctx.strokeStyle = '#2a1c10'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -H / 2 + 3); ctx.lineTo(0, H / 2 - 3); ctx.stroke();
  const pip = (px, py) => { ctx.beginPath(); ctx.arc(px, py, Math.max(2, W * 0.06), 0, Math.PI * 2); ctx.fill(); };
  const drawPips = (val, ox) => {
    ctx.fillStyle = '#1a1410';
    const spots = {
      0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
      4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
      6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]
    }[val] || [];
    for (const [dx, dy] of spots) pip(ox + dx * W * 0.14, dy * H * 0.28);
  };
  drawPips(tile[0], -W * 0.25); drawPips(tile[1], W * 0.25);
  ctx.restore();
}
MG.register('bg_domino', {
  start(seed) { return { logic: BGLogic.start('bg_domino', seed), seed, sel: null, aiWait: 0.4 }; },
  stat(st) { return T('bgYou') + ' ' + st.logic.hands[0].length + '  ·  ' + T('bgOpp') + ' ' + st.logic.hands[1].length + '  ·  ' + st.logic.bone.length + '  ·  ' + bgTurnLabel(st); },
  tick(st, dt) {
    if (st.won || st.lost || st.drawGame || st.logic.turn !== 1) return;
    st.aiWait = (st.aiWait || 0.45) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.4;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const g = st.logic;
    const handReserve = Math.min(70, L.h * 0.22) + 64;
    const chainH = Math.max(60, L.h - handReserve - 40);
    let tw = Math.min(56, Math.max(32, L.w / 10)), th = tw * 0.5;
    const n = g.chain.length, gap = 4;
    const cols = Math.max(1, Math.floor((L.w - 24) / (tw + gap)));
    const rows = Math.max(1, Math.ceil(Math.max(1, n) / cols));
    if (rows * (th + 8) > chainH && n) {
      const scale = chainH / (rows * (th + 8));
      tw = Math.max(28, tw * scale); th = tw * 0.5;
    }
    const tileW = tw, tileH = th;
    let x = 16, y = 40, rowH = tileH + 8;
    st.ends = {};
    g.chain.forEach((t, i) => {
      if (x + tileW > L.w - 16) { x = 16; y += rowH; }
      const isD = t[0] === t[1];
      dmTile(ctx, x, y, isD ? tileH : tileW, isD ? tileW : tileH, t, isD);
      if (i === 0) st.ends.L = { x, y, w: tileW, h: tileH };
      if (i === n - 1) st.ends.R = { x, y, w: tileW, h: tileH };
      x += tileW + gap;
    });
    ctx.fillStyle = '#d8cbb4'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T('bgOpp') + ' ×' + g.hands[1].length + '   ·   ' + g.bone.length + '   ·   ' + bgTurnLabel(st), L.w / 2, 22);
    // hand
    const hand = g.hands[0], hw = Math.min(70, (L.w - 20) / Math.max(7, hand.length));
    const hh = hw * 0.5, hy = L.h - hh - 16, hx0 = (L.w - hand.length * (hw + 6) + 6) / 2;
    st.handFit = { x: hx0, y: hy, w: hw + 6, h: hh + 8, tw: hw, th: hh };
    const legal = g.turn === 0 ? BGLogic.legal(g) : [];
    const can = new Set(legal.filter(m => m.t === 'play').map(m => m.tile[0] + ':' + m.tile[1]));
    st.legal = legal;
    hand.forEach((t, i) => {
      const x = hx0 + i * (hw + 6);
      if (can.has(t[0] + ':' + t[1]) || can.has(t[1] + ':' + t[0])) {
        ctx.fillStyle = 'rgba(232,180,90,0.3)'; ctx.fillRect(x - 3, hy - 4, hw + 6, hh + 8);
      }
      if (st.sel && st.sel[0] === t[0] && st.sel[1] === t[1]) {
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 3; ctx.strokeRect(x - 3, hy - 4, hw + 6, hh + 8);
      }
      dmTile(ctx, x, hy, hw, hh, t, 0);
    });
    // draw/pass button if needed
    const extra = legal.find(m => m.t === 'draw' || m.t === 'pass');
    st.act = null;
    if (extra) {
      const lab = extra.t === 'draw' ? (T('mgAgain') === 'Again' ? 'Draw' : 'Взять') : T('bgPass');
      // use bgPass / a dedicated - we have no bgDrawTile. Use bgPass or a literal via existing keys: mgRestart no. I'll use bgPass for pass and 'draw' via bgTake? Better add nothing - use bgPass and for draw use a string from T if we have... we don't have bgDraw. Use T('bgTake') for draw from boneyard? Confusing with durak. I'll paint " +" 
      const lab2 = extra.t === 'draw' ? '+' + g.bone.length : T('bgPass');
      const bx = L.w - 88, by = hy - 52;
      mgRound(ctx, bx, by, 72, 40, 6);
      ctx.fillStyle = '#3a2c1c'; ctx.fill(); ctx.strokeStyle = '#c4a06a'; ctx.stroke();
      ctx.fillStyle = '#e8b45a'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lab2, bx + 36, by + 20);
      st.act = { x: bx, y: by, w: 72, h: 40, mv: extra };
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    if (st.act && x >= st.act.x && x <= st.act.x + st.act.w && y >= st.act.y && y <= st.act.y + st.act.h) {
      BGLogic.apply(st.logic, st.act.mv); MG.bump(1); bgSyncEnd(st); return;
    }
    const f = st.handFit; if (!f) return;
    if (y >= f.y) {
      const i = Math.floor((x - f.x) / f.w);
      if (i < 0 || i >= st.logic.hands[0].length) return;
      const t = st.logic.hands[0][i];
      const opts = (st.legal || []).filter(m => m.t === 'play' && m.tile[0] === t[0] && m.tile[1] === t[1]);
      if (!opts.length) { MG.bump(0); return; }
      if (opts.length === 1) { BGLogic.apply(st.logic, opts[0]); st.sel = null; MG.bump(1); bgSyncEnd(st); return; }
      st.sel = t; ev && ev('click'); return;
    }
    // tap an end to place selected tile
    if (st.sel && st.ends) {
      for (const end of ['L', 'R']) {
        const e = st.ends[end]; if (!e) continue;
        if (x >= e.x - 8 && x <= e.x + e.w + 8 && y >= e.y - 8 && y <= e.y + e.h + 8) {
          const mv = (st.legal || []).find(m => m.t === 'play' && m.end === end && m.tile[0] === st.sel[0] && m.tile[1] === st.sel[1]);
          if (mv) { BGLogic.apply(st.logic, mv); st.sel = null; MG.bump(1); bgSyncEnd(st); return; }
        }
      }
    }
  }
});
