'use strict';
// ===== v1.18.13: attackers that get wedged on a wall / fence / building find a way round (local A*), raiders go for the player or the nearest villager =====
(function () {
  const S = 10, MAXN = 2200;                       // path grid step (px) and node budget per search
  let budget = 0, bf = -1;
  function free(x, y) { return boxFree(x, y); }
  // greedy A* on a coarse grid; returns the world point ~5 cells along the way, or null
  function pathPoint(sx, sy, tx, ty) {
    const key = (i, j) => i * 100003 + j, gi = (x) => Math.round(x / S);
    const si = gi(sx), sj = gi(sy); let ti = gi(tx), tj = gi(ty);
    const open = [], hpush = (it) => { let i = open.push(it) - 1; while (i > 0) { const q = (i - 1) >> 1; if (open[q][0] <= open[i][0]) break; [open[q], open[i]] = [open[i], open[q]]; i = q; } },
      hpop = () => { const top = open[0], last = open.pop(); if (open.length) { open[0] = last; let i = 0; for (;;) { let l = 2 * i + 1, r = l + 1, m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (r < open.length && open[r][0] < open[m][0]) m = r; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } } return top; };
    hpush([0, si, sj]); const came = new Map(), g = new Map(); g.set(key(si, sj), 0); came.set(key(si, sj), null);
    let best = [si, sj], bestH = 1e9, n = 0;
    while (open.length && n++ < MAXN) {
      const [, ci, cj] = hpop(); const h0 = Math.hypot(ci - ti, cj - tj);
      if (h0 < bestH) { bestH = h0; best = [ci, cj]; } if (h0 < 2) break;
      const cg = g.get(key(ci, cj));
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue; const ni = ci + a, nj = cj + b, k = key(ni, nj); if (g.has(k)) continue;
        if (!free(ni * S, nj * S) || (a && b && (!free((ci + a) * S, cj * S) || !free(ci * S, (cj + b) * S)))) continue;
        const ng = cg + (a && b ? 1.41 : 1); g.set(k, ng); came.set(k, [ci, cj]); hpush([ng + Math.hypot(ni - ti, nj - tj) * 1.2, ni, nj]);
      }
    }
    // walk back from the best cell, keep the cell ~5 steps from the start
    let path = [], c = best; while (c) { path.push(c); c = came.get(key(c[0], c[1])); } path.reverse();
    if (path.length < 2) return null; const pts = []; for (let k = 3; k < path.length; k += 3) pts.push({ x: path[k][0] * S, y: path[k][1] * S }); const lst = path[path.length - 1]; pts.push({ x: lst[0] * S, y: lst[1] * S }); return pts;
  }
  const _steer = steer;
  steer = function (e, tx, ty, sp, dt) {
    if (e._path && e._path.length && e.state === 'chase') {       // follow the way round the obstacle until it is walked (or runs out of time)
      e._pathT -= dt; const w = e._path[0]; if (Math.hypot(w.x - e.x, w.y - e.y) < 9) e._path.shift();
      if (e._path.length && e._pathT > 0) { tx = w.x; ty = w.y; } else e._path = null;
    } else if (e._path) e._path = null;
    const m = _steer.call(this, e, tx, ty, sp, dt);
    try {
      if (!window.__noPF && e.kind === 'enemy' && e.state === 'chase' && G.scene === WORLD && !e._path) {
        // progress watch: sliding along a wall still "moves", so judge by the distance to the goal, not by the speed
        const dd = Math.hypot(tx - e.x, ty - e.y); e._pt = (e._pt || 0) + dt;
        if (e._pd == null) { e._pd = dd; e._pt = 0; }
        if (e._pt >= 1.1) { const gain = e._pd - dd; e._pd = dd; e._pt = 0;
          if (gain < sp * 0.25 && dd > 40) {
            if (bf !== G.frame) { bf = G.frame; budget = 0; }
            if (budget < 2) { budget++; const pts = pathPoint(e.x, e.y, tx, ty); if (pts && pts.length) { e._path = pts; e._pathT = 7; e._pd = null; } } } }
      }
    } catch (er) { if (!window._pf1813) { window._pf1813 = 1; console.warn('pathfind', er); } }
    return m;
  };
  window.pathPoint1813 = pathPoint;
  // raiders never idle at home: with the player away they go for the nearest villager (the original picks only the player)
  const _pick = pickHostile;
  pickHostile = function (e, sense) {
    if (e.raid) {
      const p = G.player; let best = (!G.dead && G.invuln <= 0 && p) ? p : null, bd = best ? Math.hypot(p.x - e.x, p.y - e.y) : 1e9;
      for (const o of G.ents) if (o.talk && !o.dead && !o.down && o.kind === 'npc') { const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < 420 && d < bd * 0.6) { best = o; bd = d; } }
      return best;
    }
    return _pick.apply(this, arguments);
  };
})();
