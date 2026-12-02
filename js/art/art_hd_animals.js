'use strict';
// ===== HD animals (v1.18 art pass): every quadruped drawn with one kit in all four directions =====
// Side, front and back share the same proportions (body length, shoulder height, head radius), palette and species marks.
(() => {
  const T2 = Math.PI * 2, BONE = '#efe6d0';
  // ml: muzzle length in head radii; mw: muzzle height; hr: head radius in shoulder heights; ear: shape; tail: shape
  const SP = {
    wolf:   { ear: 'point', eye: '#f0d040', tail: 'bush', nose: '#1e1a1a', hr: 0.31, ml: 1.25, mw: 0.5, teeth: 1, ruff: 1 },
    bear:   { ear: 'round', eye: '#1a1008', tail: 'stub', nose: '#1a120c', hr: 0.3, ml: 0.95, mw: 0.62, claws: 1, rear: 1, brow: 1, hump: 1, teeth: 1, headLow: 0.16, small: 1 },
    tiger:  { ear: 'round', eye: '#f0c040', tail: 'long', nose: '#c46a6a', hr: 0.32, ml: 0.65, mw: 0.62, stripes: '#24160e', cheek: '#f8f0e0', claws: 1, teeth: 1 },
    boar:   { ear: 'small', eye: '#1a1008', tail: 'thin', nose: '#9a6a5c', hr: 0.33, ml: 1.25, mw: 0.62, tusks: 1, crest: '#2a1e18', disk: 1, headLow: 0.2 },
    mutdog: { ear: 'torn', eye: '#ff6a3a', tail: 'thin', nose: '#4a1e1e', hr: 0.3, ml: 1.3, mw: 0.55, eyes3: 1, ribs: 1, spikes: 1, claws: 1, teeth: 2 },
    dog:    { ear: 'flop', eye: '#2a1a10', tail: 'wag', nose: '#1e1a1a', hr: 0.32, ml: 0.95, mw: 0.52, collar: '#c42828' },
    cat:    { ear: 'point', eye: '#7ad040', tail: 'long', nose: '#d07a7a', hr: 0.38, ml: 0.42, mw: 0.5, stripes: 'rgba(150,70,20,0.6)', slit: 1 },
    cow:    { ear: 'side', eye: '#1e1410', tail: 'tuft', nose: '#e2948c', hr: 0.3, ml: 1.15, mw: 0.72, horns: 1, spots: '#2a2422', disk: 1, udder: 1, headLow: 0.1 },
  };
  const pal = (q) => { const col = q.col; return { col, dk: shade(col, -0.32), lt: shade(col, 0.16), leg: q.leg || col, belly: q.belly || shade(col, 0.2), muz: q.muzzle || q.belly || shade(col, 0.2), paw: q.paw || shade(q.leg || col, -0.4), saddle: q.saddle }; };
  const fur = (X, cx, cy, rx, ry, n, col, seed) => { for (let i = 0; i < n; i++) { const a = (i * 2.399 + seed) % T2, r = Math.sqrt(((i * 0.618 + seed * 0.1) % 1)), x = cx + Math.cos(a) * r * rx * 0.85, y = cy + Math.sin(a) * r * ry * 0.85; HD.curve(X, [[x, y], [x - 0.5, y + 1.2]], col, 0.5); } };
  const lwOf = (H) => Math.min(1.15, 0.75 + H * 0.022);

  // ---------- ears (shared; side view draws one near + one far) ----------
  function ear(X, sp, P, hr, x, y, s, back, lw, far) {
    const col = far ? P.dk : P.col, inner = back || sp.small ? shade(P.col, -0.2) : '#d89a94';
    if (sp.ear === 'point') { HD.blob(X, [[x - s * hr * 0.32, y + hr * 0.2], [x + s * hr * 0.1, y - hr * 0.95], [x + s * hr * 0.42, y + hr * 0.25]], col, { lw }); if (!back && !far) HD.pfill(X, [[x - s * hr * 0.14, y + hr * 0.12], [x + s * hr * 0.08, y - hr * 0.62], [x + s * hr * 0.26, y + hr * 0.14]], inner); }
    else if (sp.ear === 'round') { const er = sp.small ? 0.22 : 0.3; HD.oval(X, x, y + (sp.small ? hr * 0.12 : 0), hr * er, hr * er * 0.9, col, { lw }); if (!back && !far) D.ell(X, x, y + hr * 0.04, hr * 0.15, hr * 0.14, inner, null); }
    else if (sp.ear === 'small') HD.blob(X, [[x - s * hr * 0.25, y + hr * 0.2], [x + s * hr * 0.3, y - hr * 0.6], [x + s * hr * 0.35, y + hr * 0.2]], col, { lw });
    else if (sp.ear === 'torn') HD.blob(X, [[x - s * hr * 0.3, y + hr * 0.2], [x - s * hr * 0.05, y - hr * 0.8], [x + s * hr * 0.12, y - hr * 0.45], [x + s * hr * 0.3, y - hr * 0.7], [x + s * hr * 0.35, y + hr * 0.25]], col, { lw });
    else if (sp.ear === 'flop') HD.blob(X, [[x - s * hr * 0.25, y - hr * 0.2], [x + s * hr * 0.35, y - hr * 0.25], [x + s * hr * 0.45, y + hr * 0.75], [x + s * hr * 0.1, y + hr * 0.85]], far ? shade(P.col, -0.42) : shade(P.col, -0.22), { lw });
    else if (sp.ear === 'side') { HD.blob(X, [[x, y - hr * 0.15], [x + s * hr * 0.75, y - hr * 0.25], [x + s * hr * 0.7, y + hr * 0.15], [x, y + hr * 0.12]], col, { lw }); if (!back && !far) D.ell(X, x + s * hr * 0.4, y - hr * 0.05, hr * 0.2, hr * 0.07, inner, null); }
  }
  const horn = (X, x, y, s, hr, lw) => HD.limb(X, [[x, y], [x + s * hr * 0.45, y - hr * 0.3], [x + s * hr * 0.5, y - hr * 0.8]], [hr * 0.17, hr * 0.12, hr * 0.05], '#efe2c4', { lw: lw * 0.8 });

  // ---------- side head (facing +x), origin at the cranium centre ----------
  function headSide(X, key, q, sp, P, hr, jaw, lw) {
    const ml = sp.ml * hr, mh = sp.mw * hr, mx0 = hr * 0.35;
    ear(X, sp, P, hr, -hr * 0.05, -hr * 0.78, -1, false, lw, true);
    if (sp.horns) horn(X, hr * 0.05, -hr * 0.7, -1, hr, lw);
    // lower jaw (opens on attack)
    X.save(); X.translate(mx0, hr * 0.32); X.rotate(0.55 * jaw);
    HD.blob(X, [[-hr * 0.2, -mh * 0.05], [ml * 0.95, -mh * 0.05], [ml * 0.9, mh * 0.42], [-hr * 0.1, mh * 0.55]], shade(P.muz, -0.08), { lw: lw * 0.85, li: 0.25 });
    if (jaw > 0.2 && sp.teeth) teeth(X, ml * 0.15, ml * 0.85, -mh * 0.04, -0.8, 4, BONE);
    X.restore();
    if (jaw > 0.2) D.ell(X, mx0 + ml * 0.55, hr * 0.38, ml * 0.4, mh * 0.18 + jaw * hr * 0.12, '#4a1012', null);
    // cranium + muzzle as one silhouette
    const top = -mh * 0.55;
    const head = [[-hr * 0.95, hr * 0.15], [-hr * 0.8, -hr * 0.6], [-hr * 0.1, -hr * 0.9], [hr * 0.55, -hr * 0.6], [mx0 + ml * 0.55, top - hr * 0.04], [mx0 + ml, top + mh * 0.2], [mx0 + ml + hr * 0.06, top + mh * 0.75], [mx0 + ml * 0.85, hr * 0.38 - jaw * hr * 0.1], [mx0, hr * 0.42], [-hr * 0.3, hr * 0.75], [-hr * 0.85, hr * 0.6]];
    HD.blob(X, head, P.col, { lw: lw * 1.05, li: 0.34 });
    HD.clipTo(X, head, () => {
      HD.blob(X, [[mx0 - hr * 0.1, top + mh * 0.45], [mx0 + ml * 1.1, top + mh * 0.3], [mx0 + ml * 1.1, hr * 0.6], [mx0 - hr * 0.4, hr * 0.8]], P.muz, { lw: 0, li: 0.2 });
      if (sp.cheek) HD.oval(X, -hr * 0.1, hr * 0.4, hr * 0.6, hr * 0.35, sp.cheek, { lw: 0, li: 0.1 });
      if (P.saddle) HD.blob(X, [[-hr, -hr * 0.2], [-hr * 0.4, -hr * 0.95], [hr * 0.5, -hr * 0.7], [mx0 + ml * 0.4, top], [hr * 0.2, -hr * 0.25]], rgba(P.saddle, 0.75), { lw: 0, li: 0 });
      if (sp.stripes) for (let i = 0; i < 3; i++) HD.curve(X, [[-hr * 0.6 + i * hr * 0.35, -hr * 0.9], [-hr * 0.5 + i * hr * 0.3, -hr * 0.4]], sp.stripes, 0.8);
      if (sp.brow) HD.curve(X, [[hr * 0.05, -hr * 0.45], [hr * 0.55, -hr * 0.42], [hr * 0.85, -hr * 0.3]], rgba(shade(P.col, -0.55), 0.9), 0.9);
      if (sp.ruff) for (let i = 0; i < 4; i++) HD.pfill(X, [[-hr * 0.9 + i * hr * 0.2, hr * 0.2], [-hr * 1.05 + i * hr * 0.15, hr * 0.85], [-hr * 0.55 + i * hr * 0.2, hr * 0.5]], shade(P.muz, -0.06));
    });
    // nose
    if (sp.disk) { HD.oval(X, mx0 + ml + hr * 0.02, top + mh * 0.45, hr * 0.13, mh * 0.42, sp.nose, { lw: lw * 0.8, li: 0.3 }); D.ell(X, mx0 + ml + hr * 0.04, top + mh * 0.4, hr * 0.05, mh * 0.12, '#2a1410', null); }
    else HD.oval(X, mx0 + ml - hr * 0.02, top + mh * 0.18, hr * 0.17, hr * 0.13, sp.nose, { lw: lw * 0.7, li: 0.4 });
    HD.curve(X, [[mx0 + ml * 0.2, hr * 0.3], [mx0 + ml * 0.75, hr * 0.28]], rgba(OUT, 0.65), 0.5);
    if (sp.tusks) HD.limb(X, [[mx0 + ml * 0.75, hr * 0.32], [mx0 + ml * 0.95, -hr * 0.05], [mx0 + ml * 0.82, -hr * 0.35]], [hr * 0.13, hr * 0.09, hr * 0.03], BONE, { lw: 0.6 });
    if (sp.teeth === 2) teeth(X, mx0 + ml * 0.2, mx0 + ml * 0.85, hr * 0.33, 0.7, 5, BONE);
    // eye(s)
    const ex = hr * 0.42, ey = -hr * 0.3, er = hr * (sp.small ? 0.13 : 0.18);
    const eye = (x, y) => { D.ell(X, x, y, er, er * 0.85, sp.small ? sp.eye : '#fff8e8', null); if (!sp.small) { D.ell(X, x + er * 0.15, y, er * 0.7, er * 0.75, sp.eye, null); D.ell(X, x + er * 0.2, y, sp.slit ? er * 0.18 : er * 0.36, er * 0.55, '#111', null); } D.ell(X, x - er * 0.1, y - er * 0.35, er * 0.25, er * 0.25, '#fff', null); D.ell(X, x, y, er, er * 0.85, null, OUT, 0.45); };
    eye(ex, ey); if (sp.eyes3) { eye(ex - hr * 0.35, ey - hr * 0.22); eye(ex + hr * 0.05, ey - hr * 0.42); }
    ear(X, sp, P, hr, -hr * 0.35, -hr * 0.72, -1, false, lw, false);
    if (sp.horns) horn(X, -hr * 0.2, -hr * 0.72, -1, hr, lw);
  }

  // ---------- tails ----------
  function tail(X, sp, P, H, x, y, dirx, dy, wag, lw) {
    // dirx: -1 = away to the left (side view), 0 = straight up/down the screen (front/back), dy: +1 down, -1 up
    const L = H, pt = (a, b) => [x + dirx * a * L + wag * b, y + dy * b * L * (dirx ? 0.6 : 1) - (dirx ? a * L * 0.15 : 0)];
    if (sp.tail === 'bush') HD.limb(X, [pt(0, 0), pt(0.35, 0.3), pt(0.6, 0.62)], [H * 0.11, H * 0.16, H * 0.07], P.saddle || P.col, { lw });
    else if (sp.tail === 'long') { const pts = [pt(0, 0), pt(0.5, 0.35), pt(0.8, -0.05)]; HD.limb(X, pts, [H * 0.07, H * 0.06, H * 0.05], P.col, { lw }); if (sp.stripes) for (let i = 1; i < 4; i++) { const t = i / 4, a = pts[Math.floor(t * 2)], b = pts[Math.floor(t * 2) + 1], u = t * 2 % 1; D.ell(X, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, H * 0.06, H * 0.05, sp.stripes, null); } }
    else if (sp.tail === 'tuft') { const a = pt(0, 0), b = pt(0.15, 0.4), c = pt(0.2, 0.75); HD.curve(X, [a, b, c], OUT, 1.6); HD.curve(X, [a, b, c], P.col, 0.8); HD.oval(X, c[0], c[1], H * 0.06, H * 0.1, '#2a2422', { lw: 0.6 }); }
    else if (sp.tail === 'wag') HD.limb(X, [pt(0, 0), pt(0.3, -0.25), pt(0.5, -0.5)], [H * 0.08, H * 0.07, H * 0.04], P.col, { lw });
    else if (sp.tail === 'thin') { const a = pt(0, 0), b = pt(0.25, 0.3), c = pt(0.35, 0.55); HD.curve(X, [a, b, c], OUT, 1.5); HD.curve(X, [a, b, c], P.dk, 0.75); }
    else HD.oval(X, x, y, H * 0.08, H * 0.07, P.col, { lw });
  }

  // ---------- body marks shared by all views (clip already set) ----------
  function marks(X, sp, P, q, cx, cy, rx, ry, seed, view) {
    const nf = Math.round(Math.min(34, (q.fur || 0) * 0.3));
    if (sp.stripes) for (let i = 0; i < (view === 'side' ? 7 : 4); i++) { const x = cx - rx * 0.85 + i * rx * (view === 'side' ? 0.28 : 0.55); if (view === 'side') HD.curve(X, [[x, cy - ry], [x + rx * 0.06, cy - ry * 0.3], [x - rx * 0.03, cy + ry * 0.2]], sp.stripes, 1); else for (const s of [-1, 1]) HD.curve(X, [[cx + s * rx, cy - ry * (0.6 - i * 0.35)], [cx + s * rx * 0.55, cy - ry * (0.45 - i * 0.35)]], sp.stripes, 1); }
    if (sp.spots) { D.ell(X, cx - rx * 0.35, cy - ry * 0.35, rx * 0.3, ry * 0.32, sp.spots, null); D.ell(X, cx + rx * 0.45, cy + ry * 0.1, rx * 0.22, ry * 0.26, sp.spots, null); D.ell(X, cx + rx * 0.05, cy + ry * 0.45, rx * 0.12, ry * 0.15, sp.spots, null); }
    if (sp.ribs) for (let i = 0; i < 4; i++) HD.curve(X, [[cx + rx * (0.05 + i * 0.18), cy - ry * 0.5], [cx + rx * (0.1 + i * 0.18), cy], [cx + rx * (0.05 + i * 0.18), cy + ry * 0.45]], rgba('#4a1e22', 0.75), 0.75);
    if (nf) fur(X, cx, cy, rx, ry, nf, rgba(shade(P.col, -0.45), 0.6), seed);
  }

  // ================= SIDE =================
  function quadSide(X, key, anim, f) {
    const q = CHARS[key].q, sp = SP[key], P = pal(q);
    const walk = anim === 'walk', att = anim === 'attack', sit = anim === 'sit', idle = anim === 'idle', p = f * T2, fi = Math.floor(f * 4) % 4;
    const H = q.hs, L = q.len, dep = q.depth, lw = lwOf(H), lg = q.legW, hr = H * sp.hr * 1.15;
    const shX = L * 0.5, hipX = -L * 0.5;
    const bob = walk ? -Math.abs(Math.sin(p)) * H * 0.05 : idle ? Math.sin(p) * H * 0.02 : 0;
    const rear = sp.rear && att ? [0.15, 0.5, 0.38, 0.1][fi] : 0, lunge = att && !sp.rear ? [-0.06, -0.1, 0.3, 0.12][fi] * L : 0;
    X.save(); X.translate(lunge, bob + (sit ? H * 0.22 : 0));
    if (rear) { X.translate(hipX, 0); X.rotate(-rear); X.translate(-hipX, 0); }
    const legTop = (front) => front ? [shX - lg * 0.2, -H + dep * 0.55] : [hipX + lg * 0.6, -H * 0.96 + dep * 0.45];
    const leg = (front, far, ph) => {
      const top = legTop(front), gh = -top[1];
      let a = walk ? Math.sin(p + ph) * 0.45 : att && front && !sp.rear ? [0.2, 0.4, -0.5, -0.2][fi] : 0;
      if (sit) a = front ? 0.1 : 1.2; if (rear && front) a = -1.0;
      const lift = walk ? Math.max(0, Math.cos(p + ph)) * H * 0.14 : 0;
      const rotp = (dx, dy) => { const c = Math.cos(-a), s = Math.sin(-a); return [top[0] + dx * c - dy * s, top[1] + dx * s + dy * c]; };
      let pts = front ? [top, rotp(-lg * 0.3, gh * 0.45), rotp(lg * 0.1, gh * 0.78), rotp(lg * 0.6, gh - 0.4)] : [top, rotp(lg * 1.3, gh * 0.38), rotp(-lg * 0.7, gh * 0.68), rotp(-lg * 0.2, gh - 0.4)];
      pts = pts.map((pt, i) => i < 2 ? pt : [pt[0] + (front ? lift * 0.4 : -lift * 0.2), pt[1] - lift * (i === 3 ? 1 : 0.6)]);
      const ws = front ? [lg * 1.8, lg * 1.2, lg * 0.85, lg * 0.95] : [lg * 2.5, lg * 1.4, lg * 0.85, lg * 0.95];
      X.save(); if (far) X.translate(lg * 0.5, -H * 0.04);
      HD.limb(X, pts, ws, far ? shade(P.leg, -0.36) : P.leg, { lw, li: far ? 0.2 : 0.32 });
      const pw = pts[3]; HD.oval(X, pw[0] + lg * 0.3, pw[1] + 0.1, lg * 0.85, lg * 0.48, far ? shade(P.paw, -0.2) : P.paw, { lw: lw * 0.8, li: 0.2 });
      if (sp.claws && !far) for (let i = 0; i < 3; i++) HD.pfill(X, [[pw[0] + lg * (0.5 + i * 0.3), pw[1] + 0.2], [pw[0] + lg * (0.75 + i * 0.3), pw[1] + 0.2], [pw[0] + lg * (1.05 + i * 0.3), pw[1] + 0.9]], BONE);
      X.restore();
    };
    leg(true, true, Math.PI); if (!sit) leg(false, true, 0);
    const wag = walk ? Math.sin(p) * H * 0.08 : key === 'dog' ? Math.sin(p * 4) * H * 0.06 : 0;
    tail(X, sp, P, H, hipX - L * 0.12, -H * 0.9, -1, sp.tail === 'wag' ? -1 : 1, wag, lw);
    // torso
    const hump = sp.hump ? H * 0.12 : 0, breathe = idle ? Math.sin(p) * 0.25 : 0;
    const body = [[hipX - L * 0.28, -H * 0.82], [hipX - L * 0.1, -H * 1.0 - breathe], [0, -H * 0.97 - breathe], [shX - L * 0.12, -H * 1.04 - hump - breathe], [shX + L * 0.22, -H * 0.98], [shX + L * 0.42, -H + dep * 0.6], [shX + L * 0.22, -H + dep * 1.02], [shX - L * 0.1, -H + dep * 1.08], [0, -H + dep * (1.0 - (q.tuck || 0) * 0.05)], [hipX + L * 0.05, -H + dep * 1.0], [hipX - L * 0.22, -H + dep * 0.85]];
    HD.blob(X, body, P.col, { lw: lw * 1.12, li: 0.32 });
    HD.clipTo(X, body, () => {
      HD.blob(X, [[hipX, -H + dep * 0.72], [shX + L * 0.3, -H + dep * 0.62], [shX + L * 0.3, -H + dep * 1.2], [hipX - L * 0.1, -H + dep * 1.2]], P.belly, { lw: 0, li: 0.15 });
      if (P.saddle) HD.blob(X, [[hipX - L * 0.3, -H * 1.05], [shX, -H * 1.1 - hump], [shX + L * 0.2, -H + dep * 0.3], [hipX, -H + dep * 0.3]], rgba(P.saddle, 0.85), { lw: 0, li: 0 });
      marks(X, sp, P, q, 0, -H + dep * 0.5, L * 0.75, dep * 0.6, q.seed || 3, 'side');
      HD.curve(X, [[shX - L * 0.05, -H * 0.98], [shX - L * 0.12, -H + dep * 0.75]], 'rgba(0,0,0,0.2)', 0.8); HD.curve(X, [[hipX + L * 0.15, -H * 0.95], [hipX + L * 0.1, -H + dep * 0.65]], 'rgba(0,0,0,0.2)', 0.8);
    });
    if (sp.crest) for (let i = 0; i < 9; i++) { const x = hipX - L * 0.15 + i * L * 0.16; HD.pfill(X, [[x - 0.8, -H * 1.0], [x + 0.6, -H * 1.18 - (i % 2) * H * 0.06], [x + 0.9, -H * 0.98]], sp.crest); }
    if (sp.spikes) for (let i = 0; i < 6; i++) spike(X, hipX - L * 0.1 + i * L * 0.2, -H * 1.0, -Math.PI / 2 - 0.5, H * (0.18 + (i % 2) * 0.08), H * 0.1, BONE);
    if (sp.collar) { HD.curve(X, [[shX + L * 0.2, -H * 1.0], [shX + L * 0.3, -H + dep * 0.55]], OUT, 2.6); HD.curve(X, [[shX + L * 0.2, -H * 1.0], [shX + L * 0.3, -H + dep * 0.55]], sp.collar, 1.5); HD.oval(X, shX + L * 0.32, -H + dep * 0.62, 0.9, 0.9, '#e8c040', { lw: 0.5 }); }
    if (sp.udder) HD.oval(X, hipX + L * 0.3, -H + dep * 1.08, L * 0.12, dep * 0.14, '#e8a8a0', { lw: 0.7, li: 0.3 });
    if (!sit) leg(false, false, Math.PI); else HD.oval(X, hipX + L * 0.05, -H * 0.38, L * 0.28, H * 0.26, P.col, { lw, li: 0.3 });
    leg(true, false, 0);
    // neck + head
    const jaw = att ? [0.2, 0.9, 1, 0.4][fi] : 0, nod = walk ? Math.sin(p * 2) * H * 0.03 : idle ? Math.sin(p) * H * 0.02 : 0;
    const hx = shX + L * 0.42 + hr * 0.55, hy = -H * (1.0 - (sp.headLow || 0)) + (q.headDy || 0) * 0.5 + nod + (att ? [0.02, -0.08, 0.06, 0][fi] * H : 0);
    HD.limb(X, [[shX + L * 0.1, -H + dep * 0.4], [hx - hr * 0.4, hy + hr * 0.15]], [dep * 0.55, hr * 0.8], P.col, { lw: 0 });
    X.save(); X.translate(hx, hy); X.rotate(att ? [0.1, -0.15, 0.15, 0.05][fi] : 0); headSide(X, key, q, sp, P, hr, jaw, lw); X.restore();
    X.restore();
  }

  // ================= FRONT / BACK =================
  function headFront(X, key, q, sp, P, hr, hy, jaw, lw) {
    const ml = sp.ml, mw = sp.mw;
    for (const s of [-1, 1]) ear(X, sp, P, hr, s * hr * 0.62, hy - hr * 0.72, s, false, lw, false);
    if (sp.horns) for (const s of [-1, 1]) horn(X, s * hr * 0.45, hy - hr * 0.7, s, hr, lw);
    HD.oval(X, 0, hy, hr, hr * 0.9, P.col, { lw: lw * 1.05, li: 0.34 });
    HD.clipTo(X, [[-hr, hy - hr], [hr, hy - hr], [hr, hy + hr], [-hr, hy + hr]], () => {
      if (sp.cheek) for (const s of [-1, 1]) HD.oval(X, s * hr * 0.5, hy + hr * 0.42, hr * 0.45, hr * 0.35, sp.cheek, { lw: 0, li: 0.1 });
      if (P.saddle) HD.pfill(X, [[-hr * 0.25, hy - hr * 0.9], [hr * 0.25, hy - hr * 0.9], [hr * 0.1, hy - hr * 0.3], [-hr * 0.1, hy - hr * 0.3]], rgba(P.saddle, 0.7));
      if (sp.stripes) { for (const s of [-1, 1]) for (let i = 0; i < 2; i++) HD.curve(X, [[s * hr, hy - hr * (0.1 - i * 0.3)], [s * hr * 0.6, hy - hr * (0.05 - i * 0.3)]], sp.stripes, 0.9); for (let i = 0; i < 3; i++) HD.curve(X, [[-hr * 0.2 + i * hr * 0.2, hy - hr * 0.95], [-hr * 0.12 + i * hr * 0.12, hy - hr * 0.55]], sp.stripes, 0.8); }
    });
    if (sp.ruff) for (const s of [-1, 1]) HD.blob(X, [[s * hr * 0.75, hy - hr * 0.1], [s * hr * 1.3, hy + hr * 0.3], [s * hr * 1.0, hy + hr * 0.45], [s * hr * 1.2, hy + hr * 0.7], [s * hr * 0.55, hy + hr * 0.75]], shade(P.col, 0.12), { lw: lw * 0.8, li: 0.2 });
    if (sp.brow) for (const s of [-1, 1]) HD.curve(X, [[s * hr * 0.15, hy - hr * 0.42], [s * hr * 0.55, hy - hr * 0.5]], rgba(shade(P.col, -0.55), 0.9), 0.9);
    // muzzle comes toward the viewer: the longer the snout, the bigger and lower it sits
    const my = hy + hr * (0.25 + ml * 0.2), mr = hr * (0.38 + ml * 0.1) * (mw / 0.55);
    if (jaw > 0.2) { HD.blob(X, [[-mr * 0.7, my + mr * 0.25], [mr * 0.7, my + mr * 0.25], [mr * 0.5, my + mr * (0.55 + jaw * 0.7)], [-mr * 0.5, my + mr * (0.55 + jaw * 0.7)]], '#4a1010', { lw: lw * 0.7, li: 0 }); if (sp.teeth) for (const s of [-1, 1]) HD.pfill(X, [[s * mr * 0.55 - 0.3, my + mr * 0.3], [s * mr * 0.55 + 0.3, my + mr * 0.3], [s * mr * 0.5, my + mr * 0.8]], BONE); }
    HD.oval(X, 0, my, mr, mr * 0.72, sp.disk ? sp.nose : P.muz, { lw: lw * 0.85, li: 0.3 });
    if (sp.disk) for (const s of [-1, 1]) D.ell(X, s * mr * 0.35, my + mr * 0.05, mr * 0.13, mr * 0.18, '#2a1410', null);
    else { HD.blob(X, [[-mr * 0.42, my - mr * 0.32], [mr * 0.42, my - mr * 0.32], [0, my + mr * 0.12]], sp.nose, { lw: 0.5, li: 0.4 }); HD.curve(X, [[0, my + mr * 0.12], [0, my + mr * 0.38]], OUT, 0.5); HD.curve(X, [[-mr * 0.42, my + mr * 0.48], [0, my + mr * 0.38], [mr * 0.42, my + mr * 0.48]], OUT, 0.5); }
    if (sp.teeth === 2) teeth(X, -mr * 0.6, mr * 0.6, my + mr * 0.4, 0.7, 5, BONE);
    if (sp.tusks) for (const s of [-1, 1]) HD.limb(X, [[s * mr * 0.75, my + mr * 0.2], [s * mr * 1.05, my - mr * 0.3], [s * mr * 0.95, my - mr * 0.75]], [mr * 0.18, mr * 0.12, mr * 0.04], BONE, { lw: 0.6 });
    const ey = hy - hr * 0.22, ex = hr * 0.42, er = hr * (sp.small ? 0.12 : 0.17);
    const eye = (x, y) => { D.ell(X, x, y, er, er * 0.9, sp.small ? sp.eye : '#fff8e8', null); if (!sp.small) { D.ell(X, x, y, er * 0.75, er * 0.8, sp.eye, null); D.ell(X, x, y, sp.slit ? er * 0.18 : er * 0.38, er * 0.6, '#111', null); } D.ell(X, x - er * 0.25, y - er * 0.3, er * 0.25, er * 0.25, '#fff', null); D.ell(X, x, y, er, er * 0.9, null, OUT, 0.45); };
    const pts = sp.eyes3 ? [[-ex, ey], [ex, ey], [0, ey - hr * 0.38]] : [[-ex * (sp.small ? 0.8 : 1), ey], [ex * (sp.small ? 0.8 : 1), ey]];
    for (const [x, y] of pts) eye(x, y);
  }
  function headBack(X, sp, P, hr, hy, lw) {
    for (const s of [-1, 1]) ear(X, sp, P, hr, s * hr * 0.62, hy - hr * 0.68, s, true, lw, false);
    if (sp.horns) for (const s of [-1, 1]) horn(X, s * hr * 0.45, hy - hr * 0.65, s, hr, lw);
    HD.oval(X, 0, hy, hr, hr * 0.86, shade(P.col, -0.06), { lw: lw * 1.05, li: 0.3 });
    if (P.saddle) HD.pfill(X, [[-hr * 0.25, hy - hr * 0.8], [hr * 0.25, hy - hr * 0.8], [hr * 0.15, hy + hr * 0.6], [-hr * 0.15, hy + hr * 0.6]], rgba(P.saddle, 0.6));
    if (sp.stripes) for (let i = 0; i < 3; i++) HD.curve(X, [[-hr * 0.5 + i * hr * 0.5, hy - hr * 0.8], [-hr * 0.4 + i * hr * 0.4, hy - hr * 0.2]], sp.stripes, 0.8);
    if (sp.collar) { HD.curve(X, [[-hr * 0.8, hy + hr * 0.62], [0, hy + hr * 0.82], [hr * 0.8, hy + hr * 0.62]], OUT, 2.4); HD.curve(X, [[-hr * 0.8, hy + hr * 0.62], [0, hy + hr * 0.82], [hr * 0.8, hy + hr * 0.62]], sp.collar, 1.4); }
  }
  function quadFB(X, key, anim, f, back) {
    const q = CHARS[key].q, sp = SP[key], P = pal(q);
    const walk = anim === 'walk', att = anim === 'attack', sit = anim === 'sit', p = f * T2, fi = Math.floor(f * 4) % 4;
    const H = q.hs, W = Math.max(q.depth * 1.15, H * 0.5), lw = lwOf(H), lg = q.legW, hr = H * sp.hr;
    const bob = walk ? -Math.abs(Math.sin(p * 2)) * H * 0.04 : Math.sin(p) * H * 0.015;
    const rearUp = att && sp.rear ? [0.2, 0.7, 1, 0.4][fi] : 0, lunge = att && !sp.rear ? [0.2, 0.6, 1, 0.4][fi] : 0;
    const leg = (x, top, footY, w, c, lift, clawed) => { const ft = [x * 1.02, footY - lift];
      HD.limb(X, [[x, top], [x * 1.04, (top + ft[1]) / 2], ft], [w * 1.3, w, w * 0.9], c, { lw, li: 0.3 });
      HD.oval(X, ft[0], ft[1] + 0.2, w * 0.95, w * 0.55, P.paw, { lw: lw * 0.8, li: 0.2 });
      if (clawed) for (const k of [-1, 0, 1]) HD.pfill(X, [[ft[0] + k * w * 0.5 - 0.35, ft[1] + 0.4], [ft[0] + k * w * 0.5 + 0.35, ft[1] + 0.4], [ft[0] + k * w * 0.55, ft[1] + 1.5]], BONE); };
    const ph = (o) => walk ? Math.max(0, Math.sin(p + o)) * H * 0.12 : 0;
    if (!sit) for (const s of [-1, 1]) leg(s * W * 0.7, -H * 0.62, -H * 0.12, lg * 0.95, shade(P.leg, -0.3), ph(s > 0 ? Math.PI : 0), false);
    X.save(); X.translate(0, bob - rearUp * H * 0.35);
    const wag = Math.sin(p * (key === 'dog' ? 4 : 1)) * (walk || key === 'dog' ? H * 0.08 : H * 0.02);
    const hump = sp.hump ? H * 0.1 : 0;
    if (!back) {
      tail(X, sp, P, H, W * 0.35, -H * 1.3, 0.55, -1, wag, lw);
      const backS = [[-W * 0.95, -H * 0.8], [-W * 0.88, -H * 1.08], [-W * 0.66, -H * 1.3], [-W * 0.34, -H * 1.42 - hump], [0, -H * 1.45 - hump], [W * 0.34, -H * 1.42 - hump], [W * 0.66, -H * 1.3], [W * 0.88, -H * 1.08], [W * 0.95, -H * 0.8], [0, -H * 0.66]];
      HD.blob(X, backS, shade(P.col, -0.1), { lw: lw * 1.1, li: 0.3 });
      HD.clipTo(X, backS, () => { if (P.saddle) HD.oval(X, 0, -H * 1.25, W * 0.55, H * 0.35, rgba(P.saddle, 0.85), { lw: 0, li: 0 }); HD.curve(X, [[0, -H * 1.6], [0, -H * 0.9]], rgba(shade(P.col, -0.45), 0.45), 0.6); marks(X, sp, P, q, 0, -H * 1.2, W, H * 0.4, 1, 'fb'); });
      if (sp.spikes) for (let i = 0; i < 4; i++) spike(X, (i - 1.5) * W * 0.4, -H * (1.2 + (i % 2) * 0.1), -Math.PI / 2 + (i - 1.5) * 0.3, H * 0.22, H * 0.1, BONE);
      if (sp.crest) for (let i = 0; i < 7; i++) HD.pfill(X, [[(i - 3) * W * 0.12 - 0.7, -H * 1.36], [(i - 3) * W * 0.13, -H * 1.56 - (i % 2) * H * 0.05], [(i - 3) * W * 0.12 + 0.7, -H * 1.36]], sp.crest);
      const chest = [[-W, -H * 0.72], [-W * 0.8, -H * 0.98], [0, -H * 1.04], [W * 0.8, -H * 0.98], [W, -H * 0.72], [W * 0.75, -H * 0.42], [0, -H * 0.36], [-W * 0.75, -H * 0.42]];
      HD.blob(X, chest, P.col, { lw: lw * 1.12, li: 0.32 });
      HD.clipTo(X, chest, () => { HD.oval(X, 0, -H * 0.55, W * 0.5, H * 0.22, P.belly, { lw: 0, li: 0.15 }); marks(X, sp, P, q, 0, -H * 0.7, W, H * 0.3, 3, 'fb'); });
      if (sp.collar) { HD.curve(X, [[-W * 0.55, -H * 0.88], [0, -H * 0.8], [W * 0.55, -H * 0.88]], OUT, 2.6); HD.curve(X, [[-W * 0.55, -H * 0.88], [0, -H * 0.8], [W * 0.55, -H * 0.88]], sp.collar, 1.5); HD.oval(X, 0, -H * 0.76, 0.9, 0.9, '#e8c040', { lw: 0.5 }); }
    } else {
      const backR = [[-W * 0.95, -H * 0.8], [-W * 0.88, -H * 1.1], [-W * 0.7, -H * 1.32], [-W * 0.38, -H * 1.44 - hump], [0, -H * 1.46 - hump], [W * 0.38, -H * 1.44 - hump], [W * 0.7, -H * 1.32], [W * 0.88, -H * 1.1], [W * 0.95, -H * 0.8], [0, -H * 0.7]];
      HD.blob(X, backR, shade(P.col, -0.1), { lw: lw * 1.1, li: 0.3 });
      HD.clipTo(X, backR, () => { if (P.saddle) HD.oval(X, 0, -H * 1.15, W * 0.5, H * 0.28, rgba(P.saddle, 0.85), { lw: 0, li: 0 }); HD.curve(X, [[0, -H * 1.44], [0, -H * 0.9]], rgba(shade(P.col, -0.45), 0.45), 0.6); marks(X, sp, P, q, 0, -H * 1.1, W * 0.9, H * 0.35, 7, 'fb'); });
      if (sp.spikes) for (let i = 0; i < 4; i++) spike(X, (i - 1.5) * W * 0.4, -H * 1.36, -Math.PI / 2 + (i - 1.5) * 0.3, H * 0.22, H * 0.1, BONE);
      if (sp.crest) for (let i = 0; i < 7; i++) HD.pfill(X, [[(i - 3) * W * 0.12 - 0.7, -H * 1.4], [(i - 3) * W * 0.13, -H * 1.6 - (i % 2) * H * 0.05], [(i - 3) * W * 0.12 + 0.7, -H * 1.4]], sp.crest);
      headBack(X, sp, P, hr, -H * (1.42 - (sp.headLow || 0) * 0.5) - hump, lw);
      HD.oval(X, 0, -H * 0.68, W * 1.02, H * 0.34, P.col, { lw: lw * 1.12, li: 0.32 });
      HD.clipTo(X, [[-W * 1.02, -H * 0.68], [0, -H * 1.02], [W * 1.02, -H * 0.68], [0, -H * 0.34]], () => {
        for (const s of [-1, 1]) HD.oval(X, s * W * 0.5, -H * 0.62, W * 0.42, H * 0.22, shade(P.col, 0.1), { lw: 0, li: 0.3 });
        HD.curve(X, [[0, -H * 0.96], [0, -H * 0.5]], rgba(shade(P.col, -0.45), 0.6), 0.7); marks(X, sp, P, q, 0, -H * 0.7, W, H * 0.3, 5, 'fb');
      });
      if (sp.udder) HD.oval(X, 0, -H * 0.4, W * 0.3, H * 0.09, '#e8a8a0', { lw: 0.7, li: 0.3 });
      tail(X, sp, P, H, 0, -H * 0.9, 0, 1, wag, lw);
    }
    X.restore();
    if (!sit) for (const s of [-1, 1]) { if (rearUp > 0.3 && !back) continue; leg(s * W * 0.58, -H * 0.5 + bob, 0, lg * (back ? 1.2 : 1.1), P.leg, ph(s > 0 ? 0 : Math.PI), sp.claws && !back); }
    else for (const s of [-1, 1]) { HD.oval(X, s * W * 0.8, -H * 0.28, W * 0.38, H * 0.2, P.col, { lw, li: 0.3 }); leg(s * W * 0.4, -H * 0.52, 0, lg, P.leg, 0, false); }
    if (!back) {
      X.save(); X.translate(0, bob - rearUp * H * 0.35);
      if (rearUp > 0.3) for (const s of [-1, 1]) { const pw = [s * W * 0.95, -H * (0.95 + rearUp * 0.2)]; HD.limb(X, [[s * W * 0.5, -H * 0.66], pw], [lg * 1.4, lg * 1.1], P.leg, { lw }); HD.oval(X, pw[0], pw[1], lg * 1.2, lg, P.paw, { lw: lw * 0.8 }); for (const k of [-1, 0, 1]) HD.pfill(X, [[pw[0] + k - 0.35, pw[1] - lg * 0.8], [pw[0] + k + 0.35, pw[1] - lg * 0.8], [pw[0] + k * 1.3, pw[1] - lg * 1.9]], BONE); }
      headFront(X, key, q, sp, P, hr * (1 + lunge * 0.1), -H * (1.0 - (sp.headLow || 0) - lunge * 0.1), att ? [0.3, 0.6, 1, 0.5][fi] : 0, lw);
      X.restore();
      if (rearUp > 0.3) for (const s of [-1, 1]) leg(s * W * 0.5, -H * 0.4, 0, lg * 1.2, P.leg, 0, false);
    }
  }
  HD.QUAD = { SP, quadSide, quadFB };
  for (const key of Object.keys(SP)) {
    if (!CHARS[key] || !CHARS[key].q) continue;
    const def = CHARS[key], bw = def.box ? def.box[0] : 60, bh = def.box ? def.box[1] : 40;
    const anims = Object.assign({}, ANIMS, (key === 'dog' || key === 'cat') ? { sit: 4 } : {});
    const W = Math.ceil(bw * 1.15), Hh = Math.ceil(bh * 1.35);
    const box = { W, H: Hh, ax: W / 2, ay: Hh - 3 };
    HD.drawers[key] = (k) => HD.bake(k, box, anims, (X, a, f, d) => d === 'side' ? quadSide(X, k, a, f) : quadFB(X, k, a, f, d === 'up'));
  }
})();
