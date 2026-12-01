'use strict';
// ===== Interactions: doors, caves, loot, NPC talk, trade, animals, garden, mushrooms, fishing =====
function sceneInter() { // interactables near the player in the current scene
  if (G.scene !== WORLD) return G.scene.inter;
  const p = G.player, out = [], cx = Math.floor(p.x / CS), cy = Math.floor(p.y / CS);
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const c = getChunk(i, j); if (c) for (const it of c.inter) if (!it.hidden && Math.abs(it.x - p.x) < 80 && Math.abs(it.y - p.y) < 80) out.push(it); }
  return out;
}
function lootedRecently(id) { return G.looted[id] !== undefined && G.day - G.looted[id] < 3; }
function mushPicked(id) { return G.picked[id] !== undefined && G.day - G.picked[id] < 2; }
function garden(g) { let s = G.gardens[g]; if (!s) s = G.gardens[g] = { pday: G.day, picked: 0, wday: -1 }; if (s.pday !== G.day) { s.pday = G.day; s.picked = 0; } s.watered = s.wday === G.day; return s; }
function fishSpot() { // water within reach in front of / around the player (world only)
  if (G.scene !== WORLD) return null; const p = G.player; const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
  const dirs = [[fx, fy], [0, -1], [1, 0], [-1, 0], [0, 1]]; for (const [dx, dy] of dirs) { if (!dx && !dy) continue; for (const r of [14, 22, 30]) { const x = p.x + dx * r, y = p.y - 4 + dy * r; if (worldWater(x, y)) return { x: p.x + dx * (r + 14), y: p.y - 4 + dy * (r + 14), dx, dy }; } } return null;
}
function nearestInteract() {
  const p = G.player; if (G.dead) return null; let best = null, bd = 1e9;
  const cand = sceneInter().filter(i => !(i.k === 'mush' && mushPicked(i.id)) && !(i.k === 'loot' && lootedRecently(i.id) && !i.chest));
  for (const e of G.ents) if ((e.talk || e.kind === 'pet') && !e.dead && !e.down) cand.push({ k: e.talk || 'pet', e, x: e.x, y: e.y, lab: e.talk ? (e.talk === 'trader' ? 'tradeA' : 'talk') : 'feed' });
  for (const c of cand) { const d = Math.hypot(c.x - p.x, (c.y - p.y) * 1.2); if (c.k === 'tower') c.lab = storyStep().k === 'tower' ? 'towerGo' : 'tower'; const lim = c.k === 'tower' ? 64 : c.k === 'cave' ? 46 : c.k === 'garden' || c.k === 'tomato' ? 62 : c.k === 'pet' && c.e.key === 'cow' ? 42 : c.k === 'trader' ? 66 : c.k === 'civ' || c.k === 'battle' || c.k === 'portal' || c.k === 'portalOut' || c.k === 'labbtn' ? 40 : c.k === 'exit' && G.scene.kind === 'cave' ? 44 : c.k === 'door' || c.k === 'exit' ? 30 : 28; if (d < lim && d - lim < bd) { bd = d - lim; best = c; } }
  if (!best && invHas('rod')) { const f = fishSpot(); if (f) best = { k: 'fish', x: f.x, y: f.y, lab: 'fish', f }; }
  return best;
}
function interact() {
  if (G.dead) return; if (G.dialog) { UI.closeDialog(); return; } if (G.fishing) { fishStrike(); return; }
  const it = nearestInteract(); if (!it) return; const p = G.player; faceTo(p, it.x - p.x, it.y - p.y);
  switch (it.k) {
    case 'door': enterScene(buildHouse(it.b), { x: it.x, y: it.y }); break;
    case 'cave':
      if (typeof caveOpen === 'function' && it.s && caveOpen(it.s.id)) enterScene(buildCave(it.s), { x: it.x, y: it.y });
      else if (typeof offerCave === 'function') offerCave(it);
      else enterScene(buildCave(it.s), { x: it.x, y: it.y });
      break;
    case 'exit':
      if (G.scene && G.scene.kind === 'lab' && !(G.alienStory && G.alienStory.portalOut)) { ev && ev('deny'); UI.toast(T('labBtnLock'), ''); break; }
      exitScene(); break;
    case 'tower': towerInteract(); break;
    case 'sleep': sleepBed(); break;
    case 'craft': UI.openModal('craft'); ev('open'); break;
    case 'stash': UI.openModal('stash'); ev('chest'); break;
    case 'loot': {
      if (lootedRecently(it.id)) { UI.toast(T('emptyC'), ''); ev('deny'); break; } G.looted[it.id] = G.day; ev(it.chest ? 'chest' : 'open', it.x, it.y);
      const n = Math.max(1, Math.round((it.n || 2) * (0.6 + Math.random() * 0.7))); const got = []; const dep = lootDepth(it.x, it.y); for (let k = 0; k < n; k++) got.push(rollLoot(it.table, Math.random, dep)); statAdd('opened');
      if (Math.random() < antennaChance(it.camp ? 'camp' : it.table)) got.push({ id: 'antenna', n: 1 });
      if (typeof genPartChance === 'function' && Math.random() < genPartChance()) got.push({ id: 'genpart', n: 1 });
      if (Math.random() < 0.5) { const cn = 3 + Math.floor(Math.random() * 10); G.parts.push({ k: 'coin', x: it.x, y: it.y - 14, vy: -40, life: 1.4, max: 1.4, val: cn }); setTimeout0(0.5, () => { G.coins += cn; ev('coin'); UI.refresh(); }); }
      got.forEach((l, i) => setTimeout0(i * 0.32, () => { invAdd(l.id, l.n); ev('pickup', it.x, it.y); UI.toast(T('looted') + ': ' + NM(ITEMS[l.id]) + (l.n > 1 ? ' ×' + l.n : ''), 'r' + ITEMS[l.id].r); G.parts.push({ k: 'icon', id: l.id, x: it.x + (i - 1) * 8, y: it.y - 20, vy: -26, life: 1.3, max: 1.3 }); UI.refresh(); }));
      saveSoon(); break; }
    case 'civ': talkCiv(it.e); break;
    case 'games': if (typeof offerBoard === 'function') offerBoard(it.e); break;
    case 'battle': if (typeof offerBattle === 'function') offerBattle(it); break;
    case 'trader': ev('talk'); UI.openTrader(it.e); break;
    case 'pet': { const e = it.e; ev(e.key === 'cow' ? 'moo' : e.key === 'dog' ? 'bark' : 'meow', e.x, e.y);
      for (let i = 0; i < 3; i++) G.parts.push({ k: 'heart', x: e.x + (Math.random() - 0.5) * 10, y: e.y - 16 - i * 4, vy: -14, life: 1.4, max: 1.4, d: i * 0.2 });
      if (!invHas('feed')) { UI.toast(T('needFeed'), ''); break; }
      selectItem('feed'); startAction('feed'); invTake('feed'); UI.toast(T('fed'), 'green'); questEvent('feed', e.key); UI.refresh(); break; }
    case 'garden': { const s = garden(it.g); if (!invHas('wateringcan')) { UI.toast(T('needCan'), ''); ev('deny'); break; } selectItem('wateringcan'); startAction('wateringcan'); ev('water', it.x, it.y);
      for (let i = 0; i < 26; i++) G.parts.push({ k: 'splash', x: it.x + (Math.random() - 0.5) * 140, y: it.y - 70 + (Math.random() - 0.5) * 60, vx: 0, vy: -20, life: 0.6 + Math.random() * 0.4, max: 1 });
      if (!s.watered) { s.watered = true; s.wday = G.day; UI.toast(T('watered'), 'green'); questEvent('water', 'garden'); } else UI.toast(T('gardenWet'), ''); UI.refresh(); break; }
    case 'tomato': { const s = garden(it.g); const cap = 27 + sk('s_forage') * 6; if (s.picked >= cap) { UI.toast(T('emptyC'), ''); break; } const n = 1 + (sk('s_forage') && Math.random() < sk('s_forage') * 0.25 ? 1 : 0); s.picked += n; invAdd('tomato', n); ev('pick', it.x, it.y); startAction('fist'); UI.toast('+' + n + ' ' + NM(ITEMS.tomato), 'green'); questEvent('harvest', 'tomato'); UI.refresh(); break; }
    case 'mush': G.picked[it.id] = G.day; invAdd('mushrooms'); ev('pick', it.x, it.y); startAction('fist'); questEvent('gather', 'mushrooms'); UI.toast('+1 ' + NM(ITEMS.mushrooms), 'green'); UI.refresh(); break;
    case 'fish': { if (!invHas('rod')) { UI.toast(T('fishNoRod'), 'red'); break; } selectItem('rod'); UI.refresh(); const f = it.f; p.dir = f.dy < 0 ? 'up' : f.dy > 0 ? 'down' : 'side'; if (f.dx) p.flip = f.dx < 0; startAction('rod'); ev('cast', p.x, p.y);
      setTimeout0(0.46, () => { G.fishing = { t: 0, bite: 2.4 + Math.random() * 2.2, bx: f.x, by: f.y }; }); break; }
    case 'paper': ev('paper'); UI.openPaper(it.paper); break;
    case 'ufo': talkUfo(it.e); break;
    case 'fetch': talkFetch(it.e); break;
    case 'portal': if (typeof enterAlienLab === 'function') enterAlienLab(it); break;
    case 'labbtn': if (typeof pressLabButton === 'function') pressLabButton(it); break;
    case 'portalOut': if (typeof leaveAlienLab === 'function') leaveAlienLab(it); break;
  }
}
// fishing: wait for a bite, then a timing bar: a marker sweeps back and forth, strike (attack / E) while it is inside the green zone.
// Hitting the zone centre lands a big catch (2 fish); missing or waiting too long loses the fish.
function updateFishing(dt) {
  const f = G.fishing; f.t += dt;
  if (!f.bit && f.t > f.bite) { f.bit = true; f.rt = 0; const hard = Math.random(); f.sp = 0.9 + hard * 0.9; f.zw = 0.3 - hard * 0.12; f.z0 = 0.1 + Math.random() * (0.8 - f.zw); f.m = 0; f.dir = 1;
    ev('splash', f.bx, f.by); f.zw *= (1 + sk('s_forage') * 0.15); for (let i = 0; i < 10; i++) G.parts.push({ k: 'splash', x: f.bx, y: f.by, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 30, life: 0.6, max: 0.6 }); if (!G.fishTip) { G.fishTip = 1; UI.toast(T('fishBite'), 'gold'); } }
  if (f.bit) { f.rt += dt; f.m += f.dir * f.sp * dt; if (f.m > 1) { f.m = 2 - f.m; f.dir = -1; } if (f.m < 0) { f.m = -f.m; f.dir = 1; }
    if (f.rt > 3.2) { G.fishing = null; ev('deny'); UI.toast(T('fishLost'), ''); } }
}
function fishStrike() {
  const f = G.fishing; if (!f) return; if (!f.bit) { G.fishing = null; ev('reel', f.bx, f.by); UI.toast(T('fishMiss'), ''); return; }
  G.fishing = null; const inZone = f.m >= f.z0 && f.m <= f.z0 + f.zw; if (!inZone) { ev('deny'); UI.toast(T('fishLost'), ''); return; }
  const centre = Math.abs(f.m - (f.z0 + f.zw / 2)) < f.zw * 0.17, junk = !centre && Math.random() < 0.1, id = junk ? (Math.random() < 0.5 ? 'boot' : 'can') : 'fish', n = (centre ? 2 : 1) + (!junk && sk('s_forage') && Math.random() < sk('s_forage') * 0.20 ? 1 : 0);
  invAdd(id, n); if (id === 'fish') statAdd('fish', n); ev('reel', f.bx, f.by); startAction('rod'); UI.toast(junk ? '🥾 ' + NM(ITEMS[id]) : centre ? T('fishBig') : T('caught'), 'r' + ITEMS[id].r);
  G.parts.push({ k: 'icon', id, x: G.player.x, y: G.player.y - 30, vy: -24, life: 1.4, max: 1.4 }); if (!junk) for (let k = 0; k < n; k++) questEvent('fish', 'fish'); UI.refresh(); saveSoon();
}
// ---------- traders: per-NPC stock and budget (budget refills every day) ----------
function traderState(e) {
  let s = G.npcs[e.id]; if (!s) s = G.npcs[e.id] = {};
  if (s.tday !== G.day) { const r = R.make((hash2(e.id.length, G.day, 77) * 1e9) | 0 ^ e.id.charCodeAt(e.id.length - 1)); s.tday = G.day; const tt = e.ttype || 'general';
    // three kinds of traders with their own goods; the stock rotates every day
    const T0 = { general: { base: ['ammo', 'food', 'water', 'bandage', 'medkit', 'rod', 'feed', 'wateringcan', 'ammoRD', 'hay', 'arrow'], extra: ['pistol', 'bat', 'flashlight', 'clothes', 'medkit', 'radio', 'battery', 'matches', 'ammoRD', 'petrol', 'leather', 'shortbow', 'saddle', 'hay'], b: [160, 320] },
      gunsmith: { base: ['ammo', 'ammoR', 'ammoRD', 'arrow', 'pistol', 'bat', 'rustknife'], extra: ['rifle', 'armor', 'spikebat', 'heavyarmor', 'flashlight', 'ammo', 'ammoR', 'ammoRD', 'hunterbow', 'shortbow', 'arrow', 'raiderarmor', 'magicsword', 'staff', 'magicbow', 'magecloak', 'saddle'], b: [260, 480] },
      medic: { base: ['medkit', 'bandage', 'food', 'water'], extra: ['medkit', 'tomato', 'fish', 'berries', 'clothes', 'armor', 'mushrooms'], b: [180, 340] } }[tt];
    s.budget = Math.max(s.budget || 0, r.int(T0.b[0], T0.b[1])); const stock = T0.base.slice();
    for (const id of T0.extra) if (ITEMS[id] && !stock.includes(id) && r() < (ITEMS[id].r >= 3 ? 0.3 : 0.55)) stock.push(id); s.stock = stock; }
  return s;
}
const buyPack = (id) => id === 'ammo' ? 10 : (id === 'ammoR' || id === 'ammoRD' || id === 'arrow') ? 15 : 1; // ammo is sold in packs
const BUY_MUL = 2;
const listPrice = (id) => Math.max(1, Math.round((ITEMS[id].p || 0) * BUY_MUL));
const sellPrice = (id) => { const base = ITEMS[id].full ? ITEMS[id].p : Math.max(1, Math.round(ITEMS[id].p * 0.4)); return Math.max(1, Math.round(base * (1 + sk('t_price') * 0.08))); };
const buyPrice = (id) => Math.max(1, Math.round(listPrice(id) * buyPack(id) * (1 - sk('t_price') * 0.08)));
function tradeBuy(e, id) { const s = traderState(e), n = buyPack(id), price = buyPrice(id); if (G.coins < price) { UI.toast(T('noMoney'), 'red'); ev('deny'); return; }
  if (!invAdd(id, n)) { UI.toast(T('invFull'), 'red'); ev('deny'); return; } G.coins -= price; s.budget += price; const c = ITEMS[id].comes; if (c) invAdd(c[0], c[1]); ev('coin'); ev('pickup'); UI.toast(T('bought') + ': ' + NM(ITEMS[id]) + (n > 1 ? ' ×' + n : '') + (c ? ' + ' + c[1] + ' ' + NM(ITEMS[c[0]]) : ''), 'r' + ITEMS[id].r); const row = document.querySelector('[data-buy="' + id + '"]'); UI.flyIcon(id, row && row.closest('.trow')); UI.refresh(); saveSoon(); }
function tradeSell(e, idx) { const s = traderState(e), sl = G.inv[idx]; if (!sl || ITEMS[sl.id].story) return; const p = sellPrice(sl.id); if (s.budget < p) { UI.toast(T('noBudget'), 'red'); ev('deny'); return; }
  const id = sl.id; invTake(id, 1); if (G.armor && !invHas(G.armor)) G.armor = null; G.coins += p; s.budget -= p; ev('coin'); UI.toast(T('sold') + ': ' + NM(ITEMS[id]) + ' +' + p, 'gold'); UI.refresh(); saveSoon(); }
