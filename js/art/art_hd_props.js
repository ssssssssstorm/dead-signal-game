'use strict';
// ===== HD base builds (v1.18 art pass): spiked barricade (both orientations) and the auto-turret =====
// Drawing only: footprints, HP and turret logic stay in the build code. The static parts are baked once; the turret head turns live.
(() => {
  const W = { wood: '#a0743f', woodL: '#c8a06a', woodD: '#6a4a26', end: '#d8b884', rope: '#c8b07a', iron: '#6e7076', ironL: '#a4a8ae', rust: '#8a5430', bag: '#b9a477', bagD: '#8a7650' };
  function stake(X, a, b, w) { HD.limb(X, [a, b], [w, w * 0.9], W.wood, { lw: 0.95, li: 0.3 }); const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(d[0], d[1]) || 1; HD.blob(X, [[b[0] - d[1] / l * w * 0.45, b[1] + d[0] / l * w * 0.45], [b[0] + d[0] / l * 3.2, b[1] + d[1] / l * 3.2], [b[0] + d[1] / l * w * 0.45, b[1] - d[0] / l * w * 0.45]], W.end, { lw: 0.8, li: 0.4 }); }
  function plank(X, x0, y0, x1, y1, h, col) { HD.poly(X, [[x0, y0], [x1, y1], [x1, y1 + h], [x0, y0 + h]], col, { lw: 0.9, li: 0.3, dk: 0.35 }); HD.ink(X, [[x0 + 1.5, y0 + h * 0.55], [x1 - 2, y1 + h * 0.45]], 0.35, 0.35); for (const x of [x0 + 1.6, x1 - 1.6]) D.ell(X, x, lerp(y0, y1, (x - x0) / (x1 - x0)) + h / 2, 0.45, 0.45, '#3a3a3a', null); }
  function lash(X, x, y) { for (let i = -1; i <= 1; i++) D.line(X, [[x - 1.6, y + i * 0.9 - 0.6], [x + 1.6, y + i * 0.9 + 0.6]], W.rope, 0.7); }
  // horizontal: footprint x -15..15, y -7..1
  const barH = () => HD.lazy(44, 34, 22, 30, (X) => {
    HD.ao(X, 0, 0.5, 18, 0.35);
    for (const s of [-1, 1]) { stake(X, [s * 15, 0.5], [s * 9, -21], 2.6); stake(X, [s * 9, 0.5], [s * 15.4, -20], 2.6); lash(X, s * 12, -9.6); }
    plank(X, -16, -17, 16, -16.4, 3.6, W.wood); plank(X, -16.4, -10.6, 16.4, -10, 3.8, shade(W.wood, -0.06)); plank(X, -15.6, -4.6, 15.6, -4.2, 3.4, shade(W.wood, -0.12));
    HD.poly(X, [[-4.4, -14.6], [5.4, -15], [5.8, -6.8], [-4.2, -6.4]], W.iron, { lw: 0.85, li: 0.4 }); for (const [x, y] of [[-3.4, -13.6], [4.4, -14], [4.6, -7.8], [-3.2, -7.4]]) D.ell(X, x, y, 0.4, 0.4, '#2a2a2a', null);
    D.ell(X, 2, -10, 1.8, 1.1, rgba(W.rust, 0.7), null); HD.hi(X, [[-3.6, -14], [3.6, -14.3]], 0.5, 0.4);
    for (const x of [-11, -3, 6, 12]) stake(X, [x, -2], [x + 2.2, -9], 1.4);
  });
  // vertical (rotated) barricade: footprint x -6..6, y -29..1; a short wall running away from the camera
  const barV = () => HD.lazy(30, 56, 15, 50, (X) => {
    HD.ao(X, 0, 0.5, 9, 0.35); HD.ao(X, 0, -27, 8, 0.25);
    const posts = [-28, -19, -10, -1];
    // rails behind posts, then posts back to front
    for (const yy of [-12, -6]) { HD.poly(X, [[-1.6, posts[0] + yy - 1], [1.6, posts[0] + yy - 1], [1.8, posts[3] + yy + 2], [-1.8, posts[3] + yy + 2]], W.woodD, { lw: 0.8, li: 0.2 }); }
    posts.forEach((py, i) => {
      const k = 0.86 + i * 0.05, h = 18 * k;
      stake(X, [-4.6 * k, py + 1], [3 * k, py - h], 2.4 * k); stake(X, [4.6 * k, py + 1], [-3 * k, py - h + 1], 2.4 * k); lash(X, 0, py - h * 0.45);
      HD.rbox(X, -5.6 * k, py - h * 0.62, 11.2 * k, 3 * k, 0.6, i === 2 ? W.iron : W.wood, { lw: 0.85, li: 0.32 });
    });
  });
  // turret base: sandbags + pedestal (head drawn live)
  const turBase = () => HD.lazy(36, 30, 18, 24, (X) => {
    HD.ao(X, 0, 0.5, 14, 0.38);
    const bag = (x, y, w, c) => { HD.blob(X, [[x - w, y - 1.6], [x - w * 0.6, y - 3.4], [x + w * 0.6, y - 3.4], [x + w, y - 1.6], [x + w * 0.7, y + 0.6], [x - w * 0.7, y + 0.6]], c, { lw: 0.85, li: 0.35 }); HD.ink(X, [[x - w * 0.5, y - 1.4], [x + w * 0.5, y - 1.6]], 0.35, 0.3); };
    bag(-6, -3.4, 4.4, W.bagD); bag(6, -3.4, 4.4, W.bagD); bag(-9.4, 0, 4.4, W.bag); bag(0, 0.2, 4.8, W.bag); bag(9.4, 0, 4.4, W.bag);
    HD.rbox(X, -3.6, -12, 7.2, 9, 1.2, W.iron, { lw: 0.9, li: 0.35 }); D.line(X, [[-2, -11], [-2, -4]], 'rgba(255,255,255,0.25)', 0.5);
    HD.rbox(X, -6.4, -6.8, 4.6, 3.6, 0.6, '#4a5a34', { lw: 0.7 }); D.line(X, [[-5.6, -5], [-2.6, -5]], '#2a3420', 0.4);
    HD.oval(X, 0, -12.4, 5, 2.2, W.ironL, { lw: 0.8, li: 0.4 });
  });
  let BH = null, BV = null, TB = null;
  const ensure = () => { if (!BH) { BH = barH(); BV = barV(); TB = turBase(); } };
  packSprBarricade = function (ctx, x, y) { ensure(); drawSpr(ctx, BH, x, y); };
  window.packSprBarricadeV = function (ctx, x, y) { ensure(); drawSpr(ctx, BV, x, y); };
  packSprTurret = function (ctx, x, y) {
    ensure(); drawSpr(ctx, TB, x, y);
    // aim at the nearest enemy in range, otherwise sweep slowly
    let a = Math.sin((G.t || 0) * 0.7 + x * 0.01) * 1.2 - Math.PI / 2 + Math.PI / 2, best = 130;
    for (const e of G.ents || []) if (e.kind === 'enemy' && !e.dead) { const d = Math.hypot(e.x - x, e.y - y); if (d < best) { best = d; a = Math.atan2(e.y - 14 - (y - 15), e.x - x); } }
    const ca = Math.cos(a), sa = Math.sin(a) * 0.6, hx = x, hy = y - 15, back = sa < -0.15;
    const barrel = () => { const L = 11; D.line(ctx, [[hx + ca * 2, hy + sa * 2], [hx + ca * L, hy + sa * L - 0.6]], OUT, 3.2); D.line(ctx, [[hx + ca * 2, hy + sa * 2], [hx + ca * L, hy + sa * L - 0.6]], '#3a3c42', 2); D.line(ctx, [[hx + ca * 2, hy + sa * 2 - 0.5], [hx + ca * (L - 1), hy + sa * (L - 1) - 1]], 'rgba(255,255,255,0.3)', 0.5); D.ell(ctx, hx + ca * L, hy + sa * L - 0.6, 1.3, 1.1, '#1a1a1a', OUT, 0.5); };
    if (back) barrel();
    D.rr(ctx, hx - 5.4, hy - 4.6, 10.8, 7.4, 2, '#6c727a', OUT, 1);
    D.rr(ctx, hx - 4.6, hy - 4, 9.2, 2.6, 1.4, '#9aa0a8', null);
    D.rr(ctx, hx - 5.4, hy + 0.6, 10.8, 2.2, 1, '#4a4e56', null);
    const blink = Math.sin((G.t || 0) * 6 + x) > 0.2;
    D.ell(ctx, hx - 2.6 * Math.sign(ca || 1), hy - 1.2, 1.1, 1.1, blink ? '#ff4030' : '#7a2018', OUT, 0.45);
    D.rr(ctx, hx + (ca >= 0 ? -6.6 : 4.4), hy - 2.4, 2.2, 4.4, 0.6, '#c8a040', OUT, 0.5);
    if (!back) barrel();
  };
  if (typeof drawBuildSprite === 'function') {
    const prev = drawBuildSprite;
    drawBuildSprite = function (ctx, k, x, y, rot, b) { if (k === 'barricade' && rot) { packSprBarricadeV(ctx, x, y); return; } prev(ctx, k, x, y, rot, b); };
  }
})();
