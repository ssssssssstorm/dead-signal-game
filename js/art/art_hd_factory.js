'use strict';
// ===== HD factory (final quest, v1.18.7): a whole works compound — boiler house, main hall, warehouse — plus yard apron,
// sliding gate leaves and the interior floor/props. Same 3/4 view as the houses: facade at the front, roof plane behind it,
// light from the top-left, dark outline, rust, soot and moss. Every part is its own sprite (anchor = bottom-centre of its footprint)
// so the renderer can cull and depth-sort them like houses.
const FAC = { W: 760, D: 300, FH: 120, GX: 10, GW: 108, GH: 86,
  parts: [{ id: 'boiler', x: -310, w: 140, fh: 86, d: 220 }, { id: 'hall', x: 10, w: 500, fh: 120, d: 300 }, { id: 'ware', x: 320, w: 120, fh: 78, d: 250 }] };
(() => {
  const K = 2.5; // px per unit: the compound is ~4x a house, so a bit lower than houses keeps memory sane on phones
  const brickCol = (r, base) => mix(base, r() < 0.5 ? '#c27a56' : '#5a2a22', 0.1 + r() * 0.24);
  const rr = (X, x, y, w, h, rad, fill, stroke, lw) => D.rr(X, x, y, w, h, rad, fill, stroke, lw);
  function rust(X, r, x, y, w, h, n, a = 0.22) { for (let i = 0; i < n; i++) D.ell(X, x + r() * w, y + r() * h, 1.5 + r() * 5, 1 + r() * 3, `rgba(${r() < 0.6 ? '120,56,24' : '70,40,24'},${a * (0.5 + r())})`, null); }
  function streak(X, x0, y0, len, w, col) { X.fillStyle = D.lgrad(X, 0, y0, 0, y0 + len, [[0, col], [1, col.replace(/[\d.]+\)$/, '0)')]]); X.fillRect(x0, y0, w, len); }
  function clip(X, x, y, w, h, f) { X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); f(); X.restore(); }
  function bricks(X, r, x, y, w, h, base = '#97493a', bw = 8.6, bh = 3.9) {
    clip(X, x, y, w, h, () => {
      X.fillStyle = '#8f4636'; X.fillRect(x, y, w, h);
      for (let row = 0, yy = y; yy < y + h; row++, yy += bh) { const off = (row % 2) * bw / 2; for (let xx = x - off; xx < x + w; xx += bw) { X.fillStyle = brickCol(r, base); X.fillRect(xx + 0.35, yy + 0.3, bw - 0.7, bh - 0.6); } X.fillStyle = 'rgba(210,184,150,0.28)'; X.fillRect(x, yy + bh - 0.5, w, 0.5); }
    });
  }
  // light from the top-left, soot toward the foot, cracks, chipped plaster, rain streaks, moss
  function weather(X, r, x, y, w, h, o = {}) {
    clip(X, x, y, w, h, () => {
      X.fillStyle = D.lgrad(X, x, y, x + w * 0.7, y + h, [[0, 'rgba(255,226,190,0.17)'], [0.4, 'rgba(255,226,190,0)'], [1, 'rgba(12,6,10,0.34)']]); X.fillRect(x, y, w, h);
      X.fillStyle = D.lgrad(X, 0, y, 0, y + 12, [[0, 'rgba(20,10,8,0.5)'], [1, 'rgba(20,10,8,0)']]); X.fillRect(x, y, w, 12);
      X.fillStyle = D.lgrad(X, 0, y + h - 16, 0, y + h, [[0, 'rgba(40,28,20,0)'], [1, 'rgba(40,28,20,0.55)']]); X.fillRect(x, y + h - 16, w, 16);
      const n = Math.round(w * h / 1400);
      for (let i = 0; i < (o.plaster === false ? 0 : n); i++) { const px = x + 8 + r() * (w - 16), py = y + 8 + r() * (h - 22); const pts = []; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; pts.push([px + Math.cos(a) * (4 + r() * 7), py + Math.sin(a) * (3 + r() * 4)]); } D.blob(X, pts, 'rgba(176,160,134,0.32)', null); }
      for (let i = 0; i < n * 0.7; i++) { let px = x + 6 + r() * (w - 12), py = y + 4 + r() * 14; const pts = [[px, py]]; for (let k = 0; k < 5; k++) { px += r() * 4 - 2; py += 5 + r() * 6; pts.push([px, py]); } D.line(X, pts, 'rgba(24,12,8,0.5)', 0.5); }
      for (let i = 0; i < w / 22; i++) streak(X, x + 4 + r() * (w - 8), y + 4, 18 + r() * h * 0.5, 1.4 + r() * 2.6, 'rgba(20,12,8,0.28)');
      for (let i = 0; i < w / 3.5; i++) D.ell(X, x + r() * w, y + h - r() * 4, 1.4 + r() * 3.2, 0.8 + r() * 1.6, rgba(r() < 0.6 ? '#4f6a34' : '#6d8a3a', 0.82), null);
    });
  }
  function ivy(X, r, x, y0, h, spread) { // climbing ivy from the foot of a wall
    for (let s = 0; s < 3; s++) { let px = x + (r() - 0.5) * spread * 0.5, py = y0; const pts = [[px, py]]; for (let k = 0; k < h / 6; k++) { px += (r() - 0.5) * 6; py -= 6; pts.push([px, py]); } D.line(X, pts, 'rgba(60,46,30,0.7)', 0.7);
      for (const [lx, ly] of pts) for (let k = 0; k < 3; k++) { const ax = lx + (r() - 0.5) * spread * (1 - (y0 - ly) / h * 0.6), ay = ly + (r() - 0.5) * 6; D.ell(X, ax, ay, 1.8 + r() * 1.6, 1.3 + r(), rgba(r() < 0.5 ? '#3f6a2e' : r() < 0.5 ? '#5a8a3a' : '#2e4e24', 0.92), 'rgba(16,30,12,0.5)', 0.3); } }
  }
  function pipe(X, pts, w, col) { D.line(X, pts, OUT, w + 1.4); D.line(X, pts, col, w); D.line(X, pts.map(p => [p[0] - w * 0.2, p[1] - w * 0.2]), 'rgba(255,255,255,0.28)', w * 0.28); }
  function win(X, r, cx, y, w, h, o = {}) { // industrial steel window: stone surround, steel grid, some panes lit warm or broken
    const cols = o.cols || 4, rows = o.rows || 3, arch = o.arch;
    if (arch) { X.save(); X.beginPath(); X.moveTo(cx - w / 2 - 3, y + h + 2.4); X.lineTo(cx - w / 2 - 3, y + w / 2); X.arc(cx, y + w / 2, w / 2 + 3, Math.PI, 0); X.lineTo(cx + w / 2 + 3, y + h + 2.4); X.closePath(); X.fillStyle = '#b98f78'; X.fill(); X.strokeStyle = OUT; X.lineWidth = 1; X.stroke(); X.restore(); }
    else rr(X, cx - w / 2 - 2.4, y - 2.4, w + 4.8, h + 5, 1, '#b98f78', OUT, 1);
    X.save(); X.beginPath(); if (arch) { X.moveTo(cx - w / 2, y + h); X.lineTo(cx - w / 2, y + w / 2); X.arc(cx, y + w / 2, w / 2, Math.PI, 0); X.lineTo(cx + w / 2, y + h); X.closePath(); } else X.rect(cx - w / 2, y, w, h); X.clip();
    X.fillStyle = '#20272c'; X.fillRect(cx - w / 2, y - 2, w, h + 4);
    const pw = w / cols, ph = h / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const px = cx - w / 2 + i * pw, py = y + j * ph, lit = o.lit && r() < (o.litK || 0.85), broken = r() < (o.broken || 0.12);
      X.fillStyle = lit ? D.lgrad(X, 0, py, 0, py + ph, [[0, '#ffe2a0'], [1, '#f0a548']]) : D.lgrad(X, 0, py, 0, py + ph, [[0, '#4d6c80'], [1, '#1e2d38']]);
      X.fillRect(px + 0.6, py + 0.6, pw - 1.2, ph - 1.2);
      if (!lit) { X.fillStyle = 'rgba(255,255,255,0.16)'; X.beginPath(); X.moveTo(px + 0.8, py + 0.8); X.lineTo(px + pw * 0.55, py + 0.8); X.lineTo(px + 0.8, py + ph * 0.8); X.fill(); }
      if (broken) { X.fillStyle = lit ? 'rgba(255,190,90,0.9)' : 'rgba(8,10,12,0.8)'; X.beginPath(); X.moveTo(px + pw * 0.2, py + 0.6); X.lineTo(px + pw - 0.6, py + ph * 0.3); X.lineTo(px + pw * 0.6, py + ph - 0.6); X.lineTo(px + 0.6, py + ph - 0.6); X.closePath(); X.fill(); D.line(X, [[px + 1, py + ph * 0.5], [px + pw * 0.8, py + 1]], 'rgba(220,240,250,0.5)', 0.3); }
    }
    for (let i = 1; i < cols; i++) D.line(X, [[cx - w / 2 + i * pw, y - 30], [cx - w / 2 + i * pw, y + h]], '#20272c', 0.9);
    for (let j = 1; j < rows; j++) D.line(X, [[cx - w / 2, y + j * ph], [cx + w / 2, y + j * ph]], '#20272c', 0.9);
    if (o.lit) { const g = X.createRadialGradient(cx, y + h * 0.6, 2, cx, y + h * 0.6, w * 0.8); g.addColorStop(0, 'rgba(255,220,150,0.35)'); g.addColorStop(1, 'rgba(255,220,150,0)'); X.fillStyle = g; X.fillRect(cx - w, y - 4, w * 2, h + 8); }
    X.restore();
    rr(X, cx - w / 2 - 3.4, y + h + 1, w + 6.8, 2.8, 0.6, '#c4a890', OUT, 0.7); // sill
    streak(X, cx - w / 2 + 2, y + h + 4, 22, 3, 'rgba(20,12,8,0.3)'); streak(X, cx + w / 2 - 6, y + h + 4, 16, 2.4, 'rgba(20,12,8,0.24)');
    if (o.lit) HD.glow(X, cx, y + h * 0.55, w * 0.9, '#ffc070', 0.16);
  }
  function chimney(X, r, cx, baseY, w, hgt) { // brick chimney with steel bands and a dark mouth
    const top = baseY - hgt;
    X.fillStyle = 'rgba(0,0,0,0.24)'; X.beginPath(); X.ellipse(cx + 5, baseY + 1, w * 0.9, 4, 0, 0, TAU); X.fill();
    part(X, rrP(X, cx - w / 2, top, w, hgt, 1), '#98493a', cx - w / 2, top, w, hgt, 1.3, 0.22, 0.5);
    clip(X, cx - w / 2 + 0.6, top + 0.6, w - 1.2, hgt - 1.2, () => {
      for (let row = 0, y = top; y < baseY; row++, y += 3.7) for (let x = cx - w / 2 - (row % 2) * 3.7; x < cx + w / 2; x += 7.4) { X.fillStyle = brickCol(r, '#97493a'); X.fillRect(x + 0.3, y + 0.3, 6.8, 3.1); }
      X.fillStyle = D.lgrad(X, cx - w / 2, 0, cx + w / 2, 0, [[0, 'rgba(255,226,190,0.22)'], [0.45, 'rgba(0,0,0,0)'], [1, 'rgba(8,4,8,0.55)']]); X.fillRect(cx - w / 2, top, w, hgt);
      X.fillStyle = D.lgrad(X, 0, top, 0, top + 30, [[0, 'rgba(10,6,6,0.62)'], [1, 'rgba(10,6,6,0)']]); X.fillRect(cx - w / 2, top, w, 30);
    });
    for (let k = 1; k < 4; k++) rr(X, cx - w / 2 - 1, top + hgt * k / 4, w + 2, 2.2, 0.6, '#3a4348', OUT, 0.6);
    part(X, rrP(X, cx - w / 2 - 2.4, top - 5, w + 4.8, 6, 0.8), '#b0654c', cx - w / 2 - 2.4, top - 5, w + 4.8, 6, 1, 0.3, 0.4);
    D.ell(X, cx, top - 3.8, w / 2 - 0.4, 1.8, '#1a100c', null);
    for (let y = top + 8; y < baseY - 6; y += 7) D.line(X, [[cx + w / 2 - 3, y], [cx + w / 2 - 3, y + 3.5]], 'rgba(200,190,170,0.4)', 0.6); // ladder rungs
  }
  function plinth(X, r, x, w) { part(X, rrP(X, x - 1, -6, w + 2, 6, 0.8), '#8b8a84', x - 1, -6, w + 2, 6, 1, 0.22, 0.36); for (let xx = x + 8; xx < x + w; xx += 17 + r() * 8) D.line(X, [[xx, -5.6], [xx + r() * 2 - 1, -0.6]], 'rgba(30,28,24,0.4)', 0.5); }
  function cornice(X, x, w, fy) {
    part(X, rrP(X, x - 3, fy - 4, w + 6, 6.5, 1), '#b0654c', x - 3, fy - 4, w + 6, 6.5, 1.2, 0.3, 0.38);
    for (let xx = x; xx < x + w; xx += 7) D.line(X, [[xx, fy - 3.4], [xx, fy + 1.8]], 'rgba(40,16,10,0.4)', 0.5);
    rr(X, x - 4, fy + 2, w + 8, 2.6, 0.8, '#4a545a', OUT, 0.8); D.line(X, [[x - 3, fy + 2.5], [x + w + 3, fy + 2.5]], 'rgba(255,255,255,0.3)', 0.5);
  }
  function downpipe(X, px, fy) { pipe(X, [[px, fy + 3], [px, -4], [px + 3, -1]], 2.6, '#5d686e'); for (let y = fy + 12; y < -8; y += 22) rr(X, px - 2.4, y, 4.8, 1.8, 0.5, '#3a4348', OUT, 0.4); }

  // ---------------- roofs ----------------
  function flatRoof(X, r, x, w, d, fh) { // tar roof with parapet, gravel, puddles, a hatch and vent pipes
    const y0 = -d, y1 = -fh + 2;
    part(X, rrP(X, x - 3, y0 - 3, w + 6, y1 - y0 + 4, 2), '#4a4642', x - 3, y0, w, y1 - y0, 1.3, 0.12, 0.3);
    clip(X, x, y0, w, y1 - y0, () => {
      X.fillStyle = D.lgrad(X, x, y0, x + w, y1, [[0, '#5a5550'], [1, '#3d3a37']]); X.fillRect(x, y0, w, y1 - y0);
      for (let i = 0; i < w * (y1 - y0) / 60; i++) D.ell(X, x + r() * w, y0 + r() * (y1 - y0), 0.5 + r() * 1.2, 0.4 + r() * 0.7, `rgba(${r() < 0.5 ? '30,28,26' : '130,124,112'},0.35)`, null);
      for (let i = 0; i < 5; i++) { const px = x + 12 + r() * (w - 30), py = y0 + 14 + r() * (y1 - y0 - 30); D.ell(X, px, py, 8 + r() * 14, 3 + r() * 5, 'rgba(120,150,170,0.32)', null); D.ell(X, px - 2, py - 1, 4, 1.2, 'rgba(230,240,250,0.25)', null); }
      for (let i = 0; i < 6; i++) rr(X, x + r() * (w - 30), y0 + r() * (y1 - y0 - 14), 14 + r() * 18, 8 + r() * 8, 1, 'rgba(32,30,28,0.45)', null);
    });
    // parapet coping (front, back, sides)
    for (const [px, py, pw, ph] of [[x - 4, y0 - 5, w + 8, 5], [x - 4, y1 - 3, w + 8, 5], [x - 4, y0 - 4, 5, y1 - y0 + 4], [x + w - 1, y0 - 4, 5, y1 - y0 + 4]]) part(X, rrP(X, px, py, pw, ph, 1), '#a65a44', px, py, pw, ph, 1, 0.3, 0.38);
    // hatch, vent pipes
    rr(X, x + w * 0.62, y0 + 30, 22, 16, 1.4, '#5d686e', OUT, 1); rr(X, x + w * 0.62 + 2, y0 + 32, 18, 6, 1, '#7a858b', null); D.line(X, [[x + w * 0.62 + 4, y0 + 42], [x + w * 0.62 + 18, y0 + 42]], '#2c3338', 1);
    for (const [vx, vy] of [[x + w * 0.24, y0 + 40], [x + w * 0.4, y0 + 70]]) { D.ell(X, vx + 2, vy + 2, 5, 2, 'rgba(0,0,0,0.3)', null); rr(X, vx - 2.4, vy - 10, 4.8, 11, 1, '#6d777d', OUT, 0.8); rr(X, vx - 4, vy - 13, 8, 3.6, 1, '#454e53', OUT, 0.7); }
  }
  function sawRoof(X, r, x, w, d, fh, bands) { // sawtooth north-light roof, corrugated sheets and glazing strips (some broken, some glowing warm)
    const y0 = -d - 4, y1 = -fh + 4, bh = (y1 - y0) / bands;
    part(X, rrP(X, x - 5, y0, w + 10, y1 - y0, 2), '#757574', x, y0, w, y1 - y0, 1.3, 0.14, 0.4);
    for (let i = 0; i < bands; i++) {
      const y = y0 + i * bh;
      clip(X, x - 4, y, w + 8, bh, () => {
        X.fillStyle = D.lgrad(X, 0, y, 0, y + bh, [[0, '#948f88'], [0.55, '#7e7e7a'], [1, '#5f6264']]); X.fillRect(x - 4, y, w + 8, bh);
        for (let xx = x - 4; xx < x + w + 6; xx += 6.2) { X.fillStyle = 'rgba(255,255,255,0.10)'; X.fillRect(xx, y, 1.5, bh); X.fillStyle = 'rgba(10,14,18,0.22)'; X.fillRect(xx + 3.2, y, 1.6, bh); }
        const gy = y + 1.2, gh = Math.min(8, bh * 0.3);
        X.fillStyle = D.lgrad(X, 0, gy, 0, gy + gh, [[0, '#34505e'], [1, '#6a8c9a']]); X.fillRect(x + 6, gy, w - 12, gh);
        for (let xx = x + 6; xx < x + w - 6; xx += 30) { const k = r(); if (k < 0.12) { X.fillStyle = 'rgba(255,196,110,0.85)'; X.fillRect(xx + 1.4, gy + 0.4, 28.6, gh - 0.8); } else if (k < 0.24) { X.fillStyle = 'rgba(14,16,18,0.85)'; X.fillRect(xx + 1.4, gy + 0.4, 18 + r() * 10, gh - 0.8); } X.fillStyle = '#20262a'; X.fillRect(xx, gy, 1.4, gh); }
        X.fillStyle = 'rgba(255,255,255,0.26)'; for (let xx = x + 14; xx < x + w - 14; xx += 30) X.fillRect(xx, gy + 0.6, 11, 1.1);
        X.fillStyle = 'rgba(10,12,14,0.35)'; X.fillRect(x - 4, y + bh - 2, w + 8, 2);
      });
      D.line(X, [[x - 5, y + bh], [x + w + 5, y + bh]], OUT, 0.9);
    }
    for (let i = 0; i < w / 18; i++) { const ww = 12 + r() * 30, hh = 5 + r() * 9, px = x + r() * (w - ww), py = y0 + 8 + r() * (y1 - y0 - 18); rr(X, px, py, ww, hh, 1, rgba(r() < 0.5 ? '#8a4a2a' : '#6a3a22', 0.4), 'rgba(30,18,10,0.35)', 0.4); }
    rust(X, r, x, y0, w, y1 - y0, w / 5, 0.2);
    for (let i = 0; i < 8; i++) D.ell(X, x + r() * w, y0 + r() * (y1 - y0), 3 + r() * 6, 2 + r() * 3, rgba('#4f6a34', 0.6), null); // moss on the sheets
    for (const vx of [x + w * 0.16, x + w * 0.5, x + w * 0.78]) { const vy = y0 + bh * 2.4 + (vx % 3) * 6; D.ell(X, vx, vy + 3, 8, 3.2, 'rgba(0,0,0,0.3)', null); rr(X, vx - 3, vy - 6, 6, 9, 1, '#555d62', OUT, 0.8); D.ell(X, vx, vy - 9, 8, 6, '#9aa4aa', OUT, 0.9); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; D.line(X, [[vx + Math.cos(a), vy - 9 + Math.sin(a) * 0.8], [vx + Math.cos(a) * 7.4, vy - 9 + Math.sin(a) * 5.4]], 'rgba(40,46,50,0.7)', 0.6); } D.ell(X, vx - 2, vy - 11, 2.4, 1.2, 'rgba(255,255,255,0.4)', null); }
  }
  function ribRoof(X, r, x, w, d, fh) { // warehouse: low corrugated steel roof, ribs run front-to-back, one sheet missing
    const y0 = -d, y1 = -fh + 3;
    part(X, rrP(X, x - 4, y0 - 2, w + 8, y1 - y0 + 3, 2), '#6f7a7c', x, y0, w, y1 - y0, 1.3, 0.16, 0.36);
    clip(X, x - 3, y0 - 1, w + 6, y1 - y0 + 1, () => {
      for (let xx = x - 3; xx < x + w + 3; xx += 5) { X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(xx, y0, 1.4, y1 - y0); X.fillStyle = 'rgba(10,14,18,0.24)'; X.fillRect(xx + 2.6, y0, 1.4, y1 - y0); }
      for (let i = 0; i < 6; i++) { const sx = x + r() * (w - 20), sy = y0 + r() * (y1 - y0 - 30); X.fillStyle = rgba(r() < 0.5 ? '#8a4a2a' : '#7a5a3a', 0.45); X.fillRect(sx, sy, 15 + r() * 12, 20 + r() * 30); }
      const hx = x + w * 0.56, hy = y0 + (y1 - y0) * 0.36; X.fillStyle = '#16120e'; X.fillRect(hx, hy, 18, 34); for (let k = 0; k < 4; k++) { X.fillStyle = '#4a3a2a'; X.fillRect(hx - 1, hy + 4 + k * 8.4, 20, 2.2); } D.line(X, [[hx, hy], [hx + 18, hy], [hx + 18, hy + 34]], 'rgba(200,190,170,0.4)', 0.5);
      X.fillStyle = D.lgrad(X, x, 0, x + w, 0, [[0, 'rgba(255,236,200,0.14)'], [1, 'rgba(10,8,8,0.25)']]); X.fillRect(x - 3, y0, w + 6, y1 - y0);
    });
    for (let yy = y0 + 30; yy < y1; yy += 42) D.line(X, [[x - 3, yy], [x + w + 3, yy]], 'rgba(20,24,26,0.5)', 0.6);
  }

  // ---------------- the three buildings ----------------
  function boiler(X, r, P) {
    const W = P.w, x = -W / 2, fh = P.fh, fy = -fh;
    flatRoof(X, r, x, W, P.d, fh);
    bricks(X, r, x, fy, W, fh, '#924536'); part(X, rrP(X, x, fy, W, fh, 1), 'rgba(0,0,0,0)', x, fy, W, fh, 1.3, 0.05, 0.2);
    weather(X, r, x, fy, W, fh);
    for (const px of [x, x + W - 6]) { part(X, rrP(X, px, fy - 1, 6, fh + 1, 0.8), '#a65a44', px, fy - 1, 6, fh + 1, 1, 0.3, 0.36); }
    win(X, r, x + 40, fy + 16, 26, 44, { arch: 1, cols: 3, rows: 4, lit: 1, litK: 0.7, broken: 0.1 }); win(X, r, x + 100, fy + 16, 26, 44, { arch: 1, cols: 3, rows: 4, broken: 0.25 });
    // iron door with a little canopy, coal chute
    const dx = x + 70; rr(X, dx - 11, -40, 22, 40, 0.8, '#7c7a74', OUT, 1); rr(X, dx - 9, -38, 18, 38, 0.6, '#3c4a50', OUT, 0.8);
    for (const ry of [-34, -20, -8]) D.line(X, [[dx - 8, ry], [dx + 8, ry]], 'rgba(255,255,255,0.12)', 0.6); rust(X, r, dx - 9, -38, 18, 38, 18, 0.35); D.ell(X, dx + 5.6, -19, 1.2, 1.2, '#c9a24a', OUT, 0.4);
    X.fillStyle = 'rgba(0,0,0,0.3)'; X.beginPath(); X.moveTo(dx - 15, -42); X.lineTo(dx + 15, -42); X.lineTo(dx + 17, -36); X.lineTo(dx - 17, -36); X.fill(); rr(X, dx - 15, -45, 30, 3.4, 0.6, '#4a545a', OUT, 0.7);
    rr(X, x + 14, -16, 18, 12, 1, '#2a2622', OUT, 0.9); X.fillStyle = '#121010'; X.fillRect(x + 16, -14, 14, 6); D.line(X, [[x + 16, -11], [x + 30, -11]], 'rgba(255,255,255,0.15)', 0.5);
    plinth(X, r, x, W); cornice(X, x, W, fy);
    ivy(X, r, x + 14, -2, fh * 0.9, 26); ivy(X, r, x + W - 16, -2, fh * 0.55, 18);
    // fire-escape ladder on the side
    for (const lx of [x + W - 12, x + W - 4]) D.line(X, [[lx, fy - 14], [lx, -12]], '#2c3338', 1.1); for (let y = fy - 10; y < -12; y += 5.5) D.line(X, [[x + W - 12, y], [x + W - 4, y]], '#2c3338', 0.8);
    // big brick smokestack at the back of the roof
    chimney(X, r, x + 40, -P.d + 46, 30, 300);
    // gauge + valve wheel by the door
    D.ell(X, dx + 22, -30, 4, 4, '#d8d0b8', OUT, 0.8); D.line(X, [[dx + 22, -30], [dx + 24, -32.4]], '#7c2c22', 0.6); pipe(X, [[dx + 22, -26], [dx + 22, -6]], 2, '#6b747a');
    D.ell(X, dx + 34, -18, 5.4, 5.4, '#7c3228', OUT, 0.9); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; D.line(X, [[dx + 34 + Math.cos(a) * 4.8, -18 + Math.sin(a) * 4.8], [dx + 34 - Math.cos(a) * 4.8, -18 - Math.sin(a) * 4.8]], '#d8c8b8', 0.6); }
  }
  function hall(X, r, P, sign) {
    const W = P.w, x = -W / 2, fh = P.fh, fy = -fh, gx = FAC.GX - P.x, gw = FAC.GW, gh = FAC.GH;
    sawRoof(X, r, x, W, P.d, fh, 6);
    // two brick chimneys on the roof (smoke is a world effect)
    chimney(X, r, x + 70, -P.d + 70, 22, 130); chimney(X, r, x + 104, -P.d + 60, 16, 96);
    bricks(X, r, x, fy, W, fh); part(X, rrP(X, x, fy, W, fh, 1), 'rgba(0,0,0,0)', x, fy, W, fh, 1.4, 0.05, 0.2);
    weather(X, r, x, fy, W, fh);
    // pilasters
    const bays = [x, x + 98, x + 196, gx - gw / 2 - 22, gx + gw / 2 + 22, x + W - 196, x + W - 98, x + W];
    for (let i = 0; i < bays.length; i++) { const pw = 7, ex = i === 0 ? bays[i] : i === bays.length - 1 ? bays[i] - pw : bays[i] - pw / 2;
      part(X, rrP(X, ex, fy - 1, pw, fh + 1, 0.8), '#a65a44', ex, fy - 1, pw, fh + 1, 1, 0.3, 0.36); for (let y = fy + 2; y < -2; y += 5.2) D.line(X, [[ex + 0.6, y], [ex + pw - 0.6, y]], 'rgba(40,16,10,0.4)', 0.4); }
    // windows: two tall ones per side + a low row
    const wins = [[x + 49, 1], [x + 147, 0], [x + W - 147, 1], [x + W - 49, 0]];
    for (const [cx, lit] of wins) { win(X, r, cx, fy + 14, 58, 50, { cols: 5, rows: 4, lit, litK: 0.8, broken: lit ? 0.12 : 0.3 }); win(X, r, cx, fy + 76, 58, 16, { cols: 5, rows: 1, lit, broken: 0.2 }); }
    // ---- the gate opening: warm light and a glimpse of the hall behind the leaves ----
    const gtop = -gh;
    rr(X, gx - gw / 2 - 6, gtop - 6, gw + 12, gh + 6, 1.2, '#7c7a74', OUT, 1.3);
    clip(X, gx - gw / 2, gtop, gw, gh, () => {
      X.fillStyle = D.lgrad(X, 0, gtop, 0, 0, [[0, '#1a120c'], [0.55, '#3a2414'], [1, '#7a4a22']]); X.fillRect(gx - gw / 2, gtop, gw, gh);
      for (let k = -3; k <= 3; k++) D.line(X, [[gx + k * 9, gtop + gh * 0.55], [gx + k * 26, 0]], 'rgba(255,200,130,0.12)', 0.7); // floor lines
      for (const cxk of [-30, 30]) { X.fillStyle = 'rgba(14,10,8,0.8)'; X.fillRect(gx + cxk - 3, gtop, 6, gh * 0.62); }
      X.fillStyle = 'rgba(14,10,8,0.7)'; X.fillRect(gx - gw / 2, gtop + 10, gw, 3); // catwalk far away
      const g = X.createRadialGradient(gx + 8, -14, 2, gx + 8, -14, 60); g.addColorStop(0, 'rgba(255,190,100,0.85)'); g.addColorStop(0.4, 'rgba(255,140,60,0.35)'); g.addColorStop(1, 'rgba(255,120,40,0)'); X.fillStyle = g; X.fillRect(gx - gw / 2, gtop, gw, gh);
      for (const [px, h] of [[-10, 16], [24, 14]]) { X.fillStyle = 'rgba(16,10,8,0.75)'; X.beginPath(); X.ellipse(gx + px, -18 - h / 2, 2.6, 3, 0, 0, TAU); X.fill(); X.fillRect(gx + px - 3, -18 - h / 2 + 2, 6, h * 0.7); } // people by the fire
      X.fillStyle = 'rgba(0,0,0,0.35)'; X.fillRect(gx - gw / 2, gtop, gw, 6);
    });
    // track + rollers above the gate, hazard stripe on the threshold
    rr(X, gx - gw - 4, gtop - 5, gw * 2 + 8, 3.4, 0.8, '#3d474c', OUT, 0.8); for (let k = -3; k <= 3; k++) D.ell(X, gx + k * gw / 3, gtop - 3.3, 1.4, 1.4, '#7a858b', OUT, 0.4);
    clip(X, gx - gw / 2 - 6, -5, gw + 12, 5, () => { X.fillStyle = '#d8b01c'; X.fillRect(gx - gw / 2 - 6, -5, gw + 12, 5); X.fillStyle = '#1c1c1c'; for (let xx = gx - gw / 2 - 12; xx < gx + gw / 2 + 12; xx += 8) { X.beginPath(); X.moveTo(xx, 0); X.lineTo(xx + 4.2, 0); X.lineTo(xx + 8.2, -5); X.lineTo(xx + 4, -5); X.fill(); } });
    // lamp brackets either side of the gate (the glow itself is a world light)
    for (const sd of [-1, 1]) { const lx = gx + sd * (gw / 2 + 14); D.line(X, [[lx, gtop - 2], [lx, gtop - 12], [lx + sd * 7, gtop - 12]], '#2c3338', 1.2); rr(X, lx + sd * 7 - 4, gtop - 12, 8, 6, 1.5, '#ffd88a', OUT, 0.7); rr(X, lx + sd * 7 - 4.8, gtop - 13.6, 9.6, 2, 0.5, '#2c3338', OUT, 0.4); HD.glow(X, lx + sd * 7, gtop - 8, 10, '#ffcc7a', 0.5); }
    // stepped gable over the gate: round window + painted sign
    { const pw = 168, ptop = fy - 34, pc = gx;
      const G = [[pc - pw / 2, fy - 3], [pc - pw / 2, fy - 14], [pc - pw / 2 + 20, fy - 14], [pc - pw / 2 + 20, fy - 24], [pc - pw / 2 + 42, fy - 24], [pc - pw / 2 + 42, ptop], [pc + pw / 2 - 42, ptop], [pc + pw / 2 - 42, fy - 24], [pc + pw / 2 - 20, fy - 24], [pc + pw / 2 - 20, fy - 14], [pc + pw / 2, fy - 14], [pc + pw / 2, fy - 3]];
      part(X, poly(X, G), '#9c4c3a', pc - pw / 2, ptop, pw, 34, 1.3, 0.26, 0.44);
      X.save(); poly(X, G)(); X.clip(); bricks(X, r, pc - pw / 2, ptop, pw, 36); X.fillStyle = D.lgrad(X, pc - pw / 2, ptop, pc + pw / 2, fy, [[0, 'rgba(255,226,190,0.2)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(10,6,8,0.4)']]); X.fillRect(pc - pw / 2, ptop, pw, 40); X.restore();
      D.line(X, G.slice(1, -1), '#c4a890', 1.6); D.line(X, G.slice(1, -1), OUT, 0.4);
      // oculus
      D.ell(X, pc, ptop + 14, 11, 11, '#b98f78', OUT, 1); D.ell(X, pc, ptop + 14, 8.4, 8.4, '#ffd590', OUT, 0.7); HD.glow(X, pc, ptop + 14, 16, '#ffc070', 0.35);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; D.line(X, [[pc + Math.cos(a) * 8.4, ptop + 14 + Math.sin(a) * 8.4], [pc - Math.cos(a) * 8.4, ptop + 14 - Math.sin(a) * 8.4]], '#2c3338', 0.8); }
    }
    // sign plate across the facade above the gate
    { const sw = 128, sy = fy + 13, sx = gx - sw / 2;
      rr(X, sx, sy, sw, 15, 1.6, '#1f2a30', OUT, 1); rr(X, sx + 1.6, sy + 1.6, sw - 3.2, 11.8, 1, '#e3dcc2', 'rgba(20,20,20,0.6)', 0.4);
      X.save(); X.font = '700 9px ' + (typeof WFONT !== 'undefined' ? WFONT : 'sans-serif'); X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillStyle = '#8a2a20'; X.fillText(sign, gx, sy + 8, sw - 10); X.restore();
      rust(X, r, sx, sy, sw, 15, 16, 0.35); for (const bx of [sx + 3.4, sx + sw - 3.4]) D.ell(X, bx, sy + 7.5, 0.9, 0.9, '#aab4b8', OUT, 0.3);
      streak(X, sx + 12, sy + 15, 18, 2.4, 'rgba(110,50,22,0.4)'); streak(X, sx + sw - 30, sy + 15, 12, 2, 'rgba(110,50,22,0.35)'); }
    // pipes along the facade: a long horizontal run with a valve and an electrical box with cables
    pipe(X, [[x + 4, fy + 98], [gx - gw / 2 - 30, fy + 98], [gx - gw / 2 - 30, -6]], 3.2, '#7a5a3a');
    D.ell(X, gx - gw / 2 - 30, -30, 5.4, 5.4, '#7c3228', OUT, 0.9); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; D.line(X, [[gx - gw / 2 - 30 + Math.cos(a) * 4.8, -30 + Math.sin(a) * 4.8], [gx - gw / 2 - 30 - Math.cos(a) * 4.8, -30 - Math.sin(a) * 4.8]], '#d8c8b8', 0.6); }
    rr(X, gx + gw / 2 + 26, -52, 16, 20, 1.2, '#5d686e', OUT, 1); rr(X, gx + gw / 2 + 28, -50, 12, 4, 0.8, '#d8b01c', null); D.line(X, [[gx + gw / 2 + 31, -49], [gx + gw / 2 + 33, -46.6], [gx + gw / 2 + 31.4, -46.6], [gx + gw / 2 + 34, -44]], '#1c1c1c', 0.6);
    D.line(X, [[gx + gw / 2 + 34, -52], [gx + gw / 2 + 34, fy + 4]], '#1c1c1c', 0.9); // cable up to the cornice
    for (const px of [x + 3, x + W - 3]) downpipe(X, px, fy);
    plinth(X, r, x, W); cornice(X, x, W, fy);
    ivy(X, r, x + 180, -2, fh * 0.7, 30); ivy(X, r, x + W - 30, -2, fh * 0.5, 22);
    // graffiti-ish painted number on the left bay
    X.save(); X.globalAlpha = 0.55; X.font = '900 26px sans-serif'; X.fillStyle = '#e8e0c8'; X.textAlign = 'center'; X.fillText('7', x + 98, -12); X.restore();
  }
  function ware(X, r, P) {
    const W = P.w, x = -W / 2, fh = P.fh, fy = -fh;
    ribRoof(X, r, x, W, P.d, fh);
    // water tower standing behind the warehouse roof
    { const tx = x + W * 0.66, tb = -P.d + 40, tt = tb - 120;
      for (const lx of [-16, 16]) D.line(X, [[tx + lx * 0.6, tt + 34], [tx + lx, tb]], '#2c3338', 2.2); for (const lx of [-8, 8]) D.line(X, [[tx + lx * 0.5, tt + 34], [tx + lx * 0.9, tb - 4]], '#3a4348', 1.4);
      for (let y = tt + 50; y < tb - 4; y += 20) D.line(X, [[tx - 14, y], [tx + 14, y + 14]], 'rgba(30,34,38,0.8)', 0.7);
      part(X, rrP(X, tx - 20, tt, 40, 36, 6), '#6d777d', tx - 20, tt, 40, 36, 1.3, 0.35, 0.5); for (let xx = tx - 18; xx < tx + 18; xx += 5) D.line(X, [[xx, tt + 2], [xx, tt + 34]], 'rgba(20,24,28,0.3)', 0.6);
      rust(X, r, tx - 20, tt, 40, 36, 20, 0.45); X.fillStyle = '#4a545a'; X.beginPath(); X.moveTo(tx - 22, tt + 2); X.lineTo(tx, tt - 12); X.lineTo(tx + 22, tt + 2); X.closePath(); X.fill(); X.strokeStyle = OUT; X.lineWidth = 1; X.stroke();
      rr(X, tx - 22, tt + 33, 44, 3, 0.6, '#3a4348', OUT, 0.7); for (let k = -2; k <= 2; k++) D.line(X, [[tx + k * 10, tt + 33], [tx + k * 10, tt + 29]], '#3a4348', 0.6); }
    // corrugated walls, faded teal paint
    part(X, rrP(X, x, fy, W, fh, 1), '#5f7d7a', x, fy, W, fh, 1.3, 0.2, 0.4);
    clip(X, x, fy, W, fh, () => {
      for (let xx = x; xx < x + W; xx += 4.4) { X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(xx, fy, 1.2, fh); X.fillStyle = 'rgba(10,14,18,0.22)'; X.fillRect(xx + 2.2, fy, 1.3, fh); }
      for (let i = 0; i < 9; i++) { const sx = x + r() * W, sy = fy + r() * fh * 0.4; streak(X, sx, sy, 20 + r() * 40, 2 + r() * 5, 'rgba(130,60,24,0.5)'); }
      rust(X, r, x, fy, W, fh, 40, 0.32);
      X.fillStyle = D.lgrad(X, x, fy, x + W, 0, [[0, 'rgba(255,236,200,0.16)'], [1, 'rgba(10,8,8,0.3)']]); X.fillRect(x, fy, W, fh);
      X.fillStyle = 'rgba(232,224,200,0.5)'; X.font = '900 22px sans-serif'; X.textAlign = 'center'; X.fillText('3', x + 18, fy + 30);
    });
    // roller shutter half up, warm light under it
    const sx = x + 24, sw = 66, sh = 56, st = -sh - 22;
    rr(X, sx - 3, st - 4, sw + 6, sh + 26, 1, '#3d474c', OUT, 1);
    X.fillStyle = D.lgrad(X, 0, st + sh * 0.55, 0, -22, [[0, '#3a2414'], [1, '#c07a34']]); X.fillRect(sx, st + sh * 0.55, sw, sh * 0.45);
    HD.glow(X, sx + sw / 2, -24, 34, '#ffb060', 0.5);
    clip(X, sx, st, sw, sh * 0.55, () => { X.fillStyle = '#8a9298'; X.fillRect(sx, st, sw, sh); for (let y = st; y < st + sh; y += 3.2) { X.fillStyle = 'rgba(20,24,28,0.35)'; X.fillRect(sx, y + 2.2, sw, 1); } rust(X, r, sx, st, sw, sh * 0.55, 18, 0.4); });
    rr(X, sx - 1, st + sh * 0.55 - 1.6, sw + 2, 3.2, 0.6, '#5d686e', OUT, 0.6); rr(X, sx - 4, st - 8, sw + 8, 6, 1.6, '#4a545a', OUT, 0.9);
    // loading dock: concrete platform with a yellow edge, rubber bumpers, steps, pallets and crates
    part(X, rrP(X, x + 4, -22, W - 8, 22, 1), '#8a8880', x + 4, -22, W - 8, 22, 1.2, 0.3, 0.4); D.line(X, [[x + 5, -21], [x + W - 5, -21]], 'rgba(255,255,255,0.35)', 0.6);
    rr(X, x + 2, -23.6, W - 4, 2.6, 0.6, '#d8b01c', OUT, 0.6); for (const bx of [sx + 8, sx + sw - 12]) rr(X, bx, -18, 5, 9, 1, '#1c1c1c', OUT, 0.5);
    for (let k = 0; k < 3; k++) rr(X, x + W - 24 + k * 0, -16 + k * 6, 20, 5, 0.6, '#9a9890', OUT, 0.6);
    for (const [cx2, cw, ch2, c] of [[x + 16, 14, 12, '#9a7040'], [x + 30, 12, 9, '#876034'], [x + 22, 10, 8, '#a07a46']]) { const cy2 = cx2 === x + 22 ? -22 - 12 - ch2 : -22 - ch2; part(X, rrP(X, cx2 - cw / 2, cy2, cw, ch2, 0.8), c, cx2 - cw / 2, cy2, cw, ch2, 1, 0.3, 0.4); D.line(X, [[cx2 - cw / 2 + 1, cy2 + ch2 / 2], [cx2 + cw / 2 - 1, cy2 + ch2 / 2]], 'rgba(30,16,8,0.5)', 0.5); }
    // awning over the dock
    X.fillStyle = 'rgba(0,0,0,0.25)'; X.beginPath(); X.moveTo(x + 4, fy + 10); X.lineTo(x + W - 4, fy + 10); X.lineTo(x + W, fy + 20); X.lineTo(x, fy + 20); X.fill();
    rr(X, x - 2, fy + 6, W + 4, 4.6, 0.8, '#6d777d', OUT, 0.9); for (let xx = x; xx < x + W; xx += 5) D.line(X, [[xx, fy + 6.6], [xx, fy + 10]], 'rgba(20,24,28,0.35)', 0.5);
    rr(X, x - 3, fy - 3, W + 6, 4, 0.8, '#4a545a', OUT, 0.8); downpipe(X, x + W - 3, fy);
    ivy(X, r, x + W - 10, -22, fh * 0.6, 20);
  }
  const DRAW = { boiler, hall, ware };
  function bakePart(P, sign) {
    const top = P.id === 'boiler' ? 300 + P.d - 40 : P.id === 'ware' ? P.d + 90 : P.d + 80, pad = 40;
    const CW = P.w + pad * 2, CH = top + 40, AX = CW / 2, AY = CH - 26;
    const [cv, X] = mkCanvas(Math.ceil(CW * K), Math.ceil(CH * K)); X.scale(K, K); X.translate(AX, AY);
    DRAW[P.id](X, R.make(70 + P.w), P, sign);
    // dark rim like the rest of the HD props, reads against grass at phone zoom
    const [c3, x3] = mkCanvas(cv.width, cv.height); const rim = 1.1 * K;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x3.drawImage(cv, Math.cos(a) * rim, Math.sin(a) * rim); }
    x3.globalCompositeOperation = 'source-in'; x3.fillStyle = 'rgba(16,12,10,0.85)'; x3.fillRect(0, 0, c3.width, c3.height);
    x3.globalCompositeOperation = 'source-over'; x3.drawImage(cv, 0, 0);
    return { c: c3, w: c3.width / K, h: c3.height / K, ax: AX, ay: AY, top };
  }
  // sliding gate leaf (anchor = bottom centre), sd = -1 left leaf, +1 right leaf
  function bakeLeaf(sd) {
    const lw = FAC.GW / 2 + 2, gh = FAC.GH, k = 3, r = R.make(sd > 0 ? 5 : 6);
    const [cv, X] = mkCanvas(Math.ceil((lw + 4) * k), Math.ceil((gh + 4) * k)); X.scale(k, k); X.translate(2, 2);
    part(X, rrP(X, 0, 0, lw, gh, 0.8), sd < 0 ? '#5b6e77' : '#506169', 0, 0, lw, gh, 1.2, 0.25, 0.4);
    clip(X, 0.6, 0.6, lw - 1.2, gh - 1.2, () => {
      for (let x = 2; x < lw - 1; x += 3.6) { X.fillStyle = 'rgba(255,255,255,0.08)'; X.fillRect(x, 1, 1, gh - 2); X.fillStyle = 'rgba(0,0,0,0.22)'; X.fillRect(x + 1.6, 1, 1, gh - 2); }
      X.fillStyle = 'rgba(130,60,24,0.5)'; for (let i = 0; i < 30; i++) X.fillRect(1 + r() * (lw - 2), 1 + r() * (gh - 8), 1 + r() * 4, 1.4 + r() * 7);
      rust(X, r, 0, 0, lw, gh, 36, 0.32);
      X.fillStyle = '#d8b01c'; X.fillRect(0, gh - 8, lw, 7); X.fillStyle = '#1c1c1c'; for (let x = -8; x < lw + 8; x += 8) { X.beginPath(); X.moveTo(x, gh - 1); X.lineTo(x + 4.2, gh - 1); X.lineTo(x + 8.2, gh - 8); X.lineTo(x + 4, gh - 8); X.fill(); }
      X.fillStyle = D.lgrad(X, 0, 0, lw, 0, [[0, 'rgba(255,236,200,0.12)'], [1, 'rgba(0,0,0,0.2)']]); X.fillRect(0, 0, lw, gh);
    });
    D.line(X, [[2, 3], [lw - 2, gh - 12]], 'rgba(18,22,26,0.7)', 1.6); D.line(X, [[lw - 2, 3], [2, gh - 12]], 'rgba(18,22,26,0.7)', 1.6);
    rr(X, 0, gh * 0.45, lw, 2.4, 0.5, '#3a4348', OUT, 0.5);
    for (const ry of [4, gh * 0.46, gh - 12]) for (const rx of [3, lw - 3]) D.ell(X, rx, ry, 0.9, 0.9, '#aab4b8', OUT, 0.3);
    const hx = sd < 0 ? lw - 5 : 5; rr(X, hx - 1.2, gh * 0.5 - 6, 2.4, 12, 0.8, '#c9ccd0', OUT, 0.5);
    return { c: cv, w: cv.width / k, h: cv.height / k, ax: lw / 2 + 2, ay: gh + 2 };
  }
  // ---------- ground apron in front of and around the compound: cracked concrete, oil, weeds, rails, a manhole ----------
  function bakeApron() {
    const Wd = FAC.W + 240, Ht = 300, k = 1.6, r = R.make(91);
    const [cv, X] = mkCanvas(Math.ceil(Wd * k), Math.ceil(Ht * k)); X.scale(k, k);
    X.save(); X.beginPath(); X.roundRect(10, 8, Wd - 20, Ht - 16, 40); X.clip();
    X.fillStyle = D.lgrad(X, 0, 0, 0, Ht, [[0, '#6d6c66'], [1, '#807f78']]); X.fillRect(0, 0, Wd, Ht);
    for (let x = 20; x < Wd; x += 50) D.line(X, [[x, 8], [x + r.range(-2, 2), Ht - 8]], 'rgba(30,28,24,0.26)', 0.8); for (let y = 30; y < Ht; y += 50) D.line(X, [[10, y], [Wd - 10, y]], 'rgba(30,28,24,0.26)', 0.8);
    for (let i = 0; i < 160; i++) D.ell(X, r.range(10, Wd - 10), r.range(8, Ht - 8), r.range(4, 22), r.range(2, 8), `rgba(${r() < 0.5 ? '30,26,22' : '120,118,108'},${r.range(0.05, 0.15)})`, null);
    for (let i = 0; i < 12; i++) D.ell(X, r.range(40, Wd - 40), r.range(30, Ht - 20), r.range(8, 24), r.range(3, 8), 'rgba(14,12,10,0.32)', null); // oil
    for (let i = 0; i < 4; i++) { const px = r.range(60, Wd - 60), py = r.range(60, Ht - 30); D.ell(X, px, py, r.range(14, 26), r.range(4, 7), 'rgba(110,140,160,0.35)', null); D.ell(X, px - 4, py - 1, 6, 1.2, 'rgba(230,240,250,0.3)', null); } // puddles
    for (let i = 0; i < 18; i++) { let x = r.range(20, Wd - 20), y = r.range(12, Ht - 12); const pts = [[x, y]]; for (let q = 0; q < 7; q++) { x += r.range(-10, 10); y += r.range(-7, 7); pts.push([x, y]); } D.line(X, pts, 'rgba(14,12,10,0.42)', 0.6); for (const [qx, qy] of pts) if (r() < 0.5) D.ell(X, qx, qy, r.range(1, 3), r.range(0.6, 1.5), rgba('#5a7a3a', 0.85), null); }
    // tyre marks curving to the dock
    for (const off of [0, 9]) { X.strokeStyle = 'rgba(20,18,16,0.22)'; X.lineWidth = 3.2; X.beginPath(); X.moveTo(Wd / 2 + 120 + off, Ht - 10); X.quadraticCurveTo(Wd / 2 + 200 + off, 120, Wd / 2 + 300 + off, 64); X.stroke(); }
    // narrow-gauge rails running out of the dock to the right edge
    for (const ry of [70, 80]) { D.line(X, [[Wd / 2 + 290, ry], [Wd - 4, ry + 6]], '#5a4a3e', 1.6); D.line(X, [[Wd / 2 + 290, ry - 0.6], [Wd - 4, ry + 5.4]], 'rgba(220,200,180,0.35)', 0.5); }
    for (let x = Wd / 2 + 292; x < Wd - 6; x += 8) X.fillStyle = '#4a3a2a', X.fillRect(x, 66 + (x - Wd / 2 - 290) * 0.03, 3, 18);
    // manhole + drain grate
    D.ell(X, Wd / 2 - 160, 140, 10, 5, '#4a4a46', OUT, 0.8); for (let k2 = -2; k2 <= 2; k2++) D.line(X, [[Wd / 2 - 168, 140 + k2 * 1.6], [Wd / 2 - 152, 140 + k2 * 1.6]], 'rgba(20,20,20,0.5)', 0.5);
    rr(X, Wd / 2 + 60, 46, 16, 8, 0.6, '#2a2a28', OUT, 0.6); for (let k2 = 0; k2 < 6; k2++) D.line(X, [[Wd / 2 + 62 + k2 * 2.4, 47], [Wd / 2 + 62 + k2 * 2.4, 53]], '#6a6a64', 0.5);
    // painted bay lines and a walkway to the gate
    X.fillStyle = 'rgba(216,176,28,0.5)'; for (let i = 0; i < 8; i++) X.fillRect(Wd / 2 - 330 + i * 22, 70, 3, 26);
    const gX = Wd / 2 + FAC.GX; for (let y = 30; y < Ht - 30; y += 18) { X.fillRect(gX - 46, y, 3, 9); X.fillRect(gX + 43, y, 3, 9); }
    for (let i = 0; i < Wd / 3; i++) { const x = r.range(10, Wd - 10), y = r.range(8, Ht - 8); D.ell(X, x, y, r.range(0.6, 1.8), r.range(0.4, 1.2), `rgba(${r() < 0.5 ? '150,140,120' : '40,36,30'},0.5)`, null); } // gravel
    X.restore();
    // ragged grassy edge
    for (let i = 0; i < 220; i++) { const a = r() * TAU, ex = Wd / 2 + Math.cos(a) * (Wd / 2 - 14), ey = Ht / 2 + Math.sin(a) * (Ht / 2 - 10); D.ell(X, ex, ey, r.range(3, 9), r.range(2, 5), rgba(r() < 0.5 ? '#4f6a34' : '#5e7a3a', 0.85), null); }
    return { c: cv, w: Wd, h: Ht, ax: Wd / 2, ay: 40 };
  }
  // chain-link fence panel (vertical run = side view is a few posts; we only use front runs, w units wide)
  function bakeFence(w, seed, sag) {
    const k = 3, h = 34, r = R.make(seed), [cv, X] = mkCanvas(Math.ceil((w + 6) * k), Math.ceil((h + 8) * k)); X.scale(k, k); X.translate(3, h + 4);
    X.fillStyle = 'rgba(0,0,0,0.2)'; X.fillRect(0, -1.5, w, 3);
    X.save(); X.beginPath(); X.moveTo(0, -h + 4); X.quadraticCurveTo(w / 2, -h + 4 + sag, w, -h + 4); X.lineTo(w, 0); X.lineTo(0, 0); X.closePath(); X.clip();
    X.strokeStyle = 'rgba(150,160,166,0.55)'; X.lineWidth = 0.45; for (let x = -h; x < w + h; x += 3.4) { X.beginPath(); X.moveTo(x, 0); X.lineTo(x + h, -h); X.stroke(); X.beginPath(); X.moveTo(x, -h); X.lineTo(x + h, 0); X.stroke(); }
    X.restore();
    D.line(X, [[0, -h + 4], [w / 2, -h + 4 + sag * 0.5], [w, -h + 4]], '#7a858b', 0.9);
    for (const px of [0, w / 2, w]) { rr(X, px - 1.6, -h, 3.2, h, 0.6, '#9a9890', OUT, 0.6); D.line(X, [[px - 1, -h], [px + 4, -h - 3]], '#3a4348', 0.7); }
    for (let x = 0; x < w; x += 2.6) D.line(X, [[x, -h - 1.6 + Math.sin(x) * 0.6], [x + 1.3, -h - 2.6]], '#5a6268', 0.5); // barbed wire
    for (let i = 0; i < w / 4; i++) D.ell(X, r() * w, -r() * 5, 1.6 + r() * 3, 1 + r() * 2.4, rgba(r() < 0.5 ? '#3f6a2e' : '#5a7a3a', 0.9), null); // weeds at the foot
    return { c: cv, w: w + 6, h: h + 8, ax: 3, ay: h + 4 };
  }
  let _parts = null, _partsSign = '', _apr = null, _leaves = null, _fences = null;
  FAC.part = (id) => { const sign = T('fqSign'); if (!_parts || _partsSign !== sign) { _parts = {}; _partsSign = sign; } const P = FAC.parts.find(p => p.id === id); return _parts[id] || (_parts[id] = bakePart(P, sign)); };
  FAC.apron = () => _apr || (_apr = (() => { // three slices, each culled on its own like a house-sized decal
    const a = bakeApron(), k = a.c.width / a.w, n = 3, sw = a.w / n, out = [];
    for (let i = 0; i < n; i++) { const [c, x] = mkCanvas(Math.ceil(sw * k), a.c.height); x.drawImage(a.c, -Math.floor(i * sw * k), 0); out.push({ c, w: c.width / k, h: a.h, ax: sw / 2, ay: a.ay }); }
    return out; })());
  FAC.leaves = () => _leaves || (_leaves = [bakeLeaf(-1), bakeLeaf(1)]);
  FAC.fence = (i) => (_fences || (_fences = [bakeFence(80, 3, 4), bakeFence(80, 4, 7), bakeFence(60, 5, 2)]))[i % 3];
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
  // ---- v1.18.7 props: columns, pendant lamps, sleeping bags, supplies, the leader's dais, a cooking tripod ----
  function column() { return HD.lazy(30, 130, 15, 124, (X) => { // riveted steel I-beam column with a hazard-striped foot guard
    ao(X, 0, 0.4, 10, 0.4);
    HD.rbox(X, -6, -122, 12, 122, 0.8, '#5d6a72', { lw: 1.1, li: 0.4, dk: 0.45 }); HD.rbox(X, -2, -122, 4, 122, 0.4, '#4a565d', { lw: 0.5 });
    for (let y = -116; y < -12; y += 12) for (const sx of [-4.4, 4.4]) D.ell(X, sx, y, 0.7, 0.7, '#aab4b8', OUT, 0.25);
    HD.rbox(X, -9, -126, 18, 5, 0.8, '#4a545a', { lw: 0.9, li: 0.3 });
    X.save(); X.beginPath(); X.rect(-7.5, -16, 15, 14); X.clip(); X.fillStyle = YEL; X.fillRect(-7.5, -16, 15, 14); X.fillStyle = '#1c1c1c'; for (let y = -22; y < 0; y += 6) { X.beginPath(); X.moveTo(-8, y); X.lineTo(8, y + 8); X.lineTo(8, y + 11); X.lineTo(-8, y + 3); X.fill(); } X.restore();
    D.rr(X, -7.5, -16, 15, 14, 0.6, null, OUT, 0.8);
    for (let i = 0; i < 6; i++) D.ell(X, (i % 2 ? 3 : -3), -30 - i * 15, 1.6, 2.6, 'rgba(120,56,24,0.45)', null);
  }); }
  function pendant() { return HD.lazy(36, 120, 18, 112, (X) => { // pendant lamp hanging from the roof truss; anchor = the floor spot under it
    D.line(X, [[0, -112], [0, -74]], '#20262a', 0.8);
    HD.poly(X, [[-9, -64], [9, -64], [5, -73], [-5, -73]], '#4f6a5a', { lw: 0.9, li: 0.5 });
    D.ell(X, 0, -64, 9, 2.2, '#ffe6b0', OUT, 0.5); HD.glow(X, 0, -62, 16, '#ffd28a', 0.55);
    X.fillStyle = 'rgba(255,220,150,0.10)'; X.beginPath(); X.moveTo(-8, -63); X.lineTo(8, -63); X.lineTo(17, -4); X.lineTo(-17, -4); X.closePath(); X.fill();
  }); }
  function sleepingBag(c, seed) { return HD.lazy(46, 24, 23, 12, (X) => {
    const r = R.make(seed); ao(X, 0, 2, 20, 0.25);
    HD.rbox(X, -20, -8, 40, 17, 7, c, { lw: 1, li: 0.35, dk: 0.4 });
    for (let x = -12; x < 18; x += 6) D.line(X, [[x, -7], [x + r.range(-1, 1), 8]], 'rgba(0,0,0,0.2)', 0.7);
    HD.rbox(X, -20, -8, 13, 17, 6, shade(c, 0.2), { lw: 0.8, li: 0.4 }); // folded top
    HD.rbox(X, -27, -5, 9, 11, 3, '#d8cdb0', { lw: 0.8, li: 0.4 }); // pillow
  }); }
  function supplies() { return HD.lazy(60, 56, 30, 50, (X) => { // sacks, cans, water jugs, a medical box
    ao(X, 0, 0.5, 26);
    for (const [x, y, c] of [[-14, -2, '#b8a47a'], [2, -2, '#a8946a'], [-6, -14, '#c2ae84']]) { HD.blob(X, [[x - 9, y], [x - 8, y - 11], [x, y - 13], [x + 8, y - 11], [x + 9, y]], c, { lw: 1, li: 0.35, dk: 0.35 }); D.line(X, [[x - 3, y - 12], [x + 3, y - 12]], 'rgba(60,40,20,0.6)', 0.8); }
    for (const [x, y] of [[14, -2], [20, -2], [17, -10]]) { HD.rbox(X, x - 3, y - 7, 6, 7, 1, '#9aa4aa', { lw: 0.7, li: 0.5 }); X.fillStyle = '#c84a2a'; X.fillRect(x - 3, y - 5.2, 6, 2.4); }
    HD.rbox(X, 4, -30, 14, 12, 2, '#5a8ac0', { lw: 0.9, li: 0.5 }); HD.rbox(X, 8, -33, 5, 3.4, 1, '#3a5a80', { lw: 0.6 });
    HD.rbox(X, -22, -30, 16, 11, 1.2, '#e8e2d0', { lw: 0.9, li: 0.4 }); X.fillStyle = '#c83a32'; X.fillRect(-15.8, -28, 2.6, 7); X.fillRect(-18.4, -25.8, 7.8, 2.6);
  }); }
  function rail() { return HD.lazy(184, 40, 92, 34, (X) => { // back railing of the dais: steel posts, rail, two little banners
    for (let x = -84; x <= 84; x += 28) HD.rbox(X, x - 1.4, -24, 2.8, 24, 0.6, '#4a545a', { lw: 0.8, li: 0.4 });
    HD.rbox(X, -86, -26, 172, 3.2, 1.2, '#6d777d', { lw: 0.9, li: 0.5 }); HD.rbox(X, -86, -13, 172, 2.2, 1, '#5d686e', { lw: 0.7, li: 0.4 });
    for (const sx of [-56, 56]) { HD.poly(X, [[sx - 9, -26], [sx + 9, -26], [sx + 9, -8], [sx, -3], [sx - 9, -8]], '#8a2a24', { lw: 0.9, li: 0.35 }); D.ell(X, sx, -16, 3.6, 3.6, '#e8c060', OUT, 0.5); }
  }); }
  function dais() { return HD.lazy(184, 92, 92, 70, (X) => { // raised steel deck (top plate + front face + steps); drawn as a floor decal
    X.fillStyle = 'rgba(0,0,0,0.35)'; X.beginPath(); X.ellipse(0, 14, 92, 10, 0, 0, TAU); X.fill();
    HD.rbox(X, -86, -66, 172, 66, 3, '#6a747a', { lw: 1.2, li: 0.35, dk: 0.3 });
    X.save(); X.beginPath(); X.rect(-84, -64, 168, 62); X.clip(); for (let y = -64; y < 0; y += 6) for (let x = -84 + ((y / 6) & 1) * 3; x < 84; x += 6) { D.line(X, [[x, y + 1], [x + 3, y + 4]], 'rgba(255,255,255,0.12)', 0.6); } X.restore();
    HD.rbox(X, -86, 0, 172, 10, 1.2, '#3e474c', { lw: 1.1, li: 0.15 }); for (let x = -80; x < 86; x += 14) D.ell(X, x, 5, 0.8, 0.8, '#9aa4aa', null);
    X.save(); X.beginPath(); X.rect(-86, 8, 172, 3); X.clip(); X.fillStyle = YEL; X.fillRect(-86, 8, 172, 3); X.restore();
    for (let k = 0; k < 2; k++) HD.rbox(X, -22 - k * 3, 10 + k * 6, 44 + k * 6, 6, 1, k ? '#5a646a' : '#646e74', { lw: 0.9, li: 0.35 }); // steps
    // warm carpet runner on the deck
    HD.rbox(X, -30, -60, 60, 56, 3, '#7a2a22', { lw: 0.8, li: 0.25 }); X.strokeStyle = 'rgba(232,192,96,0.7)'; X.lineWidth = 0.9; X.strokeRect(-26, -56, 52, 48);
  }); }
  function glowRing() { return HD.lazy(60, 30, 30, 15, (X) => { // faint golden ring under the leader
    X.strokeStyle = 'rgba(255,214,120,0.55)'; X.lineWidth = 1.4; X.beginPath(); X.ellipse(0, 0, 18, 6.5, 0, 0, TAU); X.stroke();
    X.strokeStyle = 'rgba(255,214,120,0.25)'; X.lineWidth = 3.4; X.beginPath(); X.ellipse(0, 0, 21, 8, 0, 0, TAU); X.stroke();
  }); }
  function tripod() { return HD.lazy(36, 44, 18, 38, (X) => { // cooking pot hanging over the fire
    for (const [a, b] of [[-14, -2], [14, -2], [2, 2]]) D.line(X, [[0, -34], [a, b]], '#2c3338', 1.4);
    D.line(X, [[0, -34], [0, -22]], '#5a5a56', 0.6); HD.rbox(X, -7, -22, 14, 10, 4, '#3a3a38', { lw: 1, li: 0.4 }); D.ell(X, 0, -21.6, 7, 1.8, '#6a5a3a', OUT, 0.5);
  }); }
  function bake() { try { ENV.fcPress = press(); ENV.fcLathe = lathe(); ENV.fcConveyor = conveyor(); ENV.fcPallets = pallets(); ENV.fcLamp = lamp();
    ENV.fcColumn = column(); ENV.fcPendant = pendant(); ENV.fcBags = [sleepingBag('#3a6a8a', 1), sleepingBag('#8a5a2a', 2), sleepingBag('#5a7a3a', 3)]; ENV.fcSupplies = supplies(); ENV.fcRail = rail(); ENV.fcDais = dais(); ENV.fcRing = glowRing(); ENV.fcTripod = tripod();
  } catch (e) { console.warn('factory props', e); } }
  if (typeof bakeAllEnv === 'function') { const prev = bakeAllEnv; bakeAllEnv = function () { const r = prev.apply(this, arguments); bake(); return r; }; }

  // hall: W x H, back wall height BW, front gap half-width DG. Concrete floor with lanes and oil, brick back wall with tall windows,
  // a catwalk along it, posters, pipes; side walls seen from above.
  FAC.hall = (W, H, BW, DG) => {
    const K = 1.4, [cv, X] = mkCanvas(Math.ceil(W * K), Math.ceil(H * K)); X.scale(K, K); const r = R.make(31);
    X.fillStyle = '#6c6b66'; X.fillRect(0, 0, W, H);
    for (let y = BW; y < H; y += 40) for (let x = 0; x < W; x += 40) { const odd = ((x / 40 | 0) + (y / 40 | 0)) & 1; X.fillStyle = odd ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)'; X.fillRect(x, y, 40, 40); }
    for (let x = 0; x < W; x += 40) D.line(X, [[x, BW], [x, H]], 'rgba(20,18,14,0.26)', 0.7); for (let y = BW; y < H; y += 40) D.line(X, [[0, y], [W, y]], 'rgba(20,18,14,0.26)', 0.7);
    for (let i = 0; i < 200; i++) D.ell(X, r.range(10, W - 10), r.range(BW + 4, H - 10), r.range(5, 26), r.range(3, 10), `rgba(${r() < 0.5 ? '24,20,16' : '150,146,134'},${r.range(0.05, 0.14)})`, null);
    for (let i = 0; i < 16; i++) D.ell(X, r.range(40, W - 40), r.range(BW + 30, H - 30), r.range(10, 28), r.range(4, 9), 'rgba(12,10,8,0.32)', null);
    for (let i = 0; i < 26; i++) { let x = r.range(20, W - 20), y = r.range(BW + 10, H - 10); const pts = [[x, y]]; for (let q = 0; q < 6; q++) { x += r.range(-10, 10); y += r.range(-7, 7); pts.push([x, y]); } D.line(X, pts, 'rgba(14,12,10,0.4)', 0.6); }
    // painted walkway from the gate to the dais, a safety rectangle around the machines, bay numbers
    X.fillStyle = 'rgba(216,176,28,0.55)'; for (let y = H - 16; y > 236; y -= 22) { X.fillRect(W / 2 - 46, y, 3, 11); X.fillRect(W / 2 + 43, y, 3, 11); }
    X.strokeStyle = 'rgba(216,176,28,0.5)'; X.lineWidth = 2.2; X.setLineDash([8, 6]); X.strokeRect(28, BW + 30, 290, 290); X.strokeRect(W - 330, H - 210, 160, 130); X.setLineDash([]);
    X.fillStyle = 'rgba(230,220,190,0.25)'; X.font = '900 28px sans-serif'; X.textAlign = 'center'; X.fillText('A1', 70, H - 40); X.fillText('B2', W - 70, BW + 60);
    // back wall: brick, tall steel windows, posters, pipes, a catwalk with railing
    X.fillStyle = '#8f4636'; X.fillRect(0, 0, W, BW);
    for (let row = 0, y = 0; y < BW; row++, y += 3.9) { const off = (row % 2) * 4.3; for (let x = -off; x < W; x += 8.6) { X.fillStyle = mix('#97493a', r() < 0.5 ? '#c27a56' : '#5a2a22', 0.1 + r() * 0.22); X.fillRect(x + 0.35, y + 0.3, 7.9, 3.3); } X.fillStyle = 'rgba(210,184,150,0.28)'; X.fillRect(0, y + 3.4, W, 0.5); }
    X.fillStyle = D.lgrad(X, 0, 0, 0, BW, [[0, 'rgba(10,6,6,0.55)'], [0.35, 'rgba(10,6,6,0.05)'], [1, 'rgba(10,6,6,0.3)']]); X.fillRect(0, 0, W, BW);
    for (const wx of [W * 0.12, W * 0.34, W * 0.66, W * 0.88]) { const ww = 74, wh = 44, wy = 6;
      rrFill(X, wx - ww / 2 - 3, wy - 3, ww + 6, wh + 7, '#b98f78'); rrFill(X, wx - ww / 2, wy, ww, wh, '#2a3238');
      for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const px = wx - ww / 2 + i * ww / 6, py = wy + j * wh / 4, br = r() < 0.12; X.fillStyle = br ? '#141a1e' : D.lgrad(X, 0, py, 0, py + wh / 4, [[0, '#a9c8d8'], [1, '#6a90a6']]); X.fillRect(px + 0.8, py + 0.8, ww / 6 - 1.6, wh / 4 - 1.6); }
      X.fillStyle = 'rgba(255,248,220,0.2)'; X.beginPath(); X.moveTo(wx - ww / 2, wy); X.lineTo(wx - ww / 2 + 24, wy); X.lineTo(wx - ww / 2 + 4, wy + wh); X.lineTo(wx - ww / 2, wy + wh); X.fill(); }
    // posters (textless, so no translation needed): gear, flame, a sun over a factory
    const poster = (px, py, bg, f) => { X.save(); X.translate(px, py); X.rotate((r() - 0.5) * 0.06); rrFill(X, -11, -14, 22, 28, bg); X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(-10, -13, 20, 6); f(); D.line(X, [[-11, 10], [-6, 14]], 'rgba(0,0,0,0.3)', 0.6); X.restore(); };
    poster(W * 0.23, 30, '#c8a040', () => { D.ell(X, 0, 0, 7, 7, '#3a2a1a', null); D.ell(X, 0, 0, 3, 3, '#c8a040', null); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; X.fillStyle = '#3a2a1a'; X.fillRect(Math.cos(a) * 7 - 1.5, Math.sin(a) * 7 - 1.5, 3, 3); } });
    poster(W * 0.5 - 70, 28, '#8a2a24', () => { D.blob(X, [[-5, 8], [-6, 0], [0, -9], [6, 0], [5, 8]], '#f0a030', null); D.blob(X, [[-2, 8], [-3, 3], [0, -2], [3, 3], [2, 8]], '#ffe08a', null); });
    poster(W * 0.5 + 70, 28, '#2a4a6a', () => { D.ell(X, 0, -3, 6, 6, '#f0c050', null); X.fillStyle = '#1a1a1a'; X.fillRect(-9, 2, 18, 9); X.fillRect(-7, -4, 3, 7); X.fillRect(3, -6, 3, 9); });
    poster(W * 0.77, 30, '#d8d0b8', () => { X.fillStyle = '#8a2a24'; X.fillRect(-8, -9, 16, 3); X.fillRect(-8, -3, 12, 2); X.fillRect(-8, 1, 14, 2); X.fillRect(-8, 5, 9, 2); });
    // catwalk on brackets along the wall
    X.fillStyle = 'rgba(0,0,0,0.3)'; X.fillRect(0, BW - 14, W, 16);
    X.fillStyle = '#4a545a'; X.fillRect(0, BW - 22, W, 9); for (let x = 0; x < W; x += 5) { X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(x, BW - 22, 2, 9); }
    D.line(X, [[0, BW - 22], [W, BW - 22]], OUT, 0.8); D.line(X, [[0, BW - 13], [W, BW - 13]], OUT, 0.8);
    for (let x = 12; x < W; x += 36) { D.line(X, [[x, BW - 13], [x, BW - 32]], '#3a4348', 1.2); D.line(X, [[x, BW - 13], [x + 10, BW - 4]], '#2c3338', 1); }
    D.line(X, [[0, BW - 32], [W, BW - 32]], '#6d777d', 1.4); D.line(X, [[0, BW - 27], [W, BW - 27]], '#5d686e', 0.8);
    for (const py of [BW - 6, BW - 2]) { X.fillStyle = py < BW - 4 ? '#5d686e' : '#7a5a3a'; X.fillRect(0, py, W, 3); X.fillStyle = 'rgba(255,255,255,0.25)'; X.fillRect(0, py, W, 0.8); }
    X.fillStyle = 'rgba(0,0,0,0.42)'; X.fillRect(0, BW, W, 4); X.fillStyle = 'rgba(0,0,0,0.2)'; X.fillRect(0, BW + 4, W, 8);
    // side walls (seen from above) + front wall with the wide gate gap
    const T = 12;
    for (const [x, y, w, h] of [[0, 0, T, H], [W - T, 0, T, H], [0, H - T, W / 2 - DG, T], [W / 2 + DG, H - T, W / 2 - DG, T]]) { X.fillStyle = '#2a1c18'; X.fillRect(x, y, w, h); X.fillStyle = '#8a4636'; X.fillRect(x + 2, y + 2, w - 4, h - 4); X.fillStyle = 'rgba(0,0,0,0.22)'; if (w === T) X.fillRect(x + (x ? 0 : T - 3), y, 3, h); }
    for (const [x, y, w, h] of [[0, 0, T, H], [W - T, 0, T, H]]) for (let yy = y + 4; yy < y + h; yy += 4) D.line(X, [[x + 2, yy], [x + w - 2, yy]], 'rgba(30,12,8,0.4)', 0.4);
    rrFill(X, W / 2 - DG, H - 14, DG * 2, 14, '#5a5a56'); X.fillStyle = '#d8b01c'; X.fillRect(W / 2 - DG, H - 14, DG * 2, 2.2); X.fillStyle = 'rgba(255,255,255,0.12)'; X.fillRect(W / 2 - DG, H - 11, DG * 2, 1.5);
    return cv;
  };
  function rrFill(X, x, y, w, h, c) { D.rr(X, x, y, w, h, 1, c, OUT, 0.8); }
})();
