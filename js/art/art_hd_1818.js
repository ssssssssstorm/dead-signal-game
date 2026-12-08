'use strict';
// ===== v1.18.18 art: the alien base, the robot base with its strike drones =====
// alien base: crystal pylons with an energy curtain between them, a gate arch, a landed mothership with an open ramp, two hive domes,
// glowing crystal clusters, a beacon spire, bio-tanks and an alien pod chest;
// robot base: steel panel walls with hazard stripes, a sliding gate with warning lamps, a hangar with a half-open roll-up door,
// two drone launch pads, a radar mast, charging pylons, a scrap heap of robot parts, a server rack and a tech chest;
// the strike drone: a quadcopter with an underslung charge, a red sensor and spinning rotors (4 frames).
// Same HD kit and 3/4 view as the 1.18.17 bases: dark outline, light from the top-left, shade to the bottom-right. Anchor = bottom-centre.
(() => {
  const T2 = Math.PI * 2;
  const groundAO = (X, x0, x1, y = 0, a = 0.3) => { const g = X.createLinearGradient(0, y - 2, 0, y + 1.5); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(16,12,8,${a})`); X.fillStyle = g; X.beginPath(); X.ellipse((x0 + x1) / 2, y, (x1 - x0) / 2 + 1.5, 2, 0, 0, T2); X.fill(); };
  const clipP = (X, pts, f) => { X.save(); X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]); X.closePath(); X.clip(); f(); X.restore(); };
  const weeds = (X, r, x0, x1, y, n, tall = 5) => { for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), h = 1.5 + r() * tall, l = (r() - 0.5) * 3; D.line(X, [[x, y + 0.5], [x + l * 0.4, y - h * 0.5], [x + l, y - h]], r() < 0.5 ? '#5a7a34' : '#7a9440', 0.6); } };
  const rivet = (X, x, y) => { D.ell(X, x, y, 0.45, 0.45, '#2a2c30', null); D.ell(X, x - 0.15, y - 0.15, 0.18, 0.18, 'rgba(255,255,255,0.6)', null); };
  const dirt = (X, r, x, y, w, h, n, a = 0.3) => { for (let i = 0; i < n; i++) D.ell(X, x + r() * w, y + r() * h, 0.5 + r() * 2.2, 0.4 + r() * 1.3, `rgba(${r() < 0.5 ? '70,58,40' : '40,34,28'},${a * (0.4 + r() * 0.8)})`, null); };
  const hazard = (X, x, y, w, h, k = 3) => { X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); X.fillStyle = '#e8b820'; X.fillRect(x, y, w, h); X.fillStyle = '#1c1c1e'; for (let i = -h; i < w + h; i += k * 2) { X.beginPath(); X.moveTo(x + i, y + h); X.lineTo(x + i + k, y + h); X.lineTo(x + i + k + h, y); X.lineTo(x + i + h, y); X.closePath(); X.fill(); } X.fillStyle = 'rgba(0,0,0,0.18)'; X.fillRect(x, y + h * 0.6, w, h * 0.4); X.restore(); D.line(X, [[x, y], [x + w, y]], 'rgba(255,250,220,0.4)', 0.4); };
  const GL = '#5cffc0', GLD = '#20a878', VIO = '#5a4478', VIOD = '#3a2a52', VIOL = '#8a74b0', ALLOY = '#4a4f5e', ALLOYL = '#8890a4';
  const B = {};

  // ======================================================== ALIEN BASE ========================================================
  // obelisk pylon: dark alloy shaft with violet plates and a glowing green core slit, crystal cap
  function pylon(X, x, h, s = 1) {
    groundAO(X, x - 5 * s, x + 5 * s, 0, 0.4);
    HD.poly(X, [[x - 5 * s, 0], [x - 4 * s, -h * 0.7], [x - 2.4 * s, -h], [x + 2.4 * s, -h], [x + 4 * s, -h * 0.7], [x + 5 * s, 0]], ALLOY, { lw: 1, li: 0.35, dk: 0.45 });
    HD.poly(X, [[x - 4.4 * s, -2], [x - 3.6 * s, -h * 0.62], [x - 1.2 * s, -h * 0.66], [x - 1.4 * s, -2]], VIO, { lw: 0.6, li: 0.4, dk: 0.3 });
    HD.poly(X, [[x + 1.4 * s, -2], [x + 1.2 * s, -h * 0.66], [x + 3.6 * s, -h * 0.62], [x + 4.4 * s, -2]], VIOD, { lw: 0.6, li: 0.2, dk: 0.3 });
    HD.glow(X, x, -h * 0.4, 6 * s, GL, 0.35);
    HD.rbox(X, x - 0.9 * s, -h * 0.72, 1.8 * s, h * 0.6, 0.8, GL, { lw: 0.5, li: 0.7, dk: 0.1 }); D.line(X, [[x - 0.2, -h * 0.7], [x - 0.2, -h * 0.16]], '#eafff6', 0.4);
    // crystal cap
    HD.poly(X, [[x - 2.6 * s, -h], [x - 1.2 * s, -h - 7 * s], [x, -h - 10 * s], [x + 1.4 * s, -h - 6 * s], [x + 2.6 * s, -h]], '#7af0d0', { lw: 0.8, li: 0.6, dk: 0.25 });
    D.line(X, [[x, -h - 9 * s], [x - 0.4, -h - 1]], 'rgba(255,255,255,0.55)', 0.4); HD.glow(X, x, -h - 5 * s, 8 * s, GL, 0.4);
    for (const yy of [-h * 0.2, -h * 0.85]) { HD.rbox(X, x - 4.6 * s, yy - 1.2, 9.2 * s, 2.4, 0.6, ALLOYL, { lw: 0.6, li: 0.5 }); rivet(X, x - 3 * s, yy); rivet(X, x + 3 * s, yy); }
  }
  // energy curtain between two emitters (x0..x1), wavy streaks
  function curtain(X, r, x0, x1, yb, yt, a = 1) {
    X.save(); X.beginPath(); X.rect(x0, yt, x1 - x0, yb - yt); X.clip();
    X.fillStyle = D.lgrad(X, 0, yt, 0, yb, [[0, `rgba(120,255,210,${0.42 * a})`], [0.5, `rgba(80,240,190,${0.18 * a})`], [1, `rgba(120,255,210,${0.36 * a})`]]); X.fillRect(x0, yt, x1 - x0, yb - yt);
    for (let x = x0 + 1; x < x1; x += 2.6 + r() * 2) { const w = (r() - 0.5) * 2; X.strokeStyle = `rgba(200,255,236,${(0.18 + r() * 0.3) * a})`; X.lineWidth = 0.4 + r() * 0.4; X.beginPath(); X.moveTo(x, yb); X.bezierCurveTo(x + w, yb - (yb - yt) * 0.33, x - w, yb - (yb - yt) * 0.66, x + w * 0.5, yt); X.stroke(); }
    for (let i = 0; i < 6; i++) D.ell(X, x0 + r() * (x1 - x0), yt + r() * (yb - yt), 0.5, 0.5, `rgba(240,255,250,${0.7 * a})`, null);
    X.restore();
    for (const y of [yt, yb]) { D.line(X, [[x0, y], [x1, y]], OUT, 1.6); D.line(X, [[x0, y], [x1, y]], y === yt ? '#7a6aa0' : '#4a4060', 0.9); }
    D.line(X, [[x0, yt - 0.3], [x1, yt - 0.3]], 'rgba(190,255,230,0.6)', 0.35);
  }
  B.aFenceH = [0, 1].map(v => HD.lazy(46, 50, 3, 44, (X) => {
    const r = R.make(18100 + v * 17); groundAO(X, 0, 40, 0, 0.25);
    HD.rbox(X, -0.4, -3, 40.8, 3, 0.8, '#3c3650', { lw: 0.7, li: 0.25 }); // footing rail
    for (let x = 4; x < 40; x += 8) D.ell(X, x, -1.5, 1, 0.5, rgba(GL, 0.7), null);
    curtain(X, r, 0, 40, -3.5, -24, v ? 0.85 : 1);
    pylon(X, 0, 30, 0.8);
    weeds(X, r, 2, 40, 0, 6, 3);
    if (v) { HD.oval(X, 26, -1, 4, 1.6, 'rgba(90,255,190,0.5)', { lw: 0 }); } // a slime puddle
  }));
  B.aFenceV = HD.lazy(24, 84, 12, 76, (X) => {
    const r = R.make(18110);
    X.fillStyle = 'rgba(110,255,200,0.28)'; X.fillRect(-1.2, -40 - 24, 2.4, 64);
    for (let y = 0; y <= 40; y += 3) D.line(X, [[-1, -y - 3], [1, -y - 24]], 'rgba(200,255,236,0.35)', 0.35);
    for (const y of [40, 20, 0]) { X.save(); X.translate(0, -y); pylon(X, 0, y === 20 ? 24 : 28, 0.72); X.restore(); }
    weeds(X, r, -4, 4, 0, 4, 3);
  });
  B.aPost = HD.lazy(24, 56, 12, 50, (X) => { pylon(X, 0, 36, 1); });
  // gate: two tall pylons and an arch with a glowing glyph ring (opening 64 wide)
  B.aGate = HD.lazy(110, 96, 55, 86, (X) => {
    const r = R.make(18120);
    for (const s of [-1, 1]) pylon(X, s * 40, 52, 1.3);
    // arch
    const arch = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = Math.PI * (1 - t); arch.push([Math.cos(a) * 40, -58 - Math.sin(a) * 16]); }
    const inner = arch.map(([x, y]) => [x * 0.86, y + 6]).reverse();
    HD.poly(X, arch.concat(inner), VIO, { lw: 1.1, li: 0.4, dk: 0.4 });
    for (let i = 1; i < 16; i += 2) { const [x, y] = arch[i]; D.ell(X, x * 0.93, y + 3, 0.9, 0.9, rgba(GL, 0.9), null); }
    // glyph ring
    HD.glow(X, 0, -70, 14, GL, 0.45); D.ell(X, 0, -70, 7, 7, '#2a2040', OUT, 1); D.ell(X, 0, -70, 5, 5, null, GL, 0.9);
    X.save(); X.translate(0, -70); for (let i = 0; i < 3; i++) { X.rotate(T2 / 3); D.line(X, [[0, -1.5], [0, -4.4]], '#d8fff0', 0.7); } X.restore(); D.ell(X, 0, -70, 1.2, 1.2, '#eafff6', null);
    // energy threshold on the ground
    X.save(); X.globalAlpha = 0.5; D.ell(X, 0, -1, 30, 3, rgba(GL, 0.5), null); X.restore();
    weeds(X, r, -50, -30, 0, 5, 4); weeds(X, r, 30, 50, 0, 5, 4);
  });
  // the mothership: a big saucer landed on three legs, tilted a little, ramp down with light pouring out
  B.mship = HD.lazy(220, 130, 110, 104, (X) => {
    const r = R.make(18130);
    HD.ao(X, 0, -2, 96, 0.35);
    // legs
    for (const [x, k] of [[-62, 1], [64, 1], [-6, 0]]) { const lx = x * (k ? 1 : 1), ly = k ? -4 : 0; D.line(X, [[lx * 0.8, -34], [lx, ly - 2]], OUT, 4.2); D.line(X, [[lx * 0.8, -34], [lx, ly - 2]], ALLOYL, 2.6); HD.oval(X, lx, ly - 1, 6, 2, ALLOY, { lw: 0.8, li: 0.3 }); }
    // ramp + light
    HD.glow(X, 22, -10, 34, '#a8ffe0', 0.35);
    HD.poly(X, [[8, -36], [36, -36], [46, 0], [0, 0]], '#c8f8e8', { lw: 1, li: 0.4, dk: 0.25 });
    clipP(X, [[8, -36], [36, -36], [46, 0], [0, 0]], () => { for (let y = -32; y < 0; y += 4) D.line(X, [[0, y], [50, y]], 'rgba(40,90,80,0.35)', 0.6); X.fillStyle = D.lgrad(X, 0, -36, 0, 0, [[0, 'rgba(255,255,255,0.5)'], [1, 'rgba(120,255,210,0.1)']]); X.fillRect(0, -36, 50, 36); });
    // lower hull
    X.save(); X.translate(0, -42); X.rotate(-0.04);
    HD.oval(X, 0, 6, 100, 20, '#6a6f80', { lw: 1.4, li: 0.2, dk: 0.55 });
    HD.clipOval(X, 0, 6, 100, 20, () => { for (let i = -5; i <= 5; i++) D.line(X, [[i * 18, 0], [i * 22, 30]], 'rgba(20,20,30,0.3)', 0.7); X.fillStyle = 'rgba(0,0,0,0.25)'; X.fillRect(-100, 12, 200, 20); });
    // rim band with lights
    HD.oval(X, 0, 0, 106, 16, '#9aa0b4', { lw: 1.4, li: 0.45, dk: 0.4 });
    HD.clipOval(X, 0, 0, 106, 16, () => { X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(-106, -16, 212, 10); for (let i = -9; i <= 9; i++) D.line(X, [[i * 11, -16], [i * 11.6, 16]], 'rgba(30,30,44,0.35)', 0.6); dirt(X, r, -100, -6, 200, 20, 30, 0.25); });
    for (let i = 0; i < 14; i++) { const a = Math.PI * (0.06 + i / 13 * 0.88), x = -Math.cos(a) * 98, y = Math.sin(a) * 12; HD.glow(X, x, y, 5, GL, 0.5); D.ell(X, x, y, 2, 1.3, i % 3 ? '#a8ffe0' : '#ffd070', OUT, 0.5); }
    // upper hull + dome
    HD.oval(X, 0, -8, 70, 14, '#b4bacb', { lw: 1.2, li: 0.5, dk: 0.35 });
    HD.clipOval(X, 0, -8, 70, 14, () => { for (let i = -4; i <= 4; i++) D.line(X, [[i * 14, -22], [i * 16, 6]], 'rgba(40,40,60,0.25)', 0.6); });
    HD.oval(X, 0, -18, 32, 20, '#5adcb8', { lw: 1.1, li: 0.6, dk: 0.35 });
    HD.clipOval(X, 0, -18, 32, 20, () => { X.fillStyle = D.rgrad(X, -10, -28, 2, 30, [[0, 'rgba(255,255,255,0.75)'], [0.4, 'rgba(160,255,220,0.2)'], [1, 'rgba(10,60,50,0.4)']]); X.fillRect(-34, -40, 68, 44);
      // silhouettes of the crew behind the glass
      for (const [x, s] of [[-10, 1], [8, 0.9]]) { D.ell(X, x, -20, 4 * s, 5 * s, 'rgba(30,40,60,0.55)', null); D.ell(X, x, -12, 6 * s, 5 * s, 'rgba(30,40,60,0.5)', null); } });
    HD.curve(X, [[-24, -30], [-12, -36], [2, -37]], 'rgba(255,255,255,0.8)', 1);
    // antenna
    D.line(X, [[30, -18], [40, -40]], OUT, 1.6); D.line(X, [[30, -18], [40, -40]], ALLOYL, 0.9); HD.glow(X, 40, -41, 6, '#ff6a6a', 0.6); D.ell(X, 40, -41, 1.4, 1.4, '#ff9a8a', OUT, 0.5);
    X.restore();
    // scorched ground ring
    weeds(X, r, -90, 90, 0, 20, 4);
  });
  // hive dome: organic violet shell with ribs and glowing oval windows, a door slit, tendrils at the base
  function dome(seed) { return HD.lazy(110, 80, 55, 64, (X) => {
    const r = R.make(18140 + seed * 9), W = 42, H = 44;
    HD.ao(X, 0, -1, 50, 0.3);
    const sh = []; for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; sh.push([-Math.cos(a) * W, -Math.sin(a) * H]); }
    HD.blob(X, sh, seed ? '#7a5aa8' : '#6a4c96', { lw: 1.3, li: 0.4, dk: 0.45 });
    clipP(X, sh, () => {
      for (let k = -3; k <= 3; k++) { const x = k * 12; X.strokeStyle = 'rgba(30,16,50,0.45)'; X.lineWidth = 1.2; X.beginPath(); X.moveTo(x * 1.1, 0); X.quadraticCurveTo(x * 0.9, -H * 0.8, x * 0.2, -H - 2); X.stroke(); X.strokeStyle = 'rgba(210,180,255,0.3)'; X.lineWidth = 0.5; X.beginPath(); X.moveTo(x * 1.1 - 1, 0); X.quadraticCurveTo(x * 0.9 - 1, -H * 0.8, x * 0.2 - 1, -H - 2); X.stroke(); }
      for (let i = 0; i < 28; i++) D.ell(X, -W + r() * W * 2, -r() * H, 0.8 + r() * 2, 0.6 + r() * 1.4, `rgba(${r() < 0.5 ? '180,140,230' : '40,20,70'},${0.15 + r() * 0.2})`, null);
      X.fillStyle = D.rgrad(X, -14, -34, 2, 40, [[0, 'rgba(255,240,255,0.35)'], [1, 'rgba(255,240,255,0)']]); X.fillRect(-W, -H, W * 2, H);
      X.fillStyle = 'rgba(10,0,20,0.3)'; X.fillRect(-W, -8, W * 2, 8);
    });
    // windows
    for (const [x, y] of seed ? [[-22, -22], [20, -26], [0, -36]] : [[-24, -18], [22, -20], [-4, -34], [12, -34]]) { HD.glow(X, x, y, 7, GL, 0.4); D.ell(X, x, y, 3.4, 2.4, '#1a1030', OUT, 0.7); D.ell(X, x, y + 0.3, 2.6, 1.7, '#7affd8', null); D.ell(X, x - 0.8, y - 0.5, 0.9, 0.5, '#ffffff', null); }
    // door slit
    HD.poly(X, [[-7, 0], [-5, -18], [0, -22], [5, -18], [7, 0]], '#1a0e2a', { lw: 1, li: 0 }); HD.glow(X, 0, -6, 9, GL, 0.35); D.line(X, [[0, -20], [0, -1]], rgba(GL, 0.8), 0.8);
    // tendrils
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x0 = s * (W - 6 - i * 10); HD.curve(X, [[x0, -1], [x0 + s * (6 + i * 3), 1.5], [x0 + s * (12 + i * 4), 0.6]], OUT, 2.2); HD.curve(X, [[x0, -1], [x0 + s * (6 + i * 3), 1.5], [x0 + s * (12 + i * 4), 0.6]], '#5a3c80', 1.2); }
  }); }
  B.domeA = dome(0); B.domeB = dome(1);
  // glowing crystal cluster
  function crystals(seed) { return HD.lazy(46, 50, 23, 42, (X) => {
    const r = R.make(18150 + seed * 5); HD.ao(X, 0, -1, 16, 0.3);
    HD.glow(X, 0, -12, 18, seed ? '#8cf0ff' : GL, 0.35);
    const cs = seed ? [[-8, 16, -0.35, 4], [6, 22, 0.25, 5], [-1, 30, 0.02, 5.5], [11, 12, 0.6, 3.4], [-13, 10, -0.7, 3]] : [[-6, 24, -0.3, 5], [5, 18, 0.35, 4.2], [0, 32, 0.05, 6], [-12, 12, -0.6, 3.6], [12, 14, 0.55, 3.4]];
    for (const [x, h, a, w] of cs.sort((p, q) => q[1] - p[1])) {
      X.save(); X.translate(x, 0); X.rotate(a);
      const pts = [[-w, 0], [-w * 0.9, -h * 0.75], [0, -h], [w * 0.9, -h * 0.75], [w, 0]];
      HD.poly(X, pts, seed ? '#6ad8f0' : '#52e0b0', { lw: 0.9, li: 0.65, dk: 0.35 });
      HD.poly(X, [[0, 0], [0, -h], [w * 0.9, -h * 0.75], [w, 0]], seed ? '#3a9ac0' : '#2ea47a', { lw: 0.5, li: 0.3, dk: 0.3 });
      D.line(X, [[-w * 0.5, -h * 0.1], [-w * 0.3, -h * 0.8]], 'rgba(255,255,255,0.6)', 0.5);
      X.restore();
    }
    for (let i = 0; i < 4; i++) D.ell(X, -10 + r() * 20, -4 - r() * 24, 0.6, 0.6, '#ffffff', null);
    weeds(X, r, -14, 14, 0, 4, 3);
  }); }
  B.crysA = crystals(0); B.crysB = crystals(1);
  // beacon spire: tall lattice of alloy ribs with floating rings and a bright orb
  B.spire = HD.lazy(56, 150, 28, 140, (X) => {
    const r = R.make(18160); HD.ao(X, 0, -1, 22, 0.35);
    HD.poly(X, [[-14, 0], [-10, -6], [10, -6], [14, 0]], VIOD, { lw: 1, li: 0.3 });
    for (const s of [-1, 1]) { D.line(X, [[s * 9, -5], [s * 3, -100]], OUT, 3.4); D.line(X, [[s * 9, -5], [s * 3, -100]], s < 0 ? ALLOYL : ALLOY, 2); }
    for (let y = -14; y > -96; y -= 12) { const w = 9 - (-y) / 100 * 6; D.line(X, [[-w, y], [w, y - 6]], 'rgba(30,26,40,0.9)', 1.1); D.line(X, [[w, y], [-w, y - 6]], 'rgba(30,26,40,0.9)', 1.1); }
    HD.rbox(X, -1.2, -98, 2.4, 92, 1, GL, { lw: 0.5, li: 0.7, dk: 0.1 }); HD.glow(X, 0, -50, 10, GL, 0.3);
    for (const [y, rr] of [[-62, 12], [-84, 9]]) { D.ell(X, 0, y, rr, rr * 0.3, null, OUT, 2.2); D.ell(X, 0, y, rr, rr * 0.3, null, '#a8ffe0', 1.1); D.ell(X, -rr * 0.6, y - rr * 0.15, 1, 0.5, '#ffffff', null); }
    HD.glow(X, 0, -108, 18, GL, 0.6); D.ell(X, 0, -108, 6, 6, '#b8fff0', OUT, 1); D.ell(X, -1.6, -110, 2, 1.6, '#ffffff', null);
    void r;
  });
  // bio-tank: a glass cylinder with green fluid and a floating specimen
  B.tank = HD.lazy(36, 54, 18, 48, (X) => {
    HD.ao(X, 0, -1, 14, 0.35);
    HD.rbox(X, -10, -6, 20, 6, 1.5, ALLOY, { lw: 1, li: 0.35 }); HD.rbox(X, -9, -40, 18, 4, 1.5, ALLOY, { lw: 1, li: 0.4 });
    HD.rbox(X, -8, -36, 16, 30, 2, '#3ac898', { lw: 1, li: 0.2, dk: 0.3 });
    clipP(X, [[-8, -36], [8, -36], [8, -6], [-8, -6]], () => {
      X.fillStyle = D.lgrad(X, -8, 0, 8, 0, [[0, 'rgba(255,255,255,0.35)'], [0.3, 'rgba(255,255,255,0.05)'], [1, 'rgba(0,40,30,0.3)']]); X.fillRect(-8, -36, 16, 30);
      D.ell(X, 0, -22, 3.4, 5, 'rgba(60,40,90,0.6)', null); D.ell(X, 0, -28, 2.6, 2.4, 'rgba(60,40,90,0.6)', null); D.ell(X, -1, -28.4, 0.8, 0.6, 'rgba(200,255,230,0.8)', null);
      for (let i = 0; i < 6; i++) D.ell(X, -5 + i * 2, -10 - i * 4, 0.6, 0.6, 'rgba(230,255,245,0.8)', null);
    });
    D.line(X, [[-6, -34], [-6, -8]], 'rgba(255,255,255,0.6)', 0.6); HD.glow(X, 0, -20, 12, GL, 0.25);
    rivet(X, -7, -3); rivet(X, 7, -3);
  });
  // alien pod chest (closed: glowing seam; open: petals apart, light and loot)
  function pod(open) { return HD.lazy(34, 34, 17, 26, (X) => { groundAO(X, -13, 13, 0, 0.4);
    HD.oval(X, 0, -6, 12, 6, VIOD, { lw: 1, li: 0.3, dk: 0.4 });
    if (open) {
      for (const s of [-1, 1]) HD.poly(X, [[s * 2, -8], [s * 13, -12], [s * 15, -20], [s * 6, -14]], VIO, { lw: 0.9, li: 0.45, dk: 0.35 });
      HD.glow(X, 0, -10, 12, GL, 0.55); D.ell(X, 0, -9, 8, 3, '#1a0e2a', OUT, 0.7); D.ell(X, -2, -10, 2.4, 1.2, '#ffd060', null); D.ell(X, 3, -9.6, 1.8, 1.4, '#9af6ff', null);
    } else {
      HD.oval(X, 0, -12, 11, 9, VIO, { lw: 1, li: 0.45, dk: 0.4 }); HD.clipOval(X, 0, -12, 11, 9, () => { for (let k = -2; k <= 2; k++) D.line(X, [[k * 4, -2], [k * 2, -22]], 'rgba(30,16,50,0.4)', 0.8); });
      D.line(X, [[-10, -11], [10, -11]], rgba(GL, 0.95), 0.9); HD.glow(X, 0, -11, 9, GL, 0.35); D.ell(X, 0, -16, 2, 1.4, '#7affd8', OUT, 0.5);
    }
  }); }
  B.podC = pod(false); B.podO = pod(true);
  // decal: glowing slime / scorched ground
  B.slime = [0, 1, 2].map(v => HD.lazy(40, 20, 20, 10, (X) => { const r = R.make(18170 + v);
    for (let i = 0; i < 5; i++) D.ell(X, (r() - 0.5) * 22, (r() - 0.5) * 6, 3 + r() * 6, 1.4 + r() * 2.4, `rgba(60,220,150,${0.18 + r() * 0.15})`, null);
    for (let i = 0; i < 4; i++) D.ell(X, (r() - 0.5) * 16, (r() - 0.5) * 4, 1 + r() * 2, 0.6 + r(), 'rgba(190,255,225,0.35)', null); }));

  // ======================================================== ROBOT BASE ========================================================
  const STEEL = '#7a828a', STEELD = '#4e555c', STEELL = '#a8b0b8';
  B.rFenceH = [0, 1].map(v => HD.lazy(46, 46, 3, 38, (X) => {
    const r = R.make(18200 + v * 13); groundAO(X, 0, 40, 0, 0.3);
    // two steel panels
    for (const x of [0, 20]) {
      HD.rbox(X, x + 0.3, -26, 19.4, 26, 0.6, x ? STEEL : shade(STEEL, -0.06), { lw: 0.9, li: 0.3, dk: 0.4 });
      D.line(X, [[x + 1.5, -24], [x + 18, -24]], 'rgba(255,255,255,0.35)', 0.5);
      for (let k = 0; k < 3; k++) D.line(X, [[x + 3 + k * 6, -21], [x + 3 + k * 6, -9]], 'rgba(30,34,40,0.35)', 0.8);
      rivet(X, x + 2, -24); rivet(X, x + 18, -24); rivet(X, x + 2, -8); rivet(X, x + 18, -8);
      dirt(X, r, x, -26, 20, 26, 8, 0.25);
    }
    hazard(X, 0.3, -6, 39.4, 5);
    // top rail with a red lamp every run
    HD.rbox(X, -0.6, -29, 41.2, 3.4, 0.6, STEELD, { lw: 0.9, li: 0.35 });
    HD.rbox(X, -2.2, -32, 4.4, 32, 0.8, '#5a6068', { lw: 0.9, li: 0.35, dk: 0.4 });
    if (v) { HD.glow(X, 0, -34, 5, '#ff4a3a', 0.5); D.ell(X, 0, -33.6, 1.4, 1.2, '#ff6a50', OUT, 0.5); }
    else { HD.rbox(X, 24, -20, 12, 8, 0.6, '#d8c820', { lw: 0.6 }); X.fillStyle = '#1c1c1e'; X.font = 'bold 5px sans-serif'; X.fillText('⚡', 27.4, -14); }
    weeds(X, r, 0, 40, 0, 7, 3);
  }));
  B.rFenceV = HD.lazy(24, 80, 12, 72, (X) => {
    const r = R.make(18210);
    HD.rbox(X, -2.6, -40 - 28, 5.2, 68, 0.6, STEELD, { lw: 0.9, li: 0.3, dk: 0.4 });
    for (let y = 2; y < 66; y += 5) D.line(X, [[-2.4, -y], [2.4, -y]], 'rgba(20,24,28,0.35)', 0.5);
    for (const y of [40, 20, 0]) { HD.rbox(X, -3, -y - 32, 6, 32, 0.8, '#5a6068', { lw: 0.9, li: 0.35, dk: 0.4 }); hazard(X, -2.6, -y - 5, 5.2, 4, 1.6); }
    HD.glow(X, 0, -76, 5, '#ff4a3a', 0.5); D.ell(X, 0, -75, 1.4, 1.2, '#ff6a50', OUT, 0.5);
    weeds(X, r, -4, 4, 0, 3, 3);
  });
  B.rPost = HD.lazy(20, 46, 10, 40, (X) => { groundAO(X, -4, 4, 0, 0.4); HD.rbox(X, -3.4, -34, 6.8, 34, 0.8, '#5a6068', { lw: 1, li: 0.35, dk: 0.45 }); hazard(X, -3, -6, 6, 5, 1.6); HD.glow(X, 0, -37, 5, '#ff4a3a', 0.5); D.ell(X, 0, -36.4, 1.6, 1.3, '#ff6a50', OUT, 0.5); });
  // gate: steel portal with sliding doors pulled aside, warning beacons, a camera
  B.rGate = HD.lazy(112, 80, 56, 70, (X) => {
    const r = R.make(18220);
    for (const s of [-1, 1]) {
      groundAO(X, s * 40 - 8, s * 40 + 8, 0, 0.4);
      HD.rbox(X, s * 40 - 6, -48, 12, 48, 1, STEELD, { lw: 1.1, li: 0.35, dk: 0.45 }); hazard(X, s * 40 - 5.6, -8, 11.2, 6, 2);
      // the slid-open door leaf behind the post
      HD.rbox(X, s * 40 + (s < 0 ? -16 : 4), -40, 12, 38, 0.6, STEEL, { lw: 0.9, li: 0.3, dk: 0.4 }); for (let k = 0; k < 4; k++) D.line(X, [[s * 40 + (s < 0 ? -14 : 6), -36 + k * 9], [s * 40 + (s < 0 ? -6 : 14), -36 + k * 9]], 'rgba(30,34,40,0.4)', 0.6);
      HD.glow(X, s * 40, -54, 8, '#ffae3a', 0.55); HD.oval(X, s * 40, -52, 3, 3.4, '#ffb040', { lw: 0.8, li: 0.6 }); HD.rbox(X, s * 40 - 3.4, -50, 6.8, 2, 0.4, '#3a3e44', { lw: 0.6 });
    }
    HD.rbox(X, -48, -50, 96, 6, 1, STEEL, { lw: 1.1, li: 0.4, dk: 0.4 }); hazard(X, -30, -49.2, 60, 4, 2.4);
    // camera on the beam
    HD.rbox(X, 20, -58, 10, 5, 1, '#d8dce0', { lw: 0.8, li: 0.5 }); D.ell(X, 21, -55.6, 1.6, 1.6, '#1a1c20', OUT, 0.5); D.ell(X, 21, -55.6, 0.6, 0.6, '#ff3a2a', null); D.line(X, [[26, -53], [26, -50]], '#3a3e44', 1);
    // a robot-head sign
    HD.rbox(X, -10, -66, 20, 14, 1.6, '#2e3238', { lw: 1, li: 0.3 }); HD.glowEye(X, -4, -59, 1.8, 1.8, '#ff4a3a', { lw: 0.4 }); HD.glowEye(X, 4, -59, 1.8, 1.8, '#ff4a3a', { lw: 0.4 }); D.line(X, [[-4, -55], [4, -55]], '#8a9098', 0.7); D.line(X, [[0, -66], [0, -70]], '#8a9098', 0.8); D.ell(X, 0, -70.6, 1, 1, '#ff6a50', OUT, 0.4);
    weeds(X, r, -54, -46, 0, 4, 3); weeds(X, r, 46, 54, 0, 4, 3);
  });
  // hangar: corrugated steel hall, roll-up door half open with light inside, roof fans, emblem, pipes
  B.hangar = HD.lazy(200, 140, 100, 116, (X) => {
    const r = R.make(18230), W = 76, Hf = 46, Rf = 34;
    HD.ao(X, 0, -1, 86, 0.3);
    // side wall
    HD.poly(X, [[W, 0], [W, -Hf], [W + 12, -Hf - 18], [W + 12, -14]], STEELD, { lw: 1, li: 0.15, dk: 0.4 });
    const fw = [[-W, 0], [-W, -Hf], [W, -Hf], [W, 0]];
    HD.poly(X, fw, STEEL, { lw: 1.3, li: 0.28, dk: 0.36 });
    clipP(X, fw, () => { for (let x = -W; x < W; x += 2.6) { D.line(X, [[x, -Hf], [x, 0]], 'rgba(255,255,255,0.18)', 0.5); D.line(X, [[x + 1.3, -Hf], [x + 1.3, 0]], 'rgba(20,24,30,0.25)', 0.5); } dirt(X, r, -W, -Hf, W * 2, Hf, 40, 0.3); X.fillStyle = D.lgrad(X, 0, -Hf * 0.4, 0, 0, [[0, 'rgba(50,40,30,0)'], [1, 'rgba(50,40,30,0.4)']]); X.fillRect(-W, -Hf, W * 2, Hf); });
    hazard(X, -W, -5, W * 2, 5, 3);
    // roll-up door (half open, warm light from inside, a robot silhouette)
    const dx0 = -26, dx1 = 26;
    HD.rbox(X, dx0 - 3, -38, dx1 - dx0 + 6, 38, 0.6, '#3a3e44', { lw: 1.1, li: 0.2 });
    X.fillStyle = D.lgrad(X, 0, -20, 0, 0, [[0, '#2a2620'], [1, '#e8a050']]); X.fillRect(dx0, -20, dx1 - dx0, 20);
    D.ell(X, 8, -8, 4, 6, 'rgba(20,20,24,0.7)', null); D.ell(X, 8, -16, 3, 3, 'rgba(20,20,24,0.7)', null); D.ell(X, 7, -16, 0.7, 0.7, '#ff4a3a', null);
    HD.rbox(X, dx0, -36, dx1 - dx0, 16, 0.4, '#8a9098', { lw: 0.8, li: 0.3 }); for (let y = -34; y < -20; y += 2.2) D.line(X, [[dx0, y], [dx1, y]], 'rgba(20,24,30,0.4)', 0.5); HD.glow(X, 0, -4, 26, '#ffb060', 0.35);
    // windows with a cold light
    for (const x of [-56, 44]) { HD.rbox(X, x, -36, 14, 9, 0.5, '#1c2026', { lw: 0.9 }); X.fillStyle = 'rgba(160,220,255,0.55)'; X.fillRect(x + 1, -35, 12, 7); D.line(X, [[x + 7, -35], [x + 7, -28]], '#3a3e44', 0.6); HD.glow(X, x + 7, -31, 10, '#a0dcff', 0.2); }
    // emblem: gear with an eye
    X.save(); X.translate(-46, -16); HD.oval(X, 0, 0, 7, 7, '#d8b030', { lw: 0.9, li: 0.45 }); for (let i = 0; i < 8; i++) { const a = i / 8 * T2; HD.rbox(X, Math.cos(a) * 7 - 1.4, Math.sin(a) * 7 - 1.4, 2.8, 2.8, 0.4, '#d8b030', { lw: 0.6 }); } D.ell(X, 0, 0, 3.4, 3.4, '#2a2c30', OUT, 0.6); D.ell(X, 0, 0, 1.3, 1.3, '#ff4a3a', null); X.restore();
    X.fillStyle = 'rgba(230,226,200,0.75)'; X.font = 'bold 7px sans-serif'; X.fillText('R-7', 46, -8);
    // roof
    const roof = [[-W - 3, -Hf + 1], [-W + 6, -Hf - Rf], [W + 15, -Hf - Rf], [W + 6, -Hf + 1]];
    HD.poly(X, roof, '#8c949c', { lw: 1.3, li: 0.32, dk: 0.3 });
    clipP(X, roof, () => { for (let i = 0; i < 70; i++) { const t = i / 70, x0 = lerp(-W - 3, W + 6, t), x1 = lerp(-W + 6, W + 15, t); D.line(X, [[x0, -Hf + 1], [x1, -Hf - Rf]], i % 2 ? 'rgba(20,24,30,0.22)' : 'rgba(255,255,255,0.18)', 0.6); } dirt(X, r, -W, -Hf - Rf, W * 2 + 14, Rf, 30, 0.3); });
    D.line(X, [[-W - 3, -Hf + 1], [W + 6, -Hf + 1]], 'rgba(255,255,255,0.5)', 0.7);
    // roof fans
    for (const [x, y] of [[-40, -Hf - 18], [-6, -Hf - 20], [30, -Hf - 16]]) { HD.oval(X, x, y, 9, 4, '#5a6068', { lw: 0.9, li: 0.3 }); D.ell(X, x, y, 7, 3, '#1c2024', null); for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI + 0.3; D.line(X, [[x, y], [x + Math.cos(a) * 6.4, y + Math.sin(a) * 2.6]], '#8a9098', 1.1); } D.ell(X, x, y, 1.4, 0.8, '#b8c0c8', OUT, 0.4); }
    // antenna + pipe
    D.line(X, [[W - 8, -Hf - Rf + 4], [W - 4, -Hf - Rf - 26]], OUT, 1.6); D.line(X, [[W - 8, -Hf - Rf + 4], [W - 4, -Hf - Rf - 26]], STEELL, 0.9); HD.glow(X, W - 4, -Hf - Rf - 27, 5, '#ff4a3a', 0.6); D.ell(X, W - 4, -Hf - Rf - 27, 1.2, 1.2, '#ff6a50', OUT, 0.4);
    HD.rbox(X, -W - 6, -Hf + 4, 4, Hf - 4, 1.4, '#6a7078', { lw: 0.8, li: 0.4 });
  });
  // drone launch pad: a round platform with a hazard ring, lights and a drone cradle (walkable, low)
  B.pad = HD.lazy(76, 40, 38, 22, (X) => {
    HD.ao(X, 0, 1, 34, 0.3);
    HD.oval(X, 0, 0, 30, 12, '#4a5058', { lw: 1.2, li: 0.3, dk: 0.45 });
    HD.oval(X, 0, -1.6, 28, 10.4, '#6a7078', { lw: 0.9, li: 0.35, dk: 0.3 });
    X.save(); X.beginPath(); X.ellipse(0, -1.6, 26, 9.4, 0, 0, T2); X.ellipse(0, -1.6, 20, 7, 0, 0, T2); X.clip('evenodd'); hazard(X, -27, -12, 54, 21, 3); X.restore();
    HD.oval(X, 0, -1.6, 19, 6.8, '#3a3f46', { lw: 0.7, li: 0.2 });
    X.fillStyle = 'rgba(232,226,196,0.8)'; X.fillRect(-5, -4.6, 2, 6); X.fillRect(3, -4.6, 2, 6); X.fillRect(-3, -2.2, 6, 1.4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * T2, x = Math.cos(a) * 28, y = -1.6 + Math.sin(a) * 10.4; D.ell(X, x, y, 1.2, 0.8, i % 2 ? '#ffb040' : '#ff5a40', OUT, 0.35); }
    // control post at the side
    HD.rbox(X, 24, -18, 6, 14, 1, '#5a6068', { lw: 0.8, li: 0.35 }); HD.rbox(X, 25, -16, 4, 4, 0.4, '#1a2a20', { lw: 0.4 }); D.ell(X, 27, -14, 1, 1, '#5cff9a', null);
  });
  // radar mast: lattice tower with a dish
  B.radar = HD.lazy(70, 140, 35, 130, (X) => {
    const r = R.make(18240); HD.ao(X, 0, -1, 24, 0.35);
    HD.rbox(X, -14, -5, 28, 5, 1, '#6a6e72', { lw: 1, li: 0.3 });
    for (const s of [-1, 1]) { D.line(X, [[s * 12, -4], [s * 4, -96]], OUT, 2.8); D.line(X, [[s * 12, -4], [s * 4, -96]], s < 0 ? STEELL : STEELD, 1.6); }
    for (let y = -10; y > -94; y -= 10) { const w = 12 - (-y) / 96 * 8; D.line(X, [[-w, y], [w, y - 8]], 'rgba(40,44,50,0.95)', 0.8); D.line(X, [[w, y], [-w, y - 8]], 'rgba(40,44,50,0.95)', 0.8); D.line(X, [[-w, y], [w, y]], 'rgba(40,44,50,0.95)', 0.8); }
    // dish
    X.save(); X.translate(0, -104); X.rotate(-0.35);
    HD.oval(X, 0, 0, 22, 10, '#d8dce0', { lw: 1.2, li: 0.5, dk: 0.4 }); HD.oval(X, 1.4, 0.6, 17, 7, '#a8b0b8', { lw: 0.6, li: 0.2 });
    D.line(X, [[0, 0], [0, -14]], OUT, 1.6); D.line(X, [[0, 0], [0, -14]], STEELL, 0.8); D.ell(X, 0, -14.6, 1.6, 1.6, '#ff4a3a', OUT, 0.5);
    X.restore(); HD.glow(X, 4, -120, 6, '#ff4a3a', 0.5);
    void r;
  });
  // charging pylon with a cable and a status screen
  B.charger = HD.lazy(36, 60, 18, 52, (X) => {
    groundAO(X, -9, 9, 0, 0.45);
    HD.rbox(X, -8, -6, 16, 6, 1, '#4a5058', { lw: 1, li: 0.3 });
    HD.rbox(X, -6, -42, 12, 37, 2, '#d8dce0', { lw: 1.1, li: 0.45, dk: 0.4 }); hazard(X, -5.4, -12, 10.8, 4, 1.8);
    HD.rbox(X, -4, -38, 8, 10, 0.8, '#10201a', { lw: 0.6 }); X.fillStyle = 'rgba(90,255,160,0.85)'; X.fillRect(-3, -32, 6, 3); X.fillRect(-3, -36, 4, 2); HD.glow(X, 0, -33, 8, '#5cff9a', 0.3);
    HD.curve(X, [[5, -22], [12, -16], [10, -4], [16, -1]], OUT, 2.2); HD.curve(X, [[5, -22], [12, -16], [10, -4], [16, -1]], '#2a2c30', 1.2); HD.rbox(X, 14, -3, 5, 3, 0.8, '#ffb040', { lw: 0.6 });
    HD.glow(X, 0, -45, 5, '#5cff9a', 0.5); D.ell(X, 0, -44, 1.6, 1.2, '#8affb8', OUT, 0.4);
  });
  // scrap heap of robot parts: heads, an arm, plates, wheels
  B.scrapR = HD.lazy(70, 46, 35, 36, (X) => {
    const r = R.make(18250); HD.ao(X, 0, -1, 30, 0.35);
    HD.blob(X, [[-28, 0], [-20, -12], [-6, -20], [8, -18], [22, -10], [28, 0]], '#5a5450', { lw: 1, li: 0.2, dk: 0.4 }); dirt(X, r, -26, -18, 52, 18, 20, 0.4);
    for (let i = 0; i < 10; i++) { const x = -22 + r() * 44, y = -3 - r() * 14; X.save(); X.translate(x, y); X.rotate((r() - 0.5) * 1.4); HD.rbox(X, -4, -2, 8, 4, 0.6, [STEEL, STEELD, '#8a6a4a', '#a8b0b8'][(r() * 4) | 0], { lw: 0.6, li: 0.35 }); X.restore(); }
    // a robot head lying on top, one dead eye, one still glowing
    HD.rbox(X, -6, -28, 13, 11, 2, '#8a929a', { lw: 1, li: 0.45, dk: 0.4 }); D.ell(X, -2, -23, 1.6, 1.6, '#1a1c20', OUT, 0.5); HD.glowEye(X, 3.4, -23, 1.6, 1.6, '#ff4a3a', { lw: 0.4 }); D.line(X, [[0, -28], [1, -32]], '#5a6068', 0.8);
    // an arm with a claw sticking out
    D.line(X, [[12, -10], [22, -24]], OUT, 3.6); D.line(X, [[12, -10], [22, -24]], STEELL, 2.2); D.line(X, [[22, -24], [20, -28]], OUT, 1.6); D.line(X, [[22, -24], [26, -27]], OUT, 1.6);
    HD.oval(X, -18, -6, 5, 5, '#222120', { lw: 0.9 }); HD.oval(X, -18, -6, 2, 2, '#6a6e72', { lw: 0.5 });
  });
  // server rack / control console with blinking leds
  B.rack = HD.lazy(36, 50, 18, 44, (X) => {
    const r = R.make(18260); groundAO(X, -10, 10, 0, 0.45);
    HD.poly(X, [[10, 0], [10, -34], [14, -38], [14, -4]], '#2a2e34', { lw: 0.9, li: 0.1 });
    HD.rbox(X, -10, -34, 20, 34, 1, '#3a3f46', { lw: 1.1, li: 0.3, dk: 0.4 }); HD.poly(X, [[-10, -34], [-6, -38], [14, -38], [10, -34]], '#5a6068', { lw: 0.9, li: 0.4 });
    for (let y = -31; y < -3; y += 4) { HD.rbox(X, -8, y, 16, 3, 0.4, '#20242a', { lw: 0.4 }); for (let k = 0; k < 4; k++) D.ell(X, -6 + k * 2.2, y + 1.5, 0.45, 0.45, r() < 0.5 ? '#5cff9a' : r() < 0.5 ? '#ffb040' : '#4aa8ff', null); }
    HD.glow(X, 0, -18, 12, '#5cff9a', 0.15);
  });
  // fuel tank (horizontal, on a cradle)
  B.ftank = HD.lazy(64, 40, 32, 34, (X) => {
    HD.ao(X, 0, -1, 28, 0.35);
    for (const x of [-16, 16]) HD.rbox(X, x - 3, -8, 6, 8, 0.6, '#4a5058', { lw: 0.8, li: 0.3 });
    HD.rbox(X, -26, -26, 52, 18, 9, '#c8ccd0', { lw: 1.2, li: 0.5, dk: 0.45 });
    hazard(X, -10, -26, 4, 18, 1.4); hazard(X, 6, -26, 4, 18, 1.4);
    X.fillStyle = 'rgba(200,40,30,0.8)'; X.font = 'bold 6px sans-serif'; X.fillText('H₂', -22, -14);
    HD.rbox(X, -2, -30, 4, 4, 0.6, '#6a7078', { lw: 0.7, li: 0.4 });
  });
  // tech chest (closed: yellow lock light; open: lid up, glow)
  function techChest(open) { return HD.lazy(36, 32, 18, 24, (X) => { groundAO(X, -13, 13, 0, 0.4);
    const W = 12, H = 11;
    if (open) { HD.poly(X, [[-W, -H], [-W + 1, -H - 11], [W + 1, -H - 11], [W, -H]], '#6a7078', { lw: 0.9, li: 0.35 }); hazard(X, -W + 2, -H - 9, W * 2 - 2, 2.4, 1.4); }
    HD.rbox(X, -W, -H, W * 2, H, 1.2, '#8a929a', { lw: 1, li: 0.4, dk: 0.42 }); hazard(X, -W + 0.5, -3.6, W * 2 - 1, 3, 1.5);
    for (const x of [-W + 2, W - 2]) HD.rbox(X, x - 1.3, -H, 2.6, H, 0.4, '#5a6068', { lw: 0.6, li: 0.3 });
    if (open) { HD.rbox(X, -W + 1.5, -H - 2, W * 2 - 3, 3, 1, '#14181c', { lw: 0.5 }); HD.glow(X, 0, -H, 11, '#a0dcff', 0.4); HD.rbox(X, -5, -H - 3, 4, 3, 0.6, '#ffb040', { lw: 0.4 }); HD.rbox(X, 1, -H - 2.6, 5, 2.4, 0.6, '#5cff9a', { lw: 0.4 }); }
    else { HD.poly(X, [[-W - 0.4, -H], [-W + 1, -H - 4.6], [W - 1, -H - 4.6], [W + 0.4, -H]], '#a8b0b8', { lw: 1, li: 0.45 }); HD.rbox(X, -2.4, -H - 1, 4.8, 4, 0.6, '#2a2e34', { lw: 0.5 }); D.ell(X, 0, -H + 1, 0.9, 0.9, '#ffb040', null); HD.glow(X, 0, -H + 1, 4, '#ffb040', 0.5); }
  }); }
  B.chestR = techChest(false); B.chestROpen = techChest(true);
  B.oil = [0, 1].map(v => HD.lazy(36, 16, 18, 8, (X) => { const r = R.make(18270 + v); for (let i = 0; i < 4; i++) D.ell(X, (r() - 0.5) * 18, (r() - 0.5) * 4, 3 + r() * 6, 1.4 + r() * 2, 'rgba(20,18,22,0.3)', null); D.ell(X, (r() - 0.5) * 6, 0, 2.4, 0.8, 'rgba(140,120,200,0.22)', null); }));

  // ======================================================== THE STRIKE DRONE ========================================================
  // anchor = the body centre (the logic draws it at its flight height); the shadow is drawn by the logic on the ground
  function drawDrone(X, f) {
    const arms = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const ax = 12, ay = 6.4;
    // back arms + rotors first
    const rotor = (x, y, back) => {
      HD.rbox(X, x - 2, y - 2.4, 4, 3.2, 1, '#2a2e34', { lw: 0.8, li: 0.3 });
      X.save(); X.globalAlpha = back ? 0.55 : 0.75; D.ell(X, x, y - 3, 8.4, 3, 'rgba(200,210,220,0.22)', 'rgba(20,24,28,0.55)', 0.5); X.restore();
      for (let k = 0; k < 2; k++) { const a = f * Math.PI + k * Math.PI + (x > 0 ? 0.6 : 0); D.line(X, [[x - Math.cos(a) * 8, y - 3 - Math.sin(a) * 2.8], [x + Math.cos(a) * 8, y - 3 + Math.sin(a) * 2.8]], 'rgba(30,34,40,0.55)', 1.1); }
      D.ell(X, x, y - 3, 1, 0.6, '#c8ccd0', OUT, 0.4);
    };
    for (const [sx, sy] of arms) if (sy < 0) { D.line(X, [[0, -1], [sx * ax, sy * ay - 1]], OUT, 3); D.line(X, [[0, -1], [sx * ax, sy * ay - 1]], '#3a3f46', 1.8); rotor(sx * ax, sy * ay, 1); }
    // charge under the body: olive cylinder with hazard tape and wires
    HD.rbox(X, -5, 1, 10, 7, 3, '#5a6638', { lw: 1, li: 0.35, dk: 0.45 }); hazard(X, -4.6, 3.4, 9.2, 2, 1.1);
    HD.curve(X, [[-3, 1], [-5, 4], [-3, 7]], '#c83020', 0.5); HD.curve(X, [[3, 1], [5, 3.6], [3, 7]], '#2050c0', 0.5);
    // body shell
    HD.oval(X, 0, -1, 8.4, 5, '#3a3f46', { lw: 1.1, li: 0.4, dk: 0.45 });
    HD.clipOval(X, 0, -1, 8.4, 5, () => { hazard(X, -9, -0.4, 18, 1.6, 1.2); X.fillStyle = D.rgrad(X, -3, -4, 0.5, 6, [[0, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]); X.fillRect(-9, -7, 18, 6); });
    HD.oval(X, 0, -3.4, 4.4, 2.2, '#5a6068', { lw: 0.7, li: 0.5, dk: 0.3 });
    // sensor eye (front, red lens) – the logic adds the blinking glow
    D.ell(X, 0, 1.6, 2.2, 1.6, '#14161a', OUT, 0.6); D.ell(X, 0, 1.6, 1.3, 1, '#a01a14', null); D.ell(X, -0.5, 1.2, 0.5, 0.35, 'rgba(255,220,210,0.9)', null);
    // antenna stubs
    D.line(X, [[-3, -5], [-4, -8]], OUT, 0.9); D.line(X, [[3, -5], [4, -8]], OUT, 0.9);
    // front arms + rotors
    for (const [sx, sy] of arms) if (sy > 0) { D.line(X, [[0, 0], [sx * ax, sy * ay - 1]], OUT, 3); D.line(X, [[0, 0], [sx * ax, sy * ay - 1]], '#4a5058', 1.8); rotor(sx * ax, sy * ay, 0); }
    // skids
    for (const s of [-1, 1]) D.line(X, [[s * 4, 6], [s * 5, 9.4], [s * 2, 9.4]], 'rgba(30,34,40,0.9)', 0.7);
  }
  const DRN = { W: 46, H: 34, ax: 23, ay: 17 };
  HD.drawers.drone = (key) => HD.bake(key, DRN, { idle: 4, walk: 4, attack: 4 }, (X, a, f) => drawDrone(X, f));
  B.droneFrame = (i) => { if (!SPR.drone) bakeChar('drone'); return SPR.drone.down.walk[i % 4]; };
  if (typeof CHARS !== 'undefined') CHARS.drone = { type: 'x', name: ['Дрон-камикадзе', 'Strike drone'], top: 30, shadow: 0 };
  ENV.b18 = B;
})();
