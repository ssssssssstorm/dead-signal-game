'use strict';
// ===== HD monsters, part 2 (v1.18 art pass): scavenger robot, ghoul and gargoyle, four directions each =====
(() => {
  const T2 = Math.PI * 2;
  // ======================= ROBOT (ranged) =======================
  const RC = { metal: '#6f8f92', metalL: '#a6c0c0', dark: '#38474c', rust: '#9a5a2e', yel: '#e2b23e', lens: '#ff4a32', bulb: '#6cf080', cable: '#2a2e30' };
  function rivets(X, pts) { for (const [x, y] of pts) { D.ell(X, x, y, 0.42, 0.42, RC.metalL, OUT, 0.3); } }
  function rust(X, x, y, r) { D.ell(X, x, y, r, r * 0.7, rgba(RC.rust, 0.55), null); D.ell(X, x + r * 0.3, y + r * 0.2, r * 0.45, r * 0.3, rgba('#5a3018', 0.5), null); }
  function blaster(X, h, ang, flash) {
    X.save(); X.translate(h[0], h[1]); X.rotate(ang);
    HD.rbox(X, -1.6, -2.2, 8.4, 4.4, 1.2, RC.dark, { lw: 0.9, li: 0.3 }); HD.rbox(X, 6, -1.3, 4, 2.6, 0.6, RC.metalL, { lw: 0.7, li: 0.5 }); D.ell(X, 10.2, 0, 0.9, 1, '#1a1a1a', OUT, 0.4);
    D.ell(X, 2.4, -0.6, 0.9, 0.9, RC.bulb, null);
    if (flash) { HD.glow(X, 12.5, 0, 7, '#ffd070', 0.8); HD.pfill(X, [[10.6, -1.8], [16, -0.2], [10.6, 1.8], [12.4, 0]], '#fff4c0'); }
    X.restore();
  }
  function robotFB(X, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.9 : Math.sin(p) * 0.2;
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2.2 : 0; const hip = [s * 4, -13 + bob], foot = [s * 4.6, -1.6 - l];
      HD.limb(X, [hip, [s * 4.4, -7 - l * 0.5]], [3.4, 3], RC.dark, { lw: 1 }); HD.limb(X, [[s * 4.4, -7.4 - l * 0.5], foot], [2.6, 2.4], RC.metalL, { lw: 0.9 });
      HD.oval(X, s * 4.4, -7.4 - l * 0.5, 1.9, 1.7, RC.metal, { lw: 0.7 }); HD.rbox(X, foot[0] - 3.2, foot[1] - 1.2, 6.4, 2.8, 1.1, RC.dark, { lw: 0.85, li: 0.25 }); }
    X.save(); X.translate(0, bob);
    const arm = (s, front) => { const sh = [s * 8.4, -24], el = [s * 9.6, -18.6], hd = [s * 9.6, -13.6];
      const aim = att && s === -sgn; const elA = aim ? [s * 8.6, -22] : el, hdA = aim ? [s * 6, -21.4] : hd;
      HD.limb(X, [sh, elA], [3, 2.6], RC.dark, { lw: 0.9 }); HD.limb(X, [elA, hdA], [2.6, 2.4], RC.metal, { lw: 0.9 }); HD.oval(X, elA[0], elA[1], 1.5, 1.4, RC.metalL, { lw: 0.6 });
      if (aim && !back) { HD.rbox(X, hdA[0] - 2.6, hdA[1] - 2.6, 5.2, 5.6, 1.4, RC.dark, { lw: 0.9, li: 0.3 }); HD.oval(X, hdA[0], hdA[1] + 0.4, 2, 2, RC.metalL, { lw: 0.7, li: 0.5 }); D.ell(X, hdA[0], hdA[1] + 0.4, 1, 1, '#141414', null); if (fi === 2) { HD.glow(X, hdA[0], hdA[1], 8, '#ffd070', 0.85); D.ell(X, hdA[0], hdA[1] + 0.4, 1.6, 1.6, '#fff4c0', null); } } else if (aim) blaster(X, hdA, -Math.PI / 2, fi === 2); else { for (const k of [-1, 1]) HD.limb(X, [[hdA[0] + k * 0.8, hdA[1]], [hdA[0] + k * 1.6, hdA[1] + 2.4]], [1.3, 1], RC.metalL, { lw: 0.7 }); }
      HD.oval(X, sh[0], sh[1], 2.6, 2.4, RC.metal, { lw: 0.85, li: 0.4 }); };
    if (back && att) arm(sgn, true);
    const tor = [[-7.6, -27], [7.6, -27], [8.2, -16], [6, -12.6], [-6, -12.6], [-8.2, -16]];
    HD.blob(X, tor, RC.metal, { lw: 1.15, li: 0.34 });
    HD.clipTo(X, tor, () => { D.rr(X, -9, -15.6, 18, 2.4, 0, RC.yel, null); for (let i = -4; i < 5; i += 2) HD.pfill(X, [[i * 2, -15.6], [i * 2 + 1.6, -15.6], [i * 2 + 0.4, -13.2], [i * 2 - 1.2, -13.2]], '#2a2a2a'); rust(X, 5, -19, 1.6); rust(X, -6, -25, 1.1); });
    if (!back) { HD.rbox(X, -4.4, -24.6, 8.8, 7, 1.2, RC.dark, { lw: 0.8, li: 0.2 }); D.ell(X, -2, -21.2, 1.4, 1.4, RC.bulb, OUT, 0.4); D.ell(X, 1.8, -21.2, 1.4, 1.4, (fi % 2 ? '#ff6040' : '#a03020'), OUT, 0.4); HD.hi(X, [[-3.6, -24], [3.4, -24]], 0.5, 0.4);
      D.line(X, [[-3, -18.6], [3, -18.6]], RC.metalL, 0.5); rivets(X, [[-6.6, -26], [6.6, -26], [-7, -17.6], [7, -17.6]]); }
    else { HD.rbox(X, -5.6, -26, 11.2, 9.6, 1.6, RC.dark, { lw: 0.9, li: 0.2 }); for (let i = 0; i < 3; i++) D.line(X, [[-4, -23.6 + i * 2.4], [4, -23.6 + i * 2.4]], RC.metalL, 0.6); for (const s of [-1, 1]) { HD.rbox(X, s * 3.4 - 1, -31, 2, 5, 0.6, RC.metalL, { lw: 0.6 }); D.ell(X, s * 3.4, -31.4, 1.1, 0.6, '#1a1a1a', null); } }
    arm(-1, !back); arm(1, !back);
    if (!back && att) {} // aim arm already drawn
    // neck + head
    HD.rbox(X, -1.6, -29.4, 3.2, 3, 0.6, RC.dark, { lw: 0.8 });
    const head = [[-6.4, -31], [-6, -37.6], [-3.6, -40], [3.6, -40], [6, -37.6], [6.4, -31], [4, -29.2], [-4, -29.2]];
    HD.blob(X, head, RC.metal, { lw: 1.1, li: 0.38 });
    HD.clipTo(X, head, () => { rust(X, -4.6, -38, 1.2); HD.hi(X, [[-4.6, -38.6], [0, -39.6]], 0.8, 0.4); });
    D.line(X, [[2.6, -40], [3.6, -45]], OUT, 1.4); D.line(X, [[2.6, -40], [3.6, -45]], RC.metalL, 0.6); HD.glowEye(X, 3.6, -45.6, 1.2, 1.2, RC.bulb, { lw: 0.5 });
    if (!back) { HD.oval(X, 0, -34.6, 3.6, 3.4, RC.dark, { lw: 0.85, li: 0.15 }); HD.glowEye(X, 0, -34.6, 2.3, 2.3, RC.lens, { lw: 0.4 }); for (const s of [-1, 1]) D.rr(X, s * 5.2 - 0.6, -35.8, 1.2, 2.6, 0.4, RC.yel, OUT, 0.4); D.line(X, [[-2.6, -30.6], [2.6, -30.6]], RC.dark, 0.6); }
    else { for (let i = 0; i < 4; i++) D.line(X, [[-3.6, -37 + i * 1.6], [3.6, -37 + i * 1.6]], RC.dark, 0.6); }
    X.restore();
  }
  function robotSide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.9 : Math.sin(p) * 0.2;
    const leg = (ph, dk) => { const s = walk ? 0.45 * Math.sin(ph) : 0, L = walk ? Math.max(0, Math.cos(ph)) * 2.2 : 0; const hip = [0, -13 + bob], knee = [Math.sin(s) * 6 + L * 0.4, -7 - L * 0.5], foot = [Math.sin(s) * 7.6, -1.6 - L];
      HD.limb(X, [hip, knee], [3.4, 3], shade(RC.dark, dk), { lw: 1 }); HD.limb(X, [knee, foot], [2.6, 2.4], shade(RC.metalL, dk), { lw: 0.9 }); HD.oval(X, knee[0], knee[1], 1.8, 1.7, shade(RC.metal, dk), { lw: 0.7 }); HD.rbox(X, foot[0] - 2.4, foot[1] - 1.2, 6.4, 2.8, 1.1, shade(RC.dark, dk), { lw: 0.85 }); };
    leg(p + Math.PI, -0.25);
    X.save(); X.translate(0, bob);
    // far arm, battery pack
    HD.limb(X, [[-1, -24], [-2.6 - (walk ? Math.sin(p) * 2 : 0), -18.6], [-2 - (walk ? Math.sin(p) * 3 : 0), -13.6]], [2.8, 2.4, 2.2], shade(RC.metal, -0.25), { lw: 0.9 });
    HD.rbox(X, -9.4, -26.4, 5, 11, 1.4, RC.dark, { lw: 0.9, li: 0.2 }); for (let i = 0; i < 3; i++) D.line(X, [[-8.6, -24 + i * 3], [-5.2, -24 + i * 3]], RC.metalL, 0.5); HD.rbox(X, -8.6, -30.6, 2, 4.6, 0.6, RC.metalL, { lw: 0.6 });
    const tor = [[-5, -27], [4.6, -27], [6.2, -20], [5, -12.6], [-4.6, -12.6], [-5.6, -18]];
    HD.blob(X, tor, RC.metal, { lw: 1.15, li: 0.34 });
    HD.clipTo(X, tor, () => { D.rr(X, -6, -15.6, 13, 2.4, 0, RC.yel, null); for (let i = -3; i < 4; i += 2) HD.pfill(X, [[i * 2, -15.6], [i * 2 + 1.6, -15.6], [i * 2 + 0.4, -13.2], [i * 2 - 1.2, -13.2]], '#2a2a2a'); rust(X, 2, -22, 1.5); });
    HD.rbox(X, 2.6, -24.6, 3.2, 5.4, 0.8, RC.dark, { lw: 0.7 }); D.ell(X, 4.2, -22, 0.9, 0.9, RC.bulb, null);
    HD.rbox(X, -1.4, -29.6, 3, 3, 0.6, RC.dark, { lw: 0.8 });
    const head = [[-5, -31], [-4.6, -38], [-1, -40], [4, -39.4], [6, -36], [6, -31], [3, -29.2], [-3.6, -29.2]];
    HD.blob(X, head, RC.metal, { lw: 1.1, li: 0.38 });
    HD.clipTo(X, head, () => { for (let i = 0; i < 3; i++) D.line(X, [[-4.6, -36 + i * 1.6], [-1.6, -36 + i * 1.6]], RC.dark, 0.5); HD.hi(X, [[-3, -38.6], [2, -39.2]], 0.8, 0.4); });
    HD.rbox(X, 4.6, -37, 3, 4.6, 1, RC.dark, { lw: 0.8 }); HD.glowEye(X, 7.4, -34.6, 1.5, 1.8, RC.lens, { lw: 0.4 });
    D.line(X, [[-1, -40], [-2, -45]], OUT, 1.4); D.line(X, [[-1, -40], [-2, -45]], RC.metalL, 0.6); HD.glowEye(X, -2, -45.6, 1.2, 1.2, RC.bulb, { lw: 0.5 });
    // near arm: blaster when attacking
    const sh = [0.6, -24];
    if (att) { const el = [3.6, -22], hd = [6, -21.6]; HD.limb(X, [sh, el, hd], [3, 2.6, 2.4], RC.metal, { lw: 0.9 }); blaster(X, hd, [0.05, 0, -0.04, 0][fi], fi === 2); }
    else { const sw = walk ? Math.sin(p) : 0, el = [1.6 + sw * 2, -18.6], hd = [2.4 + sw * 3, -13.6]; HD.limb(X, [sh, el], [3, 2.6], RC.dark, { lw: 0.9 }); HD.limb(X, [el, hd], [2.6, 2.4], RC.metal, { lw: 0.9 }); for (const k of [-1, 1]) HD.limb(X, [[hd[0] + k * 0.6, hd[1]], [hd[0] + 1 + k * 0.8, hd[1] + 2.4]], [1.3, 1], RC.metalL, { lw: 0.7 }); }
    HD.oval(X, sh[0], sh[1], 2.6, 2.4, RC.metal, { lw: 0.85, li: 0.4 });
    X.restore();
    leg(p, 0);
  }
  // ======================= GHOUL =======================
  const GC = { skin: '#9eab8e', skinD: '#66735e', rag: '#5e3a36', ragD: '#3e2624', hair: '#1e1a18', eye: '#ff3a2a', claw: '#efe6d0', mouth: '#3a0e10' };
  function claws(X, h, dir) { for (const k of [-1, 0, 1]) { const e = [h[0] + k * 1.3 + dir[0] * 3.2, h[1] + dir[1] * 3.2 + Math.abs(k) * 0.3]; HD.pfill(X, [[h[0] + k * 1 - 0.4, h[1]], [h[0] + k * 1 + 0.4, h[1]], e], GC.claw); D.line(X, [[h[0] + k, h[1]], e], rgba(OUT, 0.6), 0.25); } }
  function ghoulFB(X, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.2 : Math.sin(p) * 0.4, sway = walk ? Math.sin(p) * 1.2 : 0;
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2.4 : 0; const hip = [s * 3, -13 + bob], knee = [s * 4.6, -7 - l * 0.6], foot = [s * 3.8, -1.4 - l];
      HD.limb(X, [hip, knee, foot], [3.4, 2.4, 2], GC.skin, { lw: 1 }); HD.blob(X, [[foot[0] - 2, foot[1] - 0.6], [foot[0] + 2, foot[1] - 0.6], [foot[0] + 2.4, foot[1] + 1.1], [foot[0] - 2.4, foot[1] + 1.1]], GC.skinD, { lw: 0.75 }); }
    X.save(); X.translate(sway * 0.4, bob);
    const reach = att ? [0, -4, 6, 2][fi] : 0;
    const arm = (s) => { const sh = [s * 6.4, -24], up = att && s === -sgn && fi === 1, el = up ? [s * 9, -30] : [s * 10.4 + sway * 0.3, -17 + (att && s === -sgn ? -reach * 0.3 : 0)], hd = up ? [s * 7, -34] : att && s === -sgn ? [s * (6 - reach * 0.4), -10 - reach * 0.6] : [s * 11.4 + sway * 0.6, -7.4];
      HD.limb(X, [sh, el, hd], [3.4, 2.4, 2.2], GC.skin, { lw: 1 }); D.ell(X, el[0], el[1], 1.2, 1, rgba(GC.skinD, 0.6), null); claws(X, hd, up ? [0, -1.3] : [s * 0.2, 1.3]); };
    // hunched torso with rags
    const tor = [[-6.6, -26.4], [0, -28.6], [6.6, -26.4], [6, -18], [4.4, -12.6], [-4.4, -12.6], [-6, -18]];
    HD.blob(X, tor, GC.skin, { lw: 1.1, li: 0.3 });
    HD.clipTo(X, tor, () => { if (!back) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) HD.curve(X, [[s * 1, -24 + i * 2.4], [s * 4, -23.4 + i * 2.4], [s * 5.6, -22 + i * 2.4]], rgba(GC.skinD, 0.85), 0.6); else for (let i = 0; i < 5; i++) D.ell(X, 0, -26 + i * 2.4, 0.9, 0.7, rgba(GC.skinD, 0.9), null); });
    HD.blob(X, [[-6.4, -18.6], [6.4, -18.6], [6, -9.6], [4, -11.4], [2.4, -8.8], [0.4, -11], [-1.8, -8.6], [-3.8, -11], [-6, -9.4]], GC.rag, { lw: 0.9, li: 0.2 });
    HD.blob(X, [[-7.6, -27.6], [-2, -29.6], [-6, -22], [-8, -23]], GC.ragD, { lw: 0.8 });
    arm(-1); arm(1);
    // head, low and forward
    const hy = -30.6;
    HD.oval(X, 0, hy, 5.6, 5.4, GC.skin, { lw: 1.1, li: 0.32 });
    HD.blob(X, [[-5.8, hy - 1], [-5, hy - 5], [0, hy - 6.4], [5, hy - 5], [5.8, hy - 1], [4.6, hy - 2.6], [3, hy - 4.4], [1, hy - 3.2], [-1.4, hy - 4.6], [-3.4, hy - 3], [-5, hy + 2]], GC.hair, { lw: 0.8, li: 0.15 });
    
    if (!back) {
      for (const s of [-1, 1]) { D.ell(X, s * 2.2, hy + 0.2, 1.6, 1.3, '#2a1010', null); HD.glowEye(X, s * 2.2, hy + 0.3, 0.8, 0.7, GC.eye, { lw: 0 }); HD.curve(X, [[s * 0.8, hy - 1.4], [s * 2.4, hy - 1], [s * 3.8, hy - 1.8]], OUT, 0.6); }
      const open = att ? [0.4, 0.8, 1.4, 0.6][fi] : 0.3 + Math.max(0, Math.sin(p)) * 0.3;
      HD.blob(X, [[-2.6, hy + 2.6], [2.6, hy + 2.6], [1.8, hy + 3.4 + open], [-1.8, hy + 3.4 + open]], GC.mouth, { lw: 0.7, li: 0 });
      for (let i = 0; i < 5; i++) HD.pfill(X, [[-2.2 + i * 1.1, hy + 2.6], [-1.4 + i * 1.1, hy + 2.6], [-1.8 + i * 1.1, hy + 3.6]], GC.claw);
      D.ell(X, 0, hy + 1.6, 0.4, 0.3, rgba(GC.skinD, 0.9), null);
    }
    X.restore();
  }
  function ghoulSide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.2 : Math.sin(p) * 0.4;
    const leg = (ph, dk) => { const s = walk ? 0.5 * Math.sin(ph) : 0, L = walk ? Math.max(0, Math.cos(ph)) * 2.4 : 0; const hip = [-1.6, -13 + bob], knee = [hip[0] + Math.sin(s) * 6 + 1.6 + L * 0.6, -7 - L * 0.6], foot = [knee[0] - 2 + Math.sin(s) * 1.4, -1.4 - L];
      HD.limb(X, [hip, knee, foot], [3.4, 2.4, 2], shade(GC.skin, dk), { lw: 1 }); HD.blob(X, [[foot[0] - 1, foot[1] - 0.6], [foot[0] + 3, foot[1] - 0.4], [foot[0] + 3.2, foot[1] + 1.1], [foot[0] - 1, foot[1] + 1.1]], shade(GC.skinD, dk), { lw: 0.75 }); };
    leg(p + Math.PI, -0.25);
    X.save(); X.translate(0, bob);
    const sw = walk ? Math.sin(p) : 0;
    HD.limb(X, [[1, -24], [3 - sw * 2, -17.4], [4 - sw * 3, -10.6]], [2.8, 2, 1.7], shade(GC.skin, -0.25), { lw: 1 }); claws(X, [4 - sw * 3, -10.6], [0.4, 1]);
    // hunched back: torso tilts forward
    const tor = [[-5, -22], [-3.6, -28], [1, -29.6], [5, -26.6], [4.4, -18], [2, -12.6], [-3.6, -12.6], [-5.4, -16]];
    HD.blob(X, tor, GC.skin, { lw: 1.1, li: 0.3 });
    HD.clipTo(X, tor, () => { for (let i = 0; i < 5; i++) D.ell(X, -3.6 + i * 0.4, -26.4 + i * 2.6, 0.9, 0.7, rgba(GC.skinD, 0.9), null); for (let i = 0; i < 3; i++) HD.curve(X, [[0, -24 + i * 2.4], [3, -23.4 + i * 2.4], [4.4, -22 + i * 2.4]], rgba(GC.skinD, 0.8), 0.55); });
    HD.blob(X, [[-5, -18.6], [4.6, -18.6], [4.4, -9.6], [2.4, -11.4], [0.4, -8.8], [-1.8, -11], [-4.4, -9.4]], GC.rag, { lw: 0.9, li: 0.2 });
    HD.blob(X, [[-5.6, -24], [-3.6, -29], [0, -29.8], [-3, -24.6], [-4.6, -20]], GC.ragD, { lw: 0.8 });
    // head jutting forward
    const hx = 5.4, hy = -29;
    HD.oval(X, hx, hy, 5.2, 5.2, GC.skin, { lw: 1.1, li: 0.32 });
    HD.blob(X, [[hx - 5.6, hy + 2], [hx - 5, hy - 3.6], [hx - 1, hy - 5.8], [hx + 3, hy - 5.2], [hx + 1, hy - 3.6], [hx - 1, hy - 2], [hx - 2.6, hy + 0.6], [hx - 3.6, hy + 4.6]], GC.hair, { lw: 0.8, li: 0.15 });
    
    D.ell(X, hx + 2.6, hy - 0.4, 1.4, 1.2, '#2a1010', null); HD.glowEye(X, hx + 2.8, hy - 0.3, 0.8, 0.7, GC.eye, { lw: 0 }); HD.curve(X, [[hx + 1.2, hy - 1.8], [hx + 3, hy - 1.6], [hx + 4.4, hy - 2.2]], OUT, 0.6);
    const open = att ? [0.4, 0.8, 1.6, 0.6][fi] : 0.3 + Math.max(0, Math.sin(p)) * 0.3;
    HD.blob(X, [[hx + 2, hy + 2.6], [hx + 5.4, hy + 2.2], [hx + 5, hy + 3.2 + open], [hx + 2.4, hy + 3.4 + open]], GC.mouth, { lw: 0.7, li: 0 });
    for (let i = 0; i < 3; i++) HD.pfill(X, [[hx + 2.4 + i * 1, hy + 2.5], [hx + 3.2 + i * 1, hy + 2.4], [hx + 2.8 + i * 1, hy + 3.4]], GC.claw);
    // near arm (swipe)
    const reach = att ? [0, -1, 1, 0.4][fi] : 0;
    const sh = [1.6, -24], el = att ? [[5, -22], [3, -31], [9, -20], [6, -18]][fi] : [4 + sw * 2, -17.4], hd = att ? [[8, -18], [5, -36], [14, -16], [9, -13]][fi] : [5.4 + sw * 3, -10.6];
    HD.limb(X, [sh, el, hd], [3, 2.2, 1.8], GC.skin, { lw: 1 }); claws(X, hd, reach < 0 ? [0, -1] : [0.6, 0.9]);
    X.restore();
    leg(p, 0);
  }
  // ======================= GARGOYLE (flying) =======================
  const KC = { stone: '#8c8580', stoneL: '#b0a8a0', stoneD: '#5a5450', mem: '#5a4a5c', memL: '#7a6878', vein: '#3a2e3c', eye: '#ffb83a', moss: '#5a7a3a', horn: '#d8ccb4' };
  function gWing(X, s, flap, spread, y0, far) {
    const a = flap; const base = [s * 4, y0];
    const tip = [s * (20 + spread * 6), y0 - 18 - a * 10], mid = [s * (28 + spread * 8), y0 - 4 - a * 6], low = [s * (22 + spread * 4), y0 + 8 - a * 2];
    const col = far ? shade(KC.mem, -0.2) : KC.mem;
    D.sblob(X, [base, [s * 12, y0 - 14 - a * 8], tip, [s * 24, y0 - 8 - a * 7], mid, [s * 22, y0 + 2 - a * 4], low, [s * 12, y0 + 6]], col, OUT, 1.05);
    HD.clipTo(X, [base, [s * 12, y0 - 14 - a * 8], tip, [s * 24, y0 - 8 - a * 7], mid, [s * 22, y0 + 2 - a * 4], low, [s * 12, y0 + 6]], () => HD.fill(X, [base, tip, [s * 10, y0 - 4]], rgba(KC.memL, 0.5)));
    HD.curve(X, [base, [s * 12, y0 - 13 - a * 8], tip], OUT, 2.4); HD.curve(X, [base, [s * 12, y0 - 13 - a * 8], tip], far ? KC.stoneD : KC.stone, 1.4);
    for (const q of [mid, low]) HD.curve(X, [[s * 11, y0 - 11 - a * 7], q], rgba(KC.vein, 0.9), 0.8);
    HD.pfill(X, [[tip[0], tip[1]], [tip[0] + s * 1.6, tip[1] - 2.4], [tip[0] - s * 0.6, tip[1] - 0.4]], KC.horn);
  }
  function gargFB(X, anim, f, back) {
    const p = f * T2, fi = Math.floor(f * 4) % 4, att = anim === 'attack', swoop = anim === 'swoop', walk = anim === 'walk' || swoop;
    const flap = Math.sin(p * (swoop ? 4 : walk ? 2 : 1)) * (swoop ? 1 : walk ? 0.8 : 0.35), hover = -4 + Math.sin(p * 2) * 1.2 - (walk ? 2 : 0);
    if (back) { /* wings in front when seen from behind */ } else for (const s of [-1, 1]) gWing(X, s, flap, swoop ? 0.6 : 0, -26 + hover, true);
    X.save(); X.translate(0, hover);
    // tail
    HD.limb(X, [[0, -14], [s0(back) * 6, -8], [s0(back) * 10, -4], [s0(back) * 13, -6]], [3, 2.4, 1.6, 1], KC.stoneD, { lw: 0.9 });
    HD.blob(X, [[s0(back) * 12, -6], [s0(back) * 16, -9], [s0(back) * 15, -4]], KC.stoneD, { lw: 0.7 });
    // crouched legs
    for (const s of [-1, 1]) { HD.oval(X, s * 5.6, -12.6, 4, 4.6, KC.stone, { lw: 1, li: 0.3 }); HD.limb(X, [[s * 6, -10], [s * 5.4, -4]], [3, 2.4], KC.stone, { lw: 0.9 }); for (const k of [-1, 0, 1]) { const e = [s * 5.4 + k * 1.3, -2.2]; HD.limb(X, [[s * 5.4 + k * 0.6, -4.2], e], [1.4, 1.1], KC.stoneD, { lw: 0.6 }); HD.pfill(X, [[e[0] - 0.5, e[1]], [e[0] + 0.5, e[1]], [e[0], e[1] + 1.2]], KC.horn); } }
    const tor = [[-7, -27], [0, -29], [7, -27], [7.6, -19], [5, -12.6], [-5, -12.6], [-7.6, -19]];
    HD.blob(X, tor, KC.stone, { lw: 1.15, li: 0.32 });
    HD.clipTo(X, tor, () => { if (!back) { HD.curve(X, [[-5, -24], [0, -22.6], [5, -24]], rgba(KC.stoneD, 0.8), 0.7); HD.curve(X, [[0, -22.6], [0, -14]], rgba(KC.stoneD, 0.7), 0.6); for (const s of [-1, 1]) HD.curve(X, [[s * 1.4, -19.4], [s * 4.6, -18.6]], rgba(KC.stoneD, 0.6), 0.5); } else for (let i = 0; i < 5; i++) HD.blob(X, [[-1.2, -27 + i * 3], [0, -29 + i * 3], [1.2, -27 + i * 3]], KC.stoneD, { lw: 0.5 }); D.ell(X, 4, -16, 2, 1.2, rgba(KC.moss, 0.7), null); D.ell(X, -4.6, -25, 1.4, 0.9, rgba(KC.moss, 0.6), null); });
    // arms with claws
    const reach = att ? [0, -1, 1, 0.3][fi] : 0;
    for (const s of [-1, 1]) { const a = att && s === -(back ? -1 : 1); const el = a ? (reach < 0 ? [s * 9, -32] : [s * 8, -20]) : [s * 9, -19], hd = a ? (reach < 0 ? [s * 7, -36] : [s * 4, -11]) : [s * 7.6, -13.4];
      HD.limb(X, [[s * 6.6, -26], el, hd], [3.2, 2.6, 2.2], KC.stone, { lw: 1 }); for (const k of [-1, 0, 1]) HD.pfill(X, [[hd[0] + k - 0.4, hd[1]], [hd[0] + k + 0.4, hd[1]], [hd[0] + k * 1.4, hd[1] + (reach < 0 && a ? -2.6 : 2.6)]], KC.horn); }
    if (back) for (const s of [-1, 1]) gWing(X, s, flap, swoop ? 0.6 : 0, -26, false);
    // head with horns
    const hy = -33;
    for (const s of [-1, 1]) { HD.limb(X, [[s * 3.4, hy - 3.4], [s * 6, hy - 8], [s * 5.4, hy - 12]], [2.4, 1.8, 0.8], KC.horn, { lw: 0.85 }); }
    HD.blob(X, [[-5.6, hy - 2], [-4.4, hy - 5.2], [0, hy - 6], [4.4, hy - 5.2], [5.6, hy - 2], [4.6, hy + 2.6], [2, hy + 4.4], [-2, hy + 4.4], [-4.6, hy + 2.6]], KC.stone, { lw: 1.1, li: 0.36 });
    for (const s of [-1, 1]) HD.blob(X, [[s * 5, hy - 2], [s * 8.6, hy - 3.6], [s * 5.6, hy + 0.6]], KC.stone, { lw: 0.8 });
    if (!back) {
      for (const s of [-1, 1]) { D.ell(X, s * 2.2, hy - 0.8, 1.5, 1.1, '#1a1010', null); HD.glowEye(X, s * 2.2, hy - 0.7, 0.85, 0.7, KC.eye, { lw: 0 }); HD.curve(X, [[s * 0.6, hy - 2.6], [s * 2.4, hy - 2], [s * 4.2, hy - 3]], OUT, 0.7); }
      HD.blob(X, [[-1.4, hy + 0.6], [1.4, hy + 0.6], [1, hy + 2], [-1, hy + 2]], KC.stoneD, { lw: 0.6 });
      const open = att ? [0.3, 0.7, 1.3, 0.5][fi] : 0.25;
      HD.blob(X, [[-2.8, hy + 2.6], [2.8, hy + 2.6], [2, hy + 3.4 + open], [-2, hy + 3.4 + open]], '#2a0e10', { lw: 0.6, li: 0 });
      for (const s of [-1, 1]) HD.pfill(X, [[s * 1.8, hy + 2.5], [s * 2.6, hy + 2.5], [s * 2.2, hy + 4.2]], KC.horn);
    }
    HD.hi(X, [[-4, hy - 4], [0, hy - 5.2]], 0.7, 0.4);
    X.restore();
  }
  const s0 = (back) => back ? 0.6 : 1;
  function gargSide(X, anim, f) {
    const p = f * T2, fi = Math.floor(f * 4) % 4, att = anim === 'attack', swoop = anim === 'swoop', walk = anim === 'walk' || swoop;
    const flap = Math.sin(p * (swoop ? 4 : walk ? 2 : 1)) * (swoop ? 1 : walk ? 0.8 : 0.35), hover = -4 + Math.sin(p * 2) * 1.2 - (walk ? 2 : 0), tilt = swoop ? 0.3 : walk ? 0.12 : 0;
    X.save(); X.translate(0, hover); X.rotate(tilt);
    const wing = (far) => { const a = flap * (far ? 0.85 : 1), b = [-1, -26];
      const pts = [b, [-6, -40 - a * 9], [-14, -46 - a * 12], [-20, -34 - a * 8], [-26, -26 - a * 4], [-20, -22 - a * 2], [-22, -14], [-12, -18], [-4, -20]];
      D.sblob(X, pts, far ? shade(KC.mem, -0.22) : KC.mem, OUT, 1.05);
      HD.clipTo(X, pts, () => HD.fill(X, [b, [-14, -46 - a * 12], [-8, -26]], rgba(KC.memL, far ? 0.25 : 0.5)));
      HD.curve(X, [b, [-6, -40 - a * 9], [-14, -46 - a * 12]], OUT, 2.4); HD.curve(X, [b, [-6, -40 - a * 9], [-14, -46 - a * 12]], far ? KC.stoneD : KC.stone, 1.4);
      for (const q of [[-20, -34 - a * 8], [-26, -26 - a * 4], [-22, -14]]) HD.curve(X, [[-6, -38 - a * 8], q], rgba(KC.vein, 0.9), 0.8); };
    wing(true);
    HD.limb(X, [[-4, -14], [-10, -9], [-15, -7], [-18, -10]], [3, 2.4, 1.6, 1], KC.stoneD, { lw: 0.9 }); HD.blob(X, [[-17.6, -10], [-21, -13.6], [-20.6, -8.4]], KC.stoneD, { lw: 0.7 });
    // far leg, body, near leg (crouched)
    HD.limb(X, [[-1, -12], [3, -8], [0, -3.4]], [3.6, 2.8, 2.4], shade(KC.stone, -0.25), { lw: 0.9 });
    const tor = [[-5.4, -22], [-2.4, -28.6], [3, -28.4], [6, -23], [4.4, -15], [0, -11.4], [-5, -13.6]];
    HD.blob(X, tor, KC.stone, { lw: 1.15, li: 0.32 });
    HD.clipTo(X, tor, () => { D.ell(X, 2, -16, 2, 1.2, rgba(KC.moss, 0.7), null); for (let i = 0; i < 4; i++) HD.blob(X, [[-5.4 + i * 0.4, -26 + i * 3], [-6.8 + i * 0.4, -27 + i * 3], [-5 + i * 0.4, -24.6 + i * 3]], KC.stoneD, { lw: 0.4 }); HD.curve(X, [[3, -25], [5, -20]], rgba(KC.stoneD, 0.7), 0.6); });
    HD.oval(X, 1.6, -12.4, 4.4, 4.2, KC.stone, { lw: 1, li: 0.3 }); HD.limb(X, [[3.4, -10], [2, -4]], [3, 2.4], KC.stone, { lw: 0.9 });
    for (const k of [0, 1, 2]) { const e = [2.6 + k * 1.3, -2.2]; HD.limb(X, [[2 + k * 0.4, -4.2], e], [1.4, 1.1], KC.stoneD, { lw: 0.6 }); HD.pfill(X, [[e[0] - 0.4, e[1]], [e[0] + 0.6, e[1]], [e[0] + 0.8, e[1] + 1.2]], KC.horn); }
    // head
    const hx = 5, hy = -32;
    HD.limb(X, [[hx - 2, hy - 3.4], [hx - 6, hy - 8], [hx - 9, hy - 9]], [2.4, 1.8, 0.8], KC.horn, { lw: 0.85 });
    HD.blob(X, [[hx - 4.6, hy - 1], [hx - 3.4, hy - 5], [hx + 1, hy - 5.6], [hx + 4.4, hy - 3], [hx + 6.6, hy + 0.4], [hx + 5.6, hy + 2.6], [hx + 2, hy + 4], [hx - 2.6, hy + 3.4]], KC.stone, { lw: 1.1, li: 0.36 });
    HD.blob(X, [[hx - 3, hy - 2], [hx - 6.6, hy - 4.4], [hx - 3.6, hy + 0.6]], KC.stone, { lw: 0.8 });
    D.ell(X, hx + 2.4, hy - 1.2, 1.4, 1.1, '#1a1010', null); HD.glowEye(X, hx + 2.6, hy - 1.1, 0.85, 0.7, KC.eye, { lw: 0 }); HD.curve(X, [[hx + 0.8, hy - 2.8], [hx + 2.6, hy - 2.4], [hx + 4.2, hy - 3]], OUT, 0.7);
    const open = att ? [0.3, 0.7, 1.4, 0.5][fi] : 0.25;
    HD.blob(X, [[hx + 2.2, hy + 2.2], [hx + 6, hy + 1.6], [hx + 5.4, hy + 2.6 + open], [hx + 2.6, hy + 3.2 + open]], '#2a0e10', { lw: 0.6, li: 0 }); HD.pfill(X, [[hx + 4.4, hy + 1.9], [hx + 5.2, hy + 1.8], [hx + 4.8, hy + 3.4]], KC.horn);
    HD.hi(X, [[hx - 2, hy - 4.4], [hx + 2, hy - 5]], 0.7, 0.4);
    // near arm
    const sh = [1.6, -25], el = att ? [[5, -22], [3, -32], [9, -21], [6, -19]][fi] : [4, -19], hd = att ? [[8, -18], [6, -37], [14, -18], [9, -14]][fi] : [6.4, -14];
    HD.limb(X, [sh, el, hd], [3.2, 2.6, 2.2], KC.stone, { lw: 1 }); for (const k of [-1, 0, 1]) HD.pfill(X, [[hd[0] + k * 0.8 - 0.4, hd[1]], [hd[0] + k * 0.8 + 0.4, hd[1]], [hd[0] + k + 1.2, hd[1] + 2.6]], KC.horn);
    wing(false);
    X.restore();
  }
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  HD.drawers.robot = (k) => HD.bake(k, { W: 70, H: 64, ax: 35, ay: 56 }, ANIM, (X, a, f, d) => d === 'side' ? robotSide(X, a, f) : robotFB(X, a, f, d === 'up'));
  HD.drawers.ghoul = (k) => HD.bake(k, { W: 70, H: 60, ax: 35, ay: 52 }, ANIM, (X, a, f, d) => d === 'side' ? ghoulSide(X, a, f) : ghoulFB(X, a, f, d === 'up'));
  HD.drawers.gargoyle = (k) => HD.bake(k, { W: 100, H: 86, ax: 50, ay: 72 }, Object.assign({ swoop: 4 }, ANIM), (X, a, f, d) => d === 'side' ? gargSide(X, a, f) : gargFB(X, a, f, d === 'up'));
  HD.EYES.robot = { col: '#ff4a32', down: [[0, -34.6]], side: [[7.4, -34.6]], r: 5 };
  HD.EYES.ghoul = { col: '#ff3a2a', down: [[-2.2, -30.3], [2.2, -30.3]], side: [[8.2, -29.3]], r: 3.4 };
  HD.EYES.gargoyle = { col: '#ffb83a', down: [[-2.2, -38], [2.2, -38]], side: [[7.6, -38]], r: 3.6 };
  CHARS.robot.top = 52; CHARS.ghoul.top = 42; CHARS.gargoyle.top = 54;
})();
