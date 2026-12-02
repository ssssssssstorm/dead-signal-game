'use strict';
// ===== HD leshy (v1.18 art pass): walking forest spirit, four directions =====
(() => {
  const T2 = Math.PI * 2;
  const LC = { bark: '#7a5432', barkL: '#a07648', barkD: '#4a3220', moss: '#5c8a34', mossL: '#86b450', leaf: '#4f8a2e', leafL: '#7cbc48', eye: '#c8ff5a', hollow: '#241608', cap: '#c4442e' };
  const leafy = (X, x, y, r, far) => { const c = far ? shade(LC.leaf, -0.25) : LC.leaf; if (r < 2) { HD.oval(X, x, y, r, r * 0.8, c, { lw: 0.7, li: 0.35 }); return; } for (const [dx, dy, k] of [[-0.55, 0.25, 0.7], [0.55, 0.3, 0.68], [0, -0.3, 0.8]]) HD.oval(X, x + dx * r, y + dy * r, r * k, r * k * 0.85, c, { lw: 0.8, li: 0.35 }); D.ell(X, x - r * 0.25, y - r * 0.5, r * 0.35, r * 0.22, rgba(LC.leafL, 0.8), null); D.ell(X, x + r * 0.5, y + r * 0.1, r * 0.22, r * 0.15, rgba(LC.leafL, 0.6), null); };
  const grain = (X, x0, y0, x1, y1, n, seed) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t; HD.curve(X, [[x, y0], [x + Math.sin(i * 2.3 + seed) * 0.8, (y0 + y1) / 2], [x + Math.sin(i * 1.7 + seed) * 0.6, y1]], rgba(LC.barkD, 0.7), 0.5); } };
  function branchArm(X, sh, el, hd, far, up) {
    const col = far ? shade(LC.bark, -0.22) : LC.bark;
    HD.limb(X, [sh, el, hd], [4.2, 3.2, 2.2], col, { lw: 1 });
    const dx = hd[0] - el[0], dy = hd[1] - el[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    for (const a of [-0.6, 0, 0.6]) { const c = Math.cos(a), s = Math.sin(a), e = [hd[0] + (ux * c - uy * s) * 4.4, hd[1] + (ux * s + uy * c) * 4.4]; HD.limb(X, [hd, e], [1.4, 0.5], col, { lw: 0.7 }); }
    D.ell(X, el[0], el[1], 1.6, 1.1, rgba(LC.moss, 0.9), null);
    leafy(X, el[0] + (up ? 0 : 1), el[1] - 2, 2.2, far);
  }
  function crown(X, cx, cy, sway, back) {
    for (const s of [-1, 1]) {
      const b0 = [cx + s * 3, cy], b1 = [cx + s * 8 + sway, cy - 9], b2 = [cx + s * 10 + sway * 1.4, cy - 17];
      HD.limb(X, [b0, b1, b2], [2.6, 1.8, 0.8], LC.bark, { lw: 0.9 });
      HD.limb(X, [b1, [cx + s * 15 + sway, cy - 12]], [1.4, 0.6], LC.bark, { lw: 0.7 });
      leafy(X, cx + s * 15 + sway, cy - 13, 3, back); leafy(X, b2[0], b2[1] - 1, 3.4, back); leafy(X, cx + s * 6 + sway, cy - 6, 2.6, back);
    }
  }
  function leshyFB(X, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.2 : Math.sin(p) * 0.4, sway = walk ? Math.sin(p) * 1.6 : Math.sin(p) * 0.5;
    // root legs
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 3 : 0;
      const hip = [s * 5, -24 + bob], knee = [s * 8, -12 - l * 0.6], foot = [s * 7, -2 - l];
      HD.limb(X, [hip, knee, foot], [5.6, 4.2, 3.4], shade(LC.bark, -0.1), { lw: 1.05 });
      for (const k of [-1, 0, 1]) HD.limb(X, [[foot[0] + k, foot[1]], [foot[0] + k * 4.4, foot[1] + 1.6], [foot[0] + k * 6, foot[1] + 1.4]], [2, 1.2, 0.5], LC.barkD, { lw: 0.7 });
      D.ell(X, knee[0], knee[1] - 1, 1.8, 1.2, rgba(LC.moss, 0.85), null); }
    X.save(); X.translate(sway * 0.5, bob);
    const raise = att ? [0.2, 1, -0.5, 0][fi] : 0;
    const armPose = (s) => { const atk = att && s === sgn * -1 || att && back && s === 1;
      const sh = [s * 10, -46], el = atk ? (raise > 0.5 ? [s * 14, -58] : raise < 0 ? [s * 12, -34] : [s * 15, -40]) : [s * 15 + sway * 0.3, -36], hd = atk ? (raise > 0.5 ? [s * 10, -68] : raise < 0 ? [s * 6, -20] : [s * 16, -30]) : [s * 15 + sway * 0.6, -25];
      return [sh, el, hd, raise > 0.5 && atk]; };
    if (back) for (const s of [-1, 1]) { const [a, b, c, u] = armPose(s); branchArm(X, a, b, c, true, u); }
    // trunk body
    const tor = [[-9, -50], [-3, -54], [3, -54], [9, -50], [10.4, -38], [8.6, -26], [5, -21], [-5, -21], [-8.6, -26], [-10.4, -38]];
    HD.blob(X, tor, LC.bark, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, tor, () => { grain(X, -9, -54, 9, -21, 7, back ? 3 : 1);
      D.ell(X, back ? 3.6 : -4.4, -31, 2.2, 3, LC.hollow, null); D.ell(X, back ? 3.6 : -4.4, -31.6, 1.6, 2, rgba(LC.barkD, 0.9), null);
      HD.blob(X, [[-10, -48], [-4, -52], [-6, -44], [-10, -42]], LC.moss, { lw: 0, li: 0.3 }); HD.blob(X, [[5, -30], [10, -33], [10, -26], [6, -24]], LC.moss, { lw: 0, li: 0.3 }); });
    if (!back) {
      // face hollow with glowing eyes and a moss beard
      HD.oval(X, 0, -45, 6.4, 5, shade(LC.bark, -0.12), { lw: 0.9, li: 0.15 });
      for (const s of [-1, 1]) { D.ell(X, s * 2.6, -46, 1.9, 1.6, LC.hollow, null); HD.glowEye(X, s * 2.6, -46, 1.1, 0.95, LC.eye, { lw: 0 }); HD.curve(X, [[s * 0.8, -48.4], [s * 2.8, -48.6], [s * 4.6, -47.6]], LC.barkD, 0.9); }
      const open = att ? [0.4, 0.9, 1.6, 0.6][fi] : 0.3;
      HD.blob(X, [[-2.2, -42.4], [2.2, -42.4], [1.6, -41.4 + open], [-1.6, -41.4 + open]], LC.hollow, { lw: 0.6, li: 0 });
      HD.blob(X, [[-5.4, -41.6], [5.4, -41.6], [4.6, -37], [3, -32], [1.4, -35], [0, -30.6], [-1.6, -35], [-3, -32.4], [-4.8, -37]], LC.moss, { lw: 0.85, li: 0.3 });
      for (let i = 0; i < 4; i++) HD.curve(X, [[-3 + i * 2, -40.6], [-3.2 + i * 2, -36]], rgba(LC.mossL, 0.7), 0.5);
    } else {
      HD.blob(X, [[-6, -50], [6, -50], [5, -40], [0, -36], [-5, -40]], LC.moss, { lw: 0.85, li: 0.3 });
      for (let i = 0; i < 3; i++) HD.curve(X, [[-3 + i * 3, -48], [-3.4 + i * 3, -40]], rgba(LC.mossL, 0.7), 0.5);
    }
    // mushrooms on the shoulder
    for (const [x, y, r] of [[-7.6, -51, 1.8], [-5.4, -52.4, 1.2]]) { HD.rbox(X, x - 0.4, y, 0.8, 1.6, 0.3, '#efe4cc', { lw: 0.5 }); HD.blob(X, [[x - r, y + 0.2], [x, y - r * 0.9], [x + r, y + 0.2]], LC.cap, { lw: 0.6, li: 0.4 }); D.ell(X, x - r * 0.3, y - r * 0.3, 0.3, 0.3, '#fff3e0', null); }
    crown(X, 0, -53, sway * 0.4, back);
    if (!back) for (const s of [-1, 1]) { const [a, b, c, u] = armPose(s); branchArm(X, a, b, c, false, u); }
    X.restore();
  }
  function leshySide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.2 : Math.sin(p) * 0.4, sway = walk ? Math.sin(p) * 1.2 : Math.sin(p) * 0.4;
    const leg = (ph, dk) => { const s = walk ? 0.45 * Math.sin(ph) : 0, L = walk ? Math.max(0, Math.cos(ph)) * 3 : 0;
      const hip = [-1, -24 + bob], knee = [Math.sin(s) * 9 + 2, -12 - L * 0.6], foot = [Math.sin(s) * 11, -2 - L];
      HD.limb(X, [hip, knee, foot], [5.6, 4.2, 3.4], shade(LC.bark, dk - 0.1), { lw: 1.05 });
      for (const k of [-1, 0, 1]) HD.limb(X, [[foot[0], foot[1]], [foot[0] + 3 + k * 2.4, foot[1] + 1.6], [foot[0] + 5 + k * 3, foot[1] + 1.4]], [2, 1.2, 0.5], shade(LC.barkD, dk), { lw: 0.7 });
      D.ell(X, knee[0], knee[1] - 1, 1.8, 1.2, rgba(LC.moss, 0.85), null); };
    leg(p + Math.PI, -0.25);
    X.save(); X.translate(0, bob);
    const sw = walk ? Math.sin(p) : 0;
    branchArm(X, [-2, -46], [-4 - sw * 3, -36], [-3 - sw * 5, -25], true, false);
    const tor = [[-7, -50], [-2, -54], [4, -53], [7.4, -46], [8, -34], [6, -24], [2, -20.6], [-5, -21], [-8, -28], [-8.4, -40]];
    HD.blob(X, tor, LC.bark, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, tor, () => { grain(X, -8, -54, 8, -21, 6, 2); D.ell(X, -2, -30, 2, 2.8, LC.hollow, null);
      HD.blob(X, [[-8.4, -48], [-3, -54], [-4, -42], [-8.6, -38]], LC.moss, { lw: 0, li: 0.3 }); });
    // face on the front edge
    HD.oval(X, 5, -45, 4, 4.8, shade(LC.bark, -0.12), { lw: 0.9, li: 0.15 });
    D.ell(X, 6.2, -46.2, 1.8, 1.6, LC.hollow, null); HD.glowEye(X, 6.4, -46.2, 1.1, 0.95, LC.eye, { lw: 0 }); HD.curve(X, [[4.2, -48.6], [6.4, -48.8], [8.2, -47.6]], LC.barkD, 0.9);
    HD.blob(X, [[7.4, -45], [10.6, -44], [8, -42.6]], LC.bark, { lw: 0.7 }); // knot nose
    const open = att ? [0.4, 0.9, 1.6, 0.6][fi] : 0.3;
    HD.blob(X, [[5.4, -42], [8.4, -42.2], [8, -41 + open], [5.8, -41 + open]], LC.hollow, { lw: 0.6, li: 0 });
    HD.blob(X, [[2.6, -41.6], [8.4, -40.6], [7.6, -36], [6.4, -31.6], [5, -35], [3.4, -32], [2.2, -37]], LC.moss, { lw: 0.85, li: 0.3 });
    for (const [x, y, r] of [[-5, -51.6, 1.8], [-2.8, -53, 1.2]]) { HD.rbox(X, x - 0.4, y, 0.8, 1.6, 0.3, '#efe4cc', { lw: 0.5 }); HD.blob(X, [[x - r, y + 0.2], [x, y - r * 0.9], [x + r, y + 0.2]], LC.cap, { lw: 0.6, li: 0.4 }); }
    // crown seen from the side: branches fan up and back
    const cx = 0, cy = -53;
    for (const [bx, by, lx, ly] of [[-8, -64, -14, -62], [2, -68, 8, -64], [-2, -60, -6, -70]]) { HD.limb(X, [[cx, cy], [(cx + bx) / 2 + sway * 0.3, (cy + by) / 2], [bx + sway * 0.5, by]], [2.6, 1.8, 0.8], LC.bark, { lw: 0.9 }); leafy(X, bx + sway * 0.5, by - 1, 3.4); leafy(X, lx + sway * 0.5, ly, 2.8, true); }
    // near arm: overhead slam on attack
    const sh = [2, -46];
    const el = att ? [[6, -40], [4, -60], [12, -38], [9, -34]][fi] : [4 + sw * 3, -36], hd = att ? [[10, -32], [-2, -68], [20, -26], [14, -24]][fi] : [5 + sw * 5, -25];
    branchArm(X, sh, el, hd, false, att && fi === 1);
    if (att && fi === 2) for (let i = 0; i < 5; i++) leafy(X, 18 + Math.cos(i * 1.3) * 6, -22 + Math.sin(i * 1.3) * 4, 1.2);
    X.restore();
    leg(p, 0);
  }
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  HD.drawers.leshy = (k) => HD.bake(k, { W: 110, H: 96, ax: 55, ay: 86 }, ANIM, (X, a, f, d) => d === 'side' ? leshySide(X, a, f) : leshyFB(X, a, f, d === 'up'));
  HD.EYES.leshy = { col: '#d8ff60', down: [[-2.6, -46], [2.6, -46]], side: [[6.4, -46.2]], r: 4.4, k: 1.1, halo: 1.6 };
  CHARS.leshy.top = 80;
})();
