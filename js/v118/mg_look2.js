'use strict';
// ===== v1.18 second pass: checkers, chess, nardy, durak, match-3, arrows, paint — volumetric pieces, textured boards,
// legal-move highlights, first-run tutorials with animated demos, real hints, explicit finish text =====
const MGL = {
  cache: {},
  u(L) { return clamp(Math.min(L.w / 360, L.h / 420), 0.75, 2.6); },
  font(u, px, b) { return (b ? 'bold ' : '') + Math.round(px * u) + 'px sans-serif'; },
  pulse(st, sp) { return 0.5 + 0.5 * Math.sin((st.t || 0) * (sp || 5)); }
};

// ---------- wood / felt textures (tiled, cached) ----------
function mgWood(ctx, base, streak, seed) {
  // (name kept) glossy enamel tile: flat saturated colour, a soft diagonal sheen and a few sparkles
  const key = 'w' + base + seed; let pat = MGL.cache[key];
  if (!pat) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(10,10,80,.2)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 7;
    for (let k = -4; k <= 8; k++) { g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32 + 128, 128); g.stroke(); }
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.08 + mgHash(i, seed + 5) * 0.1).toFixed(3) + ')'; g.beginPath(); g.arc(mgHash(i, seed + 1) * 128, mgHash(i, seed + 2) * 128, 0.8 + mgHash(i, seed + 3) * 1.2, 0, 6.2832); g.fill(); }
    pat = MGL.cache[key] = ctx.createPattern(c, 'repeat');
  }
  return pat;
}
// beveled frame around a board (outer rect x,y,w,h)
function mgFrameBox(ctx, x, y, w, h, u) {
  const acc = MGC.acc;
  ctx.save();
  ctx.shadowColor = 'rgba(6,8,60,.6)'; ctx.shadowBlur = 16 * u; ctx.shadowOffsetY = 5 * u;
  mgRound(ctx, x, y, w, h, 10 * u);
  const fg = ctx.createLinearGradient(x, y, x + w, y + h); fg.addColorStop(0, '#ffffff'); fg.addColorStop(0.18, acc); fg.addColorStop(0.62, shadeHex(acc, -0.28)); fg.addColorStop(1, shadeHex(acc, -0.5));
  ctx.fillStyle = fg; ctx.fill();
  ctx.restore();
  mgRound(ctx, x, y, w, h, 10 * u); ctx.strokeStyle = 'rgba(10,12,80,.75)'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  mgRound(ctx, x + 2 * u, y + 2 * u, w - 4 * u, h * 0.5, 8 * u); const sg = ctx.createLinearGradient(0, y, 0, y + h * 0.5); sg.addColorStop(0, 'rgba(255,255,255,.45)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fill();
}
// dark glass well under translucent tiles
function mgWell(ctx, f, u) { ctx.fillStyle = 'rgba(14,18,96,.82)'; ctx.fillRect(f.x, f.y, f.bw, f.bh); }
// inner shadow along the board edge (square frame: x,y,w,h)
function mgInset(ctx, x, y, w, h, u) {
  const d = 5 * u;
  let g = ctx.createLinearGradient(x, y, x, y + d); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, d);
  g = ctx.createLinearGradient(x, y, x + d, y); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x, y, d, h);
}
// status pill above a board
function mgPill(ctx, cx, y, txt, kind, u) {
  let fs = 13; ctx.font = MGL.font(u, fs, 1);
  while (fs > 9 && ctx.measureText(txt).width + 34 * u > ctx.canvas.width - 12 * u) { fs -= 0.5; ctx.font = MGL.font(u, fs, 1); }
  const tw = ctx.measureText(txt).width, h = 22 * u, w = tw + 30 * u;
  const col = kind === 'me' ? '#5dff9a' : kind === 'bad' ? '#ff7a8a' : kind === 'ai' ? '#cfd8ff' : MGC.acc;
  mgRound(ctx, cx - w / 2, y, w, h, h / 2); ctx.fillStyle = 'rgba(14,16,100,.9)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 1.4 * u; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx - w / 2 + 12 * u, y + h / 2, 4 * u, 0, 6.2832); ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, cx - w / 2 + 21 * u, y + h / 2 + 0.5);
  return h;
}

// ---------- 3D checker (top-down with a visible edge) ----------
function mgDisc(ctx, cx, cy, r, white, king, o) {
  o = o || {}; const lift = o.lift || 0, h = r * 0.24, y = cy - lift;
  ctx.fillStyle = 'rgba(0,0,0,' + (0.34 - Math.min(0.18, lift / r * 0.12)) + ')';
  ctx.beginPath(); ctx.ellipse(cx + r * 0.06, cy + h + r * 0.16, r * (1 + lift / r * 0.12), r * 0.9, 0, 0, 6.2832); ctx.fill();
  const cor = MGC.kind === 'bg_nardy';
  ctx.fillStyle = white ? '#7f8fe8' : cor ? '#a8123c' : '#241a8a';
  ctx.beginPath(); ctx.arc(cx, y + h, r, 0, Math.PI); ctx.lineTo(cx - r, y); ctx.lineTo(cx + r, y); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, y + h, r, 0, 6.2832); ctx.fill();
  const g = ctx.createRadialGradient(cx - r * 0.35, y - r * 0.4, r * 0.05, cx, y, r * 1.1);
  if (white) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#eef1ff'); g.addColorStop(1, '#a9b8ff'); }
  else if (cor) { g.addColorStop(0, '#ffb0c0'); g.addColorStop(0.5, '#ff4f78'); g.addColorStop(1, '#c0204c'); }
  else { g.addColorStop(0, '#8a7cff'); g.addColorStop(0.5, '#3a2bc4'); g.addColorStop(1, '#1a1070'); }
  ctx.beginPath(); ctx.arc(cx, y, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = Math.max(1, r * 0.06); ctx.strokeStyle = white ? '#2f3fb0' : '#0a0640'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, y, r * 0.68, 0, 6.2832); ctx.strokeStyle = white ? 'rgba(36,21,166,.45)' : 'rgba(255,255,255,.16)'; ctx.lineWidth = Math.max(1, r * 0.07); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, y, r * 0.5, Math.PI * 1.05, Math.PI * 1.65); ctx.strokeStyle = white ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(1, r * 0.08); ctx.stroke();
  if (king) {
    const w = r * 0.78;
    ctx.beginPath(); ctx.moveTo(cx - w, y + r * 0.3); ctx.lineTo(cx - w, y - r * 0.25); ctx.lineTo(cx - w * 0.5, y + r * 0.02); ctx.lineTo(cx, y - r * 0.38); ctx.lineTo(cx + w * 0.5, y + r * 0.02); ctx.lineTo(cx + w, y - r * 0.25); ctx.lineTo(cx + w, y + r * 0.3); ctx.closePath();
    const kg = ctx.createLinearGradient(0, y - r * 0.4, 0, y + r * 0.3); kg.addColorStop(0, '#fff0a8'); kg.addColorStop(1, '#396eea');
    ctx.fillStyle = kg; ctx.fill(); ctx.strokeStyle = '#1a0c9f'; ctx.lineWidth = Math.max(1, r * 0.06); ctx.lineJoin = 'round'; ctx.stroke();
  }
}

// ---------- chess pieces: lathe-style silhouettes, shaded once into a cached sprite ----------
// right-half outlines in a 100-unit box (x>=0, y from +50 at the base to -50 at the top); the left half is mirrored
const MG_CHESS = {
  p: { h: [[0, 50], [25, 50], [25, 44], [19, 40], [12, 30], [8, 14], [7, 6], [13, 2], [13, -2], [8, -4], [0, -4]], balls: [[0, -14, 12.5]], rings: [[2, 13], [40, 19]] },
  r: { h: [[0, 50], [26, 50], [26, 44], [20, 40], [17, 34], [15, -14], [21, -20], [24, -24], [24, -42], [15, -42], [15, -34], [5, -34], [5, -42], [0, -42]], rings: [[-14, 15], [40, 20], [-24, 24]] },
  b: { h: [[0, 50], [26, 50], [26, 44], [20, 40], [13, 32], [8, 14], [7, 2], [14, -4], [14, -8], [8, -10], [12, -18], [13, -26], [8, -38], [0, -42]], balls: [[0, -45, 4.5]], rings: [[-4, 14], [40, 20]], slit: [[-3, -30], [6, -20]] },
  q: { h: [[0, 50], [27, 50], [27, 44], [22, 40], [15, 30], [10, 10], [9, -4], [13, -8], [13, -12], [20, -16], [24, -34], [16, -29], [12, -40], [5, -31], [0, -42]], balls: [[24, -38, 4.2], [-24, -38, 4.2], [12, -44, 4.2], [-12, -44, 4.2], [0, -47, 4.5]], rings: [[-8, 13], [40, 22], [-14, 15]] },
  k: { h: [[0, 50], [27, 50], [27, 44], [22, 40], [15, 30], [10, 10], [9, -4], [13, -8], [13, -12], [20, -18], [22, -30], [14, -34], [3, -34], [3, -38], [8, -38], [8, -44], [3, -44], [3, -50], [0, -50]], rings: [[-8, 13], [40, 22], [-14, 15]] },
  n: { full: [[-24, 50], [24, 50], [24, 44], [17, 40], [19, 20], [17, 0], [14, -14], [10, -30], [6, -42], [2, -49], [-2, -40], [-8, -36], [-14, -30], [-26, -14], [-28, -8], [-26, -2], [-18, -4], [-12, -8], [-8, -2], [-14, 8], [-20, 22], [-18, 32], [-17, 40], [-24, 44]], eye: [-7, -24], rings: [[40, 19]] }
};
function mgChessSprite(p, ts) {
  const key = 'c' + p + Math.round(ts); let s = MGL.cache[key]; if (s) return s;
  const S = Math.ceil(ts * 1.1), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const white = p === p.toUpperCase(), def = MG_CHESS[p.toLowerCase()], sc = ts * 0.9 / 100;
  const base = white ? '#fff1b8' : '#3b2fc9', line = white ? '#1c2470' : '#0a0640';
  g.save(); g.translate(S / 2, S / 2 + ts * 0.02); g.scale(sc, sc); g.lineJoin = 'round'; g.lineCap = 'round';
  const shapes = [];
  if (def.full) shapes.push(() => { g.beginPath(); def.full.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); });
  else shapes.push(() => { g.beginPath(); def.h.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = def.h.length - 2; i >= 1; i--) g.lineTo(-def.h[i][0], def.h[i][1]); g.closePath(); });
  for (const [bx, by, br] of (def.balls || [])) shapes.push(() => { g.beginPath(); g.arc(bx, by, br, 0, 6.2832); });
  g.lineWidth = 5.5; g.strokeStyle = line; for (const f of shapes) { f(); g.stroke(); }
  g.fillStyle = base; for (const f of shapes) { f(); g.fill(); }
  g.restore();
  g.globalCompositeOperation = 'source-atop';
  const hw = 27 * sc, lg = g.createLinearGradient(S / 2 - hw, 0, S / 2 + hw, 0);
  if (white) { lg.addColorStop(0, 'rgba(39,23,186,.5)'); lg.addColorStop(0.25, 'rgba(255,255,255,.55)'); lg.addColorStop(0.5, 'rgba(255,255,255,.08)'); lg.addColorStop(0.8, 'rgba(27,50,199,.2)'); lg.addColorStop(1, 'rgba(30,17,145,.55)'); }
  else { lg.addColorStop(0, 'rgba(0,0,0,.45)'); lg.addColorStop(0.25, 'rgba(255,255,255,.42)'); lg.addColorStop(0.45, 'rgba(255,255,255,.04)'); lg.addColorStop(1, 'rgba(0,0,0,.55)'); }
  g.fillStyle = lg; g.fillRect(0, 0, S, S);
  g.save(); g.translate(S / 2, S / 2 + ts * 0.02); g.scale(sc, sc);
  g.strokeStyle = white ? 'rgba(33,19,165,.38)' : 'rgba(0,0,0,.55)'; g.lineWidth = 2.2;
  for (const [y, w] of (def.rings || [])) { g.beginPath(); g.ellipse(0, y, w, 3.2, 0, 0, Math.PI); g.stroke(); }
  if (def.slit) { g.beginPath(); g.moveTo(def.slit[0][0], def.slit[0][1]); g.lineTo(def.slit[1][0], def.slit[1][1]); g.lineWidth = 3; g.stroke(); }
  if (def.eye) { g.beginPath(); g.arc(def.eye[0], def.eye[1], 2.6, 0, 6.2832); g.fillStyle = white ? '#160b75' : '#b8ccf9'; g.fill(); }
  g.restore();
  const vg = g.createLinearGradient(0, S * 0.1, 0, S * 0.95); vg.addColorStop(0, 'rgba(255,255,255,.16)'); vg.addColorStop(0.6, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.3)');
  g.fillStyle = vg; g.fillRect(0, 0, S, S);
  s = MGL.cache[key] = { c, S }; return s;
}
function mgChessPiece(ctx, p, cx, cy, ts, o) {
  o = o || {}; const s = mgChessSprite(p, ts);
  ctx.fillStyle = 'rgba(0,0,0,' + (o.lift ? 0.2 : 0.3) + ')'; ctx.beginPath(); ctx.ellipse(cx + ts * 0.03, cy + ts * 0.38 + (o.lift ? ts * 0.04 : 0), ts * (o.lift ? 0.32 : 0.28), ts * 0.07, 0, 0, 6.2832); ctx.fill();
  ctx.drawImage(s.c, cx - s.S / 2, cy - s.S / 2 - (o.lift || 0));
}

// slide animation of the last move (pieces glide to the target square)
function mgSlide(st, f) {
  if (st.last && st._lastSeen !== st.last) { st._lastSeen = st.last; st.slideT0 = st.t || 0; }
  if (!st.last || st.last.r2 == null) return null;
  const k = ((st.t || 0) - (st.slideT0 || 0)) / 0.22; if (k >= 1 || k < 0) return null;
  const e = 1 - Math.pow(1 - k, 3), l = st.last;
  return { r2: l.r2, c2: l.c2, dx: (l.c - l.c2) * f.ts * (1 - e), dy: (l.r - l.r2) * f.ts * (1 - e), k };
}
function mgDot(ctx, cx, cy, r, pulse, col) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * (1.9 + pulse * 0.3)); g.addColorStop(0, col || 'rgba(255,224,120,.95)'); g.addColorStop(0.5, 'rgba(255,200,80,.5)'); g.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r * (1.9 + pulse * 0.3), 0, 6.2832); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fillStyle = '#fff2b8'; ctx.fill(); ctx.strokeStyle = '#1f3aeb'; ctx.lineWidth = Math.max(1, r * 0.25); ctx.stroke();
}
function mgCapRing(ctx, x, y, ts, pulse) {
  ctx.strokeStyle = 'rgba(255,90,70,' + (0.65 + pulse * 0.3) + ')'; ctx.lineWidth = Math.max(2, ts * 0.075);
  const m = ts * 0.1, l = ts * 0.26;
  for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const px = x + (sx ? ts - m : m), py = y + (sy ? ts - m : m), dx = sx ? -1 : 1, dy = sy ? -1 : 1;
    ctx.beginPath(); ctx.moveTo(px, py + dy * l); ctx.lineTo(px, py); ctx.lineTo(px + dx * l, py); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,60,40,' + (0.14 + pulse * 0.1) + ')'; ctx.fillRect(x, y, ts, ts);
}
// fit for 8x8 boards: tight margins so the board takes the full width on narrow phones
function mgBoardBox(L, u, top, bot) {
  const m = 3 * u, fp = 5 * u, areaH = L.h - top - bot - 2 * m;
  const ts = Math.floor(Math.min((L.w - 2 * (m + fp)) / 8, (areaH - 2 * fp) / 8));
  const bw = ts * 8, x = Math.round((L.w - bw) / 2), y = Math.round(top + m + fp + Math.max(0, (areaH - 2 * fp - bw) / 2));
  return { ts, x, y, bw, bh: bw, pad: m + fp, fp, u };
}
function mgCoords(ctx, f, onLight, onDark) {
  ctx.font = MGL.font(1, Math.max(8, Math.floor(f.ts * 0.22))); ctx.textBaseline = 'middle';
  const files = 'abcdefgh';
  for (let c = 0; c < 8; c++) { ctx.textAlign = 'right'; ctx.fillStyle = (7 + c) % 2 ? onDark : onLight; ctx.fillText(files[c], f.x + (c + 1) * f.ts - f.ts * 0.07, f.y + f.bh - f.ts * 0.14); }
  for (let r = 0; r < 8; r++) { ctx.textAlign = 'left'; ctx.fillStyle = r % 2 ? onDark : onLight; ctx.fillText(String(8 - r), f.x + f.ts * 0.07, f.y + r * f.ts + f.ts * 0.15); }
}

// ---------- shared 8x8 board painting (checkers + chess) ----------
function mgBoard8(ctx, f, u, pal, st) {
  mgFrameBox(ctx, f.x - f.fp, f.y - f.fp, f.bw + f.fp * 2, f.bh + f.fp * 2, u);
  const pl = mgWood(ctx, pal.light, pal.lightStreak, 11), pd = mgWood(ctx, pal.dark, pal.darkStreak, 29);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? pd : pl; ctx.fillRect(f.x + c * f.ts, f.y + r * f.ts, f.ts, f.ts);
  }
  ctx.fillStyle = 'rgba(0,0,0,.07)';
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2) ctx.fillRect(f.x + c * f.ts, f.y + r * f.ts, f.ts, 1);
  mgInset(ctx, f.x, f.y, f.bw, f.bh, u);
  mgCoords(ctx, f, pal.onLight, pal.onDark);
}
function mgSqGlow(ctx, x, y, ts, col, a) { ctx.fillStyle = col.replace('A', a); ctx.fillRect(x, y, ts, ts); }

// ---------- chess ----------
(function () {
  const ch = MG.kinds.bg_chess, ck = MG.kinds.bg_checkers; if (!ch || !ck) return;
  const PCH = { light: '#cfeaff', lightStreak: '', dark: '#4a82f0', darkStreak: '', onLight: '#3a66c8', onDark: '#e6f0ff' };
  const PCK = { light: '#ffe3ec', lightStreak: '', dark: '#e0357a', darkStreak: '', onLight: '#c02a68', onDark: '#ffe3ec' };
  ch.draw = function (ctx, st, L) {
    const u = MGL.u(L), promoH = st.promo ? 76 * u : 0;
    const f = mgBoardBox(L, u, 34 * u, promoH); st.fit = f;
    const g = st.logic, pulse = MGL.pulse(st, 5);
    const moves = (g.turn === 0 && !st.promo) ? BGLogic.legal(g) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) { const k = m.r2 + ',' + m.c2; (dests[k] = dests[k] || []).push(m); }
    st.dests = dests;
    let ckR = -1, ckC = -1, inChk = false;
    if (typeof BGLogic.inCheck === 'function' && BGLogic.inCheck(g.b, g.turn)) {
      inChk = true; const want = g.turn === 0 ? 'K' : 'k';
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (g.b[r][c] === want) { ckR = r; ckC = c; }
    }
    mgBoard8(ctx, f, u, PCH, st);
    const X = (c) => f.x + c * f.ts, Y = (r) => f.y + r * f.ts;
    if (st.last) for (const [r, c] of [[st.last.r, st.last.c], [st.last.r2, st.last.c2]]) { ctx.fillStyle = 'rgba(255,205,80,.36)'; ctx.fillRect(X(c), Y(r), f.ts, f.ts); }
    if (ckR >= 0) { const gg = ctx.createRadialGradient(X(ckC) + f.ts / 2, Y(ckR) + f.ts / 2, 0, X(ckC) + f.ts / 2, Y(ckR) + f.ts / 2, f.ts * 0.75); gg.addColorStop(0, 'rgba(255,40,30,' + (0.75 + pulse * 0.2) + ')'); gg.addColorStop(1, 'rgba(255,40,30,0)'); ctx.fillStyle = gg; ctx.fillRect(X(ckC) - f.ts * 0.2, Y(ckR) - f.ts * 0.2, f.ts * 1.4, f.ts * 1.4); }
    if (st.sel) { ctx.fillStyle = 'rgba(255,205,80,.55)'; ctx.fillRect(X(st.sel[1]), Y(st.sel[0]), f.ts, f.ts); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = Math.max(2, f.ts * 0.06); ctx.strokeRect(X(st.sel[1]) + 1, Y(st.sel[0]) + 1, f.ts - 2, f.ts - 2); }
    for (const k in dests) { const [r, c] = k.split(',').map(Number); if (!g.b[r][c]) mgDot(ctx, X(c) + f.ts / 2, Y(r) + f.ts / 2, f.ts * 0.13, pulse); }
    const sl = mgSlide(st, f);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = g.b[r][c]; if (!p || (sl && sl.r2 === r && sl.c2 === c)) continue;
      mgChessPiece(ctx, p, X(c) + f.ts / 2, Y(r) + f.ts / 2, f.ts, { lift: st.sel && st.sel[0] === r && st.sel[1] === c ? f.ts * 0.05 : 0 });
    }
    for (const k in dests) { const [r, c] = k.split(',').map(Number); if (g.b[r][c]) mgCapRing(ctx, X(c), Y(r), f.ts, pulse); }
    if (sl) mgChessPiece(ctx, g.b[sl.r2][sl.c2], X(sl.c2) + f.ts / 2 + sl.dx, Y(sl.r2) + f.ts / 2 + sl.dy, f.ts, { lift: f.ts * 0.06 * Math.sin(sl.k * 3.14) });
    const over = BGLogic.status(g).over;
    let lab = '', kind = 'ai';
    if (!over) {
      if (g.turn === 0) { kind = inChk ? 'bad' : 'me'; lab = inChk ? T('bgCheckYou') : st.sel ? T('bgPickDest') : T('bgPickPiece'); }
      else { lab = inChk ? T('bgCheckAi') : T('bgAiThinks'); kind = inChk ? 'me' : 'ai'; }
      mgPill(ctx, L.w / 2, Math.max(7 * u, f.y - f.fp - 30 * u), lab, kind, u);
    }
    if (st.promo) {
      const opts = ['Q', 'R', 'B', 'N'], py = L.h - promoH + 8 * u, pw = Math.min(L.w - 16 * u, f.ts * 8), ps = pw / 4, px = (L.w - pw) / 2;
      st.promoFit = { x: px, y: py, s: ps, h: promoH - 12 * u };
      ctx.fillStyle = 'rgba(21,13,94,.9)'; ctx.fillRect(0, py - 8 * u, L.w, promoH + 8 * u);
      ctx.font = MGL.font(u, 13, 1); ctx.fillStyle = MGC.acc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(T('bgPromo'), L.w / 2, py + 6 * u);
      for (let i = 0; i < 4; i++) {
        mgRound(ctx, px + i * ps + 4 * u, py + 16 * u, ps - 8 * u, promoH - 30 * u, 8 * u); ctx.fillStyle = '#211689'; ctx.fill(); ctx.strokeStyle = MGC.acc; ctx.lineWidth = 1.5 * u; ctx.stroke();
        const sz = Math.min(ps - 12 * u, promoH - 26 * u); mgChessPiece(ctx, opts[i], px + i * ps + ps / 2, py + 16 * u + (promoH - 30 * u) / 2, sz);
      }
    }
  };
  // ---------- checkers ----------
  ck.draw = function (ctx, st, L) {
    const u = MGL.u(L), f = mgBoardBox(L, u, 34 * u, 0); st.fit = f;
    const g = st.logic, pulse = MGL.pulse(st, 5);
    const moves = g.turn === 0 ? BGLogic.legal(g) : [];
    const dests = {};
    if (st.sel) for (const m of moves) if (m.r === st.sel[0] && m.c === st.sel[1]) { const e = m.path[m.path.length - 1]; dests[e.r + ',' + e.c] = m; }
    st.dests = dests;
    const movable = {}; for (const m of moves) movable[m.r + ',' + m.c] = 1;
    const mustCap = moves.length && moves.some(m => m.path[0].jr != null);
    mgBoard8(ctx, f, u, PCK, st);
    const X = (c) => f.x + c * f.ts, Y = (r) => f.y + r * f.ts, rad = f.ts * 0.37;
    if (st.last) for (const [r, c] of [[st.last.r, st.last.c], [st.last.r2, st.last.c2]]) { ctx.fillStyle = 'rgba(255,205,80,.3)'; ctx.fillRect(X(c), Y(r), f.ts, f.ts); }
    if (st.sel) { ctx.fillStyle = 'rgba(255,205,80,.45)'; ctx.fillRect(X(st.sel[1]), Y(st.sel[0]), f.ts, f.ts); }
    for (const k in dests) { const [r, c] = k.split(',').map(Number); const m = dests[k]; mgDot(ctx, X(c) + f.ts / 2, Y(r) + f.ts / 2, f.ts * 0.13, pulse, m.path[0].jr != null ? 'rgba(255,130,100,.95)' : null); }
    const sl = mgSlide(st, f);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = g.b[r][c]; if (!v || (sl && sl.r2 === r && sl.c2 === c)) continue;
      const sel = st.sel && st.sel[0] === r && st.sel[1] === c, cx = X(c) + f.ts / 2, cy = Y(r) + f.ts / 2;
      if (!st.sel && movable[r + ',' + c]) { ctx.beginPath(); ctx.arc(cx, cy + rad * 0.15, rad * (1.12 + pulse * 0.08), 0, 6.2832); ctx.strokeStyle = mustCap ? 'rgba(255,120,90,' + (0.5 + pulse * 0.4) + ')' : 'rgba(255,215,100,' + (0.35 + pulse * 0.4) + ')'; ctx.lineWidth = Math.max(2, f.ts * 0.05); ctx.stroke(); }
      mgDisc(ctx, cx, cy, rad, v > 0, Math.abs(v) === 2, { lift: sel ? rad * 0.22 : 0 });
    }
    if (sl) { const v = g.b[sl.r2][sl.c2]; mgDisc(ctx, X(sl.c2) + f.ts / 2 + sl.dx, Y(sl.r2) + f.ts / 2 + sl.dy, rad, v > 0, Math.abs(v) === 2, { lift: rad * 0.25 * Math.sin(sl.k * 3.14) }); }
    if (!BGLogic.status(g).over) {
      let lab, kind;
      if (g.turn === 0) { kind = 'me'; lab = mustCap ? T('bgMustCapture') : st.sel ? T('bgPickDest') : T('bgPickPiece'); if (mustCap && !st.sel) kind = 'bad'; }
      else { lab = T('bgAiThinks'); kind = 'ai'; }
      mgPill(ctx, L.w / 2, Math.max(7 * u, f.y - f.fp - 30 * u), lab, kind, u);
    }
  };
})();

// ---------- playing cards ----------
function mgSuit(ctx, s, cx, cy, z, col) {
  ctx.fillStyle = col; ctx.beginPath();
  if (s === 'h') { ctx.moveTo(cx, cy + z * 0.9); ctx.bezierCurveTo(cx - z * 1.35, cy + z * 0.1, cx - z * 0.95, cy - z * 0.95, cx, cy - z * 0.35); ctx.bezierCurveTo(cx + z * 0.95, cy - z * 0.95, cx + z * 1.35, cy + z * 0.1, cx, cy + z * 0.9); }
  else if (s === 'd') { ctx.moveTo(cx, cy - z); ctx.lineTo(cx + z * 0.72, cy); ctx.lineTo(cx, cy + z); ctx.lineTo(cx - z * 0.72, cy); }
  else if (s === 's') { ctx.moveTo(cx, cy - z * 0.95); ctx.bezierCurveTo(cx + z * 1.4, cy - z * 0.05, cx + z * 0.95, cy + z * 0.95, cx, cy + z * 0.4); ctx.bezierCurveTo(cx - z * 0.95, cy + z * 0.95, cx - z * 1.4, cy - z * 0.05, cx, cy - z * 0.95); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - z * 0.1, cy + z * 0.3); ctx.lineTo(cx - z * 0.38, cy + z * 0.95); ctx.lineTo(cx + z * 0.38, cy + z * 0.95); ctx.lineTo(cx + z * 0.1, cy + z * 0.3); }
  else { ctx.arc(cx, cy - z * 0.42, z * 0.42, 0, 6.2832); ctx.moveTo(cx - z * 0.4 + z * 0.42, cy + z * 0.2); ctx.arc(cx - z * 0.45, cy + z * 0.2, z * 0.42, 0, 6.2832); ctx.moveTo(cx + z * 0.45 + z * 0.42, cy + z * 0.2); ctx.arc(cx + z * 0.45, cy + z * 0.2, z * 0.42, 0, 6.2832); ctx.fill(); ctx.beginPath(); ctx.moveTo(cx - z * 0.08, cy); ctx.lineTo(cx - z * 0.36, cy + z * 0.95); ctx.lineTo(cx + z * 0.36, cy + z * 0.95); ctx.lineTo(cx + z * 0.08, cy); }
  ctx.fill();
}
const MG_PIPS = { 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], 7: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, -0.5]], 8: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [0, -0.5], [0, 0.5]],
  9: [[-1, -1], [1, -1], [-1, -0.34], [1, -0.34], [-1, 0.34], [1, 0.34], [-1, 1], [1, 1], [0, 0]], 10: [[-1, -1], [1, -1], [-1, -0.34], [1, -0.34], [-1, 0.34], [1, 0.34], [-1, 1], [1, 1], [0, -0.67], [0, 0.67]] };
function mgCard(ctx, x, y, w, h, c, up, o) {
  o = o || {}; const r = w * 0.09;
  if (!o.noShadow) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = w * 0.12; ctx.shadowOffsetX = w * 0.02; ctx.shadowOffsetY = w * 0.04; mgRound(ctx, x, y, w, h, r); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore(); }
  mgRound(ctx, x, y, w, h, r);
  if (!up) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#8a5cff'); g.addColorStop(1, '#3a1fb4'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, w * 0.05); ctx.stroke();
    ctx.save(); mgRound(ctx, x + w * 0.1, y + w * 0.1, w * 0.8, h - w * 0.2, r * 0.6); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.3)'; ctx.lineWidth = 1;
    const st = Math.max(5, w * 0.17);
    for (let i = -h; i < w + h; i += st) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i + h, y + h); ctx.moveTo(x + i + h, y); ctx.lineTo(x + i, y + h); ctx.stroke(); }
    ctx.restore();
    mgRound(ctx, x + w * 0.1, y + w * 0.1, w * 0.8, h - w * 0.2, r * 0.6); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 0.16, 0, 6.2832); ctx.fillStyle = '#f4f7ff'; ctx.fill(); ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, w * 0.09, 0, 6.2832); ctx.fillStyle = '#5a2cd0'; ctx.fill();
    return;
  }
  const fg = ctx.createLinearGradient(x, y, x, y + h); fg.addColorStop(0, '#ffffff'); fg.addColorStop(1, '#cad8fa'); ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = '#1a1077'; ctx.lineWidth = Math.max(1, w * 0.03); ctx.stroke();
  if (!c) return;
  const suit = c.slice(-1), rank = c.slice(0, -1), col = (suit === 'h' || suit === 'd') ? '#c4182c' : '#16161a';
  const idx = (flip) => {
    ctx.save(); if (flip) { ctx.translate(x + w, y + h); ctx.rotate(Math.PI); } else ctx.translate(x, y);
    ctx.fillStyle = col; ctx.font = 'bold ' + Math.round(w * (rank.length > 1 ? 0.27 : 0.32)) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(rank, w * 0.2, h * 0.12);
    mgSuit(ctx, suit, w * 0.2, h * 0.12 + w * 0.27, w * 0.1, col); ctx.restore();
  };
  idx(false); idx(true);
  const cx = x + w / 2, cy = y + h / 2;
  if (rank === 'A') mgSuit(ctx, suit, cx, cy, w * 0.3, col);
  else if (MG_PIPS[rank]) { const z = w * 0.105; for (const [px, py] of MG_PIPS[rank]) mgSuit(ctx, suit, cx + px * w * 0.2, cy + py * h * 0.29, z, col); }
  else {
    const fw = w * 0.5, fh = h * 0.62; mgRound(ctx, cx - fw / 2, cy - fh / 2, fw, fh, w * 0.05); ctx.fillStyle = suit === 'h' || suit === 'd' ? 'rgba(196,24,44,.1)' : 'rgba(30,30,40,.1)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * 0.025); ctx.stroke();
    ctx.fillStyle = col; ctx.font = 'bold ' + Math.round(w * 0.36) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(rank, cx, cy - fh * 0.14);
    mgSuit(ctx, suit, cx, cy + fh * 0.26, w * 0.14, col);
  }
  if (o.dim) { mgRound(ctx, x, y, w, h, r); ctx.fillStyle = 'rgba(23,13,106,' + o.dim + ')'; ctx.fill(); }
}
function mgFelt(ctx, L, u) {
  const x = 10 * u, y = 10 * u, w = L.w - 20 * u, h = L.h - 20 * u;
  mgRound(ctx, x, y, w, h, 14 * u); const g = ctx.createRadialGradient(L.w / 2, L.h * 0.45, 10, L.w / 2, L.h * 0.45, Math.max(L.w, L.h) * 0.7); g.addColorStop(0, '#3ee0c8'); g.addColorStop(0.6, '#13a0b0'); g.addColorStop(1, '#0c5f98'); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = MGC.acc; ctx.lineWidth = 4 * u; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5 * u; mgRound(ctx, x + 3 * u, y + 3 * u, w - 6 * u, h - 6 * u, 12 * u); ctx.stroke();
}
// ---------- durak ----------
(function () {
  const dk = MG.kinds.bg_durak; if (!dk) return;
  dk.draw = function (ctx, st, L) {
    const u = MGL.u(L), g = st.logic, hand = g.hands[0], n = hand.length, pulse = MGL.pulse(st, 5), M = 16 * u;
    mgFelt(ctx, L, u);
    const cw = clamp(Math.min((L.w - 2 * M) / 5.6, L.h * 0.2 / 1.42), 34 * u, 82 * u), ch = cw * 1.42;
    const legal = g.turn === 0 ? BGLogic.legal(g) : [];
    // status pill
    const over = BGLogic.status(g).over;
    if (!over) {
      let lab = T('bgAiThinks'), kind = 'ai';
      if (g.turn === 0) {
        kind = 'me';
        lab = g.phase === 'defend' ? T('dkDef') : g.phase === 'throw' ? T('dkThrow') : g.table.length ? T('dkAtk1') : T('dkAtk0');
      }
      mgPill(ctx, L.w / 2, 14 * u, lab, kind, u);
    }
    // opponent hand (backs, overlapped) + deck
    const ocw = cw * 0.62, och = ocw * 1.42, oy = 42 * u, n2 = g.hands[1].length;
    const deckW = ocw * 0.62 + och + 8 * u, deckX = M;
    const fanW = L.w - 2 * M - 2 * deckW, ostep = n2 > 1 ? Math.min(ocw * 0.62, (fanW - ocw) / (n2 - 1)) : 0, ox0 = (L.w - (ocw + ostep * Math.max(0, n2 - 1))) / 2;
    for (let i = 0; i < n2; i++) mgCard(ctx, ox0 + i * ostep, oy, ocw, och, null, 0, { noShadow: i < n2 - 1 && i % 2 });
    ctx.font = MGL.font(u, 11, 1); ctx.fillStyle = '#f4f7ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(T('bgOpp') + ': ' + n2, L.w / 2, oy + och + 9 * u);
    if (g.trumpCard) {
      ctx.save(); ctx.translate(deckX + ocw * 0.62 + och * 0.5, oy + och / 2); ctx.rotate(Math.PI / 2); mgCard(ctx, -ocw / 2, -och / 2, ocw, och, g.trumpCard, 1, {}); ctx.restore();
    }
    const pile = g.deck.length ? Math.min(4, Math.max(1, Math.ceil(g.deck.length / 9))) : 0;
    for (let i = 0; i < pile; i++) mgCard(ctx, deckX - i * 1.5 * u, oy - i * 1.5 * u, ocw, och, null, 0, { noShadow: i < pile - 1 });
    if (pile) { ctx.font = MGL.font(u, 13, 1); ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3 * u; ctx.strokeText(String(g.deck.length), deckX + ocw / 2, oy + och * 0.5); ctx.fillText(String(g.deck.length), deckX + ocw / 2, oy + och * 0.5); }
    else if (g.trumpCard) { ctx.beginPath(); ctx.arc(deckX + ocw / 2, oy + och / 2, ocw * 0.42, 0, 6.2832); ctx.fillStyle = '#f7f1e0'; ctx.fill(); mgSuit(ctx, g.trump, deckX + ocw / 2, oy + och / 2, ocw * 0.26, (g.trump === 'h' || g.trump === 'd') ? '#c4182c' : '#16161a'); }
    // trump label
    ctx.font = MGL.font(u, 10); ctx.fillStyle = '#e8c878'; ctx.textAlign = 'left'; ctx.fillText(T('bgTrump'), deckX, oy + och + 9 * u);
    // hand geometry and action strip
    const hy = L.h - ch - 18 * u, bh = 40 * u, ay = hy - bh - 14 * u;
    const step = n > 1 ? Math.min(cw * 1.08, (L.w - 2 * M - cw) / (n - 1)) : 0, hx0 = (L.w - (cw + step * Math.max(0, n - 1))) / 2;
    st.handFit = { x: hx0, y: hy, step, cw, ch, n };
    // table
    const tTop = oy + och + 20 * u, tBot = ay - 4 * u, pairs = g.table.length;
    const tcw = Math.min(cw * 0.96, (L.w - 2 * M) / (Math.max(pairs, 1) * 1.34 + 0.34)), tch = tcw * 1.42, pitch = tcw * 1.34;
    const spanW = pairs ? pitch * (pairs - 1) + tcw * 1.28 : 0, tx0 = (L.w - spanW) / 2, ty = tTop + Math.max(0, (tBot - tTop - tch * 1.16) / 2);
    if (!pairs) { ctx.font = MGL.font(u, 12); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.textAlign = 'center'; ctx.fillText(T('dkTable'), L.w / 2, (tTop + tBot) / 2); }
    g.table.forEach((p, i) => {
      const x = tx0 + i * pitch;
      mgCard(ctx, x, ty, tcw, tch, p.a, 1);
      if (!p.d && g.turn === 0 && g.phase === 'defend') { mgRound(ctx, x - 2 * u, ty - 2 * u, tcw + 4 * u, tch + 4 * u, tcw * 0.1); ctx.strokeStyle = 'rgba(255,215,100,' + (0.55 + pulse * 0.4) + ')'; ctx.lineWidth = 2.5 * u; ctx.stroke(); }
      if (p.d) mgCard(ctx, x + tcw * 0.28, ty + tch * 0.16, tcw, tch, p.d, 1);
    });
    // buttons
    const acts = [];
    if (legal.some(m => m.t === 'take')) acts.push({ t: 'take', lab: T('bgTake') });
    if (legal.some(m => m.t === 'bito')) acts.push({ t: 'bito', lab: T('bgBito') });
    if (legal.some(m => m.t === 'done')) acts.push({ t: 'done', lab: T('bgPass') });
    st.acts = [];
    const bw = Math.min(150 * u, (L.w - 2 * M - 10 * u) / Math.max(2, acts.length));
    const ax0 = (L.w - (acts.length * (bw + 10 * u) - 10 * u)) / 2;
    acts.forEach((a, i) => {
      const x = ax0 + i * (bw + 10 * u);
      mgRound(ctx, x, ay, bw, bh, 10 * u); const bg = ctx.createLinearGradient(0, ay, 0, ay + bh); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.4, MGC.acc); bg.addColorStop(1, shadeHex(MGC.acc, -0.3)); ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * u; ctx.stroke();
      ctx.fillStyle = '#10234a'; ctx.font = MGL.font(u, 15, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(a.lab, x + bw / 2, ay + bh / 2 + 1);
      st.acts.push({ x, y: ay, w: bw, h: bh, t: a.t });
    });
    // hand
    const playable = new Set(legal.filter(m => m.c).map(m => m.c));
    const lift = 12 * u;
    hand.forEach((c, i) => {
      const x = hx0 + i * step, can = playable.has(c);
      if (can) { mgRound(ctx, x - 2 * u, hy - lift - 2 * u, cw + 4 * u, ch + 4 * u, cw * 0.11); ctx.strokeStyle = 'rgba(255,215,100,' + (0.5 + pulse * 0.4) + ')'; ctx.lineWidth = 3 * u; ctx.stroke(); }
      mgCard(ctx, x, hy - (can ? lift : 0), cw, ch, c, 1, { dim: (g.turn === 0 && !can && playable.size) ? 0.32 : 0 });
    });
    st.handFit.lift = lift; st.playable = playable;
  };
  dk.pointer = function (st, type, x, y) {
    if (type !== 'down' || st.logic.turn !== 0) return;
    if (st.acts) for (const a of st.acts) if (x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h) {
      const mv = BGLogic.legal(st.logic).find(m => m.t === a.t);
      if (mv) { BGLogic.apply(st.logic, mv); MG.bump(1); bgSyncEnd(st); }
      return;
    }
    const f = st.handFit; if (!f) return;
    const hand = st.logic.hands[0];
    for (let i = hand.length - 1; i >= 0; i--) {
      const cx = f.x + i * f.step, up = st.playable && st.playable.has(hand[i]) ? f.lift : 0;
      if (x >= cx && x <= cx + f.cw && y >= f.y - up && y <= f.y + f.ch) {
        const c = hand[i], mv = BGLogic.legal(st.logic).find(m => m.c === c);
        if (!mv) { MG.bump(0); return; }
        BGLogic.apply(st.logic, mv); MG.bump(1); bgSyncEnd(st); return;
      }
    }
  };
})();

// ---------- dice ----------
function mgDie3(ctx, cx, cy, s, val, lit) {
  const x = cx - s / 2, y = cy - s / 2, r = s * 0.2, d = s * 0.1;
  ctx.fillStyle = 'rgba(0,0,0,.4)'; mgRound(ctx, x + d * 0.4, y + d * 0.9, s, s, r); ctx.fill();
  mgRound(ctx, x, y + d * 0.6, s, s, r); ctx.fillStyle = lit ? '#7a9ae5' : '#6e665a'; ctx.fill();
  mgRound(ctx, x, y, s, s - d * 0.4, r); const g = ctx.createLinearGradient(x, y, x + s, y + s); if (lit) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b5c9f9'); } else { g.addColorStop(0, '#a29a8a'); g.addColorStop(1, '#847c6e'); }
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = lit ? '#2338c3' : '#2d20a2'; ctx.lineWidth = Math.max(1, s * 0.04); ctx.stroke();
  const a = 0.27, b = 0.5, c = 0.73, hh = s - d * 0.4;
  const map = { 1: [[b, b]], 2: [[a, a], [c, c]], 3: [[a, a], [b, b], [c, c]], 4: [[a, a], [c, a], [a, c], [c, c]], 5: [[a, a], [c, a], [b, b], [a, c], [c, c]], 6: [[a, a], [c, a], [a, b], [c, b], [a, c], [c, c]] };
  for (const [px, py] of (map[val] || [])) { const gx = x + px * s, gy = y + py * hh; const pg = ctx.createRadialGradient(gx - s * 0.02, gy - s * 0.02, 0, gx, gy, s * 0.09); pg.addColorStop(0, lit ? '#444' : '#555'); pg.addColorStop(1, '#150e57'); ctx.beginPath(); ctx.arc(gx, gy, s * (val === 1 ? 0.12 : 0.085), 0, 6.2832); ctx.fillStyle = val === 1 && lit ? '#b81c24' : pg; ctx.fill(); }
}
// ---------- long nardy ----------
(function () {
  const nd = MG.kinds.bg_nardy; if (!nd) return;
  nd.draw = function (ctx, st, L) {
    const u = MGL.u(L), pulse = MGL.pulse(st, 5), g = st.logic, side = L.w > L.h * 1.25;
    const stripH = 46 * u, pad = 8 * u, fp = 5 * u, trayT = 30 * u;
    // top strip: whose move + borne-off counters
    const over = BGLogic.status(g).over;
    if (!over) {
      let lab, kind = 'ai';
      if (g.needRoll) { lab = T('bgRolling'); }
      else if (g.turn === 0) { kind = 'me'; lab = st.sel ? T('bgPickDest') : T('ndPick'); }
      else lab = T('bgAiThinks');
      mgPill(ctx, L.w / 2, 7 * u, lab, kind, u);
    }
    ctx.font = MGL.font(u, 11); ctx.fillStyle = '#e8c878'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(T('bgYou') + ' ' + g.off[0] + '/15   ·   ' + T('bgOpp') + ' ' + g.off[1] + '/15', L.w / 2, 36 * u);
    const trayW = side ? 28 * u : 0, trayH = side ? 0 : trayT;
    const fx = pad + fp, fy = stripH + fp, fw = L.w - 2 * (pad + fp) - trayW - (side ? 8 * u : 0), fh = L.h - fy - pad - fp - trayH - (side ? 0 : 8 * u);
    const bar = clamp(fw * 0.075, 24 * u, 44 * u), colW = (fw - bar) / 12, rowH = fh / 2;
    st.geom = { x0: fx, y0: fy, colW, rowH, bar, boardW: fw, boardH: fh };
    st.geomOf = (idx) => {
      let col, top; if (idx >= 12) { col = idx - 12; top = 1; } else { col = 11 - idx; top = 0; }
      return { x: fx + (col >= 6 ? col * colW + bar : col * colW), y: top ? fy : fy + rowH, top, col };
    };
    st.colW = colW; st.rowH = rowH; st.x0 = fx; st.y0 = fy;
    mgFrameBox(ctx, fx - fp, fy - fp, fw + 2 * fp, fh + 2 * fp, u);
    ctx.fillStyle = '#2a3596'; ctx.fillRect(fx, fy, fw, fh);
    const legal = (!g.needRoll && g.turn === 0) ? BGLogic.legal(g).filter(m => m.t === 'step') : [];
    const canFrom = {}, canTo = {};
    for (const m of legal) { canFrom[m.fromN] = 1; if (!st.sel || st.sel === m.fromN) canTo[m.destN] = m; }
    st.canTo = canTo; st.legal = legal; st.canFrom = canFrom;
    const tl = mgWood(ctx, '#ffd24a', '', 17), td = mgWood(ctx, '#27dbc2', '', 23);
    const geomOf = st.geomOf;
    for (let idx = 0; idx < 24; idx++) {
      const q = geomOf(idx), w = colW - 3 * u, x = q.x + 1.5 * u;
      ctx.beginPath();
      if (q.top) { ctx.moveTo(x, q.y); ctx.lineTo(x + w / 2, q.y + rowH - 6 * u); ctx.lineTo(x + w, q.y); }
      else { ctx.moveTo(x, q.y + rowH); ctx.lineTo(x + w / 2, q.y + 6 * u); ctx.lineTo(x + w, q.y + rowH); }
      ctx.closePath(); ctx.fillStyle = (idx % 2) ? td : tl; ctx.fill();
      ctx.strokeStyle = 'rgba(13,4,99,.55)'; ctx.lineWidth = 1; ctx.stroke();
      const nP = idx + 1;
      if (canTo[nP]) { ctx.fillStyle = 'rgba(255,205,80,' + (0.38 + pulse * 0.14) + ')'; ctx.fill(); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 2.5 * u; ctx.stroke(); }
      else if (canFrom[nP] && !st.sel) { ctx.fillStyle = 'rgba(255,205,80,.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,205,80,.8)'; ctx.lineWidth = 1.8 * u; ctx.stroke(); }
      if (st.sel === nP) { ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 3 * u; ctx.stroke(); }
    }
    // centre bar with hinges
    ctx.fillStyle = mgWood(ctx, '#6a46e8', '', 5); ctx.fillRect(fx + 6 * colW, fy, bar, fh);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(fx + 6 * colW, fy, 2 * u, fh); ctx.fillRect(fx + 6 * colW + bar - 2 * u, fy, 2 * u, fh);
    mgInset(ctx, fx, fy, fw, fh, u);
    // checker stacks (3D; compressed when tall)
    const chkR = Math.min(colW * 0.43, rowH * 0.15), items = [];
    const spots = {};
    for (let idx = 0; idx < 24; idx++) {
      const q = geomOf(idx), a = g.pts[idx][0], b = g.pts[idx][1], n = a + b, p = a ? 0 : 1; if (!n) continue;
      const maxLen = rowH * 0.92 - chkR, step = Math.min(chkR * 1.7, n > 1 ? (maxLen - chkR) / (n - 1) : 0);
      for (let k = 0; k < n; k++) {
        const along = chkR + 3 * u + k * step, cx = q.x + colW / 2, cy = q.top ? q.y + along : q.y + rowH - along;
        items.push({ cx, cy, p, k, n, top: k === n - 1, idx });
      }
      const k2 = n; spots[idx + 1] = { cx: q.x + colW / 2, cy: q.top ? q.y + chkR + 3 * u + Math.min(k2, 4) * Math.min(chkR * 1.7, n > 1 ? (maxLen - chkR) / (n - 1) : chkR * 1.7) : q.y + rowH - (chkR + 3 * u + Math.min(k2, 4) * Math.min(chkR * 1.7, n > 1 ? (maxLen - chkR) / (n - 1) : chkR * 1.7)) };
    }
    for (let idx = 0; idx < 24; idx++) { if (!spots[idx + 1]) { const q = geomOf(idx); spots[idx + 1] = { cx: q.x + colW / 2, cy: q.top ? q.y + chkR + 3 * u : q.y + rowH - chkR - 3 * u }; } }
    items.sort((a, b) => a.cy - b.cy);
    for (const it of items) {
      mgDisc(ctx, it.cx, it.cy, chkR, it.p === 0, false, { lift: (st.sel === it.idx + 1 && it.top) ? chkR * 0.3 : 0 });
      if (it.top && it.n > 5) { ctx.font = MGL.font(u, Math.max(9, chkR / u * 0.95), 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = it.p === 0 ? '#1f1388' : '#ffffff'; ctx.fillText(String(it.n), it.cx, it.cy - (st.sel === it.idx + 1 ? chkR * 0.3 : 0)); }
      if (it.top && canFrom[it.idx + 1] && !st.sel) { ctx.beginPath(); ctx.arc(it.cx, it.cy, chkR * (1.15 + pulse * 0.07), 0, 6.2832); ctx.strokeStyle = 'rgba(255,215,100,' + (0.5 + pulse * 0.4) + ')'; ctx.lineWidth = Math.max(2, chkR * 0.14); ctx.stroke(); }
    }
    for (const k in canTo) { const nP = +k; if (nP >= 1 && spots[nP]) mgDot(ctx, spots[nP].cx, spots[nP].cy, chkR * 0.34, pulse); }
    // bear-off tray
    const tx = side ? fx + fw + fp + 8 * u : fx, ty = side ? fy : fy + fh + fp + 8 * u, tw = side ? trayW : fw, th = side ? fh : trayH;
    mgRound(ctx, tx, ty, tw, th, 8 * u); ctx.fillStyle = '#1a1f78'; ctx.fill(); ctx.strokeStyle = MGC.acc; ctx.lineWidth = 2 * u; ctx.stroke();
    const mine = side ? { x: tx, y: ty + th / 2, w: tw, h: th / 2 } : { x: tx + tw / 2, y: ty, w: tw / 2, h: th };
    const theirs = side ? { x: tx, y: ty, w: tw, h: th / 2 } : { x: tx, y: ty, w: tw / 2, h: th };
    const canOff = !!(st.sel && canTo[0]);
    st.bearOff = canOff ? { x: mine.x - 4, y: mine.y - 4, w: mine.w + 8, h: mine.h + 8 } : null;
    if (canOff) { mgRound(ctx, mine.x + 2 * u, mine.y + 2 * u, mine.w - 4 * u, mine.h - 4 * u, 5 * u); ctx.fillStyle = 'rgba(255,205,80,' + (0.3 + pulse * 0.2) + ')'; ctx.fill(); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 2.5 * u; ctx.stroke(); }
    const pileDraw = (rc, n, white) => {
      const hh = 4.2 * u, wd = side ? rc.w * 0.66 : Math.min(rc.h * 0.7, 22 * u);
      for (let i = 0; i < n; i++) {
        const along = i * hh;
        let px, py; if (side) { px = rc.x + (rc.w - wd) / 2; py = (white ? rc.y + rc.h - 8 * u - along - hh : rc.y + 8 * u + along); mgRound(ctx, px, py, wd, hh, 1.5 * u); }
        else { px = white ? rc.x + 8 * u + along : rc.x + rc.w - 8 * u - along - hh; py = rc.y + (rc.h - wd) / 2; mgRound(ctx, px, py, hh, wd, 1.5 * u); }
        ctx.fillStyle = white ? '#f4f7ff' : '#ff4f78'; ctx.fill(); ctx.strokeStyle = white ? '#233ad1' : '#5a0a28'; ctx.lineWidth = 1; ctx.stroke();
      }
    };
    pileDraw(mine, g.off[0], true); pileDraw(theirs, g.off[1], false);
    ctx.font = MGL.font(u, 10); ctx.fillStyle = canOff ? '#fff2b0' : 'rgba(255,255,255,.8)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (side) { ctx.fillText(T('ndOut'), mine.x + mine.w / 2, mine.y + 10 * u); }
    else ctx.fillText(canOff ? T('ndOutTap') : T('ndOut'), mine.x + mine.w / 2, mine.y + mine.h / 2 + (g.off[0] ? 0 : 0));
    // dice in the bar
    const dice = g.needRoll ? [0, 0] : (g.dice || [0, 0]), left = g.leftDice || [];
    const dbl = dice[0] === dice[1] && dice[0], nShow = (dbl && left.length) ? 4 : 2, show = dbl ? [dice[0], dice[0], dice[0], dice[0]] : [dice[0], dice[1]];
    const ds = Math.min(bar - 6 * u, rowH * 0.3), gap = ds + 5 * u, cx0 = fx + 6 * colW + bar / 2, midY = fy + fh / 2;
    let dy = midY - (nShow * gap - 5 * u) / 2 + ds / 2;
    const rem = left.slice();
    for (let i = 0; i < nShow; i++) {
      const val = show[i] || 0, ri = rem.indexOf(val), lit = !g.needRoll && ri >= 0; if (ri >= 0) rem.splice(ri, 1);
      if (val) mgDie3(ctx, cx0, dy, ds, val, lit);
      else { mgRound(ctx, cx0 - ds / 2, dy - ds / 2, ds, ds, ds * 0.2); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke(); }
      dy += gap;
    }
  };
})();

// ---------- progress bar shared by the puzzle-type games ----------
function mgProgress(ctx, L, u, cur, need, label) {
  const w = Math.min(L.w - 40 * u, 300 * u), h = 18 * u, x = (L.w - w) / 2, y = 14 * u, k = clamp(need ? cur / need : 0, 0, 1);
  mgRound(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(19,12,86,.75)'; ctx.fill(); ctx.strokeStyle = '#2035c0'; ctx.lineWidth = 1.2 * u; ctx.stroke();
  if (k > 0) { mgRound(ctx, x + 1.5 * u, y + 1.5 * u, Math.max(h - 3 * u, (w - 3 * u) * k), h - 3 * u, (h - 3 * u) / 2); const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#f6cf6a'); g.addColorStop(1, '#366cea'); ctx.fillStyle = g; ctx.fill(); }
  ctx.font = MGL.font(u, 11, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = k > 0.55 ? '#160b75' : '#f4f7ff'; ctx.fillText(label, L.w / 2, y + h / 2 + 0.5);
}
function mgTile(ctx, x, y, s, u, base, hi) {
  const p = s * 0.05; mgRound(ctx, x + p, y + p, s - p * 2, s - p * 2, s * 0.12);
  const g = ctx.createLinearGradient(x, y, x, y + s); g.addColorStop(0, hi); g.addColorStop(1, base); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,100,.55)'; ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke();
  mgRound(ctx, x + p + 1.5, y + p + 1.5, s - p * 2 - 3, s - p * 2 - 3, s * 0.1); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1; ctx.stroke();
}

// ---------- match-3: faceted gems, progress, hint, drop-in animation ----------
function mgGemPath(ctx, k, x, y, r) {
  ctx.beginPath();
  if (k === 0) ctx.arc(x, y, r, 0, 6.2832);
  else if (k === 1) { const q = r * 0.92; ctx.rect(x - q, y - q, q * 2, q * 2); }
  else if (k === 2) { ctx.moveTo(x, y - r * 1.08); ctx.lineTo(x + r * 0.95, y); ctx.lineTo(x, y + r * 1.08); ctx.lineTo(x - r * 0.95, y); ctx.closePath(); }
  else if (k === 3) { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 1.02, y + r * 0.82); ctx.lineTo(x - r * 1.02, y + r * 0.82); ctx.closePath(); }
  else if (k === 4) { for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.closePath(); }
  else { ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.78, y - r * 0.28); ctx.lineTo(x + r * 0.78, y + r * 0.28); ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.78, y + r * 0.28); ctx.lineTo(x - r * 0.78, y - r * 0.28); ctx.closePath(); }
}
function mgGemSprite(k, ts) {
  const key = 'g' + k + '_' + Math.round(ts); let s = MGL.cache[key]; if (s) return s;
  const S = Math.ceil(ts), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), col = M3COL[k % M3COL.length], r = ts * 0.34, cx = S / 2, cy = S / 2;
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx + r * 0.08, cy + r * 0.82, r * 0.9, r * 0.28, 0, 0, 6.2832); g.fill();
  mgGemPath(g, k % 6, cx, cy, r);
  const lg = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); lg.addColorStop(0, shadeHex(col, 0.55)); lg.addColorStop(0.45, col); lg.addColorStop(1, shadeHex(col, -0.5));
  g.fillStyle = lg; g.fill(); g.lineWidth = Math.max(1.5, ts * 0.045); g.strokeStyle = shadeHex(col, -0.62); g.lineJoin = 'round'; g.stroke();
  g.save(); g.clip(); mgGemPath(g, k % 6, cx - r * 0.1, cy - r * 0.12, r * 0.58); g.fillStyle = 'rgba(255,255,255,.2)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = Math.max(1, ts * 0.025); g.stroke();
  g.beginPath(); g.moveTo(cx - r, cy + r * 0.1); g.lineTo(cx + r, cy - r * 0.2); g.strokeStyle = 'rgba(255,255,255,.12)'; g.stroke();
  g.restore();
  g.beginPath(); g.ellipse(cx - r * 0.34, cy - r * 0.42, r * 0.26, r * 0.14, -0.7, 0, 6.2832); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill();
  s = MGL.cache[key] = { c, S }; return s;
}
(function () {
  const m3 = MG.kinds.match3, ar = MG.kinds.arrows, pt = MG.kinds.paint; if (!m3 || !ar || !pt) return;
  m3.draw = function (ctx, st, L) {
    const u = MGL.u(L), strip = 42 * u;
    mgProgress(ctx, L, u, st.got, st.need, T('mgMatchStat') + ' ' + st.got + '/' + st.need);
    const f = mgFit(st.C, st.R, { w: L.w, h: L.h - strip, dpr: L.dpr }, Math.max(10 * u, L.w * 0.03)); f.y += strip; st.fit = f;
    mgFrameBox(ctx, f.x - 5 * u, f.y - 5 * u, f.bw + 10 * u, f.bh + 10 * u, u); mgWell(ctx, f, u);
    const hint = st.hint && (st.t - st.hint.t0) < 3.2 ? st.hint : null, pulse = MGL.pulse(st, 6);
    const an = st.m3a && (st.t - st.m3a.t0) < 0.34 ? st.m3a : null;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, sel = st.sel && st.sel[0] === r && st.sel[1] === c;
      mgTile(ctx, x, y, f.ts, u, ((r + c) & 1) ? 'rgba(120,130,255,.34)' : 'rgba(90,100,235,.34)', ((r + c) & 1) ? 'rgba(190,200,255,.5)' : 'rgba(170,180,255,.44)');
      if (sel) { mgRound(ctx, x + 2, y + 2, f.ts - 4, f.ts - 4, f.ts * 0.12); ctx.fillStyle = 'rgba(255,210,90,.2)'; ctx.fill(); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = Math.max(2, f.ts * 0.05); ctx.stroke(); }
      const k = st.g[r][c]; if (k < 0) continue;
      const sp = mgGemSprite(k, f.ts), sc = sel ? 1.12 : 1;
      let dy = 0, al = 1;
      if (an && an.chg[r][c]) { const e = clamp((st.t - an.t0) / 0.3, 0, 1); dy = -(1 - e) * (1 - e) * f.ts * 0.7; al = 0.25 + 0.75 * e; }
      ctx.globalAlpha = al; ctx.drawImage(sp.c, x + f.ts / 2 - sp.S / 2 * sc, y + f.ts / 2 - sp.S / 2 * sc + dy, sp.S * sc, sp.S * sc); ctx.globalAlpha = 1;
    }
    if (hint) for (const [r, c] of [[hint.m[0], hint.m[1]], [hint.m[2], hint.m[3]]]) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts; mgRound(ctx, x + 2, y + 2, f.ts - 4, f.ts - 4, f.ts * 0.12); ctx.strokeStyle = 'rgba(120,225,255,' + (0.55 + pulse * 0.45) + ')'; ctx.lineWidth = Math.max(3, f.ts * 0.07); ctx.stroke();
    }
    if (hint) { const k = ((st.t - hint.t0) * 0.9) % 1, ax = f.x + (hint.m[1] + 0.5) * f.ts, ay = f.y + (hint.m[0] + 0.5) * f.ts, bx = f.x + (hint.m[3] + 0.5) * f.ts, by = f.y + (hint.m[2] + 0.5) * f.ts; mgHand(ctx, ax + (bx - ax) * k, ay + (by - ay) * k + f.ts * 0.15, true); }
  };
  const _m3p = m3.pointer;
  m3.pointer = function (st, type, x, y) {
    const before = st.g.map(r => r.slice()), got0 = st.got;
    _m3p.call(this, st, type, x, y);
    let any = false; const chg = st.g.map((row, r) => row.map((v, c) => { const d = v !== before[r][c]; if (d) any = true; return d; }));
    if (st.got !== got0 && any) st.m3a = { t0: st.t, chg }; if (st.got !== got0) st.hint = null;
  };
  MGP.HINT.match3 = function (st) {
    const mv = MGGen.m3MovesList(st.g, st.R, st.C); if (!mv.length) { MGP.note(T('mgNoHint')); return; }
    st.hint = { m: mv[(Math.random() * mv.length) | 0], t0: st.t }; st.sel = null; ev && ev('blip');
  };
  // ---------- arrows ----------
  function arBlocker(st, a) {
    const d = MGGen.ARD[a.d]; let y = a.y + d[0], x = a.x + d[1];
    while (y >= 0 && x >= 0 && y < st.N && x < st.N) { if (st.rock[y][x]) return { x, y, rock: 1 }; const b = st.arrows.find(q => q.x === x && q.y === y); if (b) return { x, y }; y += d[0]; x += d[1]; }
    return null;
  }
  function arFree(st, a) {
    const occ = Array.from({ length: st.N }, () => Array(st.N).fill(0)); for (const b of st.arrows) occ[b.y][b.x] = b.d; occ[a.y][a.x] = 0;
    return !!MGGen.arPath(occ, st.rock, st.N, a.y, a.x, a.d);
  }
  function arGlyph(ctx, s, free, pulse) {
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s * 0.05, -s * 0.78); ctx.lineTo(s * 0.05, -s * 0.3); ctx.lineTo(-s * 0.85, -s * 0.3); ctx.lineTo(-s * 0.85, s * 0.3); ctx.lineTo(s * 0.05, s * 0.3); ctx.lineTo(s * 0.05, s * 0.78); ctx.closePath();
    const g = ctx.createLinearGradient(0, -s, 0, s); if (free) { g.addColorStop(0, '#ffe9a0'); g.addColorStop(1, '#4275ec'); } else { g.addColorStop(0, '#8d97a8'); g.addColorStop(1, '#4e5666'); }
    ctx.fillStyle = g; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, s * 0.12); ctx.strokeStyle = free ? '#1b0bac' : '#20242c'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.7, -s * 0.18); ctx.lineTo(s * 0.02, -s * 0.18); ctx.strokeStyle = 'rgba(255,255,255,' + (free ? 0.55 : 0.25) + ')'; ctx.lineWidth = Math.max(1, s * 0.08); ctx.stroke();
  }
  window.mgArGlyph = arGlyph;
  ar.draw = function (ctx, st, L) {
    const u = MGL.u(L), N = st.N, strip = 42 * u, pulse = MGL.pulse(st, 5);
    mgProgress(ctx, L, u, st.total - st.arrows.length, st.total, T('mgArrowsStat') + ' ' + st.arrows.length + '/' + st.total);
    const f = mgFit(N, N, { w: L.w, h: L.h - strip, dpr: L.dpr }, Math.max(10 * u, L.w * 0.03)); f.y += strip; st.fit = f;
    mgFrameBox(ctx, f.x - 5 * u, f.y - 5 * u, f.bw + 10 * u, f.bh + 10 * u, u); mgWell(ctx, f, u);
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts;
      mgTile(ctx, x, y, f.ts, u, ((r + c) & 1) ? 'rgba(110,200,255,.30)' : 'rgba(80,170,255,.30)', ((r + c) & 1) ? 'rgba(190,235,255,.5)' : 'rgba(170,225,255,.44)');
      if (st.rock[r][c]) {
        const cx = x + f.ts / 2, cy = y + f.ts / 2, rr = f.ts * 0.3;
        ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(cx + rr * 0.1, cy + rr * 0.75, rr * 0.95, rr * 0.3, 0, 0, 6.2832); ctx.fill();
        const rg = ctx.createRadialGradient(cx - rr * 0.35, cy - rr * 0.4, rr * 0.1, cx, cy, rr * 1.1); rg.addColorStop(0, '#e6ecff'); rg.addColorStop(1, '#5a64c0');
        ctx.beginPath(); ctx.moveTo(cx - rr, cy + rr * 0.3); ctx.lineTo(cx - rr * 0.7, cy - rr * 0.6); ctx.lineTo(cx, cy - rr); ctx.lineTo(cx + rr * 0.8, cy - rr * 0.5); ctx.lineTo(cx + rr, cy + rr * 0.35); ctx.lineTo(cx + rr * 0.3, cy + rr * 0.8); ctx.lineTo(cx - rr * 0.6, cy + rr * 0.75); ctx.closePath();
        ctx.fillStyle = rg; ctx.fill(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#141a70'; ctx.lineWidth = Math.max(1.5, f.ts * 0.04); ctx.stroke();
      }
    }
    const blk = st.blk && (st.t - st.blk.t0) < 0.7 ? st.blk : null;
    if (blk) { const x = f.x + blk.x * f.ts, y = f.y + blk.y * f.ts, k = 1 - (st.t - blk.t0) / 0.7; mgRound(ctx, x + 2, y + 2, f.ts - 4, f.ts - 4, f.ts * 0.12); ctx.fillStyle = 'rgba(255,60,50,' + 0.35 * k + ')'; ctx.fill(); ctx.strokeStyle = 'rgba(255,90,70,' + k + ')'; ctx.lineWidth = Math.max(2.5, f.ts * 0.06); ctx.stroke(); }
    const hint = st.hint && (st.t - st.hint.t0) < 3.2 ? st.hint : null;
    for (const a of st.arrows) {
      const free = arFree(st, a), cx = f.x + (a.x + 0.5) * f.ts, cy = f.y + (a.y + 0.5) * f.ts, d = MGGen.ARD[a.d];
      if (free) { // escape line to the edge
        ctx.save(); ctx.setLineDash([f.ts * 0.12, f.ts * 0.12]); ctx.strokeStyle = 'rgba(255,215,110,.38)'; ctx.lineWidth = Math.max(1.5, f.ts * 0.04); ctx.beginPath(); ctx.moveTo(cx + d[1] * f.ts * 0.45, cy + d[0] * f.ts * 0.45);
        let y = a.y, x = a.x; while (y + d[0] >= 0 && x + d[1] >= 0 && y + d[0] < N && x + d[1] < N) { y += d[0]; x += d[1]; } ctx.lineTo(f.x + (x + 0.5 + d[1] * 0.5) * f.ts, f.y + (y + 0.5 + d[0] * 0.5) * f.ts); ctx.stroke(); ctx.restore();
      }
      const bob = free ? Math.sin(st.t * 4 + a.x * 1.7 + a.y) * f.ts * 0.03 : 0, sh = (blk && blk.src === a) ? Math.sin(st.t * 60) * f.ts * 0.04 : 0;
      ctx.save(); ctx.translate(cx + d[1] * bob + sh, cy + d[0] * bob);
      ctx.rotate({ u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 }[a.d]);
      if (free) { ctx.shadowColor = 'rgba(255,200,90,.7)'; ctx.shadowBlur = f.ts * 0.18; }
      arGlyph(ctx, f.ts * 0.34, free);
      ctx.restore();
      if (hint && hint.a === a) { const x = f.x + a.x * f.ts, y = f.y + a.y * f.ts; mgRound(ctx, x + 2, y + 2, f.ts - 4, f.ts - 4, f.ts * 0.12); ctx.strokeStyle = 'rgba(120,225,255,' + (0.55 + pulse * 0.45) + ')'; ctx.lineWidth = Math.max(3, f.ts * 0.07); ctx.stroke(); mgHand(ctx, cx + f.ts * 0.1, cy + f.ts * 0.3, pulse > 0.5); }
    }
    if (st.fly) { st.fly = st.fly.filter(q => st.t - q.t0 < 0.4); for (const q of st.fly) { const k = (st.t - q.t0) / 0.4, d = MGGen.ARD[q.a.d]; ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(f.x + (q.a.x + 0.5) * f.ts + d[1] * k * f.ts * 3.2, f.y + (q.a.y + 0.5) * f.ts + d[0] * k * f.ts * 3.2); ctx.rotate({ u: -Math.PI / 2, d: Math.PI / 2, l: Math.PI, r: 0 }[q.a.d]); arGlyph(ctx, f.ts * 0.34, true); ctx.restore(); } }
  };
  const _arp = ar.pointer;
  ar.pointer = function (st, type, x, y) {
    if (type !== 'down' || !st.fit) return _arp.call(this, st, type, x, y);
    const { r, c } = mgCell(st.fit, x, y), a = st.arrows.find(q => q.y === r && q.x === c), n0 = st.arrows.length;
    _arp.call(this, st, type, x, y);
    if (!a) return;
    if (st.arrows.length < n0) { (st.fly = st.fly || []).push({ a, t0: st.t }); st.hint = null; }
    else { const b = arBlocker(st, a); if (b) st.blk = { x: b.x, y: b.y, t0: st.t, src: a }; }
  };
  MGP.HINT.arrows = function (st) {
    const fr = st.arrows.filter(a => arFree(st, a)); if (!fr.length) return;
    st.hint = { a: fr[(Math.random() * fr.length) | 0], t0: st.t }; ev && ev('blip');
  };
  // ---------- paint ----------
  function ptDone(st) { let n = 0; for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] === st.grid[r][c]) n++; return n; }
  pt.draw = function (ctx, st, L) {
    const u = MGL.u(L), strip = 40 * u, palH = Math.max(52 * u, Math.min(78 * u, L.h * 0.15)), pulse = MGL.pulse(st, 6);
    const done = ptDone(st); mgProgress(ctx, L, u, done, st.need, T('mgPaintStat') + ' ' + done + '/' + st.need);
    const f = mgFit(st.C, st.R, { w: L.w, h: L.h - palH - strip, dpr: L.dpr }, Math.max(10 * u, L.w * 0.04)); f.y += strip; st.fit = f; st.palH = palH;
    mgFrameBox(ctx, f.x - 5 * u, f.y - 5 * u, f.bw + 10 * u, f.bh + 10 * u, u);
    ctx.fillStyle = '#d0dcfb'; ctx.fillRect(f.x, f.y, f.bw, f.bh);
    const left = [0]; for (let i = 1; i <= st.palN; i++) left.push(0);
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] !== st.grid[r][c]) left[st.grid[r][c]]++;
    for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) {
      const x = f.x + c * f.ts, y = f.y + r * f.ts, need = st.grid[r][c], got = st.fill[r][c], p = f.ts * 0.06;
      if (!need) { ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fillRect(x, y, f.ts, f.ts); continue; }
      if (got === need) {
        const g = ctx.createLinearGradient(x, y, x + f.ts, y + f.ts); g.addColorStop(0, shadeHex(PAINTCOL[got], 0.25)); g.addColorStop(1, shadeHex(PAINTCOL[got], -0.18));
        mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, f.ts * 0.14); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = shadeHex(PAINTCOL[got], -0.45); ctx.lineWidth = Math.max(1, f.ts * 0.03); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x + f.ts * 0.34, y + f.ts * 0.3, f.ts * 0.17, f.ts * 0.08, -0.5, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
      } else {
        const target = need === st.brush;
        mgRound(ctx, x + p, y + p, f.ts - p * 2, f.ts - p * 2, f.ts * 0.14); ctx.fillStyle = shadeHex(PAINTCOL[need], 0.8); ctx.fill();
        ctx.strokeStyle = target ? 'rgba(255,200,40,' + (0.6 + pulse * 0.4) + ')' : 'rgba(40,26,162,.3)'; ctx.lineWidth = target ? Math.max(2.5, f.ts * 0.07) : 1; ctx.stroke();
        ctx.fillStyle = shadeHex(PAINTCOL[need], -0.55); ctx.font = MGL.font(1, Math.max(9, Math.floor(f.ts * 0.46)), 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(need), x + f.ts / 2, y + f.ts / 2 + 1);
      }
      if (st.hint && st.hint.r === r && st.hint.c === c && st.t - st.hint.t0 < 3.2) { ctx.strokeStyle = 'rgba(40,170,230,' + (0.6 + pulse * 0.4) + ')'; ctx.lineWidth = Math.max(3, f.ts * 0.08); mgRound(ctx, x + 1, y + 1, f.ts - 2, f.ts - 2, f.ts * 0.14); ctx.stroke(); mgHand(ctx, x + f.ts * 0.55, y + f.ts * 0.7, pulse > 0.5); }
    }
    // palette: paint pots with numbers and remaining counts
    const ps = Math.min((L.w - 20 * u) / st.palN, palH * 1.25), pw = ps * st.palN, px = (L.w - pw) / 2, py = L.h - palH + 4 * u;
    st.pal = { x: px, y: py, s: ps, h: palH - 8 * u };
    for (let i = 1; i <= st.palN; i++) {
      const cx = px + (i - 0.5) * ps, cy = py + (palH - 8 * u) / 2, rr = Math.min(ps * 0.4, (palH - 12 * u) / 2), sel = st.brush === i, lift = sel ? rr * 0.14 : 0;
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + rr * 0.85, rr * 0.9, rr * 0.25, 0, 0, 6.2832); ctx.fill();
      const g = ctx.createRadialGradient(cx - rr * 0.3, cy - rr * 0.4 - lift, rr * 0.1, cx, cy - lift, rr * 1.1); g.addColorStop(0, shadeHex(PAINTCOL[i], 0.5)); g.addColorStop(1, shadeHex(PAINTCOL[i], -0.25));
      ctx.beginPath(); ctx.arc(cx, cy - lift, rr, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = sel ? '#ffd25a' : 'rgba(18,9,97,.8)'; ctx.lineWidth = sel ? 3.5 * u : 1.5 * u; ctx.stroke();
      if (sel) { ctx.beginPath(); ctx.arc(cx, cy - lift, rr + 4 * u + pulse * 2 * u, 0, 6.2832); ctx.strokeStyle = 'rgba(255,210,90,.4)'; ctx.lineWidth = 2 * u; ctx.stroke(); }
      ctx.font = MGL.font(u, 14, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = i === 6 ? '#333' : '#fff'; ctx.strokeStyle = i === 6 ? 'rgba(255,255,255,.6)' : 'rgba(0,0,0,.45)'; ctx.lineWidth = 3 * u; ctx.strokeText(String(i), cx, cy - lift + 1); ctx.fillText(String(i), cx, cy - lift + 1);
      const bx = cx + rr * 0.78, by = cy - rr * 0.8 - lift, br = Math.max(7 * u, rr * 0.34);
      ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.2832); ctx.fillStyle = left[i] ? '#1a1077' : '#2e7a3a'; ctx.fill(); ctx.strokeStyle = '#f4f7ff'; ctx.lineWidth = 1.2 * u; ctx.stroke();
      ctx.fillStyle = '#f4f7ff'; ctx.font = MGL.font(u, 10, 1); ctx.fillText(left[i] ? String(left[i]) : '✓', bx, by + 0.5);
    }
  };
  MGP.HINT.paint = function (st) {
    const todo = []; for (let r = 0; r < st.R; r++) for (let c = 0; c < st.C; c++) if (st.grid[r][c] && st.fill[r][c] !== st.grid[r][c]) todo.push([r, c]);
    if (!todo.length) return; const pick = todo.filter(q => st.grid[q[0]][q[1]] === st.brush); const [r, c] = (pick.length ? pick : todo)[(Math.random() * (pick.length || todo.length)) | 0];
    st.brush = st.grid[r][c]; st.hint = { r, c, t0: st.t }; ev && ev('blip');
  };
})();

// ---------- first-run tutorials: animated demos on the small card canvas ----------
(function () {
  const ez = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  // keyframes [time, x, y, press] → hand position
  function hand(ctx, kf, t) {
    let i = 0; while (i < kf.length - 2 && t >= kf[i + 1][0]) i++;
    const a = kf[i], b = kf[Math.min(i + 1, kf.length - 1)], k = ez(t, a[0], b[0]);
    mgHand(ctx, lerp(a[1], b[1], k), lerp(a[2], b[2], k), !!a[3]);
  }
  function sqBoard(ctx, x0, y0, cols, rows, ts, l, d, dotsAt, ringsAt, t) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; ctx.fillStyle = '#2415a6'; ctx.fillRect(x0 - 5, y0 - 5, cols * ts + 10, rows * ts + 10); ctx.restore();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { ctx.fillStyle = (r + c) % 2 ? d : l; ctx.fillRect(x0 + c * ts, y0 + r * ts, ts, ts); }
  }
  const D = MGP.DEMO, TUT = MGP.TUT;
  const reg = (k, demo) => { TUT[k] = ['tut_' + k + 'H', 'tut_' + k + 'P']; D[k] = demo; };
  // checkers: tap a checker → cells light up → tap one → it moves
  reg('bg_checkers', (ctx, W, H, t) => {
    const ts = 44, cols = 5, rows = 3, x0 = (W - cols * ts) / 2, y0 = (H - rows * ts) / 2;
    sqBoard(ctx, x0, y0, cols, rows, ts, '#e6cf9c', '#2718b7');
    const cx = (c) => x0 + (c + 0.5) * ts, cy = (r) => y0 + (r + 0.5) * ts, sel = t > 0.9 && t < 2.1, mv = ez(t, 2.0, 2.5);
    if (sel) for (const [r, c] of [[1, 1], [1, 3]]) mgDot(ctx, cx(c), cy(r), 6, 0.5 + 0.5 * Math.sin(t * 7));
    mgDisc(ctx, cx(1), cy(0), ts * 0.36, false, false); mgDisc(ctx, cx(3), cy(0), ts * 0.36, false, false);
    mgDisc(ctx, cx(4), cy(2), ts * 0.36, true, false);
    mgDisc(ctx, lerp(cx(2), cx(3), mv), lerp(cy(2), cy(1), mv), ts * 0.36, true, false, { lift: sel || (mv > 0 && mv < 1) ? ts * 0.08 : 0 });
    hand(ctx, [[0, cx(0), cy(2) + 40, 0], [0.8, cx(2) + 6, cy(2) + 12, 0], [1.0, cx(2) + 6, cy(2) + 12, 1], [1.4, cx(2) + 6, cy(2) + 12, 0], [1.7, cx(3) + 6, cy(1) + 12, 0], [1.9, cx(3) + 6, cy(1) + 12, 1], [2.5, cx(3) + 6, cy(1) + 12, 0], [3, cx(3) + 40, cy(1) + 40, 0]], t);
  });
  // chess: rook selected → green dots and a red capture mark → take the pawn
  reg('bg_chess', (ctx, W, H, t) => {
    const ts = 44, cols = 5, rows = 3, x0 = (W - cols * ts) / 2, y0 = (H - rows * ts) / 2;
    sqBoard(ctx, x0, y0, cols, rows, ts, '#ead9ad', '#5f874a');
    const cx = (c) => x0 + (c + 0.5) * ts, cy = (r) => y0 + (r + 0.5) * ts, sel = t > 0.9 && t < 2.1, mv = ez(t, 2.0, 2.5);
    if (sel) { ctx.fillStyle = 'rgba(255,205,80,.55)'; ctx.fillRect(x0, y0 + 2 * ts, ts, ts); for (const c of [1, 2, 3]) mgDot(ctx, cx(c), cy(2), 5, 0.5 + 0.5 * Math.sin(t * 7)); mgDot(ctx, cx(0), cy(1), 5, 0.5); mgDot(ctx, cx(0), cy(0), 5, 0.5); mgCapRing(ctx, x0 + 4 * ts, y0 + 2 * ts, ts, 0.5 + 0.5 * Math.sin(t * 7)); }
    if (mv < 1) mgChessPiece(ctx, 'p', cx(4), cy(2), ts);
    mgChessPiece(ctx, 'R', lerp(cx(0), cx(4), mv), cy(2), ts);
    hand(ctx, [[0, cx(1), cy(0), 0], [0.8, cx(0) + 8, cy(2) + 10, 0], [1.0, cx(0) + 8, cy(2) + 10, 1], [1.4, cx(0) + 8, cy(2) + 10, 0], [1.7, cx(4) + 8, cy(2) + 10, 0], [1.9, cx(4) + 8, cy(2) + 10, 1], [2.5, cx(4) + 8, cy(2) + 10, 0], [3, cx(4) + 40, cy(1), 0]], t);
  });
  // nardy: tap your checker → triangle lights up → checker hops by the die value
  reg('bg_nardy', (ctx, W, H, t) => {
    const tw = 42, n = 6, x0 = (W - n * tw) / 2 - 30, y0 = 14, th = 112, mv = ez(t, 2.0, 2.6), sel = t > 0.9 && t < 2.1;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; ctx.fillStyle = '#2415a6'; ctx.fillRect(x0 - 5, y0 - 5, n * tw + 10, th + 10); ctx.restore(); ctx.fillStyle = mgWood(ctx, '#1d1187', '10,4,0', 41); ctx.fillRect(x0, y0, n * tw, th);
    for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * tw + 2, y0 + th); ctx.lineTo(x0 + i * tw + tw / 2, y0 + 10); ctx.lineTo(x0 + i * tw + tw - 2, y0 + th); ctx.closePath(); ctx.fillStyle = i % 2 ? mgWood(ctx, '#1831d5', '40,10,0', 23) : mgWood(ctx, '#dcb97f', '130,90,30', 17); ctx.fill(); if (i === 3 && sel) { ctx.fillStyle = 'rgba(255,205,80,.5)'; ctx.fill(); ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 2.5; ctx.stroke(); } }
    const px = (i) => x0 + i * tw + tw / 2, r = 15;
    mgDisc(ctx, px(0), y0 + th - 18, r, true, false); mgDisc(ctx, px(0), y0 + th - 18 - r * 1.3, r, true, false);
    mgDisc(ctx, px(5), y0 + th - 18, r, false, false);
    const top = mgDisc;
    top(ctx, lerp(px(0), px(3), mv), y0 + th - 18 - r * 2.6 + (mv > 0 ? r * 2.6 : 0), r, true, false, { lift: sel || (mv > 0 && mv < 1) ? r * 0.4 : 0 });
    if (sel) mgDot(ctx, px(3), y0 + th - 18, 5, 0.5 + 0.5 * Math.sin(t * 7));
    mgDie3(ctx, x0 + n * tw + 34, y0 + 28, 36, 3, t < 2.1); mgDie3(ctx, x0 + n * tw + 34, y0 + 78, 36, 5, false);
    hand(ctx, [[0, px(1), y0 + 20, 0], [0.8, px(0) + 6, y0 + th - 40, 0], [1.0, px(0) + 6, y0 + th - 40, 1], [1.4, px(0) + 6, y0 + th - 40, 0], [1.7, px(3) + 6, y0 + th - 30, 0], [1.9, px(3) + 6, y0 + th - 30, 1], [2.5, px(3) + 6, y0 + th - 30, 0], [3, px(4), y0 + 30, 0]], t);
  });
  // durak: attacker's card on the table, tap a higher card of the same suit to beat it
  reg('bg_durak', (ctx, W, H, t) => {
    const cw = 60, ch = 85, mv = ez(t, 1.8, 2.4), sel = t > 0.9 && t < 1.9, ax = W / 2 - cw - 36, ay = 12, hx = W / 2 + 4, hy = 58;
    ctx.fillStyle = 'rgba(30,90,55,.55)'; mgRound(ctx, 8, 8, W - 16, H - 16, 12); ctx.fill();
    mgCard(ctx, ax, ay, cw, ch, '7h', 1);
    mgCard(ctx, hx + cw * 0.8, hy, cw, ch, 'Ks', 1, { dim: 0.32 });
    const x = lerp(hx, ax + cw * 0.28, mv), y = lerp(hy - (sel ? 12 : 0), ay + ch * 0.16, mv);
    if (sel) { mgRound(ctx, x - 2, y - 2, cw + 4, ch + 4, 6); ctx.strokeStyle = 'rgba(255,215,100,.9)'; ctx.lineWidth = 3; ctx.stroke(); }
    mgCard(ctx, x, y, cw, ch, '9h', 1);
    hand(ctx, [[0, hx + 80, 140, 0], [0.8, hx + 28, hy + 36, 0], [1.0, hx + 28, hy + 36, 1], [1.7, hx + 28, hy + 24, 0], [2.4, ax + 40, ay + 60, 0], [3, ax + 40, ay + 60, 0]], t);
  });
  // match-3: swap two neighbours to make a row of three
  reg('match3', (ctx, W, H, t) => {
    const ts = 56, cols = 3, rows = 2, x0 = (W - cols * ts) / 2, y0 = (H - rows * ts) / 2, g = [[0, 0, 2], [3, 1, 0]], mv = ez(t, 1.4, 1.8), pop = ez(t, 1.9, 2.4);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; mgRound(ctx, x0 - 5, y0 - 5, cols * ts + 10, rows * ts + 10, 7); ctx.fillStyle = '#281b9d'; ctx.fill(); ctx.restore();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      mgTile(ctx, x0 + c * ts, y0 + r * ts, ts, 1, ((r + c) & 1) ? 'rgba(120,130,255,.34)' : 'rgba(90,100,235,.34)', ((r + c) & 1) ? 'rgba(190,200,255,.5)' : 'rgba(170,180,255,.44)');
      let k = g[r][c], dy = 0; if (c === 2) { k = r === 0 ? lerpK(2, 0, mv) : lerpK(0, 2, mv); dy = (r === 0 ? 1 : -1) * mv * ts; }
      const sp = mgGemSprite(k, ts), sc = (r === 0 && pop > 0) ? 1 + pop * 0.3 : 1; ctx.globalAlpha = (r === 0 && pop > 0) ? 1 - pop : 1; ctx.drawImage(sp.c, x0 + c * ts + ts / 2 - sp.S / 2 * sc, y0 + r * ts + ts / 2 - sp.S / 2 * sc + dy, sp.S * sc, sp.S * sc); ctx.globalAlpha = 1;
    }
    function lerpK(a, b, k) { return k < 0.5 ? a : b; }
    if (t > 0.6 && t < 1.4) { ctx.strokeStyle = '#ffd25a'; ctx.lineWidth = 3; mgRound(ctx, x0 + 2 * ts + 2, y0 + 2, ts - 4, ts - 4, 6); ctx.stroke(); }
    hand(ctx, [[0, x0 + 3 * ts, y0 - 6, 0], [0.5, x0 + 2.5 * ts, y0 + 0.7 * ts, 0], [0.7, x0 + 2.5 * ts, y0 + 0.7 * ts, 1], [0.9, x0 + 2.5 * ts, y0 + 0.7 * ts, 0], [1.1, x0 + 2.5 * ts, y0 + 1.7 * ts, 0], [1.3, x0 + 2.5 * ts, y0 + 1.7 * ts, 1], [1.8, x0 + 2.5 * ts, y0 + 1.7 * ts, 0], [3, x0 + 3.4 * ts, y0 + 1.4 * ts, 0]], t);
  });
  // arrows: the free arrow flies away, which frees the one behind it
  reg('arrows', (ctx, W, H, t) => {
    const ts = 62, cols = 4, x0 = (W - cols * ts) / 2, y0 = (H - ts) / 2;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 8; mgRound(ctx, x0 - 5, y0 - 5, cols * ts + 10, ts + 10, 7); ctx.fillStyle = '#261a8d'; ctx.fill(); ctx.restore();
    for (let c = 0; c < cols; c++) mgTile(ctx, x0 + c * ts, y0, ts, 1, c % 2 ? '#2e333c' : '#292d35', c % 2 ? '#444b57' : '#3c424d');
    const f2 = ez(t, 1.0, 1.5), f1 = ez(t, 2.0, 2.5), g = (c, a, free, k) => { ctx.save(); ctx.globalAlpha = 1 - k; ctx.translate(x0 + (c + 0.5) * ts + k * ts * 2, y0 + ts / 2); if (free) { ctx.shadowColor = 'rgba(255,200,90,.7)'; ctx.shadowBlur = 10; } mgArGlyph(ctx, ts * 0.34, free); ctx.restore(); };
    g(1, 'r', f2 >= 1, f1); g(2, 'r', true, f2);
    ctx.fillStyle = '#f4f7ff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
    if (t < 1.0) { ctx.fillStyle = 'rgba(255,90,70,.9)'; ctx.fillText('✕', x0 + 1.5 * ts, y0 + ts + 22); }
    hand(ctx, [[0, x0 + 4.4 * ts, y0 + 1.2 * ts, 0], [0.6, x0 + 2.5 * ts + 4, y0 + ts * 0.6, 0], [0.9, x0 + 2.5 * ts + 4, y0 + ts * 0.6, 1], [1.2, x0 + 2.5 * ts + 4, y0 + ts * 0.6, 0], [1.7, x0 + 1.5 * ts + 4, y0 + ts * 0.6, 0], [1.95, x0 + 1.5 * ts + 4, y0 + ts * 0.6, 1], [2.4, x0 + 1.5 * ts + 4, y0 + ts * 0.6, 0], [3, x0 + 4.4 * ts, y0 + 1.2 * ts, 0]], t);
  });
  // paint: pick a colour, tap the cells with its number
  reg('paint', (ctx, W, H, t) => {
    const ts = 40, grid = [[1, 1, 2], [1, 2, 2], [3, 3, 2]], x0 = W / 2 - 150 + 10, y0 = (H - ts * 3) / 2, px = W / 2 + 60, A = t < 1.5;
    const filled = (r, c) => { const v = grid[r][c], key = r * 3 + c; const T1 = { 0: 0.6, 1: 0.85, 3: 1.1 }[key], T2 = { 2: 1.9, 4: 2.15, 5: 2.4 }[key]; return (v === 1 && t > T1) || (v === 2 && t > T2); };
    ctx.fillStyle = '#d0dcfb'; ctx.fillRect(x0, y0, ts * 3, ts * 3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const v = grid[r][c], x = x0 + c * ts, y = y0 + r * ts, br = A ? 1 : 2;
      if (filled(r, c)) { mgRound(ctx, x + 2, y + 2, ts - 4, ts - 4, 6); ctx.fillStyle = PAINTCOL[v]; ctx.fill(); ctx.strokeStyle = shadeHex(PAINTCOL[v], -0.4); ctx.lineWidth = 1.5; ctx.stroke(); }
      else { mgRound(ctx, x + 2, y + 2, ts - 4, ts - 4, 6); ctx.fillStyle = shadeHex(PAINTCOL[v], 0.8); ctx.fill(); ctx.strokeStyle = v === br ? 'rgba(255,200,40,.9)' : 'rgba(80,60,40,.3)'; ctx.lineWidth = v === br ? 3 : 1; ctx.stroke(); ctx.fillStyle = shadeHex(PAINTCOL[v], -0.55); ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), x + ts / 2, y + ts / 2 + 1); }
    }
    for (let i = 1; i <= 3; i++) { const cy = y0 + (i - 0.5) * (ts * 3 / 3), sel = (A ? 1 : 2) === i; ctx.beginPath(); ctx.arc(px, cy, 17, 0, 6.2832); ctx.fillStyle = PAINTCOL[i]; ctx.fill(); ctx.strokeStyle = sel ? '#ffd25a' : '#2a1c10'; ctx.lineWidth = sel ? 4 : 1.5; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i), px, cy + 1); }
    const cell = (r, c) => [x0 + (c + 0.5) * ts + 4, y0 + (r + 0.5) * ts + 8];
    const p1 = cell(0, 0), p2 = cell(0, 1), p3 = cell(1, 0), p4 = cell(0, 2), p5 = cell(1, 1), p6 = cell(1, 2);
    hand(ctx, [[0, px + 30, y0 + 90, 0], [0.3, px + 4, y0 + 20, 0], [0.4, px + 4, y0 + 20, 1], [0.5, px + 4, y0 + 20, 0], [0.6, p1[0], p1[1], 1], [0.7, p1[0], p1[1], 0], [0.85, p2[0], p2[1], 1], [0.95, p2[0], p2[1], 0], [1.1, p3[0], p3[1], 1], [1.2, p3[0], p3[1], 0], [1.5, px + 4, y0 + 60, 0], [1.6, px + 4, y0 + 60, 1], [1.7, px + 4, y0 + 60, 0], [1.9, p4[0], p4[1], 1], [2.0, p4[0], p4[1], 0], [2.15, p5[0], p5[1], 1], [2.25, p5[0], p5[1], 0], [2.4, p6[0], p6[1], 1], [2.5, p6[0], p6[1], 0], [3, px + 30, y0 + 90, 0]], t);
  });
})();

// ---------- explicit finish: say WHY the game ended ----------
(function () {
  const fin = {
    bg_chess: (st, res) => { if (res === 'win') return T('finChessWin'); if (res === 'loss') return T('finChessLose'); return T('finChessDraw'); },
    bg_checkers: (st, res) => T(res === 'win' ? 'finCkWin' : res === 'loss' ? 'finCkLose' : 'finCkDraw'),
    bg_durak: (st, res) => T(res === 'win' ? 'finDkWin' : res === 'loss' ? 'finDkLose' : 'finDkDraw'),
    bg_nardy: (st, res) => T(res === 'win' ? 'finNdWin' : 'finNdLose')
  };
  function decorate(res) {
    const k = MG.kind, f = fin[k], st = MG.st; if (!f || !st || !MG.isBoard()) return;
    const h = MG.el.querySelector('#mg-win-h'), p = MG.el.querySelector('#mg-win-p'), why = f(st, res);
    if (res === 'loss') h.textContent = T('bgLoseH'); else if (res === 'draw') h.textContent = T('bgDrawH');
    const stake = (MG.opt && MG.opt.stake) || 0;
    p.textContent = why + ' ' + (res === 'win' ? T('finGet') + ' ' + stake * 2 + ' ' + T('bgCoins') + '.' : res === 'loss' ? T('finKeep') : T('finBack'));
  }
  const _w = MG.onWin.bind(MG), _l = MG.onLose.bind(MG), _d = MG.onDraw.bind(MG);
  MG.onWin = function () { const first = !this._won; _w(); if (first) decorate('win'); };
  MG.onLose = function () { const first = !this._won; _l(); if (first) decorate('loss'); };
  MG.onDraw = function () { const first = !this._won; _d(); if (first) decorate('draw'); };
})();
