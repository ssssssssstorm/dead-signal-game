'use strict';
// ===== Ground painter: one canvas per chunk (GS px per unit). Low-res colour field (biomes, shores, water) upscaled with smoothing,
// then painterly layers: blotches, grass blades, flowers, leaf litter, roads with bridges, village paths, gardens, clearings. =====
const GS = 2;
const GCOL = { gA: hex2rgb('#3f5a2e'), gB: hex2rgb('#5a6e34'), gC: hex2rgb('#34502e'), gD: hex2rgb('#6b7038'), fF: hex2rgb('#33382a'), rk: hex2rgb('#5a5850'), au: hex2rgb('#6a6634'), mud: hex2rgb('#5a4a34'), wet: hex2rgb('#3e3628'), sh: hex2rgb('#2c5070'), dp: hex2rgb('#122650') };
let BLOT = null;
function blotSprites() { if (BLOT) return BLOT; BLOT = ['rgba(110,130,60,', 'rgba(20,40,20,', 'rgba(120,100,60,'].map(c0 => { const [c, x] = mkCanvas(64, 64); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, c0 + '1)'); g.addColorStop(1, c0 + '0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; }); return BLOT; }
function paintChunk(c) {
  const X0 = c.x, Y0 = c.y, N = CG + 1, WF = c.WF;
  const [g, ctx] = mkCanvas(CS * GS, CS * GS);
  // 1) colour field at 4 units/px (128x128) — biome sampled on a 16-unit grid and interpolated
  const B = 33, BC = 7, BM = new Float32Array(B * B * BC);
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const wx = X0 + i * 16, wy = Y0 + j * 16, b = biome(wx, wy), o = (j * B + i) * BC; BM[o] = b.forest; BM[o + 1] = b.rocky; BM[o + 2] = b.autumn; BM[o + 3] = b.dry; BM[o + 4] = b.m; BM[o + 5] = vnoise(wx / 150, wy / 150, 1); BM[o + 6] = vnoise(wx / 40, wy / 40, 7); }
  const [lc, lx] = mkCanvas(CG, CG), id = lx.createImageData(CG, CG), d = id.data, col = [0, 0, 0], V = new Float32Array(BC);
  const mixc = (t, k) => { col[0] += (t[0] - col[0]) * k; col[1] += (t[1] - col[1]) * k; col[2] += (t[2] - col[2]) * k; };
  let hs = (hsh(c.cx, c.cy, 41) * 4294967295) >>> 0;
  for (let y = 0; y < CG; y++) for (let x = 0; x < CG; x++) {
    const fx = (x * 4 + 2) / 16, fy = (y * 4 + 2) / 16, ix = Math.min(B - 2, fx | 0), iy = Math.min(B - 2, fy | 0), u = fx - ix, v = fy - iy;
    const o00 = (iy * B + ix) * BC, o10 = o00 + BC, o01 = o00 + B * BC, o11 = o01 + BC, w00 = (1 - u) * (1 - v), w10 = u * (1 - v), w01 = (1 - u) * v, w11 = u * v;
    for (let k = 0; k < BC; k++) V[k] = BM[o00 + k] * w00 + BM[o10 + k] * w10 + BM[o01 + k] * w01 + BM[o11 + k] * w11;
    const forest = V[0], rocky = V[1], autumn = V[2], dry = V[3], n1 = V[5], n2 = V[6];
    hs = (hs * 1664525 + 1013904223) >>> 0; const n3 = hs / 4294967296;
    col[0] = lerp(GCOL.gA[0], GCOL.gB[0], n1); col[1] = lerp(GCOL.gA[1], GCOL.gB[1], n1); col[2] = lerp(GCOL.gA[2], GCOL.gB[2], n1);
    mixc(GCOL.gD, clamp((n2 - 0.55) * 3, 0, 1) * 0.6 + dry * 0.35); mixc(GCOL.gC, clamp((0.45 - n2) * 3, 0, 1) * 0.6);
    mixc(GCOL.au, autumn * 0.5); mixc(GCOL.fF, forest * (0.55 + 0.25 * n1)); mixc(GCOL.rk, rocky * (0.5 + 0.3 * n2));
    const i0 = y * N + x, wv = (WF[i0] + WF[i0 + 1] + WF[i0 + N] + WF[i0 + N + 1]) * 0.25;
    if (wv > -0.04) { const k = 1 - (-Math.min(0, wv) / 0.04); mixc(GCOL.mud, smooth(clamp(k * 1.6, 0, 1)) * 0.85); mixc(GCOL.wet, smooth(clamp((k - 0.6) * 2.5, 0, 1)) * 0.8);
      if (wv > -0.004) { const kw = clamp(wv / 0.09, 0, 1), a = smooth(clamp((wv + 0.004) / 0.008, 0, 1)); mixc([lerp(GCOL.sh[0], GCOL.dp[0], kw), lerp(GCOL.sh[1], GCOL.dp[1], kw), lerp(GCOL.sh[2], GCOL.dp[2], kw)], a); } }
    const jt = (n3 - 0.5) * 7 * (wv > 0 ? 0.3 : 1), o = (y * CG + x) * 4; d[o] = col[0] + jt; d[o + 1] = col[1] + jt; d[o + 2] = col[2] + jt * 0.6; d[o + 3] = 255;
  }
  lx.putImageData(id, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(lc, 0, 0, CS * GS, CS * GS);
  ctx.save(); ctx.scale(GS, GS); ctx.translate(-X0, -Y0);
  const r = R.make((hsh(c.cx, c.cy, 98) * 1e9) | 0), land = (x, y, m = -0.03) => c.wAt(x, y) < m;
  // 2) soft blotches
  const BL = blotSprites(); for (let i = 0; i < 70; i++) { const x = X0 + r() * CS, y = Y0 + r() * CS, rad = r.range(10, 44); if (!land(x, y)) continue; ctx.globalAlpha = r.range(0.08, 0.14); ctx.drawImage(BL[r() < 0.5 ? 0 : r() < 0.7 ? 1 : 2], x - rad, y - rad, rad * 2, rad * 2); } ctx.globalAlpha = 1;
  // 3) shore pebbles
  for (let i = 0; i < 160; i++) { const x = X0 + r() * CS, y = Y0 + r() * CS, v = c.wAt(x, y); if (v < -0.03 || v > -0.004) continue; D.ell(ctx, x, y, r.range(0.8, 2.6), r.range(0.6, 1.8), r() < 0.5 ? '#7a746a' : '#5e5a52', 'rgba(20,16,12,0.7)', 0.4); }
  // water: inner shore shadow + bright rim (drawn as dots along the 0 contour)
  for (let i = 0; i < 1400; i++) { const x = X0 + r() * CS, y = Y0 + r() * CS, v = c.wAt(x, y); if (v < 0.0 || v > 0.012) continue; ctx.fillStyle = v < 0.004 ? 'rgba(122,160,196,0.35)' : 'rgba(10,20,30,0.25)'; ctx.fillRect(x - 1.2, y - 0.6, 2.4, 1.2); }
  for (const p of c.paint) if (p.k === 'garden' || p.k === 'clearing' || p.k === 'apronRock') paintFeature(ctx, p, r);
  // 4) roads
  paintRoads(ctx, c, r);
  for (const p of c.paint) if (p.k === 'vpaths') paintVillagePaths(ctx, p.V, r, c);
  for (const p of c.paint) if (p.k === 'apron') { const b = p.b; ctx.fillStyle = 'rgba(10,14,8,0.35)'; ctx.beginPath(); ctx.roundRect(b.x - 6, b.y - 4, b.w + 12, b.h + 10, 8); ctx.fill(); }
  // 5) grass blades, batched by colour
  const blades = [['rgba(110,140,64,0.55)', []], ['rgba(28,44,22,0.5)', []], ['rgba(140,150,80,0.45)', []], ['rgba(60,90,40,0.6)', []]];
  const nearRoad = roadDist(X0 + CS / 2, Y0 + CS / 2) < CS;
  for (let i = 0; i < 4200; i++) { const x = X0 + r() * CS, y = Y0 + r() * CS; if (!land(x, y, -0.02)) continue; if (nearRoad && roadDist(x, y) < ROAD_HW + 4) continue; if (c.noGrass && c.noGrass(x, y)) continue;
    const n = vnoise(x / 30, y / 30, 9); if (r() > 0.35 + n * 0.8) continue; const b = blades[r() < 0.5 ? (n > 0.5 ? 0 : 3) : (r() < 0.6 ? 1 : 2)][1]; const h = r.range(1.5, 3.5), lean = r.range(-1.2, 1.2); b.push(x, y, x + lean, y - h); }
  ctx.lineCap = 'round'; ctx.lineWidth = 0.7; for (const [cl, arr] of blades) { ctx.beginPath(); for (let i = 0; i < arr.length; i += 4) { ctx.moveTo(arr[i], arr[i + 1]); ctx.lineTo(arr[i + 2], arr[i + 3]); } ctx.strokeStyle = cl; ctx.stroke(); }
  // 6) flower clusters
  for (let k = 0; k < 7; k++) { const cx = X0 + r() * CS, cy = Y0 + r() * CS; if (!land(cx, cy, -0.05) || roadDist(cx, cy) < ROAD_HW + 10) continue; const cl = r.pick(['#e8e0d0', '#e8c84a', '#b88ad8', '#e87a6a']); for (let i = 0; i < 9; i++) { const x = cx + r.range(-12, 12), y = cy + r.range(-8, 8); D.line(ctx, [[x, y + 2], [x, y]], 'rgba(40,70,30,0.8)', 0.5); D.ell(ctx, x, y, 0.9, 0.9, cl, null); } }
  // 7) leaf litter / needles under trees (one path per colour)
  const lit = new Map(); const addL = (cl, x, y, rx, ry) => { let a = lit.get(cl); if (!a) lit.set(cl, a = []); a.push(x, y, rx, ry); };
  for (const t of c.trees) { if (roadDist(t.x, t.y) < ROAD_HW + 30) continue; if (t.kind === 'pine') { for (let i = 0; i < 14; i++) addL('rgba(90,60,30,0.35)', t.x + r.range(-22, 22), t.y + r.range(-8, 10), r.range(1, 2.5), 0.6); continue; } for (let i = 0; i < 26; i++) { const a = r() * TAU, dd = Math.sqrt(r()) * 32; addL(rgba(t.leaf[1 + (i % 3)], 0.8), t.x + Math.cos(a) * dd, t.y + Math.sin(a) * dd * 0.6, 1.2, 0.8); } }
  for (const [cl, a] of lit) { ctx.beginPath(); for (let i = 0; i < a.length; i += 4) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.ellipse(a[i], a[i + 1], a[i + 2], a[i + 3], 0, 0, TAU); } ctx.fillStyle = cl; ctx.fill(); }
  ctx.restore();
  c.ground = g;
  if (!SMOOTH && typeof pixelGround === 'function') c.ground = pixelGround(g);
  delete c.paint;
}
function roadLines(c) { // polylines of road centre-lines crossing this chunk (+ margin)
  const X0 = c.x, Y0 = c.y, out = [], m = 60;
  for (let j = Math.round((Y0 - 400) / RS); j <= Math.round((Y0 + CS + 400) / RS); j++) { let run = null; for (let x = X0 - m; x <= X0 + CS + m; x += 8) { const y = hRoadY(j, x); const ok = hRoadAt(j, x) && y > Y0 - m && y < Y0 + CS + m; if (ok) { if (!run) out.push(run = []); run.push([x, y]); } else run = null; } }
  for (let i = Math.round((X0 - 400) / RS); i <= Math.round((X0 + CS + 400) / RS); i++) { let run = null; for (let y = Y0 - m; y <= Y0 + CS + m; y += 8) { const x = vRoadX(i, y); const ok = vRoadAt(i, y) && x > X0 - m && x < X0 + CS + m; if (ok) { if (!run) out.push(run = []); run.push([x, y]); } else run = null; } }
  return out.filter(l => l.length > 1);
}
function paintRoads(ctx, c, r) {
  const lines = roadLines(c); if (!lines.length) return;
  const stroke = (w, cl) => { ctx.lineCap = 'butt'; ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = cl; ctx.beginPath(); for (const l of lines) { ctx.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]); } ctx.stroke(); };
  stroke(ROAD_HW * 2 + 20, 'rgba(80,74,52,0.5)'); stroke(ROAD_HW * 2 + 8, '#5a5648'); stroke(ROAD_HW * 2, '#3c3d40');
  // bridges where the road crosses water
  for (const l of lines) for (let i = 0; i < l.length - 1; i++) { const [x, y] = l[i], [x2, y2] = l[i + 1]; if (waterRaw(x, y) <= 0.0) continue; const a = Math.atan2(y2 - y, x2 - x); ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = '#6e5234'; ctx.fillRect(-0.5, -ROAD_HW - 4, 9, ROAD_HW * 2 + 8); ctx.fillStyle = 'rgba(30,18,10,0.6)'; ctx.fillRect(3.6, -ROAD_HW - 4, 0.9, ROAD_HW * 2 + 8); ctx.fillRect(7.6, -ROAD_HW - 4, 0.9, ROAD_HW * 2 + 8);
    ctx.fillStyle = '#4a3220'; ctx.fillRect(-0.5, -ROAD_HW - 7, 9, 3.4); ctx.fillRect(-0.5, ROAD_HW + 3.6, 9, 3.4); ctx.restore(); }
  // cracks, patches, faded centre dashes (clipped to asphalt)
  for (const l of lines) for (let i = 0; i < l.length - 1; i += 2) { const [x, y] = l[i], [x2, y2] = l[i + 1]; if (waterRaw(x, y) > 0) continue; const a = Math.atan2(y2 - y, x2 - x), nx = -Math.sin(a), ny = Math.cos(a);
    for (let k = 0; k < 3; k++) { const o = r.range(-ROAD_HW + 2, ROAD_HW - 2); D.ell(ctx, x + nx * o, y + ny * o, r.range(1, 6), r.range(0.5, 2.5), r() < 0.5 ? 'rgba(80,80,84,0.35)' : 'rgba(20,20,24,0.3)', null); }
    if (r() < 0.06) { const o = r.range(-ROAD_HW + 8, ROAD_HW - 8); let px = x + nx * o, py = y + ny * o; ctx.beginPath(); ctx.moveTo(px, py); for (let k = 0; k < 7; k++) { px += r.range(-6, 6); py += r.range(-4, 4); ctx.lineTo(px, py); } ctx.strokeStyle = 'rgba(14,14,16,0.7)'; ctx.lineWidth = r.range(0.4, 0.9); ctx.stroke(); }
    if (i % 8 === 0 && r() < 0.75) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = `rgba(210,180,80,${r.range(0.3, 0.55)})`; ctx.fillRect(0, -1.3, 30, 2.6); ctx.restore(); }
    for (const sd of [-1, 1]) if (r() < 0.9) { const o = sd * r.range(ROAD_HW - 2, ROAD_HW + 6); D.ell(ctx, x + nx * o, y + ny * o, r.range(1, 3.5), r.range(0.8, 2), r() < 0.5 ? 'rgba(50,50,52,0.9)' : 'rgba(70,90,40,0.8)', null); }
    if (r() < 0.15) for (let k = 0; k < 4; k++) { const o = r.range(-ROAD_HW, ROAD_HW); D.line(ctx, [[x + nx * o + k, y + ny * o], [x + nx * o + k + r.range(-1, 1), y + ny * o - r.range(2, 4)]], 'rgba(80,110,50,0.8)', 0.6); }
  }
}
function paintVillagePaths(ctx, V, r, c) {
  // every path leaves a door / the camp / the garden gate and runs straight to the nearest road edge (no paths over the asphalt)
  const toRoad = (x, y) => { let best = null, bd = 1e9; const j0 = Math.round(y / RS), i0 = Math.round(x / RS);
    for (let j = j0 - 1; j <= j0 + 1; j++) if (hRoadAt(j, x)) { const ry = hRoadY(j, x), d = Math.abs(y - ry); if (d < bd) { bd = d; best = [x, ry + Math.sign(y - ry) * (ROAD_HW - 6)]; } }
    for (let i = i0 - 1; i <= i0 + 1; i++) if (vRoadAt(i, y)) { const rx = vRoadX(i, y), d = Math.abs(x - rx); if (d < bd) { bd = d; best = [rx + Math.sign(x - rx) * (ROAD_HW - 6), y]; } }
    return bd < 700 ? best : null; };
  const path = (pts0) => { const e = pts0[pts0.length - 1], t = toRoad(e[0], e[1]); return t ? pts0.concat([t]) : pts0; };
  const pts = V.buildings.map(b => path([[b.x + b.door, b.y + b.h + 4], [b.x + b.door, b.y + b.h + 30]]));
  if (V.camp) pts.push(path([[V.camp.x, V.camp.y + 40]])); if (V.farm) pts.push(path([[V.farm.x + 90, V.farm.y - 10]]), path([[V.farm.x + V.farm.w / 2, V.farm.y + V.farm.h + 20]]));
  const sp = (w, cl) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = cl; ctx.beginPath(); for (const p of pts) { ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); } ctx.stroke(); };
  sp(30, 'rgba(62,66,40,0.35)'); sp(22, 'rgba(84,74,52,0.55)'); sp(16, '#6c5c46'); sp(8, 'rgba(126,108,82,0.5)');
  for (const p of pts) for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len; for (let u = 0; u < len; u += 4) { const t = u / len, x = lerp(ax, bx, t), y = lerp(ay, by, t); if (x < c.x - 20 || x > c.x + CS + 20 || y < c.y - 20 || y > c.y + CS + 20) continue;
    for (const sd of [-1, 1]) if (r() < 0.7) { const off = 8 + r.range(-3, 3); D.ell(ctx, x + nx * off * sd, y + ny * off * sd, r.range(2, 4), r.range(1.4, 2.6), r() < 0.5 ? 'rgba(66,86,40,0.75)' : 'rgba(84,98,46,0.6)', null); }
    if (r() < 0.3) D.ell(ctx, x + nx * r.range(-5, 5), y + ny * r.range(-5, 5), r.range(0.6, 1.4), r.range(0.5, 1), r() < 0.5 ? '#9a8a74' : '#5a4a3a', 'rgba(30,20,14,0.6)', 0.4); } }
  c.noGrass = (x, y) => { for (const p of pts) for (let i = 0; i < p.length - 1; i++) if (distSeg(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]) < 10) return true; return false; };
}
function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay; const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
function paintFeature(ctx, p, r) {
  if (p.k === 'garden') { const F = p.G; ctx.fillStyle = '#4a3624'; ctx.beginPath(); ctx.roundRect(F.x + 8, F.y + 14, F.w - 16, F.h - 22, 6); ctx.fill();
    for (let row = 0; row < 3; row++) { D.rr(ctx, F.x + 14, F.y + 30 + row * 32, F.w - 28, 14, 5, '#5e4430', null); D.line(ctx, [[F.x + 16, F.y + 40 + row * 32], [F.x + F.w - 16, F.y + 40 + row * 32]], 'rgba(30,20,12,0.6)', 1.2); }
    const P = p.P; if (P) { ctx.fillStyle = D.rgrad(ctx, P.x + P.w / 2, P.y + P.h / 2, 10, 100, [[0, 'rgba(90,70,44,0.85)'], [1, 'rgba(90,70,44,0)']]); ctx.fillRect(P.x - 20, P.y - 20, P.w + 40, P.h + 40);
    for (let i = 0; i < 50; i++) D.ell(ctx, P.x + r() * P.w, P.y + r() * P.h, r.range(1, 3), 0.8, 'rgba(210,180,90,0.5)', null); } }
  else if (p.k === 'clearing') { ctx.fillStyle = D.rgrad(ctx, p.x, p.y, 4, p.rx, [[0, 'rgba(104,88,64,0.95)'], [0.7, 'rgba(96,82,58,0.6)'], [1, 'rgba(90,80,56,0)']]); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, p.ry / p.rx); ctx.translate(-p.x, -p.y); ctx.fillRect(p.x - p.rx, p.y - p.rx, p.rx * 2, p.rx * 2); ctx.restore();
    for (let i = 0; i < 40; i++) { const a = r() * TAU, dd = Math.sqrt(r()) * p.rx * 0.9; D.ell(ctx, p.x + Math.cos(a) * dd, p.y + Math.sin(a) * dd * p.ry / p.rx, r.range(0.6, 1.6), r.range(0.5, 1), r() < 0.5 ? '#9a8a74' : '#4a3e30', null); }
    if (p.burn) { const rad = 34; ctx.fillStyle = D.rgrad(ctx, p.x, p.y, 2, rad, [[0, 'rgba(26,18,12,0.75)'], [0.6, 'rgba(50,36,24,0.35)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2); } }
  else if (p.k === 'apronRock') { ctx.fillStyle = D.rgrad(ctx, p.x, p.y + 10, 10, 130, [[0, 'rgba(60,56,50,0.85)'], [1, 'rgba(60,56,50,0)']]); ctx.fillRect(p.x - 140, p.y - 120, 280, 260);
    for (let i = 0; i < 110; i++) { const a = r() * TAU, dd = r() * 100; D.ell(ctx, p.x + Math.cos(a) * dd, p.y + 30 + Math.sin(a) * dd * 0.6, r.range(0.8, 2.4), r.range(0.6, 1.6), r() < 0.5 ? '#6a6660' : '#4a4642', 'rgba(20,16,14,0.6)', 0.4); } }
}
