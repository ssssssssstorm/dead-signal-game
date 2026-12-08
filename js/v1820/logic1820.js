'use strict';
// ===== v1.18.20 =====
// 1. the fences of the four big bases (bandit, military, alien, robot) stop bullets from both sides: player shots, enemy shots,
//    turrets and factory guards. The gate opening (south side, x ±40) stays open. A small spark / puff shows where the shot hit.
//    Launcher shells burst at the fence; a thrown grenade bounces off it and goes off at the fence.
//    Cheap: only the ≤ 4 base rectangles are tested, and only when the shot's bounding box overlaps one.
// 2. strike drones fly at the player's sprint speed (92, the base run speed in game/player.js).
const W20 = (function () {
  const BW = 480, BH = 320, HW = BW / 2, HH = BH / 2, GATE = 40, TH = 3, LIFT = 12;
  // wall rects of a base: [x0, y0, x1, y1] in world ground coordinates (the fence collider strips)
  const cache = new Map();
  function wallsOf(s) {
    const k = s.x + ',' + s.y; let w = cache.get(k); if (w) return w;
    const cx = s.x, cy = s.y;
    w = [
      [cx - HW - TH, cy - HH - TH, cx + HW + TH, cy - HH + 2],          // north
      [cx - HW - TH, cy - HH - TH, cx - HW + TH, cy + HH + 2],          // west
      [cx + HW - TH, cy - HH - TH, cx + HW + TH, cy + HH + 2],          // east
      [cx - HW - TH, cy + HH - TH, cx - GATE, cy + HH + 2],             // south, left of the gate
      [cx + GATE, cy + HH - TH, cx + HW + TH, cy + HH + 2],             // south, right of the gate
    ];
    w.box = [cx - HW - TH, cy - HH - TH, cx + HW + TH, cy + HH + 2];
    cache.set(k, w); return w;
  }
  function bases() {
    const out = [];
    try { if (typeof B17 !== 'undefined') for (const s of B17.sites() || []) out.push(s); } catch (e) {}
    try { if (typeof B18 !== 'undefined') for (const s of B18.sites() || []) out.push(s); } catch (e) {}
    return out;
  }
  // segment vs rect (slab test) -> entry t in [0, 1] or -1
  function segRect(ax, ay, bx, by, r) {
    const dx = bx - ax, dy = by - ay; let t0 = 0, t1 = 1;
    if (Math.abs(dx) < 1e-6) { if (ax < r[0] || ax > r[2]) return -1; } else { let a = (r[0] - ax) / dx, b = (r[2] - ax) / dx; if (a > b) { const q = a; a = b; b = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1; }
    if (Math.abs(dy) < 1e-6) { if (ay < r[1] || ay > r[3]) return -1; } else { let a = (r[1] - ay) / dy, b = (r[3] - ay) / dy; if (a > b) { const q = a; a = b; b = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return -1; }
    return t0;
  }
  // first fence hit along the ground segment a -> b (skip hits right at the start, so a shooter standing on the fence line can still shoot)
  function wallHit(ax, ay, bx, by) {
    if (G.scene !== WORLD) return null;
    const sx0 = Math.min(ax, bx), sx1 = Math.max(ax, bx), sy0 = Math.min(ay, by), sy1 = Math.max(ay, by);
    let best = null;
    for (const s of bases()) {
      if (s.x + HW + 4 < sx0 || s.x - HW - 4 > sx1 || s.y + HH + 4 < sy0 || s.y - HH - 4 > sy1) continue;
      for (const r of wallsOf(s)) {
        const t = segRect(ax, ay, bx, by, r);
        if (t < 0) continue;
        const len = Math.hypot(bx - ax, by - ay); if (t * len < 4) continue;
        if (!best || t < best.t) best = { t, x: ax + (bx - ax) * t, y: ay + (by - ay) * t };
      }
    }
    return best;
  }
  function spark(x, y, dx, dy) {
    const a = Math.atan2(-dy, -dx);            // back towards the shooter
    for (let i = 0; i < 5; i++) { const b = a + (Math.random() - 0.5) * 1.6, s = 30 + Math.random() * 50; G.parts.push({ k: 'ember', ph: Math.random() * 6, x, y: y - 12, vx: Math.cos(b) * s, vy: Math.sin(b) * s * 0.6 - 20, life: 0.18 + Math.random() * 0.14, max: 0.3 }); }
    for (let i = 0; i < 2; i++) G.parts.push({ k: 'smoke', x: x + (Math.random() - 0.5) * 6, y: y - 10, vx: Math.cos(a) * 12 + (Math.random() - 0.5) * 10, vy: -14 - Math.random() * 10, life: 0.45, max: 0.45, s: 3 + Math.random() * 2 });
  }
  return { wallHit, spark, LIFT, GATE, HW, HH, bases };
})();

(function () {
  const { wallHit, spark, LIFT } = W20;
  // ---- player shots (both gun types add a tracer); the damage is cancelled when a fence is in the way ----
  const _fs = fireShot;
  fireShot = function (id, dmg, aim) {
    let hit = null;
    try {
      const p = G.player, [mx, my] = muzzlePos(p), tgt = aim && !aim.dead ? aim : null;
      let tx, ty;
      if (tgt) { tx = tgt.x; ty = tgt.y; } else { const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0; tx = mx + fx * 200; ty = my + fy * 200 + LIFT; }
      const P = G.player;
      let gx1 = P.x, gy1 = P.y;
      if (!tgt) { const dd = Math.hypot(tx - mx, ty - (my + LIFT)) || 1; gx1 = P.x + (tx - mx) / dd * 200; gy1 = P.y + (ty - (my + LIFT)) / dd * 200; }
      hit = wallHit(gx1, gy1, tx, ty);
      if (hit && tgt) aim = null;
    } catch (e) { hit = null; }
    const n0 = G.parts.length;
    const r = _fs.call(this, id, dmg, aim);
    if (hit) {
      // the tracer is drawn at muzzle height: end it above the fence spot on the ground (where the muzzle->target line crosses the fence line)
      for (let i = n0; i < G.parts.length; i++) { const q = G.parts[i]; if (q.k !== 'tracer') continue;
        const dx = q.x2 - q.x, dy = q.y2 - q.y; let u = 1;
        if (Math.abs(dy) > 1e-3) u = (hit.y - LIFT - q.y) / dy; else if (Math.abs(dx) > 1e-3) u = (hit.x - q.x) / dx;
        u = clamp(u, 0.05, 1); q.x2 = q.x + dx * u; q.y2 = q.y + dy * u; }
      spark(hit.x, hit.y, hit.x - G.player.x, hit.y - G.player.y);
    }
    return r;
  };
  // ---- every other shot that hurts someone: enemy ranged fire, base turrets, factory guards, pets ----
  // a hit is cancelled when a base fence lies between the shooter and the target (both directions)
  const shooter = (src) => src && !src.drone18 && ((src.kind === 'enemy' && src.def && src.def.ranged) || src.kind === 'turret' || (src.kind === 'npc' && src.post && (src.fq === 'guard' || src.gateGuard)));
  function blocked(src, tx, ty) { const h = wallHit(src.x, src.y, tx, ty); if (h) spark(h.x, h.y, src.x - tx, src.y - ty); return !!h; }
  const _hp = hurtPlayer;
  hurtPlayer = function (dmg, src) {
    try { if (shooter(src) && blocked(src, G.player.x, G.player.y)) return; } catch (e) {}
    return _hp.apply(this, arguments);
  };
  const _he = hurtEnemy;
  hurtEnemy = function (e, dmg, src) {
    try { if (shooter(src) && src !== e && e && blocked(src, e.x, e.y)) return; } catch (x) {}
    return _he.apply(this, arguments);
  };
  if (typeof hurtAlly === 'function') {
    const _ha = hurtAlly;
    hurtAlly = function (tgt, dmg, src) {
      try { if (shooter(src) && tgt && blocked(src, tgt.x, tgt.y)) return; } catch (e) {}
      return _ha.apply(this, arguments);
    };
  }

  // ---- grenades and launcher shells ----
  const _gt = grenadeTick;
  grenadeTick = function (dt) {
    try {
      if (G.scene === WORLD) for (const g of GREN.list) {
        if (g.w20) continue;
        const d = Math.hypot(g.tx - g.gx0, g.ty - g.gy0); if (d < 1) continue;
        const h = wallHit(g.gx0, g.gy0, g.tx, g.ty); if (!h) { g.w20 = 1; continue; }
        const back = 6 / d; const t = Math.max(0, h.t - back);
        g.tx = g.gx0 + (g.tx - g.gx0) * t; g.ty = g.gy0 + (g.ty - g.gy0) * t;
        if (g.launcher) g.t = Math.min(g.t, g.T * t); 
        g.w20 = 1; g.bounce = 0;
      }
    } catch (e) {}
    return _gt.apply(this, arguments);
  };
})();
