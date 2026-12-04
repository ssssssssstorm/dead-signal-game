// ===== v1.18.6/v1.18.7: the final main quest "check the location at the coordinates" =====
// After the alien boss is dead and the player is back on the surface (the portal is gone), the quest appears in the journal.
// A compass leads ~1 km (10000 world px) away to an old factory (art: art_hd_factory.js). You enter it like a house, talk to the main
// civilian at the campfire and the quest is complete. State: G.finalQ = { step: 1 (active) | 2 (done), x, y }.
(function () {
  'use strict';
  const FQ_TEST = (/[?&]fq(=near)?\b/.exec(location.search) || null); // test flag: ?fq starts this quest at once, ?fq=near puts the factory ~300 m away
  const FQ_DIST = FQ_TEST && FQ_TEST[1] ? 3000 : 10000;                  // 1 "m" on the compass is 10 px, so this is the "1.0 km" the client asked for
  const FW = FAC.W, FD = FAC.D;           // footprint: x in [cx - FW/2, cx + FW/2], y in [cy - FD, cy]
  const DOOR_DX = FAC.GX;                 // the big sliding gate of the main hall (offset from the site centre)
  const active = () => !!(G.finalQ && G.finalQ.step === 1);
  const siteOf = () => (G.finalQ && G.finalQ.x != null) ? G.finalQ : null;
  const T0 = (l, k) => STR[l][k];

  // ---------- site search: far land, no village, near a road, and A* proves it is reachable ----------
  const landOK = (x, y) => waterV(x, y) < -0.12 && !isSwamp(x, y);
  function siteFree(cx, cy) {
    if (typeof inHomeArea === 'function' && inHomeArea(cx, cy, 300)) return false;
    for (let dx = -FW / 2 - 40; dx <= FW / 2 + 40; dx += 40) for (let dy = -FD - 30; dy <= 250; dy += 35) {
      const x = cx + dx, y = cy + dy, bld = dy < 24;   // the buildings need dry land clear of roads; the yard only has to be walkable (an access road may cross it)
      if (bld ? (waterV(x, y) > -0.06 || isSwamp(x, y)) : waterV(x, y) > 0) return false;
      if (villageBlock(x, y, bld ? 40 : 6) || siteBlock(x, y, bld ? 30 : 6)) return false;
      if (bld && roadDist(x, y) < ROAD_HW + 24) return false;
    }
    const rd = roadDist(cx + DOOR_DX, cy + 280); return rd < 900;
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
    let ufoChecks = 0;
    const noUfo = (cx, cy) => { if (ufoChecks++ >= 400) return true; try { return !(typeof ufosNear119 === 'function' && ufosNear119(cx, cy - 120, 1100).some(u => Math.abs(u.x - cx) < FW / 2 + 380 && u.y > cy - FD - 380 && u.y < cy + 420)); } catch (e) { return true; } };   // not on a crashed UFO (checked last: the UFO search is the slow part)
    let fb = null;   // a clean site that has a UFO in the yard: only used when nothing better exists
    const proof = (cx, cy) => proofs++ >= 6 || reachable(from, { x: cx + DOOR_DX, y: cy + 40 });
    const tryAt = (cx, cy) => { if (!siteFree(cx, cy)) return false; if (!noUfo(cx, cy)) { if (!fb && proof(cx, cy)) fb = { x: cx, y: cy }; return false; } return proof(cx, cy); };
    for (let k = 0; k < 1500; k++) {
      const ang = ang0 + k * 2.39996, rad = FQ_DIST * (0.9 + ((k * 37) % 13) * 0.02);
      const cx = Math.round((from.x + Math.cos(ang) * rad) / 10) * 10, cy = Math.round((from.y + Math.sin(ang) * rad) / 10) * 10;
      if (tryAt(cx, cy)) return { x: cx, y: cy };
    }
    for (let k = 0; k < 3000; k++) { // dense world: widen the ring
      const ang = ang0 + k * 2.39996, rad = FQ_DIST * (0.7 + (k % 23) * (FQ_TEST && FQ_TEST[1] ? 0.1 : 0.04));
      const cx = Math.round((from.x + Math.cos(ang) * rad) / 10) * 10, cy = Math.round((from.y + Math.sin(ang) * rad) / 10) * 10;
      if (tryAt(cx, cy)) return { x: cx, y: cy };
    }
    return fb;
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
  // the compound: one rect for everything (cleared ground, removed leftovers, rebuilt chunks) so no stale collider can survive outside what we draw
  const yardRect = (s) => ({ x0: s.x - FW / 2 - 120, x1: s.x + FW / 2 + 120, y0: s.y - FD - 60, y1: s.y + 300 });
  // everything the compound owns (anchors of buildings, chimneys, fence, gate, lamps, guards): the chimney of the boiler house stands 480 above the base line, outside the yard rect
  const featRect = (s) => { const R = yardRect(s); R.y0 = Math.min(R.y0, s.y - 520); return R; };
  CH.bigs.push(() => { const s = siteOf(); if (!s) return null; const R = featRect(s); return { x0: R.x0, y0: R.y0, x1: R.x1, y1: R.y1 }; });
  function invalidateChunks(s) {  // chunks that were already built around the site must be rebuilt with the factory in them
    if (!CH || !CH.map) return;
    const R = featRect(s);
    for (let i = Math.floor(R.x0 / CS); i <= Math.floor(R.x1 / CS); i++)
      for (let j = Math.floor(R.y0 / CS); j <= Math.floor(R.y1 / CS); j++) CH.map.delete(ckey(i, j));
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
    if (active() && G.scene === WORLD && siteOf()) return { x: G.finalQ.x + DOOR_DX, y: G.finalQ.y + 40, story: 1, fq: 1 };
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
      if (G.finalQ && G.finalQ.xp && G.frame % 60 === 11 && !G.uiOpen && G.scene) payXP();
      if (G.alienStory && G.alienStory.done && !G.finalQ && G.scene === WORLD && G.frame % 120 === 7 && !G.dialog) startFinalQuest(); // saves made before this update
    } catch (e) { if (!UI._fqErr) { UI._fqErr = 1; console.warn('fq frame', e); } }
    return r;
  };

  // ---------- the factory in the world ----------
  function sRect(c, x, y, w, h) {
    (c.fqCol = c.fqCol || []).push([x, y, w, h]);   // every collider the factory adds is listed here (FQ.audit compares the world grid against this list)
    const a0 = Math.max(0, Math.floor((x - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - c.x) / CELL)), b0 = Math.max(0, Math.floor((y - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - c.y) / CELL));
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = 1;
  }
  const FB = (s) => ({ x: s.x, y: s.y, w: 0, h: 0, id: 'factory', factory: 1, role: 'factory', village: { name: [T0('ru', 'factoryVillage'), T0('en', 'factoryVillage')] } });
  const leafObjs = [];   // the two sliding gate leaves currently in the world (re-made with their chunk)
  function injectFactory(c) {
    const s = siteOf(); if (!s || !c) return;
    const cx = s.x, cy = s.y, gx = cx + DOOR_DX;
    const R = yardRect(s), F = featRect(s);
    if (F.x1 < c.x || F.x0 > c.x + CS || F.y1 < c.y || F.y0 > c.y + CS) return;
    const inC = (x, y) => x >= c.x && y >= c.y && x < c.x + CS && y < c.y + CS;
    c.fqCol = [];
    clearGround((R.x0 + R.x1) / 2, (R.y0 + R.y1) / 2, (R.x1 - R.x0) / 2, (R.y1 - R.y0) / 2, c);   // trees and grass tufts out of the compound (before our own objects go in)
    // the base chunk already put colliders under the trees / rocks / bushes / stumps / wrecks it grew here; they are all removed above, so wipe their cells too (water stays)
    { const a0 = Math.max(0, Math.floor((R.x0 - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((R.x1 - c.x) / CELL)), b0 = Math.max(0, Math.floor((R.y0 - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((R.y1 - c.y) / CELL));
      for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) if (c.solid[b * CG + a] === 1) c.solid[b * CG + a] = 0; }
    const ap = FAC.apron(); if (!ap) return;
    const inYard = (o) => o.x > R.x0 && o.x < R.x1 && o.y > R.y0 && o.y < R.y1;
    const keep = c.objs.filter(o => inYard(o) && (o.ufo || o.spr === ENV.cave) && o.rect);   // a crashed UFO / cave that an old save has inside the compound keeps its own collider
    c.spawns = (c.spawns || []).filter(d => d.fq || !inYard(d)); c.inter = c.inter.filter(i => i.fq || !inYard(i));   // nobody spawns inside the walls or the yard
    c.objs = c.objs.filter(o => !o.fq && !((o.k === 'prop' || o.k === 'tuft' || o.k === 'decal' || o.k === 'tree') && inYard(o) && !o.mark && !o.ufo && o.spr !== (ENV.cave)));
    c.trees = (c.trees || []).filter(t => !inYard(t));
    for (const o of keep) sRect(c, o.x + o.rect[0], o.y + o.rect[1], o.rect[2], o.rect[3]);
    c.inter = c.inter.filter(i => !i.fq); c.lights = c.lights.filter(l => !l.fq); c.spawns = c.spawns.filter(d => !d.fq);
    c.chimneys = (c.chimneys || []).filter(k => !k.fq); c.fires = (c.fires || []).filter(k => !k.fq);
    // yard apron in three slices (each small enough to be culled like a house)
    ap.forEach((sl, i) => { const x = cx + (i - 1) * sl.w; if (inC(x, cy)) c.objs.push({ k: 'decal', spr: sl, x, y: cy, shadow: 0, tall: 320, fq: 1 }); });
    // the three buildings (drawn through the "bld" path: anchor = bottom-centre of each footprint)
    for (const P of FAC.parts) {
      const px = cx + P.x, spr = FAC.part(P.id);
      if (inC(px, cy - 4)) c.objs.push({ k: 'bld', b: { x: px, y: cy, h: 0 }, spr, x: px, y: cy, shadow: 0, tall: Math.max(P.w / 2 + 40, spr.top) + 20, fq: 1 });
      sRect(c, px - P.w / 2, cy - P.d, P.w, P.d - 2);
    }
    // sliding gate leaves in front of the opening
    const lv = FAC.leaves(); for (let i = leafObjs.length - 1; i >= 0; i--) if (leafObjs[i].cid === c) leafObjs.splice(i, 1);
    [-1, 1].forEach((sd, i) => { const x0 = gx + sd * FAC.GW / 4; if (!inC(gx, cy)) return; const o = { k: 'prop', spr: lv[i], x: x0, y: cy + 0.8, x0, sd, shadow: 0, tall: 120, fq: 1, cid: c }; c.objs.push(o); leafObjs.push(o); });
    const prop = (spr, x, y, o = {}) => { if (!spr || roadDist(x, y) < ROAD_HW + 8) return; if (o.r) sRect(c, x - o.r, y - o.r * 0.7, o.r * 2, o.r * 1.2); if (o.rect) sRect(c, x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]); if (!inC(x, y)) return; c.objs.push(Object.assign({ k: 'prop', spr, x, y, shadow: spr.w * 0.38, fq: 1 }, o)); };
    const J = ENV.junk || {}, B = ENV.bushes || [], CR = ENV.cars || {};
    // front fence with a wide opening, brick gate posts and a sign
    for (const [x0, x1] of [[-490, -210], [230, 490]]) for (let x = x0, i = 0; x < x1; x += 80, i++) { const spr = FAC.fence(i + (x0 > 0 ? 1 : 0)); prop(spr, cx + x, cy + 258, { shadow: 0, rect: [0, -3, Math.min(80, x1 - x), 4] }); }
    prop(ENV.gatePost, cx - 214, cy + 262, { r: 6 }); prop(ENV.gatePost, cx + 234, cy + 262, { r: 6 }); prop(ENV.sign, cx + 262, cy + 284, { r: 3 });
    // lamp posts along the walkway, a burn barrel by the guards
    prop(ENV.lantern, gx - 84, cy + 70, { r: 3 }); prop(ENV.lantern, gx + 84, cy + 70, { r: 3 }); prop(ENV.lantern, gx - 84, cy + 200, { r: 3 }); prop(ENV.lantern, gx + 84, cy + 200, { r: 3 });
    prop(ENV.barrelFire || ENV.barrel, gx - 118, cy + 44, { r: 6 });
    if (inC(gx - 118, cy + 30)) c.fires.push({ x: gx - 118, y: cy + 30, s: 0.5, barrel: 1, fq: 1 });
    // dock side: pallets, crates, a pickup; boiler side: tyres, scrap, drums, a burnt car
    prop(ENV.fcPallets, cx + 286, cy + 34, { rect: [-20, -6, 40, 8], shadow: 20 }); prop(ENV.fcPallets, cx + 330, cy + 46, { rect: [-20, -6, 40, 8], shadow: 20 });
    prop(ENV.crate, cx + 372, cy + 30, { rect: [-8, -8, 16, 8] }); prop(ENV.crate2 || ENV.crate, cx + 386, cy + 48, { rect: [-8, -8, 16, 8] }); prop(J.cone, cx + 250, cy + 92, { r: 3 }); prop(J.cone, cx + 274, cy + 100, { r: 3 });
    prop(CR.pickup, cx + 340, cy + 170, { rot: -0.18, shadow: 34, rect: [-30, -12, 60, 16] });
    prop(ENV.barrelRed, cx - 196, cy + 26, { r: 6 }); prop(ENV.barrel, cx - 180, cy + 34, { r: 6 }); prop(ENV.barrel, cx - 206, cy + 42, { r: 6 }); prop(J.drum, cx - 240, cy + 56, { r: 6 });
    prop(J.tires, cx - 386, cy + 40, { r: 8 }); prop(J.scrap, cx - 338, cy + 74, {}); prop(J.planks, cx - 290, cy + 40, {}); prop(J.block, cx - 410, cy + 110, { r: 6 }); prop(J.block, cx - 396, cy + 122, { r: 6 });
    prop(CR.burnt, cx - 230, cy + 170, { rot: 0.22, flip: true, shadow: 34, rect: [-30, -12, 60, 16] });
    for (const [x, y] of [[-150, 120], [140, 210], [-300, 210], [420, 120], [-460, 60]]) prop(ENV.debris, cx + x, cy + y, { shadow: 0 });
    const rk = ENV.rocks || []; for (const [x, y, k] of [[-470, 160, 0], [470, 40, 2], [-90, 236, 1], [180, 244, 3]]) prop(rk[k], cx + x, cy + y, { r: 5 });
    // vegetation reclaiming the corners
    for (const [x, y, k] of [[-470, 0, 0], [470, 4, 2], [-440, 236, 3], [452, 232, 1], [-388, -8, 4], [394, -10, 0], [-120, 250, 2], [120, 252, 4]]) prop(B[k % Math.max(1, B.length)], cx + x, cy + y, { r: 8 });
    // lights
    const L = (x, y, rad, col, k, o) => { if (inC(x, y)) c.lights.push(Object.assign({ x, y, rad, col, k, fq: 1 }, o || {})); };
    for (const sd of [-1, 1]) L(gx + sd * (FAC.GW / 2 + 21), cy + 4, 150, [255, 200, 130], 0.9, { lamp: 1 });
    L(gx, cy + 16, 190, [255, 170, 90], 0.85, { lamp: 1 });
    L(cx - 191, cy + 14, 130, [255, 204, 130], 0.8, { win: { x: cx - 191, y: cy - 82 } }); L(cx + 113, cy + 14, 130, [255, 204, 130], 0.8, { win: { x: cx + 113, y: cy - 82 } });
    L(cx - 340, cy + 10, 100, [255, 204, 130], 0.7, { win: { x: cx - 340, y: cy - 50 } }); L(cx + 317, cy + 10, 120, [255, 180, 100], 0.85, { lamp: 1 });
    for (const [x, y] of [[gx - 84, cy + 56], [gx + 84, cy + 56], [gx - 84, cy + 186], [gx + 84, cy + 186]]) L(x, y, 120, [255, 214, 150], 0.8, { lamp: 1 });
    L(gx - 118, cy + 26, 110, [255, 130, 50], 0.9, { fire: 1 });
    // the gate itself + two guards by it
    if (inC(gx, cy + 16)) c.inter.push({ k: 'door', b: FB(s), x: gx, y: cy + 16, lab: 'enter', fq: 1 });
    const guard = (id, x, y, name, lines, dir, flip) => { if (inC(x, y)) c.spawns.push({ key: 'fqGuard' + id, x, y, kind: 'npc', talk: 'civ', id: 'fq_guard_' + id, name, gender: 'm', immortal: 1, fq: 'guard', lines, post: 1, dir0: dir, flip0: flip, wander: 0 }); };
    guard('A', gx - 74, cy + 34, ['Степан', 'Stepan'], ['fqGa1', 'fqGa2', 'fqGa3'], 'down', false);
    guard('B', gx + 74, cy + 34, ['Рустам', 'Rustam'], ['fqGb1', 'fqGb2', 'fqGb3'], 'down', false);
    // smoke: the boiler stack and the two hall chimneys
    for (const [x, y] of [[cx - 340, cy - 480], [cx - 170, cy - 368], [cx - 136, cy - 342]]) if (inC(x, y)) c.chimneys.push({ x, y, fq: 1 });
  }
  const _p2 = placeStage2;
  placeStage2 = function (c) { const r = _p2.apply(this, arguments); if (G.finalQ && G.finalQ.x != null) injectFactory(c); return r; };

  // ---------- the sliding gate: opens as the player walks up, closes again behind them ----------
  let gateK = 0, gateDir = 0;
  function gateTick(dt) {
    const s = siteOf(); if (!s || !leafObjs.length) return;
    let want = 0;
    if (G.scene === WORLD && G.player) { const p = G.player, gx = s.x + DOOR_DX; want = Math.abs(p.x - gx) < 150 && p.y > s.y - 20 && p.y < s.y + 150 ? 1 : 0; }
    else if (G.scene && G.scene.kind === 'factory') want = 1;
    const k0 = gateK; gateK = clamp(gateK + (want ? 1 : -1) * dt * 0.75, 0, 1);
    const d = Math.sign(gateK - k0); if (d && d !== gateDir && G.scene === WORLD) gateSound(d); gateDir = d;
    const e = gateK < 0.5 ? 2 * gateK * gateK : 1 - Math.pow(-2 * gateK + 2, 2) / 2;
    for (const o of leafObjs) o.x = o.x0 + o.sd * e * (FAC.GW / 2 - 3);
  }
  function gateSound(d) {
    const S = window.SND; if (!S || !S.ac || S.offline || (UI && UI.muted)) return;
    try { const w = S.ac.currentTime + 0.02, s = siteOf(), p = G.player, dist = Math.hypot(p.x - s.x - DOOR_DX, p.y - s.y), v = clamp(1 - dist / 420, 0, 1) * 0.55; if (v <= 0.02) return;
      const b = S.bus(w, v, 0, 0.25); S.burst(w, 1.25, 'lowpass', 260, 0.9, b, 0.7, 0.08); S.burst(w + 0.05, 1.1, 'bandpass', 1300, 6, b, 0.12, 0.2);
      S.tone('sawtooth', w, 1.2, d > 0 ? 62 : 70, d > 0 ? 74 : 58, b, 0.07, 0.15); S.burst(w + 1.2, 0.18, 'lowpass', 500, 1, b, 0.9, 0.004); } catch (e) {}
  }

  // ---------- the interior ----------
  const IW = 960, IH = 640, IBW = 86, DG = 56;
  function buildFactory(b) {
    const S = mkScene('factory', 'factory', IW, IH); S.b = b;
    const T1 = 12;
    scSolidRect(S, 0, 0, IW, IBW + 6); scSolidRect(S, 0, 0, T1, IH); scSolidRect(S, IW - T1, 0, T1, IH); scSolidRect(S, 0, IH - T1, IW / 2 - DG, T1); scSolidRect(S, IW / 2 + DG, IH - T1, IW / 2 - DG, T1);
    S.exit = { x: IW / 2, y: IH - 26 }; S.inter.push({ k: 'exit', x: IW / 2, y: IH - 12, lab: 'exit' });
    S.amb = () => { const n = nightK(); return [lerp(0.52, 0.27, n), lerp(0.49, 0.26, n), lerp(0.47, 0.3, n)]; };
    S.theme = 'factory'; S.ground = FAC.hall(IW, IH, IBW, DG);
    const P = (spr, x, y, o) => spr ? scProp(S, spr, x, y, o || {}) : null, dec = (spr, x, y) => spr && scProp(S, spr, x, y, { k: 'decal', shadow: 0 });
    const J = ENV.junk || {}, LT = (x, y, rad, col, k, o) => S.lights.push(Object.assign({ x, y, rad, col, k }, o || {}));
    // the leader's dais at the back centre, at the end of the painted walkway
    dec(ENV.fcDais, IW / 2, 214); P(ENV.fcRail, IW / 2, 152, { shadow: 0 }); scSolidRect(S, IW / 2 - 90, 136, 180, 14);
    dec(ENV.fcRing, IW / 2, 198); LT(IW / 2, 186, 90, [255, 214, 140], 0.55, { lamp: 1 });
    P(ENV.fcSupplies, IW / 2 - 70, 176, { rect: [-20, -6, 40, 8], shadow: 18 }); P(ENV.barrel, IW / 2 + 70, 178, { r: 7 });
    // the big fire to the left of the walkway: logs to sit on, a cooking pot
    const FX = 368, FY = 262;
    dec(ENV.rugRound, FX, FY + 6); dec(ENV.firepit, FX, FY);
    P(ENV.log, FX - 50, FY + 2, { shadow: 12 }); P(ENV.logShort || ENV.log, FX + 2, FY + 44, { shadow: 10 }); P(ENV.log, FX + 44, FY - 22, { shadow: 12 });
    P(ENV.fcTripod, FX, FY + 1, { shadow: 0 });
    scSolidRect(S, FX - 12, FY - 8, 24, 12);
    S.fires.push({ x: FX, y: FY - 4, s: 1.5 });
    LT(FX, FY - 16, 300, [255, 150, 62], 1.15, { fire: 1 });
    // a burn barrel on the right side of the walkway warms the sleeping corner
    P(ENV.barrelFire || ENV.barrel, 618, 268, { r: 7 }); S.fires.push({ x: 618, y: 254, s: 0.6, barrel: 1 }); LT(618, 250, 150, [255, 140, 60], 0.85, { fire: 1 });
    // steel columns holding the roof
    for (const [x, y] of [[236, 236], [724, 236], [236, 446], [724, 446]]) P(ENV.fcColumn, x, y, { rect: [-7, -4, 14, 6], shadow: 9 });
    // machines in the marked work area (left)
    P(ENV.fcConveyor, 150, 146, { rect: [-60, -8, 120, 10], shadow: 40 });
    P(ENV.fcPress, 70, 262, { rect: [-24, -6, 48, 8], shadow: 24 });
    P(ENV.fcLathe, 160, 350, { rect: [-34, -6, 68, 8], shadow: 30 });
    P(ENV.workbench, 70, 372, { rect: [-20, -8, 40, 10] }); P(ENV.fcPallets, 280, 146, { rect: [-20, -6, 40, 8], shadow: 20 });
    P(ENV.toolrack, 110, IBW + 10, { rect: [-16, -6, 32, 8] }); P(ENV.shelf, 220, IBW + 10, { rect: [-20, -6, 40, 8] }); P(ENV.cabinet || ENV.shelf, 330, IBW + 10, { rect: [-14, -6, 28, 8] });
    // living corner (right): cots, sleeping bags, supplies, a table
    for (const y of [150, 210, 270]) P(ENV.cot, 916, y, { rect: [-10, -14, 20, 16] });
    const BG = ENV.fcBags || []; [[790, 326], [852, 352], [800, 392], [690, 140]].forEach(([x, y], i) => dec(BG[i % BG.length], x, y));
    P(J.mattress, 610, 140, { shadow: 0 }); P(ENV.shelf, 700, IBW + 10, { rect: [-20, -6, 40, 8] }); P(ENV.shelf, 790, IBW + 10, { rect: [-20, -6, 40, 8] });
    P(ENV.fcSupplies, 904, 428, { rect: [-20, -6, 40, 8], shadow: 18 }); P(ENV.fcSupplies, 904, 500, { rect: [-20, -6, 40, 8], shadow: 18 });
    P(ENV.table, 690, 470, { rect: [-20, -8, 40, 10] }); P(ENV.chair, 662, 478, { rect: [-5, -4, 10, 5] }); P(ENV.chair, 718, 478, { rect: [-5, -4, 10, 5] });
    // by the front wall: pallets, crates, barrels, tyres, a generator
    P(ENV.fcPallets, 110, 540, { rect: [-20, -6, 40, 8], shadow: 20 }); P(ENV.crate, 44, 596, { rect: [-8, -8, 16, 8] }); P(ENV.crate2 || ENV.crate, 70, 602, { rect: [-8, -8, 16, 8] }); P(J.tires, 170, 600, { r: 8 });
    P(ENV.barrelRed, 900, 590, { r: 7 }); P(ENV.barrel, 876, 598, { r: 7 }); P(ENV.crate, 830, 600, { rect: [-8, -8, 16, 8] }); P(ENV.generator, 640, 592, { rect: [-14, -6, 28, 8] });
    P(ENV.fcPallets, 300, 590, { rect: [-20, -6, 40, 8], shadow: 20 });
    // pendant lamps with pools of warm light
    for (const [x, y] of [[150, 220], [810, 220], [592, 372], [300, 520], [660, 540]]) { P(ENV.fcPendant, x, y, { shadow: 0 }); LT(x, y - 6, 150, [255, 214, 150], 0.72, { lamp: 1 }); }
    // cold daylight from the tall back windows
    LT(IW / 2, IH / 2, 640, [225, 214, 190], 0.45, { lamp: 1 });
    S.windows = [0.12, 0.34, 0.66, 0.88].map(k => ({ x: IW * k, y: 30 }));
    // people: the leader on the dais, two at the fire, three about the hall
    const npc = (key, x, y, name, g, o) => S.spawns.push(Object.assign({ key, x, y, kind: 'npc', talk: 'civ', id: 'fq_' + name[1], name, gender: g, immortal: 1, fq: 'civ', wander: 0 }, o));
    npc('fqLeader', IW / 2, 198, [T0('ru', 'fqMain'), T0('en', 'fqMain')], 'm', { fq: 'main', post: 1, dir0: 'down', lineK: 'fqAfter' });
    npc('survivorB', FX - 50, FY - 2, ['Лена', 'Lena'], 'f', { sit: 1, post: 1, dir0: 'side', flip0: false, lineK: 'fqL1' });
    npc('survivorA', FX + 2, FY + 40, ['Миша', 'Misha'], 'm', { sit: 1, post: 1, dir0: 'up', lineK: 'fqL2' });
    npc('trader', 690, 440, ['Тимур', 'Timur'], 'm', { wander: 30, lineK: 'fqL4' });
    npc('civilian', 840, 300, ['Оля', 'Olya'], 'f', { wander: 24, lineK: 'fqL3' });
    npc('playerF', 110, 430, ['Вера', 'Vera'], 'f', { wander: 30, lineK: 'fqL5' });
    return S;
  }
  const _bh = buildHouse;
  buildHouse = function (b) { return b && b.factory ? buildFactory(b) : _bh.apply(this, arguments); };

  // ---------- people: peaceful, invulnerable; the ones at their post face the player when they come close ----------
  CHARS.fqLeader = { type: 'h', sex: 'm', hidden: true, attacks: false, name: ['Лидер выживших', 'Survivor leader'], c: { skin: '#d8a07a', hair: '#8a8480', beard: '#b0aaa2', style: 'coat', top: '#7a2c24', top2: '#4a1a16', sleeve: '#7a2c24', pants: '#2e2a28', boots: '#2a1e16', hat: 'none', strap: '#c8a040' } };
  for (const id of ['A', 'B']) CHARS['fqGuard' + id] = { type: 'h', sex: 'm', hidden: true, attacks: false, items: ['rifle'], hold: 'rifle', name: ['Часовой', 'Guard'],
    c: id === 'A' ? { skin: '#d4a07a', hair: '#2a2218', beard: '#3a2a1c', style: 'vest', top: '#5a5a48', vest: '#3a4a32', sleeve: '#5a5a48', pants: '#3a3a32', boots: '#2a2a20', hat: 'cap', hatCol: '#3a4a30', weapon: 'rifle' }
      : { skin: '#c08a64', hair: '#1a1410', style: 'jacket', top: '#4a4a52', sleeve: '#4a4a52', pants: '#33363c', boots: '#22201c', hat: 'beanie', hatCol: '#7a3a2a', weapon: 'rifle' } };
  const _ua = updateAlly;
  updateAlly = function (e, dt, p) {
    if (!e || !e.fq || !e.post) return _ua.apply(this, arguments);
    e.stance = null; e._tgt = null; e.hit = 0; e.down = false; e.vx = 0; e.vy = 0;
    if (e.hx == null) { e.hx = e.x; e.hy = e.y; } e.x = e.hx; e.y = e.hy;
    e.anim = e.sit ? 'sit' : 'idle'; e.at = (e.at || 0) + dt * 4;
    const dx = p ? p.x - e.x : 0, dy = p ? p.y - e.y : 0, d = Math.hypot(dx, dy);
    if (p && d < 120 && !e.sit) { if (Math.abs(dx) > Math.abs(dy) * 1.2) { e.dir = 'side'; e.flip = dx < 0; } else e.dir = dy > 0 ? 'down' : 'up'; }
    else { e.dir = e.dir0 || 'down'; e.flip = !!e.flip0; }
  };
  const _hurt = hurtAlly; hurtAlly = function (e) { if (e && e.immortal) return; return _hurt.apply(this, arguments); };
  const _ka = knockAlly; knockAlly = function (e) { if (e && e.immortal) { e.down = false; e.dead = false; e.hp = e.maxHp || 45; return; } return _ka.apply(this, arguments); };
  const _tc = talkCiv;
  talkCiv = function (e) {
    if (!e || !e.fq) return _tc.apply(this, arguments);
    ev('talk'); const nm = NM({ ru: e.name[0], en: e.name[1] }), close = [{ t: T('close'), f: () => {} }];
    if (e.fq === 'main') {
      if (active()) { if (typeof FQC !== 'undefined' && FQC.play) FQC.play(nm, () => finishQuest(), () => afterCine()); else { UI.dialog(nm, T('fqFinal'), close, e.key); finishQuest(); afterCine(); } }
      else if (G.finalQ && G.finalQ.step === 2 && !G.finalQ.gift) { UI.dialog(nm, T('fqGiftLate'), close, e.key); giveGift(); }
      else UI.dialog(nm, T('fqAfter'), close, e.key);
    } else if (e.lines) { let k; do k = e.lines[Math.floor(Math.random() * e.lines.length)]; while (e.lines.length > 1 && k === e._lastLine); e._lastLine = k; UI.dialog(nm, T(k), close, e.key); }
    else UI.dialog(nm, T(e.lineK || 'fqL1'), close, e.key);
  };
  // the quest is done once the cinematic text has been read (saved at once); rewards are shown when the player is back in the game
  function finishQuest() {
    if (!active()) return;
    G.finalQ = Object.assign({}, G.finalQ, { step: 2, xp: 1 });   // xp: +150 is still owed (given when the player is back in the game)
    giveGift(true);
    UI.refresh(); if (typeof saveNow === 'function') saveNow();
  }
  function payXP() { if (G.finalQ && G.finalQ.xp) { G.finalQ = Object.assign({}, G.finalQ); delete G.finalQ.xp; if (typeof gainXP === 'function') gainXP(150); UI.refresh(); if (typeof saveNow === 'function') saveNow(); } }
  function afterCine() {
    payXP();
    UI.toast('✔ ' + T('fqDoneT') + ': ' + T('fqTitle') + '  +150 XP', 'gold'); ev('quest');
    setTimeout0(1.4, () => UI.toast('🎁 ' + T('fqGiftT') + ': ' + NM(ITEMS.emberlamp), 'gold'));
  }
  function giveGift(quiet) {
    if (!G.finalQ || G.finalQ.gift) return;
    G.finalQ = Object.assign({}, G.finalQ, { gift: 1 });
    if (!invAdd('emberlamp', 1) && G.player) dropItem('emberlamp', 1, G.player.x + 10, G.player.y + 8);
    if (!quiet) UI.toast('🎁 ' + T('fqGiftT') + ': ' + NM(ITEMS.emberlamp), 'gold');
    UI.refresh(); if (typeof saveNow === 'function') saveNow();
  }

  // ---------- the keepsake: Igor's warm lantern (a light that never runs out; works like the flashlight, carried or held) ----------
  if (typeof ITEMS !== 'undefined') ITEMS.emberlamp = { r: 3, p: 0, ru: 'Тёплый фонарь Игоря', rau: 'Тёплый фонарь Игоря', en: 'Igor’s warm lantern', dru: 'Подарок лидера с завода. Светит ночью и в пещерах, батарейки не нужны.', den: 'A gift from the factory leader. Lights the way at night and in caves, no batteries needed.', tool: 1 };
  if (typeof ICON_DRAW !== 'undefined') ICON_DRAW.emberlamp = (X) => {
    D.line(X, [[11, 9], [16, 3], [21, 9]], '#2c3338', 1.4); D.ell(X, 16, 3, 1.6, 1.6, null, '#2c3338', 0.9);
    D.rr(X, 10, 8, 12, 3, 1, '#7a5a2a', OUT, 0.8);
    X.save(); X.shadowColor = '#ffb040'; X.shadowBlur = 8; D.rr(X, 11, 11, 10, 13, 2, '#ffcf6a', OUT, 0.9); X.restore();
    D.blob(X, [[14, 21], [16, 14], [18, 21]], '#fff2b0', null); D.ell(X, 16, 20.5, 2.4, 1.6, '#ff9a30', null);
    for (const x of [11.4, 20.6]) D.line(X, [[x, 11], [x, 24]], '#5a3e1a', 1.1);
    D.rr(X, 9.5, 24, 13, 3.4, 1, '#7a5a2a', OUT, 0.8); D.line(X, [[12, 25.4], [20, 25.4]], '#c8a040', 0.6);
  };
  if (typeof packHasLight === 'function') { const _h = packHasLight; packHasLight = function () { return _h() || (typeof invHas === 'function' && invHas('emberlamp')); }; }
  if (typeof packHeldLight === 'function') { const _hl = packHeldLight; packHeldLight = function () { if (_hl()) return true; const id = typeof heldId === 'function' ? heldId() : null; return id === 'emberlamp'; }; }

  // ---------- music: a calm warm theme at the factory (inside, and fading in across the yard) ----------
  function musK() {
    if (!G.started || !G.player || !G.finalQ) return 0;
    if (G.scene && G.scene.kind === 'factory') return 1;
    const s = siteOf(); if (G.scene !== WORLD || !s) return 0;
    const d = Math.hypot(G.player.x - s.x - DOOR_DX, G.player.y - s.y - 60); return clamp(1 - (d - 120) / 560, 0, 1) * 0.75;
  }
  if (typeof SoundEngine === 'function') {
    const SP = SoundEngine.prototype, _amb = SP.ambience, _sch = SP.scheduleAmbient;
    SP.ambience = function (a, t) { this.fqK = musK(); if (G.scene && G.scene.kind === 'factory' && a) a = Object.assign({}, a, { inside: 0, rain: 0, wind: 0.1 }); return _amb.call(this, a, t); };
    SP.scheduleAmbient = function (t0, t1, ambAt) {
      const k = this.fqK || 0;
      if (k > 0.25) this.ambUntilMusic = Math.max(this.ambUntilMusic || 0, Math.ceil(t1 / 8) + 1); // the usual night chords rest while the factory theme plays
      const r = _sch.call(this, t0, t1, ambAt);
      if (k > 0.02 && !this.offline) try { factoryMusic(this, t0, t1, k); } catch (e) {}
      return r;
    };
  }
  // D major, slow: Dmaj9 – Bm7 – Gmaj7 – Asus4; soft pads, a low root, a few music-box notes from the pentatonic scale
  const PROG = [[146.8, 185, 220, 277.2, 329.6], [123.5, 146.8, 185, 220], [98, 123.5, 146.8, 185, 246.9], [110, 146.8, 164.8, 220]];
  const PENT = [587.3, 659.3, 740, 880, 987.8, 1174.7];
  function factoryMusic(S, t0, t1, k) {
    const bar = 5.2; if (!S.fqBar || S.fqBar < t0 - bar) S.fqBar = Math.ceil(t0 * 2) / 2 + 0.1;
    while (S.fqBar < t1) {
      const w = S.fqBar, i = Math.floor(w / bar) % 4, ch = PROG[(i + 4) % 4], r = S.r;
      for (const f of ch) { S.tone('sine', w, bar + 1.8, f, f, S.mus, 0.2 * k, 1.6); S.tone('triangle', w + 0.05, bar + 1.2, f * 2, f * 2, S.mus, 0.035 * k, 1.9); }
      S.tone('sine', w, bar * 0.9, ch[0] / 2, ch[0] / 2, S.mus, 0.32 * k, 0.4);
      for (let n = 0; n < 6; n++) if (r() < 0.55) { const f = PENT[Math.floor(r() * PENT.length)], tt = w + 0.4 + n * 0.8 + r() * 0.08; S.tone('triangle', tt, 1.8, f, f, S.mus, 0.16 * k, 0.006); S.tone('sine', tt, 1.1, f * 2, f * 2, S.mus, 0.04 * k, 0.004); }
      S.fqBar += bar;
    }
  }

  // ---------- per-frame: gate (ticked with the simulation) ----------
  const _upd = update;
  update = function (dt) { const r = _upd.apply(this, arguments); try { gateTick(clamp(dt || 0, 0, 0.1)); } catch (e) {} return r; };

  // ---------- save ----------
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); if (G.finalQ) s.finalQ = G.finalQ; return s; };
  applySave = function (s) { G.finalQ = (s && s.finalQ) || null; leafObjs.length = 0; return _apply(s); };
  newGame = function (seed) { G.finalQ = null; leafObjs.length = 0; return _new(seed); };

  // ---------- debug: FQ.audit() walks the compound on the 4 px collision grid ----------
  // reports (1) blocked cells that no factory collider explains (= invisible walls), (2) objects left over from the base chunk,
  // (3) whether the gate front / the leader can be reached on foot, by horse and by car, and the walkable cells cut off from the gate.
  function audit(s) {
    s = s || siteOf(); if (!s) return { error: 'no site' };
    const R = yardRect(s), gx = s.x + DOOR_DX, out = { blocked: [], leftovers: [], water: 0, pockets: 0, reach: {}, interior: {} };
    const cols = [], seen = new Set();
    for (let i = Math.floor(R.x0 / CS); i <= Math.floor(R.x1 / CS); i++) for (let j = Math.floor(R.y0 / CS); j <= Math.floor(R.y1 / CS); j++) {
      const c = ensureChunk(i, j); if (seen.has(c)) continue; seen.add(c);
      for (const r of (c.fqCol || [])) cols.push(r);
      for (const o of c.objs.concat(c.trees || [])) if (!o.fq && o.x > R.x0 && o.x < R.x1 && o.y > R.y0 && o.y < R.y1 && !(o.k === 'decal' && o.mark)) out.leftovers.push([o.k, Math.round(o.x), Math.round(o.y), o.ufo ? 'ufo' : o.spr === ENV.cave ? 'cave' : o.portal ? 'portal' : o.chestId ? 'chest' : '']);
    }
    const explained = (x, y) => { for (const r of cols) if (x >= r[0] - CELL && x <= r[0] + r[2] + CELL && y >= r[1] - CELL && y <= r[1] + r[3] + CELL) return true; return false; };
    const gw = Math.ceil((R.x1 - R.x0) / CELL), gh = Math.ceil((R.y1 - R.y0) / CELL), at = (a, b) => [R.x0 + a * CELL + CELL / 2, R.y0 + b * CELL + CELL / 2];
    const foot = new Uint8Array(gw * gh), car = new Uint8Array(gw * gh);
    for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) {
      const [x, y] = at(a, b), w = worldSolid(x, y);
      if (w) { const cc = chunkAt(x, y), v = cc.solid[Math.floor((y - cc.y) / CELL) * CG + Math.floor((x - cc.x) / CELL)]; if (v === 2) out.water++; else if (!explained(x, y)) out.blocked.push([Math.round(x), Math.round(y)]); }
      foot[b * gw + a] = boxFree(x, y) ? 1 : 0; car[b * gw + a] = carFree(x, y) ? 1 : 0;
    }
    const flood = (ok, sx, sy) => { const seen = new Uint8Array(gw * gh), q = []; const a0 = Math.floor((sx - R.x0) / CELL), b0 = Math.floor((sy - R.y0) / CELL); if (!ok[b0 * gw + a0]) return seen; seen[b0 * gw + a0] = 1; q.push(b0 * gw + a0);
      while (q.length) { const k = q.pop(), a = k % gw, b = (k / gw) | 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= gw || nb >= gh) continue; const nk = nb * gw + na; if (!seen[nk] && ok[nk]) { seen[nk] = 1; q.push(nk); } } } return seen; };
    const reachAt = (m, x, y) => { const a = Math.floor((x - R.x0) / CELL), b = Math.floor((y - R.y0) / CELL); return !!m[b * gw + a]; };
    const sx = gx, sy = s.y + 290;    // just outside the fence, in front of the opening
    const mf = flood(foot, sx, sy), mc = flood(car, sx, sy);
    out.reach = { footGateFront: reachAt(mf, gx, s.y + 22), carGateFront: reachAt(mc, gx, s.y + 36), footDoor: reachAt(mf, gx, s.y + 16), startFoot: reachAt(foot, sx, sy), startCar: reachAt(car, sx, sy) };
    for (const [nm, x, y] of [['guardA', gx - 74, s.y + 50], ['guardB', gx + 74, s.y + 50], ['fireBarrel', gx - 118, s.y + 60], ['dockEast', s.x + 330, s.y + 100], ['boilerWest', s.x - 330, s.y + 100], ['yardWest', s.x - 450, s.y + 150], ['yardEast', s.x + 450, s.y + 150]]) out.reach[nm] = reachAt(mf, x, y);
    for (let k = 0; k < gw * gh; k++) { if (foot[k] && !mf[k]) { const a = k % gw, b = (k / gw) | 0, [x, y] = at(a, b); if (y > s.y + 4 && x > R.x0 + 8 && x < R.x1 - 8 && y < R.y1 - 4) out.pockets++; } }
    try { const S = buildFactory(FB(s)), IWd = S.w, IHd = S.h, gw2 = S.gw, gh2 = S.gh, ok = new Uint8Array(gw2 * gh2);
      for (let b = 0; b < gh2; b++) for (let a = 0; a < gw2; a++) { const x = a * CELL + 2, y = b * CELL + 2; ok[b * gw2 + a] = [[-4, -2], [4, -2], [-4, 2], [4, 2]].every(([dx, dy]) => !sceneSolidAt(S, x + dx, y + dy)) ? 1 : 0; }
      const seenI = new Uint8Array(gw2 * gh2), q = [], st = Math.floor((IHd - 30) / CELL) * gw2 + Math.floor((IWd / 2) / CELL); if (ok[st]) { seenI[st] = 1; q.push(st); }
      while (q.length) { const k = q.pop(), a = k % gw2, b = (k / gw2) | 0; for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const na = a + da, nb = b + db; if (na < 0 || nb < 0 || na >= gw2 || nb >= gh2) continue; const nk = nb * gw2 + na; if (!seenI[nk] && ok[nk]) { seenI[nk] = 1; q.push(nk); } } }
      const R2 = (x, y) => !!seenI[Math.floor(y / CELL) * gw2 + Math.floor(x / CELL)];
      out.interior = { exit: !!ok[st], leaderFront: R2(IWd / 2, 232), leaderFrontL: R2(IWd / 2 - 40, 232), fire: R2(368, 300), lena: R2(318, 290), sleepers: R2(700, 400), cells: seenI.reduce((n, v) => n + v, 0), free: ok.reduce((n, v) => n + v, 0) };
    } catch (e) { out.interior = { error: String(e) }; }
    out.nBlocked = out.blocked.length; out.blocked = out.blocked.slice(0, 40);
    return out;
  }
  window.FQ = { audit, finishQuest, giveGift, musK, findSite, siteFree, gate: () => gateK };
})();
