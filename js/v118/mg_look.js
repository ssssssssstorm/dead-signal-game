'use strict';
// ===== v1.18 colour pass: one bright palette for every minigame, one accent per game =====
const MGC = {
  kind: null,
  ACC: { bg_chess: '#ffc83d', bg_checkers: '#ff5a78', bg_nardy: '#ff9a3d', bg_durak: '#3de8a0', bg_domino: '#4dd8ff', bg_rps: '#ff6bd6', bg_ttt: '#7cf06a', match3: '#ff4fa3', arrows: '#3de8e0', paint: '#ffd23d', puzzle: '#9a8cff', snow: '#8fe8ff', bolts: '#ff7a45', battle: '#ff5a5a' },
  get acc() { return this.ACC[this.kind] || '#ffc83d'; },
  set(id) { this.kind = id; if (typeof MG !== 'undefined' && MG.el) MG.el.dataset.k = id; }
};
// soft bokeh over the CSS gradient instead of a dark flat fill
MG.drawBg = function (ctx, w, h) {
  const t = (this.st && this.st.t) || 0;
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const x = ((i * 0.37 + 0.11) % 1) * w, y = ((i * 0.61 + 0.23) % 1) * h, r = (0.08 + (i % 4) * 0.035) * Math.min(w, h) * (1 + 0.05 * Math.sin(t * 0.6 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }
  ctx.restore();
};
// ===== v1.18: rock-paper-scissors redraw — real hands, scaled text that wraps, score pips, round history =====
function mgWrap(ctx, text, x, y, maxW, lh) {
  const words = String(text).split(' '); let line = '', yy = y; const lines = [];
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, yy + i * lh));
  return lines.length;
}
// a cartoon hand: palm towards the viewer, wrist at the bottom
function rpsHand(ctx, id, cx, cy, s, flip, skin) {
  ctx.save(); ctx.translate(cx, cy); if (flip) ctx.scale(-1, 1);
  const sk = skin || '#f0c8a0', ln = '#5a3418', lw = Math.max(1.5, s * 0.045);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const finger = (x, y, w, h, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a || 0); mgRound(ctx, -w / 2, -h, w, h + w * 0.4, w / 2); ctx.fillStyle = sk; ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = lw; ctx.stroke();
    ctx.strokeStyle = 'rgba(33,18,164,.35)'; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(-w * 0.25, -h * 0.45); ctx.lineTo(w * 0.25, -h * 0.45); ctx.stroke(); ctx.restore(); };
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, s * 0.52, s * 0.36, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // sleeve
  ctx.fillStyle = '#2e1fb1'; mgRound(ctx, -s * 0.2, s * 0.26, s * 0.4, s * 0.26, s * 0.05); ctx.fill(); ctx.strokeStyle = '#1a1077'; ctx.lineWidth = lw; ctx.stroke();
  ctx.fillStyle = '#263ed6'; ctx.fillRect(-s * 0.2, s * 0.26, s * 0.4, s * 0.05);
  const pw = s * 0.46, ph = s * 0.36, px = -pw / 2, py = -s * 0.1;
  if (id === 'P') { const fw = s * 0.11; [-0.165, -0.055, 0.055, 0.165].forEach((o, i) => finger(o * s, py + s * 0.04, fw, s * (i === 0 || i === 3 ? 0.3 : 0.36), o * 0.5)); }
  if (id === 'S') { const fw = s * 0.12; finger(-s * 0.08, py + s * 0.04, fw, s * 0.4, -0.32); finger(s * 0.09, py + s * 0.04, fw, s * 0.4, 0.32); }
  // palm
  mgRound(ctx, px, py, pw, ph, s * 0.12); ctx.fillStyle = sk; ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = lw; ctx.stroke();
  if (id === 'R' || id === 'S') { // curled fingers as knuckles
    const n = id === 'R' ? 4 : 2, kw = pw / 4, k0 = id === 'R' ? px : px + pw / 2;
    for (let i = 0; i < n; i++) { const kx = k0 + kw * (i + 0.5); ctx.beginPath(); ctx.ellipse(kx, py + s * 0.03, kw * 0.52, s * 0.085, 0, 0, Math.PI * 2); ctx.fillStyle = sk; ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(33,18,164,.4)'; ctx.lineWidth = lw * 0.7;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + kw * i, py + s * 0.1); ctx.lineTo(px + kw * i, py + s * 0.18); ctx.stroke(); }
  } else { ctx.strokeStyle = 'rgba(33,18,164,.35)'; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.arc(-s * 0.02, py + ph * 0.75, s * 0.14, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke(); }
  // thumb
  ctx.save(); ctx.translate(px + pw * 0.02, py + ph * 0.55); ctx.rotate(id === 'P' ? -0.9 : -0.25);
  mgRound(ctx, -s * 0.2, -s * 0.06, s * 0.22, s * 0.12, s * 0.06); ctx.fillStyle = sk; ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = lw; ctx.stroke(); ctx.restore();
  ctx.restore();
}
(function () {
  const def = MG.kinds && MG.kinds.bg_rps; if (!def) return;
  const beat = { R: 'S', S: 'P', P: 'R' };
  def.draw = function (ctx, st, L) {
    const u = clamp(Math.min(L.w / 360, L.h / 420), 0.75, 2.6), ids = ['R', 'P', 'S'], labs = [T('bgRock'), T('bgPaper'), T('bgScissors')];
    const font = (px, b) => (b ? 'bold ' : '') + Math.round(px * u) + 'px sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // score pips: first to two wins
    const sc = st.logic.score, top = 22 * u;
    ctx.font = font(15, 1); ctx.fillStyle = MGC.acc;
    ctx.fillText(T('bgYou'), L.w * 0.3, top); ctx.fillText(T('bgOpp'), L.w * 0.7, top);
    for (let side = 0; side < 2; side++) for (let i = 0; i < 2; i++) {
      const x = L.w * (side ? 0.7 : 0.3) + (i - 0.5) * 22 * u, y = top + 22 * u;
      ctx.beginPath(); ctx.arc(x, y, 7 * u, 0, Math.PI * 2); ctx.fillStyle = sc[side] > i ? (side ? '#d06050' : '#8ed07a') : 'rgba(255,255,255,.08)'; ctx.fill();
      ctx.strokeStyle = '#5a85e7'; ctx.lineWidth = 1.5 * u; ctx.stroke();
    }
    ctx.font = font(20, 1); ctx.fillStyle = '#f4f7ff'; ctx.fillText(sc[0] + ' : ' + sc[1], L.w / 2, top + 11 * u);
    const bh = clamp(L.h * 0.24, 70 * u, 120 * u), by = L.h - bh - 14 * u;
    const arenaT = top + 40 * u, arenaB = by - 10 * u, midY = (arenaT + arenaB) / 2, hs = Math.min((arenaB - arenaT) * 0.62, L.w * 0.3);
    const last = st.logic.hist[st.logic.hist.length - 1];
    if (last) {
      const a = last.a, b = last.b, res = a === b ? 0 : beat[a] === b ? 1 : -1;
      const pop = st.reveal > 0 ? 1 + st.reveal * 1.5 : 1;
      rpsHand(ctx, a, L.w * 0.3, midY - hs * 0.08, hs * pop, 0);
      rpsHand(ctx, b, L.w * 0.7, midY - hs * 0.08, hs * pop, 1, '#d9b08a');
      ctx.font = font(24, 1); ctx.fillStyle = MGC.acc; ctx.fillText('VS', L.w / 2, midY - hs * 0.1);
      ctx.font = font(17, 1); ctx.fillStyle = res === 0 ? '#ffffff' : res > 0 ? '#8ed07a' : '#e07060';
      ctx.fillText(res === 0 ? T('bgRoundTie') : res > 0 ? T('bgRoundWin') : T('bgRoundLose'), L.w / 2, midY + hs * 0.5);
      // round history chips
      const H = st.logic.hist.slice(-6), cw = 16 * u, hx = L.w / 2 - (H.length - 1) * cw * 0.65;
      H.forEach((h, i) => { const r = h.a === h.b ? 0 : beat[h.a] === h.b ? 1 : -1; ctx.beginPath(); ctx.arc(hx + i * cw * 1.3, midY + hs * 0.5 + 20 * u, 5 * u, 0, Math.PI * 2); ctx.fillStyle = r > 0 ? '#8ed07a' : r < 0 ? '#e07060' : '#6b8ee0'; ctx.fill(); });
    } else {
      const bob = Math.sin((st.t || 0) * 5) * 6 * u;
      rpsHand(ctx, 'R', L.w * 0.3, midY - hs * 0.15 + bob, hs * 0.8, 0);
      rpsHand(ctx, 'R', L.w * 0.7, midY - hs * 0.15 - bob, hs * 0.8, 1, '#d9b08a');
      ctx.font = font(16, 1); ctx.fillStyle = MGC.acc;
      mgWrap(ctx, T('bgYourTurn'), L.w / 2, midY + hs * 0.42, L.w * 0.86, 18 * u);
    }
    // three big choice cards
    const gap = 10 * u, bw = Math.min(150 * u, (L.w - gap * 4) / 3), total = bw * 3 + gap * 2, x0 = (L.w - total) / 2;
    st.btns = { x0, y: by, bw, bh, gap };
    const myTurn = st.logic.turn === 0 && !st.won && !st.lost;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (bw + gap);
      mgRound(ctx, x, by, bw, bh, 10 * u);
      const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, myTurn ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.2)'); g.addColorStop(1, myTurn ? 'rgba(80,60,220,.75)' : 'rgba(40,30,150,.6)');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = myTurn ? MGC.acc : '#2b42d7'; ctx.lineWidth = 2 * u; ctx.stroke();
      const hsz = Math.min(bh * 0.62, bw * 0.7);
      rpsHand(ctx, ids[i], x + bw / 2, by + bh * 0.38, hsz, 0);
      ctx.font = font(13, 1); ctx.fillStyle = '#f4f7ff'; ctx.textBaseline = 'middle';
      let lab = labs[i]; while (ctx.measureText(lab).width > bw - 8 && lab.length > 3) lab = lab.slice(0, -2) + '…';
      ctx.fillText(lab, x + bw / 2, by + bh - 13 * u);
    }
  };
})();

// ===== v1.18: bolts redraw — side-view nuts on steel rods, two rows on phones, the picked nut lifts off its rod =====
(function () {
  const def = MG.kinds && MG.kinds.bolts; if (!def) return;
  function layout(st, L) {
    const n = st.tubes.length, portrait = L.h > L.w * 1.1;
    const rows = portrait && n > 4 ? 2 : 1, cols = Math.ceil(n / rows);
    const pad = Math.max(10, Math.min(L.w, L.h) * 0.04), cellW = (L.w - pad * 2) / cols, cellH = (L.h - pad * 2) / rows;
    const nutW = Math.min(cellW * 0.74, 90 * (L.dpr || 1)), lift = 1.4;
    let nutH = Math.min(nutW * 0.42, (cellH * 0.86) / (st.H + lift + 0.9));
    const rodH = nutH * (st.H + 0.5), totalH = rodH + nutH * (lift + 0.6);
    const rowH = Math.min(cellH, totalH + pad * 2.5), y00 = (L.h - rowH * rows) / 2;
    const cells = [];
    for (let i = 0; i < n; i++) {
      const r = Math.floor(i / cols), c = i % cols, inRow = r === rows - 1 ? n - cols * (rows - 1) : cols;
      const offX = (cols - inRow) * cellW / 2;
      const cx = pad + offX + c * cellW + cellW / 2, y0 = y00 + r * rowH + (rowH - totalH) / 2, base = y0 + totalH;
      cells.push({ cx, base, top: y0, x: cx - cellW / 2, w: cellW });
    }
    return { cells, nutW, nutH, rodH, lift };
  }
  function nutSide(ctx, cx, y, w, h, col, sel) {
    const x = cx - w / 2;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, shadeHex(col, -0.45)); g.addColorStop(0.18, shadeHex(col, -0.1)); g.addColorStop(0.34, shadeHex(col, 0.25));
    g.addColorStop(0.5, col); g.addColorStop(0.66, shadeHex(col, -0.15)); g.addColorStop(0.84, shadeHex(col, 0.1)); g.addColorStop(1, shadeHex(col, -0.5));
    mgRound(ctx, x, y - h, w, h * 0.92, h * 0.18); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = sel ? '#ffe7a0' : 'rgba(22,13,96,.85)'; ctx.lineWidth = sel ? 2.5 : 1.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1;
    for (const k of [0.33, 0.67]) { ctx.beginPath(); ctx.moveTo(x + w * k, y - h * 0.86); ctx.lineTo(x + w * k, y - h * 0.12); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x + w * 0.1, y - h * 0.84, w * 0.8, Math.max(1, h * 0.1));
  }
  def.draw = function (ctx, st, L) {
    const f = layout(st, L); st.fit2 = f;
    const H = st.H, nw = f.nutW, nh = f.nutH;
    f.cells.forEach((c, i) => {
      const tube = st.tubes[i], done = tube.length === H && tube.every(v => v === tube[0]);
      const rodTop = c.base - f.rodH - nh * 0.3;
      // wooden base
      const bw = nw * 1.35, bx = c.cx - bw / 2;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(c.cx, c.base + nh * 0.22, bw * 0.55, nh * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      const wg = ctx.createLinearGradient(0, c.base - nh * 0.1, 0, c.base + nh * 0.3); wg.addColorStop(0, st.sel === i ? '#ffe066' : '#8a7cff'); wg.addColorStop(1, '#3a2bc4');
      mgRound(ctx, bx, c.base - nh * 0.1, bw, nh * 0.4, nh * 0.12); ctx.fillStyle = wg; ctx.fill(); ctx.strokeStyle = '#180e76'; ctx.lineWidth = 1.2; ctx.stroke();
      // steel rod with thread
      const rw = Math.max(4, nw * 0.16), rg = ctx.createLinearGradient(c.cx - rw / 2, 0, c.cx + rw / 2, 0);
      rg.addColorStop(0, '#5a5a5e'); rg.addColorStop(0.4, '#d8d8dc'); rg.addColorStop(1, '#6a6a70');
      ctx.fillStyle = rg; mgRound(ctx, c.cx - rw / 2, rodTop, rw, c.base - rodTop, rw / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,30,34,.45)'; ctx.lineWidth = 1;
      for (let y = rodTop + 4; y < c.base - 2; y += Math.max(3, nh * 0.18)) { ctx.beginPath(); ctx.moveTo(c.cx - rw / 2, y); ctx.lineTo(c.cx + rw / 2, y + 2); ctx.stroke(); }
      // nuts (the selected top nut floats above the rod)
      for (let k = 0; k < tube.length; k++) {
        const lifted = st.sel === i && k === tube.length - 1;
        const y = lifted ? rodTop - nh * 0.35 - Math.abs(Math.sin((st.t || 0) * 5)) * nh * 0.15 : c.base - nh * 0.1 - k * nh;
        nutSide(ctx, c.cx, y, nw, nh, BTCOL[tube[k] % BTCOL.length], lifted);
      }
      if (done) { ctx.fillStyle = '#8ed07a'; ctx.font = 'bold ' + Math.round(nh * 0.8) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✔', c.cx, rodTop - nh * 0.6); }
    });
  };
  const _ptr = def.pointer;
  def.pointer = function (st, type, x, y) {
    const f = st.fit2; if (!f || type !== 'down') return _ptr.call(this, st, type, x, y);
    let hit = -1; f.cells.forEach((c, i) => { if (x >= c.x && x <= c.x + c.w && y >= c.top - f.nutH && y <= c.base + f.nutH * 0.5) hit = i; });
    // translate the hit into the old hit-test space so the original move logic runs unchanged
    const o = st.fit; if (!o) { st.fit = { padX: 0, tw: 10, gap: 0, padY: 0, th: 10 }; }
    const of = st.fit;
    if (hit < 0) return _ptr.call(this, st, type, -9999, -9999);
    return _ptr.call(this, st, type, of.padX + hit * (of.tw + of.gap) + of.tw / 2, of.padY + 1);
  };
})();

// ===== v1.18: domino — the hand never leaves the screen (wraps into two rows), bigger chain centred on the table =====
(function () {
  const def = MG.kinds && MG.kinds.bg_domino; if (!def) return;
  def.draw = function (ctx, st, L) {
    const g = st.logic, u = clamp(Math.min(L.w / 360, L.h / 480), 0.8, 2.6);
    const hand = g.hands[0], gap = 6 * u;
    // hand: as many per row as fit at a comfortable width
    let hw = Math.min(78 * u, (L.w - 24 * u) / Math.max(1, Math.min(7, hand.length)) - gap);
    let perRow = Math.max(1, Math.floor((L.w - 24 * u + gap) / (hw + gap)));
    if (hw < 48 * u) { hw = 48 * u; perRow = Math.max(1, Math.floor((L.w - 24 * u + gap) / (hw + gap))); }
    const hh = hw * 0.5, hRows = Math.max(1, Math.ceil(hand.length / perRow)), handH = hRows * (hh + gap + 4 * u);
    const hy0 = L.h - handH - 12 * u;
    { // glossy table
      const ty0 = 32 * u, th0 = Math.max(40 * u, hy0 - 14 * u - ty0);
      mgRound(ctx, 10 * u, ty0, L.w - 20 * u, th0, 16 * u); const tg = ctx.createLinearGradient(0, ty0, 0, ty0 + th0); tg.addColorStop(0, '#34d6e0'); tg.addColorStop(1, '#1668c8'); ctx.fillStyle = tg; ctx.fill();
      ctx.strokeStyle = MGC.acc; ctx.lineWidth = 3 * u; ctx.stroke();
      mgRound(ctx, 14 * u, ty0 + 4 * u, L.w - 28 * u, th0 - 8 * u, 13 * u); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
    }
    const legal = g.turn === 0 ? BGLogic.legal(g) : []; st.legal = legal;
    const can = new Set(legal.filter(m => m.t === 'play').map(m => m.tile[0] + ':' + m.tile[1]));
    st.handCells = [];
    hand.forEach((t, i) => {
      const r = Math.floor(i / perRow), c = i % perRow, inRow = Math.min(perRow, hand.length - r * perRow);
      const x = (L.w - inRow * (hw + gap) + gap) / 2 + c * (hw + gap), y = hy0 + r * (hh + gap + 4 * u);
      st.handCells.push({ x: x - gap / 2, y: y - 4 * u, w: hw + gap, h: hh + 8 * u, t });
      const ok = can.has(t[0] + ':' + t[1]) || can.has(t[1] + ':' + t[0]);
      if (ok) { ctx.fillStyle = 'rgba(232,180,90,0.32)'; mgRound(ctx, x - 3 * u, y - 4 * u, hw + 6 * u, hh + 8 * u, 6 * u); ctx.fill(); }
      if (st.sel && st.sel[0] === t[0] && st.sel[1] === t[1]) { ctx.strokeStyle = MGC.acc; ctx.lineWidth = 3 * u; mgRound(ctx, x - 3 * u, y - 4 * u, hw + 6 * u, hh + 8 * u, 6 * u); ctx.stroke(); }
      ctx.globalAlpha = g.turn === 0 && !ok ? 0.75 : 1; dmTile(ctx, x, y, hw, hh, t, 0); ctx.globalAlpha = 1;
    });
    // header line
    ctx.fillStyle = '#ffffff'; ctx.font = Math.round(13 * u) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(T('bgOpp') + ' ×' + g.hands[1].length + '   ·   ' + g.bone.length + '   ·   ' + bgTurnLabel(st), L.w / 2, 18 * u);
    // chain: wrap rows, scale down when long, centred in the free table area
    const tTop = 36 * u, tBot = hy0 - 60 * u, n = g.chain.length;
    let tw = Math.min(64 * u, L.w / 6), th = tw * 0.5, cg = 4 * u;
    const fitRows = () => { const cols = Math.max(1, Math.floor((L.w - 24 * u + cg) / (tw + cg))); return { cols, rows: Math.ceil(Math.max(1, n) / cols) }; };
    let fr = fitRows(); while (fr.rows * (tw + 8 * u) > tBot - tTop && tw > 22 * u) { tw *= 0.9; th = tw * 0.5; fr = fitRows(); }
    const rowH = tw + 6 * u; // doubles stand upright, so a row needs the tile length
    const blockH = fr.rows * rowH, y0 = tTop + Math.max(0, (tBot - tTop - blockH) / 2);
    st.ends = {};
    g.chain.forEach((t, i) => {
      const r = Math.floor(i / fr.cols), c = i % fr.cols, inRow = Math.min(fr.cols, n - r * fr.cols);
      const x = (L.w - inRow * (tw + cg) + cg) / 2 + c * (tw + cg), y = y0 + r * rowH + (tw - th) / 2;
      const isD = t[0] === t[1];
      if (isD) dmTile(ctx, x + (tw - th) / 2, y - (tw - th) / 2, th, tw, t, 1); else dmTile(ctx, x, y, tw, th, t, 0);
      if (i === 0) st.ends.L = { x, y, w: tw, h: th };
      if (i === n - 1) st.ends.R = { x, y, w: tw, h: th };
    });
    if (st.sel && n) for (const k of ['L', 'R']) { const e = st.ends[k]; if (!e) continue; ctx.strokeStyle = 'rgba(232,180,90,.9)'; ctx.setLineDash([5 * u, 4 * u]); ctx.lineWidth = 2 * u; ctx.strokeRect(e.x - 6 * u, e.y - 6 * u, e.w + 12 * u, e.h + 12 * u); ctx.setLineDash([]); }
    // draw / pass
    const extra = legal.find(m => m.t === 'draw' || m.t === 'pass'); st.act = null;
    if (extra) {
      const lab = extra.t === 'draw' ? '+' + g.bone.length : T('bgPass'), bw = 92 * u, bh = 42 * u, bx = (L.w - bw) / 2, by = hy0 - bh - 10 * u;
      mgRound(ctx, bx, by, bw, bh, 8 * u); ctx.fillStyle = '#25189b'; ctx.fill(); ctx.strokeStyle = MGC.acc; ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = '#ffd890'; ctx.font = 'bold ' + Math.round(16 * u) + 'px sans-serif'; ctx.fillText(lab, bx + bw / 2, by + bh / 2);
      st.act = { x: bx, y: by, w: bw, h: bh, mv: extra };
    }
  };
  def.pointer = function (st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    if (st.act && x >= st.act.x && x <= st.act.x + st.act.w && y >= st.act.y && y <= st.act.y + st.act.h) { BGLogic.apply(st.logic, st.act.mv); MG.bump(1); bgSyncEnd(st); return; }
    const cell = (st.handCells || []).find(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
    if (cell) {
      const t = cell.t, opts = (st.legal || []).filter(m => m.t === 'play' && m.tile[0] === t[0] && m.tile[1] === t[1]);
      if (!opts.length) { MG.bump(0); return; }
      if (opts.length === 1) { BGLogic.apply(st.logic, opts[0]); st.sel = null; MG.bump(1); bgSyncEnd(st); return; }
      st.sel = t; ev && ev('click'); return;
    }
    if (st.sel && st.ends) for (const end of ['L', 'R']) {
      const e = st.ends[end]; if (!e) continue;
      if (x >= e.x - 14 && x <= e.x + e.w + 14 && y >= e.y - 14 && y <= e.y + e.h + 14) {
        const mv = (st.legal || []).find(m => m.t === 'play' && m.end === end && m.tile[0] === st.sel[0] && m.tile[1] === st.sel[1]);
        if (mv) { BGLogic.apply(st.logic, mv); st.sel = null; MG.bump(1); bgSyncEnd(st); return; }
      }
    }
  };
})();
