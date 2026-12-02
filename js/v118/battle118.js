'use strict';
// ===== v1.18.x battle on phones: portrait field is turned so it fills the tall screen; figures never overlap their neighbours =====
(function () {
  if (typeof btDrawUnit !== 'function' || !MG.kinds || !MG.kinds.battle) return;
  const S3 = Math.sqrt(3);
  let ROT = false; // the field is drawn turned by 90° (pointy hexes, enemy on top, allies at the bottom)

  // ---- layout: in portrait, pick the orientation that gives the bigger hexes ----
  const _fit = btFit;
  btFit = function (st, L) {
    const f0 = _fit(st, L), C = BattleLogic.COLS, R = BattleLogic.ROWS;
    ROT = false; f0.rot = false;
    if (!(L.h > L.w * 1.1)) return f0;
    const barH = Math.max(44, Math.min(52, L.h * 0.1)), btnH = Math.max(44, Math.min(54, L.h * 0.1)), fw = L.w - 12, fh = L.h - barH - btnH - 4;
    const gw = S3 * (R + 0.5), gh = 1.5 * (C - 1) + 2;
    const size = Math.max(10, Math.min(fw / gw, fh / gh));
    if (size < f0.size * 0.98) return f0;
    ROT = true;
    const gridW = size * gw, gridH = size * gh;
    st.fit = { size, ox: (L.w - gridW) / 2 + size * S3 / 2, oy: barH + 2 + (fh - gridH) / 2 + size, barH, btnH, fw, fh, rot: true };
    return st.fit;
  };
  btPix = function (st, q, r) {
    const f = st.fit, s = f.size;
    if (f.rot) return { x: f.ox + s * S3 * (r + 0.5 * (q & 1)), y: f.oy + s * 1.5 * (BattleLogic.COLS - 1 - q) };
    return { x: f.ox + s * 1.5 * q, y: f.oy + s * S3 * (r + 0.5 * (q & 1)) };
  };
  btHexPath = function (ctx, x, y, size) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 180 * (60 * i + (ROT ? 30 : 0)), px = x + size * Math.cos(a), py = y + size * Math.sin(a);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.closePath();
  };

  // ---- sprite size: as big as possible without touching the figure on the next hex ----
  const BB = {};
  function bbox(key) { // visible width / height of the idle frame, in sprite pixels
    if (BB[key]) return BB[key];
    let r = { w: 1, h: 1 };
    try {
      const fr = charFrame(key, 'side', 'idle', 0), c = fr.c, g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (g[(y * c.width + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 >= 0) r = { w: (x1 - x0 + 1) * (fr.w / c.width), h: (y1 - y0 + 1) * (fr.h / c.height), vis: Math.max(16, (typeof charTop === 'function' ? charTop(key) : fr.ay * 0.7) + 6) };
    } catch (e) { /* sprite not ready yet: fall back to the hex size */ return { w: 1, h: 1, vis: 1, tmp: 1 }; }
    return (BB[key] = r);
  }
  btDrawUnit = function (ctx, u, x, y, size, active, st) {
    const t = (typeof G !== 'undefined' && G.t) || (st && st.t) || 0, off = st ? btAnimOffset(st, u) : { x: 0, y: 0 }, ux = x + off.x, uy = y + off.y, rot = !!(st && st.fit && st.fit.rot);
    if (active) {
      ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.78, size * 0.42, 0, 0, Math.PI * 2);
      ctx.strokeStyle = MGC.acc; ctx.lineWidth = Math.max(3, size * 0.14); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fill();
    }
    if (u.defending) { ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.7, size * 0.36, 0, 0, Math.PI * 2); ctx.strokeStyle = '#8ec8f0'; ctx.lineWidth = Math.max(2, size * 0.1); ctx.stroke(); }
    ctx.fillStyle = 'rgba(0,0,40,0.3)'; ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.55, size * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    const flip = u.side === 1, anim = (st && st.anim && st.anim.uid === u.id && st.anim.k === 'lunge') ? 'attack' : 'idle';
    // the box a figure may fill so that neighbours on adjacent hexes stay clear of it
    const hMax = (rot ? 1.5 : S3) * size * 0.98, wMax = (rot ? S3 : 1.5) * size * 0.98;
    const key = btSprKey(u), bb = bbox(key);
    let h = hMax;
    if (!bb.tmp) { const sc = Math.min(hMax / bb.h, wMax / bb.w); h = Math.min(hMax, sc * bb.vis); }
    const ok = btBlit(ctx, key, ux, uy + size * 0.5, h, flip, anim, t * 2);
    if (!ok) { ctx.beginPath(); ctx.arc(ux, uy, size * 0.42, 0, Math.PI * 2); ctx.fillStyle = u.side === 0 ? '#3d5a8a' : '#7a2e28'; ctx.fill(); }
    btDrawBadge(ctx, ux, uy + size * 0.12, size * 1.12, u);
  };

  // ---- draw order: back to front on the screen ----
  const def = MG.kinds.battle, _draw = def.draw;
  def.draw = function (ctx, st, L) {
    const lg = st.logic; if (!lg || !lg.units) return _draw.call(this, ctx, st, L);
    const orig = lg.units, rot = !!(st.fit && st.fit.rot);
    lg.units = orig.slice().sort(rot ? (a, b) => (b.q - a.q) || (a.r - b.r) : (a, b) => (a.r + 0.5 * (a.q & 1)) - (b.r + 0.5 * (b.q & 1)) || a.q - b.q);
    try { return _draw.call(this, ctx, st, L); } finally { lg.units = orig; }
  };
})();
