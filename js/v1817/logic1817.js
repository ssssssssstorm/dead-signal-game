'use strict';
// ===== v1.18.17 =====
// 1. tamed pets are real targets: every hostile goes after a pet like after the player / the village dog (pets stay unkillable:
//    they lie down and get up after ~12 s, see tameUpdate in logic1816).
// 2. teleport home (rewarded ad) while riding: the player arrives at the home door like on foot, the horse / car / motorcycle is parked
//    next to them (saved with its new position); with no free spot nearby it stays where it was.
// 3. the factory gate guards shoot hostiles near the gate (line of sight, short range, v1.18.16 gunshot sound, soldier damage).
// 4. an interstitial after the final credits («Вернуться в игру»), through the platform layer (paused and muted while it runs).
// 5. a bed in any house: at night (18:30–07:00) a full sleep until morning like at home; by day the old short rest stays.
// 6. a villager near the start gives two jobs: clear the big bandit base and the big military base (seeded, 400–900 m away).
// 7. ?t1817 test flag (URL only, never writes the main save): =horse, =factory, =final, =pet.
const V1817 = (function () {
  const m = /[?&]t1817(?:=([a-z]+))?/.exec(location.search);
  return { TEST: !!m, MODE: (m && m[1]) || '' };
})();

// ------------------------------------------------------------------ 7a. test flag: never touch the main save
if (V1817.TEST) {
  try {
    const _si = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) { if (typeof k === 'string' && /^ds_save/.test(k)) return; return _si.apply(this, arguments); };
  } catch (e) {}
  const _sn = saveNow; saveNow = function () { return; };
  const _ss = saveSoon; saveSoon = function () { return; };
  void _sn; void _ss;
}

// ------------------------------------------------------------------ 1. pets are targets
(function () {
  const isPet = (o) => !!(o && o.tame && o.kind === 'pet' && !o.dead && !o.down);
  const hostile = (e) => !!(e && e.kind === 'enemy' && !e.dead && !e.down && !e.caged);
  const _foe = isFoe;
  isFoe = function (a, b) {
    if (a && b && a !== b) { if (hostile(a) && isPet(b)) return true; if (hostile(b) && isPet(a)) return true; }
    return _foe.apply(this, arguments);
  };
  const _ph = pickHostile;
  pickHostile = function (e, sense) {
    const r = _ph.apply(this, arguments);
    if (!hostile(e) || (e.def && e.def.boss)) return r;
    // a pet that just bit this enemy is answered first
    const pb = e._petBy;
    if (isPet(pb) && G.t - (e._petT || -99) < 4 && Math.hypot(pb.x - e.x, pb.y - e.y) < 220) return pb;
    let best = null, bd = 1e9; const lim = Math.max(sense || 0, 120);
    for (const o of G.ents) { if (!isPet(o)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < lim && d < bd) { bd = d; best = o; } }
    if (!best) return r;
    if (!r) return best;
    const dr = Math.hypot(r.x - e.x, r.y - e.y);
    return bd < dr * 0.75 ? best : r;
  };
  const _he = hurtEnemy;
  hurtEnemy = function (e, dmg, src) {
    if (e && src && src.tame && src.kind === 'pet') { e._petBy = src; e._petT = G.t; }
    return _he.apply(this, arguments);
  };
  // a pet hit by an enemy: lose HP, at 0 lie down (tameUpdate gets it up again after ~12 s); never dies, no "help!" bark
  const _ha = hurtAlly;
  hurtAlly = function (e, dmg, src) {
    if (!(e && e.tame && e.kind === 'pet')) return _ha.apply(this, arguments);
    if (e.dead || e.down) return;
    dmg = Math.max(1, Math.round(dmg)); e.hp -= dmg; e.hit = 0.18;
    if (src) { const dx = e.x - src.x, dy = e.y - src.y, d = Math.hypot(dx, dy) || 1; moveEnt(e, dx / d * 5, dy / d * 5); if (!e._tgt || e._tgt.dead) e._tgt = src; }
    G.floats.push({ x: e.x, y: e.y - 24, txt: '-' + dmg, col: '#e8c070', life: 0.8 }); ev('hit', e.x, e.y);
    for (let i = 0; i < 4; i++) G.parts.push({ k: 'dust', x: e.x + (Math.random() - 0.5) * 8, y: e.y - 4 - Math.random() * 6, vx: (Math.random() - 0.5) * 30, vy: -6 - Math.random() * 16, life: 0.4, max: 0.4 });
    if (e.hp <= 0) {
      e.hp = 0; e.down = true; e.downT = 0; e.atk = 0; e.anim = 'idle'; e._tgt = null; e.fall = src && src.x <= e.x ? 1 : -1;
      ev('die', e.x, e.y, { key: e.key }); G.floats.push({ x: e.x, y: e.y - 30, txt: T('tameDown'), col: '#c8b890', life: 1.4 });
    }
  };
})();

// ------------------------------------------------------------------ 2. teleport home while riding
(function () {
  const SPOTS = [[44, 22], [-44, 22], [56, 42], [-56, 42], [0, 54], [74, 10], [-74, 10], [32, 72], [-32, 72], [96, 34], [-96, 34], [0, 90], [120, 60], [-120, 60]];
  function park(m) {
    const p = G.player, free = m.ride === 'horse' ? horseFree : carFree;
    for (const [dx, dy] of SPOTS) {
      const x = Math.round(p.x + dx), y = Math.round(p.y + dy);
      if (!free(x, y)) continue;
      m.x = x; m.y = y; m.hx = x; m.hy = y; m.tx = x; m.ty = y; m.cid = undefined; m.persist = 1;
      m.anim = 'idle'; m.state = 'idle'; m.flip = dx > 0; m.dir = 'side';
      if (!G.ents.includes(m)) G.ents.push(m);
      return true;
    }
    return false;
  }
  const _gh = goHome;
  goHome = function () {
    const m = G.mount && !G.mount.dead ? G.mount : null;
    if (!m) return _gh.apply(this, arguments);
    // get off first: updateMount pins the player to the ride every frame, which was pulling them back to where the ride stood
    G.mount = null; const p = G.player; p.anim = 'idle';
    const r = _gh.apply(this, arguments);
    if (!r) { G.mount = m; p.x = m.x; p.y = m.y; p.anim = 'sit'; return r; }
    park(m);   // no free spot near the home: the ride simply stays where the player left it
    if (typeof saveSoon === 'function') saveSoon();
    return r;
  };
  V1817.parkRide = park;
})();

// ------------------------------------------------------------------ 3. factory guards shoot hostiles near the gate
(function () {
  const GR = 210, GDMG = 12;
  function los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 3);
    for (let i = 2; i < n - 1; i++) { const k = i / n; if (solidAt(ax + (bx - ax) * k, ay + (by - ay) * k)) return false; }
    return true;
  }
  const okTarget = (o) => o && o.kind === 'enemy' && !o.dead && !o.down && !o.caged && !o.tame;
  function guardTick(e, dt) {
    e._gcd = (e._gcd || 0.4) - dt; e._gscan = (e._gscan || 0) - dt;
    if (e._gscan <= 0) {
      e._gscan = 0.25 + Math.random() * 0.06; let best = null, bd = 1e9;
      for (const o of G.ents) { if (!okTarget(o)) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d > GR || d >= bd) continue; if (!los(e.x, e.y - 1, o.x, o.y - 1)) continue; best = o; bd = d; }
      e._gt = best;
    }
    const t = e._gt; if (!okTarget(t)) { e._gt = null; return; }
    const dx = t.x - e.x, dy = t.y - e.y, d = Math.hypot(dx, dy);
    if (d > GR + 20) { e._gt = null; return; }
    if (Math.abs(dx) > Math.abs(dy) * 0.8) { e.dir = 'side'; e.flip = dx < 0; } else e.dir = dy > 0 ? 'down' : 'up';
    if (e._gcd > 0) return;
    if (!los(e.x, e.y - 1, t.x, t.y - 1)) { e._gt = null; return; }
    e._gcd = 1.15 + Math.random() * 0.5;
    ev('shot', e.x, e.y, { ek: e.key });
    const side = e.dir === 'side', mx = e.x + (side ? (e.flip ? -14 : 14) : 3), my = e.y - (e.dir === 'up' ? 20 : 15);
    G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.06, max: 0.06 });
    G.parts.push({ k: 'shell', x: e.x + (e.flip ? 3 : -3), y: e.y - 15, vx: (e.flip ? 1 : -1) * 24, vy: -55, gy: e.y + 3, life: 1.2, max: 1.2 });
    hurtEnemy(t, Math.round(GDMG * (0.9 + Math.random() * 0.2)), e);
  }
  const _ua = updateAlly;
  updateAlly = function (e, dt, p) {
    const r = _ua.apply(this, arguments);
    if (e && e.post && (e.fq === 'guard' || e.gateGuard) && G.scene === WORLD && !G.dead) guardTick(e, dt);
    return r;
  };
})();

// ------------------------------------------------------------------ 4. interstitial after the final credits
(function () {
  async function finalAd() {
    if (V1817.TEST) {   // local test: the platform's own (fake) interstitial, paused + muted like the real one
      G.adPause = true; G.keys = {}; if (typeof applyAudioState === 'function') applyAudioState();
      try { await PLATFORM.showInterstitial(); } catch (e) {} finally { G.adPause = false; G.keys = {}; if (typeof applyAudioState === 'function') applyAudioState(); }
      V1817.adShown = (V1817.adShown || 0) + 1; return;
    }
    if (window.AD119) window.AD119.last = 0;   // the minigame throttle must not eat this one
    if (typeof window.adAfterWin119 === 'function') { try { await window.adAfterWin119(); } catch (e) {} }
  }
  V1817.finalAd = finalAd;
  if (typeof FQC !== 'undefined' && FQC && typeof FQC.play === 'function') {
    const _play = FQC.play;
    FQC.play = function (name, onRead, onClose) {
      return _play.call(this, name, onRead, function () { try { if (onClose) onClose.apply(this, arguments); } finally { setTimeout(finalAd, 60); } });
    };
  }
})();

// ------------------------------------------------------------------ 5. a full night's sleep in any house
(function () {
  const night = () => G.time >= 18 * 60 + 30 || G.time < 7 * 60;
  const _sl = sleepBed;
  sleepBed = function () {
    const S = G.scene, b = S && S.b;
    if (b && b.role !== 'home' && night()) { const r0 = b.role; b.role = 'home'; try { return _sl.apply(this, arguments); } finally { b.role = r0; } }
    return _sl.apply(this, arguments);
  };
})();

// ------------------------------------------------------------------ 5b. a grenade costs 100 ¢ at the traders (list price = p × BUY_MUL 2; was 28 → 56).
// Crafting (2 grenades per recipe) is unchanged; the sell-back price follows the usual 40 % (20 ¢).
if (typeof ITEMS !== 'undefined' && ITEMS.grenade) ITEMS.grenade.p = 50;

// ------------------------------------------------------------------ 6. two big enemy bases
const B17 = (function () {
  const BW = 480, BH = 320, HW = BW / 2, HH = BH / 2;
  const KINDS = ['bandit', 'mil'];
  const REW = { bandit: 250, mil: 300 }, XP = { bandit: 80, mil: 100 };
  // defenders: [dx, dy] from the base centre (inside the fence, clear of every collider)
  const DEF = {
    bandit: [[-22, 26], [16, 32], [-46, -26], [-150, -58], [-118, -52], [150, -62], [182, -56], [-62, 126], [62, 126], [172, 92], [-196, 6], [104, 40]],
    mil: [[-168, -70], [-84, -72], [-28, -76], [104, -50], [152, -54], [-64, 108], [64, 108], [22, 4], [108, 28], [-150, 62], [194, 112]]
  };
  const TOT = { bandit: DEF.bandit.length, mil: DEF.mil.length };
  const st = () => {
    if (!G.b17 || typeof G.b17 !== 'object') G.b17 = fresh();
    for (const k of KINDS) { const b = G.b17.b[k] = G.b17.b[k] || {}; b.dead = Array.isArray(b.dead) ? b.dead : []; }
    return G.b17;
  };
  const fresh = () => ({ q: 0, done: 0, b: { bandit: { dead: [], cl: 0, paid: 0, loot: 0 }, mil: { dead: [], cl: 0, paid: 0, loot: 0 } } });
  const alive = (k) => Math.max(0, TOT[k] - st().b[k].dead.length);

  // ---------- the quest giver: the village nearest the start ----------
  const GV = { key: '', pos: null };
  function giverSpot() {
    if (!WG || !WG.spawn) return null;
    const key = WG.seed + '|' + WG.spawn[0] + ',' + WG.spawn[1];
    if (GV.key === key) return GV.pos;
    GV.key = key; GV.pos = null;
    const sx = WG.spawn[0], sy = WG.spawn[1];
    let best = null, bd = 1e9;
    const i0 = Math.round(sx / RS), j0 = Math.round(sy / RS);
    for (let rr = 1; rr <= 2 && !best; rr++) for (let j = j0 - rr; j <= j0 + rr; j++) for (let i = i0 - rr; i <= i0 + rr; i++) {
      const v = village(i, j); if (!v || !v.camp) continue;
      const d = Math.hypot(v.camp.x - sx, v.camp.y - sy); if (d < bd) { bd = d; best = v; }
    }
    const inB = (v, x, y) => (v.buildings || []).some(b => x > b.x - 18 && x < b.x + b.w + 18 && y > b.y - 30 && y < b.y + b.h + 18) || (v.farm && x > v.farm.x - 14 && x < v.farm.x + v.farm.w + 14 && y > v.farm.y - 14 && y < v.farm.y + v.farm.h + 14);
    if (best) {
      for (const [dx, dy] of [[-46, 70], [48, 70], [-74, 36], [76, 36], [0, 88], [-96, 78], [96, 78], [0, -64], [-120, 20], [120, 20]]) {
        const x = Math.round(best.camp.x + dx), y = Math.round(best.camp.y + dy);
        if (waterV(x, y) > -0.06 || (typeof isSwamp === 'function' && isSwamp(x, y)) || inB(best, x, y)) continue;
        GV.pos = { x, y, v: best.name }; break;
      }
    }
    if (!GV.pos && WG.home && WG.home.b) { const b = WG.home.b; GV.pos = { x: Math.round(b.x + b.w + 50), y: Math.round(b.y + b.h + 40), v: null }; }
    return GV.pos;
  }
  function giverDesc() { const d = npcDesc('b17giver' + ((WG && WG.seed) || 1), 'civ'); return d; }

  // ---------- base sites: seeded, far land, dry, off roads / villages / sites, reachable ----------
  let SITES = null, SKEY = '';
  const siteKey = () => (WG.seed || 1) + '|' + (WG.spawn ? WG.spawn.join(',') : '') + '|' + (WG.home && WG.home.b ? WG.home.b.x + ',' + WG.home.b.y : '') + '|' + (WG.tower ? WG.tower.x + ',' + WG.tower.y : '') + '|' + (V1817.TEST ? 't' : '');
  const _sb = siteBlock;   // the original: the bases never feed back into the placement of anything that already exists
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
  const facHit = (fq, u) => Math.abs(u.x - fq.x) < FAC.W / 2 + 380 && u.y > fq.y - FAC.D - 380 && u.y < fq.y + 420;
  function whyNot(x, y, S2) {
    if (WG.home && typeof inHomeArea === 'function' && inHomeArea(x, y, HW + 260)) return 'home';
    if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 700) return 'tower';
    if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 600) return 'spawn';
    const fq = G.finalQ && G.finalQ.x != null ? G.finalQ : null;
    // the factory: same test as the factory finder uses on these points (see the ufosNear119 hook below), so a factory placed after the
    // bases never moves a base on a later load, and an older factory keeps the bases off its compound
    if (fq && keyPts(x, y).some(q => facHit(fq, q))) return 'factory';
    // inside the fence (+ a thin margin): dry, no swamp, no road, no village, no cave / camp; the outer ring only has to be walkable land
    for (let dx = -HW - 30; dx <= HW + 30; dx += 30) for (let dy = -HH - 40; dy <= HH + 70; dy += 30) {
      const px = x + dx, py = y + dy, ring = Math.abs(dx) > HW + 4 || dy < -HH - 4 || dy > HH + 30;
      if (ring ? waterV(px, py) > 0 : (waterV(px, py) > -0.05 || isSwamp(px, py))) return 'water';
      if (roadDist(px, py) < ROAD_HW + (ring ? 4 : 14)) return 'road';
      if (villageBlock(px, py, ring ? 10 : 50)) return 'village';
      if (_sb(px, py, ring ? 0 : 16)) return 'site';
    }
    for (let dy = HH + 70; dy <= HH + 330; dy += 40) for (const dx of [-50, 0, 50]) if (waterV(x + dx, y + dy) > 0 || isSwamp(x + dx, y + dy)) return 'track';
    if (S2) for (const k of ['ufos', 'cars', 'horses', 'military', 'robots', 'battles', 'saddles', 'petrol']) for (const q of S2[k] || []) if (Math.abs(q.x - x) < HW + 140 && Math.abs(q.y - y) < HH + 140) return 's2' + k;
    try { if (typeof wrecksNear === 'function') for (const w of wrecksNear(x, y + 120, 700)) { const cl = ({ tank: [0, 6, 100, 64], plane: [-40, 26, 220, 100], boat: [24, 12, 76, 48] })[w.type] || [0, 18, 330, 74], wx = w.x + cl[0], wy = w.y + cl[1];
      if (wx + cl[2] > x - HW - 90 && wx - cl[2] < x + HW + 90 && wy + cl[3] > y - HH - 90 && wy - cl[3] < y + HH + 380) return 'wreck'; } } catch (e) {}
    try { if (typeof window.ufosNear119 === 'function' && UF0(x, y, 900).some(u => Math.abs(u.x - x) < HW + 260 && Math.abs(u.y - y) < HH + 260)) return 'ufo'; } catch (e) {}
    return '';
  }
  const freeAt = (x, y, S2) => !whyNot(x, y, S2);
  let UF0 = (x, y, r) => window.ufosNear119(x, y, r);
  // candidates: the free land sits in the middle of the road-grid cells (villages are at the grid nodes, roads on the grid lines),
  // so every cell centre in the ring is tried with a fan of offsets; the cell order is seeded per base kind
  const OFFS = [[0, 0], [80, 0], [-80, 0], [0, 80], [0, -80], [160, 0], [-160, 0], [0, 160], [0, -160], [120, 120], [-120, 120], [120, -120], [-120, -120], [240, 0], [-240, 0], [0, 240], [0, -240], [240, 160], [-240, 160], [240, -160], [-240, -160], [320, 0], [-320, 0], [0, 300], [0, -300]];
  function computeSites() {
    const G0 = V1817.TEST ? giverSpot() : null;
    const o = G0 ? { x: G0.x, y: G0.y } : { x: WG.spawn[0], y: WG.spawn[1] };
    const RINGS = V1817.TEST ? [[650, 3400], [650, 5200], [4200, 8800]] : [[4200, 8800], [3600, 10500]], GAP = V1817.TEST ? 700 : 2500;
    let S2 = null; try { S2 = stage2Sites(); } catch (e) {}
    const seed = (WG.seed || 1) | 0, out = [];
    if (typeof V1816 !== 'undefined') V1816.VALL++;
    try {
      for (const kind of KINDS) for (const R0 of RINGS) {
        if (out.some(q => q.kind === kind)) break;
        const cells = [], i0 = Math.floor((o.x - R0[1]) / RS) - 1, i1 = Math.floor((o.x + R0[1]) / RS) + 1, j0 = Math.floor((o.y - R0[1]) / RS) - 1, j1 = Math.floor((o.y + R0[1]) / RS) + 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * RS, y = (j + 0.5) * RS, d = Math.hypot(x - o.x, y - o.y); if (d < R0[0] - 400 || d > R0[1] + 400) continue; cells.push({ x, y, h: hash2(i * 13 + (seed % 9973), j * 7 + 3, kind === 'bandit' ? 171 : 173) }); }
        cells.sort((a, b) => a.h - b.h);
        let proofs = 0, found = null;
        for (const cl of cells) { for (const [dx, dy] of OFFS) {
          const x = Math.round(cl.x + dx), y = Math.round(cl.y + dy), d = Math.hypot(x - o.x, y - o.y);
          if (d < R0[0] || d > R0[1]) continue;
          if (out.some(q => Math.hypot(q.x - x, q.y - y) < GAP)) continue;
          if (!freeAt(x, y, S2)) continue;
          if (proofs++ < 8 && !reachable(o, { x, y: y + HH + 70 })) continue;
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
    try { SITES = computeSites(); } catch (e) { console.warn('b17 sites', e); SITES = []; }
    return SITES;
  }
  const siteOf = (kind) => (sites() || []).find(s => s.kind === kind) || null;
  const inRect = (s, x, y, pad = 0) => x > s.x - HW - pad && x < s.x + HW + pad && y > s.y - HH - pad && y < s.y + HH + pad;
  // the factory's site search must not drop the factory on a base: the finder skips "UFOs" in its yard, so the bases are listed there too
  if (typeof window.ufosNear119 === 'function') {
    const _un = window.ufosNear119; UF0 = _un;
    window.ufosNear119 = function (x, y, rad) {
      const r = _un.apply(this, arguments);
      try { if (rad >= 1000 && SITES) for (const s of SITES) for (const q of keyPts(s.x, s.y)) if (Math.hypot(q.x - x, q.y - y) < rad) r.push({ x: q.x, y: q.y, b17: 1 }); } catch (e) {}
      return r;
    };
  }
  CH.bigs.push(() => { const S = SITES; if (!S || !S.length) return null; const s = G.player ? S.reduce((a, b) => (Math.hypot(a.x - G.player.x, a.y - G.player.y) < Math.hypot(b.x - G.player.x, b.y - G.player.y) ? a : b)) : S[0]; return { x0: s.x - HW - 40, y0: s.y - HH - 160, x1: s.x + HW + 40, y1: s.y + HH + 60 }; });

  // ---------- building a base into a chunk ----------
  function sRect(c, x, y, w, h) {
    const a0 = Math.max(0, Math.floor((x - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - c.x) / CELL)), b0 = Math.max(0, Math.floor((y - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - c.y) / CELL));
    for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = 1;
  }
  function inject(c, s) {
    // cleared zone: the compound + a trampled ring, and an approach track from the gate (so the gate is never walled in by forest)
    const x0 = s.x - HW - 60, x1 = s.x + HW + 60, y0 = s.y - HH - 60, y1 = s.y + HH + 60;
    const tx0 = s.x - 76, tx1 = s.x + 76, ty1 = s.y + HH + 340;
    if (x1 < c.x || x0 > c.x + CS || ty1 < c.y || y0 - 170 > c.y + CS) return;
    const inC = (x, y) => x >= c.x && y >= c.y && x < c.x + CS && y < c.y + CS;
    const inY = (o) => o.x > x0 && o.x < x1 && o.y > y0 && o.y < y1;
    const inT = (o) => o.x > tx0 && o.x < tx1 && o.y >= y1 - 2 && o.y < ty1;
    const cx = s.x, cy = s.y, B = ENV.b17, J = ENV.junk || {}, CR = ENV.cars || {};
    clearGround(cx, cy + 4, HW + 50, HH + 50, c);
    clearGround(cx, cy + HH + 190, 54, 170, c);
    const wipe = (X0, Y0, X1, Y1) => { const a0 = Math.max(0, Math.floor((X0 - c.x) / CELL)), a1 = Math.min(CG, Math.ceil((X1 - c.x) / CELL)), b0 = Math.max(0, Math.floor((Y0 - c.y) / CELL)), b1 = Math.min(CG, Math.ceil((Y1 - c.y) / CELL));
      for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) if (c.solid[b * CG + a] === 1) c.solid[b * CG + a] = 0; };
    wipe(x0, y0, x1, y1);
    c.spawns = (c.spawns || []).filter(d => d.b17 || !inY(d));
    c.inter = (c.inter || []).filter(i => i.b17 || !inY(i));
    c.objs = c.objs.filter(o => o.b17 || !inY(o) || o.mark || o.k === 'card' || o.k === 'stamp');
    c.trees = (c.trees || []).filter(t => !inY(t));
    // the track: trees, rocks, bushes, stumps, logs and grass out of the way (with their colliders); anything else keeps its collider
    { const NAT = new Set([].concat(ENV.rocks || [], ENV.bushes || [], ENV.tufts || [], ENV.flowers || [], ENV.tallGrass || [], [ENV.stump, ENV.log]).filter(Boolean));
      c.trees = c.trees.filter(t => !inT(t));
      c.objs = c.objs.filter(o => o.b17 || !inT(o) || !(o.k === 'tuft' || NAT.has(o.spr)));
      wipe(tx0, y1, tx1, ty1);
      for (const o of c.objs) if (!o.b17 && inT(o)) { if (o.rect) sRect(c, o.x + o.rect[0], o.y + o.rect[1], o.rect[2], o.rect[3]); else if (o.r) sRect(c, o.x - o.r, o.y - 1 - o.r, o.r * 2, o.r * 2); } }
    c.lights = (c.lights || []).filter(l => !l.b17); c.fires = (c.fires || []).filter(f => !f.b17);
    // keep a card / stamp collectible that landed inside (no collider); everything else of the wild is gone
    const put = (spr, x, y, o = {}) => {
      if (!spr) return null; if (Array.isArray(spr)) spr = spr[0];
      x = Math.round(x); y = Math.round(y);
      if (o.r) sRect(c, x - o.r, y - o.r * 0.7, o.r * 2, o.r * 1.2);
      if (o.rect) sRect(c, x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]);
      if (!inC(x, y)) return null;
      const ob = Object.assign({ k: 'prop', spr, x, y, shadow: spr.w ? spr.w * 0.3 : 8, b17: 1 }, o);
      c.objs.push(ob); return ob;
    };
    const dec = (spr, x, y) => { if (spr && inC(x, y)) c.objs.push({ k: 'decal', spr: Array.isArray(spr) ? spr[0] : spr, x: Math.round(x), y: Math.round(y), shadow: 0, b17: 1 }); };
    const L = (x, y, rad, col, k, o) => { if (inC(x, y)) c.lights.push(Object.assign({ x, y, rad, col, k, b17: 1 }, o || {})); };
    const F = (x, y, sz, o) => { if (inC(x, y)) c.fires.push(Object.assign({ x, y, s: sz, b17: 1 }, o || {})); };
    const st0 = st().b[s.kind];
    if (s.kind === 'bandit') {
      // palisade: north side, south side with the gate, east / west runs
      for (let i = 0; i < 12; i++) put(B.bFenceH[(i * 7 + 1) % 3], cx - HW + 40 * i, cy - HH, { shadow: 0, rect: [0, -3, 40, 5] });
      for (let i = 0; i < 5; i++) { put(B.bFenceH[i % 3], cx - HW + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); put(B.bFenceH[(i + 2) % 3], cx + 40 + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); }
      for (let k = 0; k < 8; k++) { const y = cy - HH + 40 * (k + 1); put(B.bFenceV, cx - HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); put(B.bFenceV, cx + HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); }
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(B.bPost, cx + sx * HW, cy + sy * HH + 1, { shadow: 0, r: 4 });
      put(B.bGate, cx, cy + HH + 1, { shadow: 0, tall: 90 }); sRect(c, cx - 43, cy + HH - 4, 10, 7); sRect(c, cx + 33, cy + HH - 4, 10, 7);
      // shacks, tents, a tarp over the stash
      put(B.shackA, cx - 150, cy - 96, { rect: [-42, -28, 84, 26], tall: 80, shadow: 0 });
      put(B.shackB, cx + 150, cy - 100, { rect: [-42, -28, 84, 26], tall: 80, shadow: 0 });
      put(ENV.tent, cx - 44, cy - 112, { rect: [-13, -9, 26, 9] });
      put(ENV.tent2 || ENV.tent, cx + 46, cy - 118, { rect: [-13, -9, 26, 9] });
      put(B.tarp, cx + 176, cy + 52, { shadow: 0, tall: 70 });
      put(ENV.crate, cx + 164, cy + 46, { rect: [-8, -8, 16, 8] }); put(ENV.crate2 || ENV.crate, cx + 186, cy + 52, { rect: [-8, -8, 16, 8] });
      // the camp fire with log seats
      put(ENV.firepit, cx - 10, cy - 4, { r: 5, shadow: 0 }); F(cx - 10, cy - 8, 0.85); L(cx - 10, cy - 10, 190, [255, 150, 70], 0.95, { fire: 1 });
      put(ENV.log, cx - 40, cy + 4, { shadow: 6 }); put(ENV.log, cx + 22, cy + 10, { shadow: 6, flip: true }); put(ENV.log, cx - 12, cy - 30, { shadow: 6 });
      // burn barrels
      put(ENV.barrelFire || ENV.barrel, cx - 204, cy + 122, { r: 6 }); F(cx - 204, cy + 108, 0.5, { barrel: 1 }); L(cx - 204, cy + 106, 120, [255, 130, 50], 0.9, { fire: 1 });
      put(ENV.barrelFire || ENV.barrel, cx + 96, cy + 128, { r: 6 }); F(cx + 96, cy + 114, 0.5, { barrel: 1 }); L(cx + 96, cy + 112, 120, [255, 130, 50], 0.9, { fire: 1 });
      // barrels and junk
      put(ENV.barrel, cx + 208, cy - 36, { r: 6 }); put(ENV.barrelRed || ENV.barrel, cx + 220, cy - 22, { r: 6 }); put(ENV.barrel, cx - 214, cy - 30, { r: 6 });
      put(CR.burnt, cx - 140, cy + 84, { rot: 0.12, shadow: 30, rect: [-30, -12, 60, 16] });
      put(J.tires, cx - 212, cy + 62, { r: 8 }); put(J.scrap, cx - 96, cy + 132, {}); put(J.drum, cx + 118, cy - 40, { r: 6 }); put(J.planks, cx - 76, cy - 62, {}); put(J.block, cx + 58, cy + 74, { r: 6 }); put(J.tires, cx + 214, cy + 24, { r: 8 });
      put(ENV.ammoBox || ENV.crate, cx - 102, cy - 70, { rect: [-7, -6, 14, 6] });
      for (const [x, y] of [[-60, 40], [120, 100], [-170, -20], [40, -60], [200, 130], [-30, 110]]) dec(ENV.debris, cx + x, cy + y);
      put(ENV.lantern, cx - 54, cy + 146, { r: 3 }); L(cx - 54, cy + 134, 120, [255, 210, 140], 0.8, { lamp: 1 });
      L(cx - 150, cy - 110, 90, [255, 200, 120], 0.6, { win: { x: cx - 150, y: cy - 118 } }); L(cx + 150, cy - 114, 90, [255, 200, 120], 0.6, { win: { x: cx + 150, y: cy - 122 } });
      // outside: rocks and bushes at the corners
      const rk = ENV.rocks || [], bs = ENV.bushes || [];
      for (const [x, y, k] of [[-HW - 20, -HH + 30, 0], [HW + 22, HH - 20, 1], [-HW - 16, HH + 10, 2]]) put(rk[k % Math.max(1, rk.length)], cx + x, cy + y, { r: 5 });
      for (const [x, y, k] of [[HW + 20, -HH + 10, 0], [-HW + 30, HH + 24, 1], [HW - 60, HH + 26, 2]]) put(bs[k % Math.max(1, bs.length)], cx + x, cy + y, { r: 7 });
    } else {
      // barbed-wire fence with a boom gate
      for (let i = 0; i < 12; i++) put(B.mFenceH[i % 2], cx - HW + 40 * i, cy - HH, { shadow: 0, rect: [0, -3, 40, 5] });
      for (let i = 0; i < 5; i++) { put(B.mFenceH[i % 2], cx - HW + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); put(B.mFenceH[(i + 1) % 2], cx + 40 + 40 * i, cy + HH, { shadow: 0, rect: [0, -3, 40, 5] }); }
      for (let k = 0; k < 8; k++) { const y = cy - HH + 40 * (k + 1); put(B.mFenceV, cx - HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); put(B.mFenceV, cx + HW, y, { shadow: 0, rect: [-3, -40, 6, 40] }); }
      put(B.mGate, cx, cy + HH + 1, { shadow: 0, tall: 100 }); sRect(c, cx - 44, cy + HH - 5, 12, 8); sRect(c, cx + 32, cy + HH - 5, 12, 8);
      L(cx - 38, cy + HH - 20, 120, [255, 230, 170], 0.8, { lamp: 1 }); L(cx + 38, cy + HH - 20, 120, [255, 230, 170], 0.8, { lamp: 1 });
      // watchtower, barracks, tents, flag
      put(B.tower, cx - 190, cy - 104, { rect: [-24, -7, 48, 9], tall: 160, shadow: 0 }); L(cx - 176, cy - 150, 200, [255, 240, 200], 0.75, { lamp: 1 });
      put(B.barracks, cx + 130, cy - 100, { rect: [-66, -36, 132, 34], tall: 110, shadow: 0 });
      L(cx + 96, cy - 104, 90, [255, 214, 150], 0.6, { win: { x: cx + 96, y: cy - 118 } }); L(cx + 164, cy - 104, 90, [255, 214, 150], 0.6, { win: { x: cx + 164, y: cy - 118 } });
      put(ENV.tent, cx - 96, cy - 110, { rect: [-13, -9, 26, 9] }); put(ENV.tent2 || ENV.tent, cx - 36, cy - 114, { rect: [-13, -9, 26, 9] });
      put(B.flag, cx + 22, cy - 34, { r: 3, tall: 100, shadow: 0 });
      // sandbags at the gate and along the west side, a camo net over the supply crates
      put(B.sand, cx - 72, cy + 132, { rect: [-20, -7, 40, 8], shadow: 0 }); put(B.sand, cx + 72, cy + 132, { rect: [-20, -7, 40, 8], shadow: 0 });
      put(B.sandV, cx - 196, cy + 70, { rect: [-7, -34, 14, 34], shadow: 0 });
      put(B.camo, cx + 168, cy + 56, { rect: [-40, -12, 80, 12], tall: 70, shadow: 0 });
      put(ENV.crate, cx - 150, cy + 16, { rect: [-8, -8, 16, 8] }); put(ENV.crate2 || ENV.crate, cx - 132, cy + 24, { rect: [-8, -8, 16, 8] }); put(ENV.ammoBox || ENV.crate, cx - 160, cy + 36, { rect: [-7, -6, 14, 6] });
      put(ENV.fcBags, cx + 54, cy + 66, { r: 6 }); put(ENV.gunrack, cx + 62, cy - 62, { rect: [-10, -4, 20, 5] });
      put(ENV.generator, cx + 214, cy - 30, { r: 8 }); L(cx + 214, cy - 44, 110, [255, 240, 190], 0.7, { lamp: 1 });
      put(ENV.barrel, cx - 214, cy - 40, { r: 6 }); put(ENV.barrel, cx - 202, cy - 30, { r: 6 }); put(J.cone, cx - 20, cy + 150, { r: 3 }); put(J.cone, cx + 20, cy + 150, { r: 3 });
      put(ENV.lantern, cx - 100, cy + 40, { r: 3 }); L(cx - 100, cy + 28, 120, [255, 214, 150], 0.8, { lamp: 1 });
      for (const [x, y] of [[-40, 60], [140, 120], [-120, -30], [60, -20]]) dec(ENV.debris, cx + x, cy + y);
      const rk = ENV.rocks || [], bs = ENV.bushes || [];
      for (const [x, y, k] of [[-HW - 20, HH - 30, 1], [HW + 22, -HH + 30, 2]]) put(rk[k % Math.max(1, rk.length)], cx + x, cy + y, { r: 5 });
      for (const [x, y, k] of [[-HW + 20, HH + 26, 0], [HW - 40, HH + 24, 2], [HW + 24, HH - 40, 1]]) put(bs[k % Math.max(1, bs.length)], cx + x, cy + y, { r: 7 });
    }
    // the loot crate: locked until the base is cleared
    const chx = s.kind === 'bandit' ? cx + 104 : cx + 120, chy = s.kind === 'bandit' ? cy - 66 : cy + 78;
    const chSpr = s.kind === 'bandit' ? (st0.loot ? B.chestBOpen : B.chestB) : (st0.loot ? B.chestMOpen : B.chestM);
    put(chSpr, chx, chy, { rect: [-9, -6, 18, 6], b17chest: s.kind, shadow: 10 });
    if (inC(chx, chy)) c.inter.push({ k: 'b17crate', kind: s.kind, x: chx, y: chy + 8, lab: 'b17open', b17: 1 });
    // defenders (only the living ones: a base never refills before it is cleared, and stays empty after)
    const dead = new Set(st0.dead);
    DEF[s.kind].forEach(([dx, dy], i) => {
      const x = cx + dx, y = cy + dy; if (!inC(x, y) || dead.has(i) || st0.cl) return;
      c.spawns.push({ key: s.kind === 'bandit' ? 'bandit' : 'military', x, y, kind: 'enemy', wander: 26, id: 'b17' + s.kind[0] + i, b17: s.kind, b17i: i });
    });
  }
  // the giver lives in his village's chunk
  function injectGiver(c) {
    const gp = giverSpot(); if (!gp) return;
    if (!(gp.x >= c.x && gp.y >= c.y && gp.x < c.x + CS && gp.y < c.y + CS)) return;
    if (c.spawns.some(d => d.id === 'b17giver')) return;
    const d = giverDesc();
    c.spawns.push({ key: d.key, x: gp.x, y: gp.y, kind: 'npc', talk: 'civ', id: 'b17giver', b17giver: 1, name: d.name, gender: d.gender, wander: 16, immortal: 1, dir: 'down' });
  }
  const _p2 = placeStage2;
  placeStage2 = function (c) {
    const r = _p2.apply(this, arguments);
    try { const S = sites(); if (S) for (const s of S) inject(c, s); injectGiver(c); } catch (e) { console.warn('b17 inject', e); }
    return r;
  };
  // the base's defenders get no "threat" extras (the count on the quest panel is exact)
  const _ts = threatSpawn;
  threatSpawn = function (e, d) { if ((d && d.b17) || (e && e.b17)) return _ts.call(this, e, undefined); return _ts.apply(this, arguments); };
  function dropChunks(s) { for (const [k, c] of [...CH.map]) if (c.x < s.x + HW + 200 && c.x + CS > s.x - HW - 200 && c.y < s.y + HH + 200 && c.y + CS > s.y - HH - 200) CH.map.delete(k); }

  // ---------- kills ----------
  const _ke = killEnemy;
  killEnemy = function (e) {
    const r = _ke.apply(this, arguments);
    try {
      if (e && e.b17 && e.b17i != null && G.scene === WORLD) {
        const Q = st(), b = Q.b[e.b17];
        if (b && !b.dead.includes(e.b17i)) {
          b.dead.push(e.b17i);
          const c = e.cid && CH.map.get(e.cid); if (c) c.spawns = c.spawns.filter(d => d.id !== e.id);
          if (b.dead.length >= TOT[e.b17] && !b.cl) {
            b.cl = 1; ev('quest');
            UI.toast('✔ ' + T(e.b17 === 'bandit' ? 'b17clB' : 'b17clM') + (Q.q ? ' · ' + T('b17retT') : ''), 'gold');
          }
          if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
        }
      }
    } catch (er) { console.warn('b17 kill', er); }
    return r;
  };

  // ---------- the giver: dialogue ----------
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (o[k] != null ? o[k] : m));
  function coinFx(n) { const p = G.player; G.parts.push({ k: 'coin', x: p.x, y: p.y - 30, vy: -30, life: 1.4, max: 1.4, val: n }); ev('coin'); }
  function giverTalk(e) {
    ev('talk'); const Q = st(), nm = NM({ ru: e.name[0], en: e.name[1] }), close = [{ t: T('close'), f: () => {} }];
    if (!Q.q) {
      UI.dialog(nm, fmt(T('b17ask'), { b: REW.bandit, m: REW.mil }), [{ t: T('b17yes'), f: () => {
        Q.q = 1; ev('quest'); UI.toast('🧭 ' + T('b17new') + ': ' + T('b17title'), 'gold');
        setTimeout(() => { if (!G.dialog) UI.dialog(nm, T('b17took'), close, e.key); }, 30);
        if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
      } }, { t: T('b17no'), f: () => {} }], e.key);
      return;
    }
    const pay = KINDS.filter(k => Q.b[k].cl && !Q.b[k].paid);
    if (pay.length) {
      const txt = []; let sum = 0;
      for (const k of pay) { Q.b[k].paid = 1; G.coins += REW[k]; sum += REW[k]; gainXP(XP[k]); txt.push(fmt(T(k === 'bandit' ? 'b17payB' : 'b17payM'), { n: REW[k] })); }
      if (KINDS.every(k => Q.b[k].paid)) { Q.done = 1; txt.push(T('b17after')); statAddSafe(); }
      coinFx(sum); ev('quest'); UI.toast('✔ ' + T('questDoneT') + ': ' + T('b17title') + '  +' + sum + ' ¢', 'gold');
      UI.dialog(nm, txt.join('\n\n'), close, e.key);
      if (typeof saveSoon === 'function') saveSoon(); UI.refresh(); return;
    }
    if (Q.done) { UI.dialog(nm, T('b17after'), close, e.key); return; }
    UI.dialog(nm, fmt(T('b17wait'), { b: Q.b.bandit.paid ? 0 : alive('bandit'), m: Q.b.mil.paid ? 0 : alive('mil') }), close, e.key);
  }
  function statAddSafe() { try { if (typeof statAdd === 'function') statAdd('quests'); } catch (e) {} }
  const _tc = talkCiv;
  talkCiv = function (e) { if (e && e.b17giver) return giverTalk(e); return _tc.apply(this, arguments); };

  // ---------- loot crates ----------
  function give(id, n, x, y) { if (!ITEMS[id] || n <= 0) return; if (!invAdd(id, n)) dropItem(id, n, x, y + 12); UI.toast(T('b17loot') + ': ' + NM(ITEMS[id]) + (n > 1 ? ' ×' + n : ''), 'r' + (ITEMS[id].r || 1)); }
  function openCrate(it) {
    const Q = st(), b = Q.b[it.kind];
    if (!b.cl) { UI.toast(T('b17locked'), 'red'); ev('deny'); return; }
    if (b.loot) { UI.toast(T('b17empty'), ''); ev('deny'); return; }
    b.loot = 1; ev('chest', it.x, it.y);
    const R1 = Math.random, list = [];
    if (it.kind === 'bandit') {
      list.push(['ammo', 14 + ((R1() * 7) | 0)], ['medkit', 1], ['grenade', 1], [R1() < 0.5 ? 'goldwatch' : 'spikebat', 1]);
      const n = 40 + ((R1() * 21) | 0); G.parts.push({ k: 'coin', x: it.x, y: it.y - 14, vy: -40, life: 1.4, max: 1.4, val: n }); setTimeout0(0.5, () => { G.coins += n; ev('coin'); UI.refresh(); });
    } else {
      const u = R1();
      list.push(['ammoR', 30 + ((R1() * 11) | 0)], ['grenade', 2], ['medkit', 1], u < 0.45 ? ['ammoG', 3] : u < 0.8 ? ['rifle', 1] : ['heavyarmor', 1]);
      const n = 60 + ((R1() * 31) | 0); G.parts.push({ k: 'coin', x: it.x, y: it.y - 14, vy: -40, life: 1.4, max: 1.4, val: n }); setTimeout0(0.5, () => { G.coins += n; ev('coin'); UI.refresh(); });
    }
    list.forEach(([id, n], i) => setTimeout0(0.3 + i * 0.32, () => { give(id, n, it.x, it.y); ev('pickup', it.x, it.y); UI.refresh(); }));
    // swap the chest sprite to the open one in every loaded chunk
    const spr = it.kind === 'bandit' ? ENV.b17.chestBOpen : ENV.b17.chestMOpen;
    for (const [, c] of CH.map) for (const o of c.objs) if (o.b17chest === it.kind) o.spr = spr;
    if (typeof saveSoon === 'function') saveSoon(); UI.refresh();
  }
  const _in = interact;
  interact = function () {
    if (!G.dead && !G.dialog && !G.fishing) { const it = nearestInteract(); if (it && it.k === 'b17crate') { const p = G.player; faceTo(p, it.x - p.x, it.y - p.y); openCrate(it); return; } }
    return _in.apply(this, arguments);
  };

  // ---------- HUD: task panel, journal, compass, minimap, marker, location ----------
  const KT = { bandit: 'b17tB', mil: 'b17tM' }, KC = { bandit: 'b17cntB', mil: 'b17cntM' };
  function line(k) { const b = st().b[k]; return b.cl ? T('b17retT') : T(KC[k]) + ': ' + alive(k) + '/' + TOT[k]; }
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
    if (KINDS.some(k => Q.b[k].cl && !Q.b[k].paid)) { const e = G.ents.find(o => o.id === 'b17giver'); const gp = e || giverSpot(); if (gp) return { x: gp.x, y: gp.y, b17: 1, giver: 1 }; }
    const p = G.player; let best = null, bd = 1e9;
    for (const s of sites() || []) { if (Q.b[s.kind].cl) continue; const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = s; } }
    return best ? { x: best.x, y: best.y + HH + 30, b17: 1 } : null;
  }
  const _qt = questTarget;
  questTarget = function () {
    const r = _qt.apply(this, arguments);
    if (G.finalQ && G.finalQ.step === 1) return r;
    const m = myTarget(); if (!m) return r;
    if (!r) return m;
    return Math.hypot(m.x - G.player.x, m.y - G.player.y) < 2600 ? m : r;
  };
  const _mp = mapPoi;
  mapPoi = function (wx, wy, rad, all) {
    const out = _mp.apply(this, arguments);
    try {
      const Q = st(), S = sites() || [], inR = (x, y) => Math.hypot(x - wx, y - wy) < rad;
      const has = (x, y) => mapHas(Math.floor(x / CS), Math.floor(y / CS));
      for (const s of S) {
        if (all ? has(s.x, s.y) : inR(s.x, s.y)) out.push({ k: s.kind === 'bandit' ? 'b17b' : 'b17m', x: s.x, y: s.y });
        if (Q.q && !Q.done && !Q.b[s.kind].cl && !out.some(o => (o.k === 'quest' || o.k === 'factory') && Math.hypot(o.x - s.x, o.y - s.y) < HH + 60)) out.push({ k: 'quest', x: s.x, y: s.y });
      }
      if (Q.q && !Q.done && KINDS.some(k => Q.b[k].cl && !Q.b[k].paid)) { const gp = giverSpot(); if (gp && !out.some(o => o.k === 'quest' && Math.hypot(o.x - gp.x, o.y - gp.y) < 40)) out.push({ k: 'quest', x: gp.x, y: gp.y }); }
    } catch (e) {}
    return out;
  };
  const _mi = mapIcon;
  mapIcon = function (ctx, k, x, y, s) {
    if (k !== 'b17b' && k !== 'b17m') return _mi.apply(this, arguments);
    ctx.save(); ctx.translate(x, y); ctx.lineWidth = 0.9;
    const u = s * 0.9;
    ctx.beginPath(); ctx.rect(-u, -u * 0.8, u * 2, u * 1.6);
    ctx.fillStyle = k === 'b17b' ? '#7a3a22' : '#4a5a32'; ctx.strokeStyle = '#1a0e08'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = k === 'b17b' ? '#e8c890' : '#d8e0a0'; ctx.lineWidth = Math.max(0.8, s * 0.16);
    if (k === 'b17b') { ctx.beginPath(); ctx.moveTo(-u * 0.5, -u * 0.4); ctx.lineTo(u * 0.5, u * 0.4); ctx.moveTo(u * 0.5, -u * 0.4); ctx.lineTo(-u * 0.5, u * 0.4); ctx.stroke(); }
    else { ctx.fillStyle = '#e8d870'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? u * 0.24 : u * 0.6; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
    ctx.restore();
  };
  // a "!" (job on offer) or "?" (reward waiting) over the giver
  function drawGiverMark(ctx) {
    if (G.scene !== WORLD) return;
    const Q = st(), e = G.ents.find(o => o.id === 'b17giver' && !o.dead); if (!e) return;
    const ready = Q.q && !Q.done && KINDS.some(k => Q.b[k].cl && !Q.b[k].paid);
    if (Q.q && !ready) return;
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
  drawCaveBoards = function (ctx) { const r = _dcb.apply(this, arguments); try { drawGiverMark(ctx); } catch (e) {} return r; };
  const _frame = UI.frame;
  UI.frame = function () {
    const r = _frame.apply(this, arguments);
    try {
      if (G.scene === WORLD && G.player) {
        const p = G.player, s = (sites() || []).find(q => inRect(q, p.x, p.y, 10));
        if (s) { const l = UI.$('#obj .loc'), nm = T(s.kind === 'bandit' ? 'b17locB' : 'b17locM'); if (l && l.textContent !== nm) { l.textContent = nm; UI._loc = nm; } }
      }
    } catch (e) {}
    return r;
  };

  // ---------- save / load ----------
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap.apply(this, arguments); try { if (s) s.b17 = JSON.parse(JSON.stringify(st())); } catch (e) {} return s; };
  applySave = function (s) {
    G.b17 = (s && s.b17 && s.b17.b) ? JSON.parse(JSON.stringify(s.b17)) : fresh();
    const r = _apply.apply(this, arguments);
    try { st(); SKEY = ''; const S = sites(); if (S) for (const q of S) dropChunks(q); const gp = giverSpot(); if (gp) dropChunks({ x: gp.x, y: gp.y }); } catch (e) {}
    return r;
  };
  newGame = function () { G.b17 = fresh(); const r = _new.apply(this, arguments); G.b17 = G.b17 && G.b17.b ? G.b17 : fresh(); return r; };

  return { whyNot: (x, y) => { let S2 = null; try { S2 = stage2Sites(); } catch (e) {} return whyNot(x, y, S2); }, BW, BH, HW, HH, KINDS, DEF, TOT, REW, sites, siteOf, giverSpot, st, alive, inRect, dropChunks };
})();

// ------------------------------------------------------------------ 7b. ?t1817: the test start
V1817.tp = function (x, y) { const p = G.player; if (!p || G.scene !== WORLD) return; p.x = x; p.y = y; G.camSnap = 1; G.camInit = undefined; preloadChunks(true); syncWorldEnts(); };   // also used by the test scripts
(function () {
  if (!V1817.TEST) return;
  const T17 = { done: 0, fac: 0, fin: 0 };
  V1817.T17 = T17;
  const tp = V1817.tp;
  function spawnFoes(x, y, keys) { keys.forEach((k, i) => { const a = i * 2.1, e = spawnEnt({ key: k, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 18, kind: 'enemy', wander: 0, roamer: 1, id: 't17e' + G.frame + i }); nudgeToFree(e); e.hx = e.x; e.hy = e.y; }); }
  V1817.spawnFoes = spawnFoes;
  function setup() {
    const gp = B17.giverSpot(); if (!gp) return;
    B17.sites();
    tp(gp.x, gp.y + 36);
    const p = G.player; if (typeof nudgeToFree === 'function' && !boxFree(p.x, p.y)) nudgeToFree(p);
    G.time = Math.max(G.time, 10 * 60);
    if (V1817.MODE === 'horse') {
      invAdd('saddle', 1); invAdd('hay', 4); G.adCd = 0;
      const e = spawnEnt({ key: 'horse', x: p.x + 34, y: p.y + 6, kind: 'ride', ride: 'horse', persist: 1, id: 't17horse', wander: 0 });
      nudgeToFree(e); mountRide(e);
      // ride a little away from the start so the home teleport is a real jump
      const s = B17.siteOf('bandit'); if (s) { e.x = s.x; e.y = s.y + B17.HH + 90; nudgeToFree(e); G.player.x = e.x; G.player.y = e.y; G.camSnap = 1; preloadChunks(true); syncWorldEnts(); }
    }
    if (V1817.MODE === 'pet' && typeof makeTame === 'function') {
      const e = spawnEnt({ key: 'wolf', x: p.x - 24, y: p.y + 10, kind: 'pet', id: 'tm_t17' }); makeTame(e); e.id = 'tm_t17wolf';
      spawnFoes(p.x + 130, p.y + 30, ['zombie', 'bandit', 'mutdog']);
    }
    if (V1817.MODE === 'factory') { G.alienStory = Object.assign(G.alienStory || {}, { done: true, bossDead: true }); }
    if (V1817.MODE === 'final') { setTimeout(() => { if (typeof FQC !== 'undefined') FQC.play(T('fqTitle'), () => {}, () => {}); }, 400); }
    // ?play opens the game with the HUD still hidden (menu state); the test wants the normal HUD
    try { document.body.classList.remove('hud-off'); if (typeof mapApplyVis === 'function') mapApplyVis(); if (UI.measureHud) UI.measureHud(); } catch (e) {}
    UI.toast(T('t17title'), 'gold'); UI.refresh();
  }
  const _frame = UI.frame;
  UI.frame = function () {
    const r = _frame.apply(this, arguments);
    try {
      if (!T17.done && G.started && G.player && G.scene === WORLD && G.frame > 20 && G.uiOpen !== 'menu') { T17.done = 1; setup(); }
      if (T17.done && V1817.MODE === 'factory' && !T17.fac && G.finalQ && G.finalQ.x != null) {
        T17.fac = 1; const gx = G.finalQ.x + FAC.GX, cy = G.finalQ.y;
        tp(gx, cy + 150);
        setTimeout(() => spawnFoes(gx + 40, cy + 215, ['zombie', 'zombie', 'mutdog', 'bandit']), 1500);
      }
    } catch (e) { console.warn('t1817', e); }
    return r;
  };
})();
