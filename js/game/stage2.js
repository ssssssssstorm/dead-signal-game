'use strict';
// ===== Stage 2: gender, dog companion, rarity gear hooks, new spawns, vehicles, collections, ?testzone =====
const TESTZONE = /[?&]testzone\b/.test(location.search);
const GENDER_Q = ((/[?&]gender=([mf])/.exec(location.search) || [])[1]) || null;
const CARD_N = 6, STAMP_N = 72;
const CARD_NAME = [
  { ru: 'Туз мечей', en: 'Ace of Swords' },
  { ru: 'Двойка мечей', en: 'Two of Swords' },
  { ru: 'Тройка мечей', en: 'Three of Swords' },
  { ru: 'Валет мечей', en: 'Jack of Swords' },
  { ru: 'Дама мечей', en: 'Queen of Swords' },
  { ru: 'Король мечей', en: 'King of Swords' }
];

function playerGender() { return G.gender === 'f' ? 'f' : 'm'; }
function applyGender() {
  if (!G.player) return;
  G.player.key = playerGender() === 'f' ? 'playerF' : 'player';
  G.player.anim = G.player.anim || 'idle';
}
function broughtVerb(cap) {
  const f = playerGender() === 'f';
  if (LANG !== 'ru') return cap ? 'Brought' : 'brought';
  return f ? (cap ? 'Принесла' : 'принесла') : (cap ? 'Принёс' : 'принёс');
}

function buildingNear(x, y, pad) {
  pad = pad || 90;
  if (typeof siteBlock === 'function' && siteBlock(x, y, pad)) return true;
  if (typeof villagesNear === 'function') {
    for (const v of villagesNear(x, y, 1000)) {
      for (const b of (v.buildings || [])) {
        if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - 20 - pad && y < b.y + b.h + pad) return true;
      }
      if (v.farm && x > v.farm.x - pad && x < v.farm.x + v.farm.w + pad && y > v.farm.y - pad && y < v.farm.y + v.farm.h + pad) return true;
    }
  }
  return false;
}
function clearGround(x, y, rx, ry, cur) {
  if (clearGround._busy) return;
  clearGround._busy = 1;
  rx = rx || 40; ry = ry == null ? Math.round(rx * 0.72) : ry;
  const x0 = x - rx, x1 = x + rx, y0 = y - ry, y1 = y + ry;
  const inside = (p) => p && p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
  try {
    for (let i = Math.floor(x0 / CS); i <= Math.floor(x1 / CS); i++) {
      for (let j = Math.floor(y0 / CS); j <= Math.floor(y1 / CS); j++) {
        const c = (cur && cur.cx === i && cur.cy === j) ? cur : (CH && CH.map && typeof ckey === 'function' ? CH.map.get(ckey(i, j)) : null);
        if (!c) continue;
        if (c.trees) c.trees = c.trees.filter(tr => !inside(tr));
        if (c.objs) c.objs = c.objs.filter(o => {
          if (!inside(o)) return true;
          if (o.ufo || (ENV && ENV.ufo && o.spr === ENV.ufo) || (ENV && ENV.cave && o.spr === ENV.cave)) return true;
          if (o.k === 'decal' || o.k === 'card' || o.k === 'stamp') return true;
          if (o.k === 'tuft' || o.k === 'tree') return false;
          if (o.sway && !o.rect && !o.ufo) return false;
          return true;
        });
        c.paint = c.paint || [];
        c.paint.push({ k: 'clearing', x: x, y: y, rx: rx, ry: ry });
      }
    }
  } finally { clearGround._busy = 0; }
}

function treeNear(x, y, r) {
  r = r || 52;
  if (typeof treesIn !== 'function') return false;
  const out = [];
  treesIn(x - r, y - r, x + r, y + r, out);
  for (const t of out) if (Math.hypot(t.x - x, t.y - y) < r) return true;
  return false;
}
function s2LandOK(x, y, pad) {
  pad = pad || 8;
  if (typeof swampNear === 'function' && swampNear(x, y, 16)) return false;
  if (typeof waterV === 'function' && waterV(x, y) > -0.04) return false;
  if (typeof blocked === 'function' && blocked(x, y, pad)) return false;
  if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 200) return false;
  if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 220) return false;
  if (WG.home && typeof inHomeArea === 'function' && inHomeArea(x, y, 160)) return false;
  if (typeof villageBlock === 'function' && villageBlock(x, y, 180)) return false;
  if (typeof siteBlock === 'function' && siteBlock(x, y, 200)) return false;
  if (buildingNear(x, y, 140)) return false;
  if (treeNear(x, y, Math.max(52, pad + 40))) return false;
  return true;
}

function trySpot(sx, sy, r, minD, maxD, ok) {
  for (let k = 0; k < 48; k++) {
    const a = r() * TAU, d = r.range(minD, maxD);
    const x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d;
    if (ok ? ok(x, y) : s2LandOK(x, y)) return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
}

// v1.18: ids stay tied to the original spot even if the site was moved off a neighbour
function s2id(p) { return Math.round(p.ix != null ? p.ix : p.x) + '_' + Math.round(p.iy != null ? p.iy : p.y); }
// v1.18: no two sites of any type closer than S2_GAP (cars, horses, UFOs, petrol, saddles, patrols, robots, battles)
const S2_GAP = 90;
function s2Spread(S, nearRoad) {
  const order = ['ufos', 'cars', 'horses', 'military', 'robots', 'battles', 'saddles', 'petrol'];
  const placed = [];
  const clear = (x, y, self) => placed.every(q => q === self || Math.hypot(q.x - x, q.y - y) >= S2_GAP);
  for (const k of order) for (const p of (S[k] || [])) {
    if (clear(p.x, p.y, p)) { placed.push(p); continue; }
    const ok = k === 'cars' || k === 'military' ? nearRoad : (x, y) => s2LandOK(x, y);
    let found = null;
    for (let d = 24; d <= 360 && !found; d += 12) {
      const n = 8 + (d / 12 | 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + d * 0.37, x = Math.round(p.x + Math.cos(a) * d), y = Math.round(p.y + Math.sin(a) * d * 0.8);
        if (clear(x, y, p) && ok(x, y)) { found = [x, y]; break; }
      }
    }
    if (found) { p.ix = p.x; p.iy = p.y; p.x = found[0]; p.y = found[1]; }
    placed.push(p);
  }
}
function stage2Sites() {
  if (WG.s2 && WG.s2.seed === (WG.seed || G.seed) && WG.s2.battles) return WG.s2;
  const seed = WG.seed || G.seed || 1;
  const r = R.make((seed ^ 0x5122) >>> 0);
  const sx = (WG.spawn && WG.spawn[0]) || 0, sy = (WG.spawn && WG.spawn[1]) || 0;
  const S = { seed, cars: [], horses: [], ufos: [], cards: [], stamps: [], petrol: [], military: [], robots: [], saddles: [], battles: [] };
  const pushN = (arr, n, minD, maxD, ok) => {
    let g = 0;
    while (arr.length < n && g++ < n * 40) {
      const p = trySpot(sx, sy, r, minD, maxD, ok);
      if (!p) continue;
      if (arr.some(q => Math.hypot(q.x - p.x, q.y - p.y) < 140)) continue;
      arr.push(p);
    }
  };
  const nearRoad = (x, y) => { const d = roadDist(x, y); return d > ROAD_HW + 18 && d < 110 && s2LandOK(x, y, 18); };
  pushN(S.cars, 3, 900, 2800, nearRoad);
  pushN(S.horses, 3, 1000, 3000);
  pushN(S.ufos, 3, 1100, 3200);
  pushN(S.petrol, 8, 400, 2400);
  pushN(S.saddles, 3, 800, 2600);
  pushN(S.military, 6, 700, 3000, nearRoad);
  pushN(S.robots, 8, 600, 3000);
  pushN(S.battles, 7, 680, 2800);
  s2Spread(S, nearRoad);
  S.battles.forEach((p, i) => { p.id = i; });
  for (let i = 0; i < CARD_N; i++) {
    const p = trySpot(sx, sy, r, 500 + i * 180, 2400 + i * 200);
    if (p) { p.id = i; S.cards.push(p); }
  }
  for (let i = 0; i < STAMP_N; i++) {
    const ring = 450 + (i % 12) * 80, far = 900 + Math.floor(i / 12) * 420;
    const p = trySpot(sx, sy, r, far, far + 700);
    if (p) { p.id = i; S.stamps.push(p); }
    else { const q = { x: Math.round(sx + Math.cos(i * 1.7) * (ring + 800)), y: Math.round(sy + Math.sin(i * 1.7) * (ring + 800)), id: i }; if (s2LandOK(q.x, q.y)) S.stamps.push(q); }
  }
  WG.s2 = S; return S;
}

function inChunk(c, x, y) { return x >= c.x && y >= c.y && x < c.x + CS && y < c.y + CS; }

function placeStage2(c) {
  if (!c || !WG.spawn) return;
  const S = stage2Sites();
  const prop = (spr, x, y, o) => { if (!spr) return; const e = Object.assign({ k: 'prop', spr, x, y }, o || {}); c.objs.push(e); return e; };
  for (const u of S.ufos) if (inChunk(c, u.x, u.y)) {
    if (ENV.ufo) prop(ENV.ufo, u.x, u.y, { shadow: 28, rect: [-28, -10, 56, 16], ufo: 1 });
    clearGround(u.x, u.y, 50, 36, c);
    if (!c.lights) c.lights = [];
    c.lights.push({ x: u.x, y: u.y - 8, rad: 90, col: [120, 255, 180], k: 0.6 });
    const kinds = ['alien', 'alien2', 'alien3'];
    for (let k = 0; k < 3; k++) c.spawns.push({ key: kinds[k], x: u.x + (k - 1) * 28, y: u.y + 26 + (k % 2) * 10, kind: 'enemy', wander: 40, id: 'ufo' + Math.round(u.x) + '_' + k, guardUfo: 1 });
  }
  const taken = (id) => (G.rides || []).some(r => r.id === id) || (G.foundGear && G.foundGear[id]) || (G.picked && G.picked[id]) || (G.ents || []).some(e => e.id === id);
  for (const p of S.cars) if (inChunk(c, p.x, p.y)) { const id = 'car' + s2id(p); if (!taken(id)) c.spawns.push({ key: 'car', x: p.x, y: p.y, kind: 'ride', ride: 'car', fuel: 0, persist: 1, id }); clearGround(p.x, p.y, 36, 26, c); }
  for (const p of S.horses) if (inChunk(c, p.x, p.y)) { const id = 'horse' + s2id(p); if (!taken(id)) c.spawns.push({ key: 'horse', x: p.x, y: p.y, kind: 'ride', ride: 'horse', persist: 1, wander: 30, id }); clearGround(p.x, p.y, 40, 30, c); }
  for (const p of S.petrol) if (inChunk(c, p.x, p.y)) { const id = 'pet' + s2id(p); if (!taken(id)) c.spawns.push({ key: null, x: p.x, y: p.y, kind: 'drop', item: 'petrol', n: 1, id, age: 1, persistDrop: 1 });  clearGround(p.x, p.y, 18, 14, c); }
  for (const p of S.saddles) if (inChunk(c, p.x, p.y)) { const id = 'sad' + s2id(p); if (!taken(id)) c.spawns.push({ key: null, x: p.x, y: p.y, kind: 'drop', item: 'saddle', n: 1, id, age: 1, persistDrop: 1 });  clearGround(p.x, p.y, 18, 14, c); }
  for (const p of S.cards) if (inChunk(c, p.x, p.y) && !(G.cards && G.cards[p.id])) {
    const o = ENV.cardMark ? prop(ENV.cardMark, p.x, p.y, { shadow: 0, k: 'decal', mark: 1 }) : null;
    c.inter.push({ k: 'card', id: 'card' + p.id, card: p.id, x: p.x, y: p.y, lab: 'pickCard', o });
  }
  for (const p of (S.battles || [])) if (inChunk(c, p.x, p.y)) {
    const bid = 'bt' + p.id;
    const cd = G.battleCd && G.day < G.battleCd[bid];
    const spr = cd ? (ENV.battleMarkOff || ENV.battleMark) : (ENV.battleMark || ENV.cardMark);
    const o = spr ? prop(spr, p.x, p.y, { shadow: 0, k: 'decal', mark: 1 }) : null;
    c.inter.push({ k: 'battle', id: bid, bid, x: p.x, y: p.y, lab: 'btFight', o });
    clearGround(p.x, p.y, 22, 16, c);
  }
  for (const p of S.stamps) if (inChunk(c, p.x, p.y) && !(G.stamps && G.stamps[p.id])) {
    const o = ENV.stampMark ? prop(ENV.stampMark, p.x, p.y, { shadow: 0, k: 'decal', mark: 1 }) : null;
    c.inter.push({ k: 'stamp', id: 'stamp' + p.id, stamp: p.id, x: p.x, y: p.y, lab: 'pickStamp', o });
  }
  for (const p of S.military) if (inChunk(c, p.x, p.y)) {
    clearGround(p.x, p.y + 8, 40, 28, c);
    for (let k = 0; k < 2; k++) c.spawns.push({ key: 'military', x: p.x + (k - 0.5) * 24, y: p.y + (k % 2) * 16, kind: 'enemy', wander: 50, id: 'mil' + Math.round(p.ix != null ? p.ix : p.x) + '_' + k });
  }
  for (const p of S.robots) if (inChunk(c, p.x, p.y)) { c.spawns.push({ key: 'robot', x: p.x, y: p.y, kind: 'enemy', wander: 40, id: 'rob' + s2id(p) }); clearGround(p.x, p.y, 24, 18, c); }
}

function s2ClearPad(x, y) {
  if (typeof villageBlock === 'function' && villageBlock(x, y, 80)) return false;
  if (typeof boxFree === 'function' && !boxFree(x, y)) return false;
  if (typeof swampNear === 'function' && swampNear(x, y, 40)) return false;
  if (typeof waterV === 'function' && waterV(x, y) > -0.04) return false;
  if (WG.home && typeof inHomeArea === 'function' && inHomeArea(x, y, 160)) return false;
  if (typeof villageBlock === 'function' && villageBlock(x, y, 160)) return false;
  if (typeof siteBlock === 'function' && siteBlock(x, y, 200)) return false;
  if (buildingNear(x, y, 110)) return false;
  if (treeNear(x, y, 56)) return false;
  return true;
}
function setupTestZone() {
  if (!G.player || !WG.spawn) return;
  const sx = WG.spawn[0], sy = WG.spawn[1];
  const padClear = (x, y) => {
    for (const px of [-80, 0, 100, 200, 280]) for (const py of [-80, 0, 80, 160, 240]) if (!s2ClearPad(x + px, y + py)) return false;
    return true;
  };
  let ox = sx + 420, oy = sy + 40, found = false;
  for (let d = 500; d <= 2800 && !found; d += 36) {
    const n = 20 + ((d / 400) | 0);
    for (let a = 0; a < n; a++) {
      const x = Math.round(sx + Math.cos(a / n * TAU) * d), y = Math.round(sy + Math.sin(a / n * TAU) * d);
      if (padClear(x, y)) { ox = x; oy = y; found = true; break; }
    }
  }
  if (!found) {
    for (let d = 200; d <= 3000 && !found; d += 24) {
      for (let a = 0; a < 24; a++) {
        const x = Math.round(sx + Math.cos(a / 24 * TAU) * d), y = Math.round(sy + Math.sin(a / 24 * TAU) * d);
        if (s2ClearPad(x, y) && s2ClearPad(x + 120, y) && s2ClearPad(x, y + 80) && s2ClearPad(x + 200, y - 40)) { ox = x; oy = y; found = true; break; }
      }
    }
  }
  const tzChunk = (x, y) => (typeof ensureChunk === 'function' ? ensureChunk(Math.floor(x / CS), Math.floor(y / CS)) : chunkAt(x, y));
  const addE = (d) => { if (G.ents.some(e => e.id === d.id)) return; spawnEnt(d); };
  const row = (keys, y, prefix) => keys.forEach((key, i) => addE({ key, x: ox + 40 + i * 36, y: oy + y, kind: 'enemy', wander: 20, id: 'tz_' + prefix + i, test: 1 }));
  row(['skeleton', 'gargoyle', 'ghoul', 'leshy', 'dino'], 80, 'm');
  row(['military', 'robot', 'alien', 'alien2', 'alien3'], 130, 'f');
  const nudgeClear = (x, y) => {
    if (s2ClearPad(x, y)) return [x, y];
    for (let d = 20; d <= 420; d += 16) for (let a = 0; a < 12; a++) {
      const nx = Math.round(x + Math.cos(a / 12 * TAU) * d), ny = Math.round(y + Math.sin(a / 12 * TAU) * d);
      if (s2ClearPad(nx, ny)) return [nx, ny];
    }
    return [x, y];
  };
  const [cx, cy] = nudgeClear(ox + 40, oy - 70);
  const [hx, hy] = nudgeClear(ox + 130, oy - 70);
  addE({ key: 'car', x: cx, y: cy, kind: 'ride', ride: 'car', fuel: 0, persist: 1, id: 'tz_car' });
  addE({ key: 'horse', x: hx, y: hy, kind: 'ride', ride: 'horse', persist: 1, id: 'tz_horse' });
  const cave = { type: 'cave', id: 'tz_cave', x: ox + 250, y: oy - 20 };
  const chCave = tzChunk(cave.x, cave.y);
  if (chCave) {
    if (ENV.cave) chCave.objs.push({ k: 'prop', spr: ENV.cave, x: cave.x, y: cave.y, shadow: 0 });
    chCave.inter.push({ k: 'cave', s: cave, x: cave.x, y: cave.y + 10, lab: 'enter' });
  }
  addE({ key: 'dog', x: ox - 10, y: oy + 10, kind: 'pet', wander: 20, id: 'tz_dog' });
  (function () {
    const gd = typeof npcDesc === 'function' ? npcDesc('tz_gamer', 'civ') : { key: 'civilian', name: 'Anna', gender: 'f' };
    addE({ key: gd.key, x: ox + 90, y: oy + 36, kind: 'npc', talk: 'games', id: 'tz_gamer', name: gd.name, gender: gd.gender, wander: 8, test: 1 });
  })();
  G.coins = Math.max(G.coins || 0, 200);

  if (ENV.ufo) {
    const c = tzChunk(ox + 180, oy + 40); if (c) c.objs.push({ k: 'prop', spr: ENV.ufo, x: ox + 180, y: oy + 40, shadow: 28, ufo: 1 });
  }
  dropItem('petrol', 2, ox + 20, oy - 10);
  dropItem('saddle', 1, ox + 130, oy - 10);
  dropItem('hay', 4, ox + 150, oy - 10);
  dropItem('feed', 3, ox - 20, oy + 8);
  dropItem('arrow', 40, ox + 60, oy - 8);
  for (let i = 0; i < CARD_N; i++) {
    if (G.cards && G.cards[i]) continue;
    const c = tzChunk(ox + i * 18, oy + 180);
    if (c) c.inter.push({ k: 'card', id: 'tzcard' + i, card: i, x: ox + i * 18, y: oy + 180, lab: 'pickCard' });
  }
  (function () {
    const bx = ox + 250, by = oy + 80;
    const c = tzChunk(bx, by);
    if (c) {
      const spr = ENV.battleMark || ENV.cardMark;
      const o = spr ? { k: 'prop', spr, x: bx, y: by, shadow: 0 } : null;
      if (o) c.objs.push(o);
      c.inter.push({ k: 'battle', id: 'tz_battle', bid: 'tz_battle', x: bx, y: by, lab: 'btFight', o });
    }
    if (typeof clearGround === 'function') clearGround(bx, by, 36, 36);
  })();
  for (let i = 0; i < 12; i++) {
    if (G.stamps && G.stamps[i]) continue;
    const c = tzChunk(ox + (i % 6) * 16, oy + 210 + ((i / 6) | 0) * 18);
    if (c) c.inter.push({ k: 'stamp', id: 'tzstamp' + i, stamp: i, x: ox + (i % 6) * 16, y: oy + 210 + ((i / 6) | 0) * 18, lab: 'pickStamp' });
  }
  // a handy kit so vehicles and rarity can be tried without a long grind
  ['petrol', 'saddle', 'hay', 'feed', 'arrow', 'shortbow', 'rustknife', 'leather'].forEach(id => { if (ITEMS[id]) invAdd(id, id === 'arrow' ? 30 : id === 'hay' || id === 'feed' ? 3 : 1); });
  clearGround(cx, cy, 38, 28);
  clearGround(hx, hy, 42, 32);
  clearGround(ox + 180, oy + 40, 52, 40);
  clearGround(ox + 250, oy - 20, 70, 50);
  clearGround(ox + 120, oy + 100, 200, 200);
  if (typeof UI.refresh === 'function') UI.refresh();
  setTimeout0(0, () => UI.toast(T('tzNear'), 'gold'));
}


(function wrapSpawn() {
  const _sp = spawnEnt;
  spawnEnt = function (d) {
    const e = _sp(d);
    if (e.persist || e.companion) e.cid = undefined;
    return e;
  };
})();

// ----- persistents (companion + moved rides) -----
function isPersistent(e) { return !!(e && (e.companion || e.persist || e === G.player || e.kind === 'player')); }
// Only the dog companion comes indoors. Rides, quest givers and other persistents stay in the world.
function followsIndoors(e) { return !!(e && e.companion && e.key === 'dog' && e.kind !== 'ride'); }
function parkRidesAt(door, list) {
  const ents = list || (G.scene === WORLD ? G.ents : (G.worldEnts || G.ents)) || [];
  if (!door) return;
  let i = 0;
  for (const e of ents) {
    if (!e || e.kind !== 'ride' || e.dead) continue;
    const a = i * 1.15; i++;
    e.x = door.x + Math.cos(a) * (26 + (i % 3) * 10);
    e.y = door.y + 20 + Math.sin(a) * 10;
    if (typeof nudgeToFree === 'function') nudgeToFree(e, { x: door.x, y: door.y + 24 });
  }
}
function evictIndoorRides() {
  if (G.scene === WORLD) return;
  const door = G.worldPos;
  const evicted = [];
  G.ents = (G.ents || []).filter(e => {
    if (e && e.kind === 'ride') { evicted.push(e); return false; }
    return true;
  });
  if (!evicted.length) return;
  G.worldEnts = G.worldEnts || [];
  for (const e of evicted) if (!G.worldEnts.includes(e)) G.worldEnts.push(e);
  parkRidesAt(door, G.worldEnts);
}
function packRides() {
  const ents = (G.scene === WORLD ? G.ents : (G.worldEnts || G.ents)) || [];
  return ents.filter(e => e.kind === 'ride' && !e.dead).map(e => ({ key: e.key, x: Math.round(e.x), y: Math.round(e.y), fuel: e.fuel || 0, id: e.id, ride: e.ride || e.key }));
}
function packDog() {
  const ents = (G.scene === WORLD ? G.ents : (G.worldEnts || [])).concat(G.scene !== WORLD ? G.ents : []);
  const d = ents.find(e => e.companion && e.key === 'dog');
  if (!d) return G.dog && G.dog.fed ? G.dog : null;
  return { fed: 1, x: Math.round(d.x), y: Math.round(d.y), hp: d.hp, down: !!d.down };
}
function restoreRides() {
  if (!G.rides) return;
  if (G.scene !== WORLD) return; // never rebuild vehicles inside a house / cave / lab
  for (const r of G.rides) {
    if (G.ents.some(e => e.id === r.id || (e.kind === 'ride' && e.key === r.key && Math.hypot(e.x - r.x, e.y - r.y) < 8))) continue;
    if (buildingNear(r.x, r.y, 80) || (typeof villageBlock === 'function' && villageBlock(r.x, r.y, 80))) {
      // dump a misplaced save just outside the nearest clear pad
      const p = G.player || { x: r.x, y: r.y + 40 };
      r.x = p.x + 30; r.y = p.y + 24;
    }
    spawnEnt({ key: r.key, x: r.x, y: r.y, kind: 'ride', ride: r.ride || r.key, fuel: r.fuel || 0, persist: 1, id: r.id || ('ride' + r.x) });
  }
}
function restoreDog() {
  if (!G.dog || !G.dog.fed) return;
  if (G.ents.some(e => e.companion)) return;
  const p = G.player, x = G.dog.x || (p.x - 18), y = G.dog.y || (p.y + 8);
  const e = spawnEnt({ key: 'dog', x, y, kind: 'pet', wander: 80, companion: 1, persist: 1, id: 'companion_dog' });
  e.maxHp = e.hp = (G.dog.hp > 0 ? G.dog.hp : 40);
  if (G.dog.down) { e.down = true; e.downT = 0; e.hp = 0; }
}

function takePersistents(list) {
  const keep = [], rest = [];
  for (const e of list || []) (isPersistent(e) && e.kind !== 'player' ? keep : rest).push(e);
  return { keep, rest };
}

(function wrapScenes() {
  const _enter = enterScene, _exit = exitScene, _sync = syncWorldEnts;
  enterScene = function (S, door) {
    if (G.mount) {
      const m = G.mount; G.mount = null; if (G.player) G.player.anim = 'idle';
      if (m) { m.x = (door && door.x) || (G.player && G.player.x) || m.x; m.y = ((door && door.y) || (G.player && G.player.y) || m.y) + 16; }
    }
    const followers = (G.ents || []).filter(followsIndoors);
    _enter(S, door);
    if (G.worldEnts) G.worldEnts = G.worldEnts.filter(e => e !== G.player && !followers.includes(e));
    parkRidesAt(door || G.worldPos, G.worldEnts);
    // escort / quest NPCs wait at the door outdoors; only the dog comes in
    for (const e of followers) {
      if (!G.ents.includes(e)) G.ents.push(e);
      e.x = G.player.x - 16; e.y = G.player.y + 10;
    }
    evictIndoorRides();
  };
  exitScene = function () {
    evictIndoorRides();
    const indoorFollow = (G.ents || []).filter(followsIndoors);
    _exit();
    for (const e of indoorFollow) if (!G.ents.includes(e)) G.ents.push(e);
  };
  syncWorldEnts = function () {
    _sync();
    // persisted rides/dogs must not be dropped by the 2-chunk cull
  };
  const _dead = deadRecent;
  // leave companion ids out of death bookkeeping (soft knockdown only)
})();

(function wrapSyncCull() {
  // tighten the cull in scene.js by wrapping after: skip persistents
  const _sync = syncWorldEnts;
  syncWorldEnts = function () {
    const hold = (G.ents || []).filter(isPersistent);
    _sync();
    for (const e of hold) if (e.kind !== 'player' && !G.ents.includes(e)) G.ents.push(e);
  };
})();

// ----- factions / dog / new AI -----
isFoe = function (a, b) {
  if (!a || !b || a === b || a.dead || b.dead || a.down || b.down) return false;
  if (a.wave || b.wave) return false;
  if (a.kind === 'enemy' && isAlly(b)) return true;
  if (b.kind === 'enemy' && isAlly(a)) return true;
  if (a.kind !== 'enemy' || b.kind !== 'enemy') return false;
  const ga = a.def && a.def.group, gb = b.def && b.def.group;
  const fa = a.def && a.def.faction, fb = b.def && b.def.faction;
  if (fa === 'all' || fb === 'all') return !!(ga && gb && ga !== gb);
  return !!(ga && gb && ga !== gb);
};
allyFighter = function (e) { return e.talk === 'trader' || (e.key === 'dog' && !!e.companion); };

(function wrapAlly() {
  const _upd = updateAlly, _hurtP = hurtPlayer, _knock = knockAlly;
  hurtPlayer = function (dmg, src) {
    _hurtP(dmg, src);
    if (src && src.kind === 'enemy') {
      const dog = (G.ents || []).find(e => e.companion && e.key === 'dog' && !e.down && !e.dead);
      if (dog) { dog._tgt = src; dog.stance = 'fight'; }
    }
  };
  knockAlly = function (e, src) {
    if (e.companion) { /* still soft knockdown, never record as death */ }
    _knock(e, src);
  };
  updateAlly = function (e, dt, p) {
    if (e.companion) {
      ensureAlly(e);
      const d = Math.hypot((p.x - 20) - e.x, (p.y + 6) - e.y);
      if (d > 260 || (e._stuck || 0) > 1.6) {
        e.x = p.x - 22; e.y = p.y + 8; e._stuck = 0;
        if (typeof boxFree === 'function' && !boxFree(e.x, e.y) && typeof nudgeToFree === 'function') nudgeToFree(e, p);
      }
      // don't scan every nearby foe — only the attacker of the player (or a foe that hit the dog)
      if (e.stance === 'fight' && e._tgt && !e._tgt.dead && !e._tgt.down) { _upd(e, dt, p); return; }
      e._scanT = 1; // skip auto-agro scan in _upd
      if (e.down) { _upd(e, dt, p); return; }
      const tx = p.x - 20, ty = p.y + 6, dd = Math.hypot(tx - e.x, ty - e.y);
      if (dd > 28) {
        const moved = steer(e, tx, ty, 70, dt);
        e.anim = 'walk'; e.run = dd > 50; e.at += dt * 12;
        e._stuck = moved < 0.4 ? (e._stuck || 0) + dt : 0;
      } else { e.anim = 'idle'; e.at += dt * 2.2; e._stuck = 0; }
      if (e.hit > 0) e.hit -= dt;
      return;
    }
    // village dogs: do not auto-agro every hostile; only react when hurt (handled in allyReact)
    if (e.key === 'dog' && !e.companion) {
      const st = e.stance, tgt = e._tgt;
      e._scanT = 1;
      _upd(e, dt, p);
      if (!e.threat && st !== 'fight') { e.stance = st === 'flee' ? st : null; if (!e.threat) e._tgt = tgt && e.stance ? tgt : null; }
      return;
    }
    _upd(e, dt, p);
  };
})();

(function wrapEnemyAI() {
  const _upd = updateEnemy;
  updateEnemy = function (e, dt, def, p) {
    const d0 = def || e.def;
    if (d0 && d0.ambush && !e.revealed) {
      const d = Math.hypot(p.x - e.x, p.y - e.y);
      e.alpha = 0.38 + Math.sin((G.t || 0) * 2) * 0.04;
      if (d > (d0.aggro || 110) * 0.55 && !e.aggroed) { wander(e, dt, d0.sp * 0.25); e.anim = 'idle'; e.at += dt * 1.4; return; }
      e.revealed = 1; e.alpha = 1; e.state = 'chase'; e.aggroed = true;
    }
    if (e.swoopT > 0) {
      e.swoopT -= dt;
      const tgt = e._tgt && !e._tgt.dead ? e._tgt : p;
      const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy) || 1;
      moveEnt(e, dx / d * d0.sp * 2.15 * dt, dy / d * d0.sp * 2.15 * dt);
      e.anim = (CHARS[e.key] && SPR[e.key] && SPR[e.key].down && SPR[e.key].down.swoop) ? 'swoop' : 'walk';
      e.at += dt * 14; e.run = true; faceTo(e, dx, dy);
      if (d < (d0.range || 20) + 6 && !e.dealt) {
        e.dealt = true;
        const dmg = Math.round(d0.dmg * 1.15 * (e.dmgK || 1));
        if (tgt === p || tgt.kind === 'player') { if (!G.dead && G.invuln <= 0) hurtPlayer(dmg, e); }
        else if (isAlly(tgt)) hurtAlly(tgt, dmg, e);
        else if (tgt.kind === 'enemy') hurtEnemy(tgt, dmg, e);
      }
      return;
    }
    if (d0 && d0.swoop && e.state === 'chase' && e.cd <= 0) {
      const tgt = e._tgt && !e._tgt.dead ? e._tgt : p;
      const d = Math.hypot(tgt.x - e.x, tgt.y - e.y);
      if (d < 140 && d > 28) { e.swoopT = 0.55; e.cd = 2.1; e.dealt = false; }
    }
    if (d0 && d0.lunge && e.state === 'chase' && e.cd <= 0) {
      const tgt = e._tgt && !e._tgt.dead ? e._tgt : p;
      const d = Math.hypot(tgt.x - e.x, tgt.y - e.y);
      if (d < 70 && d > 22) {
        e.charge = 0.38; e.cvx = (tgt.x - e.x) / d; e.cvy = (tgt.y - e.y) / d; e.dealt = false; e.cd = 1.6;
      }
    }
    _upd(e, dt, def, p);
    if (e.alpha == null) e.alpha = 1;
    if (e.revealed) e.alpha = 1;
  };
})();

function alienDrop(e) {
  if (!e || !e.def || !e.def.alien) return;
  // Stage 3 hook: map-piece drop / portal story. Intentionally empty in 1.9.0.
}

const CARD_DROP_BOSS = 0.4, CARD_DROP_ELITE = 0.2;
function cardDropChance(def) {
  if (!def) return 0;
  if (def.boss) return CARD_DROP_BOSS;
  if (def.nightBoss || def.elite) return CARD_DROP_ELITE;
  return 0;
}
function grantCollectionChance(e) {
  if (!e || !e.def) return;
  const pCard = cardDropChance(e.def) || ((e.nightBoss || e.elite) && !e.def.boss ? CARD_DROP_ELITE : 0);
  if (pCard && Math.random() < pCard) {
    const missing = [];
    for (let i = 0; i < CARD_N; i++) if (!(G.cards && G.cards[i])) missing.push(i);
    if (missing.length) findCard(missing[(Math.random() * missing.length) | 0], e.x, e.y - 8, false);
  }
  if ((e.def.boss && Math.random() < 0.7) || Math.random() < 0.08) {
    const missing = [];
    for (let i = 0; i < STAMP_N; i++) if (!(G.stamps && G.stamps[i])) missing.push(i);
    if (missing.length) findStamp(missing[(Math.random() * missing.length) | 0], true);
  }
}

(function wrapDeath() {
  const _hurt = hurtEnemy;
  hurtEnemy = function (e, dmg, src) {
    const was = e && !e.dead;
    _hurt(e, dmg, src);
    if (was && e && e.dead) { alienDrop(e); if (src === G.player || (src && src.kind === 'player') || (src && src.companion)) grantCollectionChance(e); }
  };
})();

// ----- collections -----
function findCard(id, x, y, silent) {
  G.cards = G.cards || {};
  if (G.cards[id]) { if (!silent) UI.toast(T('cardHave'), ''); return false; }
  G.cards[id] = 1;
  ev('quest');
  UI.toast((LANG === 'ru' ? 'Карта: ' : 'Card: ') + (LANG === 'ru' ? CARD_NAME[id].ru : CARD_NAME[id].en) + '  ' + foundCount(G.cards, CARD_N) + '/' + CARD_N, 'gold');
  maybeRewardCards();
  saveSoon(); UI.refresh(); return true;
}
function findStamp(id, silent) {
  G.stamps = G.stamps || {};
  if (G.stamps[id]) { if (!silent) UI.toast(T('stampHave'), ''); return false; }
  G.stamps[id] = 1;
  ev('quest');
  UI.toast((LANG === 'ru' ? 'Марка ' : 'Stamp ') + (id + 1) + '  ' + foundCount(G.stamps, STAMP_N) + '/' + STAMP_N, 'gold');
  maybeRewardStamps();
  saveSoon(); UI.refresh(); return true;
}
function foundCount(map, n) { let k = 0; for (let i = 0; i < n; i++) if (map && map[i]) k++; return k; }
function maybeRewardCards() {
  if (G.cardRew || foundCount(G.cards, CARD_N) < CARD_N) return;
  G.cardRew = 1; G.coins += 200; invAdd('cardblade', 1);
  UI.toast(T('cardDone'), 'gold'); ev('quest');
}
function maybeRewardStamps() {
  if (G.stampRew || foundCount(G.stamps, STAMP_N) < STAMP_N) return;
  G.stampRew = 1; G.coins += 350; invAdd('stampcloak', 1);
  UI.toast(T('stampDone'), 'gold'); ev('quest');
}

function drawStamp(ctx, id, w) {
  const r = R.make((id * 9973 + 13) >>> 0);
  const pal = [['#c42828', '#f0e8d0', '#2a3a6a'], ['#2a6a3a', '#e8f0d8', '#c8a040'], ['#2a3a8a', '#dce8f4', '#c84030'],
    ['#6a2a6a', '#f0e0f0', '#e0b040'], ['#3a2a1a', '#f0d8b0', '#8a3a20'], ['#1a3a4a', '#d0ece8', '#40a0c0']][id % 6];
  ctx.save();
  const s = (w || 48) / 32;
  ctx.scale(s, s);
  D.rr(ctx, 1, 1, 30, 30, 2, pal[1], pal[0], 1.2);
  // perforated edge
  for (let i = 0; i < 8; i++) { D.ell(ctx, 3 + i * 3.7, 1.2, 0.7, 0.7, pal[1], null); D.ell(ctx, 3 + i * 3.7, 30.8, 0.7, 0.7, pal[1], null); D.ell(ctx, 1.2, 3 + i * 3.7, 0.7, 0.7, pal[1], null); D.ell(ctx, 30.8, 3 + i * 3.7, 0.7, 0.7, pal[1], null); }
  D.rr(ctx, 4, 4, 24, 6, 0.4, pal[0], null);
  const motif = id % 8;
  ctx.fillStyle = pal[2];
  if (motif === 0) { D.ell(ctx, 16, 20, 6, 6, pal[2], pal[0], 0.8); D.ell(ctx, 16, 20, 2, 2, pal[1], null); }
  else if (motif === 1) { D.blob(ctx, [[16, 12], [22, 20], [16, 26], [10, 20]], pal[2], pal[0], 0.8); }
  else if (motif === 2) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - Math.PI / 2; D.line(ctx, [[16, 19], [16 + Math.cos(a) * 7, 19 + Math.sin(a) * 7]], pal[2], 1.4); } }
  else if (motif === 3) { D.rr(ctx, 10, 14, 12, 10, 1, pal[2], pal[0], 0.7); D.rr(ctx, 13, 17, 6, 4, 0.4, pal[1], null); }
  else if (motif === 4) { D.blob(ctx, [[16, 13], [20, 18], [24, 16], [18, 26], [14, 26], [8, 16], [12, 18]], pal[2], pal[0], 0.7); }
  else if (motif === 5) { D.line(ctx, [[10, 26], [16, 12], [22, 26]], pal[2], 1.6); D.line(ctx, [[12, 21], [20, 21]], pal[2], 1.4); }
  else if (motif === 6) { D.ell(ctx, 16, 18, 8, 5, pal[2], pal[0], 0.7); D.ell(ctx, 16, 18, 3, 3, pal[1], null); }
  else { D.rr(ctx, 11, 14, 10, 12, 0.5, pal[2], pal[0], 0.7); D.line(ctx, [[16, 14], [16, 26]], pal[1], 1); }
  ctx.fillStyle = pal[1]; ctx.font = 'bold 5px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(id + 1), 16, 8.6);
  ctx.restore();
}
function drawCardFace(ctx, id, w) {
  const s = (w || 48) / 32;
  ctx.save(); ctx.scale(s, s);
  D.rr(ctx, 2, 1, 28, 30, 1.5, '#f4eee0', '#6a2020', 1);
  D.line(ctx, [[10, 8], [22, 22]], '#8a2020', 2);
  D.line(ctx, [[22, 8], [10, 22]], '#8a2020', 2);
  ctx.fillStyle = '#6a2020'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center';
  const pip = ['A', '2', '3', 'J', 'Q', 'K'][id] || (id + 1);
  ctx.fillText(pip, 8, 8); ctx.fillText(pip, 24, 27);
  ctx.restore();
}

// ----- vehicles -----
function carFree(x, y) {
  for (const [dx, dy] of [[-12, -6], [12, -6], [-12, 6], [12, 6], [0, -6], [0, 6], [-12, 0], [12, 0]]) if (solidAt(x + dx, y + dy)) return false;
  if (typeof waterV === 'function' && waterV(x, y) > -0.02) return false;
  if (typeof isSwamp === 'function' && isSwamp(x, y)) return false;
  return true;
}
function horseFree(x, y) {
  if (!boxFree(x, y)) return false;
  if (typeof waterV === 'function' && waterV(x, y) > -0.02) return false;
  if (typeof isSwamp === 'function' && isSwamp(x, y)) return false;
  return true;
}
function moveRide(e, dx, dy, free) {
  let m = 0;
  if (free(e.x + dx, e.y)) { e.x += dx; m += Math.abs(dx); }
  else for (const k of [0.5, 0.25]) { const s = dx * k; if (free(e.x + s, e.y)) { e.x += s; m += Math.abs(s); break; } }
  if (free(e.x, e.y + dy)) { e.y += dy; m += Math.abs(dy); }
  else for (const k of [0.5, 0.25]) { const s = dy * k; if (free(e.x, e.y + s)) { e.y += s; m += Math.abs(s); break; } }
  return m;
}
function playerRunSp() { return 92 * (1 + sk('s_move') * 0.08); }

function updateRideIdle(e, dt, p) {
  if (G.mount === e) return;
  if (e.ride === 'horse' && e.wander) wander(e, dt, 18);
  else { e.anim = 'idle'; e.at += dt * 2; }
}
function mountRide(e) {
  if (!e || e.dead) return;
  if (e.ride === 'car') {
    if ((e.fuel || 0) <= 0) { UI.toast(T('noFuel'), 'red'); ev('deny'); return; }
    G.mount = e; G.player.x = e.x; G.player.y = e.y; G.player.anim = 'sit'; ev('open');
  } else if (e.ride === 'horse') {
    if (!invHas('saddle')) { UI.toast(T('needSaddle'), 'red'); ev('deny'); return; }
    if (!invHas('hay')) { UI.toast(T('needHay'), 'red'); ev('deny'); return; }
    invTake('hay', 1);
    G.mount = e; G.player.x = e.x; G.player.y = e.y + 1; G.player.anim = 'sit'; ev('roar', e.x, e.y, { key: 'horse' });
  }
  if (typeof G !== 'undefined') G.camSnap = 1;
  saveSoon(); UI.refresh();
}
function dismountRide() {
  const e = G.mount; if (!e) return;
  G.mount = null;
  const p = G.player;
  p.x = e.x + 18; p.y = e.y + 10;
  if (typeof boxFree === 'function' && !boxFree(p.x, p.y) && typeof nudgeToFree === 'function') nudgeToFree(p, e);
  p.anim = 'idle';
  ev('open'); saveSoon(); UI.refresh();
}
function refuelCar(e) {
  if (!invHas('petrol')) { UI.toast(T('needPetrol'), 'red'); ev('deny'); return false; }
  invTake('petrol', 1); e.fuel = 1; ev('equip'); UI.toast(T('refueled'), 'green'); saveSoon(); UI.refresh(); return true;
}

function updateMount(dt, inp) {
  const e = G.mount, p = G.player; if (!e) return false;
  if (G.dialog || G.uiOpen) inp = { x: 0, y: 0 };
  let ix = inp.x, iy = inp.y, len = Math.hypot(ix, iy);
  const isCar = e.ride === 'car';
  const sp = isCar ? playerRunSp() * 2 : playerRunSp();
  const free = isCar ? carFree : horseFree;
  if (isCar && (e.fuel || 0) <= 0) { if (len > 0.15) UI.toast(T('noFuel'), 'red'); len = 0; }
  if (len > 0.15) {
    ix /= Math.max(1, len); iy /= Math.max(1, len);
    const m = moveRide(e, ix * sp * dt, iy * sp * dt, free);
    faceTo(e, ix, iy); e.anim = 'walk'; e.run = true; e.at += dt * (isCar ? 8 : 14);
    if (isCar && m > 0) e.fuel = Math.max(0, (e.fuel || 0) - dt / 48);
    if (isCar && e.fuel <= 0) { e.fuel = 0; UI.toast(T('noFuel'), 'red'); }
  } else { e.anim = 'idle'; e.at += dt * 2; }
  p.x = e.x; p.y = e.y; p.dir = e.dir; p.flip = e.flip; p.anim = 'sit'; p.at += dt * 2;
  if (p.attackT > 0) { p.attackT -= dt; if (p.attackT < 1e-4) p.attackT = 0; }
  for (let i = G.ents.length - 1; i >= 0; i--) { const e2 = G.ents[i]; if (e2.kind !== 'drop' || e2.age < 0.5) continue; if (Math.hypot(e2.x - p.x, e2.y - p.y) < 20) { if (invAdd(e2.item, e2.n)) { if (e2.id) { G.picked = G.picked || {}; G.picked[e2.id] = G.day; } G.ents.splice(i, 1); ev('pickup', e2.x, e2.y); UI.toast('+' + NM(ITEMS[e2.item]), 'r' + ITEMS[e2.item].r); UI.refresh(); } } }
  return true;
}

(function wrapPlayerMove() {
  const _up = updatePlayer, _atk = playerAttack, _fire = fireShot, _ammo = ammoKinds;
  updatePlayer = function (dt, inp) {
    if (G.mount) { updateMount(dt, inp); if (typeof tickStamina === 'function') tickStamina(dt, false, false); return; }
    _up(dt, inp);
  };
  ammoKinds = function (id) {
    const w = ITEMS[id] && ITEMS[id].w; if (!w || !w.gun || !w.ammo) return [];
    return _ammo(id);
  };
  playerAttack = function (aimX, aimY) {
    if (G.mount && G.mount.ride === 'car') { ev('click'); return; }
    const w = heldItem(), wd = WEAPONS.includes(w) && ITEMS[w] && ITEMS[w].w;
    // allow staff (gun, no ammo)
    if (wd && wd.gun && !wd.ammo) {
      const p = G.player; if (G.dead || p.attackT > 0 || G.dialog || G.uiOpen) return;
      if (aimX !== undefined) faceTo(p, aimX - p.x, aimY - (p.y - 12));
      startAction(w);
      const best = findTarget(wd.range, G.touchMode) || findTarget(wd.range * 0.6, true);
      if (best) faceTo(p, best.x - p.x, best.y - p.y);
      setTimeout0(0.09, () => fireShot(w, gunDmg(w, wd, null), best));
      return;
    }
    _atk(aimX, aimY);
  };
  fireShot = function (id, dmg, aim) {
    const wd = ITEMS[id] && ITEMS[id].w;
    if (wd && wd.gun && !wd.ammo) {
      const p = G.player; ev('shot', p.x, p.y); G.flash = 0.06;
      const [mx, my] = muzzlePos(p);
      const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
      let tx = mx + fx * 200, ty = my + fy * 200; const tgt = aim && !aim.dead ? aim : null;
      if (tgt) { tx = tgt.x; ty = tgt.y - 10; }
      G.parts.push({ k: 'tracer', x: mx, y: my, x2: tx, y2: ty, life: 0.09, max: 0.09 });
      G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.07, max: 0.07 });
      if (tgt) hurtEnemy(tgt, dmg, p); UI.refresh(); return true;
    }
    return _fire(id, dmg, aim);
  };
})();

(function wrapAITick() {
  const _updE = (typeof updateEnt === 'function') ? updateEnt : null;
  // hook in ai.js top-level update used by game loop
})();

// wrap the per-entity update in ai.js
(function () {
  const src = updateEnt;
  if (typeof src !== 'function') return;
  updateEnt = function (e, dt, p) {
    if (e.kind === 'ride') { updateRideIdle(e, dt, p); return; }
    src(e, dt, p);
  };
})();

// ----- interact: feed companion, rides, collections -----
(function wrapInteract() {
  const _near = nearestInteract, _act = interact;
  nearestInteract = function () {
    const p = G.player;
    if (G.mount) return { k: 'dismount', e: G.mount, x: p.x, y: p.y, lab: G.mount.ride === 'car' ? 'exitCar' : 'dismountHorse' };
    const best0 = _near();
    let best = best0, bd = best0 ? Math.hypot(best0.x - p.x, (best0.y - p.y) * 1.2) - 28 : 1e9;
    for (const e of G.ents) {
      if (e.kind === 'ride' && !e.dead) {
        const d = Math.hypot(e.x - p.x, (e.y - p.y) * 1.2);
        const lab = e.ride === 'car' ? ((e.fuel || 0) <= 0 && invHas('petrol') ? 'refuel' : 'enterCar') : 'mountHorse';
        const lim = 36;
        if (d < lim && d - lim < bd) { bd = d - lim; best = { k: 'ride', e, x: e.x, y: e.y, lab }; }
      }
    }
    return best;
  };
  interact = function () {
    if (G.dead) return;
    if (G.dialog) { UI.closeDialog(); return; }
    const it = nearestInteract();
    if (it && it.k === 'dismount') { dismountRide(); return; }
    if (it && it.k === 'ride') {
      if (it.lab === 'refuel') refuelCar(it.e); else mountRide(it.e);
      return;
    }
    if (it && it.k === 'card') { findCard(it.card); it.hidden = 1; if (it.o) it.o.hidden = 1; return; }
    if (it && it.k === 'stamp') { findStamp(it.stamp); it.hidden = 1; if (it.o) it.o.hidden = 1; return; }
    // feed a dog → companion
    if (it && it.k === 'pet' && it.e && it.e.key === 'dog' && !it.e.companion) {
      const ev0 = interact;
      // fall through after converting
      if (invHas('feed')) {
        const e = it.e;
        if (G.ents.some(o => o.companion && o !== e)) { UI.toast(T('dogAlready'), ''); }
        else {
          e.companion = 1; e.persist = 1; e.id = 'companion_dog'; e.cid = undefined; e.wander = 80; e.sit = 0; e.anim = 'idle';
          G.dog = { fed: 1, x: e.x, y: e.y, hp: e.hp || 40 };
          ev('bark', e.x, e.y); UI.toast(T('dogFollow'), 'green');
        }
      }
    }
    _act();
  };
})();

// ----- traders / loot / roamers / quests gender -----

(function hookTraders() {
  // interact.js buy tables are a const; we patch after load by rewriting the arrays if we can find them via a function
})();

(function wrapQuests() {
  // brought line is patched in quests.js directly if the file still has the literal; also hook UI.dialog? We'll patch quests.js.
})();

(function wrapNight() {
  const _night = nightSpawner;
  nightSpawner = function (dt) {
    _night(dt);
    if (G.scene !== WORLD || G.dead) return;
    G.robT = (G.robT || 0) - dt; if (G.robT > 0) return; G.robT = 14;
    if (G.ents.filter(e => e.key === 'robot' && e.roamer && !e.dead).length >= 2) return;
    if (Math.random() > 0.22) return;
    const p = G.player;
    if (typeof villageBlock === 'function' && villageBlock(p.x, p.y, 0)) return;
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * TAU, d = 340 + Math.random() * 140, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7;
      if (solidAt(x, y) || (typeof villageBlock === 'function' && villageBlock(x, y, 100))) continue;
      spawnEnt({ key: 'robot', x, y, kind: 'enemy', wander: 0, roamer: 1, id: 'rr' + (G.frame || 0) + k });
      return;
    }
  };
})();

// ----- save / new game -----
(function wrapSave() {
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () {
    const s = _snap();
    s.gender = playerGender();
    s.genderPicked = !!G.genderPicked;
    s.dog = packDog();
    s.rides = packRides();
    s.cards = G.cards || {};
    s.stamps = G.stamps || {};
    s.cardRew = !!G.cardRew;
    s.stampRew = !!G.stampRew;
    s.foundGear = G.foundGear || {};
    s.openCaves = G.openCaves || {};
    s.battleCd = G.battleCd || {};
    if (G.mount) s.mountId = G.mount.id;
    return s;
  };
  applySave = function (s) {
    G.rides = s.rides || [];
    G.dog = s.dog || null;
    G.cards = s.cards || {};
    G.stamps = s.stamps || {};
    G.cardRew = !!s.cardRew;
    G.stampRew = !!s.stampRew;
    G.foundGear = s.foundGear || {};
    G.openCaves = s.openCaves || {};
    G.battleCd = s.battleCd || {};
    G.gender = s.gender || 'm';
    G.genderPicked = !!s.genderPicked || !!s.everStarted; // old continued saves skip the new-game modal
    _apply(s);
    G.gender = s.gender || G.gender || 'm';
    applyGender();
    restoreRides();
    restoreDog();
    if (s.mountId) G.mount = G.ents.find(e => e.id === s.mountId) || null;
  };
  newGame = function (seed) {
    G.gender = GENDER_Q || 'm';
    G.genderPicked = !!(GENDER_Q || RECORD || TESTZONE);
    G.cards = {}; G.stamps = {}; G.cardRew = 0; G.stampRew = 0;
    G.dog = null; G.rides = []; G.mount = null; G.foundGear = {}; G.openCaves = {}; G.battleCd = {};
    WG.s2 = null;
    _new(seed);
    applyGender();
  };
})();

// ----- wild packs + cave pool + chunk hook are patched in those files -----

// ----- UI: gender, collections, settings, HUD fuel -----
function ensureStage2UI() {
  if (!UI || !UI.root || UI._s2) return;
  UI._s2 = 1;
  const host = UI.root;
  if (!host.querySelector('#m-gender')) {
    const d = document.createElement('div');
    d.className = 'modal'; d.id = 'm-gender';
    d.innerHTML = `<div class="panel" id="genderp"><div class="ph"><span data-t="pickGender"></span></div>
      <div class="pbody gpick">
        <button class="gopt" data-g="m"><canvas width="160" height="200"></canvas><span data-t="genderM"></span></button>
        <button class="gopt" data-g="f"><canvas width="160" height="200"></canvas><span data-t="genderF"></span></button>
      </div></div>`;
    host.appendChild(d);
  }
  if (!host.querySelector('#m-cards')) {
    const d = document.createElement('div');
    d.className = 'modal'; d.id = 'm-cards';
    d.innerHTML = `<div class="panel" id="cardp"><div class="ph"><span data-t="cardCol"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div>`;
    host.appendChild(d);
  }
  if (!host.querySelector('#m-stamps')) {
    const d = document.createElement('div');
    d.className = 'modal'; d.id = 'm-stamps';
    d.innerHTML = `<div class="panel" id="stampp"><div class="ph"><span data-t="stampCol"></span><span class="x" data-close>${SVG.close}</span></div><div class="pbody"></div></div>`;
    host.appendChild(d);
  }
  host.querySelectorAll('#m-cards [data-close], #m-stamps [data-close]').forEach(x => x.onclick = () => UI.closePanel());
  if (typeof UI.applyLang === 'function') UI.applyLang();
}

UI.openGender = function () {
  ensureStage2UI();
  G.uiOpen = 'gender';
  const m = UI.$('#m-gender'); m.classList.add('open'); document.body.classList.add('hud-off', 'panel-open');
  if (typeof UI.syncChrome === 'function') UI.syncChrome();
  UI.applyLang && UI.applyLang();
  const draw = () => {
    if (G.uiOpen !== 'gender') return;
    if (G.ytPause) { ytWhenResumed(draw); return; }
    m.querySelectorAll('.gopt').forEach(btn => {
      const g = btn.dataset.g, key = g === 'f' ? 'playerF' : 'player';
      const cv = btn.querySelector('canvas'), x = cv.getContext('2d');
      x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingEnabled = !!SMOOTH;
      const pose = ['idle', 'walk', 'sit'][Math.floor((G.t || 0) * 0.7) % 3];
      const fr = charFrame(key, 'down', pose, (G.t || 0) * 6, 'bat');
      if (!fr) return;
      const s = 4, rows = Math.min(fr.h, 22);
      x.drawImage(fr.c, 0, 0, fr.c.width, rows * fr.c.height / fr.h, Math.round(cv.width / 2 - fr.ax * s), cv.height - 8 - rows * s, fr.w * s, rows * s);
    });
    requestAnimationFrame(draw);
  };
  draw();
  m.querySelectorAll('.gopt').forEach(btn => btn.onclick = () => {
    ev('click'); G.gender = btn.dataset.g; G.genderPicked = 1; applyGender();
    m.classList.remove('open'); document.body.classList.remove('hud-off'); G.uiOpen = null;
    setTimeout0(0.15, () => { if (typeof UI.welcome === 'function') UI.welcome(); });
    saveSoon(); UI.refresh();
  });
};

const _startGame = UI.startGame.bind(UI);
UI.startGame = function () {
  const first = !G.everStarted;
  const skip = G.genderPicked || RECORD || TESTZONE || GENDER_Q || /[?&]play\b/.test(location.search);
  if (GENDER_Q) { G.gender = GENDER_Q; G.genderPicked = 1; applyGender(); }
  _startGame();
  if (first && !skip) { G.everStarted = true; UI.openGender(); }
};

const _renderInv = UI.renderInv.bind(UI);
UI.renderInv = function () {
  _renderInv();
  const b = UI.$('#inv .pbody'); if (!b) return;
  const legend = b.querySelector('.legend');
  if (legend && !b.querySelector('.colbtns')) {
    const row = document.createElement('div');
    row.className = 'colbtns';
    const nc = foundCount(G.cards, CARD_N), ns = foundCount(G.stamps, STAMP_N);
    row.innerHTML = `<button class="btn sm" data-col="cards">${T('cardCol')} ${nc}/${CARD_N}</button><button class="btn sm" data-col="stamps">${T('stampCol')} ${ns}/${STAMP_N}</button>`;
    legend.after(row);
    row.querySelectorAll('[data-col]').forEach(btn => btn.onclick = () => { ev('click'); UI.toggle(btn.dataset.col === 'cards' ? 'cards' : 'stamps'); });
  }
};

const _renderPanel = UI.renderPanel.bind(UI);
UI.renderPanel = function (n) {
  if (n === 'cards') return UI.renderCards();
  if (n === 'stamps') return UI.renderStamps();
  _renderPanel(n);
};

UI.renderCards = function () {
  ensureStage2UI();
  const b = UI.$('#cardp .pbody'); if (!b) return;
  const n = foundCount(G.cards, CARD_N);
  let html = `<div class="colsum">${n}/${CARD_N}</div><div class="cardgrid">`;
  for (let i = 0; i < CARD_N; i++) {
    html += `<div class="cface ${G.cards && G.cards[i] ? 'have' : 'miss'}"><canvas width="96" height="96" data-card="${i}"></canvas><span>${G.cards && G.cards[i] ? (LANG === 'ru' ? CARD_NAME[i].ru : CARD_NAME[i].en) : '—'}</span></div>`;
  }
  b.innerHTML = html + '</div>';
  b.querySelectorAll('canvas[data-card]').forEach(cv => {
    const id = +cv.dataset.card, x = cv.getContext('2d');
    if (G.cards && G.cards[id]) drawCardFace(x, id, 96); else { x.fillStyle = '#2a2622'; x.fillRect(8, 8, 80, 80); x.fillStyle = '#6a645c'; x.font = '28px sans-serif'; x.textAlign = 'center'; x.fillText('?', 48, 58); }
  });
};
UI.renderStamps = function () {
  ensureStage2UI();
  const b = UI.$('#stampp .pbody'); if (!b) return;
  const n = foundCount(G.stamps, STAMP_N);
  let html = `<div class="colsum">${n}/${STAMP_N}</div><div class="stampgrid">`;
  for (let i = 0; i < STAMP_N; i++) html += `<canvas class="st ${G.stamps && G.stamps[i] ? 'have' : 'miss'}" width="56" height="56" data-st="${i}" title="${i + 1}"></canvas>`;
  b.innerHTML = html + '</div>';
  b.querySelectorAll('canvas[data-st]').forEach(cv => {
    const id = +cv.dataset.st, x = cv.getContext('2d');
    if (G.stamps && G.stamps[id]) drawStamp(x, id, 56);
    else { x.fillStyle = '#2a2622'; x.fillRect(2, 2, 52, 52); x.fillStyle = '#5a5450'; x.font = '16px sans-serif'; x.textAlign = 'center'; x.fillText('?', 28, 34); }
  });
};

const _set = UI.renderSettings.bind(UI);
UI.renderSettings = function () {
  _set();
  const b = UI.$('#settings .pbody'); if (!b || b.querySelector('[data-gen]')) return;
  const row = document.createElement('div');
  row.className = 'srow';
  row.innerHTML = `<span>${T('gender')}</span><div class="seg"><button class="btn sm ${playerGender() === 'm' ? 'on' : ''}" data-gen="m">${T('genderM')}</button><button class="btn sm ${playerGender() === 'f' ? 'on' : ''}" data-gen="f">${T('genderF')}</button></div>`;
  b.appendChild(row);
  row.querySelectorAll('[data-gen]').forEach(btn => btn.onclick = () => {
    ev('click'); G.gender = btn.dataset.gen; G.genderPicked = 1; applyGender(); saveSoon(); UI.renderSettings(); UI.refresh();
  });
};

const _toggle = UI.toggle.bind(UI);
UI.toggle = function (name) {
  if (name === 'cards' || name === 'stamps') {
    if (G.uiOpen === name) { UI.closePanel(); return; }
    if (G.dead) return;
    ensureStage2UI();
    UI.openModal(name);
    if (name === 'cards') UI.renderCards(); else UI.renderStamps();
    ev('open'); return;
  }
  _toggle(name);
};

const _frame = UI.frame.bind(UI);
UI.frame = function () {
  _frame();
  if (G.uiOpen === 'gender') { /* portraits tick in rAF */ }
  // fuel chip
  let chip = document.getElementById('fuelchip');
  if (G.mount && G.mount.ride === 'car' && G.started && !G.uiOpen) {
    if (!chip) { chip = document.createElement('div'); chip.id = 'fuelchip'; chip.className = 'fuelchip'; document.getElementById('hud').appendChild(chip); }
    const f = Math.max(0, Math.min(1, G.mount.fuel || 0));
    chip.innerHTML = `<i style="width:${Math.round(f * 100)}%"></i><span>${T('fuel')}</span>`;
    chip.style.display = '';
    // sits just above the bottom panel, centred: the top of the screen belongs to the clock, notebook, compass and boss bars
    const bt = document.getElementById('bottom'), hr = document.getElementById('hud').getBoundingClientRect();
    if (bt && bt.offsetParent !== null) chip.style.top = Math.max(0, bt.getBoundingClientRect().top - hr.top - chip.offsetHeight - 6) + 'px';
    else chip.style.top = Math.max(0, hr.height - chip.offsetHeight - 14) + 'px';
  } else if (chip) chip.style.display = 'none';
};

const _best = UI.renderBestiary.bind(UI);
UI.renderBestiary = function () {
  const groups = { chars: ['player', 'playerF', 'civilian', 'trader', 'bandit', 'survivorA', 'survivorB', 'military'], animals: ['wolf', 'bear', 'tiger', 'boar', 'cow', 'dog', 'cat', 'horse'], monsters: ['boss', 'zombie', 'mutant', 'mutdog', 'skeleton', 'gargoyle', 'ghoul', 'leshy', 'dino', 'robot', 'alien', 'alien2', 'alien3', 'alienBoss'] };
  // temporarily patch the local list by wrapping after render? We'll replace the groups object via a hook inside if we can.
  const prev = UI.renderBestiary;
  // direct monkey: mutate by intercepting Object in the function is hard; copy the original body pattern:
  const orig = _best;
  // replace groups used: do a post-pass if empty? Simpler to reimplement the character/animal/monster tabs by calling orig after swapping a global.
  UI._bestGroups = groups;
  orig();
};

// openTurnBattle hook (Stage 3). Markers are not placed in the world in 1.9.0.
function openTurnBattle() { if (typeof BattleUI !== "undefined") BattleUI.offer(null); }

function bootStage2() {
  ensureStage2UI();
  applyGender();
  if (TESTZONE) setupTestZone();
}

(function wrapCloseGender() {
  const _c = UI.closePanel.bind(UI);
  UI.closePanel = function () {
    if (G.uiOpen === 'gender' && !G.genderPicked) return;
    _c();
  };
})();

function drawMountedRider(ctx, horse) {
  const f = (typeof playerGender === 'function' ? playerGender() : G.gender) === 'f';
  const key = f && CHARS.playerF ? 'playerF' : 'player';
  const dir = horse.dir || (G.player && G.player.dir) || 'down';
  const flip = !!(dir === 'side' && (horse.flip || (G.player && G.player.flip)));
  // saddle is roughly 28–34 above the horse feet; sit hips sit on it
  const saddle = dir === 'up' ? -30 : dir === 'side' ? -32 : -28;
  const fr = typeof charFrame === 'function' ? charFrame(key, dir, 'sit', 0) : null;
  ctx.save();
  ctx.translate(horse.x, horse.y);
  if (flip) ctx.scale(-1, 1);
  if (fr && fr.c) {
    ctx.imageSmoothingEnabled = !!SMOOTH;
    ctx.imageSmoothingQuality = 'high';
    // sit sprite feet are at ay; hips are ~10 px above the feet
    ctx.drawImage(fr.c, -fr.ax, saddle + 10 - fr.ay, fr.w, fr.h);
  }
  ctx.restore();
}
(function wrapDrawRider() {
  if (typeof drawEnt !== 'function') return;
  const _d = drawEnt;
  drawEnt = function (ctx, e) {
    if (e === G.player && G.mount) return;
    _d(ctx, e);
    if (e === G.mount && e.ride === 'horse' && !e.dead) drawMountedRider(ctx, e);
  };
})();

(function wrapEvictTick() {
  if (typeof update !== 'function') return;
  const _u = update;
  update = function (dt, inp) {
    if (G.scene && G.scene !== WORLD) evictIndoorRides();
    _u(dt, inp);
  };
})();
