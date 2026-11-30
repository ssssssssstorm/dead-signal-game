'use strict';
// ===== AI: enemies (idle/wander -> alert -> chase -> attack, flee, leash/return), pets and NPCs =====
// steering: walk toward a goal; when blocked try rotated headings and keep the one that works for a moment
function steer(e, tx, ty, sp, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1; let a = Math.atan2(dy, dx); const k = sp * dt;
  if (e.steerT > 0) { e.steerT -= dt; a += e.steerA; }
  let m = moveEnt(e, Math.cos(a) * k, Math.sin(a) * k);
  if (m < k * 0.3) {
    for (const off of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1, 1.57, -1.57]) {
      const b = Math.atan2(dy, dx) + off; const t = moveEnt(e, Math.cos(b) * k, Math.sin(b) * k);
      if (t > m) { m = t; a = b; }
      if (t > k * 0.5) { e.steerA = off; e.steerT = 0.55; break; }
    }
  }
  faceTo(e, Math.cos(a), Math.sin(a)); return m;
}
function updateEnt(e, dt) {
  if (e.kind === 'player') return;
  if (e.kind === 'drop') { e.age += dt; return; }
  const def = CHARS[e.key];
  if (G.uiOpen && G.uiOpen !== 'menu' && !e.dead) { e.at += dt * 2.2; if (e.anim === 'attack') e.anim = 'idle'; return; }
  if (e.hit > 0) e.hit -= dt;
  if (e.dead) { e.deadT += dt; e.alpha = clamp(1 - (e.deadT - 9) / 1.2, 0, 1); return; }
  const p = G.player;
  if (e.kind === 'enemy') { updateEnemy(e, dt, def, p); return; }
  if (e.kind === 'npc' || e.kind === 'pet') { updateAlly(e, dt, p); return; }
  wander(e, dt, e.sp || 12);
}
function wander(e, dt, sp) {
  e.wt -= dt;
  if (e.wt <= 0) { e.wt = 2 + Math.random() * 4; if (Math.random() < 0.55 && e.wander) { const a = Math.random() * TAU, rr = Math.random() * e.wander; e.tx = e.hx + Math.cos(a) * rr; e.ty = e.hy + Math.sin(a) * rr * 0.7; } else { e.tx = e.x; e.ty = e.y; } if (e.pen) { e.tx = clamp(e.tx, e.pen.x, e.pen.x + e.pen.w); e.ty = clamp(e.ty, e.pen.y, e.pen.y + e.pen.h); } }
  const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
  if (d > 2) { const k = sp * dt; const m = moveEnt(e, dx / d * k, dy / d * k); if (m < k * 0.2) { e.tx = e.x; e.ty = e.y; } faceTo(e, dx, dy); e.anim = 'walk'; e.at += dt * 6; }
  else { e.anim = 'idle'; e.at += dt * 2.2; }
}
function isAlly(e) { return !!(e && !e.dead && !e.down && (e.kind === 'npc' || (e.kind === 'pet' && e.key !== 'cow'))); }
function isFoe(a, b) {
  // bandits, animals and monsters fight each other and will also go after civilians, traders and pets
  if (!a || !b || a === b || a.dead || b.dead || a.down || b.down) return false;
  if (a.wave || b.wave) return false;
  if (a.kind === 'enemy' && isAlly(b)) return true;
  if (b.kind === 'enemy' && isAlly(a)) return true;
  if (a.kind !== 'enemy' || b.kind !== 'enemy') return false;
  const ga = a.def && a.def.group, gb = b.def && b.def.group;
  return !!(ga && gb && ga !== gb);
}
function pickHostile(e, sense) {
  const p = G.player;
  if (e.wave || (e.def && e.def.boss)) return (!G.dead && G.invuln <= 0) ? p : null;
  let best = null, bestD = 1e9;
  if (!G.dead && G.invuln <= 0 && p) {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < sense || e.aggroed) { best = p; bestD = d; }
  }
  const R = 240;
  for (const o of G.ents) {
    if (!isFoe(e, o)) continue;
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    const lim = isAlly(o) ? sense : R;
    if (d < lim && d < bestD) { best = o; bestD = d; }
  }
  return best;
}
function updateEnemy(e, dt, def, p) {
  const d0 = e.def, indoor = G.scene !== WORLD, nk = nightK(), sense = d0.aggro * (1 + nk * 0.25) * (G.food <= 0 ? 1.1 : 1);
  e._tgtT = (e._tgtT || 0) - dt;
  if (e._tgtT <= 0 || !e._tgt || e._tgt.dead || e._tgt.down || (e._tgt !== p && e._tgt.kind !== 'player' && !isFoe(e, e._tgt))) {
    e._tgt = pickHostile(e, sense);
    e._tgtT = 0.12 + Math.random() * 0.04;
  }
  const tgt = e._tgt;
  const dx = (tgt || p).x - e.x, dy = (tgt || p).y - e.y, d = Math.hypot(dx, dy), homeD = Math.hypot(e.x - e.hx, e.y - e.hy);
  const vsPlayer = !tgt || tgt === p || tgt.kind === 'player';
  const playerOk = !G.dead && G.invuln <= 0;
  const target = !!tgt;
  if (e.stun > 0) { e.stun -= dt; e.anim = 'idle'; e.at += dt * 2; e.atk = 0; return; }
  e.cd -= dt;
  // mid-attack: play the swing, deal damage once at the hit frame
  if (e.atk > 0) { e.atk -= dt; e.anim = 'attack'; e.at = (1 - e.atk / 0.6) * 4; e.atkP = 1 - e.atk / 0.6;
    if (!e.dealt && e.atk < 0.32) { e.dealt = true; if (tgt && !tgt.dead && !tgt.down && (d < d0.range + 10 || (d0.ranged && d < d0.range + 40))) { const dmg = Math.round(d0.dmg * e.dmgK); if (vsPlayer) { if (playerOk) hurtPlayer(dmg, e); } else if (isAlly(tgt)) hurtAlly(tgt, dmg, e); else hurtEnemy(tgt, dmg, e); } }
    if (d0.ranged && !e.shot && e.atk < 0.35) { e.shot = true; ev('shot', e.x, e.y); const aim = (tgt && !tgt.dead) ? tgt : p; const mx = e.x + (e.flip ? -14 : 14), my = e.y - 16; G.parts.push({ k: 'tracer', x: mx, y: my, x2: aim.x + (Math.random() - 0.5) * 10, y2: aim.y - 12, life: 0.08, max: 0.08 }); G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.06, max: 0.06 }); G.parts.push({ k: 'shell', x: e.x + (e.flip ? 3 : -3), y: e.y - 15, vx: (e.flip ? 1 : -1) * 24, vy: -55, gy: e.y + 3, life: 1.2, max: 1.2 }); }
    return; }
  if (e.charge > 0) { e.charge -= dt; const k = d0.sp * 2.3 * dt; const m = moveEnt(e, e.cvx * k, e.cvy * k); if (d0.boss) { stuckWatch(e, dt, m); clampWalkable(e); } e.anim = 'walk'; e.run = true; e.at += dt * 16; if (tgt && !tgt.dead && !tgt.down && d < 20 && !e.dealt) { e.dealt = true; const dmg = Math.round(d0.dmg * 1.3 * e.dmgK); if (vsPlayer) { if (playerOk) hurtPlayer(dmg, e); } else if (isAlly(tgt)) hurtAlly(tgt, dmg, e); else hurtEnemy(tgt, dmg, e); } if (m < k * 0.3) e.charge = 0; return; }
  if (d0.boss && e.state === 'chase' && vsPlayer && playerOk && bossAI(e, dt, d, dx, dy)) return;
  switch (e.state) {
    case 'idle': {
      if (target) { e.state = 'alert'; e.alertT = 0.35 + Math.random() * 0.25; faceTo(e, dx, dy); ev(d0.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key }); break; }
      if (e.key === 'zombie') wander(e, dt, d0.sp * 0.5); else wander(e, dt, d0.sp * 0.4); break; }
    case 'alert': e.alertT -= dt; e.anim = 'idle'; e.at += dt * 3; faceTo(e, dx, dy); if (e.alertT <= 0) e.state = 'chase'; break;
    case 'flee': { e.fleeT -= dt; const k = d0.sp * 1.1; steer(e, e.x - dx / (d || 1) * 60, e.y - dy / (d || 1) * 60, k, dt); e.anim = 'walk'; e.run = true; e.at += dt * 14; if (e.fleeT <= 0) e.state = d > sense * 1.5 ? 'return' : 'chase'; break; }
    case 'return': { if (target && (vsPlayer ? d < sense * 0.6 : true)) { e.state = 'chase'; break; } const hd = Math.hypot(e.hx - e.x, e.hy - e.y); if (hd < 10) { e.state = 'idle'; e.aggroed = false; break; } steer(e, e.hx, e.hy, d0.sp * 0.8, dt); e.anim = 'walk'; e.at += dt * 8; e.hp = Math.min(e.maxHp, e.hp + dt * 8); break; }
    case 'chase': {
      const leash = indoor ? 1e9 : (e.roamer ? 900 : 560);
      if (!target) { e.state = 'return'; e.aggroed = false; break; }
      if (vsPlayer && !e.wave && !(d0.boss && indoor) && (d > sense * 2.4 || homeD > leash)) { e.state = 'return'; e.aggroed = false; e._tgt = null; break; }
      if (!vsPlayer && (d > 280 || (!indoor && homeD > 560))) { e._tgt = null; e._tgtT = 0; break; }
      if (vsPlayer && d0.group === 'animal' && !d0.pack && e.key !== 'bear' && e.key !== 'tiger' && e.hp < e.maxHp * 0.25 && !e.fled) { e.fled = true; e.state = 'flee'; e.fleeT = 2.5; break; }
      if (d0.charge && e.cd <= 0 && d < 130 && d > 40) { e.charge = 0.7; e.cvx = dx / d; e.cvy = dy / d; e.dealt = false; e.cd = 2.4; faceTo(e, dx, dy); ev('roar', e.x, e.y, { key: e.key }); break; }
      if (e.wp && e.wp.t > 0) { e.wp.t -= dt; const wd = Math.hypot(e.wp.x - e.x, e.wp.y - e.y); const wm = steer(e, e.wp.x, e.wp.y, d0.sp, dt); e.anim = 'walk'; e.at += dt * (6 + d0.sp * 0.12); if (d0.boss) { stuckWatch(e, dt, wm); clampWalkable(e); } if (wd < 12) e.wp = null; break; }
      const ax = tgt.x, ay = tgt.y;
      if (d0.ranged) { // keep distance, strafe while reloading
        if (d < d0.range && e.cd <= 0) { faceTo(e, dx, dy); e.atk = 0.6; e.cd = d0.cd + Math.random() * 0.6; e.dealt = false; e.shot = false; break; }
        if (d < d0.range * 0.45) { steer(e, e.x - dx, e.y - dy, d0.sp * 0.9, dt); e.anim = 'walk'; e.at += dt * 9; faceTo(e, dx, dy); break; }
        if (d < d0.range * 0.95) { e.strafe = e.strafe || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < dt * 0.5) e.strafe *= -1; const m = steer(e, e.x - dy / d * 30 * e.strafe, e.y + dx / d * 30 * e.strafe, d0.sp * 0.5, dt); e.anim = m > 0.1 ? 'walk' : 'idle'; e.at += dt * 7; faceTo(e, dx, dy); break; }
        steer(e, ax, ay, d0.sp, dt); e.anim = 'walk'; e.at += dt * (6 + d0.sp * 0.12); break; }
      if (d < d0.range) { faceTo(e, dx, dy); if (e.cd <= 0) { e.atk = 0.6; e.cd = d0.cd; e.dealt = false; e.shot = false; ev(d0.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key }); } else { e.anim = 'idle'; e.at += dt * 3; } break; }
      // flank a little so packs surround the player instead of queueing
      const fl = d0.pack ? ((hash2(e.hx | 0, e.hy | 0, 4) - 0.5) * 50) : 0; const sm = steer(e, ax - dy / d * fl, ay + dx / d * fl, d0.sp * (e.key === 'zombie' && nk > 0.5 ? 1.25 : 1), dt); e.anim = 'walk'; e.run = d0.sp > 45; e.at += dt * (6 + d0.sp * 0.12); if (d0.boss) { stuckWatch(e, dt, sm); clampWalkable(e); } break; }
  }
  // a chasing boss that is still closing must look like it's walking, not idling in place
  if (d0.boss && e.atk <= 0 && e.busy <= 0 && e.charge <= 0 && e.state === 'chase' && d > d0.range + 4) e.anim = 'walk';
}
// keep enemies from stacking on top of each other
function separate() { const L = G.ents, P = G.player; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.kind !== 'enemy' || a.dead) continue;
    { const dx = a.x - P.x, dy = (a.y - P.y) * 1.4, d = Math.hypot(dx, dy), m = a.def && a.def.boss ? 26 : 13; if (d < m) { const k = (m - d) * 0.35; if (d > 0.01) moveEnt(a, dx / d * k, dy / d * k / 1.4); else moveEnt(a, k, 0); } } for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.kind !== 'enemy' || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 0.01 && d < 12) { const k = (12 - d) * 0.25; moveEnt(a, -dx / d * k, -dy / d * k); moveEnt(b, dx / d * k, dy / d * k); } } } }

function allyMaxHp(e) { return e.talk === 'trader' ? 70 : (e.key === 'dog' ? 40 : e.kind === 'pet' ? 26 : 45); }
function ensureAlly(e) { if (!e.maxHp) { e.maxHp = e.hp = allyMaxHp(e); } }
function allyFighter(e) { return e.talk === 'trader' || e.key === 'dog'; }
function hurtAlly(e, dmg, src) {
  if (!e || e.dead || e.down) return; ensureAlly(e);
  dmg = Math.max(1, Math.round(dmg)); e.hp -= dmg; e.hit = 0.18;
  if (src) { const dx = e.x - src.x, dy = e.y - src.y, d = Math.hypot(dx, dy) || 1; moveEnt(e, dx / d * 5, dy / d * 5); src.threatNpc = 1; e.threat = src; }
  G.floats.push({ x: e.x, y: e.y - 28, txt: '-' + dmg, col: '#e8c070', life: 0.8 }); ev('hit', e.x, e.y);
  for (let i = 0; i < 4; i++) G.parts.push({ k: 'dust', x: e.x + (Math.random() - 0.5) * 8, y: e.y - 4 - Math.random() * 6, vx: (Math.random() - 0.5) * 30, vy: -6 - Math.random() * 16, life: 0.4, max: 0.4 });
  allyReact(e, src);
  if (e.hp <= 0) knockAlly(e, src);
}
function knockAlly(e, src) {
  e.down = true; e.downT = 0; e.hp = 0; e.anim = 'idle'; e.atk = 0; e.stance = null;
  e.fall = src && src.x <= e.x ? 1 : -1;
  ev('die', e.x, e.y, { key: e.key }); G.floats.push({ x: e.x, y: e.y - 30, txt: T('npcDown'), col: '#c8b890', life: 1.4 });
}
function recoverAlly(e) {
  e.down = false; e.downT = 0; e.hp = Math.ceil((e.maxHp || allyMaxHp(e)) * 0.6);
  e.anim = e.sit ? 'sit' : 'idle'; e.state = 'idle'; e.stance = null; e._tgt = null; e.atk = 0;
  if (e.hx != null && Math.hypot(e.x - e.hx, e.y - e.hy) > 90) { e.x = e.hx; e.y = e.hy; e.tx = e.hx; e.ty = e.hy; }
  ev('pickup', e.x, e.y);
}
function allyBark(e, key, evn, evk) {
  if (e.barkT && G.t - e.barkT < 6) return; e.barkT = G.t;
  G.floats.push({ x: e.x, y: e.y - 36, txt: T(key), col: '#ffe8a8', life: 1.5 });
  ev(evn, e.x, e.y, evk ? { key: evk } : undefined);
  if (key === 'npcHelp' && G.player && Math.hypot(G.player.x - e.x, G.player.y - e.y) < 360) UI.toast(T('npcHelp'), '');
}
function allyReact(e, src) {
  if (e.down) return;
  if (src) e._tgt = src;
  if (allyFighter(e)) { e.stance = 'fight'; allyBark(e, e.key === 'dog' ? 'npcBark' : 'npcDefend', e.key === 'dog' ? 'roar' : 'swing', e.key === 'dog' ? 'wolf' : undefined); }
  else { e.stance = 'flee'; allyBark(e, 'npcHelp', 'deny'); }
}
function updateAlly(e, dt, p) {
  ensureAlly(e);
  if (e.hit > 0) e.hit -= dt;
  if (e.down) { e.downT += dt; e.anim = 'idle'; e.at = 0; if (e.downT > 14) recoverAlly(e); return; }
  e._scanT = (e._scanT || 0) - dt;
  if (e._scanT <= 0) {
    e._scanT = 0.25 + Math.random() * 0.08;
    let best = null, bestD = 1e9; const sense = e.key === 'dog' ? 150 : 130;
    for (const o of G.ents) {
      if (o.kind !== 'enemy' || o.dead || o.wave || (o.def && o.def.boss)) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < sense && d < bestD) { best = o; bestD = d; }
    }
    if (best) { e._tgt = best; if (!e.stance) allyReact(e, best); }
    else if (e.stance && (!e._tgt || e._tgt.dead)) { e.stance = null; e._tgt = null; }
  }
  const tgt = e._tgt && !e._tgt.dead ? e._tgt : null;
  if (e.stance === 'flee') {
    const toP = p && !G.dead && Math.hypot(p.x - e.x, p.y - e.y) < 520;
    const tx = toP ? p.x : e.hx, ty = toP ? p.y : e.hy;
    steer(e, tx, ty, (e.sp || 14) * 3.4, dt); e.anim = 'walk'; e.run = true; e.at += dt * 14;
    if (!tgt || Math.hypot(tgt.x - e.x, tgt.y - e.y) > 210) { e.fleeCalm = (e.fleeCalm || 0) + dt; if (e.fleeCalm > 2.2) { e.stance = null; e.fleeCalm = 0; e._tgt = null; } } else e.fleeCalm = 0;
    return;
  }
  if (e.stance === 'fight' && tgt) {
    const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy);
    const range = e.key === 'dog' ? 16 : 18, dmg = e.talk === 'trader' ? 8 : 5, cd0 = e.talk === 'trader' ? 1.05 : 0.85;
    e.cd = (e.cd || 0) - dt;
    if (e.atk > 0) {
      e.atk -= dt; e.atkP = 1 - e.atk / 0.5; e.anim = (e.key === 'dog' || (CHARS[e.key] && CHARS[e.key].attacks !== false)) ? 'attack' : 'walk'; e.at += dt * 10;
      if (!e.dealt && e.atk < 0.22) { e.dealt = true; if (!tgt.dead && d < range + 12) { hurtEnemy(tgt, dmg, e); ev(e.key === 'dog' ? 'roar' : 'swing', e.x, e.y, e.key === 'dog' ? { key: 'wolf' } : undefined); } }
      return;
    }
    if (d < range + 4) { faceTo(e, dx, dy); if (e.cd <= 0) { e.atk = 0.5; e.cd = cd0; e.dealt = false; } else { e.anim = 'idle'; e.at += dt * 3; } return; }
    steer(e, tgt.x, tgt.y, e.key === 'dog' ? 60 : 42, dt); e.anim = 'walk'; e.run = true; e.at += dt * 12; return;
  }
  if (e.anim === 'sit' || !e.wander) { if (e.anim !== 'sit') e.anim = 'idle'; e.at += dt * 2.2; if (e.talk || e.kind === 'pet') { const dx = p.x - e.x, dy = p.y - e.y; if (Math.hypot(dx, dy) < 60 && e.kind === 'npc') faceTo(e, dx, dy); } return; }
  if (e.talk && Math.hypot(p.x - e.x, p.y - e.y) < 50) { faceTo(e, p.x - e.x, p.y - e.y); e.anim = 'idle'; e.at += dt * 2.2; return; }
  wander(e, dt, e.sp || 12);
}
