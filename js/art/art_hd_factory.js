'use strict';
// ===== HD factory (final quest): exterior, yard apron and the interior floor/props. =====
// Same 3/4 view as the houses: brick facade (front), roof plane behind it, light from the top-left, dark outline, rust and moss.
// Anchor of the exterior = bottom centre of the footprint.
const FAC = { W: 380, D: 150, FH: 72 };
(() => {
  const K = 3; // px per unit (houses are baked at 4-5; the factory is huge, so a bit lower keeps memory sane on phones)
  const brickCol = (r, base) => mix(base, r() < 0.5 ? '#c27a56' : '#5a2a22', 0.1 + r() * 0.22);
  function rr(X, x, y, w, h, rad, fill, stroke, lw) { D.rr(X, x, y, w, h, rad, fill, stroke, lw); }
  function rust(X, r, x, y, w, h, n, a = 0.22) { for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * h; D.ell(X, px, py, 1.5 + r() * 5, 1 + r() * 3, `rgba(${r() < 0.6 ? '120,56,24' : '70,40,24'},${a * (0.5 + r())})`, null); } }
  function streak(X, r, x0, y0, len, w, col) { X.fillStyle = D.lgrad(X, 0, y0, 0, y0 + len, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]); X.fillRect(x0, y0, w, len); }

  function drawFactory(X) {
    const r = R.make(77), W = FAC.W, FH = FAC.FH, DEP = FAC.D, x0 = -W / 2;
    const roofTop = -DEP - 4; // back edge of the roof plane
    // ---------- ROOF (sawtooth, corrugated steel) ----------
    const roofY0 = roofTop, roofY1 = -FH + 4;
    part(X, rrP(X, x0 - 5, roofY0, W + 10, roofY1 - roofY0, 2), '#757574', x0, roofY0, W, roofY1 - roofY0, 1.3, 0.14, 0.4);
    const bands = 5, bh = (roofY1 - roofY0) / bands;
    for (let i = 0; i < bands; i++) {
      const y = roofY0 + i * bh;
      // sloped panel (light, facing the sun) + vertical glazing strip at the high edge
      X.save(); X.beginPath(); X.rect(x0 - 4, y, W + 8, bh); X.clip();
      X.fillStyle = D.lgrad(X, 0, y, 0, y + bh, [[0, '#948f88'], [0.55, '#7e7e7a'], [1, '#5f6264']]); X.fillRect(x0 - 4, y, W + 8, bh);
      for (let x = x0 - 4; x < x0 + W + 6; x += 6.2) { X.fillStyle = 'rgba(255,255,255,0.10)'; X.fillRect(x, y, 1.5, bh); X.fillStyle = 'rgba(10,14,18,0.22)'; X.fillRect(x + 3.2, y, 1.6, bh); }
      // glass strip
      const gy = y + 1.2;
      X.fillStyle = D.lgrad(X, 0, gy, 0, gy + 6.5, [[0, '#34505e'], [1, '#6a8c9a']]); X.fillRect(x0 + 6, gy, W - 12, 6.5);
      for (let x = x0 + 6; x < x0 + W - 6; x += 34) { X.fillStyle = '#20262a'; X.fillRect(x, gy, 1.4, 6.5); }
      X.fillStyle = 'rgba(255,255,255,0.28)'; for (let x = x0 + 14; x < x0 + W - 14; x += 34) X.fillRect(x, gy + 0.6, 12, 1.2);
      // ridge shadow under the strip
      X.fillStyle = 'rgba(10,12,14,0.35)'; X.fillRect(x0 - 4, y + bh - 1.8, W + 8, 1.8);
      X.restore();
      D.line(X, [[x0 - 5, y + bh], [x0 + W + 5, y + bh]], OUT, 0.9);
    }
    // rust patches, patched sheets, bird droppings
    for (let i = 0; i < 18; i++) { const w = 12 + r() * 30, h = 5 + r() * 9, x = x0 + r() * (W - w), y = roofY0 + 8 + r() * (roofY1 - roofY0 - 18); rr(X, x, y, w, h, 1, rgba(r() < 0.5 ? '#8a4a2a' : '#6a3a22', 0.42), 'rgba(30,18,10,0.35)', 0.4); }
    rust(X, r, x0, roofY0, W, roofY1 - roofY0, 60, 0.2);
    // roof vents (rotating turbines)
    for (const vx of [x0 + 70, x0 + 230, x0 + 300]) { const vy = roofY0 + 50 + (vx % 3) * 8; D.ell(X, vx, vy + 3, 8, 3.2, 'rgba(0,0,0,0.3)', null); rr(X, vx - 3, vy - 6, 6, 9, 1, '#555d62', OUT, 0.8); D.ell(X, vx, vy - 9, 8, 6, '#9aa4aa', OUT, 0.9); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; D.line(X, [[vx + Math.cos(a) * 1, vy - 9 + Math.sin(a) * 0.8], [vx + Math.cos(a) * 7.4, vy - 9 + Math.sin(a) * 5.4]], 'rgba(40,46,50,0.7)', 0.6); } D.ell(X, vx - 2, vy - 11, 2.4, 1.2, 'rgba(255,255,255,0.4)', null); }
    // ---------- FACADE ----------
    const fy = -FH;
    // plinth + brick wall
    part(X, rrP(X, x0, fy, W, FH, 1), '#8f4636', x0, fy, W, FH, 1.4, 0.12, 0.42);
    X.save(); X.beginPath(); X.rect(x0 + 0.7, fy + 0.7, W - 1.4, FH - 1.4); X.clip();
    const bw = 8.6, bhh = 3.9;
    for (let row = 0, y = fy; y < 0; row++, y += bhh) {
      const off = (row % 2) * bw / 2;
      for (let x = x0 - off; x < x0 + W; x += bw) { X.fillStyle = brickCol(r, '#97493a'); X.fillRect(x + 0.35, y + 0.3, bw - 0.7, bhh - 0.6); }
      X.fillStyle = 'rgba(210,184,150,0.30)'; X.fillRect(x0, y + bhh - 0.5, W, 0.5);
    }
    // light from the top-left, soot toward the bottom
    X.fillStyle = D.lgrad(X, x0, fy, x0 + W * 0.7, fy + FH, [[0, 'rgba(255,226,190,0.18)'], [0.4, 'rgba(255,226,190,0)'], [1, 'rgba(12,6,10,0.34)']]); X.fillRect(x0, fy, W, FH);
    // darker top band (cornice shadow) and a stained band along the foot
    X.fillStyle = D.lgrad(X, 0, fy, 0, fy + 10, [[0, 'rgba(20,10,8,0.5)'], [1, 'rgba(20,10,8,0)']]); X.fillRect(x0, fy, W, 10);
    X.fillStyle = D.lgrad(X, 0, -14, 0, 0, [[0, 'rgba(40,28,20,0)'], [1, 'rgba(40,28,20,0.5)']]); X.fillRect(x0, -14, W, 14);
    // chipped plaster patches revealing darker brick, cracks
    for (let i = 0; i < 9; i++) { const x = x0 + 10 + r() * (W - 40), y = fy + 8 + r() * (FH - 24); const pts = []; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; pts.push([x + Math.cos(a) * (4 + r() * 6), y + Math.sin(a) * (3 + r() * 4)]); } D.blob(X, pts, 'rgba(176,160,134,0.34)', null); }
    for (let i = 0; i < 6; i++) { let x = x0 + 12 + r() * (W - 24), y = fy + 6 + r() * 12; const pts = [[x, y]]; for (let k = 0; k < 5; k++) { x += r() * 4 - 2; y += 5 + r() * 5; pts.push([x, y]); } D.line(X, pts, 'rgba(24,12,8,0.5)', 0.5); }
    // streaks under the windows and the top edge
    for (let i = 0; i < 14; i++) streak(X, r, x0 + 6 + r() * (W - 12), fy + 6, 20 + r() * 36, 1.5 + r() * 2.5, 'rgba(20,12,8,0.30)');
    // moss / weeds along the base
    for (let i = 0; i < W / 4; i++) D.ell(X, x0 + r() * W, -r() * 3, 1.4 + r() * 3, 0.8 + r() * 1.5, rgba(r() < 0.6 ? '#4f6a34' : '#6d8a3a', 0.8), null);
    X.restore();
    // pilasters between the bays
    const bays = [-W / 2, -W / 2 + 76, -W / 2 + 150, W / 2 - 150, W / 2 - 76, W / 2];
    for (let i = 0; i < bays.length; i++) {
      const px = bays[i], pw = i === 0 || i === bays.length - 1 ? 7 : 6.4, ex = i === 0 ? px : i === bays.length - 1 ? px - pw : px - pw / 2;
      part(X, rrP(X, ex, fy - 1, pw, FH + 1, 0.8), '#a65a44', ex, fy - 1, pw, FH + 1, 1, 0.3, 0.36);
      for (let y = fy + 2; y < -2; y += 5.2) D.line(X, [[ex + 0.6, y], [ex + pw - 0.6, y]], 'rgba(40,16,10,0.4)', 0.4);
    }
    // concrete plinth along the bottom
    part(X, rrP(X, x0 - 1, -6, W + 2, 6, 0.8), '#8b8a84', x0 - 1, -6, W + 2, 6, 1, 0.22, 0.36);
    for (let x = x0 + 8; x < x0 + W; x += 17 + r() * 8) D.line(X, [[x, -5.6], [x + r() * 2 - 1, -0.6]], 'rgba(30,28,24,0.4)', 0.5);
    // cornice (top of the facade): stepped brick band + steel gutter
    part(X, rrP(X, x0 - 3, fy - 4, W + 6, 6.5, 1), '#b0654c', x0 - 3, fy - 4, W + 6, 6.5, 1.2, 0.3, 0.38);
    for (let x = x0; x < x0 + W; x += 7) D.line(X, [[x, fy - 3.4], [x, fy + 1.8]], 'rgba(40,16,10,0.4)', 0.5);
    rr(X, x0 - 4, fy + 2, W + 8, 2.6, 0.8, '#4a545a', OUT, 0.8); D.line(X, [[x0 - 3, fy + 2.5], [x0 + W + 3, fy + 2.5]], 'rgba(255,255,255,0.3)', 0.5);
    // ---------- WINDOWS (industrial, 12 panes) ----------
    const win = (cx, cy, w, h, lit) => {
      rr(X, cx - w / 2 - 2.2, cy - 2.2, w + 4.4, h + 4.8, 1, '#b98f78', OUT, 1); // stone sill + lintel frame
      rr(X, cx - w / 2 - 1.1, cy - 1.1, w + 2.2, h + 2.2, 0.6, '#2c3338', OUT, 0.7);
      const cols = 4, rows = 3, pw = w / cols, ph = h / rows;
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const px = cx - w / 2 + i * pw, py = cy + j * ph, broken = r() < 0.12;
        X.fillStyle = lit ? D.lgrad(X, 0, py, 0, py + ph, [[0, '#ffe2a0'], [1, '#f0a548']]) : D.lgrad(X, 0, py, 0, py + ph, [[0, '#4d6c80'], [1, '#1e2d38']]);
        X.fillRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
        if (!lit) { X.fillStyle = 'rgba(255,255,255,0.18)'; X.beginPath(); X.moveTo(px + 0.8, py + 0.8); X.lineTo(px + pw * 0.55, py + 0.8); X.lineTo(px + 0.8, py + ph * 0.8); X.fill(); }
        if (broken) { X.fillStyle = 'rgba(8,10,12,0.78)'; X.beginPath(); X.moveTo(px + pw * 0.2, py + 0.5); X.lineTo(px + pw - 0.5, py + ph * 0.3); X.lineTo(px + pw * 0.6, py + ph - 0.5); X.lineTo(px + 0.5, py + ph - 0.5); X.closePath(); X.fill(); D.line(X, [[px + 1, py + ph * 0.5], [px + pw * 0.8, py + 1]], 'rgba(220,240,250,0.55)', 0.3); }
      }
      for (let i = 1; i < cols; i++) D.line(X, [[cx - w / 2 + i * pw, cy], [cx - w / 2 + i * pw, cy + h]], '#20272c', 0.9);
      for (let j = 1; j < rows; j++) D.line(X, [[cx - w / 2, cy + j * ph], [cx + w / 2, cy + j * ph]], '#20272c', 0.9);
      streak(X, r, cx - w / 2 + 2, cy + h + 3, 22, 3, 'rgba(20,12,8,0.30)');
    };
    for (const cx of [x0 + 38, x0 + 113, W / 2 - 113, W / 2 - 38]) win(cx, fy + 12, 34, 22, cx === x0 + 38 || cx === W / 2 - 113);
    // ---------- MAIN GATE (steel sliding doors, rusty, hazard stripe) ----------
    const gx = -22, gw = 74, gh = 54, gtop = -gh;
    rr(X, gx - gw / 2 - 4, gtop - 4, gw + 8, gh + 4, 1.2, '#7c7a74', OUT, 1.2); // concrete surround
    rr(X, gx - gw / 2, gtop, gw, gh, 0.8, '#262b2f', OUT, 1);
    for (let k = 0; k < 2; k++) {
      const lx = gx - gw / 2 + k * gw / 2, lw = gw / 2;
      X.fillStyle = D.lgrad(X, lx, 0, lx + lw, 0, [[0, k ? '#4f6068' : '#5b6e77'], [1, k ? '#38464d' : '#46585f']]); X.fillRect(lx + 0.5, gtop + 0.5, lw - 1, gh - 1);
      for (let x = lx + 2; x < lx + lw - 1; x += 3.6) { X.fillStyle = 'rgba(255,255,255,0.08)'; X.fillRect(x, gtop + 1, 1, gh - 2); X.fillStyle = 'rgba(0,0,0,0.22)'; X.fillRect(x + 1.6, gtop + 1, 1, gh - 2); }
      D.line(X, [[lx + 1.5, gtop + 3], [lx + lw - 1.5, gtop + gh - 14]], 'rgba(18,22,26,0.7)', 1.5); D.line(X, [[lx + lw - 1.5, gtop + 3], [lx + 1.5, gtop + gh - 14]], 'rgba(18,22,26,0.7)', 1.5); // cross braces
      for (const ry of [gtop + 4, gtop + gh * 0.5]) for (const rx of [lx + 3, lx + lw - 3]) D.ell(X, rx, ry, 0.9, 0.9, '#aab4b8', OUT, 0.3);
    }
    X.fillStyle = 'rgba(130,60,24,0.5)'; for (let i = 0; i < 26; i++) { const x = gx - gw / 2 + 2 + r() * (gw - 4), y = gtop + 2 + r() * (gh - 6); X.fillRect(x, y, 1 + r() * 4, 1.4 + r() * 6); }
    rust(X, r, gx - gw / 2, gtop, gw, gh, 40, 0.3);
    // hazard stripe along the foot of the gate
    X.save(); X.beginPath(); X.rect(gx - gw / 2, -9, gw, 7); X.clip(); X.fillStyle = '#d8b01c'; X.fillRect(gx - gw / 2, -9, gw, 7); X.fillStyle = '#1c1c1c'; for (let x = gx - gw / 2 - 8; x < gx + gw / 2 + 8; x += 8) { X.beginPath(); X.moveTo(x, -2); X.lineTo(x + 4.2, -2); X.lineTo(x + 8.2, -9); X.lineTo(x + 4, -9); X.fill(); } X.fillStyle = 'rgba(0,0,0,0.25)'; X.fillRect(gx - gw / 2, -9, gw, 2); X.restore(); D.line(X, [[gx - gw / 2, -9], [gx + gw / 2, -9]], OUT, 0.7);
    // centre seam, handle + padlock chain, track above
    D.line(X, [[gx, gtop], [gx, -9]], OUT, 1.2); rr(X, gx - 5, gtop - 6.5, 10, 2.4, 0.6, '#3a4348', OUT, 0.6); rr(X, gx - gw / 2 - 2, gtop - 2.6, gw + 4, 2.6, 0.8, '#3d474c', OUT, 0.8); for (const rx of [gx - gw / 2 + 6, gx + gw / 2 - 6]) D.ell(X, rx, gtop - 1.3, 2, 1.6, '#6b767c', OUT, 0.5);
    rr(X, gx - 7, -29, 2, 8, 0.6, '#c9ccd0', OUT, 0.5); rr(X, gx + 5, -29, 2, 8, 0.6, '#c9ccd0', OUT, 0.5);
    // ---------- PEOPLE-DOOR with lantern ----------
    const dx = 108, dw = 17, dh = 40;
    rr(X, dx - dw / 2 - 3, -dh - 4.4, dw + 6, dh + 4.4, 1, '#8b8a84', OUT, 1);
    rr(X, dx - dw / 2, -dh - 1, dw, dh + 1, 0.8, '#2e1f16', OUT, 1);
    X.fillStyle = D.lgrad(X, 0, -dh, 0, 0, [[0, '#6a4228'], [1, '#4a2c1a']]); X.fillRect(dx - dw / 2 + 1.2, -dh + 0.6, dw - 2.4, dh - 1.6);
    for (let y = -dh + 4; y < -3; y += 5.5) D.line(X, [[dx - dw / 2 + 1.4, y], [dx + dw / 2 - 1.4, y]], 'rgba(20,10,6,0.45)', 0.5);
    rr(X, dx - dw / 2 + 2.6, -dh + 3.2, dw - 5.2, 8, 0.6, '#1c2a32', OUT, 0.6); X.fillStyle = D.lgrad(X, 0, -dh + 3.8, 0, -dh + 10.5, [[0, '#ffdc90'], [1, '#e89238']]); X.fillRect(dx - dw / 2 + 3.4, -dh + 4, dw - 6.8, 6); // glowing little window
    D.ell(X, dx + dw / 2 - 3, -19, 1.4, 1.4, '#c9a24a', OUT, 0.4); rr(X, dx - dw / 2 - 5, -3, dw + 10, 3, 0.6, '#9a9890', OUT, 0.7); rr(X, dx - dw / 2 - 2, -6.2, dw + 4, 3.2, 0.6, '#aaa8a0', OUT, 0.7); // steps
    // lamp bracket above the door (the glow itself is a world light)
    D.line(X, [[dx, -dh - 5], [dx, -dh - 12]], '#2c3338', 1.1); D.line(X, [[dx, -dh - 12], [dx + 9, -dh - 12]], '#2c3338', 1.1); rr(X, dx + 6, -dh - 12, 6, 5, 1, '#e0b868', OUT, 0.6); rr(X, dx + 5.5, -dh - 13.4, 7, 1.8, 0.4, '#2c3338', OUT, 0.4);
    // ---------- left: pipes and a valve; right: loading dock with crates ----------
    for (const [px, c] of [[x0 + 8, '#6b747a'], [x0 + 15, '#7a5a3a']]) { part(X, rrP(X, px - 2, fy - 2, 4, FH + 2, 1.4), c, px - 2, fy - 2, 4, FH + 2, 0.8, 0.45, 0.4); for (let y = fy + 8; y < -6; y += 20) rr(X, px - 3, y, 6, 2.6, 0.6, shade(c, -0.25), OUT, 0.5); }
    D.ell(X, x0 + 8, -34, 6, 6, '#7c3228', OUT, 0.9); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; D.line(X, [[x0 + 8 + Math.cos(a) * 5.4, -34 + Math.sin(a) * 5.4], [x0 + 8 - Math.cos(a) * 5.4, -34 - Math.sin(a) * 5.4]], '#d8c8b8', 0.7); }
    D.ell(X, x0 + 8, -34, 1.6, 1.6, '#d8c8b8', OUT, 0.4);
    // dock
    const dkx = W / 2 - 62, dkw = 56;
    part(X, rrP(X, dkx, -13, dkw, 13, 1), '#8a8880', dkx, -13, dkw, 13, 1.2, 0.3, 0.4); D.line(X, [[dkx + 1, -12], [dkx + dkw - 1, -12]], 'rgba(255,255,255,0.35)', 0.6);
    rr(X, dkx - 2, -14.4, dkw + 4, 2.4, 0.6, '#d8b01c', OUT, 0.6);
    for (const [cx2, cw, ch2, c] of [[dkx + 10, 14, 11, '#9a7040'], [dkx + 27, 12, 9, '#876034'], [dkx + 40, 14, 12, '#a07a46']]) { part(X, rrP(X, cx2 - cw / 2, -13 - ch2, cw, ch2, 0.8), c, cx2 - cw / 2, -13 - ch2, cw, ch2, 1, 0.3, 0.4); D.line(X, [[cx2 - cw / 2 + 1, -13 - ch2 / 2], [cx2 + cw / 2 - 1, -13 - ch2 / 2]], 'rgba(30,16,8,0.5)', 0.5); D.line(X, [[cx2, -13 - ch2 + 1], [cx2, -14]], 'rgba(30,16,8,0.4)', 0.5); }
    // awning over the dock
    X.fillStyle = 'rgba(0,0,0,0.25)'; X.beginPath(); X.moveTo(dkx - 2, -FH + 28); X.lineTo(dkx + dkw + 2, -FH + 28); X.lineTo(dkx + dkw + 6, -FH + 42); X.lineTo(dkx - 6, -FH + 42); X.fill();
    // ---------- brick pediment over the gate with the number plate ----------
    { const pw = 112, ptop = fy - 24, pc = gx;
      const P = [[pc - pw / 2, fy - 3], [pc - pw / 2, fy - 12], [pc - pw / 2 + 12, ptop], [pc + pw / 2 - 12, ptop], [pc + pw / 2, fy - 12], [pc + pw / 2, fy - 3]];
      X.fillStyle = 'rgba(0,0,0,0.25)'; X.beginPath(); X.ellipse(pc, fy - 3, pw / 2 + 2, 2.4, 0, 0, TAU); X.fill();
      part(X, poly(X, P), '#9c4c3a', pc - pw / 2, ptop, pw, 24, 1.3, 0.26, 0.44);
      X.save(); X.beginPath(); P.forEach((q, i) => i ? X.lineTo(q[0], q[1]) : X.moveTo(q[0], q[1])); X.closePath(); X.clip();
      for (let row = 0, y = ptop; y < fy; row++, y += 3.9) for (let x = pc - pw / 2 - (row % 2) * 4.3; x < pc + pw / 2; x += 8.6) { X.fillStyle = brickCol(r, '#97493a'); X.fillRect(x + 0.35, y + 0.3, 7.9, 3.3); }
      X.fillStyle = D.lgrad(X, pc - pw / 2, ptop, pc + pw / 2, fy, [[0, 'rgba(255,226,190,0.2)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(10,6,8,0.4)']]); X.fillRect(pc - pw / 2, ptop, pw, 24);
      X.restore();
      D.line(X, [[pc - pw / 2 + 12, ptop + 0.4], [pc + pw / 2 - 12, ptop + 0.4]], 'rgba(255,230,200,0.5)', 0.7);
      // coping stones along the slopes and top
      D.line(X, [[pc - pw / 2 - 1, fy - 12], [pc - pw / 2 + 12, ptop - 0.8], [pc + pw / 2 - 12, ptop - 0.8], [pc + pw / 2 + 1, fy - 12]], '#c4a890', 1.6);
      D.line(X, [[pc - pw / 2 - 1, fy - 12], [pc - pw / 2 + 12, ptop - 0.8], [pc + pw / 2 - 12, ptop - 0.8], [pc + pw / 2 + 1, fy - 12]], OUT, 0.4);
      // number plate and two round vents
      rr(X, pc - 17, ptop + 5.5, 34, 11, 1.2, '#2a3338', OUT, 0.9); rr(X, pc - 15.4, ptop + 7, 30.8, 8, 0.6, '#d6d0b8', 'rgba(20,20,20,0.6)', 0.4);
      X.fillStyle = '#7c2c22'; for (const [sx, sw] of [[-12, 3], [-7, 3], [-2, 6], [7, 3], [12, 2]]) X.fillRect(pc + sx, ptop + 8.4, sw, 4.6); X.fillStyle = 'rgba(214,208,184,0.5)'; X.fillRect(pc - 13, ptop + 9.6, 26, 1.3);
      for (const vx of [pc - 40, pc + 40]) { D.ell(X, vx, ptop + 11, 5, 5, '#b98f78', OUT, 0.8); D.ell(X, vx, ptop + 11, 3.6, 3.6, '#1e2a32', OUT, 0.5); for (let k = 0; k < 6; k++) D.line(X, [[vx - 3.4, ptop + 8.6 + k * 0.9], [vx + 3.4, ptop + 8.6 + k * 0.9]], 'rgba(120,150,170,0.55)', 0.35); }
    }
    // ---------- CHIMNEYS (drawn last: they stand on the roof and rise above it) ----------
    function chimney(cx, baseY, w, hgt, sq) {
      const top = baseY - hgt;
      X.fillStyle = 'rgba(0,0,0,0.22)'; X.beginPath(); X.ellipse(cx + 4, baseY + 1, w * 0.8, 3.6, 0, 0, TAU); X.fill();
      part(X, rrP(X, cx - w / 2, top, w, hgt, 1), '#98493a', cx - w / 2, top, w, hgt, 1.3, 0.22, 0.5);
      X.save(); X.beginPath(); X.rect(cx - w / 2 + 0.6, top + 0.6, w - 1.2, hgt - 1.2); X.clip();
      for (let row = 0, y = top; y < baseY; row++, y += 3.7) { for (let x = cx - w / 2 - (row % 2) * 3.7; x < cx + w / 2; x += 7.4) { X.fillStyle = brickCol(r, '#97493a'); X.fillRect(x + 0.3, y + 0.3, 6.8, 3.1); } }
      X.fillStyle = D.lgrad(X, cx - w / 2, 0, cx + w / 2, 0, [[0, 'rgba(255,226,190,0.2)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(8,4,8,0.5)']]); X.fillRect(cx - w / 2, top, w, hgt);
      X.fillStyle = D.lgrad(X, 0, top, 0, top + 22, [[0, 'rgba(10,6,6,0.55)'], [1, 'rgba(10,6,6,0)']]); X.fillRect(cx - w / 2, top, w, 22);
      X.restore();
      for (const ry of [top + hgt * 0.34, top + hgt * 0.7]) rr(X, cx - w / 2 - 1, ry, w + 2, 2.2, 0.6, '#3a4348', OUT, 0.6);
      part(X, rrP(X, cx - w / 2 - 2, top - 4, w + 4, 5, 0.8), '#b0654c', cx - w / 2 - 2, top - 4, w + 4, 5, 1, 0.3, 0.4);
      D.ell(X, cx, top - 3.4, w / 2 - 0.4, 1.6, '#1a100c', null);
    }
    chimney(x0 + 62, roofY0 + 56, 17, 96, 1); chimney(x0 + 96, roofY0 + 48, 13, 76, 1);
    // tall steel smokestack on the right
    { const cx = W / 2 - 58, base = roofY0 + 62, top = base - 112, w = 11;
      X.fillStyle = 'rgba(0,0,0,0.22)'; X.beginPath(); X.ellipse(cx + 3, base + 1, 10, 3.4, 0, 0, TAU); X.fill();
      part(X, rrP(X, cx - w / 2, top, w, base - top, 1.6), '#6d777d', cx - w / 2, top, w, base - top, 1.3, 0.4, 0.5);
      for (const ry of [top + 20, top + 52, top + 84]) rr(X, cx - w / 2 - 1, ry, w + 2, 2, 0.5, '#454e53', OUT, 0.5);
      rust(X, r, cx - w / 2, top, w, base - top, 14, 0.4); D.line(X, [[cx - w / 2 + 2, top + 2], [cx - w / 2 + 2, base - 2]], 'rgba(255,255,255,0.28)', 0.9);
      rr(X, cx - w / 2 - 1.8, top - 2.6, w + 3.6, 3.4, 0.8, '#454e53', OUT, 0.7); D.ell(X, cx, top - 1.6, w / 2, 1.4, '#14181a', null);
      D.line(X, [[cx - 3, top + 14], [cx - 36, base - 4]], 'rgba(30,34,38,0.8)', 0.6); D.line(X, [[cx + 3, top + 14], [cx + 28, base - 4]], 'rgba(30,34,38,0.8)', 0.6); // guy wires
    }
  }
  const CW = FAC.W + 60, CH = FAC.D + 130, AX = CW / 2, AY = FAC.D + 112 - 100; // anchor: bottom-centre of the footprint
  function bakeExterior() {
    const [cv, X] = mkCanvas(CW * K, CH * K); X.scale(K, K); X.translate(AX, CH - 16);
    drawFactory(X);
    // dark rim like the rest of the HD props, reads against grass at phone zoom
    const [c3, x3] = mkCanvas(cv.width, cv.height); const rim = 1.2;
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; x3.drawImage(cv, Math.cos(a) * rim, Math.sin(a) * rim); }
    x3.globalCompositeOperation = 'source-in'; x3.fillStyle = 'rgba(16,12,10,0.85)'; x3.fillRect(0, 0, c3.width, c3.height);
    const [c2, x2] = mkCanvas(cv.width, cv.height); x2.drawImage(c3, 0, 0); x2.drawImage(cv, 0, 0);
    return { c: c2, w: c2.width / K, h: c2.height / K, ax: AX, ay: CH - 16 };
  }
  // ---------- ground apron under and around the building: cracked concrete, oil, weeds, tyre marks ----------
  function bakeApron() {
    const Wd = FAC.W + 190, Ht = 150, k = 2, r = R.make(91);
    const [cv, X] = mkCanvas(Wd * k, Ht * k); X.scale(k, k);
    // rounded concrete pad, soft edge
    X.save(); X.beginPath(); X.roundRect(10, 8, Wd - 20, Ht - 16, 26); X.clip();
    X.fillStyle = D.lgrad(X, 0, 0, 0, Ht, [[0, '#6d6c66'], [1, '#85847c']]); X.fillRect(0, 0, Wd, Ht);
    for (let x = 20; x < Wd; x += 46) D.line(X, [[x, 8], [x, Ht - 8]], 'rgba(30,28,24,0.28)', 0.8); for (let y = 30; y < Ht; y += 44) D.line(X, [[10, y], [Wd - 10, y]], 'rgba(30,28,24,0.28)', 0.8);
    for (let i = 0; i < 80; i++) D.ell(X, r.range(10, Wd - 10), r.range(8, Ht - 8), r.range(4, 20), r.range(2, 8), `rgba(${r() < 0.5 ? '30,26,22' : '120,118,108'},${r.range(0.06, 0.16)})`, null);
    for (let i = 0; i < 7; i++) D.ell(X, r.range(40, Wd - 40), r.range(30, Ht - 20), r.range(8, 22), r.range(3, 7), 'rgba(14,12,10,0.34)', null); // oil
    for (let i = 0; i < 10; i++) { let x = r.range(20, Wd - 20), y = r.range(12, Ht - 12); const pts = [[x, y]]; for (let q = 0; q < 6; q++) { x += r.range(-9, 9); y += r.range(-6, 6); pts.push([x, y]); } D.line(X, pts, 'rgba(14,12,10,0.4)', 0.6); } // cracks
    X.fillStyle = 'rgba(216,176,28,0.5)'; for (let i = 0; i < 5; i++) X.fillRect(Wd / 2 - 130 + i * 16, Ht - 40, 9, 2.2); // faded bay lines
    for (let i = 0; i < Wd / 5; i++) { const x = r.range(10, Wd - 10), y = r.range(8, Ht - 8); D.ell(X, x, y, r.range(1, 4), r.range(0.7, 2), rgba(r() < 0.5 ? '#4f6a34' : '#6d8a3a', 0.8), null); }
    X.restore();
    // soft edge so the pad blends into the ground
    X.globalCompositeOperation = 'destination-out'; const g = X.createRadialGradient(Wd / 2, Ht / 2, Math.min(Wd, Ht) * 0.3, Wd / 2, Ht / 2, Wd * 0.62); g.addColorStop(0.0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0)'); X.globalCompositeOperation = 'source-over';
    return { c: cv, w: Wd, h: Ht, ax: Wd / 2, ay: Ht / 2 };
  }
  let _ext = null, _apr = null;
  FAC.exterior = () => _ext || (_ext = bakeExterior());
  FAC.apron = () => _apr || (_apr = bakeApron());
})();

// ---------- interior: props and the hall floor/walls ----------
(() => {
  const STEEL = '#59666e', STEELD = '#3a464c', YEL = '#d8b01c';
  const ao = (X, x, y, rx, a = 0.38) => HD.ao(X, x, y, rx, a);
  function press() { return HD.lazy(70, 70, 35, 62, (X) => {
    ao(X, 0, 0.5, 26); const r = R.make(5);
    HD.rbox(X, -22, -4, 44, 5, 1, '#2a3338', { lw: 1, li: 0.3 }); // base plate
    for (const sx of [-18, 18]) HD.rbox(X, sx - 2.6, -42, 5.2, 39, 1, '#6e7a82', { lw: 1, li: 0.45, dk: 0.4 }); // guide posts
    HD.rbox(X, -24, -50, 48, 10, 1.4, '#3f6fa0', { lw: 1.2, li: 0.35, dk: 0.45 }); // head (blue)
    HD.rbox(X, -4, -41, 8, 14, 1, '#9aa4aa', { lw: 0.9, li: 0.5 }); // ram
    HD.rbox(X, -10, -29, 20, 6, 1, '#6a7378', { lw: 0.9, li: 0.4 }); // die
    HD.rbox(X, -9, -60, 18, 11, 2, '#c8b020', { lw: 1, li: 0.4 }); // hydraulic cylinder
    D.ell(X, 0, -60, 6, 2, '#e8d34a', OUT, 0.5); D.line(X, [[-5, -57], [-5, -51]], 'rgba(255,255,255,0.45)', 0.9);
    HD.rbox(X, 12, -43, 7, 8, 1, '#2e3438', { lw: 0.8 }); D.ell(X, 15.5, -39, 2, 2, '#e8402e', OUT, 0.4); HD.glow(X, 15.5, -39, 5, '#e8402e', 0.4);
    D.line(X, [[-19, -3], [-19, -14], [19, -14], [19, -3]], YEL, 1.5); D.line(X, [[-19, -3], [-19, -14], [19, -14], [19, -3]], OUT, 0.35); // yellow rail
    X.fillStyle = 'rgba(14,10,8,0.45)'; X.beginPath(); X.ellipse(-6, -1, 11, 2.4, 0, 0, TAU); X.fill();
    for (let i = 0; i < 8; i++) D.ell(X, r.range(-20, 20), r.range(-48, -8), r.range(0.8, 2.4), r.range(0.5, 1.4), 'rgba(110,50,22,0.5)', null);
  }); }
  function lathe() { return HD.lazy(80, 50, 40, 44, (X) => {
    ao(X, 0, 0.5, 34); const r = R.make(8);
    for (const lx of [-28, 24]) HD.rbox(X, lx - 4, -17, 8, 17, 1, '#41504a', { lw: 1, li: 0.3 }); // legs
    HD.rbox(X, -35, -26, 70, 11, 2, '#4f7a62', { lw: 1.2, li: 0.35, dk: 0.4 }); // bed
    HD.rbox(X, -35, -39, 20, 15, 2, '#47705a', { lw: 1.1, li: 0.3 }); // headstock
    D.ell(X, -13, -31, 3.6, 5.4, '#aab2b6', OUT, 0.8); D.ell(X, -13, -31, 1.6, 2.4, '#363d41', null); // chuck
    D.line(X, [[-11, -31], [18, -31]], '#c0c6ca', 2.2); D.line(X, [[-11, -31.8], [18, -31.8]], 'rgba(255,255,255,0.5)', 0.6); // workpiece rod
    HD.rbox(X, 12, -37, 12, 12, 1.4, '#3a463f', { lw: 1, li: 0.3 }); // tailstock
    HD.rbox(X, -4, -33, 8, 5, 1, '#2f3a34', { lw: 0.8 }); D.ell(X, 0, -35.4, 2.6, 1.4, '#c9ccd0', OUT, 0.4); // tool post
    D.ell(X, 20, -22, 4.2, 4.2, '#7c3228', OUT, 0.8); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; D.line(X, [[20 + Math.cos(a) * 3.6, -22 + Math.sin(a) * 3.6], [20 - Math.cos(a) * 3.6, -22 - Math.sin(a) * 3.6]], '#d8c8b8', 0.6); }
    HD.rbox(X, -32, -14.4, 64, 3.4, 1, '#2c322f', { lw: 0.8, li: 0.2 }); X.fillStyle = 'rgba(190,196,200,0.75)'; for (let i = 0; i < 12; i++) X.fillRect(-28 + r() * 56, -13.8 + r() * 2, 1 + r() * 2.4, 0.7); // swarf tray
    for (let i = 0; i < 7; i++) D.ell(X, r.range(-34, 34), r.range(-30, -2), r.range(0.8, 2.6), r.range(0.5, 1.4), 'rgba(110,50,22,0.45)', null);
  }); }
  function conveyor() { return HD.lazy(130, 40, 65, 34, (X) => {
    ao(X, 0, 0.5, 52, 0.3);
    for (const lx of [-56, -20, 20, 56]) HD.rbox(X, lx - 2, -14, 4, 14, 0.8, '#3a4348', { lw: 0.9, li: 0.3 });
    HD.rbox(X, -62, -22, 124, 10, 3, '#2b2f33', { lw: 1.2, li: 0.3, dk: 0.4 }); // belt
    for (let x = -58; x < 58; x += 6) D.line(X, [[x, -20.6], [x, -13.6]], 'rgba(255,255,255,0.1)', 0.7);
    for (const rx of [-61, 61]) { D.ell(X, rx, -17, 5.4, 5.4, '#7a858b', OUT, 0.9); D.ell(X, rx - 1, -18, 2, 2, 'rgba(255,255,255,0.4)', null); }
    HD.rbox(X, -62, -23.4, 124, 2.2, 0.8, '#d8b01c', { lw: 0.6, li: 0.3 });
    for (const [bx, bc, bw, bh] of [[-38, '#a07a46', 16, 11], [-4, '#8a6438', 13, 9], [34, '#b08850', 17, 12]]) { HD.rbox(X, bx - bw / 2, -22 - bh, bw, bh, 1, bc, { lw: 1, li: 0.3, dk: 0.4 }); D.line(X, [[bx - bw / 2 + 1, -22 - bh / 2], [bx + bw / 2 - 1, -22 - bh / 2]], 'rgba(30,16,8,0.4)', 0.5); }
  }); }
  function pallets() { return HD.lazy(50, 50, 25, 44, (X) => {
    ao(X, 0, 0.5, 20);
    for (let k = 0; k < 3; k++) { HD.rbox(X, -19, -4 - k * 8, 38, 3.4, 0.6, '#9a7a4a', { lw: 0.8, li: 0.3 }); for (const px of [-16, 0, 16]) HD.rbox(X, px - 2.2, -1.2 - k * 8, 4.4, 4, 0.4, '#7a5c36', { lw: 0.6, li: 0.2 }); }
    for (const [bx, by, bw, bh, c] of [[-10, -26, 16, 12, '#a98650'], [8, -26, 16, 12, '#94703e'], [-1, -37, 18, 12, '#b79258']]) { HD.rbox(X, bx - bw / 2, by, bw, bh, 0.8, c, { lw: 1, li: 0.3, dk: 0.4 }); D.line(X, [[bx - bw / 2 + 1, by + bh * 0.4], [bx + bw / 2 - 1, by + bh * 0.4]], 'rgba(255,255,255,0.18)', 0.5); D.line(X, [[bx, by + 1], [bx, by + bh - 1]], 'rgba(30,16,8,0.3)', 0.5); }
    X.fillStyle = 'rgba(220,235,245,0.14)'; X.fillRect(-16, -38, 32, 30);
  }); }
  function lamp() { return HD.lazy(24, 40, 12, 36, (X) => { // hanging work-lamp on a stand (floor lamp with a warm cone)
    ao(X, 0, 0.4, 8, 0.3); D.line(X, [[0, 0], [0, -26]], '#3a4348', 1.6); D.line(X, [[0, -26], [5, -30]], '#3a4348', 1.4);
    HD.poly(X, [[1, -32], [10, -32], [12, -27], [-1, -27]], '#6a7378', { lw: 0.9, li: 0.5 }); D.ell(X, 5.5, -26.8, 4.6, 1.4, '#ffe2a0', null); HD.glow(X, 5.5, -26, 7, '#ffd28a', 0.45);
  }); }
  function bake() { try { ENV.fcPress = press(); ENV.fcLathe = lathe(); ENV.fcConveyor = conveyor(); ENV.fcPallets = pallets(); ENV.fcLamp = lamp(); } catch (e) { console.warn('factory props', e); } }
  if (typeof bakeAllEnv === 'function') { const prev = bakeAllEnv; bakeAllEnv = function () { const r = prev.apply(this, arguments); bake(); return r; }; }

  // hall: W x H, back wall height BW (px). Concrete floor with painted lanes, oil, brick back wall with big steel windows, pipes.
  FAC.hall = (W, H, BW) => {
    const K = 1.5, [cv, X] = mkCanvas(W * K, H * K); X.scale(K, K); const r = R.make(31);
    // floor
    X.fillStyle = '#6c6b66'; X.fillRect(0, 0, W, H);
    for (let y = BW; y < H; y += 40) for (let x = 0; x < W; x += 40) { const odd = ((x / 40 | 0) + (y / 40 | 0)) & 1; X.fillStyle = odd ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)'; X.fillRect(x, y, 40, 40); }
    for (let x = 0; x < W; x += 40) D.line(X, [[x, BW], [x, H]], 'rgba(20,18,14,0.28)', 0.7); for (let y = BW; y < H; y += 40) D.line(X, [[0, y], [W, y]], 'rgba(20,18,14,0.28)', 0.7);
    for (let i = 0; i < 90; i++) D.ell(X, r.range(10, W - 10), r.range(BW + 4, H - 10), r.range(5, 24), r.range(3, 10), `rgba(${r() < 0.5 ? '24,20,16' : '150,146,134'},${r.range(0.06, 0.15)})`, null);
    for (let i = 0; i < 8; i++) D.ell(X, r.range(40, W - 40), r.range(BW + 30, H - 30), r.range(10, 26), r.range(4, 9), 'rgba(12,10,8,0.34)', null);
    for (let i = 0; i < 12; i++) { let x = r.range(20, W - 20), y = r.range(BW + 10, H - 10); const pts = [[x, y]]; for (let q = 0; q < 6; q++) { x += r.range(-10, 10); y += r.range(-7, 7); pts.push([x, y]); } D.line(X, pts, 'rgba(14,12,10,0.42)', 0.6); }
    // painted walkway (yellow dashed) from the door up the hall, and a safety rectangle around the machines
    X.fillStyle = 'rgba(216,176,28,0.55)'; for (let y = H - 14; y > BW + 40; y -= 22) { X.fillRect(W / 2 - 40, y, 3, 11); X.fillRect(W / 2 + 37, y, 3, 11); }
    X.strokeStyle = 'rgba(216,176,28,0.5)'; X.lineWidth = 2.2; X.setLineDash([8, 6]); X.strokeRect(30, BW + 40, 190, 150); X.setLineDash([]);
    // warm pool of light on the floor around the fire spot is added at runtime (light). Side walls (seen from above) + front wall
    const T = 12;
    for (const [x, y, w, h] of [[0, 0, T, H], [W - T, 0, T, H], [0, H - T, W / 2 - 32, T], [W / 2 + 32, H - T, W / 2 - 32, T]]) { X.fillStyle = '#2a1c18'; X.fillRect(x, y, w, h); X.fillStyle = '#8a4636'; if (w === T) X.fillRect(x + 2, y + 2, w - 4, h - 4); else X.fillRect(x + 2, y + 2, w - 4, h - 4); X.fillStyle = 'rgba(0,0,0,0.22)'; if (w === T) X.fillRect(x + (x ? 0 : T - 3), y, 3, h); }
    for (const [x, y, w, h] of [[0, 0, T, H], [W - T, 0, T, H]]) for (let yy = y + 4; yy < y + h; yy += 4) D.line(X, [[x + 2, yy], [x + w - 2, yy]], 'rgba(30,12,8,0.4)', 0.4);
    // door frame (open gap) and threshold
    rrFill(X, W / 2 - 32, H - 14, 64, 14, '#5a5a56'); X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(W / 2 - 32, H - 14, 64, 2);
    // back wall: brick, big steel windows, pipes, a stencil stripe
    X.fillStyle = '#8f4636'; X.fillRect(0, 0, W, BW);
    const bw = 8.6, bhh = 3.9;
    for (let row = 0, y = 0; y < BW; row++, y += bhh) { const off = (row % 2) * bw / 2; for (let x = -off; x < W; x += bw) { X.fillStyle = mix('#97493a', r() < 0.5 ? '#c27a56' : '#5a2a22', 0.1 + r() * 0.22); X.fillRect(x + 0.35, y + 0.3, bw - 0.7, bhh - 0.6); } X.fillStyle = 'rgba(210,184,150,0.28)'; X.fillRect(0, y + bhh - 0.5, W, 0.5); }
    X.fillStyle = D.lgrad(X, 0, 0, 0, BW, [[0, 'rgba(10,6,6,0.5)'], [0.3, 'rgba(10,6,6,0.05)'], [1, 'rgba(10,6,6,0.3)']]); X.fillRect(0, 0, W, BW);
    for (const wx of [W * 0.18, W * 0.5, W * 0.82]) { const ww = 70, wh = 34, wy = 7;
      rrFill(X, wx - ww / 2 - 3, wy - 3, ww + 6, wh + 7, '#b98f78'); rrFill(X, wx - ww / 2, wy, ww, wh, '#2a3238');
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const px = wx - ww / 2 + i * ww / 6, py = wy + j * wh / 3; X.fillStyle = D.lgrad(X, 0, py, 0, py + wh / 3, [[0, '#a9c8d8'], [1, '#6a90a6']]); X.fillRect(px + 0.8, py + 0.8, ww / 6 - 1.6, wh / 3 - 1.6); }
      X.fillStyle = 'rgba(255,248,220,0.22)'; X.beginPath(); X.moveTo(wx - ww / 2, wy); X.lineTo(wx - ww / 2 + 22, wy); X.lineTo(wx - ww / 2 + 4, wy + wh); X.lineTo(wx - ww / 2, wy + wh); X.fill(); }
    for (const py of [BW - 10, BW - 5]) { X.fillStyle = py < BW - 7 ? '#5d686e' : '#7a5a3a'; X.fillRect(0, py, W, 3); X.fillStyle = 'rgba(255,255,255,0.25)'; X.fillRect(0, py, W, 0.8); for (let x = 30; x < W; x += 60) { X.fillStyle = '#2c3338'; X.fillRect(x, py - 0.8, 3, 4.6); } }
    X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(0, BW, W, 4); X.fillStyle = 'rgba(0,0,0,0.2)'; X.fillRect(0, BW + 4, W, 7);
    X.fillStyle = YEL; X.fillRect(0, BW - 2, W, 1.4);
    return cv;
  };
  function rrFill(X, x, y, w, h, c) { D.rr(X, x, y, w, h, 1, c, OUT, 0.8); }
})();
