'use strict';
// ===== Renderer: camera, chunked ground, water, depth-sorted world, particles, dynamic lighting, glow =====
// Mobile performance (style B): smooth canvases never read pixels back (no willReadFrequently -> GPU canvases on iOS/Android),
// the world is drawn straight into the screen canvas whose backing store is capped (MOBILE 1.05 Mpx) and scaled by RES.k (adaptive),
// lights are cached radial sprites, shadows are one batched path, bloom is a CSS layer (style.js).
let LF = 2, SCR, SCX, LOW, CTX, LCV, LCX, GCV, GCX, PIX = 3;
G.cam = { x: 0, y: 0, w: 960, h: 540, z: PD };
function setupRender(canvas) {
  SCR = canvas; SCX = canvas.getContext('2d', { alpha: false });
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = 16; return [c, c.getContext('2d', SMOOTH ? { alpha: true } : { willReadFrequently: true })]; };
  if (SMOOTH) { LOW = SCR; CTX = SCX; canvas.style.imageRendering = 'auto'; } else [LOW, CTX] = mk(); [LCV, LCX] = mk(); [GCV, GCX] = mk();
}
const MOBILE = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || /[?&]touch/.test(location.search);
CH.max = MOBILE ? 12 : 18;
const SMOOTH_CAP = () => (MOBILE ? 1.05e6 : 2.4e6) * RES.k;
const RES = { k: 1, min: 0.3, last: null, acc: 0, n: 0, good: 0, fixed: /[?&]res=/.test(location.search) };
{ const m = /[?&]res=([\d.]+)/.exec(location.search); if (m) RES.k = Math.max(0.1, Math.min(2, +m[1])); }
function resTick(dt) { if (!SMOOTH || RES.fixed || !RES.last) return; RES.acc += dt; RES.n++; if (RES.acc < 1.5) return;
  const ms = RES.acc / RES.n * 1000; RES.acc = 0; RES.n = 0; if (RES.skip) { RES.skip = 0; return; } let k = RES.k; const now = performance.now();
  if (RES.prev && ms > RES.prev.ms * 0.92) { k = RES.prev.k; RES.prev = null; RES.hold = now + 30000; }
  else if (ms > 21 && k > RES.min && !(RES.hold > now)) { RES.prev = { ms, k }; k = Math.max(RES.min, k * (ms > 40 ? 0.6 : 0.8)); RES.good = 0; }
  else { RES.prev = null; if (ms < 17.5 && k < 1) { if (++RES.good >= 3) { k = Math.min(1, k * 1.15); RES.good = 0; } } else RES.good = 0; }
  if (k !== RES.k) { RES.k = k; RES.skip = 1; const v = RES.last; resizeRender(v[0], v[1], v[2]); } }
function resizeRender(pw, ph, P) { RES.last = [pw, ph, P]; let Z = PD;
  if (SMOOTH) { Z = P; P = 1; const cap = SMOOTH_CAP(); if (pw * ph > cap) { P = Math.sqrt(pw * ph / cap); Z /= P; }
    SCR.width = Math.ceil(pw / P); SCR.height = Math.ceil(ph / P); PIX = 1; G.cam.z = Z; G.cam.w = SCR.width / Z; G.cam.h = SCR.height / Z; LF = 4; LCV.width = Math.ceil(SCR.width / LF); LCV.height = Math.ceil(SCR.height / LF); GCV.width = GCV.height = 1; return; }
  PIX = P; SCR.width = pw; SCR.height = ph; LOW.width = Math.ceil(pw / P); LOW.height = Math.ceil(ph / P); G.cam.z = Z; G.cam.w = LOW.width / Z; G.cam.h = LOW.height / Z; LF = 2; LCV.width = Math.ceil(LOW.width / LF); LCV.height = Math.ceil(LOW.height / LF); GCV.width = LOW.width; GCV.height = LOW.height; }
let SPRQ = MOBILE ? 'low' : 'medium';
const LSPR = new Map();
function lightSpr(col, mid) { const key = col + '|' + mid; let c = LSPR.get(key); if (c) return c;
  const R0 = mid < 0 ? 128 : 96, rgb = Array.isArray(col) ? col : [parseInt(col.slice(1, 3), 16), parseInt(col.slice(3, 5), 16), parseInt(col.slice(5, 7), 16)], f = (a) => `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  c = document.createElement('canvas'); c.width = c.height = R0 * 2; const x = c.getContext('2d'), g = x.createRadialGradient(R0, R0, 0, R0, R0, R0);
  g.addColorStop(0, f(1)); if (mid >= 0) g.addColorStop(0.35, f(mid)); g.addColorStop(1, f(0)); x.fillStyle = g; x.fillRect(0, 0, R0 * 2, R0 * 2); LSPR.set(key, c); return c; }
const easeOutBounce = (u) => { const n = 7.5625, d = 2.75; if (u < 1 / d) return n * u * u; if (u < 2 / d) return n * (u -= 1.5 / d) * u + 0.75; if (u < 2.5 / d) return n * (u -= 2.25 / d) * u + 0.9375; return n * (u -= 2.625 / d) * u + 0.984375; };
function objSpr(o) { if (o.tomato) return garden(o.tomato.g).picked > o.tomato.i ? ENV.tomato[3] : o.spr; return o.spr; }
function hudAim(c, p) {
  if (typeof UI !== 'undefined' && UI.measureHud) UI.measureHud();
  const pad = G.hudPad || { t: 12, b: 88, l: 10, r: 10, boxes: [], vw: c.w * c.z, vh: c.h * c.z };
  const VW = pad.vw || c.w * c.z, VH = pad.vh || c.h * c.z, z = c.z, margin = 16;
  let sx = VW / 2, sy = VH * 0.52;
  const maxY = VH - Math.max(pad.b || 80, 56) - margin;
  const minY = Math.min(36, Math.max(16, maxY - 8));
  sy = clamp(sy, minY, maxY);
  const hit = (x, y) => (pad.boxes || []).some(b => x > b.l - margin && x < b.r + margin && y > b.t - margin && y < b.b + margin);
  if (hit(sx, sy)) {
    const tries = [];
    for (const b of pad.boxes) tries.push([sx, b.b + margin + 6], [b.r + margin + 6, sy], [b.l - margin - 6, sy], [VW * 0.55, maxY], [VW * 0.45, maxY]);
    tries.push([VW / 2, maxY], [VW * 0.58, VH * 0.58]);
    let best = null, bd = 1e9;
    for (const [x, y] of tries) {
      if (x < 18 || x > VW - 18 || y < 14 || y > maxY + 4) continue;
      if (hit(x, y)) continue;
      const d = Math.hypot(x - VW / 2, y - VH * 0.52);
      if (d < bd) { bd = d; best = [x, y]; }
    }
    if (best) { sx = best[0]; sy = best[1]; } else sy = maxY;
  }
  const cssZ = (VH / c.h) || z;
  return { sx, sy, VW, VH, z, cssZ, bW: (pad.b || 80) / cssZ, tW: (pad.t || 12) / cssZ };
}
function render() {
  const c = G.cam, ctx = CTX, z = c.z, p = G.player, S = G.scene, inWorld = S === WORLD;
  // ---------- camera: keep the player and nearby interactables out from under HUD chrome ----------
  const aim = hudAim(c, p);
  const k = aim.cssZ || z;
  let tx = p.x - aim.sx / k, ty = (p.y - 16) - aim.sy / k;
  // radio tower: lift the camera so the whole mast fits while the player is near it (player stays on screen)
  if (inWorld && WG.tower) { const T = WG.tower, d = Math.hypot(p.x - T.x, p.y - T.y); if (d < 460) { const top = T.y - 158, need = ty - top; if (need > 0) { const k = smoothstep(460, 260, d); ty -= Math.min(need, Math.max(0, c.h * 0.8 - 6 - (p.y - ty))) * k; } } }
  if (G.camOverride) { tx = G.camOverride[0] - c.w / 2; ty = G.camOverride[1] - c.h / 2; }
  if (!inWorld) {
    const bW = aim.bW || 80 / k, tW = aim.tW || 16 / k, extraY = Math.max(bW + 16, tW + 16, 80 / k), extraX = Math.max(48 / k, 40);
    const pinBot = S.h - c.h + bW + 8, pinTop = -tW - 8;
    if (S.h <= c.h - 4) {
      // room shorter than the camera: fit it in the safe band when possible, otherwise follow so north props (traders, stalls) can enter view
      if (pinBot <= pinTop) ty = clamp(ty, pinBot, pinTop);
      else ty = clamp(ty, -extraY, S.h - c.h + extraY);
    } else ty = clamp(ty, -extraY, S.h - c.h + extraY);
    if (S.w <= c.w - 4) tx = (S.w - c.w) / 2;
    else tx = clamp(tx, -extraX, S.w - c.w + extraX);
  }
  if (G.camInit === undefined || G.camSnap) { c.x = tx; c.y = ty; G.camInit = 1; G.camSnap = 0; }
  c.x = lerp(c.x, tx, 0.18); c.y = lerp(c.y, ty, 0.18);
  let sx = 0, sy = 0; if (G.shake > 0) { sx = (Math.random() - 0.5) * 3 * G.shake * 10; sy = (Math.random() - 0.5) * 3 * G.shake * 10; }
  const cx = Math.round((c.x + sx) * z) / z, cy = Math.round((c.y + sy) * z) / z;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = SMOOTH; ctx.imageSmoothingQuality = 'low'; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const vis = (x, y, m = 120, dn = 0) => x > cx - m && x < cx + c.w + m && y > cy - 30 - dn && y < cy + c.h + m + 60;
  ctx.fillStyle = inWorld ? '#2a3a22' : '#07060a'; ctx.fillRect(0, 0, LOW.width, LOW.height);
  ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z);
  // ---------- ground ----------
  const chunks = inWorld ? visibleChunks(0) : null, near = inWorld ? visibleChunks(260, true) : null;
  if (inWorld) { for (const ch of chunks) if (ch.ground) ctx.drawImage(ch.ground, ch.x, ch.y, CS + 0.6, CS + 0.6); }
  else ctx.drawImage(S.ground, 0, 0, S.w, S.h);
  ctx.imageSmoothingQuality = SPRQ;
  if (inWorld) drawWater(ctx, chunks, vis);
  // objects of the scene in view
  const objs = [], trees = [];
  if (inWorld) { for (const ch of near) { for (const o of ch.objs) if (vis(o.x, o.y, o.tall || (o.k === 'bld' ? 140 : 120), o.dn)) objs.push(o); for (const t of ch.trees) if (vis(t.x, t.y, 80)) trees.push(t); } }
  else for (const o of S.objs) objs.push(o);
  const hidden = (o) => (o.mush && mushPicked(o.mush));
  for (const o of objs) if (o.k === 'decal' && !o.mark) drawSpr(ctx, o.spr, o.x, o.y);
  ambGround(ctx, vis, chunks); drawTraps(ctx); drawHazards(ctx);
  // ---------- shadows (one batched path) ----------
  ctx.fillStyle = 'rgba(8,10,14,0.32)'; ctx.beginPath();
  for (const o of objs) if (o.shadow && o.k !== 'decal' && !hidden(o)) { ctx.moveTo(o.x + o.shadow, o.y - 1); ctx.ellipse(o.x, o.y - 1, o.shadow, o.shadow * 0.32, 0, 0, TAU); }
  for (const t of trees) { ctx.moveTo(t.x + 3 + t.spr.w * 0.3, t.y); ctx.ellipse(t.x + 3, t.y, t.spr.w * 0.3, t.spr.w * 0.1, 0, 0, TAU); }
  for (const e of G.ents) if (e.key && !e.dead && !e.down && e.alpha > 0 && vis(e.x, e.y)) { const sw = charShadow(e.key) * (e.def && e.def.boss ? 1.2 : 1); ctx.moveTo(e.x + sw, e.y); ctx.ellipse(e.x, e.y, sw, Math.min(sw * 0.36, 5), 0, 0, TAU); }
  ctx.fill();
  // ---------- depth-sorted list ----------
  const L = [];
  // the cave mouth sorts a little behind its base line: whoever stands in front of the entrance (NPC, dog, player) is drawn over the planks, never under them
  // things lying on the ground (map/stamp/battle marks, dropped items, mushrooms) are never hidden by the grass around them:
  // a tuft that would overlap one sorts just behind it
  const lying = []; for (const o of objs) if ((o.mark || o.mush) && !hidden(o)) lying.push(o); for (const e of G.ents) if (e.kind === 'drop' && vis(e.x, e.y)) lying.push(e);
  const tuftKey = (o) => { if (o.k === 'tuft' && lying.length) for (const g of lying) { const dy = o.y - g.y; if (dy > 0 && dy < 24 && Math.abs(o.x - g.x) < 14) return g.y - 0.5; } return o.y; };
  for (const o of objs) if ((o.k !== 'decal' || o.mark) && !hidden(o)) L.push({ y: o.spr === ENV.cave ? o.y - 12 : tuftKey(o), o });
  for (const t of trees) L.push({ y: t.y, t });
  if (inWorld && typeof drawCaveBoard === 'function') for (const ch of near) for (const it of ch.inter || []) if (it.k === 'cave' && it.s && vis(it.s.x, it.s.y, 80) && !caveOpen(it.s.id)) L.push({ y: it.s.y - 11, f: (c2) => drawCaveBoard(c2, it.s) });
  for (const e of G.ents) if (vis(e.x, e.y) && e.alpha > 0) L.push({ y: (e.dead || e.down) ? e.y - 30 : e.y, e });
  ambDepth(L, vis);
  L.sort((a, b) => a.y - b.y);
  for (const it of L) {
    if (it.o) { const o = it.o, spr = objSpr(o);
      if (o.k === 'bld') { const e = o.spr, b = o.b; ctx.drawImage(e.c, b.x - e.ax, b.y + b.h - e.ay, e.w, e.h); }
      else if (o.sway) { ctx.save(); ctx.translate(o.x, o.y); ctx.transform(1, 0, tuftSkew(o), 1, 0, 0); drawSpr(ctx, spr, 0, 0, o.flip); ctx.restore(); }
      else if (o.rot) { ctx.save(); ctx.translate(o.x, o.y - 12); ctx.rotate(o.rot); drawSpr(ctx, spr, 0, 12, o.flip); ctx.restore(); }
      else drawSpr(ctx, o.chestId && lootedRecently(o.chestId) ? ENV.chestOpen : spr, o.x, o.y, o.flip); }
    else if (it.t) { const t = it.t; const sk = treeSkew(t); ctx.save(); ctx.translate(t.x, t.y); ctx.transform(1, 0, sk, 1, 0, 0); ctx.drawImage(t.spr.c, -t.spr.ax, -t.spr.ay, t.spr.w, t.spr.h); ctx.restore(); }
    else if (it.e) { if (it.e.kind === 'drop') drawDrop(ctx, it.e); else drawEnt(ctx, it.e); }
    else if (it.f) it.f(ctx, it);
  }
  if (G.fishing) { const f = G.fishing; const bob = f.bit ? Math.sin(G.t * 30) * 1.5 + 2 : Math.sin(G.t * 3) * 0.6; D.ell(ctx, f.bx, f.by + bob, 1.6, 1.2, '#e83a2a', OUT, 0.5); ctx.strokeStyle = 'rgba(200,220,230,0.35)'; ctx.lineWidth = 0.5; const rr = (G.t * 6) % 6; ctx.beginPath(); ctx.ellipse(f.bx, f.by + 1, 3 + rr, 1 + rr * 0.35, 0, 0, TAU); ctx.stroke(); }
  if (inWorld) drawWires(ctx, chunks, vis);
  ambAir(ctx, vis); drawParticles(ctx, false); ambWeather(ctx, { x: cx, y: cy, w: c.w, h: c.h });
  if (PAL_LUT) paletteFrame(LOW);
  // ---------- lighting ----------
  const amb = ambTint(inWorld ? ambientColor() : S.amb()); const lw = LCV.width, lh = LCV.height, lz = z / LF;
  LCX.setTransform(1, 0, 0, 1, 0, 0); LCX.globalCompositeOperation = 'source-over';
  LCX.fillStyle = `rgb(${amb[0] * 255 | 0},${amb[1] * 255 | 0},${amb[2] * 255 | 0})`; LCX.fillRect(0, 0, lw, lh);
  LCX.globalCompositeOperation = 'lighter';
  const nk = clamp(1 - (amb[0] + amb[1] + amb[2]) / 3, 0, 1) * 1.25, lk = inWorld ? nk : 1;
  const addLight = SMOOTH ? (x, y, rad, col, k) => { const X = (x - cx) * lz, Y = (y - cy) * lz, Rr = rad * lz; if (X < -Rr || Y < -Rr || X > lw + Rr || Y > lh + Rr || k <= 0) return; const sp = lightSpr(col, 0.55);
    for (let a = k; a > 0.004; a -= 1) { LCX.globalAlpha = Math.min(1, a); LCX.drawImage(sp, X - Rr, Y - Rr, Rr * 2, Rr * 2); } LCX.globalAlpha = 1; } : (x, y, rad, col, k) => { const X = (x - cx) * lz, Y = (y - cy) * lz, Rr = rad * lz; if (X < -Rr || Y < -Rr || X > lw + Rr || Y > lh + Rr || k <= 0) return; const g = LCX.createRadialGradient(X, Y, 0, X, Y, Rr); g.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${k})`); g.addColorStop(0.35, `rgba(${col[0]},${col[1]},${col[2]},${k * 0.55})`); g.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`); LCX.fillStyle = g; LCX.fillRect(X - Rr, Y - Rr, Rr * 2, Rr * 2); };
  const lights = sceneLights(), ff = fireFlicker();
  for (const l of lights) { const fl = l.fire ? fireFlicker(l.x * 0.01) : l.lamp ? 0.96 + Math.sin(G.t * 3 + l.x) * 0.04 : l.cave || l.shroom ? 0.75 + 0.25 * Math.sin(G.t * 2 + l.x) : 1;
    if (l.fire && l.rad > 160) { addLight(l.x, l.y, l.rad * (0.94 + fl * 0.08), [255, 92, 12], l.k * lk); addLight(l.x, l.y, l.rad * 0.6 * fl, [255, 140, 40], 0.9 * lk); addLight(l.x, l.y, 52 * fl, [255, 220, 150], 0.8 * lk); }
    else addLight(l.x, l.y, l.rad * (l.fire ? (0.92 + fl * 0.1) : 1), l.col, l.k * (inWorld ? nk : 1) * fl); }
  if (G.started) { if (S.dark) { const fl = (typeof packHasLight === 'function' ? packHasLight() : invHas('flashlight')) ? 1.5 : 1; addLight(p.x, p.y - 12, 150 * fl, [255, 210, 160], 1.0); addLight(p.x, p.y - 12, 60 * fl, [255, 230, 190], 0.6); }
    else if (inWorld) {
      // faint moon glint so the player silhouette is just barely readable without a torch
      addLight(p.x, p.y - 10, 28, [170, 190, 230], 0.10 * nk);
      const hasL = typeof packHasLight === 'function' ? packHasLight() : invHas('flashlight');
      if (hasL && nk > 0.12) {
        const held = !!(typeof packHeldLight === 'function' && packHeldLight());
        const k = (held ? 1 : 0.72) * Math.max(nk, 0.4);
        addLight(p.x, p.y - 10, held ? 70 : 52, [255, 230, 180], k);
        addLight(p.x, p.y - 10, held ? 120 : 88, [255, 200, 130], k * 0.45);
        paintLightCone(LCX, lz, cx, cy, p, held, k);
      }
    } }
  for (const e of G.ents) if (!e.dead && e.def && (e.key === 'boss' || e.key === 'mutant' || e.key === 'mutdog')) addLight(e.x, e.y - 20, e.key === 'boss' ? 70 : 34, [170, 255, 90], 0.3 * (S.dark ? 1.5 : nk));
  if (G.flash > 0) addLight(p.x, p.y - 14, 120, [255, 220, 150], 0.9);
  for (const pp of G.parts) if (pp.k === 'muzzle') addLight(pp.x, pp.y, 90, [255, 220, 150], 0.9);
  for (const f of G.fireflies || []) { const k = (0.5 + 0.5 * Math.sin(f.ph * 2.3)) * nk; if (k > 0.2) addLight(f.x, f.y, 14, [200, 255, 120], k * 0.6); }
  LCX.globalCompositeOperation = 'multiply'; const vg = LCX.createRadialGradient(lw / 2, lh / 2, Math.min(lw, lh) * 0.42, lw / 2, lh / 2, Math.max(lw, lh) * 0.78); vg.addColorStop(0, '#fff'); const vv = 255 * (1 - (0.10 + nk * 0.22)) | 0; vg.addColorStop(1, `rgb(${vv},${vv},${Math.min(255, vv + 16)})`); LCX.fillStyle = vg; LCX.fillRect(0, 0, lw, lh);
  if (!SMOOTH) bandCanvas(LCV, 17, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = SMOOTH; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(LCV, 0, 0, lw, lh, 0, 0, lw * LF, lh * LF);
  // ---------- glow pass (additive) ----------
  const gx = SMOOTH ? ctx : GCX; if (SMOOTH) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z); }
  else { gx.setTransform(1, 0, 0, 1, 0, 0); gx.globalCompositeOperation = 'source-over'; gx.fillStyle = '#000'; gx.fillRect(0, 0, GCV.width, GCV.height); gx.globalCompositeOperation = 'lighter'; gx.setTransform(z, 0, 0, z, -cx * z, -cy * z); }
  const halo = SMOOTH ? (x, y, rad, col, k) => { if (k <= 0.004 || !vis(x, y, rad + 40)) return; gx.globalAlpha = Math.min(1, k); gx.drawImage(lightSpr(col, -1), x - rad, y - rad, rad * 2, rad * 2); gx.globalAlpha = 1; } : (x, y, rad, col, k) => { if (k <= 0.004 || !vis(x, y, rad + 40)) return; const g = gx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, rgba(col, k)); g.addColorStop(1, rgba(col, 0)); gx.fillStyle = g; gx.fillRect(x - rad, y - rad, rad * 2, rad * 2); };
  for (const f of sceneFires()) { if (!vis(f.x, f.y, 80)) continue; const fl = fireFlicker(f.x * 0.01); drawFire(gx, f.x, f.y - 2, f.s, fl); halo(f.x, f.y - 10, 70 * f.s / 1.2, '#ff7a20', 0.22 * fl * (0.4 + lk)); if (!f.barrel) halo(f.x, f.y, 170, '#ff5a08', 0.17 * fl * lk); }
  for (const l of lights) { if (l.win) halo(l.win.x, l.win.y, 16, '#ffb050', 0.28 * nk); else if (l.lamp && inWorld) halo(l.x, l.y + 1, 12, '#ffd080', 0.55 * nk); else if (l.shroom) halo(l.x, l.y, 9, '#90ffb0', 0.5); }
  if (!inWorld && S.windows && !S.dark) for (const w of S.windows) halo(w.x, w.y, 26, nk > 0.5 ? '#304870' : '#d0e8ff', nk > 0.5 ? 0.25 : 0.35);
  for (const e of G.ents) { if (e.dead || !e.def || !vis(e.x, e.y)) continue; const df = CHARS[e.key]; const eye = e.key === 'boss' ? '#ff3020' : e.key === 'mutant' || e.key === 'mutdog' ? '#ff6020' : e.key === 'zombie' ? '#e0f080' : e.key === 'wolf' && nk > 0.5 ? '#d0ff80' : null; if (eye && df.eye) { const fl = df.type === 'h' ? (e.dir === 'side' && e.flip) : e.flip; halo(e.x + (fl ? -df.eye[0] : df.eye[0]), e.y + df.eye[1], e.key === 'boss' ? 7 : 4, eye, 0.6 * (0.3 + (S.dark ? 1 : nk))); } }
  for (const e of G.ents) if (e.kind === 'drop' && vis(e.x, e.y)) halo(e.x, e.y - 6, 12, RARITY[ITEMS[e.item].r].col, 0.35 + 0.15 * Math.sin(G.t * 4 + e.ph));
  for (const f of G.fireflies || []) { const k = (0.5 + 0.5 * Math.sin(f.ph * 2.3)) * nk; if (k > 0.05) halo(f.x, f.y, 5, '#d8ff80', k * 0.9); }
  if (!inWorld && S.kind === 'cave') drawCaveExitGlow(gx);
  ambGlow(gx, nk, vis, chunks); drawParticles(gx, true);
  if (SMOOTH) ctx.restore(); else { bandCanvas(GCV, 34, 0); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(GCV, 0, 0); }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
  ambFlash(ctx);
  if (G.redT > 0) { ctx.fillStyle = `rgba(160,10,10,${G.redT * 0.6})`; ctx.fillRect(0, 0, LOW.width, LOW.height); }
  if (G.invuln > 0) { ctx.fillStyle = `rgba(255,230,160,${0.08 * Math.sin(G.t * 12) + 0.08})`; ctx.fillRect(0, 0, LOW.width, LOW.height); }
  // ---------- world-space labels ----------
  ctx.setTransform(z, 0, 0, z, -cx * z, -cy * z);
  for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && (e.hp < e.maxHp || e.state === 'chase') && vis(e.x, e.y)) { const big = e.def.boss ? 2 : 1, w = 22 * big, y = e.y - charTop(e.key) * (e.def.boss ? 1.25 : 1) - 4; ctx.fillStyle = 'rgba(10,8,8,0.8)'; ctx.fillRect(e.x - w / 2 - 0.5, y - 0.5, w + 1, 3.4); ctx.fillStyle = e.def.boss ? '#e84a2a' : e.elite ? '#f0b030' : '#d84a3a'; ctx.fillRect(e.x - w / 2, y, w * clamp(e.hp / e.maxHp, 0, 1), 2.4); }
  // ---------- upscale (pixel style), then crisp screen-space overlays ----------
  SCX.setTransform(1, 0, 0, 1, 0, 0); SCX.imageSmoothingEnabled = SMOOTH && PIX > 1; SCX.globalCompositeOperation = 'source-over'; SCX.globalAlpha = 1;
  if (STYLE_FRAME) STYLE_FRAME(LOW, CTX); if (LOW !== SCR) SCX.drawImage(LOW, 0, 0, LOW.width * PIX, LOW.height * PIX);
  { const k = z * PIX; SCX.setTransform(k, 0, 0, k, -Math.round(cx * z) * PIX, -Math.round(cy * z) * PIX); }
  { const ctx = SCX;
    for (const f of G.floats) { ctx.globalAlpha = clamp(f.life * 2, 0, 1); ctx.font = '9px ' + WFONT; ctx.textAlign = 'center'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(f.txt, f.x, f.y); ctx.fillStyle = f.col; ctx.fillText(f.txt, f.x, f.y); ctx.globalAlpha = 1; }
    if (G.fishing && G.fishing.bit) { const f = G.fishing, bw = 54, bh = 6, bx = Math.round(p.x - bw / 2), by = Math.round(p.y - 62), a = clamp(1 - (f.rt - 2.6) / 0.6, 0.2, 1);
      ctx.globalAlpha = a; D.rr(ctx, bx - 2, by - 2, bw + 4, bh + 4, 3, 'rgba(12,10,8,0.85)', null); D.rr(ctx, bx, by, bw, bh, 2, '#3a2c22', null);
      ctx.fillStyle = '#4caf50'; ctx.fillRect(bx + f.z0 * bw, by, f.zw * bw, bh); ctx.fillStyle = '#9df07a'; ctx.fillRect(bx + (f.z0 + f.zw * 0.33) * bw, by, f.zw * 0.34 * bw, bh);
      ctx.fillStyle = '#fff'; ctx.fillRect(bx + f.m * bw - 1, by - 3, 2, bh + 6); ctx.fillStyle = '#ffcf7a'; ctx.font = 'bold 9px ' + WFONT; ctx.textAlign = 'center'; ctx.fillText('!', p.x, by - 5); ctx.globalAlpha = 1; }
    if (typeof drawCaveBoards === 'function') drawCaveBoards(ctx);
    G.prompt = null; if (!G.dialog && !G.uiOpen && !G.minigame && G.started && !G.dead && !G.fishing) { const it = nearestInteract(); if (it) { G.prompt = it; const big = it.e && it.e.key === 'cow' ? 30 : it.e ? charTop(it.e.key) + 2 : it.k === 'door' ? 10 : 26; drawPrompt(ctx, it.x, it.y - big - 4, T(it.lab), it.e && it.e.name ? NM({ ru: it.e.name[0], en: it.e.name[1] }) : null); } }
    for (const e of G.ents) if (e.talk === 'trader' && !e.dead && !e.down && vis(e.x, e.y) && !(G.prompt && G.prompt.e === e)) drawTraderMark(ctx, e);
    if (!inWorld && S.kind === 'cave') drawCaveExitHud(ctx, c, cx, cy); }
}
function drawDrop(ctx, e) { const b = Math.sin(G.t * 3 + e.ph) * 1.5; D.ell(ctx, e.x, e.y, 5, 1.8, 'rgba(0,0,0,0.3)', null); ctx.drawImage(ICON[e.item], e.x - 7, e.y - 16 + b, 14, 14); }
// silhouette-shaped dark copy of a frame (cached), used to darken corpses without touching the ground under them
const DARKC = new WeakMap();
function darkSpr(fr) { let d = DARKC.get(fr); if (d) return d; const [c, x] = mkCanvas(fr.c.width, fr.c.height); x.drawImage(fr.c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#100808'; x.fillRect(0, 0, c.width, c.height); d = Object.assign({}, fr, { c }); DARKC.set(fr, d); return d; }
function drawEnt(ctx, e) {
  const def = CHARS[e.key], { fr, flip } = entFrame(e); if (!fr) return;
  const x = e.x, y = e.y, rec = e.hit > 0 && !e.dead && !e.down ? (flip ? 1 : -1) : 0, big = 1;
  ctx.save();
  if ((e.dead || e.down) && def.type !== 'h') {
    // procedural death / soft knockdown: stagger back, eased fall with a bounce, then lie still
    const t = e.dead ? e.deadT : e.downT, f = e.fall || 1, st = clamp(t / 0.14, 0, 1), u = clamp((t - 0.1) / 0.55, 0, 1), fu = easeOutBounce(u);
    ctx.translate(x - f * 5 * Math.sin(st * Math.PI * 0.5), y); ctx.scale(big, big);
    if (def.type === 'm') { ctx.rotate(f * Math.PI / 2 * fu); }
    else {
      // side-view quadrupeds already face sideways: tip and settle so legs stay readable (no 90° roll)
      const sq = 1 - 0.18 * fu;
      ctx.rotate(f * 0.62 * fu);
      ctx.scale(1 + 0.05 * fu, sq);
      ctx.translate(f * 2 * fu, 2 * fu);
    }
    const g = e.down ? 1 : 1 - clamp((t - 0.6) / 1.5, 0, 0.35);
    drawSpr(ctx, fr, 0, 0, flip, e.alpha);
    if (t < 0.2) { ctx.globalCompositeOperation = 'lighter'; drawSpr(ctx, fr, 0, 0, flip, (0.2 - t) * 3); ctx.globalCompositeOperation = 'source-over'; }
    else if (g < 1) drawSpr(ctx, darkSpr(fr), 0, 0, flip, (1 - g) * e.alpha);
  } else {
    // secondary motion around the feet: lean into the movement, step bob, idle breathing, hit squash
    const dtv = G.t - (e._st || 0); if (dtv > 0) { if (dtv < 0.2) { const vx = (x - e._sx) / dtv; e._lean = lerp(e._lean || 0, clamp(vx / 160, -1, 1), Math.min(1, dtv * 9)); } else e._lean = 0; e._sx = x; e._st = G.t; }
    if (e._ph === undefined) e._ph = Math.random() * 6;
    let sx = 1, sy = 1; if (e.anim === 'walk' && !G.fishing) { const b = Math.cos(e.at * Math.PI / 2) * (e.run ? 0.035 : 0.022); sy += b; sx -= b * 0.6; } else if (e.anim === 'idle') sy += Math.sin(G.t * 2.4 + e._ph) * 0.012;
    if (e.hit > 0) { const h = Math.min(1, e.hit * 4); sx += h * 0.1; sy -= h * 0.08; }
    ctx.translate(x + rec, y); if (big !== 1) ctx.scale(big, big); if (SMOOTH) ctx.transform(sx, 0, -(e._lean || 0) * 0.1, sy, 0, 0);
    drawSpr(ctx, fr, 0, 0, flip, e.alpha * (e === G.player && G.invuln > 0 && !G.mount ? 0.6 + 0.4 * Math.sin(G.t * 20) : 1));
    if (e.hit > 0) { ctx.globalCompositeOperation = 'lighter'; drawSpr(ctx, fr, 0, 0, flip, Math.min(1, e.hit * 4)); ctx.globalCompositeOperation = 'source-over'; }
  }
  ctx.restore(); ctx.globalAlpha = 1;
  if (e === G.player && G.fishing && fr.tip) {
    const f = G.fishing, bob = f.bit ? Math.sin(G.t * 30) * 1.5 + 2 : Math.sin(G.t * 3) * 0.6;
    const tx = x - (flip ? -1 : 1) * (fr.ax - fr.tip[0]), ty = y - fr.ay + fr.tip[1], bx = f.bx, by = f.by + bob;
    ctx.strokeStyle = 'rgba(225,230,235,0.75)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + bx) / 2, Math.max(ty, by) + (f.bit ? 0 : 6), bx, by); ctx.stroke();
  }
}
function drawWater(ctx, chunks, vis) {
  const t = G.t; ctx.lineCap = 'round';
  for (const ch of chunks) {
    // shore foam / wet rim (cached points, cheap even on mobile)
    if (ch.shores) for (const s of ch.shores) {
      if (!vis(s.x, s.y, 16)) continue;
      const a = 0.22 + 0.10 * Math.sin(t * 1.4 + s.ph);
      ctx.fillStyle = `rgba(210,230,236,${a})`;
      ctx.beginPath(); ctx.ellipse(s.x + Math.sin(t * 0.6 + s.ph) * 0.8, s.y, 3.4, 1.3, 0, 0, TAU); ctx.fill();
    }
    for (const r of ch.ripples) {
      if (!vis(r.x, r.y, 24)) continue;
      const ph = (t * 0.7 + r.ph) % 6, a = Math.sin(ph / 6 * Math.PI) * 0.32; if (a < 0.02) continue;
      const x = r.x + Math.sin(t * 0.35 + r.ph) * 6, y = r.y + Math.cos(t * 0.22 + r.ph) * 1.2;
      ctx.strokeStyle = `rgba(190,220,230,${a})`; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(x - 7 - ph * 0.4, y); ctx.quadraticCurveTo(x, y - 1.4, x + 7 + ph * 0.4, y); ctx.stroke();
      // second, slower ring
      if (ph > 1.5 && ph < 4.5) {
        ctx.strokeStyle = `rgba(170,200,220,${a * 0.55})`; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.ellipse(x, y + 0.4, 4 + ph * 0.6, 1.5 + ph * 0.15, 0, 0, TAU); ctx.stroke();
      }
    }
    for (const l of ch.lilies) if (vis(l.x, l.y, 20)) drawSpr(ctx, ENV.lilies[l.i], l.x + Math.sin(t * 0.6 + l.ph) * 0.8, l.y + Math.cos(t * 0.5 + l.ph) * 0.4);
    if (ch.ripples.length && Math.random() < 0.002 * ch.ripples.length / 20 && (!G.fishJ || t > G.fishJ.t + 1.2)) { const r = ch.ripples[(Math.random() * ch.ripples.length) | 0]; if (vis(r.x, r.y)) G.fishJ = { t, x: r.x, y: r.y }; }
  }
  if (G.fishJ && t - G.fishJ.t < 1.2) { const k = (t - G.fishJ.t) / 1.2; ctx.strokeStyle = `rgba(200,225,235,${0.5 * (1 - k)})`; ctx.lineWidth = 0.7; for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.ellipse(G.fishJ.x, G.fishJ.y, 3 + k * 16 + j * 5, (3 + k * 16 + j * 5) * 0.35, 0, 0, TAU); ctx.stroke(); } if (k < 0.3) { const h = Math.sin(k / 0.3 * Math.PI) * 8; D.ell(ctx, G.fishJ.x + k * 20, G.fishJ.y - h, 2.6, 1, '#9ab0b8', OUT, 0.4, -0.5); } }
}
function drawTraderMark(ctx, e) {
  const y = e.y - charTop(e.key) - 9 + Math.sin((G.t || 0) * 3) * 1.6;
  ctx.save();
  ctx.globalAlpha = 0.96;
  D.ell(ctx, e.x, y + 5.6, 5.2, 1.7, 'rgba(0,0,0,0.35)', null);
  D.ell(ctx, e.x, y, 5, 5, '#f0c040', '#6a4010', 0.9);
  D.ell(ctx, e.x, y, 3.1, 3.1, '#ffe27a', '#b07a18', 0.7);
  D.ell(ctx, e.x - 1.3, y - 1.6, 1.5, 1.1, 'rgba(255,255,230,0.85)', null);
  ctx.restore();
}
function drawPrompt(ctx, x, y, label, name) {
  ctx.font = '7px ' + WFONT; ctx.textAlign = 'left';
  const key = 'E'; const tw = ctx.measureText(label).width, w = tw + 15, h = 11, bob = Math.sin(G.t * 4) * 0.8;
  const X = Math.round(x - w / 2), Y = Math.round(y - h + bob);
  ctx.fillStyle = 'rgba(18,15,13,0.88)'; ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.fill(); ctx.strokeStyle = 'rgba(214,170,100,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
  ctx.fillStyle = '#e8b45a'; ctx.beginPath(); ctx.rect(X + 2, Y + 2, 7, 7); ctx.fill(); ctx.fillStyle = '#1a1410'; ctx.font = '6px ' + WFONT; ctx.textAlign = 'center'; ctx.fillText(key, X + 5.5, Y + 7.6);
  ctx.fillStyle = '#f2e6cf'; ctx.font = '7px ' + WFONT; ctx.textAlign = 'left'; ctx.fillText(label, X + 11.5, Y + 8);
  if (name) { ctx.font = '6.5px ' + WFONT; ctx.textAlign = 'center'; ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(name, x, Y - 3); ctx.fillStyle = '#ffd890'; ctx.fillText(name, x, Y - 3); }
}
function entFrame(e) {
  const key = e.key, def = CHARS[key]; let dir = e.dir, flip = e.dir === 'side' ? e.flip : false;
  if (def.type !== 'h') return { fr: charFrame(key, dir, (e.dead || e.down) ? 'idle' : e.anim, (e.dead || e.down) ? 0 : e.at), flip: e.flip };
  const pl = e === G.player; let anim = e.anim, t = e.at, it = pl ? heldItem() : (def.hold || (e.key === 'bandit' ? 'pistol' : 'fist'));
  if (e.dead || e.down) { anim = 'die'; t = Math.min(3, (e.dead ? e.deadT : e.downT) / 0.13); if (dir !== 'side') { dir = 'side'; flip = e.flip; } }
  else if (pl && G.fishing) { anim = G.fishing.bit ? 'reel' : 'fish'; it = 'rod'; dir = 'up'; flip = false; t = G.t * (G.fishing.bit ? 12 : 2.5); }
  else if (anim === 'attack') { it = pl ? (e.atkItem || it) : it; anim = 'atk'; const a = SPR[key][dir]['atk:' + it]; const n = a ? a.length : 1; t = Math.min(n - 1, Math.floor((e.atkP || 0) * n)); }
  else if (e.hit > 0.04 || (pl && G.redT > 0.2)) { anim = 'hurt'; t = 0; }
  else if (anim === 'walk' && e.run) anim = 'run';
  return { fr: charFrame(key, dir, anim, t, it), flip };
}
function drawFire(ctx, x, y, s, fl) {
  const t = G.t;
  for (let i = 0; i < 7; i++) {
    const ph = t * (5 + i * 0.7) + i * 1.9, ox = Math.sin(ph) * 2.2 * s + (i - 3) * 1.7 * s, h = (14 + 6 * Math.sin(ph * 1.3) + (i % 3) * 3) * s * fl, w = (4.2 - Math.abs(i - 3) * 0.5) * s;
    const g = ctx.createLinearGradient(0, y, 0, y - h); g.addColorStop(0, 'rgba(255,170,60,0.85)'); g.addColorStop(0.45, 'rgba(255,110,30,0.6)'); g.addColorStop(1, 'rgba(200,40,10,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + ox - w, y); ctx.quadraticCurveTo(x + ox - w * 0.8, y - h * 0.5, x + ox + Math.sin(ph * 2) * 2 * s, y - h); ctx.quadraticCurveTo(x + ox + w * 0.8, y - h * 0.5, x + ox + w, y); ctx.closePath(); ctx.fill();
  }
  const g2 = ctx.createRadialGradient(x, y - 3 * s, 0, x, y - 3 * s, 7 * s); g2.addColorStop(0, 'rgba(255,240,190,0.95)'); g2.addColorStop(1, 'rgba(255,160,60,0)'); ctx.fillStyle = g2; ctx.fillRect(x - 8 * s, y - 11 * s, 16 * s, 16 * s);
}
function drawParticles(ctx, glow) {
  for (const p of G.parts) {
    const a = clamp(p.life / p.max, 0, 1);
    if (glow) {
      if (p.k === 'ember') { const s = 0.8 + Math.sin(G.t * 20 + p.ph) * 0.3; ctx.fillStyle = `rgba(255,${150 + a * 80 | 0},60,${a})`; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
      else if (p.k === 'tracer') { D.line(ctx, [[p.x, p.y], [p.x2, p.y2]], `rgba(255,230,160,${a})`, 0.9); }
      else if (p.k === 'muzzle') { const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 8); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - 8, p.y - 8, 16, 16); }
      continue;
    }
    if (p.k === 'smoke') { const k = p.chim ? Math.min(1, (p.max - p.life) * 2) * a * 0.72 : a * 0.34, s = p.s * 2.4; ctx.globalAlpha = k; ctx.drawImage(p.chim ? AMB.spr.puff : AMB.spr.puffD, p.x - s / 2, p.y - s / 2, s, s); ctx.globalAlpha = 1; }
    else if (p.k === 'leaf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.landed ? 0.5 : Math.sin(G.t * 3 + p.ph) * 1.2); ctx.globalAlpha = clamp(p.life, 0, 1); D.ell(ctx, 0, 0, 1.8, 1, p.col, 'rgba(30,20,10,0.6)', 0.4); ctx.restore(); ctx.globalAlpha = 1; }
    else if (p.k === 'blood') { ctx.fillStyle = rgba(p.col, a); ctx.fillRect(p.x - 0.8, p.y - 0.8, 1.6, 1.6); }
    else if (p.k === 'shell') { ctx.fillStyle = '#e8b848'; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); ctx.fillStyle = '#7a5418'; ctx.fillRect(Math.round(p.x) + 1, Math.round(p.y), 1, 1); }
    else if (p.k === 'splash') { ctx.fillStyle = `rgba(190,220,240,${a})`; ctx.fillRect(p.x - 0.6, p.y - 0.6, 1.2, 1.2); }
    else if (p.k === 'dust') { ctx.fillStyle = `rgba(150,130,100,${a * 0.4})`; ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 + (1 - a) * 2, 0, TAU); ctx.fill(); }
    else if (p.k === 'heart') { if (p.max - p.life < (p.d || 0)) continue; ctx.globalAlpha = a; ctx.fillStyle = '#ff5a6a'; ctx.font = '8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❤', p.x, p.y); ctx.globalAlpha = 1; }
    else if (p.k === 'icon') { ctx.globalAlpha = clamp(a * 2, 0, 1); ctx.drawImage(ICON[p.id], p.x - 6, p.y - 6, 12, 12); ctx.globalAlpha = 1; }
    else if (p.k === 'coin') { ctx.globalAlpha = clamp(a * 2, 0, 1); D.ell(ctx, p.x, p.y, 2.6, 2.6, '#f0c040', OUT, 0.6); D.ell(ctx, p.x - 0.6, p.y - 0.6, 0.9, 0.9, '#fff0a0', null); ctx.font = '7px ' + WFONT; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd860'; ctx.fillText('+' + p.val, p.x + 4, p.y + 2.5); ctx.globalAlpha = 1; }
  }
}

function bandCanvas(cv, step, dith, rc) {
  const X0 = rc ? rc[0] : 0, Y0 = rc ? rc[1] : 0, RW = rc ? rc[2] : cv.width, RH = rc ? rc[3] : cv.height; if (RW <= 0 || RH <= 0) return;
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(X0, Y0, RW, RH), d = im.data, W = RW;
  for (let i = 0, n = d.length; i < n; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); if (m < 3) { d[i] = d[i + 1] = d[i + 2] = 0; continue; }
    let t = 0; if (dith) { const p = i >> 2; t = BAYER4[((p / W | 0) & 3) * 4 + (p % W & 3)] * dith; }
    const q = Math.min(255, Math.max(0, Math.round((m + t) / step) * step)), k = q / m; d[i] = Math.min(255, d[i] * k); d[i + 1] = Math.min(255, d[i + 1] * k); d[i + 2] = Math.min(255, d[i + 2] * k); }
  x.putImageData(im, X0, Y0);
}
// world colour pass: snap every rendered pixel to the art palette (kills any AA from live vector drawing)
function paletteFrame(cv) {
  const x = cv.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, cv.width, cv.height), d = new Uint32Array(im.data.buffer);
  for (let i = 0, n = d.length; i < n; i++) { const v = d[i]; d[i] = 0xff000000 | PAL_LUT[(((v & 255) >> 3) << 10) | ((((v >> 8) & 255) >> 3) << 5) | (((v >> 16) & 255) >> 3)]; }
  x.putImageData(im, 0, 0);
}

function paintLightCone(lcx, lz, cx, cy, p, held, k) {
  if (!lcx || !p) return;
  const X = (p.x - cx) * lz, Y = (p.y - 10 - cy) * lz;
  const dir = p.dir || 'down';
  const ang = dir === 'up' ? -Math.PI / 2 : dir === 'down' ? Math.PI / 2 : (p.flip ? Math.PI : 0);
  const reach = (held ? 210 : 150) * lz, spread = held ? 0.52 : 0.42, kk = Math.min(1, k);
  lcx.save();
  lcx.globalCompositeOperation = 'lighter';
  lcx.translate(X, Y);
  lcx.rotate(ang);
  const g = lcx.createRadialGradient(0, 0, 2 * lz, 0, 0, reach);
  g.addColorStop(0, `rgba(255,236,190,${0.95 * kk})`);
  g.addColorStop(0.28, `rgba(255,210,140,${0.55 * kk})`);
  g.addColorStop(0.65, `rgba(255,170,80,${0.22 * kk})`);
  g.addColorStop(1, 'rgba(255,150,60,0)');
  lcx.fillStyle = g;
  lcx.beginPath(); lcx.moveTo(0, 0); lcx.arc(0, 0, reach, -spread, spread); lcx.closePath(); lcx.fill();
  // softer outer falloff
  const g2 = lcx.createRadialGradient(0, 0, reach * 0.2, 0, 0, reach * 1.15);
  g2.addColorStop(0, `rgba(255,200,120,${0.18 * kk})`);
  g2.addColorStop(1, 'rgba(255,180,80,0)');
  lcx.fillStyle = g2;
  lcx.beginPath(); lcx.moveTo(0, 0); lcx.arc(0, 0, reach * 1.15, -spread * 1.25, spread * 1.25); lcx.closePath(); lcx.fill();
  lcx.restore();
}

function ambientColor() {
  const h = G.time / 60;
  // deep blue-black night, with a clear dusk (warm) and dawn (cool then rose) so 18–22 / 4.5–7 actually read as transitions
  const keys = [
    [0, [0.028, 0.036, 0.07]],
    [4.5, [0.028, 0.036, 0.07]],
    [5.3, [0.07, 0.09, 0.16]],
    [6.0, [0.38, 0.30, 0.38]],
    [6.6, [0.78, 0.62, 0.52]],
    [7.2, [1, 0.96, 0.9]],
    [16.5, [1, 0.97, 0.92]],
    [17.6, [0.98, 0.78, 0.52]],
    [18.6, [0.70, 0.42, 0.30]],
    [19.5, [0.22, 0.16, 0.28]],
    [20.6, [0.07, 0.08, 0.14]],
    [21.8, [0.028, 0.036, 0.07]],
    [24, [0.028, 0.036, 0.07]]
  ];
  for (let i = 0; i < keys.length - 1; i++) if (h >= keys[i][0] && h <= keys[i + 1][0]) { const t = smooth((h - keys[i][0]) / (keys[i + 1][0] - keys[i][0])); return keys[i][1].map((v, k) => lerp(v, keys[i + 1][1][k], t)); }
  return [1, 1, 1];
}
function fireFlicker(seed = 0) { const t = G.t; return 0.82 + 0.1 * Math.sin(t * 11 + seed) * Math.sin(t * 7.3 + seed * 2) + 0.08 * Math.sin(t * 23 + seed * 3); }
function caveExitUrgent() {
  const S = G.scene; if (!S || S.kind !== 'cave') return false;
  if (G.cleared[S.id] !== undefined) return true;
  const chest = S.inter && S.inter.find(i => i.k === 'loot');
  if (chest && lootedRecently(chest.id)) return true;
  if (S.spawns && S.spawns.some(s => s.id === S.id + 'boss') && !G.ents.some(e => e.id === S.id + 'boss' && !e.dead)) return true;
  return false;
}
function drawCaveExitGlow(ctx) {
  const S = G.scene, e = S.exit; if (!e) return;
  const x = e.x, y = e.y + 14, pul = 0.72 + 0.28 * Math.sin(G.t * 2.15);
  ctx.save();
  // floor spill
  const spill = ctx.createRadialGradient(x, y + 6, 3, x, y + 8, 70);
  spill.addColorStop(0, `rgba(255,248,220,${0.55 * pul})`); spill.addColorStop(0.45, `rgba(210,225,255,${0.22 * pul})`); spill.addColorStop(1, 'rgba(200,220,255,0)');
  ctx.fillStyle = spill; ctx.beginPath(); ctx.ellipse(x, y + 8, 54, 28, 0, 0, TAU); ctx.fill();
  // daylight doorway
  const sky = ctx.createLinearGradient(x, y - 30, x, y + 30);
  sky.addColorStop(0, `rgba(170,210,255,${0.85 * pul})`); sky.addColorStop(0.5, `rgba(255,236,200,${0.9 * pul})`); sky.addColorStop(1, `rgba(255,248,220,${0.35 * pul})`);
  ctx.fillStyle = sky; ctx.beginPath(); ctx.moveTo(x - 20, y + 26); ctx.lineTo(x - 18, y - 6); ctx.quadraticCurveTo(x, y - 34, x + 18, y - 6); ctx.lineTo(x + 20, y + 26); ctx.closePath(); ctx.fill();
  // stone rim
  ctx.strokeStyle = `rgba(255,236,190,${0.55 * pul})`; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x - 22, y + 26); ctx.lineTo(x - 20, y - 6); ctx.quadraticCurveTo(x, y - 36, x + 20, y - 6); ctx.lineTo(x + 22, y + 26); ctx.stroke();
  // shafts into the cave (north / -Y)
  if (SMOOTH && !MOBILE) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.22 + Math.sin(G.t * 1.4 + i) * 0.04, len = 70 + pul * 18, w = 5 - Math.abs(i);
      const g = ctx.createLinearGradient(x, y, x + Math.sin(a) * len, y - Math.cos(a) * len);
      g.addColorStop(0, `rgba(255,244,210,${0.28 * pul})`); g.addColorStop(1, 'rgba(255,244,210,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w, y + 4); ctx.lineTo(x + Math.sin(a) * len - w * 0.3, y - Math.cos(a) * len); ctx.lineTo(x + Math.sin(a) * len + w * 0.3, y - Math.cos(a) * len); ctx.lineTo(x + w, y + 4); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
}
function drawCaveExitHud(ctx, cam, cx, cy) {
  const S = G.scene, e = S.exit, p = G.player; if (!e || !p) return;
  const urgent = caveExitUrgent();
  const d = Math.hypot(e.x - p.x, e.y - p.y);
  const on = e.x > cam.x - 24 && e.x < cam.x + cam.w + 24 && e.y > cam.y - 24 && e.y < cam.y + cam.h + 28;
  if (on && d < 220) {
    const pul = 0.75 + 0.25 * Math.sin(G.t * 2.4);
    const lab = T('caveExit');
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const font = (SMOOTH ? '700 9px Oswald, "Arial Narrow", sans-serif' : '8px Tiny5, monospace');
    ctx.font = font;
    const tw = ctx.measureText(lab).width, y = e.y - 44 + Math.sin(G.t * 2.2) * 1.2;
    ctx.globalAlpha = 0.55 + 0.35 * pul;
    ctx.fillStyle = 'rgba(12,10,8,0.78)'; ctx.fillRect(e.x - tw / 2 - 5, y - 7, tw + 10, 14);
    ctx.strokeStyle = `rgba(255,220,140,${0.7 * pul})`; ctx.lineWidth = 0.8; ctx.strokeRect(e.x - tw / 2 - 5, y - 7, tw + 10, 14);
    ctx.fillStyle = '#ffe9a8'; ctx.shadowColor = 'rgba(255,220,140,0.8)'; ctx.shadowBlur = SMOOTH ? 6 : 0;
    ctx.fillText(lab, e.x, y + 0.5); ctx.restore();
  }
  if (on && !urgent && d < 220) return;
  if (on) return;
  // edge-of-screen arrow (full canvas / screen space)
  const sw = SCR.width, sh = SCR.height;
  let sx = (e.x - cx) / cam.w * sw, sy = (e.y - cy) / cam.h * sh;
  const padX = sw * 0.07, padT = sh * 0.2, padB = sh * 0.24;
  const x0 = padX, y0 = padT, x1 = sw - padX, y1 = sh - padB;
  if (sx >= x0 && sx <= x1 && sy >= y0 && sy <= y1) return;
  const cx0 = sw / 2, cy0 = sh / 2, dx = sx - cx0, dy = sy - cy0;
  const tx = dx === 0 ? 1e9 : (dx > 0 ? (x1 - cx0) / dx : (x0 - cx0) / dx);
  const ty = dy === 0 ? 1e9 : (dy > 0 ? (y1 - cy0) / dy : (y0 - cy0) / dy);
  const tHit = Math.min(tx > 0 ? tx : 1e9, ty > 0 ? ty : 1e9);
  const ax = cx0 + dx * tHit, ay = cy0 + dy * tHit;
  const ang = Math.atan2(dy, dx);
  const pul = urgent ? 0.72 + 0.28 * Math.sin(G.t * 3.2) : 0.55 + 0.2 * Math.sin(G.t * 2);
  const sc = Math.max(2.4, Math.min(sw, sh) / 280);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(ax, ay); ctx.rotate(ang); ctx.scale(sc, sc);
  ctx.globalAlpha = 0.55 + 0.45 * pul;
  ctx.fillStyle = 'rgba(12,10,8,0.88)'; ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-11, 12); ctx.lineTo(-6, 0); ctx.lineTo(-11, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = urgent ? '#ffe08a' : '#e8d8a8'; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(-8, 9); ctx.lineTo(-4, 0); ctx.lineTo(-8, -9); ctx.closePath(); ctx.fill();
  if (urgent) {
    ctx.rotate(-ang);
    ctx.font = SMOOTH ? '700 12px Oswald, "Arial Narrow", sans-serif' : '11px Tiny5, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    const inx = cx0 - ax, iny = cy0 - ay, il = Math.hypot(inx, iny) || 1;
    const lx = (inx / il) * 20, ly = (iny / il) * 20;
    ctx.strokeText(T('caveExit'), lx, ly); ctx.fillStyle = '#ffe9a8'; ctx.fillText(T('caveExit'), lx, ly);
  }
  ctx.restore();
}
