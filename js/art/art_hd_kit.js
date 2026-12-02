'use strict';
// ===== HD creature kit (v1.18 art pass) =====
// Shared drawing helpers so creatures, vehicles and props match the smooth humans: dark outline, base colour, light from the
// top-left, shade to the bottom-right, crisp highlights, cartoon eyes. Sprites are baked lazily and trimmed (less memory on phones).
const HD = {};
(() => {
  const bbox = (pts) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; } return [x0, y0, Math.max(0.5, x1 - x0), Math.max(0.5, y1 - y0)]; };
  HD.bbox = bbox;
  const o0 = {};
  // smooth shaded shape through points
  HD.blob = (X, pts, col, o = o0) => { const b = bbox(pts); part(X, spoly(X, pts), col, b[0], b[1], b[2], b[3], o.lw === undefined ? 1.1 : o.lw, o.li === undefined ? 0.26 : o.li, o.dk === undefined ? 0.4 : o.dk); };
  // straight-edged shaded shape
  HD.poly = (X, pts, col, o = o0) => { const b = bbox(pts); part(X, poly(X, pts), col, b[0], b[1], b[2], b[3], o.lw === undefined ? 1.1 : o.lw, o.li === undefined ? 0.26 : o.li, o.dk === undefined ? 0.4 : o.dk); };
  HD.oval = (X, x, y, rx, ry, col, o = o0) => part(X, ellP(X, x, y, rx, ry, o.rot || 0), col, x - rx, y - ry, rx * 2, ry * 2, o.lw === undefined ? 1.1 : o.lw, o.li === undefined ? 0.28 : o.li, o.dk === undefined ? 0.4 : o.dk);
  HD.rbox = (X, x, y, w, h, r, col, o = o0) => part(X, rrP(X, x, y, w, h, r), col, x, y, w, h, o.lw === undefined ? 1.1 : o.lw, o.li === undefined ? 0.24 : o.li, o.dk === undefined ? 0.38 : o.dk);
  // flat (no outline) smooth fill: markings, bellies, glints
  HD.fill = (X, pts, col) => { D.curve(X, pts); X.fillStyle = col; X.fill(); };
  HD.pfill = (X, pts, col) => { X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]); X.closePath(); X.fillStyle = col; X.fill(); };
  // draw fn() clipped to a smooth shape (markings that must stay inside a body part)
  HD.clipTo = (X, pts, fn) => { X.save(); D.curve(X, pts); X.clip(); fn(); X.restore(); };
  HD.clipOval = (X, x, y, rx, ry, fn) => { X.save(); X.beginPath(); X.ellipse(x, y, rx, ry, 0, 0, TAU); X.clip(); fn(); X.restore(); };
  // open curve through points (quadratic smoothing)
  HD.curve = (X, pts, col, lw, cap = 'round') => {
    X.beginPath(); X.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 2) X.lineTo(pts[1][0], pts[1][1]);
    else { for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; X.quadraticCurveTo(pts[i][0], pts[i][1], i === pts.length - 2 ? pts[i + 1][0] : mx, i === pts.length - 2 ? pts[i + 1][1] : my); } }
    X.strokeStyle = col; X.lineWidth = lw; X.lineCap = cap; X.lineJoin = 'round'; X.stroke();
  };
  HD.hi = (X, pts, lw = 0.7, a = 0.38) => HD.curve(X, pts, `rgba(255,248,226,${a})`, lw);
  HD.lo = (X, pts, lw = 0.7, a = 0.3) => HD.curve(X, pts, `rgba(20,10,24,${a})`, lw);
  HD.ink = (X, pts, lw = 0.5, a = 0.85) => HD.curve(X, pts, a >= 1 ? OUT : rgba(OUT, a), lw);
  // tapered tube outline (limbs, tails, necks): pts = spine, ws = full width at each point
  HD.tube = (pts, ws) => {
    const n = pts.length, L = [], Rr = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const w = ws[Math.min(i, ws.length - 1)] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Rr.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    const e = pts[n - 1], e0 = pts[n - 2], s = pts[0], s1 = pts[1];
    const ed = Math.hypot(e[0] - e0[0], e[1] - e0[1]) || 1, sd = Math.hypot(s[0] - s1[0], s[1] - s1[1]) || 1;
    const we = ws[Math.min(n - 1, ws.length - 1)] * 0.42, w0 = ws[0] * 0.42;
    return [...L, [e[0] + (e[0] - e0[0]) / ed * we, e[1] + (e[1] - e0[1]) / ed * we], ...Rr.reverse(), [s[0] + (s[0] - s1[0]) / sd * w0, s[1] + (s[1] - s1[1]) / sd * w0]];
  };
  HD.limb = (X, pts, ws, col, o = o0) => HD.blob(X, HD.tube(pts, ws), col, o);
  // two-bone limb from root with angles (0 = straight down, + = toward +x); returns [knee, foot]
  HD.leg2 = (root, l1, a1, l2, a2) => { const k = [root[0] + Math.sin(a1) * l1, root[1] + Math.cos(a1) * l1]; return [k, [k[0] + Math.sin(a2) * l2, k[1] + Math.cos(a2) * l2]]; };
  // cartoon eye: sclera, iris, pupil, two glints, upper lid line
  HD.eye = (X, x, y, rx, ry, iris, o = o0) => {
    const lw = o.lw === undefined ? 0.55 : o.lw;
    D.ell(X, x, y, rx, ry, o.sclera || '#f8f2e4', OUT, lw);
    if (iris) { const ix = x + (o.look || 0) * rx * 0.3; D.ell(X, ix, y + ry * 0.08, rx * (o.ir || 0.62), ry * (o.ir || 0.66), iris, null); D.ell(X, ix, y + ry * 0.12, rx * (o.pr || 0.3), ry * (o.slit ? 0.62 : o.pr || 0.34), o.pupil || '#120c0c', null); }
    D.ell(X, x - rx * 0.28, y - ry * 0.3, rx * 0.24, ry * 0.22, '#ffffff', null); D.ell(X, x + rx * 0.3, y + ry * 0.35, rx * 0.1, ry * 0.1, 'rgba(255,255,255,0.75)', null);
    if (o.lid) { X.save(); X.beginPath(); X.ellipse(x, y, rx, ry, 0, 0, TAU); X.clip(); D.rr(X, x - rx - 1, y - ry - 1, rx * 2 + 2, ry * o.lid + 1, 0, o.lidCol || 'rgba(0,0,0,0.35)', null); X.restore(); }
    if (o.brow !== false) HD.curve(X, [[x - rx * 1.05, y - ry * 0.35], [x, y - ry * 1.25], [x + rx * 1.05, y - ry * 0.35]], OUT, lw * 1.1);
  };
  // glowing eye (monsters, aliens): soft halo + bright core
  HD.glowEye = (X, x, y, rx, ry, col, o = o0) => {
    const g = X.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry) * 2.4); g.addColorStop(0, rgba(col, 0.55)); g.addColorStop(1, rgba(col, 0));
    X.fillStyle = g; X.beginPath(); X.ellipse(x, y, rx * 2.4, ry * 2.4, 0, 0, TAU); X.fill();
    D.ell(X, x, y, rx, ry, o.dark || '#100808', OUT, o.lw === undefined ? 0.5 : o.lw, o.rot || 0); D.ell(X, x, y, rx * 0.68, ry * 0.68, col, null, 0, o.rot || 0); D.ell(X, x - rx * 0.22, y - ry * 0.25, rx * 0.26, ry * 0.26, '#fffbe8', null);
  };
  HD.glow = (X, x, y, r, col, a = 0.45) => { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); };
  // contact occlusion under a foot / wheel (in addition to the renderer's body shadow)
  HD.ao = (X, x, y, rx, a = 0.32) => { const g = X.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, `rgba(10,8,6,${a})`); g.addColorStop(1, 'rgba(10,8,6,0)'); X.fillStyle = g; X.beginPath(); X.ellipse(x, y, rx, rx * 0.38, 0, 0, TAU); X.fill(); };
  // ---------- lazy trimmed sprites ----------
  // frame object with enumerable getters (renderer's Object.assign copies work), painted on first use and trimmed to content
  HD.RIM = 0.45; // in sprite units
  HD.lazy = (W, H, ax, ay, draw) => {
    let st = null; const s = {};
    const ensure = () => {
      if (st) return st; const K = SB; const [cv, x] = mkCanvas(W * K, H * K); x.scale(K, K); x.translate(ax, ay); draw(x);
      const w = cv.width, h = cv.height, d = x.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let yy = 0; yy < h; yy++) { const row = yy * w * 4; for (let i = 0; i < w; i++) if (d[row + i * 4 + 3] > 6) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } }
      if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 1; } const pd = 2 + Math.ceil((HD.RIM || 0) * K); x0 = Math.max(0, x0 - pd); y0 = Math.max(0, y0 - pd); x1 = Math.min(w - 1, x1 + pd); y1 = Math.min(h - 1, y1 + pd);
      const [c2, x2] = mkCanvas(x1 - x0 + 1, y1 - y0 + 1);
      // silhouette rim: a dark ring just outside the shape so creatures stay readable at phone zoom against grass/snow/night
      if (HD.RIM > 0) { const r = HD.RIM * K, [c3, x3] = mkCanvas(c2.width, c2.height);
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x3.drawImage(cv, -x0 + Math.cos(a) * r, -y0 + Math.sin(a) * r); }
        x3.globalCompositeOperation = 'source-in'; x3.fillStyle = 'rgba(18,13,10,0.9)'; x3.fillRect(0, 0, c3.width, c3.height); x2.drawImage(c3, 0, 0); }
      x2.drawImage(cv, -x0, -y0);
      st = { c: c2, w: c2.width / K, h: c2.height / K, ax: ax - x0 / K, ay: ay - y0 / K }; return st;
    };
    for (const k of ['c', 'w', 'h', 'ax', 'ay']) Object.defineProperty(s, k, { get() { return ensure()[k]; }, enumerable: true, configurable: true });
    return s;
  };
  // bake a creature: anims {name: frameCount} for dirs down/up/side; draw(X, anim, f01, dir, i)
  HD.bake = (key, box, anims, draw, alias) => {
    const out = {};
    for (const dir of ['down', 'up', 'side']) {
      const o = out[dir] = {};
      for (const [a, n] of Object.entries(anims)) o[a] = Array.from({ length: n }, (_, i) => HD.lazy(box.W, box.H, box.ax, box.ay, (x) => draw(x, a, n > 1 ? i / n : 0, dir, i)));
      if (alias) for (const [a, b] of Object.entries(alias)) o[a] = o[b];
    }
    SPR[key] = out; return out;
  };
  // night eye-shine for the HD creatures (drawn in the additive glow pass, so eyes stay visible in the dark)
  // HD.EYES[key] = { col, down: [[x, y], ...], side: [[x, y]], r }
  HD.EYES = {};
  (function wrapGlow() {
    if (typeof ambGlow !== 'function') return;
    const prev = ambGlow;
    ambGlow = function (gx, nk, vis, chunks) {
      prev(gx, nk, vis, chunks);
      if (!(nk > 0.3) || typeof lightSpr !== 'function') return;
      for (const e of G.ents) {
        const E = HD.EYES[e.key]; if (!E || e.dead || e.down || !vis(e.x, e.y)) continue;
        const pts = e.dir === 'side' ? E.side : e.dir === 'down' ? E.down : null; if (!pts) continue;
        const fl = e.dir === 'side' && e.flip ? -1 : 1, r = E.r || 4, k = Math.min(1, 0.65 * nk * (E.k || 1));
        gx.globalAlpha = k; for (const q of pts) gx.drawImage(lightSpr(E.col, -1), e.x + q[0] * fl - r, e.y + q[1] - r, r * 2, r * 2);
        if (E.halo) { const R = r * E.halo; gx.globalAlpha = k * 0.45; for (const q of pts) gx.drawImage(lightSpr(E.col, -1), e.x + q[0] * fl - R, e.y + q[1] - R, R * 2, R * 2); }
        gx.globalAlpha = 1;
      }
    };
  })();
  HD.drawers = {};
  // keys registered here bypass the older drawers
  (function wrapBakeHD() {
    const prev = bakeChar;
    bakeChar = function (key) { const d = HD.drawers[key]; if (d) return d(key); return prev(key); };
  })();
  // HD front/back views are drawn for their own facing, so they must never be mirrored:
  // the renderer applies e.flip to every direction for non-humanoids (a car turned left kept driving up/down mirrored)
  (function wrapNoFlipFB() {
    if (typeof drawEnt !== 'function') return;
    const _d = drawEnt;
    drawEnt = function (ctx, e) {
      if (e && e.flip && e.dir !== 'side' && HD.drawers[e.key]) { e.flip = false; try { _d(ctx, e); } finally { e.flip = true; } return; }
      _d(ctx, e);
    };
  })();
})();
