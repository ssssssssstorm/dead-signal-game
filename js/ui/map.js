'use strict';
// ===== Minimap + full map: cached chunk thumbnails, fog-of-war bitset, Field-kit HUD =====
const MAP = {
  TS: 32, thumbs: new Map(), queue: [],
  // full-map view (world pixels per canvas pixel inverted via zoom)
  z: 0.7, x: 0, y: 0, dragging: 0, pointers: new Map(),
};

function mapKey(cx, cy) { return cx + ',' + cy; }
function mapHas(cx, cy) { return !!(G.explored && G.explored.has(mapKey(cx, cy))); }
function mapRevealAt(x, y) {
  if (!G.started || !G.player) return;
  const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
  if (!G.explored) G.explored = new Set();
  let dirty = false;
  // current chunk only (fog of war on the full map); neighbours appear on the radar once visited
  const k = mapKey(cx, cy);
  if (!G.explored.has(k)) { G.explored.add(k); dirty = true; }
  if (dirty) saveSoon();
  if (!MAP.thumbs.has(k)) MAP.queue.push([cx, cy]);
}
function packExplored(set) {
  if (!set || !set.size) return '';
  const n = set.size, u = new Uint8Array(n * 4), v = new DataView(u.buffer);
  let i = 0;
  for (const k of set) { const p = k.split(','); v.setInt16(i, +p[0], true); v.setInt16(i + 2, +p[1], true); i += 4; }
  let s = ''; for (let j = 0; j < u.length; j++) s += String.fromCharCode(u[j]);
  try { return btoa(s); } catch (e) { return ''; }
}
function unpackExplored(s) {
  const out = new Set();
  if (!s) return out;
  try {
    const bin = atob(s), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const v = new DataView(u.buffer);
    for (let i = 0; i + 3 < u.length; i += 4) out.add(v.getInt16(i, true) + ',' + v.getInt16(i + 2, true));
  } catch (e) {}
  return out;
}
function mapLift(t) {
  const TS = t.width, x = t.getContext('2d'), id = x.getImageData(0, 0, TS, TS), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i]     = Math.min(255, 28 + d[i] * 1.55);
    d[i + 1] = Math.min(255, 28 + d[i + 1] * 1.55);
    d[i + 2] = Math.min(255, 20 + d[i + 2] * 1.45);
  }
  x.putImageData(id, 0, 0);
  return t;
}
function mapCapture(c) {
  if (!c || !c.ground) return;
  const TS = MAP.TS, [t, x] = mkCanvas(TS, TS);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'low';
  x.drawImage(c.ground, 0, 0, TS, TS);
  mapLift(t);
  MAP.thumbs.set(mapKey(c.cx, c.cy), t);
}
function mapThumb(cx, cy) {
  const k = mapKey(cx, cy);
  const hit = MAP.thumbs.get(k); if (hit) return hit;
  // cheap procedural fallback for explored (or radar) chunks whose ground was evicted
  const TS = MAP.TS, [t, ctx] = mkCanvas(TS, TS), id = ctx.createImageData(TS, TS), d = id.data, step = CS / TS, X0 = cx * CS, Y0 = cy * CS;
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const wx = X0 + (i + 0.5) * step, wy = Y0 + (j + 0.5) * step, o = (j * TS + i) * 4;
    const wv = waterRaw(wx, wy), rd = roadDist(wx, wy);
    let r, g, b;
    if (wv > 0 && rd > ROAD_HW + 2) { r = 46; g = 92; b = 148; }
    else if (rd < ROAD_HW) { r = 110; g = 108; b = 104; }
    else if (rd < ROAD_HW + 10) { r = 150; g = 136; b = 92; }
    else {
      const bi = biome(wx, wy), forest = bi.forest, rocky = bi.rocky, autumn = bi.autumn;
      r = 96 + autumn * 50 - forest * 18 + rocky * 22;
      g = 124 - autumn * 16 - forest * 20 + rocky * 6;
      b = 58 - forest * 6 + rocky * 18;
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  ctx.putImageData(id, 0, 0);
  mapLift(t);
  MAP.thumbs.set(k, t);
  return t;
}
function mapResetThumbs() { MAP.thumbs.clear(); MAP.queue.length = 0; }
function mapNewWorld() { G.explored = new Set(); mapResetThumbs(); }

function mapWanted() { return G.minimap !== false; }
function mapApplyVis() {
  const wrap = document.getElementById('minimap'); if (!wrap) return;
  // Show during gameplay (dialogs included). Hide only if the setting is off
  // or the whole HUD is down (main menu). Full-screen modals sit on top.
  const on = mapWanted() && !document.body.classList.contains('hud-off');
  wrap.classList.toggle('off', !on);
  wrap.classList.toggle('collapsed', on && !!(G.mapCollapsed));
  wrap.setAttribute('aria-hidden', on ? 'false' : 'true');
}
function setMinimap(on) {
  G.minimap = !!on;
  try { localStorage.setItem('ds_minimap', on ? '1' : '0'); } catch (e) {}
  mapApplyVis(); saveSoon();
  if (G.uiOpen === 'settings') UI.renderSettings();
}
function setMapCollapsed(on) {
  G.mapCollapsed = !!on;
  try { localStorage.setItem('ds_mapcol', on ? '1' : '0'); } catch (e) {}
  mapApplyVis(); saveSoon();
}

function mapPoi(wx, wy, rad, all) {
  const out = [];
  const inR = (x, y) => Math.hypot(x - wx, y - wy) < rad;
  if (WG.home && WG.home.b) { const b = WG.home.b, x = b.x + (b.door || b.w / 2), y = b.y + b.h; if (all || inR(x, y)) if (all ? mapHas(Math.floor(x / CS), Math.floor(y / CS)) : true) out.push({ k: 'home', x, y }); }
  if (WG.tower) { const x = WG.tower.x, y = WG.tower.y; if ((all || inR(x, y)) && (all ? mapHas(Math.floor(x / CS), Math.floor(y / CS)) : true)) out.push({ k: 'tower', x, y }); }
  const n = Math.ceil(rad / RS) + 1, i0 = Math.round(wx / RS), j0 = Math.round(wy / RS);
  const iA = all ? Math.round((wx - rad) / RS) : i0 - n, iB = all ? Math.round((wx + rad) / RS) : i0 + n;
  const jA = all ? Math.round((wy - rad) / RS) : j0 - n, jB = all ? Math.round((wy + rad) / RS) : j0 + n;
  for (let j = jA; j <= jB; j++) for (let i = iA; i <= iB; i++) {
    const V = village(i, j); if (!V) continue;
    if (V.camp && (all || inR(V.camp.x, V.camp.y)) && (!all || mapHas(Math.floor(V.camp.x / CS), Math.floor(V.camp.y / CS)))) out.push({ k: 'camp', x: V.camp.x, y: V.camp.y });
    for (const b of V.buildings) if (b.role === 'trader') {
      const x = b.x + b.w / 2, y = b.y + b.h;
      if ((all || inR(x, y)) && (!all || mapHas(Math.floor(x / CS), Math.floor(y / CS)))) out.push({ k: 'trader', x, y });
    }
  }
  const cx0 = Math.floor((wx - rad) / CS), cy0 = Math.floor((wy - rad) / CS), cx1 = Math.floor((wx + rad) / CS), cy1 = Math.floor((wy + rad) / CS);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (all && !mapHas(cx, cy)) continue;
    const s = site(cx, cy); if (!s) continue;
    if (s.type === 'cave' && (all || inR(s.x, s.y))) out.push({ k: 'cave', x: s.x, y: s.y });
    if (s.type === 'camp' && (all || inR(s.x, s.y))) out.push({ k: 'camp', x: s.x, y: s.y });
    if (s.type === 'cabin' && s.b && s.b.role === 'trader') { const x = s.b.x + s.b.w / 2, y = s.b.y + s.b.h; if (all || inR(x, y)) out.push({ k: 'trader', x, y }); }
  }
  const qt = typeof questTarget === 'function' ? questTarget() : null;
  if (qt) out.push({ k: 'quest', x: qt.x, y: qt.y });
  return out;
}

function mapIcon(ctx, k, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.beginPath();
  if (k === 'home') {
    ctx.fillStyle = '#e8c060'; ctx.strokeStyle = '#3a2408'; ctx.lineWidth = 0.9;
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.85, -s * 0.15); ctx.lineTo(s * 0.85, s * 0.8); ctx.lineTo(-s * 0.85, s * 0.8); ctx.lineTo(-s * 0.85, -s * 0.15); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (k === 'tower') {
    ctx.strokeStyle = '#d8a040'; ctx.fillStyle = '#d8a040'; ctx.lineWidth = 1.2;
    ctx.moveTo(0, s * 0.7); ctx.lineTo(0, -s * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 0.55, s * 0.28, 0, TAU); ctx.fill();
  } else if (k === 'trader') {
    ctx.fillStyle = '#f0c040'; ctx.strokeStyle = '#4a3008'; ctx.lineWidth = 0.8;
    ctx.arc(0, 0, s * 0.7, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4a3008'; ctx.font = 'bold ' + (s * 1.15) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('¢', 0, 0.4);
  } else if (k === 'cave') {
    ctx.fillStyle = '#6a6e72'; ctx.strokeStyle = '#1a1814'; ctx.lineWidth = 0.8;
    ctx.moveTo(-s, s * 0.55); ctx.lineTo(-s * 0.2, -s * 0.7); ctx.lineTo(s * 0.35, -s * 0.15); ctx.lineTo(s, s * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (k === 'camp') {
    ctx.fillStyle = '#c06030'; ctx.strokeStyle = '#2a1208'; ctx.lineWidth = 0.8;
    ctx.moveTo(0, -s * 0.75); ctx.lineTo(s * 0.8, s * 0.55); ctx.lineTo(-s * 0.8, s * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (k === 'quest') {
    const pulse = 0.75 + Math.sin((G.t || 0) * 6) * 0.25;
    ctx.fillStyle = '#ff4a3a'; ctx.strokeStyle = '#4a0808'; ctx.lineWidth = 0.9;
    ctx.arc(0, 0, s * 0.55 * pulse, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (k === 'enemy') {
    ctx.fillStyle = 'rgba(220,40,30,0.95)'; ctx.arc(0, 0, s * 0.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function mapArrow(ctx, x, y, dir, flip, s) {
  let a = 0;
  if (dir === 'down') a = Math.PI; else if (dir === 'up') a = 0; else a = flip ? -Math.PI / 2 : Math.PI / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#1a0e02'; ctx.lineWidth = Math.max(1.4, s * 0.18);
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.7, s * 0.7); ctx.lineTo(0, s * 0.3); ctx.lineTo(-s * 0.7, s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function mapDrawTerrain(ctx, x0, y0, x1, y1, scale, fog, style) {
  const cx0 = Math.floor(x0 / CS), cy0 = Math.floor(y0 / CS), cx1 = Math.floor(x1 / CS), cy1 = Math.floor(y1 / CS);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const dx = (cx * CS - x0) * scale, dy = (cy * CS - y0) * scale, dw = CS * scale, dh = CS * scale;
    if (fog && !mapHas(cx, cy)) {
      if (style === 'paper') continue; // leave stained paper
      ctx.fillStyle = '#2e2a24';
      ctx.fillRect(dx, dy, dw + 0.5, dh + 0.5);
      continue;
    }
    const th = mapThumb(cx, cy);
    if (th) ctx.drawImage(th, dx, dy, dw + 0.5, dh + 0.5);
  }
}

function mapDrawMini() {
  const cv = document.getElementById('mini-cv'); if (!cv || !G.player) return;
  const wrap = document.getElementById('minimap');
  if (!wrap || wrap.classList.contains('off') || wrap.classList.contains('collapsed') || !G.started) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const css = cv.clientWidth || 120;
  if (cv.width !== Math.round(css * dpr)) { cv.width = Math.round(css * dpr); cv.height = Math.round(css * dpr); }
  const ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const w = css, h = css;
  ctx.clearRect(0, 0, w, h);
  const p = G.scene === WORLD ? G.player : (G.worldPos || G.player);
  const px = (G.scene === WORLD ? G.player.x : (G.worldPos ? G.worldPos.x : G.player.x));
  const py = (G.scene === WORLD ? G.player.y : (G.worldPos ? G.worldPos.y : G.player.y));
  // ~11 tiles of world around the player (a chunk is 512)
  const view = 360, scale = w / (view * 2);
  const x0 = px - view, y0 = py - view, x1 = px + view, y1 = py + view;
  ctx.save();
  ctx.beginPath(); const rr = 8; ctx.moveTo(rr, 0); ctx.arcTo(w, 0, w, h, rr); ctx.arcTo(w, h, 0, h, rr); ctx.arcTo(0, h, 0, 0, rr); ctx.arcTo(0, 0, w, 0, rr); ctx.closePath(); ctx.clip();
  ctx.fillStyle = '#1a1812'; ctx.fillRect(0, 0, w, h);
  ctx.translate(0, 0);
  // draw in canvas space: world -> (world-x0)*scale
  mapDrawTerrain(ctx, x0, y0, x1, y1, scale, true, 'mini');
  const pois = mapPoi(px, py, view * 1.15, false);
  for (const o of pois) {
    if (o.k !== 'quest' && !mapHas(Math.floor(o.x / CS), Math.floor(o.y / CS))) continue;
    mapIcon(ctx, o.k, (o.x - x0) * scale, (o.y - y0) * scale, o.k === 'quest' ? 6 : 5);
  }
  if (G.scene === WORLD) {
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && Math.hypot(e.x - px, e.y - py) < view) {
      mapIcon(ctx, 'enemy', (e.x - x0) * scale, (e.y - y0) * scale, 3.4);
    }
  }
  mapArrow(ctx, (px - x0) * scale, (py - y0) * scale, G.player.dir, G.player.flip, Math.max(7, w * 0.1));
  ctx.restore();
}

function mapDrawFull() {
  const cv = document.getElementById('map-cv'); if (!cv || !G.player) return;
  const box = cv.parentElement, cssW = box.clientWidth, cssH = box.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) { cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = cssW, H = cssH;
  ctx.fillStyle = '#cbb892'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(80,60,30,0.06)';
  for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 1);
  const z = MAP.z, x0 = MAP.x - W / 2 / z, y0 = MAP.y - H / 2 / z, x1 = MAP.x + W / 2 / z, y1 = MAP.y + H / 2 / z;
  ctx.save();
  mapDrawTerrain(ctx, x0, y0, x1, y1, z, true, 'paper');
  // grid of unexplored stays as stained paper (already filled)
  const pois = mapPoi(MAP.x, MAP.y, Math.hypot(W, H) / z, true);
  for (const o of pois) mapIcon(ctx, o.k, (o.x - x0) * z, (o.y - y0) * z, o.k === 'quest' ? 8 : 7);
  const p = G.player, px = G.scene === WORLD ? p.x : (G.worldPos ? G.worldPos.x : p.x), py = G.scene === WORLD ? p.y : (G.worldPos ? G.worldPos.y : p.y);
  mapArrow(ctx, (px - x0) * z, (py - y0) * z, p.dir, p.flip, 9);
  ctx.restore();
}

MAP.init = function () {
  try { if (G.minimap === undefined) G.minimap = localStorage.getItem('ds_minimap') !== '0'; } catch (e) { G.minimap = true; }
  try { if (G.mapCollapsed === undefined) G.mapCollapsed = localStorage.getItem('ds_mapcol') === '1'; } catch (e) { G.mapCollapsed = false; }
  const hide = document.getElementById('b-map-hide');
  const icon = document.getElementById('b-map-icon');
  const cv = document.getElementById('mini-cv');
  if (hide) hide.onclick = (e) => { e.stopPropagation(); ev('click'); setMapCollapsed(true); };
  if (icon) {
    let hold = 0;
    icon.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); hold = setTimeout(() => { hold = 0; ev('click'); setMapCollapsed(false); }, 450); };
    const clear = () => { if (hold) { clearTimeout(hold); hold = 0; ev('click'); UI.toggle('map'); } };
    icon.onpointerup = clear; icon.onpointercancel = () => { if (hold) { clearTimeout(hold); hold = 0; } };
    icon.onclick = (e) => e.stopPropagation();
  }
  const wrap = document.getElementById('minimap');
  if (wrap) wrap.onclick = () => { if (document.getElementById('minimap').classList.contains('collapsed')) return; ev('click'); UI.toggle('map'); };
  if (cv) cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); ev('click'); UI.toggle('map'); });
  const openBtn = document.getElementById('b-map');
  if (openBtn) openBtn.onclick = () => { ev('click'); UI.toggle('map'); };
  const zIn = document.getElementById('map-zin'), zOut = document.getElementById('map-zout'), zMe = document.getElementById('map-me');
  if (zIn) zIn.onclick = (e) => { e.stopPropagation(); MAP.z = clamp(MAP.z * 1.25, 0.12, 2.4); };
  if (zOut) zOut.onclick = (e) => { e.stopPropagation(); MAP.z = clamp(MAP.z / 1.25, 0.12, 2.4); };
  if (zMe) zMe.onclick = (e) => { e.stopPropagation(); MAP.centerOnPlayer(); };
  MAP.bindFull();
  mapApplyVis();
};
MAP.centerOnPlayer = function () {
  const p = G.player; if (!p) return;
  MAP.x = G.scene === WORLD ? p.x : (G.worldPos ? G.worldPos.x : p.x);
  MAP.y = G.scene === WORLD ? p.y : (G.worldPos ? G.worldPos.y : p.y);
};
MAP.open = function () {
  MAP.centerOnPlayer();
  if (MAP.z < 0.25 || MAP.z > 1.6) MAP.z = 0.7;
  mapApplyVis();
  requestAnimationFrame(() => { mapDrawFull(); requestAnimationFrame(mapDrawFull); });
};
MAP.bindFull = function () {
  const cv = document.getElementById('map-cv'); if (!cv || cv._bound) return; cv._bound = 1;
  const toWorld = (e) => {
    const r = cv.getBoundingClientRect();
    return { x: MAP.x + (e.clientX - r.left - r.width / 2) / MAP.z, y: MAP.y + (e.clientY - r.top - r.height / 2) / MAP.z };
  };
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    MAP.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (MAP.pointers.size === 1) { MAP.dragging = 1; MAP._lx = e.clientX; MAP._ly = e.clientY; }
    else if (MAP.pointers.size === 2) {
      const pts = [...MAP.pointers.values()];
      MAP._pinch = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y); MAP.dragging = 0;
    }
    e.preventDefault();
  });
  cv.addEventListener('pointermove', (e) => {
    if (!MAP.pointers.has(e.pointerId)) return;
    MAP.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (MAP.pointers.size === 2 && MAP._pinch) {
      const pts = [...MAP.pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (d > 4) { MAP.z = clamp(MAP.z * (d / MAP._pinch), 0.12, 2.4); MAP._pinch = d; }
    } else if (MAP.dragging) {
      MAP.x -= (e.clientX - MAP._lx) / MAP.z; MAP.y -= (e.clientY - MAP._ly) / MAP.z;
      MAP._lx = e.clientX; MAP._ly = e.clientY;
    }
  });
  const end = (e) => { MAP.pointers.delete(e.pointerId); if (MAP.pointers.size < 2) MAP._pinch = 0; if (!MAP.pointers.size) MAP.dragging = 0; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const before = toWorld(e);
    MAP.z = clamp(MAP.z * (e.deltaY > 0 ? 0.9 : 1.11), 0.12, 2.4);
    const after = toWorld(e);
    MAP.x += before.x - after.x; MAP.y += before.y - after.y;
  }, { passive: false });
};
MAP.frame = function () {
  mapApplyVis();
  if (!G.started || !G.player) return;
  const pos = G.scene === WORLD ? G.player : (G.worldPos || G.player);
  if (pos) mapRevealAt(pos.x || G.player.x, pos.y || G.player.y);
  // bake a couple of queued thumbs per frame (budget)
  let n = 0; while (MAP.queue.length && n++ < 2) { const [cx, cy] = MAP.queue.shift(); if (!MAP.thumbs.has(mapKey(cx, cy))) mapThumb(cx, cy); }
  if (G.uiOpen === 'map') { if (G.frame % 2 === 0) mapDrawFull(); }
  else if (G.frame % 2 === 0) mapDrawMini();
};

// hooks used from world / save
function mapCaptureChunk(c) { mapCapture(c); }

window.MAP = MAP;
