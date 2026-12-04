'use strict';
// ===== Living world (milestone 4): wind + gusts, crows that take off when you come close, butterflies by day, flies over corpses,
// dust motes in sunlight, footprints / wet steps / splashes, chimney smoke, water glints, puddles, weather (rain, fog, storm).
// Every effect has a per-quality budget; quality follows the adaptive resolution (RES.k), so when the renderer is
// struggling the ambience thins out first. All sprites are baked once (bakeAmbient), nothing allocates gradients per frame. =====
const AMB = { q: 2, flocks: [], bugs: [], motes: [], prints: [], rings: [], drops: [], flakes: [], wind: { s: 0.4 }, wx: { rain: 0, fog: 0, storm: 0, snow: 0, was: '' }, flash: 0, spr: null, step: null, thunder: 0, flashT: 0 };
const AMB_B = [
  { flocks: 1, bugs: 2, motes: 0, prints: 14, drops: 45, fog: 4, rings: 10, glints: 8, leaves: 0 },
  { flocks: 2, bugs: 5, motes: 10, prints: 26, drops: 95, fog: 7, rings: 18, glints: 16, leaves: 1 },
  { flocks: 3, bugs: 8, motes: 20, prints: 40, drops: 150, fog: 10, rings: 30, glints: 28, leaves: 2 }];
function ambQ() { if (!SMOOTH) return 1; const k = RES.k; return k >= 0.85 ? 2 : k >= 0.55 ? 1 : 0; }
const rnd = (a, b) => a + Math.random() * (b - a);
// ---------- sprites ----------
function bakeAmbient() {
  const S = AMB.spr = {};
  const crow = (pose) => bake(14, 12, 7, 10, (x) => { x.translate(7, 10);
    if (pose < 2) { D.line(x, [[-1, 0], [-0.6, -2]], '#2a2a30', 0.6); D.line(x, [[1, 0], [0.8, -2]], '#2a2a30', 0.6);
      D.blob(x, [[-5.5, -3.2], [-2, -4.6], [2.5, -4.8], [3.5, -3], [1.5, -1.6], [-3, -2]], '#1c1d24', OUT, 0.7);
      const hy = pose ? -2.6 : -5.6, hx = pose ? 4.4 : 3.6; D.ell(x, hx, hy, 1.9, 1.7, '#22232b', OUT, 0.6); D.blob(x, [[hx + 1.4, hy - 0.4], [hx + 3.6, hy + (pose ? 0.9 : 0.2)], [hx + 1.4, hy + 0.7]], '#6a6660', null); D.ell(x, hx + 0.5, hy - 0.5, 0.35, 0.35, '#d8d0b0', null);
      D.line(x, [[-1.5, -4.4], [2, -4.4]], 'rgba(120,130,160,0.35)', 0.5); }
    else { const wy = [-6, -2.5, 1.5][pose - 2]; // wings up / level / down, seen from above-behind
      D.blob(x, [[-1, -3.5], [-7, wy - 1], [-6.5, wy + 0.8], [-1, -1.8]], '#1c1d24', OUT, 0.6); D.blob(x, [[1, -3.5], [7, wy - 1], [6.5, wy + 0.8], [1, -1.8]], '#1c1d24', OUT, 0.6);
      D.ell(x, 0, -2.6, 1.6, 2.6, '#22232b', OUT, 0.6); D.ell(x, 0, -5.2, 1.2, 1.1, '#22232b', OUT, 0.5); D.blob(x, [[-1.2, -0.4], [1.2, -0.4], [0, 1.8]], '#1c1d24', null); } });
  S.crow = [crow(0), crow(1), crow(2), crow(3), crow(4)];
  const fly = (col, open) => bake(8, 6, 4, 3, (x) => { x.translate(4, 3); const w = open ? 3.2 : 1.4; D.ell(x, -w * 0.55, -0.6, w * 0.6, 1.5, col, 'rgba(30,20,10,0.7)', 0.35); D.ell(x, w * 0.55, -0.6, w * 0.6, 1.5, col, 'rgba(30,20,10,0.7)', 0.35); D.ell(x, -w * 0.45, 1, w * 0.4, 0.9, col, null); D.ell(x, w * 0.45, 1, w * 0.4, 0.9, col, null); D.line(x, [[0, -1.6], [0, 1.6]], '#2a2018', 0.6); });
  S.bfly = ['#f4f0e0', '#f2d24a', '#e8823a', '#8ab8f0', '#d8a0e0'].map(c => [fly(c, 1), fly(c, 0)]);
  const soft = (n, col, a0) => { const [c, x] = mkCanvas(n, n), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, `rgba(${col},${a0})`); g.addColorStop(0.5, `rgba(${col},${a0 * 0.45})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, n, n); return c; };
  S.puff = soft(48, '150,146,148', 1); S.puffD = soft(48, '70,66,70', 1); S.mote = soft(12, '255,240,200', 1);
  { const [c, x] = mkCanvas(16, 16); x.translate(8, 8); x.fillStyle = 'rgba(255,250,230,1)'; x.beginPath(); x.moveTo(0, -8); x.lineTo(1, -1); x.lineTo(8, 0); x.lineTo(1, 1); x.lineTo(0, 8); x.lineTo(-1, 1); x.lineTo(-8, 0); x.lineTo(-1, -1); x.closePath(); x.fill(); const g = x.createRadialGradient(0, 0, 0, 0, 0, 4); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-4, -4, 8, 8); S.glint = c; }
  // fog: one seamless tile of soft lumps over a thin base haze; drawn as 1-2 drifting tiled layers (bounded fill cost)
  { const N = 128, [c, x] = mkCanvas(N, N); const r = R.make(77); x.fillStyle = 'rgba(206,212,216,0.2)'; x.fillRect(0, 0, N, N);
    for (let i = 0; i < 16; i++) { const px = r() * N, py = r() * N, rad = r.range(16, 38), a = r.range(0.16, 0.3); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const gx = px + dx * N, gy = py + dy * N; if (gx + rad < 0 || gx - rad > N || gy + rad < 0 || gy - rad > N) continue; const g = x.createRadialGradient(gx, gy, 0, gx, gy, rad); g.addColorStop(0, `rgba(218,224,228,${a})`); g.addColorStop(1, 'rgba(218,224,228,0)'); x.fillStyle = g; x.fillRect(gx - rad, gy - rad, rad * 2, rad * 2); } }
    S.fog = c; }
}
// ---------- wind ----------
function windTick() { const t = G.t, w = AMB.wx; const base = 0.3 + 0.16 * Math.sin(t * 0.05) + w.rain * 0.22 + w.storm * 0.45 - w.fog * 0.18;
  AMB.wind.s = clamp(base + 0.28 * Math.max(0, Math.sin(t * 0.37 + Math.sin(t * 0.11) * 2)) ** 3, 0.05, 1.3); }
// travelling gust front: bright bands of motion sweeping across grass and canopies
function gust(x, y) { const v = Math.sin(x * 0.011 + y * 0.004 - G.t * 1.7); return AMB.wind.s * (0.35 + 0.65 * (v > 0 ? v * v : 0)); }
function treeSkew(t) { return (Math.sin(G.t * 1.1 + t.ph) * 0.012 + Math.sin(G.t * 2.7 + t.ph * 2) * 0.005) * (0.5 + AMB.wind.s) + gust(t.x, t.y) * 0.032; }
function tuftSkew(o) { let k = (Math.sin(G.t * 2.3 + o.x * 0.05) * 0.05 + gust(o.x, o.y) * 0.13) * o.sway; const p = G.player;
  if (p) { const dx = o.x - p.x, dy = o.y - p.y; if (dx > -13 && dx < 13 && dy > -7 && dy < 9) k -= Math.sign(dx || 1) * (1 - Math.abs(dx) / 13) * 0.45; } return k; }
// ---------- weather plan: deterministic per world seed + day ----------
function wxPlan(day) { if (AMB.plan && AMB.plan.day === day) return AMB.plan.ev; const r = R.make(((G.seed || 1) * 7919 + day * 104729) | 0), ev = [];
  if (day > 1 || r() < 0.2) { if (r() < 0.38) ev.push({ kind: 'fog', s: r.range(200, 330), d: r.range(150, 300), k: r.range(0.55, 1) });
    if (r() < 0.42) { const st = r() < 0.28, sn = !st && r() < 0.34; ev.push({ kind: st ? 'storm' : sn ? 'snow' : 'rain', s: r.range(480, 1150), d: r.range(80, 220), k: st ? 1 : r.range(0.45, 0.95) }); } }
  AMB.plan = { day, ev }; return ev; }
function wxTarget() { const f = /[?&]wx=(rain|fog|storm|snow|clear)/.exec(location.search), force = G.wxForce || (f && f[1]);
  if (force) return { rain: force === 'rain' || force === 'storm' ? 1 : 0, fog: force === 'fog' ? 1 : 0, storm: force === 'storm' ? 1 : 0, snow: force === 'snow' ? 1 : 0 };
  const o = { rain: 0, fog: 0, storm: 0, snow: 0 }, tm = G.time;
  for (const e of wxPlan(G.day)) { const k = e.k * clamp((tm - e.s) / 35, 0, 1) * clamp((e.s + e.d - tm) / 35, 0, 1); if (e.kind === 'fog') o.fog = Math.max(o.fog, k); else if (e.kind === 'snow') o.snow = Math.max(o.snow, k); else { o.rain = Math.max(o.rain, k); if (e.kind === 'storm') o.storm = Math.max(o.storm, k); } }
  return o; }
function wxTick(dt) { const w = AMB.wx, tg = wxTarget(), sp = Math.min(1, dt * 0.35);
  w.rain = clamp(w.rain + (tg.rain - w.rain) * sp, 0, 1); w.fog = clamp(w.fog + (tg.fog - w.fog) * sp, 0, 1); w.storm = clamp(w.storm + (tg.storm - w.storm) * sp, 0, 1); w.snow = clamp((w.snow || 0) + ((tg.snow || 0) - (w.snow || 0)) * sp, 0, 1);
  const now = w.storm > 0.3 ? 'storm' : (w.snow || 0) > 0.25 ? 'snow' : w.rain > 0.2 ? 'rain' : w.fog > 0.25 ? 'fog' : '';
  if (now !== w.was) { if (G.started && !RECORD && UI.toast) { if (now) UI.toast((now === 'fog' ? '🌫 ' : now === 'storm' ? '⚡ ' : '🌧 ') + T('wx_' + now), ''); else if (w.was) UI.toast('☀ ' + T('wx_clear'), ''); } w.was = now; }
  // lightning
  if (w.storm > 0.35 && G.scene === WORLD) { AMB.flashT -= dt; if (AMB.flashT <= 0) { AMB.flashT = rnd(5, 13); AMB.flash = 1; AMB.thunder = G.t + rnd(0.5, 2.2); } }
  if (AMB.thunder && G.t >= AMB.thunder) { AMB.thunder = 0; ev('thunder'); }
  if (AMB.flash > 0) AMB.flash = Math.max(0, AMB.flash - dt * 3.2); }
// ambient light: rain/fog dim and cool the day, a lightning strike lifts it
function ambTint(a) { const w = AMB.wx, inside = G.scene !== WORLD; if (inside) return a; const k = 1 - w.rain * 0.24 - w.fog * 0.1 - w.storm * 0.12 - (w.snow || 0) * 0.14;
  const f = AMB.flash > 0 ? (AMB.flash > 0.75 || (AMB.flash > 0.35 && AMB.flash < 0.5) ? AMB.flash * 0.9 : AMB.flash * 0.3) : 0;
  return [Math.min(1.3, a[0] * k * (1 - w.rain * 0.06) + f), Math.min(1.3, a[1] * k * (1 - w.rain * 0.02) + f), Math.min(1.3, a[2] * k * (1 + w.rain * 0.04) + f * 1.05)]; }
// ---------- per-frame simulation ----------
function ambTick(dt) { dt = clamp(dt || 0, 0, 0.1);
  AMB.q = ambQ(); const B = AMB_B[AMB.q], c = G.cam, p = G.player, W = G.scene === WORLD; windTick(); wxTick(dt);
  if (!p || !c || c.w < 10) return; const nk = nightK(), day = nk < 0.45, wet = AMB.wx.rain, cx = c.x + c.w / 2, cy = c.y + c.h / 2, R0 = Math.hypot(c.w, c.h) / 2;
  // --- crows
  if (W && day && wet < 0.25 && AMB.flocks.length < B.flocks && Math.random() < dt * 0.25) spawnFlock(cx, cy, R0, Math.random() < 0.18);
  let shot = null; for (let i = G.events.length - 1; i >= 0 && i > G.events.length - 6; i--) { const e = G.events[i]; if (e.name === 'shot' && G.t - e.t < 0.1) shot = e; }
  for (let f = AMB.flocks.length - 1; f >= 0; f--) { const F = AMB.flocks[f]; let alive = 0;
    if (!F.up) { const d = Math.hypot(F.x - p.x, F.y - p.y), near = d < (p.run ? 115 : 82) || !!shot && d < 300 || G.ents.some(e => e.kind === 'enemy' && !e.dead && Math.abs(e.x - F.x) < 40 && Math.abs(e.y - F.y) < 30);
      if (near) { F.up = 1; ev('flap', F.x, F.y); if (Math.random() < 0.7) setTimeout0(rnd(0.1, 0.5), () => ev('caw', F.x, F.y)); for (const b of F.birds) { b.delay = rnd(0, 0.3); const dx = b.x - p.x, dy = b.y - p.y, dd = Math.hypot(dx, dy) || 1, sp = rnd(70, 110); b.vx = dx / dd * sp + rnd(-25, 25); b.vy = dy / dd * sp * 0.7 + rnd(-20, 20); b.vh = rnd(38, 60); } } }
    for (const b of F.birds) { b.ph += dt;
      if (b.st === 0 && F.up) { b.delay -= dt; if (b.delay <= 0) { b.st = 1; b.fl = b.vx < 0; } }
      if (b.st === 0) { if (Math.random() < dt * 0.5) { b.hop = 0.18; b.hx = rnd(-14, 14); b.hy = rnd(-6, 6); if (Math.random() < 0.5) b.fl = !b.fl; } if (b.hop > 0) { b.hop -= dt; b.x += b.hx * dt; b.y += b.hy * dt; } b.pk = (Math.sin(b.ph * 3 + b.seed) > 0.6) ? 1 : 0; alive++; }
      else { b.x += b.vx * dt; b.y += b.vy * dt; b.h += b.vh * dt; b.vh = Math.max(6, b.vh - 22 * dt); b.vx *= 1 + dt * 0.25; b.vy *= 1 + dt * 0.25; if (Math.abs(b.x - cx) < R0 + 220 && Math.abs(b.y - b.h - cy) < R0 + 220) alive++; } }
    if (!alive || (!F.up && Math.hypot(F.x - cx, F.y - cy) > R0 + 520) || !W) AMB.flocks.splice(f, 1); }
  // --- butterflies (day, meadows, dry)
  if (W && day && wet < 0.15 && AMB.bugs.length < B.bugs && Math.random() < dt * 0.7) { const x = rnd(c.x - 40, c.x + c.w + 40), y = rnd(c.y, c.y + c.h + 30); if (!worldSolid(x, y) && biome(x, y).forest < 0.65) AMB.bugs.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, ph: rnd(0, 9), life: rnd(18, 36), a: 0, col: (Math.random() * 5) | 0 }); }
  for (let i = AMB.bugs.length - 1; i >= 0; i--) { const b = AMB.bugs[i]; b.ph += dt; b.life -= dt; b.a = clamp(Math.min(b.a + dt, b.life / 1.5), 0, 1);
    if (!b.tx || Math.random() < dt * 0.5) { b.tx = b.hx + rnd(-50, 50); b.ty = b.hy + rnd(-30, 30); }
    const pd = Math.hypot(b.x - p.x, b.y - p.y); if (pd < 26) { b.tx = b.x + (b.x - p.x) * 3; b.ty = b.y + (b.y - p.y) * 3; }
    b.vx += ((b.tx - b.x) * 0.9 - b.vx) * dt * 1.8 + Math.sin(b.ph * 7) * 30 * dt; b.vy += ((b.ty - b.y) * 0.9 - b.vy) * dt * 1.8 + Math.cos(b.ph * 5.3) * 26 * dt; b.vx += AMB.wind.s * 6 * dt;
    b.x += clamp(b.vx, -40, 40) * dt; b.y += clamp(b.vy, -30, 30) * dt;
    if (b.life <= 0 || !W || !day || wet > 0.3 || Math.hypot(b.x - cx, b.y - cy) > R0 + 200) AMB.bugs.splice(i, 1); }
  // --- dust motes in sunlight (outdoors by day, indoors near windows)
  const moteOn = (W ? day && wet < 0.2 && AMB.wx.fog < 0.5 : !(G.scene.dark) && day) ? B.motes : 0;
  while (AMB.motes.length > moteOn) AMB.motes.pop();
  while (AMB.motes.length < moteOn) AMB.motes.push({ x: rnd(c.x, c.x + c.w), y: rnd(c.y, c.y + c.h), ph: rnd(0, 9), s: rnd(0.6, 1.6) });
  for (const m of AMB.motes) { m.ph += dt; m.x += (3 + AMB.wind.s * (W ? 10 : 0) + Math.sin(m.ph * 0.7) * 3) * dt; m.y += (Math.sin(m.ph * 0.9 + m.s) * 3 - 1) * dt;
    if (m.x > c.x + c.w + 10) m.x -= c.w + 20; if (m.x < c.x - 10) m.x += c.w + 20; if (m.y > c.y + c.h + 10) m.y -= c.h + 20; if (m.y < c.y - 10) m.y += c.h + 20; }
  // --- footprints, wet steps, splashes
  stepTick(p, B);
  for (let i = AMB.prints.length - 1; i >= 0; i--) if (G.t - AMB.prints[i].t > AMB.prints[i].life || G.t < AMB.prints[i].t) AMB.prints.splice(i, 1);
  for (let i = AMB.rings.length - 1; i >= 0; i--) if (G.t - AMB.rings[i].t > AMB.rings[i].d || G.t < AMB.rings[i].t) AMB.rings.splice(i, 1);
  // --- chimney smoke
  if (W && G.frame % 2 === 0) for (const ch of visibleChunks(240)) for (const k of ch.chimneys || []) if (Math.random() < dt * 2 * 2.6 * (AMB.q ? 1 : 0.5)) G.parts.push({ k: 'smoke', x: k.x + rnd(-1.5, 1.5), y: k.y, vx: 3 + AMB.wind.s * 14, vy: -9 - Math.random() * 4, life: 4.2, max: 4.2, s: 2.2, chim: 1 });
  // --- gusts carry loose leaves across autumn woods
  if (W && B.leaves && AMB.wind.s > 0.5 && Math.random() < dt * B.leaves * AMB.wind.s * 2) { const y = rnd(c.y, c.y + c.h), x = c.x - 8; const b = biome(x + c.w / 2, y); if (b.autumn > 0.25 || b.forest > 0.5) { const pal = ENV.leafColors[(Math.random() * 5) | 0]; G.parts.push({ k: 'leaf', x, y: y - 20, gy: y + rnd(60, 160), vx: 34 + AMB.wind.s * 40, vy: rnd(3, 10), life: 9, max: 9, ph: rnd(0, 6), col: pal[(Math.random() * 3 + 1) | 0], blown: 1 }); } }
  // --- a fish jumps now and then in visible water
  if (W && !AMB.jump && Math.random() < dt * 0.16) { const chs = visibleChunks(0); const ch = chs[(Math.random() * chs.length) | 0]; if (ch && ch.ripples.length) { const r = ch.ripples[(Math.random() * ch.ripples.length) | 0]; if (r.x > c.x + 10 && r.x < c.x + c.w - 10 && r.y > c.y + 10 && r.y < c.y + c.h - 10 && worldWater(r.x, r.y)) { AMB.jump = { x: r.x + rnd(-10, 10), y: r.y, t: G.t, d: Math.random() < 0.5 ? -1 : 1, s: rnd(0.8, 1.2) }; jumpFx(AMB.jump.x, AMB.jump.y, 0); } } }
  if (AMB.jump && G.t - AMB.jump.t > 0.62) { const j = AMB.jump; jumpFx(j.x + j.d * 16 * j.s, j.y, 1); AMB.jump = null; }
  // --- rain drops (world space, around the camera)
  const nd = W ? Math.max(0, Math.round(B.drops * Math.max(wet, (AMB.wx.snow || 0) * 0.85))) : 0; while (AMB.drops.length > nd) AMB.drops.pop();
  while (AMB.drops.length < nd) AMB.drops.push(newDrop(c, rnd(0, 240)));
  const wx = AMB.wind.s * 60;
  const snowy = (AMB.wx.snow || 0) > 0.2 && (AMB.wx.rain || 0) < 0.35;
  for (let i = 0; i < AMB.drops.length; i++) { const d = AMB.drops[i]; d.z -= d.v * dt * (snowy ? 0.28 : 1); d.x += wx * dt * (snowy ? 0.45 : 1) + (snowy ? Math.sin((G.t + i) * 2) * 8 * dt : 0);
    if (d.z <= 0) { if (AMB.rings.length < B.rings && d.x > c.x && d.x < c.x + c.w && d.y > c.y && d.y < c.y + c.h) AMB.rings.push({ x: d.x, y: d.y, t: G.t, d: 0.32, r: worldWater(d.x, d.y) ? 3.5 : 1.8 }); AMB.drops[i] = newDrop(c, rnd(170, 240)); }
    else if (d.x < c.x - 80 || d.x > c.x + c.w + 80 || d.y < c.y - 20 || d.y > c.y + c.h + 260) AMB.drops[i] = newDrop(c, rnd(0, 240)); }
}
function jumpFx(x, y, end) { AMB.rings.push({ x, y, t: G.t, d: 0.9, r: end ? 7 : 4.5 }); for (let k = 0; k < (end ? 6 : 3); k++) G.parts.push({ k: 'splash', x, y: y - 1, vx: rnd(-26, 26), vy: rnd(-60, -30), life: 0.4, max: 0.4 }); if (end) ev('splash', x, y, { soft: 1 }); }
function drawJump(ctx) { const j = AMB.jump; if (!j || G.scene !== WORLD) return; const k = (G.t - j.t) / 0.62; if (k < 0 || k > 1) return; const x = j.x + j.d * 16 * j.s * k, y = j.y - Math.sin(k * Math.PI) * 11 * j.s, a = Math.atan2(-Math.cos(k * Math.PI) * 1.8, 1);
  ctx.save(); ctx.translate(x, y); ctx.rotate(j.d > 0 ? a : -a); ctx.scale(j.d * j.s, j.s);
  D.ell(ctx, 0, 0, 3.6, 1.3, '#a8b4b8', 'rgba(20,24,28,0.8)', 0.4); D.blob(ctx, [[-3.2, 0], [-5.6, -1.6], [-5.2, 0], [-5.6, 1.6]], '#8a989c', 'rgba(20,24,28,0.8)', 0.35); D.line(ctx, [[-1.5, -0.6], [2.4, -0.6]], 'rgba(255,255,255,0.55)', 0.4); D.ell(ctx, 2.4, -0.2, 0.35, 0.35, '#101418', null); ctx.restore(); }
function newDrop(c, z) { return { x: rnd(c.x - 60, c.x + c.w + 20), y: rnd(c.y - 10, c.y + c.h + 40), z, v: rnd(330, 420), l: rnd(7, 11) }; }
function spawnFlock(cx, cy, R0, over) {
  for (let tries = 0; tries < 6; tries++) { const a = Math.random() * TAU, d = R0 + (over ? 60 : rnd(30, 150)), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
    if (!over && (worldSolid(x, y) || villageBlock(x, y, -40))) continue; const n = (over ? 4 : 3) + ((Math.random() * 4) | 0), birds = [];
    for (let i = 0; i < n; i++) { const bx = x + rnd(-18, 18), by = y + rnd(-9, 9); if (!over && worldSolid(bx, by)) continue; birds.push({ x: bx, y: by, h: over ? rnd(80, 110) : 0, st: over ? 1 : 0, fl: Math.random() < 0.5, ph: rnd(0, 9), seed: rnd(0, 9), delay: 0, vx: 0, vy: 0, vh: 0, hop: 0, pk: 0 }); }
    if (!birds.length) continue;
    if (over) { const tx = cx + (cx - x), ty = cy + (cy - y), dd = Math.hypot(tx - x, ty - y); for (const b of birds) { b.vx = (tx - x) / dd * 85; b.vy = (ty - y) / dd * 60; b.vh = 0; b.fl = b.vx < 0; } }
    AMB.flocks.push({ x, y, birds, up: over ? 1 : 0 }); return; } }
function stepTick(p, B) { if (!p || p.dead) return; const moving = p.anim === 'walk'; if (!AMB.step) AMB.step = { x: p.x, y: p.y, side: 1 }; const s = AMB.step, d = Math.hypot(p.x - s.x, p.y - s.y);
  if (d > 40) { s.x = p.x; s.y = p.y; return; } if (!moving || d < (p.run ? 11 : 8)) return;
  const a = Math.atan2(p.y - s.y, p.x - s.x); s.x = p.x; s.y = p.y; s.side = -s.side; const nx = -Math.sin(a) * s.side * 1.7, ny = Math.cos(a) * s.side * 1.1, x = p.x + nx, y = p.y + ny;
  if (G.scene !== WORLD) return; const ch = chunkAt(x, y); if (!ch) return; const wv = ch.wAt ? ch.wAt(x, y) : -1, road = roadDist(x, y) < ROAD_HW, rain = AMB.wx.rain;
  const pud = puddleAt(ch, x, y), wetStep = wv > -0.014 || pud || rain > 0.5;
  if (wetStep) { AMB.rings.push({ x, y: y + 0.5, t: G.t, d: 0.55, r: pud || wv > -0.014 ? 5 : 3 }); const n = pud || wv > -0.014 ? 4 : 2;
    for (let k = 0; k < n; k++) G.parts.push({ k: 'splash', x, y: y - 1, vx: rnd(-22, 22), vy: rnd(-55, -30), life: 0.35, max: 0.35 }); if (pud || wv > -0.014) ev('splash', x, y, { soft: 1 }); }
  const mud = wv > -0.03 || pud; if (road && !rain && !mud) return;
  if (AMB.prints.length >= B.prints) AMB.prints.shift(); AMB.prints.push({ x, y, a, t: G.t, life: mud ? 24 : rain > 0.3 ? 14 : 8, k: mud ? 0.5 : rain > 0.3 ? 0.32 : 0.16 }); }
function puddleAt(ch, x, y) { for (const q of ch.puddles || []) { const dx = (x - q.x) / q.rx, dy = (y - q.y) / q.ry; if (dx * dx + dy * dy < 1) return q; } return null; }
// ---------- drawing ----------
// on the ground, under everything: footprints, puddle sky-shimmer, rain/step rings, crow and butterfly shadows
function ambGround(ctx, vis, chunks) { const t = G.t, W = G.scene === WORLD;
  if (AMB.prints.length && W) { ctx.fillStyle = 'rgba(24,18,10,1)'; for (const f of AMB.prints) { if (!vis(f.x, f.y, 10)) continue; const age = (t - f.t) / f.life; ctx.globalAlpha = f.k * (1 - age * age); ctx.beginPath(); ctx.ellipse(f.x, f.y, 1.7, 0.95, f.a, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  if (W && chunks) { const day = 1 - nightK(), rain = AMB.wx.rain; ctx.lineWidth = 0.5;
    for (const ch of chunks) for (const q of ch.puddles || []) { if (!vis(q.x, q.y, 20)) continue; const sh = 0.5 + 0.5 * Math.sin(t * 0.8 + q.x * 0.1); ctx.strokeStyle = `rgba(200,220,235,${(0.1 + 0.12 * sh) * (0.3 + day * 0.7)})`; ctx.beginPath(); ctx.ellipse(q.x - q.rx * 0.2 + Math.sin(t * 0.6 + q.y) * 1.5, q.y - q.ry * 0.25, q.rx * 0.45, q.ry * 0.18, 0, 0, TAU); ctx.stroke();
      if (rain > 0.1 && AMB.q) for (let k = 0; k < 2; k++) { const ph = ((t * 1.6 + k * 0.5 + q.x * 0.37) % 1 + 1) % 1, rr = 0.6 + ph * 3.2; ctx.strokeStyle = `rgba(200,220,240,${0.45 * (1 - ph) * rain})`; ctx.beginPath(); ctx.ellipse(q.x + Math.sin(k * 7 + q.x + Math.floor(t * 1.6 + k * 0.5)) * q.rx * 0.5, q.y + Math.cos(k * 5 + q.y + Math.floor(t * 1.6)) * q.ry * 0.4, rr, rr * 0.42, 0, 0, TAU); ctx.stroke(); } }
    if (rain > 0.1) for (const ch of chunks) { let n = 0; for (const r of ch.ripples) { if (++n > 14) break; if (!vis(r.x, r.y, 10)) continue; const ph = (t * 1.3 + r.ph) % 1, rr = 1 + ph * 5; ctx.strokeStyle = `rgba(190,215,235,${0.38 * (1 - ph) * rain})`; ctx.beginPath(); ctx.ellipse(r.x + Math.sin(r.ph * 9 + Math.floor(t * 1.3 + r.ph)) * 8, r.y, rr, rr * 0.38, 0, 0, TAU); ctx.stroke(); } } }
  if (AMB.rings.length) { ctx.lineWidth = 0.55; ctx.beginPath(); for (const r of AMB.rings) { const k = clamp((t - r.t) / r.d, 0, 1), rr = r.r * (0.3 + k); ctx.moveTo(r.x + rr, r.y); ctx.ellipse(r.x, r.y, rr, rr * 0.42, 0, 0, TAU); } ctx.strokeStyle = 'rgba(200,220,240,0.42)'; ctx.stroke(); }
  // shadows of everything that flies or perches
  ctx.fillStyle = 'rgba(8,10,14,0.28)'; ctx.beginPath(); let any = 0;
  for (const F of AMB.flocks) for (const b of F.birds) { if (!vis(b.x, b.y, 20)) continue; const s = b.st ? Math.max(0.8, 3 - b.h * 0.02) : 2.6; ctx.moveTo(b.x + s, b.y); ctx.ellipse(b.x, b.y, s, s * 0.4, 0, 0, TAU); any = 1; }
  for (const b of AMB.bugs) { if (!vis(b.x, b.y, 10)) continue; ctx.moveTo(b.x + 1.2, b.y); ctx.ellipse(b.x, b.y, 1.2, 0.5, 0, 0, TAU); any = 1; }
  if (any) ctx.fill(); }
// crows on the ground take part in depth sorting
function ambDepth(L, vis) { for (const F of AMB.flocks) for (const b of F.birds) if (b.st === 0 && vis(b.x, b.y, 10)) L.push({ y: b.y, f: drawCrow, b }); }
function drawCrow(ctx, it) { const b = it.b, s = AMB.spr.crow; drawSpr(ctx, b.st ? s[2 + (Math.floor(b.ph * 13) % 3)] : s[b.pk], b.x, b.y - (b.h || 0), b.fl, 1); }
// in the air: flying crows, butterflies, flies over corpses
function ambAir(ctx, vis) { const t = G.t, S = AMB.spr; drawJump(ctx);
  for (const F of AMB.flocks) for (const b of F.birds) if (b.st && vis(b.x, b.y - b.h, 30)) drawSpr(ctx, S.crow[2 + (Math.floor(b.ph * 13 + b.seed) % 3)], b.x, b.y - b.h, b.fl, 1);
  for (const b of AMB.bugs) { if (!vis(b.x, b.y, 10)) continue; const h = 7 + Math.sin(b.ph * 2.2) * 2.5, fr = S.bfly[b.col][Math.floor(b.ph * 16) % 2]; drawSpr(ctx, fr, b.x, b.y - h, b.vx < 0, b.a); }
  let nc = 0; ctx.fillStyle = 'rgba(16,14,12,0.85)';
  for (const e of G.ents) { if (!e.dead || e.deadT < 1.2 || e.alpha <= 0.3 || e.kind === 'drop' || !vis(e.x, e.y, 10) || ++nc > 3) continue;
    for (let i = 0; i < 5; i++) { const fx = e.x + Math.sin(t * 6.3 + i * 1.7) * 7 + Math.sin(t * 13 + i) * 2, fy = e.y - 5 + Math.cos(t * 4.9 + i * 2.1) * 3.5 + Math.sin(t * 11 + i * 3) * 1.2; ctx.fillRect(fx - 0.45, fy - 0.45, 0.9, 0.9); } } }
// weather on top of the world (before lighting, so night and lamps colour it)
function ambWeather(ctx, c) { const w = AMB.wx; if (G.scene !== WORLD) return;
  if (AMB.drops.length) {
    const snowy = (w.snow || 0) > 0.2 && (w.rain || 0) < 0.35;
    if (snowy) {
      ctx.fillStyle = 'rgba(245,248,255,0.85)';
      for (const d of AMB.drops) { const y = d.y - d.z; if (y < c.y - 12 || y > c.y + c.h + 4) continue; const s = 1.1 + (d.l || 8) * 0.12; ctx.fillRect(d.x, y, s, s); }
    } else {
      const wl = AMB.wind.s * 0.16; ctx.lineCap = 'butt'; ctx.lineWidth = 0.55; ctx.strokeStyle = `rgba(185,200,222,${0.22 + 0.2 * w.rain})`; ctx.beginPath();
      for (const d of AMB.drops) { const y = d.y - d.z; if (y < c.y - 12 || y > c.y + c.h + 4) continue; ctx.moveTo(d.x - d.l * wl, y - d.l); ctx.lineTo(d.x, y); } ctx.stroke();
    }
  }
  if (w.fog > 0.02) { const L = 1, F = AMB.spr.fog; ctx.globalAlpha = Math.min(1, w.fog * (L > 1 ? 0.75 : 1));
    for (let l = 0; l < L; l++) { const T = l ? 470 : 340, ox = (G.t * (5 + AMB.wind.s * 10) * (l ? 1.7 : 1) + l * 137) % T, oy = (l * 91 + Math.sin(G.t * 0.05) * 20) % T;
      // one repeating pattern fill: tiles meet exactly, so no overlap strip is painted twice (that strip showed as thin bright lines while fog faded in/out)
      const pat = F._pat || (F._pat = ctx.createPattern(F, 'repeat')), sx = T / F.width, sy = T / F.height;
      ctx.save(); ctx.translate(ox, oy); ctx.scale(sx, sy); ctx.fillStyle = pat; ctx.fillRect((c.x - ox) / sx, (c.y - oy) / sy, c.w / sx, c.h / sy); ctx.restore(); }
    ctx.globalAlpha = 1; } }
// additive: water glints and dust motes
function ambGlow(gx, nk, vis, chunks) { const t = G.t, S = AMB.spr, day = 1 - nk, sun = day * (1 - AMB.wx.rain) * (1 - AMB.wx.fog * 0.7);
  if (sun > 0.25 && chunks) { let n = 0; const B = AMB_B[AMB.q]; for (const ch of chunks) for (const r of ch.ripples) { if (n >= B.glints) break; if (!vis(r.x, r.y, 10)) continue; const k = Math.sin(t * 2.1 + r.ph * 7.3); if (k < 0.82) continue; n++; const a = (k - 0.82) / 0.18 * sun, s = 3 + a * 4; gx.globalAlpha = a; gx.drawImage(S.glint, r.x + Math.sin(r.ph * 5) * 6 - s / 2, r.y - 1 - s / 2, s, s); } }
  if (AMB.motes.length) { const k = G.scene === WORLD ? sun * 0.55 : 0.35; for (const m of AMB.motes) { const a = k * (0.4 + 0.6 * Math.sin(m.ph * 1.3 + m.s * 4) ** 2); if (a < 0.05) continue; gx.globalAlpha = a; gx.drawImage(S.mote, m.x - m.s * 1.6, m.y - m.s * 1.6, m.s * 3.2, m.s * 3.2); } }
  gx.globalAlpha = 1; }
function ambFlash(ctx) { if (AMB.flash <= 0 || G.scene !== WORLD) return; const f = AMB.flash; const a = f > 0.75 ? (f - 0.75) * 1.4 : f > 0.35 && f < 0.5 ? 0.18 : 0; if (a <= 0) return; ctx.fillStyle = `rgba(235,240,255,${a})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }
function ambReset() { AMB.flocks.length = 0; AMB.bugs.length = 0; AMB.prints.length = 0; AMB.rings.length = 0; AMB.drops.length = 0; AMB.step = null; AMB.jump = null; }
// utility wires: one batched stroke, each span sags and swings with the gusts; loose ends hang to the ground
function drawWires(ctx, chunks, vis) { if (!chunks) return; ctx.beginPath(); let n = 0; const t = G.t;
  for (const ch of chunks) for (const w of ch.wires || []) { const mx = (w.a[0] + w.b[0]) / 2, my = (w.a[1] + w.b[1]) / 2; if (!vis(mx, my + 60, 140)) continue;
    const g = gust(mx, my), sw = Math.sin(t * 1.6 + w.ph) * (0.6 + g * 2.4);
    ctx.moveTo(w.a[0], w.a[1]); if (w.hang) ctx.bezierCurveTo(w.a[0] + 2 + sw, w.a[1] + 30, w.b[0] - 4 + sw * 0.5, w.b[1] - 6, w.b[0], w.b[1]); else ctx.quadraticCurveTo(mx + sw * 1.4, my + w.s * 2 + g * 2, w.b[0], w.b[1]); n++; }
  if (!n) return; ctx.lineCap = 'round'; ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(16,14,14,0.82)'; ctx.stroke(); }
