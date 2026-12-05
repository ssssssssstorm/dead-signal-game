'use strict';
// ===== Survival: hunger, regeneration, death, revive (rewarded ad), restart (interstitial), ad rewards =====
function updateSurvival(dt) {
  if (G.dead || !G.started) return;
  G.food = Math.max(0, G.food - dt * 0.1 * (1 - sk('s_hunger') * 0.15)); // ~17 real minutes from full to empty
  if (G.food <= 0) { G.starveT = (G.starveT || 0) + dt; if (G.starveT > 1.5) { G.starveT = 0; G.hp -= 2; G.redT = 0.15; if (!G.starveMsg) { G.starveMsg = 1; UI.toast(T('starving'), 'red'); } if (G.hp <= 0) { G.hp = 0; playerDie(); } } }
  else { G.starveMsg = 0; if (G.food < 20 && !G.hungryMsg) { G.hungryMsg = 1; UI.toast(T('hungry'), ''); } if (G.food > 30) G.hungryMsg = 0; }
  G.hurtT += dt; // no automatic HP regen: health comes back from medkits, bandages and food only
  if (G.invuln > 0) G.invuln -= dt; if (G.adCd > 0) G.adCd -= dt;
}
function playerDie() {
  if (G.dead) return; G.dead = true; const p = G.player; p.dead = true; p.deadT = 0; G.fishing = null; ev('die', p.x, p.y, { key: 'player' }); UI.closeDialog();
  G._deathTok = (G._deathTok || 0) + 1; const tok = G._deathTok;
  setTimeout0(1.4, () => { if (G.dead && G._deathTok === tok) UI.deathScreen(); }); saveSoon();
}
const REVIVE_COIN_COST = 300;
function applyRevive() {
  const p = G.player; if (!p) return false;
  G.dead = false; p.dead = false; p.deadT = 0; p.anim = 'idle'; G.hp = G.maxHp; G.food = Math.max(G.food, 60); G.invuln = 3;
  G.sink = 0; G.swampIn = 0; G.sinkGrace = 2;
  if (typeof isSwamp === 'function' && isSwamp(p.x, p.y)) {
    let found = false;
    for (const d of [24, 40, 56, 80, 110]) {
      for (let a = 0; a < 8; a++) { const x = p.x + Math.cos(a * Math.PI / 4) * d, y = p.y + Math.sin(a * Math.PI / 4) * d;
        if (!isSwamp(x, y) && (typeof boxFree !== 'function' || boxFree(x, y))) { p.x = x; p.y = y; found = true; break; } }
      if (found) break;
    }
  }
  for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 160) { e.state = 'return'; e.aggroed = false; }
  UI.hideDeath(); ev('heal'); UI.refresh(); saveNow(); return true;
}
async function reviveWithAd() {
  const ok = await adRun(() => PLATFORM.showRewarded('pgw-revive-full-hp')); if (!ok) { UI.toast(T('adFail'), 'red'); return false; }
  if (!applyRevive()) return false;
  UI.toast(T('adThanks'), 'gold'); return true;
}
function reviveWithCoins() {
  if (typeof packDiff === 'function' && packDiff() === 'hardcore') { UI.toast(T('hcDied'), 'red'); return false; }
  const cost = REVIVE_COIN_COST;
  if ((G.coins || 0) < cost) { UI.toast(T('reviveCoinNeed'), 'red'); ev('deny'); return false; }
  G.coins -= cost;
  if (!applyRevive()) { G.coins += cost; return false; }
  UI.toast(T('reviveCoinOk'), 'gold'); return true;
}
async function restartWithAd() { await adRun(() => PLATFORM.showInterstitial()); UI.hideDeath(); newGame(); UI.welcome(); }
// game is frozen and silent while an ad request is in flight; a double tap does not start a second request
async function adRun(fn) { if (G.adBusy) return false; G.adBusy = true; G.adPause = true; G.keys = {}; applyAudioState();
  try { return await fn(); } catch (e) { return false; } finally { G.adBusy = false; G.adPause = false; G.keys = {}; applyAudioState(); } }
function homeAdBusy() {
  if (G.dead || !G.started) return 'adHomeFight';
  if (G.story && G.story.step === 4) return 'adHomeBusy';
  const p = G.player; if (!p) return 'adHomeFight';
  for (const e of G.ents) {
    if (e.kind !== 'enemy' || e.dead || e.state !== 'chase') continue;
    if (e._tgt && e._tgt !== p && e._tgt.kind !== 'player') continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) < 180) return 'adHomeFight';
  }
  return null;
}
function goHome() {
  const H = WG.home; if (!H || !H.b) return false;
  if (G.scene !== WORLD) exitScene();
  const p = G.player, s = (typeof homeDoorXY === 'function' ? homeDoorXY(H, 16) : null) || [H.b.x + (H.b.door || H.b.w / 2), H.b.y + H.b.h + 16];
  p.x = s[0]; p.y = s[1]; p.dir = 'up'; p.anim = 'idle';
  G.camSnap = 1; G.camInit = undefined; G.fishing = null;
  preloadChunks(true); syncWorldEnts(); return true;
}
async function adReward(kind) {
  if (kind === 'home') { const busy = homeAdBusy(); if (busy) { UI.toast(T(busy), ''); ev('deny'); return; } }
  if (G.adCd > 0) { UI.toast((LANG === 'ru' ? 'Подожди ' : 'Wait ') + Math.ceil(G.adCd) + (LANG === 'ru' ? ' с' : 's'), ''); return; }
  const ok = await adRun(() => PLATFORM.showRewarded(kind === 'home' ? 'pgw-teleport-home' : kind === 'coins' ? 'pgw-bonus-coins' : 'pgw-bonus-medkit')); if (!ok) { UI.toast(T('adFail'), 'red'); return; }
  G.adCd = 45;
  if (kind === 'home') {
    if (!WG.home || !WG.home.b) { UI.toast(T('adFail'), 'red'); UI.refresh(); return; }
    await UI.fade(() => goHome());
    UI.toast(T('adHomeOk'), 'gold'); ev('open', G.player.x, G.player.y); UI.refresh(); saveSoon(); return;
  }
  if (kind === 'coins') { G.coins += 50; ev('coin'); UI.toast(T('adThanks') + ' +50 ¢', 'gold'); } else { invAdd('medkit', 1); ev('heal'); UI.toast(T('adThanks') + ' +' + NM(ITEMS.medkit), 'gold'); }
  UI.refresh(); saveSoon();
}
// new game: new world seed -> new world and a new random start place; keeps settings and the lifetime kill count
function newGame(seed) {
  const kt = G.killsTotal;
  Object.assign(G, { time: 8 * 60, day: 1, coins: 0, hp: 100, food: 100, stam: 100, stamMax: 100, stamLock: false, hurtT: 9, quests: [], inv: new Array(invCap()).fill(null), sel: 0, armor: null, kills: 0, killsTotal: kt,
    shake: 0, flash: 0, fishing: null, cleared: {}, looted: {}, picked: {}, gardens: {}, npcs: {}, deaths: {}, dead: false, invuln: 0, parts: [], floats: [], dialog: null });
  G.seed = seed || ((Math.random() * 1e9) | 0); WG.seed = G.seed; resetChunks(); WG.spawn = null; const anchor = pickSpawn(G.seed); WG.spawn = anchor; WG.tower = towerPos(G.seed, anchor); WG.home = homePos(G.seed, anchor); bindSpawnToHome(); resetChunks(); G.base = null; G.traps = []; baseInit(); G.story = { step: 0 }; G.level = 1; G.xp = 0; G.maxHp = 100;
  G.skills = {}; G.skillPts = 0; G.maxHp = 100;
  G.ammoActive = 'ammoR'; G.fetchQ = null; G.sink = 0; G.swampIn = 0;
  G.base.stash = [{ id: 'bat', n: 1 }]; G.base.starterBat = 1;
  G.scene = WORLD; G.worldEnts = null; G.ents = []; G.player = spawnEnt({ key: 'player', x: WG.spawn[0], y: WG.spawn[1], kind: 'player', dir: 'up', attackT: 0 });
  G.explored = new Set(); if (typeof mapResetThumbs === 'function') mapResetThumbs(); G.camSnap = 1; G.camInit = undefined; preloadChunks(true); syncWorldEnts();
  if (G.player && !boxFree(G.player.x, G.player.y)) {
    const b = WG.home && WG.home.b, dx = b ? b.x + (b.door || b.w / 2) : G.player.x, dy = b ? b.y + b.h : G.player.y;
    let found = false;
    for (const d of [16, 24, 32, 40, 52, 64]) {
      for (const ox of [0, -12, 12, -24, 24]) { const x = dx + ox, y = dy + d; if (boxFree(x, y)) { G.player.x = WG.spawn[0] = Math.round(x); G.player.y = WG.spawn[1] = Math.round(y); found = true; break; } }
      if (found) break;
    }
  }
  G.player.dir = 'up'; UI.refresh(); saveNow();
}
