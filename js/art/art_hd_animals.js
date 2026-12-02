'use strict';
// ===== HD animals (v1.18 art pass): front and back views for every quadruped; the side views stay the original drawings =====
(() => {
  const T2 = Math.PI * 2;
  const SP = {
    wolf:   { ear: 'point', eye: '#e8d040', tail: 'bush', nose: '#1e1a1a', s: 1 },
    bear:   { ear: 'round', eye: '#2a1a10', tail: 'stub', nose: '#1e1410', s: 1.15, rear: 1, claws: 1 },
    tiger:  { ear: 'round', eye: '#e8c040', tail: 'long', nose: '#c46a6a', s: 1, stripes: '#2a1a12', cheek: '#f8f0e0', claws: 1 },
    boar:   { ear: 'small', eye: '#2a1a10', tail: 'thin', nose: '#8a5a50', s: 1, tusks: 1, crest: '#2a1e18', snout: 1 },
    mutdog: { ear: 'torn', eye: '#ff6a3a', tail: 'thin', nose: '#5a2a2a', s: 1, eyes3: 1, ribs: 1, spikes: 1, claws: 1 },
    dog:    { ear: 'flop', eye: '#2a1a10', tail: 'wag', nose: '#1e1a1a', s: 1, collar: '#c42828' },
    cat:    { ear: 'point', eye: '#7ad040', tail: 'long', nose: '#d07a7a', s: 1, stripes: 'rgba(150,70,20,0.55)', slit: 1 },
    cow:    { ear: 'side', eye: '#1e1410', tail: 'tuft', nose: '#d88a84', s: 1, horns: 1, spots: '#2a2422', snout: 1, udder: 1 },
  };
  const fur = (X, cx, cy, rx, ry, n, col, seed) => { for (let i = 0; i < n; i++) { const a = (i * 2.399 + seed) % T2, r = Math.sqrt(((i * 0.618 + seed * 0.1) % 1)), x = cx + Math.cos(a) * r * rx * 0.85, y = cy + Math.sin(a) * r * ry * 0.85; HD.curve(X, [[x, y], [x + 0.3, y + 1.1]], col, 0.45); } };
  function quadFB(X, key, anim, f, back) {
    const q = CHARS[key].q, sp = SP[key];
    const walk = anim === 'walk', att = anim === 'attack', sit = anim === 'sit', p = f * T2, fi = Math.floor(f * 4) % 4;
    const H = q.hs, W = Math.max(q.depth * 1.3, H * 0.56), col = q.col, dk = shade(col, -0.3), legC = q.leg || col, belly = q.belly || shade(col, 0.2), muz = q.muzzle || belly, paw = q.paw || shade(legC, -0.35);
    const bob = walk ? -Math.abs(Math.sin(p * 2)) * H * 0.04 : Math.sin(p) * H * 0.015;
    const rearUp = att && sp.rear ? [0.2, 0.7, 1, 0.4][fi] : 0;
    const lunge = att && !sp.rear ? [0.2, 0.6, 1, 0.4][fi] : 0;
    const lw = Math.min(1.1, 0.7 + H * 0.02);
    const leg = (x, top, footY, w, c, lift, clawed) => { const ft = [x * 1.02, footY - lift];
      HD.limb(X, [[x, top], [x * 1.04, (top + ft[1]) / 2], ft], [w * 1.25, w, w * 0.9], c, { lw });
      HD.oval(X, ft[0], ft[1] + 0.2, w * 0.95, w * 0.55, paw, { lw: lw * 0.8, li: 0.2 });
      if (clawed) for (const k of [-1, 0, 1]) HD.pfill(X, [[ft[0] + k * w * 0.5 - 0.3, ft[1] + 0.4], [ft[0] + k * w * 0.5 + 0.3, ft[1] + 0.4], [ft[0] + k * w * 0.55, ft[1] + 1.4]], '#efe6d0'); };
    const lw2 = q.legW;
    const ph = (o) => walk ? Math.max(0, Math.sin(p * 1 + o)) * H * 0.12 : 0;
    // far pair (the back legs when facing us, the front legs when walking away): a bit higher on screen, darker, peeking out wider
    const farTop = -H * 0.62, nearTop = -H * 0.5;
    if (!sit) for (const s of [-1, 1]) leg(s * W * 0.72, farTop, -H * 0.12, lw2 * 0.95, shade(legC, -0.28), ph(s > 0 ? Math.PI : 0), false);
    X.save(); X.translate(0, bob - rearUp * H * 0.35);
    // tail (front view: sticks up behind the back; back view: hangs over the rump)
    const wag = Math.sin(p * (key === 'dog' ? 4 : 1)) * (walk || key === 'dog' ? 1 : 0.3);
    const tail = () => { const t0 = [0, -H * (back ? 0.92 : 1.06)];
      if (sp.tail === 'bush') HD.limb(X, [t0, [wag * 2, -H * (back ? 0.7 : 1.2)], [wag * 3, -H * (back ? 0.42 : 1.34)]], [H * 0.12, H * 0.16, H * 0.08], q.saddle || col, { lw });
      else if (sp.tail === 'long') { const pts = [t0, [wag * 2 + H * 0.2, -H * (back ? 0.6 : 1.2)], [wag * 3 + H * 0.34, -H * (back ? 0.3 : 1.42)]]; HD.limb(X, pts, [H * 0.07, H * 0.06, H * 0.05], col, { lw }); if (sp.stripes) for (let i = 1; i < 4; i++) { const t = i / 4, x = pts[0][0] + (pts[2][0] - pts[0][0]) * t, y = pts[0][1] + (pts[2][1] - pts[0][1]) * t; D.ell(X, x, y, H * 0.06, H * 0.03, sp.stripes, null); } }
      else if (sp.tail === 'tuft') { HD.curve(X, [t0, [wag * 1.5, -H * (back ? 0.6 : 1.12)], [wag * 2, -H * (back ? 0.28 : 1.2)]], OUT, 1.6); HD.curve(X, [t0, [wag * 1.5, -H * (back ? 0.6 : 1.12)], [wag * 2, -H * (back ? 0.28 : 1.2)]], col, 0.8); HD.oval(X, wag * 2, -H * (back ? 0.24 : 1.22), H * 0.06, H * 0.1, '#2a2422', { lw: 0.6 }); }
      else if (sp.tail === 'wag') HD.limb(X, [t0, [wag * 3, -H * (back ? 0.76 : 1.18)], [wag * 5, -H * (back ? 0.6 : 1.3)]], [H * 0.08, H * 0.07, H * 0.04], col, { lw });
      else if (sp.tail === 'thin') { HD.curve(X, [t0, [wag * 2, -H * (back ? 0.7 : 1.1)], [wag * 1 + 1, -H * (back ? 0.5 : 1.18)]], OUT, 1.4); HD.curve(X, [t0, [wag * 2, -H * (back ? 0.7 : 1.1)], [wag * 1 + 1, -H * (back ? 0.5 : 1.18)]], dk, 0.7); }
      else HD.oval(X, 0, -H * (back ? 0.86 : 1.0), H * 0.08, H * 0.07, col, { lw }); };
    if (!back) { X.save(); X.translate(0, -H * 0.46); tail(); X.restore(); }
    // body: front view = chest oval with the back rising behind; back view = rump with thighs
    const bodyTop = -H * 1.02, bodyBot = -H * 0.42;
    const nf = Math.round(Math.min(40, (q.fur || 0) * 0.35));
    if (!back) {
      // the back and rump recede up the screen behind the chest
      const backS = [[-W * 0.95, -H * 0.8], [-W * 0.9, -H * 1.12], [-W * 0.72, -H * 1.42], [-W * 0.4, -H * 1.6], [0, -H * 1.64], [W * 0.4, -H * 1.6], [W * 0.72, -H * 1.42], [W * 0.9, -H * 1.12], [W * 0.95, -H * 0.8], [0, -H * 0.66]];
      HD.blob(X, backS, shade(col, -0.1), { lw, li: 0.3, dk: 0.3 });
      HD.clipTo(X, backS, () => {
        HD.curve(X, [[0, -H * 1.6], [0, -H * 0.9]], rgba(shade(col, -0.45), 0.45), 0.6);
        if (q.saddle) HD.oval(X, 0, -H * 1.12, W * 0.55, H * 0.3, rgba(q.saddle, 0.85), { lw: 0, li: 0 });
        if (sp.stripes) for (let i = 0; i < 4; i++) HD.curve(X, [[-W * 0.8, -H * (0.92 + i * 0.12)], [-W * 0.3, -H * (0.98 + i * 0.12)]], sp.stripes, 0.9), HD.curve(X, [[W * 0.8, -H * (0.92 + i * 0.12)], [W * 0.3, -H * (0.98 + i * 0.12)]], sp.stripes, 0.9);
        if (sp.spots) { D.ell(X, W * 0.35, -H * 1.12, W * 0.32, H * 0.1, sp.spots, null); D.ell(X, -W * 0.5, -H * 0.96, W * 0.25, H * 0.08, sp.spots, null); }
        if (nf) fur(X, 0, -H * 1.2, W, H * 0.45, nf, rgba(shade(col, -0.45), 0.6), 1);
      });
      if (sp.spikes) for (let i = 0; i < 4; i++) spike(X, (i - 1.5) * W * 0.4, -H * 1.02, -Math.PI / 2 + (i - 1.5) * 0.3, H * 0.2, H * 0.1, '#e6dcc0');
      if (sp.crest) for (let i = 0; i < 7; i++) HD.pfill(X, [[(i - 3) * W * 0.18 - 0.6, -H * 0.98], [(i - 3) * W * 0.2, -H * 1.14 - (i % 2) * H * 0.04], [(i - 3) * W * 0.18 + 0.6, -H * 0.98]], sp.crest);
      HD.oval(X, 0, -H * 0.7, W, H * 0.33, col, { lw: lw * 1.1, li: 0.3 });
      HD.clipTo(X, [[-W, -H * 0.7], [0, -H * 1.03], [W, -H * 0.7], [0, -H * 0.37]], () => {
        HD.oval(X, 0, -H * 0.58, W * 0.55, H * 0.2, belly, { lw: 0, li: 0.15 });
        if (sp.stripes) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) HD.curve(X, [[s * W * (0.95 - i * 0.12), -H * (0.8 - i * 0.12)], [s * W * (0.7 - i * 0.1), -H * (0.72 - i * 0.12)], [s * W * (0.6 - i * 0.1), -H * (0.6 - i * 0.1)]], sp.stripes, 0.9);
        if (sp.spots) { D.ell(X, -W * 0.6, -H * 0.82, W * 0.35, H * 0.12, sp.spots, null); D.ell(X, W * 0.7, -H * 0.62, W * 0.25, H * 0.1, sp.spots, null); }
        if (nf) fur(X, 0, -H * 0.72, W, H * 0.3, nf, rgba(shade(col, -0.45), 0.55), 3);
        if (sp.ribs) for (let i = 0; i < 3; i++) for (const s of [-1, 1]) HD.curve(X, [[s * W * 0.2, -H * (0.8 - i * 0.1)], [s * W * 0.6, -H * (0.76 - i * 0.1)], [s * W * 0.8, -H * (0.68 - i * 0.1)]], rgba('#5a2a2a', 0.7), 0.6);
      });
      if (sp.collar) { HD.curve(X, [[-W * 0.55, -H * 0.86], [0, -H * 0.78], [W * 0.55, -H * 0.86]], OUT, 2.4); HD.curve(X, [[-W * 0.55, -H * 0.86], [0, -H * 0.78], [W * 0.55, -H * 0.86]], sp.collar, 1.4); HD.oval(X, 0, -H * 0.74, 0.9, 0.9, '#e8c040', { lw: 0.5 }); }
    } else {
      const backR = [[-W * 0.95, -H * 0.8], [-W * 0.88, -H * 1.1], [-W * 0.7, -H * 1.32], [-W * 0.38, -H * 1.44], [0, -H * 1.46], [W * 0.38, -H * 1.44], [W * 0.7, -H * 1.32], [W * 0.88, -H * 1.1], [W * 0.95, -H * 0.8], [0, -H * 0.7]];
      HD.blob(X, backR, shade(col, -0.1), { lw, li: 0.3, dk: 0.3 }); // back and shoulders beyond the rump
      HD.clipTo(X, backR, () => { HD.curve(X, [[0, -H * 1.44], [0, -H * 0.9]], rgba(shade(col, -0.45), 0.45), 0.6); if (nf) fur(X, 0, -H * 1.12, W * 0.9, H * 0.36, nf, rgba(shade(col, -0.45), 0.6), 7); });
      if (q.saddle) HD.oval(X, 0, -H * 1.06, W * 0.5, H * 0.18, rgba(q.saddle, 0.85), { lw: 0, li: 0 });
      if (sp.spikes) for (let i = 0; i < 4; i++) spike(X, (i - 1.5) * W * 0.4, -H * 1.06, -Math.PI / 2 + (i - 1.5) * 0.3, H * 0.2, H * 0.1, '#e6dcc0');
      if (sp.crest) for (let i = 0; i < 7; i++) HD.pfill(X, [[(i - 3) * W * 0.16 - 0.6, -H * 1.02], [(i - 3) * W * 0.18, -H * 1.16 - (i % 2) * H * 0.04], [(i - 3) * W * 0.16 + 0.6, -H * 1.02]], sp.crest);
      // head peeking over the shoulders (drawn before the rump)
      headBack(X, q, sp, H, W, lw, -H * 1.46);
      HD.oval(X, 0, -H * 0.68, W * 1.02, H * 0.34, col, { lw: lw * 1.1, li: 0.3 });
      HD.clipTo(X, [[-W * 1.02, -H * 0.68], [0, -H * 1.02], [W * 1.02, -H * 0.68], [0, -H * 0.34]], () => {
        HD.curve(X, [[0, -H * 0.96], [0, -H * 0.5]], rgba(shade(col, -0.45), 0.6), 0.6);
        for (const s of [-1, 1]) HD.oval(X, s * W * 0.5, -H * 0.62, W * 0.42, H * 0.22, shade(col, 0.1), { lw: 0, li: 0.3 });
        if (sp.stripes) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) HD.curve(X, [[s * W * (0.2 + i * 0.25), -H * 0.98], [s * W * (0.3 + i * 0.25), -H * 0.8], [s * W * (0.24 + i * 0.25), -H * 0.66]], sp.stripes, 0.9);
        if (sp.spots) { D.ell(X, W * 0.4, -H * 0.8, W * 0.38, H * 0.14, sp.spots, null); D.ell(X, -W * 0.65, -H * 0.56, W * 0.22, H * 0.1, sp.spots, null); }
        if (q.saddle) HD.oval(X, 0, -H * 1, W * 0.7, H * 0.14, rgba(q.saddle, 0.85), { lw: 0, li: 0 });
        if (nf) fur(X, 0, -H * 0.7, W, H * 0.32, nf, rgba(shade(col, -0.45), 0.55), 5);
      });
      if (sp.udder) { HD.oval(X, 0, -H * 0.4, W * 0.3, H * 0.09, '#e8a8a0', { lw: 0.7, li: 0.3 }); }
      tail();
    }
    X.restore();
    // near pair of legs (and rearing paws for the bear)
    if (!sit) for (const s of [-1, 1]) {
      if (rearUp > 0.3 && !back) continue;
      leg(s * W * 0.58, nearTop + bob, 0, lw2 * (back ? 1.15 : 1.05), legC, ph(s > 0 ? 0 : Math.PI), sp.claws && !back);
    }
    else for (const s of [-1, 1]) { HD.oval(X, s * W * 0.8, -H * 0.28, W * 0.38, H * 0.2, col, { lw, li: 0.3 }); leg(s * W * 0.4, -H * 0.52, 0, lw2, legC, 0, false); }
    if (!back) {
      X.save(); X.translate(0, bob - rearUp * H * 0.35);
      if (rearUp > 0.3) for (const s of [-1, 1]) { const pw = [s * W * 0.9, -H * (0.9 + rearUp * 0.2)]; HD.limb(X, [[s * W * 0.5, -H * 0.66], pw], [lw2 * 1.3, lw2 * 1.1], legC, { lw }); HD.oval(X, pw[0], pw[1], lw2 * 1.2, lw2, paw, { lw: lw * 0.8 }); for (const k of [-1, 0, 1]) HD.pfill(X, [[pw[0] + k - 0.3, pw[1] - lw2 * 0.8], [pw[0] + k + 0.3, pw[1] - lw2 * 0.8], [pw[0] + k * 1.3, pw[1] - lw2 * 1.8]], '#efe6d0'); }
      headFront(X, q, sp, H, W, lw, -H * (1.0 - lunge * 0.12), att ? [0.3, 0.6, 1, 0.5][fi] : 0, lunge, key);
      X.restore();
    }
    // feet planted on legs that are rearing: hind legs for the bear
    if (rearUp > 0.3 && !back) for (const s of [-1, 1]) leg(s * W * 0.5, -H * 0.4, 0, lw2 * 1.2, legC, 0, false);
  }
  function ears(X, sp, col, hr, hy, back, lw) {
    const inner = back ? shade(col, -0.1) : '#e0a8a0';
    for (const s of [-1, 1]) {
      if (sp.ear === 'point') { HD.blob(X, [[s * hr * 0.25, hy - hr * 0.6], [s * hr * 0.85, hy - hr * 1.55], [s * hr * 0.95, hy - hr * 0.45]], col, { lw }); if (!back) HD.pfill(X, [[s * hr * 0.42, hy - hr * 0.65], [s * hr * 0.82, hy - hr * 1.3], [s * hr * 0.82, hy - hr * 0.6]], inner); }
      else if (sp.ear === 'round') { HD.oval(X, s * hr * 0.78, hy - hr * 0.78, hr * 0.36, hr * 0.34, col, { lw }); if (!back) D.ell(X, s * hr * 0.78, hy - hr * 0.74, hr * 0.18, hr * 0.17, inner, null); }
      else if (sp.ear === 'small') { HD.blob(X, [[s * hr * 0.4, hy - hr * 0.7], [s * hr * 0.95, hy - hr * 1.2], [s * hr * 0.95, hy - hr * 0.5]], col, { lw }); }
      else if (sp.ear === 'torn') { HD.blob(X, [[s * hr * 0.3, hy - hr * 0.7], [s * hr * 0.7, hy - hr * 1.4], [s * hr * 0.8, hy - hr * 1.1], [s * hr * 1.0, hy - hr * 1.3], [s * hr * 0.95, hy - hr * 0.4]], col, { lw }); }
      else if (sp.ear === 'flop') { HD.blob(X, [[s * hr * 0.55, hy - hr * 0.8], [s * hr * 1.15, hy - hr * 0.6], [s * hr * 1.2, hy + hr * 0.3], [s * hr * 0.9, hy + hr * 0.45], [s * hr * 0.75, hy - hr * 0.2]], shade(col, -0.18), { lw }); }
      else if (sp.ear === 'side') { HD.blob(X, [[s * hr * 0.8, hy - hr * 0.5], [s * hr * 1.55, hy - hr * 0.55], [s * hr * 1.5, hy - hr * 0.2], [s * hr * 0.8, hy - hr * 0.1]], col, { lw }); if (!back) D.ell(X, s * hr * 1.2, hy - hr * 0.35, hr * 0.22, hr * 0.08, inner, null); }
    }
    if (sp.horns) for (const s of [-1, 1]) HD.limb(X, [[s * hr * 0.5, hy - hr * 0.8], [s * hr * 1.0, hy - hr * 1.2], [s * hr * 1.0, hy - hr * 1.6]], [hr * 0.18, hr * 0.13, hr * 0.05], '#efe2c4', { lw: lw * 0.8 });
  }
  function headFront(X, q, sp, H, W, lw, hy, jaw, lunge, key) {
    const hr = H * 0.4 * sp.s * (q.headS || 1) * (1 + lunge * 0.12), col = q.col, muz = q.muzzle || q.belly || shade(col, 0.2);
    ears(X, sp, col, hr, hy, false, lw);
    HD.oval(X, 0, hy, hr, hr * 0.92, col, { lw: lw * 1.05, li: 0.32 });
    if (sp.stripes) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) HD.curve(X, [[s * hr * 0.95, hy - hr * (0.1 - i * 0.3)], [s * hr * 0.6, hy - hr * (0.05 - i * 0.3)]], sp.stripes, 0.8); for (let i = 0; i < 3; i++) HD.curve(X, [[-hr * 0.15 + i * hr * 0.15, hy - hr * 0.9], [-hr * 0.1 + i * hr * 0.1, hy - hr * 0.55]], sp.stripes, 0.7); }
    if (sp.cheek) for (const s of [-1, 1]) HD.oval(X, s * hr * 0.45, hy + hr * 0.35, hr * 0.42, hr * 0.32, sp.cheek, { lw: 0, li: 0.1 });
    if (q.saddle) HD.pfill(X, [[-hr * 0.22, hy - hr * 0.88], [hr * 0.22, hy - hr * 0.88], [hr * 0.1, hy - hr * 0.3], [-hr * 0.1, hy - hr * 0.3]], rgba(q.saddle, 0.7));
    if (key === 'wolf') for (const s of [-1, 1]) { HD.blob(X, [[s * hr * 0.75, hy - hr * 0.1], [s * hr * 1.25, hy + hr * 0.25], [s * hr * 0.95, hy + hr * 0.4], [s * hr * 1.15, hy + hr * 0.62], [s * hr * 0.55, hy + hr * 0.7]], shade(col, 0.12), { lw: lw * 0.8, li: 0.2 }); }
    // eyes
    const ey = hy - hr * 0.12, ex = hr * 0.4;
    const eyePts = sp.eyes3 ? [[-ex, ey], [ex, ey], [0, ey - hr * 0.38]] : [[-ex, ey], [ex, ey]];
    for (const [x, y] of eyePts) { D.ell(X, x, y, hr * 0.16, hr * 0.15, '#fff8e8', null); D.ell(X, x, y, hr * 0.12, hr * 0.13, sp.eye, null); if (sp.slit) D.ell(X, x, y, hr * 0.03, hr * 0.11, '#111', null); else D.ell(X, x, y, hr * 0.06, hr * 0.07, '#111', null); D.ell(X, x - hr * 0.04, y - hr * 0.05, hr * 0.035, hr * 0.035, '#fff', null); D.ell(X, x, y, hr * 0.16, hr * 0.15, null, OUT, 0.45); }
    // muzzle and nose; open jaw on attack
    const longM = key === 'wolf' || key === 'mutdog' || key === 'dog', my = hy + hr * (longM ? 0.5 : 0.42), mr = hr * (sp.snout ? 0.48 : longM ? 0.5 : 0.42);
    if (jaw > 0.2) { HD.blob(X, [[-mr * 0.75, my + mr * 0.3], [mr * 0.75, my + mr * 0.3], [mr * 0.5, my + mr * (0.6 + jaw)], [-mr * 0.5, my + mr * (0.6 + jaw)]], '#4a1010', { lw: lw * 0.7, li: 0 }); for (const s of [-1, 1]) HD.pfill(X, [[s * mr * 0.55 - 0.3, my + mr * 0.35], [s * mr * 0.55 + 0.3, my + mr * 0.35], [s * mr * 0.5, my + mr * 0.85]], '#f2ead6'); }
    HD.oval(X, 0, my, mr, mr * 0.7, sp.snout ? sp.nose : muz, { lw: lw * 0.85, li: 0.3 });
    if (sp.snout) { for (const s of [-1, 1]) D.ell(X, s * mr * 0.35, my + mr * 0.05, mr * 0.13, mr * 0.18, '#2a1410', null); }
    else { HD.blob(X, [[-mr * 0.4, my - mr * 0.3], [mr * 0.4, my - mr * 0.3], [0, my + mr * 0.15]], sp.nose, { lw: 0.5, li: 0.4 }); HD.curve(X, [[0, my + mr * 0.15], [0, my + mr * 0.4]], OUT, 0.5); HD.curve(X, [[-mr * 0.4, my + mr * 0.5], [0, my + mr * 0.4], [mr * 0.4, my + mr * 0.5]], OUT, 0.5); }
    if (sp.tusks) for (const s of [-1, 1]) HD.limb(X, [[s * mr * 0.75, my + mr * 0.2], [s * mr * 1.05, my - mr * 0.3], [s * mr * 0.95, my - mr * 0.7]], [mr * 0.18, mr * 0.12, mr * 0.04], '#f2ead6', { lw: 0.6 });
  }
  function headBack(X, q, sp, H, W, lw, hy) {
    const hr = H * 0.38 * sp.s * (q.headS || 1), col = q.col;
    ears(X, sp, col, hr, hy, true, lw);
    HD.oval(X, 0, hy, hr, hr * 0.85, shade(col, -0.06), { lw: lw * 1.05, li: 0.3 });
    if (q.saddle) HD.pfill(X, [[-hr * 0.25, hy - hr * 0.8], [hr * 0.25, hy - hr * 0.8], [hr * 0.15, hy + hr * 0.6], [-hr * 0.15, hy + hr * 0.6]], rgba(q.saddle, 0.6));
    if (sp.stripes) for (let i = 0; i < 3; i++) HD.curve(X, [[-hr * 0.5 + i * hr * 0.5, hy - hr * 0.8], [-hr * 0.4 + i * hr * 0.4, hy - hr * 0.2]], sp.stripes, 0.7);
    if (sp.collar) { HD.curve(X, [[-hr * 0.8, hy + hr * 0.6], [0, hy + hr * 0.8], [hr * 0.8, hy + hr * 0.6]], OUT, 2.2); HD.curve(X, [[-hr * 0.8, hy + hr * 0.6], [0, hy + hr * 0.8], [hr * 0.8, hy + hr * 0.6]], sp.collar, 1.3); }
  }
  for (const key of Object.keys(SP)) {
    if (!CHARS[key] || !CHARS[key].q) continue;
    const def = CHARS[key], bw = def.box ? def.box[0] : 60, bh = def.box ? def.box[1] : 40;
    const anims = Object.assign({}, ANIMS, (key === 'dog' || key === 'cat') ? { sit: 4 } : {});
    const box = { W: bw, H: Math.ceil(bh * 1.25), ax: bw / 2, ay: Math.ceil(bh * 1.25) - 2 };
    HD.drawers[key] = (k) => HD.bake(k, box, anims, (X, a, f, d) => d === 'side' ? beast(X, CHARS[k].q, a, f) : quadFB(X, k, a, f, d === 'up'));
  }
})();
