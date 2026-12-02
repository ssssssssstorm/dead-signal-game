'use strict';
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
    ctx.strokeStyle = 'rgba(90,52,24,.35)'; ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.moveTo(-w * 0.25, -h * 0.45); ctx.lineTo(w * 0.25, -h * 0.45); ctx.stroke(); ctx.restore(); };
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, s * 0.52, s * 0.36, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // sleeve
  ctx.fillStyle = '#5a4a36'; mgRound(ctx, -s * 0.2, s * 0.26, s * 0.4, s * 0.26, s * 0.05); ctx.fill(); ctx.strokeStyle = '#2a1c10'; ctx.lineWidth = lw; ctx.stroke();
  ctx.fillStyle = '#7a644a'; ctx.fillRect(-s * 0.2, s * 0.26, s * 0.4, s * 0.05);
  const pw = s * 0.46, ph = s * 0.36, px = -pw / 2, py = -s * 0.1;
  if (id === 'P') { const fw = s * 0.11; [-0.165, -0.055, 0.055, 0.165].forEach((o, i) => finger(o * s, py + s * 0.04, fw, s * (i === 0 || i === 3 ? 0.3 : 0.36), o * 0.5)); }
  if (id === 'S') { const fw = s * 0.12; finger(-s * 0.08, py + s * 0.04, fw, s * 0.4, -0.32); finger(s * 0.09, py + s * 0.04, fw, s * 0.4, 0.32); }
  // palm
  mgRound(ctx, px, py, pw, ph, s * 0.12); ctx.fillStyle = sk; ctx.fill(); ctx.strokeStyle = ln; ctx.lineWidth = lw; ctx.stroke();
  if (id === 'R' || id === 'S') { // curled fingers as knuckles
    const n = id === 'R' ? 4 : 2, kw = pw / 4, k0 = id === 'R' ? px : px + pw / 2;
    for (let i = 0; i < n; i++) { const kx = k0 + kw * (i + 0.5); ctx.beginPath(); ctx.ellipse(kx, py + s * 0.03, kw * 0.52, s * 0.085, 0, 0, Math.PI * 2); ctx.fillStyle = sk; ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(90,52,24,.4)'; ctx.lineWidth = lw * 0.7;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(px + kw * i, py + s * 0.1); ctx.lineTo(px + kw * i, py + s * 0.18); ctx.stroke(); }
  } else { ctx.strokeStyle = 'rgba(90,52,24,.35)'; ctx.lineWidth = lw * 0.7; ctx.beginPath(); ctx.arc(-s * 0.02, py + ph * 0.75, s * 0.14, Math.PI * 1.1, Math.PI * 1.75); ctx.stroke(); }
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
    ctx.font = font(15, 1); ctx.fillStyle = '#e8b45a';
    ctx.fillText(T('bgYou'), L.w * 0.3, top); ctx.fillText(T('bgOpp'), L.w * 0.7, top);
    for (let side = 0; side < 2; side++) for (let i = 0; i < 2; i++) {
      const x = L.w * (side ? 0.7 : 0.3) + (i - 0.5) * 22 * u, y = top + 22 * u;
      ctx.beginPath(); ctx.arc(x, y, 7 * u, 0, Math.PI * 2); ctx.fillStyle = sc[side] > i ? (side ? '#d06050' : '#8ed07a') : 'rgba(255,255,255,.08)'; ctx.fill();
      ctx.strokeStyle = '#c4a06a'; ctx.lineWidth = 1.5 * u; ctx.stroke();
    }
    ctx.font = font(20, 1); ctx.fillStyle = '#f2e6cf'; ctx.fillText(sc[0] + ' : ' + sc[1], L.w / 2, top + 11 * u);
    const bh = clamp(L.h * 0.24, 70 * u, 120 * u), by = L.h - bh - 14 * u;
    const arenaT = top + 40 * u, arenaB = by - 10 * u, midY = (arenaT + arenaB) / 2, hs = Math.min((arenaB - arenaT) * 0.62, L.w * 0.3);
    const last = st.logic.hist[st.logic.hist.length - 1];
    if (last) {
      const a = last.a, b = last.b, res = a === b ? 0 : beat[a] === b ? 1 : -1;
      const pop = st.reveal > 0 ? 1 + st.reveal * 1.5 : 1;
      rpsHand(ctx, a, L.w * 0.3, midY - hs * 0.08, hs * pop, 0);
      rpsHand(ctx, b, L.w * 0.7, midY - hs * 0.08, hs * pop, 1, '#d9b08a');
      ctx.font = font(24, 1); ctx.fillStyle = '#c4a06a'; ctx.fillText('VS', L.w / 2, midY - hs * 0.1);
      ctx.font = font(17, 1); ctx.fillStyle = res === 0 ? '#d8cbb4' : res > 0 ? '#8ed07a' : '#e07060';
      ctx.fillText(res === 0 ? T('bgRoundTie') : res > 0 ? T('bgRoundWin') : T('bgRoundLose'), L.w / 2, midY + hs * 0.5);
      // round history chips
      const H = st.logic.hist.slice(-6), cw = 16 * u, hx = L.w / 2 - (H.length - 1) * cw * 0.65;
      H.forEach((h, i) => { const r = h.a === h.b ? 0 : beat[h.a] === h.b ? 1 : -1; ctx.beginPath(); ctx.arc(hx + i * cw * 1.3, midY + hs * 0.5 + 20 * u, 5 * u, 0, Math.PI * 2); ctx.fillStyle = r > 0 ? '#8ed07a' : r < 0 ? '#e07060' : '#a8a090'; ctx.fill(); });
    } else {
      const bob = Math.sin((st.t || 0) * 5) * 6 * u;
      rpsHand(ctx, 'R', L.w * 0.3, midY - hs * 0.15 + bob, hs * 0.8, 0);
      rpsHand(ctx, 'R', L.w * 0.7, midY - hs * 0.15 - bob, hs * 0.8, 1, '#d9b08a');
      ctx.font = font(16, 1); ctx.fillStyle = '#e8b45a';
      mgWrap(ctx, T('bgYourTurn'), L.w / 2, midY + hs * 0.42, L.w * 0.86, 18 * u);
    }
    // three big choice cards
    const gap = 10 * u, bw = Math.min(150 * u, (L.w - gap * 4) / 3), total = bw * 3 + gap * 2, x0 = (L.w - total) / 2;
    st.btns = { x0, y: by, bw, bh, gap };
    const myTurn = st.logic.turn === 0 && !st.won && !st.lost;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * (bw + gap);
      mgRound(ctx, x, by, bw, bh, 10 * u);
      const g = ctx.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, myTurn ? '#4a3824' : '#3a3026'); g.addColorStop(1, '#241a10');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = myTurn ? '#e8b45a' : '#7a6a50'; ctx.lineWidth = 2 * u; ctx.stroke();
      const hsz = Math.min(bh * 0.62, bw * 0.7);
      rpsHand(ctx, ids[i], x + bw / 2, by + bh * 0.38, hsz, 0);
      ctx.font = font(13, 1); ctx.fillStyle = '#f2e6cf'; ctx.textBaseline = 'middle';
      let lab = labs[i]; while (ctx.measureText(lab).width > bw - 8 && lab.length > 3) lab = lab.slice(0, -2) + '…';
      ctx.fillText(lab, x + bw / 2, by + bh - 13 * u);
    }
  };
})();
