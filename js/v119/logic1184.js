'use strict';
// ===== v1.18.4: client playtest fixes, part 2 =====
// 1. UFOs as common as caves, at most one map piece per UFO, a play-time gap between pieces
// 2. difficulty picked at a new game: Normal / Hard (more monsters)
// 3. alien lab: a way back to the surface at any time; after death you wake up next to the portal; compass points to the portal
// 4. horses and cars: more of them in the world (two near the start), none are pulled away
// 6. a stray dog always follows you for food (see logic119.js)
// 7. ordinary villagers can be killed by monsters; quest people and traders are only knocked down
(function () {
  const now = () => (typeof nowMin === 'function' ? nowMin() : G.day * 1440 + G.time);

  // ---------------------------------------------------------------- real play time (for map-piece pacing)
  const _upd = update;
  update = function (dt, inp) {
    _upd(dt, inp);
    if (G.started && !G.dead && !G.paused && !G.uiOpen && !G.adPause) G.playS = (G.playS || 0) + dt;
  };

  // ---------------------------------------------------------------- 1. UFOs
  // was (v1.18.3): 3 UFOs per world (1100–3200 px from the start); 60 % per alien + pity; crew back in 12 game hours.
  // now: + one UFO in every 2×2-chunk block (1024 px) where it fits, like the cave lattice; each UFO gives at most ONE piece,
  // a piece needs ≥ 5 min of play since the previous one, per-kill chance 22 %, a squad that yields nothing 3 times in a row → the next squad pays.
  const UFO_N = 2, UFO_P = 0.22, UFO_GAP = 300, UFO_PITY = 3;
  const UC = new Map();
  function s2all() { try { return stage2Sites(); } catch (e) { return null; } }
  function ufoLandOK(x, y) {
    if (typeof swampNear === 'function' && swampNear(x, y, 50)) return false;
    for (const [dx, dy] of [[0, 0], [0, 50], [0, -60], [60, 0], [-60, 0]]) if (waterV(x + dx, y + dy) > -0.05) return false;
    if (roadDist(x, y) < ROAD_HW + 80) return false;
    if (villageBlock(x, y, 60)) return false;
    if (siteBlock(x, y, 160)) return false;
    if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 900) return false;
    if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 420) return false;
    if (WG.home && inHomeArea(x, y, 420)) return false;
    if (buildingNear(x, y, 150)) return false;
    const S = s2all();
    if (S) for (const k of ['ufos', 'battles', 'military', 'robots', 'cars', 'horses']) for (const p of S[k] || []) if (Math.hypot(p.x - x, p.y - y) < 420) return false;
    return true;
  }
  function ufoAt(cx, cy) {
    const key = cx + ',' + cy; if (UC.has(key)) return UC.get(key);
    const n = UFO_N, gx = Math.floor(cx / n), gy = Math.floor(cy / n);
    const off = (hsh(gx, gy, 61) * n * n) | 0; let best = null;
    for (let t = 0; t < n * n; t++) {
      const idx = (t + off) % (n * n), ax = gx * n + idx % n, ay = gy * n + ((idx / n) | 0);
      const x = Math.round((ax + 0.5) * CS + (hsh(ax, ay, 62) - 0.5) * 260), y = Math.round((ay + 0.5) * CS + (hsh(ax, ay, 63) - 0.5) * 260);
      if (ufoLandOK(x, y)) { best = { ax, ay, x, y }; break; }
    }
    const r = best && best.ax === cx && best.ay === cy ? { x: best.x, y: best.y, sq: 'ufo' + best.x + '_' + best.y, proc: 1 } : null;
    UC.set(key, r); return r;
  }
  window.ufoAt119 = ufoAt;
  const sqOf = (id) => String(id).replace(/_\d+$/, '');
  function ufosNear(x, y, rad) {
    const out = [], c0 = Math.floor((x - rad) / CS), c1 = Math.floor((x + rad) / CS), r0 = Math.floor((y - rad) / CS), r1 = Math.floor((y + rad) / CS);
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) { const u = ufoAt(i, j); if (u && Math.hypot(u.x - x, u.y - y) < rad) out.push(u); }
    return out;
  }
  window.ufosNear119 = ufosNear;
  const _ps = placeStage2;
  placeStage2 = function (c) {
    _ps(c);
    const u = c && WG.spawn ? ufoAt(c.cx, c.cy) : null;
    if (!u || (c.objs || []).some(o => o.ufo119)) return;
    if (ENV.ufo) c.objs.push({ k: 'prop', spr: ENV.ufo, x: u.x, y: u.y, shadow: 28, rect: [-28, -10, 56, 16], ufo: 1, ufo119: 1 });
    clearGround(u.x, u.y, 70, 50, c);
    c.lights = c.lights || []; c.lights.push({ x: u.x, y: u.y - 8, rad: 90, col: [120, 255, 180], k: 0.6 });
    const kinds = ['alien', 'alien2', 'alien3'];
    for (let k = 0; k < 3; k++) c.spawns.push({ key: kinds[k], x: u.x + (k - 1) * 28, y: u.y + 26 + (k % 2) * 10, kind: 'enemy', wander: 40, id: u.sq + '_' + k, guardUfo: 1 });
  };
  alienDrop = function (e) {
    if (!e || !e.def || !e.def.alien || e.def.boss || e.key === 'alienBoss') return;
    if (G.scene !== WORLD || !/^ufo/.test(String(e.id || ''))) return; // only UFO crews carry pieces
    if (G.alienStory && (G.alienStory.done || mapCount() >= MAP_N)) return;
    G.ufoGave = G.ufoGave || {};
    const sq = sqOf(e.id); if (G.ufoGave[sq]) return;
    const last = !G.ents.some(o => o !== e && !o.dead && o.kind === 'enemy' && o.id && sqOf(o.id) === sq);
    const ready = (G.playS || 0) - (G.ufoLastS == null ? -1e9 : G.ufoLastS) >= UFO_GAP;
    if (!ready) return; // too soon after the previous piece: this squad keeps its piece for later
    const pity = last && (G.ufoDry || 0) >= UFO_PITY;
    if (pity || Math.random() < UFO_P) {
      G.ufoGave[sq] = 1; G.ufoLastS = G.playS || 0; G.ufoDry = 0;
      if (grantMapPiece() && G.floats) G.floats.push({ x: e.x, y: e.y - 30, txt: '🗺', col: '#9fffc4', life: 1.6 });
    } else if (last) G.ufoDry = (G.ufoDry || 0) + 1;
  };
  // map: the 3 story UFOs (always) + nearby/explored ones; a UFO that already gave its piece is not marked
  const _poi = mapPoi;
  mapPoi = function (wx, wy, rad, all) {
    let out = _poi(wx, wy, rad, all);
    try {
      const gave = G.ufoGave || {}, S = s2all();
      out = out.filter(p => !(p.k === 'ufo' && gave['ufo' + Math.round(p.x)]));
      const want = !(G.alienStory && G.alienStory.done) && mapCount() < MAP_N;
      if (want && S) {
        const seen = (x, y) => mapHas(Math.floor(x / CS), Math.floor(y / CS));
        for (const u of ufosNear(wx, wy, Math.min(rad, all ? 9000 : rad))) if (!gave[u.sq] && (all ? seen(u.x, u.y) : true)) out.push({ k: 'ufo', x: u.x, y: u.y });
      }
    } catch (e) {}
    return out;
  };

  // ---------------------------------------------------------------- 2. difficulty: Normal / Hard
  // hard: every monster spot of a chunk gets a second monster (x2, was 70 %), night roamers come twice as often; prices, HP, bosses unchanged
  const isHard = () => G.diff === 'hard';
  window.isHard119 = isHard;
  const _ts = threatSpawn;
  threatSpawn = function (e, d) {
    const r = _ts(e, d);
    try {
      if (isHard() && d && e && e.kind === 'enemy' && !d.extra && !d.h119 && !e.wave && !e.guardUfo && !d.guardUfo && !d.guard && !(e.def && e.def.boss) && G.scene === WORLD) {
        const id = d.id + 'h';
        if (!deadRecent(id) && !G.ents.some(o => o.id === id) && G.ents.reduce((n, o) => n + (o.kind === 'enemy' && !o.dead ? 1 : 0), 0) < ((typeof MOBILE !== 'undefined' && MOBILE) ? 26 : 40)) {   // Hard: every monster spot gets a second monster (x2), with a cap on live enemies for phones
          for (const [ox, oy] of [[26, 10], [-24, 12], [8, -22], [-10, 24]]) {
            const x = e.hx + ox, y = e.hy + oy; if (solidAt(x, y)) continue;
            const e2 = spawnEnt(Object.assign({}, d, { x, y, id, h119: 1, extra: 1 })); if (d.cid) e2.cid = d.cid; break;
          }
        }
      }
    } catch (er) {}
    return r;
  };
  const _ns = nightSpawner;
  nightSpawner = function (dt) { _ns(dt); if (isHard()) _ns(dt); };
  function diffModal() {
    let m = document.getElementById('m-diff2');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal'; m.id = 'm-diff2';
      m.innerHTML = `<div class="panel" id="diffp2" style="width:min(26em,92vw)"><div class="ph"><span class="t"></span></div><div class="pbody dchos">
        <button class="dopt" data-d="normal"><b></b><small></small></button>
        <button class="dopt" data-d="hard"><b></b><small></small></button>
        <p class="dwarn"></p></div></div>`;
      (UI.root || document.body).appendChild(m);
    }
    m.querySelector('.ph .t').textContent = T('diffTitle');
    m.querySelector('[data-d="normal"] b').textContent = T('d2Normal'); m.querySelector('[data-d="normal"] small').textContent = T('d2NormalD');
    m.querySelector('[data-d="hard"] b').textContent = T('d2Hard'); m.querySelector('[data-d="hard"] small').textContent = T('d2HardD');
    m.querySelector('.dwarn').textContent = T('d2Warn');
    return m;
  }
  const _wel = UI.welcome.bind(UI);
  UI.welcome = function () {
    const skip = (typeof RECORD !== 'undefined' && RECORD) || (typeof TESTZONE !== 'undefined' && TESTZONE) || /[?&]diff=/.test(location.search);
    if (G.diffPicked || skip) { if (skip && !G.diffPicked) { G.diffPicked = 1; const q = (/[?&]diff=(normal|hard)\b/.exec(location.search) || [])[1]; if (q) G.diff = q; } return _wel.apply(UI, arguments); }
    const m = diffModal();
    UI.root.querySelectorAll('.modal').forEach(x => x.classList.remove('open'));
    m.classList.add('open'); document.body.classList.add('hud-off'); G.uiOpen = 'diff2'; if (UI.syncChrome) UI.syncChrome();
    m.querySelectorAll('.dopt').forEach(b => b.onclick = () => {
      ev('click'); G.diff = b.dataset.d; G.diffPicked = 1; m.classList.remove('open'); document.body.classList.remove('hud-off'); G.uiOpen = null;
      if (UI.syncChrome) UI.syncChrome(); diffChip(); saveSoon(); UI.refresh(); _wel();
    });
  };
  function diffChip() {
    const hard = isHard(), txt = T('diffTitle') + ': ' + (hard ? T('d2Hard') : T('d2Normal'));
    const b = UI.$ && UI.$('#build'); if (b) { b.textContent = GAME_VER + ' · ' + (hard ? T('d2Hard') : T('d2Normal')); b.classList.toggle('hard119', hard); b.title = txt; }
    const pb = UI.$ && UI.$('#pausep .pbody'); if (pb) { let r = pb.querySelector('.diff119'); if (!r) { r = document.createElement('p'); r.className = 'diff119'; pb.prepend(r); } r.textContent = txt; r.classList.toggle('hard119', hard); }
  }
  const st = document.createElement('style');
  st.textContent = `#build.hard119{color:#ff8a70}.diff119{margin:.1em 0 .6em;font-weight:600;opacity:.9}.diff119.hard119{color:#ff9a80}
    body.short #clock .build{display:block;margin-top:.15em;font-size:.7em;letter-spacing:.06em;text-align:right;white-space:nowrap;color:#e8d8b0;line-height:1.2}
    body.short #clock .build.hard119{color:#ff8a70}
    #mg-win{z-index:8}`;
  document.head.appendChild(st);
  const _ref = UI.refresh.bind(UI); let chipT = 0;
  UI.refresh = function () { const r = _ref.apply(UI, arguments); if (G.frame !== chipT) { chipT = G.frame; diffChip(); } return r; };
  const _om = UI.openModal.bind(UI); UI.openModal = function (n) { const r = _om.apply(UI, arguments); if (n === 'pause') diffChip(); return r; };

  // do not let a new dialog (story intro, etc.) stack on or replace an open dialog / minigame
  const dlgQ = [];
  const _dlg = UI.dialog.bind(UI);
  function flushDlg() {
    if (!dlgQ.length || G.minigame || G.dialog || (G.uiOpen && G.uiOpen !== 'menu')) return;
    const a = dlgQ.shift();
    _dlg.apply(UI, a);
  }
  UI.dialog = function (name, text, opts, key) {
    if (G.minigame || (G.dialog && UI.$('#dialog') && UI.$('#dialog').classList.contains('open'))) { dlgQ.push([name, text, opts, key]); return; }
    return _dlg.apply(UI, arguments);
  };
  const _cd = UI.closeDialog.bind(UI);
  UI.closeDialog = function () { const r = _cd.apply(this, arguments); setTimeout(flushDlg, 0); return r; };
  if (typeof MG !== 'undefined' && MG.close) {
    const _mc = MG.close.bind(MG);
    MG.close = function () { const r = _mc.apply(this, arguments); setTimeout(flushDlg, 0); return r; };
  }
  if (typeof storyTick === 'function') {
    const _st = storyTick;
    storyTick = function () { if (G.minigame || G.dialog || (G.uiOpen && G.uiOpen !== 'menu')) return; return _st.apply(this, arguments); };
  }
  // startGame schedules welcome 0.3 s later; if that fires after the player already closed it, do not open it again
  document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('#w-go')) G._welcomed119 = 1; }, true);
  const _wel0 = UI.welcome;
  UI.welcome = function () {
    if (G._welcomed119) return;
    return _wel0.apply(this, arguments);
  };


  // ---------------------------------------------------------------- 3. alien lab
  function labSnapshot() {
    return {
      portalOut: !!(G.alienStory && G.alienStory.portalOut), endingShown: !!(G.alienStory && G.alienStory.endingShown), bossDead: !!(G.alienStory && G.alienStory.bossDead),
      ents: (G.ents || []).filter(e => e.kind === 'enemy').map(e => ({ id: e.id, key: e.key, x: Math.round(e.x), y: Math.round(e.y), hp: e.hp, dead: !!e.dead, phase: e.phase || 1 }))
    };
  }
  const inLab = () => G.scene && G.scene !== WORLD && G.scene.kind === 'lab';
  const _ent = enterScene;
  enterScene = function (S, door) { const r = _ent(S, door); if (S && S.kind === 'lab') spawnReturnPortal(S); return r; };
  const _leave = leaveAlienLab;
  leaveAlienLab = function () {
    if (inLab() && !(G.alienStory && G.alienStory.bossDead)) {
      G.alienStory = Object.assign({}, G.alienStory || {}, { labState: labSnapshot() });
      const r = _leave.apply(this, arguments);
      const pos = G.alienStory.portal; if (pos && G.player) { G.player.x = pos.x; G.player.y = pos.y + 34; G.camSnap = 1; if (typeof boxFree === 'function' && !boxFree(G.player.x, G.player.y) && typeof nudgeToFree === 'function') nudgeToFree(G.player, pos); }
      UI.toast(T('labBack'), 'gold'); if (typeof saveNow === 'function') saveNow();
      return r;
    }
    return _leave.apply(this, arguments);
  };
  const _rev = applyRevive;
  applyRevive = function () {
    const lab = inLab() && !(G.alienStory && G.alienStory.bossDead);
    const ok = _rev.apply(this, arguments);
    if (ok && lab) { leaveAlienLab(); G.invuln = Math.max(G.invuln || 0, 3); UI.toast(T('labWake'), 'gold'); }
    return ok;
  };
  const _qt = questTarget;
  questTarget = function () {
    const s = G.alienStory;
    if (s && s.portal && !s.done && G.scene === WORLD) return { x: s.portal.x, y: s.portal.y, story: 1, portal: 1 };
    return _qt();
  };

  // ---------------------------------------------------------------- 4. horses and cars
  // was: 3 cars + 3 horses per world, 900–3000 px from the start, the nearest often never seen.
  // now: + a car and a horse 450–900 px from the start, + roadside cars / meadow horses across the whole world (one per ~3×3 chunks each).
  const RC = new Map();
  // open ground: dry, off roads/villages/sites/buildings (trees are cleared around the ride anyway)
  function rideLandOK(x, y, car) {
    if (typeof swampNear === 'function' && swampNear(x, y, 24)) return false;
    for (const [dx, dy] of [[0, 0], [30, 0], [-30, 0], [0, 24]]) if (waterV(x + dx, y + dy) > -0.05) return false;
    if ((!car && villageBlock(x, y, 0)) || siteBlock(x, y, 120) || buildingNear(x, y, 110)) return false;
    if (WG.home && inHomeArea(x, y, 120)) return false;
    if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 220) return false;
    return true;
  }
  function rideAt(cx, cy) {
    const key = cx + ',' + cy; if (RC.has(key)) return RC.get(key);
    let r = null;
    const h = hsh(cx, cy, 71);
    const roadC = roadDist((cx + 0.5) * CS, (cy + 0.5) * CS) < CS * 0.45;
    const kind = h < 0.1 ? 'horse' : roadC && h < 0.3 ? 'car' : null;
    if (kind && WG.spawn) {
      for (let k = 0; k < 10 && !r; k++) {
        const x = Math.round((cx + 0.15 + hsh(cx * 7 + k, cy, 72) * 0.7) * CS), y = Math.round((cy + 0.15 + hsh(cx, cy * 7 + k, 73) * 0.7) * CS);
        if (Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 600) continue;
        const d = roadDist(x, y);
        if (kind === 'car' ? !(d > ROAD_HW + 18 && d < 110) : d < ROAD_HW + 30) continue;
        if (!rideLandOK(x, y, kind === 'car')) continue;
        if (k < 6 && typeof treeNear === 'function' && treeNear(x, y, 46)) continue; // prefer a clearing
        if (ufoAt(cx, cy) && Math.hypot(ufoAt(cx, cy).x - x, ufoAt(cx, cy).y - y) < 260) continue;
        r = { kind, x, y, id: kind + 'w' + cx + '_' + cy };
      }
    }
    RC.set(key, r); return r;
  }
  window.rideAt119 = rideAt;
  function starterRides(S) {
    if (S._st119 || !WG.spawn) return; S._st119 = 1;
    const rr = R.make(((WG.seed || G.seed || 1) ^ 0x7a11) >>> 0), [sx, sy] = WG.spawn;
    const nearRoad = (x, y) => { const d = roadDist(x, y); return d > ROAD_HW + 18 && d < 110 && rideLandOK(x, y, 1); };
    const far = (arr) => (x, y) => !arr.some(q => Math.hypot(q.x - x, q.y - y) < 200);
    const c = trySpot(sx, sy, rr, 450, 900, (x, y) => nearRoad(x, y) && far(S.cars)(x, y)) || trySpot(sx, sy, rr, 450, 1100, (x, y) => rideLandOK(x, y) && roadDist(x, y) > ROAD_HW + 18);
    if (c) { c.st = 1; S.cars.unshift(c); }
    const h = trySpot(sx, sy, rr, 450, 900, (x, y) => s2LandOK(x, y, 30) && roadDist(x, y) > ROAD_HW + 30 && far(S.horses.concat(S.cars))(x, y)) || trySpot(sx, sy, rr, 450, 900, (x, y) => rideLandOK(x, y) && roadDist(x, y) > ROAD_HW + 30 && far(S.horses.concat(S.cars))(x, y)) || trySpot(sx, sy, rr, 450, 1200, (x, y) => rideLandOK(x, y) && roadDist(x, y) > ROAD_HW + 30);
    if (h) { h.st = 1; S.horses.unshift(h); }
  }
  const _s2 = stage2Sites;
  stage2Sites = function () { const S = _s2.apply(this, arguments); if (S) starterRides(S); return S; };
  const takenR = (id) => (G.rides || []).some(r => r.id === id) || (G.ents || []).some(e => e.id === id);
  const _ps2 = placeStage2;
  placeStage2 = function (c) {
    _ps2(c);
    if (!c || !WG.spawn) return;
    const r = rideAt(c.cx, c.cy);
    if (!r || takenR(r.id) || c.spawns.some(d => d.id === r.id)) return;
    if (r.kind === 'car') { c.spawns.push({ key: 'car', x: r.x, y: r.y, kind: 'ride', ride: 'car', fuel: 0, persist: 1, id: r.id }); clearGround(r.x, r.y, 36, 26, c); }
    else { c.spawns.push({ key: 'horse', x: r.x, y: r.y, kind: 'ride', ride: 'horse', persist: 1, wander: 30, id: r.id }); clearGround(r.x, r.y, 56, 40, c); }
  };

  // ---------------------------------------------------------------- 7. villagers can die
  // was: every NPC was only knocked down by monsters and stood up after 14 s.
  // now: an ordinary villager (talk 'civ', no quest of theirs running) dies; someone new lives there after 2 game days.
  //      Traders, quest givers, story/arc people, captives, the UFO man and the gamers are still only knocked down.
  function mortal(e) {
    if (!e || e.kind !== 'npc' || e.talk !== 'civ' || e.test || e.arc || e.quest) return false;
    if ((G.quests || []).some(q => !q.done && q.giver === e.id)) return false;
    return true;
  }
  const _ka = knockAlly;
  knockAlly = function (e, src) {
    if (mortal(e) && src && src.kind === 'enemy') {
      e.dead = true; e.deadT = 0; e.down = false; e.hp = 0; e.anim = 'idle'; e.atk = 0; e.stance = null; e._tgt = null; e.threat = null;
      e.fall = src.x <= e.x ? 1 : -1;
      G.npcDead = G.npcDead || {}; G.npcDead[e.id] = now();
      ev('die', e.x, e.y, { key: e.key }); G.floats.push({ x: e.x, y: e.y - 30, txt: T('npcDied'), col: '#ff9a8a', life: 1.6 });
      saveSoon(); return;
    }
    return _ka(e, src);
  };
  const _sync = syncWorldEnts;
  syncWorldEnts = function () {
    const r = _sync.apply(this, arguments);
    const D = G.npcDead; if (!D) return r;
    const t = now();
    for (let k = G.ents.length - 1; k >= 0; k--) { const e = G.ents[k]; if (e.kind === 'npc' && !e.dead && e.id && D[e.id] != null) { if (t - D[e.id] < 2 * 1440) G.ents.splice(k, 1); else delete D[e.id]; } }
    return r;
  };

  // ---------------------------------------------------------------- save
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); s.playS = Math.round(G.playS || 0); s.ufoGave = G.ufoGave || {}; s.ufoLastS = G.ufoLastS == null ? null : G.ufoLastS; s.ufoDry = G.ufoDry || 0; s.npcDead = G.npcDead || {}; return s; };
  applySave = function (s) {
    G.playS = (s && s.playS) || 0; G.ufoGave = (s && s.ufoGave) || {}; G.ufoLastS = s && s.ufoLastS != null ? s.ufoLastS : null; G.ufoDry = (s && s.ufoDry) || 0; G.npcDead = (s && s.npcDead) || {}; UC.clear(); RC.clear();
    const r = _apply(s); if (s && s.diff === 'hard') G.diff = 'hard'; return r;
  };
  newGame = function (seed) { G.playS = 0; G.ufoGave = {}; G.ufoLastS = null; G.ufoDry = 0; G.npcDead = {}; UC.clear(); RC.clear(); return _new(seed); };
})();
