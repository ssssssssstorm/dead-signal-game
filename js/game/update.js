'use strict';
// ===== Main update: time of day, chunk streaming, entities, particles, ambience =====
function viewRect(pad) { const c = G.cam, p = G.player; if (c && c.w > 10) return [c.x - pad, c.y - pad, c.x + c.w + pad, c.y + c.h + pad]; return [p.x - 400 - pad, p.y - 300 - pad, p.x + 400 + pad, p.y + 300 + pad]; }
function preloadChunks(sync) {
  if (G.scene !== WORLD) return; const p = G.player;
  const vr = sync ? [p.x - 700, p.y - 500, p.x + 700, p.y + 500] : viewRect(300);
  for (let j = Math.floor(vr[1] / CS); j <= Math.floor(vr[3] / CS); j++) for (let i = Math.floor(vr[0] / CS); i <= Math.floor(vr[2] / CS); i++) ensureChunk(i, j);
  // the 3x3 around the player (collision for entities) + prefetch ring: one new chunk per frame at most
  const pf = viewRect(MOBILE ? 300 : 420), pcx = Math.floor(p.x / CS), pcy = Math.floor(p.y / CS); let best = null, bd = 1e9;
  for (let j = Math.min(pcy - 1, Math.floor(pf[1] / CS)); j <= Math.max(pcy + 1, Math.floor(pf[3] / CS)); j++) for (let i = Math.min(pcx - 1, Math.floor(pf[0] / CS)); i <= Math.max(pcx + 1, Math.floor(pf[2] / CS)); i++) { const c = getChunk(i, j); if (c) { c.used = performance.now(); continue; } const d = Math.hypot((i + 0.5) * CS - p.x, (j + 0.5) * CS - p.y); if (d < bd) { bd = d; best = [i, j]; } }
  if (best && (sync || G.frame % (MOBILE ? 3 : 2) === 0)) ensureChunk(best[0], best[1]);
  preloadBig(sync);
  // LRU eviction, never inside the prefetch area (otherwise it would rebuild what it just dropped)
  if (CH.map.size > CH.max) { const inPf = (c) => ((c.cx + 1) * CS > pf[0] && c.cx * CS < pf[2] && (c.cy + 1) * CS > pf[1] && c.cy * CS < pf[3]) || bigChunkNear(c, BIG_PAD);
    const arr = [...CH.map.values()].filter(c => !inPf(c) && !(Math.abs(c.cx - pcx) <= 1 && Math.abs(c.cy - pcy) <= 1)).sort((a, b) => a.used - b.used);
    for (let k = 0; k < arr.length && CH.map.size > CH.max; k++) CH.map.delete(ckey(arr[k].cx, arr[k].cy)); }
}
function update(dt, inp) {
  G.t += dt; G.frame++;
  for (let i = timers.length - 1; i >= 0; i--) if (G.t >= timers[i].t) { const f = timers[i].fn; timers.splice(i, 1); f(); }
  if (G.adPause) return;
  if (G.minigame) { if (typeof MG !== 'undefined' && MG.tick) MG.tick(dt); return; }
  const live = G.started && !G.uiOpen && !G.dialog;
  if (live && !G.paused) { G.time += dt; if (G.time >= 1440) { G.time -= 1440; G.day++; UI.toast('☀ ' + T('day') + ' ' + G.day, 'gold'); saveSoon(); } }
  updatePlayer(dt, inp);
  preloadChunks(false);
  G.syncT = (G.syncT || 0) - dt; if (G.syncT <= 0) { G.syncT = 0.5; syncWorldEnts(); }
  if (live) nightSpawner(dt);
  if (live) { G.storyT = (G.storyT || 0) - dt; if (G.storyT <= 0) { G.storyT = 0.5; storyTick(); if (G.frame % 4 === 0) achTick(); } }
  if (live) updateTraps(dt);
  for (const e of G.ents) updateEnt(e, dt);
  separate(); updateHazards(dt);
  for (let i = G.ents.length - 1; i >= 0; i--) { const e = G.ents[i]; if (e.dead && e.alpha <= 0 && e !== G.player) G.ents.splice(i, 1); }
  updateParticles(dt); ambTick(dt);
  if (live) updateSurvival(dt);
  if (G.started) saveTick(dt);
  if (G.shake > 0) G.shake -= dt; if (G.flash > 0) G.flash -= dt; if (G.redT > 0) G.redT -= dt;
  // ambience: nearest fire / water
  const p = G.player; let fire = 0, fpan = 0, water = 0, wpan = 0;
  for (const f of sceneFires()) { const d = Math.hypot(p.x - f.x, p.y - f.y), k = clamp(1 - d / 340, 0, 1) * (f.barrel ? 0.6 : 1); if (k > fire) { fire = k; fpan = clamp((f.x - p.x) / 300, -1, 1); } }
  if (G.scene === WORLD && G.frame % 15 === 0) { let wd = 1e9, wx = 0; for (let a = 0; a < 8; a++) for (const r of [60, 140, 240]) { const x = p.x + Math.cos(a / 8 * TAU) * r, y = p.y + Math.sin(a / 8 * TAU) * r; if (worldWater(x, y) && r < wd) { wd = r; wx = x; } } G._wat = wd < 1e9 ? [clamp(1 - wd / 260, 0, 1), clamp((wx - p.x) / 300, -1, 1)] : [0, 0]; }
  if (G.scene === WORLD && G._wat) { water = G._wat[0]; wpan = G._wat[1]; }
  G.amb = { fire, firePan: fpan, water, waterPan: wpan, night: G.scene.kind === 'cave' ? 1 : nightK(), inside: G.scene !== WORLD ? 1 : 0, barrel: 0, rain: AMB.wx.rain, wind: AMB.wind.s };
  if (Math.random() < dt / 14 && G.scene === WORLD) ev(Math.random() < 0.5 ? 'owl' : 'howl', p.x + (Math.random() - 0.5) * 900, p.y - 300);
  if (G.scene.kind === 'cave' && Math.random() < dt / 9) ev('cavewind', p.x, p.y);
}
function sceneFires() { if (G.scene !== WORLD) return G.scene.fires; const out = []; for (const c of visibleChunks(200)) for (const f of c.fires) out.push(f); return out; }
function sceneLights() { if (G.scene !== WORLD) return G.scene.lights; const out = []; for (const c of visibleChunks(240)) for (const l of c.lights) out.push(l); return out; }
// reach=true: also the chunks whose tall / wide sprites (c.reach) stick into the view from further away than pad (factory hall, chimney, yard apron...)
function visibleChunks(pad, reach) {
  const R = reach ? Math.max(pad, CH.reach || 0) : pad, vr = viewRect(R), out = [], v0 = viewRect(0);
  for (let j = Math.floor(vr[1] / CS); j <= Math.floor(vr[3] / CS); j++) for (let i = Math.floor(vr[0] / CS); i <= Math.floor(vr[2] / CS); i++) { const c = getChunk(i, j); if (!c) continue;
    if (R > pad) { const r = Math.max(pad, c.reach || 0); if (c.x + CS <= v0[0] - r || c.x >= v0[2] + r || c.y + CS <= v0[1] - r || c.y >= v0[3] + r) continue; }
    out.push(c); }
  return out; }
// structures that are far bigger than a chunk register a world rect here (CH.bigs.push(() => ({x0,y0,x1,y1}) or null)): every chunk under it is built, kept and drawn while any of it can reach the screen
CH.bigs = CH.bigs || [];
function bigRects() { const out = []; for (const f of CH.bigs) { let r = null; try { r = f(); } catch (e) { } if (r) out.push(r); } return out; }
function bigChunkNear(c, pad) { const vr = viewRect(pad); for (const r of bigRects()) if (r.x1 > vr[0] && r.x0 < vr[2] && r.y1 > vr[1] && r.y0 < vr[3] && c.x + CS > r.x0 && c.x < r.x1 && c.y + CS > r.y0 && c.y < r.y1) return true; return false; }
function preloadBig(sync) {   // one chunk per frame (all of them on a sync load), nearest first, so the compound is built long before it can show
  const rs = bigRects(); if (!rs.length) return; const vr = viewRect(BIG_PAD), p = G.player; let best = null, bd = 1e9;
  for (const r of rs) { if (r.x1 < vr[0] || r.x0 > vr[2] || r.y1 < vr[1] || r.y0 > vr[3]) continue;
    for (let j = Math.floor(r.y0 / CS); j <= Math.floor(r.y1 / CS); j++) for (let i = Math.floor(r.x0 / CS); i <= Math.floor(r.x1 / CS); i++) { const c = getChunk(i, j); if (c) { c.used = performance.now(); continue; }
      if (sync) { ensureChunk(i, j); continue; } const d = Math.hypot((i + 0.5) * CS - p.x, (j + 0.5) * CS - p.y); if (d < bd) { bd = d; best = [i, j]; } } }
  if (best) ensureChunk(best[0], best[1]); }
const BIG_PAD = 900;
function updateParticles(dt) {
  for (const f of sceneFires()) { if (Math.random() < dt * (f.barrel ? 9 : 22)) G.parts.push({ k: 'ember', x: f.x + (Math.random() - 0.5) * 10 * f.s, y: f.y - 6 * f.s, vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 30, life: 1 + Math.random() * 1.2, max: 2.2, ph: Math.random() * 6 });
    if (Math.random() < dt * (f.barrel ? 3 : 6)) G.parts.push({ k: 'smoke', x: f.x + (Math.random() - 0.5) * 6, y: f.y - 18 * f.s, vx: 4 + Math.random() * 4, vy: -10 - Math.random() * 6, life: 3.2, max: 3.2, s: 3 + Math.random() * 3 * f.s }); }
  const c = G.cam;
  if (G.scene === WORLD) { for (const ch of visibleChunks(60)) for (const t of ch.trees) { if (!t.leaf || t.x < c.x - 60 || t.x > c.x + c.w + 60 || t.y < c.y - 20 || t.y > c.y + c.h + 120) continue; if (Math.random() < dt * 0.4) G.parts.push({ k: 'leaf', x: t.x + (Math.random() - 0.5) * 40, y: t.y - 40 - Math.random() * 20, gy: t.y + (Math.random() - 0.2) * 24, vx: 6 + Math.random() * 6, vy: 9 + Math.random() * 5, life: 9, max: 9, ph: Math.random() * 6, col: t.leaf[1 + Math.floor(Math.random() * 3)] }); }
    // fireflies near the player at night
    if (!G.fireflies) G.fireflies = []; const nk = nightK(); const p = G.player;
    if (nk > 0.3 && G.fireflies.length < 22 && Math.random() < dt * 3) G.fireflies.push({ x: p.x + (Math.random() - 0.5) * 600, y: p.y + (Math.random() - 0.5) * 400, ph: Math.random() * 10, life: 20 });
    for (let i = G.fireflies.length - 1; i >= 0; i--) { const ff = G.fireflies[i]; ff.ph += dt; ff.life -= dt; ff.x += Math.sin(ff.ph * 0.7) * 6 * dt; ff.y += Math.cos(ff.ph * 0.9) * 4 * dt; if (ff.life <= 0 || nk < 0.2 || Math.abs(ff.x - p.x) > 700) G.fireflies.splice(i, 1); } }
  else G.fireflies = [];
  if (G.parts.length > 500) G.parts.splice(0, G.parts.length - 500);
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; }
    if (p.k === 'ember') { p.x += (p.vx + Math.sin(G.t * 3 + p.ph) * 8) * dt; p.y += p.vy * dt; p.vy *= 0.99; }
    else if (p.k === 'smoke') { p.x += (p.vx + AMB.wind.s * 8) * dt; p.y += p.vy * dt; p.vy *= 1 - dt * 0.15; p.s += dt * (p.chim ? 2.6 : 4); }
    else if (p.k === 'leaf') { if (p.y < p.gy) { p.x += (p.vx + Math.sin(G.t * 1.7 + p.ph) * 12 + AMB.wind.s * 14) * dt; p.y += p.vy * dt + Math.sin(G.t * 2.3 + p.ph) * 6 * dt; } else { p.landed = true; if (p.life > 3) p.life = 3; } }
    else if (p.k === 'blood' || p.k === 'splash' || p.k === 'dust') { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy = (p.vy || 0) + (p.k === 'dust' ? 0 : 160) * dt; }
    else if (p.k === 'shell') { if (p.y < p.gy || p.vy < 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; } else { p.y = p.gy; p.vx = 0; } }
    else if (p.k === 'heart' || p.k === 'icon' || p.k === 'coin') { p.y += (p.vy || 0) * dt; if (p.k === 'coin') p.vy += 50 * dt; }
  }
  for (let i = G.floats.length - 1; i >= 0; i--) { const f = G.floats[i]; f.life -= dt; f.y -= 20 * dt; if (f.life <= 0) G.floats.splice(i, 1); }
}
