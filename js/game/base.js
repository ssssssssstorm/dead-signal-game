'use strict';
// ===== Home base: a cabin next to the start with a bed (sleep until morning + save), a stash, a workbench
// (crafting and home upgrades) and, once built, a garden plot. Also: placeable traps. =====
const HOME_VI = 3;
function homePos(seed, spawn) {
  const bv = BVAR[HOME_VI], r = R.make((seed ^ 0x40e1) >>> 0);
  let lax = 0; const bad = (px, py) => roadDist(px, py) < ROAD_HW + (lax ? 12 : 24) || waterRaw(px, py) > (lax ? -0.05 : -0.12) || villageBlock(px, py, lax ? 0 : 30) || siteBlock(px, py, lax ? 0 : 30) || (WG.tower && Math.hypot(px - WG.tower.x, py - WG.tower.y) < 300);
  for (const [side, lx] of [[1, 0], [-1, 0], [1, 1], [-1, 1]]) for (let k = 0; k < 400; k++) { lax = lx; const a = r() * TAU, d = r.range(150, 240 + k * (lax ? 3 : 2)), x = Math.round(spawn[0] + Math.cos(a) * d - bv.w / 2), y = Math.round(spawn[1] + Math.sin(a) * d - bv.h);
    const gx = side > 0 ? x + bv.w + 44 : x - 224, x0 = Math.min(x, gx) - 20, x1 = Math.max(x + bv.w, gx + 180) + 20;
    if ([[x0, y - 40], [x1, y - 40], [x0, y + bv.h + 50], [x1, y + bv.h + 50], [x + bv.w / 2, y + bv.h / 2], [gx + 90, y + 50], [x + bv.w / 2, y + bv.h + 30]].some(([px, py]) => bad(px, py))) continue;
    return { b: { id: 'home', x, y, w: bv.w, h: bv.h, door: bv.door, vi: HOME_VI, role: 'home', lit: true }, garden: { x: gx, y: y - 40, w: 180, h: 140 }, x0, x1 };
  }
  // last-resort cabin just off the anchor so a new game always has a home
  const x = Math.round(spawn[0] - bv.w / 2), y = Math.round(spawn[1] - bv.h - 48);
  const gx = x + bv.w + 44, x0 = Math.min(x, gx) - 20, x1 = Math.max(x + bv.w, gx + 180) + 20;
  return { b: { id: 'home', x, y, w: bv.w, h: bv.h, door: bv.door, vi: HOME_VI, role: 'home', lit: true }, garden: { x: gx, y: y - 40, w: 180, h: 140 }, x0, x1 };
}
function homeDoorXY(H, extra = 20) {
  const b = H && H.b; if (!b) return null;
  return [b.x + (b.door || b.w / 2), b.y + b.h + extra];
}
// stand a few tiles in front of the door, on dry ground, looking at the cabin
function placeSpawnAtHome(H) {
  const door = homeDoorXY(H, 0); if (!door) return null;
  const [dx, dy] = door;
  for (const d of [20, 16, 24, 28, 32, 12, 40, 48]) for (const ox of [0, -10, 10, -18, 18]) {
    const x = dx + ox, y = dy + d;
    if (waterRaw(x, y) > -0.06) continue;
    if (villageBlock(x, y, 0)) continue;
    return [Math.round(x), Math.round(y)];
  }
  return [Math.round(dx), Math.round(dy + 20)];
}
function bindSpawnToHome() {
  const p = placeSpawnAtHome(WG.home);
  if (p) WG.spawn = p;
  return p;
}
function inHomeArea(x, y, pad = 0) { const H = WG.home; if (!H) return false; const b = H.b; return x > H.x0 - 10 - pad && x < H.x1 + 10 + pad && y > b.y - 60 - pad && y < b.y + b.h + 60 + pad; }
function baseInit() { if (!G.base) G.base = { stash: [], up: {}, slept: 0 }; if (!G.base.up) G.base.up = {}; if (!G.base.stash) G.base.stash = []; if (!G.traps) G.traps = []; }
// yard outside the cabin: woodpile, barrel, and the garden once it is built
function homeYard(c, H, h) {
  const b = H.b; h.prop(ENV.woodpile, b.x - 16, b.y + b.h - 6, { rect: [-11, -8, 22, 8] }); h.prop(ENV.barrel, b.x + b.w + 14, b.y + b.h - 4, { r: 5 });
  const F = H.garden; if (G.base && G.base.up.garden) gardenPlot(c, h, F, 'homeg');
  else { c.paint.push({ k: 'clearing', x: F.x + F.w / 2, y: F.y + F.h / 2, rx: 80, ry: 50 }); h.prop(ENV.log, F.x + 60, F.y + 80, { rect: [-15, -6, 30, 6] }); }
  const ufo = { x: b.x + 28, y: b.y + b.h + 46 }, fet = { x: b.x + b.w - 28, y: b.y + b.h + 46 };
  if (h.inC(ufo.x, ufo.y)) c.spawns.push({ key: 'survivorA', x: ufo.x, y: ufo.y, kind: 'npc', talk: 'ufo', id: 'home_ufo', name: ['Фёдор', 'Fyodor'], gender: 'm', wander: 18, sp: 12 });
  if (h.inC(fet.x, fet.y)) c.spawns.push({ key: 'civilian', x: fet.x, y: fet.y, kind: 'npc', talk: 'fetch', id: 'home_fetch', name: ['Нина', 'Nina'], gender: 'f', wander: 22, sp: 12 });
}
// a fenced tomato bed (shared with village farms)
function gardenPlot(c, h, G1, gid, P) {
  c.paint.push({ k: 'garden', G: G1, P });
  // openings at x+90 on the north and south sides (dirt path / watering prompt); collision matches the drawn gaps
  fenceEnclosure(h, G1.x, G1.y, G1.w, G1.h, [{ side: 'n', at: 90, span: 30 }, { side: 's', at: 90, span: 30 }]);
  let idx = 0; for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const x = G1.x + 20 + i * 16 + (row % 2) * 4, y = G1.y + 40 + row * 32; h.prop(ENV.tomato[(i + row) % 3], x, y, { shadow: 5, sway: 1, tomato: { g: gid, i: idx++ } }); }
  h.prop(ENV.scarecrow, G1.x + 150, G1.y + 120, { r: 4, sway: 0.5 });
  h.inter({ k: 'garden', g: gid, x: G1.x + 90, y: G1.y + G1.h + 10, lab: 'waterG' });
  h.inter({ k: 'tomato', g: gid, x: G1.x + 90, y: G1.y + 70, lab: 'pick' });
}
// rebuild the chunks around the home (after an upgrade changes the yard)
function refreshHomeChunks() { const H = WG.home; if (!H) return; for (const [k, c] of [...CH.map]) if (c.x < H.x1 + 80 && c.x + CS > H.x0 - 80 && c.y < H.b.y + 220 && c.y + CS > H.b.y - 120) { CH.map.delete(k); } }

// ---------- bed ----------
function sleepBed() {
  const t = G.time; if (!(t >= 18 * 60 + 30 || t < 7 * 60)) { UI.toast(T('sleepDay'), ''); ev('deny'); return; }
  if (G.scene !== WORLD && (G.ents || []).some(e => e.kind === 'enemy' && !e.dead && !e.down)) { UI.toast(T('sleepUnsafe'), 'red'); ev('deny'); return; } // not with hostiles in the room
  if (t >= 12 * 60) { G.day++; } G.time = 7 * 60; G.hp = G.maxHp; G.food = Math.max(5, G.food - 15); G.flash = 1.2; G.base.slept = (G.base.slept || 0) + 1; statAdd('slept');
  ev('quest'); UI.toast('☀ ' + T('slept') + ' · ' + T('day') + ' ' + G.day, 'gold'); saveNow(true); UI.refresh();
}

// ---------- stash ----------
const stashCap = () => 12 + (G.base.up.stash ? 12 : 0);
function invSpace(id) { const st = stackOf(id); let n = 0; for (let i = 0; i < invCap(); i++) { const s = G.inv[i]; if (!s) n += st; else if (s.id === id) n += st - s.n; } return n; }
function stashPut(idx) { const sl = G.inv[idx]; if (!sl) return; const S = G.base.stash; let e = S.find(s => s.id === sl.id); if (!e) { if (S.length >= stashCap()) { UI.toast(T('stashFull'), 'red'); ev('deny'); return; } e = { id: sl.id, n: 0 }; S.push(e); }
  e.n += sl.n; G.inv[idx] = null; if (G.armor && !invHas(G.armor)) G.armor = null; ev('pickup'); UI.refresh(); saveSoon(); }
function stashTake(k) { const S = G.base.stash, e = S[k]; if (!e) return; const n = Math.min(e.n, invSpace(e.id)); if (n <= 0) { UI.toast(T('invFull'), 'red'); ev('deny'); return; }
  invAdd(e.id, n); e.n -= n; if (e.n <= 0) S.splice(k, 1); ev('pickup'); UI.refresh(); saveSoon(); }

// ---------- crafting ----------
const RECIPES = [
  { id: 'bandage', n: 1, need: { rag: 2 } },
  { id: 'ammo', n: 10, need: { scrap: 2, matches: 1 } },
  { id: 'trap', n: 1, need: { scrap: 2, tape: 1 } },
  { id: 'medkit', n: 1, need: { bandage: 2, mushrooms: 1 } },
  { id: 'stew', n: 1, need: { fish: 1, tomato: 2 } },
  { id: 'ammoR', n: 15, need: { scrap: 3, matches: 1, battery: 1 }, lv: 1 },
  { id: 'spikebat', n: 1, need: { bat: 1, scrap: 3, tape: 1 }, lv: 1 },
  { id: 'armor', n: 1, need: { clothes: 2, scrap: 4, tape: 2 }, lv: 1 },
];
const UPGRADES = [
  { k: 'garden', cost: 80, need: { scrap: 2 } },
  { k: 'stash', cost: 60, need: { scrap: 4 } },
  { k: 'bench', cost: 120, need: { scrap: 5, tape: 2 } },
];
const haveAll = (need) => Object.entries(need).every(([id, n]) => invCount(id) + (G.base && G.base.stash.find(s => s.id === id) || { n: 0 }).n >= n);
// ingredients come from the backpack first, then from the stash
function takeAll(need) { for (const [id, n] of Object.entries(need)) { let k = Math.min(n, invCount(id)); if (k) invTake(id, k); let rest = n - k; if (rest > 0) { const S = G.base.stash, i = S.findIndex(s => s.id === id); S[i].n -= rest; if (S[i].n <= 0) S.splice(i, 1); } } if (G.armor && !invHas(G.armor)) G.armor = null; }
function craft(i) { const R0 = RECIPES[i]; if (R0.lv && !G.base.up.bench) { UI.toast(T('needBench'), ''); ev('deny'); return; } if (!haveAll(R0.need)) { UI.toast(T('noMats'), 'red'); ev('deny'); return; }
  if (invSpace(R0.id) < R0.n) { UI.toast(T('invFull'), 'red'); ev('deny'); return; }
  takeAll(R0.need); invAdd(R0.id, R0.n); statAdd('crafted'); ev('chest'); UI.toast('🔨 ' + NM(ITEMS[R0.id]) + (R0.n > 1 ? ' ×' + R0.n : ''), 'r' + ITEMS[R0.id].r); gainXP(6); UI.refresh(); saveSoon(); }
function upgrade(k) { const U = UPGRADES.find(u => u.k === k); if (G.base.up[k]) return; if (G.coins < U.cost || !haveAll(U.need)) { UI.toast(T('noMats'), 'red'); ev('deny'); return; }
  G.coins -= U.cost; takeAll(U.need); G.base.up[k] = 1; ev('quest'); G.flash = 0.3; UI.toast('🏠 ' + T('up_' + k), 'gold'); gainXP(40); if (k === 'garden') refreshHomeChunks(); UI.refresh(); saveNow(true); }

// ---------- traps ----------
function placeTrap() {
  if (G.scene !== WORLD) { UI.toast(T('trapOut'), ''); ev('deny'); return; } if (G.traps.filter(t => t.armed).length >= 6) { UI.toast(T('trapMax'), ''); ev('deny'); return; }
  const p = G.player, dx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, dy = p.dir === 'up' ? -1 : p.dir === 'down' ? 1 : 0, x = p.x + dx * 22, y = p.y + dy * 18 + 4;
  if (solidAt(x, y)) { UI.toast(T('trapNo'), ''); ev('deny'); return; }
  invTake('trap', 1); G.traps.push({ x: Math.round(x), y: Math.round(y), armed: 1, t: 0 }); ev('chest', x, y); startAction('fist'); UI.refresh(); saveSoon();
}
function updateTraps(dt) {
  if (G.scene !== WORLD || !G.traps.length) return;
  for (let i = G.traps.length - 1; i >= 0; i--) { const t = G.traps[i];
    if (!t.armed) { t.t += dt; if (t.t > 25) G.traps.splice(i, 1); continue; }
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && Math.abs(e.x - t.x) < 15 && Math.abs(e.y - t.y) < 10) { t.armed = 0; t.t = 0; e.stun = e.def.boss ? 1.2 : 3; hurtEnemy(e, e.def.boss ? 60 : 45, { x: t.x, y: t.y - 30 }); ev('slam', t.x, t.y); G.floats.push({ x: t.x, y: t.y - 30, txt: '✶', col: '#ffd060', life: 0.8 }); statAdd('trapped'); break; } }
}
function drawTraps(ctx) { if (G.scene !== WORLD) return; for (const t of G.traps) { const s = t.armed ? ENV.trap : ENV.trapShut; ctx.globalAlpha = t.armed ? 1 : clamp((25 - t.t) / 3, 0, 1); drawSpr(ctx, s, t.x, t.y); } ctx.globalAlpha = 1; }
