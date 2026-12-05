'use strict';
// ===== v1.17 content pack: night/weather stakes, crafting & base builds, dailies, achievements,
// world events, spendable stats, difficulty. Wraps existing systems; testzone never leaks. =====

function TG(k) {
  const f = (typeof playerGender === 'function' ? playerGender() : G.gender) === 'f';
  if (f && STR[LANG][k + '_f'] !== undefined) return STR[LANG][k + '_f'];
  return T(k);
}
function todayKey() {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Moscow', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  catch (e) { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
}
function ydayKey(k) {
  const p = (k || todayKey()).split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}
function packDiff() { return G.diff || 'normal'; }
function packHpMul() { const d = packDiff(); return d === 'easy' ? 0.82 : d === 'hardcore' ? 1.12 : 1; }
function packDmgMul() { const d = packDiff(); return d === 'easy' ? 0.75 : d === 'hardcore' ? 1.2 : 1; }
function packHasLight() { return !!(typeof invHas === 'function' && (invHas('flashlight') || invHas('torch'))); }
function packHeldLight() {
  const id = typeof heldId === 'function' ? heldId() : (G.inv && G.inv[G.sel] && G.inv[G.sel].id);
  return id === 'flashlight' || id === 'torch';
}

// ---------- items, icons, recipes ----------
if (typeof ITEMS !== 'undefined') {
  Object.assign(ITEMS, {
    torch:      { r: 1, p: 8, ru: 'Факел', rau: 'Факел', en: 'Torch', dru: 'Светит ночью конусом света.', den: 'Lights a cone at night.', tool: 1 },
    repair:     { r: 1, p: 10, ru: 'Ремнабор', rau: 'Ремнабор', en: 'Repair kit', dru: 'Чинит оружие на верстаке.', den: 'Repairs a held weapon at the bench.' },
    barricade:  { r: 1, p: 14, ru: 'Баррикада', rau: 'Баррикаду', en: 'Barricade', dru: 'Ставится у дома. Держит тварей.', den: 'Place at home. Blocks monsters.', tool: 1 },
    turretkit:  { r: 2, p: 40, ru: 'Турель', rau: 'Турель', en: 'Turret', dru: 'Автоматическая защита двора.', den: 'Automated yard defense.', tool: 1 },
    bedkit:     { r: 1, p: 16, ru: 'Грядка', rau: 'Грядку', en: 'Garden bed', dru: 'Маленькая грядка у дома.', den: 'A small home vegetable bed.', tool: 1 },
    chestkit:   { r: 1, p: 18, ru: 'Ящик склада', rau: 'Ящик склада', en: 'Storage chest', dru: 'Дополнительный склад у дома.', den: 'Extra storage at home.', tool: 1 }
  });
}
if (typeof ICO !== 'undefined') {
  ICO.torch = 'M11 2h2l1 8h-4zm-2 9h6v2H9zm1 3h4l-1 7h-2z';
  ICO.snow = 'M12 2v20M4.5 6.5l15 11M4.5 17.5l15-11M12 6l-2-2 2 2 2-2-2 2zm0 12l-2 2 2-2 2 2-2-2zM6.5 9.2l-2.2-.8 2.2.8.8-2.2-.8 2.2zm11 5.6l2.2.8-2.2-.8-.8 2.2.8-2.2z';
  ICO.barricade = 'M3 6h18v3H3zm0 5h18v3H3zm0 5h18v3H3zM6 5v16M12 5v16M18 5v16';
  ICO.turretkit = 'M10 3h4v4h-4zM8 7h8v3H8zm3 3h2v8h-2zM6 19h12v3H6z';
  ICO.bedkit = 'M3 14h18v5H3zm2-6h14v6H5zM6 16h3v2H6z';
  ICO.chestkit = 'M4 8h16v12H4zm0 0l8 4 8-4M4 14h16';
  ICO.repair = 'M5 18l9-9 3 3-9 9H5zm10-10l2-2 3 3-2 2z';
}
if (typeof EMO !== 'undefined') { EMO['❄'] = 'snow'; EMO['🔥'] = 'torch'; }

if (typeof ICON_DRAW !== 'undefined') {
  Object.assign(ICON_DRAW, {
    torch(ctx) {
      D.line(ctx, [[16, 28], [16, 12]], OUT, 3.4);
      D.line(ctx, [[16, 28], [16, 12]], '#6a3a1a', 2.2);
      D.line(ctx, [[14.6, 26], [14.6, 14]], 'rgba(255,255,255,0.25)', 0.7);
      part(ctx, () => { ctx.beginPath(); ctx.moveTo(11, 12); ctx.lineTo(16, 2); ctx.lineTo(21, 12); ctx.closePath(); }, '#e8a030', 11, 2, 10, 12, 1.2, 0.4, 0.3);
      D.blob(ctx, [[13, 10], [16, 4], [19, 10]], '#fff0a0', null);
      D.ell(ctx, 16, 12, 4.2, 2.2, '#5a2a12', OUT, 0.8);
    },
    repair(ctx) {
      ctx.save(); ctx.translate(16, 16); ctx.rotate(-0.6);
      part(ctx, rrP(ctx, -10, -3, 18, 6, 1.2), '#8a9098', -10, -3, 18, 6);
      D.rr(ctx, -10, -4.2, 6, 8.4, 1.2, '#6a7078', OUT, 0.8);
      ctx.restore();
      D.line(ctx, [[10, 22], [22, 10]], '#c8a040', 2);
      D.ell(ctx, 22, 10, 2, 2, '#e8c060', OUT, 0.6);
    },
    barricade(ctx) {
      for (let i = 0; i < 3; i++) part(ctx, rrP(ctx, 5, 6 + i * 7, 22, 5, 0.8), i % 2 ? '#6a4a28' : '#5a3e22', 5, 6, 22, 5);
      D.line(ctx, [[9, 5], [9, 27]], OUT, 2.2);
      D.line(ctx, [[9, 5], [9, 27]], '#8a6a40', 1.2);
      D.line(ctx, [[23, 5], [23, 27]], OUT, 2.2);
      D.line(ctx, [[23, 5], [23, 27]], '#8a6a40', 1.2);
    },
    turretkit(ctx) {
      part(ctx, rrP(ctx, 8, 18, 16, 8, 1.5), '#4a4e52', 8, 18, 16, 8);
      part(ctx, rrP(ctx, 11, 8, 10, 12, 1), '#5a6068', 11, 8, 10, 12);
      D.rr(ctx, 14, 3, 4, 10, 1, '#3a3e42', OUT, 0.8);
      D.ell(ctx, 16, 4, 2.2, 2.2, '#c84a2a', OUT, 0.6);
      D.line(ctx, [[10, 20], [10, 24]], 'rgba(255,255,255,0.3)', 0.8);
    },
    bedkit(ctx) {
      part(ctx, rrP(ctx, 5, 16, 22, 10, 1), '#6a4a28', 5, 16, 22, 10);
      for (let i = 0; i < 3; i++) D.rr(ctx, 7 + i * 6.5, 8, 5, 10, 0.8, i % 2 ? '#3e7a2c' : '#4a8a32', OUT, 0.6);
      D.line(ctx, [[6, 18], [26, 18]], '#8a6a40', 1);
    },
    chestkit(ctx) {
      part(ctx, rrP(ctx, 5, 10, 22, 16, 2), '#7a4e28', 5, 10, 22, 16);
      D.rr(ctx, 5, 16, 22, 3, 0, '#5a3a1c', OUT, 0.6);
      D.rr(ctx, 14, 15, 4, 5, 0.6, '#d8b040', OUT, 0.7);
      D.line(ctx, [[7, 12], [7, 24]], 'rgba(255,255,255,0.25)', 1);
    }
  });
}


if (typeof RECIPES !== 'undefined') {
  RECIPES.push(
    { id: 'torch', n: 1, need: { rag: 1, matches: 1, newspaper: 1 } },
    { id: 'repair', n: 1, need: { scrap: 2, tape: 1 }, lv: 1 },
    { id: 'barricade', n: 1, need: { scrap: 3, tape: 1 }, lv: 1 },
    { id: 'turretkit', n: 1, need: { scrap: 6, battery: 1, ammo: 10 }, lv: 1 },
    { id: 'bedkit', n: 1, need: { rag: 2, scrap: 1 }, lv: 1 },
    { id: 'chestkit', n: 1, need: { scrap: 3, tape: 1 }, lv: 1 }
  );
}

if (typeof ACH !== 'undefined') {
  ACH.push(
    { id: 'zed100', ic: '💀', f: () => ST('zeds') >= 100, pr: () => [ST('zeds'), 100], rw: 40 },
    { id: 'mgall', ic: '★', f: () => ST('mg_chess') >= 1 && ST('mg_nardy') >= 1 && ST('mg_rps') >= 1 && ST('mg_battle') >= 1, rw: 50 },
    { id: 'collect', ic: '🗺', f: () => foundCount(G.cards || {}, typeof CARD_N === 'number' ? CARD_N : 6) >= (typeof CARD_N === 'number' ? CARD_N : 6) && foundCount(G.stamps || {}, typeof STAMP_N === 'number' ? STAMP_N : 72) >= 24, pr: () => [foundCount(G.stamps || {}, 72), 24], rw: 60 },
    { id: 'fisher20', ic: '🎣', f: () => ST('fish') >= 20, pr: () => [ST('fish'), 20], rw: 30 },
    { id: 'nightowl', ic: '🌙', f: () => ST('nights') >= 5, pr: () => [ST('nights'), 5], rw: 25 },
    { id: 'builder', ic: '🏠', f: () => ((G.base && G.base.builds) || []).length >= 4, pr: () => [((G.base && G.base.builds) || []).length, 4], rw: 35 }
  );
}

function packInitRun() {
  if (!G.alloc) G.alloc = { hp: 0, stam: 0, dmg: 0, carry: 0 };
  if (G.statPts == null) G.statPts = 0;
  if (!G.base) baseInit();
  if (!G.base.builds) G.base.builds = [];
  if (!G.wEv) G.wEv = [];
  if (G.cold == null) G.cold = 0;
  if (!G.dailies) G.dailies = { date: '', qs: [] };
  if (!G.login) G.login = { date: '', streak: 0, claimed: '' };
  if (!G.diff) G.diff = 'normal';
}

const DAILY_POOL = [
  { id: 'kill', n: 8, coins: 18, xp: 20 },
  { id: 'fish', n: 2, coins: 16, xp: 16 },
  { id: 'craft', n: 1, coins: 14, xp: 14 },
  { id: 'walk', n: 400, coins: 12, xp: 12 },
  { id: 'loot', n: 2, coins: 14, xp: 14 },
  { id: 'harvest', n: 5, coins: 14, xp: 14 }
];

// ---------- save / new game / vitals ----------
(function wrapSave() {
  const _snap = snapshot, _apply = applySave, _new = newGame;
  snapshot = function () {
    const s = _snap();
    s.diff = packDiff();
    s.diffPicked = !!G.diffPicked;
    s.alloc = Object.assign({ hp: 0, stam: 0, dmg: 0, carry: 0 }, G.alloc || {});
    s.statPts = G.statPts || 0;
    s.dailies = G.dailies ? { date: G.dailies.date, qs: (G.dailies.qs || []).map(q => Object.assign({}, q)) } : G.dailies;
    s.login = G.login ? Object.assign({}, G.login) : G.login;
    s.wEv = (G.wEv || []).map(e => ({ id: e.id, kind: e.kind, x: e.x, y: e.y, day: e.day, looted: !!e.looted, ambush: !!e.ambush, gone: !!e.gone }));
    s.cold = G.cold || 0;
    s.base = G.base ? Object.assign({}, G.base, { up: Object.assign({}, G.base.up || {}), stash: (G.base.stash || []).map(x => Object.assign({}, x)), builds: (G.base.builds || []).map(b => Object.assign({}, b)) }) : G.base;
    return s;
  };
  applySave = function (s) {
    _apply(s);
    packInitRun();
    G.diff = s.diff || 'normal';
    G.diffPicked = !!s.diffPicked || !!s.everStarted;
    G.alloc = s.alloc || G.alloc;
    G.statPts = s.statPts || 0;
    G.dailies = s.dailies || G.dailies;
    G.login = s.login || G.login;
    G.wEv = s.wEv || [];
    G.cold = s.cold || 0;
    if (G.base && !G.base.builds) G.base.builds = [];
    if (typeof applyVitals === 'function') applyVitals();
    packEnsureDailies();
    packLoginTick();
  };
  newGame = function (seed) {
    const keepDiff = G.diff, keepPicked = G.diffPicked;
    _new(seed);
    packInitRun();
    // a fresh world keeps the difficulty picked on this new-game flow
    G.diff = keepPicked ? keepDiff : (G.diff || 'normal');
    G.diffPicked = !!keepPicked;
    G.alloc = { hp: 0, stam: 0, dmg: 0, carry: 0 };
    G.statPts = 0;
    G.dailies = { date: '', qs: [] };
    G.wEv = [];
    G.cold = 0;
    G.login = { date: '', streak: 0, claimed: '' };   // a new game starts with 0 coins: no login bonus on its first day
    packEnsureDailies();
    packLoginTick();
    if (typeof applyVitals === 'function') applyVitals();
  };
})();

(function wrapVitals() {
  const _av = applyVitals, _cap = invCap, _dm = dmgMul, _xp = gainXP;
  applyVitals = function () {
    _av();
    const a = G.alloc || { hp: 0, stam: 0, dmg: 0, carry: 0 };
    G.maxHp = (G.maxHp || 100) + (a.hp || 0) * 8;
    if (G.hp > G.maxHp) G.hp = G.maxHp;
    G.stamMax = 100 + (a.stam || 0) * 8;
    if (G.stam > G.stamMax) G.stam = G.stamMax;
  };
  invCap = function () { return _cap() + ((G.alloc && G.alloc.carry) || 0); };
  dmgMul = function () { return _dm() + ((G.alloc && G.alloc.dmg) || 0) * 0.04; };
  gainXP = function (n) {
    const lv = G.level || 1;
    _xp(n);
    if ((G.level || 1) > lv) {
      G.statPts = (G.statPts || 0) + (G.level - lv);
      UI.toast('★ ' + T('rankUp') + ' ' + G.level + ' · ' + T('rankStat'), 'gold');
    }
  };
})();

function packSpendStat(k) {
  const keys = { hp: 1, stam: 1, dmg: 1, carry: 1 };
  if (!keys[k] || (G.statPts || 0) < 1) { ev('deny'); UI.toast(T('statNeed'), ''); return; }
  packInitRun();
  G.statPts--; G.alloc[k] = (G.alloc[k] || 0) + 1;
  applyVitals();
  if (k === 'hp') G.hp = Math.min(G.maxHp, (G.hp || 0) + 8);
  if (k === 'stam') G.stam = Math.min(G.stamMax, (G.stam || 0) + 8);
  ev('quest'); UI.refresh(); saveSoon();
  if (G.uiOpen === 'stats') UI.renderStats();
}

// ---------- difficulty ----------
function packOpenDiff() {
  let m = document.getElementById('m-diff');
  if (!m) {
    m = document.createElement('div'); m.className = 'modal'; m.id = 'm-diff';
    m.innerHTML = `<div class="panel" id="diffp"><div class="ph"><span data-t="diffTitle">${T('diffTitle')}</span></div>
      <div class="pbody dchos">
        <button class="dopt" data-d="easy"><b>${T('diffEasy')}</b><small>${T('diffEasyD')}</small></button>
        <button class="dopt" data-d="normal"><b>${T('diffNormal')}</b><small>${T('diffNormalD')}</small></button>
        <button class="dopt" data-d="hardcore"><b>${T('diffHard')}</b><small>${T('diffHardD')}</small></button>
        <p class="dwarn">${T('diffWarn')}</p>
      </div></div>`;
    (UI.root || document.body).appendChild(m);
    m.querySelectorAll('.dopt').forEach(btn => btn.onclick = () => packPickDiff(btn.dataset.d));
  }
  m.querySelector('[data-t="diffTitle"]').textContent = T('diffTitle');
  const labels = m.querySelectorAll('.dopt');
  const ids = ['easy', 'normal', 'hardcore'];
  labels.forEach((btn, i) => {
    const d = ids[i];
    btn.querySelector('b').textContent = T('diff' + (d === 'hardcore' ? 'Hard' : d[0].toUpperCase() + d.slice(1)));
    btn.querySelector('small').textContent = T('diff' + (d === 'hardcore' ? 'Hard' : d[0].toUpperCase() + d.slice(1)) + 'D');
  });
  m.querySelector('.dwarn').textContent = T('diffWarn');
  m.classList.add('open'); document.body.classList.add('hud-off'); G.uiOpen = 'diff';
  if (typeof UI.syncChrome === 'function') UI.syncChrome();
}
function packPickDiff(d) {
  ev('click'); G.diff = d; G.diffPicked = 1; document.getElementById('m-diff').classList.remove('open');
  document.body.classList.remove('hud-off'); G.uiOpen = null;
  if (typeof UI.syncChrome === 'function') UI.syncChrome();
  saveSoon(); UI.refresh();
  if (typeof UI.welcome === 'function') setTimeout0(0.15, () => UI.welcome());
}

(function wrapGenderToDiff() {
  // After the gender modal, offer difficulty on a first run (not continue, not testzone).
  const hook = () => {
    const m = document.getElementById('m-gender'); if (!m) return;
    m.querySelectorAll('.gopt').forEach(btn => {
      const prev = btn.onclick;
      btn.onclick = () => {
        ev('click'); G.gender = btn.dataset.g; G.genderPicked = 1; if (typeof applyGender === 'function') applyGender();
        m.classList.remove('open'); document.body.classList.remove('hud-off'); G.uiOpen = null;
        saveSoon(); UI.refresh();
        const skip = RECORD || (typeof TESTZONE !== 'undefined' && TESTZONE) || /[?&]diff=/.test(location.search);
        if (skip) { G.diffPicked = 1; G.diff = ((/[?&]diff=(easy|normal|hardcore)/.exec(location.search) || [])[1]) || 'normal'; setTimeout0(0.15, () => UI.welcome && UI.welcome()); }
        else packOpenDiff();
      };
    });
  };
  const _boot = typeof bootStage2 === 'function' ? bootStage2 : null;
  if (_boot) { bootStage2 = function () { _boot(); hook(); }; }
  else setTimeout0(0, hook);
})();


(function wrapHunger() {
  const _s = updateSurvival;
  updateSurvival = function (dt) {
    let d = dt;
    if (packDiff() === 'easy') d *= 0.7;
    if (packDiff() === 'hardcore') d *= 1.1;
    _s(d);
  };
})();

(function wrapDeath() {
  const _die = playerDie, _ds = UI.deathScreen.bind(UI), _rev = reviveWithAd;
  playerDie = function () { _die(); };
  UI.deathScreen = function () {
    _ds();
    const box = UI.$('#death .dbox'); if (!box) return;
    let note = box.querySelector('.hcnote');
    const rev = UI.$('#d-revive'), coin = UI.$('#d-revive-coin'), rst = UI.$('#d-restart');
    if (packDiff() === 'hardcore') {
      if (!note) { note = document.createElement('p'); note.className = 'hcnote'; box.insertBefore(note, rev || coin || rst); }
      note.textContent = T('hcDied');
      if (rev) rev.style.display = 'none';
      if (coin) coin.style.display = 'none';
      if (rst) { rst.querySelector('span').textContent = T('hcWipe'); const sm = rst.querySelector('small'); if (sm) sm.textContent = T('hcConfirm'); rst.onclick = () => { ev('click'); if (!confirm(T('hcConfirm'))) return; packHardcoreWipe(); }; }
    } else {
      if (note) note.remove();
      if (rev) rev.style.display = '';
      if (typeof UI.syncReviveCoin === 'function') UI.syncReviveCoin();
      if (rst) { rst.querySelector('span').textContent = T('restart'); const sm = rst.querySelector('small'); if (sm) sm.textContent = T('restartSub'); rst.onclick = () => { ev('click'); restartWithAd(); }; }
    }
  };
  reviveWithAd = async function () {
    if (packDiff() === 'hardcore') { UI.toast(T('hcDied'), 'red'); return false; }
    return _rev();
  };
})();

function packHardcoreWipe() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  try { if (PLATFORM && PLATFORM.saveCloud) PLATFORM.saveCloud({ v: 1, ts: Date.now(), wiped: 1 }); } catch (e) {}
  const kt = G.killsTotal, st = G.stats, ach = G.ach;
  G.everStarted = false; G.diffPicked = false;
  newGame();
  G.killsTotal = kt; G.stats = st || {}; G.ach = ach || {};
  UI.hideDeath(); UI.closePanel(); UI.prevMenu = false; UI.openMenu();
  UI.toast('✔ ' + T('reset'), 'gold');
  saveNow(true);
}

// ---------- combat difficulty / night / kills ----------
(function wrapCombat() {
  const _hurtP = hurtPlayer, _hurtE = hurtEnemy, _kill = killEnemy, _threat = threatSpawn, _night = nightSpawner;
  hurtPlayer = function (dmg, src) {
    let d = dmg * packDmgMul();
    if (G.scene === WORLD) d *= 1 + nightK() * 0.28;
    _hurtP(d, src);
  };
  hurtEnemy = function (e, dmg, src) {
    _hurtE(e, dmg, src);
  };
  killEnemy = function (e, dirx, src) {
    const wasDead = e.dead;
    _kill(e, dirx, src);
    if (!wasDead && e.dead && e.key === 'zombie') statAdd('zeds');
    packDailyProg('kill', 1);
  };
  threatSpawn = function (e, d) {
    _threat(e, d);
    if (e && e.kind === 'enemy' && e.maxHp) {
      const k = packHpMul();
      if (k !== 1) { e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * k)); }
      if (G.scene === WORLD && nightK() > 0.55 && !e.def.boss) {
        e.hp = e.maxHp = Math.round(e.maxHp * 1.22);
        e.dmgK = (e.dmgK || 1) * 1.18;
        e._night = 1;
      }
    }
  };
  nightSpawner = function (dt) {
    _night(dt);
    const nk = nightK(); if (nk < 0.7 || G.scene !== WORLD || !G.player) return;
    if (villageBlock(G.player.x, G.player.y, 0) || (typeof inHomeArea === 'function' && inHomeArea(G.player.x, G.player.y, 40))) return;
    G._nightSp = (G._nightSp || 0) + dt;
    const cap = 2 + Math.floor(threat() * 2);
    const roam = (G.ents || []).filter(e => e.kind === 'enemy' && e.roamer && !e.dead).length;
    if (G._nightSp > 9 && roam < cap && Math.random() < 0.35) {
      G._nightSp = 0;
      const a = Math.random() * TAU, r = 240 + Math.random() * 80;
      const x = G.player.x + Math.cos(a) * r, y = G.player.y + Math.sin(a) * r;
      if (typeof s2LandOK === 'function' ? !s2LandOK(x, y) : (solidAt(x, y) || villageBlock(x, y, 0))) return;
      const key = Math.random() < 0.55 ? 'zombie' : (Math.random() < 0.5 ? 'ghoul' : 'bandit');
      const e = spawnEnt({ key, x, y, kind: 'enemy', wander: 0, roamer: 1, id: 'nr' + (G.frame || 0) });
      if (e) { e.aggroed = true; e.state = 'chase'; }
    }
  };
})();

// ---------- weather speed + cold ----------
(function wrapPlayerWx() {
  const _up = updatePlayer, _atk = playerAttack;
  updatePlayer = function (dt, inp) {
    const p = G.player;
    if (p && !G.dead && G.scene === WORLD && AMB && AMB.wx) {
      const w = AMB.wx;
      const mul = clamp(1 - (w.rain || 0) * 0.08 - (w.snow || 0) * 0.14 - ((G.cold || 0) > 0.65 ? 0.08 : 0), 0.74, 1);
      if (inp && (inp.x || inp.y)) { /* applied after via G._wxSlow */ }
      G._wxSlow = mul;
    } else G._wxSlow = 1;
    const move0 = typeof moveEnt === 'function' ? moveEnt : null;
    if (move0 && G._wxSlow < 0.999) {
      moveEnt = function (e, dx, dy) {
        if (e === G.player) { dx *= G._wxSlow; dy *= G._wxSlow; }
        return move0(e, dx, dy);
      };
      try { _up(dt, inp); } finally { moveEnt = move0; }
    } else _up(dt, inp);
    if (p && !G.dead && movingDistHook) movingDistHook(dt, p);
  };
  playerAttack = function (ax, ay) {
    const id = typeof heldId === 'function' ? heldId() : null;
    if (id === 'barricade' || id === 'turretkit' || id === 'bedkit' || id === 'chestkit') { packPlaceBuild(id); return; }
    if (id === 'repair') { packRepair(); return; }
    const slot = G.inv && G.inv[G.sel];
    if (slot && ITEMS[slot.id] && ITEMS[slot.id].w) {
      if (slot.dur == null) slot.dur = 100;
      if (slot.dur <= 0) { UI.toast(T('worn'), ''); ev('deny'); return; }
      slot.dur = Math.max(0, slot.dur - 1);
      if (slot.dur === 0) UI.toast(T('worn'), '');
    }
    _atk(ax, ay);
  };
})();

let movingDistHook = function (dt, p) {
  if (!p || !p.run && p.anim !== 'walk') return;
  // daily walk is counted in packTick via position
};

function packNearFire() {
  const p = G.player; if (!p) return false;
  if (G.scene !== WORLD) return true;
  const fires = typeof sceneFires === 'function' ? sceneFires() : [];
  for (const f of fires) if (Math.hypot(p.x - f.x, p.y - f.y) < 70) return true;
  return false;
}

function packTick(dt) {
  if (!G.started || G.dead) return;
  packInitRun();
  // cold
  const w = AMB && AMB.wx || {}, nk = nightK();
  const harsh = G.scene === WORLD && ((w.snow || 0) > 0.25 || ((w.rain || 0) > 0.35 && nk > 0.4));
  if (packNearFire() || G.scene !== WORLD) {
    const was = G.cold;
    G.cold = Math.max(0, (G.cold || 0) - dt * 0.35);
    if (was > 0.4 && G.cold <= 0.2 && !G._warmed) { G._warmed = 1; UI.toast('🔥 ' + TG('coldWarm'), 'gold'); }
  } else if (harsh) {
    G.cold = Math.min(1, (G.cold || 0) + dt * 0.035);
    G._warmed = 0;
    if (G.cold > 0.7 && !G._coldMsg) { G._coldMsg = 1; UI.toast('❄ ' + TG('coldWarn'), ''); }
    if (G.cold > 0.85 && G.stam != null) G.stam = Math.max(0, G.stam - dt * 3);
  } else {
    G.cold = Math.max(0, (G.cold || 0) - dt * 0.05);
    if (G.cold < 0.4) G._coldMsg = 0;
  }
  // night toast once per night
  if (nk > 0.85 && G._nightDay !== G.day) { G._nightDay = G.day; statAdd('nights'); UI.toast('🌙 ' + T('nightDark'), ''); }
  // walk daily
  if (G.player && G.scene === WORLD && G.player.anim === 'walk') {
    G._walkAcc = (G._walkAcc || 0) + 56 * dt;
    if (G._walkAcc > 40) { const n = Math.floor(G._walkAcc / 10); G._walkAcc -= n * 10; packDailyProg('walk', n); }
  }
  // garden beds reset each calendar day (like the home plot)
  if (G.base && G.base.builds) {
    for (const b of G.base.builds) if (b.k === 'bed' && b.day !== G.day) { b.day = G.day; b.picked = 0; b.wet = 0; }
  }
  packEventTick(dt);
  packRaidTick(dt);
  packTurretTick(dt);
  if (G._wxHud !== (w.snow > 0.25 ? 'snow' : 0)) { G._wxHud = w.snow > 0.25 ? 'snow' : 0; UI._night = null; }
}

(function wrapUpdate() {
  const _u = update;
  update = function (dt, inp) { _u(dt, inp); packTick(dt); };
})();

// ---------- flashlight cone + darker night hooks are in render patch; here a helper ----------
function packAddCone(addLight, p) {
  if (!p || !packHasLight()) return;
  const held = packHeldLight();
  const rad = held ? 240 : 160, k = held ? 0.9 : 0.58;
  const dir = p.dir || 'down';
  const ang = dir === 'up' ? -Math.PI / 2 : dir === 'down' ? Math.PI / 2 : (p.flip ? Math.PI : 0);
  // a few offset lights make a cheap cone without a new shader
  const reach = held ? 110 : 70;
  for (let i = 1; i <= 3; i++) {
    const d = reach * (i / 3);
    addLight(p.x + Math.cos(ang) * d, p.y - 10 + Math.sin(ang) * d * 0.7, rad * (1 - i * 0.18), [255, 230, 190], k * (1 - i * 0.15));
  }
}

// ---------- builds ----------

function packTreeNear(x, y, r) {
  if (typeof visibleChunks === 'function') {
    for (const c of visibleChunks(40)) for (const tr of (c.trees || [])) if (Math.hypot(tr.x - x, tr.y - y) < r) return tr;
  } else if (typeof CH !== 'undefined' && CH.map) {
    for (const c of CH.map.values()) for (const tr of (c.trees || [])) if (Math.hypot(tr.x - x, tr.y - y) < r) return tr;
  }
  return null;
}
function packClearYard(x0, y0) {
  const ok = (x, y) => {
    if (typeof inHomeArea === 'function' && !inHomeArea(x, y, 8)) return false;
    if (solidAt(x, y) || packBuildAt(x, y)) return false;
    // Pines have a wide canopy; 26px still hid the chest under the yard tree.
    if (packTreeNear(x, y, 56)) return false;
    return true;
  };
  if (ok(x0, y0)) return { x: x0, y: y0 };
  for (const d of [16, 28, 40, 54, 70, 88, 108]) for (let a = 0; a < 16; a++) {
    const x = Math.round(x0 + Math.cos(a / 16 * Math.PI * 2) * d), y = Math.round(y0 + Math.sin(a / 16 * Math.PI * 2) * d * 0.75);
    if (ok(x, y)) return { x, y };
  }
  return null;
}

function packPlaceBuild(id) {
  const kind = { barricade: 'barricade', turretkit: 'turret', bedkit: 'bed', chestkit: 'chest' }[id];
  if (!kind) return;
  if (G.scene !== WORLD) { UI.toast(T('buildHere'), ''); ev('deny'); return; }
  if (typeof inHomeArea === 'function' && !inHomeArea(G.player.x, G.player.y, 20)) { UI.toast(T('buildHere'), ''); ev('deny'); return; }
  packInitRun();
  if ((G.base.builds || []).length >= 10) { UI.toast(T('buildMax'), ''); ev('deny'); return; }
  const p = G.player, dx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, dy = p.dir === 'up' ? -1 : p.dir === 'down' ? 1 : 0;
  let x = Math.round(p.x + dx * 24), y = Math.round(p.y + dy * 20 + 4);
  const spot = packClearYard(x, y);
  if (!spot) { UI.toast(T('buildNo'), ''); ev('deny'); return; }
  x = spot.x; y = spot.y;
  if (!invTake(id, 1)) return;
  const b = { k: kind, x, y, hp: kind === 'barricade' ? 90 : kind === 'turret' ? 60 : 40, id: 'bld' + Date.now() + Math.round(Math.random() * 99) };
  if (kind === 'bed') { b.picked = 0; b.wet = 0; }
  G.base.builds.push(b);
  ev('chest', x, y); UI.toast('🏠 ' + T('buildOk'), 'gold'); startAction('fist'); UI.refresh(); saveSoon();
}
function packBuildAt(x, y) {
  for (const b of (G.base && G.base.builds) || []) {
    if (typeof buildRect === 'function') { const r = buildRect(b); if (x > r.x0 - 2 && x < r.x1 + 2 && y > r.y0 - 2 && y < r.y1 + 2) return b; continue; }
    const w = b.k === 'barricade' ? 16 : 12, h = 10;
    if (Math.abs(x - b.x) < w && Math.abs(y - b.y) < h) return b;
  }
  return null;
}
function packRepair() {
  const slot = G.inv && G.inv[G.sel];
  const weap = slot && ITEMS[slot.id] && ITEMS[slot.id].w;
  if (!weap) { UI.toast(T('repairNone'), ''); ev('deny'); return; }
  if ((slot.dur == null || slot.dur >= 100)) { UI.toast(T('repairNone'), ''); ev('deny'); return; }
  if (!invTake('repair', 1)) return;
  slot.dur = 100; ev('chest'); UI.toast('🔨 ' + T('repairOk'), 'gold'); UI.refresh(); saveSoon();
}

(function wrapSolid() {
  const _s = solidAt;
  solidAt = function (x, y) {
    if (_s(x, y)) return true;
    if (G.scene !== WORLD) return false;
    for (const b of (G.base && G.base.builds) || []) if (b.k === 'barricade' && (typeof buildSolidAt === 'function' ? buildSolidAt(b, x, y) : Math.abs(x - b.x) < 14 && Math.abs(y - b.y) < 8)) return true;
    return false;
  };
})();

(function wrapInteractBuilds() {
  const _near = nearestInteract, _act = interact;
  nearestInteract = function () {
    const it = _near();
    if (G.scene !== WORLD || !G.player) return it;
    const p = G.player; let best = it, bd = it ? Math.hypot(it.x - p.x, it.y - p.y) : 28;
    for (const b of (G.base && G.base.builds) || []) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d >= bd) continue;
      if (b.k === 'chest') { best = { k: 'bchest', x: b.x, y: b.y, lab: 'chestPut', b }; bd = d; }
      if (b.k === 'bed') {
        const s = b.wet ? 'pick' : 'waterG';
        best = { k: 'bbed', x: b.x, y: b.y + 8, lab: s, b }; bd = d;
      }
    }
    for (const ev0 of G.wEv || []) {
      if (ev0.gone) continue;
      const d = Math.hypot(ev0.x - p.x, ev0.y - p.y);
      if (d >= bd || d > 28) continue;
      if (ev0.kind === 'caravan' && !ev0.looted) { best = { k: 'caravan', x: ev0.x, y: ev0.y, lab: 'open', ev: ev0 }; bd = d; }
      if (ev0.kind === 'merchant' && ev0.npc) { /* npc talk covers it */ }
    }
    return best;
  };
  interact = function () {
    const it = G.prompt || nearestInteract();
    if (it && it.k === 'bchest') { UI.toggle('stash'); return; }
    if (it && it.k === 'bbed') {
      const b = it.b;
      if (!b.wet) {
        if (!invHas('wateringcan')) { UI.toast(T('needCan'), ''); ev('deny'); return; }
        selectItem('wateringcan'); startAction('wateringcan'); ev('water', b.x, b.y); b.wet = 1; UI.toast(T('watered'), 'green'); UI.refresh(); saveSoon(); return;
      }
      if (b.picked) { UI.toast(T('emptyC'), ''); return; }
      b.picked = 1; invAdd('tomato', 2); ev('pick', b.x, b.y); startAction('fist'); packDailyProg('harvest', 2); UI.toast('+2 ' + NM(ITEMS.tomato), 'green'); UI.refresh(); saveSoon(); return;
    }
    if (it && it.k === 'caravan') {
      if (it.ev.looted) { UI.toast(T('emptyC'), ''); return; }
      it.ev.looted = 1;
      const n = 2 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) { const l = rollLoot('car'); invAdd(l.id, l.n); UI.toast(T('looted') + ': ' + NM(ITEMS[l.id]), 'r' + ITEMS[l.id].r); }
      packDailyProg('loot', 1); statAdd('opened'); ev('chest'); UI.refresh(); saveSoon(); return;
    }
    const before = it && it.k;
    _act();
    if (before === 'loot' || (G.prompt && G.prompt.k === 'loot')) packDailyProg('loot', 1);
  };
})();

function packTurretTick(dt) {
  if (G.scene !== WORLD) return;
  for (const b of (G.base && G.base.builds) || []) {
    if (b.k !== 'turret' || b.hp <= 0) continue;
    b.cd = (b.cd || 0) - dt;
    if (b.cd > 0) continue;
    let best = null, bd = 130;
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead) {
      const d = Math.hypot(e.x - b.x, e.y - b.y); if (d < bd) { bd = d; best = e; }
    }
    if (!best) continue;
    b.cd = 1.15;
    hurtEnemy(best, 11, { x: b.x, y: b.y - 20, kind: 'turret' });
    ev('shot', b.x, b.y - 16);
    G.parts.push({ k: 'muzzle', x: b.x, y: b.y - 18, life: 0.12, max: 0.12 });
  }
}

function packDrawBuilds(ctx) {
  if (G.scene !== WORLD) return;
  for (const b of (G.base && G.base.builds) || []) {
    if (b.k === 'barricade') { if (b.rot && typeof drawBuildSprite === 'function') drawBuildSprite(ctx, 'barricade', b.x, b.y, 1, b); else packSprBarricade(ctx, b.x, b.y); }
    else if (b.k === 'turret') packSprTurret(ctx, b.x, b.y);
    else if (b.k === 'bed') packSprBed(ctx, b.x, b.y, b);
    else if (b.k === 'chest') drawSpr(ctx, ENV.chest, b.x, b.y);
  }
  for (const ev0 of G.wEv || []) {
    if (ev0.gone) continue;
    if (ev0.kind === 'caravan') packSprCaravan(ctx, ev0.x, ev0.y, ev0.looted);
  }
}
function packSprBarricade(ctx, x, y) {
  D.rr(ctx, x - 16, y - 18, 32, 18, 1, '#8a6a40', OUT, 1);
  for (let i = 0; i < 5; i++) D.rr(ctx, x - 14 + i * 6.4, y - 22, 4, 22, 0.4, i % 2 ? '#c8b090' : '#a89068', OUT, 0.7);
}
function packSprTurret(ctx, x, y) {
  D.rr(ctx, x - 8, y - 6, 16, 6, 1, '#4a4a50', OUT, 0.9);
  D.rr(ctx, x - 4, y - 16, 8, 12, 1, '#6a6a70', OUT, 0.9);
  D.rr(ctx, x - 1, y - 22, 10, 4, 1, '#3a3a40', OUT, 0.8);
  D.ell(ctx, x, y - 8, 2, 2, '#c03028', OUT, 0.4);
}
function packSprBed(ctx, x, y, b) {
  D.rr(ctx, x - 16, y - 8, 32, 10, 1, '#5a3a20', OUT, 0.9);
  D.rr(ctx, x - 14, y - 10, 28, 6, 1, '#4a3020', null);
  for (let i = 0; i < 3; i++) {
    const px = x - 8 + i * 8;
    D.line(ctx, [[px, y - 4], [px, y - 14]], '#3a6a28', 1.2);
    if (!b || !b.picked) D.ell(ctx, px, y - 14, 2.2, 1.6, b && b.wet ? '#d83a2a' : '#4a8a30', OUT, 0.5);
  }
}
function packSprCaravan(ctx, x, y, looted) {
  // broken shaft + splintered tip
  D.line(ctx, [[x - 28, y - 4], [x - 42, y + 2], [x - 50, y + 10]], OUT, 2.6);
  D.line(ctx, [[x - 28, y - 4], [x - 42, y + 2], [x - 50, y + 10]], '#6a4a28', 1.6);
  D.line(ctx, [[x - 50, y + 10], [x - 56, y + 16]], '#4a3018', 1.3);
  D.line(ctx, [[x - 50, y + 10], [x - 54, y + 8]], '#4a3018', 1.0);
  // axle
  D.line(ctx, [[x - 18, y + 1], [x + 18, y + 1]], '#2a2018', 1.8);
  // wheels with rims and spokes
  for (const wx of [x - 16, x + 16]) {
    D.ell(ctx, wx, y - 1, 7.6, 7.6, '#2a2420', OUT, 1);
    D.ell(ctx, wx, y - 1, 5.4, 5.4, '#5a4a38', OUT, 0.7);
    D.ell(ctx, wx, y - 1, 1.6, 1.6, '#1a1410', OUT, 0.5);
    D.line(ctx, [[wx - 5, y - 1], [wx + 5, y - 1]], '#1a1410', 0.7);
    D.line(ctx, [[wx, y - 6], [wx, y + 4]], '#1a1410', 0.7);
    D.line(ctx, [[wx - 3.4, y - 4.4], [wx + 3.4, y + 2.4]], '#1a1410', 0.55);
    D.line(ctx, [[wx + 3.4, y - 4.4], [wx - 3.4, y + 2.4]], '#1a1410', 0.55);
  }
  // wagon bed + side rail
  D.rr(ctx, x - 26, y - 16, 52, 14, 2, looted ? '#6a5440' : '#8a6236', OUT, 1.15);
  D.rr(ctx, x - 24, y - 14, 48, 4, 1, 'rgba(255,255,255,0.08)', null);
  D.rr(ctx, x - 26, y - 8, 52, 3, 0.5, '#6a4a28', OUT, 0.6);
  D.line(ctx, [[x - 22, y - 16], [x - 22, y - 6]], '#3a2818', 0.8);
  D.line(ctx, [[x + 22, y - 16], [x + 22, y - 6]], '#3a2818', 0.8);
  // canvas cover, slouched / torn flap
  D.blob(ctx, [[x - 18, y - 16], [x + 20, y - 16], [x + 18, y - 32], [x + 2, y - 38], [x - 14, y - 30]], looted ? '#6a5a48' : '#8a6a4a', OUT, 1);
  D.line(ctx, [[x - 10, y - 18], [x - 8, y - 32]], 'rgba(30,16,8,0.45)', 0.8);
  D.line(ctx, [[x + 8, y - 18], [x + 6, y - 34]], 'rgba(30,16,8,0.35)', 0.8);
  D.blob(ctx, [[x + 16, y - 24], [x + 24, y - 28], [x + 22, y - 16], [x + 14, y - 18]], looted ? '#5a4a3a' : '#7a5a3c', OUT, 0.65);
  // hanging lantern
  D.line(ctx, [[x - 20, y - 16], [x - 20, y - 8]], '#2a2018', 0.85);
  D.ell(ctx, x - 20, y - 6, 2.3, 2.7, '#e8c060', OUT, 0.55);
  D.ell(ctx, x - 20, y - 7, 1.1, 1.2, '#fff4c0', null);
  if (!looted) {
    D.rr(ctx, x + 8, y - 12, 10, 7, 1, '#c8a040', OUT, 0.7);
    D.rr(ctx, x - 14, y - 11, 8, 6, 1, '#6a3a22', OUT, 0.7);
    D.rr(ctx, x - 8, y - 10, 6, 5, 1, '#8a6230', OUT, 0.5);
  } else {
    D.rr(ctx, x - 6, y - 12, 9, 5, 1, '#4a3a2c', OUT, 0.6);
  }
}

(function wrapDrawTraps() {
  const _d = drawTraps;
  drawTraps = function (ctx) { _d(ctx); packDrawBuilds(ctx); };
})();

// ---------- raids ----------
function packRaidTick(dt) {
  if (G.scene !== WORLD || !WG.home || !G.started) return;
  const nk = nightK();
  if (nk > 0.75 && G.day >= 2 && G._raidDay !== G.day && !G._raid) {
    const atHome = typeof inHomeArea === 'function' && inHomeArea(G.player.x, G.player.y, 80);
    // even if the player is away, a raid can still be pending once they come home after dusk
    if (atHome && Math.random() < dt * 0.08) packStartRaid();
  }
  if (G._raid) {
    G._raid.t += dt;
    const live = (G.ents || []).filter(e => e.raid && !e.dead);
    if ((live.length === 0 && G._raid.t > 3) || G._raid.t > 90) {
      UI.toast('🏠 ' + T('ev_raidOver'), 'gold'); gainXP(25); G._raid = null; saveSoon();
    } else {
      // chip barricades if raiders are close
      for (const e of live) for (const b of (G.base.builds || [])) {
        if (b.k === 'barricade' && Math.hypot(e.x - b.x, e.y - b.y) < 22) {
          b.hp -= dt * 4; if (b.hp <= 0) G.base.builds = G.base.builds.filter(x => x !== b);
        }
      }
    }
  }
}
function packStartRaid() {
  G._raidDay = G.day; G._raid = { t: 0 };
  const b = WG.home.b, cx = b.x + b.w / 2, cy = b.y + b.h + 40;
  let n = 3 + ((Math.random() * 3) | 0); if (G.diff === 'hard') n = Math.min(n * 2, (typeof MOBILE !== 'undefined' && MOBILE) ? 8 : 10);   // Hard: twice the raiders, capped for phones
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, x = cx + Math.cos(a) * 120, y = cy + Math.sin(a) * 70;
    if (typeof inHomeArea === 'function' && !inHomeArea(x, y, 130) && solidAt(x, y)) continue;
    const key = Math.random() < 0.5 ? 'bandit' : 'zombie';
    const e = spawnEnt({ key, x, y, kind: 'enemy', wander: 0, raid: 1, id: 'raid' + G.day + '_' + i });
    if (e) { e.aggroed = true; e.state = 'chase'; e.persist = 0; }
  }
  UI.toast('⚔ ' + T('ev_raid'), 'red'); ev('roar', cx, cy); saveSoon();
}

// ---------- world events ----------
function packEnsureEvents() {
  if (!G.started || G.scene !== WORLD || !WG.spawn) return;
  if (typeof TESTZONE !== 'undefined' && TESTZONE && G._tzEvents) return; // testzone may inject its own
  packInitRun();
  const day = G.day || 1;
  if (G._evDay === day && (G.wEv || []).some(e => e.day === day && !e.gone)) return;
  if (G._evDay === day) return;
  G._evDay = day;
  // drop yesterday's leftovers that were looted
  G.wEv = (G.wEv || []).filter(e => e.day === day && !e.gone);
  const r = R.make(((G.seed || 1) * 13 + day * 9176) | 0);
  const kinds = ['caravan', 'ambush', 'merchant'];
  const n = 1 + (r() < 0.45 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const kind = kinds[(r() * kinds.length) | 0];
    const pos = packEventPos(r);
    if (!pos) continue;
    const ev0 = { id: 'we' + day + '_' + i, kind, x: pos[0], y: pos[1], day, looted: 0, ambush: 0, gone: 0 };
    G.wEv.push(ev0);
  }
}
function packEventPos(r) {
  const sx = WG.spawn[0], sy = WG.spawn[1];
  for (let t = 0; t < 24; t++) {
    const a = r() * TAU, d = 700 + r() * 2200;
    const x = Math.round(sx + Math.cos(a) * d), y = Math.round(sy + Math.sin(a) * d * 0.8);
    if (typeof s2LandOK === 'function' && !s2LandOK(x, y)) continue;
    if (typeof inHomeArea === 'function' && inHomeArea(x, y, 200)) continue;
    if (typeof villageBlock === 'function' && villageBlock(x, y, 140)) continue;
    if (typeof buildingNear === 'function' && buildingNear(x, y, 80)) continue;
    if (solidAt(x, y)) continue;
    return [x, y];
  }
  return null;
}
function packEventTick(dt) {
  if (G.scene !== WORLD || !G.player) return;
  packEnsureEvents();
  const p = G.player;
  for (const ev0 of G.wEv || []) {
    if (ev0.gone) continue;
    const d = Math.hypot(ev0.x - p.x, ev0.y - p.y);
    if (!ev0.seen && d < 420) { ev0.seen = 1; UI.toast((ev0.kind === 'ambush' ? '⚔ ' : ev0.kind === 'merchant' ? '💰 ' : '📦 ') + T('ev_' + ev0.kind), ev0.kind === 'ambush' ? 'red' : 'gold'); }
    if (ev0.kind === 'ambush' && !ev0.ambush && d < 90) {
      ev0.ambush = 1;
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * TAU, x = ev0.x + Math.cos(a) * 28, y = ev0.y + Math.sin(a) * 20;
        const e = spawnEnt({ key: 'bandit', x, y, kind: 'enemy', wander: 0, id: ev0.id + 'b' + i });
        if (e) { e.aggroed = true; e.state = 'chase'; e.persist = 0; }
      }
      UI.toast('⚔ ' + T('ev_ambush'), 'red');
    }
    if (ev0.kind === 'merchant' && !ev0.spawned) {
      ev0.spawned = 1;
      const nd = typeof npcDesc === 'function' ? npcDesc(ev0.id, 'civ') : { key: 'trader', name: ['Яков', 'Yakov'], gender: 'm' };
      if (!(G.ents || []).some(e => e.id === ev0.id + 'm')) {
        const e = spawnEnt({ key: 'trader', x: ev0.x, y: ev0.y, kind: 'npc', talk: 'trader', ttype: 'general', rareOk: 1, id: ev0.id + 'm', name: nd.name, gender: 'm', wander: 6 });
        if (e) { e.persist = 0; ev0.npc = 1; }
      }
    }
  }
}

(function wrapMapPoi() {
  if (typeof mapPoi !== 'function') return;
  const _p = mapPoi, _ico = mapIcon;
  mapPoi = function (wx, wy, rad, all) {
    const out = _p(wx, wy, rad, all);
    const inR = (x, y) => Math.hypot(x - wx, y - wy) < rad;
    for (const ev0 of G.wEv || []) if (!ev0.gone && (all || inR(ev0.x, ev0.y))) out.push({ k: ev0.kind === 'merchant' ? 'merchant' : 'event', x: ev0.x, y: ev0.y });
    if (G._raid && WG.home && WG.home.b) {
      const b = WG.home.b, x = b.x + b.w / 2, y = b.y + b.h;
      if (all || inR(x, y)) out.push({ k: 'raid', x, y });
    }
    return out;
  };
  if (typeof mapIcon === 'function') {
    mapIcon = function (ctx, k, x, y, s) {
      if (k === 'event' || k === 'merchant' || k === 'raid') {
        ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = k === 'raid' ? '#e04030' : k === 'merchant' ? '#f0c040' : '#6ab0e0';
        ctx.strokeStyle = '#2a1810'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, TAU); ctx.fill(); ctx.stroke();
        ctx.restore(); return;
      }
      _ico(ctx, k, x, y, s);
    };
  }
})();

// ---------- dailies + login streak ----------
function packEnsureDailies() {
  packInitRun();
  const d = todayKey();
  if (G.dailies.date === d && G.dailies.qs && G.dailies.qs.length) return;
  const r = R.make((d.split('-').join('') * 13 + (G.seed || 1)) | 0);
  const pool = DAILY_POOL.slice(), qs = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const j = (r() * pool.length) | 0, P = pool.splice(j, 1)[0];
    qs.push({ id: P.id, n: P.n, prog: 0, done: 0, coins: P.coins, xp: P.xp });
  }
  G.dailies = { date: d, qs };
}
function packDailyProg(id, n) {
  packEnsureDailies();
  let hit = 0;
  for (const q of G.dailies.qs) {
    if (q.id !== id || q.done) continue;
    q.prog = (q.prog || 0) + n;
    if (q.prog >= q.n) {
      q.done = 1; q.prog = q.n; G.coins += q.coins; gainXP(q.xp);
      ev('quest'); UI.toast('✔ ' + T('dailyDone') + '  +' + q.coins + ' ¢', 'gold'); hit = 1;
    }
  }
  if (hit) { UI.refresh(); saveSoon(); }
}
function packLoginTick() {
  packInitRun();
  const d = todayKey();
  if (G.login.date === d) return;
  const firstEver = !G.login.date;   // the very first login of a save pays nothing (a new game must start with 0 coins)
  if (G.login.date && G.login.date === ydayKey(d)) G.login.streak = (G.login.streak || 0) + 1;
  else G.login.streak = 1;
  G.login.date = d;
  if (firstEver) { G.login.claimed = d; saveSoon(); return; }
  if (G.login.claimed !== d) {
    G.login.claimed = d;
    const st = G.login.streak, coins = st % 7 === 0 ? 80 : 8 + st * 3;
    G.coins = (G.coins || 0) + coins;
    if (st % 7 === 0 && ITEMS.medkit) invAdd('medkit', 1);
    else if (st % 3 === 0 && ITEMS.bandage) invAdd('bandage', 1);
    setTimeout0(0.6, () => UI.toast && UI.toast('★ ' + T('streakRew') + ' · ' + T('streakDay') + ' ' + st + '  +' + coins + ' ¢', 'gold'));
    saveSoon();
  }
}

(function wrapCraftDaily() {
  const _c = craft;
  craft = function (i) { const n = (G.stats && G.stats.crafted) || 0; _c(i); if (((G.stats && G.stats.crafted) || 0) > n) packDailyProg('craft', 1); };
})();

(function wrapFishDaily() {
  const _fs = fishStrike;
  if (typeof _fs !== 'function') return;
  fishStrike = function () {
    const before = ST('fish');
    _fs();
    const after = ST('fish');
    if (after > before) packDailyProg('fish', after - before);
  };
})();

// ---------- minigame ach hooks ----------
(function hookMg() {
  const hookSettle = (obj, key) => {
    if (!obj || typeof obj.settle !== 'function') return;
    const _s = obj.settle.bind(obj);
    obj.settle = function (result, opt) {
      const r = _s(result, opt);
      if (result === 'win') statAdd(key);
      return r;
    };
  };
  setTimeout0(0, () => {
    if (typeof BoardUI !== 'undefined') hookSettle(BoardUI, null);
    // boardgames module may use a different object name
  });
})();

(function wrapMgSettle() {
  // BG / battle settle go through MG.settle
  const tryHook = () => {
    if (typeof MG === 'undefined' || !MG.settle) return false;
    if (MG._p17) return true;
    const _s = MG.settle.bind(MG);
    MG.settle = function (result, opt) {
      const r = _s(result, opt);
      if (result === 'win') {
        const id = (opt && (opt.game || opt.mode || opt.id)) || (MG && MG.game) || '';
        const s = String(id);
        if (/chess/.test(s)) statAdd('mg_chess');
        else if (/nardy|nards|backgammon/.test(s)) statAdd('mg_nardy');
        else if (/rps/.test(s)) statAdd('mg_rps');
        else if (/battle|bt/.test(s)) statAdd('mg_battle');
      }
      return r;
    };
    MG._p17 = 1; return true;
  };
  if (!tryHook()) {
    const hookBoot = () => {
      if (typeof boot !== 'function' || boot._p17) return false;
      const _boot = boot;
      boot = async function () { await _boot(); tryHook(); hookBoardBattle(); };
      boot._p17 = 1; return true;
    };
    if (!hookBoot()) document.addEventListener('DOMContentLoaded', hookBoot);
  } else hookBoardBattle();
  function hookBoardBattle() {
    if (typeof BattleUI !== 'undefined' && BattleUI.settle && !BattleUI._p17) {
      const _s = BattleUI.settle.bind(BattleUI);
      BattleUI.settle = function (result, opt) { const r = _s(result, opt); if (result === 'win') statAdd('mg_battle'); return r; };
      BattleUI._p17 = 1;
    }
    if (typeof BG !== 'undefined' && BG.settle && !BG._p17) {
      const _s = BG.settle.bind(BG);
      BG.settle = function (result, opt) {
        const r = _s(result, opt);
        if (result === 'win') {
          const g = (opt && opt.game) || '';
          if (/chess/.test(g)) statAdd('mg_chess');
          else if (/nardy/.test(g)) statAdd('mg_nardy');
          else if (/rps/.test(g)) statAdd('mg_rps');
        }
        return r;
      };
      BG._p17 = 1;
    }
  }
})();

// ---------- ach rewards beyond 25c ----------
(function wrapAch() {
  const _t = achTick;
  achTick = function () {
    const before = Object.assign({}, G.ach || {});
    _t();
    for (const a of ACH) {
      if (a.rw && G.ach && G.ach[a.id] && !before[a.id]) {
        const extra = Math.max(0, (a.rw | 0) - 25);
        if (extra) { G.coins = (G.coins || 0) + extra; UI.toast && UI.toast('+' + extra + ' ¢', 'gold'); }
      }
    }
  };
})();

// ---------- UI: journal dailies, stats, menu ach, craft repair hint ----------
(function wrapUI() {
  const style = document.createElement('style');
  style.textContent = `
    .dchos{display:flex;flex-direction:column;gap:.6em;padding:.4em .2em 1em}
    .dopt{text-align:left;background:rgba(20,16,12,.5);border:1px solid rgba(230,210,170,.2);color:#e8dcc0;padding:.7em .9em;border-radius:8px;cursor:pointer}
    .dopt:hover,.dopt:focus{border-color:#e8c060;background:rgba(40,30,16,.7)}
    .dopt b{display:block;font-size:1.05em;margin-bottom:.2em}
    .dopt small{opacity:.8}
    .dwarn{color:#e8a070;font-size:.85em;margin:.4em 0 0}
    .hcnote{color:#e07060;font-weight:600}
    .statrow{display:flex;align-items:center;justify-content:space-between;gap:.6em;padding:.35em 0;border-bottom:1px solid rgba(230,210,170,.12)}
    .statrow b{min-width:7em}
    .coldchip{position:absolute;left:50%;transform:translateX(-50%);bottom:4.6em;background:rgba(20,30,50,.72);color:#c8e0ff;padding:.15em .6em;border-radius:8px;font-size:12px;pointer-events:none;z-index:5}
    #fuelchip, .coldchip{pointer-events:none}
    body.hud-off #toasts, body.dialog-open #toasts{visibility:hidden}
  `;
  document.head.appendChild(style);

  const _rj = UI.renderJournal.bind(UI);
  UI.renderJournal = function () {
    const root = UI.root;
    if (root && !root.querySelector('[data-jt="daily"]')) {
      const tabs = UI.$('#journal .tabs');
      if (tabs) {
        const t = document.createElement('div'); t.className = 'tab'; t.dataset.jt = 'daily'; t.setAttribute('data-t', 'dailyTab'); t.textContent = T('dailyTab');
        tabs.appendChild(t); t.onclick = () => { UI.jtab = 'daily'; UI.renderJournal(); };
      }
    }
    if (UI.jtab === 'daily') {
      packEnsureDailies(); packLoginTick();
      const b = UI.$('#journal .pbody');
      UI.root.querySelectorAll('[data-jt]').forEach(t => t.classList.toggle('on', t.dataset.jt === 'daily'));
      const st = (G.login && G.login.streak) || 1;
      const rows = (G.dailies.qs || []).map(q => {
        const ok = q.done ? ' ✔' : '';
        return `<div class="q"><div class="qi">★</div><div class="qt"><b>${T('dq_' + q.id)}${ok}</b><small>${Math.min(q.prog || 0, q.n)}/${q.n} · ${T('dailyRew')} ${q.coins} ¢</small></div></div>`;
      }).join('') || `<p>${T('dailyEmpty')}</p>`;
      b.innerHTML = `<div class="q story"><div class="qi">★</div><div class="qt"><b>${T('streakTitle')}</b><small>${T('streakDay')} ${st}</small></div></div>` + rows;
      return;
    }
    _rj();
  };

  UI.renderStats = function () {
    packInitRun();
    let m = document.getElementById('m-stats');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal'; m.id = 'm-stats';
      m.innerHTML = `<div class="panel" id="statsp"><div class="ph"><span data-t="statsTitle">${T('statsTitle')}</span><span class="x" data-close>${(typeof SVG !== 'undefined' && SVG.close) || '×'}</span></div><div class="pbody"></div></div>`;
      (UI.root || document.body).appendChild(m);
      m.querySelector('.x').onclick = () => UI.closePanel();
    }
    const a = G.alloc, pts = G.statPts || 0;
    const row = (k, lab) => `<div class="statrow"><b>${T(lab)}</b><span>+${a[k] || 0}</span><button class="btn sm ${pts ? 'pri' : ''}" data-st="${k}">${T('statSpend')}</button></div>`;
    m.querySelector('.pbody').innerHTML = `<p>${T('rank')} ${G.level || 1} · XP ${Math.round(G.xp || 0)}/${typeof xpNeed === 'function' ? xpNeed(G.level || 1) : 100}<br>${T('statsPts')}: <b>${pts}</b></p>` +
      row('hp', 'statHp') + row('stam', 'statStam') + row('dmg', 'statDmg') + row('carry', 'statCarry');
    m.querySelectorAll('[data-st]').forEach(btn => btn.onclick = () => packSpendStat(btn.dataset.st));
  };

  const _open = UI.openModal ? UI.openModal.bind(UI) : null;
  const _toggle = UI.toggle.bind(UI);
  UI.toggle = function (name) {
    if (name === 'stats') {
      if (G.uiOpen === 'stats') { UI.closePanel(); return; }
      UI.renderStats();
      const m = document.getElementById('m-stats');
      if (m) {
        UI.root && UI.root.querySelectorAll('.modal').forEach(el => el.classList.remove('open'));
        m.classList.add('open');
      }
      G.uiOpen = 'stats';
      if (typeof PLATFORM !== 'undefined') PLATFORM.gameplayStop();
      if (typeof UI.syncChrome === 'function') UI.syncChrome();
      ev('open'); return;
    }
    _toggle(name);
  };
  const _close = UI.closePanel.bind(UI);
  UI.closePanel = function () {
    const st = document.getElementById('m-stats'); if (st) st.classList.remove('open');
    _close();
  };
  const _rp = UI.renderPanel.bind(UI);
  UI.renderPanel = function (n) { if (n === 'stats') { UI.renderStats(); return; } _rp(n); };

  const _menu = UI.openMenu.bind(UI);
  UI.openMenu = function () {
    _menu();
    const mb = UI.$('#menu .mb');
    if (mb && !mb.querySelector('#mn-stats')) {
      const b1 = document.createElement('button'); b1.className = 'btn'; b1.id = 'mn-stats'; b1.textContent = T('statsTitle');
      b1.onclick = () => { ev('click'); UI.$('#menu').classList.remove('open'); document.body.classList.remove('hud-off'); UI.toggle('stats'); };
      const b2 = document.createElement('button'); b2.className = 'btn'; b2.id = 'mn-ach'; b2.textContent = T('achTab');
      b2.onclick = () => { ev('click'); UI.$('#menu').classList.remove('open'); document.body.classList.remove('hud-off'); UI.jtab = 'ach'; UI.toggle('journal'); };
      mb.appendChild(b1); mb.appendChild(b2);
    } else {
      const b1 = UI.$('#mn-stats'), b2 = UI.$('#mn-ach');
      if (b1) b1.textContent = T('statsTitle');
      if (b2) b2.textContent = T('achTab');
    }
  };

  const _frame = UI.frame.bind(UI);
  UI.frame = function () {
    _frame();
    let chip = document.getElementById('coldchip');
    if ((G.cold || 0) > 0.35 && G.started && !G.uiOpen) {
      if (!chip) { chip = document.createElement('div'); chip.id = 'coldchip'; chip.className = 'coldchip'; document.getElementById('hud').appendChild(chip); }
      chip.textContent = '❄ ' + Math.round((G.cold || 0) * 100) + '%';
      chip.style.display = '';
    } else if (chip) chip.style.display = 'none';
  };
})();

// ---------- clock snow icon ----------
(function wrapClock() {
  // ui.js already picks rain/fog/storm; we poke UI._night when snowy in packTick
})();


(function wrapTraderRare() {
  if (typeof traderState !== 'function') return;
  const _ts = traderState;
  traderState = function (e) {
    const s = _ts(e);
    if (e && e.rareOk && s && s.stock && !s._rare) {
      s._rare = 1;
      const rares = ['goldrifle', 'heavyarmor', 'magicbow', 'staff', 'magicsword', 'magecloak', 'flashlight', 'medkit', 'ammoRD', 'rifle', 'armor'].filter(id => ITEMS[id] && !s.stock.includes(id));
      const r = R.make(((e.id || 'm').length * 997 + (G.day || 1) * 131) | 0);
      let n = 2 + (r() < 0.5 ? 1 : 0);
      while (n-- && rares.length) {
        const i = (r() * rares.length) | 0;
        s.stock.push(rares.splice(i, 1)[0]);
      }
    }
    return s;
  };
})();

(function wrapStartDiff() {
  if (!UI || typeof UI.startGame !== 'function') return;
  const _sg = UI.startGame.bind(UI);
  UI.startGame = function () {
    _sg();
    const skip = RECORD || (typeof TESTZONE !== 'undefined' && TESTZONE) || /[?&]diff=/.test(location.search);
    if (skip) {
      G.diffPicked = 1;
      const d = ((/[?&]diff=(easy|normal|hardcore)/.exec(location.search) || [])[1]);
      if (d) G.diff = d;
      else if (!G.diff) G.diff = 'normal';
      return;
    }
    if (G.uiOpen === 'gender') return;
    if (!G.diffPicked) packOpenDiff();
  };
})();

// ---------- testzone shortcuts (never without the flag) ----------
(function wrapTz() {
  const flag = typeof TESTZONE !== 'undefined' && TESTZONE;
  if (!flag) return;
  const q = location.search;
  const wx = ((/[?&]wx=(rain|fog|storm|snow|clear)/.exec(q) || [])[1]);
  if (wx) G.wxForce = wx;
  const tm = /[?&](time=night|night)\b/.test(q);
  const feat = ((/[?&](?:pack|feat)=([a-z,]+)/.exec(q) || [])[1] || '');
  const feats = feat.split(',').filter(Boolean);
  const _boot = typeof setupTestZone === 'function' ? setupTestZone : null;
  setupTestZone = function () {
    if (_boot) _boot();
    if (tm) G.time = 22 * 60 + 10;
    const p = G.player, x = p ? p.x : 0, y = p ? p.y : 0;
    const give = (id, n) => { if (ITEMS[id]) invAdd(id, n || 1); };
    if (feats.includes('craft') || feats.includes('base') || !feats.length) {
      give('rag', 8); give('scrap', 16); give('tape', 8); give('matches', 4); give('newspaper', 4);
      give('battery', 2); give('ammo', 30); give('flashlight', 1); give('torch', 1); give('repair', 2);
      give('barricade', 2); give('turretkit', 1); give('bedkit', 1); give('chestkit', 1); give('rod', 1);
      if (G.base) G.base.up.bench = 1;
    }
    if (feats.includes('stats')) { G.level = Math.max(G.level || 1, 4); G.statPts = Math.max(G.statPts || 0, 4); applyVitals(); }
    if (feats.includes('daily')) { packEnsureDailies(); packLoginTick(); }
    if (feats.includes('event') && p) {
      G.wEv = G.wEv || [];
      G.wEv.push({ id: 'tz_caravan', kind: 'caravan', x: x + 80, y: y + 20, day: G.day, looted: 0, seen: 0 });
      G.wEv.push({ id: 'tz_ambush', kind: 'ambush', x: x + 140, y: y, day: G.day, ambush: 0, seen: 0 });
      G.wEv.push({ id: 'tz_merch', kind: 'merchant', x: x + 40, y: y + 60, day: G.day, spawned: 0, seen: 0 });
      G._evDay = G.day; G._tzEvents = 1;
    }
    if (feats.includes('raid') && typeof packStartRaid === 'function') { G.day = Math.max(G.day, 2); G.time = 22 * 60; G._raidDay = 0; packStartRaid(); }
    if (feats.includes('diff')) G.diff = ((/[?&]diff=(easy|normal|hardcore)/.exec(q) || [])[1]) || 'hardcore';
    if (typeof UI.refresh === 'function') UI.refresh();
  };
})();

// query ?diff= on first boot without gender skip still respected in gender hook
(function bootDiffQuery() {
  const d = ((/[?&]diff=(easy|normal|hardcore)/.exec(location.search) || [])[1]);
  if (d) { G.diff = d; G.diffPicked = 1; }
})();

// evict raid/event ents from interiors (belt and suspenders)
(function wrapEvict() {
  if (typeof evictIndoorRides !== 'function') return;
  const _e = evictIndoorRides;
  evictIndoorRides = function () {
    _e();
    if (G.scene === WORLD) return;
    G.ents = (G.ents || []).filter(e => {
      if (e === G.player) return true;
      if (e.raid || (e.id && String(e.id).indexOf('raid') === 0)) return false;
      if (e.id && String(e.id).indexOf('we') === 0) return false;
      if (e.id && String(e.id).indexOf('tz_') === 0 && e.kind === 'ride') return false;
      return true;
    });
  };
})();
