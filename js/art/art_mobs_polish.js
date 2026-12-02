'use strict';
// ===== v1.16 art polish: larger, outlined, shaded creatures + 3/4 car. Overrides art_mobs.js drawers (bake is last). =====

function drawCarTop(ctx, dir) {
  const body = '#3a6a9a', dark = '#2a4a72', glass = '#9ed4ec', rubber = '#1c1c1e', chrome = '#c8ccd0', light = '#f2dc6a', red = '#b03028';
  if (dir === 'side') {
    for (const wx of [-18, 17]) {
      D.ell(ctx, wx, -1.5, 6.2, 4.4, rubber, OUT, 1);
      D.ell(ctx, wx, -2, 2.8, 1.9, '#8a8a90', OUT, 0.5);
      D.ell(ctx, wx, -2.3, 1, 0.6, '#d8d8e0', null);
    }
    D.blob(ctx, [[-28, -6], [-26, -18], [24, -18], [28, -8], [26, -2], [-26, -2]], body, OUT, 1.2);
    D.blob(ctx, [[-8, -18], [14, -18], [18, -30], [-4, -30]], body, OUT, 1.1);
    D.blob(ctx, [[-5, -19], [13, -19], [15.5, -29], [-2, -29]], glass, OUT, 0.85);
    D.line(ctx, [[4, -19], [5.5, -29]], 'rgba(20,30,40,0.4)', 0.8);
    D.line(ctx, [[-16, -18], [6, -18]], 'rgba(255,255,255,0.28)', 0.9);
    D.rr(ctx, 24, -16, 5, 4.4, 1, light, OUT, 0.55);
    D.rr(ctx, -29, -15, 4, 3.6, 1, red, OUT, 0.55);
    D.rr(ctx, 26, -11, 3.4, 8, 1, chrome, OUT, 0.55);
    D.rr(ctx, -29, -11, 3, 8, 1, '#8a9098', OUT, 0.5);
    D.rr(ctx, 22, -9, 2, 5, 0.4, '#1a1a1a', null);
    D.ell(ctx, 8, -18, 1.8, 1.2, '#2a3a4a', OUT, 0.5);
  } else {
    ctx.save();
    if (dir === 'up') ctx.scale(1, -1);
    for (const wx of [-17, 17]) D.ell(ctx, wx, -22, 5.2, 3.2, rubber, OUT, 0.8);
    D.rr(ctx, -24, -24, 48, 36, 6, body, OUT, 1.25);
    D.rr(ctx, -22, -23, 44, 14, 5, '#4a7ab0', null);
    D.blob(ctx, [[-16, -8], [16, -8], [13, 8], [-13, 8]], dark, OUT, 0.95);
    D.blob(ctx, [[-14, -8], [14, -8], [11, 0], [-11, 0]], glass, OUT, 0.8);
    D.line(ctx, [[-14, -8], [14, -8]], 'rgba(255,255,255,0.35)', 0.8);
    D.rr(ctx, -9, 1, 18, 6, 2, '#5a7a9a', null);
    for (const wx of [-17, 17]) {
      D.ell(ctx, wx, 10, 5.6, 3.8, rubber, OUT, 1);
      D.ell(ctx, wx, 9.4, 2.5, 1.7, '#8a8a90', OUT, 0.5);
    }
    D.rr(ctx, -9, -25, 5, 3.2, 1, light, OUT, 0.55);
    D.rr(ctx, 4, -25, 5, 3.2, 1, light, OUT, 0.55);
    D.rr(ctx, -22, 8, 3.2, 3.2, 0.8, red, OUT, 0.5);
    D.rr(ctx, 19, 8, 3.2, 3.2, 0.8, red, OUT, 0.5);
    D.rr(ctx, -5, -25, 10, 2, 0.6, '#2a2a2c', null);
    ctx.restore();
  }
}

function drawGargoyleX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk' || anim === 'swoop', att = anim === 'attack';
  const flap = Math.sin(p * (anim === 'swoop' ? 2.4 : walk ? 1.6 : 0.8)) * (anim === 'swoop' ? 12 : 5);
  const bob = walk ? Math.abs(Math.sin(p)) * -1.1 : Math.sin(p) * 0.3;
  const stone = '#6e6864', light = '#8e8680', dark = '#3a3532', lip = '#4a4440', mem = '#4a3e48', vein = '#2a2428', eye = '#e8b840', moss = '#4a5a38';
  const y = bob, reach = att ? 8 : 0, hx = dir === 'side' ? 4 : 0;
  // far wing: stone spars + membrane, wide silhouette
  const wing = (side, far) => {
    const s = side, yo = far ? 0 : 1, ff = flap * (far ? 1 : 0.85);
    const pts = far
      ? [[s * 4, y - 18], [s * 22, y - 36 - ff], [s * 36, y - 22 - ff * 0.6], [s * 34, y - 4], [s * 22, y + 6], [s * 8, y - 2]]
      : [[s * 5, y - 16], [s * 20, y - 34 - ff], [s * 34, y - 18 - ff * 0.5], [s * 28, y + 2], [s * 10, y + 4]];
    D.blob(ctx, pts, mem, OUT, far ? 1.1 : 1.15);
    D.line(ctx, [[s * 5, y - 16], [s * 22, y - 34 - ff]], dark, 1.8);
    D.line(ctx, [[s * 6, y - 14], [s * 34, y - 20 - ff * 0.5]], vein, 1.15);
    D.line(ctx, [[s * 6, y - 12], [s * 28, y + 2]], vein, 1.0);
    D.line(ctx, [[s * 7, y - 10], [s * 20, y + 6]], vein, 0.9);
  };
  wing(-1, 1);
  // crouched stone legs, blocky claws
  tlimb(ctx, [[-6, y - 6], [-11, y + 6], [-14, y + 16]], [5.2, 4.2, 3.2], dark);
  tlimb(ctx, [[6, y - 6], [11, y + 6], [14, y + 16]], [5.2, 4.2, 3.2], dark);
  D.blob(ctx, [[-18, y + 15], [-8, y + 14], [-7, y + 18], [-19, y + 18]], dark, OUT, 0.7);
  D.blob(ctx, [[8, y + 14], [18, y + 15], [19, y + 18], [7, y + 18]], dark, OUT, 0.7);
  D.line(ctx, [[-16, y + 18], [-16, y + 20]], '#1a1614', 1.2);
  D.line(ctx, [[16, y + 18], [16, y + 20]], '#1a1614', 1.2);
  // tail
  D.blob(ctx, [[6, y - 2], [16, y + 2], [24, y + 12], [18, y + 10], [8, y + 2]], stone, OUT, 0.9);
  D.line(ctx, [[10, y + 2], [20, y + 10]], 'rgba(20,16,14,0.35)', 0.8);
  // torso: carved stone, chips and lichen
  D.blob(ctx, [[-13, y + 7], [13, y + 7], [14, y - 10], [8, y - 24], [-8, y - 24], [-14, y - 10]], stone, OUT, 1.3);
  D.blob(ctx, [[-5, y + 2], [6, y + 2], [5, y - 16], [-4, y - 16]], light, null);
  D.line(ctx, [[-6, y + 4], [-5, y - 18]], 'rgba(20,16,14,0.4)', 0.9);
  D.line(ctx, [[4, y + 2], [3, y - 14]], 'rgba(20,16,14,0.28)', 0.7);
  D.ell(ctx, -8, y - 6, 3.2, 2.2, moss, null);
  D.ell(ctx, 7, y - 14, 2.4, 1.8, moss, null);
  tlimb(ctx, [[-10, y - 16], [-18, y - 6], [-22 - reach * 0.2, y + 4]], [3.4, 2.8, 2.2], stone);
  tlimb(ctx, [[10, y - 16], [18, y - 6], [22 + reach, y + 4]], [3.4, 2.8, 2.2], stone);
  D.blob(ctx, [[-26, y + 3], [-18, y + 4], [-20, y + 8]], dark, OUT, 0.55);
  D.blob(ctx, [[18 + reach, y + 4], [26 + reach, y + 3], [20 + reach, y + 8]], dark, OUT, 0.55);
  wing(1, 0);
  // horned head, blocky snout
  D.ell(ctx, hx, y - 30, 9.2, 8.2, stone, OUT, 1.2);
  D.blob(ctx, [[hx - 3, y - 34], [hx - 3, y - 26], [hx + 2, y - 26], [hx + 1, y - 32]], light, null);
  D.blob(ctx, [[hx - 6, y - 36], [hx - 11, y - 50], [hx - 7, y - 52], [hx - 2, y - 38], [hx, y - 34]], lip, OUT, 0.85);
  D.blob(ctx, [[hx + 6, y - 36], [hx + 11, y - 52], [hx + 7, y - 53], [hx + 2, y - 38], [hx, y - 34]], lip, OUT, 0.85);
  D.ell(ctx, hx - 9, y - 50, 2.2, 1.6, moss, null);
  if (dir !== 'up') {
    if (dir === 'side') {
      D.ell(ctx, hx + 3, y - 31, 2.1, 1.7, eye, OUT, 0.45);
      D.blob(ctx, [[hx + 5, y - 27], [hx + 16, y - 25], [hx + 15, y - 21], [hx + 5, y - 24]], stone, OUT, 0.8);
      D.line(ctx, [[hx + 8, y - 23], [hx + 15, y - 22]], '#1a1010', 0.7);
    } else {
      D.ell(ctx, -3.6, y - 31, 2.1, 1.8, eye, OUT, 0.45);
      D.ell(ctx, 3.6, y - 31, 2.1, 1.8, eye, OUT, 0.45);
      D.blob(ctx, [[-4, y - 24], [0, y - 19], [4, y - 24]], dark, null);
      D.blob(ctx, [[-5, y - 34], [-7, y - 29], [-2, y - 29]], dark, null);
      D.blob(ctx, [[5, y - 34], [7, y - 29], [2, y - 29]], dark, null);
    }
  }
}

function drawLeshyX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sway = walk ? Math.sin(p) * 2.2 : Math.sin(p * 0.5) * 0.8;
  const bob = walk ? Math.abs(Math.sin(p)) * -1 : 0;
  const bark = '#4a3014', mid = '#6a4624', dark = '#2a180c', moss = '#2a5a28', leaf = '#3a7a30', eye = '#d8f060', glow = 'rgba(200,255,80,0.55)';
  ctx.save(); ctx.translate(sway * 0.3, bob);
  // spreading root legs
  tlimb(ctx, [[-4, -8], [-10 - sway * 0.3, 4], [-14, 16]], [5, 3.6, 2.6], dark);
  tlimb(ctx, [[4, -8], [10 + sway * 0.3, 4], [14, 16]], [5, 3.6, 2.6], dark);
  D.blob(ctx, [[-20, 16], [-10, 14], [-8, 17], [-18, 19], [-22, 17]], dark, OUT, 0.65);
  D.blob(ctx, [[10, 14], [20, 16], [22, 17], [18, 19], [8, 17]], dark, OUT, 0.65);
  D.line(ctx, [[-14, 16], [-24, 18]], dark, 1.3);
  D.line(ctx, [[14, 16], [24, 18]], dark, 1.3);
  // trunk with bark cracks and knots
  D.blob(ctx, [[-12, -4], [12, -4], [10, -38], [-10, -38]], bark, OUT, 1.3);
  D.blob(ctx, [[-5, -8], [6, -8], [5, -34], [-4, -34]], mid, null);
  D.line(ctx, [[-4, -6], [-3, -36]], 'rgba(16,8,0,0.55)', 1.2);
  D.line(ctx, [[3, -10], [2, -32]], 'rgba(16,8,0,0.4)', 1.0);
  D.line(ctx, [[0, -4], [1, -28]], 'rgba(16,8,0,0.28)', 0.8);
  D.ell(ctx, -5, -16, 2.6, 2.2, dark, OUT, 0.5);
  D.ell(ctx, 4, -28, 2.2, 1.8, dark, OUT, 0.45);
  D.ell(ctx, -7, -22, 4.4, 3.2, moss, null);
  D.ell(ctx, 6, -12, 3.6, 2.8, moss, null);
  D.ell(ctx, 3, -30, 3, 2.2, moss, null);
  const reach = att ? 8 : 0;
  D.blob(ctx, [[-9, -28], [-22 - reach, -20], [-28 - reach, -8], [-18, -12], [-10, -22]], bark, OUT, 1);
  D.blob(ctx, [[9, -28], [22 + reach, -22], [28 + reach, -8], [18, -12], [10, -22]], bark, OUT, 1);
  D.line(ctx, [[-16, -18], [-26 - reach, -6]], dark, 1.1);
  D.line(ctx, [[16, -18], [26 + reach, -6]], dark, 1.1);
  D.ell(ctx, -28 - reach, -8, 4.4, 3.4, leaf, OUT, 0.65);
  D.ell(ctx, 28 + reach, -8, 4.8, 3.6, leaf, OUT, 0.65);
  D.ell(ctx, -22, -18, 3.2, 2.4, moss, null);
  D.ell(ctx, 20, -16, 2.8, 2.2, leaf, null);
  // head + branched antlers
  D.ell(ctx, 0, -46, 11, 12, bark, OUT, 1.25);
  D.blob(ctx, [[-4, -50], [4, -50], [3, -40], [-3, -40]], mid, null);
  D.blob(ctx, [[-6, -54], [-16, -68], [-10, -72], [-4, -58], [0, -52]], bark, OUT, 0.95);
  D.blob(ctx, [[6, -54], [16, -70], [10, -74], [4, -58], [0, -52]], bark, OUT, 0.95);
  D.line(ctx, [[-10, -66], [-20, -74]], bark, 1.6);
  D.line(ctx, [[12, -68], [22, -76]], bark, 1.6);
  D.ell(ctx, -16, -68, 3.4, 2.6, leaf, OUT, 0.55);
  D.ell(ctx, 16, -70, 3.8, 2.8, leaf, OUT, 0.55);
  D.ell(ctx, 8, -64, 2.8, 2.2, moss, null);
  if (dir !== 'up') {
    const ex = dir === 'side' ? 3.2 : -3.6;
    D.ell(ctx, ex, -47, 3.2, 2.6, '#081000', OUT, 0.45);
    D.ell(ctx, ex, -47, 1.6, 1.4, eye, null);
    D.ell(ctx, ex, -47, 3.6, 2.8, glow, null);
    if (dir !== 'side') {
      D.ell(ctx, 3.6, -47, 3.2, 2.6, '#081000', OUT, 0.45);
      D.ell(ctx, 3.6, -47, 1.6, 1.4, eye, null);
      D.ell(ctx, 3.6, -47, 3.6, 2.8, glow, null);
      D.blob(ctx, [[-2, -41], [0, -38], [2, -41]], '#1a1008', null);
    }
  }
  ctx.restore();
}

function drawDinoX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -1.4 : 0;
  const hide = '#3e7a32', mid = '#4e8a3a', dark = '#243a18', belly = '#c4d878', claw = '#d8d0b0', eye = '#f0e050';
  const reach = att ? 5 : 0;
  if (dir === 'side') {
    // raised tail
    D.blob(ctx, [[-8, -22 + bob], [-22, -28 + bob + sw * 2], [-36, -26 + bob], [-38, -20 + bob], [-24, -16 + bob], [-10, -14 + bob]], hide, OUT, 1.1);
    D.blob(ctx, [[-20, -22 + bob], [-34, -22 + bob], [-32, -18 + bob], [-18, -16 + bob]], belly, null);
    // plant the standing (far) leg, then the near swinging leg
    tlimb(ctx, [[2, -14 + bob], [-2 + sw * 2, 2], [-4 + sw * 3, 16]], [5.4, 4.2, 3], dark);
    D.blob(ctx, [[-8 + sw * 3, 15], [2 + sw * 3, 15], [3 + sw * 3, 18], [-8 + sw * 3, 18]], claw, OUT, 0.55);
    // hips + torso, chest up
    D.blob(ctx, [[-12, -12 + bob], [8, -14 + bob], [16, -28 + bob], [8, -40 + bob], [-10, -36 + bob], [-14, -22 + bob]], hide, OUT, 1.25);
    D.blob(ctx, [[-6, -14 + bob], [8, -16 + bob], [10, -28 + bob], [2, -30 + bob]], belly, null);
    // near hind leg (in front of hips)
    tlimb(ctx, [[4, -16 + bob], [10 - sw * 2, 0], [12 - sw * 3, 16]], [5.6, 4.4, 3.2], mid);
    D.blob(ctx, [[8 - sw * 3, 15], [18 - sw * 3, 15], [19 - sw * 3, 18], [8 - sw * 3, 18]], claw, OUT, 0.55);
    // tiny forearm
    tlimb(ctx, [[10, -28 + bob], [16, -24 + bob], [18 + reach, -20 + bob]], [2.2, 1.8, 1.4], mid);
    // S-neck + head
    D.blob(ctx, [[8, -36 + bob], [16, -42 + bob], [20, -48 + bob], [16, -52 + bob], [8, -46 + bob], [6, -38 + bob]], hide, OUT, 1.05);
    D.blob(ctx, [[16, -48 + bob], [30, -50 + bob], [34 + reach, -46 + bob], [32, -42 + bob], [22, -40 + bob], [16, -44 + bob]], hide, OUT, 1.1);
    D.blob(ctx, [[20, -45 + bob], [30, -46 + bob], [31, -43 + bob], [20, -42 + bob]], belly, null);
    D.line(ctx, [[24, -43 + bob], [32, -43.5 + bob]], '#1a2010', 0.7);
    D.ell(ctx, 26, -48 + bob, 1.7, 1.7, eye, OUT, 0.35);
    D.ell(ctx, 26.4, -48.4 + bob, 0.6, 0.6, '#101808', null);
    // brow + nostril + small crest
    D.blob(ctx, [[22, -51 + bob], [26, -54 + bob], [28, -51 + bob]], dark, OUT, 0.5);
    D.ell(ctx, 31, -47 + bob, 0.6, 0.4, dark, null);
  } else {
    // 3/4 front: thick legs, chest, head facing us, tail behind
    D.blob(ctx, [[-3, -8 + bob], [0, 10 + bob + sw * 2], [3, -8 + bob], [2, -20 + bob], [-2, -20 + bob]], hide, OUT, 0.95);
    tlimb(ctx, [[-6, -12 + bob], [-12 + sw * 2, 4], [-11 + sw * 2, 16]], [5, 4, 3], dark);
    tlimb(ctx, [[6, -12 + bob], [12 - sw * 2, 4], [11 - sw * 2, 16]], [5, 4, 3], mid);
    D.blob(ctx, [[-16 + sw * 2, 15], [-6 + sw * 2, 15], [-5, 18], [-16, 18]], claw, OUT, 0.5);
    D.blob(ctx, [[6 - sw * 2, 15], [16 - sw * 2, 15], [16, 18], [6, 18]], claw, OUT, 0.5);
    D.blob(ctx, [[-14, -10 + bob], [14, -10 + bob], [12, -34 + bob], [-12, -34 + bob]], hide, OUT, 1.25);
    if (dir !== 'up') D.blob(ctx, [[-7, -12 + bob], [7, -12 + bob], [6, -26 + bob], [-6, -26 + bob]], belly, null);
    tlimb(ctx, [[-8, -26 + bob], [-12, -20], [-13, -14]], [2, 1.6, 1.3], mid);
    tlimb(ctx, [[8, -26 + bob], [12, -20], [13 + reach, -14]], [2, 1.6, 1.3], mid);
    D.ell(ctx, 0, dir === 'up' ? -40 + bob : -44 + bob, 10, 9, hide, OUT, 1.2);
    if (dir !== 'up') {
      D.ell(ctx, -3.6, -45 + bob, 1.8, 1.8, eye, OUT, 0.35);
      D.ell(ctx, 3.6, -45 + bob, 1.8, 1.8, eye, OUT, 0.35);
      D.ell(ctx, -3.6, -45.4 + bob, 0.6, 0.6, '#101808', null);
      D.ell(ctx, 3.6, -45.4 + bob, 0.6, 0.6, '#101808', null);
      D.blob(ctx, [[-5, -38 + bob], [0, -34 + bob], [5, -38 + bob]], '#2a3a18', null);
      D.line(ctx, [[-4, -36 + bob], [4, -36 + bob]], '#1a2010', 0.6);
    }
    D.blob(ctx, [[-4, -52 + bob], [0, -56 + bob], [4, -52 + bob]], dark, OUT, 0.5);
  }
}

function drawRobotX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -1.2 : 0;
  const metal = '#7a848c', dark = '#2a3038', panel = '#3a6a8a', glowR = '#e83a2a', glowG = '#40e070', bolt = '#c8c8c0';
  const reach = att ? 8 : 0;
  // legs
  D.rr(ctx, -8 + sw * 2, -10 + bob, 5, 20, 1, dark, OUT, 0.9);
  D.rr(ctx, 3 - sw * 2, -10 + bob, 5, 20, 1, dark, OUT, 0.9);
  D.rr(ctx, -9 + sw * 2, 8 + bob, 7, 4, 1, metal, OUT, 0.8);
  D.rr(ctx, 2 - sw * 2, 8 + bob, 7, 4, 1, metal, OUT, 0.8);
  // torso
  D.rr(ctx, -13, -32 + bob, 26, 24, 3, metal, OUT, 1.2);
  D.rr(ctx, -10, -28 + bob, 20, 14, 2, panel, OUT, 0.8);
  D.rr(ctx, -7, -25 + bob, 14, 8, 1, '#1a2830', null);
  D.ell(ctx, -3, -21 + bob, 2.2, 2.2, glowG, OUT, 0.4);
  D.ell(ctx, 3, -21 + bob, 2.2, 2.2, glowR, OUT, 0.4);
  for (const [bx, by] of [[-11, -30], [9, -30], [-11, -12], [9, -12]]) D.ell(ctx, bx, by + bob, 1.1, 1.1, bolt, OUT, 0.4);
  D.rr(ctx, -13, -16 + bob, 26, 3, 0, '#c8a040', OUT, 0.5);
  // arms
  D.rr(ctx, -18, -28 + bob, 6, 8, 1.4, metal, OUT, 0.8);
  D.rr(ctx, 12, -28 + bob, 6, 8, 1.4, metal, OUT, 0.8);
  tlimb(ctx, [[-15, -22 + bob], [-18, -10], [-20, 0]], [3.4, 2.8, 2.4], dark);
  tlimb(ctx, [[15, -22 + bob], [18 + reach, -10], [21 + reach, 0]], [3.4, 2.8, 2.4], dark);
  D.rr(ctx, -23, -2, 6, 5, 1, metal, OUT, 0.7);
  D.rr(ctx, 16 + reach, -2, 6, 5, 1, metal, OUT, 0.7);
  // head
  D.rr(ctx, -9, -48 + bob, 18, 16, 2.4, metal, OUT, 1.15);
  D.rr(ctx, -7, -44 + bob, 14, 8, 1.4, '#152028', OUT, 0.7);
  if (dir !== 'up') {
    D.ell(ctx, dir === 'side' ? 2 : -3.2, -40 + bob, 2.4, 2.6, glowR, OUT, 0.45);
    if (dir !== 'side') D.ell(ctx, 3.2, -40 + bob, 2.4, 2.6, glowG, OUT, 0.45);
    D.ell(ctx, dir === 'side' ? 2.2 : -3, -40.6 + bob, 0.8, 0.8, '#fff0f0', null);
  }
  D.rr(ctx, -1.5, -50 + bob, 3, 6, 0.6, dark, OUT, 0.6);
  D.ell(ctx, 0, -52 + bob, 2.4, 2.4, glowG, OUT, 0.5);
}

function drawAlienX(ctx, key, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk' || anim === 'swoop', att = anim === 'attack';
  const flap = Math.sin(p * (anim === 'swoop' ? 2.3 : 1.1)) * (anim === 'swoop' ? 11 : 4);
  const bob = walk ? Math.abs(Math.sin(p)) * -1.1 : Math.sin(p) * 0.35;
  const guard = key === 'alien2', fly = key === 'alien3';
  const skin = guard ? '#5a6850' : '#6a7860', dark = '#2e3828', mid = '#4a5844', belly = '#8a9480';
  const plate = '#3a3e3a', plateL = '#5a5e58', eye = '#070806';
  const reach = att ? 8 : 0, side = dir === 'side', hx = side ? 3 : 0, y = bob;

  const almond = (ex, ey, rot, sx, sy) => {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot); ctx.scale(sx || 1, sy || 1);
    D.ell(ctx, 0, 0, 6.0, 2.7, eye, OUT, 0.65);
    D.ell(ctx, 1.5, -0.5, 1.5, 0.75, '#d0d8c8', null);
    ctx.restore();
  };

  if (fly) {
    const wy = -22 + y, ff = flap;
    if (side) {
      D.blob(ctx, [[-2, wy], [-10, wy - 10 - ff * 0.4], [-2, wy + 8], [6, wy + 2]], '#323a30', OUT, 0.8);
      D.line(ctx, [[0, wy], [-10, wy - 8 - ff * 0.4]], dark, 1.1);
      D.blob(ctx, [[2, wy], [10, wy - 16 - ff], [28, wy - 10 - ff], [34, wy + 2], [22, wy + 14], [6, wy + 6]], '#3a4438', OUT, 1.15);
      D.line(ctx, [[2, wy], [12, wy - 14 - ff]], dark, 1.6);
      D.line(ctx, [[3, wy + 1], [28, wy - 8 - ff]], dark, 1.15);
      D.line(ctx, [[4, wy + 2], [24, wy + 12]], dark, 1.0);
    } else {
      const wing = (s) => {
        D.blob(ctx, [[s * 4, wy], [s * 20, wy - 12 - ff], [s * 34, wy - 2 - ff], [s * 30, wy + 12], [s * 14, wy + 14], [s * 5, wy + 2]], '#3a4438', OUT, 1.05);
        D.line(ctx, [[s * 4, wy], [s * 20, wy - 11 - ff]], dark, 1.5);
        D.line(ctx, [[s * 5, wy + 1], [s * 32, wy - 1 - ff]], dark, 1.1);
        D.line(ctx, [[s * 6, wy + 2], [s * 26, wy + 12]], dark, 0.9);
      };
      wing(-1); wing(1);
    }
  }

  if (side) {
    tlimb(ctx, [[-2, -6 + y], [-8, 6], [-6, 16]], [2.4, 2.0, 1.6], mid);
    tlimb(ctx, [[3, -6 + y], [6, 8], [8, 16]], [2.4, 2.0, 1.6], mid);
    D.blob(ctx, [[-8, 15], [-3, 15], [-3, 17], [-9, 17]], dark, OUT, 0.4);
    D.blob(ctx, [[6, 15], [11, 15], [12, 17], [6, 17]], dark, OUT, 0.4);
    D.blob(ctx, [[-4, -2 + y], [6, -2 + y], [7, -24 + y], [-3, -24 + y]], skin, OUT, 1.15);
    D.blob(ctx, [[0, -4 + y], [5, -4 + y], [5, -20 + y], [0, -20 + y]], belly, null);
    if (guard) {
      D.rr(ctx, -3, -22 + y, 12, 12, 2, plate, OUT, 0.9);
      D.rr(ctx, -1, -20 + y, 8, 8, 1, plateL, null);
      D.blob(ctx, [[5, -24 + y], [12, -26 + y], [12, -16 + y], [5, -16 + y]], plate, OUT, 0.8);
    }
    tlimb(ctx, [[0, -20 + y], [-6, -8], [-10, 2]], [1.8, 1.5, 1.1], mid);
    tlimb(ctx, [[2, -20 + y], [10, -8], [16 + reach, 0]], [2.0, 1.6, 1.2], skin);
    const fx = 16 + reach, fy = 0;
    D.line(ctx, [[fx, fy], [fx + 5, fy + 3]], dark, 0.8);
    D.line(ctx, [[fx, fy], [fx + 3, fy + 5]], dark, 0.8);
    D.line(ctx, [[fx, fy], [fx + 6, fy + 1]], dark, 0.8);
    if (guard) D.rr(ctx, fx, -2, 3, 9, 0.6, '#2a2c28', OUT, 0.6);
    D.ell(ctx, hx, -32 + y, 2.8, 4.2, skin, OUT, 0.8);
    D.blob(ctx, [[hx - 6, -40 + y], [hx - 4, -60 + y], [hx + 2, -62 + y], [hx + 10, -50 + y], [hx + 11, -40 + y], [hx + 6, -34 + y], [hx - 2, -34 + y]], skin, OUT, 1.25);
    D.ell(ctx, hx - 1, -54 + y, 3, 5, 'rgba(255,255,255,0.10)', null);
    D.blob(ctx, [[hx + 4, -38 + y], [hx + 12, -36 + y], [hx + 10, -32 + y], [hx + 3, -34 + y]], mid, OUT, 0.6);
    if (dir !== 'up') {
      almond(hx + 5, -48 + y, -0.4, 1, 1);
      D.line(ctx, [[hx + 8, -35 + y], [hx + 11, -34 + y]], '#1a2018', 0.7);
    }
    if (guard) {
      D.rr(ctx, hx - 6, -58 + y, 14, 5, 1.2, plate, OUT, 0.8);
      D.rr(ctx, hx - 2, -60 + y, 8, 3, 1, plateL, OUT, 0.5);
    }
    return;
  }

  tlimb(ctx, [[-3, -6 + y], [-6, 6], [-5, 16]], [2.4, 2.0, 1.6], mid);
  tlimb(ctx, [[3, -6 + y], [6, 6], [5, 16]], [2.4, 2.0, 1.6], mid);
  D.blob(ctx, [[-7, 15], [-3, 15], [-3, 17], [-8, 17]], dark, OUT, 0.4);
  D.blob(ctx, [[3, 15], [7, 15], [8, 17], [3, 17]], dark, OUT, 0.4);
  D.blob(ctx, [[-7, -2 + y], [7, -2 + y], [6, -24 + y], [-6, -24 + y]], skin, OUT, 1.15);
  D.blob(ctx, [[-3, -4 + y], [3, -4 + y], [3, -20 + y], [-3, -20 + y]], belly, null);
  D.ell(ctx, -3, -14 + y, 2.2, 5, 'rgba(255,255,255,0.08)', null);
  if (guard) {
    D.rr(ctx, -8, -22 + y, 16, 12, 2, plate, OUT, 0.9);
    D.rr(ctx, -7, -20 + y, 6, 8, 1, plateL, null);
    D.rr(ctx, 1, -20 + y, 6, 8, 1, plateL, null);
    D.line(ctx, [[0, -22 + y], [0, -10 + y]], '#1a1c1a', 0.8);
    D.blob(ctx, [[-10, -24 + y], [-4, -26 + y], [-3, -18 + y], [-10, -16 + y]], plate, OUT, 0.8);
    D.blob(ctx, [[10, -24 + y], [4, -26 + y], [3, -18 + y], [10, -16 + y]], plate, OUT, 0.8);
  }
  tlimb(ctx, [[-5, -20 + y], [-12, -10], [-16 - reach * 0.2, 0]], [2.0, 1.6, 1.2], skin);
  tlimb(ctx, [[5, -20 + y], [12, -10], [16 + reach, 0]], [2.0, 1.6, 1.2], skin);
  for (const [fx, fy] of [[-16, 0], [16 + reach, 0]]) {
    D.line(ctx, [[fx, fy], [fx - 4, fy + 4]], dark, 0.8);
    D.line(ctx, [[fx, fy], [fx, fy + 5]], dark, 0.8);
    D.line(ctx, [[fx, fy], [fx + 3, fy + 4]], dark, 0.8);
  }
  if (guard) D.rr(ctx, 16 + reach, -2, 3, 8, 0.6, '#2a2c28', OUT, 0.6);
  D.ell(ctx, 0, -32 + y, 3.2, 4, skin, OUT, 0.8);
  D.ell(ctx, 0, -48 + y, 9.5, 14.5, skin, OUT, 1.25);
  D.ell(ctx, -3, -54 + y, 4, 6, 'rgba(255,255,255,0.10)', null);
  D.ell(ctx, 0, -38 + y, 5, 3.5, mid, null);
  if (dir !== 'up') {
    almond(-4.6, -49 + y, 0.18, 1, 1);
    almond(4.6, -49 + y, -0.18, 1, 1);
    D.blob(ctx, [[-2, -36 + y], [0, -34 + y], [2, -36 + y]], '#1a2018', null);
  }
  if (guard) {
    D.rr(ctx, -8, -58 + y, 16, 5, 1.2, plate, OUT, 0.8);
    D.rr(ctx, -4, -60 + y, 8, 3, 1, plateL, OUT, 0.5);
  }
}

function drawGhoulX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -1.0 : 0;
  const skin = '#7a8a5a', sick = '#9aaa78', dark = '#3a2a20', rag = '#4a342c', rag2 = '#2e221c', eye = '#c02018', claw = '#d0c8a8';
  const reach = att ? 14 : 0, hunch = 7, hx = dir === 'side' ? 3 : 0;
  // skinny legs, knees in
  tlimb(ctx, [[-3, -8 + bob + hunch], [-7 - sw * 3, 4 + hunch * 0.2], [-8, 16]], [3.2, 2.4, 2.0], dark);
  tlimb(ctx, [[3, -8 + bob + hunch], [7 + sw * 3, 4 + hunch * 0.2], [8, 16]], [3.2, 2.4, 2.0], dark);
  D.blob(ctx, [[-10, 15], [-5, 15], [-4, 17], [-10, 17]], dark, OUT, 0.45);
  D.blob(ctx, [[5, 15], [10, 15], [10, 17], [4, 17]], dark, OUT, 0.45);
  // emaciated hunched torso, ribs, torn shirt
  ctx.save(); ctx.translate(0, bob); ctx.rotate(-0.18);
  D.blob(ctx, [[-8, -2 + hunch], [8, -2 + hunch], [7, -22 + hunch], [-7, -22 + hunch]], rag, OUT, 1.15);
  D.blob(ctx, [[-4, -4 + hunch], [4, -4 + hunch], [3, -20 + hunch], [-3, -20 + hunch]], skin, null);
  D.line(ctx, [[-3, -6 + hunch], [-2, -18 + hunch]], 'rgba(30,20,16,0.45)', 0.8);
  D.line(ctx, [[0, -5 + hunch], [0, -18 + hunch]], 'rgba(30,20,16,0.5)', 0.85);
  D.line(ctx, [[3, -6 + hunch], [2, -18 + hunch]], 'rgba(30,20,16,0.45)', 0.8);
  // ragged hem
  D.blob(ctx, [[-8, -1 + hunch], [-4, 4 + hunch], [-2, -1 + hunch], [2, 5 + hunch], [5, -1 + hunch], [8, 3 + hunch], [8, -2 + hunch]], rag2, OUT, 0.55);
  ctx.restore();
  // long thin arms and claws
  tlimb(ctx, [[-5, -20 + bob], [-16, -8 + bob], [-20 - reach * 0.25, 4 + bob]], [2.6, 2.0, 1.6], skin);
  tlimb(ctx, [[5, -20 + bob], [16, -8 + bob], [22 + reach, 2 + bob]], [2.6, 2.0, 1.6], skin);
  const claws = (bx, by, s) => {
    D.line(ctx, [[bx, by], [bx + s * 5, by + 6]], claw, 1.15);
    D.line(ctx, [[bx, by], [bx + s * 7, by + 3]], claw, 1.15);
    D.line(ctx, [[bx, by], [bx + s * 4, by + 8]], claw, 1.0);
  };
  claws(-20 - reach * 0.25, 4 + bob, -1);
  claws(22 + reach, 2 + bob, 1);
  // sunken, elongated head
  D.ell(ctx, hx, -36 + bob + hunch, 7.2, 8.4, skin, OUT, 1.15);
  D.ell(ctx, hx - 2, -38 + bob + hunch, 3, 3.4, sick, null);
  D.blob(ctx, [[hx - 6, -42 + bob + hunch], [hx - 2, -48 + bob + hunch], [hx + 3, -47 + bob + hunch], [hx + 6, -40 + bob + hunch], [hx + 2, -38 + bob + hunch], [hx - 3, -38 + bob + hunch]], '#2a2018', OUT, 0.55);
  if (dir !== 'up') {
    if (dir === 'side') {
      D.ell(ctx, hx + 3, -37 + bob + hunch, 1.5, 2.2, '#1a0808', null);
      D.ell(ctx, hx + 3, -37 + bob + hunch, 0.9, 1.3, eye, null);
      D.blob(ctx, [[hx + 2, -32 + bob + hunch], [hx + 8, -30 + bob + hunch], [hx + 6, -27 + bob + hunch], [hx + 2, -29 + bob + hunch]], '#4a1818', OUT, 0.5);
    } else {
      D.ell(ctx, -3, -37 + bob + hunch, 1.6, 2.3, '#1a0808', null);
      D.ell(ctx, 3, -37 + bob + hunch, 1.6, 2.3, '#1a0808', null);
      D.ell(ctx, -3, -37 + bob + hunch, 0.9, 1.3, eye, null);
      D.ell(ctx, 3, -37 + bob + hunch, 0.9, 1.3, eye, null);
      D.blob(ctx, [[-3, -31 + bob + hunch], [0, -27 + bob + hunch], [3, -31 + bob + hunch]], '#4a1818', null);
    }
  }
}

function mobXDraw(ctx, key, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack', bob = walk ? Math.abs(Math.sin(p)) * -1.2 : Math.sin(p) * 0.3;
  ctx.save();
  if (key === 'gargoyle') drawGargoyleX(ctx, anim, f, dir);
  else if (key === 'leshy') drawLeshyX(ctx, anim, f, dir);
  else if (key === 'dino') drawDinoX(ctx, anim, f, dir);
  else if (key === 'robot') drawRobotX(ctx, anim, f, dir);
  else if (key === 'alien' || key === 'alien2' || key === 'alien3') drawAlienX(ctx, key, anim, f, dir);
  else if (key === 'alienBoss') {
    const skin = '#3cb87a', dark = '#163624', glow = '#7cf0c0', belly = '#8ae8b0', crest = '#d4f060';
    const headY = -58 + bob;
    const reach = att ? 14 : 0;
    const wav = Math.sin((typeof G !== 'undefined' ? G.t : 0) * 3);
    D.ell(ctx, 0, -36, 16, 20, 'rgba(90,255,190,0.14)', null);
    tlimb(ctx, [[-8, -20], [-22, -6], [-28 + wav * 3, 10], [-22, 18]], [3.6, 2.8, 2.1, 1.3], dark);
    tlimb(ctx, [[8, -20], [22, -6], [28 - wav * 3, 10], [22, 18]], [3.6, 2.8, 2.1, 1.3], dark);
    tlimb(ctx, [[-6, -26], [-18, -16], [-32 - reach * 0.2, -4], [-36, 8]], [2.8, 2.2, 1.6, 1.1], skin);
    tlimb(ctx, [[6, -26], [18, -16], [32 + reach, -8], [38 + reach, 4]], [2.8, 2.2, 1.6, 1.1], skin);
    tlimb(ctx, [[-5, -8], [-10, 4], [-12, 16]], [4.2, 3.2, 2.2], dark);
    tlimb(ctx, [[5, -8], [10, 4], [12, 16]], [4.2, 3.2, 2.2], dark);
    D.blob(ctx, [[-16, -8], [16, -8], [14, -42], [-14, -42]], skin, OUT, 1.3);
    D.blob(ctx, [[-8, -12], [8, -12], [7, -36], [-7, -36]], belly, null);
    D.ell(ctx, 0, -26, 5.5, 4.4, glow, null);
    D.ell(ctx, 0, -27, 2.4, 2, '#f8fff4', null);
    D.ell(ctx, 0, headY, 18, 20, skin, OUT, 1.3);
    if (dir === 'up') {
      D.ell(ctx, 0, headY - 2, 11, 11, dark, null);
      D.blob(ctx, [[-8, headY - 16], [0, headY - 30], [8, headY - 16], [0, headY - 12]], crest, OUT, 0.8);
    } else {
      D.ell(ctx, -7.2, headY - 2, 6.6, 8.2, '#f4ffe8', OUT, 0.8);
      D.ell(ctx, 7.2, headY - 2, 6.6, 8.2, '#f4ffe8', OUT, 0.8);
      D.ell(ctx, -7.2, headY - 1, 3.8, 5.4, '#102010', null);
      D.ell(ctx, 7.2, headY - 1, 3.8, 5.4, '#102010', null);
      D.ell(ctx, -5.6, headY - 3.2, 1.6, 1.7, '#f8fff0', null);
      D.ell(ctx, 8.6, headY - 3.2, 1.3, 1.4, '#f8fff0', null);
      D.ell(ctx, 0, headY + 11, 5.4, 2.4, '#102010', null);
      D.ell(ctx, 0, headY + 10, 4, 0.9, skin, null);
      D.blob(ctx, [[-8, headY - 16], [0, headY - 30], [8, headY - 16], [0, headY - 12]], crest, OUT, 0.8);
    }
    D.line(ctx, [[-12, headY - 12], [-18, headY - 24]], crest, 2.4);
    D.line(ctx, [[12, headY - 12], [18, headY - 24]], crest, 2.4);
    D.line(ctx, [[-6, headY - 18], [-11, headY - 34]], '#2a5a3a', 1.5);
    D.ell(ctx, -11, headY - 35, 2.2, 2.2, glow, null);
    D.line(ctx, [[6, headY - 18], [11, headY - 34]], '#2a5a3a', 1.5);
    D.ell(ctx, 11, headY - 35, 2.2, 2.2, glow, null);
    if (att) D.ell(ctx, 30 + reach, -10, 7, 3.5, glow, null);
  } else if (key === 'horse') drawHorse(ctx, anim, f, dir);
  else if (key === 'car') drawCarTop(ctx, dir);
  else if (key === 'skeleton') drawSkeletonX(ctx, anim, f, dir);
  else if (key === 'ghoul') drawGhoulX(ctx, anim, f, dir);
  ctx.restore();
}
