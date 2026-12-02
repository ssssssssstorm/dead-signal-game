'use strict';
// ===== HD aliens (v1.18 art pass): scout, armoured guard, winged flyer and the hive overlord, four directions each =====
// Violet skin and glowing trims so they read on grass, snow and at night; same outline/shading rules as the player.
(() => {
  const T2 = Math.PI * 2;
  const AC = {
    alien: { skin: '#a98ed8', skinD: '#7a5cb0', suit: '#d6dbe4', suitD: '#9aa2b2', glow: '#4ff0c0', eyeRim: '#59f0d0' },
    alien2: { skin: '#9076c8', skinD: '#64489e', suit: '#4c5462', suitD: '#323844', glow: '#ffae3a', eyeRim: '#ffcc66', armor: '#5d6676', armorL: '#8a94a6' },
    alien3: { skin: '#c27ad6', skinD: '#8a4aa4', suit: '#6a3a86', suitD: '#4a2860', glow: '#8cf0ff', eyeRim: '#9af6ff', wing: 'rgba(170,236,255,0.38)', vein: '#4aa8c8' },
  };
  // big glossy almond eye
  function almond(X, x, y, rx, ry, a, rim, blink) {
    X.save(); X.translate(x, y); X.rotate(a);
    if (blink) { HD.curve(X, [[-rx, 0.2], [0, ry * 0.5], [rx, 0.2]], OUT, 0.8); X.restore(); return; }
    D.ell(X, 0, 0, rx, ry, '#0b0a12', OUT, 0.8);
    X.save(); X.beginPath(); X.ellipse(0, 0, rx, ry, 0, 0, T2); X.clip();
    X.fillStyle = D.lgrad(X, 0, -ry, 0, ry, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,0)'], [1, rgba(rim, 0.55)]]); X.fillRect(-rx, -ry, rx * 2, ry * 2);
    D.ell(X, -rx * 0.35, -ry * 0.35, rx * 0.42, ry * 0.3, 'rgba(255,255,255,0.75)', null); D.ell(X, rx * 0.4, ry * 0.25, rx * 0.14, ry * 0.14, rgba(rim, 0.9), null);
    X.restore(); X.restore();
  }
  function hand3(X, w, ang, col, glowCol) { for (const k of [-0.45, 0, 0.45]) { const a = ang + k, e = [w[0] + Math.sin(a) * 2.6, w[1] + Math.cos(a) * 2.6]; D.line(X, [w, e], OUT, 1.5); D.line(X, [w, e], col, 0.8); if (glowCol) D.ell(X, e[0], e[1], 0.5, 0.5, glowCol, null); } D.ell(X, w[0], w[1], 1.3, 1.2, col, OUT, 0.6); }
  function spear(X, h, ang, c, len = 22) {
    X.save(); X.translate(h[0], h[1]); X.rotate(ang);
    D.line(X, [[-8, 0], [len - 4, 0]], OUT, 2.1); D.line(X, [[-8, 0], [len - 4, 0]], '#3a3f4a', 1.2); D.line(X, [[-8, -0.3], [len - 4, -0.3]], 'rgba(255,255,255,0.25)', 0.35);
    HD.glow(X, len, 0, 5.5, c.glow, 0.5);
    HD.poly(X, [[len - 4.5, -1.6], [len, -2.1], [len + 5, 0], [len, 2.1], [len - 4.5, 1.6]], c.glow, { lw: 0.8, li: 0.6, dk: 0.2 });
    D.line(X, [[len - 3, 0], [len + 3.4, 0]], '#fff6dc', 0.5); HD.rbox(X, len - 6.4, -1.8, 2.4, 3.6, 0.6, c.armorL || '#8a94a6', { lw: 0.6 });
    X.restore();
  }
  function baton(X, h, ang, c) { X.save(); X.translate(h[0], h[1]); X.rotate(ang); HD.glow(X, 7, 0, 5, c.glow, 0.45); HD.rbox(X, -1.5, -0.9, 4, 1.8, 0.6, '#3a3f4a', { lw: 0.6 }); HD.rbox(X, 2.4, -0.8, 7.6, 1.6, 0.8, c.glow, { lw: 0.6, li: 0.6 }); D.line(X, [[3, -0.2], [9.4, -0.2]], '#ffffff', 0.4); X.restore(); }
  function wingsFront(X, c, y, flap, back) {
    for (const s of [-1, 1]) for (const k of [0, 1]) {
      const a = (k ? 0.5 : -0.15) - flap * 0.6, L = k ? 15 : 21, W = k ? 5 : 6.5, base = [s * 3, y + k * 3];
      const tip = [base[0] + s * Math.cos(a) * L, base[1] - Math.sin(a) * L];
      const nx = -Math.sin(a), ny = -Math.cos(a);
      const pts = [base, [lerp(base[0], tip[0], 0.45) + s * nx * W * 0.2, lerp(base[1], tip[1], 0.45) - ny * W], tip, [lerp(base[0], tip[0], 0.55) - s * nx * W * 0.1, lerp(base[1], tip[1], 0.55) + ny * W * 0.7]];
      D.sblob(X, pts, c.wing, rgba('#1a2a3a', 0.9), 0.75);
      HD.curve(X, [base, [lerp(base[0], tip[0], 0.5), lerp(base[1], tip[1], 0.5) - 0.8], tip], rgba(c.vein, 0.9), 0.5);
      HD.curve(X, [[lerp(base[0], tip[0], 0.3), lerp(base[1], tip[1], 0.3)], [lerp(base[0], tip[0], 0.6), lerp(base[1], tip[1], 0.6) + 2]], rgba(c.vein, 0.7), 0.35);
      D.ell(X, lerp(base[0], tip[0], 0.75), lerp(base[1], tip[1], 0.75) - 0.5, 1.2, 0.6, 'rgba(255,255,255,0.45)', null);
    }
  }
  function alienFB(X, key, anim, f, back) {
    const c = AC[key], guard = key === 'alien2', fly = key === 'alien3', p = f * T2, fi = Math.floor(f * 4) % 4;
    const walk = anim === 'walk' || anim === 'swoop', att = anim === 'attack', swoop = anim === 'swoop';
    const hover = fly ? -7 + Math.sin(p * 2) * 1.2 : 0, bob = (walk && !fly ? -Math.abs(Math.sin(p)) * 1 : Math.sin(p) * 0.3) + hover;
    const flap = fly ? Math.sin(p * (swoop ? 4 : 2)) : 0, sw = walk && !fly ? Math.sin(p) : 0, sgn = back ? -1 : 1;
    if (fly) { HD.glow(X, 0, -1, 10, c.glow, 0.25); }
    const legCol = guard ? c.armor : fly ? c.skin : c.suit;
    for (const s of [-1, 1]) {
      const l = walk && !fly ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2.4 : 0, dang = fly ? 1.2 : 0;
      const hip = [s * 2.6, -15 + bob], knee = [s * 3.8, -8.4 - l * 0.6 + bob * (fly ? 1 : 0.2)], ank = [s * (3.2 + dang * 0.4), -2.2 - l + (fly ? hover + 1 : 0)];
      HD.limb(X, [hip, knee, ank], guard ? [4, 3.4, 2.8] : [3, 2.3, 1.8], legCol, { lw: 1 });
      if (guard) HD.rbox(X, knee[0] - 2, knee[1] - 1.6, 4, 3, 0.8, c.armorL, { lw: 0.6 });
      HD.blob(X, [[ank[0] - 2.2, ank[1] - 0.6], [ank[0] + 2.2, ank[1] - 0.6], [ank[0] + 1.6, ank[1] + 1.2], [ank[0] - 1.6, ank[1] + 1.2]], guard ? c.suitD : fly ? c.skinD : c.suitD, { lw: 0.75 });
    }
    X.save(); X.translate(0, bob);
    if (fly && !back) wingsFront(X, c, -24, flap, false);
    if (fly && back) { /* wings drawn after body from behind */ }
    // torso
    const tor = guard ? [[-6.6, -27.4], [0, -28.4], [6.6, -27.4], [6.6, -20], [4.6, -14.6], [0, -13.6], [-4.6, -14.6], [-6.6, -20]] : [[-5, -26.4], [0, -27.4], [5, -26.4], [5.2, -20], [3.6, -15], [0, -14], [-3.6, -15], [-5.2, -20]];
    HD.blob(X, tor, fly ? c.skin : c.suit, { lw: 1.1, li: 0.32 });
    HD.clipTo(X, tor, () => {
      if (fly) { for (let i = 0; i < 4; i++) HD.curve(X, [[-4.6, -24 + i * 2.6], [0, -23 + i * 2.6], [4.6, -24 + i * 2.6]], rgba(c.skinD, 0.8), 0.7); HD.fill(X, [[-2.4, -26], [2.4, -26], [1.8, -15], [-1.8, -15]], rgba('#f0d0f4', back ? 0 : 0.35)); }
      else if (guard) { HD.fill(X, [[-6, -27], [6, -27], [5, -19], [0, -17.4], [-5, -19]], c.armor); HD.curve(X, [[-5, -21.4], [0, -19.6], [5, -21.4]], c.armorL, 0.6); HD.hi(X, [[-4.6, -26], [-1, -26.6]], 0.7, 0.4); }
      else { HD.fill(X, [[-5.2, -16.6], [5.2, -16.6], [5.2, -14], [-5.2, -14]], c.suitD); HD.curve(X, [[-4.4, -26], [-3.6, -18]], rgba(c.skinD, 0.25), 0.5); }
    });
    if (!back) { if (guard) { HD.glow(X, 0, -23, 4, c.glow, 0.5); D.ell(X, 0, -23, 1.6, 1.6, c.glow, OUT, 0.5); D.ell(X, -0.4, -23.4, 0.5, 0.5, '#fff', null); }
      else if (!fly) { HD.pfill(X, [[0, -24.8], [1.6, -22], [-1.6, -22]], c.glow); D.line(X, [[0, -21.6], [0, -16.8]], rgba(c.glow, 0.8), 0.5); HD.rbox(X, -1.4, -16.4, 2.8, 1.8, 0.4, '#3a3f4a', { lw: 0.5 }); D.ell(X, 0, -15.5, 0.55, 0.55, c.glow, null); } }
    else if (!fly) { HD.rbox(X, -3.6, -25.4, 7.2, 7, 1.4, guard ? c.armor : c.suitD, { lw: 0.85 }); D.ell(X, 0, -21.8, 1.3, 1.3, c.glow, OUT, 0.5); }
    // arms; right hand (screen left from the front) holds the weapon
    const armCol = guard ? c.armor : fly ? c.skin : c.suit;
    const wX = -5.6 * sgn;
    const aw = att ? [[wX - 1.6 * sgn, -24], [wX - 2.4 * sgn, -31], [wX + 3 * sgn, -18.6], [wX - 1.6 * sgn, -16]][fi] : [wX - 1.6 * sgn, -13.8 + Math.abs(sw)];
    const ae = att ? [[wX - 2.6 * sgn, -20], [wX - 2.6 * sgn, -25.6], [wX - 0.2 * sgn, -21.4], [wX - 2.4 * sgn, -19.6]][fi] : [wX - 2 * sgn, -19.6];
    const ow = [-wX + 1.8 * sgn, -13.8 - sw * 0.6], oe = [-wX + 2 * sgn, -19.8];
    HD.limb(X, [[-wX, -25.4], oe, ow], guard ? [3.6, 3, 2.4] : [2.6, 2.1, 1.7], armCol, { lw: 1 }); hand3(X, ow, 0, c.skin);
    const wAng = att ? [-Math.PI * 0.5, -Math.PI * 0.62, Math.PI * 0.15, -Math.PI * 0.35][fi] : -Math.PI * 0.5;
    if (back) { if (guard) spear(X, aw, wAng, c); else if (!fly) baton(X, aw, wAng + (att ? 0 : Math.PI), c); }
    HD.limb(X, [[wX, -25.4], ae, aw], guard ? [3.6, 3, 2.4] : [2.6, 2.1, 1.7], armCol, { lw: 1 });
    if (guard) for (const s of [-1, 1]) HD.oval(X, s * 6.4, -25.6, 3.4, 2.6, c.armorL, { lw: 0.8, li: 0.45 });
    hand3(X, aw, att && fi === 1 ? Math.PI : 0, c.skin, fly ? c.glow : null);
    if (!back) { if (guard) spear(X, aw, wAng, c); else if (!fly) baton(X, aw, wAng + (att ? 0 : Math.PI), c); }
    if (fly && back) wingsFront(X, c, -24, flap, true);
    // neck + head
    HD.limb(X, [[0, -26.6], [0, -30.6]], [2.6, 2.2], c.skin, { lw: 0.9 });
    const head = [[-7.4, -39], [-6.8, -43.8], [-3.6, -46], [3.6, -46], [6.8, -43.8], [7.4, -39], [5.6, -34], [2.2, -30.4], [0, -29.8], [-2.2, -30.4], [-5.6, -34]];
    HD.blob(X, head, c.skin, { lw: 1.15, li: 0.34, dk: 0.36 });
    HD.clipTo(X, head, () => { HD.curve(X, [[-2.4, -45.6], [-3.2, -41.6]], rgba(c.skinD, 0.5), 0.5); HD.curve(X, [[2.4, -45.6], [3.2, -41.6]], rgba(c.skinD, 0.5), 0.5); D.ell(X, -3.2, -43.4, 2.6, 1.2, 'rgba(255,255,255,0.22)', null); });
    if (fly) for (const s of [-1, 1]) { HD.curve(X, [[s * 2.4, -45.4], [s * 4.4, -50], [s * 6.8, -51.4]], OUT, 1.2); HD.curve(X, [[s * 2.4, -45.4], [s * 4.4, -50], [s * 6.8, -51.4]], c.skinD, 0.55); HD.glowEye(X, s * 6.9, -51.4, 0.8, 0.8, c.glow, { lw: 0.4 }); }
    if (!back) {
      const blink = anim === 'idle' && fi === 2;
      for (const s of [-1, 1]) almond(X, s * 3.4, -37.4, 3.1, 1.85, s * 0.42, c.eyeRim, blink);
      for (const s of [-1, 1]) D.ell(X, s * 0.6, -33.4, 0.3, 0.25, rgba(c.skinD, 0.9), null);
      if (att && fi === 2) D.ell(X, 0, -31.6, 1, 0.7, '#2a1030', OUT, 0.4); else HD.curve(X, [[-1, -31.8], [0, -31.5], [1, -31.8]], rgba(OUT, 0.8), 0.45);
    } else { HD.curve(X, [[0, -45.4], [0, -36]], rgba(c.skinD, 0.45), 0.6); }
    if (guard) {
      HD.blob(X, [[-7.6, -40], [-7, -45], [-3.6, -47.4], [3.6, -47.4], [7, -45], [7.6, -40], [6, -41], [-6, -41]], c.armor, { lw: 1, li: 0.4 });
      if (!back) { HD.blob(X, [[-6.8, -39.6], [6.8, -39.6], [6, -35.6], [-6, -35.6]], c.glow, { lw: 0.8, li: 0.6, dk: 0.15 }); HD.glow(X, 0, -37.6, 8, c.glow, 0.25); D.line(X, [[-5.6, -38.6], [5, -38.6]], 'rgba(255,255,240,0.7)', 0.45); }
      HD.blob(X, [[-1.4, -47.2], [0, -50.4], [1.4, -47.2]], c.armorL, { lw: 0.7 });
    }
    X.restore();
  }
  function alienSide(X, key, anim, f) {
    const c = AC[key], guard = key === 'alien2', fly = key === 'alien3', p = f * T2, fi = Math.floor(f * 4) % 4;
    const walk = anim === 'walk' || anim === 'swoop', att = anim === 'attack', swoop = anim === 'swoop';
    const hover = fly ? -7 + Math.sin(p * 2) * 1.2 : 0, bob = (walk && !fly ? -Math.abs(Math.sin(p)) * 1 : Math.sin(p) * 0.3) + hover;
    const flap = fly ? Math.sin(p * (swoop ? 4 : 2)) : 0, sw = walk && !fly ? Math.sin(p) : 0, tilt = swoop ? 0.25 : fly && walk ? 0.12 : 0;
    if (fly) HD.glow(X, 0, -1, 10, c.glow, 0.25);
    const legCol = guard ? c.armor : fly ? c.skin : c.suit;
    const leg = (ph, col) => { const s = walk && !fly ? 0.5 * Math.sin(ph) : fly ? 0.35 : 0, L = walk && !fly ? Math.max(0, Math.cos(ph)) * 2.4 : 0;
      const hip = [0, -15 + bob], knee = [hip[0] + Math.sin(s) * 6.6 + 1.4 + L * 0.5, hip[1] + 6.6 - L * 0.4], ank = [knee[0] - 1.4 + Math.sin(s) * 1.2, fly ? knee[1] + 6 : Math.min(-2.2 - L * 0.5, knee[1] + 6.4)];
      HD.limb(X, [hip, knee, ank], guard ? [4, 3.4, 2.8] : [3, 2.3, 1.8], col, { lw: 1 }); if (guard) HD.rbox(X, knee[0] - 1.4, knee[1] - 1.6, 3.4, 3, 0.8, shade(c.armorL, col === legCol ? 0 : -0.25), { lw: 0.6 });
      HD.blob(X, [[ank[0] - 1.2, ank[1] - 0.6], [ank[0] + 2.8, ank[1] - 0.4], [ank[0] + 3, ank[1] + 1.2], [ank[0] - 1.2, ank[1] + 1.2]], guard ? c.suitD : c.skinD, { lw: 0.75 }); };
    const dk = (col) => shade(col, -0.25);
    leg(p + Math.PI, dk(legCol));
    X.save(); X.translate(0, bob); X.rotate(tilt);
    // far wing / far arm
    const wingSide = (far) => { const fa = (far ? -0.1 : 0.15) - flap * 0.7, L = far ? 18 : 22; const base = [-1, -24], tip = [base[0] - Math.cos(fa) * L * 0.55, base[1] - Math.sin(fa + 0.9) * L];
      D.sblob(X, [base, [base[0] - 6, base[1] - L * 0.45], tip, [base[0] - L * 0.55, base[1] - 2], [base[0] - 3, base[1] + 2]], far ? 'rgba(130,200,230,0.3)' : c.wing, rgba('#1a2a3a', 0.9), 0.75);
      HD.curve(X, [base, [base[0] - 5, base[1] - L * 0.4], tip], rgba(c.vein, 0.9), 0.5); HD.curve(X, [[base[0] - 1, base[1]], [base[0] - L * 0.35, base[1] - 3]], rgba(c.vein, 0.7), 0.4); };
    if (fly) wingSide(true);
    const armCol = guard ? c.armor : fly ? c.skin : c.suit;
    HD.limb(X, [[0.6, -25.2], [-1.4 - sw * 2, -19.6], [-0.6 - sw * 3, -14]], guard ? [3.4, 2.8, 2.3] : [2.5, 2, 1.6], dk(armCol), { lw: 1 }); hand3(X, [-0.6 - sw * 3, -14], 0.2, dk(c.skin));
    const tor = guard ? [[-3.6, -27.6], [2.6, -27.8], [5, -24], [4.4, -17], [2, -14], [-2.6, -14.2], [-4, -19]] : [[-3, -26.6], [2, -27], [3.8, -23.6], [3.4, -17], [1.6, -14.2], [-2.4, -14.4], [-3.4, -19]];
    HD.blob(X, tor, fly ? c.skin : c.suit, { lw: 1.1, li: 0.32 });
    HD.clipTo(X, tor, () => { if (fly) for (let i = 0; i < 4; i++) HD.curve(X, [[-3.4, -24 + i * 2.6], [0, -23 + i * 2.6], [4, -23.6 + i * 2.6]], rgba(c.skinD, 0.8), 0.7); else if (guard) { HD.fill(X, [[-1, -27.6], [5.4, -26], [4.6, -18.4], [-1, -18.4]], c.armor); HD.hi(X, [[0, -26.6], [3.6, -25.8]], 0.7, 0.4); } else HD.fill(X, [[-4, -16.6], [4, -16.6], [4, -14], [-4, -14]], c.suitD); });
    if (!fly) { HD.rbox(X, -6.4, -26, 4, 7.4, 1.2, guard ? c.armor : c.suitD, { lw: 0.85 }); D.ell(X, -4.4, -22.2, 0.9, 0.9, c.glow, OUT, 0.4); if (guard) { HD.glow(X, 3.6, -22.6, 3.4, c.glow, 0.5); D.ell(X, 3.8, -22.6, 1.1, 1.1, c.glow, OUT, 0.4); } }
    if (fly) wingSide(false);
    // neck + head (profile, facing right)
    HD.limb(X, [[0.4, -26.6], [1.4, -30.6]], [2.6, 2.2], c.skin, { lw: 0.9 });
    const head = [[-7.2, -40.6], [-5.6, -45], [-1, -46.6], [4, -45], [6.4, -41], [6.6, -37.4], [5.2, -33.6], [3, -30.8], [0.6, -30.6], [-2.4, -33], [-5.4, -36]];
    HD.blob(X, head, c.skin, { lw: 1.15, li: 0.34, dk: 0.36 });
    HD.clipTo(X, head, () => { D.ell(X, -3, -43.2, 3, 1.3, 'rgba(255,255,255,0.22)', null); HD.curve(X, [[-5.6, -38], [-2.4, -36.2]], rgba(c.skinD, 0.5), 0.5); });
    if (fly) { HD.curve(X, [[1, -45.6], [3, -50.4], [6, -51.4]], OUT, 1.2); HD.curve(X, [[1, -45.6], [3, -50.4], [6, -51.4]], c.skinD, 0.55); HD.glowEye(X, 6.2, -51.4, 0.8, 0.8, c.glow, { lw: 0.4 }); }
    almond(X, 3.6, -37.8, 2.6, 1.7, 0.5, c.eyeRim, anim === 'idle' && fi === 2);
    D.ell(X, 6.2, -34.6, 0.3, 0.25, rgba(c.skinD, 0.9), null); HD.curve(X, [[4.4, -32.2], [5.3, -32.4]], rgba(OUT, 0.8), 0.45);
    if (guard) { HD.blob(X, [[-7.4, -41], [-5.8, -45.8], [-1, -47.8], [4.4, -45.6], [6.8, -41.2], [-6, -40.4]], c.armor, { lw: 1, li: 0.4 }); HD.blob(X, [[1.4, -39.8], [7, -40.4], [6.8, -36.2], [1.6, -36]], c.glow, { lw: 0.8, li: 0.6, dk: 0.15 }); HD.glow(X, 4.4, -38, 7, c.glow, 0.25); HD.blob(X, [[-2.6, -47.4], [-2, -50.6], [0, -47.6]], c.armorL, { lw: 0.7 }); }
    // near arm with weapon
    let sh = [1, -25.4], el, hd, ang;
    if (att) { el = [[3, -21], [0, -30], [7, -23], [4, -20]][fi]; hd = [[6, -18], [3.6, -34], [11.6, -23.4], [7, -17]][fi]; ang = [-1.2, -2.2, 0, -0.9][fi]; }
    else { el = [2 + sw * 2, -20]; hd = [4 + sw * 3, -15.4]; ang = guard ? -1.45 : 0.35; }
    if (guard) { spear(X, hd, ang, c); }
    HD.limb(X, [sh, el, hd], guard ? [3.6, 3, 2.4] : [2.6, 2.1, 1.7], armCol, { lw: 1 });
    if (guard) HD.oval(X, 1, -25.4, 3.6, 2.8, c.armorL, { lw: 0.8, li: 0.45 });
    hand3(X, hd, att && fi === 2 ? 1.57 : 0.4, c.skin, fly ? c.glow : null);
    if (!guard && !fly) baton(X, hd, ang, c);
    X.restore();
    leg(p, legCol);
  }
  function drawAlien(key) { return (X, anim, f, dir) => { if (dir === 'side') alienSide(X, key, anim, f); else alienFB(X, key, anim, f, dir === 'up'); }; }
  // ======================= HIVE OVERLORD =======================
  const BC = { skin: '#6a4a92', skinD: '#3e2a5c', chitin: '#2e2244', chitinL: '#5a4880', glow: '#7cf0a8', crest: '#d6f064', belly: '#a68ad0', eye: '#ffde5a', claw: '#e8e0c8' };
  function tentacle(X, base, a, len, w, wav, col, ph) {
    const pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5, aa = a + Math.sin(ph + t * 3) * wav * t; pts.push([base[0] + Math.sin(aa) * len * t + Math.sin(ph * 1.3 + t * 4) * t * 1.5, base[1] + Math.cos(aa) * len * t]); }
    // keep the tips on the ground
    const g = Math.max(0, pts[5][1]); for (const q of pts) q[1] -= g * 0.6;
    HD.limb(X, pts, [w, w * 0.86, w * 0.7, w * 0.52, w * 0.34, w * 0.16], col, { lw: 1.1, li: 0.3 });
    for (let i = 1; i < 5; i++) D.ell(X, pts[i][0] + w * 0.12, pts[i][1] + w * 0.1, w * 0.16 * (1 - i / 6), w * 0.13 * (1 - i / 6), rgba(BC.glow, 0.85), null);
    return pts;
  }
  function scythe(X, sh, el, hd, col, far) {
    HD.limb(X, [sh, el, hd], [6, 4.6, 3.4], far ? shade(col, -0.25) : col, { lw: 1.1 });
    const d = [hd[0] - el[0], hd[1] - el[1]], l = Math.hypot(d[0], d[1]) || 1, ux = d[0] / l, uy = d[1] / l, nx = -uy, ny = ux, s = ux >= 0 ? 1 : -1;
    const tip = [hd[0] + ux * 11 + nx * 6 * s, hd[1] + uy * 11 + ny * 6 * s];
    HD.blob(X, [[hd[0] - nx * 1.6, hd[1] - ny * 1.6], [hd[0] + ux * 6 - nx * 1.4, hd[1] + uy * 6 - ny * 1.4], tip, [hd[0] + ux * 5 + nx * 2.4 * s, hd[1] + uy * 5 + ny * 2.4 * s], [hd[0] + nx * 1.6, hd[1] + ny * 1.6]], far ? shade(BC.claw, -0.3) : BC.claw, { lw: 0.9, li: 0.4 });
    D.ell(X, el[0], el[1], 1.6, 1.6, rgba(BC.glow, 0.8), null);
  }
  function bossFB(X, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4, sgn = back ? -1 : 1;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.4 : Math.sin(p) * 0.6, pulse = 0.5 + 0.5 * Math.sin(p * 2), wav = walk ? 0.5 : 0.25;
    HD.glow(X, 0, -4, 34, BC.glow, 0.16);
    // tentacle skirt: back pair then front pair
    for (const s of [-1, 1]) tentacle(X, [s * 7, -24 + bob], s * 1.15, 30, 7.5, wav, shade(BC.skin, -0.2), p + s);
    X.save(); X.translate(0, bob);
    // far scythe arms (from the back these are in front)
    const raise = att ? [0, 1, -0.6, 0.2][fi] : 0;
    const arm = (s, far) => { const sh = [s * 14, -50], el = [s * 26, -42 - raise * 10], hd = att && ((s > 0) === (fi % 2 === 0)) ? [s * (20 + raise * 6), -58 - raise * 12] : [s * 30, -26 - raise * 6]; scythe(X, sh, el, hd, BC.skin, far); };
    if (!back) { arm(-1, false); arm(1, false); }
    // body: abdomen + carapace thorax
    const ab = [[-12, -34], [0, -38], [12, -34], [13.6, -24], [8, -16], [0, -14], [-8, -16], [-13.6, -24]];
    HD.blob(X, ab, BC.skin, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, ab, () => { for (let i = 0; i < 4; i++) HD.curve(X, [[-13, -31 + i * 4.4], [0, -28.6 + i * 4.4], [13, -31 + i * 4.4]], rgba(BC.skinD, 0.75), 1); if (!back) HD.fill(X, [[-6, -34], [6, -34], [5, -17], [-5, -17]], rgba(BC.belly, 0.45)); });
    const th = [[-15.6, -52], [-6, -57], [6, -57], [15.6, -52], [14, -40], [8, -34.6], [0, -33.4], [-8, -34.6], [-14, -40]];
    HD.blob(X, th, BC.chitin, { lw: 1.25, li: 0.32 });
    HD.clipTo(X, th, () => {
      if (!back) { HD.glow(X, 0, -44, 9 + pulse * 2, BC.glow, 0.7); D.ell(X, 0, -44, 4.2, 5, BC.glow, OUT, 0.7); D.ell(X, -1, -45.6, 1.4, 1.8, '#f4fff4', null); for (const s of [-1, 1]) { HD.curve(X, [[s * 3.6, -44], [s * 8, -47], [s * 13, -45]], rgba(BC.glow, 0.8), 0.8); HD.curve(X, [[s * 3, -41], [s * 7, -38], [s * 11, -39]], rgba(BC.glow, 0.6), 0.6); } }
      else { for (let i = 0; i < 4; i++) { const y = -53 + i * 4.6; HD.blob(X, [[-1.8, y + 1.4], [0, y - 2.6], [1.8, y + 1.4]], BC.crest, { lw: 0.7 }); } for (const s of [-1, 1]) for (const y of [-49, -42]) { HD.glow(X, s * 8, y, 4, BC.glow, 0.6); D.ell(X, s * 8, y, 2, 2.4, rgba(BC.glow, 0.85), OUT, 0.5); } }
      HD.hi(X, [[-12, -51], [-5, -55.4]], 1, 0.3);
    });
    if (back) { arm(-1, false); arm(1, false); }
    // small inner arms
    if (!back) for (const s of [-1, 1]) { HD.limb(X, [[s * 8, -38], [s * 11, -32], [s * 8.6, -28.6]], [2.8, 2.2, 1.6], BC.skinD, { lw: 0.9 }); hand3(X, [s * 8.6, -28.6], 0, BC.skinD, BC.glow); }
    // head with crest
    X.save(); X.translate(0, att ? [0, -1, 2, 0][fi] : 0);
    const hy = -66;
    for (const s of [-1, 1]) { HD.blob(X, [[s * 6, hy - 6], [s * 16, hy - 22], [s * 12, hy - 8], [s * 8, hy - 2]], BC.crest, { lw: 0.9, li: 0.4 }); HD.glowEye(X, s * 15.2, hy - 20.6, 1.1, 1.1, BC.glow, { lw: 0.4 }); }
    HD.blob(X, [[-3, hy - 10], [0, hy - 24], [3, hy - 10]], BC.crest, { lw: 0.9, li: 0.4 });
    const head = [[-10.4, hy - 2], [-8.6, hy - 10], [0, hy - 13.6], [8.6, hy - 10], [10.4, hy - 2], [8, hy + 6], [3.4, hy + 11], [0, hy + 12], [-3.4, hy + 11], [-8, hy + 6]];
    HD.blob(X, head, BC.skin, { lw: 1.2, li: 0.34 });
    HD.clipTo(X, head, () => { HD.curve(X, [[-6, hy - 11], [-4, hy - 4]], rgba(BC.skinD, 0.6), 0.7); HD.curve(X, [[6, hy - 11], [4, hy - 4]], rgba(BC.skinD, 0.6), 0.7); D.ell(X, -4, hy - 8.6, 3.4, 1.6, 'rgba(255,255,255,0.2)', null); });
    if (!back) {
      for (const s of [-1, 1]) { almond(X, s * 4.6, hy - 1.6, 3.6, 2.1, s * 0.4, BC.glow, false); HD.glowEye(X, s * 7.6, hy - 6.6, 0.9, 0.9, BC.eye, { lw: 0.4 }); }
      const open = att ? [0.2, 0.6, 1, 0.3][fi] : 0.15 + pulse * 0.1;
      HD.glow(X, 0, hy + 6.6, 4 + open * 3, BC.glow, 0.6 * open);
      for (const s of [-1, 1]) HD.blob(X, [[s * 1.2, hy + 3.4], [s * (4.6 + open * 1.6), hy + 6 + open], [s * (2.6 + open * 2), hy + 12.6 + open * 1.2], [s * 1, hy + 9]], BC.chitinL, { lw: 0.85, li: 0.35 });
      D.ell(X, 0, hy + 7.4, 1.2 + open, 1.8 + open * 1.4, '#1a0e24', OUT, 0.5); D.ell(X, 0, hy + 7.6, 0.6 + open * 0.6, 1 + open, rgba(BC.glow, 0.8), null);
    } else HD.curve(X, [[0, hy - 12], [0, hy + 8]], rgba(BC.skinD, 0.6), 0.9);
    X.restore();
    X.restore();
    // front tentacles over the body base
    for (const s of [-1, 1]) tentacle(X, [s * 4, -18 + bob], s * 0.55, 20, 8, wav, BC.skin, p + 2 + s);
  }
  function bossSide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.4 : Math.sin(p) * 0.6, pulse = 0.5 + 0.5 * Math.sin(p * 2), wav = walk ? 0.55 : 0.25;
    HD.glow(X, 0, -4, 34, BC.glow, 0.16);
    tentacle(X, [-8, -24 + bob], -1.1, 28, 7, wav, shade(BC.skin, -0.25), p);
    tentacle(X, [6, -24 + bob], 0.9, 28, 7, wav, shade(BC.skin, -0.25), p + 1.5);
    X.save(); X.translate(0, bob);
    const raise = att ? [0, 1, -0.7, 0.2][fi] : 0;
    // far scythe
    scythe(X, [-2, -50], [-10, -42 - raise * 6], [-6 + raise * 10, -28 - raise * 20], BC.skin, true);
    const ab = [[-14, -36], [-4, -39], [8, -36], [10, -26], [6, -16], [-4, -14.6], [-12, -18], [-15.6, -27]];
    HD.blob(X, ab, BC.skin, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, ab, () => { for (let i = 0; i < 4; i++) HD.curve(X, [[-15, -33 + i * 4.4], [-3, -31 + i * 4.4], [10, -33 + i * 4.4]], rgba(BC.skinD, 0.75), 1); HD.fill(X, [[4, -34], [11, -32], [8, -18], [2, -18]], rgba(BC.belly, 0.5)); });
    const th = [[-13, -54], [-2, -58], [9, -55], [14, -46], [11, -37], [2, -34], [-8, -36], [-14, -44]];
    HD.blob(X, th, BC.chitin, { lw: 1.25, li: 0.32 });
    HD.clipTo(X, th, () => { HD.glow(X, 8, -45, 7 + pulse * 2, BC.glow, 0.7); D.ell(X, 9.6, -45, 2.6, 4.4, BC.glow, OUT, 0.6); for (let i = 0; i < 4; i++) { const x = -9 + i * 4.4; HD.blob(X, [[x - 1.6, -55 + i * 0.6], [x - 0.6, -60 + i * 0.8], [x + 1.6, -55 + i * 0.6]], BC.crest, { lw: 0.7 }); } HD.hi(X, [[-10, -53], [0, -57]], 1, 0.3); HD.curve(X, [[-12, -44], [-2, -42], [8, -40]], rgba(BC.glow, 0.5), 0.6); });
    HD.limb(X, [[6, -39], [11, -32], [9.4, -28.4]], [2.8, 2.2, 1.6], BC.skinD, { lw: 0.9 }); hand3(X, [9.4, -28.4], 0.3, BC.skinD, BC.glow);
    // head in profile, long skull sweeping back
    X.save(); X.translate(att ? [0, -1, 3, 0.6][fi] : 0, 0);
    const hy = -66;
    HD.blob(X, [[-4, hy - 6], [-22, hy - 16], [-8, hy - 1]], BC.crest, { lw: 0.9, li: 0.4 }); HD.glowEye(X, -20.6, hy - 15, 1.1, 1.1, BC.glow, { lw: 0.4 });
    HD.blob(X, [[-1, hy - 9], [-6, hy - 24], [3, hy - 11]], BC.crest, { lw: 0.9, li: 0.4 });
    const head = [[-12, hy - 6], [-6, hy - 12], [3, hy - 12.6], [10, hy - 8], [12.6, hy - 1], [11.6, hy + 5], [7, hy + 10.6], [2, hy + 11], [-2, hy + 7], [-6, hy + 2]];
    HD.blob(X, head, BC.skin, { lw: 1.2, li: 0.34 });
    HD.clipTo(X, head, () => { D.ell(X, -2, hy - 8.4, 5, 1.8, 'rgba(255,255,255,0.2)', null); HD.curve(X, [[-8, hy - 4], [-2, hy - 2], [4, hy - 3]], rgba(BC.skinD, 0.5), 0.6); });
    almond(X, 7.6, hy - 2.2, 3.2, 2, 0.45, BC.glow, false); HD.glowEye(X, 4.2, hy - 7.4, 0.9, 0.9, BC.eye, { lw: 0.4 });
    const open = att ? [0.2, 0.6, 1, 0.3][fi] : 0.15 + pulse * 0.1;
    HD.blob(X, [[6, hy + 4], [12 + open * 2, hy + 6 + open], [11 + open * 3, hy + 12 + open * 2], [6.4, hy + 9]], BC.chitinL, { lw: 0.85, li: 0.35 });
    HD.glow(X, 10, hy + 7, 4 + open * 3, BC.glow, 0.5 * open);
    X.restore();
    // near scythe
    const nh = att ? [[16, -30], [8, -70], [30, -36], [22, -26]][fi] : [20, -24 + Math.sin(p) * 1.4], ne = att ? [[14, -40], [12, -58], [22, -46], [16, -40]][fi] : [16, -40];
    scythe(X, [6, -50], ne, nh, BC.skin, false);
    X.restore();
    tentacle(X, [-3, -18 + bob], -0.5, 20, 8, wav, BC.skin, p + 2);
    tentacle(X, [5, -18 + bob], 0.6, 20, 8, wav, BC.skin, p + 3);
  }
  function drawBoss(X, anim, f, dir) { if (dir === 'side') bossSide(X, anim, f); else bossFB(X, anim, f, dir === 'up'); }
  HD.drawAlien = drawAlien; HD.drawBoss = drawBoss;
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  for (const k of ['alien', 'alien2', 'alien3']) HD.drawers[k] = (key) => HD.bake(key, { W: 90, H: 80, ax: 45, ay: 66 }, k === 'alien3' ? Object.assign({ swoop: 4 }, ANIM) : ANIM, drawAlien(k));
  HD.drawers.alienBoss = (key) => HD.bake(key, { W: 140, H: 130, ax: 70, ay: 108 }, ANIM, drawBoss);
  HD.EYES.alien = { col: '#59f0d0', down: [[-3.4, -37.4], [3.4, -37.4]], side: [[3.6, -37.8]], r: 4 };
  HD.EYES.alien2 = { col: '#ffb040', down: [[0, -37.6]], side: [[4.4, -38]], r: 6 };
  HD.EYES.alien3 = { col: '#9af6ff', down: [[-3.4, -44.4], [3.4, -44.4]], side: [[3.6, -44.8]], r: 4 };
  HD.EYES.alienBoss = { col: '#7cf0a8', down: [[-4.6, -67.6], [4.6, -67.6]], side: [[7.6, -68.2]], r: 6 };
  CHARS.alien.top = 52; CHARS.alien2.top = 54; CHARS.alien3.top = 60; CHARS.alienBoss.top = 96; CHARS.alienBoss.shadow = 24;
})();
