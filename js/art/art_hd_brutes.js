'use strict';
// ===== HD biped mutant and the Rotten Colossus (v1.18 art pass): one predator build in all four directions =====
// Hunched spiny back, head carried low and forward on a long snout, digitigrade legs, long talon arms.
// The Colossus is the same build scaled up with a bone-studded fist, shoulder spikes, rope belt and stitched wound.
(() => {
  const T2 = Math.PI * 2, BONE = '#e6dcc0';
  const talons = (X, hd, ang, n, len, lw) => { for (let i = 0; i < n; i++) { const a = ang + (i - (n - 1) / 2) * 0.35, b = [hd[0] + Math.cos(a) * 1.2, hd[1] + Math.sin(a) * 1.2], e = [b[0] + Math.cos(a + 0.5) * len, b[1] + Math.sin(a + 0.5) * len]; HD.pfill(X, [[b[0] - Math.sin(a) * 0.5, b[1] + Math.cos(a) * 0.5], [b[0] + Math.sin(a) * 0.5, b[1] - Math.cos(a) * 0.5], e], BONE); D.line(X, [b, e], rgba(OUT, 0.7), 0.35); } };
  const fist = (X, q, x, y, r) => { HD.oval(X, x, y, r, r * 0.92, '#8f9a74', { lw: 1, li: 0.4 }); for (const [dx, dy] of [[-0.4, -0.2], [0.32, -0.4], [0.45, 0.32], [-0.28, 0.48]]) HD.oval(X, x + dx * r, y + dy * r, r * 0.2, r * 0.16, q.skin, { lw: 0.7, li: 0.2 }); for (const a of [-2.4, -1.6, -0.8, 0, 0.8]) spike(X, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.88, a, r * 0.5, r * 0.28, BONE); };
  const eyesRow = (X, q, pts, r) => { for (const [x, y] of pts) { D.ell(X, x, y, r * 1.5, r * 1.25, '#1a0a08', null); HD.glowEye(X, x, y, r, r * 0.85, q.eye, { lw: 0 }); } };

  // ---------------- SIDE (faces +x) ----------------
  function side(X, q, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', idle = anim === 'idle', p = f * T2, fi = Math.floor(f * 4) % 4;
    const col = q.skin, dk = shade(col, -0.36), lt = shade(col, 0.16), sw = walk ? Math.sin(p) : 0;
    const bob = walk ? -Math.abs(Math.sin(p)) : idle ? Math.sin(p) * 0.4 : 0;
    X.save(); X.scale(q.S, q.S);
    const hip = [-2, -14 + bob], sh = [5, -27 + bob + (idle ? Math.sin(p) * 0.3 : 0)];
    const leg = (near) => { const s = near ? sw : -sw, c = near ? col : dk;
      const knee = [hip[0] + 3 + s * 2.4, -8.4], hock = [hip[0] - 1 + s * 3, -3.6 + (walk && s > 0.3 ? -1 : 0)], foot = [hock[0] + 2.4, -0.5];
      HD.limb(X, [hip, knee, hock, foot], [6.4, 4.4, 2.8, 2.6], c, { lw: 1.05, li: 0.32 }); talons(X, foot, 0.1, 3, 1.8, 0.5); };
    const armPose = (near) => {
      if (q.fist && near) { const a = att ? [[4, -28], [-6, -34], [16, -4], [13, -2]][fi] : [11 + sw * 2, -4]; const e = att ? [[8, -22], [2, -26], [12, -14], [10, -12]][fi] : [8 - sw, -15]; return [e, a]; }
      const lift = att && near ? [[-2, -10], [-6, -16], [12, 4], [9, 1]][fi] : [sw * 1.5 * (near ? 1 : -1), 0];
      return [[sh[0] + 3 + lift[0] * 0.4, sh[1] + 9 + lift[1] * 0.4], [sh[0] + 8 + lift[0], sh[1] + 25 + lift[1]]]; };
    const arm = (near) => { const [el, hd] = armPose(near), s0 = [sh[0] + (near ? 0 : -1.5), sh[1] + (near ? 0 : -0.5)], c = near ? col : dk;
      HD.limb(X, [s0, el, hd], [6.6, 4.8, 4], c, { lw: 1.05, li: 0.32 });
      if (q.fist && near) fist(X, q, hd[0], hd[1], 4.6); else { HD.oval(X, hd[0], hd[1], 2.4, 1.8, c, { lw: 0.9, li: 0.3 }); talons(X, hd, Math.atan2(hd[1] - el[1], hd[0] - el[0]) - 0.3, 3, 3.6, 0.5); }
      if (near) { HD.oval(X, s0[0] + 0.4, s0[1] + 0.4, 4.6, 4.2, col, { lw: 1.1, li: 0.38 }); if (q.shoulderSpikes) for (const a of [-2.2, -1.7, -1.2]) spike(X, s0[0], s0[1] - 2.6, a, 3.4, 2, BONE); } };
    arm(false); leg(false);
    // torso: huge hunched back
    const tor = [[hip[0] - 5, hip[1] + 2], [hip[0] - 6.4, hip[1] - 6], [sh[0] - 9.4, sh[1] - 5], [sh[0] - 2, sh[1] - 8.6], [sh[0] + 4.4, sh[1] - 4], [sh[0] + 6.4, sh[1] + 2], [sh[0] + 3.4, sh[1] + 9], [hip[0] + 5, hip[1] - 1], [hip[0] + 3, hip[1] + 3]];
    HD.blob(X, tor, col, { lw: 1.25, li: 0.32 });
    HD.clipTo(X, tor, () => {
      HD.blob(X, [[sh[0] - 1, sh[1] + 3], [sh[0] + 7, sh[1] + 2], [sh[0] + 3, sh[1] + 10], [hip[0] + 4, hip[1] + 1], [hip[0] + 1, hip[1] - 3]], lt, { lw: 0, li: 0.2 });
      for (let i = 0; i < 4; i++) HD.curve(X, [[sh[0] - 0.6 + i * 0.6, sh[1] + 4 + i * 1.7], [sh[0] + 4.4, sh[1] + 4.6 + i * 1.7]], rgba(shade(col, -0.55), 0.7), 0.6);
      for (let i = 0; i < 6; i++) { const x = hip[0] - 5 + i * 2.2, y = sh[1] - 3 + (i * 3.3 % 9); HD.curve(X, [[x, y], [x + 1, y + 2], [x + 0.4, y + 3.6]], rgba(q.vein, 0.55), 0.45); }
      if (q.wound) { HD.curve(X, [[sh[0] - 3, sh[1] + 2], [sh[0] - 1, sh[1] + 9]], '#4a1010', 1); for (let i = 0; i < 4; i++) D.line(X, [[sh[0] - 3.6 + i * 0.6, sh[1] + 2.6 + i * 1.7], [sh[0] - 1.6 + i * 0.6, sh[1] + 2.2 + i * 1.7]], '#c8b890', 0.4); }
    });
    if (q.belt) { HD.curve(X, [[hip[0] - 5, hip[1] + 0.6], [hip[0] + 5, hip[1] + 0.2]], OUT, 2.4); HD.curve(X, [[hip[0] - 5, hip[1] + 0.6], [hip[0] + 5, hip[1] + 0.2]], '#5a3a24', 1.5); }
    for (let i = 0; i < 6; i++) { const t = i / 5, x = hip[0] - 6.4 + (sh[0] - 1 - hip[0] + 6.4) * t, y = hip[1] - 6 + (sh[1] - 8.6 - hip[1] + 6) * t - Math.sin(t * Math.PI) * 4.4; spike(X, x, y, -Math.PI / 2 - 0.7 + t * 0.4, 3.2 + (i % 2) * 2, 2, BONE); }
    for (const [x, y, r] of q.pustS) pust(X, hip[0] + x, hip[1] + y, r, q.glow);
    leg(true);
    // head low and forward on a long snout; jaw drops on attack
    const hd = [sh[0] + 7.4, sh[1] + 0.8 + (walk ? Math.sin(p * 2) * 0.4 : 0)], jaw = att ? [0.2, 0.6, 1, 0.4][fi] : 0.15;
    X.save(); X.translate(hd[0] - 1, hd[1] + 1.8); X.rotate(0.5 * jaw);
    HD.blob(X, [[-2, -0.4], [5.6, 0], [5, 2], [-2, 2]], dk, { lw: 0.9, li: 0.2 }); teeth(X, -0.4, 5, -0.1, -1, 6, BONE); X.restore();
    if (jaw > 0.3) D.ell(X, hd[0] + 2.4, hd[1] + 2.6, 3, 0.8 + jaw, '#3a0e10', null);
    const head = [[hd[0] - 4.4, hd[1] + 2.4], [hd[0] - 4.4, hd[1] - 3.2], [hd[0] - 0.6, hd[1] - 5], [hd[0] + 4, hd[1] - 3], [hd[0] + 6.6, hd[1] - 0.6], [hd[0] + 6.4, hd[1] + 1.8]];
    HD.blob(X, head, col, { lw: 1.1, li: 0.36 });
    HD.curve(X, [[hd[0] - 3.4, hd[1] - 2.4], [hd[0] + 1.4, hd[1] - 3.6], [hd[0] + 4.4, hd[1] - 2]], rgba(shade(col, -0.5), 0.8), 0.7);
    teeth(X, hd[0] - 1, hd[0] + 5.8, hd[1] + 1.6, 1, 6, BONE);
    eyesRow(X, q, q.eyesS.map(([x, y]) => [hd[0] + x, hd[1] + y]), 0.62);
    arm(true);
    X.restore();
  }

  // ---------------- FRONT / BACK ----------------
  function fb(X, q, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', idle = anim === 'idle', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const col = q.skin, dk = shade(col, -0.36), lt = shade(col, 0.16);
    const bob = walk ? -Math.abs(Math.sin(p)) : idle ? Math.sin(p) * 0.4 : 0, sway = walk ? Math.sin(p) * 1 : 0;
    X.save(); X.scale(q.S, q.S);
    // digitigrade legs seen head-on: knees splay out, hocks tuck in, big taloned feet
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2 : 0;
      const hip = [s * 3.6, -13.4 + bob], knee = [s * 6.2, -8.4 - l * 0.5], hock = [s * 4.4, -3.6 - l], foot = [s * 4.8, -0.6 - l * 0.6];
      HD.limb(X, [hip, knee, hock, foot], [6, 4.2, 2.8, 2.6], s === sgn ? col : shade(col, -0.12), { lw: 1.05, li: 0.32 });
      if (!back) talons(X, foot, Math.PI / 2, 3, 1.6, 0.5); else HD.oval(X, hock[0], hock[1] + 0.6, 1.4, 1, dk, { lw: 0.6 }); }
    X.save(); X.translate(sway * 0.5, bob);
    const sh = -27;
    const armPose = (s) => {
      const isFist = q.fist && s === sgn, atk = att && (q.fist ? isFist : s === -sgn);
      let el = [s * 11.4, sh + 10], hd = [s * 12, -2 + (walk ? Math.max(0, Math.sin(p + (s > 0 ? Math.PI : 0))) * -1.6 : 0)];
      if (atk) { const k = [[0, 0], [1, 0], [2, 0], [3, 0]][fi][0]; if (k === 1) { el = [s * 12.6, sh - 4]; hd = [s * 9, sh - 13]; } else if (k === 2) { el = [s * 9, sh + 8]; hd = [s * 4, sh + 20]; } else if (k === 3) { el = [s * 10, sh + 9]; hd = [s * 6, sh + 18]; } else { el = [s * 12.4, sh + 4]; hd = [s * 11, sh - 2]; } }
      return [isFist, el, hd]; };
    const arm = (s, far) => { const [isFist, el, hd] = armPose(s), s0 = [s * 8.6, sh + 2], c = far ? dk : col;
      HD.limb(X, [s0, el, hd], [6, 4.4, 3.8], c, { lw: 1.05, li: 0.32 });
      if (isFist) fist(X, q, hd[0], hd[1] + 1, 4.6); else { HD.oval(X, hd[0], hd[1], 2.4, 2, c, { lw: 0.9, li: 0.3 }); if (!far) talons(X, hd, hd[1] < el[1] ? -Math.PI / 2 : Math.PI / 2, 3, 3.2, 0.5); }
      HD.oval(X, s0[0], s0[1], 4.2, 3.8, col, { lw: 1.05, li: 0.38 });
      if (q.shoulderSpikes) for (const a of [-2.3, -1.7, -1.1]) spike(X, s0[0] + s * 1, s0[1] - 2.4, s > 0 ? a : -Math.PI - a, 3.2, 2, BONE); };
    if (back) { arm(-1, true); arm(1, true); }
    // hump towering behind the shoulders, spine spikes on top
    const hump = [[-8.6, sh + 3], [-7.4, sh - 5], [-3.6, sh - 9.6], [0, sh - 10.6], [3.6, sh - 9.6], [7.4, sh - 5], [8.6, sh + 3]];
    HD.blob(X, hump, back ? col : shade(col, -0.1), { lw: 1.15, li: 0.3 });
    if (back) HD.clipTo(X, hump, () => { HD.curve(X, [[0, sh - 10], [0, sh + 3]], rgba(shade(col, -0.5), 0.8), 0.9); for (const s of [-1, 1]) HD.curve(X, [[s * 1.6, sh - 7], [s * 6, sh - 3], [s * 7, sh + 2]], rgba(shade(col, -0.45), 0.6), 0.6); });
    for (let i = 0; i < 5; i++) { const t = i / 4, x = (t - 0.5) * 9, y = sh - 9.8 - Math.sin(t * Math.PI) * 1; spike(X, x, y, -Math.PI / 2 + (t - 0.5) * 1.2, 3 + (i % 2) * 2, 2, BONE); }
    // torso: narrow waist, deep chest
    const tor = [[-8.6, sh + 2], [-6, sh - 2], [6, sh - 2], [8.6, sh + 2], [7.4, sh + 9], [4.4, -12.6], [-4.4, -12.6], [-7.4, sh + 9]];
    HD.blob(X, tor, col, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, tor, () => {
      if (!back) { HD.blob(X, [[-4.6, sh + 3], [4.6, sh + 3], [4, -14], [0, -12.8], [-4, -14]], lt, { lw: 0, li: 0.2 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) HD.curve(X, [[s * 0.8, sh + 4 + i * 2.4], [s * 3.6, sh + 4.6 + i * 2.4], [s * 5.4, sh + 4 + i * 2.4]], rgba(shade(col, -0.55), 0.65), 0.55); HD.curve(X, [[0, sh + 2], [0, -13]], rgba(shade(col, -0.5), 0.6), 0.5);
        if (q.wound) { HD.curve(X, [[-4.6, sh + 3], [-2.4, sh + 11]], '#4a1010', 1); for (let i = 0; i < 4; i++) D.line(X, [[-5.2 + i * 0.6, sh + 4 + i * 2], [-2.8 + i * 0.6, sh + 3.4 + i * 2]], '#c8b890', 0.4); } }
      else { for (let i = 0; i < 4; i++) spike(X, 0, sh + 1 + i * 3.4, -Math.PI / 2, 2.2, 2, BONE); }
      for (let i = 0; i < 6; i++) { const x = Math.sin(i * 2.7 + q.seed) * 6, y = sh + 2 + ((i * 3.7 + q.seed) % 11); HD.curve(X, [[x, y], [x + Math.sin(i) * 1.4, y + 2], [x + Math.cos(i), y + 3.4]], rgba(q.vein, 0.55), 0.45); }
    });
    if (q.belt) { HD.curve(X, [[-5, -14], [0, -13.2], [5, -14]], OUT, 2.4); HD.curve(X, [[-5, -14], [0, -13.2], [5, -14]], '#5a3a24', 1.5); }
    for (const [x, y, r] of (back ? q.pustB : q.pustF)) pust(X, x, y, r, q.glow);
    if (!back) {
      // head hangs low in front of the chest; the long snout points at the viewer, so we look into the jaws
      const hy = sh + 2.4 + (walk ? Math.sin(p * 2) * 0.3 : 0), jaw = att ? [0.3, 0.7, 1.2, 0.5][fi] : 0.25 + Math.max(0, Math.sin(p)) * 0.15;
      HD.blob(X, [[-4.6, hy - 1], [-5, hy - 4.6], [-2.2, hy - 7], [2.2, hy - 7], [5, hy - 4.6], [4.6, hy - 1]], col, { lw: 1.1, li: 0.36 }); // brow and skull
      HD.curve(X, [[-4, hy - 4.6], [0, hy - 3.4], [4, hy - 4.6]], rgba(shade(col, -0.5), 0.9), 0.8);
      eyesRow(X, q, q.eyesF.map(([x, y]) => [x, hy + y]), 0.66);
      HD.blob(X, [[-4.2, hy - 1.6], [4.2, hy - 1.6], [3.4, hy + 1.8 + jaw * 2.6], [0, hy + 2.6 + jaw * 3], [-3.4, hy + 1.8 + jaw * 2.6]], '#3a0e10', { lw: 0.9, li: 0 }); // open maw
      teeth(X, -3.8, 3.8, hy - 1.6, 1.4, 7, BONE); teeth(X, -3, 3, hy + 1.6 + jaw * 2.6, -1.2, 6, BONE);
      HD.blob(X, [[-3.6, hy + 1.8 + jaw * 2.6], [3.6, hy + 1.8 + jaw * 2.6], [2.6, hy + 3.4 + jaw * 3], [-2.6, hy + 3.4 + jaw * 3]], shade(col, -0.2), { lw: 0.9, li: 0.2 }); // lower jaw
      arm(-1, false); arm(1, false);
    }
    X.restore(); X.restore();
  }
  const MUT = { S: 1, skin: '#b47a8c', eye: '#ff6a3a', glow: '#b8ff50', vein: '#5a2a6a', seed: 2,
    eyesS: [[1.2, -1.4], [2.8, -0.8], [0, -2.4]], eyesF: [[-2, -3.2], [2, -3.2], [0, -4.8]],
    pustS: [[-3, -7, 1.4], [4, -13, 1.1], [-1, -3, 0.9]], pustF: [[-5, -17, 1.1], [5, -20, 0.9]], pustB: [[-4.6, -21, 1.2], [4, -16, 1], [5.4, -24, 0.8]] };
  const BOSS = { S: 2.15, skin: '#7c8a62', eye: '#ff3a2a', glow: '#b8ff50', vein: '#3a4a2a', seed: 5, fist: 1, wound: 1, belt: 1, shoulderSpikes: 1,
    eyesS: [[1.6, -1.4], [3.4, -1.2]], eyesF: [[-2.2, -3.4], [2.2, -3.4]],
    pustS: [[-4, -6, 1.1], [1, -2, 0.8], [5, -9, 0.9]], pustF: [[4.6, -17, 1.1], [2, -15, 0.8], [-5, -19, 1], [5.6, -22, 0.7]], pustB: [[-4, -20, 1.1], [4.4, -16, 1], [-5, -15, 0.8]] };
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  HD.drawers.mutant = (k) => HD.bake(k, { W: 70, H: 64, ax: 35, ay: 56 }, ANIM, (X, a, f, d) => d === 'side' ? side(X, MUT, a, f) : fb(X, MUT, a, f, d === 'up'));
  HD.drawers.boss = (k) => HD.bake(k, { W: 130, H: 124, ax: 65, ay: 114 }, ANIM, (X, a, f, d) => d === 'side' ? side(X, BOSS, a, f) : fb(X, BOSS, a, f, d === 'up'));
  HD.EYES.mutant = { col: '#ff6a3a', down: [[-2, -27.4], [2, -27.4]], side: [[13.6, -27.4]], r: 3 };
  HD.EYES.boss = { col: '#ff3a2a', down: [[-4.7, -60], [4.7, -60]], side: [[29, -58]], r: 5 };
})();
