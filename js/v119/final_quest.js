// ===== v1.18.6: the final main quest "check the location at the coordinates" =====
// After the alien boss is dead and the player is back on the surface (the portal is gone), the quest appears in the journal.
// A compass leads ~1 km (10000 world px) away to an old factory (art: art_hd_factory.js). You enter it like a house, talk to the main
// civilian at the campfire and the quest is complete. State: G.finalQ = { step: 1 (active) | 2 (done), x, y }.
(function () {
  'use strict';
  const FQ_TEST = (/[?&]fq(=near)?\b/.exec(location.search) || null); // test flag: ?fq starts this quest at once, ?fq=near puts the factory ~300 m away
  const FQ_DIST = FQ_TEST && FQ_TEST[1] ? 3000 : 10000;                  // 1 "m" on the compass is 10 px, so this is the "1.0 km" the client asked for
  const FW = FAC.W, FD = FAC.D;           // footprint: x in [cx - FW/2, cx + FW/2], y in [cy - FD, cy]
  const DOOR_DX = 108;                    // people-door offset from the building centre (matches the exterior art)
  const active = () => !!(G.finalQ && G.finalQ.step === 1);
  const siteOf = () => (G.finalQ && G.finalQ.x != null) ? G.finalQ : null;
  const T0 = (l, k) => STR[l][k];

  // ---------- site search: far land, no village, near a road, and A* proves it is reachable ----------
  const landOK = (x, y) => waterV(x, y) < -0.12 && !isSwamp(x, y);
  function siteFree(cx, cy) {
    if (typeof inHomeArea === 'function' && inHomeArea(cx, cy, 300)) return false;
    for (let dx = -FW / 2 - 70; dx <= FW / 2 + 70; dx += 50) for (let dy = -FD - 70; dy <= 90; dy += 40) {
      const x = cx + dx, y = cy + dy;
      if (!landOK(x, y) || villageBlock(x, y, 90) || siteBlock(x, y, 50)) return false;
      if (roadDist(x, y) < ROAD_HW + 30) return false;
    }
    const rd = roadDist(cx + DOOR_DX, cy + 60); return rd > ROAD_HW + 60 && rd < 520;
  }
  function passable(x, y) { if (roadDist(x, y) < ROAD_HW + 4) return true; return waterV(x, y) < -0.03 && !isSwamp(x, y); }
  function reachable(a, b) {  // coarse A* over an 80 px grid; roads (and their bridges) always count as passable
    const S = 80, key = (i, j) => i * 100003 + j;
    const si = Math.round(a.x / S), sj = Math.round(a.y / S), ti = Math.round(b.x / S), tj = Math.round(b.y / S);
    const h = (i, j) => Math.hypot(i - ti, j - tj);
    const open = [[h(si, sj), si, sj]], g = new Map([[key(si, sj), 0]]), done = new Set(); let n = 0;
    while (open.length && n++ < 14000) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
      const [, i, j] = open.splice(bi, 1)[0]; const kk = key(i, j); if (done.has(kk)) continue; done.add(kk);
      if (Math.abs(i - ti) <= 1 && Math.abs(j - tj) <= 1) return true;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const ni = i + di, nj = j + dj, nk = key(ni, nj); if (done.has(nk)) continue;
        if (!passable(ni * S, nj * S)) continue;
        const ng = g.get(kk) + (di && dj ? 1.41 : 1); if (g.has(nk) && g.get(nk) <= ng) continue; g.set(nk, ng); open.push([ng + h(ni, nj), ni, nj]);
      }
    }
    return false;
  }
  function findSite(from) {
    const seed = (WG && WG.seed) || 1, ang0 = hash2((seed | 0) % 9973, 17, 5) * Math.PI * 2;
    let proofs = 0;   // A* is the slow part: after a few failed proofs take a clean site without one (cannot freeze the game)
    const tryAt = (cx, cy) => siteFree(cx, cy) && (proofs++ >= 6 || reachable(from, { x: cx + DOOR_DX, y: cy + 40 }));
    for (let k = 0; k < 500; k++) {
      const ang = ang0 + k * 2.39996, rad = FQ_DIST + (((k * 37) % 9) - 4) * 90;
      const cx = Math.round((from.x + Math.cos(ang) * rad) / 10) * 10, cy = Math.round((from.y + Math.sin(ang) * rad) / 10) * 10;
      if (tryAt(cx, cy)) return { x: cx, y: cy };
    }
    for (let k = 0; k < 600; k++) { // very unusual world: widen the ring
      const ang = ang0 + k * 2.39996, rad = FQ_DIST * (0.7 + (k % 7) * 0.08);
      const cx = Math.round((from.x + Math.cos(ang) * rad) / 10) * 10, cy = Math.round((from.y + Math.sin(ang) * rad) / 10) * 10;
      if (tryAt(cx, cy)) return { x: cx, y: cy };
    }
    return null;
  }

  // ---------- starting the quest ----------
  function startFinalQuest() {
    if (G.finalQ || !G.alienStory || !G.alienStory.done || !G.player || G.scene !== WORLD) return;
    const s = findSite({ x: G.player.x, y: G.player.y });
    if (!s) return;
    G.finalQ = { step: 1, x: s.x, y: s.y };
    invalidateChunks(s);
    UI.toast('🧭 ' + T('fqNewT') + ': ' + T('fqTitle'), 'gold'); ev('quest');
    UI.refresh(); if (typeof saveNow === 'function') saveNow();
  }
  function invalidateChunks(s) {  // chunks that were already built around the site must be rebuilt with the factory in them
    if (!CH || !CH.map) return;
    for (let i = Math.floor((s.x - FW / 2 - 40) / CS); i <= Math.floor((s.x + FW / 2 + 40) / CS); i++)
      for (let j = Math.floor((s.y - FD - 220) / CS); j <= Math.floor((s.y + 200) / CS); j++) CH.map.delete(ckey(i, j));
  }
  function removePortals() {  // the alien portal and its glow vanish after the boss is dead
    if (!CH || !CH.map) return;
    for (const c of CH.map.values()) {
      if (!c) continue;
      c.objs = (c.objs || []).filter(o => !o.portal); c.inter = (c.inter || []).filter(i => i.k !== 'portal');
      c.lights = (c.lights || []).filter(l => !(l.col && l.col[0] === 80 && l.col[1] === 230 && l.col[2] === 180));
    }
  }
  const _leave = leaveAlienLab;
  leaveAlienLab = function () {
    const dead = !!(G.alienStory && G.alienStory.bossDead);
    const r = _leave.apply(this, arguments);
    if (dead && G.scene === WORLD) { removePortals(); setTimeout0(0.8, () => startFinalQuest()); }
    return r;
  };

  // ---------- HUD list + journal ----------
  const _sli = storyLi, _sc = storyCard;
  storyLi = function () {
    const s = _sli(); if (!G.finalQ) return s;
    return s + '<li class="story"><span class="cb">' + (active() ? '🧭' : '✔') + '</span><span>' + T(active() ? 'fqTitle' : 'fqDone') + '</span></li>';
  };
  storyCard = function () {
    const s = _sc(); if (!G.finalQ) return s;
    const a = active();
    return s + '<div class="q story' + (a ? '' : ' done') + '"><div class="qi">' + (a ? '🧭' : '✔') + '</div><div class="qt"><b>' + T('fqTitle') + (a ? '' : ' ✔') + '</b><small>' + (a ? T('fqHint') : T('fqDone')) + '</small></div></div>';
  };

  // ---------- compass (a flag + kilometres, same widget as the portal one) ----------
  const _qt = questTarget;
  questTarget = function () {
    if (active() && G.scene === WORLD && siteOf()) return { x: G.finalQ.x + DOOR_DX, y: G.finalQ.y + 30, story: 1, fq: 1 };
    return _qt.apply(this, arguments);
  };
  function fmtDist(d) { const m = Math.round(d / 10); return m >= 1000 ? (m / 1000).toFixed(1) + ' ' + T('fqKm') : m + ' ' + T('mU').trim(); }
  const _frame = UI.frame;
  UI.frame = function () {
    const r = _frame.apply(this, arguments);
    try {
      if (G.scene !== WORLD) { if (G.scene && G.scene.kind === 'factory') { const l = UI.$('#obj .loc'), nm = T('factoryName'); if (l && l.textContent !== nm) { l.textContent = nm; UI._loc = nm; } } }
      else if (active()) {
        const cp = UI.$ && UI.$('#compass'), tq = questTarget();
        if (cp && tq && tq.fq && cp.style.display !== 'none') {
          const d = Math.hypot(tq.x - G.player.x, tq.y - G.player.y), sp = cp.querySelector('span'), txt = fmtDist(d);
          if (sp && (!sp.querySelector('.fqi') || sp.dataset.t !== txt)) { sp.innerHTML = ico('flag', 'fqi') + txt; sp.dataset.t = txt; }
        }
      }
      if (FQ_TEST && !G.finalQ && G.scene === WORLD && G.player && !G.dialog && G.frame > 60) { G.alienStory = Object.assign(G.alienStory || {}, { done: true, bossDead: true }); removePortals(); startFinalQuest(); }
      if (G.alienStory && G.alienStory.done && !G.finalQ && G.scene === WORLD && G.frame % 120 === 7 && !G.dialog) startFinalQuest(); // saves made before this update
    } catch (e) { if (!UI._fqErr) { UI._fqErr = 1; console.warn('fq frame', e); } }
    return r;
  };

  // ---------- the factory in the world ----------
  function sRect(c, x, y, w, h) {
    const a0 = Math.max(0, Math.floor((x - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - c.x) / CELL)), b0 = Math.max(0, Math.floor((y - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - c.y) / CELL));
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = 1;
  }
  const FB = (s) => ({ x: s.x, y: s.y, w: 0, h: 0, id: 'factory', factory: 1, role: 'factory', village: { name: [T0('ru', 'factoryVillage'), T0('en', 'factoryVillage')] } });
  function injectFactory(c) {
    const s = siteOf(); if (!s || !c) return;
    const cx = s.x, cy = s.y;
    if (cx + FW / 2 + 120 < c.x || cx - FW / 2 - 120 > c.x + CS || cy + 140 < c.y || cy - FD - 240 > c.y + CS) return;
    const inC = (x, y) => x >= c.x && y >= c.y && x < c.x + CS && y < c.y + CS;
    clearGround(cx, cy - 40, FW / 2 + 80, FD / 2 + 130, c);   // trees and grass tufts out of the yard (before our own objects go in)
    const ex = FAC.exterior(), ap = FAC.apron(); if (!ex || !ap) return;
    const inYard = (o) => o.x > cx - FW / 2 - 60 && o.x < cx + FW / 2 + 60 && o.y > cy - FD - 40 && o.y < cy + 100;
    c.spawns = (c.spawns || []).filter(d => !inYard(d)); c.inter = c.inter.filter(i => i.fq || !inYard(i));   // nobody spawns inside the walls
    const inBld = (o) => o.x > cx - FW / 2 - 20 && o.x < cx + FW / 2 + 20 && o.y > cy - FD - 20 && o.y < cy + 6;
    c.objs = c.objs.filter(o => !o.fq && !(o.k === 'prop' && inBld(o))); c.inter = c.inter.filter(i => !i.fq); c.lights = c.lights.filter(l => !l.fq);
    c.chimneys = (c.chimneys || []).filter(k => !k.fq); c.fires = (c.fires || []).filter(k => !k.fq);
    if (inC(cx, cy - 50)) c.objs.push({ k: 'decal', spr: ap, x: cx, y: cy - 48, shadow: 0, tall: 340, fq: 1 });
    // building (drawn through the "bld" path: anchor = bottom-centre of the footprint)
    if (inC(cx, cy - 30)) c.objs.push({ k: 'bld', b: { x: cx, y: cy, h: 0 }, spr: ex, x: cx, y: cy, shadow: 0, tall: 300, fq: 1 });
    // collision: the whole footprint (the door is reached from the front)
    sRect(c, cx - FW / 2, cy - FD, FW, FD - 2);
    const prop = (spr, x, y, o = {}) => { if (!spr) return; if (o.r) sRect(c, x - o.r, y - o.r * 0.7, o.r * 2, o.r * 1.2); if (o.rect) sRect(c, x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]); if (!inC(x, y)) return; c.objs.push(Object.assign({ k: 'prop', spr, x, y, shadow: spr.w * 0.38, fq: 1 }, o)); };
    const J = ENV.junk || {};
    prop(ENV.barrelRed, cx + 150, cy + 18, { r: 6 }); prop(ENV.barrel, cx + 164, cy + 24, { r: 6 }); prop(ENV.barrel, cx + 140, cy + 30, { r: 6 });
    prop(ENV.crate, cx - 150, cy + 22, { rect: [-8, -8, 16, 8] }); prop(ENV.crate2 || ENV.crate, cx - 134, cy + 26, { rect: [-8, -8, 16, 8] });
    prop(J.tires, cx - 168, cy + 38, { r: 8 }); prop(J.drum, cx - 110, cy + 40, { r: 6 }); prop(J.planks, cx + 200, cy + 42, {}); prop(J.scrap, cx - 205, cy + 14, { r: 9 });
    prop(ENV.lantern, cx + 78, cy + 10, { r: 3 }); prop(ENV.sign, cx + 40, cy + 72, { r: 3 });
    prop(ENV.firepit, cx + 188, cy + 62, { r: 6 });
    if (inC(cx + 188, cy + 58)) c.fires.push({ x: cx + 188, y: cy + 58, s: 0.6, fq: 1 });
    const L = (x, y, rad, col, k, o) => { if (inC(x, y)) c.lights.push(Object.assign({ x, y, rad, col, k, fq: 1 }, o || {})); };
    L(cx + DOOR_DX - 6, cy - 6, 150, [255, 200, 130], 1.0, { lamp: 1 });
    L(cx - FW / 2 + 38, cy + 14, 110, [255, 204, 130], 0.8, { win: { x: cx - FW / 2 + 38, y: cy - 49 } });
    L(cx + 77, cy + 14, 110, [255, 204, 130], 0.8, { win: { x: cx + 77, y: cy - 49 } });
    L(cx + 188, cy + 56, 90, [255, 130, 50], 0.9, { fire: 1 });
    if (inC(cx + DOOR_DX, cy + 14)) c.inter.push({ k: 'door', b: FB(s), x: cx + DOOR_DX, y: cy + 14, lab: 'enter', fq: 1 });
    if (inC(cx - FW / 2 + 62, cy - 190)) c.chimneys.push({ x: cx - FW / 2 + 62, y: cy - 196, fq: 1 });
    if (inC(cx - FW / 2 + 96, cy - 190)) c.chimneys.push({ x: cx - FW / 2 + 96, y: cy - 184, fq: 1 });
    if (inC(cx - 58, cy - 280)) c.chimneys.push({ x: cx - 58, y: cy - 290, fq: 1 });
  }
  const _p2 = placeStage2;
  placeStage2 = function (c) { const r = _p2.apply(this, arguments); if (G.finalQ && G.finalQ.x != null) injectFactory(c); return r; };

  // ---------- the interior ----------
  const IW = 640, IH = 440, IBW = 64;
  function buildFactory(b) {
    const S = mkScene('factory', 'factory', IW, IH); S.b = b;
    const T1 = 12, DG = 32;
    scSolidRect(S, 0, 0, IW, IBW + 4); scSolidRect(S, 0, 0, T1, IH); scSolidRect(S, IW - T1, 0, T1, IH); scSolidRect(S, 0, IH - T1, IW / 2 - DG, T1); scSolidRect(S, IW / 2 + DG, IH - T1, IW / 2 - DG, T1);
    S.exit = { x: IW / 2, y: IH - 24 }; S.inter.push({ k: 'exit', x: IW / 2, y: IH - 12, lab: 'exit' });
    S.amb = () => { const n = nightK(); return [lerp(0.62, 0.3, n), lerp(0.6, 0.29, n), lerp(0.56, 0.32, n)]; };
    S.theme = 'factory'; S.ground = FAC.hall(IW, IH, IBW);
    const P = (spr, x, y, o) => spr ? scProp(S, spr, x, y, o || {}) : null, dec = (spr, x, y) => spr && scProp(S, spr, x, y, { k: 'decal', shadow: 0 });
    const J = ENV.junk || {};
    // machines in the marked work area
    P(ENV.fcConveyor, 130, 116, { rect: [-60, -8, 120, 10], shadow: 40 });
    P(ENV.fcPress, 70, 206, { rect: [-24, -6, 48, 8], shadow: 24 });
    P(ENV.fcLathe, 172, 212, { rect: [-34, -6, 68, 8], shadow: 30 });
    P(ENV.fcPallets, 262, 116, { rect: [-20, -6, 40, 8], shadow: 20 }); P(ENV.fcPallets, 300, 116, { rect: [-20, -6, 40, 8], shadow: 20 });
    // back wall: shelves and tools
    P(ENV.shelf, 404, IBW + 10, { rect: [-20, -6, 40, 8] }); P(ENV.toolrack, 470, IBW + 10, { rect: [-16, -6, 32, 8] }); P(ENV.shelf, 540, IBW + 10, { rect: [-20, -6, 40, 8] });
    // camp at the right: the main fire, logs to sit on, a round rug, cots along the east wall
    const FX = 452, FY = 296;
    dec(ENV.rugRound, FX, FY + 4); dec(ENV.firepit, FX, FY);
    P(ENV.log, FX - 42, FY + 2, { shadow: 12 }); P(ENV.log, FX + 42, FY + 4, { shadow: 12 }); P(ENV.logShort || ENV.log, FX + 6, FY + 36, { shadow: 10 });
    scSolidRect(S, FX - 10, FY - 8, 20, 12);
    S.fires.push({ x: FX, y: FY - 4, s: 1.15 });
    S.lights.push({ x: FX, y: FY - 16, rad: 230, col: [255, 150, 62], k: 1.1, fire: 1 });
    P(ENV.cot, 596, 150, { rect: [-10, -14, 20, 16] }); P(ENV.cot, 596, 206, { rect: [-10, -14, 20, 16] }); P(ENV.cot, 596, 262, { rect: [-10, -14, 20, 16] });
    P(J.mattress, 548, 172, { shadow: 0 });
    // a table with chairs in the middle, supplies by the walls
    P(ENV.table, 290, 338, { rect: [-20, -8, 40, 10] }); P(ENV.chair, 262, 346, { rect: [-5, -4, 10, 5] }); P(ENV.chair, 318, 346, { rect: [-5, -4, 10, 5] });
    P(ENV.barrelRed, 600, 396, { r: 7 }); P(ENV.barrel, 578, 402, { r: 7 }); P(ENV.crate, 50, 398, { rect: [-8, -8, 16, 8] }); P(ENV.crate2 || ENV.crate, 76, 402, { rect: [-8, -8, 16, 8] }); P(J.tires, 118, 404, { r: 8 });
    P(ENV.fcLamp, 236, 292, { r: 3, shadow: 6 }); P(ENV.fcLamp, 560, 330, { r: 3, shadow: 6 }); P(ENV.fcLamp, 40, 330, { r: 3, shadow: 6 });
    // light: cold work light over the machines + warm lamps + window light from the back wall
    S.lights.push({ x: IW / 2, y: IH / 2, rad: 520, col: [225, 214, 190], k: 0.62, lamp: 1 });
    S.lights.push({ x: 130, y: 170, rad: 190, col: [215, 228, 240], k: 0.6, lamp: 1 });
    S.lights.push({ x: 242, y: 270, rad: 140, col: [255, 214, 150], k: 0.7, lamp: 1 }); S.lights.push({ x: 566, y: 310, rad: 130, col: [255, 214, 150], k: 0.6, lamp: 1 }); S.lights.push({ x: 46, y: 310, rad: 120, col: [255, 214, 150], k: 0.5, lamp: 1 });
    S.windows = [IW * 0.18, IW * 0.5, IW * 0.82].map(x => ({ x, y: 24 }));
    // people: the main civilian sits at the fire, the others live here
    const npc = (key, x, y, name, g, o) => S.spawns.push(Object.assign({ key, x, y, kind: 'npc', talk: 'civ', id: 'fq_' + name[1], name, gender: g, immortal: 1, fq: 'civ', wander: 0 }, o));
    npc('survivorA', FX - 42, FY - 8, [T0('ru', 'fqMain'), T0('en', 'fqMain')], 'm', { fq: 'main', sit: 1, dir: 'right', lineK: 'fqL2' });
    npc('survivorB', FX + 42, FY - 6, ['Лена', 'Lena'], 'f', { sit: 1, dir: 'left', lineK: 'fqL1' });
    npc('trader', 292, 300, ['Тимур', 'Timur'], 'm', { wander: 26, lineK: 'fqL4' });
    npc('civilian', 560, 196, ['Оля', 'Olya'], 'f', { wander: 22, lineK: 'fqL3' });
    npc('playerF', 100, 290, ['Вера', 'Vera'], 'f', { wander: 30, lineK: 'fqL1' });
    return S;
  }
  const _bh = buildHouse;
  buildHouse = function (b) { return b && b.factory ? buildFactory(b) : _bh.apply(this, arguments); };

  // ---------- people: peaceful, invulnerable, and the conversation ----------
  const _hurt = hurtAlly; hurtAlly = function (e) { if (e && e.immortal) return; return _hurt.apply(this, arguments); };
  const _ka = knockAlly; knockAlly = function (e) { if (e && e.immortal) { e.down = false; e.dead = false; e.hp = e.maxHp || 45; return; } return _ka.apply(this, arguments); };
  const _tc = talkCiv;
  talkCiv = function (e) {
    if (!e || !e.fq) return _tc.apply(this, arguments);
    ev('talk'); const nm = NM({ ru: e.name[0], en: e.name[1] }), close = [{ t: T('close'), f: () => {} }];
    if (e.fq === 'main') {
      if (active()) { UI.dialog(nm, T('fqFinal'), close, e.key); finishQuest(); }
      else UI.dialog(nm, T('fqAfter'), close, e.key);
    } else UI.dialog(nm, T(e.lineK || 'fqL1'), close, e.key);
  };
  function finishQuest() {
    if (!active()) return;
    G.finalQ = Object.assign({}, G.finalQ, { step: 2 });
    UI.toast('✔ ' + T('fqDoneT') + ': ' + T('fqTitle'), 'gold'); ev('quest');
    if (typeof gainXP === 'function') gainXP(150);
    UI.refresh(); if (typeof saveNow === 'function') saveNow();
  }

  // ---------- save ----------
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); if (G.finalQ) s.finalQ = G.finalQ; return s; };
  applySave = function (s) { G.finalQ = (s && s.finalQ) || null; return _apply(s); };
  newGame = function (seed) { G.finalQ = null; return _new(seed); };
})();
