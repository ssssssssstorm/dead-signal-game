'use strict';
// ===== HD world props (final art pass): trader stall, boat & pier, wrecked cars, roadside junk and
// signs, farm plants, camp workshop/gates, interior furniture, UFO and alien-lab fixtures.
// Same bake boxes and anchors as the originals, so placement and colliders don't move.
(() => {
  const T2 = Math.PI * 2;
  const WD = '#8a5e36', WDL = '#b4865a', WDD = '#5a3c22', IRON = '#5a5e64';
  const ground = (X, x0, x1, y = 0) => { const g = X.createLinearGradient(0, y - 1.5, 0, y + 1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,16,10,0.35)'); X.fillStyle = g; X.beginPath(); X.ellipse((x0 + x1) / 2, y, (x1 - x0) / 2 + 1, 1.4, 0, 0, T2); X.fill(); };
  const grainV = (X, x, y0, y1, n, w, col = 'rgba(70,46,26,0.35)') => { for (let i = 0; i < n; i++) { const xx = x + (i + 0.5) * w / n; HD.curve(X, [[xx, y0 + 0.6], [xx + Math.sin(i * 1.9) * 0.3, (y0 + y1) / 2], [xx + Math.sin(i * 2.7) * 0.25, y1 - 0.6]], col, 0.35); } };
  const nail = (X, x, y) => { D.ell(X, x, y, 0.38, 0.38, '#3a3a3e', null); D.ell(X, x - 0.1, y - 0.1, 0.15, 0.15, 'rgba(255,255,255,0.6)', null); };
  const rust = (X, r, x0, y0, x1, y1, n, a = 0.45) => { for (let i = 0; i < n; i++) D.ell(X, r.range(x0, x1), r.range(y0, y1), r.range(0.5, 1.8), r.range(0.4, 1.2), rgba(r() < 0.6 ? '#8a4a1e' : '#5a2e12', a * r.range(0.6, 1)), null); };

  function wheel(X, x, y, r) {
    HD.ao(X, x, y + r * 0.5, r * 1.05, 0.28);
    HD.oval(X, x, y, r, r, '#2a2218', { lw: 1, li: 0.3 });
    HD.oval(X, x, y, r * 0.7, r * 0.7, '#8a6a48', { lw: 0.7, li: 0.35 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; D.line(X, [[x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66], [x - Math.cos(a) * r * 0.66, y - Math.sin(a) * r * 0.66]], '#3a2c1e', 0.65); }
    HD.oval(X, x, y, r * 0.22, r * 0.22, IRON, { lw: 0.5, li: 0.5 });
  }

  function stall() {
    return bake(74, 66, 37, 60, (X) => {
      X.translate(37, 60);
      ground(X, -32, 32, 2);
      wheel(X, -20, -8, 5); wheel(X, 20, -8, 5);
      HD.poly(X, [[-30, -22], [30, -22], [27.5, -29], [-27.5, -29]], '#c49a68', { lw: 1, li: 0.4, dk: 0.22 });
      HD.rbox(X, -30, -22, 60, 14, 1.2, '#8a6440', { lw: 1.1, li: 0.3, dk: 0.4 });
      grainV(X, -30, -22, -8, 8, 60);
      for (let i = 1; i < 6; i++) HD.curve(X, [[-30 + i * 10, -21], [-30 + i * 10, -9]], 'rgba(40,24,12,0.35)', 0.55);
      HD.curve(X, [[-28, -20.8], [28, -20.8]], 'rgba(255,230,190,0.4)', 0.5);
      wheel(X, -22, -4.2, 6.4); wheel(X, 22, -4.2, 6.4);
      // goods — large readable shapes on the counter
      const box = (x, y, w, h, c) => { HD.rbox(X, x, y, w, h, 0.6, c, { lw: 0.7, li: 0.35, dk: 0.35 }); HD.poly(X, [[x, y], [x + w, y], [x + w - 0.6, y - 2.2], [x + 0.6, y - 2.2]], shade(c, 0.18), { lw: 0.5, li: 0.4 }); };
      box(-27, -28, 7, 6, '#7a5a3a'); box(-19, -27.5, 6, 5.4, '#6a4a2c');
      HD.oval(X, -10, -26.4, 2.6, 2.4, '#c84a30', { lw: 0.6, li: 0.45 }); D.ell(X, -10.8, -27.2, 0.7, 0.5, 'rgba(255,230,210,0.8)', null);
      HD.oval(X, -5.2, -26, 2.4, 2.2, '#d45a28', { lw: 0.6, li: 0.45 }); D.ell(X, -5.9, -26.7, 0.6, 0.45, 'rgba(255,230,210,0.75)', null);
      HD.rbox(X, -2, -31, 3.2, 8, 0.8, '#4a6a7a', { lw: 0.7, li: 0.4 }); D.ell(X, -0.4, -31, 1.5, 0.7, '#6a8a9a', null);
      HD.rbox(X, 2.6, -30, 3, 7, 0.8, '#3a5a4a', { lw: 0.7, li: 0.4 }); D.ell(X, 4.1, -30, 1.4, 0.65, '#5a7a6a', null);
      box(7, -27, 6, 5, '#9aa4a8'); box(14, -28, 7, 6, '#8a6230');
      HD.rbox(X, 22, -30, 5, 7, 0.7, '#c8a040', { lw: 0.6, li: 0.4 }); D.line(X, [[22.4, -27], [26.6, -27]], '#7a5a20', 0.45);
      // posts
      HD.rbox(X, -30.6, -52, 3.2, 32, 0.5, WDD, { lw: 0.85, li: 0.3 }); HD.rbox(X, 27.4, -52, 3.2, 32, 0.5, WDD, { lw: 0.85, li: 0.3 });
      HD.curve(X, [[-29.4, -50], [-29.4, -22]], 'rgba(255,230,190,0.28)', 0.5);
      // hanging flaps, then canopy roof
      for (let i = 0; i < 6; i++) {
        const x = -33 + i * 11, col = i % 2 ? '#d4c4a0' : '#8a3a2e';
        HD.blob(X, [[x, -50], [x + 11, -50], [x + 11, -38], [x + 5.5, -34.5], [x, -38]], col, { lw: 0.9, li: 0.35, dk: 0.35 });
      }
      HD.poly(X, [[-34, -50], [34, -50], [29, -58], [-29, -58]], '#6a4a2e', { lw: 1, li: 0.32, dk: 0.35 });
      HD.rbox(X, -34, -54, 68, 3.2, 0.8, '#5a3c24', { lw: 0.85, li: 0.35 });
      HD.curve(X, [[-28, -56.6], [28, -56.6]], 'rgba(255,230,190,0.28)', 0.5);
      D.line(X, [[22, -38], [22, -34]], '#2a2420', 0.6);
      HD.glow(X, 24, -31, 6, '#ffd070', 0.35);
      HD.rbox(X, 22, -34, 4.2, 5.4, 0.7, '#e8c060', { lw: 0.55, li: 0.5 });
      D.ell(X, 24, -31.4, 0.95, 1.25, '#fff4c0', null);
    });
  }

  function boat() {
    return bake(52, 24, 26, 14, (X) => {
      X.translate(26, 14); X.rotate(-0.12);
      D.ell(X, 0, 4.2, 24, 5.2, 'rgba(10,20,24,0.42)', null);
      const hull = [[-22, 0], [-16, -7], [10, -8], [23, -2], [23, 2], [10, 7], [-16, 6]];
      HD.blob(X, hull, '#6a4a30', { lw: 1.15, li: 0.28, dk: 0.42 });
      HD.blob(X, [[-17, 0], [-13, -4.4], [8, -5], [18, -1], [18, 1.4], [8, 4], [-13, 3.6]], '#3a2818', { lw: 0.7, li: 0.15, dk: 0.25 });
      HD.rbox(X, -10.6, -5, 3.4, 10, 0.5, '#8a6440', { lw: 0.7, li: 0.35 });
      HD.rbox(X, 2.4, -5.2, 3.4, 10.2, 0.5, '#8a6440', { lw: 0.7, li: 0.35 });
      HD.curve(X, [[-16, -6.2], [10, -7.2], [22, -1.6]], 'rgba(255,230,190,0.42)', 0.7);
      HD.limb(X, [[-14, 1], [-26, 8]], [1.6, 1.2], '#a87c50', { lw: 0.8, li: 0.3 });
      HD.oval(X, -27, 8.6, 2.6, 1.3, '#a87c50', { lw: 0.6, li: 0.35 });
      D.ell(X, 13, 0.2, 3.2, 1.6, 'rgba(60,90,100,0.55)', null);
      D.ell(X, 11.6, -0.2, 1.1, 0.4, 'rgba(200,230,240,0.35)', null);
    });
  }

  function pier(len) {
    return bake(20, len + 6, 10, len + 3, (X) => {
      X.translate(10, len + 3);
      for (const x of [-7, 7]) for (let y = 0; y < len; y += 14) {
        HD.rbox(X, x - 1.3, -y - 6, 2.6, 8, 0.5, '#3a2a1e', { lw: 0.65, li: 0.25 });
        D.ell(X, x, -y + 2, 1.6, 0.7, 'rgba(20,30,40,0.35)', null);
      }
      for (let y = 0; y < len; y += 4) {
        const col = (y / 4) % 3 === 0 ? '#8a6a48' : '#7a5c3e';
        HD.rbox(X, -8.5, -y - 4, 17, 3.6, 0.4, col, { lw: 0.65, li: 0.3, dk: 0.35 });
        HD.curve(X, [[-8, -y - 3.3], [8, -y - 3.3]], 'rgba(255,220,170,0.28)', 0.4);
      }
    });
  }

  function car(kind, col) {
    const L = kind === 'van' ? 68 : kind === 'pickup' ? 66 : 60, Wd = 26, Hs = 9;
    const W = L + 8, H = Wd + Hs + 18;
    return bake(W, H, W / 2, H - 4, (X) => {
      X.translate(W / 2, H - 4);
      const burnt = kind === 'burnt', body = burnt ? '#3a3230' : col;
      const top = -Hs - Wd, x0 = -L / 2, x1 = L / 2;
      const rr = R.make(L * 13 + col.length);
      for (const wx of [x0 + 12, x1 - 12]) HD.oval(X, wx, -Hs - 1, 5.2, 3.4, '#141414', { lw: 0.8, li: 0.2 });
      HD.rbox(X, x0, -Hs - 4, L, Hs + 3, 4, shade(body, -0.25), { lw: 1.15, li: 0.2, dk: 0.4 });
      HD.rbox(X, x0 + 0.5, top, L - 1, Wd + 1, 7, body, { lw: 1.15, li: 0.28, dk: 0.28 });
      for (const [i, wx] of [[0, x0 + 12], [1, x1 - 12]]) {
        const flat = i === 1 && kind !== 'van';
        HD.oval(X, wx, -2.6, 5.2, flat ? 3 : 4, '#1c1c1e', { lw: 1, li: 0.25 });
        HD.oval(X, wx, -2.6 - (flat ? 0.4 : 0), 2.6, 1.8, burnt ? '#4a3a30' : '#7a7a80', { lw: 0.55, li: 0.4 });
      }
      X.save(); X.beginPath(); X.roundRect(x0, top, L, Wd + Hs, 7); X.clip();
      rust(X, rr, x0, top, x1, -2, burnt ? 22 : 10, burnt ? 0.65 : 0.45);
      X.restore();
      const cab0 = kind === 'pickup' ? x0 + 14 : x0 + 12, cab1 = kind === 'van' ? x1 - 6 : kind === 'pickup' ? x0 + 36 : x1 - 16;
      const glass = burnt ? '#1a1616' : '#2a3a48';
      HD.blob(X, [[cab0, top + 3], [cab1, top + 3], [cab1 + 4, top + Wd / 2], [cab1, top + Wd - 3], [cab0, top + Wd - 3], [cab0 - 4, top + Wd / 2]], glass, { lw: 1, li: 0.2, dk: 0.25 });
      HD.rbox(X, cab0 + 4, top + 5, cab1 - cab0 - 8, Wd - 10, 3, shade(body, 0.08), { lw: 0.9, li: 0.35, dk: 0.2 });
      if (!burnt) {
        HD.curve(X, [[cab1 + 0.5, top + 5], [cab1 + 3, top + Wd / 2 - 1]], 'rgba(200,230,255,0.4)', 0.8);
        HD.curve(X, [[cab1 + 1, top + 8], [cab1 + 2.8, top + 13], [cab1 + 1.2, top + 18]], 'rgba(220,240,255,0.55)', 0.4);
      }
      if (kind === 'pickup') {
        HD.rbox(X, x0 + 40, top + 3, x1 - x0 - 43, Wd - 6, 2, shade(body, -0.35), { lw: 0.8, li: 0.25 });
        HD.rbox(X, x0 + 44, top + 6, 8, 6, 0.6, '#7a5a3a', { lw: 0.6, li: 0.35 });
        HD.oval(X, x0 + 56, top + 14, 3, 3, '#3a4a5a', { lw: 0.55, li: 0.35 });
      }
      if (kind === 'van') for (let i = 0; i < 3; i++) HD.curve(X, [[cab0 + 10 + i * 12, top + 5], [cab0 + 10 + i * 12, top + Wd - 5]], 'rgba(0,0,0,0.3)', 0.6);
      if (!burnt) {
        const wx = cab1 + 2, wy = top + Wd / 2 + rr.range(-4, 4);
        X.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * T2 + rr.range(-0.3, 0.3); X.moveTo(wx, wy); X.lineTo(wx + Math.cos(a) * rr.range(2, 4), wy + Math.sin(a) * rr.range(3, 6)); }
        X.strokeStyle = 'rgba(220,235,245,0.55)'; X.lineWidth = 0.35; X.stroke();
      }
      HD.curve(X, [[x0 + L * 0.42, -Hs - 3], [x0 + L * 0.42, -2]], 'rgba(0,0,0,0.45)', 0.6);
      HD.rbox(X, x1 - 3, top + 3, 2.6, 4, 1, burnt ? '#2a2a2a' : '#e8e0b0', { lw: 0.5, li: 0.5 });
      HD.rbox(X, x1 - 3, top + Wd - 7, 2.6, 4, 1, burnt ? '#2a2a2a' : '#c84a2a', { lw: 0.5, li: 0.4 });
      if (!burnt) HD.rbox(X, x0, top + 3, 2.2, 3.4, 0.8, '#f0e8c8', { lw: 0.45, li: 0.45 });
    });
  }

  function tomatoPlant(seed, ripe = 1) {
    const r = R.make(seed);
    return bake(14, 22, 7, 20, (X) => {
      X.translate(7, 20);
      HD.limb(X, [[0.4, 0], [0.3, -10], [0.5, -18]], [1.3, 1.1, 0.8], '#6a4a28', { lw: 0.7, li: 0.3 });
      for (let i = 0; i < 7; i++) {
        const x = r.range(-4.4, 4.4), y = r.range(-16, -3), rx = r.range(2.1, 3.1), ry = r.range(1.3, 2);
        HD.oval(X, x, y, rx, ry, r() < 0.5 ? '#3e6a2c' : '#4e8a34', { lw: 0.55, li: 0.4, dk: 0.3 });
      }
      for (let i = 0; i < 4 * ripe; i++) {
        const x = r.range(-3.2, 3.2), y = r.range(-14, -4);
        HD.oval(X, x, y, 1.7, 1.6, r() < 0.8 ? '#d83a2a' : '#e88a2a', { lw: 0.5, li: 0.5 });
        D.ell(X, x - 0.5, y - 0.55, 0.5, 0.4, 'rgba(255,230,210,0.85)', null);
      }
    });
  }
  function cabbage(seed) {
    const r = R.make(seed);
    return bake(12, 9, 6, 7.5, (X) => {
      X.translate(6, 7.5);
      for (let i = 0; i < 5; i++) HD.oval(X, r.range(-2.4, 2.4), -3 + r.range(-1, 1), 3, 2.2, i % 2 ? '#7aa04a' : '#5e8a38', { lw: 0.55, li: 0.4 });
      HD.oval(X, 0, -3.4, 2, 1.6, '#a8c870', { lw: 0.5, li: 0.5 });
    });
  }

  function workshop() {
    return bake(84, 70, 42, 64, (X) => {
      X.translate(42, 64); ground(X, -36, 36, 2);
      HD.rbox(X, -34, -48, 68, 36, 0.6, '#5a3c26', { lw: 1.2, li: 0.22, dk: 0.4 });
      grainV(X, -34, -48, -13, 14, 68, 'rgba(20,10,6,0.45)');
      HD.blob(X, [[-28, -42], [-16, -42], [-16, -37], [-28, -36]], '#a8aeb4', { lw: 0.8, li: 0.35 });
      HD.rbox(X, -31, -43, 4, 7, 1, '#7a5030', { lw: 0.7, li: 0.3 });
      HD.limb(X, [[-10, -28], [-10, -44]], [1.6, 1.4], '#8a6440', { lw: 0.8, li: 0.3 });
      HD.blob(X, [[-13, -44], [-6, -44], [-6, -40], [-12, -39]], '#9aa0a6', { lw: 0.7, li: 0.35 });
      for (let k = 0; k < 6; k++) D.line(X, [[-27 + k * 2, -36.5], [-26 + k * 2, -35.4]], '#5a6066', 0.5);
      HD.limb(X, [[-1, -31], [-1, -44]], [1.4, 1.2], '#9a7448', { lw: 0.7, li: 0.3 });
      HD.rbox(X, -4, -46, 6, 3.4, 0.5, '#6a6e74', { lw: 0.7, li: 0.35 });
      HD.oval(X, 10, -38, 4.2, 4.2, '#b8a070', { lw: 1, li: 0.35 });
      HD.limb(X, [[20, -44], [24, -30]], [1.4, 1.1], '#8a8e94', { lw: 0.7, li: 0.3 });
      HD.limb(X, [[25, -44], [27, -30]], [1.4, 1.1], '#7a5030', { lw: 0.7, li: 0.3 });
      HD.poly(X, [[-40, -50], [40, -50], [36, -64], [-36, -64]], '#3c4a64', { lw: 1.3, li: 0.32, dk: 0.4 });
      for (let x = -36; x < 38; x += 5) HD.curve(X, [[x, -50], [x - 2, -63]], 'rgba(10,12,24,0.5)', 0.7);
      HD.curve(X, [[-35, -61.4], [35, -61.4]], 'rgba(150,170,210,0.4)', 1);
      HD.rbox(X, -41, -51.5, 82, 3.4, 0.5, '#2c3850', { lw: 0.9, li: 0.25 });
      for (const x of [-36, 33]) HD.rbox(X, x, -50, 3.4, 50, 0.4, '#4a3020', { lw: 0.9, li: 0.3 });
      HD.rbox(X, -28, -24, 44, 4.6, 0.6, '#9a7044', { lw: 1, li: 0.35, dk: 0.3 });
      for (const x of [-26, 11]) HD.rbox(X, x, -20, 3, 18, 0.3, '#5a3c26', { lw: 0.8, li: 0.3 });
      HD.rbox(X, -23, -29, 7, 5, 0.6, '#6a7078', { lw: 0.7, li: 0.35 });
      HD.rbox(X, -12, -27, 8, 3, 0.4, '#d8ccb0', { lw: 0.6, li: 0.4 });
      HD.rbox(X, -2, -30, 4, 6, 0.6, '#8a4a30', { lw: 0.7, li: 0.35 });
      HD.oval(X, 6, -26, 3, 1.6, '#4a6a8a', { lw: 0.6, li: 0.4 });
      HD.rbox(X, 20, -16, 12, 16, 3, '#7a5030', { lw: 1, li: 0.3, dk: 0.4 });
      HD.oval(X, 26, -16, 6, 2, '#5a3a22', { lw: 0.8, li: 0.3 });
      HD.oval(X, -34, -6, 5, 5, '#8a8a86', { lw: 1, li: 0.35 }); D.ell(X, -34, -6, 1.3, 1.3, '#4a4a48', null);
    });
  }
  function picketH(len, col = '#6e4c32') {
    return bake(len + 4, 26, 2, 23, (X) => {
      X.translate(2, 23); ground(X, 0, len);
      HD.rbox(X, -1, -15, len + 2, 3, 0.5, shade(col, -0.25), { lw: 0.85, li: 0.3 });
      HD.rbox(X, -1, -7, len + 2, 3, 0.5, shade(col, -0.25), { lw: 0.85, li: 0.3 });
      for (let x = 0; x <= len - 3; x += 5) {
        HD.poly(X, [[x, 0], [x, -17], [x + 1.8, -20], [x + 3.6, -17], [x + 3.6, 0]], col, { lw: 1, li: 0.35, dk: 0.32 });
        HD.curve(X, [[x + 1, -17], [x + 1, -1]], shade(col, 0.28), 0.7);
      }
    });
  }
  function gatePost() {
    return bake(10, 30, 5, 27, (X) => {
      X.translate(5, 27); ground(X, -3, 3);
      HD.rbox(X, -2.6, -24, 5.2, 24, 0.5, '#5a3c26', { lw: 1.1, li: 0.3, dk: 0.35 });
      HD.rbox(X, -3.6, -26, 7.2, 3, 0.8, '#7a5634', { lw: 0.9, li: 0.35 });
      HD.curve(X, [[-1.4, -22], [-1.4, -1]], 'rgba(255,220,170,0.28)', 0.7);
    });
  }
  function gateLeaf(dir) {
    return bake(24, 34, 12, 28, (X) => {
      X.translate(12, 28); X.transform(0.55, dir * 0.42, 0, 1, 0, 0); X.translate(dir > 0 ? 0 : -20, 0);
      HD.rbox(X, -0.5, -14, 21, 2.6, 0.4, '#5a3c26', { lw: 0.85, li: 0.3 });
      HD.rbox(X, -0.5, -6, 21, 2.6, 0.4, '#5a3c26', { lw: 0.85, li: 0.3 });
      for (let x = 0; x <= 17; x += 4.5) HD.poly(X, [[x, 0], [x, -16], [x + 1.6, -18.5], [x + 3.2, -16], [x + 3.2, 0]], '#7a5636', { lw: 0.95, li: 0.35, dk: 0.3 });
    });
  }
  function woodStack() {
    return bake(40, 30, 20, 26, (X) => {
      X.translate(20, 26); ground(X, -16, 16);
      HD.rbox(X, -17, -2, 34, 2.4, 0.3, '#4a3020', { lw: 0.7, li: 0.25 });
      for (let row = 0; row < 4; row++) for (let i = 0; i < 6 - (row > 2 ? 1 : 0); i++) {
        const x = -13.5 + i * 5.4 + (row % 2) * 2.7, y = -5 - row * 4.6;
        HD.oval(X, x, y, 2.8, 2.5, '#c89a62', { lw: 0.85, li: 0.4, dk: 0.3 });
        D.ell(X, x, y, 0.45, 0.4, '#8a5e38', null);
      }
      HD.limb(X, [[14, -2], [17, -26]], [2.2, 1.6], '#7a5030', { lw: 0.8, li: 0.3 });
      HD.blob(X, [[15.5, -27], [21, -26], [20, -22], [16.5, -23]], '#a0a6ac', { lw: 0.7, li: 0.35 });
    });
  }

  function utilityPole(seed) {
    const r = R.make(seed);
    return bake(30, 74, 15, 71, (X) => {
      X.translate(15, 71); ground(X, -3, 3);
      HD.rbox(X, -2, -68, 4, 69, 0.8, '#5e4632', { lw: 1, li: 0.25, dk: 0.4 });
      HD.curve(X, [[-0.6, -66], [-0.6, -2]], 'rgba(255,220,170,0.22)', 0.7);
      HD.rbox(X, -11.5, -60, 23, 2.8, 0.5, '#5a4230', { lw: 0.8, li: 0.3 });
      for (const x of [-9.5, -4, 4, 9.5]) {
        HD.rbox(X, x - 0.9, -63.8, 1.8, 3.8, 0.5, r() < 0.2 ? '#3a4a3a' : '#9ab8a8', { lw: 0.5, li: 0.45 });
      }
      HD.rbox(X, -1.6, -30, 3.2, 3.6, 0.4, '#8a8a80', { lw: 0.5, li: 0.35 });
    });
  }
  function signPost(X, r, top) {
    HD.rbox(X, -1, top, 2, -top + 1, 0.4, '#7a7e80', { lw: 0.7, li: 0.3 });
    rust(X, r, -0.8, top + 4, 0.8, -2, 4, 0.7);
    HD.curve(X, [[-0.3, top + 2], [-0.3, -1]], 'rgba(255,255,255,0.25)', 0.4);
  }
  function signWarn(seed) {
    const r = R.make(seed);
    return bake(22, 34, 11, 32, (X) => {
      X.translate(11, 32); ground(X, -2, 2); signPost(X, r, -24);
      X.save(); X.translate(0, -26); X.rotate(r.range(-0.12, 0.12));
      HD.poly(X, [[0, -8.5], [9, 7], [-9, 7]], '#c8302a', { lw: 0.95, li: 0.35, dk: 0.3 });
      HD.poly(X, [[0, -5.2], [6.2, 5.2], [-6.2, 5.2]], '#e8e0cc', { lw: 0.5, li: 0.4 });
      HD.rbox(X, -0.8, -2.6, 1.6, 4.6, 0.5, '#1a1410', { lw: 0.4 }); D.ell(X, 0, 3.6, 0.85, 0.85, '#1a1410', null);
      rust(X, r, -7, -3, 7, 6, 6, 0.5); X.restore();
    });
  }
  function signLimit(seed, txt) {
    const r = R.make(seed);
    return bake(22, 34, 11, 32, (X) => {
      X.translate(11, 32); ground(X, -2, 2); signPost(X, r, -23);
      X.save(); X.translate(0, -26); X.rotate(r.range(-0.15, 0.15));
      HD.oval(X, 0, 0, 7.6, 7.6, '#c8302a', { lw: 0.95, li: 0.35 });
      HD.oval(X, 0, 0, 5.4, 5.4, '#ece6d4', { lw: 0.5, li: 0.4 });
      X.fillStyle = '#1a1410'; X.font = 'bold 6.4px Arial, sans-serif'; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(txt, 0, 0.4);
      rust(X, r, -6, -6, 6, 6, 5, 0.5); X.restore();
    });
  }
  function signArrow(seed) {
    const r = R.make(seed);
    return bake(30, 34, 15, 32, (X) => {
      X.translate(15, 32); ground(X, -2, 2); signPost(X, r, -22);
      X.save(); X.translate(0, -25); X.rotate(r.range(-0.08, 0.2));
      HD.rbox(X, -12, -5, 24, 10, 1, '#2a5a9a', { lw: 0.95, li: 0.35, dk: 0.3 });
      HD.poly(X, [[-7, -1], [3, -1], [3, -3], [7.5, 0], [3, 3], [3, 1], [-7, 1]], '#ece6d4', { lw: 0.4, li: 0.4 });
      rust(X, r, -11, -4, 11, 4, 7, 0.55); X.restore();
    });
  }
  function signDanger(seed) {
    const r = R.make(seed);
    return bake(30, 34, 15, 32, (X) => {
      X.translate(15, 32); ground(X, -8, 8);
      for (const x of [-8, 8]) HD.rbox(X, x - 1.1, -22, 2.2, 23, 0.5, '#5a4030', { lw: 0.7, li: 0.3 });
      X.save(); X.translate(0, -18); X.rotate(r.range(-0.1, 0.1));
      HD.rbox(X, -13, -6, 26, 11, 0.8, '#8a6a48', { lw: 0.95, li: 0.32, dk: 0.3 });
      HD.oval(X, -5.5, -1.2, 2.6, 2.4, '#e8e0d0', { lw: 0.45, li: 0.4 });
      D.ell(X, -6.4, -1.4, 0.6, 0.7, '#3a2a1c', null); D.ell(X, -4.6, -1.4, 0.6, 0.7, '#3a2a1c', null);
      D.line(X, [[0, -3.5], [10, 3]], '#c8302a', 1.4); D.line(X, [[10, -3.5], [0, 3]], '#c8302a', 1.4);
      X.restore();
    });
  }
  function kmPost(seed, n) {
    const r = R.make(seed);
    return bake(12, 18, 6, 16, (X) => {
      X.translate(6, 16); ground(X, -3, 3);
      HD.rbox(X, -3, -14, 6, 15, 1, '#d8d4c8', { lw: 0.85, li: 0.35, dk: 0.3 });
      HD.rbox(X, -3, -14, 6, 4, 1, '#2a2a2a', { lw: 0.5, li: 0.25 });
      X.fillStyle = '#2a2a2a'; X.font = 'bold 4px Arial, sans-serif'; X.textAlign = 'center'; X.fillText(String(n), 0, -5);
      rust(X, r, -2.5, -9, 2.5, 0, 3, 0.35);
      HD.curve(X, [[-2, -9], [-2, -1]], 'rgba(255,255,255,0.4)', 0.45);
    });
  }

  function tire(seed) {
    return bake(18, 12, 9, 9, (X) => {
      X.translate(9, 9); ground(X, -7, 7, 1);
      HD.oval(X, 0, -2.5, 7.4, 4.4, '#1e1e20', { lw: 0.95, li: 0.25, dk: 0.35 });
      D.ell(X, 0, -2.8, 3.4, 1.8, '#3a3a36', null);
      for (let i = 0; i < 10; i++) { const a = i / 10 * T2; D.line(X, [[Math.cos(a) * 5.2, -2.5 + Math.sin(a) * 3], [Math.cos(a) * 6.8, -2.5 + Math.sin(a) * 4]], 'rgba(90,90,90,0.55)', 0.55); }
      D.ell(X, -2.6, -5, 2.5, 0.8, 'rgba(255,255,255,0.14)', null);
    });
  }
  function tireStack() {
    return bake(20, 22, 10, 19, (X) => {
      X.translate(10, 19); ground(X, -8, 8);
      for (let k = 0; k < 3; k++) { const y = -k * 4.6; HD.rbox(X, -8, y - 6, 16, 6, 2.4, '#1e1e20', { lw: 0.9, li: 0.25, dk: 0.3 }); }
      HD.oval(X, 0, -14.6, 7.6, 2.8, '#1a1a1c', { lw: 0.8, li: 0.25 }); D.ell(X, 0, -14.6, 3.6, 1.2, '#0c0c0c', null);
    });
  }
  function concreteBlock(seed) {
    const r = R.make(seed);
    return bake(24, 18, 12, 15, (X) => {
      X.translate(12, 15); ground(X, -10, 10);
      HD.rbox(X, -10, -9, 20, 9, 1, '#8a8880', { lw: 0.95, li: 0.28, dk: 0.4 });
      HD.rbox(X, -10, -13, 20, 5, 1, '#a8a49a', { lw: 0.9, li: 0.4, dk: 0.2 });
      for (let i = 0; i < 5; i++) D.ell(X, r.range(-9, 9), r.range(-12, -1), r.range(0.4, 1.4), r.range(0.3, 1), 'rgba(40,40,36,0.45)', null);
    });
  }
  function plankPile(seed) {
    const r = R.make(seed);
    return bake(30, 14, 15, 11, (X) => {
      X.translate(15, 11); ground(X, -12, 12, 1);
      for (let k = 0; k < 5; k++) { X.save(); X.translate(r.range(-3, 3), -k * 1.8 - 1); X.rotate(r.range(-0.25, 0.25)); HD.rbox(X, -12, -1.6, 24, 3.2, 0.5, mix('#8a6a48', '#5a4632', r()), { lw: 0.7, li: 0.35 }); X.restore(); }
    });
  }
  function scrapHeap(seed) {
    const r = R.make(seed);
    return bake(32, 20, 16, 17, (X) => {
      X.translate(16, 17); ground(X, -14, 14);
      HD.blob(X, [[-14, 0], [-10, -6], [-3, -9], [4, -8], [11, -5], [14, 0]], '#3a3632', { lw: 0.95, li: 0.25, dk: 0.35 });
      for (let k = 0; k < 6; k++) { X.save(); X.translate(r.range(-9, 9), r.range(-8, -2)); X.rotate(r.range(-0.8, 0.8)); const w = r.range(6, 11); HD.rbox(X, -w / 2, -1.6, w, 3.2, 0.3, r() < 0.5 ? '#7a7e7a' : '#8a5a34', { lw: 0.6, li: 0.3 }); X.restore(); }
      rust(X, r, -12, -8, 12, -1, 10, 0.55);
    });
  }
  function drumLying(seed) {
    const r = R.make(seed);
    return bake(22, 14, 11, 11, (X) => {
      X.translate(11, 11); ground(X, -10, 10, 1);
      HD.rbox(X, -9, -8, 16, 8, 1.5, '#5a3a24', { lw: 0.95, li: 0.3, dk: 0.4 });
      HD.oval(X, 7, -4, 2.4, 4, '#3a2618', { lw: 0.8, li: 0.25 }); D.ell(X, 7, -4, 1.2, 2.4, '#1a120c', null);
      rust(X, r, -8, -7, 6, -1, 8, 0.7);
    });
  }
  function cone(seed) {
    return bake(12, 14, 6, 12, (X) => {
      X.translate(6, 12); ground(X, -4, 4, 0.5);
      HD.rbox(X, -4.5, -1.6, 9, 1.8, 0.4, '#3a2a20', { lw: 0.6, li: 0.25 });
      HD.poly(X, [[-3.4, -1.4], [-0.8, -10], [0.8, -10], [3.4, -1.4]], '#d86a2a', { lw: 0.85, li: 0.4, dk: 0.3 });
      HD.poly(X, [[-2.4, -4.4], [2.4, -4.4], [1.8, -6.4], [-1.8, -6.4]], '#e8e0d0', { lw: 0.45, li: 0.4 });
      HD.curve(X, [[-1.6, -2], [-0.4, -9]], 'rgba(255,230,200,0.35)', 0.45);
    });
  }
  function suitcase(seed) {
    const r = R.make(seed);
    return bake(18, 12, 9, 10, (X) => {
      X.translate(9, 10); X.rotate(r.range(-0.2, 0.2));
      HD.rbox(X, -7, -6, 14, 6, 1, '#6a3a2a', { lw: 0.85, li: 0.35, dk: 0.35 });
      HD.rbox(X, -2, -7.2, 4, 1.6, 0.6, '#2a1a10', { lw: 0.5, li: 0.3 });
      HD.curve(X, [[-6.6, -3.4], [6.6, -3.4]], 'rgba(0,0,0,0.3)', 0.5);
    });
  }
  function chairBroken() {
    return bake(16, 18, 8, 15, (X) => {
      X.translate(8, 15); ground(X, -5, 6, 0.5);
      HD.rbox(X, -5, -7, 10, 2, 0.4, '#7a5634', { lw: 0.75, li: 0.35 });
      HD.rbox(X, -5, -16, 1.6, 11, 0.4, '#6a4a2c', { lw: 0.65, li: 0.3 });
      HD.rbox(X, 3.4, -13, 1.6, 8, 0.4, '#6a4a2c', { lw: 0.65, li: 0.3 });
      HD.rbox(X, -5, -15, 10, 1.6, 0.4, '#7a5634', { lw: 0.65, li: 0.3 });
      D.line(X, [[-4.5, -5], [-5.5, 0]], '#4a3420', 1); D.line(X, [[3.5, -5], [2.5, 0]], '#4a3420', 1);
    });
  }
  function mattress(seed) {
    const r = R.make(seed);
    return bake(32, 16, 16, 13, (X) => {
      X.translate(16, 13); X.rotate(-0.06);
      HD.rbox(X, -14, -9, 28, 9, 2.4, '#b8ae94', { lw: 0.95, li: 0.32, dk: 0.3 });
      for (let x = -11; x < 13; x += 5) HD.curve(X, [[x, -8], [x, -1]], 'rgba(90,80,60,0.3)', 0.45);
      for (let i = 0; i < 4; i++) D.ell(X, r.range(-12, 12), r.range(-8, -1), r.range(1.5, 4), r.range(1, 2.2), rgba(r() < 0.5 ? '#6a5a3a' : '#5a4030', 0.4), null);
    });
  }
  function bucket(seed) {
    const r = R.make(seed);
    return bake(10, 12, 5, 10, (X) => {
      X.translate(5, 10); ground(X, -3, 3, 0.4);
      HD.blob(X, [[-3.6, -7], [3.6, -7], [2.8, 0], [-2.8, 0]], '#7a8288', { lw: 0.75, li: 0.35, dk: 0.4 });
      HD.oval(X, 0, -7, 3.6, 1.3, '#2a2e30', { lw: 0.55, li: 0.25 });
      rust(X, r, -3, -6, 3, -1, 4, 0.7);
      HD.curve(X, [[-3.6, -7], [0, -10], [3.6, -7]], '#4a4e50', 0.55);
    });
  }

  function ufo() {
    return bake(128, 72, 64, 50, (X) => {
      X.translate(64, 44);
      HD.glow(X, 0, 8, 44, '#40e0a0', 0.22);
      HD.oval(X, 0, 8, 42, 11, '#3a484c', { lw: 1.2, li: 0.2, dk: 0.45 });
      HD.oval(X, 0, 3, 36, 9, '#7a8a90', { lw: 1.1, li: 0.35, dk: 0.3 });
      HD.oval(X, 0, 1, 28, 6, '#b0c0c4', { lw: 0.7, li: 0.4 });
      HD.oval(X, 0, -8, 12, 9, '#d8f4e4', { lw: 1, li: 0.45, dk: 0.2 });
      HD.oval(X, 0, -10, 7, 5, '#f2fff8', { lw: 0.5, li: 0.5 });
      D.ell(X, -3, -11, 2, 1.5, 'rgba(255,255,255,0.75)', null);
      for (const dx of [-28, -14, 0, 14, 28]) {
        HD.glow(X, dx, 8, 6, '#80f0a8', 0.45);
        HD.oval(X, dx, 8, 3.2, 2.2, '#1a3020', { lw: 0.5, li: 0.3 });
        D.ell(X, dx, 8, 2.2, 1.5, '#80f0a8', null);
      }
    });
  }
  function labPortal() {
    return bake(56, 64, 28, 58, (X) => {
      X.translate(28, 50);
      HD.glow(X, 0, -16, 28, '#40e0a0', 0.32);
      D.ell(X, 0, 0, 22, 8, 'rgba(80,240,180,0.28)', null);
      D.ell(X, 0, -16, 10, 22, 'rgba(60,200,160,0.3)', null);
      D.ell(X, 0, -16, 16, 26, null, '#40e0a0', 2.2);
      D.ell(X, 0, -16, 10, 18, null, '#d0ffe8', 1.3);
      D.ell(X, 0, -16, 4, 10, '#e8fff4', null);
      HD.oval(X, 0, 4, 14, 4.5, '#1a3028', { lw: 0.7, li: 0.2, dk: 0.3 });
    });
  }
  function labBtn() {
    return bake(28, 36, 14, 34, (X) => {
      X.translate(14, 32);
      HD.rbox(X, -10, -10, 20, 10, 2, '#3a3a40', { lw: 1, li: 0.28, dk: 0.4 });
      HD.glow(X, 0, -18, 12, '#e02020', 0.4);
      HD.oval(X, 0, -18, 9, 9, '#8a1010', { lw: 1, li: 0.35 });
      HD.oval(X, 0, -19, 6.5, 6.5, '#e02020', { lw: 0.5, li: 0.55 });
      D.ell(X, -2, -21, 2, 1.4, 'rgba(255,200,200,0.75)', null);
    });
  }
  function labConsole() {
    return bake(36, 28, 18, 26, (X) => {
      X.translate(18, 24);
      HD.rbox(X, -16, -22, 32, 22, 2, '#2a3238', { lw: 1.05, li: 0.28, dk: 0.4 });
      HD.rbox(X, -13, -19, 14, 9, 1, '#103828', { lw: 0.6, li: 0.2 });
      HD.rbox(X, -11, -17, 10, 5, 0.6, '#40e0a0', { lw: 0.45, li: 0.55 });
      HD.glow(X, -6, -14.5, 7, '#40e0a0', 0.25);
      HD.oval(X, 8, -10, 2.1, 2.1, '#e04040', { lw: 0.4, li: 0.5 });
      HD.oval(X, 12, -10, 2.1, 2.1, '#e0d040', { lw: 0.4, li: 0.5 });
    });
  }
  function labTube() {
    return bake(18, 48, 9, 46, (X) => {
      X.translate(9, 44);
      HD.rbox(X, -6, -42, 12, 42, 3, '#1a2830', { lw: 1, li: 0.25, dk: 0.35 });
      HD.rbox(X, -4.5, -40, 9, 38, 2, 'rgba(80,230,180,0.4)', { lw: 0.5, li: 0.4 });
      HD.oval(X, 0, -28, 3, 6, 'rgba(160,255,210,0.75)', { lw: 0.4, li: 0.5 });
      HD.curve(X, [[-3.2, -38], [-3.2, -8]], 'rgba(255,255,255,0.28)', 0.7);
      HD.rbox(X, -7, -4, 14, 5, 1, '#3a4448', { lw: 0.8, li: 0.3 });
    });
  }
  function labScreen() {
    return bake(28, 36, 14, 34, (X) => {
      X.translate(14, 32);
      HD.rbox(X, -12, -32, 24, 30, 2, '#2a3238', { lw: 1.05, li: 0.28, dk: 0.4 });
      HD.rbox(X, -10, -29, 20, 16, 1, '#0a2018', { lw: 0.55, li: 0.2 });
      X.strokeStyle = '#40e0a0'; X.lineWidth = 1.2; X.beginPath(); X.moveTo(-8, -20); X.lineTo(-4, -24); X.lineTo(0, -16); X.lineTo(4, -22); X.lineTo(8, -14); X.stroke();
      HD.glow(X, 0, -21, 10, '#40e0a0', 0.18);
      HD.oval(X, -6, -8, 1.6, 1.6, '#e04040', { lw: 0.35, li: 0.5 });
      HD.oval(X, -2, -8, 1.6, 1.6, '#40e080', { lw: 0.35, li: 0.5 });
      HD.oval(X, 2, -8, 1.6, 1.6, '#e0d040', { lw: 0.35, li: 0.5 });
    });
  }
  function labTank() {
    return bake(28, 52, 14, 50, (X) => {
      X.translate(14, 48);
      HD.rbox(X, -11, -46, 22, 46, 6, '#1a2830', { lw: 1.1, li: 0.25, dk: 0.35 });
      HD.rbox(X, -8, -42, 16, 38, 5, 'rgba(60,200,170,0.42)', { lw: 0.6, li: 0.35 });
      HD.oval(X, 0, -28, 5, 10, 'rgba(40,60,50,0.55)', { lw: 0.4, li: 0.2 });
      D.ell(X, -3, -32, 2, 4, 'rgba(180,255,220,0.5)', null);
      HD.curve(X, [[-6, -40], [-6, -10]], 'rgba(255,255,255,0.25)', 0.8);
      HD.rbox(X, -12, -6, 24, 7, 1, '#3a4448', { lw: 0.85, li: 0.3 });
    });
  }
  function labPillar() {
    return bake(16, 40, 8, 38, (X) => {
      X.translate(8, 36);
      HD.rbox(X, -5, -36, 10, 36, 2, '#2a383c', { lw: 0.95, li: 0.28, dk: 0.4 });
      HD.rbox(X, -3, -34, 6, 30, 1, 'rgba(80,230,180,0.45)', { lw: 0.5, li: 0.4 });
      HD.oval(X, 0, -36, 6, 3, '#40e0a0', { lw: 0.7, li: 0.5 });
      HD.glow(X, 0, -36, 8, '#40e0a0', 0.3);
    });
  }

  // interiors
  function chair() {
    return bake(14, 20, 7, 18, (X) => {
      X.translate(7, 18); ground(X, -5, 5, 0.4);
      HD.rbox(X, -5, -18, 10, 9, 1, '#c4b08a', { lw: 0.9, li: 0.32, dk: 0.3 });
      HD.rbox(X, -5.5, -10, 11, 5, 1, '#b8a070', { lw: 0.9, li: 0.35, dk: 0.3 });
      D.line(X, [[-4.5, -5], [-4.5, 0]], OUT, 1.3); D.line(X, [[4.5, -5], [4.5, 0]], OUT, 1.3);
      HD.curve(X, [[-4, -16], [4, -16]], 'rgba(255,240,200,0.3)', 0.5);
    });
  }
  function sofa() {
    return bake(44, 26, 22, 24, (X) => {
      X.translate(22, 24); ground(X, -20, 20, 1);
      HD.rbox(X, -21, -22, 42, 12, 3, '#5a6a4a', { lw: 1, li: 0.28, dk: 0.35 });
      HD.rbox(X, -21, -13, 42, 11, 2.5, '#6e7e5a', { lw: 1, li: 0.35, dk: 0.3 });
      HD.rbox(X, -22, -18, 6, 16, 2, '#4e5e40', { lw: 0.9, li: 0.3 });
      HD.rbox(X, 16, -18, 6, 16, 2, '#4e5e40', { lw: 0.9, li: 0.3 });
      HD.rbox(X, -13, -20, 9, 6, 2, '#c8a060', { lw: 0.6, li: 0.4 });
    });
  }
  function wardrobe() {
    return bake(26, 40, 13, 38, (X) => {
      X.translate(13, 38); ground(X, -11, 11);
      HD.rbox(X, -12, -38, 24, 38, 1, '#5e4028', { lw: 1.05, li: 0.28, dk: 0.4 });
      HD.rbox(X, -10.5, -35, 10, 32, 0.6, '#6e4c30', { lw: 0.65, li: 0.3 });
      HD.rbox(X, 0.5, -35, 10, 32, 0.6, '#6e4c30', { lw: 0.65, li: 0.3 });
      D.ell(X, -2, -19, 0.8, 0.8, '#d8b060', null); D.ell(X, 2, -19, 0.8, 0.8, '#d8b060', null);
      HD.rbox(X, -12.5, -39, 25, 3, 0.8, '#4a3020', { lw: 0.7, li: 0.3 });
    });
  }
  function bookcase() {
    return bake(30, 40, 15, 38, (X) => {
      X.translate(15, 38); ground(X, -12, 12);
      HD.rbox(X, -13, -38, 26, 38, 1, '#4a3222', { lw: 1.05, li: 0.25, dk: 0.4 });
      const r = R.make(11);
      for (let i = 0; i < 4; i++) {
        const y = -35 + i * 9; D.rr(X, -11.5, y, 23, 7.5, 0.4, '#24180f', null);
        for (let x = -11; x < 11;) { const w = r.range(1.6, 3.2), h = r.range(4.5, 7); HD.rbox(X, x, y + 7.5 - h, w, h, 0.3, r.pick(['#8a3a2a', '#3a5a7a', '#6a5a3a', '#4a6a3a', '#a08040', '#5a3a6a']), { lw: 0.35, li: 0.35 }); x += w + 0.3; }
      }
    });
  }
  function workbench() {
    return bake(44, 30, 22, 26, (X) => {
      X.translate(22, 26); ground(X, -20, 20);
      HD.rbox(X, -20, -16, 3, 16, 0.5, '#3a2a1c', { lw: 0.8, li: 0.25 });
      HD.rbox(X, 17, -16, 3, 16, 0.5, '#3a2a1c', { lw: 0.8, li: 0.25 });
      HD.rbox(X, -21, -22, 42, 10, 1, '#8a6a46', { lw: 1, li: 0.35, dk: 0.3 });
      HD.rbox(X, -21, -13, 42, 3, 0.6, '#6a4e32', { lw: 0.8, li: 0.3 });
    });
  }
  function toolrack() {
    return bake(34, 22, 17, 20, (X) => {
      X.translate(17, 20);
      HD.rbox(X, -16, -20, 32, 16, 1, '#6a4e32', { lw: 0.95, li: 0.3, dk: 0.3 });
      D.line(X, [[-12, -16], [-12, -6]], '#8a8e94', 1.2);
      HD.rbox(X, -14, -8, 4, 3, 0.5, '#5a3a24', { lw: 0.5, li: 0.3 });
      D.line(X, [[-5, -16], [-3, -6]], '#8a8e94', 1.4);
      D.line(X, [[3, -16], [3, -8]], '#6a4a2e', 1.4);
      HD.oval(X, 11, -11, 3.5, 3.5, '#9a7a40', { lw: 0.7, li: 0.35 });
    });
  }
  function cabinet() {
    return bake(24, 34, 12, 32, (X) => {
      X.translate(12, 32); ground(X, -10, 10);
      HD.rbox(X, -11, -32, 22, 32, 1, '#d8dcd8', { lw: 1.05, li: 0.35, dk: 0.3 });
      HD.rbox(X, -9.5, -30, 19, 13, 0.6, '#9ab8c8', { lw: 0.6, li: 0.35 });
      for (let i = 0; i < 4; i++) HD.rbox(X, -8 + i * 4.3, -27.5, 2.8, 4.5, 0.6, i % 2 ? '#e8e0c0' : '#c84a3a', { lw: 0.4, li: 0.4 });
      HD.rbox(X, -9.5, -15, 19, 13, 0.6, '#c8ccc8', { lw: 0.6, li: 0.3 });
    });
  }
  function cot() {
    return bake(22, 36, 11, 34, (X) => {
      X.translate(11, 34); ground(X, -8, 8);
      HD.rbox(X, -9, -32, 18, 32, 1, '#8a9098', { lw: 1, li: 0.28, dk: 0.35 });
      HD.rbox(X, -8, -31, 16, 30, 0.8, '#e8ecee', { lw: 0.65, li: 0.4 });
      HD.rbox(X, -8, -18, 16, 16, 0.8, '#9ab0c8', { lw: 0.65, li: 0.35 });
      HD.rbox(X, -5, -30, 10, 5, 2, '#fafafa', { lw: 0.55, li: 0.45 });
    });
  }
  function counter() {
    return bake(60, 30, 30, 26, (X) => {
      X.translate(30, 26); ground(X, -28, 28);
      HD.rbox(X, -29, -22, 58, 22, 1, '#6e5a46', { lw: 1.05, li: 0.28, dk: 0.4 });
      HD.rbox(X, -29, -24, 58, 7, 1, '#a89880', { lw: 1, li: 0.4, dk: 0.22 });
      HD.rbox(X, -18, -23, 12, 5, 1, '#8a9aa8', { lw: 0.6, li: 0.35 });
      for (let i = 0; i < 4; i++) HD.rbox(X, -26 + i * 14, -14, 12, 12, 0.6, '#7e6a54', { lw: 0.65, li: 0.3 });
      HD.oval(X, 20, -21.5, 2, 2, '#c84a2a', { lw: 0.5, li: 0.45 });
    });
  }
  function plantP() {
    return bake(14, 22, 7, 20, (X) => {
      X.translate(7, 20); ground(X, -4, 4, 0.4);
      HD.rbox(X, -4, -7, 8, 7, 1.5, '#9a5a3a', { lw: 0.85, li: 0.35, dk: 0.35 });
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.35; HD.oval(X, Math.cos(a) * 5, -9 + Math.sin(a) * 6, 2.4, 1.3, i % 2 ? '#4a7a3a' : '#5e9a48', { lw: 0.5, li: 0.4 }); }
    });
  }
  function ammoBox() {
    return bake(20, 14, 10, 12, (X) => {
      X.translate(10, 12); ground(X, -8, 8, 0.4);
      HD.rbox(X, -8, -10, 16, 10, 1, '#4a5a3a', { lw: 1, li: 0.3, dk: 0.4 });
      HD.rbox(X, -8, -10, 16, 3, 0.6, '#5a6a46', { lw: 0.65, li: 0.4 });
      HD.rbox(X, -3, -6, 6, 3, 0.4, '#d8c070', { lw: 0.45, li: 0.45 });
    });
  }
  function gunrack() {
    return bake(36, 30, 18, 28, (X) => {
      X.translate(18, 28);
      HD.rbox(X, -16, -26, 32, 22, 1, '#5a4030', { lw: 1, li: 0.28, dk: 0.35 });
      for (let i = 0; i < 3; i++) { const x = -10 + i * 10; HD.rbox(X, x - 1.5, -24, 3, 18, 0.6, '#2a2a2e', { lw: 0.6, li: 0.25 }); HD.rbox(X, x - 2, -10, 4, 5, 0.8, '#6a4a2e', { lw: 0.55, li: 0.3 }); }
    });
  }
  function rugRound() {
    return bake(40, 26, 20, 13, (X) => {
      X.translate(20, 13);
      HD.oval(X, 0, 0, 18, 11, '#3a4e6a', { lw: 0.85, li: 0.3, dk: 0.25 });
      D.ell(X, 0, 0, 14, 8.5, null, '#c8b070', 1); D.ell(X, 0, 0, 8, 4.8, '#5a3a5a', '#c8b070', 0.7);
    });
  }
  function trapArmed() {
    return bake(30, 16, 15, 10, (X) => {
      X.translate(15, 10);
      HD.oval(X, 0, 0, 11, 5, '#3a3a3e', { lw: 1, li: 0.25, dk: 0.35 });
      D.ell(X, 0, 0, 7.5, 3.2, '#5a4a3a', null);
      for (let i = 0; i < 9; i++) { const a = i / 9 * T2, x = Math.cos(a) * 10, y = Math.sin(a) * 4.4; D.line(X, [[x, y], [x * 0.78, y * 0.6 - 1.6]], '#c8ccd0', 1); }
      HD.oval(X, 0, 0, 2.2, 1.2, '#a89060', { lw: 0.55, li: 0.4 });
    });
  }
  function trapShut() {
    return bake(30, 16, 15, 10, (X) => {
      X.translate(15, 10);
      HD.rbox(X, -10, -5, 20, 7, 3, '#4a4a50', { lw: 1, li: 0.3, dk: 0.35 });
      for (let i = 0; i < 6; i++) D.line(X, [[-8 + i * 3.2, -5], [-6.5 + i * 3.2, -1]], '#c8ccd0', 1);
    });
  }

  function applyWorld() {
    ENV.stall = stall(); ENV.boat = boat(); ENV.pier = pier(84);
    ENV.cars = { sedan: car('sedan', '#8a3a32'), pickup: car('pickup', '#4a6a8a'), van: car('van', '#c8c4b8'), burnt: car('burnt', '#3a3230'), hatch: car('sedan', '#5a7a5a') };
    ENV.tomato = [tomatoPlant(1), tomatoPlant(2), tomatoPlant(3), tomatoPlant(4, 0.5)];
    ENV.cabbage = [cabbage(1), cabbage(2), cabbage(3)];
    ENV.workshop = workshop(); ENV.picket = picketH(30); ENV.gatePost = gatePost(); ENV.gateL = gateLeaf(-1); ENV.gateR = gateLeaf(1); ENV.woodStack = woodStack();
    ENV.ufo = ufo();
    ENV.labPortal = labPortal(); ENV.labBtn = labBtn(); ENV.labConsole = labConsole();
    ENV.labTube = labTube(); ENV.labScreen = labScreen(); ENV.labTank = labTank(); ENV.labPillar = labPillar();
    ENV.chair = chair(); ENV.sofa = sofa(); ENV.wardrobe = wardrobe(); ENV.bookcase = bookcase();
    ENV.workbench = workbench(); ENV.toolrack = toolrack(); ENV.cabinet = cabinet(); ENV.cot = cot();
    ENV.counter = counter(); ENV.plant = plantP(); ENV.ammoBox = ammoBox(); ENV.gunrack = gunrack();
    if (ENV.rugRound) ENV.rugRound = rugRound();
    ENV.trap = trapArmed(); ENV.trapShut = trapShut();
  }
  function applyProps() {
    ENV.poles = [utilityPole(1), utilityPole(2)];
    ENV.roadSigns = [signWarn(3), signLimit(4, '60'), signArrow(5), signDanger(6), signLimit(7, '40'), signWarn(8)];
    ENV.km = [kmPost(9, 12), kmPost(10, 27), kmPost(11, 43)];
    ENV.junk = { tire: tire(12), tires: tireStack(), block: concreteBlock(13), planks: plankPile(14), scrap: scrapHeap(15), drum: drumLying(16), cone: cone(17), suitcase: suitcase(18), chair: chairBroken(), mattress: mattress(20), bucket: bucket(21) };
  }

  if (typeof bakeAllEnv === 'function') {
    const prev = bakeAllEnv;
    bakeAllEnv = function () {
      const r = prev.apply(this, arguments);
      try { applyWorld(); } catch (e) { console.warn('hd world', e); }
      return r;
    };
  }
  if (typeof bakeProps === 'function') {
    const prevP = bakeProps;
    bakeProps = function () {
      const r = prevP.apply(this, arguments);
      try { applyProps(); } catch (e) { console.warn('hd props2', e); }
      return r;
    };
  }
})();
