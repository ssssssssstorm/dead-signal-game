'use strict';
// ===== HD small props (v1.18 art pass): picket fence, crates, barrels, trough, hay, woodpile, lantern post, stump, log =====
// Same bake boxes and anchors as the originals in art_env.js, so placement and colliders don't move.
(() => {
  const T2 = Math.PI * 2;
  const WD = '#8a5e36', WDL = '#b4865a', WDD = '#5a3c22', PK = '#e2d6bc', PKD = '#b8a888', IRON = '#5a5e64';
  const grainV = (X, x, y0, y1, n, w, col = 'rgba(70,46,26,0.35)') => { for (let i = 0; i < n; i++) { const xx = x + (i + 0.5) * w / n; HD.curve(X, [[xx, y0 + 0.6], [xx + Math.sin(i * 1.9) * 0.3, (y0 + y1) / 2], [xx + Math.sin(i * 2.7) * 0.25, y1 - 0.6]], col, 0.35); } };
  const nail = (X, x, y) => { D.ell(X, x, y, 0.38, 0.38, '#3a3a3e', null); D.ell(X, x - 0.1, y - 0.1, 0.15, 0.15, 'rgba(255,255,255,0.6)', null); };
  const ground = (X, x0, x1, y = 0) => { const g = X.createLinearGradient(0, y - 1.5, 0, y + 1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,10,0.35)'); X.fillStyle = g; X.beginPath(); X.ellipse((x0 + x1) / 2, y, (x1 - x0) / 2 + 1, 1.4, 0, 0, Math.PI * 2); X.fill(); };
  const picket = (X, x, base, h, w = 3.2) => {
    const pts = [[x, base], [x, base - h + 2.4], [x + w / 2, base - h], [x + w, base - h + 2.4], [x + w, base]];
    HD.poly(X, pts, PK, { lw: 0.85, li: 0.35, dk: 0.32 });
    HD.curve(X, [[x + w * 0.72, base - h + 2.8], [x + w * 0.72, base - 0.8]], 'rgba(90,70,50,0.35)', 0.45);
    HD.curve(X, [[x + w * 0.25, base - h + 2.6], [x + w * 0.25, base - h * 0.5]], 'rgba(255,255,245,0.5)', 0.4);
    D.ell(X, x + w / 2, base - 0.6, w * 0.45, 0.5, 'rgba(70,90,40,0.55)', null); // grass/moss at the foot
  };
  const rail = (X, x, y, len) => { HD.rbox(X, x, y, len, 2.2, 0.5, PKD, { lw: 0.75, li: 0.3, dk: 0.35 }); HD.curve(X, [[x + 0.6, y + 0.5], [x + len - 0.6, y + 0.5]], 'rgba(255,250,235,0.4)', 0.35); };
  function fenceH(len) { return bake(len + 4, 22, 1, 19, (X) => { X.translate(1, 19); ground(X, 0, len);
    const xs = []; for (let x = 0; x <= len - 3.2; x += 6) xs.push(x);
    rail(X, 0, -11.2, len); rail(X, 0, -5.2, len);
    for (const x of xs) { picket(X, x, 0, 16.5); nail(X, x + 1.6, -10.1); nail(X, x + 1.6, -4.1); }
  }); }
  function fenceV(len) { return bake(18, len + 16, 9, len + 2, (X) => { X.translate(9, len + 2);
    // N-S run seen in 3/4: two rails going up-screen, pickets stacked along them (front ones overlap the back ones)
    HD.rbox(X, -3.6, -len, 1.5, len, 0.3, PKD, { lw: 0.65, li: 0.3 }); HD.rbox(X, 2.0, -len, 1.7, len, 0.3, shade(PKD, 0.06), { lw: 0.7, li: 0.3 });
    const ys = []; for (let y = 0; y < len - 1; y += 5.5) ys.push(y);
    for (let i = ys.length - 1; i >= 0; i--) { const py = -ys[i];
      const pts = [[-4, py], [-4, py - 9], [0, py - 11.5], [4, py - 9], [4, py]];
      HD.poly(X, pts, PK, { lw: 0.8, li: 0.35, dk: 0.32 });
      HD.curve(X, [[1.6, py - 8.6], [1.6, py - 0.8]], 'rgba(90,70,50,0.3)', 0.45); HD.curve(X, [[-2.6, py - 8.8], [-2.6, py - 4]], 'rgba(255,255,245,0.5)', 0.4);
      nail(X, -2.8, py - 3); nail(X, 2.8, py - 3);
      D.ell(X, 0, py - 0.5, 3, 0.6, 'rgba(70,90,40,0.5)', null); }
  }); }
  function fencePost() { return bake(10, 26, 5, 20, (X) => { X.translate(5, 20); ground(X, -3, 3);
    HD.rbox(X, -2.4, -18, 4.8, 18, 0.5, PK, { lw: 0.9, li: 0.35, dk: 0.32 }); HD.poly(X, [[-2.6, -18], [0, -21.5], [2.6, -18]], shade(PK, -0.04), { lw: 0.8, li: 0.4 });
    HD.curve(X, [[1, -17], [1, -1]], 'rgba(90,70,50,0.35)', 0.45);
    HD.rbox(X, -2.8, -11, 5.6, 2, 0.3, PKD, { lw: 0.6 }); HD.rbox(X, -2.8, -5, 5.6, 2, 0.3, PKD, { lw: 0.6 }); nail(X, 0, -10); nail(X, 0, -4);
  }); }
  function crate(col = WD) { return bake(16, 16, 8, 14, (X) => { X.translate(8, 14); ground(X, -6.5, 6.5);
    const lt = shade(col, 0.22), dk = shade(col, -0.3);
    HD.rbox(X, -6.6, -9, 13.2, 9, 0.6, col, { lw: 1, li: 0.25, dk: 0.4 }); // front face
    HD.poly(X, [[-6.6, -9], [-4.8, -12.4], [6.6, -12.4], [6.6, -9]], lt, { lw: 0.9, li: 0.4, dk: 0.2 }); // lid in 3/4
    for (let i = 1; i < 3; i++) HD.curve(X, [[-6, -9 + i * 3], [6, -9 + i * 3]], rgba(dk, 0.7), 0.45);
    HD.curve(X, [[-6, -8.4], [6, -0.6]], dk, 0.9); HD.curve(X, [[-6, -8.4], [6, -0.6]], lt, 0.4);
    for (const x of [-5.6, 5.6]) { HD.rbox(X, x - 0.9, -9, 1.8, 9, 0.2, shade(col, -0.12), { lw: 0.55, li: 0.3 }); nail(X, x, -8); nail(X, x, -1.2); }
    HD.curve(X, [[-4.4, -11.7], [6, -11.7]], 'rgba(255,240,210,0.35)', 0.45); grainV(X, -6, -9, 0, 4, 12);
  }); }
  function barrel(col = '#4a5a6a', fire = false) { return bake(14, 18, 7, 16, (X) => { X.translate(7, 16); ground(X, -5.5, 5.5);
    const body = [[-5, -13.6], [-5.8, -7], [-5, -0.4], [5, -0.4], [5.8, -7], [5, -13.6]];
    HD.blob(X, body, col, { lw: 1, li: 0.38, dk: 0.45 });
    HD.clipTo(X, body, () => { for (const y of [-11.4, -3]) { D.rr(X, -7, y, 14, 1.4, 0.3, IRON, null); D.line(X, [[-7, y + 0.3], [7, y + 0.3]], 'rgba(255,255,255,0.3)', 0.3); }
      for (let i = 0; i < 4; i++) HD.curve(X, [[-3.4 + i * 2.3, -13.4], [-3.8 + i * 2.5, -7], [-3.4 + i * 2.3, -0.6]], 'rgba(0,0,0,0.22)', 0.35);
      D.ell(X, 2.6, -6, 1.6, 1.1, 'rgba(150,80,30,0.45)', null); D.ell(X, -3, -9, 1, 0.7, 'rgba(150,80,30,0.35)', null); });
    HD.oval(X, 0, -13.6, 5, 1.6, shade(col, 0.12), { lw: 0.8, li: 0.3 });
    if (fire) { D.ell(X, 0, -13.6, 3.8, 1.1, '#2a1a10', null); D.ell(X, 0, -13.8, 3.2, 0.8, '#ff8a2a', null); D.ell(X, 0, -14, 1.8, 0.45, '#ffe080', null); HD.glow(X, 0, -15, 6, '#ffb040', 0.35); }
    else { D.ell(X, 0, -13.6, 3.6, 1, shade(col, -0.2), null); D.ell(X, 1.8, -13.7, 0.8, 0.35, '#2a2a2a', null); }
  }); }
  function hay() { return bake(22, 16, 11, 14, (X) => { X.translate(11, 14); ground(X, -9, 9);
    HD.rbox(X, -9, -8, 18, 8, 2, '#d0aa56', { lw: 1, li: 0.3, dk: 0.4 });
    HD.poly(X, [[-9, -8], [-7, -11.6], [9, -11.6], [9, -8]], '#ead083', { lw: 0.9, li: 0.4, dk: 0.2 });
    for (let i = 0; i < 12; i++) { const x = -8.4 + i * 1.5; HD.curve(X, [[x, -7.4], [x - 0.3, -4], [x + 0.2, -0.8]], 'rgba(140,100,30,0.45)', 0.35); }
    for (let i = 0; i < 8; i++) HD.curve(X, [[-6.6 + i * 2, -11.2], [-5.8 + i * 2, -8.6]], 'rgba(160,120,40,0.4)', 0.35);
    for (const x of [-4, 4]) { HD.curve(X, [[x, -11.6], [x - 0.8, -8], [x - 0.8, 0]], '#7a3a20', 0.8); }
    for (const [x, y, a] of [[-9.6, -3, 0.6], [9.4, -5, -0.5], [-2, 0.4, 0.2], [6, 0.2, -0.3]]) HD.curve(X, [[x, y], [x + Math.cos(a) * 2, y + Math.sin(a) * 1.4]], '#c49a40', 0.5);
  }); }
  function trough() { return bake(24, 12, 12, 10, (X) => { X.translate(12, 10); ground(X, -10, 10);
    HD.poly(X, [[-10, -6], [10, -6], [9, 0], [-9, 0]], WD, { lw: 1, li: 0.3, dk: 0.4 });
    HD.poly(X, [[-10, -6], [-8.6, -8.4], [8.6, -8.4], [10, -6]], WDD, { lw: 0.8, li: 0.2 });
    D.ell(X, 0, -7.2, 8.2, 0.9, '#7aa0b8', null); D.ell(X, -2, -7.4, 3, 0.3, 'rgba(255,255,255,0.5)', null);
    D.rr(X, -7.6, -7.9, 4, 0.8, 0.3, '#a8c060', null); D.rr(X, 3, -7.8, 3, 0.7, 0.3, '#98b050', null);
    for (const x of [-7, 7]) { HD.rbox(X, x - 1, -6, 2, 6, 0.3, WDD, { lw: 0.6 }); nail(X, x, -4.6); }
    grainV(X, -9, -6, 0, 6, 18); HD.curve(X, [[-9.4, -5.4], [9.4, -5.4]], 'rgba(255,230,190,0.35)', 0.4);
  }); }
  function woodpile() { return bake(28, 18, 14, 15, (X) => { X.translate(14, 15); ground(X, -12, 12);
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const x = -9 + i * 4.4 + row * 2.2, y = -3 - row * 3.8;
      HD.oval(X, x, y, 2.2, 2, '#c49a68', { lw: 0.8, li: 0.4, dk: 0.3 }); D.ell(X, x, y, 1.3, 1.15, null, 'rgba(130,90,50,0.6)', 0.4); D.ell(X, x, y, 0.5, 0.45, 'rgba(130,90,50,0.6)', null);
      HD.curve(X, [[x - 1.6, y - 1.2], [x - 0.6, y - 1.7]], 'rgba(255,240,210,0.5)', 0.35); }
    HD.curve(X, [[-12, -0.6], [12, -0.6]], 'rgba(60,40,20,0.35)', 0.6);
  }); }
  function lanternPost() { return bake(16, 40, 8, 37, (X) => { X.translate(8, 37); ground(X, -2, 2);
    HD.rbox(X, -1.3, -32, 2.6, 32, 0.5, WDD, { lw: 0.9, li: 0.3 }); grainV(X, -1.2, -32, 0, 2, 2.4, 'rgba(0,0,0,0.25)');
    HD.rbox(X, -1.2, -31.6, 7, 1.6, 0.4, WDD, { lw: 0.7 }); HD.curve(X, [[5, -30], [5, -28.4]], '#2a2420', 0.5);
    HD.rbox(X, 3, -28.6, 4, 1, 0.3, IRON, { lw: 0.5 });
    HD.glow(X, 5, -25, 7, '#ffcf70', 0.4);
    HD.rbox(X, 3.2, -27.6, 3.6, 5, 0.8, '#ffe39a', { lw: 0.75, li: 0.5, dk: 0.15 }); D.ell(X, 5, -25, 0.9, 1.3, '#fff6d0', null);
    for (const x of [3.6, 6.4]) D.line(X, [[x, -27.4], [x, -22.8]], IRON, 0.4);
    HD.rbox(X, 3, -22.8, 4, 0.9, 0.3, IRON, { lw: 0.5 });
  }); }
  function stump() { return bake(18, 14, 9, 11, (X) => { X.translate(9, 11); ground(X, -8, 8);
    HD.blob(X, [[-6, -6], [-6.5, 0], [-8, 1.5], [8, 1.5], [6.5, 0], [6, -6]], PAL.bark, { lw: 1, li: 0.3, dk: 0.4 });
    for (const x of [-4, -1, 2.6, 5]) HD.curve(X, [[x, -5], [x - 0.3, 0.6]], 'rgba(0,0,0,0.3)', 0.4);
    HD.oval(X, 0, -6, 6, 2.6, '#cfa774', { lw: 1, li: 0.35, dk: 0.25 }); D.ell(X, 0, -6, 4, 1.6, null, '#9a7048', 0.45); D.ell(X, 0, -6, 2, 0.8, null, '#9a7048', 0.45);
    D.ell(X, -4.6, -1, 1.6, 0.8, 'rgba(90,130,50,0.7)', null); HD.curve(X, [[0.4, -6], [3.4, -7.2]], 'rgba(90,60,30,0.6)', 0.4);
  }); }
  function logH(len) { return bake(len + 6, 12, (len + 6) / 2, 10, (X) => { X.translate((len + 6) / 2, 10); ground(X, -len / 2, len / 2);
    HD.rbox(X, -len / 2, -8, len, 7, 3.4, PAL.bark, { lw: 1, li: 0.3, dk: 0.45 });
    for (let i = 0; i < 6; i++) { const x = -len / 2 + 3 + i * len / 6; HD.curve(X, [[x, -6], [x + 3, -5.6], [x + 5, -6.2]], 'rgba(0,0,0,0.3)', 0.4); }
    D.ell(X, -len / 4, -2.2, 2.4, 1, 'rgba(90,130,50,0.7)', null);
    HD.oval(X, len / 2 - 0.5, -4.5, 2.4, 3.4, '#cfa774', { lw: 0.9, li: 0.3 }); D.ell(X, len / 2 - 0.5, -4.5, 1.2, 1.8, null, '#8a6040', 0.45);
  }); }

  // ---------- camp, village and interior props ----------
  function tent(col = '#5a6a4a') { return bake(44, 32, 22, 29, (X) => { X.translate(22, 29); ground(X, -19, 19);
    const lt = shade(col, 0.14), dk = shade(col, -0.3);
    HD.poly(X, [[-19, 0], [0, -24], [6, 0]], lt, { lw: 1.2, li: 0.35, dk: 0.25 }); // sunlit left panel
    HD.poly(X, [[0, -24], [19, 0], [6, 0]], dk, { lw: 1.2, li: 0.2, dk: 0.3 }); // shaded right panel
    for (let i = 1; i < 4; i++) { HD.curve(X, [[-19 + i * 4.6, 0], [0, -24]], rgba(shade(col, -0.45), 0.35), 0.45); }
    HD.curve(X, [[0, -24], [6, 0]], rgba(OUT, 0.6), 0.7);
    HD.poly(X, [[-1.6, 0], [2.2, -15], [5.6, 0]], '#1a1410', { lw: 0.8, li: 0 }); // door
    HD.poly(X, [[2.2, -15], [5.6, 0], [9, 0]], shade(col, 0.05), { lw: 0.8, li: 0.3 }); // flap folded back
    HD.rbox(X, -11, -8.6, 3.4, 2.6, 0.4, '#b8a070', { lw: 0.6, li: 0.3 }); // patch
    for (const [a, b] of [[[-19, 0], [-22, 1.6]], [[19, 0], [22, 1.6]]]) { D.line(X, [a, b], '#d8d0c0', 0.5); HD.rbox(X, b[0] - 0.5, b[1] - 1.4, 1, 2.2, 0.2, PAL.woodD || WDD, { lw: 0.4 }); }
    HD.rbox(X, -0.6, -27, 1.2, 4, 0.3, WDD, { lw: 0.6 });
  }); }
  function doghouse() { return bake(26, 26, 13, 23, (X) => { X.translate(13, 23); ground(X, -10, 10);
    HD.rbox(X, -9, -14, 18, 14, 0.6, '#a2703e', { lw: 1, li: 0.3, dk: 0.4 });
    HD.clipTo(X, [[-9, -14], [9, -14], [9, 0], [-9, 0]], () => { for (let i = 0; i < 4; i++) HD.curve(X, [[-9, -10.6 + i * 3.4], [9, -10.6 + i * 3.4]], 'rgba(60,36,18,0.45)', 0.5); grainV(X, -9, -14, 0, 5, 18, 'rgba(60,36,18,0.18)'); });
    HD.poly(X, [[-4, 0], [-4, -6.6], [0, -9.4], [4, -6.6], [4, 0]], '#1a1008', { lw: 0.9, li: 0 });
    HD.poly(X, [[-12, -12.6], [0, -22.6], [12, -12.6], [10.4, -11], [0, -19.4], [-10.4, -11]], '#b0402e', { lw: 1, li: 0.35, dk: 0.35 });
    for (let i = 1; i < 4; i++) HD.curve(X, [[-12 + i * 2.8, -12.6 + i * 2.5], [-10.4 + i * 2.6, -11 + i * 2.1]], 'rgba(70,20,14,0.5)', 0.45);
    HD.rbox(X, -3.4, -14.6, 6.8, 2.4, 0.4, '#efe2c0', { lw: 0.6, li: 0.4 }); HD.curve(X, [[-2.2, -13.4], [2.2, -13.4]], '#6a4a2a', 0.5); // name plate
    HD.oval(X, 7, -1.2, 2.4, 1.1, '#9aa0a8', { lw: 0.6, li: 0.4 }); D.ell(X, 7, -1.5, 1.6, 0.5, '#6a4a2a', null); // bowl
  }); }
  function scarecrow() { return bake(30, 44, 15, 41, (X) => { X.translate(15, 41); ground(X, -3, 3);
    HD.rbox(X, -1.2, -34, 2.4, 34, 0.6, WDD, { lw: 0.9, li: 0.3 }); HD.rbox(X, -13, -27, 26, 2.4, 0.6, WDD, { lw: 0.9, li: 0.3 });
    const coat = '#6a5a8a';
    HD.blob(X, [[-12.4, -27.8], [-6, -28.4], [-6, -24.4], [-12.4, -24.6]], coat, { lw: 0.85, li: 0.3 }); HD.blob(X, [[12.4, -27.8], [6, -28.4], [6, -24.4], [12.4, -24.6]], shade(coat, -0.12), { lw: 0.85, li: 0.3 });
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) HD.curve(X, [[sx * 12.2, -26.6 + i * 0.7], [sx * (14.6 + (i % 2)), -26 + i * 1.3]], '#d8b860', 0.6);
    const body = [[-6, -28.4], [6, -28.4], [8, -14], [4.6, -12], [2, -13.6], [0, -12], [-2.4, -13.6], [-4.6, -12], [-8, -14]];
    HD.blob(X, body, coat, { lw: 1, li: 0.32, dk: 0.4 });
    HD.clipTo(X, body, () => { HD.rbox(X, -3.6, -23, 3, 3, 0.3, '#c8a040', { lw: 0.5 }); HD.rbox(X, 1.4, -19, 3.2, 3.2, 0.3, '#7a9a5a', { lw: 0.5 }); for (const [x, y] of [[-2.1, -21.5], [3, -17.4]]) for (let k = -1; k < 2; k++) D.line(X, [[x - 1.2, y + k], [x + 1.2, y + k]], 'rgba(40,30,20,0.5)', 0.3); HD.curve(X, [[0, -28], [0, -13]], rgba(OUT, 0.45), 0.5); });
    for (let i = 0; i < 5; i++) HD.curve(X, [[-5 + i * 2.5, -13.4], [-5.4 + i * 2.6, -10]], '#d8b860', 0.7);
    HD.oval(X, 0, -32, 4.4, 4.2, '#e6cf98', { lw: 0.95, li: 0.35, dk: 0.3 }); // sack head
    HD.curve(X, [[-3.4, -29.2], [0, -28.4], [3.4, -29.2]], '#8a6a3a', 0.6);
    for (const x of [-1.6, 1.6]) { D.line(X, [[x - 0.7, -33.2], [x + 0.7, -32]], '#2a1a12', 0.5); D.line(X, [[x + 0.7, -33.2], [x - 0.7, -32]], '#2a1a12', 0.5); }
    HD.curve(X, [[-2, -30.2], [-0.6, -30.8], [0.8, -30.2], [2, -30.8]], '#2a1a12', 0.5);
    HD.oval(X, 0, -35.4, 6.6, 1.5, '#7a5a34', { lw: 0.9, li: 0.3 }); HD.poly(X, [[-3.6, -35.6], [-3, -39.6], [3, -39.6], [3.6, -35.6]], '#8a6a40', { lw: 0.9, li: 0.35 }); D.rr(X, -3.4, -37, 6.8, 1, 0.2, '#5a2a1a', null);
    for (const [x, y, a] of [[-4.4, -34, 2.6], [4, -34.4, 0.5]]) HD.curve(X, [[x, y], [x + Math.cos(a) * 1.6, y + 1.2]], '#d8b860', 0.5);
  }); }
  function firepit() { return bake(44, 26, 22, 16, (X) => { X.translate(22, 16);
    HD.oval(X, 0, -1, 13.4, 5.8, '#2a2420', { lw: 0.6, li: 0 }); D.ell(X, 0, -1, 9.4, 3.9, '#1a120e', null);
    HD.glow(X, 0, -1.5, 9, '#ff9a3a', 0.35);
    for (let i = 0; i < 6; i++) D.ell(X, -5 + i * 2, -1 + (i % 2) * 0.8, 1.4, 0.8, i % 2 ? '#e86a1c' : '#ffb040', null);
    for (const [a, b, c] of [[[-8, 1], [6, -4], '#5a3a22'], [[-6, -4.4], [8, 0.6], '#6a4428'], [[-3, 1.6], [2, -5], '#7a5232']]) { HD.limb(X, [a, b], [2.2, 1.9], c, { lw: 0.9, li: 0.3 }); HD.oval(X, b[0], b[1], 1, 1, '#c4945c', { lw: 0.5 }); D.ell(X, a[0], a[1], 0.8, 0.8, '#ff7a2a', null); }
    const n = 14, order = []; for (let i = 0; i < n; i++) order.push(i); order.sort((a, b) => Math.sin(a / n * T2) - Math.sin(b / n * T2));
    for (const i of order) { const a = i / n * T2, x = Math.cos(a) * 15.5, y = Math.sin(a) * 6.6 - 1, tone = ['#8a8580', '#a09a92', '#76726c', '#948e86'][i % 4]; HD.oval(X, x, y, 3.6, 2.7, tone, { lw: 0.9, li: 0.45, dk: 0.4 }); if (i % 3 === 0) D.ell(X, x - 1, y - 0.6, 1, 0.5, 'rgba(110,140,70,0.6)', null); }
  }); }
  function chest(open = false) { return bake(20, 18, 10, 15, (X) => { X.translate(10, 15); ground(X, -8, 8);
    HD.rbox(X, -8, -9, 16, 9, 1, '#74482a', { lw: 1, li: 0.3, dk: 0.4 }); HD.curve(X, [[-7.6, -5], [7.6, -5]], '#3a2418', 0.7); grainV(X, -8, -9, 0, 4, 16);
    if (open) { HD.rbox(X, -8, -16, 16, 7, 1.5, '#84562e', { lw: 1, li: 0.3 }); HD.rbox(X, -7, -9.6, 14, 3, 0.5, '#1a1008', { lw: 0 }); for (const x of [-3.4, -0.6, 2.4]) HD.oval(X, x, -9.6, 1.6, 0.9, '#f0c850', { lw: 0.4, li: 0.5 }); HD.glow(X, 0, -10, 6, '#ffd860', 0.25); }
    else HD.poly(X, [[-8.5, -9], [-8.5, -11.4], [-6.4, -13.4], [6.4, -13.4], [8.5, -11.4], [8.5, -9]], '#86582f', { lw: 1, li: 0.4, dk: 0.25 });
    for (const x of [-8, 6.4]) HD.rbox(X, x, open ? -9 : -13.2, 1.6, open ? 9 : 13.2, 0.3, IRON, { lw: 0.5, li: 0.4 });
    HD.rbox(X, -1.6, -10.4, 3.2, 3.4, 0.5, '#e0b860', { lw: 0.6, li: 0.5 }); D.ell(X, 0, -8.8, 0.45, 0.6, '#3a2a10', null);
  }); }
  function bedI() { return bake(26, 38, 13, 35, (X) => { X.translate(13, 35);
    HD.rbox(X, -11, -34, 22, 34, 1.5, '#5e3c24', { lw: 1, li: 0.3, dk: 0.4 }); HD.rbox(X, -11, -36, 22, 4, 1.2, '#6e4a2c', { lw: 0.9, li: 0.35 });
    HD.rbox(X, -9.5, -32, 19, 30, 1, '#e2d6bc', { lw: 0.8, li: 0.3 });
    HD.rbox(X, -6.4, -31, 12.8, 6.4, 2.4, '#f6efe2', { lw: 0.75, li: 0.4, dk: 0.25 }); HD.curve(X, [[-4, -28], [4, -28]], 'rgba(150,140,120,0.5)', 0.5);
    const quilt = [[-10, -21], [10, -21], [10, -2.4], [-10, -2.4]]; HD.rbox(X, -10, -21, 20, 18.6, 1, '#6a7a9a', { lw: 0.85, li: 0.32, dk: 0.4 });
    HD.clipTo(X, quilt, () => { for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) if ((i + k) % 2) D.rr(X, -10 + k * 5, -21 + i * 6.2, 5, 6.2, 0, 'rgba(255,255,255,0.12)', null); HD.curve(X, [[-10, -20], [10, -20]], 'rgba(255,255,255,0.4)', 0.8); });
  }); }
  function table() { return bake(34, 28, 17, 24, (X) => { X.translate(17, 24); ground(X, -14, 14);
    for (const x of [-14, 11]) HD.rbox(X, x, -18, 3, 18, 0.5, '#4a3020', { lw: 0.8, li: 0.3 });
    HD.rbox(X, -15, -22, 30, 12, 1.2, '#94693f', { lw: 1, li: 0.38, dk: 0.3 }); HD.rbox(X, -15, -11, 30, 3, 0.8, '#6a4a2e', { lw: 0.8, li: 0.25 });
    for (let i = 0; i < 3; i++) HD.curve(X, [[-14, -18.6 + i * 3.4], [14, -18.6 + i * 3.4]], 'rgba(60,36,18,0.3)', 0.5);
    HD.rbox(X, -7, -20, 5.4, 4, 1, '#e2dacb', { lw: 0.6, li: 0.4 }); D.ell(X, -4.3, -19.4, 1.6, 0.5, '#7a5a3a', null); // mug
    HD.oval(X, 6, -19, 3.6, 1.7, '#b9a78a', { lw: 0.6, li: 0.4 }); HD.rbox(X, 4.2, -20.8, 3.6, 2.2, 0.8, '#e8d9b4', { lw: 0.5, li: 0.4 });
    // v1.18.5: low squat candle with a soft warm glow (the tall cream stick + yellow flame read as a quest "!")
    HD.glow(X, 6, -21.8, 6.5, '#ff9a3c', 0.34); D.ell(X, 6, -21.8, 1.1, 0.9, '#ff9e48', null);
  }); }
  function stove() { return bake(22, 30, 11, 27, (X) => { X.translate(11, 27); ground(X, -9, 9);
    HD.rbox(X, -2, -28, 4, 9, 0.4, '#2e2a28', { lw: 0.8, li: 0.35 });
    HD.rbox(X, -9, -20, 18, 20, 1.5, '#403b38', { lw: 1, li: 0.35, dk: 0.4 }); HD.rbox(X, -9.4, -21.4, 18.8, 3, 0.8, '#55504c', { lw: 0.8, li: 0.4 });
    HD.rbox(X, -6, -13, 12, 8, 1, '#1a1210', { lw: 0.8 });
    X.fillStyle = D.rgrad(X, 0, -8, 0, 6, [[0, '#ffd070'], [0.5, '#ff8a2a'], [1, '#801c0c']]); X.fillRect(-5, -12, 10, 6);
    for (let i = 0; i < 3; i++) D.line(X, [[-4 + i * 4, -12], [-4 + i * 4, -6]], '#2a2220', 0.7);
    HD.glow(X, 0, -9, 9, '#ff9a40', 0.3); for (const x of [-7, 7]) HD.oval(X, x, -0.4, 1.4, 0.8, '#2a2624', { lw: 0.5 });
  }); }
  function shelf() { return bake(30, 34, 15, 31, (X) => { X.translate(15, 31); ground(X, -13, 13);
    HD.rbox(X, -13, -30, 26, 30, 1, '#5e4129', { lw: 1, li: 0.3, dk: 0.4 });
    for (let i = 0; i < 3; i++) { HD.rbox(X, -11.6, -28 + i * 9.5, 23.2, 8, 0.5, '#2a1d14', { lw: 0 }); HD.rbox(X, -12, -20.4 + i * 9.5, 24, 1.6, 0.3, '#94693f', { lw: 0.5, li: 0.4 }); }
    const items = [[0, 0, 'b', '#a8443a'], [0, 1, 'j'], [0, 3, 'b', '#3e6a8e'], [0, 4, 'b', '#7a6a3a'], [1, 0, 'j'], [1, 1, 'p'], [1, 2, 'p'], [1, 4, 'b', '#4e7a44'], [2, 0, 'b', '#3e6a8e'], [2, 2, 'j'], [2, 3, 'b', '#a8443a'], [2, 5, 'j']];
    for (const [i, k, t, c] of items) { const x = -11 + k * 4, y = -21 + i * 9.5;
      if (t === 'b') { HD.rbox(X, x, y - 6, 2.8, 6, 0.3, c, { lw: 0.45, li: 0.4 }); D.line(X, [[x + 0.4, y - 4.6], [x + 2.4, y - 4.6]], 'rgba(255,240,200,0.6)', 0.3); }
      else if (t === 'j') { HD.rbox(X, x, y - 4.6, 3.2, 4.6, 0.8, '#a8b0b8', { lw: 0.45, li: 0.5 }); D.rr(X, x + 0.3, y - 5.2, 2.6, 0.8, 0.2, '#7a5a3a', null); }
      else HD.oval(X, x + 1.6, y - 2, 1.9, 2, '#d0a464', { lw: 0.45, li: 0.4 }); }
  }); }
  function rug() { return bake(44, 26, 22, 13, (X) => { X.translate(22, 13);
    HD.rbox(X, -20, -11, 40, 22, 3, '#86342a', { lw: 0.8, li: 0.25, dk: 0.3 });
    D.rr(X, -16, -8, 32, 16, 2, null, '#e0b468', 1.1); HD.rbox(X, -11, -4.5, 22, 9, 1.5, '#5e2622', { lw: 0.6, li: 0.2 }); D.rr(X, -11, -4.5, 22, 9, 1.5, null, '#e0b468', 0.6);
    for (const [x, y] of [[-14, -6], [14, -6], [-14, 6], [14, 6], [0, 0]]) HD.poly(X, [[x, y - 1.6], [x + 1.6, y], [x, y + 1.6], [x - 1.6, y]], '#e0b468', { lw: 0.4, li: 0.3 });
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) D.line(X, [[s * 20, -9 + i * 2.2], [s * 21.6, -9 + i * 2.2]], '#e8d0a0', 0.4);
  }); }
  function signBoard() { return bake(26, 30, 13, 28, (X) => { X.translate(13, 28); ground(X, -9, 9);
    for (const x of [-9, 7]) HD.rbox(X, x, -20, 2, 20, 0.4, WDD, { lw: 0.8, li: 0.3 });
    HD.rbox(X, -11, -24, 22, 11, 1, '#a27a4c', { lw: 1, li: 0.38, dk: 0.35 }); grainV(X, -11, -24, -13, 5, 22, 'rgba(60,36,18,0.25)');
    for (const [y, l, w] of [[-20.5, 15, 0.9], [-17.5, 12, 0.9], [-15, 14, 0.7]]) HD.curve(X, [[-8, y], [-8 + l, y]], '#3a2a1a', w);
    for (const [x, y] of [[-9.6, -22.6], [9.6, -22.6], [-9.6, -14.4], [9.6, -14.4]]) nail(X, x, y);
  }); }
  function skullProp() { return bake(18, 16, 9, 15, (X) => { X.translate(9, 15); ground(X, -5, 5);
    HD.oval(X, 0, -8, 5.2, 4.6, '#ece4d6', { lw: 0.9, li: 0.45, dk: 0.35 }); HD.rbox(X, -3.2, -4.4, 6.4, 3.4, 0.8, '#dcd4c6', { lw: 0.7, li: 0.35 });
    for (const x of [-2.1, 2.1]) HD.oval(X, x, -8.2, 1.4, 1.6, '#1a1210', { lw: 0 }); HD.poly(X, [[-0.6, -6.2], [0.6, -6.2], [0, -5]], '#2a1a12', { lw: 0 });
    for (let i = 0; i < 4; i++) D.line(X, [[-2.2 + i * 1.5, -4], [-2.2 + i * 1.5, -1.6]], '#2a1a12', 0.5);
    HD.curve(X, [[1.6, -12], [2.6, -10.4], [2, -9.6]], 'rgba(60,40,20,0.6)', 0.4); D.ell(X, -3, -2, 1.6, 0.6, 'rgba(90,130,50,0.7)', null);
  }); }
  function well() { return bake(26, 34, 13, 30, (X) => { X.translate(13, 30); ground(X, -9, 9);
    HD.rbox(X, -9, -10, 18, 10, 2, '#86827a', { lw: 1, li: 0.35, dk: 0.4 });
    HD.clipTo(X, [[-9, -10], [9, -10], [9, 0], [-9, 0]], () => { for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) { const x = -9 + k * 4.4 + (r % 2) * 2.2, y = -9.6 + r * 2.5; HD.rbox(X, x, y, 4, 2.2, 0.6, ['#8e8a82', '#7a766e', '#969088'][(r + k) % 3], { lw: 0.4, li: 0.3 }); } });
    HD.oval(X, 0, -10, 9, 3.4, '#96928a', { lw: 1, li: 0.4 }); D.ell(X, 0, -10, 6.5, 2.2, '#0e161a', null); D.ell(X, -1.4, -10.3, 2.6, 0.6, 'rgba(120,170,200,0.35)', null);
    for (const x of [-8.5, 6.7]) HD.rbox(X, x, -26, 1.8, 16, 0.4, WDD, { lw: 0.8, li: 0.3 });
    HD.poly(X, [[-12, -24], [0, -31], [12, -24], [10, -22], [0, -28], [-10, -22]], '#74503a', { lw: 1, li: 0.35, dk: 0.35 });
    for (let i = 1; i < 4; i++) HD.curve(X, [[-12 + i * 3, -24 - i * 1.75], [-10 + i * 2.5, -22 - i * 1.5]], 'rgba(40,20,10,0.4)', 0.45);
    HD.rbox(X, -7, -20.8, 14, 1.6, 0.6, WD, { lw: 0.7, li: 0.35 }); HD.curve(X, [[0, -20], [0, -14]], '#b8a070', 0.45);
    HD.poly(X, [[-1.8, -14.6], [1.8, -14.6], [1.5, -11.4], [-1.5, -11.4]], '#7a5a3a', { lw: 0.6, li: 0.35 }); D.line(X, [[-1.7, -13.6], [1.7, -13.6]], IRON, 0.4);
  }); }
  function clothesline() { return bake(54, 30, 27, 27, (X) => { X.translate(27, 27); ground(X, -26, 26);
    for (const x of [-25, 23]) HD.rbox(X, x, -24, 1.8, 24, 0.4, WDD, { lw: 0.8, li: 0.3 });
    HD.curve(X, [[-24, -22], [0, -20], [24, -22]], '#e2dacb', 0.45);
    const cloth = (pts, c) => { HD.blob(X, pts, c, { lw: 0.7, li: 0.35, dk: 0.35 }); };
    cloth([[-18, -21.6], [-10, -21], [-10, -13], [-18, -13.5]], '#b04e3c'); HD.curve(X, [[-17, -18], [-11, -17.6]], 'rgba(255,230,200,0.5)', 0.4);
    cloth([[-6, -20.6], [3, -20.4], [4, -15], [1, -14], [-1.5, -16], [-4, -14], [-7, -15]], '#4e7092');
    cloth([[8, -20.6], [15, -21], [15.5, -10], [12, -10], [11.5, -15], [11, -10], [7.5, -10]], '#5e5444');
    for (const x of [-17, -11, -5, 2, 9, 14]) HD.rbox(X, x - 0.4, -22.4, 0.8, 1.8, 0.2, '#d8c8a0', { lw: 0.3 });
  }); }
  // base garden bed (built from the base menu): wooden frame, soil furrows, three crops
  function packSprBedHD(ctx, x, y, b) {
    HD.rbox(ctx, x - 16, y - 9, 32, 11, 1.2, '#6a4628', { lw: 1, li: 0.3, dk: 0.4 });
    HD.rbox(ctx, x - 14, y - 10.6, 28, 7, 1, '#3e2a1c', { lw: 0.6, li: 0.15 });
    for (let i = 0; i < 3; i++) HD.curve(ctx, [[x - 13, y - 9 + i * 2], [x + 13, y - 9 + i * 2]], 'rgba(20,12,6,0.5)', 0.6);
    for (const xx of [x - 15, x + 13.4]) { HD.rbox(ctx, xx, y - 9, 1.6, 11, 0.3, '#5a3a20', { lw: 0.5 }); }
    for (let i = 0; i < 3; i++) {
      const px = x - 8 + i * 8;
      for (const [dx, dy, a] of [[-1.6, -9, -0.6], [1.6, -9.6, 0.6], [0, -11, 0]]) HD.blob(ctx, [[px, y - 5], [px + dx - 0.9, y + dy + 1.8], [px + dx + Math.sin(a) * 1.4, y + dy - 1.2], [px + dx + 1, y + dy + 1.6]], '#4e8a34', { lw: 0.5, li: 0.35 });
      HD.curve(ctx, [[px, y - 4], [px, y - 13]], '#3a6a28', 0.9);
      if (!b || !b.picked) HD.oval(ctx, px, y - 14, 2.4, 1.9, b && b.wet ? '#e04030' : '#5aa038', { lw: 0.6, li: 0.45 });
    }
  }

  // wrecked trader caravan (event prop): same layout as before, shaded, baked once per state
  function caravan(looted) { return bake(90, 60, 58, 42, (X) => { X.translate(58, 42); ground(X, -28, 26, 6);
    HD.limb(X, [[-28, -4], [-42, 2], [-50, 10]], [2.2, 2, 1.8], '#6a4a28', { lw: 0.9, li: 0.3 }); HD.limb(X, [[-50, 10], [-56, 16]], [1.4, 0.8], '#4a3018', { lw: 0.7 }); HD.limb(X, [[-50, 10], [-54, 8]], [1.2, 0.6], '#4a3018', { lw: 0.6 });
    HD.rbox(X, -18, 0.2, 36, 1.8, 0.6, '#2a2018', { lw: 0.5 });
    const wheel = (wx) => { HD.oval(X, wx, -1, 7.6, 7.6, '#3a3028', { lw: 1, li: 0.3 }); HD.oval(X, wx, -1, 5.6, 5.6, '#6a5640', { lw: 0.7, li: 0.35 }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; D.line(X, [[wx + Math.cos(a) * 5.2, -1 + Math.sin(a) * 5.2], [wx - Math.cos(a) * 5.2, -1 - Math.sin(a) * 5.2]], '#3a2c1e', 0.7); } HD.oval(X, wx, -1, 1.8, 1.8, IRON, { lw: 0.5, li: 0.5 }); };
    wheel(16);
    const bodyC = looted ? '#6a5440' : '#8e6638';
    HD.rbox(X, -26, -16, 52, 14, 2, bodyC, { lw: 1.15, li: 0.32, dk: 0.4 }); grainV(X, -26, -16, -2, 9, 52, 'rgba(50,30,14,0.3)');
    HD.rbox(X, -26, -8, 52, 3, 0.5, shade(bodyC, -0.2), { lw: 0.6, li: 0.3 }); for (const x of [-22, 22]) { HD.rbox(X, x - 0.8, -16, 1.6, 10, 0.3, '#3a2818', { lw: 0.4 }); nail(X, x, -13); nail(X, x, -9); }
    const cv = looted ? '#6e5e4c' : '#d8c8a4';
    const cover = [[-18, -16], [20, -16], [18, -32], [2, -38], [-14, -30]];
    HD.blob(X, cover, cv, { lw: 1, li: 0.35, dk: 0.4 });
    HD.clipTo(X, cover, () => { for (const x of [-10, -1, 8]) HD.curve(X, [[x, -16], [x + 1, -27], [x - 1, -37]], 'rgba(60,40,20,0.35)', 0.8); HD.rbox(X, -8, -27, 5, 4, 0.5, shade(cv, -0.15), { lw: 0.4 }); if (looted) HD.poly(X, [[2, -30], [8, -26], [4, -22]], '#2a2018', { lw: 0.5 }); });
    HD.blob(X, [[16, -24], [24, -28], [22, -16], [14, -18]], shade(cv, -0.12), { lw: 0.7, li: 0.3 });
    D.line(X, [[-25, -19], [-28, -19], [-28, -15]], '#2a2018', 0.8); HD.glow(X, -28, -11, 6, '#ffd070', looted ? 0.1 : 0.35); HD.rbox(X, -30, -15, 4, 5.4, 0.8, looted ? '#8a7a5a' : '#e8c060', { lw: 0.55, li: 0.5 }); D.ell(X, -28, -12.4, 0.9, 1.3, looted ? '#6a6050' : '#fff4c0', null);
    if (!looted) { HD.rbox(X, 8, -12, 10, 7, 1, '#c8a040', { lw: 0.7, li: 0.4 }); D.line(X, [[8, -9], [18, -9]], '#7a5a20', 0.5); HD.rbox(X, -14, -11, 8, 6, 1, '#6a3a22', { lw: 0.7, li: 0.35 }); HD.rbox(X, -8, -10, 6, 5, 1, '#8a6230', { lw: 0.5, li: 0.35 }); }
    else HD.rbox(X, -6, -12, 9, 5, 1, '#4a3a2c', { lw: 0.6, li: 0.3 });
    wheel(-16);
  }); }
  const CAR = {};
  if (typeof packSprCaravan === 'function') packSprCaravan = function (ctx, x, y, looted) { const k = looted ? 1 : 0; const s = CAR[k] || (CAR[k] = caravan(!!looted)); drawSpr(ctx, s, x, y); };
  if (typeof packSprBed === 'function') packSprBed = packSprBedHD;
  if (typeof bakeAllEnv === 'function') {
    const prev = bakeAllEnv;
    bakeAllEnv = function () {
      const r = prev.apply(this, arguments);
      try {
        ENV.fenceH = fenceH(30); ENV.fenceV = fenceV(30); ENV.fencePost = fencePost(); ENV.mkFenceH = fenceH; ENV.mkFenceV = fenceV;
        ENV.crate = crate(); ENV.crate2 = crate('#6a5a40'); ENV.barrel = barrel(); ENV.barrelFire = barrel('#5a4a40', true);
        if (ENV.barrelRed) ENV.barrelRed = barrel('#8a3a30');
        ENV.tent = tent(); ENV.tent2 = tent('#7a5a3a'); ENV.doghouse = doghouse(); ENV.scarecrow = scarecrow(); ENV.firepit = firepit();
        ENV.chest = chest(false); ENV.chestOpen = chest(true); ENV.bed = bedI(); ENV.table = table(); ENV.stove = stove(); ENV.shelf = shelf(); ENV.rug = rug();
        ENV.sign = signBoard(); ENV.skull = skullProp(); ENV.well = well(); ENV.clothes = clothesline();
        ENV.hay = hay(); ENV.trough = trough(); ENV.woodpile = woodpile(); ENV.lantern = lanternPost(); ENV.stump = stump(); ENV.log = logH(30); ENV.logShort = logH(20);
      } catch (e) { console.warn('hd env', e); }
      return r;
    };
  }
})();
