'use strict';
// ===== v1.18.x real "Show a move" hints for chess, checkers, long nardy and durak =====
// The move comes from the game's own AI / evaluation (BGLogic.move) for the player's side; the "?" button keeps the rules.
(function () {
  if (typeof MGP === 'undefined' || typeof BGLogic === 'undefined') return;
  const KINDS = ['bg_chess', 'bg_checkers', 'bg_nardy', 'bg_durak'];
  const SUIT = { h: '♥', d: '♦', s: '♠', c: '♣' };
  const cardName = (c) => c.slice(0, -1) + (SUIT[c.slice(-1)] || '');
  const sq = (r, c) => 'abcdefgh'[c] + (8 - r);
  const sigOf = (g) => [g.moves, g.turn, g.phase || '', (g.table || []).length, g.dice ? g.dice.join('') : '', g.hands ? g.hands[0].length : '', g.leftDice ? g.leftDice.length : ''].join('|');
  const flash = (txt) => { MGP.note(txt); clearTimeout(flash.t); flash.t = setTimeout(() => { const n = MG.el && MG.el.querySelector('#mg-note'); if (n && n.textContent === txt) MGP.note(null); }, 3800); };

  // which move to suggest: a search for chess, material/position evaluation for the others
  function pick(st) {
    const g = st.logic, k = MG.kind, seed = 4242;
    if (k === 'bg_chess') return BGLogic.move(g, 'hint', seed);
    return BGLogic.move(g, 'greedy', seed);
  }
  function make(st) {
    const g = st.logic, k = MG.kind;
    if (BGLogic.status(g).over) return;
    if (g.turn !== 0) { flash(T('hnWait')); ev && ev('deny'); return; }
    if (k === 'bg_nardy' && g.needRoll) { flash(T('hnRoll')); return; }
    if (k === 'bg_chess' && st.promo) return;
    let mv = null; try { mv = pick(st); } catch (e) { mv = null; }
    if (!mv || mv.t === 'roll') { flash(T('hnNone')); ev && ev('deny'); return; }
    const h = { k, mv, sig: sigOf(g), t0: st.t || 0 };
    st.hintB = h; ev && ev('blip');
    if (k === 'bg_chess') { st.sel = [mv.r, mv.c]; flash(T('hnMove') + ' ' + sq(mv.r, mv.c) + ' → ' + sq(mv.r2, mv.c2)); }
    else if (k === 'bg_checkers') { const e = mv.path[mv.path.length - 1]; st.sel = [mv.r, mv.c]; flash(T('hnMove') + ' ' + sq(mv.r, mv.c) + ' → ' + sq(e.r, e.c) + (mv.path[0].jr != null ? ' ×' : '')); }
    else if (k === 'bg_nardy') { st.sel = mv.fromN; flash(T('hnNardy')); }
    else {
      st.sel = null;
      flash(mv.t === 'play' ? T('hnPlay') + ' ' + cardName(mv.c) : mv.t === 'beat' ? T('hnBeat') + ' ' + cardName(mv.c) : mv.t === 'take' ? T('bgTake') : mv.t === 'bito' ? T('bgBito') : T('bgPass'));
    }
  }
  for (const k of KINDS) MGP.HINT[k] = make;
  const _has = MGP.has.bind(MGP);
  MGP.has = function (k) { return KINDS.indexOf(k) >= 0 || _has(k); };

  // match-3: try every legal swap on a copy, let the board cascade a few times with different refills, show the swap that scores the most
  MGP.HINT.match3 = function (st) {
    const mv = MGGen.m3MovesList(st.g, st.R, st.C); if (!mv.length) { flash(T('mgNoHint')); return; }
    let best = mv[0], bv = -1, bg = 0;
    for (const m of mv) {
      let sum = 0, first = 0;
      for (let s = 0; s < 6; s++) {
        const g = st.g.map(r => r.slice()), t = g[m[0]][m[1]]; g[m[0]][m[1]] = g[m[2]][m[3]]; g[m[2]][m[3]] = t;
        if (!s) { const f = MGGen.m3Find(g, st.R, st.C); if (f) for (const row of f) for (const v of row) first += v; }
        let seed = (m[0] * 131 + m[1] * 31 + m[2] * 7 + m[3] + s * 977 + 12345) >>> 0;
        const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
        sum += MGGen.m3Resolve(g, st.R, st.C, rnd);
      }
      const v = sum / 6 + first * 0.02;
      if (v > bv) { bv = v; best = m; bg = sum / 6; }
    }
    st.hint = { m: best, t0: st.t }; st.sel = null; ev && ev('blip');
    flash(T('hnM3') + ' ' + Math.max(1, Math.round(bg)));
  };

  // ---------- drawing the suggestion over the board ----------
  const CY = '0,229,255';
  function live(st) {
    const h = st.hintB; if (!h || h.k !== MG.kind || !st.logic) return null;
    const g = st.logic;
    if (sigOf(g) !== h.sig || g.turn !== 0 || (st.t || 0) - h.t0 > 12) { st.hintB = null; return null; }
    return h;
  }
  function frame(ctx, x, y, w, hh, rad, pulse, u) {
    ctx.save(); mgRound(ctx, x, y, w, hh, rad); ctx.fillStyle = 'rgba(' + CY + ',' + (0.16 + pulse * 0.1) + ')'; ctx.fill();
    ctx.shadowColor = 'rgb(' + CY + ')'; ctx.shadowBlur = 12 * u; ctx.strokeStyle = 'rgba(' + CY + ',' + (0.65 + pulse * 0.35) + ')'; ctx.lineWidth = Math.max(3, 3.2 * u); ctx.stroke(); ctx.restore();
  }
  function arrow(ctx, pts, u) {
    ctx.save(); ctx.strokeStyle = 'rgba(' + CY + ',.8)'; ctx.fillStyle = 'rgba(' + CY + ',.9)'; ctx.lineWidth = Math.max(3, 3.4 * u); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([8 * u, 6 * u]);
    ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.setLineDash([]);
    const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = 9 * u;
    ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] - s * Math.cos(an - 0.45), b[1] - s * Math.sin(an - 0.45)); ctx.lineTo(b[0] - s * Math.cos(an + 0.45), b[1] - s * Math.sin(an + 0.45)); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function walk(ctx, st, pts, off) {
    let tot = 0; const seg = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); tot += d; }
    const k = (((st.t - st.hintB.t0) * 0.8) % 1) * tot; let acc = 0, i = 0; while (i < seg.length - 1 && acc + seg[i] < k) { acc += seg[i]; i++; }
    const f = seg[i] ? clamp((k - acc) / seg[i], 0, 1) : 0;
    mgHand(ctx, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f + off, true);
  }
  function wrap(kind, fn) {
    const def = MG.kinds[kind]; if (!def) return; const _d = def.draw;
    def.draw = function (ctx, st, L) { _d.call(this, ctx, st, L); const h = live(st); if (h) { try { fn(ctx, st, L, h, MGL.u(L), MGL.pulse(st, 6)); } catch (e) { st.hintB = null; } } };
  }
  // chess + checkers: source and target squares, the path, a finger sliding along it
  function board(ctx, st, L, h, u, pulse) {
    const f = st.fit; if (!f) return; const mv = h.mv, ts = f.ts;
    const C = (r, c) => [f.x + (c + 0.5) * ts, f.y + (r + 0.5) * ts];
    let pts = [C(mv.r, mv.c)], last;
    if (mv.path) { for (const p of mv.path) pts.push(C(p.r, p.c)); last = mv.path[mv.path.length - 1]; } else { pts.push(C(mv.r2, mv.c2)); last = { r: mv.r2, c: mv.c2 }; }
    frame(ctx, f.x + mv.c * ts + 2, f.y + mv.r * ts + 2, ts - 4, ts - 4, ts * 0.12, pulse, u);
    frame(ctx, f.x + last.c * ts + 2, f.y + last.r * ts + 2, ts - 4, ts - 4, ts * 0.12, pulse, u);
    arrow(ctx, pts, u); walk(ctx, st, pts, ts * 0.18);
  }
  wrap('bg_chess', board); wrap('bg_checkers', board);
  // nardy: highlight the point to take a checker from, the point (or the tray) to put it on
  function nardy(ctx, st, L, h, u, pulse) {
    const mv = h.mv, go = st.geomOf; if (!go || mv.t !== 'step') return;
    const pt = (n) => { const q = go(n - 1), w = st.colW - 3 * u, x = q.x + 1.5 * u, rh = st.rowH; return { q, x, w, c: [x + w / 2, q.top ? q.y + rh * 0.42 : q.y + rh * 0.58] }; };
    const tri = (p) => { const rh = st.rowH, q = p.q; ctx.beginPath(); if (q.top) { ctx.moveTo(p.x, q.y); ctx.lineTo(p.x + p.w / 2, q.y + rh - 6 * u); ctx.lineTo(p.x + p.w, q.y); } else { ctx.moveTo(p.x, q.y + rh); ctx.lineTo(p.x + p.w / 2, q.y + 6 * u); ctx.lineTo(p.x + p.w, q.y + rh); } ctx.closePath(); };
    const hl = (p) => { ctx.save(); tri(p); ctx.fillStyle = 'rgba(' + CY + ',' + (0.22 + pulse * 0.12) + ')'; ctx.fill(); ctx.shadowColor = 'rgb(' + CY + ')'; ctx.shadowBlur = 12 * u; ctx.strokeStyle = 'rgba(' + CY + ',' + (0.7 + pulse * 0.3) + ')'; ctx.lineWidth = Math.max(3, 3.2 * u); ctx.stroke(); ctx.restore(); };
    const a = pt(mv.fromN); hl(a); let b;
    if (mv.destN === 0 && st.trayMine) { const m = st.trayMine; frame(ctx, m.x + 2 * u, m.y + 2 * u, m.w - 4 * u, m.h - 4 * u, 6 * u, pulse, u); b = { c: [m.x + m.w / 2, m.y + m.h / 2] }; }
    else { b = pt(mv.destN); hl(b); }
    arrow(ctx, [a.c, b.c], u); walk(ctx, st, [a.c, b.c], st.colW * 0.3);
  }
  wrap('bg_nardy', nardy);
  // durak: the card to play (or the button to press)
  function durak(ctx, st, L, h, u, pulse) {
    const mv = h.mv, g = st.logic; let box = null;
    if (mv.c && st.handFit) { const f = st.handFit, i = g.hands[0].indexOf(mv.c); if (i >= 0) box = { x: f.x + i * f.step, y: f.y - (f.lift || 0), w: f.cw, h: f.ch }; }
    else if (st.acts) { const a = st.acts.find(q => q.t === mv.t); if (a) box = { x: a.x, y: a.y, w: a.w, h: a.h }; }
    if (!box) return;
    frame(ctx, box.x - 3 * u, box.y - 3 * u, box.w + 6 * u, box.h + 6 * u, Math.min(box.w, box.h) * 0.14, pulse, u);
    const bob = Math.sin((st.t || 0) * 6) * 5 * u; mgHand(ctx, box.x + box.w * 0.55, box.y - 8 * u + bob - (box.y > L.h * 0.6 ? 4 * u : 0) + 26 * u * 0, true);
  }
  wrap('bg_durak', durak);
  // the "?" window keeps the rules: a second button there opens the full rules text
  const _showTut = MGP.showTut.bind(MGP);
  MGP.showTut = function (k, force) {
    _showTut(k, force);
    const el = MG.el; if (!el) return; const box = el.querySelector('#mg-tut'); if (!box) return;
    let b = el.querySelector('#mg-tut-rules');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'mg-tut-rules';
      b.onclick = () => { MGP.tutMark(MG.kind); box.classList.add('hidden'); MG.syncRules(); el.querySelector('#mg-hint').classList.remove('hidden'); ev && ev('click'); };
      box.querySelector('.mg-askbtns').appendChild(b);
    }
    b.textContent = T('hnRules'); b.style.display = KINDS.indexOf(k) >= 0 ? '' : 'none';
  };
})();
