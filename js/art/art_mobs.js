'use strict';
// ===== Stage 2 characters, monsters, vehicles, UFO. Loaded after pixel/smooth so bakeChar wrap is last. =====
CHARS.playerF = { type: 'h', sex: 'f', name: ['Выжившая (игрок)', 'Survivor (player)'], c: { sex: 'f', skin: '#f0c4a0', hair: '#5a3020', hairStyle: 'long', top: '#4a5e4a', sleeve: '#4a5e4a', pants: '#3a3548', boots: '#3a2a20', pack: '#7a5a34', hat: 'none', strap: '#7a5a34', weapon: 'bat' } };
CHARS.military = { type: 'h', name: ['Военный', 'Soldier'], c: { skin: '#d4a07a', hair: '#2a2218', top: '#4a5a3a', sleeve: '#4a5a3a', pants: '#3a4a32', boots: '#2a2a20', hat: 'helmet', hatCol: '#3a4a30', vest: '#3a4a32', weapon: 'rifle' } };

Object.assign(CHARS, {
  skeleton: { type: 'm', name: ['Скелет', 'Skeleton'], top: 34, shadow: 7, m: { kind: 'skeleton', skin: '#e8e0d0', shirt: 'transparent', pants: '#d8d0c0' } },
  gargoyle: { type: 'x', name: ['Горгулья', 'Gargoyle'], top: 40, shadow: 8, box: [0, -22] },
  ghoul:    { type: 'm', name: ['Упырь', 'Ghoul'], top: 34, shadow: 7, m: { kind: 'ghoul', skin: '#8a9a6a', shirt: '#4a3a3a', pants: '#3a2a28' } },
  leshy:    { type: 'x', name: ['Леший', 'Leshy'], top: 44, shadow: 10, box: [0, -24] },
  dino:     { type: 'x', name: ['Динозавр', 'Dinosaur'], top: 42, shadow: 14, box: [0, -20] },
  robot:    { type: 'x', name: ['Робот', 'Robot'], top: 36, shadow: 8, box: [0, -20] },
  alien:    { type: 'x', name: ['Пришелец', 'Alien'], top: 36, shadow: 7, box: [0, -22] },
  alien2:   { type: 'x', name: ['Пришелец-страж', 'Alien guard'], top: 38, shadow: 8, box: [0, -22] },
  alien3:   { type: 'x', name: ['Летающий пришелец', 'Flying alien'], top: 40, shadow: 7, box: [0, -24] },
  horse:    { type: 'x', name: ['Лошадь', 'Horse'], top: 36, shadow: 14, box: [0, -18] },
  car:      { type: 'x', name: ['Машина', 'Car'], top: 28, shadow: 18, box: [0, -14] }
});

if (typeof MONSTER !== 'undefined') Object.assign(MONSTER, {
  skeleton(ctx, m, s) {
    const { p, walk, idle, att, sw } = s;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.6 : idle ? Math.sin(p) * 0.2 : 0;
    const hip = [0, -13 + bob], sh = [0, -22 + bob], head = [0, -28 + bob];
    const bone = '#e8e0d0', line = '#6a6058';
    const armA = att >= 0 ? [6 + att, -20 - (att === 2 ? 4 : 0)] : [6 + sw * 3, -16];
    const armB = [-6 - sw * 3, -16];
    tlimb(ctx, [add2(sh, [-3, 1]), armB, add2(armB, [0, 6])], [1.4, 1.2, 1], bone);
    tlimb(ctx, [add2(hip, [-2, 0]), add2(hip, [-3 - sw * 2, 6]), add2(hip, [-4 - sw * 2, 12])], [1.8, 1.4, 1.2], bone);
    tlimb(ctx, [add2(hip, [2, 0]), add2(hip, [3 + sw * 2, 6]), add2(hip, [4 + sw * 2, 12])], [1.8, 1.4, 1.2], bone);
    D.line(ctx, [hip, sh], bone, 2.2);
    for (let i = 0; i < 4; i++) D.line(ctx, [[-3.2, -15 - i * 1.8 + bob], [3.2, -15 - i * 1.8 + bob]], bone, 1.1);
    tlimb(ctx, [add2(sh, [3, 1]), armA, add2(armA, [2, 2])], [1.4, 1.2, 1], bone);
    D.ell(ctx, head[0], head[1], 4.2, 4.6, bone, line, 0.9);
    D.ell(ctx, -1.6, head[1] - 0.4, 1.1, 1.4, '#1a1210', null);
    D.ell(ctx, 1.6, head[1] - 0.4, 1.1, 1.4, '#1a1210', null);
    D.line(ctx, [[-1.6, head[1] + 2.2], [1.6, head[1] + 2.2]], line, 0.7);
  },
  ghoul(ctx, m, s) {
    const { p, walk, idle, att, sw } = s;
    const bob = walk ? -Math.abs(Math.sin(p)) * 0.8 : idle ? Math.sin(p) * 0.25 : 0;
    const skin = m.skin || '#8a9a6a', shirt = m.shirt || '#4a3a3a';
    const hip = [0, -12 + bob], sh = [1.5, -21 + bob + (att >= 0 ? -1 : 0)];
    const reach = att >= 0 ? [10, -18] : [7 + sw * 2, -14];
    tlimb(ctx, [add2(sh, [-4, 1]), [-6 - sw * 2, -14], [-7, -8]], [3, 2.4, 2], shade(skin, -0.3));
    tlimb(ctx, [add2(hip, [-2, 0]), [-4 - sw * 3, -5], [-5, 0]], [3.4, 2.6, 2.2], '#3a2a28');
    tlimb(ctx, [add2(hip, [2, 0]), [4 + sw * 3, -5], [5, 0]], [3.4, 2.6, 2.2], '#3a2a28');
    shapeP(ctx, [add2(hip, [-4, 1]), add2(hip, [4, 1]), add2(sh, [5, 1]), add2(sh, [-4, 1])], shirt, 1.2);
    tlimb(ctx, [add2(sh, [3, 1]), reach, add2(reach, [3, 1])], [2.8, 2.2, 1.8], skin);
    D.ell(ctx, 1, -28 + bob, 5.2, 5.4, skin, OUT, 0.9);
    D.ell(ctx, -0.6, -29 + bob, 1.2, 1.1, '#c03020', null);
    D.ell(ctx, 2.6, -29 + bob, 1.2, 1.1, '#c03020', null);
    D.sblob(ctx, [[-1, -25 + bob], [3, -25 + bob], [2, -23 + bob], [0, -23 + bob]], '#4a2020', null);
  }
});

function mobXDraw(ctx, key, anim, f, dir) {
  const p = f * TAU, walk = anim === 'walk', att = anim === 'attack', swoop = anim === 'swoop';
  const bob = walk ? Math.abs(Math.sin(p)) * -1.2 : Math.sin(p) * 0.3;
  ctx.save();
  if (key === 'gargoyle' || key === 'alien3') {
    const flap = Math.sin(p * (walk || swoop ? 2 : 1)) * (swoop ? 10 : 7);
    const y = -8 + bob - (swoop ? 6 : 4);
    // wings
    const wingCol = key === 'alien3' ? '#80c070' : '#5a4a58';
    D.blob(ctx, [[-4, y - 8], [-16, y - 8 - flap], [-18, y + 2], [-6, y]], wingCol, OUT, 0.9);
    D.blob(ctx, [[4, y - 8], [16, y - 8 - flap], [18, y + 2], [6, y]], wingCol, OUT, 0.9);
    if (key === 'gargoyle') {
      D.blob(ctx, [[-5, y + 6], [0, y + 14], [5, y + 6], [3, y - 4], [-3, y - 4]], '#6a5a62', OUT, 1);
      D.ell(ctx, 0, y - 8, 4.4, 4.2, '#7a6a70', OUT, 0.8);
      D.ell(ctx, -1.4, y - 8.5, 0.9, 1, '#e8c040', null);
      D.ell(ctx, 1.4, y - 8.5, 0.9, 1, '#e8c040', null);
      D.line(ctx, [[-2, y - 12], [-3.5, y - 16]], '#4a3a40', 1.2);
      D.line(ctx, [[2, y - 12], [3.5, y - 16]], '#4a3a40', 1.2);
    } else {
      D.blob(ctx, [[-4, y + 4], [0, y + 10], [4, y + 4], [3, y - 6], [-3, y - 6]], '#9ad070', OUT, 1);
      D.ell(ctx, 0, y - 10, 5, 5.4, '#b8e080', OUT, 0.8);
      D.ell(ctx, -1.6, y - 10, 1.4, 1.8, '#1a2010', null);
      D.ell(ctx, 1.6, y - 10, 1.4, 1.8, '#1a2010', null);
    }
  } else if (key === 'leshy') {
    const sway = walk ? Math.sin(p) * 2 : Math.sin(p * 0.5) * 0.8;
    ctx.translate(sway * 0.3, bob);
    D.line(ctx, [[-3, 0], [-4, -18]], '#5a3a18', 3.2);
    D.line(ctx, [[3, 0], [4, -18]], '#5a3a18', 3.2);
    D.blob(ctx, [[-7, -16], [7, -16], [6, -28], [0, -32], [-6, -28]], '#2f4a22', OUT, 1);
    // crown of leaves / antler-branches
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
    const skin = key === 'alien2' ? '#5a8a50' : '#70c060';
    const headY = -26 + bob;
    tlimb(ctx, [[-3, -14], [-7, -8], [-6, 0]], [2, 1.6, 1.4], shade(skin, -0.2));
    tlimb(ctx, [[3, -14], [7, -8], [6, 0]], [2, 1.6, 1.4], shade(skin, -0.2));
    D.blob(ctx, [[-5, -8], [5, -8], [4, -18], [-4, -18]], skin, OUT, 1);
    D.ell(ctx, 0, headY, 7, 7.4, skin, OUT, 0.9);
    D.ell(ctx, -2.4, headY - 0.6, 2.2, 2.8, '#1a2018', null);
    D.ell(ctx, 2.4, headY - 0.6, 2.2, 2.8, '#1a2018', null);
    D.ell(ctx, -2.6, headY - 1.2, 0.7, 0.7, '#e8ffe0', null);
    if (key === 'alien2') D.rr(ctx, -4, -16, 8, 3, 0.5, '#c8e060', OUT, 0.6);
    tlimb(ctx, [[4, -16], [att ? 10 : 8, att ? -22 : -14], [att ? 12 : 9, att ? -18 : -10]], [1.8, 1.4, 1.2], skin);
  } else if (key === 'horse') {
    const sw = walk ? Math.sin(p) : 0, col = '#8a5a30', dark = '#5a3a1c';
    // 3/4 body
    D.ell(ctx, -2, -10, 13, 7, col, OUT, 1.1);
    D.ell(ctx, -2, -8, 10, 4.5, '#c4a070', null);
    // neck + head
    D.blob(ctx, [[8, -12], [12, -20], [16, -18], [15, -12], [10, -10]], col, OUT, 0.9);
    D.ell(ctx, 15, -19, 3.6, 3.2, col, OUT, 0.8);
    D.ell(ctx, 16.6, -19.2, 0.7, 0.7, '#1a1210', null);
    D.line(ctx, [[14, -22], [13.2, -25]], dark, 1.4);
    D.line(ctx, [[16, -22], [16.6, -25]], dark, 1.4);
    D.blob(ctx, [[10, -18], [8, -24], [11, -20]], '#3a2410', null); // mane
    D.blob(ctx, [[-14, -10], [-20, -16], [-16, -6]], dark, OUT, 0.7); // tail
    // legs
    D.line(ctx, [[-8, -4], [-9 - sw * 2.5, 0]], dark, 2.2);
    D.line(ctx, [[-2, -4], [-1 + sw * 2.5, 0]], dark, 2.2);
    D.line(ctx, [[4, -4], [3 - sw * 2.5, 0]], dark, 2.2);
    D.line(ctx, [[8, -4], [9 + sw * 2.5, 0]], dark, 2.2);
    D.ell(ctx, -9 - sw * 2.5, 0, 1.6, 0.7, '#2a1a10', null);
    D.ell(ctx, 9 + sw * 2.5, 0, 1.6, 0.7, '#2a1a10', null);
    // saddle
    D.blob(ctx, [[-4, -14], [4, -14], [5, -10], [-5, -10]], '#6a2a18', OUT, 0.7);
  } else if (key === 'car') {
    D.ell(ctx, -10, -2, 3.2, 3.2, '#1a1a1a', OUT, 0.7);
    D.ell(ctx, 10, -2, 3.2, 3.2, '#1a1a1a', OUT, 0.7);
    D.rr(ctx, -16, -14, 32, 12, 2, '#3a5a8a', OUT, 1);
    D.rr(ctx, -8, -22, 16, 10, 2, '#2a3a52', OUT, 0.8);
    D.rr(ctx, -7, -20, 6, 6, 0.6, '#8ab0c8', null);
    D.rr(ctx, 1, -20, 6, 6, 0.6, '#8ab0c8', null);
    D.rr(ctx, 13, -12, 3, 2, 0.4, '#e8d060', null);
    D.rr(ctx, -16, -12, 2, 2, 0.4, '#c04030', null);
  }
  ctx.restore();
}

function bakeMobX(key) {
  const def = CHARS[key], dirs = ['down', 'up', 'side'], anims = { idle: 4, walk: 6, attack: 4 };
  if (key === 'horse') anims.sit = 4;
  if (key === 'gargoyle' || key === 'alien3') anims.swoop = 4;
  SPR[key] = {};
  const W = 72, H = 72, ax = 36, ay = 56;
  for (const dir of dirs) {
    SPR[key][dir] = {};
    for (const [anim, n] of Object.entries(anims)) {
      const frames = [];
      for (let i = 0; i < n; i++) {
        const [c, x] = mkCanvas(W, H);
        x.translate(ax, ay);
        if (dir === 'up') { /* back: slight shrink cue */ }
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
  const [c, x] = mkCanvas(96, 56);
  x.translate(48, 36);
  D.ell(x, 0, 8, 28, 8, 'rgba(80,200,160,0.35)', null);
  D.ell(x, 0, 4, 30, 8, '#5a6a70', OUT, 1.1);
  D.ell(x, 0, 0, 16, 10, '#8a9aa0', OUT, 0.9);
  D.ell(x, 0, -4, 8, 6, '#b8e0c8', OUT, 0.7);
  for (const dx of [-18, -6, 6, 18]) D.ell(x, dx, 6, 2.2, 1.6, '#80e0a0', null);
  return { c, w: 96, h: 56, ax: 48, ay: 40 };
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
  };
})();

(function extendHumanItems() {
  const extra = ['rustknife', 'shortbow', 'hunterbow', 'magicsword', 'staff', 'magicbow', 'cardblade'];
  if (typeof HUM !== 'undefined' && Array.isArray(HUM.ITEMS)) {
    for (const id of extra) if (!HUM.ITEMS.includes(id)) HUM.ITEMS.push(id);
  }
  if (typeof HUM !== 'undefined' && HUM.T) {
    const A = HUM.T.ATK, H = HUM.T.HOLD;
    if (A && H) {
      A.rustknife = A.fist; A.magicsword = A.bat; A.cardblade = A.bat;
      A.staff = A.rifle; A.shortbow = A.rifle; A.hunterbow = A.rifle; A.magicbow = A.rifle;
      H.rustknife = H.pistol; H.magicsword = H.bat; H.cardblade = H.bat;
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
