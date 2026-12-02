'use strict';
// ===== HD monsters (v1.18 art pass): dinosaur, skeleton, aliens and the hive overlord in all four directions =====
// Same detail level as the player: outline, base colour, top-left light, bottom-right shade, highlights, expressive eyes,
// 4-frame idle, 6-frame walk, 4-frame attack. Sizes stay close to the old art so hit boxes and HP bars still line up.
(() => {
  const T2 = Math.PI * 2;
  const rot = (p, a, o = [0, 0]) => { const c = Math.cos(a), s = Math.sin(a), x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; };
  const add = (p, d) => [p[0] + d[0], p[1] + d[1]];
  // ======================= DINOSAUR =======================
  const DC = { hide: '#5f9c3c', hideD: '#3f6e2a', belly: '#e0d69c', stripe: '#2c5220', plate: '#d9822f', eye: '#f2c230', mouth: '#7a2424', tongue: '#c85a5a', tooth: '#f6f0dc', claw: '#efe4c8' };
  function dinoTeeth(X, x0, x1, y, dir, n, sz = 1.2) { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n); HD.pfill(X, [[x - sz * 0.55, y], [x + sz * 0.55, y], [x, y + dir * sz * 1.5]], DC.tooth); } }
  function dinoLegSide(X, hip, ph, walk, col, far) {
    const s = walk ? 0.42 * Math.sin(ph) : 0, L = walk ? Math.max(0, Math.cos(ph)) * 4 : 0;
    let knee = add(hip, rot([5.5, 11.5], s)), ank = add(hip, rot([1.2, 19.5], s)), toe = add(hip, rot([6.5, 26.6], s));
    knee[1] -= L * 0.35; ank[1] -= L; ank[0] += L * 0.5; toe[1] -= L * 1.1; toe[0] += L * 0.2;
    HD.limb(X, [ank, [toe[0] - 1, toe[1] - 0.6]], [4, 3], col, { lw: 1 });
    HD.limb(X, [knee, ank], [6.4, 4.2], col, { lw: 1 });
    for (const k of [-1, 0, 1]) { const tp = [toe[0] + 1.6 + k * 0.4, toe[1] + 0.1 + k * 0.5]; HD.limb(X, [[toe[0] - 0.6, toe[1] - 0.6], tp], [2.2, 1.6], col, { lw: 0.8 }); HD.pfill(X, [[tp[0], tp[1] - 0.9], [tp[0] + 1.8, tp[1] + 0.4], [tp[0], tp[1] + 0.6]], far ? shade(DC.claw, -0.3) : DC.claw); }
    HD.blob(X, [add(hip, [-6.5, -3]), add(hip, [2, -6]), add(hip, [8, -1]), add(knee, [2.6, 0.5]), add(knee, [-1.6, 2.2]), add(hip, [-6, 5])], col, { lw: 1.05, li: 0.3 });
    if (!far) { HD.hi(X, [add(hip, [-3, -4]), add(hip, [3, -4.6])], 0.7, 0.32); HD.lo(X, [add(knee, [-1, 1]), add(hip, [-4, 4])], 0.6, 0.25); }
  }
  function dinoSide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2;
    const fi = Math.floor(f * 4) % 4, lunge = att ? [0, -1.5, 4, 1.5][fi] : 0, jaw = att ? [0.12, 0.62, 0.78, 0.2][fi] : anim === 'idle' ? 0.05 + Math.max(0, Math.sin(p)) * 0.06 : 0.08;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.3 : Math.sin(p) * 0.3, sway = Math.sin(p + 1) * (walk ? 2.4 : 1.4);
    const hide = DC.hide, far = shade(hide, -0.24);
    dinoLegSide(X, [-3, -27 + bob], p + Math.PI, walk, far, true);
    X.save(); X.translate(lunge * 0.5, bob);
    // tail
    const tail = [[-10, -31], [-23, -31], [-35, -27.5 + sway * 0.3], [-46, -21 + sway]];
    HD.limb(X, tail, [14, 9.5, 5.4, 1.4], hide, { lw: 1.15, li: 0.3 });
    const tpoly = HD.tube(tail, [14, 9.5, 5.4, 1.4]);
    HD.clipTo(X, tpoly, () => { HD.fill(X, [[-14, -27], [-30, -25.5], [-44, -21 + sway], [-30, -21], [-12, -23]], rgba(DC.belly, 0.75)); for (const x of [-18, -27, -35]) HD.curve(X, [[x + 1.5, -38], [x - 0.5, -31], [x + 0.8, -27]], rgba(DC.stripe, 0.75), 1.3); });
    // body
    const body = [[-17, -33.5], [-7, -38.6], [5, -38], [12.5, -36], [17.5, -30.5], [15.4, -22], [6, -17.6], [-6, -18.4], [-14, -23], [-18.4, -28.6]];
    HD.blob(X, body, hide, { lw: 1.2, li: 0.3, dk: 0.42 });
    HD.clipTo(X, body, () => {
      HD.fill(X, [[-12, -21], [0, -24.5], [14, -27.5], [17, -20], [6, -16], [-10, -18]], DC.belly);
      for (let i = 0; i < 5; i++) HD.curve(X, [[-4 + i * 3.4, -25.6 + i * 0.5], [-3 + i * 3.4, -18.5]], rgba(shade(DC.belly, -0.3), 0.6), 0.45);
      for (const x of [-12, -5, 2, 9]) HD.curve(X, [[x + 1.4, -40], [x - 0.4, -34], [x + 0.8, -29.5]], rgba(DC.stripe, 0.8), 1.5);
      for (const [x, y] of [[-9, -31], [-2, -33], [5, -32], [-13, -27]]) D.ell(X, x, y, 0.7, 0.5, 'rgba(255,255,220,0.25)', null);
    });
    // dorsal plates
    for (let i = 0; i < 7; i++) { const t = i / 6, x = lerp(12, -36, t), y = lerp(-38.4, -29, t) - Math.sin(t * Math.PI) * 1.6 + (t > 0.6 ? sway * 0.25 * (t - 0.6) * 2.5 : 0), h = 3.6 - t * 1.6;
      HD.blob(X, [[x - 1.8, y + 1], [x - 0.4, y - h], [x + 1.8, y + 1]], DC.plate, { lw: 0.75, li: 0.35 }); }
    // tiny arms
    HD.limb(X, [[11, -28], [15.2, -24.6], [18.6, -25.6]], [3.2, 2.4, 1.8], shade(hide, -0.08), { lw: 0.9 });
    for (const k of [0, 1]) HD.pfill(X, [[18.4, -25.6 + k * 1.2], [20.2, -24.6 + k * 1.4], [18.6, -24.6 + k * 1.2]], DC.claw);
    // neck + head
    X.save(); X.translate(lunge * 0.6, att ? fi === 2 ? 2 : 0 : 0);
    HD.limb(X, [[9, -33], [15.5, -39.5], [19.5, -42]], [11, 10, 9], hide, { lw: 1.1 });
    const piv = [19.5, -40.4];
    const jawPts = [[17, -40.6], [26, -40.2], [35, -40.9], [33.4, -37.4], [25, -35.2], [17.4, -36.6]].map(q => rot(q, jaw, piv));
    // mouth interior + lower jaw
    if (jaw > 0.15) HD.pfill(X, [[18.5, -41], [36, -41.6], ...jawPts.slice(1, 3).reverse()], DC.mouth);
    HD.blob(X, jawPts, shade(hide, -0.06), { lw: 1, li: 0.25 });
    HD.clipTo(X, jawPts, () => HD.fill(X, [rot([18, -37], jaw, piv), rot([33, -38.6], jaw, piv), rot([33, -35], jaw, piv), rot([18, -34], jaw, piv)], rgba(DC.belly, 0.8)));
    { const a = rot([24, -40.2], jaw, piv), b = rot([34, -40.8], jaw, piv); for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t); HD.pfill(X, [rot([x - 0.6, y + 0.1], 0), [x + 0.6, y + 0.1], [x, y - 1.5]], DC.tooth); } }
    if (jaw > 0.4) HD.curve(X, [rot([22, -38.6], jaw, piv), rot([28, -38], jaw, piv)], DC.tongue, 1.4);
    const skull = [[14.5, -45.6], [18.6, -51], [26.4, -52.4], [34, -49.6], [38.6, -45.6], [37.8, -41.6], [26, -40.4], [17.4, -39.8]];
    HD.blob(X, skull, hide, { lw: 1.15, li: 0.32 });
    HD.clipTo(X, skull, () => { for (const x of [17.5, 21]) HD.curve(X, [[x + 1, -53], [x - 0.6, -46]], rgba(DC.stripe, 0.75), 1.3); HD.fill(X, [[26, -42.4], [37, -43.6], [38, -41], [26, -40]], rgba(DC.belly, 0.4)); });
    dinoTeeth(X, 24.4, 37, -41.2, 1, 6, 1.15);
    HD.eye(X, 25.6, -47.4, 1.75, 1.6, DC.eye, { look: 1, ir: 0.86, pr: 0.22, slit: 1, brow: false, lw: 0.55, lid: anim === 'idle' && fi === 3 ? 1.6 : 0.42, lidCol: shade(hide, -0.1) });
    HD.curve(X, [[23, -49.2], [26, -50.6], [28.6, -49.4]], OUT, 1.05);
    D.ell(X, 35.6, -47.2, 0.75, 0.5, '#122008', null, 0, 0.3);
    HD.hi(X, [[19, -50], [26, -51.4], [32, -49.4]], 0.7, 0.35);
    for (const [x, y] of [[30, -46], [32, -45], [29, -44.4]]) D.ell(X, x, y, 0.45, 0.35, rgba(DC.stripe, 0.6), null);
    X.restore();
    X.restore();
    dinoLegSide(X, [-6, -27 + bob], p, walk, hide, false);
  }
  function dinoFront(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const open = att ? [0.1, 0.65, 1, 0.3][fi] : anim === 'idle' ? Math.max(0, Math.sin(p)) * 0.12 : 0.06;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.3 : Math.sin(p) * 0.3, sway = Math.sin(p + 1) * (walk ? 4 : 2.4);
    const hide = DC.hide, far = shade(hide, -0.22);
    // tail behind, sweeping to one side
    HD.limb(X, [[2, -26], [12 + sway * 0.3, -24], [21 + sway, -18], [27 + sway * 1.2, -12]], [11, 8, 4.6, 1.4], far, { lw: 1.1 });
    for (let i = 0; i < 4; i++) { const t = i / 3, x = lerp(9, 24 + sway, t), y = lerp(-29, -17, t); HD.blob(X, [[x - 1.2, y + 1], [x + 0.4, y - 2.6 + t], [x + 1.6, y + 1]], shade(DC.plate, -0.2), { lw: 0.7 }); }
    // legs
    for (const s of [-1, 1]) {
      const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 3.4 : 0, hx = s * 8;
      const knee = [s * 9.6, -13 - l * 0.5 + bob * 0.5], foot = [s * 9.2, -1.2 - l];
      HD.limb(X, [knee, foot], [5.6, 4.2], hide, { lw: 1 });
      for (const k of [-1, 0, 1]) { const tp = [foot[0] + k * 2.2, foot[1] + 1.4]; HD.limb(X, [[foot[0] + k * 1.2, foot[1] - 0.4], tp], [2.4, 2], hide, { lw: 0.8 }); HD.pfill(X, [[tp[0] - 0.9, tp[1] - 0.2], [tp[0] + 0.9, tp[1] - 0.2], [tp[0], tp[1] + 1.4]], DC.claw); }
      HD.oval(X, hx, -21 + bob - l * 0.4, 6.6, 8.2, hide, { lw: 1.1, li: 0.32, rot: s * 0.15 });
    }
    X.save(); X.translate(0, bob);
    const body = [[-11.4, -39], [0, -42], [11.4, -39], [13.6, -27], [9.6, -15.6], [0, -13.6], [-9.6, -15.6], [-13.6, -27]];
    HD.blob(X, body, hide, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, body, () => { HD.fill(X, [[-6.4, -36], [6.4, -36], [7.6, -24], [5, -15], [0, -14], [-5, -15], [-7.6, -24]], DC.belly); for (let i = 0; i < 6; i++) HD.curve(X, [[-6.4 + i * 0.1, -33 + i * 3.2], [0, -32.2 + i * 3.2], [6.4 - i * 0.1, -33 + i * 3.2]], rgba(shade(DC.belly, -0.3), 0.55), 0.5);
      for (const s of [-1, 1]) for (const y of [-36, -29, -22]) HD.curve(X, [[s * 13, y - 1], [s * 9.4, y + 0.6]], rgba(DC.stripe, 0.8), 1.4); });
    for (const s of [-1, 1]) { HD.limb(X, [[s * 10, -31], [s * 11.6, -26], [s * 9.4, -23.6]], [3.2, 2.4, 1.8], shade(hide, -0.06), { lw: 0.9 }); for (const k of [-1, 1]) HD.pfill(X, [[s * 9.4 + k * 0.7, -23.8], [s * 9.4 + k * 1, -22], [s * 9.4 + k * 0.2, -23.4]], DC.claw); }
    // head (snout toward the camera)
    X.save(); X.translate(0, att ? [0, -1, 2.5, 0.5][fi] : 0);
    for (let i = 0; i < 3; i++) HD.blob(X, [[-1.6, -54.6 + i * 2], [0, -58.6 + i * 2.2], [1.6, -54.6 + i * 2]], DC.plate, { lw: 0.7 });
    const skull = [[-9.4, -50.4], [-5.2, -56], [5.2, -56], [9.4, -50.4], [10.4, -44.6], [8, -40.4], [0, -39], [-8, -40.4], [-10.4, -44.6]];
    HD.blob(X, skull, hide, { lw: 1.2, li: 0.32 });
    HD.clipTo(X, skull, () => { for (const s of [-1, 1]) HD.curve(X, [[s * 3, -57], [s * 2.2, -51.4]], rgba(DC.stripe, 0.8), 1.3); HD.curve(X, [[0, -57], [0, -52]], rgba(DC.stripe, 0.8), 1.2); });
    const my = -42.2, mo = open * 6;
    if (open > 0.2) {
      HD.blob(X, [[-7.4, my], [7.4, my], [6.4, my + mo * 0.7], [0, my + mo + 0.8], [-6.4, my + mo * 0.7]], DC.mouth, { lw: 0.9, li: 0.05 });
      HD.fill(X, [[-3.4, my + mo * 0.55], [3.4, my + mo * 0.55], [2.4, my + mo + 0.2], [-2.4, my + mo + 0.2]], DC.tongue);
      dinoTeeth(X, -6.6, 6.6, my, 1, 7, 1.15); dinoTeeth(X, -5.6, 5.6, my + mo + 0.4, -1, 6, 1);
      HD.blob(X, [[-8, my + mo * 0.6], [8, my + mo * 0.6], [6, my + mo + 2.6], [0, my + mo + 3.6], [-6, my + mo + 2.6]], shade(hide, -0.05), { lw: 1, li: 0.2 });
      HD.clipTo(X, [[-8, my + mo * 0.6], [8, my + mo * 0.6], [6, my + mo + 2.6], [0, my + mo + 3.6], [-6, my + mo + 2.6]], () => D.rr(X, -8, my + mo + 1.2, 16, 4, 0, rgba(DC.belly, 0.7), null));
    } else {
      HD.curve(X, [[-7.6, my - 0.4], [-3, my + 0.4], [0, my + 0.1], [3, my + 0.4], [7.6, my - 0.4]], OUT, 0.75);
      dinoTeeth(X, -6.4, 6.4, my + 0.1, 1, 7, 0.95);
      HD.fill(X, [[-6, my + 1.2], [6, my + 1.2], [3, my + 2.8], [-3, my + 2.8]], rgba(DC.belly, 0.55));
    }
    for (const s of [-1, 1]) D.ell(X, s * 2.1, -46.2, 0.8, 0.55, '#122008', null, 0, s * 0.4);
    const blink = anim === 'idle' && fi === 3;
    for (const s of [-1, 1]) { HD.eye(X, s * 6.6, -50, 1.8, 1.75, DC.eye, { look: -s * 0.3, ir: 0.86, pr: 0.22, slit: 1, brow: false, lw: 0.55, lid: blink ? 1.6 : 0.45, lidCol: shade(hide, -0.1) }); HD.curve(X, [[s * 4.2, -51.4], [s * 6.6, -53], [s * 9, -52]], OUT, 1.05); }
    HD.hi(X, [[-5, -54.6], [0, -55.4], [4, -54.8]], 0.7, 0.35);
    X.restore();
    X.restore();
  }
  function dinoBack(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1.3 : Math.sin(p) * 0.3, sway = Math.sin(p + 1) * (walk ? 4 : 2.4);
    const hide = DC.hide;
    for (const s of [-1, 1]) HD.limb(X, [[s * 10, -31 + bob], [s * 12.6, -27 + bob]], [3, 2.2], shade(hide, -0.2), { lw: 0.9 });
    for (const s of [-1, 1]) {
      const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 3.4 : 0, hx = s * 8;
      const knee = [s * 9.4, -12.6 - l * 0.5 + bob * 0.5], foot = [s * 9.4, -1 - l];
      HD.limb(X, [knee, foot], [5.8, 4.4], hide, { lw: 1 }); HD.rbox(X, foot[0] - 2.8, foot[1] - 1.6, 5.6, 2.4, 1.1, shade(hide, -0.15), { lw: 0.8 });
      HD.oval(X, hx, -21 + bob - l * 0.4, 6.8, 8.4, hide, { lw: 1.1, li: 0.32, rot: s * 0.15 });
    }
    X.save(); X.translate(0, bob);
    X.save(); X.translate(0, att ? [0, -1, 2.5, 0.5][fi] : 0);
    const skull = [[-8.6, -48], [-5, -55.6], [5, -55.6], [8.6, -48], [7, -41], [0, -39.6], [-7, -41]];
    HD.blob(X, skull, hide, { lw: 1.2, li: 0.32 });
    HD.clipTo(X, skull, () => { for (const s of [-1, 1]) HD.curve(X, [[s * 6, -54], [s * 4.6, -44]], rgba(DC.stripe, 0.8), 1.4); });
    X.restore();
    const body = [[-11.4, -40.6], [0, -43], [11.4, -40.6], [13.6, -28], [10, -16.4], [0, -15], [-10, -16.4], [-13.6, -28]];
    HD.blob(X, body, hide, { lw: 1.2, li: 0.3 });
    HD.clipTo(X, body, () => { for (const y of [-38, -32, -26, -20]) HD.curve(X, [[-12, y - 2], [-5, y + 1], [0, y + 1.6], [5, y + 1], [12, y - 2]], rgba(DC.stripe, 0.85), 1.6); HD.hi(X, [[-8, -39.6], [-3, -41.4]], 1, 0.3); });
    for (let i = 0; i < 6; i++) { const y = lerp(-46, -20, i / 5), h = 3.4 - i * 0.25; HD.blob(X, [[-1.9, y + 1.2], [0, y - h], [1.9, y + 1.2]], DC.plate, { lw: 0.75, li: 0.35 }); }
    // tail toward the camera
    const tail = [[0, -24], [1.6, -14], [5 + sway * 0.5, -5], [11 + sway, -0.6]];
    HD.limb(X, tail, [12, 9.6, 6, 2], hide, { lw: 1.15, li: 0.3 });
    HD.clipTo(X, HD.tube(tail, [12, 9.6, 6, 2]), () => { for (const t of [0.25, 0.5, 0.72]) { const a = [lerp(0, 8 + sway, t), lerp(-24, -3, t)]; HD.curve(X, [[a[0] - 7, a[1] - 1], [a[0], a[1] + 1], [a[0] + 7, a[1] - 1]], rgba(DC.stripe, 0.8), 1.3); } });
    for (let i = 0; i < 3; i++) { const t = 0.2 + i * 0.25, x = lerp(0.6, 8 + sway * 0.9, t), y = lerp(-22, -3, t); HD.blob(X, [[x - 1.5, y + 1], [x, y - 2.6], [x + 1.5, y + 1]], DC.plate, { lw: 0.7 }); }
    X.restore();
  }
  function drawDino(X, anim, f, dir) { if (dir === 'side') dinoSide(X, anim, f); else if (dir === 'down') dinoFront(X, anim, f); else dinoBack(X, anim, f); }
  // ======================= SKELETON =======================
  const SC = { bone: '#ece4cb', boneD: '#bfb18d', sock: '#1a1210', glow: '#8ff4d6', rag: '#4c4060', ragD: '#352c44', blade: '#b6b0a2', rust: '#8a5a30', hilt: '#5a3a20', shield: '#7a5634', iron: '#6c6a66' };
  function bone(X, a, b, w, col = SC.bone) {
    const kn = w * 0.62;
    D.ell(X, a[0], a[1], kn + 0.55, kn + 0.55, OUT, null); D.ell(X, b[0], b[1], kn + 0.55, kn + 0.55, OUT, null); D.line(X, [a, b], OUT, w + 1.1);
    D.line(X, [a, b], col, w); D.ell(X, a[0], a[1], kn, kn, col, null); D.ell(X, b[0], b[1], kn, kn, col, null);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, sgn = nx + ny < 0 ? 1 : -1;
    D.line(X, [[a[0] + nx * w * 0.22 * sgn, a[1] + ny * w * 0.22 * sgn], [b[0] + nx * w * 0.22 * sgn, b[1] + ny * w * 0.22 * sgn]], 'rgba(255,252,236,0.55)', w * 0.3);
    D.line(X, [[a[0] - nx * w * 0.3 * sgn, a[1] - ny * w * 0.3 * sgn], [b[0] - nx * w * 0.3 * sgn, b[1] - ny * w * 0.3 * sgn]], 'rgba(90,70,40,0.35)', w * 0.28);
  }
  function sword(X, hand, ang, len = 13) {
    X.save(); X.translate(hand[0], hand[1]); X.rotate(ang);
    HD.poly(X, [[1.6, -1], [len, -0.9], [len + 2, 0], [len, 0.9], [1.6, 1]], SC.blade, { lw: 0.9, li: 0.45 });
    for (const [x, r] of [[5, 0.8], [8.4, 0.6], [11, 0.9]]) D.ell(X, x, 0.2, r, 0.45, rgba(SC.rust, 0.7), null);
    D.line(X, [[2, -0.25], [len, -0.2]], 'rgba(255,255,250,0.5)', 0.35);
    HD.rbox(X, 0.6, -2.4, 1.4, 4.8, 0.5, SC.iron, { lw: 0.6 }); HD.rbox(X, -2.4, -0.7, 3.2, 1.4, 0.5, SC.hilt, { lw: 0.6 }); D.ell(X, -2.8, 0, 0.8, 0.8, SC.iron, OUT, 0.5);
    X.restore();
  }
  function skull(X, view, x, y, jaw) { X.save(); X.translate(x, y + 2); X.scale(1.22, 1.22); skull0(X, view, 0, -2, jaw); X.restore(); }
  function skull0(X, view, x, y, jaw) {
    if (view === 'side') {
      HD.blob(X, [[x - 4.8, y - 1], [x - 3.6, y - 5.2], [x + 1, y - 6], [x + 4.6, y - 3.6], [x + 5.4, y + 0.6], [x + 4.6, y + 2.8], [x + 1.4, y + 3.4], [x - 2.6, y + 2.6]], SC.bone, { lw: 1, li: 0.34 });
      HD.blob(X, [[x + 0.4, y + 2.4 + jaw], [x + 4.8, y + 2.6 + jaw], [x + 4.4, y + 4.4 + jaw], [x + 1.6, y + 4.8 + jaw], [x - 0.4, y + 3.8 + jaw]], SC.boneD, { lw: 0.85 });
      for (let i = 0; i < 4; i++) D.rr(X, x + 1.4 + i * 0.85, y + 2 + (i % 2) * 0.1, 0.65, 1, 0.2, '#f6f0dc', OUT, 0.25);
      D.ell(X, x + 2.4, y - 0.6, 1.5, 1.7, SC.sock, null); HD.glowEye(X, x + 2.6, y - 0.4, 0.55, 0.6, SC.glow, { lw: 0 });
      HD.pfill(X, [[x + 4.6, y + 0.4], [x + 5.2, y + 1.6], [x + 4.2, y + 1.6]], SC.sock);
      HD.ink(X, [[x - 2, y - 4.6], [x - 1, y - 3], [x - 1.8, y - 1.6]], 0.4, 0.7); HD.hi(X, [[x - 3, y - 4], [x + 1, y - 5.2]], 0.6, 0.45);
      return;
    }
    const front = view === 'down';
    HD.oval(X, x, y - 1, 5.6, 5.2, SC.bone, { lw: 1, li: 0.34 });
    if (front) {
      HD.blob(X, [[x - 3.8, y + 2.6 + jaw], [x + 3.8, y + 2.6 + jaw], [x + 3.2, y + 4.6 + jaw], [x, y + 5.4 + jaw], [x - 3.2, y + 4.6 + jaw]], SC.boneD, { lw: 0.85 });
      HD.blob(X, [[x - 4.4, y + 0.6], [x + 4.4, y + 0.6], [x + 3.6, y + 3], [x - 3.6, y + 3]], SC.bone, { lw: 0.85, li: 0.2 });
      for (let i = -2; i <= 2; i++) D.rr(X, x + i * 1.1 - 0.4, y + 2.2, 0.8, 1.1, 0.2, '#f6f0dc', OUT, 0.25);
      for (const s of [-1, 1]) { D.ell(X, x + s * 2.2, y - 0.8, 1.7, 1.9, SC.sock, null); HD.glowEye(X, x + s * 2.2, y - 0.5, 0.6, 0.65, SC.glow, { lw: 0 }); }
      HD.pfill(X, [[x, y + 0.5], [x - 0.8, y + 1.9], [x + 0.8, y + 1.9]], SC.sock);
      HD.ink(X, [[x + 1.4, y - 5.8], [x + 2.2, y - 4.2], [x + 1.4, y - 3.2], [x + 2, y - 2.6]], 0.45, 0.75);
    } else { HD.lo(X, [[x - 3, y + 2.4], [x, y + 3.6], [x + 3, y + 2.4]], 0.6, 0.35); HD.ink(X, [[x - 1, y - 5.6], [x - 1.8, y - 3.6], [x - 1, y - 2.4]], 0.45, 0.7); D.ell(X, x, y + 3.2, 1, 0.8, SC.boneD, OUT, 0.5); }
    HD.hi(X, [[x - 3.6, y - 3.4], [x - 1, y - 5.4]], 0.7, 0.5);
  }
  function ribsFront(X, y0, back) {
    const cage = [[-6, y0], [0, y0 - 1], [6, y0], [6.4, y0 + 5.4], [4, y0 + 8.2], [0, y0 + 7.4], [-4, y0 + 8.2], [-6.4, y0 + 5.4]];
    D.sblob(X, cage, back ? '#2c2420' : '#241c18', OUT, 1);
    for (let i = 0; i < 4; i++) { const y = y0 + 1.2 + i * 1.8, w = 5.8 - i * 0.35; for (const s of [-1, 1]) { HD.curve(X, [[s * 0.6, y], [s * w * 0.8, y - 0.4], [s * w, y + 1.3]], OUT, 1.75); HD.curve(X, [[s * 0.6, y], [s * w * 0.8, y - 0.4], [s * w, y + 1.3]], SC.bone, 1.05); } }
    if (!back) D.line(X, [[0, y0 - 0.6], [0, y0 + 6.4]], SC.bone, 1.4); else for (let i = 0; i < 5; i++) D.rr(X, -0.8, y0 - 0.6 + i * 1.6, 1.6, 1.2, 0.4, SC.bone, OUT, 0.4);
  }
  function skelFrontBack(X, anim, f, back) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1 : Math.sin(p) * 0.25, jaw = walk ? Math.max(0, Math.sin(p * 2)) * 0.8 : att ? [0, 0.4, 1.2, 0.3][fi] : Math.max(0, Math.sin(p)) * 0.4;
    const sw = walk ? Math.sin(p) : 0, sgn = back ? -1 : 1;
    // legs
    for (const s of [-1, 1]) { const l = walk ? Math.max(0, Math.sin(p + (s > 0 ? 0 : Math.PI))) * 2 : 0; const hip = [s * 2.8, -13.6 + bob], knee = [s * 3.2, -7.4 - l * 0.6], ank = [s * 3.2, -1.6 - l];
      bone(X, hip, knee, 1.7); bone(X, knee, ank, 1.5); HD.blob(X, [[ank[0] - 1.6 * (back ? 0.6 : 1), ank[1] - 0.4], [ank[0] + 1.6 * (back ? 0.6 : 1), ank[1] - 0.4], [ank[0] + 1.4, ank[1] + 1.2], [ank[0] - 1.4, ank[1] + 1.2]], SC.bone, { lw: 0.75 }); }
    X.save(); X.translate(0, bob);
    // shield on the left arm (screen right from the front), drawn behind when seen from the back
    const shX = 9 * sgn;
    const shield = () => { HD.oval(X, shX, -19.6, 4.8, 5.4, SC.shield, { lw: 1, li: 0.3 }); for (const k of [-1.6, 1.6]) D.line(X, [[shX + k, -24.6], [shX + k, -14.6]], shade(SC.shield, -0.35), 0.45); D.ell(X, shX, -19.6, 5.3, 5.9, null, SC.iron, 0.9); HD.oval(X, shX, -19.6, 1.5, 1.5, SC.iron, { lw: 0.6, li: 0.5 }); };
    if (back) shield();
    D.sblob(X, [[-4.6, -15.6], [0, -14.4], [4.6, -15.6], [4, -12.6], [1.2, -12], [0, -12.8], [-1.2, -12], [-4, -12.6]], SC.bone, OUT, 0.9);
    HD.blob(X, [[-4.8, -14.8], [4.8, -14.8], [4.2, -9.2], [2.6, -10.6], [1.2, -8.4], [-0.4, -10.2], [-2.4, -8.6], [-4.2, -10.2]], SC.rag, { lw: 0.85, li: 0.15 });
    for (let i = 0; i < 4; i++) D.rr(X, -0.7, -19.6 + i * 1.3, 1.4, 1, 0.35, SC.bone, OUT, 0.4);
    ribsFront(X, -27.4, back);
    D.line(X, [[-6.6, -27.8], [6.6, -27.8]], OUT, 2.1); D.line(X, [[-6.6, -27.8], [6.6, -27.8]], SC.bone, 1.2);
    // arms: sword arm on the character's right
    const swX = -7 * sgn, swing = att ? [0.3, -2.2, 1.2, 0.5][fi] : sw * 0.35;
    const shR = [swX, -27.4], elR = [swX - 1 * sgn, -21.6 - (att && fi === 1 ? 6 : 0)], hdR = att ? (fi === 1 ? [swX - 1 * sgn, -30] : fi === 2 ? [swX + 2 * sgn, -16] : [swX - 1.2 * sgn, -17.4]) : [swX - 1.4 * sgn, -16.6 + Math.abs(sw)];
    const shL = [-swX, -27.4], elL = [-swX + 1.4 * sgn, -21.8], hdL = [-swX + 1.6 * sgn, -16.8 - sw * 0.6];
    bone(X, shL, elL, 1.35); bone(X, elL, hdL, 1.2);
    if (!back) shield();
    const swAng = att ? [Math.PI * 0.55, -Math.PI * 0.55, Math.PI * 0.35, Math.PI * 0.5][fi] : Math.PI * 0.5 + swing * 0.2;
    if (back) sword(X, hdR, swAng);
    bone(X, shR, elR, 1.35); bone(X, elR, hdR, 1.2);
    for (const k of [-0.7, 0, 0.7]) D.line(X, [[hdR[0] + k, hdR[1] + 0.4], [hdR[0] + k * 1.2, hdR[1] + 1.8]], SC.bone, 0.6);
    if (!back) sword(X, hdR, swAng);
    D.line(X, [[0, -28.4], [0, -30.2]], OUT, 2); D.line(X, [[0, -28.4], [0, -30.2]], SC.bone, 1.2);
    skull(X, back ? 'up' : 'down', 0, -34.4, jaw);
    X.restore();
  }
  function skelSide(X, anim, f) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * T2, fi = Math.floor(f * 4) % 4;
    const bob = walk ? -Math.abs(Math.sin(p)) * 1 : Math.sin(p) * 0.25, jaw = walk ? Math.max(0, Math.sin(p * 2)) * 0.8 : att ? [0, 0.4, 1.2, 0.3][fi] : Math.max(0, Math.sin(p)) * 0.4;
    const leg = (ph, col) => { const s = walk ? 0.5 * Math.sin(ph) : 0, L = walk ? Math.max(0, Math.cos(ph)) * 2.2 : 0; const hip = [-0.6, -13.6 + bob], knee = add(hip, rot([0, 6.2], -s)); knee[0] += L * 0.6; knee[1] -= L * 0.4; const ank = add(knee, rot([0, 5.8], -s * 0.4 + L * 0.25)); ank[1] = Math.min(ank[1], -1.4 - L * 0.4);
      bone(X, hip, knee, 1.7, col); bone(X, knee, ank, 1.5, col); HD.blob(X, [[ank[0] - 1, ank[1] - 0.6], [ank[0] + 2.6, ank[1] - 0.2], [ank[0] + 2.8, ank[1] + 1.1], [ank[0] - 1, ank[1] + 1.1]], col, { lw: 0.75 }); };
    const dk = shade(SC.bone, -0.25);
    leg(p + Math.PI, dk);
    X.save(); X.translate(0, bob);
    const sw = walk ? Math.sin(p) : 0;
    // far arm with the shield
    const sh2 = [0.4, -27.2]; bone(X, sh2, [-1.6 - sw * 2, -21.6], 1.25, dk); bone(X, [-1.6 - sw * 2, -21.6], [-1 - sw * 3, -16.6], 1.1, dk);
    HD.blob(X, [[-4.6 - sw * 3, -24], [-0.4 - sw * 3, -24.6], [0.4 - sw * 3, -15], [-4 - sw * 3, -14.4]], shade(SC.shield, -0.15), { lw: 0.9 });
    // spine, pelvis, rag, ribs
    HD.curve(X, [[-1.2, -28.6], [-2.4, -23], [-1.2, -18], [-1.6, -13.6]], OUT, 2.4); HD.curve(X, [[-1.2, -28.6], [-2.4, -23], [-1.2, -18], [-1.6, -13.6]], SC.bone, 1.4);
    for (let i = 0; i < 6; i++) { const y = -27 + i * 2.4; D.ell(X, -1.8 - Math.sin(i * 0.9) * 0.4, y, 0.8, 0.5, SC.boneD, OUT, 0.3); }
    D.sblob(X, [[-4, -15.2], [2.6, -15.8], [3.4, -13], [0.6, -11.6], [-3.4, -12.4]], SC.bone, OUT, 0.9);
    HD.blob(X, [[-4.2, -14.6], [3.2, -14.8], [3.6, -9], [1.4, -10.4], [-0.6, -8.4], [-2.4, -10.4], [-4, -9.6]], SC.rag, { lw: 0.85, li: 0.15 });
    const cage = [[-2.6, -28], [2.2, -27.6], [4.4, -24], [3.8, -20.4], [0.4, -19.6], [-2.4, -20.6]];
    D.sblob(X, cage, '#241c18', OUT, 1);
    for (let i = 0; i < 4; i++) { const y = -26.4 + i * 1.8; HD.curve(X, [[-2.2, y], [2.6, y - 0.4], [3.8 - i * 0.2, y + 1.6]], OUT, 1.7); HD.curve(X, [[-2.2, y], [2.6, y - 0.4], [3.8 - i * 0.2, y + 1.6]], SC.bone, 1); }
    X.restore();
    leg(p, SC.bone);
    X.save(); X.translate(0, bob);
    // near arm with the sword
    const sh = [0.6, -27.4];
    let el, hd, ang;
    if (att) { el = [[2, -22], [-1, -31], [5, -24.6], [3, -22.4]][fi]; hd = [[4.6, -18], [1.4, -35], [9, -26], [6.4, -19.6]][fi]; ang = [0.6, -2.4, 0.15, 0.8][fi]; }
    else { el = [1.6 + sw * 2, -21.8]; hd = [3.6 + sw * 3, -17.4]; ang = 0.95 - sw * 0.25; }
    bone(X, sh, el, 1.35); bone(X, el, hd, 1.2);
    sword(X, hd, ang);
    for (const k of [-0.6, 0.6]) D.line(X, [[hd[0], hd[1] + k], [hd[0] + 1.2, hd[1] + k * 1.4]], SC.bone, 0.6);
    D.line(X, [[-0.8, -28.4], [0, -30.4]], OUT, 2); D.line(X, [[-0.8, -28.4], [0, -30.4]], SC.bone, 1.2);
    skull(X, 'side', 0.4, -34.4, jaw);
    X.restore();
  }
  function drawSkeleton(X, anim, f, dir) { if (dir === 'side') skelSide(X, anim, f); else skelFrontBack(X, anim, f, dir === 'up'); }
  HD.drawDino = drawDino; HD.drawSkeleton = drawSkeleton;
  const ANIM = { idle: 4, walk: 6, attack: 4 };
  HD.drawers.dino = (k) => HD.bake(k, { W: 120, H: 100, ax: 60, ay: 86 }, ANIM, drawDino);
  HD.drawers.skeleton = (k) => HD.bake(k, { W: 70, H: 64, ax: 35, ay: 56 }, ANIM, drawSkeleton);
  HD.EYES.dino = { col: '#ffd040', down: [[-6.6, -50], [6.6, -50]], side: [[25.6, -47.4]], r: 4 };
  HD.EYES.skeleton = { col: '#8ff4d6', down: [[-2.7, -35.4], [2.7, -35.4]], side: [[3.6, -35.3]], r: 3.4 };
  CHARS.dino.top = 60; CHARS.dino.shadow = 15; CHARS.skeleton.top = 42; CHARS.skeleton.shadow = 8;
})();
