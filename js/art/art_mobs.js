'use strict';
// ===== Stage 2 characters, monsters, vehicles, UFO. Loaded after pixel/smooth so bakeChar wrap is last. =====
CHARS.playerF = { type: 'h', sex: 'f', name: ['Выжившая (игрок)', 'Survivor (player)'], c: { sex: 'f', skin: '#f0c4a0', hair: '#5a3020', hairStyle: 'long', top: '#4a5e4a', sleeve: '#4a5e4a', pants: '#3a3548', boots: '#3a2a20', pack: '#7a5a34', hat: 'none', strap: '#7a5a34', weapon: 'bat' } };
CHARS.military = { type: 'h', name: ['Военный', 'Soldier'], c: { skin: '#d4a07a', hair: '#2a2218', top: '#4a5a3a', sleeve: '#4a5a3a', pants: '#3a4a32', boots: '#2a2a20', hat: 'helmet', hatCol: '#3a4a30', vest: '#3a4a32', weapon: 'rifle' } };

Object.assign(CHARS, {
  skeleton: { type: 'x', name: ['Скелет', 'Skeleton'], top: 38, shadow: 8 },
  gargoyle: { type: 'x', name: ['Горгулья', 'Gargoyle'], top: 48, shadow: 12 },
  ghoul:    { type: 'x', name: ['Упырь', 'Ghoul'], top: 44, shadow: 10 },
  leshy:    { type: 'x', name: ['Леший', 'Leshy'], top: 54, shadow: 14 },
  dino:     { type: 'x', name: ['Динозавр', 'Dinosaur'], top: 50, shadow: 16 },
  robot:    { type: 'x', name: ['Робот', 'Robot'], top: 46, shadow: 12 },
  alien:    { type: 'x', name: ['Пришелец', 'Alien'], top: 48, shadow: 10 },
  alien2:   { type: 'x', name: ['Пришелец-страж', 'Alien guard'], top: 50, shadow: 10 },
  alien3:   { type: 'x', name: ['Летающий пришелец', 'Flying alien'], top: 50, shadow: 10 },
  horse:    { type: 'x', name: ['Лошадь', 'Horse'], top: 56, shadow: 22 },
  car:      { type: 'x', name: ['Машина', 'Car'], top: 34, shadow: 22 },
  alienBoss:{ type: 'x', name: ['Повелитель улья', 'Hive overlord'], top: 88, shadow: 20 }
});

function hoof(ctx, x, y, flip) {
  D.ell(ctx, x, y, 2.4, 1.15, '#2a1a10', OUT, 0.6);
  D.ell(ctx, x + (flip ? -0.6 : 0.6), y - 0.2, 1.1, 0.45, '#5a3a20', null);
}

function horseLeg(ctx, x0, y0, x1, y1, dark) {
  D.line(ctx, [[x0, y0], [x1, y1 - 3]], dark, 2.6);
  D.line(ctx, [[x1, y1 - 3], [x1, y1]], '#3a2410', 2.1);
  hoof(ctx, x1, y1, x1 < x0);
}

function mobXDraw(ctx, key, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack', swoop = anim === 'swoop', sit = anim === 'sit';
  const bob = walk ? Math.abs(Math.sin(p)) * -1.2 : Math.sin(p) * 0.3;
  ctx.save();
  if (key === 'gargoyle' || key === 'alien3') {
    const flap = Math.sin(p * (walk || swoop ? 2 : 1)) * (swoop ? 10 : 7);
    const y = -8 + bob - (swoop ? 6 : 4);
    const wingCol = key === 'alien3' ? '#6cb060' : '#5a4a58';
    D.blob(ctx, [[-4, y - 8], [-18, y - 8 - flap], [-20, y + 3], [-6, y]], wingCol, OUT, 1);
    D.blob(ctx, [[4, y - 8], [18, y - 8 - flap], [20, y + 3], [6, y]], wingCol, OUT, 1);
    if (key === 'gargoyle') {
      D.blob(ctx, [[-5, y + 6], [0, y + 14], [5, y + 6], [3, y - 4], [-3, y - 4]], '#6a5a62', OUT, 1);
      D.ell(ctx, 0, y - 8, 5, 4.6, '#7a6a70', OUT, 0.9);
      D.ell(ctx, -1.6, y - 8.5, 1.1, 1.2, '#e8c040', null);
      D.ell(ctx, 1.6, y - 8.5, 1.1, 1.2, '#e8c040', null);
      D.line(ctx, [[-2.2, y - 12], [-3.8, y - 17]], '#4a3a40', 1.4);
      D.line(ctx, [[2.2, y - 12], [3.8, y - 17]], '#4a3a40', 1.4);
    } else {
      D.blob(ctx, [[-5, y + 4], [0, y + 12], [5, y + 4], [3.5, -6 + y], [-3.5, -6 + y]], '#8cc85a', OUT, 1);
      D.ell(ctx, 0, y - 11, 6.2, 6.4, '#a8e070', OUT, 0.95);
      D.ell(ctx, -2.2, y - 11, 1.8, 2.2, '#101808', null);
      D.ell(ctx, 2.2, y - 11, 1.8, 2.2, '#101808', null);
      D.ell(ctx, -2.5, y - 11.8, 0.7, 0.7, '#f0ffe0', null);
    }
  } else if (key === 'leshy') {
    const sway = walk ? Math.sin(p) * 2 : Math.sin(p * 0.5) * 0.8;
    ctx.translate(sway * 0.3, bob);
    D.line(ctx, [[-3, 0], [-4, -18]], '#5a3a18', 3.2);
    D.line(ctx, [[3, 0], [4, -18]], '#5a3a18', 3.2);
    D.blob(ctx, [[-7, -16], [7, -16], [6, -28], [0, -32], [-6, -28]], '#2f4a22', OUT, 1);
    D.blob(ctx, [[-12, -30], [-4, -40], [0, -32], [-8, -26]], '#3a7a30', OUT, 0.8);
    D.blob(ctx, [[12, -30], [4, -42], [0, -32], [8, -26]], '#3a7a30', OUT, 0.8);
    D.blob(ctx, [[-6, -34], [0, -46], [6, -34], [0, -30]], '#2a5a22', OUT, 0.8);
    D.ell(ctx, -2.4, -24, 1.4, 1.6, '#e8e0a0', null);
    D.ell(ctx, 2.6, -24, 1.4, 1.6, '#e8e0a0', null);
    D.line(ctx, [[-2, -20], [2, -20]], '#1a2010', 0.9);
    if (att) { D.line(ctx, [[6, -20], [16, -28]], '#5a3a20', 2.2); D.blob(ctx, [[14, -30], [18, -28], [16, -24]], '#3a7a30', OUT, 0.6); }
  } else if (key === 'dino') {
    const sw = walk ? Math.sin(p) : 0, col = '#3d7a38', dark = '#2a5024';
    D.blob(ctx, [[-20, -8], [-16, -16], [6, -18], [14, -12], [12, -4], [-16, -4]], col, OUT, 1.1);
    D.blob(ctx, [[8, -14], [16, -26], [24, -20], [20, -12], [10, -10]], col, OUT, 0.9);
    D.ell(ctx, 20, -22, 5, 4.2, '#4a8a40', OUT, 0.8);
    D.ell(ctx, 22, -23, 1, 1, '#1a2010', null);
    D.blob(ctx, [[22, -20], [28, -18], [24, -16]], '#d8e0c8', OUT, 0.6);
    D.line(ctx, [[16, -24], [18, -30]], dark, 1.4);
    D.line(ctx, [[18, -24], [20, -30]], dark, 1.4);
    D.blob(ctx, [[-18, -10], [-28, -18], [-22, -4]], dark, OUT, 0.8);
    D.line(ctx, [[-6, -4], [-8 - sw * 3, 0]], dark, 3.2);
    D.line(ctx, [[6, -4], [8 + sw * 3, 0]], dark, 3.2);
    D.ell(ctx, -8 - sw * 3, 0, 2.4, 1, '#2a1a10', null);
    D.ell(ctx, 8 + sw * 3, 0, 2.4, 1, '#2a1a10', null);
  } else if (key === 'robot') {
    const arm = att ? 8 : (walk ? Math.sin(p) * 3 : 0);
    D.rr(ctx, -8, -26, 16, 12, 1.2, '#8a9098', OUT, 1.1);
    D.rr(ctx, -6, -24, 12, 7, 0.8, '#2a3038', null);
    D.ell(ctx, -3, -20.5, 1.8, 1.8, '#e84030', null);
    D.ell(ctx, 3, -20.5, 1.8, 1.8, '#40e8a0', null);
    D.rr(ctx, -9, -16, 18, 12, 1.2, '#6a7078', OUT, 1);
    D.rr(ctx, -4, -14, 8, 6, 0.6, '#4a80c0', null);
    D.rr(ctx, -12, -20 + arm * 0.15, 4, 12, 0.6, '#4a5058', OUT, 0.7);
    D.rr(ctx, 8, -20 - arm * 0.15, 4, 12, 0.6, '#4a5058', OUT, 0.7);
    D.rr(ctx, -7, -4, 5, 5, 0.4, '#3a3e44', OUT, 0.6);
    D.rr(ctx, 2, -4, 5, 5, 0.4, '#3a3e44', OUT, 0.6);
    if (att) D.rr(ctx, 10, -22, 10, 2.4, 0.4, '#80e0ff', null);
  } else if (key === 'alien' || key === 'alien2') {
    const skin = key === 'alien2' ? '#4e8a40' : '#6cc050';
    const headY = -28 + bob;
    tlimb(ctx, [[-3.5, -14], [-8, -7], [-7, 0]], [2.4, 2, 1.7], shade(skin, -0.2));
    tlimb(ctx, [[3.5, -14], [8, -7], [7, 0]], [2.4, 2, 1.7], shade(skin, -0.2));
    D.blob(ctx, [[-6, -8], [6, -8], [5, -18], [-5, -18]], skin, OUT, 1);
    // big recognisable alien head + huge black eyes
    D.ell(ctx, 0, headY, 8.4, 8.8, skin, OUT, 1);
    if (dir === 'up') {
      D.ell(ctx, 0, headY - 1, 5, 5, shade(skin, -0.15), null);
    } else {
      D.ell(ctx, -3.0, headY - 0.4, 2.8, 3.4, '#101408', null);
      D.ell(ctx, 3.0, headY - 0.4, 2.8, 3.4, '#101408', null);
      D.ell(ctx, -3.4, headY - 1.4, 0.9, 0.9, '#f2ffe8', null);
      D.ell(ctx, 2.6, headY - 1.4, 0.7, 0.7, '#f2ffe8', null);
    }
    if (key === 'alien2') D.rr(ctx, -5, -17, 10, 3.4, 0.6, '#d4f060', OUT, 0.7);
    tlimb(ctx, [[4, -16], [att ? 12 : 9, att ? -24 : -14], [att ? 14 : 10, att ? -18 : -9]], [2, 1.6, 1.3], skin);
  } else if (key === 'alienBoss') {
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
  } else if (key === 'horse') {
    drawHorse(ctx, anim, f, dir);
  } else if (key === 'car') {
    drawCarTop(ctx, dir);
  } else if (key === 'skeleton') {
    drawSkeletonX(ctx, anim, f, dir);
  } else if (key === 'ghoul') {
    drawGhoulX(ctx, anim, f, dir);
  }
  ctx.restore();
}

function drawHorse(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', sit = anim === 'sit';
  const sw = walk ? Math.sin(p) : 0;
  const col = '#8a5528', dark = '#4a2c14', mane = '#2a160c', cream = '#d8b080', leather = '#6a2a14', stitch = '#3a1810';
  const drop = sit ? 3 : 0;
  ctx.translate(0, drop);
  if (dir === 'side') {
    // long-legged side horse, facing right, clearly larger than the dog
    const a1 = sw * 5, a2 = -sw * 5;
    horseLeg(ctx, -16, -20, -18 + a1 * 0.15, 0, dark);          // hind far
    horseLeg(ctx, 10, -20, 12 + a2 * 0.15, 0, dark);            // front far
    // tail
    D.blob(ctx, [[-22, -28], [-34, -22], [-38, -8], [-30, -6], [-24, -18], [-20, -24]], mane, OUT, 0.95);
    // body
    D.blob(ctx, [[-22, -22], [-20, -34], [6, -36], [14, -28], [12, -18], [-18, -18]], col, OUT, 1.15);
    D.blob(ctx, [[-14, -20], [8, -22], [8, -18], [-14, -18]], cream, null);
    // neck + head
    D.blob(ctx, [[10, -32], [16, -48], [20, -50], [22, -42], [14, -28]], col, OUT, 1);
    D.blob(ctx, [[20, -48], [30, -46], [32, -40], [24, -38], [18, -44]], col, OUT, 0.95);
    D.ell(ctx, 30, -42, 3.2, 2.2, cream, null);
    D.ell(ctx, 31.4, -43.2, 0.7, 0.7, '#1a1008', null);
    D.line(ctx, [[28, -40], [31, -40]], '#3a2010', 0.7);
    // ears
    D.blob(ctx, [[20, -50], [19, -57], [22, -50]], dark, OUT, 0.6);
    D.blob(ctx, [[23, -50], [24, -57], [26, -49]], dark, OUT, 0.6);
    // mane along the neck
    D.blob(ctx, [[12, -36], [14, -52], [10, -48], [8, -34], [11, -30]], mane, OUT, 0.7);
    D.blob(ctx, [[14, -46], [18, -54], [16, -46]], mane, null);
    // saddle + stirrup
    D.blob(ctx, [[-6, -37], [6, -37], [7, -30], [-7, -30]], leather, OUT, 0.85);
    D.rr(ctx, -5, -36, 10, 3, 0.6, '#8a3a1c', null);
    D.line(ctx, [[5, -30], [6, -16]], stitch, 1.2);
    D.ell(ctx, 6, -15, 2.2, 1.4, stitch, OUT, 0.6);
    // near legs
    horseLeg(ctx, -12, -20, -10 + a2 * 0.2, 0, '#5a3418');
    horseLeg(ctx, 14, -20, 16 + a1 * 0.2, 0, '#5a3418');
  } else if (dir === 'up') {
    // clearly a horse from behind: wide rump, hanging tail, four legs, neck and ears away
    const a1 = sw * 4, a2 = -sw * 4;
    horseLeg(ctx, -11, -20, -13, 0, dark);
    horseLeg(ctx, 11, -20, 13, 0, dark);
    D.blob(ctx, [[-16, -12], [-14, -34], [14, -34], [16, -12], [10, -8], [-10, -8]], col, OUT, 1.2);
    D.blob(ctx, [[-2, -34], [2, -34], [3, -12], [-3, -12]], dark, null);
    D.blob(ctx, [[-8, -14], [8, -14], [6, -9], [-6, -9]], cream, null);
    D.blob(ctx, [[-3, -10], [0, 6], [3, -10], [2, -22], [-2, -22]], mane, OUT, 0.95);
    D.line(ctx, [[0, -8], [0, 5]], '#1a1008', 1.1);
    D.blob(ctx, [[-6, -34], [6, -34], [5, -52], [0, -60], [-5, -52]], col, OUT, 0.95);
    D.blob(ctx, [[-2, -48], [0, -64], [2, -48]], mane, OUT, 0.65);
    D.blob(ctx, [[-3.4, -58], [-2.2, -66], [-0.4, -58]], dark, OUT, 0.5);
    D.blob(ctx, [[3.4, -58], [2.2, -66], [0.4, -58]], dark, OUT, 0.5);
    D.blob(ctx, [[-8, -28], [8, -28], [7, -20], [-7, -20]], leather, OUT, 0.85);
    D.rr(ctx, -6, -27, 12, 5, 0.6, '#8a3a1c', null);
    D.line(ctx, [[-6, -22], [6, -22]], stitch, 0.8);
    horseLeg(ctx, -8, -14, -9 + a1 * 0.15, 0, '#5a3418');
    horseLeg(ctx, 8, -14, 9 + a2 * 0.15, 0, '#5a3418');
  } else {
    // toward camera: chest, long face, muzzle, two ears, four legs, saddle
    const a1 = sw * 4, a2 = -sw * 4;
    horseLeg(ctx, -11, -26, -13 + a1 * 0.1, 0, dark);
    horseLeg(ctx, 11, -26, 13 + a2 * 0.1, 0, dark);
    D.blob(ctx, [[-4, -46], [0, -60], [4, -46], [2, -38], [-2, -38]], mane, OUT, 0.85);
    D.blob(ctx, [[-15, -36], [-11, -16], [11, -16], [15, -36], [8, -46], [-8, -46]], col, OUT, 1.15);
    D.blob(ctx, [[-7, -22], [7, -22], [6, -16], [-6, -16]], cream, null);
    D.blob(ctx, [[-8, -28], [8, -28], [7, -20], [-7, -20]], leather, OUT, 0.9);
    D.rr(ctx, -6, -27, 12, 4, 0.5, '#8a3a1c', null);
    D.blob(ctx, [[-7, -18], [7, -18], [8, -6], [0, 0], [-8, -6]], col, OUT, 1);
    D.ell(ctx, 0, -8, 7.2, 6.2, col, OUT, 0.95);
    D.ell(ctx, -2.6, -10, 1.1, 1.1, '#1a1008', null);
    D.ell(ctx, 2.6, -10, 1.1, 1.1, '#1a1008', null);
    D.ell(ctx, -2.8, -10.4, 0.35, 0.35, '#f0e0c8', null);
    D.ell(ctx, 2.4, -10.4, 0.35, 0.35, '#f0e0c8', null);
    D.ell(ctx, 0, -4.2, 3.2, 2.2, cream, OUT, 0.5);
    D.ell(ctx, 0, -3.2, 1.1, 0.7, '#1a1008', null);
    D.blob(ctx, [[-3.6, -15], [-4.6, -24], [-1.2, -15]], dark, OUT, 0.55);
    D.blob(ctx, [[3.6, -15], [4.6, -24], [1.2, -15]], dark, OUT, 0.55);
    D.blob(ctx, [[-2, -16], [0, -26], [2, -16]], mane, OUT, 0.55);
    horseLeg(ctx, -7, -14, -8 + a2 * 0.2, 0, '#5a3418');
    horseLeg(ctx, 7, -14, 8 + a1 * 0.2, 0, '#5a3418');
  }
}

function drawCarTop(ctx, dir) {
  // True top-down car. Forward is +X; rotate so the hood faces the travel dir.
  ctx.save();
  if (dir === 'down') ctx.rotate(Math.PI / 2);
  else if (dir === 'up') ctx.rotate(-Math.PI / 2);
  const body = '#3a5e8e', dark = '#243650', glass = '#9ed0e4', cab = '#2a3e58';
  // wheels at the four corners, clearly proud of the body
  for (const [wx, wy] of [[-16, -13], [16, -13], [-16, 13], [16, 13]]) {
    D.ell(ctx, wx, wy, 5.2, 3.4, '#1a1a1a', OUT, 0.9);
    D.ell(ctx, wx, wy, 2.2, 1.4, '#6a6a68', null);
  }
  // chassis
  D.rr(ctx, -22, -11, 44, 22, 3, body, OUT, 1.2);
  // hood (front / +X)
  D.rr(ctx, 4, -9, 16, 18, 2, '#4a6e9e', null);
  D.line(ctx, [[8, -6], [16, -6]], 'rgba(255,255,255,0.18)', 0.7);
  D.line(ctx, [[8, 6], [16, 6]], 'rgba(255,255,255,0.18)', 0.7);
  // cabin + windshield
  D.rr(ctx, -14, -9, 20, 18, 2, cab, OUT, 0.9);
  D.blob(ctx, [[4, -8], [10, -6], [10, 6], [4, 8]], glass, OUT, 0.7);
  D.rr(ctx, -12, -7, 10, 14, 1.2, '#6a8aaa', null);
  D.rr(ctx, -11, -5.5, 8, 11, 1, '#c8e8f4', null);
  // bumpers
  D.rr(ctx, 20, -8, 4, 16, 1, '#c8ccd0', OUT, 0.7);
  D.rr(ctx, -24, -8, 4, 16, 1, '#8a9098', OUT, 0.7);
  // lights
  D.rr(ctx, 20, -7, 3, 3.2, 0.6, '#f0e070', OUT, 0.5);
  D.rr(ctx, 20, 3.8, 3, 3.2, 0.6, '#f0e070', OUT, 0.5);
  D.rr(ctx, -24, -7, 3, 3, 0.5, '#c04030', OUT, 0.5);
  D.rr(ctx, -24, 4, 3, 3, 0.5, '#c04030', OUT, 0.5);
  // grill
  D.rr(ctx, 21, -3, 2, 6, 0.4, '#2a2a2a', null);
  // side mirrors
  D.ell(ctx, 3, -12.5, 2, 1.3, '#2a3a4a', OUT, 0.6);
  D.ell(ctx, 3, 12.5, 2, 1.3, '#2a3a4a', OUT, 0.6);
  ctx.restore();
}

function drawSkeletonX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -0.8 : 0;
  const bone = '#efe6d4', line = '#5a5248';
  const arm = att ? 8 : sw * 4;
  if (dir === 'side') {
    tlimb(ctx, [[-2, -14 + bob], [-4 - sw * 2, -7], [-5 - sw * 2, 0]], [2, 1.5, 1.2], bone);
    tlimb(ctx, [[2, -14 + bob], [4 + sw * 2, -7], [5 + sw * 2, 0]], [2, 1.5, 1.2], bone);
    D.line(ctx, [[0, -14 + bob], [0, -24 + bob]], bone, 2.4);
    for (let i = 0; i < 4; i++) D.line(ctx, [[-4, -16 - i * 1.8 + bob], [4, -16 - i * 1.8 + bob]], bone, 1.2);
    tlimb(ctx, [[0, -23 + bob], [6 + arm, -18], [9 + arm, -14]], [1.6, 1.3, 1], bone);
    tlimb(ctx, [[0, -23 + bob], [-6, -18], [-8, -14]], [1.6, 1.3, 1], bone);
    D.ell(ctx, 2, -30 + bob, 4.6, 5, bone, line, 1);
    D.ell(ctx, 3.2, -30.4 + bob, 1.2, 1.5, '#1a1210', null);
    D.line(ctx, [[1, -27 + bob], [4, -27 + bob]], line, 0.7);
  } else if (dir === 'up') {
    tlimb(ctx, [[-3, -13 + bob], [-5, -6 + sw * 2], [-6, 0]], [2, 1.5, 1.2], bone);
    tlimb(ctx, [[3, -13 + bob], [5, -6 - sw * 2], [6, 0]], [2, 1.5, 1.2], bone);
    D.line(ctx, [[0, -13 + bob], [0, -24 + bob]], bone, 2.6);
    D.blob(ctx, [[-6, -18 + bob], [6, -18 + bob], [5, -25 + bob], [-5, -25 + bob]], bone, line, 0.8);
    tlimb(ctx, [[-4, -23 + bob], [-8, -16], [-9, -11]], [1.6, 1.3, 1], bone);
    tlimb(ctx, [[4, -23 + bob], [8, -16], [9, -11]], [1.6, 1.3, 1], bone);
    D.ell(ctx, 0, -31 + bob, 4.4, 4.8, bone, line, 1);
    D.ell(ctx, 0, -30 + bob, 2.2, 2, shade(bone, -0.15), null);
  } else {
    tlimb(ctx, [[-3, -13 + bob], [-5 - sw * 2, -6], [-6, 0]], [2.1, 1.6, 1.2], bone);
    tlimb(ctx, [[3, -13 + bob], [5 + sw * 2, -6], [6, 0]], [2.1, 1.6, 1.2], bone);
    D.line(ctx, [[0, -13 + bob], [0, -24 + bob]], bone, 2.6);
    for (let i = 0; i < 4; i++) D.line(ctx, [[-5, -16 - i * 1.7 + bob], [5, -16 - i * 1.7 + bob]], bone, 1.25);
    // pelvis + shoulders
    D.line(ctx, [[-5, -14 + bob], [5, -14 + bob]], bone, 2);
    D.line(ctx, [[-6, -23 + bob], [6, -23 + bob]], bone, 2);
    tlimb(ctx, [[-5, -23 + bob], [-8 - arm * 0.3, -16], [-9, -10]], [1.6, 1.3, 1], bone);
    tlimb(ctx, [[5, -23 + bob], [8 + arm * 0.3, -16], [9, -10]], [1.6, 1.3, 1], bone);
    // skull face-on
    D.ell(ctx, 0, -31 + bob, 5.2, 5.6, bone, line, 1.05);
    D.ell(ctx, -2.1, -32 + bob, 1.4, 1.7, '#1a1210', null);
    D.ell(ctx, 2.1, -32 + bob, 1.4, 1.7, '#1a1210', null);
    D.blob(ctx, [[-1.4, -28.4 + bob], [0, -27.2 + bob], [1.4, -28.4 + bob]], '#1a1210', null);
    D.line(ctx, [[-2.2, -26.2 + bob], [2.2, -26.2 + bob]], line, 0.7);
    for (const dx of [-1.5, 0, 1.5]) D.line(ctx, [[dx, -26.2 + bob], [dx, -25.2 + bob]], line, 0.6);
  }
}

function drawGhoulX(ctx, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack';
  const sw = walk ? Math.sin(p) : 0, bob = walk ? Math.abs(Math.sin(p)) * -1 : 0;
  const skin = '#8aa05c', dark = '#3a2a24', shirt = '#4a3230', eye = '#d02820';
  const reach = att ? 10 : 0;
  if (dir === 'side') {
    tlimb(ctx, [[-2, -12 + bob], [-4 - sw * 3, -5], [-5, 0]], [3.2, 2.4, 2], dark);
    tlimb(ctx, [[2, -12 + bob], [4 + sw * 3, -5], [5, 0]], [3.2, 2.4, 2], dark);
    D.blob(ctx, [[-6, -10 + bob], [6, -10 + bob], [5, -22 + bob], [-5, -22 + bob]], shirt, OUT, 1);
    tlimb(ctx, [[2, -20 + bob], [8 + reach, -16], [11 + reach, -12]], [2.6, 2.1, 1.6], skin);
    tlimb(ctx, [[-2, -20 + bob], [-7, -15], [-8, -11]], [2.6, 2.1, 1.6], skin);
    D.ell(ctx, 2, -28 + bob, 5.6, 5.8, skin, OUT, 1);
    D.ell(ctx, 3.4, -29 + bob, 1.3, 1.3, eye, null);
    D.blob(ctx, [[1, -25 + bob], [4, -25 + bob], [3, -23 + bob]], '#4a1818', null);
  } else if (dir === 'up') {
    tlimb(ctx, [[-3, -12 + bob], [-5, -5 + sw * 2], [-6, 0]], [3.2, 2.4, 2], dark);
    tlimb(ctx, [[3, -12 + bob], [5, -5 - sw * 2], [6, 0]], [3.2, 2.4, 2], dark);
    D.blob(ctx, [[-7, -10 + bob], [7, -10 + bob], [6, -22 + bob], [-6, -22 + bob]], shirt, OUT, 1);
    tlimb(ctx, [[-4, -20 + bob], [-8, -14], [-9, -10]], [2.6, 2.1, 1.6], skin);
    tlimb(ctx, [[4, -20 + bob], [8, -14], [9, -10]], [2.6, 2.1, 1.6], skin);
    D.ell(ctx, 0, -29 + bob, 5.4, 5.6, shade(skin, -0.1), OUT, 1);
    D.blob(ctx, [[-3, -32 + bob], [3, -32 + bob], [2, -26 + bob], [-2, -26 + bob]], '#3a2a20', null);
  } else {
    tlimb(ctx, [[-3, -12 + bob], [-5 - sw * 3, -5], [-6, 0]], [3.4, 2.6, 2], dark);
    tlimb(ctx, [[3, -12 + bob], [5 + sw * 3, -5], [6, 0]], [3.4, 2.6, 2], dark);
    D.blob(ctx, [[-7, -10 + bob], [7, -10 + bob], [6, -22 + bob], [-6, -22 + bob]], shirt, OUT, 1);
    tlimb(ctx, [[-4, -20 + bob], [-8 - reach * 0.2, -14], [-10, -9]], [2.8, 2.2, 1.7], skin);
    tlimb(ctx, [[4, -20 + bob], [8 + reach * 0.4, -15], [11 + reach, -11]], [2.8, 2.2, 1.7], skin);
    D.ell(ctx, 0, -29 + bob, 6.2, 6.4, skin, OUT, 1.05);
    D.ell(ctx, -2.3, -30.2 + bob, 1.5, 1.5, eye, null);
    D.ell(ctx, 2.3, -30.2 + bob, 1.5, 1.5, eye, null);
    D.blob(ctx, [[-2, -25.5 + bob], [2, -25.5 + bob], [1.4, -23 + bob], [-1.4, -23 + bob]], '#4a1818', null);
  }
}

function bakeMobX(key) {
  const dirs = ['down', 'up', 'side'], anims = { idle: 4, walk: 6, attack: 4 };
  if (key === 'horse') anims.sit = 4;
  if (key === 'gargoyle' || key === 'alien3') anims.swoop = 4;
  const SZ = key === 'horse' ? { W: 140, H: 110, ax: 70, ay: 94 }
    : key === 'car' ? { W: 128, H: 80, ax: 64, ay: 62 }
    : key === 'alienBoss' ? { W: 144, H: 160, ax: 72, ay: 132 }
    : key === 'dino' || key === 'leshy' ? { W: 120, H: 124, ax: 60, ay: 104 }
    : { W: 104, H: 114, ax: 52, ay: 94 };
  const { W, H, ax, ay } = SZ;
  const K = (typeof SB === 'number' && SB > 1) ? SB : 4;
  SPR[key] = {};
  for (const dir of dirs) {
    SPR[key][dir] = {};
    for (const [anim, n] of Object.entries(anims)) {
      const frames = [];
      for (let i = 0; i < n; i++) {
        const [c, x] = mkCanvas(W * K, H * K);
        x.scale(K, K);
        x.translate(ax, ay);
        mobXDraw(x, key, anim, n > 1 ? i / n : 0, dir);
        frames.push({ c, w: W, h: H, ax, ay });
      }
      SPR[key][dir][anim] = frames;
    }
  }
}

(function wrapBake() {
  const prev = bakeChar;
  bakeChar = function (key) {
    const def = CHARS[key];
    if (def && def.type === 'x') { bakeMobX(key); return; }
    prev(key);
  };
})();

function bakeUfoSpr() {
  const [c, x] = mkCanvas(128, 72);
  x.translate(64, 44);
  // glow, metallic saucer, dome, rim lights — readable at phone zoom
  D.ell(x, 0, 8, 40, 10, 'rgba(70,220,160,0.28)', null);
  D.ell(x, 0, 6, 42, 11, '#3a484c', OUT, 1.3);
  D.ell(x, 0, 3, 36, 9, '#7a8a90', OUT, 1.1);
  D.ell(x, 0, 1, 28, 6, '#b0c0c4', null);
  D.ell(x, 0, -8, 12, 9, '#d8f4e4', OUT, 1);
  D.ell(x, 0, -10, 7, 5, '#f2fff8', null);
  D.ell(x, -3, -11, 2, 1.5, 'rgba(255,255,255,0.7)', null);
  for (const dx of [-28, -14, 0, 14, 28]) {
    D.ell(x, dx, 8, 3.2, 2.2, '#1a3020', OUT, 0.5);
    D.ell(x, dx, 8, 2.2, 1.5, '#80f0a8', null);
  }
  return { c, w: 128, h: 72, ax: 64, ay: 50 };
}

(function wrapEnv() {
  if (typeof bakeAllEnv !== 'function') return;
  const prev = bakeAllEnv;
  bakeAllEnv = function () {
    prev();
    ENV.ufo = bakeUfoSpr();
    ENV.cardMark = bake(16, 16, 8, 14, (ctx) => {
      ctx.translate(8, 14);
      D.rr(ctx, -5, -14, 10, 13, 1, '#f4eee0', OUT, 0.7);
      D.line(ctx, [[-2, -10], [2, -4]], '#8a2020', 1);
      D.line(ctx, [[2, -10], [-2, -4]], '#8a2020', 1);
    });
    ENV.stampMark = bake(12, 10, 6, 9, (ctx) => {
      ctx.translate(6, 9);
      D.rr(ctx, -5, -9, 10, 8, 0.4, '#f0e8d0', OUT, 0.6);
      D.rr(ctx, -3.5, -7.5, 7, 2, 0.2, '#c42828', null);
    });
    const paintBattleCard = (ctx, gold) => {
      const rim = gold ? '#d4b060' : '#6a645c';
      const face = gold ? '#f7f1e2' : '#9a9488';
      D.rr(ctx, -10, -28, 20, 26, 2, face, rim, 1.4);
      const col = gold ? '#7a2020' : '#4a4440';
      D.line(ctx, [[-6, -22], [6, -8]], col, 1.8);
      D.line(ctx, [[6, -22], [-6, -8]], col, 1.8);
      D.line(ctx, [[-7.6, -20], [-4, -22.6]], col, 1.4);
      D.line(ctx, [[7.6, -20], [4, -22.6]], col, 1.4);
      // small pommels
      D.ell(ctx, -6, -22, 1.4, 1.4, col, null);
      D.ell(ctx, 6, -22, 1.4, 1.4, col, null);
    };
    ENV.battleMark = bake(28, 34, 14, 32, (ctx) => { ctx.translate(14, 32); paintBattleCard(ctx, 1); });
    ENV.battleMarkOff = bake(28, 34, 14, 32, (ctx) => { ctx.translate(14, 32); paintBattleCard(ctx, 0); });
    ENV.labPortal = bake(56, 64, 28, 58, (ctx) => {
      ctx.translate(28, 50);
      D.ell(ctx, 0, 0, 22, 8, 'rgba(80,240,180,0.25)', null);
      D.ell(ctx, 0, -16, 10, 22, 'rgba(60,200,160,0.35)', null);
      D.ell(ctx, 0, -16, 16, 26, null, '#40e0a0', 2);
      D.ell(ctx, 0, -16, 10, 18, null, '#d0ffe8', 1.2);
      D.ell(ctx, 0, -16, 4, 10, '#e8fff4', null);
    });
    ENV.labBtn = bake(28, 36, 14, 34, (ctx) => {
      ctx.translate(14, 32);
      D.rr(ctx, -10, -10, 20, 10, 2, '#3a3a40', OUT, 1);
      D.ell(ctx, 0, -18, 9, 9, '#8a1010', OUT, 1);
      D.ell(ctx, 0, -19, 6.5, 6.5, '#e02020', null);
      D.ell(ctx, -2, -21, 2, 1.4, 'rgba(255,200,200,0.7)', null);
    });
    ENV.labConsole = bake(36, 28, 18, 26, (ctx) => {
      ctx.translate(18, 24);
      D.rr(ctx, -16, -22, 32, 22, 2, '#2a3238', OUT, 1);
      D.rr(ctx, -13, -19, 14, 9, 1, '#103828', null);
      D.rr(ctx, -11, -17, 10, 5, 0.6, '#40e0a0', null);
      D.ell(ctx, 8, -10, 2, 2, '#e04040', null);
      D.ell(ctx, 12, -10, 2, 2, '#e0d040', null);
    });
    ENV.labTube = bake(18, 48, 9, 46, (ctx) => {
      ctx.translate(9, 44);
      D.rr(ctx, -6, -42, 12, 42, 3, '#1a2830', OUT, 1);
      D.rr(ctx, -4.5, -40, 9, 38, 2, 'rgba(80,230,180,0.35)', null);
      D.ell(ctx, 0, -28, 3, 6, 'rgba(160,255,210,0.7)', null);
      D.rr(ctx, -7, -4, 14, 5, 1, '#3a4448', OUT, 0.8);
    });
    ENV.labScreen = bake(28, 36, 14, 34, (ctx) => {
      ctx.translate(14, 32);
      D.rr(ctx, -12, -32, 24, 30, 2, '#2a3238', OUT, 1);
      D.rr(ctx, -10, -29, 20, 16, 1, '#0a2018', null);
      ctx.strokeStyle = '#40e0a0'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-4, -24); ctx.lineTo(0, -16); ctx.lineTo(4, -22); ctx.lineTo(8, -14); ctx.stroke();
      D.ell(ctx, -6, -8, 1.6, 1.6, '#e04040', null);
      D.ell(ctx, -2, -8, 1.6, 1.6, '#40e080', null);
      D.ell(ctx, 2, -8, 1.6, 1.6, '#e0d040', null);
    });
    ENV.labTank = bake(28, 52, 14, 50, (ctx) => {
      ctx.translate(14, 48);
      D.rr(ctx, -11, -46, 22, 46, 6, '#1a2830', OUT, 1);
      D.rr(ctx, -8, -42, 16, 38, 5, 'rgba(60,200,170,0.4)', null);
      D.ell(ctx, 0, -28, 5, 10, 'rgba(40,60,50,0.55)', null);
      D.ell(ctx, -3, -32, 2, 4, 'rgba(180,255,220,0.5)', null);
      D.rr(ctx, -12, -6, 24, 7, 1, '#3a4448', OUT, 0.8);
    });
    ENV.labPillar = bake(16, 40, 8, 38, (ctx) => {
      ctx.translate(8, 36);
      D.rr(ctx, -5, -36, 10, 36, 2, '#2a383c', OUT, 0.9);
      D.rr(ctx, -3, -34, 6, 30, 1, 'rgba(80,230,180,0.45)', null);
      D.ell(ctx, 0, -36, 6, 3, '#40e0a0', null);
    });
    (function bakeMapPieces() {
      const W = 240, H = 160, [c, x] = mkCanvas(W, H);
      x.fillStyle = '#0c1814'; x.fillRect(0, 0, W, H);
      x.strokeStyle = '#1a3a30'; x.lineWidth = 1;
      for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 30, 0); x.lineTo(i * 30, H); x.stroke(); x.beginPath(); x.moveTo(0, i * 20); x.lineTo(W, i * 20); x.stroke(); }
      // landmasses
      x.fillStyle = '#2a6a48';
      x.beginPath(); x.ellipse(70, 70, 48, 32, -0.3, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(160, 50, 36, 22, 0.2, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.ellipse(170, 110, 40, 26, -0.1, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#3a8a60';
      x.beginPath(); x.ellipse(70, 70, 36, 22, -0.3, 0, Math.PI * 2); x.fill();
      // crashed saucer
      x.fillStyle = '#c0d0c8'; x.beginPath(); x.ellipse(92, 58, 16, 6, 0.4, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#80f0c0'; x.lineWidth = 1.4; x.stroke();
      x.fillStyle = '#40c090'; x.beginPath(); x.ellipse(92, 56, 5, 3, 0.4, 0, Math.PI * 2); x.fill();
      // virus mark
      x.strokeStyle = '#e04040'; x.lineWidth = 2;
      x.beginPath(); x.arc(168, 108, 12, 0, Math.PI * 2); x.stroke();
      for (let a = 0; a < 6; a++) {
        const ang = a * Math.PI / 3;
        x.beginPath(); x.moveTo(168 + Math.cos(ang) * 12, 108 + Math.sin(ang) * 12);
        x.lineTo(168 + Math.cos(ang) * 18, 108 + Math.sin(ang) * 18); x.stroke();
      }
      // lab icon
      x.fillStyle = '#203830'; x.fillRect(28, 112, 28, 22);
      x.strokeStyle = '#80f0c0'; x.strokeRect(28, 112, 28, 22);
      x.fillStyle = '#40e0a0'; x.fillRect(32, 116, 8, 5); x.fillRect(44, 116, 8, 5);
      // circuit traces
      x.strokeStyle = 'rgba(80,240,180,0.7)'; x.lineWidth = 1.2;
      x.beginPath(); x.moveTo(92, 58); x.lineTo(120, 80); x.lineTo(168, 108); x.stroke();
      x.beginPath(); x.moveTo(42, 123); x.lineTo(70, 90); x.lineTo(92, 58); x.stroke();
      x.fillStyle = 'rgba(200,255,230,0.8)'; x.font = '9px sans-serif';
      x.fillText('UFO', 104, 48); x.fillText('LAB', 30, 110);
      ENV.mapFull = c;
      ENV.mapPiece = [];
      const cw = W / 3, ch = H / 2;
      for (let i = 0; i < 6; i++) {
        const [pc, px] = mkCanvas(cw, ch);
        const col = i % 3, row = (i / 3) | 0;
        px.drawImage(c, col * cw, row * ch, cw, ch, 0, 0, cw, ch);
        ENV.mapPiece[i] = pc;
      }
    })();
  };
})();

(function extendHumanItems() {
  const extra = ['rustknife', 'shortbow', 'hunterbow', 'magicsword', 'staff', 'magicbow', 'cardblade', 'alienblade'];
  if (typeof HUM !== 'undefined' && Array.isArray(HUM.ITEMS)) {
    for (const id of extra) if (!HUM.ITEMS.includes(id)) HUM.ITEMS.push(id);
  }
  if (typeof HUM !== 'undefined' && HUM.T) {
    const A = HUM.T.ATK, H = HUM.T.HOLD;
    if (A && H) {
      A.rustknife = A.fist; A.magicsword = A.bat; A.cardblade = A.bat; A.alienblade = A.bat;
      A.staff = A.rifle; A.shortbow = A.rifle; A.hunterbow = A.rifle; A.magicbow = A.rifle;
      H.rustknife = H.pistol; H.magicsword = H.bat; H.cardblade = H.bat; H.alienblade = H.bat;
      H.staff = H.rifle; H.shortbow = H.rifle; H.hunterbow = H.rifle; H.magicbow = H.rifle;
    }
  }
  if (CHARS.player) { CHARS.player.items = (typeof HUM !== 'undefined' && HUM.ITEMS) || CHARS.player.items; CHARS.player.sit = true; }
  if (CHARS.military) { CHARS.military.items = ['rifle']; CHARS.military.hold = 'rifle'; }
  if (CHARS.playerF) {
    CHARS.playerF.items = (typeof HUM !== 'undefined' && HUM.ITEMS) || ['fist', 'bat'];
    CHARS.playerF.hold = 'bat'; CHARS.playerF.sit = true;
    if (!CHARS.playerF.c.style) CHARS.playerF.c.style = 'jacket';
  }
})();
