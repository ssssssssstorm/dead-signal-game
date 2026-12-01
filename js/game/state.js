'use strict';
// ===== Game state, sound events, timers, inventory =====
const INV_N = 48, HOTBAR = 8;
const G = {
  t: 0, frame: 0, time: 8 * 60, day: 1, ents: [], parts: [], floats: [], events: [], keys: {},
  coins: 0, hp: 100, maxHp: 100, food: 100, stam: 100, stamMax: 100, stamLock: false, hurtT: 9, quests: [], inv: [], sel: 0, armor: null, kills: 0, killsTotal: 0,
  shake: 0, flash: 0, paused: false, uiOpen: null, started: false, fishing: null, scene: null, worldEnts: null,
  cleared: {}, looted: {}, picked: {}, gardens: {}, npcs: {}, deaths: {}, seed: 1, dead: false, invuln: 0, everStarted: false, adCd: 0, saveT: 0, explored: new Set(), minimap: true, mapCollapsed: false,
};
const RECORD = /[?&]record/.test(location.search), DEMO = /[?&]demo/.test(location.search) || RECORD;
function ev(name, x, y, o) { // sound event (pan/volume from position)
  const c = G.cam; let pan = 0, vol = 1; if (x !== undefined && c) { const dx = x - (c.x + c.w / 2), dy = y - (c.y + c.h / 2); pan = clamp(dx / (c.w * 0.6), -1, 1); vol = clamp(1 - Math.hypot(dx, dy) / 520, 0, 1); }
  const e = { name, t: G.t, pan, vol, o: o || {} }; if (G.events.length > 200) G.events.length = 0; G.events.push(e); if (window.SND && !RECORD && !G.adPause) SND.event(e);
}
const timers = []; function setTimeout0(d, fn) { timers.push({ t: G.t + d, fn }); }
// ---------- inventory: 24 slots, first 8 are the hotbar ----------
function stackOf(id) { const it = ITEMS[id]; return it.stack || (it.w || it.armor || id === 'rod' || id === 'wateringcan' ? 1 : 99); }
function invAdd(id, n = 1) {
  const st = stackOf(id);
  for (let i = 0; i < invCap() && n > 0; i++) { const s = G.inv[i]; if (s && s.id === id && s.n < st) { const k = Math.min(n, st - s.n); s.n += k; n -= k; } }
  // new stacks: tools and weapons prefer the hotbar, everything else the backpack
  const pref = ITEMS[id].w || ITEMS[id].tool || ITEMS[id].food || ITEMS[id].hp ? 0 : HOTBAR;
  for (const start of [pref, 0]) for (let i = start; i < invCap() && n > 0; i++) if (!G.inv[i]) { const k = Math.min(n, st); G.inv[i] = { id, n: k }; n -= k; }
  if (n > 0) { UI.toast(T('invFull'), 'red'); return false; } return true;
}
function invCount(id) { let n = 0; for (const s of G.inv) if (s && s.id === id) n += s.n; return n; }
const invHas = invCount;
function invTake(id, n = 1) { if (invCount(id) < n) return false; for (let i = invCap() - 1; i >= 0 && n > 0; i--) { const s = G.inv[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (s.n <= 0) G.inv[i] = null; } } return true; }
function heldId() { const s = G.inv[G.sel]; return s ? s.id : null; }
function heldItem() { const id = heldId(); return id && HELD.includes(id) ? id : 'fist'; }
function selectSlot(i) { G.sel = clamp(i, 0, HOTBAR - 1); G.fishing = null; ev('equip'); UI.refresh(); }
function selectItem(id) { const i = G.inv.findIndex((s, k) => s && s.id === id && k < HOTBAR); if (i >= 0) { G.sel = i; return true; } const j = G.inv.findIndex(s => s && s.id === id); if (j < 0) return false; const e = G.inv.findIndex((s, k) => k < HOTBAR && !s); const to = e >= 0 ? e : G.sel; [G.inv[to], G.inv[j]] = [G.inv[j], G.inv[to]]; G.sel = to; return true; }
function ammoKinds(id) {
  const w = ITEMS[id] && ITEMS[id].w; if (!w || !w.gun) return [];
  if (w.ammo === 'ammoR') return ['ammoR', 'ammoRD'];
  return [w.ammo];
}
function ammoFor(id) {
  const kinds = ammoKinds(id); if (!kinds.length) return null;
  const pref = G.ammoActive;
  if (pref && kinds.includes(pref) && invHas(pref)) return pref;
  for (const k of kinds) if (invHas(k)) return k;
  return pref && kinds.includes(pref) ? pref : kinds[0];
}
function gunDmg(id, wd, am) {
  if (am === 'ammoRD' && id !== 'goldrifle') return (wd.dmg || 0) * 2;
  return wd.dmg || 0;
}
function cycleRifleAmmo() {
  const id = (typeof heldId === 'function') ? heldId() : null;
  const kinds = ammoKinds(id); if (kinds.length < 2) return false;
  const have = kinds.filter(k => invHas(k)); if (!have.length) return false;
  const cur = ammoFor(id); const i = have.indexOf(cur);
  G.ammoActive = have[(i + 1) % have.length];
  ev('click'); UI.toast(T('ammoSet') + ': ' + NM(ITEMS[G.ammoActive]), 'gold'); UI.refresh(); return true;
}
function nightK() { const h = G.time / 60; if (h >= 18 && h < 22) return (h - 18) / 4; if (h >= 22 || h < 4.5) return 1; if (h >= 4.5 && h < 7) return 1 - (h - 4.5) / 2.5; return 0; }
