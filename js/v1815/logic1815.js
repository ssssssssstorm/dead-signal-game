'use strict';
// ===== v1.18.15: client fixes =====
// 1. (trader stock lives in interact.js) pistol is a guaranteed stock item at general traders and gunsmiths, rifle stays at gunsmiths
// 2. exactly one copy of the player's vehicle after any number of save / continue cycles; already duplicated saves are collapsed on load
// 3. dialog portrait of the player follows the chosen gender (see UI.portraitKey in ui.js)
(function () {
  const NEAR = 90; // two vehicles of the same kind this close are the same car that was spawned twice
  const rtype = (e) => (e.key === 'moto' ? 'moto' : (e.ride || e.key)); // v1.18.16: a motorcycle is never a duplicate of a car
  const fuelOf = (e) => e.fuel || 0;
  // returns the loser of two duplicate vehicles (never the one the player sits in)
  function loser(a, b) {
    if (a === G.mount) return b; if (b === G.mount) return a;
    return fuelOf(b) > fuelOf(a) ? a : b;
  }
  // list of live entities (or saved ride records): collapse duplicates in place, returns how many were dropped
  function collapse(list, saved) {
    if (!list || !list.length) return 0;
    const rs = []; for (const e of list) if (e && (saved || (e.kind === 'ride' && !e.dead))) rs.push(e);
    if (rs.length < 2) return 0;
    const drop = new Set();
    for (let i = 0; i < rs.length; i++) {
      if (drop.has(rs[i])) continue;
      for (let j = i + 1; j < rs.length; j++) {
        if (drop.has(rs[j]) || drop.has(rs[i])) continue;
        const a = rs[i], b = rs[j];
        if (rtype(a) !== rtype(b)) continue;
        const sameId = a.id != null && a.id === b.id;
        if (sameId || Math.hypot(a.x - b.x, a.y - b.y) < NEAR) drop.add(loser(a, b));
      }
    }
    if (!drop.size) return 0;
    for (let i = list.length - 1; i >= 0; i--) if (drop.has(list[i])) list.splice(i, 1);
    return drop.size;
  }
  // other persistent entities (dog companion, story people) must be unique by id as well
  function uniquePersist(list) {
    if (!list) return;
    const seen = new Set(); let dog = false;
    for (let i = 0; i < list.length; i++) {
      const e = list[i]; if (!e || e === G.player || e.kind === 'player' || e.kind === 'ride') continue;
      if (e.companion && e.key === 'dog') { if (dog) { list.splice(i, 1); i--; continue; } dog = true; }
      if (e.persist && e.id != null) { if (seen.has(e.id)) { list.splice(i, 1); i--; continue; } seen.add(e.id); }
    }
  }
  function tidy() {
    for (const L of [G.ents, G.worldEnts]) { if (L) { collapse(L, false); uniquePersist(L); } }
    if (G.ents && G.worldEnts && G.ents !== G.worldEnts) { // a vehicle must not live in both lists
      for (const e of G.worldEnts) if (e && e.kind === 'ride') { const k = G.ents.indexOf(e); if (k >= 0 && e !== G.mount) G.ents.splice(k, 1); }
    }
  }
  window.tidyRides1815 = tidy;

  const _sync = syncWorldEnts;
  syncWorldEnts = function () { const r = _sync.apply(this, arguments); try { tidy(); } catch (e) {} return r; };

  const _rr = restoreRides;
  restoreRides = function () {
    if (G.rides && G.rides.length) {
      const seenId = new Set();
      G.rides = G.rides.filter(r => { if (!r) return false; if (r.id != null) { if (seenId.has(r.id)) return false; seenId.add(r.id); } return true; });
      collapse(G.rides, true);
    }
    const r = _rr.apply(this, arguments);
    try { tidy(); } catch (e) {}
    return r;
  };

  const _snap = snapshot;
  snapshot = function () {
    const s = _snap.apply(this, arguments);
    try { if (s && s.rides) { s.rides = s.rides.slice(); collapse(s.rides, true); } } catch (e) {}
    return s;
  };

  const _apply = applySave;
  applySave = function (s) { const r = _apply.apply(this, arguments); try { tidy(); } catch (e) {} return r; };
  // ---- traders: pistol always at general traders and gunsmiths, rifle always at gunsmiths (also fixes stock already rolled today)
  const _ts = traderState;
  traderState = function (e) {
    const s = _ts.apply(this, arguments);
    try {
      if (s && s.stock && e) {
        const tt = e.ttype || 'general';
        if ((tt === 'general' || tt === 'gunsmith') && ITEMS.pistol && !s.stock.includes('pistol')) s.stock.push('pistol');
        if (tt === 'gunsmith' && ITEMS.rifle && !s.stock.includes('rifle')) s.stock.push('rifle');
      }
    } catch (err) {}
    return s;
  };
})();
