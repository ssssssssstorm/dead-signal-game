'use strict';
// ===== v1.18.16 art: motorcycle (with the player riding, 3 views), wrecks (tank, crashed plane, boats, derailed train + rails),
// metal cage, grenade and grenade launcher. Same HD kit as the car / horse: dark outline, base colour, light from the top-left,
// shade to the bottom-right, crisp highlights, rust and dirt. Everything is baked lazily.
(() => {
  const T2 = Math.PI * 2;
  // ---------------- rider helpers (same as art_hd_ride.js) ----------------
  function riderTorso(X, rk, dir, sx, sy, cut = -10.2) {
    if (!rk) return; if (!SPR[rk]) bakeChar(rk); const d = SPR[rk][dir]; const fr = (d['idle:fist'] || d.idle)[0];
    X.save(); X.beginPath(); X.rect(sx - 30, sy - 60, 60, 60 + 0.01); X.clip(); X.drawImage(fr.c, sx - fr.ax, sy - cut - fr.ay, fr.w, fr.h); X.restore();
  }
  const riderCol = (rk) => { const c = (CHARS[rk] && CHARS[rk].c) || {}; return { pants: c.pants || '#3a3548', boots: c.boots || '#3a2a20', top: c.top || '#4a5e4a', sleeve: c.sleeve || c.top || '#4a5e4a', skin: c.skin || '#eab08a' }; };
  function riderLeg(X, rk, pts, ws) { const c = riderCol(rk); const n = pts.length; HD.limb(X, pts.slice(0, n - 1), ws.slice(0, n - 1), c.pants, { lw: 1 }); const b = pts[n - 2], f = pts[n - 1];
    HD.limb(X, [b, f], [ws[n - 2] + 0.4, ws[n - 1]], c.boots, { lw: 1 }); HD.hi(X, [[b[0] - 0.4, b[1] + 0.4], [f[0] - 0.4, f[1] - 0.3]], 0.45, 0.25); }
  function riderArm(X, rk, pts, ws) { const c = riderCol(rk); HD.limb(X, pts, ws, c.sleeve, { lw: 1 }); const h = pts[pts.length - 1]; D.ell(X, h[0], h[1], 1.7, 1.6, c.skin, OUT, 0.8); }
  // ================= motorcycle =================
  const MC = { paint: '#b8322a', paintD: '#7e1f1a', paintL: '#e2675a', frame: '#2b2c30', chrome: '#d9dce0', chromeD: '#8d9298', rubber: '#1d1b1a', seat: '#262022', seatL: '#4a4044', eng: '#5d6166', engD: '#3a3d41', head: '#fff2b6', red: '#d0342a', amber: '#f0a030' };
  function wheel(X, x, y, r, rot) {
    D.ell(X, x, y, r, r, MC.rubber, OUT, 1.1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * T2 + rot; D.line(X, [[x + Math.cos(a) * (r - 1.2), y + Math.sin(a) * (r - 1.2)], [x + Math.cos(a) * (r - 0.1), y + Math.sin(a) * (r - 0.1)]], '#3c3a38', 0.7); }
    D.ell(X, x, y, r * 0.72, r * 0.72, '#2a2a2c', null);
    D.ell(X, x, y, r * 0.66, r * 0.66, null, MC.chromeD, 0.8);
    for (let i = 0; i < 12; i++) { const a = i / 12 * T2 + rot * 1.0; D.line(X, [[x, y], [x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64]], 'rgba(200,204,210,0.75)', 0.32); }
    HD.oval(X, x, y, r * 0.22, r * 0.22, MC.chrome, { lw: 0.6, li: 0.5 });
    HD.hi(X, [[x - r * 0.78, y - r * 0.3], [x - r * 0.4, y - r * 0.75]], 0.6, 0.2);
  }
  function motoSide(X, anim, f, rk) {
    const walk = anim === 'walk', p = f * T2, bounce = walk ? Math.sin(p * 2) * 0.3 : 0, rot = walk ? f * T2 / 3 : 0;
    HD.ao(X, -17, 0.3, 8); HD.ao(X, 18, 0.3, 8); HD.ao(X, 0, 0.3, 14, 0.2);
    const RY = -7.6 - 0.1, FX = 18.4, BX = -17;
    X.save(); X.translate(0, bounce);
    // rear fender + swing arm + chain
    HD.blob(X, [[-27, -10.5], [-24, -17.4], [-16, -19.4], [-9.5, -17], [-12, -15.6], [-18, -16.2], [-23.6, -12.8], [-25.4, -9.6]], MC.paintD, { lw: 0.9, li: 0.3 });
    D.line(X, [[BX, RY], [-2, -11.5]], MC.frame, 2.6); D.line(X, [[BX, RY], [-2, -11.5]], '#45474c', 1.3);
    D.line(X, [[BX, RY + 1.2], [-1.8, -9.6]], '#6a5a4a', 0.7);
    X.restore();
    wheel(X, BX, RY - bounce * 0.2, 7.6, rot);
    X.save(); X.translate(0, bounce);
    // exhaust: header from the cylinder, muffler along the rear wheel
    D.line(X, [[2, -14], [-1, -9.4], [-8, -8.6], [-20, -9.6]], OUT, 3.4); D.line(X, [[2, -14], [-1, -9.4], [-8, -8.6], [-20, -9.6]], MC.chrome, 2.2);
    HD.rbox(X, -27.4, -12.4, 13, 4.4, 2.1, MC.chrome, { lw: 0.9, li: 0.55, dk: 0.35 }); D.ell(X, -27.2, -10.2, 0.9, 1.8, '#2a2a2c', OUT, 0.5);
    HD.hi(X, [[-25.6, -11.6], [-16, -11.6]], 0.55, 0.5);
    // frame: downtube, backbone
    D.line(X, [[11.6, -27], [6, -13], [-3, -11]], OUT, 3.2); D.line(X, [[11.6, -27], [6, -13], [-3, -11]], MC.frame, 2.2);
    D.line(X, [[11.6, -27.4], [-6, -24], [-14, -18]], OUT, 2.8); D.line(X, [[11.6, -27.4], [-6, -24], [-14, -18]], MC.frame, 1.8);
    // engine: crankcase, finned cylinder, cover
    HD.blob(X, [[-4.6, -18.8], [5.4, -19.6], [7.6, -14], [5.8, -9.6], [-3.4, -9.4], [-6, -13.4]], MC.eng, { lw: 1, li: 0.32, dk: 0.45 });
    for (let i = 0; i < 5; i++) D.line(X, [[-1.4 + i * 1.6, -24.8 + i * 0.2], [0.6 + i * 1.6, -18.6]], MC.engD, 1.3);
    HD.rbox(X, -2.8, -25.4, 9, 7.2, 1.2, MC.eng, { lw: 0.9, li: 0.38 }); for (let i = 0; i < 4; i++) D.line(X, [[-2.4, -24 + i * 1.6], [5.8, -24 + i * 1.6]], MC.engD, 0.6);
    HD.oval(X, 0.4, -13.6, 3.2, 3, MC.chrome, { lw: 0.8, li: 0.5 }); D.ell(X, 0.4, -13.6, 1.2, 1.1, MC.chromeD, null);
    HD.rbox(X, -6.6, -11.8, 4.6, 2.4, 0.6, MC.frame, { lw: 0.6 }); // foot peg mount
    // fuel tank (teardrop) with knee dent, badge and highlight
    const tank = [[-6.4, -26.4], [-4.6, -30.6], [3, -32.4], [10, -31], [12.2, -28], [9.4, -25], [0, -24.2], [-5.6, -24.4]];
    HD.blob(X, tank, MC.paint, { lw: 1.1, li: 0.42, dk: 0.4 });
    X.save(); D.curve(X, tank); X.clip(); D.line(X, [[-6, -27.6], [11, -27.8]], MC.paintL, 0.6); D.line(X, [[-6, -26.8], [11, -27]], '#f2d9a0', 0.5); X.restore();
    HD.hi(X, [[-3.6, -30.2], [3, -31.6], [8, -30.6]], 0.9, 0.55); D.ell(X, 4, -28.4, 1.6, 1.2, '#f2e2b0', OUT, 0.45);
    HD.rbox(X, 2.6, -33.6, 3, 1.4, 0.6, MC.chrome, { lw: 0.5 }); // filler cap
    // seat + grab rail + tail light + plate
    HD.blob(X, [[-19.6, -21.4], [-17, -24.6], [-7, -25.4], [-5, -23.2], [-8, -21.6], [-17.4, -20.2]], MC.seat, { lw: 1, li: 0.22 });
    for (let i = 0; i < 3; i++) D.line(X, [[-16 + i * 3.4, -24.4], [-16.4 + i * 3.4, -21.4]], MC.seatL, 0.45);
    D.line(X, [[-19.4, -22], [-22.6, -21.8], [-24.2, -19]], MC.chromeD, 0.9);
    HD.rbox(X, -27.8, -19.6, 3.4, 2.8, 0.8, MC.red, { lw: 0.6, li: 0.6 }); HD.glow(X, -27, -18.2, 4, '#ff4030', 0.25);
    HD.rbox(X, -28.4, -16.8, 4.8, 3.6, 0.4, '#e8e6dc', { lw: 0.5, li: 0.1 }); D.line(X, [[-27.6, -15], [-24.4, -15]], '#3a3a40', 0.4);
    // number on the side cover
    HD.rbox(X, -11.6, -22.6, 5, 4.4, 1.2, MC.paintD, { lw: 0.7, li: 0.25 });
    X.restore();
    // front wheel, fender, fork, headlight, bars
    wheel(X, FX, RY - bounce * 0.2, 7.6, rot);
    X.save(); X.translate(0, bounce);
    HD.blob(X, [[12.6, -13.2], [16, -16.6], [22, -16.2], [25.8, -12.2], [24, -12], [20.6, -14.6], [15.4, -14.4]], MC.paint, { lw: 0.9, li: 0.45 });
    for (const o of [-0.7, 0.7]) { D.line(X, [[12.2 + o, -29.6], [FX + o * 0.4, RY]], OUT, 2.6); D.line(X, [[12.2 + o, -29.6], [FX + o * 0.4, RY]], o < 0 ? MC.chromeD : MC.chrome, 1.5); }
    HD.rbox(X, 11.2, -24.4, 3.6, 5.2, 1, MC.frame, { lw: 0.6 });
    HD.oval(X, 16.4, -26.8, 3.2, 3.6, MC.chrome, { lw: 0.9, li: 0.45 }); HD.oval(X, 17.4, -26.8, 2, 2.8, MC.head, { lw: 0.5, li: 0.7 }); HD.glow(X, 18.6, -26.8, 7, '#fff2b8', 0.3);
    HD.rbox(X, 13.6, -22.4, 2, 1.6, 0.5, MC.amber, { lw: 0.45 });
    D.line(X, [[12, -30], [9, -33.2], [6.6, -33.6]], OUT, 2.2); D.line(X, [[12, -30], [9, -33.2], [6.6, -33.6]], MC.chrome, 1.2);
    HD.rbox(X, 5, -34.6, 3.4, 2, 0.9, '#1e1e20', { lw: 0.6 }); // grip
    D.line(X, [[10.6, -32.6], [11.4, -37.4]], MC.chromeD, 0.6); HD.oval(X, 11.6, -38.2, 1.6, 1.1, MC.chrome, { lw: 0.5 }); // mirror
    if (rk) {
      riderTorso(X, rk, 'side', -9.6, -24.4);
      riderLeg(X, rk, [[-8.6, -25.2], [-0.4, -22.6], [-3.4, -14], [-1.2, -11.8]], [4.6, 3.6, 3, 2.6]);
      riderArm(X, rk, [[-7.4, -37.6], [0, -34.2], [6.4, -33.6]], [2.8, 2.4, 2.2]);
    }
    X.restore();
    if (walk) for (let i = 0; i < 3; i++) { const t = (f + i / 3) % 1; D.ell(X, -31 - t * 9, -10 - t * 3, 1.2 + t * 2.2, 1 + t * 1.8, `rgba(196,192,186,${0.42 * (1 - t)})`, null); }
  }
  function tyreV(X, x, y, w, h, f, walk) {
    HD.rbox(X, x - w / 2, y - h, w, h, w / 2, MC.rubber, { lw: 1, li: 0.12 });
    X.save(); X.beginPath(); X.roundRect(x - w / 2, y - h, w, h, w / 2); X.clip();
    const off = walk ? (f * 8) % 2 : 0; for (let yy = y - h - 2 + off; yy < y + 1; yy += 2) D.line(X, [[x - w / 2, yy], [x + w / 2, yy + 0.5]], '#3c3a38', 0.5);
    X.restore();
  }
  function motoFront(X, anim, f, rk) {
    const walk = anim === 'walk', bounce = walk ? Math.sin(f * T2 * 2) * 0.3 : 0;
    HD.ao(X, 0, 0.3, 9);
    tyreV(X, 0, -13, 4.6, 7, f, walk); // rear tyre peeking above
    X.save(); X.translate(0, bounce);
    // engine + exhaust either side
    HD.rbox(X, -9.6, -19, 19.2, 9.6, 2.4, MC.eng, { lw: 1, li: 0.3, dk: 0.45 }); for (let i = 0; i < 4; i++) D.line(X, [[-9, -17.6 + i * 2], [9, -17.6 + i * 2]], MC.engD, 0.6);
    HD.rbox(X, -14.4, -14, 4.4, 7.6, 2, MC.chrome, { lw: 0.8, li: 0.5 }); HD.rbox(X, 10, -14, 4.4, 7.6, 2, MC.chrome, { lw: 0.8, li: 0.5 });
    // tank behind the headlight
    HD.blob(X, [[-8.4, -29], [-6, -33.4], [6, -33.4], [8.4, -29], [6.4, -25], [-6.4, -25]], MC.paint, { lw: 1.1, li: 0.4 });
    HD.hi(X, [[-5, -32.2], [4.4, -32.4]], 0.8, 0.5);
    X.restore();
    if (rk) {
      X.save(); X.translate(0, bounce);
      riderTorso(X, rk, 'down', 0, -27.6);
      for (const s of [-1, 1]) { riderLeg(X, rk, [[s * 4.6, -28], [s * 10.8, -21.6], [s * 9.6, -12.2], [s * 9.8, -9.6]], [4.4, 3.6, 3.0, 2.8]); }
      for (const s of [-1, 1]) riderArm(X, rk, [[s * 7.6, -38], [s * 11.6, -33.6], [s * 13.2, -31.8]], [2.8, 2.4, 2.2]);
      X.restore();
    }
    tyreV(X, 0, 0.4, 5.6, 14.4, f, walk);
    X.save(); X.translate(0, bounce);
    HD.blob(X, [[-4, -15.4], [-3.4, -18.6], [3.4, -18.6], [4, -15.4], [2.4, -13.2], [-2.4, -13.2]], MC.paint, { lw: 0.9, li: 0.45 }); // front fender
    for (const s of [-1, 1]) { D.line(X, [[s * 4.6, -29], [s * 3.6, -9]], OUT, 2.6); D.line(X, [[s * 4.6, -29], [s * 3.6, -9]], s < 0 ? MC.chrome : MC.chromeD, 1.5); }
    // handlebar + mirrors + grips
    D.line(X, [[-14, -31.6], [-6, -30.4], [6, -30.4], [14, -31.6]], OUT, 2.2); D.line(X, [[-14, -31.6], [-6, -30.4], [6, -30.4], [14, -31.6]], MC.chrome, 1.2);
    for (const s of [-1, 1]) { HD.rbox(X, s * 14 - 1.8, -33, 3.6, 2.6, 1, '#1e1e20', { lw: 0.6 }); D.line(X, [[s * 9, -31], [s * 11, -38]], MC.chromeD, 0.6); HD.oval(X, s * 11.4, -38.8, 2, 1.3, MC.chrome, { lw: 0.5, li: 0.5 }); }
    // headlight + indicators + number plate
    HD.glow(X, 0, -24.6, 9, '#fff2b8', 0.35); HD.oval(X, 0, -24.6, 4.8, 4.6, MC.chrome, { lw: 1, li: 0.45 }); HD.oval(X, 0, -24.6, 3.6, 3.4, MC.head, { lw: 0.5, li: 0.75 }); D.ell(X, -1, -25.6, 1.2, 0.9, '#ffffff', null);
    for (const s of [-1, 1]) HD.rbox(X, s * 7.6 - 1.2, -26.4, 2.4, 2, 0.6, MC.amber, { lw: 0.5 });
    X.restore();
  }
  function motoBack(X, anim, f, rk) {
    const walk = anim === 'walk', bounce = walk ? Math.sin(f * T2 * 2) * 0.3 : 0;
    HD.ao(X, 0, 0.3, 9);
    tyreV(X, 0, -14, 4.6, 6, f, walk); // front tyre far away
    X.save(); X.translate(0, bounce);
    for (const s of [-1, 1]) { D.line(X, [[s * 13, -32], [s * 6, -30.6]], OUT, 2.2); D.line(X, [[s * 13, -32], [s * 6, -30.6]], MC.chrome, 1.1); HD.rbox(X, s * 13 - 1.6, -33.4, 3.2, 2.6, 1, '#1e1e20', { lw: 0.6 }); HD.oval(X, s * 10.6, -38.4, 2, 1.3, MC.chromeD, { lw: 0.5 }); D.line(X, [[s * 8.8, -31], [s * 10.4, -37.6]], MC.chromeD, 0.6); }
    HD.blob(X, [[-8, -29.4], [-5.6, -33], [5.6, -33], [8, -29.4], [6, -26], [-6, -26]], MC.paint, { lw: 1.1, li: 0.36 });
    HD.rbox(X, -9.6, -19.4, 19.2, 9, 2.4, MC.eng, { lw: 1, li: 0.3, dk: 0.45 });
    HD.rbox(X, 9, -15.8, 6, 5.4, 2.4, MC.chrome, { lw: 0.8, li: 0.55 }); D.ell(X, 12, -13.1, 1.6, 1.6, '#2a2a2c', OUT, 0.5); // muffler end
    X.restore();
    if (rk) {
      X.save(); X.translate(0, bounce);
      for (const s of [-1, 1]) riderLeg(X, rk, [[s * 4.4, -26.4], [s * 10.6, -21], [s * 9.4, -12.6], [s * 9.4, -10]], [4.4, 3.6, 3.0, 2.8]);
      riderTorso(X, rk, 'up', 0, -26.6);
      for (const s of [-1, 1]) riderArm(X, rk, [[s * 7.4, -37.4], [s * 11.2, -33.6], [s * 12.8, -32.2]], [2.8, 2.4, 2.2]);
      X.restore();
    }
    tyreV(X, 0, 0.4, 6.4, 13, f, walk);
    X.save(); X.translate(0, bounce);
    HD.blob(X, [[-5, -12.8], [-4.4, -19.2], [4.4, -19.2], [5, -12.8], [3, -10.6], [-3, -10.6]], MC.paintD, { lw: 0.9, li: 0.3 });
    HD.blob(X, [[-6.6, -22.6], [-5.6, -26], [5.6, -26], [6.6, -22.6], [4.6, -20.6], [-4.6, -20.6]], MC.seat, { lw: 0.9, li: 0.2 });
    HD.glow(X, 0, -17.8, 6, '#ff3020', 0.3); HD.rbox(X, -3.2, -19, 6.4, 2.6, 0.8, MC.red, { lw: 0.6, li: 0.6 });
    HD.rbox(X, -4.2, -15.6, 8.4, 4.2, 0.4, '#e8e6dc', { lw: 0.5, li: 0.1 }); D.line(X, [[-3, -13.4], [3, -13.4]], '#3a3a40', 0.45);
    for (const s of [-1, 1]) HD.rbox(X, s * 7 - 1.2, -18.6, 2.4, 1.8, 0.6, MC.amber, { lw: 0.5 });
    X.restore();
    if (walk) for (let i = 0; i < 3; i++) { const t = (f + i / 3) % 1; D.ell(X, 12.6 + t * 3, -12 + t * 5, 1.2 + t * 2.4, 1 + t * 2, `rgba(196,192,186,${0.42 * (1 - t)})`, null); }
  }
  function drawMoto(X, anim, f, dir, rk) { if (dir === 'side') motoSide(X, anim, f, rk); else if (dir === 'down') motoFront(X, anim, f, rk); else motoBack(X, anim, f, rk); }
  HD.drawMoto = drawMoto;
  const MBOX = { W: 74, H: 64, ax: 37, ay: 56 };
  const regMoto = (key, rk) => (HD.drawers[key] = () => HD.bake(key, MBOX, { idle: 1, walk: 6 }, (X, a, f, dir) => drawMoto(X, a, f, dir, rk), { attack: 'idle', sit: 'idle' }));
  CHARS.moto = { type: 'x', name: ['Мотоцикл', 'Motorcycle'], top: 42, shadow: 15 };
  regMoto('moto', null);
  for (const [g, rk] of [['m', 'player'], ['f', 'playerF']]) { CHARS['moto_' + g] = Object.assign({}, CHARS.moto, { hidden: 1 }); regMoto('moto_' + g, rk); }
  (function wrapDrawMounted() {
    const _d = drawEnt;
    drawEnt = function (ctx, e) {
      if (e && G.mount === e && !e.dead && e.key === 'moto') {
        const g = G.player && G.player.key === 'playerF' ? 'f' : 'm'; e.key = 'moto_' + g;
        try { _d(ctx, e); } finally { e.key = 'moto'; } return;
      }
      _d(ctx, e);
    };
  })();
  window.ART1816 = { riderTorso, riderLeg, riderArm };
})();

// ================= wrecks =================
// Side-on 3/4 view like the houses: the long side faces the camera, the top plane recedes up. Anchor = bottom-centre of the footprint.
(() => {
  const T2 = Math.PI * 2;
  const rust = (X, r, x, y, w, h, n, a = 0.35) => { for (let i = 0; i < n; i++) D.ell(X, x + r() * w, y + r() * h, 0.8 + r() * 3.4, 0.6 + r() * 2, `rgba(${r() < 0.6 ? '132,62,24' : '86,44,22'},${a * (0.45 + r() * 0.8)})`, null); };
  const dirt = (X, x, y, w, h, a = 0.5) => { X.fillStyle = D.lgrad(X, 0, y, 0, y + h, [[0, 'rgba(74,58,40,0)'], [1, `rgba(74,58,40,${a})`]]); X.fillRect(x, y, w, h); };
  const clipP = (X, pts, f) => { X.save(); HD.pfill(X, pts, 'rgba(0,0,0,0)'); X.clip(); f(); X.restore(); };
  const holes = (X, r, x, y, w, h, n) => { for (let i = 0; i < n; i++) { const hx = x + r() * w, hy = y + r() * h; D.ell(X, hx, hy, 0.9, 0.8, '#151312', null); D.ell(X, hx - 0.3, hy - 0.4, 1.4, 1.2, null, 'rgba(255,240,220,0.25)', 0.35); } };
  const weeds = (X, r, x0, x1, y, n, tall = 6) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), h = 2 + r() * tall, l = (r() - 0.5) * 3; D.line(X, [[x, y + 0.6], [x + l * 0.4, y - h * 0.5], [x + l, y - h]], r() < 0.5 ? '#5a7a34' : '#7a9440', 0.7); } for (let i = 0; i < n * 0.3; i++) D.ell(X, x0 + r() * (x1 - x0), y - r() * 1.5, 1.6 + r() * 2, 1 + r(), r() < 0.5 ? '#4e6e30' : '#6a8a3a', null); };
  const moss = (X, r, x, y, w, n) => { for (let i = 0; i < n; i++) D.ell(X, x + r() * w, y + r() * 3, 1.2 + r() * 2.6, 0.8 + r() * 1.4, rgba(r() < 0.5 ? '#4f6a34' : '#6d8a3a', 0.85), null); };
  const ENVX = {};
  // ---------- tank (T-34-ish, dark green, track off, turret askew, barrel bent) ----------
  ENVX.tank = HD.lazy(150, 96, 75, 80, (X) => {
    const r = R.make(1816), G0 = '#4f5a34', GD = '#363e23', GL = '#748050';
    HD.ao(X, 0, -2, 66, 0.4);
    // hull top deck (receding plane)
    const deck = [[-50, -34], [-42, -44], [44, -44], [54, -34]];
    HD.poly(X, deck, shade(G0, 0.08), { lw: 1.1, li: 0.35, dk: 0.2 });
    clipP(X, deck, () => { rust(X, r, -50, -44, 104, 10, 26, 0.3); for (let i = 0; i < 6; i++) D.line(X, [[-36 + i * 15, -43], [-38 + i * 15, -35]], 'rgba(20,24,12,0.35)', 0.5); });
    // engine grille on the deck
    HD.rbox(X, -40, -42.4, 22, 6.4, 1, GD, { lw: 0.7, li: 0.1 }); for (let i = 0; i < 6; i++) D.line(X, [[-38.6 + i * 3.6, -41.6], [-39.6 + i * 3.6, -36.8]], '#22261a', 0.7);
    // spare fuel drums on the back
    for (const x of [-48, -40]) { HD.rbox(X, x, -42, 7, 9, 2.4, '#5a6038', { lw: 0.8, li: 0.4 }); D.line(X, [[x + 0.6, -39], [x + 6.4, -39]], '#3a4024', 0.5); }
    // hull front (sloped glacis) + side
    const side = [[-56, -14], [-54, -34], [54, -34], [62, -22], [58, -14]];
    HD.poly(X, side, G0, { lw: 1.2, li: 0.28, dk: 0.4 });
    clipP(X, side, () => { rust(X, r, -56, -34, 118, 20, 40, 0.4); D.line(X, [[-54, -30], [56, -30]], 'rgba(255,255,230,0.15)', 0.8); holes(X, r, -30, -31, 70, 12, 5);
      X.fillStyle = 'rgba(20,24,12,0.35)'; X.fillRect(-56, -18, 120, 4); });
    // stencilled star + number
    D.ell(X, 20, -24.6, 4.6, 4.2, '#7a2a20', OUT, 0.6); { X.save(); X.translate(20, -24.6); X.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * T2, rr = i % 2 ? 1.3 : 3.2; X.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } X.closePath(); X.fillStyle = '#c85a40'; X.fill(); X.restore(); }
    X.fillStyle = 'rgba(230,226,200,0.7)'; X.font = 'bold 6px sans-serif'; X.fillText('214', 30, -22);
    // tracks: running gear, road wheels, the front track run broken and lying on the ground
    HD.rbox(X, -58, -16, 102, 14, 6, '#2c2a26', { lw: 1.1, li: 0.15 });
    for (let i = 0; i < 5; i++) { const x = -48 + i * 19.6; HD.oval(X, x, -9, 7, 6.6, '#4a5032', { lw: 0.9, li: 0.35, dk: 0.4 }); HD.oval(X, x, -9, 2.6, 2.4, '#2e3220', { lw: 0.6 }); D.ell(X, x - 1.6, -11, 1.4, 1, 'rgba(255,255,220,0.25)', null); }
    for (let i = 0; i < 24; i++) D.line(X, [[-56 + i * 4.2, -16], [-56 + i * 4.2, -14]], '#45403a', 0.9);
    for (let i = 0; i < 24; i++) D.line(X, [[-56 + i * 4.2, -2.6], [-56 + i * 4.2, -1.2]], '#45403a', 0.9);
    // the thrown track: links splayed on the grass in front
    for (let i = 0; i < 9; i++) { const x = 44 + i * 4.4, y = -2.4 + Math.sin(i * 0.9) * 1.2 + i * 0.25; X.save(); X.translate(x, y); X.rotate(0.15 + i * 0.06); HD.rbox(X, -2, -1.4, 4.2, 2.8, 0.6, '#3a3631', { lw: 0.6, li: 0.2 }); X.restore(); }
    HD.oval(X, 50, -10, 6.4, 6.2, '#4a5032', { lw: 0.9, li: 0.35 }); HD.oval(X, 50, -10, 2.4, 2.2, '#2e3220', { lw: 0.6 }); // idler
    // turret, knocked off-centre and tilted
    X.save(); X.translate(4, -42); X.rotate(-0.09);
    HD.blob(X, [[-24, 0], [-22, -12], [-12, -19], [12, -19], [22, -11], [24, 0]], G0, { lw: 1.2, li: 0.36, dk: 0.4 });
    clipP(X, [[-24, 0], [-22, -12], [-12, -19], [12, -19], [22, -11], [24, 0]], () => { rust(X, r, -24, -19, 48, 19, 22, 0.4); holes(X, r, -14, -15, 26, 10, 3); });
    HD.oval(X, -4, -19, 8, 2.8, GD, { lw: 0.8, li: 0.25 }); HD.oval(X, -4, -19.8, 6, 1.8, '#2a2e1c', { lw: 0.6 }); // hatch, open
    HD.poly(X, [[-10, -20.4], [-12.6, -29], [-5, -30], [-3.6, -21]], GL, { lw: 0.8, li: 0.4 });
    // mantlet + bent barrel, scorched muzzle
    HD.rbox(X, 20, -13, 7, 8, 2, GD, { lw: 0.9, li: 0.3 });
    D.line(X, [[26, -9], [46, -8], [58, -4.4]], OUT, 4.2); D.line(X, [[26, -9], [46, -8], [58, -4.4]], '#4a5232', 2.8); D.line(X, [[27, -10], [45, -9.2]], 'rgba(255,255,220,0.3)', 0.6);
    HD.rbox(X, 56, -7.6, 5, 4.6, 1, '#2a2a22', { lw: 0.7 });
    X.restore();
    // scorch / soot on the side, smoke-blackened hatch
    X.fillStyle = D.rgrad(X, -8, -44, 2, 22, [[0, 'rgba(14,12,10,0.55)'], [1, 'rgba(14,12,10,0)']]); X.fillRect(-30, -66, 44, 40);
    weeds(X, r, -60, 60, 0, 34, 7); moss(X, r, -54, -17, 100, 14);
  });
  // ---------- crashed plane (An-2-ish biplane, white/blue, broken: body + snapped wing + tail) ----------
  ENVX.planeBody = HD.lazy(200, 110, 100, 90, (X) => {
    const r = R.make(1817), W0 = '#d8d6cc', WD = '#a8a69a', B0 = '#3e6fa8';
    HD.ao(X, 0, -2, 86, 0.38);
    // lower wing stub under the body (receding plane)
    const lw = [[-34, -10], [-26, -22], [62, -22], [70, -10]];
    HD.poly(X, lw, '#c8c4b8', { lw: 1, li: 0.3, dk: 0.25 }); clipP(X, lw, () => { for (let i = 0; i < 8; i++) D.line(X, [[-20 + i * 11, -22], [-24 + i * 11, -10]], 'rgba(60,56,50,0.3)', 0.6); rust(X, r, -34, -22, 104, 12, 16, 0.25); });
    // fuselage: nose low in the dirt, tilted
    X.save(); X.translate(0, -8); X.rotate(0.06);
    const body = [[-84, -30], [-70, -40], [40, -44], [62, -40], [72, -30], [68, -18], [40, -14], [-80, -18]];
    HD.blob(X, body, W0, { lw: 1.25, li: 0.34, dk: 0.4 });
    clipP(X, body, () => {
      X.fillStyle = B0; X.fillRect(-90, -28, 170, 4.4); X.fillStyle = shade(B0, -0.3); X.fillRect(-90, -23.6, 170, 1.2);
      rust(X, r, -84, -44, 156, 30, 46, 0.3); dirt(X, -90, -26, 170, 12, 0.55);
      for (let i = 0; i < 9; i++) D.line(X, [[-64 + i * 13, -43], [-64 + i * 13, -16]], 'rgba(90,86,78,0.35)', 0.5);
      holes(X, r, -50, -38, 80, 16, 7);
    });
    // cockpit windows + cabin windows (some broken)
    HD.poly(X, [[44, -40], [52, -41.6], [60, -36], [48, -34.6]], '#3a5866', { lw: 0.8, li: 0.1, dk: 0.2 }); HD.pfill(X, [[46, -39.8], [50, -40.6], [47, -36]], 'rgba(255,255,255,0.35)');
    for (let i = 0; i < 5; i++) { const x = -36 + i * 14; HD.rbox(X, x, -38.6, 7, 6, 2.6, i === 2 ? '#1c2428' : '#4a6a78', { lw: 0.7, li: 0.1 }); if (i !== 2) D.line(X, [[x + 1.4, -37.6], [x + 3.4, -34]], 'rgba(255,255,255,0.35)', 0.6); else { D.line(X, [[x + 1, -38], [x + 4, -35], [x + 6, -37]], 'rgba(220,230,240,0.6)', 0.5); } }
    // door, hanging open
    HD.rbox(X, -60, -38, 10, 18, 1, WD, { lw: 0.8, li: 0.25 }); HD.poly(X, [[-60, -38], [-70, -34], [-70, -16], [-60, -20]], shade(W0, -0.1), { lw: 0.8, li: 0.3 });
    // engine cowling with crumpled propeller in the ground
    HD.blob(X, [[62, -42], [74, -40], [80, -32], [78, -20], [68, -16], [62, -20]], '#5a5e62', { lw: 1.1, li: 0.36, dk: 0.4 });
    for (let i = 0; i < 6; i++) D.line(X, [[66 + i * 2.2, -40], [65 + i * 2.2, -18]], '#3a3e42', 0.6);
    HD.oval(X, 82, -29, 3.4, 4.4, '#3a3a3c', { lw: 0.8, li: 0.3 });
    HD.blob(X, [[82, -30], [86, -44], [89, -45], [87, -30]], '#4a4a48', { lw: 0.8, li: 0.25 }); HD.blob(X, [[82, -28], [90, -20], [93, -12], [89, -12], [84, -24]], '#4a4a48', { lw: 0.8, li: 0.25 });
    // registration
    X.fillStyle = 'rgba(40,52,80,0.85)'; X.font = 'bold 7px sans-serif'; X.fillText('СССР-4192', -40, -19.4);
    // upper wing stub: snapped above the cabin, torn fabric
    HD.poly(X, [[-24, -50], [-18, -58], [34, -58], [40, -50]], '#cfccc0', { lw: 1, li: 0.35 }); D.line(X, [[-6, -50], [-8, -44]], '#6a6a66', 0.9); D.line(X, [[24, -50], [26, -44]], '#6a6a66', 0.9);
    for (let i = 0; i < 4; i++) D.line(X, [[-20 + i * 2, -50 + i * 0.4], [-26 - i * 2.4, -46 + i * 2]], 'rgba(200,196,180,0.9)', 0.6);
    X.restore();
    // nose dug in: dirt mound and scattered clods
    HD.blob(X, [[56, -2], [66, -12], [84, -14], [96, -6], [94, 0], [60, 1]], '#6a543a', { lw: 0.8, li: 0.3, dk: 0.3 });
    for (let i = 0; i < 14; i++) D.ell(X, 50 + r() * 50, -1 - r() * 6, 1 + r() * 2, 0.8 + r() * 1.2, r() < 0.5 ? '#5a4630' : '#7a6448', OUT, 0.35);
    weeds(X, r, -90, 50, 0, 30, 6);
  });
  ENVX.planeWing = HD.lazy(110, 46, 55, 34, (X) => {
    const r = R.make(1818); HD.ao(X, 0, -1, 46, 0.32);
    const w = [[-48, -4], [-40, -18], [42, -22], [50, -8], [30, -2]];
    HD.poly(X, w, '#d2cec2', { lw: 1.1, li: 0.36, dk: 0.32 });
    clipP(X, w, () => { for (let i = 0; i < 9; i++) D.line(X, [[-36 + i * 10, -20], [-40 + i * 10, -3]], 'rgba(70,66,60,0.32)', 0.6); rust(X, r, -48, -22, 100, 20, 14, 0.25); X.fillStyle = '#c03a30'; X.fillRect(32, -22, 20, 22); });
    // torn root, ribs showing
    for (let i = 0; i < 4; i++) D.line(X, [[-46 + i * 2, -6 - i * 3], [-52 + i * 1.4, -4 - i * 3.4]], '#8a8680', 0.7);
    D.ell(X, -10, -12, 4, 2.4, 'rgba(30,26,22,0.6)', null);
    weeds(X, r, -50, 50, 0, 16, 5);
  });
  ENVX.planeTail = HD.lazy(80, 70, 40, 58, (X) => {
    const r = R.make(1819); HD.ao(X, 0, -1, 32, 0.32);
    HD.blob(X, [[-28, -6], [-24, -18], [20, -16], [26, -8], [18, -2], [-22, -2]], '#d8d6cc', { lw: 1.1, li: 0.34, dk: 0.4 }); // rear fuselage cone
    D.line(X, [[-26, -10], [24, -9]], '#3e6fa8', 2.4);
    HD.poly(X, [[6, -16], [14, -46], [24, -48], [22, -16]], '#d2d0c6', { lw: 1.1, li: 0.4, dk: 0.3 }); // fin
    HD.poly(X, [[14, -40], [16, -46], [24, -48], [23, -38]], '#c03a30', { lw: 0.7, li: 0.3 });
    HD.poly(X, [[-6, -14], [-2, -20], [30, -22], [32, -15]], '#c8c4b8', { lw: 0.9, li: 0.35 }); // stabiliser
    rust(X, r, -26, -20, 50, 16, 14, 0.3); D.line(X, [[-28, -6], [-31, -12], [-27, -16]], '#8a8680', 0.7);
    weeds(X, r, -30, 30, 0, 14, 5);
  });
  // ---------- old boats (wooden rowboat, beached / overturned) ----------
  ENVX.boatA = HD.lazy(90, 50, 45, 38, (X) => {
    const r = R.make(1820), Wd = '#7a5a3a', WdD = '#5a3e26', P = '#4a7a8a';
    HD.ao(X, 0, -1, 38, 0.34);
    // inner floor (receding)
    const inner = [[-30, -12], [-22, -20], [26, -20], [34, -12]];
    HD.poly(X, inner, WdD, { lw: 0.9, li: 0.2, dk: 0.3 }); clipP(X, inner, () => { for (let i = 0; i < 7; i++) D.line(X, [[-22 + i * 8, -20], [-26 + i * 8, -12]], 'rgba(30,20,12,0.5)', 0.6); X.fillStyle = 'rgba(70,96,110,0.55)'; X.fillRect(-14, -16, 30, 4); });
    HD.rbox(X, -8, -19, 4, 7, 0.6, Wd, { lw: 0.6 }); HD.rbox(X, 10, -19, 4, 7, 0.6, Wd, { lw: 0.6 }); // thwarts
    // hull side, planks, peeling paint
    const hull = [[-40, -14], [-34, -6], [-20, -1.4], [24, -1.4], [36, -6], [42, -16], [34, -13], [-30, -12.4]];
    HD.blob(X, hull, P, { lw: 1.15, li: 0.32, dk: 0.42 });
    clipP(X, hull, () => { for (let i = 0; i < 3; i++) D.line(X, [[-40, -10 + i * 3.2], [42, -10.4 + i * 3.2]], 'rgba(20,30,34,0.55)', 0.6);
      for (let i = 0; i < 26; i++) D.ell(X, -36 + r() * 74, -12 + r() * 10, 1.2 + r() * 3, 0.6 + r() * 1.2, Wd, null); rust(X, r, -38, -13, 76, 12, 10, 0.25); dirt(X, -42, -8, 86, 8, 0.6); });
    HD.hi(X, [[-30, -12.6], [30, -13]], 0.7, 0.35);
    // oar lying across, rope coil
    D.line(X, [[-30, -4], [26, -22]], OUT, 2.2); D.line(X, [[-30, -4], [26, -22]], '#a8845a', 1.3); HD.blob(X, [[24, -24], [32, -26], [33, -21], [26, -19.6]], '#a8845a', { lw: 0.7, li: 0.35 });
    D.ell(X, -36, -2, 4, 1.6, null, '#c8b88a', 0.7); D.ell(X, -36, -2.4, 2.4, 1, null, '#a8986a', 0.6);
    weeds(X, r, -44, 44, 0, 18, 6);
  });
  ENVX.boatB = HD.lazy(90, 44, 45, 34, (X) => { // overturned, keel up
    const r = R.make(1821), Wd = '#6a4a30';
    HD.ao(X, 0, -1, 38, 0.36);
    const hull = [[-40, -2], [-36, -12], [-20, -19], [20, -19.6], [36, -13], [42, -2]];
    HD.blob(X, hull, '#8a3a2e', { lw: 1.15, li: 0.36, dk: 0.42 });
    clipP(X, hull, () => { for (let i = 0; i < 4; i++) D.line(X, [[-40, -16 + i * 4], [42, -16 + i * 4]], 'rgba(30,14,10,0.5)', 0.6); for (let i = 0; i < 30; i++) D.ell(X, -36 + r() * 74, -18 + r() * 16, 1 + r() * 3, 0.6 + r() * 1.2, Wd, null); dirt(X, -42, -8, 86, 8, 0.6); });
    D.line(X, [[-36, -12.6], [-20, -19.4], [20, -20], [36, -13.4]], '#4a2a1e', 1.4); HD.hi(X, [[-30, -15], [-14, -19], [14, -19.4]], 0.7, 0.35);
    holes(X, r, -10, -16, 22, 8, 2); D.ell(X, 6, -10, 4, 2.4, '#1c1410', null); // rotted hole
    weeds(X, r, -44, 44, 0, 20, 6);
  });
  // ---------- train: derailed diesel loco, boxcar, open wagon, rails ----------
  function bogie(X, x, y) { HD.rbox(X, x - 13, y - 8, 26, 6, 1.2, '#2a2826', { lw: 0.9, li: 0.2 }); for (const dx of [-7, 7]) { HD.oval(X, x + dx, y - 3, 4.6, 4.4, '#3a3836', { lw: 0.8, li: 0.3 }); HD.oval(X, x + dx, y - 3, 1.6, 1.5, '#8a8680', { lw: 0.5 }); } D.line(X, [[x - 12, y - 6], [x + 12, y - 6]], '#55524c', 0.7); }
  ENVX.loco = HD.lazy(160, 100, 80, 84, (X) => {
    const r = R.make(1822), C0 = '#4a7a4a', CD = '#2e5232', CL = '#78a868', Y = '#e0b040';
    HD.ao(X, 0, -2, 70, 0.4);
    X.save(); X.rotate(-0.05);
    const top = [[-62, -50], [-56, -58], [58, -58], [64, -50]]; HD.poly(X, top, shade(C0, -0.08), { lw: 1, li: 0.3, dk: 0.2 });
    clipP(X, top, () => { rust(X, r, -62, -58, 126, 8, 16, 0.35); for (let i = 0; i < 5; i++) HD.rbox(X, -40 + i * 14, -57, 9, 5, 1, '#3a3e3a', { lw: 0.5 }); });
    HD.rbox(X, -60, -66, 26, 9, 1.6, CD, { lw: 0.9, li: 0.3 }); for (let i = 0; i < 2; i++) HD.oval(X, -54 + i * 12, -66, 3, 1.4, '#222', { lw: 0.5 }); // horns + exhaust stack
    const body = [[-66, -16], [-66, -50], [66, -50], [70, -42], [70, -16]];
    HD.poly(X, body, C0, { lw: 1.2, li: 0.3, dk: 0.4 });
    clipP(X, body, () => { X.fillStyle = Y; X.fillRect(-70, -24, 146, 3.4); X.fillStyle = shade(Y, -0.35); X.fillRect(-70, -20.6, 146, 1);
      rust(X, r, -66, -50, 136, 34, 54, 0.42); dirt(X, -70, -30, 146, 14, 0.5); for (let i = 0; i < 8; i++) HD.rbox(X, -46 + i * 12, -44, 8, 12, 0.6, CD, { lw: 0.5, li: 0.1 }); holes(X, r, -50, -44, 90, 18, 6); });
    // cab with windows (one smashed), red star
    HD.rbox(X, 40, -48, 22, 30, 1.2, shade(C0, 0.05), { lw: 1, li: 0.32 }); HD.rbox(X, 44, -45, 14, 10, 1, '#2e4048', { lw: 0.8, li: 0.1 }); D.line(X, [[45, -44], [50, -36]], 'rgba(255,255,255,0.35)', 0.7);
    HD.rbox(X, -62, -45, 12, 10, 1, '#1a2226', { lw: 0.8, li: 0.1 }); D.line(X, [[-61, -44], [-56, -38], [-52, -43]], 'rgba(220,230,240,0.5)', 0.5);
    D.ell(X, 66, -36, 2.6, 2.6, '#fff0b0', OUT, 0.6); D.ell(X, 66, -27, 2, 2, '#c83a2a', OUT, 0.5);
    X.fillStyle = 'rgba(240,230,190,0.85)'; X.font = 'bold 7px sans-serif'; X.fillText('ТЭМ2-0816', -30, -27);
    // frame + bogies, front bogie off the rails and dug in
    HD.rbox(X, -68, -18, 140, 5, 1, '#2a2826', { lw: 1, li: 0.15 });
    bogie(X, -40, -6); bogie(X, 42, -3);
    X.restore();
    for (let i = 0; i < 10; i++) D.ell(X, 20 + r() * 50, -1 - r() * 4, 1 + r() * 2.4, 0.8 + r() * 1.2, r() < 0.5 ? '#5a4630' : '#7a7468', OUT, 0.35);
    weeds(X, r, -74, 74, 0, 34, 8); moss(X, r, -66, -19, 130, 18);
  });
  ENVX.boxcar = HD.lazy(150, 90, 75, 78, (X) => {
    const r = R.make(1823), C0 = '#8a3a28', CD = '#5e2618';
    HD.ao(X, 0, -2, 64, 0.38);
    const roof = [[-60, -52], [-54, -60], [56, -60], [62, -52]]; HD.poly(X, roof, '#6a6460', { lw: 1, li: 0.3, dk: 0.2 }); clipP(X, roof, () => rust(X, r, -60, -60, 122, 8, 18, 0.45));
    const body = [[-62, -16], [-62, -52], [62, -52], [62, -16]]; HD.poly(X, body, C0, { lw: 1.2, li: 0.26, dk: 0.42 });
    clipP(X, body, () => { for (let i = 0; i < 16; i++) D.line(X, [[-58 + i * 7.8, -51], [-58 + i * 7.8, -17]], 'rgba(40,14,8,0.45)', 0.7); rust(X, r, -62, -52, 124, 36, 40, 0.4); dirt(X, -62, -30, 124, 14, 0.5);
      X.fillStyle = 'rgba(230,220,200,0.7)'; X.font = 'bold 6px sans-serif'; X.fillText('24519873', -48, -24); });
    // sliding door half open, dark inside
    HD.rbox(X, -10, -48, 26, 31, 0.8, '#1a120e', { lw: 0.9, li: 0.05 }); HD.rbox(X, 8, -49, 24, 33, 0.8, CD, { lw: 0.9, li: 0.25 }); D.line(X, [[-12, -50], [36, -50]], '#3a3632', 1.2);
    for (let i = 0; i < 3; i++) HD.rbox(X, -6 + i * 6, -26 + (i % 2) * 2, 5, 6, 0.4, '#8a6a42', { lw: 0.5, li: 0.3 }); // crates inside
    HD.rbox(X, -64, -18, 128, 5, 1, '#2a2826', { lw: 1, li: 0.15 });
    bogie(X, -38, -6); bogie(X, 38, -6);
    weeds(X, r, -66, 66, 0, 30, 8); moss(X, r, -60, -18, 120, 14);
  });
  ENVX.hopper = HD.lazy(150, 80, 75, 70, (X) => { // open wagon with scrap, tipped
    const r = R.make(1824), C0 = '#5a5e64', CD = '#3a3e44';
    HD.ao(X, 0, -2, 64, 0.38);
    X.save(); X.rotate(0.06);
    // scrap heap inside
    HD.blob(X, [[-54, -40], [-40, -50], [-10, -46], [10, -52], [40, -46], [56, -40]], '#6a5040', { lw: 0.9, li: 0.3 });
    for (let i = 0; i < 22; i++) { X.save(); X.translate(-50 + r() * 100, -44 + r() * 6); X.rotate(r() * 3); HD.rbox(X, -3, -1, 4 + r() * 5, 2 + r() * 2, 0.4, r() < 0.5 ? '#7a7068' : '#8a5a38', { lw: 0.5, li: 0.35 }); X.restore(); }
    const body = [[-60, -16], [-62, -42], [62, -42], [60, -16]]; HD.poly(X, body, C0, { lw: 1.2, li: 0.3, dk: 0.42 });
    clipP(X, body, () => { for (let i = 0; i < 8; i++) D.line(X, [[-52 + i * 15, -41], [-52 + i * 15, -17]], CD, 1.1); rust(X, r, -62, -42, 124, 26, 46, 0.5); dirt(X, -62, -28, 124, 12, 0.5); });
    HD.rbox(X, -64, -18, 128, 5, 1, '#2a2826', { lw: 1, li: 0.15 });
    bogie(X, -38, -6); bogie(X, 38, -6);
    X.restore();
    weeds(X, r, -66, 66, 0, 30, 8);
  });
  ENVX.rails = HD.lazy(620, 34, 310, 20, (X) => {
    const r = R.make(1825);
    // ballast bed
    X.fillStyle = D.lgrad(X, 0, -14, 0, 10, [[0, 'rgba(110,100,86,0)'], [0.25, 'rgba(110,100,86,0.85)'], [0.75, 'rgba(96,88,76,0.9)'], [1, 'rgba(96,88,76,0)']]); X.fillRect(-306, -14, 612, 24);
    for (let i = 0; i < 700; i++) D.ell(X, -304 + r() * 608, -10 + r() * 17, 0.5 + r() * 1.1, 0.4 + r() * 0.7, r() < 0.5 ? '#8a8274' : '#5e584e', null);
    X.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { X.fillStyle = D.lgrad(X, s * 300, 0, s * 250, 0, [[0, 'rgba(0,0,0,1)'], [1, 'rgba(0,0,0,0)']]); X.fillRect(s > 0 ? 250 : -310, -16, 60, 30); } X.globalCompositeOperation = 'source-over';
    // sleepers, some missing / rotten
    for (let i = 0; i < 46; i++) { const x = -290 + i * 12.8 + (r() - 0.5) * 1.4; if (r() < 0.06) continue; HD.rbox(X, x - 2.6, -9, 5.2, 15, 0.6, r() < 0.2 ? '#4a3a2a' : '#5e4a34', { lw: 0.6, li: 0.25, dk: 0.3 }); }
    // two rails with rust and a broken, bent end
    for (const y of [-5.4, 2.6]) { D.line(X, [[-292, y], [292, y]], OUT, 2.4); D.line(X, [[-292, y], [292, y]], '#7a5a44', 1.5); D.line(X, [[-292, y - 0.5], [292, y - 0.5]], 'rgba(220,210,200,0.55)', 0.45); }
    weeds(X, r, -300, 300, 9, 70, 5); weeds(X, r, -300, 300, -9, 40, 4);
  });
  Object.assign(ENV, { wk1816: ENVX });
})();

// ================= metal cage, grenade, launcher =================
(() => {
  const BAR = '#8a9096', BARD = '#4e5458', BARL = '#c8ced2', RUSTC = 'rgba(132,70,30,0.55)';
  const bar = (X, a, b, w = 1.3) => { D.line(X, [a, b], OUT, w + 0.6); D.line(X, [a, b], BAR, w); D.line(X, [[a[0] - 0.3, a[1]], [b[0] - 0.3, b[1]]], 'rgba(235,240,245,0.45)', w * 0.35); };
  // footprint 30 x 14 (3/4 view), 24 tall. back = floor + rear wall + far side bars, front = near bars, top frame, door, padlock
  const CW = 15, CD = 7, CH = 24;
  ENV.cage1816Back = HD.lazy(44, 46, 22, 38, (X) => {
    HD.ao(X, 0, -1, 19, 0.3);
    const fl = [[-CW, 0], [-CW + 3, -CD * 2], [CW + 3, -CD * 2], [CW, 0]];
    HD.poly(X, fl, '#5a5e60', { lw: 0.9, li: 0.25, dk: 0.3 }); X.save(); HD.pfill(X, fl, 'rgba(0,0,0,0)'); X.clip(); for (let i = 0; i < 8; i++) D.line(X, [[-CW + i * 4.2, 0], [-CW + 3 + i * 4.2, -CD * 2]], BARD, 0.7); for (let j = 1; j < 3; j++) D.line(X, [[-CW + j, -j * 4.6], [CW + j, -j * 4.6]], BARD, 0.6); X.restore();
    // straw on the floor
    for (let i = 0; i < 16; i++) { const x = -CW + 3 + (i * 7.3) % 26, y = -2 - (i * 3.7) % 10; D.line(X, [[x, y], [x + 3 - (i % 3), y - 0.8]], i % 2 ? '#c8b048' : '#a89038', 0.6); }
    // rear wall bars + far side
    for (let i = 0; i <= 5; i++) bar(X, [-CW + 3 + i * 6, -CD * 2], [-CW + 3 + i * 6, -CD * 2 - CH], 0.8);
    bar(X, [-CW + 3, -CD * 2 - CH], [CW + 3, -CD * 2 - CH], 1.3); bar(X, [-CW + 3, -CD * 2 - CH * 0.5], [CW + 3, -CD * 2 - CH * 0.5], 0.9);
    for (const sx of [-CW, CW]) for (let k = 0; k <= 3; k++) { const t = k / 3; bar(X, [sx + 3 * t, -CD * 2 * t], [sx + 3 * t, -CD * 2 * t - CH], 0.9); }
  });
  ENV.cage1816Front = HD.lazy(44, 46, 22, 38, (X) => {
    // near face bars, door with hinges and padlock, top frame and diagonal bracing
    for (let i = 0; i <= 5; i++) { const x = -CW + i * 6; if (i === 2 || i === 3) continue; bar(X, [x, 0], [x, -CH], 1.1); }
    // door frame (middle)
    HD.rbox(X, -4.4, -CH + 1, 10.2, CH - 1.4, 0.6, 'rgba(0,0,0,0)', { lw: 0.2 });
    for (const x of [-1.6, 3.4]) bar(X, [x, -0.8], [x, -CH + 1.6], 1.0);
    bar(X, [-4.4, -1], [6, -1], 1.2); bar(X, [-4.4, -CH + 1.4], [6, -CH + 1.4], 1.2); bar(X, [-4.4, -CH * 0.5], [6, -CH * 0.5], 1.0);
    for (const y of [-5, -CH + 5]) HD.rbox(X, -5.6, y - 1.2, 2.4, 2.4, 0.5, BARD, { lw: 0.5, li: 0.4 }); // hinges
    HD.rbox(X, 5.2, -CH * 0.5 - 0.6, 3.4, 3.8, 0.8, '#b8902a', { lw: 0.6, li: 0.5 }); D.line(X, [[5.8, -CH * 0.5 - 0.4], [6.8, -CH * 0.5 - 2.6], [8, -CH * 0.5 - 0.4]], '#7a7a78', 0.7); // padlock
    // top frame (receding)
    const top = [[-CW, -CH], [-CW + 3, -CD * 2 - CH], [CW + 3, -CD * 2 - CH], [CW, -CH]];
    D.line(X, [...top, top[0]], OUT, 2.4); D.line(X, [...top, top[0]], BAR, 1.4); D.line(X, [[-CW + 0.4, -CH - 0.5], [CW - 0.4, -CH - 0.5]], BARL, 0.5);
    for (let i = 1; i < 4; i++) bar(X, [-CW + i * 7.5, -CH], [-CW + 3 + i * 7.5, -CD * 2 - CH], 0.7);
    bar(X, [-CW, 0], [CW, 0], 1.6); bar(X, [-CW, 0], [-CW, -CH], 1.6); bar(X, [CW, 0], [CW, -CH], 1.6);
    // handle on top, rust streaks
    D.line(X, [[-4, -CH - 7.2], [-3, -CH - 11], [5, -CH - 11], [6, -CH - 7.2]], OUT, 2); D.line(X, [[-4, -CH - 7.2], [-3, -CH - 11], [5, -CH - 11], [6, -CH - 7.2]], BAR, 1.1);
    for (const [x, y] of [[-12, -6], [10, -15], [-8, -19], [13, -4]]) D.line(X, [[x, y], [x + 0.3, y + 4]], RUSTC, 0.7);
  });
  // broken cage (after a boss smashed out): bent bars on the ground
  ENV.cage1816Broken = HD.lazy(48, 30, 24, 22, (X) => {
    HD.ao(X, 0, -1, 20, 0.3);
    for (let i = 0; i < 7; i++) { const a = -0.6 + i * 0.22; X.save(); X.translate(-12 + i * 4, -2 - (i % 3)); X.rotate(a); bar(X, [0, 0], [14 - (i % 2) * 5, 0], 1.1); X.restore(); }
    bar(X, [-16, -1], [14, -6], 1.4); bar(X, [-10, -9], [16, -2], 1.2);
  });
  // ---------- grenade (in flight / on the ground) ----------
  ENV.gren1816 = HD.lazy(12, 14, 6, 11, (X) => {
    HD.oval(X, 0, -4.6, 3.6, 4.2, '#4a5a30', { lw: 0.8, li: 0.45, dk: 0.45 });
    for (let i = -1; i <= 1; i++) D.line(X, [[-3.4, -4.6 + i * 2.2], [3.4, -4.6 + i * 2.2]], 'rgba(20,26,10,0.55)', 0.4); D.line(X, [[0, -8.4], [0, -1]], 'rgba(20,26,10,0.5)', 0.4);
    HD.rbox(X, -1.6, -10.4, 3.2, 2.4, 0.5, '#8a8e90', { lw: 0.5, li: 0.5 }); D.line(X, [[1.4, -9.6], [3.4, -7.2], [3.6, -4.4]], '#a8acae', 0.7); D.ell(X, -2.2, -10.4, 1.2, 1.2, null, '#c8ccce', 0.5);
  });
  // ---------- launcher shell in flight: brass case, olive ogive nose, pointing +x ----------
  ENV.shell1816 = HD.lazy(16, 8, 8, 4, (X) => {
    HD.rbox(X, -6.6, -2.2, 6.4, 4.4, 0.8, '#b08a3a', { lw: 0.7, li: 0.5 }); D.line(X, [[-5.4, -1.4], [-1, -1.4]], 'rgba(255,240,200,0.45)', 0.5); D.line(X, [[-4.6, -2], [-4.6, 2]], 'rgba(90,60,20,0.6)', 0.5);
    D.blob(X, [[-0.6, -2.4], [3.4, -2.2], [6.2, -0.8], [6.8, 0], [6.2, 0.8], [3.4, 2.2], [-0.6, 2.4]], '#5a6a3a', OUT, 0.8); D.line(X, [[0.4, -1.5], [4, -1.2]], 'rgba(255,255,230,0.35)', 0.5); D.line(X, [[1.6, -2.3], [1.6, 2.3]], '#c8a030', 0.6);
  });
  // ---------- icons ----------
  Object.assign(ICON_DRAW, {
    cage(ctx) { const b = (a, c, w = 1.2) => { D.line(ctx, [a, c], OUT, w + 0.9); D.line(ctx, [a, c], '#9aa0a6', w); };
      D.rr(ctx, 6, 23, 20, 4, 1, '#5a5e60', OUT, 0.9); for (let i = 0; i <= 5; i++) b([7 + i * 3.6, 24], [7 + i * 3.6, 9]); b([6.4, 9], [25.6, 9], 1.6); b([6.4, 24], [25.6, 24], 1.6); b([6.4, 16.5], [25.6, 16.5], 1);
      D.line(ctx, [[12, 9], [13, 5], [19, 5], [20, 9]], OUT, 2.2); D.line(ctx, [[12, 9], [13, 5], [19, 5], [20, 9]], '#9aa0a6', 1.2); D.rr(ctx, 21.4, 15, 3.4, 3.8, 0.8, '#c8a030', OUT, 0.6); },
    grenade(ctx) { D.ell(ctx, 16, 18.5, 7.4, 8.4, '#4e5e32', OUT, 1); ctx.save(); ctx.beginPath(); ctx.ellipse(16, 18.5, 7.4, 8.4, 0, 0, TAU); ctx.clip(); for (let i = -2; i <= 2; i++) D.line(ctx, [[8, 18.5 + i * 3.4], [24, 18.5 + i * 3.4]], 'rgba(18,24,8,0.55)', 0.8); D.line(ctx, [[16, 10], [16, 27]], 'rgba(18,24,8,0.5)', 0.8); D.ell(ctx, 13, 15, 3, 2, 'rgba(255,255,230,0.3)', null); ctx.restore();
      D.rr(ctx, 13, 6.4, 6, 4.4, 1, '#8a8e90', OUT, 0.8); D.line(ctx, [[18.6, 8], [23, 12.6], [23.6, 18]], OUT, 1.6); D.line(ctx, [[18.6, 8], [23, 12.6], [23.6, 18]], '#b8bcbe', 0.9); D.ell(ctx, 11, 7.6, 2.4, 2.4, null, '#c8ccce', 0.9); },
    glauncher(ctx) { ctx.save(); ctx.translate(16, 17); ctx.rotate(-0.32); drawWeapon(ctx, 'glauncher', -10, 0, 0, 1.45); ctx.restore(); },
    ammoG(ctx) { for (let i = 0; i < 3; i++) { const x = 9 + i * 6.4, y = 21 - (i % 2) * 2; D.rr(ctx, x - 2.6, y - 2, 5.2, 8, 1, '#b08a3a', OUT, 0.8); D.ell(ctx, x, y - 2.4, 2.6, 3.6, '#5a6a3a', OUT, 0.8); D.line(ctx, [[x - 2.2, y + 2], [x + 2.2, y + 2]], '#7a5a20', 0.6); } },
  });
  // ---------- launcher in hand: short break-action tube with a big bore, wooden stock, leaf sight ----------
  const _dw = drawWeapon;
  drawWeapon = function (ctx, kind, x, y, ang, sc = 1) {
    if (kind !== 'glauncher') return _dw.apply(this, arguments);
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
    D.blob(ctx, [[-6, -1], [-1.4, -1.6], [-1.4, 1.2], [-6, 2.6]], '#6a4426', OUT, 0.8); // stock
    D.rr(ctx, -1.6, -2.4, 15.4, 3.6, 1.2, '#3a4030', OUT, 1); D.line(ctx, [[-0.6, -1.7], [13, -1.7]], 'rgba(255,255,230,0.35)', 0.5); // fat barrel
    D.rr(ctx, 12.6, -2.8, 2.2, 4.4, 0.6, '#2a2c2c', OUT, 0.7); D.ell(ctx, 14.6, -0.6, 0.7, 1.5, '#0e0e0e', null); // muzzle ring
    D.blob(ctx, [[1.6, 1.2], [3.6, 1.2], [3, 4.2], [1.4, 4.2]], '#2a2c30', OUT, 0.7); // grip
    D.blob(ctx, [[6, 1.2], [8.4, 1.2], [8, 3.2], [6, 3.2]], '#6a4426', OUT, 0.6); // fore-grip
    D.line(ctx, [[4.6, -2.4], [5.4, -4.4]], '#5a5e60', 0.6); D.rr(ctx, 4.8, -5, 1.8, 1, 0.3, '#8a8e90', null); // leaf sight
    ctx.restore();
  };
  if (typeof HUM !== 'undefined') { if (!HUM.ITEMS.includes('glauncher')) HUM.ITEMS.push('glauncher'); if (HUM.T && HUM.T.ATK && HUM.T.HOLD) { HUM.T.ATK.glauncher = HUM.T.ATK.rifle; HUM.T.HOLD.glauncher = HUM.T.HOLD.rifle; } }
})();
