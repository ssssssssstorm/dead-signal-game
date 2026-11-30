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
function bgBoardFit(n, L, extraB) {
  const pad = Math.max(10, Math.min(L.w, L.h) * 0.06);
  const bot = extraB || 0;
  return mgFit(n, n, { w: L.w, h: L.h - bot, dpr: L.dpr }, pad);
}

// -------------------- Checkers --------------------
MG.register('bg_checkers', {
  start(seed) { return { logic: BGLogic.start('bg_checkers', seed), seed, sel: null, aiWait: 0.4 }; },
  stat: bgTurnLabel,
  tick(st, dt) { if (st.logic.turn === 1 && !st.won && !st.lost) { st.aiWait = (st.aiWait || 0.45) - dt; if (st.aiWait <= 0) { st.aiWait = 0.45; const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13); if (mv) { BGLogic.apply(st.logic, mv); ev && ev('mgmove'); bgSyncEnd(st); } } } },
  draw(ctx, st, L) {
    const f = bgBoardFit(8, L); st.fit = f;
    const moves = st.logic.turn === 0 ? BGLogic.legal(st.logic) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) dests[m.path[m.path.length - 1].r + ',' + m.path[m.path.length - 1].c] = m;
    st.dests = dests;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      ctx.fillStyle = (r + c) % 2 ? '#6a4a2a' : '#e8d4a8';
      ctx.fillRect(x, y, f.ts, f.ts);
      if (dests[r + ',' + c]) { ctx.fillStyle = 'rgba(232,180,90,0.4)'; ctx.fillRect(x, y, f.ts, f.ts); }
      const v = st.logic.b[r][c];
      if (!v) continue;
      const cx = x + f.ts / 2, cy = y + f.ts / 2, rad = f.ts * 0.36;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = v > 0 ? '#f0e6d0' : '#2a2420';
      ctx.fill();
      ctx.strokeStyle = (st.sel && st.sel[0] === r && st.sel[1] === c) ? '#e8b45a' : (v > 0 ? '#6a5030' : '#e8d4a8');
      ctx.lineWidth = 2; ctx.stroke();
      if (Math.abs(v) === 2) {
        ctx.beginPath(); ctx.arc(cx, cy, rad * 0.45, 0, Math.PI * 2);
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2; ctx.stroke();
      }
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 8 || c >= 8) return;
    if (st.dests && st.dests[r + ',' + c]) {
      BGLogic.apply(st.logic, st.dests[r + ',' + c]);
      st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    const v = st.logic.b[r][c];
    if (v > 0) { st.sel = [r, c]; ev && ev('click'); }
    else { st.sel = null; }
  }
});

// -------------------- Chess --------------------
const CHG = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
MG.register('bg_chess', {
  start(seed) { return { logic: BGLogic.start('bg_chess', seed), seed, sel: null, promo: null, aiWait: 0.4 }; },
  stat: bgTurnLabel,
  tick(st, dt) {
    if (st.promo || st.won || st.lost || st.drawGame) return;
    if (st.logic.turn !== 1) return;
    st.aiWait = (st.aiWait || 0.5) - dt;
    if (st.aiWait > 0) return;
    st.aiWait = 0.5;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const promoH = st.promo ? Math.max(48, L.h * 0.12) : 0;
    const f = bgBoardFit(8, L, promoH); st.fit = f;
    const moves = (!st.promo && st.logic.turn === 0) ? BGLogic.legal(st.logic) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) dests[m.r2 + ',' + m.c2] = dests[m.r2 + ',' + m.c2] || [];
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) dests[m.r2 + ',' + m.c2].push(m);
    st.dests = dests;
    ctx.font = Math.floor(f.ts * 0.72) + 'px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      ctx.fillStyle = (r + c) % 2 ? '#769656' : '#eeeed2';
      ctx.fillRect(x, y, f.ts, f.ts);
      if (st.sel && st.sel[0] === r && st.sel[1] === c) { ctx.fillStyle = 'rgba(232,180,90,0.45)'; ctx.fillRect(x, y, f.ts, f.ts); }
      if (dests[r + ',' + c]) { ctx.fillStyle = 'rgba(40,80,40,0.35)'; ctx.beginPath(); ctx.arc(x + f.ts / 2, y + f.ts / 2, f.ts * 0.16, 0, Math.PI * 2); ctx.fill(); }
      const p = st.logic.b[r][c];
      if (p) {
        const white = p === p.toUpperCase();
        const gch = CHG[p] || p;
        const cx = x + f.ts / 2, cy = y + f.ts / 2 + 2;
        ctx.lineJoin = 'round';
        ctx.lineWidth = Math.max(2, f.ts * 0.06);
        ctx.strokeStyle = white ? '#1a1410' : '#e8dcc0';
        ctx.fillStyle = white ? '#f4f0e4' : '#1a1410';
        ctx.strokeText(gch, cx, cy);
        ctx.fillText(gch, cx, cy);
      }
    }
    if (st.promo) {
      const opts = ['Q', 'R', 'B', 'N'], labs = [T('bgQueen'), T('bgRook'), T('bgBishop'), T('bgKnight')];
      const pw = Math.min(L.w * 0.9, f.ts * 8), ps = pw / 4, px = (L.w - pw) / 2, py = L.h - promoH + 6;
      st.promoFit = { x: px, y: py, s: ps, h: promoH - 10 };
      ctx.fillStyle = 'rgba(20,14,8,0.8)'; ctx.fillRect(0, py - 6, L.w, promoH + 6);
      ctx.font = '14px sans-serif'; ctx.fillStyle = '#e8b45a'; ctx.fillText(T('bgPromo'), L.w / 2, py + 8);
      ctx.font = Math.floor(ps * 0.45) + 'px serif';
      for (let i = 0; i < 4; i++) {
        mgRound(ctx, px + i * ps + 6, py + 16, ps - 12, promoH - 28, 6);
        ctx.fillStyle = '#3a2c1c'; ctx.fill(); ctx.strokeStyle = '#c4a06a'; ctx.stroke();
        ctx.fillStyle = '#f4f0e4'; ctx.fillText(CHG[opts[i]], px + i * ps + ps / 2, py + promoH / 2 + 4);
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
      BGLogic.apply(st.logic, mv); st.promo = null; MG.bump(1); bgSyncEnd(st); return;
    }
    if (st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 8 || c >= 8) return;
    if (st.dests && st.dests[r + ',' + c]) {
      const list = st.dests[r + ',' + c];
      const promo = list.filter(m => typeof m.flags === 'string' && 'QRBN'.indexOf(m.flags) >= 0);
      if (promo.length) { st.promo = promo[0]; ev && ev('click'); return; }
      BGLogic.apply(st.logic, list[0]); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    const p = st.logic.b[r][c];
    if (p && p === p.toUpperCase()) { st.sel = [r, c]; ev && ev('click'); } else st.sel = null;
  }
});

// -------------------- TTT --------------------
MG.register('bg_ttt', {
  start(seed) { return { logic: BGLogic.start('bg_ttt', seed), seed, aiWait: 0.35 }; },
  stat: bgTurnLabel,
  tick(st, dt) {
    if (st.logic.turn !== 1 || st.won || st.lost || st.drawGame) return;
    st.aiWait = (st.aiWait || 0.35) - dt;
    if (st.aiWait > 0) return; st.aiWait = 0.35;
    const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
    if (mv) { BGLogic.apply(st.logic, mv); ev && ev('mgmove'); bgSyncEnd(st); }
  },
  draw(ctx, st, L) {
    const f = bgBoardFit(3, L); st.fit = f;
    ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 4;
    for (let i = 1; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(f.x + i * f.ts, f.y); ctx.lineTo(f.x + i * f.ts, f.y + f.bh); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(f.x, f.y + i * f.ts); ctx.lineTo(f.x + f.bw, f.y + i * f.ts); ctx.stroke();
    }
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const r = (i / 3) | 0, c = i % 3, cx = f.x + (c + 0.5) * f.ts, cy = f.y + (r + 0.5) * f.ts, s = f.ts * 0.28;
      const v = st.logic.b[i];
      if (v === 'X') { ctx.strokeStyle = '#e8b45a'; ctx.beginPath(); ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx + s, cy + s); ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx - s, cy + s); ctx.stroke(); }
      else if (v === 'O') { ctx.strokeStyle = '#d06050'; ctx.beginPath(); ctx.arc(cx, cy, s, 0, Math.PI * 2); ctx.stroke(); }
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    const f = st.fit, { r, c } = mgCell(f, x, y);
    if (r < 0 || c < 0 || r >= 3 || c >= 3) return;
    const i = r * 3 + c;
    const mv = BGLogic.legal(st.logic).find(m => m.i === i);
    if (!mv) { MG.bump(0); return; }
    BGLogic.apply(st.logic, mv); MG.bump(1); bgSyncEnd(st);
  }
});

// -------------------- RPS --------------------
MG.register('bg_rps', {
  start(seed) { return { logic: BGLogic.start('bg_rps', seed), seed, pending: null, reveal: 0, last: null, aiWait: 0 }; },
  stat(st) { return T('bgScore') + ' ' + st.logic.score[0] + ':' + st.logic.score[1]; },
  tick(st, dt) {
    if (st.reveal > 0) {
      st.reveal -= dt;
      if (st.reveal <= 0) {
        st.reveal = 0;
        if (st.pending) {
          // already applied both? we apply player, then AI in same click
        }
        bgSyncEnd(st);
      }
    }
  },
  draw(ctx, st, L) {
    const ids = ['R', 'P', 'S'], labs = [T('bgRock'), T('bgPaper'), T('bgScissors')];
    const glyph = { R: '✊', P: '✋', S: '✌' };
    ctx.fillStyle = '#e8b45a';
    ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T('bgScore') + ' ' + st.logic.score[0] + ' : ' + st.logic.score[1], L.w / 2, 36);
    const last = st.logic.hist[st.logic.hist.length - 1];
    if (last) {
      ctx.font = '48px serif';
      ctx.fillText(glyph[last.a] + '  vs  ' + glyph[last.b], L.w / 2, L.h * 0.32);
    } else {
      ctx.fillStyle = '#d8cbb4'; ctx.font = '16px sans-serif';
      ctx.fillText(T('bg_rps_r'), L.w / 2, L.h * 0.3);
    }
    const bw = Math.min(120, L.w / 3 - 12), bh = Math.max(64, Math.min(88, L.h * 0.22));
    const total = ids.length * (bw + 10) - 10, x0 = (L.w - total) / 2, y = L.h - bh - 24;
    st.btns = { x0, y, bw, bh, gap: 10 };
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (bw + 10);
      mgRound(ctx, x, y, bw, bh, 8);
      ctx.fillStyle = '#3a2c1c'; ctx.fill();
      ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '28px serif'; ctx.fillStyle = '#f2e6cf';
      ctx.fillText(glyph[ids[i]], x + bw / 2, y + bh * 0.42);
      ctx.font = '13px sans-serif'; ctx.fillText(labs[i], x + bw / 2, y + bh * 0.78);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0 || st.won || st.lost) return;
    const b = st.btns; if (!b || y < b.y || y > b.y + b.bh) return;
    const i = Math.floor((x - b.x0) / (b.bw + b.gap));
    if (i < 0 || i > 2) return;
    const c = ['R', 'P', 'S'][i];
    BGLogic.apply(st.logic, { c });
    // AI replies immediately
    if (st.logic.turn === 1 && !BGLogic.status(st.logic).over) {
      const mv = BGLogic.move(st.logic, 'ai', st.seed + st.logic.moves * 13);
      if (mv) BGLogic.apply(st.logic, mv);
    }
    MG.bump(1); bgSyncEnd(st);
  }
});

// -------------------- Durak --------------------
const DSUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
const DCOL = { s: '#d8d4cc', h: '#d06050', d: '#d06050', c: '#d8d4cc' };
function dCardLab(c) { return (c.slice(0, -1)) + DSUIT[c.slice(-1)]; }
function dDrawCard(ctx, x, y, w, h, c, up) {
  mgRound(ctx, x, y, w, h, 6);
  ctx.fillStyle = up ? '#f4efe4' : '#3a5a3a';
  ctx.fill();
  ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = 1.5; ctx.stroke();
  if (!up || !c) return;
  ctx.fillStyle = DCOL[c.slice(-1)] || '#222';
  ctx.font = 'bold ' + Math.floor(w * 0.28) + 'px sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText(dCardLab(c), x + 6, y + 5);
  ctx.font = Math.floor(w * 0.42) + 'px serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(DSUIT[c.slice(-1)], x + w / 2, y + h * 0.62);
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
    const cw = Math.min(74, Math.max(44, (L.w - 24) / Math.max(6, n + 1)));
    const ch = cw * 1.4;
    const tableY = 70, mid = L.h * 0.38;
    // opponent
    ctx.fillStyle = '#d8cbb4'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T('bgOpp') + ' — ' + g.hands[1].length, L.w / 2, 28);
    const ocw = Math.min(40, L.w / Math.max(8, g.hands[1].length + 2));
    const ox0 = (L.w - g.hands[1].length * (ocw + 4)) / 2;
    for (let i = 0; i < g.hands[1].length; i++) dDrawCard(ctx, ox0 + i * (ocw + 4), 36, ocw, ocw * 1.3, null, 0);
    // trump / deck
    dDrawCard(ctx, 16, mid - ch * 0.3, cw * 0.8, ch * 0.8, g.trumpCard, 1);
    ctx.fillStyle = '#e8c878'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(String(g.deck.length), 20, mid + ch * 0.55);
    // table
    const tx0 = (L.w - g.table.length * (cw + 18)) / 2;
    g.table.forEach((p, i) => {
      const x = tx0 + i * (cw + 18);
      dDrawCard(ctx, x, mid - ch * 0.15, cw, ch, p.a, 1);
      if (p.d) { ctx.save(); ctx.translate(8, 14); dDrawCard(ctx, x, mid - ch * 0.15, cw, ch, p.d, 1); ctx.restore(); }
    });
    // action buttons
    const acts = [];
    const legal = g.turn === 0 ? BGLogic.legal(g) : [];
    if (legal.some(m => m.t === 'bito')) acts.push({ t: 'bito', lab: T('bgBito') });
    if (legal.some(m => m.t === 'take')) acts.push({ t: 'take', lab: T('bgTake') });
    if (legal.some(m => m.t === 'done')) acts.push({ t: 'done', lab: T('bgPass') });
    const bh = 44, bw = 100, ax0 = L.w - 16 - acts.length * (bw + 8);
    const ay = L.h - ch - 64;
    st.acts = [];
    acts.forEach((a, i) => {
      const x = ax0 + i * (bw + 8);
      mgRound(ctx, x, ay, bw, bh, 6);
      ctx.fillStyle = '#3a2c1c'; ctx.fill(); ctx.strokeStyle = '#c4a06a'; ctx.stroke();
      ctx.fillStyle = '#e8b45a'; ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a.lab, x + bw / 2, ay + bh / 2);
      st.acts.push({ x, y: ay, w: bw, h: bh, t: a.t });
    });
    // hand
    const hx0 = (L.w - n * (cw + 6) + 6) / 2, hy = L.h - ch - 12;
    st.handFit = { x: hx0, y: hy, w: cw + 6, h: ch, cw, ch };
    const playable = new Set(legal.filter(m => m.c).map(m => m.c));
    hand.forEach((c, i) => {
      const x = hx0 + i * (cw + 6);
      if (playable.has(c)) { ctx.fillStyle = 'rgba(232,180,90,0.35)'; ctx.fillRect(x - 2, hy - 6, cw + 4, ch + 8); }
      dDrawCard(ctx, x, hy, cw, ch, c, 1);
    });
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    if (st.acts) for (const a of st.acts) if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
      BGLogic.apply(st.logic, { t: a.t }); MG.bump(1); bgSyncEnd(st); return;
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
function ndWorldIdx(p, viewFrom) {
  // draw board: 12 points on top (right to left), 12 on bottom (left to right) as standard backgammon.
  // Player 0 head is bottom-right (point 24 = index 23), moving left then up to the right? 
  // Standard: bottom right is 1 for white in short bg. For long nardy we'll put P0 head at bottom-right (index 23).
  return p;
}
MG.register('bg_nardy', {
  start(seed) { return { logic: BGLogic.start('bg_nardy', seed), seed, sel: null, aiWait: 0.4 }; },
  stat(st) {
    const d = st.logic.needRoll ? '—' : (st.logic.dice[0] + ' / ' + st.logic.dice[1] + (st.logic.leftDice && st.logic.leftDice.length ? '  (' + st.logic.leftDice.join(',') + ')' : ''));
    return T('bgYou') + ' ' + st.logic.off[0] + '  ·  ' + T('bgOpp') + ' ' + st.logic.off[1] + '  ·  ' + d + '  ·  ' + bgTurnLabel(st);
  },
  tick(st, dt) {
    if (st.won || st.lost || st.drawGame) return;
    // auto-roll for whoever needs it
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
    const pad = 22, boardW = L.w - pad * 2 - 10, boardH = L.h - pad * 2 - 24;
    const x0 = pad, y0 = pad + 10;
    const bar = 16;
    const colW = (boardW - bar) / 12, rowH = boardH / 2;
    st.geom = { x0, y0, colW, rowH, bar, boardW, boardH };
    // wood board
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x0 - 8, y0 - 8, boardW + 16, boardH + 16);
    ctx.fillStyle = '#3a2414'; ctx.fillRect(x0, y0, boardW, boardH);
    ctx.fillStyle = '#2a1a10'; ctx.fillRect(x0 + 6 * colW, y0, bar, boardH);
    const pointX = (idx) => {
      // idx 0..11 bottom left to right, 12..23 top right to left
      // Our P0 point n=1 is idx 0... wait P0 point 1 = index 0, should be bottom left? 
      // P0 moves 24→1 decreasing, head 24 = index 23.
      // Place index 0..11 on the bottom from left to right, 12..23 on top from left to right? 
      // Standard long nardy often: both heads at adjacent corners. P0 head (23) bottom-right, P1 head (11) top-right.
      if (idx < 12) return { x: x0 + idx * colW, y: y0 + rowH, dir: 1, i: idx };
      return { x: x0 + (idx - 12) * colW + (idx >= 18 ? bar : 0), y: y0, dir: -1, i: idx };
    };
    // Fix top half: 12-17 left of bar, 18-23 right of bar; bottom 0-5 left, 6-11 right
    const geomOf = (idx) => {
      let col, top;
      if (idx < 6) { col = idx; top = 0; }           // bottom left 0-5  (P0 points 1-6 home)
      else if (idx < 12) { col = idx; top = 0; }     // bottom right 6-11
      else if (idx < 18) { col = idx - 12; top = 1; } // top left 12-17
      else { col = idx - 12; top = 1; }               // top right 18-23
      const x = x0 + (col >= 6 ? col * colW + bar : col * colW);
      const y = top ? y0 : y0 + rowH;
      const dir = top ? 1 : -1; // checkers grow inward
      return { x, y, dir, top, col };
    };
    st.geomOf = geomOf;
    st.colW = colW; st.rowH = rowH; st.x0 = x0; st.y0 = y0;
    const legal = (!st.logic.needRoll && st.logic.turn === 0) ? BGLogic.legal(st.logic).filter(m => m.t === 'step') : [];
    const canFrom = {}, canTo = {};
    for (const m of legal) {
      canFrom[m.fromN] = 1;
      if (!st.sel || st.sel === m.fromN) canTo[m.destN] = m;
    }
    st.canTo = canTo; st.legal = legal;
    for (let idx = 0; idx < 24; idx++) {
      const g = geomOf(idx);
      ctx.beginPath();
      const w = colW - 2;
      if (g.top) { ctx.moveTo(g.x + 1, g.y); ctx.lineTo(g.x + w / 2, g.y + rowH - 8); ctx.lineTo(g.x + w, g.y); }
      else { ctx.moveTo(g.x + 1, g.y + rowH); ctx.lineTo(g.x + w / 2, g.y + 8); ctx.lineTo(g.x + w, g.y + rowH); }
      ctx.closePath();
      ctx.fillStyle = (idx % 2) ? '#8a5a32' : '#d4b078';
      ctx.fill();
    }
    const maxShow = 6;
    const chkR = Math.min(colW * 0.36, (rowH - 16) / (maxShow * 1.85));
    const drawStack = (idx, p, n) => {
      const g = geomOf(idx);
      const cx = g.x + colW / 2;
      const show = Math.min(n, maxShow);
      for (let k = 0; k < show; k++) {
        const cy = g.top ? (g.y + 10 + k * (chkR * 1.75)) : (g.y + rowH - 10 - k * (chkR * 1.75));
        ctx.beginPath(); ctx.arc(cx, cy, chkR, 0, Math.PI * 2);
        ctx.fillStyle = p === 0 ? '#f2e6cf' : '#2c241c';
        ctx.fill();
        ctx.strokeStyle = p === 0 ? '#6a5030' : '#c4a06a';
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      if (n > show) {
        const cy = g.top ? (g.y + 10 + (show - 1) * (chkR * 1.75)) : (g.y + rowH - 10 - (show - 1) * (chkR * 1.75));
        ctx.fillStyle = p === 0 ? '#3a2a18' : '#e8c878';
        ctx.font = 'bold ' + Math.max(10, Math.floor(chkR * 0.9)) + 'px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(n), cx, cy);
      }
    };
    for (let idx = 0; idx < 24; idx++) {
      const a = st.logic.pts[idx][0], b = st.logic.pts[idx][1];
      if (a) drawStack(idx, 0, a);
      if (b) drawStack(idx, 1, b);
      const nP0 = idx + 1; // P0 point number = idx+1
      if (st.sel === nP0) {
        const g = geomOf(idx);
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2;
        ctx.strokeRect(g.x + 1, g.top ? g.y : g.y + 4, colW - 2, rowH - 8);
      }
    }
    // off trays
    ctx.fillStyle = '#e8b45a'; ctx.font = '12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(T('bgYou') + ' ' + st.logic.off[0], x0 + boardW * 0.25, y0 - 2);
    ctx.fillText(T('bgOpp') + ' ' + st.logic.off[1], x0 + boardW * 0.75, y0 - 2);
    // highlight destinations including bear off (dest 0)
    if (st.sel && canTo[0]) {
      ctx.fillStyle = 'rgba(232,180,90,0.35)';
      ctx.fillRect(x0 + boardW + 2, y0 + rowH * 0.3, 12, rowH * 0.4);
    }
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0 || st.logic.needRoll) return;
    const L = st.logic, geo = st.geomOf; if (!geo) return;
    const colW = st.colW, rowH = st.rowH;
    let hit = -1;
    for (let idx = 0; idx < 24; idx++) {
      const g = geo(idx);
      if (x >= g.x && x <= g.x + colW && y >= (g.top ? g.y : g.y) && y <= g.y + rowH) hit = idx;
    }
    const legal = st.legal || [];
    // bear off click to the right edge
    if (st.sel && st.canTo && st.canTo[0] && x >= st.x0 + (st.geom && st.geom.boardW) - 4) {
      BGLogic.apply(st.logic, st.canTo[0], st.seed); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    if (hit < 0) { st.sel = null; return; }
    const pointN = hit + 1; // P0 numbering
    if (st.sel && st.canTo && st.canTo[pointN]) {
      BGLogic.apply(st.logic, st.canTo[pointN], st.seed); st.sel = null; MG.bump(1); bgSyncEnd(st); return;
    }
    if (legal.some(m => m.fromN === pointN)) { st.sel = pointN; ev && ev('click'); }
    else { st.sel = null; if (L.pts[hit][0]) MG.bump(0); }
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
    const tw = Math.min(56, Math.max(36, L.w / 10)), th = tw * 0.5;
    // chain
    const n = g.chain.length, gap = 4;
    const total = n * (th + gap); // vertical? tiles shown horizontal along a wrapping row
    const tileW = tw, tileH = th;
    let x = 16, y = 50, rowH = tileH + 8;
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
    ctx.fillText(T('bgOpp') + ' ×' + g.hands[1].length + '   ·   ' + g.bone.length, L.w / 2, 28);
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
