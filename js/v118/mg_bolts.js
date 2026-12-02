'use strict';
// ===== v1.18: "Unscrew" minigame — wooden planks held by coloured bolts on a blue wall =====
// Tap a bolt (it lifts), tap a free hole — the bolt moves there. A plank that has no bolt left falls. Free every plank.
// A bolt under another plank can't be reached. Levels get bigger (1..12); layouts come from MGGen.bnBuild and are solved by BFS.
const BNCOL = ['#ff4d6d', '#2fb4ff', '#ffd23d', '#3fe08a', '#b36bff'];
const BNWOOD = [['#f7cd86', '#e0a04a', '#b9722c'], ['#efb775', '#d58b3d', '#a85f22'], ['#fbd99a', '#e6ad58', '#c07c32'], ['#e8a869', '#c97a35', '#9c561d']];
function bnLvlGet() { try { return Math.max(1, Math.min(MGGen.BN_MAX, parseInt(localStorage.getItem('pgw_bolts_lvl'), 10) || 1)); } catch (e) { return 1; } }
function bnLvlSet(v) { try { localStorage.setItem('pgw_bolts_lvl', String(Math.max(1, Math.min(MGGen.BN_MAX, v)))); } catch (e) {} }
function bnPlays() { try { return parseInt(localStorage.getItem('pgw_bolts_n'), 10) || 0; } catch (e) { return 0; } }

// ---------- drawing (units are whatever the caller's transform uses; R is the hole radius in those units) ----------
function bnWallHole(ctx, x, y, R, glow) {
  ctx.beginPath(); ctx.arc(x, y, R * 1.06, 0, 6.2832);
  const g = ctx.createRadialGradient(x - R * 0.2, y - R * 0.3, R * 0.1, x, y, R * 1.06); g.addColorStop(0, '#050c3c'); g.addColorStop(1, '#0d1d78');
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = R * 0.16; ctx.strokeStyle = 'rgba(150,200,255,.55)'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R * 0.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.strokeStyle = 'rgba(0,0,30,.55)'; ctx.lineWidth = R * 0.14; ctx.stroke();
  if (glow) { ctx.beginPath(); ctx.arc(x, y, R * (1.25 + 0.2 * glow), 0, 6.2832); ctx.strokeStyle = 'rgba(255,238,150,' + (0.55 + 0.4 * glow).toFixed(2) + ')'; ctx.lineWidth = R * 0.26; ctx.stroke(); ctx.fillStyle = 'rgba(255,238,150,.16)'; ctx.beginPath(); ctx.arc(x, y, R * 1.2, 0, 6.2832); ctx.fill(); }
}
function bnPlankHole(ctx, x, y, R) { // empty hole in a plank: dark hollow with a steel rim
  ctx.beginPath(); ctx.arc(x, y, R * 1.02, 0, 6.2832); ctx.fillStyle = '#2a1206'; ctx.fill();
  ctx.lineWidth = R * 0.22; ctx.strokeStyle = '#c9d4ee'; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, R * 0.6, 0, 6.2832); ctx.fillStyle = '#0b1250'; ctx.fill();
}
// p: { cx, cy, ang, len, wid }, o: { dx, dy, rot, alpha, idx }
function bnPlank(ctx, p, o) {
  o = o || {}; const idx = o.idx || 0, pal = BNWOOD[idx % BNWOOD.length], hw = p.len / 2, hh = p.wid / 2, rr = Math.min(3.4, hh * 0.45);
  ctx.save(); if (o.alpha != null) ctx.globalAlpha = Math.max(0, o.alpha);
  ctx.translate(p.cx + (o.dx || 0), p.cy + (o.dy || 0)); ctx.rotate(p.ang + (o.rot || 0));
  mgRound(ctx, -hw + 0.6, -hh + 1.5, p.len, p.wid, rr); ctx.fillStyle = 'rgba(4,10,70,.45)'; ctx.fill(); // drop shadow
  mgRound(ctx, -hw, -hh, p.len, p.wid, rr);
  const g = ctx.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = '#4a230b'; ctx.stroke();
  ctx.save(); mgRound(ctx, -hw, -hh, p.len, p.wid, rr); ctx.clip(); // grain
  ctx.lineWidth = 0.55; ctx.strokeStyle = 'rgba(95,48,12,.32)';
  for (let k = 0; k < 6; k++) { const yy = -hh + p.wid * (0.14 + 0.72 * mgHash(idx * 17 + k, 3)), x0 = -hw + p.len * mgHash(idx * 17 + k, 5) * 0.5, x1 = x0 + p.len * (0.35 + 0.5 * mgHash(idx * 17 + k, 7)); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, yy - 0.8, x0 + (x1 - x0) * 0.7, yy + 0.8, x1, yy); ctx.stroke(); }
  for (let k = 0; k < 2; k++) { const kx = -hw * 0.6 + p.len * 0.6 * mgHash(idx + k * 5, 11), ky = (mgHash(idx + k * 5, 13) - 0.5) * p.wid * 0.5; ctx.beginPath(); ctx.ellipse(kx, ky, 2.1, 1.2, 0, 0, 6.2832); ctx.strokeStyle = 'rgba(90,44,10,.4)'; ctx.stroke(); }
  const gl = ctx.createLinearGradient(0, -hh, 0, -hh + p.wid * 0.45); gl.addColorStop(0, 'rgba(255,255,255,.5)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.fillRect(-hw, -hh, p.len, p.wid * 0.45);
  ctx.restore(); ctx.restore();
}
function bnScrew(ctx, x, y, R, col, o) {
  o = o || {}; const lift = o.lift || 0, cy = y - lift * R * 0.55, cx = x - lift * R * 0.12;
  if (lift) { ctx.beginPath(); ctx.ellipse(x + R * 0.25, y + R * 0.55, R * (1.0 + lift * 0.1), R * 0.55, 0, 0, 6.2832); ctx.fillStyle = 'rgba(0,0,40,.4)'; ctx.fill(); }
  else { ctx.beginPath(); ctx.arc(x + R * 0.12, y + R * 0.22, R * 1.05, 0, 6.2832); ctx.fillStyle = 'rgba(0,0,30,.35)'; ctx.fill(); }
  const s = 1 + lift * 0.14;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.06 * s, 0, 6.2832); // washer
  let g = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8e9bbd'); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = R * 0.14; ctx.strokeStyle = '#26307a'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.8 * s, 0, 6.2832);
  g = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.1, cx, cy, R * 0.85 * s); g.addColorStop(0, shadeHex(col, 0.55)); g.addColorStop(0.55, col); g.addColorStop(1, shadeHex(col, -0.4));
  ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = R * 0.12; ctx.strokeStyle = shadeHex(col, -0.62); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.rot || 0); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(20,8,60,.75)'; ctx.lineWidth = R * 0.2;
  ctx.beginPath(); ctx.moveTo(-R * 0.5 * s, 0); ctx.lineTo(R * 0.5 * s, 0); ctx.moveTo(0, -R * 0.5 * s); ctx.lineTo(0, R * 0.5 * s); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx - R * 0.32, cy - R * 0.38, R * 0.26, R * 0.15, -0.7, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill();
  if (o.sel) { ctx.beginPath(); ctx.arc(cx, cy, R * (1.3 + 0.12 * (o.pulse || 0)) * s, 0, 6.2832); ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 + 0.3 * (o.pulse || 0)).toFixed(2) + ')'; ctx.lineWidth = R * 0.24; ctx.stroke(); }
}
function bnWall(ctx, w, h) { // the blue perforated wall inside the frame, board units
  const g = ctx.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, '#3a9af0'); g.addColorStop(1, '#1d4fc4');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 6; for (let k = -h; k < w; k += 20) { ctx.beginPath(); ctx.moveTo(k, h); ctx.lineTo(k + h, 0); ctx.stroke(); }
  const rv = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.2832); ctx.fillStyle = '#b9c8f0'; ctx.fill(); ctx.strokeStyle = '#17247c'; ctx.lineWidth = 0.5; ctx.stroke(); };
  rv(3.5, 3.5); rv(w - 3.5, 3.5); rv(3.5, h - 3.5); rv(w - 3.5, h - 3.5);
}

// ---------- game ----------
(function () {
  const Gen = MGGen;
  function maskOf(st) { let m = 0; st.sc.forEach(s => { m |= 1 << s.h; }); return m; }
  function acc(st, h) { return !(st.T.blockMask[h] & st.am); }
  function hAt(st, bx, by) { // nearest hole under a board-space point
    let best = -1, bd = (st.Lay.R * 1.7) * (st.Lay.R * 1.7);
    st.Lay.holes.forEach((H, h) => { const d = (H.x - bx) * (H.x - bx) + (H.y - by) * (H.y - by); if (d < bd) { bd = d; best = h; } });
    return best;
  }
  function plankOf(st, h) { for (const i of st.T.holders[h]) if (st.alive[i]) return i; return -1; }
  function build(st, seed, lvl) {
    const b = Gen.bnBuild(seed, lvl); st.Lay = b.L; st.T = Gen.bnTables(b.L); st.lvl = b.lvl; st.opt = b.opt; st.total = b.total;
    st.alive = b.L.planks.map(() => true); st.am = b.alive; st.occ = b.L.holes.map(() => -1);
    st.sc = b.screws.map((s, i) => ({ h: s.h, col: BNCOL[s.col % BNCOL.length], rot: mgHash(i, 9) * 3, fly: null })); st.sc.forEach((s, i) => { st.occ[s.h] = i; });
    st.fall = []; st.sel = -1; st.moves = 0; st.hint = null; st.winT = 0; st.jit = null;
  }
  function doFalls(st) {
    const m = maskOf(st);
    st.Lay.planks.forEach((p, i) => { if (st.alive[i] && !(m & st.T.holeMask[i])) { st.alive[i] = false; st.am &= ~(1 << i); st.fall.push({ i, t: -0.1 }); } });
    if (!st.am && !st.winT) st.winT = 0.9;
  }
  MG.register('bolts', {
    undo: 1,
    start(seed, opt) {
      const st = { won: 0 }; opt = opt || {};
      if (opt.bltLvl == null) opt.bltLvl = bnLvlGet();
      build(st, (seed ^ Math.imul(bnPlays(), 0x45d9f3b)) >>> 0, opt.bltLvl); return st;
    },
    snap(st) { return { hs: st.sc.map(s => s.h), alive: st.alive.slice(), am: st.am, moves: st.moves }; },
    restore(st, s) {
      st.sc.forEach((c, i) => { c.h = s.hs[i]; c.fly = null; }); st.occ.fill(-1); st.sc.forEach((c, i) => { st.occ[c.h] = i; });
      st.alive = s.alive.slice(); st.am = s.am; st.moves = s.moves; st.sel = -1; st.hint = null; st.fall = []; st.winT = 0; st.won = 0;
    },
    stat(st) { return T('bltStat') + ' ' + (st.total - st.alive.filter(Boolean).length) + '/' + st.total; },
    tick(st, dt) {
      st.sc.forEach(s => { if (s.fly) { s.fly.t += dt; if (s.fly.t >= s.fly.dur) s.fly = null; } });
      st.fall.forEach(f => { f.t += dt; }); st.fall = st.fall.filter(f => f.t < 1.0);
      if (st.jit) { st.jit.t -= dt; if (st.jit.t <= 0) st.jit = null; }
      if (st.hint) { st.hint.t -= dt; if (st.hint.t <= 0) st.hint = null; }
      if (st.winT > 0) { st.winT -= dt; if (st.winT <= 0) st.won = 1; }
    },
    draw(ctx, st, L) {
      const u = MGL.u(L), Lay = st.Lay, R = Lay.R, pulse = MGL.pulse(st, 6);
      const done = st.total - st.alive.filter(Boolean).length;
      mgProgress(ctx, L, u, done, st.total, T('bltStat') + ' ' + done + '/' + st.total + '  ·  ' + T('bltLvl') + ' ' + st.lvl);
      const top = 42 * u, pad = Math.max(12 * u, L.w * 0.03), aw = L.w - pad * 2, ah = L.h - top - pad;
      const s0 = Math.min(aw / Lay.W, ah / Lay.H), s1 = Math.min(aw / Lay.H, ah / Lay.W), rot = s1 > s0 * 1.04, s = rot ? s1 : s0;
      const bw = (rot ? Lay.H : Lay.W) * s, bh = (rot ? Lay.W : Lay.H) * s, ox = (L.w - bw) / 2, oy = top + (ah - bh) / 2;
      st.fit = { s, rot, ox, oy, bw, bh };
      mgFrameBox(ctx, ox - 6 * u, oy - 6 * u, bw + 12 * u, bh + 12 * u, u);
      ctx.save(); mgRound(ctx, ox, oy, bw, bh, 4 * u); ctx.clip();
      if (rot) ctx.transform(0, -s, s, 0, ox, oy + Lay.W * s); else ctx.transform(s, 0, 0, s, ox, oy);
      bnWall(ctx, Lay.W, Lay.H);
      const sel = st.sel >= 0 ? st.sc[st.sel] : null, hintA = st.hint ? st.hint.a : -1, hintB = st.hint ? st.hint.b : -1;
      Lay.holes.forEach((H, h) => { bnWallHole(ctx, H.x, H.y, R, 0); });
      const drawScrew = (c, i, top) => {
        const H = Lay.holes[c.h]; let x = H.x, y = H.y, lift = 0;
        if (c.fly) { const k = clamp(c.fly.t / c.fly.dur, 0, 1), e = k * k * (3 - 2 * k); x = c.fly.x + (H.x - c.fly.x) * e; y = c.fly.y + (H.y - c.fly.y) * e; lift = Math.sin(k * Math.PI) * 1.8 + (k < 0.5 ? (1 - k * 2) * 0.0 : 0); }
        if (st.sel === i) lift = Math.max(lift, 1);
        const jx = st.jit && st.jit.h === c.h ? Math.sin(st.t * 60) * 0.9 : 0;
        bnScrew(ctx, x + jx, y, R, c.col, { lift, rot: c.rot + (c.fly ? c.fly.t * 9 : 0), sel: st.sel === i || (hintA === c.h), pulse });
      };
      // screws sitting on the bare wall
      st.sc.forEach((c, i) => { if (plankOf(st, c.h) < 0 && !c.fly && st.sel !== i) drawScrew(c, i); });
      Lay.planks.forEach((p, i) => {
        if (!st.alive[i]) return; bnPlank(ctx, p, { idx: i });
        for (const h of p.holes) { const H = Lay.holes[h]; if (st.occ[h] < 0) bnPlankHole(ctx, H.x, H.y, R); }
        for (const h of p.holes) { const si = st.occ[h]; if (si >= 0 && !st.sc[si].fly && st.sel !== si) drawScrew(st.sc[si], si); }
      });
      for (const f of st.fall) { if (f.t < 0) continue; const k = f.t / 0.9, p = Lay.planks[f.i]; bnPlank(ctx, p, { idx: f.i, dy: k * k * 70, dx: (mgHash(f.i, 21) - 0.5) * 30 * k, rot: (mgHash(f.i, 22) - 0.5) * 1.2 * k, alpha: 1 - k * k }); }
      if (sel) Lay.holes.forEach((H, h) => { if (st.occ[h] < 0 && acc(st, h)) bnWallHole(ctx, H.x, H.y, R, 0.5 + 0.5 * pulse); });
      if (st.hint) { const A = Lay.holes[st.hint.a], B = Lay.holes[st.hint.b]; bnWallHole(ctx, B.x, B.y, R, 0.5 + 0.5 * pulse); ctx.save(); ctx.setLineDash([2.5, 2.5]); ctx.lineDashOffset = -st.t * 8; ctx.strokeStyle = 'rgba(255,240,160,.9)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore(); }
      st.sc.forEach((c, i) => { if (c.fly || st.sel === i) drawScrew(c, i); });
      if (st.hint && !(st.sel >= 0 && st.sc[st.sel].h === st.hint.a)) { const si = st.occ[st.hint.a]; if (si >= 0 && !st.sc[si].fly) drawScrew(st.sc[si], si); }
      ctx.restore();
    },
    pointer(st, type, x, y) {
      if (type !== 'down' || !st.fit || st.winT > 0) return;
      const f = st.fit; let bx, by;
      if (f.rot) { bx = (f.oy + st.Lay.W * f.s - y) / f.s; by = (x - f.ox) / f.s; } else { bx = (x - f.ox) / f.s; by = (y - f.oy) / f.s; }
      const h = hAt(st, bx, by), H = st.Lay.holes;
      if (h < 0) { st.sel = -1; return; }
      if (st.sc.some(c => c.fly)) return;
      const si = st.occ[h];
      if (si >= 0) { // tapped a bolt
        if (st.sel === si) { st.sel = -1; return; }
        if (!acc(st, h)) { st.jit = { h, t: 0.35 }; MG.bump(0); return; }
        st.sel = si; ev && ev('click'); return;
      }
      if (st.sel < 0) return;
      if (!acc(st, h)) { st.jit = { h, t: 0.3 }; MG.bump(0); return; }
      MG.pushHist();
      const c = st.sc[st.sel], a = c.h; st.occ[a] = -1; st.occ[h] = st.sel; c.h = h; c.fly = { t: 0, dur: 0.3, x: H[a].x, y: H[a].y };
      st.moves++; st.sel = -1; st.hint = null; doFalls(st); MG.bump(1);
    }
  });
  // ----- hint: first step of a shortest solution from the current position (only on the button) -----
  MGP.HINT.bolts = function (st) {
    if (st.won || st.winT > 0) return;
    const r = Gen.bnSolve(st.Lay, maskOf(st), st.am, 200000);
    if (!r.first) { MGP.note(T('mgNoHint')); ev && ev('deny'); return; }
    st.sel = -1; st.hint = { a: r.first[0], b: r.first[1], t: 3.2 }; ev && ev('blip');
  };
  const _has = MGP.has.bind(MGP); MGP.has = function (k) { return k === 'bolts' || _has(k); };
  // ----- tutorial card -----
  MGP.TUT.bolts = ['tut_boltsH', 'tut_boltsP']; MGP.PERIOD = MGP.PERIOD || {}; MGP.PERIOD.bolts = 4.6;
  const ez = (t, a, b) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  MGP.DEMO.bolts = function (ctx, W, H, t) {
    const R = 11, wx = 56, wy = 8, ww = W - 112, wh = H - 16;
    ctx.save(); mgRound(ctx, wx, wy, ww, wh, 10); ctx.clip(); ctx.translate(wx, wy); bnWall(ctx, ww, wh); ctx.restore();
    const px = W / 2, py = 58, pl = { cx: px, cy: py, ang: 0, len: 150, wid: 30 };
    const hA = [px - 58, py], hB = [px + 58, py], fA = [px - 60, 116], fB = [px + 60, 116];
    const fly = (from, to, a, b) => { const k = ez(t, a, b); return [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, Math.sin(k * Math.PI) * 1.8, k]; };
    [fA, fB].forEach(h => bnWallHole(ctx, h[0], h[1], R, 0));
    const fallK = clamp((t - 3.4) / 0.9, 0, 1);
    if (t < 3.4) { bnPlank(ctx, pl, { idx: 1 }); bnPlankHole(ctx, hA[0], hA[1], R); bnPlankHole(ctx, hB[0], hB[1], R); }
    else if (fallK < 1) bnPlank(ctx, pl, { idx: 1, dy: fallK * fallK * 70, rot: 0.5 * fallK, alpha: 1 - fallK * fallK });
    const pulse = 0.5 + 0.5 * Math.sin(t * 7);
    const sel1 = t > 0.8 && t < 1.7, sel2 = t > 2.5 && t < 3.3;
    if (sel1) bnWallHole(ctx, fA[0], fA[1], R, pulse); if (sel2) bnWallHole(ctx, fB[0], fB[1], R, pulse);
    const s1 = t < 1.7 ? { x: hA[0], y: hA[1], l: sel1 ? 1 : 0 } : (() => { const f = fly(hA, fA, 1.7, 2.0); return { x: f[0], y: f[1], l: f[2] }; })();
    const s2 = t < 3.3 ? { x: hB[0], y: hB[1], l: sel2 ? 1 : 0 } : (() => { const f = fly(hB, fB, 3.3, 3.6); return { x: f[0], y: f[1], l: f[2] }; })();
    bnScrew(ctx, s1.x, s1.y, R, BNCOL[0], { lift: s1.l, rot: 0.4, sel: sel1, pulse }); bnScrew(ctx, s2.x, s2.y, R, BNCOL[2], { lift: s2.l, rot: 1.1, sel: sel2, pulse });
    const kf = [[0, px - 100, 140, 0], [0.5, hA[0] + 6, hA[1] + 8, 0], [0.8, hA[0] + 6, hA[1] + 8, 1], [1.1, hA[0] + 6, hA[1] + 8, 0], [1.5, fA[0] + 6, fA[1] + 8, 0], [1.7, fA[0] + 6, fA[1] + 8, 1], [2.1, fA[0] + 6, fA[1] + 8, 0], [2.3, hB[0] + 6, hB[1] + 8, 0], [2.5, hB[0] + 6, hB[1] + 8, 1], [2.8, hB[0] + 6, hB[1] + 8, 0], [3.1, fB[0] + 6, fB[1] + 8, 0], [3.3, fB[0] + 6, fB[1] + 8, 1], [3.7, fB[0] + 6, fB[1] + 8, 0], [4.6, px + 110, 140, 0]];
    let i = 0; while (i < kf.length - 2 && t >= kf[i + 1][0]) i++; const a = kf[i], b = kf[i + 1], k = ez(t, a[0], b[0]);
    mgHand(ctx, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, !!a[3]);
  };
  // ----- progression + finish text -----
  const _win = MG.onWin.bind(MG);
  MG.onWin = function () {
    const st = this.st, k = this.kind, first = !this._won; _win();
    if (k === 'bolts' && st && first) {
      bnLvlSet((st.lvl || 1) + 1); try { localStorage.setItem('pgw_bolts_n', String(bnPlays() + 1)); } catch (e) {}
      const p = this.el.querySelector('#mg-win-p'); if (p) p.textContent = T('bltWin') + ' ' + T('mgMoves') + ': ' + st.moves + ' (' + T('bltBest') + ': ' + st.opt + '). ' + p.textContent;
    }
  };
})();
