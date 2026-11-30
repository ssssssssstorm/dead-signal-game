'use strict';
// ===== Stage 3c: turn-based battle UI (Field Kit overlay) =====

const BT_CD_WIN = 2, BT_CD_LOSS = 1;

function btAlliesFromCards() {
  const out = [];
  if (typeof G === 'undefined') return out;
  const cards = G.cards || {};
  for (let i = 0; i < (typeof CARD_N === 'number' ? CARD_N : 6); i++) if (cards[i]) out.push(i);
  return out;
}

function btName(u) {
  if (!u) return '';
  if (typeof T === 'function') return T(u.key);
  return u.kind;
}

function btFloater(st, x, y, txt, col) {
  st.floaters = st.floaters || [];
  st.floaters.push({ x, y, txt: String(txt), col: col || '#f2e6cf', t: 0.95, vy: -30 });
}

function btFit(st, L) {
  const barH = Math.max(40, Math.min(52, L.h * 0.12));
  const btnH = Math.max(48, Math.min(64, L.h * 0.16));
  const fw = L.w - 12, fh = L.h - barH - btnH - 8;
  const sizeW = fw / (BattleLogic.COLS * 1.5 + 0.5);
  const sizeH = fh / (Math.sqrt(3) * (BattleLogic.ROWS + 0.5));
  const size = Math.max(10, Math.min(sizeW, sizeH) * 0.96);
  const gridW = size * (BattleLogic.COLS * 1.5 + 0.5);
  const gridH = size * Math.sqrt(3) * (BattleLogic.ROWS + 0.5);
  const ox = (L.w - gridW) / 2 + size;
  const oy = barH + 6 + (fh - gridH) / 2 + size * Math.sqrt(3) * 0.5;
  st.fit = { size, ox, oy, barH, btnH, fw, fh };
  return st.fit;
}
function btPix(st, q, r) {
  const f = st.fit, size = f.size;
  return { x: f.ox + size * 1.5 * q, y: f.oy + size * Math.sqrt(3) * (r + 0.5 * (q & 1)) };
}
function btHitHex(st, x, y) {
  const f = st.fit; if (!f) return null;
  let best = null, bd = f.size * 0.95;
  for (let q = 0; q < BattleLogic.COLS; q++) for (let r = 0; r < BattleLogic.ROWS; r++) {
    const p = btPix(st, q, r);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = { q, r }; }
  }
  return best;
}
function btHexPath(ctx, x, y, size) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 180 * (60 * i);
    const px = x + size * Math.cos(a), py = y + size * Math.sin(a);
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

function btDrawUnit(ctx, u, x, y, size, active) {
  const r = size * 0.55;
  const player = u.side === 0;
  ctx.beginPath(); ctx.arc(x, y - 2, r, 0, Math.PI * 2);
  ctx.fillStyle = player ? '#3d5a8a' : '#7a2e28';
  if (u.kind === 'hero') ctx.fillStyle = '#3a6a40';
  ctx.fill();
  ctx.strokeStyle = active ? '#e8b45a' : (player ? '#c8d8f0' : '#f0c0b8');
  ctx.lineWidth = active ? 3 : 1.6; ctx.stroke();
  ctx.fillStyle = '#f4eee0';
  ctx.font = 'bold ' + Math.max(8, Math.floor(size * 0.42)) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const glyph = ({
    hero: '★', ace: 'A', two: '2', three: '3', jack: 'J', queen: 'Q', king: 'K',
    raider: 'R', shooter: '弓', brute: 'B', mutant: 'M', hound: 'D', sniper: 'S', leader: 'L'
  })[u.kind] || u.kind[0].toUpperCase();
  // Prefer latin glyphs that always render
  const g2 = ({
    hero: '★', ace: 'A', two: '2', three: '3', jack: 'J', queen: 'Q', king: 'K',
    raider: 'R', shooter: 'Y', brute: 'B', mutant: 'M', hound: 'D', sniper: 'S', leader: 'L'
  })[u.kind] || '?';
  ctx.fillText(g2, x, y - 2);
  // HP bar + numbers
  const bw = size * 1.15, bh = Math.max(5, size * 0.16);
  const bx = x - bw / 2, by = y + r * 0.85;
  ctx.fillStyle = '#1a1410'; ctx.fillRect(bx, by, bw, bh + 1);
  const fhp = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = fhp > 0.5 ? '#5aaa4a' : (fhp > 0.25 ? '#d4a040' : '#c43028');
  ctx.fillRect(bx, by, bw * fhp, bh);
  ctx.fillStyle = '#f2e6cf';
  ctx.font = 'bold ' + Math.max(8, Math.floor(size * 0.28)) + 'px sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(String(u.hp), x, by + bh + 1);
  if (u.defending) {
    ctx.strokeStyle = '#8ec8f0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 2, r + 3, 0, Math.PI * 2); ctx.stroke();
  }
}

function btWinText(st, rw) {
  const r = rw || btReward(st);
  let lootLab = '';
  if (r.lootId && typeof ITEMS !== 'undefined' && ITEMS[r.lootId] && typeof NM === 'function') lootLab = ' · ' + NM(ITEMS[r.lootId]);
  else if (r.lootId) lootLab = ' · ' + r.lootId;
  return T('btWinPay') + ' ' + r.coins + ' ' + T('bgCoins') + lootLab;
}
function btReward(st) {
  const n = (st.logic && st.logic.nAllies) || 0;
  const rng = BattleLogic.clone ? null : null;
  let s = ((st.seed || 1) * 1103515245 + 12345) >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const coins = 28 + n * 8 + ((r() * 14) | 0);
  const roll = r();
  const rarity = roll < 0.62 ? 0 : roll < 0.86 ? 1 : roll < 0.97 ? 2 : 3;
  let lootId = null;
  if (typeof ITEMS !== 'undefined') {
    const pool = Object.keys(ITEMS).filter(id => ITEMS[id] && ITEMS[id].r === rarity && !ITEMS[id].hidden);
    if (pool.length) lootId = pool[(r() * pool.length) | 0];
  }
  return { coins, lootId, rarity };
}

const BattleUI = {
  marker: null,
  offer(it) {
    const id = it && (it.id || it.bid);
    if (id && G.battleCd && G.day < G.battleCd[id]) {
      ev && ev('deny');
      UI.toast(T('btCd'), '');
      return;
    }
    UI.dialog(T('btTitle'), T('btAsk'), [
      { t: T('yes'), f: () => this.begin(it) },
      { t: T('no'), f: () => {} }
    ]);
  },
  begin(it, opt) {
    this.marker = it || this.marker;
    const o = opt || {};
    const allies = o.allies || btAlliesFromCards();
    const seed = o.seed != null ? o.seed : ((Date.now() ^ (it && it.id ? MGGen.hash(String(it.id)) : 0x51)) >>> 0);
    MG.start('battle', {
      mode: 'battle',
      seed,
      allies,
      marker: this.marker,
      onSettle: (result, mgOpt) => this.settle(result, mgOpt)
    });
  },
  settle(result, opt) {
    if (!opt || opt._paid) return;
    opt._paid = 1;
    const it = opt.marker || this.marker;
    const id = it && (it.id || it.bid);
    if (id) {
      G.battleCd = G.battleCd || {};
      G.battleCd[id] = (G.day || 0) + (result === 'win' ? BT_CD_WIN : BT_CD_LOSS);
    }
    if (result === 'win') {
      const st = MG.st;
      const rw = btReward(st || { seed: opt.seed, logic: { nAllies: (opt.allies || []).length } });
      G.coins = (G.coins || 0) + rw.coins;
      let lootLab = '';
      if (rw.lootId && typeof invAdd === 'function') {
        const ok = invAdd(rw.lootId, 1);
        if (!ok && typeof dropItem === 'function' && G.player) dropItem(rw.lootId, 1, G.player.x, G.player.y + 12);
        lootLab = ' · ' + (typeof NM === 'function' ? NM(ITEMS[rw.lootId]) : rw.lootId);
      }
      opt.rewardText = btWinText(st, rw);
      ev && ev('coin');
      if (UI.refresh) UI.refresh();
    }
    if (typeof saveSoon === 'function') saveSoon();
  }
};

MG.register('battle', {
  start(seed, opt) {
    const o = opt || {};
    const allies = o.allies || btAlliesFromCards();
    const logic = BattleLogic.start({ seed, allies });
    return { logic, seed, allies, aiWait: 0.35, hover: null, selHex: null, floaters: [], btns: [] };
  },
  stat(st) {
    const u = BattleLogic.current(st.logic);
    if (st.logic.over) return st.logic.result === 'win' ? T('btWin') : T('btLose');
    if (!u) return '';
    const phase = st.logic.phase === 'move' ? T('btPhaseMove') : T('btPhaseAct');
    return T('btRound') + ' ' + st.logic.round + '  ·  ' + btName(u) + '  ·  ' + phase;
  },
  tick(st, dt) {
    if (st.won || st.lost || st.logic.over) return;
    const u = BattleLogic.current(st.logic);
    if (!u || u.side !== 1) return;
    st.aiWait = (st.aiWait || 0.32) - dt;
    if (st.aiWait > 0) return;
    st.aiWait = 0.32;
    const mv = BattleLogic.ai(st.logic, st.seed + st.logic.acts * 13);
    if (mv) {
      const r = BattleLogic.apply(st.logic, mv, st.seed);
      btApplyFx(st, r);
    }
    btSyncEnd(st);
  },
  draw(ctx, st, L) {
    const f = btFit(st, L);
    const logic = st.logic;
    const cur = BattleLogic.current(logic);
    const reach = (cur && cur.side === 0 && logic.phase === 'move' && !logic.moved) ? BattleLogic.reach(logic, cur) : [];
    const reachSet = {};
    for (const c of reach) reachSet[c.q + ',' + c.r] = 1;
    const atk = [];
    if (cur && cur.side === 0) {
      for (const t of BattleLogic.living(logic, 1)) if (BattleLogic.canAttack(logic, cur, t)) atk.push(t);
    }
    // field
    for (let q = 0; q < BattleLogic.COLS; q++) for (let r = 0; r < BattleLogic.ROWS; r++) {
      const p = btPix(st, q, r);
      btHexPath(ctx, p.x, p.y, f.size * 0.95);
      const odd = (q + r) & 1;
      ctx.fillStyle = odd ? '#3a4a32' : '#4a5a3c';
      if (reachSet[q + ',' + r]) ctx.fillStyle = '#8a9a4a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,16,10,0.55)'; ctx.lineWidth = 1; ctx.stroke();
      if (cur && cur.q === q && cur.r === r) {
        ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2.4; ctx.stroke();
      }
    }
    for (const t of atk) {
      const p = btPix(st, t.q, t.r);
      btHexPath(ctx, p.x, p.y, f.size * 0.95);
      ctx.strokeStyle = '#d06050'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    for (const u of logic.units) {
      if (u.dead) continue;
      const p = btPix(st, u.q, u.r);
      btDrawUnit(ctx, u, p.x, p.y, f.size, cur && cur.id === u.id);
    }
    // queue bar
    const qy = 6, qh = f.barH - 8;
    const ids = logic.queue.slice(logic.qi).concat(logic.queue.slice(0, logic.qi));
    const livingIds = ids.filter(id => { const u = BattleLogic.byId(logic, id); return u && !u.dead; });
    const slot = Math.min(36, (L.w - 16) / Math.max(1, livingIds.length));
    livingIds.forEach((id, i) => {
      const u = BattleLogic.byId(logic, id);
      const cx = 10 + i * slot + (slot - 4) / 2, cy = qy + qh / 2, rad = Math.min(14, slot * 0.4);
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = u.side === 0 ? (u.kind === 'hero' ? '#3a6a40' : '#3d5a8a') : '#7a2e28';
      ctx.fill();
      if (i === 0) { ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = 2.4; ctx.stroke(); }
      else { ctx.strokeStyle = 'rgba(20,14,8,0.5)'; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = '#f2e6cf';
      ctx.font = 'bold ' + Math.max(9, Math.floor(rad * 0.95)) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const letter = (u.kind === 'hero' ? '★' : (btName(u)[0] || '?')).toUpperCase();
      ctx.fillText(letter, cx, cy + 0.5);
    });
    // buttons
    const labs = [
      { t: 'wait', lab: T('btWait') },
      { t: 'defend', lab: T('btDefend') },
      { t: 'skip', lab: T('btSkip') }
    ];
    const legal = (cur && cur.side === 0 && !logic.over) ? BattleLogic.legal(logic) : [];
    const bw = Math.min(140, (L.w - 32) / 3), bh = Math.max(40, f.btnH - 12);
    const total = 3 * (bw + 8) - 8, x0 = (L.w - total) / 2, yb = L.h - f.btnH + 4;
    st.btns = [];
    labs.forEach((a, i) => {
      const x = x0 + i * (bw + 8);
      const ok = legal.some(m => m.t === a.t);
      mgRound(ctx, x, yb, bw, bh, 8);
      ctx.fillStyle = ok ? '#3a2c1c' : '#2a2218';
      ctx.fill();
      ctx.strokeStyle = ok ? '#c4a06a' : '#5a4a38';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = ok ? '#e8b45a' : '#7a6a58';
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a.lab, x + bw / 2, yb + bh / 2);
      st.btns.push({ x, y: yb, w: bw, h: bh, t: a.t, ok });
    });
    // floaters
    if (st.floaters) for (const p of st.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.t / 0.4));
      ctx.fillStyle = p.col || '#f2e6cf';
      ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.txt, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.over) return;
    const cur = BattleLogic.current(st.logic);
    if (!cur || cur.side !== 0) return;
    if (st.btns) for (const b of st.btns) {
      if (b.ok && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        const mv = BattleLogic.legal(st.logic).find(m => m.t === b.t && m.id === cur.id);
        if (mv) {
          const r = BattleLogic.apply(st.logic, mv, st.seed);
          btApplyFx(st, r); MG.bump(1); btSyncEnd(st);
        }
        return;
      }
    }
    const hex = btHitHex(st, x, y);
    if (!hex) return;
    const occ = BattleLogic.at(st.logic, hex.q, hex.r);
    if (occ && occ.side === 1 && BattleLogic.canAttack(st.logic, cur, occ)) {
      const r = BattleLogic.apply(st.logic, { t: 'attack', id: cur.id, tid: occ.id }, st.seed);
      btApplyFx(st, r); MG.bump(1); btSyncEnd(st); return;
    }
    if (st.logic.phase === 'move' && !st.logic.moved) {
      const ok = BattleLogic.reach(st.logic, cur).some(c => c.q === hex.q && c.r === hex.r);
      if (ok && (!occ || occ.id === cur.id)) {
        if (hex.q === cur.q && hex.r === cur.r) return;
        const r = BattleLogic.apply(st.logic, { t: 'move', id: cur.id, q: hex.q, r: hex.r }, st.seed);
        btApplyFx(st, r); ev && ev('btmove'); btSyncEnd(st); return;
      }
    }
    MG.bump(0);
  }
});

function btApplyFx(st, res) {
  if (!res || !res.evs) return;
  for (const e of res.evs) {
    if (e.t === 'dmg') {
      const p = st.fit ? btPix(st, e.q, e.r) : { x: 0, y: 0 };
      btFloater(st, p.x, p.y - 8, '−' + e.n, '#f0c0b0');
      ev && ev('bthit');
      if (st.fit) MG.spark && MG.spark(p.x, p.y, '#d06050');
    } else if (e.t === 'dead') ev && ev('deny');
    else if (e.t === 'move') ev && ev('btmove');
  }
}
function btSyncEnd(st) {
  const s = BattleLogic.status(st.logic);
  if (!s.over) return;
  if (s.result === 'win') st.won = 1;
  else st.lost = 1;
}

function offerBattle(it) { BattleUI.offer(it); }
function openTurnBattle(it) { BattleUI.offer(it || null); }

if (typeof module !== 'undefined' && module.exports) module.exports = { BattleUI, btAlliesFromCards, btReward };
