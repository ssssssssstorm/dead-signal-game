'use strict';
// ===== v1.18.18 =====
// 1. HUD: indicators on the left, item slots on the right (css/v118.css, the order of #stats / #slots).
// 2. the villager of the two bases gives a second job: clear the big ALIEN base and the big ROBOT base (+500 ¢ each).
// 3. the robot base launches strike drones from two pads: a drone flies at the player and explodes on contact for 90 % of the max
//    health; a drone that is shot (or hit) explodes in the air and does not hurt the player. Limited stock, at most two in the air.
// 4. aliens walk the open world only at night, 0:00–3:00 (the alien base keeps its own garrison); a map piece: at most one a night.
// 5. ?t1818 test flag (URL only, never writes the main save): =alien, =robot, =night, =hud.
const V1818 = (function () {
  const m = /[?&]t1818(?:=([a-z]+))?/.exec(location.search);
  return { TEST: !!m, MODE: (m && m[1]) || '' };
})();
if (V1818.TEST) {
  try {
    const _si = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (typeof k === 'string' && /^ds_save/.test(k)) return; return _si.apply(this, arguments); };
  } catch (e) {}
  saveNow = function () { return; };
  saveSoon = function () { return; };
}

// ------------------------------------------------------------------ 4. aliens only at night (0:00–3:00), one map piece a night
const N18 = (function () {
  const W1 = 180;                                   // the window: G.time in [0, 180) minutes
  const inWin = () => G.time >= 0 && G.time < W1;
  const alienDef = (k) => !!(ENEMY[k] && ENEMY[k].alien && !ENEMY[k].boss);
  const worldAlien = (e) => !!(e && e.kind === 'enemy' && !e.dead && e.def && e.def.alien && !e.def.boss && !e.b18 && !e.tame && !e.caged && !e.test && !e.wave);
  const piecesLeft = () => !(G.alienStory && G.alienStory.done) && typeof mapCount === 'function' && mapCount() < MAP_N;
  function beam(x, y, up) {
    // a green column of light + sparks where the alien beams in / out
    for (let i = 0; i < 10; i++) G.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 10, y: y - Math.random() * 30, vx: (Math.random() - 0.5) * 16, vy: up ? -40 - Math.random() * 40 : 20, life: 0.6, max: 0.6, col: '#9fffc4' });
    G.floats.push({ x, y: y - 26, txt: '✦', col: '#9fffc4', life: 0.9 });
    BEAMS.push({ x, y, t: 0, up });
  }
  const BEAMS = [];
  function purge(fx) {
    const p = G.player;
    for (let i = G.ents.length - 1; i >= 0; i--) {
      const e = G.ents[i]; if (!worldAlien(e)) continue;
      if (fx && p && Math.hypot(e.x - p.x, e.y - p.y) < 420) beam(e.x, e.y, true);
      G.ents.splice(i, 1);
    }
  }
  // chunk streaming outside the window: the UFO crews stay away (silently)
  const _sw = syncWorldEnts;
  syncWorldEnts = function () {
    const r = _sw.apply(this, arguments);
    try { if (G.scene === WORLD && G.started && !inWin()) purge(false); } catch (e) {}
    return r;
  };
  // at 0:00 the crews of the loaded chunks beam down
  function landCrews() {
    const p = G.player; if (!p) return 0; let n = 0;
    const pcx = Math.floor(p.x / CS), pcy = Math.floor(p.y / CS);
    for (let j = pcy - 1; j <= pcy + 1; j++) for (let i = pcx - 1; i <= pcx + 1; i++) {
      const c = CH.map.get(ckey(i, j)); if (!c || !c.spawned) continue;
      for (const d of c.spawns) {
        if (d.kind !== 'enemy' || !alienDef(d.key) || d.b18 || d.test) continue;
        if (deadRecent(d.id) || G.ents.some(e => e.id === d.id)) continue;
        const e = spawnEnt(Object.assign({ cid: ckey(i, j) }, d)); threatSpawn(e, Object.assign({ cid: ckey(i, j) }, d));
        if (Math.hypot(e.x - p.x, e.y - p.y) < 420) beam(e.x, e.y, false); n++;
      }
    }
    return n;
  }
  let last = null, acc = 0, nightHint = -1;
  const _upd = update;
  update = function (dt, inp) {
    const r = _upd.apply(this, arguments);
    try {
      const d = clamp(dt || 0, 0, 0.1);
      for (let i = BEAMS.length - 1; i >= 0; i--) { BEAMS[i].t += d; if (BEAMS[i].t > 0.8) BEAMS.splice(i, 1); }
      acc += d; if (acc < 0.25) return r; acc = 0;
      if (!G.started || !G.player || G.scene !== WORLD) return r;
      const w = inWin();
      if (last === null) { last = w; if (w) landCrews(); return r; }
      if (w && !last) {
        landCrews();
        if (piecesLeft()) UI.toast('👽 ' + T('n18land') + (G.mapNight === G.day ? '' : ' · ' + T('n18piece')), 'gold');
      } else if (!w && last) {
        const near = G.ents.some(e => worldAlien(e) && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 900);
        purge(true);
        if (near && piecesLeft()) UI.toast('🛸 ' + T('n18gone'), '');
      } else if (!w) purge(true);
      last = w;
    } catch (e) { console.warn('n18', e); }
    return r;
  };
  // beam column drawn over the scene (depth-sorted)
  const _ad = ambDepth;
  ambDepth = function (L, vis) {
    _ad.apply(this, arguments);
    if (G.scene !== WORLD) return;
    for (const b of BEAMS) if (vis(b.x, b.y, 60)) L.push({ y: b.y + 2, f: drawBeam, b });
  };
  function drawBeam(ctx, it) {
    const b = it.b, k = b.t / 0.8, a = Math.sin(k * Math.PI) * 0.7, w = 9 + 4 * Math.sin(k * Math.PI);
    const g = ctx.createLinearGradient(b.x - w, 0, b.x + w, 0); g.addColorStop(0, 'rgba(120,255,190,0)'); g.addColorStop(0.5, `rgba(200,255,230,${a})`); g.addColorStop(1, 'rgba(120,255,190,0)');
    ctx.fillStyle = g; ctx.fillRect(b.x - w, b.y - 90, w * 2, 92);
    ctx.fillStyle = `rgba(160,255,210,${a * 0.6})`; ctx.beginPath(); ctx.ellipse(b.x, b.y, w * 1.3, w * 0.45, 0, 0, TAU); ctx.fill();
  }

  // ---- the map piece: the first UFO alien killed by the player in tonight's window drops it; one a night ----
  let KSRC = null;
  const _he = hurtEnemy;
  hurtEnemy = function (e, dmg, src) { const k0 = KSRC; KSRC = src; try { return _he.apply(this, arguments); } finally { KSRC = k0; } };
  const okSrc = () => {
    const s = KSRC, p = G.player; if (!s) return false;
    if (s === p || s.kind === 'player') return true;
    return !!(s.companion && s.key === 'dog' && p && Math.hypot(s.x - p.x, s.y - p.y) < 320);
  };
  const sqOf = (id) => String(id).replace(/_\d+$/, '');
  alienDrop = function (e) {
    if (!e || !e.def || !e.def.alien || e.def.boss || e.key === 'alienBoss') return;
    if (G.scene !== WORLD || !/^ufo/.test(String(e.id || ''))) return;   // only UFO crews carry pieces (never the alien base)
    if (!piecesLeft() || !okSrc() || G.pendingPiece) return;
    if (!inWin()) return;
    if (G.mapNight === G.day) { if (nightHint !== G.day) { nightHint = G.day; UI.toast('🗺 ' + T('n18taken'), ''); } return; }
    G.ufoGave = G.ufoGave || {}; const sq = sqOf(e.id); if (G.ufoGave[sq]) return;   // a UFO that already gave its piece has none left
    G.ufoGave[sq] = 1; G.ufoLastS = G.playS || 0; G.ufoDry = 0; G.mapNight = G.day;
    const d = dropItem('mappiece', 1, e.x, e.y + 6); G.pendingPiece = { x: Math.round(d.x), y: Math.round(d.y) };
    G.floats.push({ x: e.x, y: e.y - 30, txt: '🗺', col: '#9fffc4', life: 1.6 });
    if (typeof saveSoon === 'function') saveSoon();
  };
  // the journal line of the map explains the rule
  function ruleTxt() { return G.mapNight === G.day && inWin() ? T('n18ruleTaken') : T('n18rule'); }
  const _sli = storyLi, _sc = storyCard;
  storyLi = function () {
    const s = _sli.apply(this, arguments); if (!piecesLeft()) return s;
    const g = T('mapGoal'); const i = s.indexOf(g); if (i < 0) return s;
    return s.slice(0, i + g.length) + '<br><small>' + ruleTxt() + '</small>' + s.slice(i + g.length);
  };
  storyCard = function () {
    const s = _sc.apply(this, arguments); if (!piecesLeft()) return s;
    const g = '<b>' + T('mapGoal') + '</b><small>'; const i = s.indexOf(g); if (i < 0) return s;
    const j = s.indexOf('</small>', i); if (j < 0) return s;
    return s.slice(0, j) + ' · ' + ruleTxt() + s.slice(j);
  };
  // save
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap.apply(this, arguments); try { if (s) s.mapNight = G.mapNight == null ? null : G.mapNight; } catch (e) {} return s; };
  applySave = function (s) { G.mapNight = (s && s.mapNight != null) ? s.mapNight : null; last = null; return _apply.apply(this, arguments); };
  newGame = function () { G.mapNight = null; last = null; return _new.apply(this, arguments); };
  return { inWin, worldAlien, purge, landCrews, W1 };
})();

// ------------------------------------------------------------------ 2/3. the alien base and the robot base
const B18 = (function () {
  const BW = 480, BH = 320, HW = BW / 2, HH = BH / 2;
  const KINDS = ['alien', 'robot'];
  const REW = { alien: 500, robot: 500 }, XP = { alien: 160, robot: 160 };
  // defenders [dx, dy, key] from the base centre (inside the fence, clear of every collider)
  const DEF = {
    alien: [[-40, 0, 'alien'], [24, 34, 'alien'], [-120, 92, 'alien'], [100, 118, 'alien'], [-196, 104, 'alien'],
      [-6, -20, 'alien2'], [128, 4, 'alien2'], [-58, 128, 'alien2'], [196, 118, 'alien2'],
      [-150, -22, 'alien3'], [160, -44, 'alien3'], [-84, 56, 'alien3']],
    robot: [[-20, -6, 'robot'], [40, 22, 'robot'], [-100, 14, 'robot'], [-62, 112, 'robot'], [62, 122, 'robot'],
      [150, -34, 'robot'], [200, 84, 'robot'], [-186, 76, 'robot'], [118, 34, 'robot'], [-132, -24, 'robot']]
  };
  const TOT = { alien: DEF.alien.length, robot: DEF.robot.length };
  const DRONES = 8, DRONE_AIR = 2;                    // drone stock of the robot base, at most this many in the air
  const PADS = [[-150, 62], [104, 72]];               // drone pads (dx, dy)
  const CHEST = { alien: [62, 14], robot: [30, 92] };
  const fresh = () => ({ q: 0, done: 0, b: { alien: { dead: [], cl: 0, paid: 0, loot: 0 }, robot: { dead: [], cl: 0, paid: 0, loot: 0, dr: 0 } } });
  const st = () => {
    if (!G.b18 || typeof G.b18 !== 'object' || !G.b18.b) G.b18 = fresh();
    for (const k of KINDS) { const b = G.b18.b[k] = G.b18.b[k] || {}; b.dead = Array.isArray(b.dead) ? b.dead : []; if (k === 'robot') b.dr = b.dr | 0; }
    return G.b18;
  };
  const alive = (k) => Math.max(0, TOT[k] - st().b[k].dead.length);

  // ---------- base sites (like the 1.18.17 bases): seeded, far land, dry, off roads / villages / sites / the first two bases ----------
  let SITES = null, SKEY = '';
  const siteKey = () => (WG.seed || 1) + '|' + (WG.spawn ? WG.spawn.join(',') : '') + '|' + (WG.home && WG.home.b ? WG.home.b.x + ',' + WG.home.b.y : '') + '|' + (WG.tower ? WG.tower.x + ',' + WG.tower.y : '') + '|' + (V1818.TEST ? 't' : '');
  function passable(x, y) { if (roadDist(x, y) < ROAD_HW + 4) return true; return waterV(x, y) < -0.03 && !isSwamp(x, y); }
  function reachable(a, b) {
    const S = 80, key = (i, j) => i * 100003 + j;
    const si = Math.round(a.x / S), sj = Math.round(a.y / S), ti = Math.round(b.x / S), tj = Math.round(b.y / S);
    const h = (i, j) => Math.hypot(i - ti, j - tj);
    const open = [[h(si, sj), si, sj]], g = new Map([[key(si, sj), 0]]), done = new Set(); let n = 0;
    while (open.length && n++ < 9000) {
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
  const keyPts = (x, y) => [{ x, y }, { x: x - HW, y: y - HH }, { x: x + HW, y: y - HH }, { x: x - HW, y: y + HH }, { x: x + HW, y: y + HH }, { x, y: y + HH + 340 }];
  const OFFS = [[0, 0], [80, 0], [-80, 0], [0, 80], [0, -80], [160, 0], [-160, 0], [0, 160], [0, -160], [120, 120], [-120, 120], [120, -120], [-120, -120], [240, 0], [-240, 0], [0, 240], [0, -240], [240, 160], [-240, 160], [240, -160], [-240, -160], [320, 0], [-320, 0], [0, 300], [0, -300]];
  const DIAG = {};
  function computeSites() {
    for (const k in DIAG) delete DIAG[k];
    const G0 = V1818.TEST ? B17.giverSpot() : null;
    const o = G0 ? { x: G0.x, y: G0.y } : { x: WG.spawn[0], y: WG.spawn[1] };
    // the last ring is a wide fallback for crowded worlds (forests of villages / lakes); it is only searched when the others found nothing
    const RINGS = V1818.TEST ? [[650, 3400], [650, 5200], [4200, 8800], [650, 14000]] : [[4200, 8800], [3600, 10500], [3000, 12500], [2400, 18000]], GAP = V1818.TEST ? 700 : 2500;
    const old = (B17.sites() || []).slice(), out = [];
    if (typeof V1816 !== 'undefined') V1816.VALL++;
    try {
      for (const kind of KINDS) for (const R0 of RINGS) {
        if (out.some(q => q.kind === kind)) break;
        const cells = [], i0 = Math.floor((o.x - R0[1]) / RS) - 1, i1 = Math.floor((o.x + R0[1]) / RS) + 1, j0 = Math.floor((o.y - R0[1]) / RS) - 1, j1 = Math.floor((o.y + R0[1]) / RS) + 1, seed = (WG.seed || 1) | 0;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * RS, y = (j + 0.5) * RS, d = Math.hypot(x - o.x, y - o.y); if (d < R0[0] - 400 || d > R0[1] + 400) continue; cells.push({ x, y, h: hash2(i * 13 + (seed % 9973), j * 7 + 3, kind === 'alien' ? 181 : 183) }); }
        cells.sort((a, b) => a.h - b.h);
        let proofs = 0, found = null;
        for (const cl of cells) { for (const [dx, dy] of OFFS) {
          const x = Math.round(cl.x + dx), y = Math.round(cl.y + dy), d = Math.hypot(x - o.x, y - o.y);
          if (d < R0[0] || d > R0[1]) continue;
          if (out.some(q => Math.hypot(q.x - x, q.y - y) < GAP) || old.some(q => Math.hypot(q.x - x, q.y - y) < GAP)) { DIAG.gap = (DIAG.gap || 0) + 1; continue; }
          const wn = B17.whyNot(x, y); if (wn) { DIAG[wn] = (DIAG[wn] || 0) + 1; continue; }
          if (proofs++ < 8 && !reachable(o, { x, y: y + HH + 70 })) { DIAG.reach = (DIAG.reach || 0) + 1; continue; }
          found = { kind, x, y }; break;
        } if (found) break; }
        if (found) out.push(found);
      }
    } finally { if (typeof V1816 !== 'undefined') V1816.VALL--; }
    return out;
  }
  function sites() {
    if (!WG || !WG.spawn) return null;
    const k = siteKey(); if (k === SKEY) return SITES;
    SKEY = k; SITES = null;
    try { SITES = computeSites(); } catch (e) { console.warn('b18 sites', e); SITES = []; }
    return SITES;
  }
  const siteOf = (kind) => (sites() || []).find(s => s.kind === kind) || null;
  const inRect = (s, x, y, pad = 0) => x > s.x - HW - pad && x < s.x + HW + pad && y > s.y - HH - pad && y < s.y + HH + pad;
  // the factory finder must not drop the factory on these bases either (it skips "UFOs" in its yard)
  if (typeof window.ufosNear119 === 'function') {
    const _un = window.ufosNear119;
    window.ufosNear119 = function (x, y, rad) {
      const r = _un.apply(this, arguments);
      try { if (rad >= 1000 && SITES) for (const s of SITES) for (const q of keyPts(s.x, s.y)) if (Math.hypot(q.x - x, q.y - y) < rad) r.push({ x: q.x, y: q.y, b18: 1 }); } catch (e) {}
      return r;
    };
  }
  CH.bigs.push(() => { const S = SITES; if (!S || !S.length || !G.player) return null; const s = S.reduce((a, b) => (Math.hypot(a.x - G.player.x, a.y - G.player.y) < Math.hypot(b.x - G.player.x, b.y - G.player.y) ? a : b)); return { x0: s.x - HW - 40, y0: s.y - HH - 160, x1: s.x + HW + 40, y1: s.y + HH + 60 }; });

  // ---------- building a base into a chunk ----------
  function sRect(c, x, y, w, h) {
    const a0 = Math.max(0, Math.floor((x - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - c.x) / CELL)), b0 = Math.max(0, Math.floor((y - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - c.y) / CELL));
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = 1;
  }
  function inject(c, s) {
    const x0 = s.x - HW - 60, x1 = s.x + HW + 60, y0 = s.y - HH - 60, y1 = s.y + HH + 60;
    const tx0 = s.x - 76, tx1 = s.x + 76, ty1 = s.y + HH + 340;
    if (x1 < c.x || x0 > c.x + CS || ty1 < c.y || y0 - 170 > c.y + CS) return;
    const inC = (x, y) => x >= c.x && y >= c.y && x < c.x + CS && y < c.y + CS;
    const inY = (o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
    const inT = (o) => o.x > tx0 && o.x < tx1 && o.y >= y1 - 2 && o.y < ty1;
    const cx = s.x, cy = s.y, B = ENV.b18;
    clearGround(cx, cy + 4, HW + 50, HH + 50, c);
    clearGround(cx, cy + HH + 190, 54, 170, c);
    const wipe = (X0, Y0, X1, Y1) => { const a0 = Math.max(0, Math.floor((X0 - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((X1 - c.x) / CELL)), b0 = Math.max(0, Math.floor((Y0 - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((Y1 - c.y) / CELL));
      for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) if (c.solid[b * CG + a] === 1) c.solid[b * CG + a] = 0; };
    wipe(x0, y0, x1, y1);
    c.spawns = (c.spawns || []).filter(d => d.b18 || !inY(d));
    c.inter = (c.inter || []).filter(i => i.b18 || !inY(i));
    c.objs = c.objs.filter(o => o.b18 || !inY(o) || o.mark || o.k === 'card' || o.k === 'stamp');
    c.trees = (c.trees || []).filter(t => !inY(t));
    { const NAT = new Set([].concat(ENV.rocks || [], ENV.bushes || [], ENV.tufts || [], ENV.flowers || [], ENV.tallGrass || [], [ENV.stump, ENV.log]).filter(Boolean));
      c.trees = c.trees.filter(t => !inT(t));
      c.objs = c.objs.filter(o => o.b18 || !inT(o) || !(o.k === 'tuft' || NAT.has(o.spr)));
      wipe(tx0, y1, tx1, ty1);
      for (const o of c.objs) if (!o.b18 && inT(o)) { if (o.rect) sRect(c, o.x + o.rect[0], o.y + o.rect[1], o.rect[2], o.rect[3]); else if (o.r) sRect(c, o.x - o.r, o.y - 1 - o.r, o.r * 2, o.r * 2); } }
    c.lights = (c.lights || []).filter(l => !l.b18); c.fires = (c.fires || []).filter(f => !f.b18);
    const put = (spr, x, y, o = {}) => {
      if (!spr) return null; if (Array.isArray(spr)) spr = spr[0];
      x = Math.round(x); y = Math.round(y);
      if (o.r) sRect(c, x - o.r, y - o.r * 0.7, o.r * 2, o.r * 1.2);
      if (o.rect) sRect(c, x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]);
      if (!inC(x, y)) return null;
      const ob = Object.assign({ k: 'prop', spr, x, y, shadow: spr.w ? spr.w * 0.3 : 8, b18: 1 }, o);
      c.objs.push(ob); return ob;
    };
    const dec = (spr, x, y) => { if (spr && inC(x, y)) c.objs.push({ k: 'decal', spr: Array.isArray(spr) ? spr[0] : spr, x: Math.round(x), y: Math.round(y), shadow: 0, b18: 1 }); };
    const L = (x, y, rad, col, k, o) => { if (inC(x, y)) c.lights.push(Object.assign({ x, y, rad, col, k, b18: 1 }, o || {})); };
    const st0 = st().b[s.kind];
    const rk = ENV.rocks || [], bs = ENV.bushes || [];
    if (s.kind === 'alien') {
      const GLC = [110, 255, 200];
      // energy fence: north, south with the gate, east / west; crystal pylons at the corners
      for (let i = 0; i < 12; i++) put(B.aFenceH[i % 2], cx - HW + 40 * i, cy - HH, { shadow: 0, rect: [0, -3, 40, 5] });
      for (let i = 0; i < 5; i++) { put(B.aFenceH[i % 2], cx - HW + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); put(B.aFenceH[(i + 1) % 2], cx + 40 + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); }
      for (let k = 0; k < 8; k++) { const y = cy - HH + 40 * (k + 1); put(B.aFenceV, cx - HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); put(B.aFenceV, cx + HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); }
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { put(B.aPost, cx + sx * HW, cy + sy * HH + 1, { shadow: 0, r: 4 }); L(cx + sx * HW, cy + sy * HH - 40, 80, GLC, 0.6, { lamp: 1 }); }
      put(B.aGate, cx, cy + HH + 1, { shadow: 0, tall: 100 }); sRect(c, cx - 46, cy + HH - 4, 12, 7); sRect(c, cx + 34, cy + HH - 4, 12, 7);
      L(cx - 40, cy + HH - 60, 110, GLC, 0.8, { lamp: 1 }); L(cx + 40, cy + HH - 60, 110, GLC, 0.8, { lamp: 1 }); L(cx, cy + HH - 70, 120, GLC, 0.7, { lamp: 1 });
      for (let i = 0; i < 6; i++) L(cx - HW + 40 + i * 80, cy - HH - 12, 70, GLC, 0.45, { lamp: 1 });
      // the mothership with its ramp, the beacon spire
      put(B.mship, cx - 10, cy - 50, { rect: [-96, -28, 192, 28], tall: 140, shadow: 0 });
      L(cx + 12, cy - 56, 170, [170, 255, 220], 0.95, { lamp: 1 }); L(cx - 10, cy - 120, 150, GLC, 0.6, { lamp: 1 });
      put(B.spire, cx + 182, cy - 92, { r: 11, tall: 160, shadow: 0 }); L(cx + 182, cy - 200, 160, GLC, 0.85, { lamp: 1 });
      // hive domes
      put(B.domeA, cx - 168, cy + 40, { rect: [-40, -16, 80, 16], tall: 80, shadow: 0 }); L(cx - 168, cy + 26, 120, GLC, 0.7, { lamp: 1 });
      put(B.domeB, cx + 150, cy + 72, { rect: [-40, -16, 80, 16], tall: 80, shadow: 0 }); L(cx + 150, cy + 58, 120, GLC, 0.7, { lamp: 1 });
      // crystals, bio-tanks, slime
      for (const [x, y, v] of [[-96, 108, 0], [212, -6, 1], [-214, -124, 0], [132, -132, 1], [-206, 140, 1], [60, 140, 0]]) { put(v ? B.crysB : B.crysA, cx + x, cy + y, { r: 7, shadow: 0 }); L(cx + x, cy + y - 14, 90, v ? [140, 230, 255] : GLC, 0.7, { lamp: 1 }); }
      for (const [x, y] of [[-200, -62], [-180, -54], [-222, -12]]) { put(B.tank, cx + x, cy + y, { r: 7, shadow: 0 }); L(cx + x, cy + y - 20, 70, GLC, 0.55, { lamp: 1 }); }
      for (const [x, y, v] of [[-30, 70, 0], [90, -10, 1], [-140, -70, 2], [40, 110, 0], [170, 20, 1], [-60, -30, 2], [-200, 40, 0]]) dec(B.slime[v], cx + x, cy + y);
      for (const [x, y, k] of [[-HW - 22, -HH + 40, 0], [HW + 22, HH - 30, 1], [-HW - 16, HH + 14, 2]]) put(rk[k % Math.max(1, rk.length)], cx + x, cy + y, { r: 5 });
      for (const [x, y, k] of [[HW + 18, -HH + 16, 0], [-HW + 34, HH + 26, 1], [HW - 56, HH + 28, 2]]) put(bs[k % Math.max(1, bs.length)], cx + x, cy + y, { r: 7 });
    } else {
      const RED = [255, 90, 70], AMB = [255, 190, 110], COLD = [170, 220, 255];
      for (let i = 0; i < 12; i++) put(B.rFenceH[i % 2], cx - HW + 40 * i, cy - HH, { shadow: 0, rect: [0, -3, 40, 5] });
      for (let i = 0; i < 5; i++) { put(B.rFenceH[i % 2], cx - HW + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); put(B.rFenceH[(i + 1) % 2], cx + 40 + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); }
      for (let k = 0; k < 8; k++) { const y = cy - HH + 40 * (k + 1); put(B.rFenceV, cx - HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); put(B.rFenceV, cx + HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); }
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { put(B.rPost, cx + sx * HW, cy + sy * HH + 1, { shadow: 0, r: 4 }); L(cx + sx * HW, cy + sy * HH - 38, 60, RED, 0.55, { lamp: 1 }); }
      put(B.rGate, cx, cy + HH + 1, { shadow: 0, tall: 90 }); sRect(c, cx - 47, cy + HH - 5, 14, 8); sRect(c, cx + 33, cy + HH - 5, 14, 8);
      L(cx - 40, cy + HH - 54, 110, AMB, 0.8, { lamp: 1 }); L(cx + 40, cy + HH - 54, 110, AMB, 0.8, { lamp: 1 });
      // the hangar, the radar, chargers, racks, a fuel tank, a scrap heap
      put(B.hangar, cx - 60, cy - 56, { rect: [-80, -34, 170, 34], tall: 140, shadow: 0 });
      L(cx - 60, cy - 60, 150, AMB, 0.9, { lamp: 1 }); L(cx - 109, cy - 88, 80, COLD, 0.6, { win: { x: cx - 109, y: cy - 88 } }); L(cx - 9, cy - 88, 80, COLD, 0.6, { win: { x: cx - 9, y: cy - 88 } });
      put(B.radar, cx + 176, cy - 96, { r: 12, tall: 150, shadow: 0 }); L(cx + 180, cy - 216, 70, RED, 0.7, { lamp: 1 });
      for (const [x, y] of [[66, -44], [94, -44]]) { put(B.charger, cx + x, cy + y, { r: 7, shadow: 0 }); L(cx + x, cy + y - 34, 60, [120, 255, 170], 0.55, { lamp: 1 }); }
      for (const [x, y] of [[-206, -30], [-206, 6]]) { put(B.rack, cx + x, cy + y, { rect: [-11, -8, 26, 8], shadow: 0 }); L(cx + x, cy + y - 18, 60, [120, 255, 170], 0.45, { lamp: 1 }); }
      put(B.ftank, cx + 172, cy + 10, { rect: [-27, -10, 54, 10], shadow: 0 });
      put(B.scrapR, cx - 196, cy + 128, { rect: [-28, -10, 56, 10], shadow: 0 });
      for (const [x, y] of PADS) { put(B.pad, cx + x, cy + y, { shadow: 0, k: 'decal' }); L(cx + x, cy + y - 2, 90, RED, 0.6, { lamp: 1 }); }
      for (const [x, y, v] of [[-40, 40, 0], [130, 130, 1], [-120, -10, 0], [20, -20, 1], [190, -60, 0]]) dec(B.oil[v], cx + x, cy + y);
      put(ENV.barrel, cx + 214, cy - 30, { r: 6 }); put(ENV.barrelRed || ENV.barrel, cx + 226, cy - 18, { r: 6 }); put(ENV.crate, cx - 150, cy + 128, { rect: [-8, -8, 16, 8] });
      for (const [x, y, k] of [[-HW - 20, HH - 30, 1], [HW + 22, -HH + 30, 2]]) put(rk[k % Math.max(1, rk.length)], cx + x, cy + y, { r: 5 });
      for (const [x, y, k] of [[-HW + 20, HH + 26, 0], [HW - 40, HH + 24, 2], [HW + 24, HH - 40, 1]]) put(bs[k % Math.max(1, bs.length)], cx + x, cy + y, { r: 7 });
    }
    // the loot chest: locked until the base is cleared
    const [chdx, chdy] = CHEST[s.kind], chx = cx + chdx, chy = cy + chdy;
    const chSpr = s.kind === 'alien' ? (st0.loot ? B.podO : B.podC) : (st0.loot ? B.chestROpen : B.chestR);
    put(chSpr, chx, chy, { rect: [-10, -6, 20, 6], b18chest: s.kind, shadow: 10 });
    if (inC(chx, chy)) c.inter.push({ k: 'b18crate', kind: s.kind, x: chx, y: chy + 8, lab: 'b18open', b18: 1 });
    // defenders (only the living ones; a cleared base stays empty)
    const dead = new Set(st0.dead);
    DEF[s.kind].forEach(([dx, dy, key], i) => {
      const x = cx + dx, y = cy + dy; if (!inC(x, y) || dead.has(i) || st0.cl) return;
      c.spawns.push({ key, x, y, kind: 'enemy', wander: 24, id: 'b18' + s.kind[0] + i, b18: s.kind, b18i: i });
    });
  }
  const _p2 = placeStage2;
  placeStage2 = function (c) {
    const r = _p2.apply(this, arguments);
    try { const S = sites(); if (S) for (const s of S) inject(c, s); } catch (e) { console.warn('b18 inject', e); }
    return r;
  };
  const _ts = threatSpawn;
  threatSpawn = function (e, d) { if ((d && d.b18) || (e && e.b18)) return _ts.call(this, e, undefined); return _ts.apply(this, arguments); };
  function dropChunks(s) { for (const [k, c] of [...CH.map]) if (c.x < s.x + HW + 200 && c.x + CS > s.x - HW - 200 && c.y < s.y + HH + 400 && c.y + CS > s.y - HH - 200) CH.map.delete(k); }

  // ---------- kills ----------
  function cleared(kind) {
    const Q = st(), b = Q.b[kind]; if (b.cl) return; b.cl = 1; ev('quest');
    UI.toast('✔ ' + T(kind === 'alien' ? 'b18clA' : 'b18clR') + (Q.q ? ' · ' + T('b18retT') : ''), 'gold');
  }
  const _ke = killEnemy;
  killEnemy = function (e) {
    const r = _ke.apply(this, arguments);
    try {
      if (e && e.b18 && e.b18i != null && G.scene === WORLD) {
        const b = st().b[e.b18];
        if (b && !b.dead.includes(e.b18i)) {
          b.dead.push(e.b18i);
          const c = e.cid && CH.map.get(e.cid); if (c) c.spawns = c.spawns.filter(d => d.id !== e.id);
          if (b.dead.length >= TOT[e.b18]) cleared(e.b18);
          if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
        }
      }
    } catch (er) { console.warn('b18 kill', er); }
    return r;
  };

  // ---------- the giver (the 1.18.17 villager): a second job ----------
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  function coinFx(n) { const p = G.player; G.parts.push({ k: 'coin', x: p.x, y: p.y - 30, vy: -30, life: 1.4, max: 1.4, val: n }); ev('coin'); }
  const q17 = () => B17.st();
  const ready17 = () => { const Q = q17(); return Q.q && !Q.done && B17.KINDS.some(k => Q.b[k].cl && !Q.b[k].paid); };
  const ready18 = () => { const Q = st(); return Q.q && !Q.done && KINDS.some(k => Q.b[k].cl && !Q.b[k].paid); };
  function giverTalk(e) {
    ev('talk'); const Q = st(), nm = NM({ ru: e.name[0], en: e.name[1] }), close = [{ t: T('close'), f: () => {} }];
    if (!Q.q) {
      UI.dialog(nm, fmt(T('b18ask'), { n: REW.alien }), [{ t: T('b18yes'), f: () => {
        Q.q = 1; ev('quest'); UI.toast('🧭 ' + T('b17new') + ': ' + T('b18title'), 'gold');
        setTimeout(() => { if (!G.dialog) UI.dialog(nm, T('b18took'), close, e.key); }, 30);
        if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
      } }, { t: T('b18no'), f: () => {} }], e.key);
      return;
    }
    const pay = KINDS.filter(k => Q.b[k].cl && !Q.b[k].paid);
    if (pay.length) {
      const txt = []; let sum = 0;
      for (const k of pay) { Q.b[k].paid = 1; G.coins += REW[k]; sum += REW[k]; gainXP(XP[k]); txt.push(fmt(T(k === 'alien' ? 'b18payA' : 'b18payR'), { n: REW[k] })); }
      if (KINDS.every(k => Q.b[k].paid)) { Q.done = 1; txt.push(T('b18after')); try { if (typeof statAdd === 'function') statAdd('quests'); } catch (er) {} }
      coinFx(sum); ev('quest'); UI.toast('✔ ' + T('questDoneT') + ': ' + T('b18title') + '  +' + sum + ' ¢', 'gold');
      UI.dialog(nm, txt.join('\n\n'), close, e.key);
      if (typeof saveSoon === 'function') saveSoon(); UI.refresh(); return;
    }
    const t = [];
    if (!q17().done) { const Q7 = q17(); t.push(fmt(T('b17wait'), { b: Q7.b.bandit.paid ? 0 : B17.alive('bandit'), m: Q7.b.mil.paid ? 0 : B17.alive('mil') })); }
    t.push(Q.done ? T('b18after') : fmt(T('b18wait'), { a: Q.b.alien.paid ? 0 : alive('alien'), r: Q.b.robot.paid ? 0 : alive('robot') }));
    UI.dialog(nm, t.join('\n\n'), close, e.key);
  }
  const _tc = talkCiv;
  talkCiv = function (e) {
    if (!(e && e.b17giver)) return _tc.apply(this, arguments);
    const Q7 = q17();
    // the first job first: its offer and its reward go through the 1.18.17 dialogue
    if (!Q7.q || ready17()) return _tc.apply(this, arguments);
    if (st().done && Q7.done) return _tc.apply(this, arguments);
    return giverTalk(e);
  };
  // "!" (new job) / "?" (reward) over the giver when the 1.18.17 mark is not shown
  function drawMark(ctx) {
    if (G.scene !== WORLD) return;
    const e = G.ents.find(o => o.id === 'b17giver' && !o.dead); if (!e) return;
    const Q7 = q17(); if (!Q7.q || ready17()) return;       // the 1.18.17 mark is up
    const Q = st(), ready = ready18(); if (Q.q && !ready) return;
    if (G.prompt && G.prompt.e === e) return;
    const y = e.y - charTop(e.key) - 10 + Math.sin((G.t || 0) * 3) * 1.6;
    ctx.save();
    D.ell(ctx, e.x, y + 6, 5, 1.6, 'rgba(0,0,0,0.35)', null);
    ctx.beginPath(); ctx.moveTo(e.x, y - 6.5); ctx.lineTo(e.x + 6, y); ctx.lineTo(e.x, y + 6.5); ctx.lineTo(e.x - 6, y); ctx.closePath();
    ctx.fillStyle = ready ? '#f0c040' : '#ff8a3a'; ctx.strokeStyle = '#4a2008'; ctx.lineWidth = 0.9; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1206'; ctx.font = 'bold 8px ' + WFONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ready ? '?' : '!', e.x, y + 0.6);
    ctx.restore();
  }
  const _dcb = drawCaveBoards;
  drawCaveBoards = function (ctx) { const r = _dcb.apply(this, arguments); try { drawMark(ctx); } catch (e) {} return r; };

  // ---------- loot chests ----------
  function give(id, n, x, y) { if (!ITEMS[id] || n <= 0) return; if (!invAdd(id, n)) dropItem(id, n, x, y + 12); UI.toast(T('b18loot') + ': ' + NM(ITEMS[id]) + (n > 1 ? ' ×' + n : ''), 'r' + (ITEMS[id].r || 1)); }
  function openChest(it) {
    const b = st().b[it.kind];
    if (!b.cl) { UI.toast(T('b18locked'), 'red'); ev('deny'); return; }
    if (b.loot) { UI.toast(T('b18empty'), ''); ev('deny'); return; }
    b.loot = 1; ev('chest', it.x, it.y);
    const R1 = Math.random, list = [];
    // like the military crate, one step richer (the bases are harder): coins, medkits, grenades, ammo + one boss-table item
    const bl = typeof rollLoot === 'function' ? rollLoot('boss') : null;
    if (it.kind === 'alien') list.push(['medkit', 2], ['ammoR', 30 + ((R1() * 11) | 0)], ['grenade', 2]);
    else list.push(['medkit', 2], ['ammoG', 3], ['grenade', 2], ['battery', 2], ['scrap', 4]);
    if (bl && ITEMS[bl.id]) list.push([bl.id, bl.n || 1]);
    const n = 80 + ((R1() * 41) | 0); G.parts.push({ k: 'coin', x: it.x, y: it.y - 14, vy: -40, life: 1.4, max: 1.4, val: n }); setTimeout0(0.5, () => { G.coins += n; ev('coin'); UI.refresh(); });
    list.forEach(([id, k], i) => setTimeout0(0.3 + i * 0.32, () => { give(id, k, it.x, it.y); ev('pickup', it.x, it.y); UI.refresh(); }));
    const spr = it.kind === 'alien' ? ENV.b18.podO : ENV.b18.chestROpen;
    for (const [, c] of CH.map) for (const o of c.objs) if (o.b18chest === it.kind) o.spr = spr;
    if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
  }
  const _in = interact;
  interact = function () {
    if (!G.dead && !G.dialog && !G.fishing) { const it = nearestInteract(); if (it && it.k === 'b18crate') { const p = G.player; faceTo(p, it.x - p.x, it.y - p.y); openChest(it); return; } }
    return _in.apply(this, arguments);
  };

  // ---------- HUD: task panel, journal, compass, map, location ----------
  const KT = { alien: 'b18tA', robot: 'b18tR' }, KC = { alien: 'b18cntA', robot: 'b18cntR' };
  function line(k) { const b = st().b[k]; if (b.cl) return T('b18retT'); let s = T(KC[k]) + ': ' + alive(k) + '/' + TOT[k]; if (k === 'robot') s += ' · ' + T('b18drones') + ' ' + Math.max(0, DRONES - b.dr); return s; }
  const _sli = storyLi, _sc = storyCard;
  storyLi = function () {
    const s = _sli.apply(this, arguments), Q = st(); if (!Q.q || Q.done) return s;
    let h = '';
    for (const k of KINDS) { const b = Q.b[k]; if (b.paid) continue; h += '<li class="story"><span class="cb">' + (b.cl ? '✔' : '⚔') + '</span><span>' + T(KT[k]) + '<br><small>' + line(k) + '</small></span></li>'; }
    return s + h;
  };
  storyCard = function () {
    const s = _sc.apply(this, arguments), Q = st(); if (!Q.q) return s;
    let h = '';
    for (const k of KINDS) { const b = Q.b[k]; h += '<div class="q story' + (b.paid ? ' done' : '') + '"><div class="qi">' + (b.paid ? '✔' : '⚔') + '</div><div class="qt"><b>' + T(KT[k]) + (b.paid ? ' ✔' : '') + '</b><small>' + (b.paid ? T('doneq') : line(k)) + '</small></div><div class="rw">' + (b.paid ? T('doneq') : REW[k] + ' ¢') + '</div></div>'; }
    return s + h;
  };
  function myTarget() {
    const Q = st(); if (!Q.q || Q.done || G.scene !== WORLD || !G.player) return null;
    if (ready18()) { const e = G.ents.find(o => o.id === 'b17giver'); const gp = e || B17.giverSpot(); if (gp) return { x: gp.x, y: gp.y, b18: 1, giver: 1 }; }
    const p = G.player; let best = null, bd = 1e9;
    for (const s of sites() || []) { if (Q.b[s.kind].cl) continue; const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = s; } }
    return best ? { x: best.x, y: best.y + HH + 30, b18: 1 } : null;
  }
  const _qt = questTarget;
  questTarget = function () {
    const r = _qt.apply(this, arguments);
    if (G.finalQ && G.finalQ.step === 1) return r;
    const m = myTarget(); if (!m) return r;
    if (!r) return m;
    const dm = Math.hypot(m.x - G.player.x, m.y - G.player.y);
    if (r.b17) return dm < Math.hypot(r.x - G.player.x, r.y - G.player.y) ? m : r;
    return dm < 2600 ? m : r;
  };
  const _mp = mapPoi;
  mapPoi = function (wx, wy, rad, all) {
    const out = _mp.apply(this, arguments);
    try {
      const Q = st(), S = sites() || [], inR = (x, y) => Math.hypot(x - wx, y - wy) < rad;
      const has = (x, y) => mapHas(Math.floor(x / CS), Math.floor(y / CS));
      for (const s of S) {
        if (all ? has(s.x, s.y) : inR(s.x, s.y)) out.push({ k: s.kind === 'alien' ? 'b18a' : 'b18r', x: s.x, y: s.y });
        if (Q.q && !Q.done && !Q.b[s.kind].cl && !out.some(o => (o.k === 'quest' || o.k === 'factory') && Math.hypot(o.x - s.x, o.y - s.y) < HH + 60)) out.push({ k: 'quest', x: s.x, y: s.y });
      }
      if (ready18()) { const gp = B17.giverSpot(); if (gp && !out.some(o => o.k === 'quest' && Math.hypot(o.x - gp.x, o.y - gp.y) < 40)) out.push({ k: 'quest', x: gp.x, y: gp.y }); }
    } catch (e) {}
    return out;
  };
  const _mi = mapIcon;
  mapIcon = function (ctx, k, x, y, s) {
    if (k !== 'b18a' && k !== 'b18r') return _mi.apply(this, arguments);
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 0.9;
    const u = s * 0.9;
    ctx.beginPath(); ctx.rect(-u, -u * 0.8, u * 2, u * 1.6);
    ctx.fillStyle = k === 'b18a' ? '#4a3a6a' : '#5a6068'; ctx.strokeStyle = '#120e1a'; ctx.fill(); ctx.stroke();
    if (k === 'b18a') {
      ctx.fillStyle = '#b8c4c8'; ctx.beginPath(); ctx.ellipse(0, u * 0.12, u * 0.78, u * 0.28, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#7dffb0'; ctx.beginPath(); ctx.ellipse(0, -u * 0.06, u * 0.36, u * 0.3, 0, Math.PI, 0); ctx.fill();
    } else {
      ctx.strokeStyle = '#e8c040'; ctx.lineWidth = Math.max(0.8, s * 0.14);
      ctx.beginPath(); ctx.moveTo(-u * 0.55, -u * 0.4); ctx.lineTo(u * 0.55, u * 0.4); ctx.moveTo(u * 0.55, -u * 0.4); ctx.lineTo(-u * 0.55, u * 0.4); ctx.stroke();
      ctx.fillStyle = '#e8c040'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(a * u * 0.55, b * u * 0.4, u * 0.18, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ff4a3a'; ctx.beginPath(); ctx.arc(0, 0, u * 0.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
  const _frame = UI.frame;
  UI.frame = function () {
    const r = _frame.apply(this, arguments);
    try {
      if (G.scene === WORLD && G.player) {
        const p = G.player, s = (sites() || []).find(q => inRect(q, p.x, p.y, 10));
        if (s) { const l = UI.$('#obj .loc'), nm = T(s.kind === 'alien' ? 'b18locA' : 'b18locR'); if (l && l.textContent !== nm) { l.textContent = nm; UI._loc = nm; } }
      }
    } catch (e) {}
    return r;
  };

  // ---------- save / load ----------
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap.apply(this, arguments); try { if (s) s.b18 = JSON.parse(JSON.stringify(st())); } catch (e) {} return s; };
  applySave = function (s) {
    G.b18 = (s && s.b18 && s.b18.b) ? JSON.parse(JSON.stringify(s.b18)) : fresh();
    const r = _apply.apply(this, arguments);
    try { st(); SKEY = ''; const S = sites(); if (S) for (const q of S) dropChunks(q); } catch (e) {}
    return r;
  };
  newGame = function () { G.b18 = fresh(); const r = _new.apply(this, arguments); G.b18 = G.b18 && G.b18.b ? G.b18 : fresh(); return r; };

  return { BW, BH, HW, HH, KINDS, DEF, TOT, REW, DRONES, DRONE_AIR, PADS, sites, siteOf, st, alive, inRect, dropChunks, cleared, DIAG };
})();

// ------------------------------------------------------------------ 3. strike drones of the robot base
const DR18 = (function () {
  const SP = 92, TURN = 2.3, CONTACT = 15, LIFE = 24, ALT = 22, NEAR = 150, BLAST_R = 42, BLAST_DMG = 30;
  let seq = 0, launchT = 1.2, padN = 0, warned = false;
  const isDrone = (e) => !!(e && e.drone18);
  const wrapA = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const Qr = () => B18.st().b.robot;
  function used() { const q = Qr(); q.dr = Math.min(B18.DRONES, (q.dr | 0) + 1); if (typeof saveSoon === 'function') saveSoon(); UI.refresh(); }
  function launch(s) {
    const pd = B18.PADS[padN++ % B18.PADS.length], x = s.x + pd[0], y = s.y + pd[1], p = G.player;
    const e = spawnEnt({ key: 'drone', x, y, kind: 'enemy', wander: 0, wave: 1, drone18: 1, id: 'b18dr' + (++seq) + '_' + (G.frame | 0) });
    e.hp = e.maxHp = 20; e.dmgK = 1; e.alt = 0; e.st = 'up'; e.t = 0; e.ang = Math.atan2(p.y - y, p.x - x); e.bp = 0.25; e.blink = 0; e.pad = [x, y]; e.seed = Math.random() * 6; e.state = 'chase'; e.aggroed = true;
    ev('drone18', x, y, { k: 'up' });
    for (let i = 0; i < 8; i++) G.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 70, vy: -6 - Math.random() * 10, life: 0.6, max: 0.6 });
    return e;
  }
  function hurtAround(x, y, skip) {
    for (const o of G.ents.slice()) { if (o === skip || o.kind !== 'enemy' || o.dead || o.down || o.drone18) continue; const d = Math.hypot(o.x - x, (o.y - y) * 1.25); if (d > BLAST_R) continue; hurtEnemy(o, Math.round(BLAST_DMG * (1 - d / BLAST_R * 0.5)), { x, y: y + 1 }); }
  }
  function blastFx(x, y, gy, rad, scorch) {
    ev('boom1816', x, gy); G.shake = Math.max(G.shake || 0, scorch ? 0.55 : 0.3);
    if (typeof GREN !== 'undefined') { GREN.fx.push({ x, y, t: 0, rad }); if (scorch) GREN.scorch.push({ x, y: gy, t: 0, r: rad * 0.5, seed: Math.random() * 100 }); }
    for (let i = 0; i < 3; i++) G.parts.push({ k: 'muzzle', x: x + (i - 1) * 8, y: y - 10, life: 0.18 + i * 0.05, max: 0.23 });
    for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, s = 40 + Math.random() * 100; G.parts.push({ k: 'dust', x: x + Math.cos(a) * 4, y: y - 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 26, life: 0.6 + Math.random() * 0.5, max: 1.1 }); }
    for (let i = 0; i < 5; i++) G.parts.push({ k: 'shell', x: x + (Math.random() - 0.5) * 6, y: y - 10, vx: (Math.random() - 0.5) * 90, vy: -50 - Math.random() * 50, gy: gy + (Math.random() - 0.5) * 10, life: 1.2, max: 1.2 });
  }
  // contact: the drone hits the player – 90 % of the max health (armour does not soak it)
  function detonate(e) {
    if (e.dead) return; e.dead = true; e.deadT = 20; e.alpha = 0; used();
    blastFx(e.x, e.y + 2, e.y + 2, 54, true);
    hurtAround(e.x, e.y, e);
    // exactly 90 % of the max health: armour, the night and difficulty multipliers of hurtPlayer don't apply (two drones can kill)
    if (!G.dead && !(G.invuln > 0)) {
      let dmg = Math.max(1, Math.round(G.maxHp * 0.9)); if (G.godMode) dmg = Math.min(dmg, Math.max(0, G.hp - 30));
      G.hp = Math.max(0, G.hp - dmg); G.hurtT = 0; G.redT = 0.5; G.shake = Math.max(G.shake || 0, 0.6); ev('hurt'); G.fishing = null;
      G.floats.push({ x: G.player.x, y: G.player.y - 34, txt: '-' + dmg, col: '#ff5a4a', life: 1.1 });
      if (G.hp <= 0) playerDie(); else UI.refresh();
    }
    G.floats.push({ x: e.x, y: e.y - 40, txt: T('b18droneHit'), col: '#ff8a6a', life: 1.4 });
  }
  // shot down / battery out: an air burst, harmless to the player, small damage to enemies around
  function pop(e, shot) {
    e.dead = true; e.deadT = 20; e.alpha = 0; used();
    const ay = e.y - (e.alt || 0) + 10;
    blastFx(e.x, ay, e.y, 34, false);
    hurtAround(e.x, e.y, e);
    if (shot) G.floats.push({ x: e.x, y: ay - 26, txt: '✔ ' + T('b18droneDown'), col: '#ffe08a', life: 1.1 });
  }
  const _ke = killEnemy;
  killEnemy = function (e) {
    if (!isDrone(e)) return _ke.apply(this, arguments);
    if (e.dead) return;
    const r = _ke.apply(this, arguments);
    try { pop(e, true); } catch (er) {}
    return r;
  };
  function droneTick(e, dt) {
    if (e.dead) return;
    if (e.hit > 0) e.hit -= dt;
    e.t += dt; e.at += dt * 20; e.anim = 'walk'; e.blink = Math.max(0, (e.blink || 0) - dt);
    const p = G.player, s = B18.siteOf('robot');
    const beep = (d) => { e.bp -= dt; if (e.bp > 0) return; const iv = clamp(0.09 + (d - 20) / 320 * 0.7, 0.09, 0.8); e.bp = iv; e.blink = Math.min(0.07, iv * 0.5); ev('drone18', e.x, e.y, { k: 'beep', p: 1 - iv }); };
    if (e.st === 'up') { const k = clamp(e.t / 0.9, 0, 1); e.alt = ALT * (1 - (1 - k) * (1 - k)); beep(400); if (k >= 1) e.st = 'seek'; return; }
    const homeOk = s && Math.hypot(p.x - s.x, p.y - s.y) < 650;
    if (e.st === 'seek' && (G.dead || !homeOk || G.scene !== WORLD)) e.st = 'home';
    if (e.st === 'home') {
      const [hx, hy] = e.pad, dx = hx - e.x, dy = hy - e.y, d = Math.hypot(dx, dy);
      if (d > 4) { const v = SP * 0.8 * dt; e.x += dx / d * Math.min(v, d); e.y += dy / d * Math.min(v, d); faceTo(e, dx, dy); e.alt = ALT; }
      else { e.alt = Math.max(0, e.alt - dt * 26); if (e.alt <= 0) { e.dead = true; e.deadT = 20; e.alpha = 0; e.docked = 1; } }   // back on its pad: not used up
      if (!G.dead && homeOk && G.scene === WORLD && e.alt > 0) e.st = 'seek';
      return;
    }
    if (e.t > LIFE) { pop(e, false); return; }
    const dx = p.x - e.x, dy = p.y - 6 - e.y, d = Math.hypot(dx, dy * 1.2);
    const want = Math.atan2(dy, dx); e.ang += clamp(wrapA(want - e.ang), -TURN * dt, TURN * dt);
    const v = SP;   // v1.18.20: the player's sprint speed from the first moment
    e.x += Math.cos(e.ang) * v * dt; e.y += Math.sin(e.ang) * v * dt;
    faceTo(e, Math.cos(e.ang), Math.sin(e.ang));
    e.alt = lerp(12, ALT, clamp((d - 20) / 70, 0, 1)) + Math.sin(G.t * 6 + e.seed) * 1.4;
    beep(d);
    if (d < CONTACT && !G.dead) detonate(e);
  }
  const _ue = updateEnt;
  updateEnt = function (e, dt) {
    if (!isDrone(e)) return _ue.apply(this, arguments);
    if (G.uiOpen && G.uiOpen !== 'menu' && !e.dead) return;
    try { droneTick(e, dt); } catch (er) { console.warn('drone', er); }
  };
  // the base launches: player near, base not cleared, stock left, at most DRONE_AIR in the air
  const _upd = update;
  update = function (dt, inp) {
    const r = _upd.apply(this, arguments);
    try {
      for (let i = G.ents.length - 1; i >= 0; i--) if (isDrone(G.ents[i]) && G.ents[i].dead) G.ents.splice(i, 1);
      if (!G.started || !G.player || G.scene !== WORLD || G.dead) return r;
      const s = B18.siteOf('robot'); if (!s) return r;
      const q = Qr(), p = G.player, air = G.ents.filter(e => isDrone(e) && !e.dead).length;
      const near = B18.inRect(s, p.x, p.y, NEAR);
      if (!near) { launchT = 1.2; if (!B18.inRect(s, p.x, p.y, 600)) warned = false; return r; }
      if (q.cl || (q.dr | 0) + air >= B18.DRONES || air >= B18.DRONE_AIR) return r;
      launchT -= clamp(dt || 0, 0, 0.1);
      if (launchT > 0) return r;
      launch(s); launchT = 3.2 + Math.random() * 1.4;
      if (!warned) { warned = true; UI.toast('⚠ ' + T('b18droneWarn'), 'red'); }
    } catch (e) { console.warn('dr18', e); }
    return r;
  };
  // drawing: ground shadow, a red target ring when it closes in, the body at its flight height, the blinking sensor
  function drawDrone(ctx, e) {
    const alt = e.alt || 0, fr = ENV.b18.droneFrame(((G.t * 26) | 0) % 4);
    ctx.save();
    ctx.fillStyle = `rgba(10,8,6,${Math.max(0.12, 0.34 - alt / 120)})`; ctx.beginPath(); ctx.ellipse(e.x, e.y, Math.max(6, 12 - alt * 0.15), Math.max(2.2, 4 - alt * 0.05), 0, 0, TAU); ctx.fill();
    if (e.st === 'seek' && G.player) { const d = Math.hypot(G.player.x - e.x, G.player.y - e.y); if (d < 170) { const a = (1 - d / 170) * (0.55 + 0.45 * Math.sin(G.t * 16)); ctx.strokeStyle = `rgba(255,70,50,${a})`; ctx.lineWidth = 1.2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.ellipse(e.x, e.y, 14, 5, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }
    ctx.translate(e.x, e.y - alt); ctx.rotate(e.st === 'seek' ? Math.cos(e.ang) * 0.2 : 0);
    ctx.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h);
    if (e.hit > 0) { ctx.globalAlpha = Math.min(1, e.hit * 4); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(fr.c, -fr.ax, -fr.ay, fr.w, fr.h); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    const on = e.blink > 0 || (e.st === 'up' && Math.sin(G.t * 20) > 0);
    const g = ctx.createRadialGradient(0, 1.6, 0, 0, 1.6, on ? 9 : 4); g.addColorStop(0, on ? 'rgba(255,90,60,0.95)' : 'rgba(200,40,30,0.5)'); g.addColorStop(1, 'rgba(255,40,20,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 1.6, on ? 9 : 4, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const _de = drawEnt;
  drawEnt = function (ctx, e) { if (isDrone(e)) { if (!e.dead) try { drawDrone(ctx, e); } catch (er) {} return; } return _de.apply(this, arguments); };
  // night: the sensor shows in the dark
  if (typeof ambGlow === 'function') {
    const _ag = ambGlow;
    ambGlow = function (gx, nk, vis) {
      _ag.apply(this, arguments);
      if (!(nk > 0.2) || typeof lightSpr !== 'function') return;
      for (const e of G.ents) { if (!isDrone(e) || e.dead || !vis(e.x, e.y)) continue; const on = e.blink > 0, r = on ? 14 : 6; gx.globalAlpha = Math.min(1, nk) * (on ? 0.95 : 0.5); gx.drawImage(lightSpr('#ff3a24', -1), e.x - r, e.y - (e.alt || 0) + 1.6 - r, r * 2, r * 2); gx.globalAlpha = 1; }
    };
  }
  // sounds: a sharp beep (faster as it closes in) and the rotor spool-up at launch
  if (typeof SoundEngine !== 'undefined') {
    const P = SoundEngine.prototype, _play = P.play;
    P.play = function (e, w) {
      if (e.name === 'drone18') {
        if (this.offline) return;
        try {
          const o = e.o || {}, pan = (e.pan || 0) * 0.8, vol = Math.max(0.18, e.vol === undefined ? 1 : e.vol);
          if (o.k === 'up') { const b = this.bus(w, 0.32 * vol, pan, 0.08); this.tone('sawtooth', w, 0.9, 90, 360, b, 0.22, 0.06); this.tone('square', w, 0.9, 180, 720, b, 0.08, 0.06); this.burst(w, 0.9, 'bandpass', 1400, 2.4, b, 0.25, 0.08); }
          else { const b = this.bus(w, (0.16 + 0.14 * (o.p || 0)) * vol, pan, 0.04); const f = 1700 + 500 * (o.p || 0); this.tone('square', w, 0.06, f, f, b, 0.3, 0.002); this.tone('sine', w, 0.06, f * 2, f * 2, b, 0.12, 0.002); }
        } catch (er) {}
        return;
      }
      return _play.call(this, e, w);
    };
  }
  ENEMY.drone = { hp: 20, sp: SP, dmg: 0, range: CONTACT, cd: 1, aggro: 400, coin: 0, group: 'robot', fly: 1, drone: 1 };
  return { launch, detonate, pop, isDrone };
})();

// ------------------------------------------------------------------ 5. ?t1818: the test start
(function () {
  if (!V1818.TEST) return;
  const T18 = { done: 0 }; V1818.T18 = T18;
  const tp = (x, y) => V1817.tp(x, y);
  V1818.tp = tp;
  function kit() { for (const [id, n] of [['rifle', 1], ['ammoR', 150], ['pistol', 1], ['ammo', 60], ['medkit', 4], ['grenade', 3]]) invAdd(id, n); }
  function setup() {
    const p = G.player; G.time = Math.max(G.time, 10 * 60);
    const gp = B17.giverSpot();
    if (V1818.MODE === 'alien' || V1818.MODE === 'robot') {
      kit(); B18.sites(); B17.st().q = 1; B18.st().q = 1;
      const s = B18.siteOf(V1818.MODE); if (s) tp(s.x, s.y + B18.HH + 70);
      if (typeof nudgeToFree === 'function' && !boxFree(p.x, p.y)) nudgeToFree(p);
    } else if (V1818.MODE === 'night') {
      kit();
      const us = (window.ufosNear119 ? window.ufosNear119(p.x, p.y, 4000) : []).filter(u => u.sq && !(G.ufoGave || {})[u.sq]).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      if (us[0]) tp(us[0].x, us[0].y + 150);
      if (typeof nudgeToFree === 'function' && !boxFree(p.x, p.y)) nudgeToFree(p);
      G.time = 23 * 60 + 57;
    } else {
      if (V1818.MODE === 'hud') { for (const [id, n] of [['bat', 1], ['pistol', 1], ['ammo', 24], ['medkit', 2], ['grenade', 2], ['bandage', 3]]) invAdd(id, n); G.coins += 250; }
      if (gp) tp(gp.x, gp.y + 36);
    }
    try { document.body.classList.remove('hud-off'); if (typeof mapApplyVis === 'function') mapApplyVis(); if (UI.measureHud) UI.measureHud(); } catch (e) {}
    UI.toast(T('t18title') + (V1818.MODE ? ' · ' + V1818.MODE : ''), 'gold'); UI.refresh();
  }
  const _frame = UI.frame;
  UI.frame = function () {
    const r = _frame.apply(this, arguments);
    try { if (!T18.done && G.started && G.player && G.scene === WORLD && G.frame > 20 && G.uiOpen !== 'menu') { T18.done = 1; setup(); } } catch (e) { console.warn('t1818', e); }
    return r;
  };
})();
