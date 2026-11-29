'use strict';
// ===== AI: enemies (idle/wander -> alert -> chase -> attack, flee, leash/return), pets and NPCs =====
// steering: walk toward a goal; when blocked try rotated headings and keep the one that works for a moment
function steer(e, tx, ty, sp, dt) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1; let a = Math.atan2(dy, dx); const k = sp * dt;
  if (e.steerT > 0) { e.steerT -= dt; a += e.steerA; }
  let m = moveEnt(e, Math.cos(a) * k, Math.sin(a) * k);
  if (m < k * 0.3) { for (const off of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) { const b = Math.atan2(dy, dx) + off; m = moveEnt(e, Math.cos(b) * k, Math.sin(b) * k); if (m > k * 0.5) { e.steerA = off; e.steerT = 0.5; a = b; break; } } }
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
  // pets & NPCs
  if (e.anim === 'sit' || !e.wander) { if (e.anim !== 'sit') e.anim = 'idle'; e.at += dt * 2.2; if (e.talk || e.kind === 'pet') { const dx = p.x - e.x, dy = p.y - e.y; if (Math.hypot(dx, dy) < 60 && e.kind === 'npc') faceTo(e, dx, dy); } return; }
  if (e.talk && Math.hypot(p.x - e.x, p.y - e.y) < 50) { faceTo(e, p.x - e.x, p.y - e.y); e.anim = 'idle'; e.at += dt * 2.2; return; }
  wander(e, dt, e.sp || 12);
}
function wander(e, dt, sp) {
  e.wt -= dt;
  if (e.wt <= 0) { e.wt = 2 + Math.random() * 4; if (Math.random() < 0.55 && e.wander) { const a = Math.random() * TAU, rr = Math.random() * e.wander; e.tx = e.hx + Math.cos(a) * rr; e.ty = e.hy + Math.sin(a) * rr * 0.7; } else { e.tx = e.x; e.ty = e.y; } if (e.pen) { e.tx = clamp(e.tx, e.pen.x, e.pen.x + e.pen.w); e.ty = clamp(e.ty, e.pen.y, e.pen.y + e.pen.h); } }
  const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.hypot(dx, dy);
  if (d > 2) { const k = sp * dt; const m = moveEnt(e, dx / d * k, dy / d * k); if (m < k * 0.2) { e.tx = e.x; e.ty = e.y; } faceTo(e, dx, dy); e.anim = 'walk'; e.at += dt * 6; }
  else { e.anim = 'idle'; e.at += dt * 2.2; }
}
function isFoe(a, b) {
  // bandits, animals and monsters fight each other; wave spawn and same-group packs do not
  if (!a || !b || a === b || a.dead || b.dead) return false;
  if (a.kind !== 'enemy' || b.kind !== 'enemy') return false;
  if (a.wave || b.wave) return false;
  const ga = a.def && a.def.group, gb = b.def && b.def.group;
  return !!(ga && gb && ga !== gb);
}
function pickHostile(e, sense) {
  const p = G.player;
  if (e.wave) return (!G.dead && G.invuln <= 0) ? p : null;
  let best = null, bestD = 1e9;
  if (!G.dead && G.invuln <= 0 && p) {
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < sense || e.aggroed) { best = p; bestD = d; }
  }
  const R = 240;
  for (const o of G.ents) {
    if (!isFoe(e, o)) continue;
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (d < R && d < bestD) { best = o; bestD = d; }
  }
  return best;
}
function updateEnemy(e, dt, def, p) {
  const d0 = e.def, indoor = G.scene !== WORLD, nk = nightK(), sense = d0.aggro * (1 + nk * 0.25) * (G.food <= 0 ? 1.1 : 1);
  e._tgtT = (e._tgtT || 0) - dt;
  if (e._tgtT <= 0 || !e._tgt || e._tgt.dead || (e._tgt !== p && e._tgt.kind !== 'player' && !isFoe(e, e._tgt))) {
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
    if (!e.dealt && e.atk < 0.32) { e.dealt = true; if (tgt && !tgt.dead && (d < d0.range + 10 || (d0.ranged && d < d0.range + 40))) { const dmg = Math.round(d0.dmg * e.dmgK); if (vsPlayer) { if (playerOk) hurtPlayer(dmg, e); } else hurtEnemy(tgt, dmg, e); } }
    if (d0.ranged && !e.shot && e.atk < 0.35) { e.shot = true; ev('shot', e.x, e.y); const aim = (tgt && !tgt.dead) ? tgt : p; const mx = e.x + (e.flip ? -14 : 14), my = e.y - 16; G.parts.push({ k: 'tracer', x: mx, y: my, x2: aim.x + (Math.random() - 0.5) * 10, y2: aim.y - 12, life: 0.08, max: 0.08 }); G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.06, max: 0.06 }); G.parts.push({ k: 'shell', x: e.x + (e.flip ? 3 : -3), y: e.y - 15, vx: (e.flip ? 1 : -1) * 24, vy: -55, gy: e.y + 3, life: 1.2, max: 1.2 }); }
    return; }
  if (e.charge > 0) { e.charge -= dt; const k = d0.sp * 2.3 * dt; const m = moveEnt(e, e.cvx * k, e.cvy * k); e.anim = 'walk'; e.run = true; e.at += dt * 16; if (tgt && !tgt.dead && d < 20 && !e.dealt) { e.dealt = true; const dmg = Math.round(d0.dmg * 1.3 * e.dmgK); if (vsPlayer) { if (playerOk) hurtPlayer(dmg, e); } else hurtEnemy(tgt, dmg, e); } if (m < k * 0.3) e.charge = 0; return; }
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
      if (vsPlayer && !e.wave && (d > sense * 2.4 || homeD > leash)) { e.state = 'return'; e.aggroed = false; e._tgt = null; break; }
      if (!vsPlayer && d > 280) { e._tgt = null; e._tgtT = 0; break; }
      if (vsPlayer && d0.group === 'animal' && !d0.pack && e.key !== 'bear' && e.key !== 'tiger' && e.hp < e.maxHp * 0.25 && !e.fled) { e.fled = true; e.state = 'flee'; e.fleeT = 2.5; break; }
      if (d0.charge && e.cd <= 0 && d < 130 && d > 40) { e.charge = 0.7; e.cvx = dx / d; e.cvy = dy / d; e.dealt = false; e.cd = 2.4; faceTo(e, dx, dy); ev('roar', e.x, e.y, { key: e.key }); break; }
      const ax = tgt.x, ay = tgt.y;
      if (d0.ranged) { // keep distance, strafe while reloading
        if (d < d0.range && e.cd <= 0) { faceTo(e, dx, dy); e.atk = 0.6; e.cd = d0.cd + Math.random() * 0.6; e.dealt = false; e.shot = false; break; }
        if (d < d0.range * 0.45) { steer(e, e.x - dx, e.y - dy, d0.sp * 0.9, dt); e.anim = 'walk'; e.at += dt * 9; faceTo(e, dx, dy); break; }
        if (d < d0.range * 0.95) { e.strafe = e.strafe || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < dt * 0.5) e.strafe *= -1; const m = steer(e, e.x - dy / d * 30 * e.strafe, e.y + dx / d * 30 * e.strafe, d0.sp * 0.5, dt); e.anim = m > 0.1 ? 'walk' : 'idle'; e.at += dt * 7; faceTo(e, dx, dy); break; }
        steer(e, ax, ay, d0.sp, dt); e.anim = 'walk'; e.at += dt * (6 + d0.sp * 0.12); break; }
      if (d < d0.range) { faceTo(e, dx, dy); if (e.cd <= 0) { e.atk = 0.6; e.cd = d0.cd; e.dealt = false; e.shot = false; ev(d0.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key }); } else { e.anim = 'idle'; e.at += dt * 3; } break; }
      // flank a little so packs surround the player instead of queueing
      const fl = d0.pack ? ((hash2(e.hx | 0, e.hy | 0, 4) - 0.5) * 50) : 0; steer(e, ax - dy / d * fl, ay + dx / d * fl, d0.sp * (e.key === 'zombie' && nk > 0.5 ? 1.25 : 1), dt); e.anim = 'walk'; e.run = d0.sp > 45; e.at += dt * (6 + d0.sp * 0.12); break; }
  }
}
// keep enemies from stacking on top of each other
function separate() { const L = G.ents, P = G.player; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.kind !== 'enemy' || a.dead) continue;
    { const dx = a.x - P.x, dy = (a.y - P.y) * 1.4, d = Math.hypot(dx, dy), m = a.def && a.def.boss ? 26 : 13; if (d < m) { const k = (m - d) * 0.35; if (d > 0.01) moveEnt(a, dx / d * k, dy / d * k / 1.4); else moveEnt(a, k, 0); } } for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (b.kind !== 'enemy' || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 0.01 && d < 12) { const k = (12 - d) * 0.25; moveEnt(a, -dx / d * k, -dy / d * k); moveEnt(b, dx / d * k, dy / d * k); } } } }
