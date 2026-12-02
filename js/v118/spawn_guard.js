'use strict';
// ===== v1.18: vehicles and animals never stand inside each other; the player is never left stuck inside a solid =====
(function () {
  const isAnimal = (e) => e && e.kind === 'enemy' && e.def && e.def.group === 'animal';
  function bodyR(e) {
    if (!e || e.dead || e.down) return 0;
    if (e.kind === 'ride') return e.ride === 'car' ? 26 : 18;
    if (e.kind === 'pet') return e.key === 'cow' ? 15 : 9;
    if (isAnimal(e)) return e.key === 'bear' ? 15 : 11;
    return 0;
  }
  function bodies() {
    if (G._bodF === G.frame && G._bod) return G._bod;
    const out = [];
    for (const e of G.ents) { if (e === G.player) continue; const r = bodyR(e); if (r) out.push(e); }
    G._bodF = G.frame; G._bod = out; return out;
  }
  // distance with a flattened y axis (sprites are wide and the ground is seen at an angle)
  const gap = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
  function overlapsAny(e, x, y, list) {
    const r = bodyR(e) || 10;
    for (const o of list) { if (o === e) continue; const ro = bodyR(o); if (ro && Math.hypot(x - o.x, (y - o.y) * 1.6) < r + ro) return true; }
    return false;
  }
  window.v118OverlapsBody = (x, y, r) => { for (const o of bodies()) { const ro = bodyR(o); if (Math.hypot(x - o.x, (y - o.y) * 1.6) < r + ro) return o; } return null; };
  function freeSpotFor(e, list) {
    if (!overlapsAny(e, e.x, e.y, list) && boxFree(e.x, e.y)) return null;
    for (let d = 10; d <= 200; d += 8) {
      const n = 8 + (d / 8 | 0);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d * 0.7;
        if (!boxFree(x, y)) continue;
        if (e.ride === 'car' && typeof carFree === 'function' && !carFree(x, y)) continue;
        if (!overlapsAny(e, x, y, list)) return [x, y];
      }
    }
    return null;
  }
  // 1) spawn: a new vehicle / animal is moved to the nearest free spot
  const _spawn = spawnEnt;
  spawnEnt = function (d) {
    const e = _spawn(d);
    try {
      if (bodyR(e) && G.scene && (G.scene === WORLD || G.scene.kind === 'world')) {
        G._bodF = -1; const list = bodies();
        const s = freeSpotFor(e, list);
        if (s) { e.x = e.hx = e.tx = s[0]; e.y = e.hy = e.ty = s[1]; }
      }
    } catch (err) { console.warn(err); }
    return e;
  };
  // 2) wandering: a target inside another vehicle / animal is dropped
  const _wander = wander;
  wander = function (e, dt, sp) {
    if (bodyR(e) && e.tx != null && (Math.abs(e.tx - e.x) > 1 || Math.abs(e.ty - e.y) > 1)) {
      for (const o of bodies()) {
        if (o === e) continue;
        const need = bodyR(e) + bodyR(o) + 4;
        if (Math.hypot(e.tx - o.x, (e.ty - o.y) * 1.6) < need) { e.tx = e.x; e.ty = e.y; e.wt = Math.min(e.wt || 0, 0.6); break; }
        // also stop when the next step would walk into it
        if (gap(e, o) < need && ((e.tx - e.x) * (o.x - e.x) + (e.ty - e.y) * (o.y - e.y)) > 0) { e.tx = e.x; e.ty = e.y; e.wt = Math.min(e.wt || 0, 0.6); break; }
      }
    }
    return _wander(e, dt, sp);
  };
  // 3) every frame: push overlapping pairs apart (cars are heavy, horses next, animals last)
  const mass = (e) => e === G.mount ? 99 : e.kind === 'ride' ? (e.ride === 'car' ? 50 : 10) : 1;
  const _sep = separate;
  separate = function () {
    _sep();
    if (!G.scene || G.scene !== WORLD) return;
    const L = bodies();
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; const need = bodyR(a) + bodyR(b); const d = gap(a, b);
      if (d >= need) continue;
      let dx = a.x - b.x, dy = (a.y - b.y) * 1.6; let len = Math.hypot(dx, dy);
      if (len < 0.01) { dx = 1; dy = 0; len = 1; }
      const push = Math.min(6, (need - d) * 0.5 + 0.3), ma = mass(a), mb = mass(b);
      const ka = mb / (ma + mb), kb = ma / (ma + mb);
      if (ka > 0.02 && a !== G.mount) moveEnt(a, dx / len * push * ka * 2, dy / len * push * ka * 2 / 1.6);
      if (kb > 0.02 && b !== G.mount) moveEnt(b, -dx / len * push * kb * 2, -dy / len * push * kb * 2 / 1.6);
      for (const e of [a, b]) if (e.pen) { e.x = clamp(e.x, e.pen.x, e.pen.x + e.pen.w); e.y = clamp(e.y, e.pen.y, e.pen.y + e.pen.h); }
      // a parked vehicle that got shoved keeps its new spot as home
      for (const e of [a, b]) if (e.kind === 'ride' && e !== G.mount) { e.hx = e.x; e.hy = e.y; }
    }
  };
  // 4) the player is never left inside a solid (a fence placed on top, a door that closed, a shove into a wall)
  const _upd = update;
  update = function (dt, inp) {
    _upd(dt, inp);
    const p = G.player;
    if (!p || G.dead || G.mount || G.minigame || !G.started) { G._stuckT = 0; return; }
    if (!boxFree(p.x, p.y)) {
      G._stuckT = (G._stuckT || 0) + dt;
      if (G._stuckT > 0.2) { G._stuckT = 0; if (typeof nudgeToFree === 'function') nudgeToFree(p, { x: p.x, y: p.y + 24 }); }
    } else G._stuckT = 0;
  };
})();
