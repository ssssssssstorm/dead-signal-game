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
  const flap = Math.sin(p * (walk ? 2 : 1)) * (anim === 'swoop' ? 11 : 6);
  const bob = walk ? Math.abs(Math.sin(p)) * -1.2 : Math.sin(p) * 0.35;
  const stone = '#6a5e64', light = '#8e8288', dark = '#3a3238', wing = '#4a4248', mem = '#3a323c', eye = '#e8c040';
  const y = bob, reach = att ? 7 : 0;
  // far wing with finger bones
  D.blob(ctx, [[-6, y - 18], [-22, y - 28 - flap], [-32, y - 16 - flap * 0.5], [-28, y - 2], [-10, y - 4]], mem, OUT, 1.05);
  D.line(ctx, [[-6, y - 16], [-22, y - 26 - flap]], dark, 1.6);
  D.line(ctx, [[-8, y - 14], [-30, y - 14 - flap * 0.4]], dark, 1.2);
  D.line(ctx, [[-8, y - 12], [-26, y - 2]], dark, 1.1);
  // crouched legs
  tlimb(ctx, [[-6, y - 8], [-10, y + 6], [-13, y + 16]], [4.4, 3.4, 2.6], dark);
  tlimb(ctx, [[6, y - 8], [10, y + 6], [12, y + 16]], [4.4, 3.4, 2.6], dark);
  D.blob(ctx, [[-16, y + 15], [-8, y + 15], [-7, y + 18], [-17, y + 18]], dark, OUT, 0.6);
  D.blob(ctx, [[8, y + 15], [16, y + 15], [17, y + 18], [7, y + 18]], dark, OUT, 0.6);
  // tail
  D.blob(ctx, [[6, y - 4], [16, y + 0], [22, y + 10], [16, y + 8], [8, y + 2]], stone, OUT, 0.85);
  // hunched muscular torso
  D.blob(ctx, [[-12, y + 6], [12, y + 6], [13, y - 10], [8, y - 22], [-8, y - 22], [-13, y - 10]], stone, OUT, 1.25);
  D.blob(ctx, [[-5, y + 2], [5, y + 2], [4, y - 14], [-4, y - 14]], light, null);
  // claws on chest / hands
  tlimb(ctx, [[-10, y - 16], [-18, y - 8], [-20 - reach * 0.2, y + 2]], [3, 2.4, 2], stone);
  tlimb(ctx, [[10, y - 16], [18, y - 8], [20 + reach, y + 2]], [3, 2.4, 2], stone);
  D.blob(ctx, [[-22, y + 1], [-16, y + 3], [-18, y + 5]], dark, OUT, 0.5);
  D.blob(ctx, [[16 + reach, y + 3], [22 + reach, y + 1], [18 + reach, y + 5]], dark, OUT, 0.5);
  // near wing
  D.blob(ctx, [[6, y - 18], [22, y - 30 - flap], [32, y - 16 - flap * 0.5], [26, y + 0], [10, y - 2]], mem, OUT, 1.05);
  D.line(ctx, [[6, y - 16], [22, y - 28 - flap]], dark, 1.6);
  D.line(ctx, [[8, y - 14], [30, y - 14 - flap * 0.4]], dark, 1.2);
  D.line(ctx, [[8, y - 12], [24, y + 0]], dark, 1.1);
  // horned snouted head
  const hx = dir === 'side' ? 4 : 0;
  D.ell(ctx, hx, y - 28, 8.6, 7.6, stone, OUT, 1.15);
  D.blob(ctx, [[hx - 5, y - 34], [hx - 8, y - 44], [hx - 2, y - 36], [hx, y - 32]], dark, OUT, 0.75);
  D.blob(ctx, [[hx + 5, y - 34], [hx + 8, y - 44], [hx + 2, y - 36], [hx, y - 32]], dark, OUT, 0.75);
  if (dir !== 'up') {
    if (dir === 'side') {
      D.ell(ctx, hx + 3, y - 29, 1.8, 1.8, eye, OUT, 0.4);
      D.blob(ctx, [[hx + 4, y - 26], [hx + 14, y - 24], [hx + 13, y - 21], [hx + 4, y - 23]], stone, OUT, 0.75);
      D.line(ctx, [[hx + 8, y - 23], [hx + 13, y - 22]], '#1a1010', 0.6);
    } else {
      D.ell(ctx, -3.4, y - 29, 1.8, 1.9, eye, OUT, 0.4);
      D.ell(ctx, 3.4, y - 29, 1.8, 1.9, eye, OUT, 0.4);
      D.blob(ctx, [[-3, y - 23], [0, y - 19], [3, y - 23]], dark, null);
      D.blob(ctx, [[-4, y - 32], [-6, y - 28], [-2, y - 28]], dark, null);
      D.blob(ctx, [[4, y - 32], [6, y - 28], [2, y - 28]], dark, null);
    }
  }
}

function drawLeshyX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sway = walk ? Math.sin(p) * 2.4 : Math.sin(p * 0.5) * 0.8;
  const bob = walk ? Math.abs(Math.sin(p)) * -1 : 0;
  const bark = '#5a3a1c', dark = '#3a2410', moss = '#2f5a28', leaf = '#3a8a30', eye = '#c8f060';
  ctx.save(); ctx.translate(sway * 0.3, bob);
  // root legs
  tlimb(ctx, [[-4, -8], [-9 - sway * 0.3, 4], [-11, 16]], [4.4, 3.2, 2.4], dark);
  tlimb(ctx, [[4, -8], [9 + sway * 0.3, 4], [11, 16]], [4.4, 3.2, 2.4], dark);
  D.blob(ctx, [[-14, 16], [-8, 14], [-7, 17], [-13, 18]], dark, OUT, 0.5);
  D.blob(ctx, [[8, 14], [14, 16], [13, 18], [7, 17]], dark, OUT, 0.5);
  // trunk
  D.blob(ctx, [[-11, -6], [11, -6], [9, -36], [-9, -36]], bark, OUT, 1.25);
  D.blob(ctx, [[-5, -10], [5, -10], [4, -32], [-4, -32]], '#6e4a26', null);
  D.line(ctx, [[-3, -8], [-2, -34]], 'rgba(20,10,0,0.4)', 1.1);
  D.line(ctx, [[3, -12], [2, -30]], 'rgba(20,10,0,0.3)', 0.9);
  D.ell(ctx, -6, -18, 4, 3, moss, null);
  D.ell(ctx, 5, -26, 3.4, 2.6, moss, null);
  // branch arms
  const reach = att ? 8 : 0;
  D.blob(ctx, [[-9, -28], [-20 - reach, -22], [-24 - reach, -10], [-18, -14], [-10, -22]], bark, OUT, 0.95);
  D.blob(ctx, [[9, -28], [20 + reach, -24], [26 + reach, -12], [18, -14], [10, -22]], bark, OUT, 0.95);
  D.ell(ctx, -24 - reach, -10, 4, 3.2, leaf, OUT, 0.6);
  D.ell(ctx, 26 + reach, -12, 4.4, 3.4, leaf, OUT, 0.6);
  D.ell(ctx, -20, -20, 3, 2.4, moss, null);
  // head + antlers
  D.ell(ctx, 0, -44, 10, 11, bark, OUT, 1.2);
  D.blob(ctx, [[-6, -52], [-14, -64], [-6, -66], [-2, -54], [0, -50]], bark, OUT, 0.9);
  D.blob(ctx, [[6, -52], [14, -66], [8, -68], [2, -54], [0, -50]], bark, OUT, 0.9);
  D.ell(ctx, -12, -64, 3.6, 2.8, leaf, OUT, 0.55);
  D.ell(ctx, 14, -66, 4, 3, leaf, OUT, 0.55);
  D.ell(ctx, 8, -62, 2.6, 2, moss, null);
  if (dir !== 'up') {
    D.ell(ctx, dir === 'side' ? 3 : -3.4, -45, 2.2, 2.6, '#102008', OUT, 0.4);
    if (dir !== 'side') D.ell(ctx, 3.4, -45, 2.2, 2.6, '#102008', OUT, 0.4);
    D.ell(ctx, dir === 'side' ? 3.2 : -3.2, -45.4, 0.9, 1, eye, null);
    if (dir !== 'side') D.ell(ctx, 3.6, -45.4, 0.9, 1, eye, null);
    if (dir !== 'side') D.blob(ctx, [[-2, -40], [0, -38], [2, -40]], '#1a1008', null);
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
  const flap = Math.sin(p * (anim === 'swoop' ? 2.2 : 1.2)) * (anim === 'swoop' ? 10 : 5);
  const bob = walk ? Math.abs(Math.sin(p)) * -1.2 : Math.sin(p) * 0.4;
  const guard = key === 'alien2', fly = key === 'alien3';
  const skin = guard ? '#4a8a38' : '#6cb846', dark = '#244818', belly = '#c8eca0', eyeW = '#f4ffe8', eye = '#101808';
  const reach = att ? 8 : 0;
  if (fly) {
    D.blob(ctx, [[-6, -18 + bob], [-26, -26 + bob - flap], [-32, -10 + bob], [-8, -6 + bob]], '#4a8a38', OUT, 1);
    D.blob(ctx, [[6, -18 + bob], [26, -26 + bob - flap], [32, -10 + bob], [8, -6 + bob]], '#4a8a38', OUT, 1);
    D.line(ctx, [[-6, -16 + bob], [-24, -22 + bob - flap * 0.7]], dark, 1.3);
    D.line(ctx, [[6, -16 + bob], [24, -22 + bob - flap * 0.7]], dark, 1.3);
  }
  // jointed legs
  tlimb(ctx, [[-4, -8 + bob], [-7, 4], [-8, 16]], [3.4, 2.6, 2], dark);
  tlimb(ctx, [[4, -8 + bob], [7, 4], [8, 16]], [3.4, 2.6, 2], dark);
  D.blob(ctx, [[-10, 15], [-5, 15], [-4, 17], [-10, 17]], dark, OUT, 0.45);
  D.blob(ctx, [[5, 15], [10, 15], [10, 17], [4, 17]], dark, OUT, 0.45);
  // pear torso with shade
  D.blob(ctx, [[-10, -4 + bob], [10, -4 + bob], [8, -26 + bob], [-8, -26 + bob]], skin, OUT, 1.2);
  if (!fly) D.blob(ctx, [[-5, -6 + bob], [5, -6 + bob], [4, -22 + bob], [-4, -22 + bob]], belly, null);
  D.ell(ctx, -4, -16 + bob, 3, 6, 'rgba(255,255,255,0.12)', null);
  if (guard) D.rr(ctx, -8, -18 + bob, 16, 5, 1.2, '#d4f060', OUT, 0.75);
  // skinny arms, 3-finger hands
  tlimb(ctx, [[-6, -22 + bob], [-14, -14], [-17 - reach * 0.3, -4]], [2.6, 2.1, 1.6], skin);
  tlimb(ctx, [[6, -22 + bob], [14, -14], [17 + reach, -4]], [2.6, 2.1, 1.6], skin);
  D.line(ctx, [[-17, -4], [-20, -1]], dark, 0.9);
  D.line(ctx, [[17 + reach, -4], [20 + reach, -1]], dark, 0.9);
  // big cranium, thin jaw, glossy eyes
  const hx = dir === 'side' ? 2 : 0;
  D.ell(ctx, hx, -42 + bob, guard ? 11 : 12.5, guard ? 13 : 14, skin, OUT, 1.25);
  D.ell(ctx, hx - 3, -46 + bob, 5, 6, 'rgba(255,255,255,0.14)', null);
  if (dir !== 'up') {
    if (dir === 'side') {
      D.ell(ctx, hx + 3, -43 + bob, 4.8, 6.4, eyeW, OUT, 0.65);
      D.ell(ctx, hx + 3, -43 + bob, 2.8, 4.6, eye, null);
      D.ell(ctx, hx + 4, -45 + bob, 1.1, 1.2, '#f8fff0', null);
    } else {
      D.ell(ctx, -4.6, -43 + bob, 5, 6.6, eyeW, OUT, 0.65);
      D.ell(ctx, 4.6, -43 + bob, 5, 6.6, eyeW, OUT, 0.65);
      D.ell(ctx, -4.6, -43 + bob, 2.9, 4.8, eye, null);
      D.ell(ctx, 4.6, -43 + bob, 2.9, 4.8, eye, null);
      D.ell(ctx, -3.4, -45.2 + bob, 1.2, 1.3, '#f8fff0', null);
      D.ell(ctx, 5.6, -45.2 + bob, 1.0, 1.1, '#f8fff0', null);
    }
    D.blob(ctx, [[-2, -32 + bob], [0, -30 + bob], [2, -32 + bob]], '#1a3010', null);
  }
  if (guard) D.blob(ctx, [[-5, -54 + bob], [0, -62 + bob], [5, -54 + bob], [0, -50 + bob]], '#d4f060', OUT, 0.75);
}

function drawGhoulX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -1.2 : 0;
  const skin = '#8aaa5c', dark = '#3a2a22', shirt = '#4a302c', eye = '#d02820', bone = '#d8d0b8';
  const reach = att ? 12 : 0;
  const hunch = 4;
  tlimb(ctx, [[-3, -10 + bob], [-6 - sw * 3, 2], [-7, 16]], [4, 3, 2.4], dark);
  tlimb(ctx, [[3, -10 + bob], [6 + sw * 3, 2], [7, 16]], [4, 3, 2.4], dark);
  D.blob(ctx, [[-9, -6 + bob], [9, -6 + bob], [8, -24 + bob], [-8, -24 + bob]], shirt, OUT, 1.15);
  D.line(ctx, [[-5, -10 + bob], [-4, -20 + bob]], bone, 1.1);
  D.line(ctx, [[0, -8 + bob], [0, -20 + bob]], bone, 1.1);
  D.line(ctx, [[5, -10 + bob], [4, -20 + bob]], bone, 1.1);
  tlimb(ctx, [[-5, -22 + bob], [-14, -14], [-18 - reach * 0.2, -4]], [3, 2.4, 2], skin);
  tlimb(ctx, [[5, -22 + bob], [14, -14], [18 + reach, -4]], [3, 2.4, 2], skin);
  D.blob(ctx, [[-20 - reach * 0.2, -4], [-16, 0], [-14, -2]], skin, OUT, 0.6);
  D.blob(ctx, [[16 + reach, -4], [20 + reach, 0], [18 + reach, -2]], skin, OUT, 0.6);
  D.ell(ctx, dir === 'side' ? 3 : 0, -34 + bob + hunch, 8, 8.4, skin, OUT, 1.15);
  // sparse hair, no cap
  D.blob(ctx, [[-6, -40 + bob], [-2, -44 + bob], [2, -43 + bob], [6, -39 + bob], [3, -37 + bob], [-4, -37 + bob]], '#3a2a22', OUT, 0.55);
  if (dir !== 'up') {
    if (dir === 'side') {
      D.ell(ctx, 5, -35 + bob, 1.8, 1.8, eye, null);
      D.blob(ctx, [[4, -30 + bob], [9, -28 + bob], [6, -26 + bob]], '#4a1818', null);
    } else {
      D.ell(ctx, -3, -35 + bob, 1.8, 2, eye, null);
      D.ell(ctx, 3, -35 + bob, 1.8, 2, eye, null);
      D.blob(ctx, [[-3, -29 + bob], [0, -26 + bob], [3, -29 + bob]], '#4a1818', null);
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
