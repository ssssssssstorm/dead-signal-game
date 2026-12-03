'use strict';
// ===== v1.18.6: client fixes =====
// 1. villagers and farm animals run AWAY from a threat (not towards the player)
// 2. enemies notice and attack a player in a car / on a horse (short-reach monsters can actually reach the vehicle)
// 3. "Exit car / Dismount / Get in car / Mount" hints fade after ~2 s
// 4. cars and horses can drive over bridges and wade the shore / shallows (deep water stays off-limits)
// 5. a map piece comes only from an alien killed by the player (or the dog next to the player), as a drop to pick up
// 6. completed side quests leave the journal after a short delay
// 7. the horse has a hunger bar; empty -> it barely moves until it gets hay
// 8. coins drop only from bandits and the military
(function () {
  // ------------------------------------------------------------------ 1. flee away from the threat
  const _ua = updateAlly;
  updateAlly = function (e, dt, p) {
    if (e.stance === 'flee' && !e.down && !e.dead && e._tgt && !e._tgt.dead) {
      const t = e._tgt; let dx = e.x - t.x, dy = e.y - t.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      let ax = e.x + dx * 220, ay = e.y + dy * 220;
      if (e.hx != null) { const hd = Math.hypot(e.x - e.hx, e.y - e.hy); if (hd > 380) { const k = Math.min(0.7, (hd - 380) / 300); ax = ax * (1 - k) + e.hx * k; ay = ay * (1 - k) + e.hy * k; } }
      return _ua(e, dt, { x: ax, y: ay, kind: 'player' });
    }
    return _ua(e, dt, p);
  };

  // ------------------------------------------------------------------ 2. enemies vs. a mounted player
  const _ph = pickHostile;
  pickHostile = function (e, sense) {
    if (G.mount && !G.dead && G.invuln <= 0 && G.player && !e.wave) {
      const d = Math.hypot(G.player.x - e.x, G.player.y - e.y);
      if (d < sense * 1.3 + 24 || e.aggroed) return G.player;
    }
    return _ph(e, sense);
  };
  const _ue = updateEnemy;
  updateEnemy = function (e, dt, def, p) {
    const d0 = e.def;
    if (G.mount && d0 && !d0.ranged && !d0.boss) { const b = G.mount.ride === 'car' ? 22 : 8; d0.range += b; try { return _ue.call(this, e, dt, def, p); } finally { d0.range -= b; } }
    return _ue.call(this, e, dt, def, p);
  };

  // ------------------------------------------------------------------ 3. ride hints fade
  const RIDE_LAB = { exitCar: 1, dismountHorse: 1, enterCar: 1, mountHorse: 1 };
  let hk = null, h0 = 0, hl = -9;
  const _dp = drawPrompt;
  drawPrompt = function (ctx, x, y, label, name) {
    const it = G.prompt;
    if (it && RIDE_LAB[it.lab]) {
      const key = it.lab + '|' + (it.e && it.e.id), t = G.t || 0;
      if (key !== hk || t - hl > 0.4) { hk = key; h0 = t; }
      hl = t; const age = t - h0;
      if (age > 2.4) return;
      ctx.save(); ctx.globalAlpha = age > 2 ? 1 - (age - 2) / 0.4 : 1; _dp.call(this, ctx, x, y, label, name); ctx.restore(); return;
    }
    return _dp.call(this, ctx, x, y, label, name);
  };

  // ------------------------------------------------------------------ 4. rides: bridges, shore and shallows
  const SH = 0.012; // water level up to which a ride may wade (the shore strip), deeper is off-limits
  const onRoad = (x, y) => typeof roadDist === 'function' && roadDist(x, y) <= ROAD_HW + 2;
  function rideSolid(x, y) {
    if (!solidAt(x, y)) return false;
    if (G.scene === WORLD && worldWater(x, y) && !onRoad(x, y) && waterV(x, y) < SH) return false;
    return true;
  }
  carFree = function (x, y) {
    for (const [dx, dy] of [[-12, -6], [12, -6], [-12, 6], [12, 6], [0, -6], [0, 6], [-12, 0], [12, 0]]) if (rideSolid(x + dx, y + dy)) return false;
    if (G.scene === WORLD && !onRoad(x, y)) { if (waterV(x, y) > SH) return false; if (isSwamp(x, y)) return false; }
    return true;
  };
  horseFree = function (x, y) {
    for (const [dx, dy] of [[-4, -2], [4, -2], [-4, 2], [4, 2], [0, -2], [0, 2]]) if (rideSolid(x + dx, y + dy)) return false;
    if (G.scene === WORLD && !onRoad(x, y)) { if (waterV(x, y) > SH) return false; if (isSwamp(x, y)) return false; }
    return true;
  };

  // ------------------------------------------------------------------ 5. map pieces: player kills only, picked up from the ground
  ITEMS.mappiece = { r: 2, p: 0, story: 1, ru: 'Кусок карты', rau: 'Кусок карты', en: 'Map piece', dru: 'Обрывок карты пришельцев. Подбери, чтобы добавить к карте.', den: 'A scrap of the alien map. Pick it up to add it to the map.' };
  if (typeof ICON_DRAW !== 'undefined') ICON_DRAW.mappiece = function (ctx) {
    D.blob(ctx, [[6, 9], [14, 6], [22, 9], [27, 8], [26, 24], [18, 27], [10, 24], [5, 26]], '#d8c898', OUT, 1);
    D.line(ctx, [[14, 6], [14, 26]], '#a89868', 0.8); D.line(ctx, [[22, 9], [19, 26]], '#a89868', 0.8);
    D.ell(ctx, 16, 16, 4.2, 4.2, '#46d890', OUT, 0.7); D.ell(ctx, 16, 15, 1.2, 1.2, '#103820', null); D.line(ctx, [[8, 20], [12, 18], [10, 12]], '#c84030', 1);
  };
  let KSRC = null;
  const _he = hurtEnemy;
  hurtEnemy = function (e, dmg, src) { const k0 = KSRC; KSRC = src; try { return _he.call(this, e, dmg, src); } finally { KSRC = k0; } };
  const okSrc = () => {
    const s = KSRC, p = G.player; if (!s) return false;
    if (s === p || s.kind === 'player') return true;
    return !!(s.companion && s.key === 'dog' && p && Math.hypot(s.x - p.x, s.y - p.y) < 320);
  };
  const _ad = alienDrop;
  alienDrop = function (e) {
    if (!okSrc()) return;
    const g0 = grantMapPiece; let hit = 0;
    grantMapPiece = function () { hit = 1; return true; };
    try { _ad(e); } finally { grantMapPiece = g0; }
    if (hit) {
      const d = dropItem('mappiece', 1, e.x, e.y + 6); G.pendingPiece = { x: Math.round(d.x), y: Math.round(d.y) };
      G.floats.push({ x: e.x, y: e.y - 30, txt: '🗺', col: '#9fffc4', life: 1.6 });
    }
  };
  const _ia = invAdd;
  invAdd = function (id, n) {
    if (id === 'mappiece') { G.pendingPiece = null; grantMapPiece(); return true; }
    return _ia.apply(this, arguments);
  };

  // ------------------------------------------------------------------ 7. horse hunger
  const HUNGER_FULL_S = 240;           // seconds of riding on a full bar
  G.horseHunger = G.horseHunger || {};
  const hget = (e) => { const H = G.horseHunger = G.horseHunger || {}; if (H[e.id] == null) H[e.id] = (G.fedHorses && G.fedHorses[e.id]) ? 1 : 0.6; return H[e.id]; };
  const hset = (e, v) => { (G.horseHunger = G.horseHunger || {})[e.id] = Math.max(0, Math.min(1, v)); };
  const _mr = mountRide;
  mountRide = function (e) {
    if (e && e.ride === 'horse' && !e.dead) {
      if (!invHas('saddle')) { UI.toast(T('needSaddle'), 'red'); ev('deny'); return; }
      if (hget(e) <= 0.02) {
        if (!invHas('hay')) { UI.toast(T('needHay'), 'red'); ev('deny'); return; }
        invTake('hay', 1); hset(e, 1); UI.toast(T('horseFed'), 'green'); ev('equip');
      }
      G.mount = e; G.player.x = e.x; G.player.y = e.y + 1; G.player.anim = 'sit'; ev('roar', e.x, e.y, { key: 'horse' });
      G.camSnap = 1; saveSoon(); UI.refresh(); return;
    }
    return _mr.apply(this, arguments);
  };
  const _um = updateMount;
  let hungryToastT = 0;
  updateMount = function (dt, inp) {
    const e = G.mount;
    if (e && e.ride === 'horse') {
      let h = hget(e);
      if (h <= 0.02) {
        if (invHas('hay')) { invTake('hay', 1); hset(e, 1); UI.toast(T('horseAte'), 'green'); ev('equip'); UI.refresh(); }
        else { hungryToastT -= dt; if (hungryToastT <= 0 && inp && Math.hypot(inp.x || 0, inp.y || 0) > 0.15) { hungryToastT = 5; UI.toast(T('horseHungry'), 'red'); } return _um.call(this, dt * 0.15, inp); }
      }
      const before = e.x + e.y * 1.7, r = _um.call(this, dt, inp);
      if (Math.abs(e.x + e.y * 1.7 - before) > 0.01) hset(e, hget(e) - dt / HUNGER_FULL_S);
      return r;
    }
    return _um.call(this, dt, inp);
  };
  const _frame = UI.frame.bind(UI);
  UI.frame = function () {
    _frame();
    const chip = document.getElementById('fuelchip');
    if (G.mount && G.mount.ride === 'horse' && G.started && !G.uiOpen) {
      let c = chip;
      if (!c) { c = document.createElement('div'); c.id = 'fuelchip'; c.className = 'fuelchip'; document.getElementById('hud').appendChild(c); }
      c.classList.add('hunger119');
      c.innerHTML = `<i style="width:${Math.round(hget(G.mount) * 100)}%"></i><span>${T('hunger')}</span>`; c.style.display = '';
      const bt = document.getElementById('bottom'), hr = document.getElementById('hud').getBoundingClientRect();
      if (bt && bt.offsetParent !== null) c.style.top = Math.max(0, bt.getBoundingClientRect().top - hr.top - c.offsetHeight - 6) + 'px';
      else c.style.top = Math.max(0, hr.height - c.offsetHeight - 14) + 'px';
    } else if (chip) chip.classList.remove('hunger119');
  };
  if (ITEMS.hay) Object.assign(ITEMS.hay, { dru: 'Корм для лошади. Без сена голодная лошадь почти не идёт.', den: 'Horse feed. A hungry horse barely moves without hay.' });
  if (LOOT.house) LOOT.house.pool.push('hay');
  { const st = document.createElement('style'); st.textContent = '.fuelchip.hunger119 i{background:#b8c860}'; document.head.appendChild(st); }

  // ------------------------------------------------------------------ 5/6. per-frame: lost piece comes back, finished side quests leave the journal
  const _upd = update;
  let acc = 0;
  update = function (dt, inp) {
    _upd(dt, inp);
    acc += dt; if (acc < 1) return; acc = 0;
    if (!G.started || G.dead) return;
    const pp = G.pendingPiece;
    if (pp && G.scene === WORLD && !G.ents.some(x => x.kind === 'drop' && x.item === 'mappiece')) dropItem('mappiece', 1, pp.x, pp.y);
    if (G.quests && G.quests.length && G.uiOpen !== 'journal') {
      const t = G.playS || 0; let ch = false;
      for (let i = G.quests.length - 1; i >= 0; i--) { const q = G.quests[i]; if (!q.done) continue; if (q.doneAt == null) q.doneAt = t; else if (t - q.doneAt >= 20) { G.quests.splice(i, 1); ch = true; } }
      if (ch) { UI.refresh(); saveSoon(); }
    }
  };

  // ------------------------------------------------------------------ save
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); s.horseHunger = G.horseHunger || {}; s.pendingPiece = G.pendingPiece || null; return s; };
  applySave = function (s) { G.horseHunger = (s && s.horseHunger) || {}; G.pendingPiece = (s && s.pendingPiece) || null; return _apply(s); };
  newGame = function (seed) { G.horseHunger = {}; G.pendingPiece = null; return _new(seed); };
})();
