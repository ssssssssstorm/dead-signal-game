'use strict';
// ===== HD small props (v1.18 art pass): picket fence, crates, barrels, trough, hay, woodpile, lantern post, stump, log =====
// Same bake boxes and anchors as the originals in art_env.js, so placement and colliders don't move.
(() => {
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
  if (typeof bakeAllEnv === 'function') {
    const prev = bakeAllEnv;
    bakeAllEnv = function () {
      const r = prev.apply(this, arguments);
      try {
        ENV.fenceH = fenceH(30); ENV.fenceV = fenceV(30); ENV.fencePost = fencePost(); ENV.mkFenceH = fenceH; ENV.mkFenceV = fenceV;
        ENV.crate = crate(); ENV.crate2 = crate('#6a5a40'); ENV.barrel = barrel(); ENV.barrelFire = barrel('#5a4a40', true);
        if (ENV.barrelRed) ENV.barrelRed = barrel('#8a3a30');
        ENV.hay = hay(); ENV.trough = trough(); ENV.woodpile = woodpile(); ENV.lantern = lanternPost(); ENV.stump = stump(); ENV.log = logH(30); ENV.logShort = logH(20);
      } catch (e) { console.warn('hd env', e); }
      return r;
    };
  }
})();
