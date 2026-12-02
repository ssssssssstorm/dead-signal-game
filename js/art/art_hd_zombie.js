'use strict';
// ===== HD zombie front/back (v1.18 art pass): the side view stays the original shambler; down/up get their own drawings =====
(() => {
  const T2 = Math.PI * 2;
  function zombieFB(X, m, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const skin = m.skin, skinD = shade(skin, -0.35), shirt = m.shirt, pants = m.pants;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.8 : Math.sin(p) * 0.3, sway = walk ? Math.sin(p) * 1.1 : Math.sin(p * 0.5) * 0.3;
    // legs: the left one drags (limp)
    for (const s of [-1, 1]) {
      const drag = s < 0, l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * (drag ? 1 : 2.4) : 0;
      const hip = [s * 2.8 + sway * 0.3, -13.2 + bob], knee = [s * 3.4 + (drag ? s * 0.6 : 0), -7 - l * 0.6], foot = [s * (drag ? 4.4 : 3.4), -1.2 - l];
      HD.limb(X, [hip, knee, foot], [3.8, 3, 2.4], pants, { lw: 1 });
      if (s > 0) { HD.blob(X, [[knee[0] - 1.6, knee[1] - 0.4], [knee[0] + 1.6, knee[1] - 0.8], [knee[0] + 1.2, knee[1] + 1.4], [knee[0] - 1.2, knee[1] + 1.2]], skin, { lw: 0.6, li: 0.2 }); }
      HD.blob(X, [[foot[0] - 2, foot[1] - 0.8], [foot[0] + 2, foot[1] - 0.8], [foot[0] + 2.2, foot[1] + 1.2], [foot[0] - 2.2, foot[1] + 1.2]], s > 0 ? skin : '#2a2622', { lw: 0.8 });
      if (s > 0 && !back) for (let i = -1; i < 2; i++) D.line(X, [[foot[0] + i * 0.9, foot[1] + 0.4], [foot[0] + i * 0.9, foot[1] + 1.1]], skinD, 0.35);
    }
    X.save(); X.translate(sway, bob);
    const sh = -24.4, lean = back ? 0 : 0.6;
    const reach = att ? [[0, 0], [0, -6], [0, 3], [0, 1]][fi] : [Math.sin(p * 0.5) * 0.5, Math.cos(p * 0.5) * 0.5];
    const arm = (s, front) => {
      // arms stretched toward the viewer (down) or away (up): short foreshortened forearm with the hand raised at chest height
      const shp = [s * 5.6, sh + 0.6], el = front ? [s * 7.4, sh + 4.4 + reach[1] * 0.5] : [s * 8.8, sh + 2.4 + reach[1] * 0.3], hd = front ? [s * (4.8 - (att && fi === 2 ? 1.2 : 0)) + reach[0], sh + 6.6 + reach[1]] : [s * 7.2, sh - 1.4 + reach[1] * 0.4];
      HD.limb(X, [shp, el, hd], [3, 2.4, 2], front ? skin : skinD, { lw: 1 });
      if (!front) HD.oval(X, hd[0], hd[1], 1.6, 1.4, skinD, { lw: 0.8, li: 0.2 });
      if (front) { const hr = att && fi === 2 ? 1.3 : 1; HD.oval(X, hd[0], hd[1], 2 * hr, 1.8 * hr, skin, { lw: 0.85, li: 0.3 }); for (let i = -1; i < 2; i++) D.line(X, [[hd[0] + i * 0.8, hd[1] + 0.4], [hd[0] + i * 0.9, hd[1] + 2]], skinD, 0.5); }
      HD.blob(X, [[s * 3.6, sh - 1], [s * 7.6, sh - 0.2], [s * 8, sh + 3.4], [s * 4.4, sh + 3]], shirt, { lw: 0.85, li: 0.2 });
    };
    if (back) { arm(-1, false); arm(1, false); }
    const tor = [[-6, sh - 0.4], [6, sh - 0.4], [5.6, -16], [4.4, -12.2], [-4.4, -12.2], [-5.6, -16]];
    HD.blob(X, tor, shirt, { lw: 1.15, li: 0.26 });
    HD.clipTo(X, tor, () => {
      if (!back) {
        HD.blob(X, [[0.4, sh + 2], [4.6, sh + 3], [3.6, -14.6], [0.8, -15.6]], skin, { lw: 0, li: 0.15 });
        for (let i = 0; i < 3; i++) HD.curve(X, [[1.2, sh + 3.6 + i * 1.6], [2.6, sh + 3.2 + i * 1.6], [3.8, sh + 3.8 + i * 1.6]], skinD, 0.5);
        D.ell(X, -2.8, sh + 6, 2.2, 1.6, 'rgba(40,34,28,0.5)', null); D.ell(X, -3.4, -15, 1.2, 0.9, 'rgba(120,30,26,0.55)', null);
        HD.curve(X, [[-1, sh + 1], [0, -14]], rgba(OUT, 0.5), 0.5);
      } else {
        D.ell(X, 2.4, sh + 5, 2.4, 1.8, 'rgba(40,34,28,0.5)', null); HD.blob(X, [[-3.6, sh + 6], [-0.6, sh + 5], [-1.4, sh + 9], [-3.4, sh + 8.6]], skin, { lw: 0.5, li: 0.1 });
        HD.curve(X, [[0, sh + 1], [0, -14]], rgba(shade(shirt, -0.5), 0.7), 0.6);
      }
    });
    for (let i = 0; i < 5; i++) { const x = -4 + i * 2; HD.pfill(X, [[x - 1, -12.6], [x + 0.2, -10.4 - (i % 2) * 1.2], [x + 1, -12.6]], shirt); D.line(X, [[x - 1, -12.6], [x + 0.2, -10.4 - (i % 2) * 1.2], [x + 1, -12.6]], OUT, 0.5); }
    if (!back) { arm(-1, true); arm(1, true); }
    // head: lolls to one side
    const hx = 0.8 + (walk ? Math.sin(p) * 0.5 : 0), hy = sh - 4.6 + lean, tilt = 0.18;
    X.save(); X.translate(hx, hy); X.rotate(tilt);
    HD.oval(X, 0, 0, 4.4, 4.6, skin, { lw: 1.1, li: 0.3 });
    if (!back) {
      HD.blob(X, [[-4.5, -0.8], [-3.6, -4], [0, -4.8], [2.2, -4.2], [0.6, -3], [-1.6, -2.6], [-3, -1.2], [-3.8, 1]], m.hair, { lw: 0.6, li: 0.1 });
      D.ell(X, -1.7, 0.2, 1.3, 1.1, '#2a1a1a', null); HD.glowEye(X, -1.6, 0.3, 0.6, 0.55, m.eye, { lw: 0 });
      D.ell(X, 1.8, 0.2, 1.2, 1, '#2a1a1a', null); D.ell(X, 1.9, 0.3, 0.45, 0.4, '#d8d0b0', null);
      const open = att ? [0.6, 1, 1.8, 0.8][fi] : 0.7 + Math.max(0, Math.sin(p)) * 0.3;
      HD.blob(X, [[-1.8, 2], [1.8, 2], [1.4, 2.6 + open], [-1.4, 2.6 + open]], '#3a0e0e', { lw: 0.6, li: 0 }); teeth(X, -1.6, 1.6, 2, 0.6, 4, '#d8d0b0');
      D.ell(X, 2.8, -1.6, 0.9, 0.7, '#7a3530', null); D.line(X, [[-3.6, -1.8], [-2, -1.4]], skinD, 0.4);
    } else {
      HD.blob(X, [[-4.4, -1], [-3.8, -4.2], [0, -4.8], [3.8, -4.2], [4.4, -1], [2.6, 1.8], [0.6, 0.6], [-1.6, 2.4], [-3.6, 1.2]], m.hair, { lw: 0.6, li: 0.1 });
      D.ell(X, 2.2, 2.6, 1.2, 0.9, '#7a3530', null);
    }
    X.restore();
    X.restore();
  }
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  HD.drawers.zombie = (k) => HD.bake(k, { W: 60, H: 56, ax: 30, ay: 50 }, ANIM, (X, a, f, d) => d === 'side' ? monster(X, CHARS.zombie.m, a, f) : zombieFB(X, CHARS.zombie.m, a, f, d === 'up'));
})();
