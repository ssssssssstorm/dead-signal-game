'use strict';
// ===== Stage 3d: alien map pieces, portal, laboratory, hive overlord =====
const MAP_N = 6;
const MAP_DROP = 0.3;

function mapCount() {
  const m = G.maps;
  if (!m) return 0;
  if (Array.isArray(m)) return m.filter(Boolean).length;
  let k = 0; for (let i = 0; i < MAP_N; i++) if (m[i]) k++;
  return k;
}
function normalizeMaps() {
  const m = G.maps;
  if (!m) { G.maps = {}; return; }
  if (Array.isArray(m)) {
    const o = {};
    m.forEach((v, i) => { if (v) o[i] = 1; });
    G.maps = o;
  }
}

function grantMapPiece() {
  if (G.alienStory && G.alienStory.done) return false;
  normalizeMaps();
  if (mapCount() >= MAP_N) return false;
  let id = 0; while (G.maps[id]) id++;
  G.maps[id] = 1;
  const have = mapCount();
  if (UI && UI.toast) UI.toast(T('mapGot') + ' ' + have + '/' + MAP_N, 'gold');
  ev && ev('quest');
  if (UI && UI.refresh) UI.refresh();
  if (have >= MAP_N) openAlienPortal();
  if (typeof saveSoon === 'function') saveSoon();
  return true;
}

alienDrop = function (e) {
  if (!e || !e.def || !e.def.alien) return;
  if (e.def.boss || e.key === 'alienBoss') return;
  if (G.alienStory && (G.alienStory.done || mapCount() >= MAP_N)) return;
  if (Math.random() < MAP_DROP) grantMapPiece();
};

function walkableNear(x, y) {
  const ok = (nx, ny) => {
    if (typeof boxFree === 'function' && !boxFree(nx, ny)) return false;
    if (typeof isSwamp === 'function' && isSwamp(nx, ny)) return false;
    if (typeof worldWater === 'function' && worldWater(nx, ny)) return false;
    return true;
  };
  if (ok(x + 36, y)) return { x: Math.round(x + 36), y: Math.round(y) };
  for (const d of [36, 52, 72, 96, 128]) {
    for (let a = 0; a < 14; a++) {
      const nx = x + Math.cos(a / 14 * TAU) * d, ny = y + Math.sin(a / 14 * TAU) * d;
      if (ok(nx, ny)) return { x: Math.round(nx), y: Math.round(ny) };
    }
  }
  return { x: Math.round(x + 40), y: Math.round(y) };
}

function injectPortal(pos, chunk) {
  if (!pos || (G.alienStory && G.alienStory.done)) return;
  const c = chunk || (typeof ensureChunk === 'function' ? ensureChunk(Math.floor(pos.x / CS), Math.floor(pos.y / CS)) : (typeof chunkAt === 'function' ? chunkAt(pos.x, pos.y) : null));
  if (!c || !c.inter) return;
  if (c.inter.some(i => i.k === 'portal' && i.id === 'alien_portal')) return;
  if (ENV.labPortal) c.objs.push({ k: 'prop', spr: ENV.labPortal, x: pos.x, y: pos.y, shadow: 16, portal: 1 });
  c.inter.push({ k: 'portal', id: 'alien_portal', x: pos.x, y: pos.y, lab: 'portalIn' });
  c.lights = c.lights || [];
  c.lights.push({ x: pos.x, y: pos.y - 16, rad: 80, col: [80, 230, 180], k: 0.7 });
  if (typeof clearGround === 'function') clearGround(pos.x, pos.y, 36, 36, c);
}

function openAlienPortal() {
  if (G.alienStory && G.alienStory.done) return;
  if (G.alienStory && G.alienStory.portal) {
    if (G.scene === WORLD) injectPortal(G.alienStory.portal);
    return;
  }
  const p = G.player || (WG && WG.spawn && { x: WG.spawn[0], y: WG.spawn[1] });
  if (!p) return;
  const pos = walkableNear(p.x, p.y);
  G.alienStory = Object.assign({}, G.alienStory || {}, { portal: pos });
  if (G.scene === WORLD) injectPortal(pos);
  if (UI && UI.toast) UI.toast(T('portalOpen'), 'gold');
  ev && ev('quest');
  if (typeof saveSoon === 'function') saveSoon();
}

function paintLab(W, H) {
  const K = 1.5, pair = mkCanvas(W * K, H * K), g = pair[0], ctx = pair[1];
  ctx.scale(K, K);
  ctx.fillStyle = '#1c262c'; ctx.fillRect(0, 0, W, H);
  const tile = 28;
  for (let y = 0; y < H; y += tile) for (let x = 0; x < W; x += tile) {
    const odd = (((x / tile) | 0) + ((y / tile) | 0)) & 1;
    ctx.fillStyle = odd ? '#2a3840' : '#34444c';
    ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    ctx.fillStyle = '#5a6e78';
    for (const [dx, dy] of [[3, 3], [tile - 6, 3], [3, tile - 6], [tile - 6, tile - 6]]) {
      ctx.fillRect(x + dx, y + dy, 2, 2);
    }
  }
  // glowing floor cables
  ctx.lineCap = 'round';
  const cables = [
    [40, 80, 120, 160, 200, 200, 340, 200],
    [W - 40, 80, W - 120, 160, W - 200, 200, 340, 200],
    [40, 360, 160, 300, 260, 280, 340, 240],
    [W - 40, 360, W - 160, 300, W - 260, 280, 340, 240],
    [W / 2, H - 30, W / 2, 240],
    [80, 40, 80, 180], [W - 80, 40, W - 80, 180]
  ];
  ctx.strokeStyle = 'rgba(40,180,140,0.55)'; ctx.lineWidth = 4;
  for (const c of cables) {
    ctx.beginPath(); ctx.moveTo(c[0], c[1]);
    for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i], c[i + 1]);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(140,255,210,0.7)'; ctx.lineWidth = 1.4;
  for (const c of cables) {
    ctx.beginPath(); ctx.moveTo(c[0], c[1]);
    for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i], c[i + 1]);
    ctx.stroke();
  }
  // arena plate under the boss
  ctx.beginPath();
  ctx.ellipse(W / 2, 130, 110, 64, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(30,80,70,0.45)'; ctx.fill();
  ctx.strokeStyle = 'rgba(80,240,190,0.7)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, 130, 78, 44, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(180,255,220,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
  // wall strips
  ctx.strokeStyle = 'rgba(80,230,180,0.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(18, 36); ctx.lineTo(W - 18, 36); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, H - 22); ctx.lineTo(W - 18, H - 22); ctx.stroke();
  ctx.fillStyle = '#152026'; ctx.fillRect(0, 0, W, 30);
  ctx.fillStyle = 'rgba(70,230,180,0.28)'; ctx.fillRect(0, 26, W, 5);
  return g;
}

function buildAlienLab(state) {
  const W = 680, H = 500;
  const S = mkScene('lab', 'alien_lab', W, H);
  const T = 14, DG = 26, BW = 30;
  scSolidRect(S, 0, 0, W, BW);
  scSolidRect(S, 0, 0, T, H);
  scSolidRect(S, W - T, 0, T, H);
  scSolidRect(S, 0, H - T, W / 2 - DG, T);
  scSolidRect(S, W / 2 + DG, H - T, W / 2 - DG, T);
  S.exit = { x: W / 2, y: H - 24 };
  S.amb = () => [0.28, 0.40, 0.42]; S.dark = 1;
  S.inter.push({ k: 'exit', x: W / 2, y: H - 14, lab: 'exit' });
  S.ground = paintLab(W, H);
  if (!SMOOTH && typeof pixelGround === 'function') S.ground = pixelGround(S.ground, W, H);
  const put = (spr, x, y, o) => { if (!spr) return null; return scProp(S, spr, x, y, Object.assign({ rect: [-((spr.w || 16) * 0.35), -8, (spr.w || 16) * 0.7, 12] }, o || {})); };
  if (ENV.labConsole) {
    put(ENV.labConsole, 90, BW + 22);
    put(ENV.labConsole, 200, BW + 22);
    put(ENV.labConsole, 480, BW + 22);
    put(ENV.labConsole, 590, BW + 22);
    put(ENV.labConsole, 120, 250);
    put(ENV.labConsole, W - 120, 250);
    put(ENV.labConsole, 240, 360);
    put(ENV.labConsole, W - 240, 360);
    put(ENV.labConsole, W / 2, 360);
  }
  if (ENV.labScreen) {
    put(ENV.labScreen, 145, BW + 28);
    put(ENV.labScreen, 535, BW + 28);
    put(ENV.labScreen, 70, 340);
    put(ENV.labScreen, W - 70, 340);
  }
  if (ENV.labTank) {
    put(ENV.labTank, 90, 180, { rect: [-12, -20, 24, 24] });
    put(ENV.labTank, W - 90, 180, { rect: [-12, -20, 24, 24] });
    put(ENV.labTank, 90, 400, { rect: [-12, -20, 24, 24] });
    put(ENV.labTank, W - 90, 400, { rect: [-12, -20, 24, 24] });
  }
  if (ENV.labTube) {
    put(ENV.labTube, 48, 200, { rect: [-8, -16, 16, 20] });
    put(ENV.labTube, 48, 300, { rect: [-8, -16, 16, 20] });
    put(ENV.labTube, W - 48, 200, { rect: [-8, -16, 16, 20] });
    put(ENV.labTube, W - 48, 300, { rect: [-8, -16, 16, 20] });
    put(ENV.labTube, 200, 150, { rect: [-8, -16, 16, 20] });
    put(ENV.labTube, W - 200, 150, { rect: [-8, -16, 16, 20] });
  }
  if (ENV.labPillar) {
    put(ENV.labPillar, 260, 200, { rect: [-6, -8, 12, 12] });
    put(ENV.labPillar, W - 260, 200, { rect: [-6, -8, 12, 12] });
    put(ENV.labPillar, 260, 300, { rect: [-6, -8, 12, 12] });
    put(ENV.labPillar, W - 260, 300, { rect: [-6, -8, 12, 12] });
  }
  const Lcol = [90, 240, 190];
  for (const [lx, ly, rad, k] of [
    [48, 180, 90, 0.85], [W - 48, 180, 90, 0.85],
    [W / 2, 90, 140, 0.8], [W / 2, 240, 120, 0.7],
    [150, 320, 90, 0.7], [W - 150, 320, 90, 0.7],
    [W / 2, 380, 100, 0.65], [90, 180, 80, 0.7], [W - 90, 180, 80, 0.7]
  ]) S.lights.push({ x: lx, y: ly, rad, col: Lcol, k });
  const bx = W - 90, by = H / 2 + 30;
  if (ENV.labBtn) put(ENV.labBtn, bx, by, { rect: [-10, -8, 20, 12] });
  S.inter.push({ k: 'labbtn', x: bx, y: by + 6, lab: 'labBtn' });
  S.spawns.push({ key: 'alienBoss', x: W / 2, y: 120, kind: 'enemy', wander: 28, id: 'lab_boss' });
  S.spawns.push({ key: 'alien', x: 200, y: 230, kind: 'enemy', wander: 40, id: 'lab_a1' });
  S.spawns.push({ key: 'alien2', x: 480, y: 230, kind: 'enemy', wander: 40, id: 'lab_a2' });
  S.spawns.push({ key: 'alien3', x: 340, y: 280, kind: 'enemy', wander: 50, id: 'lab_a3' });
  S._labState = state || null;
  return S;
}

function spawnReturnPortal(S) {
  if (!S) return;
  const x = S.exit.x, y = S.exit.y - 36;
  if (S.inter.some(i => i.k === 'portalOut')) return;
  if (ENV.labPortal) scProp(S, ENV.labPortal, x, y, { shadow: 16, portal: 1 });
  S.inter.push({ k: 'portalOut', x, y: y + 6, lab: 'portalOut' });
  S.lights.push({ x, y: y - 12, rad: 80, col: [230, 80, 70], k: 0.7 });
}

function applyLabState(st) {
  if (!st) return;
  if (st.ents) for (const d of st.ents) {
    const e = G.ents.find(x => x.id === d.id) || G.ents.find(x => x.key === d.key && x.kind === 'enemy' && !x._labApplied);
    if (!e) continue;
    e._labApplied = 1;
    e.x = d.x; e.y = d.y; e.hx = d.x; e.hy = d.y;
    e.hp = d.hp;
    e.phase = d.phase;
    if (d.dead) { e.dead = true; e.hp = 0; e.alpha = 0; }
  }
  if (st.portalOut) {
    G.alienStory = Object.assign({}, G.alienStory || {}, { portalOut: 1 });
    spawnReturnPortal(G.scene);
  }
}

function enterAlienLab() {
  if (G.alienStory && G.alienStory.done) return;
  const ret = { x: G.player.x, y: G.player.y };
  G.alienStory = Object.assign({}, G.alienStory || {}, { entered: 1, returnPos: ret });
  const S = buildAlienLab(G.alienStory.labState);
  enterScene(S, ret);
  G.player.x = S.exit.x;
  G.player.y = S.exit.y - 20;
  G.camSnap = 1;
  if (S._labState) applyLabState(S._labState);
  ev && ev('quest');
  if (typeof saveSoon === 'function') saveSoon();
}

function labDest() {
  const story = G.alienStory || {};
  const ret = story.returnPos || G.worldPos;
  const home = (WG && WG.spawn) ? { x: WG.spawn[0], y: WG.spawn[1] } : null;
  const unsafe = (p) => {
    if (!p) return true;
    if (typeof isSwamp === 'function' && isSwamp(p.x, p.y)) return true;
    if (typeof worldWater === 'function' && worldWater(p.x, p.y)) return true;
    return false;
  };
  return unsafe(ret) && home ? home : (ret || home);
}

function leaveAlienLab() {
  const story = G.alienStory || {};
  const dest = labDest();
  if (story.bossDead) {
    G.maps = {};
    G.alienStory = { done: 1, endingShown: 1, bossDead: 1 };
  }
  if (dest) G.worldPos = dest;
  exitScene();
  if (dest && G.player) { G.player.x = dest.x; G.player.y = dest.y; G.camSnap = 1; }
  if (typeof saveNow === 'function') saveNow();
  else if (typeof saveSoon === 'function') saveSoon();
}

function pressLabButton() {
  const story = G.alienStory || {};
  if (!story.bossDead) {
    ev && ev('deny');
    if (UI && UI.toast) UI.toast(T('labBtnLock'), '');
    return;
  }
  if (story.portalOut) {
    leaveAlienLab();
    return;
  }
  G.alienStory = Object.assign({}, story, { portalOut: 1 });
  spawnReturnPortal(G.scene);
  if (UI && UI.toast) UI.toast(T('labBtnOk'), 'gold');
  ev && ev('quest');
  if (typeof saveSoon === 'function') saveSoon();
}

function onAlienBossDead(e) {
  G.alienStory = Object.assign({}, G.alienStory || {}, { bossDead: 1 });
  if (!G.alienStory.lootGiven) {
    G.alienStory.lootGiven = 1;
    if (typeof invAdd === 'function') {
      const ok = invAdd('alienblade', 1);
      if (!ok && typeof dropItem === 'function' && G.player) dropItem('alienblade', 1, e.x, e.y);
    }
    if (UI && UI.toast) UI.toast(T('alienLoot') + ': ' + (typeof NM === 'function' && ITEMS.alienblade ? NM(ITEMS.alienblade) : 'alienblade'), 'gold');
  }
  if (!G.alienStory.endingShown) {
    G.alienStory.endingShown = 1;
    if (UI && UI.dialog) {
      const go = (typeof T === 'function' && T('close')) || 'OK';
      setTimeout0(0.4, () => UI.dialog(T('alienEndT'), T('alienEnd'), [{ t: go, f: () => {} }], 'alienBoss'));
    }
  }
  if (typeof saveSoon === 'function') saveSoon();
}

function tickAlienBoss(e) {
  if (!e || e.key !== 'alienBoss' || e.dead) return;
  const r = e.hp / Math.max(1, e.maxHp);
  const ph = r <= 0.33 ? 3 : r <= 0.66 ? 2 : 1;
  if (e.phase === ph) return;
  e.phase = ph;
  const base = ENEMY.alienBoss || e.def;
  if (ph === 2) {
    e.def = Object.assign({}, base, { ranged: 1, range: 140, cd: 0.9, dmg: (base.dmg || 22) + 4, sp: 36 });
    if (UI && UI.toast) UI.toast(T('alienPhase2'), 'red');
  } else if (ph === 3) {
    e.def = Object.assign({}, base, { ranged: 1, range: 170, cd: 0.65, dmg: (base.dmg || 22) + 8, sp: 50, charge: 1 });
    if (UI && UI.toast) UI.toast(T('alienPhase3'), 'red');
  }
}

(function wrapHurt() {
  if (typeof hurtEnemy !== 'function') return;
  const _h = hurtEnemy;
  hurtEnemy = function (e, dmg, src) {
    const was = e && !e.dead;
    const r = _h(e, dmg, src);
    if (e && e.key === 'alienBoss') {
      tickAlienBoss(e);
      if (was && e.dead) onAlienBossDead(e);
    }
    return r;
  };
})();

(function wrapPlace() {
  if (typeof placeStage2 !== 'function') return;
  const _p = placeStage2;
  placeStage2 = function (c) {
    _p(c);
    const pos = G.alienStory && G.alienStory.portal;
    if (pos && !G.alienStory.done && typeof inChunk === 'function' && inChunk(c, pos.x, pos.y)) injectPortal(pos, c);
  };
})();

function applyTestzoneMaps() {
  if (typeof TESTZONE === 'undefined' || !TESTZONE) return;
  if (G.alienStory && G.alienStory.done) return;
  const m = /[?&]maps=(\d+)/.exec(location.search);
  if (!m) return;
  const n = Math.max(0, Math.min(MAP_N, +m[1]));
  G.maps = {};
  for (let i = 0; i < n; i++) G.maps[i] = 1;
  if (n >= MAP_N && !(G.alienStory && G.alienStory.done)) openAlienPortal();
}

(function wrapBoot() {
  if (typeof bootStage2 !== 'function') return;
  const _b = bootStage2;
  bootStage2 = function () {
    _b();
    if (typeof ensureMapUI === 'function') ensureMapUI();
    applyTestzoneMaps();
  };
})();

(function wrapSave() {
  if (typeof snapshot !== 'function' || typeof applySave !== 'function') return;
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () {
    const s = _snap();
    s.maps = G.maps || {};
    s.alienStory = G.alienStory || {};
    if (G.scene && G.scene.kind === 'lab') {
      s.inLab = 1;
      s.labPos = [Math.round(G.player.x), Math.round(G.player.y)];
      s.labState = {
        portalOut: !!(G.alienStory && G.alienStory.portalOut),
        endingShown: !!(G.alienStory && G.alienStory.endingShown),
        bossDead: !!(G.alienStory && G.alienStory.bossDead),
        ents: (G.ents || []).filter(e => e.kind === 'enemy').map(e => ({
          id: e.id, key: e.key, x: Math.round(e.x), y: Math.round(e.y),
          hp: e.hp, dead: !!e.dead, phase: e.phase || 1
        }))
      };
    }
    return s;
  };
  applySave = function (s) {
    if (!s) return;
    G.maps = s.maps || {};
    G.alienStory = s.alienStory || {};
    normalizeMaps();
    _apply(s);
    G.maps = s.maps || G.maps || {};
    G.alienStory = s.alienStory || G.alienStory || {};
    normalizeMaps();
    if (s.inLab && G.alienStory && !G.alienStory.done) {
      const S = buildAlienLab(s.labState);
      enterScene(S, (G.alienStory && G.alienStory.returnPos) || G.worldPos);
      if (s.labPos) { G.player.x = s.labPos[0]; G.player.y = s.labPos[1]; }
      G.camSnap = 1;
      applyLabState(s.labState);
    }
    if (typeof TESTZONE !== 'undefined' && TESTZONE) applyTestzoneMaps();
  };
  newGame = function (seed) {
    G.maps = {}; G.alienStory = {};
    _new(seed);
  };
})();

(function wrapRevive() {
  const moveOut = () => {
    if (G.scene && G.scene.kind === 'lab' && G.scene.exit && G.player) {
      G.player.x = G.scene.exit.x;
      G.player.y = G.scene.exit.y - 20;
      G.camSnap = 1;
      G.invuln = Math.max(G.invuln || 0, 3);
    }
  };
  if (typeof applyRevive === 'function') {
    const _a = applyRevive;
    applyRevive = function () {
      const ok = _a();
      if (ok) moveOut();
      return ok;
    };
  } else if (typeof reviveWithAd === 'function') {
    const _r = reviveWithAd;
    reviveWithAd = async function () {
      const ok = await _r();
      if (ok) moveOut();
      return ok;
    };
  }
})();

(function wrapStory() {
  if (typeof storyLi === 'function') {
    const _l = storyLi;
    storyLi = function () {
      let s = _l();
      if (G.alienStory && G.alienStory.done) s += '<li class="story"><span class="cb">✔</span><span>' + T('mapDone') + '</span></li>';
      else s += '<li class="story"><span class="cb">⟡</span><span>' + T('mapGoal') + '</span><span class="pr">' + mapCount() + '/' + MAP_N + '</span></li>';
      return s;
    };
  }
  if (typeof storyCard === 'function') {
    const _c = storyCard;
    storyCard = function () {
      let s = _c();
      const done = G.alienStory && G.alienStory.done;
      const n = mapCount();
      s += '<div class="q story"><div class="qi">⟡</div><div class="qt"><b>' + T(done ? 'mapDone' : 'mapGoal') + (done ? ' ✔' : '') + '</b><small>' + (done ? '' : (n + '/' + MAP_N)) + '</small></div></div>';
      return s;
    };
  }
})();

function ensureMapUI() {
  if (!UI || !UI.root) return;
  if (UI.$ && UI.$('#m-maps')) return;
  const d = document.createElement('div');
  d.className = 'modal'; d.id = 'm-maps';
  d.innerHTML = '<div class="panel" id="mappieces"><div class="ph"><span data-t="mapCol">' + (typeof T === 'function' ? T('mapCol') : '') + '</span><span class="x" data-close>' + (SVG && SVG.close || '×') + '</span></div><div class="pbody"></div></div>';
  UI.root.appendChild(d);
  const x = d.querySelector('[data-close]');
  if (x) x.onclick = () => { ev && ev('click'); UI.closePanel(); };
  d.addEventListener('pointerdown', (e) => { if (e.target === d) UI.closePanel(); });
}

(function wrapInv() {
  if (!UI || !UI.renderInv) return;
  const _inv = UI.renderInv.bind(UI);
  UI.renderInv = function () {
    _inv();
    ensureMapUI();
    const b = UI.$ && UI.$('#inv .pbody'); if (!b) return;
    const row = b.querySelector('.colbtns');
    if (row && !row.querySelector('[data-col="maps"]')) {
      const btn = document.createElement('button');
      btn.className = 'btn sm';
      btn.dataset.col = 'maps';
      btn.textContent = T('mapCol') + ' ' + mapCount() + '/' + MAP_N;
      btn.onclick = () => { ev && ev('click'); ensureMapUI(); UI.toggle('maps'); };
      row.appendChild(btn);
    }
  };
  const _panel = UI.renderPanel.bind(UI);
  UI.renderPanel = function (n) {
    if (n === 'maps') return UI.renderMaps();
    return _panel(n);
  };
  UI.renderMaps = function () {
    if (typeof ensureStage2UI === 'function') ensureStage2UI();
    ensureMapUI();
    const host = UI.$ && UI.$('#m-maps');
    const b = host && host.querySelector('.pbody'); if (!b) return;
    const n = mapCount();
    const done = n >= MAP_N;
    let html = '<div class="colsum">' + n + '/' + MAP_N + '</div><div class="mapboard' + (done ? ' done' : '') + '">';
    for (let i = 0; i < MAP_N; i++) {
      const have = !!(G.maps && G.maps[i]);
      const src = (typeof ENV !== 'undefined' && ENV.mapPiece && ENV.mapPiece[i]) ? ENV.mapPiece[i].toDataURL() : '';
      html += '<div class="mapcell' + (have ? ' have' : '') + '">';
      if (have && src) html += '<img alt="' + (i + 1) + '" src="' + src + '">';
      else html += '<div class="mapempty">' + (i + 1) + '</div>';
      html += '</div>';
    }
    html += '</div>';
    if (G.alienStory && G.alienStory.done) html += '<p>' + T('mapDone') + '</p>';
    b.innerHTML = html;
  };
})();

(function wrapBestiary() {
  if (!UI || !UI.renderBestiary) return;
  const _b = UI.renderBestiary.bind(UI);
  UI.renderBestiary = function () {
    _b();
  };
  // stage2 already patches groups internally; add boss via CHARS which bestiary may already iterate
})();

(function wrapFrame() {
  if (!UI || !UI.frame) return;
  const _f = UI.frame.bind(UI);
  UI.frame = function () {
    _f();
    let bar = document.getElementById('alien-bossbar');
    const inLab = G.scene && G.scene.kind === 'lab';
    const boss = inLab && (G.ents || []).find(e => e.key === 'alienBoss' && !e.dead);
    if (!bar && UI.root) {
      bar = document.createElement('div');
      bar.id = 'alien-bossbar';
      bar.style.cssText = 'position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:40;min-width:220px;max-width:70vw;pointer-events:none;display:none;font:12px sans-serif;color:#f2e6cf;text-align:center;text-shadow:0 1px 2px #000';
      bar.innerHTML = '<div id="abb-n"></div><div style="height:8px;background:#1a1010;border:1px solid #c4a06a;border-radius:4px;overflow:hidden"><i id="abb-f" style="display:block;height:100%;background:#e04030;width:100%"></i></div>';
      document.body.appendChild(bar);
    }
    if (!bar) return;
    if (boss) {
      bar.style.display = 'block';
      const n = bar.querySelector('#abb-n'); if (n) n.textContent = T('alienBoss') + (boss.phase ? ('  ·  ' + boss.phase + '/3') : '');
      const f = bar.querySelector('#abb-f'); if (f) f.style.width = Math.max(0, Math.min(100, 100 * boss.hp / boss.maxHp)) + '%';
    } else bar.style.display = 'none';
  };
})();


(function wrapLabEnter() {
  if (typeof enterScene !== 'function') return;
  const _e = enterScene;
  enterScene = function (S, door) {
    _e(S, door);
    if (S && S.kind === 'lab') {
      const rides = (G.ents || []).filter(e => e.kind === 'ride');
      if (rides.length) {
        G.ents = G.ents.filter(e => e.kind !== 'ride');
        G.worldEnts = G.worldEnts || [];
        for (const r of rides) if (!G.worldEnts.includes(r)) G.worldEnts.push(r);
      }
    }
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MAP_N, mapCount, grantMapPiece, buildAlienLab, openAlienPortal, applyTestzoneMaps };
}
