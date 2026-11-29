'use strict';
// ===== Player: movement, held items, combat =====
function boxFree(x, y) { for (const [dx, dy] of [[-4, -2], [4, -2], [-4, 2], [4, 2], [0, -2], [0, 2]]) if (solidAt(x + dx, y + dy)) return false; return true; }
function moveEnt(e, dx, dy) { let m = 0; if (boxFree(e.x + dx, e.y)) { e.x += dx; m += Math.abs(dx); } if (boxFree(e.x, e.y + dy)) { e.y += dy; m += Math.abs(dy); } return m; }
function faceTo(e, dx, dy) { if (Math.abs(dx) > Math.abs(dy) * 0.9) { e.dir = 'side'; e.flip = dx < 0; } else e.dir = dy > 0 ? 'down' : 'up'; if (CHARS[e.key].type !== 'h' && Math.abs(dx) > 0.01) e.flip = dx < 0; }
function surfaceAt(x, y) { if (G.scene.kind === 'house') return 'wood'; if (G.scene.kind === 'cave') return 'dirt'; const d = roadDist(x, y); if (d < ROAD_HW) return waterRaw(x, y) > 0 ? 'wood' : 'road'; return 'grass'; }
function updatePlayer(dt, inp) {
  const p = G.player; if (G.dead) { p.deadT = (p.deadT || 0) + dt; return; }
  if (G.dialog || G.uiOpen) inp = { x: 0, y: 0 };
  let ix = inp.x, iy = inp.y; const len = Math.hypot(ix, iy);
  if (p.attackT > 0) { p.attackT -= dt; if (p.attackT < 1e-4) p.attackT = 0; }
  if (G.fishing) { updateFishing(dt); if (len > 0.3) G.fishing = null; else { p.anim = 'idle'; return; } }
  const slow = G.food <= 0 ? 0.8 : 1, sp = (inp.run ? 92 : 56) * slow * (1 + sk('s_move') * 0.08);
  if (len > 0.15) {
    ix /= Math.max(1, len); iy /= Math.max(1, len); const k = Math.min(1, len);
    const m = moveEnt(p, ix * sp * k * dt, iy * sp * k * dt);
    if (p.attackT <= 0) faceTo(p, ix, iy);
    p.anim = p.attackT > 0 ? 'attack' : 'walk'; p.at += dt * (inp.run ? 14 : 11) * k; p.run = !!inp.run && k > 0.6;
    p.stepAcc = (p.stepAcc || 0) + m; if (p.stepAcc > (inp.run ? 15 : 12)) { p.stepAcc = 0; const s = surfaceAt(p.x, p.y); ev('step', p.x, p.y, { surf: s, run: inp.run }); if (inp.run && s !== 'wood') dust(p.x, p.y); }
  } else { p.anim = p.attackT > 0 ? 'attack' : 'idle'; p.at += dt * 2.5; p.run = false; }
  if (p.attackT > 0) p.atkP = 1 - p.attackT / p.atkDur;
  // pick up drops
  for (let i = G.ents.length - 1; i >= 0; i--) { const e = G.ents[i]; if (e.kind !== 'drop' || e.age < 0.5) continue; if (Math.hypot(e.x - p.x, e.y - p.y) < 16) { if (invAdd(e.item, e.n)) { G.ents.splice(i, 1); ev('pickup', e.x, e.y); UI.toast('+' + (e.n > 1 ? e.n + ' ' : '') + NM(ITEMS[e.item]), 'r' + ITEMS[e.item].r); UI.refresh(); } else e.age = -2; } }
}
const ATKDUR = { fist: 0.36, bat: 0.5, spikebat: 0.5, pistol: 0.36, rifle: 0.6, goldrifle: 0.6, rod: 0.5, wateringcan: 0.8, feed: 0.6, medkit: 0.8 };
function startAction(w) { const p = G.player; p.atkItem = w; p.atkDur = ATKDUR[w] || 0.4; p.attackT = p.atkDur; p.atkP = 0; p.anim = 'attack'; }
function muzzlePos(p) { const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0; if (p.dir === 'side') return [p.x + fx * 16, p.y - 16]; if (p.dir === 'down') return [p.x + 7, p.y - 6]; return [p.x + 4, p.y - 26]; }
function fireShot(id, dmg, aim) {
  const p = G.player, am = ammoFor(id); const save = sk('f_ammo') * 0.15; if (Math.random() >= save && !invTake(am, 1)) { ev('click'); UI.toast(T('noAmmo'), 'red'); return false; } ev('shot', p.x, p.y); G.flash = 0.06;
  const [mx, my] = muzzlePos(p); const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0;
  let tx = mx + fx * 200, ty = my + fy * 200; const tgt = aim && !aim.dead ? aim : null; if (tgt) { tx = tgt.x + (Math.random() - 0.5) * 4; ty = tgt.y - 10 + (Math.random() - 0.5) * 4; }
  G.parts.push({ k: 'tracer', x: mx, y: my, x2: tx, y2: ty, life: 0.07, max: 0.07 }); G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.06, max: 0.06 });
  G.parts.push({ k: 'shell', x: p.x + (p.flip ? 3 : -3), y: p.y - 15, vx: (p.flip ? 1 : -1) * (20 + Math.random() * 16), vy: -50 - Math.random() * 20, gy: p.y + 2 + Math.random() * 3, life: 1.2, max: 1.2 });
  if (tgt) hurtEnemy(tgt, dmg, p); UI.refresh(); return true;
}
function findTarget(range, anyDir) {
  const p = G.player, fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0; let best = null, bd = 1e9;
  for (const e of G.ents) { if (e.kind !== 'enemy' || e.dead) continue; const dx = e.x - p.x, dy = (e.y - 4) - (p.y - 4), d = Math.hypot(dx, dy); if (d > range) continue; if (!anyDir) { const dot = (dx * fx + dy * fy) / (d || 1); if (dot < (range > 40 ? 0.5 : 0.05) && d > 14) continue; } if (d < bd) { bd = d; best = e; } }
  return best;
}
function useConsumable(id) {
  const it = ITEMS[id]; if (!invTake(id, 1)) return; if (it.food) G.food = Math.min(100, G.food + it.food); if (it.hp) G.hp = Math.min(G.maxHp, G.hp + it.hp);
  ev(it.food ? 'pickup' : 'heal'); UI.toast(NM(it) + (it.food ? '  🍖+' + it.food : '') + (it.hp ? '  ❤+' + it.hp : ''), 'green'); UI.refresh(); saveSoon();
}
function playerAttack(aimX, aimY) {
  const p = G.player; if (G.fishing && !G.dead && !G.uiOpen) { fishStrike(); return; } if (G.dead || p.attackT > 0 || G.dialog || G.uiOpen) return;
  const id = heldId(), w = heldItem(), it = id && ITEMS[id];
  if (aimX !== undefined) faceTo(p, aimX - p.x, aimY - (p.y - 12));
  // consumables in hand: eat / heal
  if (it && !it.w && (it.food || (it.hp && id !== 'medkit'))) { useConsumable(id); return; }
  if (id === 'trap') { placeTrap(); return; }
  // tools used on their target go through the interaction (fishing spot / garden / animals)
  const ni = nearestInteract();
  if (ni && ((w === 'rod' && ni.k === 'fish') || (w === 'wateringcan' && ni.k === 'garden') || (w === 'feed' && ni.k === 'pet'))) { interact(); return; }
  if (w === 'rod') { if (!ni || ni.k !== 'fish') { UI.toast(LANG === 'ru' ? 'Подойди к воде' : 'Walk up to water', ''); } startAction('rod'); ev('cast', p.x, p.y); return; }
  const wd = WEAPONS.includes(w) ? (ITEMS[w] ? ITEMS[w].w : { dmg: 6, melee: 1, range: 26 }) : null;
  if (wd && wd.gun && invCount(wd.ammo) <= 0) { UI.toast(T('noAmmo'), 'red'); ev('click'); return; }
  startAction(w);
  if (wd) {
    // guns: the facing cone (any direction on touch); melee: facing first, then anyone in reach, turning to them
    const best = wd.melee ? (findTarget(wd.range + 6, false) || findTarget(wd.range + 6, true)) : (findTarget(wd.range, G.touchMode) || (aimX === undefined ? findTarget(wd.range * 0.6, true) : null));
    if (best) faceTo(p, best.x - p.x, best.y - p.y);
    if (w === 'fist') { ev('swing', p.x, p.y); setTimeout0(0.16, () => { if (best && Math.hypot(best.x - p.x, best.y - p.y) < 28) hurtEnemy(best, 6, p); }); }
    else if (wd.melee) { setTimeout0(0.12, () => ev('swing', p.x, p.y)); setTimeout0(0.26, () => { if (best && !best.dead && Math.hypot(best.x - p.x, best.y - p.y) < wd.range + 12) { hurtEnemy(best, wd.dmg, p); if ((w === 'bat' || w === 'spikebat') && sk('f_stun') && Math.random() < sk('f_stun') * 0.25) { best.stun = 1.1 + sk('f_stun') * 0.4; G.floats.push({ x: best.x, y: best.y - 28, txt: T('skStun'), col: '#c8e0ff', life: 0.8 }); } } }); }
    else if (wd.burst) { for (let k = 0; k < wd.burst; k++) setTimeout0(0.1 + k * 0.17, () => { const t2 = best && !best.dead ? best : findTarget(wd.range, G.touchMode); fireShot(w, wd.dmg, t2); }); }
    else setTimeout0(0.09, () => fireShot(w, wd.dmg, best));
  }
  else if (w === 'medkit') { ev('equip'); setTimeout0(0.55, () => { if (invTake('medkit')) { G.hp = Math.min(G.maxHp, G.hp + ITEMS.medkit.hp); ev('heal'); UI.toast('+' + ITEMS.medkit.hp + ' HP', 'green'); UI.refresh(); } }); }
  else if (w === 'wateringcan') setTimeout0(0.3, () => { ev('water', p.x, p.y); const [mx, my] = muzzlePos(p); for (let i = 0; i < 10; i++) G.parts.push({ k: 'splash', x: mx + (Math.random() - 0.5) * 8, y: my + 10, vx: (Math.random() - 0.5) * 10, vy: 10, life: 0.4, max: 0.4 }); });
  else if (w === 'feed') ev('pickup', p.x, p.y);
}
function hurtEnemy(e, dmg, src) {
  if (e.dead) return; if (src === G.player) { dmg = Math.round(dmg * dmgMul()); if (sk('f_crit') && Math.random() < sk('f_crit') * 0.06) { dmg = Math.round(dmg * 1.5); e._crit = 1; } } e.hp -= dmg; e.hit = 0.18; const dx = e.x - src.x, dy = e.y - src.y, d = Math.hypot(dx, dy) || 1; moveEnt(e, dx / d * 6, dy / d * 6);
  e.aggroed = true; if (e.state === 'idle' || e.state === 'return') { e.state = 'chase'; }
  const big = e.def.boss ? 2 : 1; G.floats.push({ x: e.x, y: e.y - charTop(e.key) * 0.9 * big, txt: '-' + dmg, col: '#ffd060', life: 0.9 }); ev(e.def.group === 'animal' ? 'hitAnimal' : 'hit', e.x, e.y); G.shake = Math.max(G.shake, (src && src.kind === 'enemy') ? 0.04 : 0.12);
  for (let i = 0; i < 6; i++) G.parts.push({ k: 'dust', x: e.x + (Math.random() - 0.5) * 8, y: e.y - 8 - Math.random() * 6, vx: (Math.random() - 0.5) * 50 + dx / d * 20, vy: -8 - Math.random() * 28, life: 0.45, max: 0.45 });
  // pack: nearby kin join the fight (against the attacker)
  for (const o of G.ents) if (o !== e && o.kind === 'enemy' && !o.dead && o.def && o.def.group === e.def.group && Math.hypot(o.x - e.x, o.y - e.y) < 140) { o.aggroed = true; o._tgt = src; o._tgtT = 0.4; if (o.state === 'idle') o.state = 'alert', o.alertT = 0.2; }
  if (e.hp <= 0) killEnemy(e, dx / d, src);
}
function killEnemy(e, dirx, src) {
  e.dead = true; e.deadT = 0; e.fall = dirx >= 0 ? 1 : -1; ev('die', e.x, e.y, { key: e.key });
  if (e.id && !e.wave && G.scene === WORLD) G.deaths[e.id] = nowMin();
  const byPlayer = !src || src === G.player || src.kind === 'player';
  if (byPlayer) {
    G.kills++; G.killsTotal++;
    if (e.def.boss) statAdd('bosses'); if (e.elite) { G.coins += Math.round(e.def.coin * (1 + sk('t_loot') * 0.20)); }
    gainXP(e.elite ? 2 * Math.round(e.def.hp / 9) : e.def.boss ? 80 : Math.max(3, Math.round(e.def.hp / 9)));
    if (e.def.boss && Math.random() < antennaChance('boss')) dropItem('antenna', 1, e.x, e.y + 14);
    PLATFORM.submitScore('kills', G.killsTotal);
    const n = Math.round(e.def.coin * (0.7 + Math.random() * 0.6) * (1 + sk('t_loot') * 0.20)); G.parts.push({ k: 'coin', x: e.x, y: e.y - 6, vy: -40, life: 1.4, max: 1.4, val: n }); setTimeout0(0.6, () => { G.coins += n; ev('coin'); UI.refresh(); });
    if (e.def.loot && Math.random() < e.def.lootP) { const l = rollLoot(e.def.loot, Math.random, lootDepth(e.x, e.y)); dropItem(l.id, l.n, e.x + 8, e.y + 2); if (e.def.boss) { const l2 = rollLoot('boss'); dropItem(l2.id, l2.n, e.x - 10, e.y + 6); UI.toast('★ ' + T('boss') + ' — ' + T('looted') + '!', 'r3'); } }
    questEvent('kill', e.def.group);
    if (e.threatNpc) { const n = 8 + Math.round(Math.random() * 7); G.coins += n; ev('coin'); ev('quest'); UI.toast(T('npcThanks') + ' +' + n + ' ¢', 'gold'); }
  }
  checkCleared(); saveSoon();
}
function dropItem(id, n, x, y) { const e = { kind: 'drop', key: null, item: id, n, x, y, age: 0, alpha: 1, ph: Math.random() * 6 }; G.ents.push(e); let k = 0; while (solidAt(e.x, e.y) && k++ < 12) { e.x += (Math.random() - 0.5) * 16; e.y += (Math.random() - 0.5) * 16; } return e; }
function hurtPlayer(dmg, src) {
  if (G.dead || G.invuln > 0) return; const ar = G.armor ? ITEMS[G.armor].armor : 0; dmg = Math.max(1, Math.round(dmg * (1 - ar)));
  if (G.godMode) dmg = Math.min(dmg, Math.max(0, G.hp - 30)); G.hp = Math.max(0, G.hp - dmg); G.hurtT = 0; G.redT = 0.35; G.shake = 0.2; ev('hurt');
  G.floats.push({ x: G.player.x, y: G.player.y - 34, txt: '-' + dmg, col: '#ff5a4a', life: 0.9 }); G.fishing = null;
  if (G.hp <= 0) playerDie();
}
function dust(x, y) { for (let i = 0; i < 3; i++) G.parts.push({ k: 'dust', x: x + (Math.random() - 0.5) * 6, y: y - 1, vx: (Math.random() - 0.5) * 12, vy: -6 - Math.random() * 6, life: 0.5, max: 0.5 }); }
