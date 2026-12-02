'use strict';
// ===== v1.18.1 battle on small screens: bigger figures and HP badges, drawn back-to-front so tall figures overlap correctly =====
(function () {
  if (typeof btDrawUnit !== 'function' || !MG.kinds || !MG.kinds.battle) return;
  const dprOf = () => (MG.L && MG.L.dpr) || 1;
  // how much larger than the hex a figure is drawn; 1 on big screens
  const boost = (size) => clamp((52 * dprOf()) / (size * Math.sqrt(3) * 0.82), 1, 1.9);
  btDrawUnit = function (ctx, u, x, y, size, active, st) {
    const t = (typeof G !== 'undefined' && G.t) || (st && st.t) || 0, off = st ? btAnimOffset(st, u) : { x: 0, y: 0 }, ux = x + off.x, uy = y + off.y, k = boost(size);
    if (active) {
      ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.78, size * 0.42, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#e8b45a'; ctx.lineWidth = Math.max(3, size * 0.14); ctx.stroke(); ctx.fillStyle = 'rgba(232,180,90,0.16)'; ctx.fill();
    }
    if (u.defending) { ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.7, size * 0.36, 0, 0, Math.PI * 2); ctx.strokeStyle = '#8ec8f0'; ctx.lineWidth = Math.max(2, size * 0.1); ctx.stroke(); }
    // a soft shadow under the feet
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(ux, uy + size * 0.5, size * 0.55, size * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    const flip = u.side === 1, anim = (st && st.anim && st.anim.uid === u.id && st.anim.k === 'lunge') ? 'attack' : 'idle', hexH = size * Math.sqrt(3);
    const ok = btBlit(ctx, btSprKey(u), ux, uy + size * 0.5, hexH * 0.82 * k, flip, anim, t * 2);
    if (!ok) { ctx.beginPath(); ctx.arc(ux, uy, size * 0.42 * k, 0, Math.PI * 2); ctx.fillStyle = u.side === 0 ? '#3d5a8a' : '#7a2e28'; ctx.fill(); }
    btDrawBadge(ctx, ux, uy + size * 0.12, size * (1 + (k - 1) * 0.75), u);
  };
  const def = MG.kinds.battle, _draw = def.draw;
  def.draw = function (ctx, st, L) {
    const lg = st.logic; if (!lg || !lg.units) return _draw.call(this, ctx, st, L);
    const orig = lg.units;
    lg.units = orig.slice().sort((a, b) => (a.r + 0.5 * (a.q & 1)) - (b.r + 0.5 * (b.q & 1)) || a.q - b.q);
    try { return _draw.call(this, ctx, st, L); } finally { lg.units = orig; }
  };
})();
