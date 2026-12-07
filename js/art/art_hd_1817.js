'use strict';
// ===== v1.18.17 art: the two big enemy bases of the villager's quest =====
// bandit camp: scrap-and-plank palisade, a gate with hanging tyres, plank shacks with tin roofs, a tarp lean-to, a loot chest;
// army post: chain-link fence with razor wire, a checkpoint gate with a raised boom, sandbag walls, a watchtower, a barracks tent,
// a flag, a camo net over crates, a green army crate. Same HD kit and 3/4 view as the wrecks / factory: dark outline, light from the
// top-left, shade to the bottom-right, rust and dirt. Anchor = bottom-centre of the footprint. Everything is baked lazily.
(() => {
  const T2 = Math.PI * 2;
  const rust = (X, r, x, y, w, h, n, a = 0.35) => { for (let i = 0; i < n; i++) D.ell(X, x + r() * w, y + r() * h, 0.6 + r() * 2.6, 0.5 + r() * 1.6, `rgba(${r() < 0.6 ? '132,62,24' : '86,44,22'},${a * (0.45 + r() * 0.8)})`, null); };
  const grime = (X, x, y, w, h, a = 0.45) => { X.fillStyle = D.lgrad(X, 0, y, 0, y + h, [[0, 'rgba(60,46,32,0)'], [1, `rgba(60,46,32,${a})`]]); X.fillRect(x, y, w, h); };
  const nail = (X, x, y) => { D.ell(X, x, y, 0.4, 0.4, '#2e2e30', null); D.ell(X, x - 0.12, y - 0.12, 0.16, 0.16, 'rgba(255,255,255,0.55)', null); };
  const weeds = (X, r, x0, x1, y, n, tall = 5) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), h = 1.5 + r() * tall, l = (r() - 0.5) * 3; D.line(X, [[x, y + 0.5], [x + l * 0.4, y - h * 0.5], [x + l, y - h]], r() < 0.5 ? '#5a7a34' : '#7a9440', 0.6); } };
  const groundAO = (X, x0, x1, y = 0, a = 0.3) => { const g = X.createLinearGradient(0, y - 2, 0, y + 1.5); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(16,12,8,${a})`); X.fillStyle = g; X.beginPath(); X.ellipse((x0 + x1) / 2, y, (x1 - x0) / 2 + 1.5, 2, 0, 0, T2); X.fill(); };
  const clipP = (X, pts, f) => { X.save(); X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]); X.closePath(); X.clip(); f(); X.restore(); };
  // a corrugated sheet (vertical ribs), rusted
  function tin(X, r, x, y, w, h, col = '#8c908e', o = {}) {
    HD.rbox(X, x, y, w, h, 0.4, col, { lw: o.lw || 0.8, li: 0.3, dk: 0.35 });
    clipP(X, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], () => {
      for (let xx = x + 1; xx < x + w; xx += 2.2) { D.line(X, [[xx, y], [xx, y + h]], 'rgba(255,255,250,0.28)', 0.55); D.line(X, [[xx + 1.1, y], [xx + 1.1, y + h]], 'rgba(20,20,24,0.28)', 0.55); }
      rust(X, r, x, y, w, h, Math.round(w * h / 18), 0.55); grime(X, x, y + h * 0.5, w, h * 0.5, 0.4);
    });
    for (const [px, py] of [[x + 1.4, y + 1.4], [x + w - 1.4, y + 1.4], [x + 1.4, y + h - 1.4], [x + w - 1.4, y + h - 1.4]]) nail(X, px, py);
  }
  // one rough plank of a palisade, pointed or broken top
  const WOODS = ['#7a5634', '#6c4c30', '#86603c', '#75695a', '#5e4630'];
  function plank(X, r, x, w, h, col) {
    const tip = r() < 0.6 ? 2.6 : 0.6, br = (r() - 0.5) * 1.6;
    const pts = [[x, 0], [x, -h + tip + br], [x + w * 0.5, -h], [x + w, -h + tip - br], [x + w, 0]];
    HD.poly(X, pts, col, { lw: 0.8, li: 0.3, dk: 0.36 });
    HD.curve(X, [[x + w * 0.35, -h + 3], [x + w * 0.3 + Math.sin(x) * 0.3, -h * 0.5], [x + w * 0.38, -1]], 'rgba(40,26,14,0.35)', 0.4);
    HD.curve(X, [[x + w * 0.72, -h + 4], [x + w * 0.7, -2]], 'rgba(40,26,14,0.25)', 0.35);
    HD.curve(X, [[x + 0.7, -h + 3.4], [x + 0.7, -h * 0.55]], 'rgba(255,240,215,0.32)', 0.4);
    if (r() < 0.3) D.ell(X, x + w * 0.5, -h * (0.3 + r() * 0.4), 0.7, 0.5, 'rgba(30,18,10,0.7)', null); // knot
    D.ell(X, x + w / 2, -0.4, w * 0.55, 0.6, 'rgba(70,90,40,0.5)', null);
  }
  const B = {};
  // ---------------- bandit palisade: horizontal run of 40 ----------------
  B.bFenceH = [0, 1, 2].map(v => HD.lazy(46, 42, 3, 34, (X) => {
    const r = R.make(17170 + v * 31); groundAO(X, 0, 40);
    // back rail (seen through gaps)
    HD.rbox(X, -0.5, -17, 41, 2.6, 0.5, '#4e3a26', { lw: 0.7, li: 0.2 });
    let x = 0; while (x < 39.5) { const w = Math.min(40 - x, 3.6 + r() * 1.8), h = 21 + r() * 6; plank(X, r, x, w, h, WOODS[(r() * WOODS.length) | 0]); x += w + (r() < 0.25 ? 0.6 : 0); }
    // nailed-on tin sheet and a cross rail
    const sx = 3 + r() * 16, sw = 12 + r() * 8; X.save(); X.translate(sx + sw / 2, -11); X.rotate((r() - 0.5) * 0.12); tin(X, r, -sw / 2, -6, sw, 12, v === 1 ? '#9a6a40' : '#8a8e8c'); X.restore();
    HD.rbox(X, -0.6, -7.6, 41.2, 2.8, 0.6, '#5e4430', { lw: 0.75, li: 0.3 }); for (let i = 2; i < 40; i += 6.5) nail(X, i, -6.2);
    if (v === 2) { HD.oval(X, 31, -4, 5, 4, '#232120', { lw: 0.8, li: 0.15 }); HD.oval(X, 31, -4, 2.2, 1.7, '#5a5048', { lw: 0.5 }); } // a tyre leant on it
    weeds(X, r, 0, 40, 0, 14, 5);
  }));
  // ---------------- bandit palisade: north-south run of 40 (posts stacked up-screen) ----------------
  B.bFenceV = HD.lazy(22, 74, 11, 66, (X) => {
    const r = R.make(17180);
    HD.rbox(X, -4.6, -40 - 14, 1.8, 40, 0.3, '#4e3a26', { lw: 0.6, li: 0.2 }); HD.rbox(X, 2.6, -40 - 10, 2, 40, 0.3, '#5e4430', { lw: 0.6, li: 0.25 });
    for (let y = 40; y >= 0; y -= 3.4) {
      const h = 21 + r() * 6, col = WOODS[(r() * WOODS.length) | 0], tip = r() < 0.6 ? 2.6 : 0.8;
      const pts = [[-3.6, -y], [-3.6, -y - h + tip], [0, -y - h], [3.6, -y - h + tip], [3.6, -y]];
      HD.poly(X, pts, col, { lw: 0.75, li: 0.32, dk: 0.36 });
      HD.curve(X, [[-1.6, -y - h + 3], [-1.6, -y - 1.5]], 'rgba(255,240,215,0.28)', 0.4); HD.curve(X, [[1.6, -y - h + 4], [1.6, -y - 2]], 'rgba(40,26,14,0.3)', 0.4);
      nail(X, 0, -y - 7); D.ell(X, 0, -y - 0.4, 3.6, 0.6, 'rgba(70,90,40,0.45)', null);
    }
    tin(X, r, -4.4, -34, 8.8, 13, '#8a8e8c', { lw: 0.6 });
  });
  // corner / gate post: a thick log with a cap of wire
  B.bPost = HD.lazy(16, 40, 8, 34, (X) => { groundAO(X, -5, 5);
    HD.rbox(X, -4, -30, 8, 30, 2.2, '#6a4a2c', { lw: 1, li: 0.35, dk: 0.4 }); HD.oval(X, 0, -30, 4, 1.6, '#a07a50', { lw: 0.7, li: 0.4 }); D.ell(X, 0, -30, 2.2, 0.8, null, 'rgba(60,40,20,0.6)', 0.4);
    for (let i = 0; i < 4; i++) HD.curve(X, [[-3 + i * 2, -27], [-2.6 + i * 2, -14], [-3 + i * 2, -2]], 'rgba(40,26,14,0.3)', 0.4);
    for (const y of [-22, -8]) { D.line(X, [[-4.4, y], [4.4, y - 1]], '#3a3a3c', 1.1); D.line(X, [[-4.4, y - 0.4], [4.4, y - 1.4]], 'rgba(220,220,220,0.4)', 0.35); } });
  // bandit gate: two posts + crossbar with hanging tyres and a painted skull board (the opening is 64 wide)
  B.bGate = HD.lazy(100, 76, 50, 66, (X) => {
    const r = R.make(17190);
    for (const s of [-1, 1]) { groundAO(X, s * 38 - 6, s * 38 + 6); HD.rbox(X, s * 38 - 5, -50, 10, 50, 2.5, '#5e4228', { lw: 1.1, li: 0.36, dk: 0.4 }); for (let i = 0; i < 3; i++) HD.curve(X, [[s * 38 - 3 + i * 3, -47], [s * 38 - 3 + i * 3, -2]], 'rgba(30,20,10,0.3)', 0.45); HD.oval(X, s * 38, -50, 5, 1.8, '#a07a50', { lw: 0.7, li: 0.4 }); }
    // crossbar
    HD.rbox(X, -46, -50, 92, 6, 2, '#6a4a2c', { lw: 1.1, li: 0.38, dk: 0.4 }); for (let x = -40; x < 44; x += 9) HD.curve(X, [[x, -48.6], [x + 6, -48.2]], 'rgba(40,26,14,0.35)', 0.4);
    for (const s of [-1, 1]) { D.line(X, [[s * 38, -44], [s * 30, -50]], '#3a3a3c', 1); }
    // skull board in the middle
    HD.poly(X, [[-12, -62], [12, -63], [13, -50], [-13, -49.5]], '#7d6a52', { lw: 1, li: 0.35 });
    clipP(X, [[-12, -62], [12, -63], [13, -50], [-13, -49.5]], () => { for (let y = -61; y < -50; y += 3.4) D.line(X, [[-13, y], [13, y - 0.3]], 'rgba(40,26,14,0.35)', 0.45); rust(X, r, -12, -62, 24, 12, 6, 0.3); });
    D.ell(X, 0, -57.6, 3.4, 3, '#e8e2d0', null); HD.rbox(X, -2, -55.6, 4, 2.4, 0.6, '#e8e2d0', { lw: 0 }); D.ell(X, -1.3, -57.6, 0.9, 1, '#2a1a12', null); D.ell(X, 1.3, -57.6, 0.9, 1, '#2a1a12', null);
    D.line(X, [[-6, -60], [6, -51.6]], '#e8e2d0', 1.1); D.line(X, [[6, -60], [-6, -51.6]], '#e8e2d0', 1.1); D.line(X, [[-8, -56], [8, -55]], 'rgba(160,40,30,0.5)', 0.6);
    // tyres on chains
    for (const [x, l] of [[-26, 14], [24, 10]]) { D.line(X, [[x, -44], [x, -44 + l]], '#4a4a4c', 0.6); for (let k = 0; k < l; k += 2) D.ell(X, x, -44 + k, 0.6, 0.9, null, '#6a6a6c', 0.35);
      HD.oval(X, x, -44 + l + 4, 5, 5, '#222120', { lw: 0.9, li: 0.15 }); HD.oval(X, x, -44 + l + 4, 2.4, 2.4, '#5c524a', { lw: 0.5 }); HD.hi(X, [[x - 3.8, -44 + l + 2], [x - 2, -44 + l]], 0.5, 0.3); }
  });
  // plank shack with a tin roof (front wall 84 x 30, roof receding 26)
  function shack(seed) { return HD.lazy(104, 92, 52, 76, (X) => {
    const r = R.make(17200 + seed * 7), W = 42, Hf = 30, Rf = 30;
    HD.ao(X, 0, -1, 46, 0.22);
    // side wall (right, receding)
    HD.poly(X, [[W, 0], [W, -Hf], [W + 7, -Hf - 12], [W + 7, -10]], '#4e3a28', { lw: 1, li: 0.15, dk: 0.4 });
    // front wall planks
    const fw = [[-W, 0], [-W, -Hf], [W, -Hf], [W, 0]];
    HD.poly(X, fw, '#6c4e32', { lw: 1.2, li: 0.28, dk: 0.36 });
    clipP(X, fw, () => { for (let x = -W; x < W; x += 5.2) { const c = WOODS[(r() * WOODS.length) | 0]; X.fillStyle = rgba(c, 0.85); X.fillRect(x, -Hf, 5.2, Hf); D.line(X, [[x, -Hf], [x, 0]], 'rgba(30,18,10,0.55)', 0.6); HD.curve(X, [[x + 2, -Hf + 2], [x + 2.3, -Hf * 0.5], [x + 2, -1]], 'rgba(40,26,14,0.3)', 0.35); }
      rust(X, r, -W, -Hf, W * 2, Hf, 10, 0.25); grime(X, -W, -Hf * 0.45, W * 2, Hf * 0.45, 0.5); });
    // patched tin sheets
    tin(X, r, seed ? 12 : -38, -26, 18, 14, seed ? '#9a6a40' : '#8a8e8c'); if (seed) tin(X, r, -36, -14, 12, 12, '#7a7e7c');
    // door (ajar, dark gap) and a boarded window
    const dx = seed ? -16 : 6; HD.rbox(X, dx - 1, -24, 15, 24, 0.5, '#1c1410', { lw: 1, li: 0 }); HD.poly(X, [[dx + 3, 0], [dx + 3, -23.5], [dx + 13, -24.5], [dx + 13.6, 0.4]], '#5a3e26', { lw: 0.9, li: 0.3 });
    for (let y = -21; y < -2; y += 6) D.line(X, [[dx + 3.4, y], [dx + 13.2, y - 0.4]], 'rgba(30,18,10,0.5)', 0.5); D.ell(X, dx + 11.4, -12, 0.8, 0.8, '#b8a070', OUT, 0.4);
    const wx = seed ? 14 : -28; HD.rbox(X, wx, -22, 14, 10, 0.5, '#2a2018', { lw: 0.9 }); HD.glow(X, wx + 7, -17, 9, '#ffb060', 0.3); X.fillStyle = 'rgba(255,180,90,0.55)'; X.fillRect(wx + 1, -21, 12, 8);
    for (const [a, b] of [[-0.25, 0], [0.2, 4]]) { X.save(); X.translate(wx + 7, -18 + b); X.rotate(a); HD.rbox(X, -9, -1.4, 18, 2.8, 0.4, '#7a5a3a', { lw: 0.7, li: 0.35 }); nail(X, -7, 0); nail(X, 7, 0); X.restore(); }
    // tin roof (receding plane), overhang, ribs, rust, rocks holding it down
    const roof = [[-W - 4, -Hf + 1], [-W + 2, -Hf - Rf], [W + 10, -Hf - Rf], [W + 5, -Hf + 1]];
    HD.poly(X, roof, seed ? '#8a6648' : '#7c807e', { lw: 1.2, li: 0.32, dk: 0.3 });
    clipP(X, roof, () => { for (let i = 0; i < 48; i++) { const t = i / 48, x0 = lerp(-W - 4, W + 5, t), x1 = lerp(-W + 2, W + 10, t); D.line(X, [[x0, -Hf + 1], [x1, -Hf - Rf]], i % 2 ? 'rgba(20,20,24,0.25)' : 'rgba(255,255,250,0.22)', 0.6); }
      rust(X, r, -W - 4, -Hf - Rf, W * 2 + 14, Rf, 40, 0.5); for (let k = 1; k < 3; k++) D.line(X, [[-W - 4 + k * 3, -Hf + 1 - k * Rf / 3], [W + 5 + k * 1.7, -Hf + 1 - k * Rf / 3]], 'rgba(20,16,12,0.45)', 0.7); });
    D.line(X, [[-W - 4, -Hf + 1], [W + 5, -Hf + 1]], 'rgba(255,250,235,0.45)', 0.7);
    for (const [x, y] of [[-20, -Hf - 12], [16, -Hf - 20], [30, -Hf - 8]]) { HD.oval(X, x, y, 3.2, 2.2, '#8a8478', { lw: 0.7, li: 0.4 }); }
    if (!seed) { HD.oval(X, -2, -Hf - 18, 6, 2.6, '#4a5a74', { lw: 0.7, li: 0.25 }); } // a blue tarp patch
    // stovepipe with soot
    const px = seed ? -24 : 26; HD.rbox(X, px - 2.4, -Hf - Rf - 10, 4.8, 22, 1, '#55585c', { lw: 0.9, li: 0.4 }); HD.oval(X, px, -Hf - Rf - 10, 2.6, 1, '#1a1a1c', { lw: 0.6 });
    X.fillStyle = D.rgrad(X, px, -Hf - Rf - 12, 0, 9, [[0, 'rgba(20,18,16,0.35)'], [1, 'rgba(20,18,16,0)']]); X.fillRect(px - 10, -Hf - Rf - 22, 20, 18);
    weeds(X, r, -W, W + 6, 0, 26, 6);
  }); }
  B.shackA = shack(0); B.shackB = shack(1);
  // tarp lean-to with a mattress
  B.tarp = HD.lazy(80, 56, 40, 46, (X) => {
    const r = R.make(17210); HD.ao(X, 0, -2, 34, 0.24);
    HD.rbox(X, -26, -8, 30, 7, 2, '#8a7a6a', { lw: 0.9, li: 0.3 }); D.line(X, [[-24, -5], [2, -5]], 'rgba(60,40,30,0.4)', 0.5); HD.rbox(X, -24, -10, 8, 4, 1.6, '#c8b8a0', { lw: 0.6, li: 0.4 }); // mattress + pillow
    for (const x of [-30, 28]) { D.line(X, [[x, 0], [x, -30]], OUT, 2.4); D.line(X, [[x, 0], [x, -30]], '#7a5a3a', 1.4); }
    D.line(X, [[-30, -30], [28, -30]], OUT, 2); D.line(X, [[-30, -30], [28, -30]], '#8a6a46', 1.1);
    const tp = [[-34, -31], [32, -31], [36, -6], [-36, -6]];
    HD.poly(X, [[-34, -31], [32, -31], [24, -42], [-28, -42]], '#2f5f8a', { lw: 1, li: 0.4, dk: 0.3 });
    X.save(); X.globalAlpha = 0.92; HD.poly(X, tp.map(p => [p[0], p[1] + (p[1] > -10 ? 0 : 0)]), '#3a72a2', { lw: 1, li: 0.3, dk: 0.45 }); X.restore();
    clipP(X, tp, () => { for (let i = 0; i < 6; i++) D.line(X, [[-34 + i * 12, -31], [-36 + i * 13, -6]], 'rgba(20,30,50,0.25)', 0.6); rust(X, r, -36, -31, 72, 25, 8, 0.2); X.fillStyle = 'rgba(10,20,30,0.25)'; X.fillRect(-36, -14, 72, 8); });
    for (const x of [-34, 36]) D.line(X, [[x, -6], [x + (x < 0 ? -6 : 6), 0]], 'rgba(220,210,190,0.6)', 0.4);
    HD.rbox(X, 8, -6, 7, 6, 1, '#4a6a3a', { lw: 0.7, li: 0.3 }); HD.oval(X, 18, -2, 3, 2, '#7a7e80', { lw: 0.6, li: 0.4 }); // pack + pot
  });
  // ---------------- army post: chain-link fence with razor wire ----------------
  function mesh(X, x0, x1, yb, yt) { X.save(); X.beginPath(); X.rect(x0, yt, x1 - x0, yb - yt); X.clip(); X.strokeStyle = 'rgba(176,184,188,0.55)'; X.lineWidth = 0.35;
    for (let k = -60; k < 60; k += 2.6) { X.beginPath(); X.moveTo(x0 + k, yb); X.lineTo(x0 + k + (yb - yt), yt); X.stroke(); X.beginPath(); X.moveTo(x0 + k, yt); X.lineTo(x0 + k + (yb - yt), yb); X.stroke(); } X.restore(); }
  function razor(X, x0, x1, y, r) { for (let x = x0; x <= x1; x += 3.2) { D.ell(X, x, y, 2.4, 2.8, null, 'rgba(30,30,32,0.9)', 0.8); D.ell(X, x - 0.3, y - 0.3, 2.4, 2.8, null, 'rgba(200,206,210,0.8)', 0.4); if (r() < 0.6) D.line(X, [[x + 1.6, y - 2.4], [x + 2.6, y - 3.2]], '#c0c6ca', 0.4); } }
  B.mFenceH = [0, 1].map(v => HD.lazy(46, 46, 3, 38, (X) => {
    const r = R.make(17220 + v); groundAO(X, 0, 40, 0, 0.22);
    // concrete footing strip
    HD.rbox(X, -0.4, -2.6, 40.8, 2.8, 0.4, '#8c8a84', { lw: 0.7, li: 0.25 });
    mesh(X, 0, 40, -2, -26);
    D.line(X, [[0, -26], [40, -26]], OUT, 1.6); D.line(X, [[0, -26], [40, -26]], '#9aa0a4', 0.9); D.line(X, [[0, -3], [40, -3]], '#7a8084', 0.6);
    // concrete post at the start of the run, angled arm with wire strands
    HD.rbox(X, -2, -30, 4.4, 30, 0.6, '#a8a59c', { lw: 0.9, li: 0.35, dk: 0.4 }); HD.curve(X, [[-1.2, -28], [-1.2, -2]], 'rgba(255,255,250,0.35)', 0.4); rust(X, r, -2, -30, 4, 30, 3, 0.25);
    D.line(X, [[0.2, -30], [3, -35]], '#6a6e72', 1); for (const k of [0, 1, 2]) D.line(X, [[0, -30 - k * 2], [40, -30 - k * 2]], 'rgba(60,62,66,0.75)', 0.35);
    razor(X, 1.5, 39, -33.5, r);
    if (v) { HD.rbox(X, 14, -20, 12, 8, 0.6, '#d8c820', { lw: 0.7, li: 0.3 }); HD.poly(X, [[20, -19], [17, -13.4], [23, -13.4]], '#1a1a18', { lw: 0 }); D.line(X, [[20, -17.6], [20, -15.4]], '#d8c820', 0.6); } // warning plate
    weeds(X, r, 0, 40, 0, 9, 4);
  }));
  B.mFenceV = HD.lazy(24, 80, 12, 72, (X) => {
    const r = R.make(17230);
    // the mesh seen edge-on is a narrow band; posts every 20 stacked up-screen
    X.fillStyle = 'rgba(170,178,182,0.3)'; X.fillRect(-1, -40 - 26, 2, 66);
    for (let y = 0; y <= 40; y += 2.4) D.line(X, [[-1, -y - 2], [1, -y - 26]], 'rgba(176,184,188,0.4)', 0.35);
    for (const y of [40, 20, 0]) { HD.rbox(X, -2.2, -y - 30, 4.4, 30, 0.6, '#a8a59c', { lw: 0.9, li: 0.35, dk: 0.4 }); HD.curve(X, [[-1.3, -y - 28], [-1.3, -y - 2]], 'rgba(255,255,250,0.35)', 0.4); D.ell(X, 0, -y, 3, 0.8, 'rgba(16,12,8,0.3)', null); }
    for (let y = 40; y >= 0; y -= 3) { D.ell(X, 0, -y - 33.5, 2.8, 2.4, null, 'rgba(30,30,32,0.9)', 0.8); D.ell(X, -0.3, -y - 33.8, 2.8, 2.4, null, 'rgba(200,206,210,0.8)', 0.4); }
  });
  // checkpoint gate: two concrete pillars, a raised red-and-white boom, lamps (the opening is 64 wide)
  B.mGate = HD.lazy(104, 84, 52, 72, (X) => {
    const r = R.make(17240);
    for (const s of [-1, 1]) { groundAO(X, s * 38 - 7, s * 38 + 7, 0, 0.4); HD.rbox(X, s * 38 - 6, -40, 12, 40, 1, '#b4b0a6', { lw: 1.1, li: 0.36, dk: 0.4 }); HD.rbox(X, s * 38 - 7, -43, 14, 4, 0.8, '#c8c4ba', { lw: 0.9, li: 0.4 });
      for (let y = -36; y < -2; y += 8) { D.line(X, [[s * 38 - 6, y], [s * 38 + 6, y]], 'rgba(80,76,70,0.4)', 0.5); } rust(X, r, s * 38 - 6, -40, 12, 40, 6, 0.25); grime(X, s * 38 - 6, -16, 12, 16, 0.4);
      for (let k = 0; k < 4; k++) HD.poly(X, [[s * 38 - 6, -30 + k * 7], [s * 38 + 6, -33 + k * 7], [s * 38 + 6, -30 + k * 7], [s * 38 - 6, -27 + k * 7]], k % 2 ? '#d8d4c8' : '#c83a2a', { lw: 0, li: 0.2 });
      D.line(X, [[s * 38, -43], [s * 38, -50]], '#3a3c40', 1); HD.rbox(X, s * 38 - 3, -55, 6, 5, 1, '#3a3c40', { lw: 0.7, li: 0.3 }); HD.oval(X, s * 38, -52.4, 1.8, 1.6, '#fff0b0', { lw: 0.4, li: 0.7 }); HD.glow(X, s * 38, -52, 9, '#fff0b0', 0.3); }
    // boom: hinged on the left pillar, raised ~60 degrees, counterweight
    X.save(); X.translate(-38, -30); X.rotate(-1.05);
    HD.rbox(X, -10, -2.2, 10, 4.4, 1, '#3a3c40', { lw: 0.9, li: 0.3 }); HD.rbox(X, -14, -3.6, 6, 7.2, 1, '#55585c', { lw: 0.8, li: 0.35 });
    HD.rbox(X, 0, -2, 70, 4, 1.6, '#e8e4d8', { lw: 1, li: 0.4, dk: 0.3 }); for (let i = 0; i < 7; i += 2) { X.fillStyle = '#c83a2a'; X.fillRect(2 + i * 10, -1.6, 9, 3.2); }
    HD.oval(X, 0, 0, 2.6, 2.6, '#55585c', { lw: 0.7, li: 0.4 }); HD.oval(X, 70, 0, 1.8, 1.8, '#e04030', { lw: 0.5, li: 0.5 });
    X.restore();
    // stop sign on the right pillar
    X.save(); X.translate(38, -22); X.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * T2 + T2 / 16; X.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); } X.closePath(); X.fillStyle = '#c8281e'; X.fill(); X.lineWidth = 0.8; X.strokeStyle = OUT; X.stroke();
    X.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * T2 + T2 / 16; X.lineTo(Math.cos(a) * 4, Math.sin(a) * 4); } X.closePath(); X.strokeStyle = '#f0e8e0'; X.lineWidth = 0.5; X.stroke(); D.line(X, [[-2.4, 0], [2.4, 0]], '#f0e8e0', 1); X.restore();
  });
  // sandbag wall, 36 long, 3 rows
  function bag(X, x, y, w, col) { HD.blob(X, [[x - w / 2, y], [x - w / 2 + 0.6, y - 3.4], [x, y - 4.2], [x + w / 2 - 0.6, y - 3.4], [x + w / 2, y], [x, y + 0.8]], col, { lw: 0.75, li: 0.38, dk: 0.4 }); D.line(X, [[x - w / 2 + 1.5, y - 1.8], [x - w / 2 + 2.6, y - 3]], 'rgba(60,50,30,0.45)', 0.4); D.line(X, [[x + w / 2 - 1.5, y - 1.8], [x + w / 2 - 2.6, y - 3]], 'rgba(60,50,30,0.45)', 0.4); }
  const BAGS = ['#b8a67a', '#a8966c', '#c2b088', '#9e8e66'];
  B.sand = HD.lazy(46, 24, 23, 18, (X) => { const r = R.make(17250); groundAO(X, -19, 19, 0, 0.4);
    for (let row = 0; row < 3; row++) { const n = 4 - (row === 2 ? 1 : 0), w = 9.4, off = row % 2 ? w / 2 : 0, x0 = -18 + off + (row === 2 ? w / 2 : 0); for (let i = 0; i < n; i++) bag(X, x0 + i * w + w / 2 - (row % 2 ? w / 2 : 0), -row * 3.6, w + 0.4, BAGS[(r() * 4) | 0]); }
    weeds(X, r, -18, 18, 0, 6, 3); });
  B.sandV = HD.lazy(20, 44, 10, 38, (X) => { const r = R.make(17251);
    for (let k = 5; k >= 0; k--) { const y = -k * 5.6; for (let row = 0; row < 3; row++) bag(X, 0, y - row * 3.4, 8, BAGS[(r() * 4) | 0]); } });
  // watchtower: four timber legs, cross braces, ladder, plank platform with sandbags, tin roof, spotlight
  B.tower = HD.lazy(70, 146, 35, 132, (X) => {
    const r = R.make(17260), L = '#6a4a2c', LD = '#4a3420';
    HD.ao(X, 0, -1, 30, 0.28);
    // back legs
    for (const s of [-1, 1]) { D.line(X, [[s * 15, -10], [s * 11, -88]], OUT, 3.6); D.line(X, [[s * 15, -10], [s * 11, -88]], LD, 2.4); }
    // front legs + braces
    for (const s of [-1, 1]) { D.line(X, [[s * 19, 0], [s * 14, -82]], OUT, 4.4); D.line(X, [[s * 19, 0], [s * 14, -82]], L, 3); D.line(X, [[s * 18.6, -1], [s * 13.6, -80]], 'rgba(255,240,215,0.25)', 0.6); }
    for (const [y0, y1] of [[-4, -40], [-40, -78]]) { const k0 = -y0 / 82, k1 = -y1 / 82, xa = 19 - 5 * k0, xb = 19 - 5 * k1; D.line(X, [[-xa, y0], [xb, y1]], OUT, 2.4); D.line(X, [[-xa, y0], [xb, y1]], L, 1.5); D.line(X, [[xa, y0], [-xb, y1]], OUT, 2.4); D.line(X, [[xa, y0], [-xb, y1]], L, 1.5); D.line(X, [[-xb, y1], [xb, y1]], OUT, 2.4); D.line(X, [[-xb, y1], [xb, y1]], L, 1.5); }
    // ladder
    for (const x of [-4, 4]) { D.line(X, [[x, 0], [x * 0.8, -84]], OUT, 1.8); D.line(X, [[x, 0], [x * 0.8, -84]], '#8a6a46', 1); } for (let y = -6; y > -84; y -= 6) D.line(X, [[-4 * (1 + y / 420), y], [4 * (1 + y / 420), y]], '#8a6a46', 0.9);
    // platform floor (receding) + parapet planks + sandbags
    HD.poly(X, [[-24, -84], [-20, -94], [24, -94], [28, -84]], '#7a5a3a', { lw: 1, li: 0.3, dk: 0.3 });
    const par = [[-24, -84], [-24, -100], [28, -100], [28, -84]];
    HD.poly(X, par, '#6c4e32', { lw: 1.1, li: 0.3, dk: 0.36 }); clipP(X, par, () => { for (let x = -24; x < 28; x += 5) { D.line(X, [[x, -100], [x, -84]], 'rgba(30,18,10,0.45)', 0.5); } rust(X, r, -24, -100, 52, 16, 6, 0.2); grime(X, -24, -92, 52, 8, 0.35); });
    for (let i = 0; i < 6; i++) bag(X, -20 + i * 8.6, -100, 9, BAGS[(r() * 4) | 0]);
    // posts + roof
    for (const x of [-22, 26]) { D.line(X, [[x, -100], [x - 1, -122]], OUT, 2.4); D.line(X, [[x, -100], [x - 1, -122]], L, 1.5); }
    const roof = [[-30, -120], [-24, -132], [30, -132], [34, -120]];
    HD.poly(X, roof, '#6a6e6c', { lw: 1.1, li: 0.35, dk: 0.3 }); clipP(X, roof, () => { for (let i = 0; i < 26; i++) { const t = i / 26; D.line(X, [[lerp(-30, 34, t), -120], [lerp(-24, 30, t), -132]], i % 2 ? 'rgba(20,20,24,0.25)' : 'rgba(255,255,250,0.2)', 0.6); } rust(X, r, -30, -132, 64, 12, 14, 0.45); });
    // spotlight + beam glow
    HD.rbox(X, 14, -110, 8, 6, 1.6, '#3a3c40', { lw: 0.8, li: 0.35 }); HD.oval(X, 22, -107, 1.6, 2.6, '#fff4c0', { lw: 0.5, li: 0.7 }); HD.glow(X, 24, -107, 12, '#fff4c0', 0.3);
    // a little flag on the roof
    D.line(X, [[-24, -132], [-24, -144]], '#3a3c40', 0.7); HD.poly(X, [[-24, -144], [-15, -142.4], [-24, -139.6]], '#5a6a3a', { lw: 0.5, li: 0.3 });
    weeds(X, r, -22, 22, 0, 12, 5);
  });
  // barracks tent (olive canvas, ridge, rolled side flaps, door flap, guy ropes, stencil)
  B.barracks = HD.lazy(150, 96, 75, 80, (X) => {
    const r = R.make(17270), C = '#6a7448', CD = '#4a5232', CL = '#8a9460';
    HD.ao(X, 0, -1, 70, 0.24);
    // back roof plane (receding)
    const back = [[-60, -30], [-52, -62], [56, -62], [64, -30]];
    HD.poly(X, back, CD, { lw: 1.1, li: 0.2, dk: 0.3 });
    // front roof slope + wall
    const front = [[-64, -26], [-52, -62], [56, -62], [68, -26]];
    HD.poly(X, front, C, { lw: 1.2, li: 0.34, dk: 0.36 });
    clipP(X, front, () => { for (let i = 1; i < 6; i++) { const x = -64 + i * 22; D.line(X, [[x, -26], [x + 2, -62]], 'rgba(30,36,18,0.35)', 0.8); } rust(X, r, -64, -62, 132, 36, 18, 0.15); X.fillStyle = 'rgba(255,255,230,0.08)'; X.fillRect(-64, -62, 132, 12); });
    HD.curve(X, [[-52, -62], [56, -62]], 'rgba(255,255,230,0.45)', 0.8);
    const wall = [[-64, 0], [-64, -26], [68, -26], [68, 0]];
    HD.poly(X, wall, shade(C, -0.06), { lw: 1.2, li: 0.25, dk: 0.4 });
    clipP(X, wall, () => { grime(X, -64, -12, 132, 12, 0.5); for (let i = 1; i < 6; i++) D.line(X, [[-64 + i * 22, -26], [-64 + i * 22, 0]], 'rgba(30,36,18,0.35)', 0.7); });
    // rolled flaps + windows with light
    for (const x of [-46, 30]) { HD.rbox(X, x - 9, -22, 18, 10, 0.6, '#2a2c20', { lw: 0.8 }); X.fillStyle = 'rgba(255,190,110,0.5)'; X.fillRect(x - 8, -21, 16, 8); HD.glow(X, x, -17, 12, '#ffc070', 0.25); HD.rbox(X, x - 10, -25, 20, 3.4, 1.6, CL, { lw: 0.7, li: 0.4 }); }
    // door flap
    HD.poly(X, [[-6, 0], [-4, -24], [8, -24], [10, 0]], '#1e2018', { lw: 1, li: 0 }); HD.poly(X, [[2, 0], [-4, -24], [8, -24], [12, -2]], CL, { lw: 0.9, li: 0.35, dk: 0.35 }); D.line(X, [[3, -2], [7, -20]], 'rgba(30,36,18,0.4)', 0.5);
    // stencil number + emblem
    X.fillStyle = 'rgba(230,226,200,0.6)'; X.font = 'bold 6px sans-serif'; X.fillText('07', 46, -7); D.ell(X, -28, -8, 3.4, 3, null, 'rgba(230,226,200,0.55)', 0.7);
    // guy ropes + pegs
    for (const [x0, x1] of [[-64, -72], [68, 76], [-30, -34], [30, 34]]) { D.line(X, [[x0, -26], [x1, 2]], 'rgba(210,200,170,0.75)', 0.4); D.line(X, [[x1, 2], [x1, 0]], '#5a4a30', 1); }
    // chimney pipe of a stove
    HD.rbox(X, 36, -74, 4, 16, 1, '#55585c', { lw: 0.8, li: 0.4 }); HD.oval(X, 38, -74, 2.2, 0.9, '#1a1a1c', { lw: 0.5 });
    weeds(X, r, -64, 68, 0, 30, 5);
  });
  // flag pole (olive flag with a pale band and a star)
  B.flag = HD.lazy(44, 92, 6, 86, (X) => { groundAO(X, -4, 4, 0, 0.4);
    HD.rbox(X, -3.5, -4, 7, 4, 1, '#8c8a84', { lw: 0.8, li: 0.35 });
    D.line(X, [[0, -2], [0, -80]], OUT, 2.2); D.line(X, [[0, -2], [0, -80]], '#b8bcc0', 1.2); D.line(X, [[-0.3, -4], [-0.3, -78]], 'rgba(255,255,255,0.5)', 0.35); HD.oval(X, 0, -81, 1.6, 1.6, '#d8b040', { lw: 0.6, li: 0.5 });
    const top = (t) => -78 + Math.sin(t * 5) * 1.6, bot = (t) => -60 + Math.sin(t * 5 + 0.8) * 1.6, fx = (t) => 1 + t * 32;
    const pts = []; for (let i = 0; i <= 10; i++) pts.push([fx(i / 10), top(i / 10)]); for (let i = 10; i >= 0; i--) pts.push([fx(i / 10), bot(i / 10)]);
    HD.poly(X, pts, '#4e6a34', { lw: 0.9, li: 0.3, dk: 0.4 });
    clipP(X, pts, () => { const b = []; for (let i = 0; i <= 10; i++) b.push([fx(i / 10), lerp(top(i / 10), bot(i / 10), 0.62)]); for (let i = 10; i >= 0; i--) b.push([fx(i / 10), lerp(top(i / 10), bot(i / 10), 0.78)]); HD.pfill(X, b, '#d8d0b0');
      for (let i = 0; i < 10; i++) { const t = i / 10; X.fillStyle = `rgba(0,0,0,${0.12 + 0.1 * Math.sin(t * 5 + 1)})`; X.fillRect(fx(t), -82, 3.2, 26); } });
    X.save(); X.translate(10, -72); X.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * T2, rr = i % 2 ? 1.2 : 3; X.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } X.closePath(); X.fillStyle = '#e8c850'; X.fill(); X.restore();
    D.line(X, [[0, -78], [2, -78]], '#e8e2d0', 0.6); D.line(X, [[0, -60], [2, -60]], '#e8e2d0', 0.6); });
  // camo net over a stack of crates
  B.camo = HD.lazy(92, 62, 46, 52, (X) => {
    const r = R.make(17280); HD.ao(X, 0, -1, 40, 0.28);
    for (const [x, y, w, h] of [[-30, 0, 18, 14], [-12, 0, 18, 14], [6, 0, 18, 14], [-22, -14, 18, 12], [-4, -14, 18, 12]]) { HD.rbox(X, x, y - h, w, h, 1, '#56603a', { lw: 0.9, li: 0.35, dk: 0.4 }); D.line(X, [[x + 1, y - h / 2], [x + w - 1, y - h / 2]], 'rgba(20,24,10,0.45)', 0.6); X.fillStyle = 'rgba(230,226,190,0.5)'; X.fillRect(x + 3, y - h + 3, 6, 2); }
    for (const x of [-38, 36]) { D.line(X, [[x, 0], [x + (x < 0 ? 4 : -4), -36]], OUT, 2); D.line(X, [[x, 0], [x + (x < 0 ? 4 : -4), -36]], '#6a5032', 1.1); }
    const net = [[-42, -6], [-36, -38], [-10, -44], [14, -42], [36, -38], [42, -6], [28, -20], [0, -28], [-28, -20]];
    X.save(); X.globalAlpha = 0.95; HD.blob(X, net, '#4e5a30', { lw: 1, li: 0.3, dk: 0.4 }); X.restore();
    clipP(X, net, () => { for (let i = 0; i < 90; i++) { const x = -42 + r() * 84, y = -44 + r() * 40; D.ell(X, x, y, 1.6 + r() * 2.6, 1 + r() * 1.6, ['#6a7a3a', '#3a4426', '#7a6a40', '#5a6a34'][(r() * 4) | 0], null, 0, r() * 3); }
      X.strokeStyle = 'rgba(20,24,12,0.45)'; X.lineWidth = 0.35; for (let k = -90; k < 90; k += 4) { X.beginPath(); X.moveTo(k, 0); X.lineTo(k + 50, -50); X.stroke(); X.beginPath(); X.moveTo(k, -50); X.lineTo(k + 50, 0); X.stroke(); } });
    for (let i = 0; i < 9; i++) { const x = -40 + i * 10; D.line(X, [[x, -10 - Math.abs(Math.sin(i)) * 6], [x + 1, -4 - r() * 4]], 'rgba(60,70,36,0.9)', 0.6); }
  });
  // loot chests: bandit (wooden, iron bands, padlock) and army (green crate, stencil)
  function chestB(open) { return HD.lazy(32, 30, 16, 24, (X) => { groundAO(X, -12, 12, 0, 0.4);
    const W = 11, H = 12;
    if (open) { HD.poly(X, [[-W, -H], [-W + 1, -H - 12], [W + 1, -H - 12], [W, -H]], '#6a4428', { lw: 0.9, li: 0.3 }); for (const x of [-7, 7]) D.line(X, [[x, -H], [x + 0.6, -H - 12]], '#4a4a4c', 1.2); }
    HD.rbox(X, -W, -H, W * 2, H, 1, '#7a5030', { lw: 1, li: 0.32, dk: 0.4 }); for (let y = -H + 4; y < 0; y += 4) D.line(X, [[-W, y], [W, y]], 'rgba(40,24,10,0.45)', 0.5);
    for (const x of [-7, 7]) { HD.rbox(X, x - 1.3, -H, 2.6, H, 0.4, '#55585c', { lw: 0.6, li: 0.45 }); nail(X, x, -H + 2); nail(X, x, -2); }
    if (open) { HD.rbox(X, -W + 1.5, -H - 2, W * 2 - 3, 3, 1, '#2a1a10', { lw: 0.5 }); HD.glow(X, 0, -H, 10, '#ffe090', 0.35); D.ell(X, -3, -H - 1, 2.2, 1, '#d8b040', null); D.ell(X, 3, -H - 0.6, 1.6, 0.9, '#b8bcc0', null); }
    else { HD.poly(X, [[-W - 0.4, -H], [-W + 1, -H - 5], [W - 1, -H - 5], [W + 0.4, -H]], '#86603a', { lw: 1, li: 0.4 }); HD.rbox(X, -1.8, -H - 1, 3.6, 4.2, 0.8, '#c8a030', { lw: 0.6, li: 0.55 }); D.line(X, [[-1, -H - 1], [0, -H - 3], [1, -H - 1]], '#8a8c8e', 0.6); }
  }); }
  function chestM(open) { return HD.lazy(34, 30, 17, 24, (X) => { groundAO(X, -13, 13, 0, 0.4);
    const W = 12, H = 11;
    if (open) { HD.poly(X, [[-W, -H], [-W + 1, -H - 11], [W + 1, -H - 11], [W, -H]], '#4e5a34', { lw: 0.9, li: 0.3 }); }
    HD.rbox(X, -W, -H, W * 2, H, 1.2, '#5a6638', { lw: 1, li: 0.34, dk: 0.42 }); D.line(X, [[-W + 1, -H + 2], [W - 1, -H + 2]], 'rgba(255,255,230,0.25)', 0.5);
    for (const x of [-W + 2, W - 2]) HD.rbox(X, x - 1.4, -H, 2.8, H, 0.4, '#3e4628', { lw: 0.6, li: 0.3 }); for (const s of [-1, 1]) { HD.rbox(X, s * 6 - 2, -6, 4, 2.2, 0.8, '#2e3420', { lw: 0.5 }); }
    X.fillStyle = 'rgba(232,226,196,0.75)'; X.fillRect(-5, -H + 3.4, 10, 1.2); X.fillRect(-3.6, -H + 5.4, 7.2, 1);
    if (open) { HD.rbox(X, -W + 1.5, -H - 2, W * 2 - 3, 3, 1, '#1e2414', { lw: 0.5 }); HD.glow(X, 0, -H, 10, '#ffe090', 0.3); HD.rbox(X, -5, -H - 3, 3, 3, 0.6, '#4a5a30', { lw: 0.4 }); HD.rbox(X, 2, -H - 2.6, 5, 2, 0.6, '#c8a040', { lw: 0.4 }); }
    else { HD.poly(X, [[-W - 0.4, -H], [-W + 1, -H - 4.4], [W - 1, -H - 4.4], [W + 0.4, -H]], '#66744a', { lw: 1, li: 0.4 }); for (const s of [-1, 1]) HD.rbox(X, s * 4 - 1.2, -H - 1.6, 2.4, 3, 0.5, '#8a8c8e', { lw: 0.5, li: 0.5 }); }
  }); }
  B.chestB = chestB(false); B.chestBOpen = chestB(true); B.chestM = chestM(false); B.chestMOpen = chestM(true);
  ENV.b17 = B;
})();
