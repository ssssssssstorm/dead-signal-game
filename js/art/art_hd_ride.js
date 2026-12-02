'use strict';
// ===== HD rides (v1.18 art pass): horse and off-road car in all four directions, with the player riding / driving =====
// The mounted player is baked into separate sprite sets (horse_m/horse_f, car_m/car_f) so rider, saddle and the horse's head
// are layered correctly and move together frame by frame. Gameplay entities, colliders and speeds are untouched.
(() => {
  const TAU2 = Math.PI * 2;
  const HC = { coat: '#a2622f', coatD: '#7a4320', pt: '#2e1d14', ptL: '#4a3022', muzzle: '#5a3b2b', blaze: '#f2eadb', hoof: '#3b2b20', sock: '#efe6d4',
    saddle: '#6c3d1f', saddleL: '#91562b', blanket: '#a8332b', stripe: '#e6c26a', metal: '#cfc8b4', strap: '#3e2416' };
  // ---------------- rider helpers ----------------
  // upper body of the player (idle frame, clipped above the belt) placed so the belt sits on the seat
  function riderTorso(X, rk, dir, sx, sy, cut = -10.2) {
    if (!rk) return; if (!SPR[rk]) bakeChar(rk); const d = SPR[rk][dir]; const fr = (d['idle:fist'] || d.idle)[0];
    X.save(); X.beginPath(); X.rect(sx - 30, sy - 60, 60, 60 + 0.01); X.clip();
    X.drawImage(fr.c, sx - fr.ax, sy - cut - fr.ay, fr.w, fr.h); X.restore();
  }
  const riderCol = (rk) => { const c = (CHARS[rk] && CHARS[rk].c) || {}; return { pants: c.pants || '#3a3548', boots: c.boots || '#3a2a20', top: c.top || '#4a5e4a' }; };
  function riderLeg(X, rk, pts, ws) { const c = riderCol(rk); const n = pts.length; HD.limb(X, pts.slice(0, n - 1), ws.slice(0, n - 1), c.pants, { lw: 1 }); const b = pts[n - 2], f = pts[n - 1];
    HD.limb(X, [b, f], [ws[n - 2] + 0.4, ws[n - 1]], c.boots, { lw: 1 }); HD.hi(X, [[b[0] - 0.4, b[1] + 0.4], [f[0] - 0.4, f[1] - 0.3]], 0.45, 0.25); }
  // ---------------- horse parts ----------------
  function hoofSide(X, f, a) { X.save(); X.translate(f[0], f[1]); X.rotate(a * 0.6); HD.poly(X, [[-1.7, -1.6], [1.6, -1.6], [2.5, 0.6], [-1.9, 0.6]], HC.hoof, { lw: 0.8, li: 0.2 }); D.line(X, [[-1.6, -1.1], [1.7, -1.1]], 'rgba(255,240,220,0.25)', 0.35); X.restore(); }
  function legSide(X, root, l1, l2, a1, a2, ws, col, sock, far) {
    const [k, f] = HD.leg2(root, l1, a1, l2, a2);
    const ptc = far ? shade(HC.pt, -0.2) : HC.pt;
    HD.limb(X, [root, k], [ws[0], ws[1]], col, { lw: 1 });
    HD.limb(X, [k, [f[0], f[1] - 1.2]], [ws[1], ws[2]], sock ? (far ? shade(HC.sock, -0.25) : HC.sock) : ptc, { lw: 1 });
    D.ell(X, k[0], k[1], ws[1] * 0.55, ws[1] * 0.5, rgba(far ? '#000000' : '#ffffff', 0.08), null);
    hoofSide(X, [f[0], f[1] + 0.2], a2);
    return f;
  }
  function horseSide(X, anim, f, rk) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * TAU2;
    const bob = walk ? -Math.abs(Math.sin(p * 2)) * 0.9 : 0, nod = walk ? Math.sin(p * 2) * 0.9 : Math.sin(p) * 0.4, swish = Math.sin(p + (walk ? 0 : 1)) * (walk ? 2.2 : 1.6);
    const breathe = anim === 'idle' ? Math.sin(p) * 0.25 : 0;
    const rear = att ? [0, 0.2, 0.34, 0.14][Math.floor(f * 4) % 4] : 0;
    X.save(); X.translate(-21, 0); X.rotate(-rear); X.translate(21, 0);
    const legA = (off) => walk ? 0.42 * Math.sin(p + off * TAU2) : 0, legB = (off) => walk ? Math.max(0, Math.cos(p + off * TAU2)) : 0;
    const coatF = shade(HC.coat, -0.22);
    // far legs
    const tuck = rear * 3.2;
    legSide(X, [-16, -20 + bob], 10, 8.5, -0.18 + legA(0.5), -0.18 + legA(0.5) + 0.26 - legB(0.5) * 0.9, [5.6, 3.4, 2.5], coatF, false, true);
    legSide(X, [12, -19 + bob], 9.5, 8.5, legA(0.75) + tuck * 0.25, legA(0.75) - legB(0.75) * 1.2 - tuck * 0.6, [5, 3.4, 2.5], coatF, false, true);
    X.save(); X.translate(0, bob);
    // tail
    const tl = [[-26, -29], [-31.5, -25 + swish * 0.2], [-34 + swish * 0.4, -16], [-33 + swish, -6.5]];
    HD.limb(X, tl, [3.6, 5.6, 6.2, 2.4], HC.pt, { lw: 1 });
    for (const k of [-1, 0, 1]) HD.curve(X, [[-28, -27.5 + k], [-32.5 + k * 0.6, -18], [-33 + swish + k * 0.9, -8]], 'rgba(120,80,56,0.55)', 0.4);
    // barrel
    const body = [[-27.5, -26.5], [-24.5, -31.8 + breathe], [-15, -33.2 + breathe], [-5, -30.8 + breathe], [5, -31.2 + breathe], [12.5, -33], [19.5, -29], [22.3, -23], [19.4, -17.6], [8, -16.2 - breathe], [-6, -16.2 - breathe], [-17, -17.2], [-25.2, -20]];
    HD.blob(X, body, HC.coat, { lw: 1.2, li: 0.3, dk: 0.42 });
    HD.clipTo(X, body, () => {
      HD.fill(X, [[-20, -18.5], [-4, -17.8], [12, -18.2], [12, -14], [-20, -14]], rgba(HC.coatD, 0.55));
      D.ell(X, -14, -29.5, 8, 2, 'rgba(255,236,200,0.22)', null); D.ell(X, 4, -29, 7, 1.4, 'rgba(255,236,200,0.16)', null);
    });
    HD.lo(X, [[-9, -18.5], [-11, -23], [-10, -27]], 0.5, 0.22); HD.lo(X, [[4, -18], [6, -22]], 0.45, 0.18);
    // neck + head
    X.save(); X.translate(0, nod);
    const neck = [[8.5, -29.5], [13.5, -39], [19, -46.2], [24, -50], [27.6, -47.4], [25.6, -40.5], [23.6, -32.5], [21, -24]];
    HD.blob(X, neck, HC.coat, { lw: 1.15, li: 0.3 });
    HD.lo(X, [[22.5, -26], [24.2, -34], [25.6, -42]], 0.6, 0.22);
    const head = [[21.6, -49], [25.6, -52.4], [30.4, -50.4], [36, -43.4], [39.3, -38.4], [38.6, -35], [34.4, -34.4], [30.2, -37], [25.2, -42], [21, -45]];
    // far ear, then head
    HD.blob(X, [[23, -50.4], [21.7, -56.3], [25.2, -51.5]], shade(HC.coat, -0.25), { lw: 0.8 });
    HD.blob(X, head, HC.coat, { lw: 1.15, li: 0.32 });
    HD.clipTo(X, head, () => {
      HD.fill(X, [[27.3, -51.5], [29.8, -50.2], [38, -40], [37.5, -37], [36, -38.5]], HC.blaze);
      HD.fill(X, [[33, -36], [36, -42.5], [40, -39], [40, -34], [33, -33.5]], rgba(HC.muzzle, 0.85));
      D.ell(X, 27.5, -40.5, 3.2, 2.4, 'rgba(0,0,0,0.14)', null);
    });
    D.ell(X, 36.7, -38.3, 0.75, 0.55, '#1a0e08', null, 0, -0.6); HD.ink(X, [[38.6, -35.6], [36.2, -35.5], [35.3, -36.2]], 0.45);
    HD.eye(X, 29.4, -45.6, 1.15, 1.3, '#2a1508', { look: 1, ir: 0.8, pr: 0.42, brow: false, lw: 0.5 });
    HD.curve(X, [[28, -46.8], [29.4, -47.4], [31, -46.6]], OUT, 0.55);
    HD.blob(X, [[24.4, -50.6], [24.4 + (anim === 'idle' && f > 0.7 ? -1.2 : 0), -57.2], [27.4, -51.3]], HC.coat, { lw: 0.85 });
    HD.fill(X, [[24.9, -51], [25 + (anim === 'idle' && f > 0.7 ? -0.9 : 0), -55.4], [26.4, -51.3]], '#5a2e1c');
    // mane + forelock
    const mane = [[23.6, -52], [20.4, -50.4], [16.4, -46.6], [12, -40.6], [8, -33.4], [6.2, -29.6], [10, -30.4], [12.8, -35.4], [16.6, -41.4], [20.6, -46.4]];
    HD.blob(X, mane, HC.pt, { lw: 0.9, li: 0.18 });
    for (let i = 0; i < 5; i++) { const t = i / 4, x0 = lerp(22, 8.5, t), y0 = lerp(-50, -32, t); HD.curve(X, [[x0, y0], [x0 - 2.2, y0 + 2.6], [x0 - 3.2, y0 + 4.8]], 'rgba(120,84,60,0.55)', 0.4); }
    HD.blob(X, [[25.4, -51.8], [28.4, -51.4], [29.6, -48.4], [27.4, -49.2]], HC.pt, { lw: 0.7 });
    // bridle
    D.line(X, [[25.8, -50.4], [33.6, -36.2]], HC.strap, 0.75); D.line(X, [[32.5, -40.8], [37.6, -40.6]], HC.strap, 0.75); D.line(X, [[26.4, -49], [27.5, -46.5]], HC.strap, 0.65);
    D.ell(X, 35.2, -35.4, 0.9, 0.9, null, HC.metal, 0.5);
    X.restore();
    // near legs (front, hind) + muscle masses over the roots
    legSide(X, [-19, -20], 10, 8.5, -0.18 + legA(0), -0.18 + legA(0) + 0.26 - legB(0) * 0.9, [6.4, 3.8, 2.7], HC.coat, true, false);
    legSide(X, [15, -19], 9.5, 8.5, legA(0.25) + tuck * 0.3, legA(0.25) - legB(0.25) * 1.2 - tuck * 0.7, [5.6, 3.7, 2.7], HC.coat, false, false);
    HD.blob(X, [[-27, -26], [-22.6, -31], [-14.4, -28.6], [-12.4, -22], [-16.6, -16.4], [-23.4, -18.8]], HC.coat, { lw: 0.6, li: 0.32, dk: 0.3 });
    HD.blob(X, [[8.6, -29], [14.8, -30.8], [20.2, -25.6], [18.6, -17.4], [13, -17], [9.6, -22.6]], HC.coat, { lw: 0.6, li: 0.32, dk: 0.3 });
    HD.hi(X, [[-24, -29.5], [-19, -31], [-15, -29.8]], 0.7, 0.3); HD.hi(X, [[11, -29.8], [15.4, -30]], 0.6, 0.28);
    // saddle: blanket, girth, seat, stirrup
    HD.blob(X, [[-10.6, -31.6], [5.4, -31.4], [6.6, -22.5], [-11.2, -22.8]], HC.blanket, { lw: 0.9 });
    D.line(X, [[-10.6, -24.6], [6.4, -24.4]], HC.stripe, 0.7); D.line(X, [[-10.8, -23.4], [6.5, -23.2]], shade(HC.blanket, -0.35), 0.4);
    D.line(X, [[0, -24], [0.6, -16.4]], HC.strap, 1.3);
    HD.blob(X, [[-9.6, -33.6], [-7, -31.4], [2, -31.2], [4.6, -34.6], [5.4, -31], [3.2, -28.2], [-7.4, -28.2], [-10.2, -30.4]], HC.saddle, { lw: 1, li: 0.34 });
    HD.hi(X, [[-6.6, -31.2], [1.6, -31]], 0.55, 0.35);
    if (!rk) { D.line(X, [[-2.2, -29], [-2, -21.5]], HC.strap, 0.7); HD.rbox(X, -3.6, -21.8, 3.2, 1.6, 0.6, '#8d8a80', { lw: 0.6 }); }
    // reins from the bit to the saddle horn
    X.save(); X.translate(0, nod * 0.5); HD.curve(X, [[35, -35.6], [26, -33], [rk ? 1.6 : 4.6, rk ? -32.4 : -33.6]], HC.strap, 0.55); X.restore();
    if (rk) {
      riderTorso(X, rk, 'side', -2.6, -30.6);
      riderLeg(X, rk, [[-2.4, -31], [4.6, -26.4], [3.2, -18.4], [5.6, -17.2]], [4.2, 3.4, 3, 2.6]);
      D.line(X, [[3.6, -27], [3.2, -18.6]], HC.strap, 0.55); HD.rbox(X, 2.2, -18.2, 5, 1.4, 0.5, HC.metal, { lw: 0.55 });
    }
    X.restore(); X.restore();
  }
  function horseFront(X, anim, f, rk) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * TAU2;
    const bob = walk ? -Math.abs(Math.sin(p * 2)) * 0.9 : 0, nod = walk ? Math.sin(p * 2) * 0.8 : Math.sin(p) * 0.35;
    const lift = (off) => walk ? Math.max(0, Math.sin(p + off * TAU2)) : 0;
    const rear = att ? [0, 2.5, 4, 1.5][Math.floor(f * 4) % 4] : 0;
    const coatF = shade(HC.coat, -0.2);
    X.save(); X.translate(0, -rear);
    // hind legs (far, higher on screen)
    for (const s of [-1, 1]) { const l = lift(s > 0 ? 0.5 : 0) * 2.4; const root = [s * 8.4, -22 + bob], foot = [s * 8.8, -2.6 - l + rear];
      HD.limb(X, [root, [s * 8.7, -11 - l * 0.5], [foot[0], foot[1] - 1]], [5, 3.4, 2.4], coatF, { lw: 1 }); HD.rbox(X, foot[0] - 2, foot[1] - 1.4, 4, 2, 0.8, shade(HC.hoof, -0.2), { lw: 0.7 }); }
    X.save(); X.translate(0, bob);
    HD.oval(X, 0, -45.5, 11.4, 6.2, shade(HC.coat, -0.12), { lw: 1.1 });
    const barrel = [[-12.5, -45], [-6, -48.6], [6, -48.6], [12.5, -45], [13.8, -32], [12.4, -21], [0, -18], [-12.4, -21], [-13.8, -32]];
    HD.blob(X, barrel, HC.coat, { lw: 1.15, li: 0.3 });
    HD.clipTo(X, barrel, () => D.ell(X, -5, -44, 6, 2.4, 'rgba(255,236,200,0.2)', null));
    // saddle (seen from the front, receding upward)
    HD.blob(X, [[-13.6, -44.6], [0, -46], [13.6, -44.6], [14.6, -31.6], [0, -29.6], [-14.6, -31.6]], HC.blanket, { lw: 0.95 });
    D.line(X, [[-14.2, -34], [0, -32.2], [14.2, -34]], HC.stripe, 0.75);
    HD.blob(X, [[-8.6, -46.6], [0, -48.2], [8.6, -46.6], [9.6, -37.6], [0, -35.4], [-9.6, -37.6]], HC.saddle, { lw: 1, li: 0.34 });
    HD.blob(X, [[-6.4, -49.4], [0, -50.6], [6.4, -49.4], [5.4, -46.6], [-5.4, -46.6]], shade(HC.saddle, -0.15), { lw: 0.8 });
    for (const s of [-1, 1]) { D.line(X, [[s * 11, -37], [s * 14.2, -22]], HC.strap, 0.8); if (!rk) HD.rbox(X, s * 14.2 - 1.8, -23, 3.6, 2.2, 0.8, '#8d8a80', { lw: 0.6 }); }
    if (rk) {
      riderTorso(X, rk, 'down', 0, -42.4);
      for (const s of [-1, 1]) riderLeg(X, rk, [[s * 5.5, -42.6], [s * 12.2, -37.6], [s * 14.4, -27.6], [s * 15.2, -24.2]], [4.4, 3.6, 3.1, 2.8]);
    }
    // chest + front legs
    for (const s of [-1, 1]) { const l = lift(s > 0 ? 0.25 : 0.75) * 3.2; const root = [s * 5.6, -21], knee = [s * 5.9, -10.6 - l * 0.8], foot = [s * 5.8, -0.2 - l + rear];
      HD.limb(X, [root, knee], [5.8, 4], HC.coat, { lw: 1 }); HD.limb(X, [knee, [foot[0], foot[1] - 1]], [4, 2.8], s < 0 ? HC.sock : HC.pt, { lw: 1 });
      HD.rbox(X, foot[0] - 2.3, foot[1] - 1.6, 4.6, 2.4, 0.9, HC.hoof, { lw: 0.8 }); D.ell(X, knee[0], knee[1], 1.7, 1.2, 'rgba(255,255,255,0.1)', null); }
    const chest = [[-9.8, -31.4], [0, -33.6], [9.8, -31.4], [10.6, -22], [6.2, -15.6], [0, -14.6], [-6.2, -15.6], [-10.6, -22]];
    HD.blob(X, chest, HC.coat, { lw: 1.1, li: 0.32 });
    HD.lo(X, [[0, -30], [0, -17]], 0.6, 0.22); HD.hi(X, [[-7, -28], [-4, -30.5]], 0.6, 0.3);
    // neck, mane, head
    X.save(); X.translate(0, nod);
    HD.blob(X, [[-6.4, -40.5], [6.4, -40.5], [7.4, -29.6], [0, -25.6], [-7.4, -29.6]], HC.coat, { lw: 1.05 });
    HD.fill(X, [[-6.4, -40.5], [-3.2, -41.5], [-4.2, -30.4], [-7.4, -30.8]], HC.pt);
    for (const s of [-1, 1]) { HD.blob(X, [[s * 2.6, -43.4], [s * 7.6, -49.2], [s * 5.4, -42]], HC.coat, { lw: 0.85 }); HD.fill(X, [[s * 3.3, -43.6], [s * 6.7, -47.6], [s * 5.1, -42.8]], '#5a2e1c'); }
    const head = [[-5, -42.2], [-2.8, -44.6], [2.8, -44.6], [5, -42.2], [4.8, -36], [3.8, -29], [3.5, -24.4], [0, -22.4], [-3.5, -24.4], [-3.8, -29], [-4.8, -36]];
    HD.blob(X, head, HC.coat, { lw: 1.15, li: 0.32 });
    HD.clipTo(X, head, () => { HD.fill(X, [[-1.1, -44.6], [1.1, -44.6], [0.9, -27.5], [0, -26.5], [-0.9, -27.5]], HC.blaze); HD.fill(X, [[-5, -28.4], [5, -28.4], [5, -21], [-5, -21]], rgba(HC.muzzle, 0.9)); });
    for (const s of [-1, 1]) D.ell(X, s * 1.9, -24.6, 0.75, 1.05, '#1a0e08', null, 0, s * 0.35);
    HD.ink(X, [[-1.6, -22.9], [0, -22.5], [1.6, -22.9]], 0.4);
    for (const s of [-1, 1]) { HD.eye(X, s * 4.7, -38.6, 1.2, 1.4, '#2a1508', { look: s, ir: 0.8, pr: 0.42, brow: false, lw: 0.5 }); HD.curve(X, [[s * 3.6, -40.3], [s * 4.9, -40.9], [s * 6, -40.1]], OUT, 0.5); }
    HD.blob(X, [[-2.6, -45], [0, -46.6], [2.6, -45], [1.2, -40.8], [0, -40], [-1.2, -40.8]], HC.pt, { lw: 0.7 });
    D.line(X, [[-4.9, -41.4], [4.9, -41.4]], HC.strap, 0.7); D.line(X, [[-3.9, -29.2], [3.9, -29.2]], HC.strap, 0.75);
    for (const s of [-1, 1]) { D.line(X, [[s * 4.9, -41.4], [s * 3.8, -27.6]], HC.strap, 0.65); D.ell(X, s * 3.9, -26.6, 0.9, 0.9, null, HC.metal, 0.5); HD.curve(X, [[s * 3.9, -26.6], [s * 6.2, -30], [s * (rk ? 5.2 : 4.4), -36]], HC.strap, 0.5); }
    X.restore();
    X.restore(); X.restore();
  }
  function horseBack(X, anim, f, rk) {
    const walk = anim === 'walk', att = anim === 'attack', p = f * TAU2;
    const bob = walk ? -Math.abs(Math.sin(p * 2)) * 0.9 : 0, swish = Math.sin(p + (walk ? 0 : 1)) * (walk ? 1.8 : 1.3);
    const lift = (off) => walk ? Math.max(0, Math.sin(p + off * TAU2)) : 0;
    const rear = att ? [0, 2.2, 3.6, 1.2][Math.floor(f * 4) % 4] : 0;
    const coatF = shade(HC.coat, -0.22);
    // front legs (far)
    for (const s of [-1, 1]) { const l = lift(s > 0 ? 0.25 : 0.75) * 2.4; const foot = [s * 6, -2.8 - l - rear * 0.6];
      HD.limb(X, [[s * 6, -20 + bob - rear], [s * 6.2, -11 - l * 0.6 - rear * 0.6], [foot[0], foot[1] - 1]], [4.8, 3.2, 2.4], coatF, { lw: 1 }); HD.rbox(X, foot[0] - 2, foot[1] - 1.4, 4, 2, 0.8, shade(HC.hoof, -0.2), { lw: 0.7 }); }
    X.save(); X.translate(0, bob);
    // neck + back of head, far away
    X.save(); X.translate(0, -rear);
    HD.blob(X, [[-6, -44], [-4.6, -53], [0, -55.4], [4.6, -53], [6, -44], [0, -42]], shade(HC.coat, -0.08), { lw: 1.05 });
    for (const s of [-1, 1]) { HD.blob(X, [[s * 1.8, -54.8], [s * 4.6, -60.8], [s * 4.6, -54.2]], shade(HC.coat, -0.1), { lw: 0.8 }); }
    HD.blob(X, [[-1.8, -55.4], [1.8, -55.4], [1.6, -43.6], [0, -42.4], [-1.6, -43.6]], HC.pt, { lw: 0.75 });
    X.restore();
    const barrel = [[-12.2, -46.4], [0, -49.4], [12.2, -46.4], [13.8, -34], [12.2, -22], [0, -19], [-12.2, -22], [-13.8, -34]];
    HD.blob(X, barrel, HC.coat, { lw: 1.15, li: 0.3 });
    HD.blob(X, [[-13.4, -45.6], [0, -47], [13.4, -45.6], [14.4, -33.4], [0, -31.4], [-14.4, -33.4]], HC.blanket, { lw: 0.95 });
    D.line(X, [[-14, -35.6], [0, -33.8], [14, -35.6]], HC.stripe, 0.75);
    HD.blob(X, [[-8.4, -46.4], [0, -47.8], [8.4, -46.4], [9.4, -38.6], [0, -36.6], [-9.4, -38.6]], HC.saddle, { lw: 1, li: 0.34 });
    for (const s of [-1, 1]) { D.line(X, [[s * 10.5, -38.6], [s * 14.2, -24]], HC.strap, 0.8); if (!rk) HD.rbox(X, s * 14.2 - 1.8, -25, 3.6, 2.2, 0.8, '#8d8a80', { lw: 0.6 }); }
    if (rk) {
      riderTorso(X, rk, 'up', 0, -41.4);
      for (const s of [-1, 1]) riderLeg(X, rk, [[s * 5.4, -41.6], [s * 12.4, -37.4], [s * 15, -29], [s * 15.6, -25.4]], [4.4, 3.6, 3.1, 2.8]);
    }
    // rump, tail, hind legs (near)
    for (const s of [-1, 1]) { const l = lift(s > 0 ? 0.5 : 0) * 3; const root = [s * 8.2, -22], hock = [s * 8.8, -10.2 - l * 0.7], foot = [s * 8.5, -0.2 - l];
      HD.limb(X, [root, hock], [6.4, 4], HC.coat, { lw: 1 }); HD.limb(X, [hock, [foot[0], foot[1] - 1]], [4, 2.8], s > 0 ? HC.sock : HC.pt, { lw: 1 });
      HD.rbox(X, foot[0] - 2.4, foot[1] - 1.6, 4.8, 2.4, 0.9, HC.hoof, { lw: 0.8 }); D.ell(X, hock[0], hock[1], 2, 1.4, 'rgba(255,255,255,0.1)', null); }
    const rump = [[-13.2, -33.6], [-8, -38.4], [0, -36.6], [8, -38.4], [13.2, -33.6], [13.6, -24], [9, -16.8], [0, -18.6], [-9, -16.8], [-13.6, -24]];
    HD.blob(X, rump, HC.coat, { lw: 1.2, li: 0.32 });
    HD.lo(X, [[0, -36], [0, -27]], 0.7, 0.3); for (const s of [-1, 1]) HD.hi(X, [[s * 10.5, -32], [s * 7, -36.2], [s * 3, -35.4]], 0.75, 0.32);
    HD.blob(X, [[-7, -40], [0, -41.2], [7, -40], [6.2, -36.4], [-6.2, -36.4]], shade(HC.saddle, -0.12), { lw: 0.85, li: 0.36 });
    HD.limb(X, [[0, -35.4], [0.6 + swish * 0.3, -28], [swish, -18], [swish * 1.4, -9.6]], [3.6, 5.6, 6.2, 2.6], HC.pt, { lw: 1 });
    for (const k of [-1, 0, 1]) HD.curve(X, [[k * 0.8, -33], [swish * 0.6 + k * 1.2, -22], [swish * 1.3 + k * 0.9, -11.5]], 'rgba(120,80,56,0.55)', 0.4);
    X.restore();
  }
  function drawHorseHD(X, anim, f, dir, rk) {
    if (dir === 'side') horseSide(X, anim, f, rk); else if (dir === 'down') horseFront(X, anim, f, rk); else horseBack(X, anim, f, rk);
  }
  // ---------------- car: chunky off-roader, blue paint, roof rack ----------------
  const CC = { body: '#3f74a8', bodyD: '#2b527c', bodyL: '#6fa0d2', trim: '#2e3134', glass: '#9fd4ec', glassD: '#3c5a6c', chrome: '#d7dade', rubber: '#1f1d1c', rim: '#a9adb3', head: '#fff0b0', amber: '#f0a030', red: '#c8342a', rack: '#35302c', can: '#c43a2a', mud: 'rgba(96,70,44,0.45)' };
  function wheelSide(X, x, y, r, rot) {
    D.ell(X, x, y, r, r, CC.rubber, OUT, 1.1);
    X.save(); X.translate(x, y); X.rotate(rot);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU2; D.line(X, [[Math.cos(a) * (r - 1.3), Math.sin(a) * (r - 1.3)], [Math.cos(a) * (r - 0.2), Math.sin(a) * (r - 0.2)]], '#3a3836', 0.8); }
    HD.oval(X, 0, 0, r * 0.56, r * 0.56, CC.rim, { lw: 0.7, li: 0.4 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU2; D.ell(X, Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32, 0.55, 0.55, '#5a5e64', null); }
    D.ell(X, 0, 0, r * 0.16, r * 0.16, '#e8eaee', OUT, 0.4);
    X.restore();
    HD.hi(X, [[x - r * 0.75, y - r * 0.35], [x - r * 0.35, y - r * 0.78]], 0.6, 0.18);
  }
  function carSide(X, anim, f, rk) {
    const walk = anim === 'walk', p = f * TAU2, bounce = walk ? Math.sin(p * 2) * 0.35 : 0, rot = walk ? f * TAU2 / 5 * 3 : 0;
    HD.ao(X, -17, 0.2, 9); HD.ao(X, 18, 0.2, 9);
    // far wheels peek under the body
    D.ell(X, -15.2, -1.6, 5.4, 5.2, '#141312', null); D.ell(X, 19.8, -1.6, 5.4, 5.2, '#141312', null);
    X.save(); X.translate(0, bounce - 0.3);
    // roof rack + cargo
    D.line(X, [[-21, -34.6], [5, -34.6]], CC.rack, 1.2); for (const x of [-19, -9, 1]) D.line(X, [[x, -34.6], [x, -33]], CC.rack, 0.9);
    HD.rbox(X, -17.5, -40.4, 7, 5.8, 1, CC.can, { lw: 0.85 }); D.line(X, [[-16, -38.4], [-12, -38.4]], shade(CC.can, -0.35), 0.6); D.line(X, [[-16.4, -40.4], [-15.4, -42], [-13, -42], [-12.4, -40.4]], OUT, 0.7);
    HD.blob(X, [[-8.6, -35.2], [-7.6, -39.4], [1.4, -40], [3.4, -36.2], [2, -35]], '#6a7048', { lw: 0.85 }); D.line(X, [[-4, -39.6], [-3.6, -35.2]], '#3a3e28', 0.5);
    // cabin
    const cab = [[-26.4, -19.6], [-25.8, -32.6], [-23.4, -34], [5.4, -34], [7.4, -33], [14.4, -20.4]];
    HD.poly(X, cab, CC.body, { lw: 1.15, li: 0.28 });
    const winR = [[-24, -21.2], [-23.6, -31.6], [-12.6, -31.6], [-12.6, -21.2]], winF = [[-10.4, -21.2], [-10.4, -31.6], [5.4, -31.6], [11.6, -21.2]];
    HD.poly(X, winR, CC.glassD, { lw: 0.8, li: 0.1, dk: 0.2 }); HD.poly(X, winF, CC.glassD, { lw: 0.8, li: 0.1, dk: 0.2 });
    if (rk) { X.save(); HD.pfill(X, winF, '#000'); X.clip(); riderTorso(X, rk, 'side', 0.6, -12.4, -6); X.restore(); }
    for (const w of [winR, winF]) { X.save(); HD.pfill(X, w, 'rgba(0,0,0,0)'); X.clip(); X.fillStyle = D.lgrad(X, 0, -32, 0, -21, [[0, 'rgba(200,236,250,0.42)'], [0.5, 'rgba(160,212,236,0.1)'], [1, 'rgba(120,180,210,0.22)']]); X.fillRect(-26, -33, 40, 13);
      HD.pfill(X, [[-24, -31.6], [-20, -31.6], [-25, -21], [-29, -21]], 'rgba(255,255,255,0.28)'); HD.pfill(X, [[-2, -31.6], [3.5, -31.6], [-3, -21], [-8.5, -21]], 'rgba(255,255,255,0.3)'); X.restore(); }
    // lower body
    const lower = [[-29.6, -7.4], [-29.4, -18.2], [-26.6, -20.6], [14.4, -20.6], [27.2, -18.4], [29.6, -15.2], [29.8, -7.4], [26, -5.4], [-26, -5.4]];
    HD.poly(X, lower, CC.body, { lw: 1.2, li: 0.26, dk: 0.42 });
    X.save(); HD.pfill(X, lower, 'rgba(0,0,0,0)'); X.clip();
    X.fillStyle = CC.mud; X.beginPath(); X.moveTo(-31, -9.8); for (let x = -31; x <= 31; x += 3) X.lineTo(x, -9.8 + Math.sin(x * 1.7) * 0.9 - (Math.abs(x) % 5 === 0 ? 1.4 : 0)); X.lineTo(31, -4); X.lineTo(-31, -4); X.closePath(); X.fill();
    D.line(X, [[-29, -18.6], [27, -18.6]], 'rgba(255,255,255,0.22)', 0.8); X.restore();
    // wheel arches + wheels
    for (const wx of [-17, 18]) { D.ell(X, wx, -4.2, 8.6, 8, CC.trim, OUT, 1.1); D.ell(X, wx, -3.6, 7.4, 7, '#161514', null); }
    wheelSide(X, -17, -1.4 - bounce + 0.3, 6.6, rot); wheelSide(X, 18, -1.4 - bounce + 0.3, 6.6, rot);
    D.rr(X, -31, -8.4, 61.6, 3.2, 1.2, null, null);
    // doors, handle, mirror, lights, bumpers
    HD.ink(X, [[-10.4, -20.6], [-10.4, -7]], 0.55, 0.8); HD.ink(X, [[11.4, -20.4], [12.6, -9.6], [10, -7]], 0.55, 0.8);
    HD.rbox(X, -7.6, -17.4, 3.6, 1.1, 0.5, CC.chrome, { lw: 0.5 });
    HD.rbox(X, 9.6, -24, 3.4, 2.6, 0.8, CC.trim, { lw: 0.6 });
    HD.rbox(X, 27.4, -18, 2.8, 4.2, 1.2, CC.head, { lw: 0.6, li: 0.6 }); HD.rbox(X, 28, -13.2, 2.2, 1.6, 0.5, CC.amber, { lw: 0.5 });
    HD.rbox(X, -30.4, -18.4, 2, 4.2, 0.6, CC.red, { lw: 0.6 });
    HD.rbox(X, 25.6, -9.2, 6.2, 3.4, 1.2, CC.trim, { lw: 0.8 }); HD.rbox(X, -31.8, -9.2, 5.6, 3.4, 1.2, CC.trim, { lw: 0.8 });
    D.line(X, [[-31.6, -6.6], [-33.6, -6.2]], '#555', 1.1);
    X.restore();
    if (walk) for (let i = 0; i < 3; i++) { const t = (f + i / 3) % 1; D.ell(X, -34 - t * 9, -6 - t * 4, 1.2 + t * 2.4, 1 + t * 2, `rgba(200,196,188,${0.45 * (1 - t)})`, null); }
  }
  function tyreFront(X, x, y, w, h, f, walk) {
    HD.rbox(X, x - w / 2, y - h, w, h, 1.6, CC.rubber, { lw: 1, li: 0.12 });
    X.save(); X.beginPath(); X.roundRect(x - w / 2, y - h, w, h, 1.6); X.clip();
    const off = walk ? (f * 6) % 2 : 0; for (let yy = y - h - 2 + off; yy < y + 1; yy += 2) D.line(X, [[x - w / 2, yy], [x + w / 2, yy + 0.6]], '#3c3a38', 0.55);
    X.restore();
  }
  function carFront(X, anim, f, rk) {
    const walk = anim === 'walk', p = f * TAU2, bounce = walk ? Math.sin(p * 2) * 0.35 : 0;
    HD.ao(X, -18.6, 0.2, 7); HD.ao(X, 18.6, 0.2, 7);
    tyreFront(X, -19, -33.2, 5.4, 6.4, f, walk); tyreFront(X, 19, -33.2, 5.4, 6.4, f, walk);
    tyreFront(X, -19.2, 0.2, 6.4, 9, f, walk); tyreFront(X, 19.2, 0.2, 6.4, 9, f, walk);
    X.save(); X.translate(0, bounce);
    // roof + rack (far), body sides shown as the receding top
    const top = [[-21.4, -46], [21.4, -46], [23.4, -22], [-23.4, -22]];
    HD.poly(X, [[-23, -40.4], [23, -40.4], [24.6, -12], [-24.6, -12]], CC.bodyD, { lw: 1.1, li: 0.15 });
    HD.poly(X, [[-18.2, -48.6], [18.2, -48.6], [19.2, -37], [-19.2, -37]], CC.body, { lw: 1.1, li: 0.34 });
    for (const x of [-14, 14]) D.line(X, [[x, -49.6], [x * 1.05, -38.6]], CC.rack, 1.1); D.line(X, [[-15, -45.6], [15, -45.6]], CC.rack, 0.9); D.line(X, [[-15.4, -41.8], [15.4, -41.8]], CC.rack, 0.9);
    HD.rbox(X, -12.4, -50, 7, 6.6, 1, CC.can, { lw: 0.85 }); D.line(X, [[-11.2, -46.6], [-6.6, -46.6]], shade(CC.can, -0.35), 0.6);
    HD.blob(X, [[-2, -46], [-1, -49.6], [8.6, -50], [10, -46.4], [8.6, -45]], '#6a7048', { lw: 0.85 });
    // windshield with driver
    const ws = [[-17.6, -37.4], [17.6, -37.4], [20.2, -26.2], [-20.2, -26.2]];
    HD.poly(X, ws, CC.glassD, { lw: 1, li: 0.08, dk: 0.2 });
    X.save(); HD.pfill(X, ws, 'rgba(0,0,0,0)'); X.clip();
    D.rr(X, -15, -33, 30, 8, 2, '#2a2e30', null); D.ell(X, -7, -28.6, 4.6, 1.2, '#1c1c1c', null);
    if (rk) riderTorso(X, rk, 'down', 5.6, -16.2, -4);
    X.fillStyle = D.lgrad(X, 0, -37, 0, -26, [[0, 'rgba(210,240,252,0.45)'], [0.5, 'rgba(150,206,232,0.06)'], [1, 'rgba(120,180,210,0.16)']]); X.fillRect(-21, -38, 42, 13);
    HD.pfill(X, [[-14, -37.4], [-8, -37.4], [-15, -26], [-21, -26]], 'rgba(255,255,255,0.32)'); HD.pfill(X, [[6, -37.4], [9, -37.4], [2, -26], [-1, -26]], 'rgba(255,255,255,0.22)');
    X.restore();
    for (const s of [-1, 1]) { HD.rbox(X, s * 22.6 - 2.4, -29.6, 4.8, 3.4, 1, CC.trim, { lw: 0.7 }); }
    // hood
    const hood = [[-21.4, -26.4], [21.4, -26.4], [24.2, -14.6], [-24.2, -14.6]];
    HD.poly(X, hood, CC.body, { lw: 1.15, li: 0.36, dk: 0.3 });
    HD.ink(X, [[-8, -25.6], [-9.4, -15.6]], 0.45, 0.45); HD.ink(X, [[8, -25.6], [9.4, -15.6]], 0.45, 0.45);
    HD.hi(X, [[-19, -25.2], [19, -25.2]], 0.7, 0.35);
    // front face: grille, headlights, bumper
    const face = [[-25, -15], [25, -15], [25.4, -6.4], [-25.4, -6.4]];
    HD.poly(X, face, CC.bodyD, { lw: 1.15, li: 0.2 });
    HD.rbox(X, -9.6, -13.8, 19.2, 6.2, 1.2, '#1e2124', { lw: 0.8, li: 0.1 });
    for (let i = 0; i < 4; i++) D.line(X, [[-8.6, -12.4 + i * 1.4], [8.6, -12.4 + i * 1.4]], '#565c62', 0.55);
    HD.oval(X, 0, -10.8, 1.6, 1.3, CC.chrome, { lw: 0.5 });
    for (const s of [-1, 1]) { HD.glow(X, s * 16.4, -10.8, 6, '#fff2b8', 0.35); HD.oval(X, s * 16.4, -10.8, 3.6, 3.4, CC.chrome, { lw: 0.8 }); HD.oval(X, s * 16.4, -10.8, 2.6, 2.4, CC.head, { lw: 0.4, li: 0.7 }); D.ell(X, s * 16.4 - 0.8, -11.7, 0.9, 0.7, '#ffffff', null);
      HD.rbox(X, s * 21.6 - 1.4, -12.2, 2.8, 2.6, 0.6, CC.amber, { lw: 0.5 }); }
    HD.rbox(X, -26.4, -7.6, 52.8, 4.6, 1.6, CC.trim, { lw: 1, li: 0.18 });
    HD.rbox(X, -5, -6.8, 10, 3, 0.4, '#f2f0e8', { lw: 0.5, li: 0.1 }); D.line(X, [[-3.6, -5.3], [3.6, -5.3]], '#3a3a40', 0.5);
    X.save(); HD.pfill(X, face, 'rgba(0,0,0,0)'); X.clip(); X.fillStyle = CC.mud; X.fillRect(-26, -8.6, 52, 3); X.restore();
    X.restore();
  }
  function carBack(X, anim, f, rk) {
    const walk = anim === 'walk', p = f * TAU2, bounce = walk ? Math.sin(p * 2) * 0.35 : 0;
    HD.ao(X, -18.6, 0.2, 7); HD.ao(X, 18.6, 0.2, 7);
    tyreFront(X, -19, -33.2, 5.4, 6.4, f, walk); tyreFront(X, 19, -33.2, 5.4, 6.4, f, walk);
    tyreFront(X, -19.2, 0.2, 6.4, 9, f, walk); tyreFront(X, 19.2, 0.2, 6.4, 9, f, walk);
    X.save(); X.translate(0, bounce);
    // hood far (sliver), roof + rack
    HD.poly(X, [[-20.4, -47.6], [20.4, -47.6], [21.6, -42], [-21.6, -42]], CC.body, { lw: 1, li: 0.3 });
    const ws = [[-19.6, -43.6], [19.6, -43.6], [18, -37.4], [-18, -37.4]];
    HD.poly(X, ws, CC.glassD, { lw: 0.9, li: 0.1 });
    HD.poly(X, [[-23, -38], [23, -38], [24.6, -12], [-24.6, -12]], CC.bodyD, { lw: 1.1, li: 0.15 });
    HD.poly(X, [[-19.2, -40.6], [19.2, -40.6], [18.6, -30], [-18.6, -30]], CC.body, { lw: 1.1, li: 0.34 });
    for (const x of [-14, 14]) D.line(X, [[x, -41.6], [x * 1.03, -31]], CC.rack, 1.1); D.line(X, [[-15, -38], [15, -38]], CC.rack, 0.9); D.line(X, [[-15.2, -34], [15.2, -34]], CC.rack, 0.9);
    HD.rbox(X, 5.4, -42.6, 7, 6.6, 1, CC.can, { lw: 0.85 }); D.line(X, [[6.6, -39.2], [11.2, -39.2]], shade(CC.can, -0.35), 0.6);
    HD.blob(X, [[-10, -38.6], [-9, -42.2], [0.6, -42.6], [2, -39], [0.6, -37.6]], '#6a7048', { lw: 0.85 });
    // rear window with driver's head
    const rw = [[-18.4, -30.6], [18.4, -30.6], [20.2, -20.6], [-20.2, -20.6]];
    HD.poly(X, rw, CC.glassD, { lw: 1, li: 0.08, dk: 0.2 });
    X.save(); HD.pfill(X, rw, 'rgba(0,0,0,0)'); X.clip();
    D.rr(X, -16, -25.6, 32, 6, 1.6, '#2a2e30', null);
    if (rk) riderTorso(X, rk, 'up', -5.6, -10, -4);
    X.fillStyle = D.lgrad(X, 0, -31, 0, -20, [[0, 'rgba(210,240,252,0.42)'], [0.5, 'rgba(150,206,232,0.06)'], [1, 'rgba(120,180,210,0.16)']]); X.fillRect(-21, -31, 42, 11);
    HD.pfill(X, [[10, -30.6], [15, -30.6], [8, -20.6], [3, -20.6]], 'rgba(255,255,255,0.26)');
    X.restore();
    // tailgate with the spare wheel, lights, bumper, plate
    const gate = [[-24, -21], [24, -21], [25.2, -6.4], [-25.2, -6.4]];
    HD.poly(X, gate, CC.body, { lw: 1.15, li: 0.3, dk: 0.34 });
    HD.hi(X, [[-22, -20.2], [22, -20.2]], 0.7, 0.32);
    for (const s of [-1, 1]) { HD.rbox(X, s * 22.2 - 1.9, -19.4, 3.8, 9.4, 1, CC.red, { lw: 0.7, li: 0.5 }); D.rr(X, s * 22.2 - 1.2, -12.6, 2.4, 2, 0.4, CC.amber, null); }
    HD.oval(X, 0, -14.2, 7.4, 6.6, CC.rubber, { lw: 1, li: 0.15 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU2; D.line(X, [[Math.cos(a) * 5.6, -14.2 + Math.sin(a) * 5], [Math.cos(a) * 7, -14.2 + Math.sin(a) * 6.3]], '#3c3a38', 0.6); }
    HD.oval(X, 0, -14.2, 3.8, 3.4, CC.rim, { lw: 0.6, li: 0.4 }); D.ell(X, 0, -14.2, 1, 0.9, '#e8eaee', OUT, 0.4);
    HD.rbox(X, -26.4, -7.6, 52.8, 4.6, 1.6, CC.trim, { lw: 1, li: 0.18 });
    HD.rbox(X, -5.4, -7, 10.8, 3.2, 0.4, '#f2f0e8', { lw: 0.5, li: 0.1 }); D.line(X, [[-4, -5.4], [4, -5.4]], '#3a3a40', 0.5);
    D.line(X, [[-15, -3.6], [-15.4, -1.6]], '#555', 1.2);
    X.save(); HD.pfill(X, gate, 'rgba(0,0,0,0)'); X.clip(); X.fillStyle = CC.mud; X.fillRect(-26, -9.6, 52, 3.4); X.restore();
    X.restore();
    if (walk) for (let i = 0; i < 3; i++) { const t = (f + i / 3) % 1; D.ell(X, -15.4 - t * 3, 1 + t * 3, 1.3 + t * 2.6, 1 + t * 2, `rgba(200,196,188,${0.45 * (1 - t)})`, null); }
  }
  function drawCarHD(X, anim, f, dir, rk) { if (dir === 'side') carSide(X, anim, f, rk); else if (dir === 'down') carFront(X, anim, f, rk); else carBack(X, anim, f, rk); }
  HD.drawHorse = drawHorseHD; HD.drawCar = drawCarHD;
  const HBOX = { W: 110, H: 100, ax: 55, ay: 86 }, CBOX = { W: 90, H: 72, ax: 45, ay: 60 };
  const regHorse = (key, rk) => (HD.drawers[key] = () => HD.bake(key, HBOX, { idle: 4, walk: 6, attack: 4 }, (X, a, f, dir) => drawHorseHD(X, a, f, dir, rk && (typeof rk === 'function' ? rk() : rk)), { sit: 'idle' }));
  const regCar = (key, rk) => (HD.drawers[key] = () => HD.bake(key, CBOX, { idle: 1, walk: 6 }, (X, a, f, dir) => drawCarHD(X, a, f, dir, rk), { attack: 'idle', sit: 'idle' }));
  regHorse('horse', null); regCar('car', null);
  for (const [g, rk] of [['m', 'player'], ['f', 'playerF']]) {
    CHARS['horse_' + g] = Object.assign({}, CHARS.horse, { type: 'x', hidden: 1 }); regHorse('horse_' + g, rk);
    CHARS['car_' + g] = Object.assign({}, CHARS.car, { type: 'x', hidden: 1 }); regCar('car_' + g, rk);
  }
  CHARS.horse.top = 58; CHARS.car.top = 50; CHARS.car.shadow = 26;
  // mounted: draw the ride's "with player" sprite set; the separate rider pass is no longer needed
  if (typeof drawMountedRider === 'function') drawMountedRider = function () {};
  (function wrapDrawMounted() {
    if (typeof drawEnt !== 'function') return;
    const _d = drawEnt;
    drawEnt = function (ctx, e) {
      if (e && G.mount === e && !e.dead && (e.key === 'horse' || e.key === 'car')) {
        const g = G.player && G.player.key === 'playerF' ? 'f' : 'm', k = e.key; e.key = k + '_' + g;
        try { _d(ctx, e); } finally { e.key = k; } return;
      }
      _d(ctx, e);
    };
  })();
})();
