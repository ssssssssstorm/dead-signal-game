'use strict';
// ===== v1.18.5 =====
// Beds: full heal + night skip only in the player's own house. A bed in any other house gives a partial rest (35 % of max HP),
// once per game day per bed (saved), usable at any time of day (no time skip).
(function () {
  const BED_HEAL = 0.35;
  const nowM = () => G.day * 1440 + G.time;
  const _sleep = sleepBed;
  sleepBed = function () {
    const S = G.scene, b = S && S.b;
    if (!b || b.role === 'home') return _sleep.apply(this, arguments);
    if ((G.ents || []).some(e => e.kind === 'enemy' && !e.dead && !e.down)) { UI.toast(T('sleepUnsafe'), 'red'); ev('deny'); return; }
    G.bedUsed = G.bedUsed || {};
    const last = G.bedUsed[b.id];
    if (last != null && nowM() - last < 1440) { UI.toast(T('bedUsed'), ''); ev('deny'); return; }
    if (G.hp >= G.maxHp - 0.5) { UI.toast(T('bedFull'), ''); return; }
    G.bedUsed[b.id] = nowM();
    const add = Math.round(G.maxHp * BED_HEAL); G.hp = Math.min(G.maxHp, G.hp + add); G.flash = 0.6;
    ev('quest'); UI.toast('♥ ' + T('bedRest') + ' · +' + add + ' HP', 'gold'); saveNow(true); UI.refresh();
  };
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () { const s = _snap(); s.bedUsed = G.bedUsed || {}; return s; };
  applySave = function (s) { G.bedUsed = (s && s.bedUsed) || {}; return _apply(s); };
  newGame = function (seed) { G.bedUsed = {}; return _new(seed); };
})();
