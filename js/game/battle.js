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
  st.floaters.push({ x, y, txt: String(txt), col: col || '#f4f7ff', t: 0.95, vy: -30 });
}

function btSprKey(u) {
  if (!u) return 'civilian';
  if (u.kind === 'hero') {
    if (typeof playerGender === 'function' && playerGender() === 'f' && typeof SPR !== 'undefined' && SPR.playerF) return 'playerF';
    return (typeof SPR !== 'undefined' && SPR.player) ? 'player' : 'civilian';
  }
  const map = {
    ace: 'bandit', two: 'military', three: 'survivorA', jack: 'horse',
    queen: 'survivorB', king: 'trader',
    raider: 'zombie', shooter: 'skeleton', brute: 'bear', mutant: 'mutant',
    hound: 'wolf', sniper: 'gargoyle', leader: 'ghoul'
  };
  const k = map[u.kind];
  if (k && typeof SPR !== 'undefined' && SPR[k]) return k;
  return u.side === 1 ? 'zombie' : 'civilian';
}

function btBlit(ctx, key, x, y, h, flip, anim, t) {
  if (typeof charFrame !== 'function' || typeof SPR === 'undefined' || !SPR[key]) return false;
  const fr = charFrame(key, 'side', anim || 'idle', t || 0);
  if (!fr || !fr.c) return false;
  // Scale by the visible sprite height (charTop / anchor), not the padded frame canvas.
  const vis = Math.max(16, (typeof charTop === 'function' ? charTop(key) : (fr.ay * 0.7)) + 6);
  const sc = h / vis;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -sc : sc, sc);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h);
  ctx.restore();
  return true;
}

function btFit(st, L) {
  const barH = Math.max(44, Math.min(58, L.h * 0.13));
  const btnH = Math.max(44, Math.min(60, L.h * 0.14));
  const side = 6;
  const fw = L.w - side * 2, fh = L.h - barH - btnH - 4;
  const wU = BattleLogic.COLS * 1.5 + 0.5;
  const hU = Math.sqrt(3) * (BattleLogic.ROWS + 0.5);
  const size = Math.max(10, Math.min(fw / wU, fh / hU));
  const gridW = size * wU, gridH = size * hU;
  const ox = (L.w - gridW) / 2 + size;
  const oy = barH + 2 + (fh - gridH) / 2 + size * Math.sqrt(3) * 0.5;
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

function btAnimOffset(st, u) {
  const a = st.anim;
  if (!a || !u) return { x: 0, y: 0 };
  if (a.k === 'lunge' && a.uid === u.id) {
    const u01 = Math.min(1, a.t / a.dur);
    // Out in ~35%, hold, return — the strike stay is clearly visible for ~250ms total.
    const k = u01 < 0.35 ? (u01 / 0.35) : (u01 < 0.62 ? 1 : 1 - (u01 - 0.62) / 0.38);
    return { x: (a.tx - a.sx) * 0.68 * k, y: (a.ty - a.sy) * 0.68 * k };
  }
  return { x: 0, y: 0 };
}

function btDrawBadge(ctx, x, y, size, u) {
  const stack = Math.max(1, Math.ceil(u.hp / 10));
  const label = String(u.hp);
  const fs = Math.max(8, Math.floor(size * 0.28));
  ctx.font = 'bold ' + fs + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = Math.max(size * 0.42, ctx.measureText(label).width + 6);
  const th = fs + 4;
  const bx = x + size * 0.18, by = y + size * 0.42;
  ctx.fillStyle = 'rgba(22,14,92,0.85)';
  ctx.beginPath();
  const r = th / 2;
  ctx.moveTo(bx - tw / 2 + r, by - th / 2);
  ctx.arcTo(bx + tw / 2, by - th / 2, bx + tw / 2, by + th / 2, r);
  ctx.arcTo(bx + tw / 2, by + th / 2, bx - tw / 2, by + th / 2, r);
  ctx.arcTo(bx - tw / 2, by + th / 2, bx - tw / 2, by - th / 2, r);
  ctx.arcTo(bx - tw / 2, by - th / 2, bx + tw / 2, by - th / 2, r);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = u.side === 0 ? '#c8d8f0' : '#f0c0b8';
  ctx.lineWidth = 1; ctx.stroke();
  const fhp = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = fhp > 0.5 ? '#7ad060' : (fhp > 0.25 ? '#e8c050' : '#e05040');
  ctx.fillText(label, bx, by + 0.5);
}

function btDrawUnit(ctx, u, x, y, size, active, st) {
  const t = (typeof G !== 'undefined' && G.t) || (st && st.t) || 0;
  const off = st ? btAnimOffset(st, u) : { x: 0, y: 0 };
  const ux = x + off.x, uy = y + off.y;
  if (active) {
    ctx.beginPath(); ctx.arc(ux, uy + 2, size * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = MGC.acc; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(232,180,90,0.14)'; ctx.fill();
  }
  if (u.defending) {
    ctx.beginPath(); ctx.arc(ux, uy + 2, size * 0.68, 0, Math.PI * 2);
    ctx.strokeStyle = '#8ec8f0'; ctx.lineWidth = 2; ctx.stroke();
  }
  const flip = u.side === 1;
  const anim = (st && st.anim && st.anim.uid === u.id && st.anim.k === 'lunge') ? 'attack' : 'idle';
  const hexH = size * Math.sqrt(3);
  const ok = btBlit(ctx, btSprKey(u), ux, uy + size * 0.38, hexH * 0.82, flip, anim, t * 2);
  if (!ok) {
    ctx.beginPath(); ctx.arc(ux, uy, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = u.side === 0 ? '#3d5a8a' : '#7a2e28';
    ctx.fill();
  }
  btDrawBadge(ctx, ux, uy, size, u);
}

function btDrawPortrait(ctx, u, cx, cy, rad, lit) {
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(22,14,92,0.9)'; ctx.fill();
  if (lit) { ctx.strokeStyle = MGC.acc; ctx.lineWidth = 2.6; ctx.stroke(); }
  else { ctx.strokeStyle = u.side === 0 ? '#8aa0c0' : '#c08078'; ctx.lineWidth = 1.4; ctx.stroke(); }
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, rad - 1.2, 0, Math.PI * 2); ctx.clip();
  const t = (typeof G !== 'undefined' && G.t) || 0;
  btBlit(ctx, btSprKey(u), cx, cy + rad * 0.62, rad * 2.15, u.side === 1, 'idle', t * 2);
  ctx.restore();
}

function btSyncInspect(st) {
  const el = document.getElementById('mg-inspect');
  if (!el) return;
  if (st.inspect == null) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const u = BattleLogic.byId(st.logic, st.inspect);
  if (!u || u.dead) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const def = u.defending ? ' · ' + T('btDefend') : '';
  el.innerHTML = '<div class="mgi-name">' + btName(u) + '</div>'
    + '<div class="mgi-line">' + T('btHp') + ' ' + u.hp + '/' + u.maxHp
    + ' · ' + T('btAtk') + ' ' + u.atk + ' · ' + T('btDef') + ' ' + u.def + def + '</div>'
    + '<div class="mgi-line">' + T('btMov') + ' ' + u.move + ' · ' + T('btRng') + ' ' + u.range
    + ' · ' + T('btInit') + ' ' + u.init + '</div>';
}
function btDrawInspect(ctx, st, L) { btSyncInspect(st); }
function btLog(st, line) {
  st.log = st.log || [];
  st.log.unshift(line);
  if (st.log.length > 6) st.log.length = 6;
  const el = document.getElementById('mg-blog');
  if (el) el.innerHTML = st.log.map(s => '<div>' + s + '</div>').join('');
}

function btStartAnim(st, mv) {
  if (!mv || mv.t !== 'attack') return false;
  const u = BattleLogic.byId(st.logic, mv.id) || BattleLogic.current(st.logic);
  const t = BattleLogic.byId(st.logic, mv.tid);
  if (!u || !t || !st.fit) return false;
  const a = btPix(st, u.q, u.r), b = btPix(st, t.q, t.r);
  const ranged = (u.range || 1) > 1;
  st.anim = { k: ranged ? 'shot' : 'lunge', t: 0, dur: ranged ? 0.34 : 0.26, uid: u.id, tid: t.id, sx: a.x, sy: a.y, tx: b.x, ty: b.y, mv };
  return true;
}

function btQueueAct(st, mv) {
  if (!mv || st.anim) return;
  if (btStartAnim(st, mv)) return;
  const r = BattleLogic.apply(st.logic, mv, st.seed);
  btApplyFx(st, r);
  btSyncEnd(st);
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
    const st = { logic, seed, allies, aiWait: 0.35, hover: null, selHex: null, floaters: [], btns: [], log: [] };
    btLog(st, T('btHint'));
    return st;
  },
  stat(st) {
    const u = BattleLogic.current(st.logic);
    if (st.logic.over) return st.logic.result === 'win' ? T('btWin') : T('btLose');
    if (!u) return '';
    const phase = st.logic.phase === 'move' ? T('btPhaseMove') : T('btPhaseAct');
    return T('btRound') + ' ' + st.logic.round + '  ·  ' + btName(u) + '  ·  ' + phase;
  },
  tick(st, dt) {
    if (st.inspect != null) {
      st.inspectT = (st.inspectT == null ? 3.2 : st.inspectT) - dt;
      if (st.inspectT <= 0) { st.inspect = null; st.inspectT = 0; btSyncInspect(st); }
    }
    if (st.anim) {
      st.anim.t += dt;
      if (st.anim.t >= st.anim.dur) {
        const mv = st.anim.mv;
        st.anim = null;
        const r = BattleLogic.apply(st.logic, mv, st.seed);
        btApplyFx(st, r);
        btSyncEnd(st);
      }
      return;
    }
    if (st.won || st.lost || st.logic.over) return;
    const u = BattleLogic.current(st.logic);
    if (!u || u.side !== 1) return;
    st.aiWait = (st.aiWait || 0.32) - dt;
    if (st.aiWait > 0) return;
    st.aiWait = 0.32;
    const mv = BattleLogic.ai(st.logic, st.seed + st.logic.acts * 13);
    if (mv) btQueueAct(st, mv);
    else btSyncEnd(st);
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
    // solid tessellation: draw hexes at full size (slight oversize seals seams)
    const hexR = f.size * 1.01;
    for (let q = 0; q < BattleLogic.COLS; q++) for (let r = 0; r < BattleLogic.ROWS; r++) {
      const p = btPix(st, q, r);
      btHexPath(ctx, p.x, p.y, hexR);
      const odd = (q + r) & 1;
      ctx.fillStyle = odd ? '#16a09f' : '#22b9b0';
      if (reachSet[q + ',' + r]) ctx.fillStyle = odd ? '#8af0cf' : '#a6ffe2';
      ctx.fill();
      ctx.strokeStyle = 'rgba(8,24,100,0.45)'; ctx.lineWidth = 0.9; ctx.stroke();
      if (cur && cur.q === q && cur.r === r) {
        ctx.strokeStyle = MGC.acc; ctx.lineWidth = 2.6; ctx.stroke();
      }
    }
    for (const t of atk) {
      const p = btPix(st, t.q, t.r);
      btHexPath(ctx, p.x, p.y, hexR);
      ctx.fillStyle = 'rgba(200,60,50,0.28)'; ctx.fill();
      ctx.strokeStyle = '#e06050'; ctx.lineWidth = 2.6; ctx.stroke();
    }
    for (const u of logic.units) {
      if (u.dead) continue;
      const p = btPix(st, u.q, u.r);
      btDrawUnit(ctx, u, p.x, p.y, f.size, cur && cur.id === u.id, st);
    }
    if (st.anim && st.anim.k === 'shot') {
      const k = Math.min(1, st.anim.t / st.anim.dur);
      const px = st.anim.sx + (st.anim.tx - st.anim.sx) * k;
      const py = st.anim.sy + (st.anim.ty - st.anim.sy) * k - 8;
      ctx.save();
      ctx.translate(px, py);
      const ang = Math.atan2(st.anim.ty - st.anim.sy, st.anim.tx - st.anim.sx);
      ctx.rotate(ang);
      ctx.fillStyle = '#e8e0a0';
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -3); ctx.lineTo(-6, 3); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#1b0f85'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    // initiative queue — same portraits as the field
    const qy = 6, qh = f.barH - 8;
    const ids = logic.queue.slice(logic.qi).concat(logic.queue.slice(0, logic.qi));
    const livingIds = ids.filter(id => { const u = BattleLogic.byId(logic, id); return u && !u.dead; });
    const slot = Math.min(48, (L.w - 16) / Math.max(1, livingIds.length));
    livingIds.forEach((id, i) => {
      const u = BattleLogic.byId(logic, id);
      const cx = 10 + i * slot + (slot - 4) / 2, cy = qy + qh / 2, rad = Math.min(20, slot * 0.42);
      btDrawPortrait(ctx, u, cx, cy, rad, i === 0);
    });
    btDrawInspect(ctx, st, L);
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
      ctx.fillStyle = ok ? '#3340d8' : '#232a86';
      ctx.fill();
      ctx.strokeStyle = ok ? '#ffffff' : '#5a64c0';
      ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = ok ? '#ffffff' : 'rgba(255,255,255,.4)';
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(a.lab, x + bw / 2, yb + bh / 2);
      st.btns.push({ x, y: yb, w: bw, h: bh, t: a.t, ok });
    });
    // floaters
    if (st.floaters) for (const p of st.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.t / 0.4));
      ctx.fillStyle = p.col || '#f4f7ff';
      ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.txt, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  },
  pointer(st, type, x, y) {
    if (type !== 'down' || st.logic.over) return;
    if (st.anim) return;
    const cur = BattleLogic.current(st.logic);
    const hex = btHitHex(st, x, y);
    if (hex) {
      const occ = BattleLogic.at(st.logic, hex.q, hex.r);
      if (occ) { st.inspect = occ.id; st.inspectT = 3.2; btSyncInspect(st); }
    }
    if (!cur || cur.side !== 0) return;
    if (st.btns) for (const b of st.btns) {
      if (b.ok && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        const mv = BattleLogic.legal(st.logic).find(m => m.t === b.t && m.id === cur.id);
        if (mv) { btQueueAct(st, mv); MG.bump(1); }
        return;
      }
    }
    if (!hex) return;
    const occ = BattleLogic.at(st.logic, hex.q, hex.r);
    if (occ && occ.side === 1 && BattleLogic.canAttack(st.logic, cur, occ)) {
      btQueueAct(st, { t: 'attack', id: cur.id, tid: occ.id }); MG.bump(1); return;
    }
    if (st.logic.phase === 'move' && !st.logic.moved) {
      const ok = BattleLogic.reach(st.logic, cur).some(c => c.q === hex.q && c.r === hex.r);
      if (ok && (!occ || occ.id === cur.id)) {
        if (hex.q === cur.q && hex.r === cur.r) return;
        btQueueAct(st, { t: 'move', id: cur.id, q: hex.q, r: hex.r }); ev && ev('btmove'); return;
      }
    }
    if (!occ) MG.bump(0);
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
      const src = BattleLogic.byId(st.logic, e.src), tgt = BattleLogic.byId(st.logic, e.id);
      btLog(st, (src ? btName(src) : '') + ' → ' + (tgt ? btName(tgt) : '') + ' −' + e.n);
    } else if (e.t === 'dead') { ev && ev('deny'); const t = BattleLogic.byId(st.logic, e.id); btLog(st, (t ? btName(t) : '') + ' ✕'); }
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
