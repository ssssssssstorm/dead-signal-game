'use strict';
// ===== Save / load: the snapshot goes into PGSTORE every few seconds; PGSTORE reaches YouTube (ytgame.game.saveData) at most every ~5 s,
// and right away on milestones (saveNow(true)) and when YouTube pauses the game =====
const SAVE_KEY = 'ds_save_v1';
function snapshot() {
  const p = G.player, inWorld = G.scene === WORLD, pos = inWorld ? [Math.round(p.x), Math.round(p.y)] : [Math.round(G.worldPos.x), Math.round(G.worldPos.y + 12)];
  return { v: 1, ts: Date.now(), seed: G.seed, pos, time: Math.round(G.time), day: G.day, coins: G.coins, hp: Math.round(G.hp), food: Math.round(G.food), stam: Math.round(G.stam == null ? 100 : G.stam), stamLock: !!G.stamLock, inv: G.inv, sel: G.sel, armor: G.armor,
    kills: G.kills, killsTotal: G.killsTotal, ex: packExplored(G.explored), minimap: G.minimap !== false, mapCollapsed: !!G.mapCollapsed, skills: G.skills || {}, skillPts: G.skillPts || 0, wheel: G.wheel || { lastFree: 0, lastAd: 0, seen: 0 }, story: G.story ? { step: G.story.step, intro: G.story.intro, lairSeen: G.story.lairSeen } : undefined, level: G.level, xp: G.xp, base: G.base, traps: G.traps.filter(t => t.armed), stats: G.stats, ach: G.ach, quests: G.quests, cleared: G.cleared, looted: prune(G.looted, 3), picked: prune(G.picked, 2), gardens: G.gardens, npcs: G.npcs, deaths: pruneMin(G.deaths), dead: G.dead, everStarted: G.everStarted, music: !!(typeof UI !== 'undefined' ? UI.musicOn !== false : true), ammoActive: G.ammoActive || 'ammoR', fetchQ: G.fetchQ || null, maps: G.maps || [], stamps: G.stamps || {}, cards: G.cards || {}, gender: G.gender || 'm' };
}
function prune(o, days) { const r = {}; for (const k in o) if (G.day - o[k] < days) r[k] = o[k]; return r; }
function pruneMin(o) { const r = {}, n = nowMin(); for (const k in o) if (n - o[k] < 2 * 1440) r[k] = o[k]; return r; }
function saveNow(flush) { if (!G.player || RECORD) return; try { const s = snapshot(); PGSTORE.setItem(SAVE_KEY, JSON.stringify(s)); if (flush === true) PGSTORE.flush(); } catch (e) { console.warn('save failed', e); } G.saveT = 0; }
function saveSoon() { G.saveDirty = true; }
function saveTick(dt) { G.saveT += dt; if ((G.saveDirty && G.saveT > 2) || G.saveT > 15) { G.saveDirty = false; saveNow(); } }
async function loadSave() {
  // PGSTORE already holds what ytgame.game.loadData returned; an empty, broken or unknown-version save starts a new game
  let s = null; try { s = JSON.parse(PGSTORE.getItem(SAVE_KEY) || 'null'); } catch (e) { s = null; }
  return s && typeof s === 'object' && s.v === 1 && !s.wiped && s.pos && s.seed != null ? s : null;
}
function applySave(s) {
  WG.seed = G.seed = s.seed; resetChunks(); const anchor = pickSpawn(G.seed); WG.spawn = anchor; WG.tower = towerPos(G.seed, anchor); WG.home = homePos(G.seed, anchor); bindSpawnToHome(); resetChunks();
  Object.assign(G, { time: s.time, day: s.day, coins: s.coins, hp: s.hp, food: s.food, stam: (s.stam == null ? 100 : s.stam), stamMax: 100, stamLock: !!s.stamLock, inv: (s.inv || []).slice(), sel: s.sel || 0, armor: s.armor || null, kills: s.kills || 0, killsTotal: s.killsTotal || 0,
    quests: s.quests || [], cleared: s.cleared || {}, looted: s.looted || {}, picked: s.picked || {}, gardens: s.gardens || {}, npcs: s.npcs || {}, deaths: s.deaths || {}, everStarted: !!s.everStarted, dead: false, explored: unpackExplored(s.ex), minimap: s.minimap !== false, mapCollapsed: !!s.mapCollapsed, skills: s.skills || {}, skillPts: s.skillPts, wheel: s.wheel || { lastFree: 0, lastAd: 0, seen: 0 }, story: s.story ? { step: s.story.step, intro: s.story.intro, lairSeen: s.story.lairSeen } : { step: 0 }, level: s.level || 1, xp: s.xp || 0, base: s.base || null, traps: s.traps || [], stats: s.stats || {}, ach: s.ach || {} }); baseInit();
  if (G.story.step === 4) G.story.step = 3; // a defence interrupted by reload restarts at the tower (items were spent: give them back)
  if (s.story && s.story.step === 4) { invAdd('radio', 1); invAdd('battery', 2); invAdd('antenna', 3); }
  syncSkillPts();
  if (G.inv.length > invCap()) G.inv = G.inv.slice(0, invCap());
  while (G.inv.length < invCap()) G.inv.push(null);
  G.ammoActive = s.ammoActive || G.ammoActive || 'ammoR';
  G.fetchQ = s.fetchQ || null;
  G.maps = s.maps || []; G.stamps = s.stamps || {}; G.cards = s.cards || {}; G.gender = s.gender || G.gender || 'm';
  if (s.music !== undefined && typeof UI !== 'undefined') { UI.musicOn = !!s.music; PGSTORE.setItem('ds_music', UI.musicOn ? '1' : '0'); if (typeof applyAudioState === 'function') applyAudioState(); }
  // old saves keep their inventory, coins and stash; do not inject the new empty start or the starter bat
  G.scene = WORLD; G.ents = []; G.player = spawnEnt({ key: 'player', x: s.pos[0], y: s.pos[1], kind: 'player', dir: 'down', attackT: 0 });
  if (s.dead || G.hp <= 0) { G.hp = 1; setTimeout0(0.5, () => { G.hp = 0; playerDie(); }); }
  G.camSnap = 1; G.camInit = undefined; if (typeof mapResetThumbs === 'function') mapResetThumbs(); if (!(G.explored instanceof Set)) G.explored = unpackExplored(s.ex); preloadChunks(true);
  // never load inside a wall (the world generator could have changed between versions)
  const p = G.player; for (let k = 0; k < 60 && !boxFree(p.x, p.y); k++) { p.x += (Math.random() - 0.5) * 30; p.y += (Math.random() - 0.5) * 30; }
  syncWorldEnts();
}
function resetProgress() { PGSTORE.removeItem(SAVE_KEY); G.killsTotal = 0; G.stats = {}; G.ach = {}; G.everStarted = false; newGame(); saveNow(true); }
