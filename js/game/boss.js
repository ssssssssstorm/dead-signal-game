'use strict';
// ===== Boss fights: two phases and telegraphed attacks =====
// Phase 1: ground slam (red circle fills up, then hits everything inside) and a charge (red lane shown first).
// Phase 2 (below 50% HP): enrages (faster, shorter cooldowns), calls mutant dogs once, adds acid rain (three circles around the player).
// Every attack is announced by a hazard drawn on the ground (G.hazards) so the player can dodge it.
function addHazard(h) { h.max = h.t; h.scene = G.scene; (G.hazards || (G.hazards = [])).push(h); return h; }
function updateHazards(dt) {
  const L = G.hazards; if (!L || !L.length) return; const p = G.player;
  for (let i = L.length - 1; i >= 0; i--) { const h = L[i]; if (h.scene !== G.scene || (h.owner && h.owner.dead && h.k !== 'pool')) { L.splice(i, 1); continue; }
    h.t -= dt;
    if (h.k === 'pool') { if (h.t <= 0) { L.splice(i, 1); continue; } h.tick = (h.tick || 0) - dt; if (h.tick <= 0 && Math.hypot((p.x - h.x) / h.r, (p.y - h.y) / (h.r * 0.6)) < 1) { h.tick = 0.6; hurtPlayer(h.dmg, h); } continue; }
    if (h.t > 0) continue; L.splice(i, 1);
    if (h.k === 'slam' || h.k === 'rain') { G.shake = Math.max(G.shake, h.k === 'slam' ? 0.5 : 0.25); ev(h.k === 'slam' ? 'slam' : 'splash', h.x, h.y);
      for (let k = 0; k < 18; k++) { const a = Math.random() * TAU; G.parts.push({ k: h.k === 'slam' ? 'dust' : 'splash', x: h.x + Math.cos(a) * h.r * 0.8, y: h.y + Math.sin(a) * h.r * 0.5, vx: Math.cos(a) * 40, vy: Math.sin(a) * 20 - 20, life: 0.6, max: 0.6, col: h.k === 'rain' ? '#9ad040' : undefined }); }
      if (!G.dead && Math.hypot((p.x - h.x) / h.r, (p.y - h.y) / (h.r * 0.6)) < 1) hurtPlayer(h.dmg, h);
      if (h.k === 'rain') addHazard({ k: 'pool', x: h.x, y: h.y, r: h.r * 0.9, t: 3.5, dmg: 4 }); }
    if (h.k === 'lane' && h.owner && !h.owner.dead) { const e = h.owner; e.charge = 0.75; e.cvx = h.dx; e.cvy = h.dy; e.dealt = false; ev('roar', e.x, e.y, { key: e.key }); }
  }
}
// returns true when the boss is busy (telegraphing) and the normal AI must not run this frame
function bossAI(e, dt, d, dx, dy) {
  const d0 = e.def;
  if (!e.phase) { e.phase = 1; e.ab = 2.5; }
  if (e.phase === 1 && e.hp < e.maxHp * 0.5) { e.phase = 2; e.ab = 1.2; G.shake = 0.6; ev('roar', e.x, e.y, { key: e.key }); UI.toast(T('bossRage'), 'red');
    for (let k = 0; k < 2; k++) { const a = Math.random() * TAU; const m = spawnEnt({ key: 'mutdog', kind: 'enemy', x: e.x + Math.cos(a) * 40, y: e.y + Math.sin(a) * 30, id: (e.id || 'boss') + 'add' + k }); m.aggroed = true; m.state = 'chase'; if (!G.scene.boss) m.noSave = 1; } }
  const rage = e.phase === 2;
  if (e.busy > 0) { e.busy -= dt; e.anim = 'attack'; e.at += dt * 8; moveEnt(e, (Math.random() - 0.5) * 0.6, 0); clampWalkable(e); return true; }
  e.ab -= dt; if (e.ab > 0) return false;
  const r = Math.random();
  if (d < 95 && (r < 0.6 || !rage)) { addHazard({ k: 'slam', x: e.x, y: e.y, r: 78, t: rage ? 0.75 : 0.95, dmg: Math.round(26 * e.dmgK), owner: e }); e.busy = rage ? 0.8 : 1.0; e.ab = rage ? 2.2 : 3.4; ev('growl', e.x, e.y, { key: e.key }); faceTo(e, dx, dy); return true; }
  if (rage && (d < 95 || r < 0.4)) { for (let k = 0; k < 3; k++) { const a = Math.random() * TAU, rr = k ? 30 + Math.random() * 40 : 0; addHazard({ k: 'rain', x: G.player.x + Math.cos(a) * rr, y: G.player.y + Math.sin(a) * rr * 0.6, r: 34, t: 1.0 + k * 0.15, dmg: Math.round(10 * e.dmgK), owner: e }); }
    e.busy = 0.6; e.ab = 2.4; ev('growl', e.x, e.y, { key: e.key }); return true; }
  if (d > 70 && d < 280) { const ux = dx / d, uy = dy / d; addHazard({ k: 'lane', x: e.x, y: e.y, dx: ux, dy: uy, len: Math.min(300, d + 60), w: 34, t: rage ? 0.6 : 0.8, owner: e }); e.busy = rage ? 0.62 : 0.82; e.ab = rage ? 2.0 : 3.0; faceTo(e, dx, dy); return true; }
  e.ab = 0.5; return false;
}
function drawHazards(ctx) {
  const L = G.hazards; if (!L) return;
  for (const h of L) { if (h.scene !== G.scene) continue; const k = h.k === 'pool' ? 1 : 1 - h.t / h.max;
    if (h.k === 'lane') { ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(Math.atan2(h.dy, h.dx)); ctx.fillStyle = 'rgba(220,40,30,0.18)'; ctx.fillRect(0, -h.w / 2, h.len, h.w); ctx.fillStyle = 'rgba(255,60,40,0.35)'; ctx.fillRect(0, -h.w / 2, h.len * k, h.w); ctx.strokeStyle = 'rgba(255,90,60,0.7)'; ctx.lineWidth = 1; ctx.strokeRect(0, -h.w / 2, h.len, h.w); ctx.restore(); continue; }
    const col = h.k === 'pool' ? [120, 200, 50] : h.k === 'rain' ? [150, 220, 60] : [230, 50, 35];
    if (h.k === 'pool') { const a = clamp(h.t / 0.8, 0, 1) * 0.45; D.ell(ctx, h.x, h.y, h.r, h.r * 0.6, `rgba(${col},${a})`, `rgba(${col},${a + 0.2})`, 0.8); continue; }
    D.ell(ctx, h.x, h.y, h.r, h.r * 0.6, `rgba(${col},0.16)`, `rgba(${col},0.75)`, 1); D.ell(ctx, h.x, h.y, h.r * k, h.r * 0.6 * k, `rgba(${col},0.35)`, null); }
}
