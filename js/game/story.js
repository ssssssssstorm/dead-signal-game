'use strict';
// ===== Main storyline quest "Dead Signal" / "Мёртвый сигнал" (plot title, not the game name) and the survivor rank =====
// Story: restore the radio signal. 1) find a walkie-talkie  2) two batteries  3) three antenna parts (bandit camps, caves, bosses)
// 4) reach the radio tower and switch it on  5) hold the tower through three waves  6) signal restored (endless play continues).
// Rank: XP from kills and quests; each rank gives +10 max HP and +5% damage.
const STORY = [
  { k: 'radio', have: 'radio', n: 1 }, { k: 'batt', have: 'battery', n: 2 }, { k: 'ant', have: 'antenna', n: 3 },
  { k: 'tower' }, { k: 'defend' }, { k: 'done' },
];
const xpNeed = (lv) => 60 + lv * 45;
function storyInit() { if (!G.story) G.story = { step: 0 }; if (!G.level) { G.level = 1; G.xp = 0; } syncSkillPts(); }
function storyStep() { return STORY[Math.min(G.story.step, STORY.length - 1)]; }
// the tower: a clearing well off the roads, 2-3 road cells away from the start (pure function of the seed)
function towerPos(seed, spawn) {
  const r = R.make((seed ^ 0x5a17) >>> 0);
  for (let k = 0; k < 400; k++) { const a = r() * TAU, d = r.range(1200, 1900 + k * 6), x = spawn[0] + Math.cos(a) * d, y = spawn[1] + Math.sin(a) * d;
    if (roadDist(x, y) > 230 && !villageBlock(x, y, 300) && waterRaw(x, y) < -0.2 && waterRaw(x + 120, y) < -0.15 && waterRaw(x - 120, y) < -0.15 && waterRaw(x, y - 150) < -0.15) return { x: Math.round(x), y: Math.round(y) }; }
  return { x: spawn[0] + 2400, y: spawn[1] + 900 };
}
function gainXP(n) {
  G.xp = (G.xp || 0) + n; let up = false; while (G.xp >= xpNeed(G.level)) { G.xp -= xpNeed(G.level); G.level++; G.skillPts = (G.skillPts || 0) + 1; up = true; }
  if (up) { applyVitals(); G.hp = Math.min(G.maxHp, G.hp + 30); ev('quest'); UI.toast('★ ' + T('rankUp') + ' ' + G.level + ' · +10 HP · +5% ' + T('dmgW') + ' · +1 ' + T('skillPt'), 'gold'); G.flash = 0.2; }
  UI.refresh(); saveSoon();
}
function dmgMul() { return 1 + ((G.level || 1) - 1) * 0.05 + sk('f_dmg') * 0.08; }
function storyTick() {
  const S = G.story; if (!S) return; const st = storyStep();
  if (!S.intro && G.t > 6) { S.intro = 1; setTimeout0(0.1, () => UI.dialog('📡 ' + T('st_title'), T('st_intro'), [{ t: T('st_go'), f: () => {} }], 'player')); return; }
  if (st.have && invCount(st.have) >= st.n) { S.step++; ev('quest'); const nx = storyStep(); UI.toast('📡 ' + T('st_' + st.k + '_ok') + (nx.k !== 'done' ? ' → ' + T('st_' + nx.k) : ''), 'gold'); gainXP(40); UI.refresh(); saveSoon(); storyTick(); return; }
  if (st.k === 'defend') defendTick();
  if (!S.lairSeen && G.player && G.scene === WORLD) {
    const h = typeof nearestHuntSite === 'function' ? nearestHuntSite(G.player.x, G.player.y, 5000) : null;
    if (h && Math.hypot(h.x - G.player.x, h.y - G.player.y) < 220) { S.lairSeen = 1; ev('quest'); UI.toast('☠ ' + T('st_lair_ok'), 'gold'); UI.refresh(); saveSoon(); }
  }
}
// tower interaction
function towerInteract() {
  const S = G.story, st = storyStep();
  if (st.k === 'done') { UI.toast(T('st_done_t'), 'gold'); return; }
  if (st.k === 'defend') { UI.toast(T('st_defend'), 'red'); return; }
  if (st.k !== 'tower') { const need = []; if (invCount('radio') < 1) need.push(NM(ITEMS.radio)); if (invCount('battery') < 2) need.push(NM(ITEMS.battery) + ' ×' + (2 - invCount('battery'))); if (invCount('antenna') < 3) need.push(NM(ITEMS.antenna) + ' ×' + (3 - invCount('antenna'))); UI.toast(T('st_need') + ': ' + need.join(', '), ''); ev('deny'); return; }
  invTake('radio', 1); invTake('battery', 2); invTake('antenna', 3); S.step++; S.wave = 0; S.waveT = 2; S.waveIds = []; G.time = Math.max(G.time, 20 * 60); ev('quest'); G.shake = 0.4;
  UI.toast('📡 ' + T('st_tower_ok'), 'gold'); UI.refresh(); saveSoon();
}
function defendTick() {
  const S = G.story, p = G.player, t = WG.tower; if (G.scene !== WORLD || G.dead) return;
  if (Math.hypot(p.x - t.x, p.y - t.y) > 900) { S.step = 3; for (const id of ['radio']) invAdd(id, 1); invAdd('battery', 2); invAdd('antenna', 3); UI.toast(T('st_fled'), 'red'); return; }
  const wv = G.ents.filter(e => S.waveIds.includes(e.id) && !e.dead), alive = wv.length; for (const e of wv) { e.aggroed = true; if (e.state === 'idle' || e.state === 'return') e.state = 'chase';
    // Unstick only if the body is truly wedged. Never teleport a boss (or anyone near the player) off-screen —
    // the old distance-to-player test fired when a slow boss was circling or the player was kiting.
    const posD = (e._px != null) ? Math.hypot(e.x - e._px, e.y - e._py) : 99;
    e._px = e.x; e._py = e.y;
    const nearP = Math.hypot(e.x - p.x, e.y - p.y) < 150;
    const boss = !!(e.def && e.def.boss);
    const wedged = posD < 5 && !nearP && !boss && !boxFree(e.x, e.y);
    e._wstk = wedged ? (e._wstk || 0) + 1 : 0;
    if (e._wstk >= 8) {
      e._wstk = 0;
      const before = { x: e.x, y: e.y };
      nudgeTowardOpen(e, { x: t.x, y: t.y }, 48);
      if (Math.hypot(e.x - before.x, e.y - before.y) < 4) nudgeToFree(e, { x: t.x, y: t.y });
      if (Math.hypot(e.x - before.x, e.y - before.y) > 56) { e.x = before.x; e.y = before.y; }
    }
  }
  if (S.wave > 0 && alive > 0) return; S.waveT -= 0.5; if (S.waveT > 0) return;
  if (S.wave >= 3) { S.step++; G.coins += 400; gainXP(300); ev('quest'); G.flash = 0.6; UI.toast('📡 ' + T('st_win'), 'gold'); setTimeout0(1.2, () => UI.dialog(T('st_win_title'), T('st_win_text'), [{ t: T('close'), f: () => {} }], 'player')); PLATFORM.submitScore('kills', G.killsTotal); saveNow(true); return; }
  S.wave++; S.waveT = 6; if (S.wave > 1) { dropItem('ammo', 12, t.x + 30, t.y + 24); dropItem('bandage', 1, t.x + 18, t.y + 30); } S.waveIds = []; let comp = [['zombie', 'zombie', 'zombie'], ['zombie', 'mutdog', 'zombie', 'mutdog'], ['zombie', 'boss', 'zombie']][S.wave - 1];
  if (G.diff === 'hard') { const more = comp.filter(k => k !== 'boss'); comp = comp.concat(more).slice(0, (typeof MOBILE !== 'undefined' && MOBILE) ? 8 : 10); }   // Hard: twice the wave (bosses are not doubled), capped for phones
  comp.forEach((key, k) => { const a = k / comp.length * TAU + Math.random() * 0.5; let x = t.x + Math.cos(a) * 330, y = t.y + Math.sin(a) * 240; for (let s = 0; s < 10 && !boxFree(x, y); s++) { x = (x + t.x) / 2; y = (y + t.y) / 2; }
    const e = spawnEnt({ key, kind: 'enemy', x, y, id: 'wave' + S.wave + '_' + k, wave: 1 }); e.aggroed = true; e.state = 'chase'; S.waveIds.push(e.id); });
  ev('roar', t.x, t.y, { key: 'boss' }); UI.toast('⚠ ' + T('st_wave') + ' ' + S.wave + '/3', 'red');
}
function storyTarget() {
  const st = G.story && storyStep(); if (!st || st.k === 'done') return null;
  if (st.k === 'tower' || st.k === 'defend') return { x: WG.tower.x, y: WG.tower.y, story: 1 };
  if (st.k === 'ant') { const p = G.player; const s = sitesNear(p.x, p.y, 2600).filter(s => (s.type === 'camp' || s.type === 'cave' || s.type === 'lair') && !lootedRecently(s.id + (s.type === 'camp' ? 'cr' : 'ch'))).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; if (s) return { x: s.x, y: s.y, story: 1 }; }
  return null;
}
// antenna parts: guaranteed from bosses, often in bandit-camp and cave chests while the story needs them
function antennaChance(table) { const st = G.story && G.story.step; if (st === undefined || st > 2 || invCount('antenna') >= 3) return 0; return table === 'boss' ? 1 : table === 'camp' ? 0.7 : table === 'cave' ? 0.45 : table === 'human' ? 0.2 : 0; }
// objectives list: the story line pinned on top
function storyLi() { const S = G.story; if (!S) return '';
  const hunt = S.lairSeen ? '' : `<li class="story"><span class="cb">☠</span><span>${T('st_lair')}</span><span class="pr"></span></li>`;
  if (S.step >= 5) return hunt; const st = storyStep();
  const pr = st.have ? Math.min(invCount(st.have), st.n) + '/' + st.n : st.k === 'defend' ? (S.wave || 0) + '/3' : '';
  return hunt + `<li class="story"><span class="cb">📡</span><span>${T('st_' + st.k)}</span><span class="pr">${pr}</span></li>`; }
// journal: the whole story line with ticks
function storyCard() { const S = G.story; if (!S) return ''; const rows = STORY.slice(0, 5).map((st, i) => { const done = S.step > i, cur = S.step === i;
    const pr = st.have && !done ? ' ' + Math.min(invCount(st.have), st.n) + '/' + st.n : '';
    return `<div style="opacity:${done ? 0.55 : cur ? 1 : 0.4}">${done ? '✔' : cur ? '▶' : '·'} ${T('st_' + st.k)}${pr}</div>`; }).join('');
  return `<div class="q story"><div class="qi">📡</div><div class="qt"><b>${T('st_title')}${S.step >= 5 ? ' ✔' : ''}</b><small>${rows}</small></div><div class="rw">${T('rank')} ${G.level || 1}</div></div>`; }
