'use strict';
// ===== HD front/back views for the biped mutant and the Rotten Colossus (v1.18 art pass); their side views stay as drawn =====
(() => {
  const T2 = Math.PI * 2, BONE = '#e2d6b8';
  // one hunched brute, drawn at mutant scale; the Colossus is the same build scaled up with its own details
  function brute(X, q, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const col = q.skin, dk = shade(col, -0.36), lt = shade(col, 0.16);
    const bob = walk ? -Math.abs(Math.sin(p)) * 1 : Math.sin(p) * 0.4, sway = walk ? Math.sin(p) * 1.2 : 0;
    X.save(); X.scale(q.S, q.S); X.lineWidth = 1;
    // legs: thick thighs, digitigrade shins (mutant) or stumpy columns (boss)
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2.4 : 0;
      const hip = [s * 4.4, -13 + bob], knee = [s * 6.4, -7.4 - l * 0.6], foot = [s * 5.6, -1.4 - l];
      HD.limb(X, [hip, knee, foot], [6.4, 4.6, 3.6], s > 0 ? col : shade(col, -0.12), { lw: 1.05, li: 0.3 });
      HD.blob(X, [[foot[0] - 3, foot[1] - 0.8], [foot[0] + 3, foot[1] - 0.8], [foot[0] + 3.4, foot[1] + 1.2], [foot[0] - 3.4, foot[1] + 1.2]], dk, { lw: 0.85 });
      for (const k of [-1, 0, 1]) HD.pfill(X, [[foot[0] + k * 1.8 - 0.5, foot[1] + 1], [foot[0] + k * 1.8 + 0.5, foot[1] + 1], [foot[0] + k * 2.1, foot[1] + 2.4]], BONE); }
    X.save(); X.translate(sway * 0.5, bob);
    const sh = -26, lift = att ? [0, 1, -1, -0.4][fi] : 0;
    const arm = (s, far) => {
      const big = q.fist && s === sgn, atk = att && (q.fist ? big : s === -sgn);
      const shp = [s * 9.6, sh + 1];
      let el = [s * 13 + sway * 0.3, sh + 9], hd = [s * 12.4 + sway * 0.6, -3];
      if (atk) { if (lift > 0) { el = [s * 14, sh - 4]; hd = [s * 10, sh - 12]; } else if (lift < 0) { el = [s * 12, sh + 6]; hd = [s * 7, sh + 14 + (lift < -0.5 ? 6 : 2)]; } }
      HD.limb(X, [shp, el, hd], [5.6, 4.2, 3.6], far ? dk : col, { lw: 1.05, li: 0.3 });
      D.ell(X, el[0], el[1] + 0.6, 1.6, 0.6, rgba(shade(col, -0.5), 0.55), null);
      if (big) { HD.oval(X, hd[0], hd[1] + 1, 5, 4.6, BONE, { lw: 1, li: 0.35 }); for (const [dx, dy] of [[-2, -1], [1.6, -2], [2.2, 1.6], [-1.4, 2.4]]) pust(X, hd[0] + dx, hd[1] + 1 + dy, 0.8, q.glow); for (const a of [-2.4, -1.6, -0.8, 0, 0.8]) spike(X, hd[0] + Math.cos(a) * 4.6, hd[1] + 1 + Math.sin(a) * 4.4, a, 2.4, 1.4, BONE); }
      else { HD.oval(X, hd[0], hd[1], 2.6, 2.2, far ? dk : col, { lw: 0.9, li: 0.3 }); for (const k of [-1, 0, 1]) { const b = [hd[0] + k * 1.4, hd[1] + 1.4], e = [b[0] + k * 0.8, b[1] + (atk && lift > 0 ? -3.4 : 3.4)]; HD.pfill(X, [[b[0] - 0.5, b[1]], [b[0] + 0.5, b[1]], e], BONE); D.line(X, [b, e], rgba(OUT, 0.6), 0.3); } }
      HD.oval(X, shp[0], shp[1], 4.4, 4, col, { lw: 1.05, li: 0.38 });
      if (q.shoulderSpikes) for (const a of [-2.2, -1.6, -1]) spike(X, shp[0] + s * 1.4, shp[1] - 1, s > 0 ? a : -Math.PI - a, 3.4, 2, BONE);
    };
    if (back) { arm(-1, true); arm(1, true); }
    // massive torso, hunched: shoulders high, belly bulging (front) or spiny back (rear)
    const tor = [[-11, sh + 2], [-7, sh - 3.4], [0, sh - 4.6], [7, sh - 3.4], [11, sh + 2], [10, sh + 11], [7, -12], [-7, -12], [-10, sh + 11]];
    HD.blob(X, tor, col, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, tor, () => {
      if (!back) {
        HD.blob(X, [[-6, sh + 6], [6, sh + 6], [7, -14], [0, -11.6], [-7, -14]], lt, { lw: 0, li: 0.2 });
        for (let i = 0; i < 4; i++) HD.curve(X, [[-4.6, sh + 8 + i * 2.6], [0, sh + 8.6 + i * 2.6], [4.6, sh + 8 + i * 2.6]], rgba(shade(col, -0.55), 0.6), 0.55);
        HD.curve(X, [[-8, sh + 2], [0, sh + 4.6], [8, sh + 2]], rgba(shade(col, -0.5), 0.7), 0.7);
        if (q.wound) { HD.curve(X, [[-5, sh + 4], [-2.4, sh + 13]], '#4a1010', 1.1); for (let i = 0; i < 4; i++) D.line(X, [[-5.6 + i * 0.7, sh + 5 + i * 2.2], [-3 + i * 0.7, sh + 4.4 + i * 2.2]], '#c8b890', 0.45); }
      } else {
        HD.curve(X, [[0, sh - 4], [0, -12]], rgba(shade(col, -0.5), 0.8), 0.9);
        for (const s of [-1, 1]) HD.curve(X, [[s * 2, sh + 1], [s * 7, sh + 4], [s * 8, sh + 9]], rgba(shade(col, -0.45), 0.6), 0.6);
      }
      for (let i = 0; i < 7; i++) { const x = Math.sin(i * 2.7 + q.seed) * 8, y = sh + 2 + ((i * 3.7 + q.seed) % 12); HD.curve(X, [[x, y], [x + Math.sin(i) * 1.6, y + 2], [x + Math.cos(i) * 1.2, y + 3.6]], rgba(q.vein, 0.55), 0.45); }
    });
    if (q.belt) { HD.curve(X, [[-7.6, -14], [0, -13], [7.6, -14]], OUT, 2.6); HD.curve(X, [[-7.6, -14], [0, -13], [7.6, -14]], '#5a3a24', 1.6); }
    for (const [x, y, r] of (back ? q.pustB : q.pustF)) pust(X, x, y, r, q.glow);
    // spikes: along the spine (seen as a crest from both sides)
    for (let i = 0; i < 5; i++) { const t = i / 4, x = (t - 0.5) * 12, y = sh - 3.6 - Math.sin(t * Math.PI) * 1.4; spike(X, x, y, -Math.PI / 2 + (t - 0.5) * 1.1, (back ? 3.6 : 2.4) + (i % 2) * 1.6, 2, BONE); }
    if (back) for (let i = 0; i < 4; i++) spike(X, 0, sh + 2 + i * 3.6, -Math.PI / 2, 2.4, 2.2, BONE);
    // head sunk between the shoulders
    const hy = sh - 1 + (walk ? Math.sin(p * 2) * 0.3 : 0);
    if (!back) {
      HD.blob(X, [[-5.4, hy + 3], [-5.6, hy - 2.6], [-2.4, hy - 5.6], [2.4, hy - 5.6], [5.6, hy - 2.6], [5.4, hy + 3], [2, hy + 5.2], [-2, hy + 5.2]], col, { lw: 1.1, li: 0.36 });
      HD.curve(X, [[-4.6, hy - 2.4], [0, hy - 1.2], [4.6, hy - 2.4]], rgba(shade(col, -0.5), 0.9), 0.8);
      for (const [x, y] of q.eyes) { D.ell(X, x, y, 1.2, 1, '#1a0a08', null); HD.glowEye(X, x, y, 0.75, 0.65, q.eye, { lw: 0 }); }
      const jaw = att ? [0.5, 1, 2, 0.8][fi] : 0.4 + Math.max(0, Math.sin(p)) * 0.3;
      HD.blob(X, [[-3.6, hy + 1.6], [3.6, hy + 1.6], [2.8, hy + 2.6 + jaw * 1.4], [-2.8, hy + 2.6 + jaw * 1.4]], '#3a0e10', { lw: 0.7, li: 0 });
      teeth(X, -3.2, 3.2, hy + 1.6, 1, 6, BONE); teeth(X, -2.6, 2.6, hy + 2.6 + jaw * 1.4, -0.9, 5, BONE);
    } else {
      HD.blob(X, [[-5, hy + 2], [-5.2, hy - 2.6], [-2.4, hy - 5.2], [2.4, hy - 5.2], [5.2, hy - 2.6], [5, hy + 2], [0, hy + 3]], dk, { lw: 1.1, li: 0.3 });
      for (let i = 0; i < 3; i++) spike(X, -2 + i * 2, hy - 4.6, -Math.PI / 2 + (i - 1) * 0.5, 2.2, 1.6, BONE);
    }
    if (!back) { arm(-1, false); arm(1, false); }
    X.restore(); X.restore();
  }
  const MUT = { S: 1, skin: '#b47a8c', eye: '#ff6a3a', glow: '#b8ff50', vein: '#5a2a6a', seed: 2, eyes: [[-2.4, -26.6], [2.4, -26.6], [0, -28.4]],
    pustF: [[-6, -16, 1.2], [5.4, -20, 0.9]], pustB: [[-5, -20, 1.2], [4, -15, 1], [6, -23, 0.8]] };
  const BOSS = { S: 2.15, skin: '#7c8a62', eye: '#ff3a2a', glow: '#b8ff50', vein: '#3a4a2a', seed: 5, eyes: [[-2.2, -27.4], [2.2, -27.4]], fist: 1, wound: 1, belt: 1, shoulderSpikes: 1,
    pustF: [[5.6, -17, 1.1], [3, -14.6, 0.8], [-6.4, -18, 1], [6.6, -22, 0.7]], pustB: [[-4, -19, 1.1], [5, -16, 1], [-6, -14, 0.8]] };
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  const side = (k) => (X, a, f) => monster(X, CHARS[k].m, a, f);
  HD.drawers.mutant = (k) => HD.bake(k, { W: 70, H: 60, ax: 35, ay: 52 }, ANIM, (X, a, f, d) => d === 'side' ? side('mutant')(X, a, f) : brute(X, MUT, a, f, d === 'up'));
  HD.drawers.boss = (k) => HD.bake(k, { W: 130, H: 120, ax: 65, ay: 110 }, ANIM, (X, a, f, d) => d === 'side' ? side('boss')(X, a, f) : brute(X, BOSS, a, f, d === 'up'));
})();
