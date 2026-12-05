'use strict';
// ===== Minimap + full map: cached chunk thumbnails, fog-of-war bitset, Field-kit HUD =====
const MAP = {
  TS: 64, thumbs: new Map(), queue: [],
  // full-map view: z = canvas pixels per world pixel. Min zoom must fit a ~1 km quest (factory) on a phone.
  z: 0.7, x: 0, y: 0, dragging: 0, pointers: new Map(),
};
const MAP_ZMIN = 0.018, MAP_ZMAX = 2.4;
function mapZ(z) { return clamp(z, MAP_ZMIN, MAP_ZMAX); }
function mapPlayerPos() {
  const p = G.player; if (!p) return { x: 0, y: 0 };
  return { x: G.scene === WORLD ? p.x : (G.worldPos ? G.worldPos.x : p.x), y: G.scene === WORLD ? p.y : (G.worldPos ? G.worldPos.y : p.y) };
}
function mapQuestOf() { return (typeof questTarget === 'function') ? questTarget() : null; }
function mapIsFactoryQ(q) { return !!(q && (q.fq || (G.finalQ && G.finalQ.step === 1))); }
function mapMetres(d) {
  const m = Math.round(d / 10);
  if (m >= 1000) return (m / 1000).toFixed(1) + ' ' + T('fqKm');
  return m + ' ' + (T('mU') || 'm').trim();
}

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
function mapBake(cx, cy) {
  const TS = MAP.TS, [t, ctx] = mkCanvas(TS, TS), id = ctx.createImageData(TS, TS), d = id.data, step = CS / TS, X0 = cx * CS, Y0 = cy * CS;
  const typ = new Uint8Array(TS * TS); // 1 = water, 0 = land
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    const wx = X0 + (i + 0.5) * step, wy = Y0 + (j + 0.5) * step, o = (j * TS + i) * 4;
    const wv = waterV(wx, wy), rd = roadDist(wx, wy);
    let r, g, b;
    if (wv > 0 && rd > ROAD_HW + 2) { r = 62; g = 114; b = 160; typ[j * TS + i] = 1; }
    else if (wv > -0.04 && rd > ROAD_HW + 2) { r = 200; g = 190; b = 150; }
    else {
      const bi = biome(wx, wy);
      if (bi.rocky > 0.5) { r = 154; g = 148; b = 136; }
      else if (bi.autumn > 0.55) { r = 196; g = 162; b = 78; }
      else if (bi.forest > 0.45) { r = 90; g = 122; b = 58; }
      else if (bi.dry > 0.5) { r = 196; g = 176; b = 122; }
      else { r = 138; g = 168; b = 90; }
    }
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  // outlined water: darken any water texel next to land (4-neighbour, wraps not needed)
  for (let j = 0; j < TS; j++) for (let i = 0; i < TS; i++) {
    if (!typ[j * TS + i]) continue;
    const edge = (i === 0 || !typ[j * TS + i - 1]) || (i === TS - 1 || !typ[j * TS + i + 1]) || (j === 0 || !typ[(j - 1) * TS + i]) || (j === TS - 1 || !typ[(j + 1) * TS + i]);
    if (!edge) continue;
    const o = (j * TS + i) * 4; d[o] = 36; d[o + 1] = 64; d[o + 2] = 100;
  }
  ctx.putImageData(id, 0, 0);
  return t;
}
function mapCapture(c) { if (!c) return; MAP.thumbs.set(mapKey(c.cx, c.cy), mapBake(c.cx, c.cy)); }
function mapThumb(cx, cy) {
  const k = mapKey(cx, cy); const hit = MAP.thumbs.get(k); if (hit) return hit;
  const t = mapBake(cx, cy); MAP.thumbs.set(k, t); return t;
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
  mapApplyVis(); if (typeof UI !== 'undefined' && UI.measureHud) UI.measureHud(); saveSoon();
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
    if (s.type === 'lair' && (all || inR(s.x, s.y))) out.push({ k: 'lair', x: s.x, y: s.y });
    if (s.type === 'camp' && (all || inR(s.x, s.y))) out.push({ k: 'camp', x: s.x, y: s.y });
    if (s.type === 'cabin' && s.b && s.b.role === 'trader') { const x = s.b.x + s.b.w / 2, y = s.b.y + s.b.h; if (all || inR(x, y)) out.push({ k: 'trader', x, y }); }
  }
  const qt = mapQuestOf();
  if (qt) out.push({ k: mapIsFactoryQ(qt) ? 'factory' : 'quest', x: qt.x, y: qt.y, fq: !!qt.fq });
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
  } else if (k === 'lair') {
    ctx.fillStyle = '#d8d0c4'; ctx.strokeStyle = '#2a1008'; ctx.lineWidth = 0.8;
    ctx.arc(0, -s * 0.15, s * 0.42, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.fillStyle = '#1a0c08';
    ctx.arc(-s * 0.16, -s * 0.2, s * 0.1, 0, TAU); ctx.arc(s * 0.16, -s * 0.2, s * 0.1, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.35, s * 0.15); ctx.quadraticCurveTo(0, s * 0.85, s * 0.35, s * 0.15); ctx.fillStyle = '#c8c0b4'; ctx.fill(); ctx.stroke();
  } else if (k === 'quest') {
    const pulse = 0.75 + Math.sin((G.t || 0) * 6) * 0.25;
    ctx.fillStyle = '#ff4a3a'; ctx.strokeStyle = '#4a0808'; ctx.lineWidth = 0.9;
    ctx.arc(0, 0, s * 0.55 * pulse, 0, TAU); ctx.fill(); ctx.stroke();
  } else if (k === 'factory') {
    const pulse = 0.9 + Math.sin((G.t || 0) * 3.4) * 0.1, u = s * pulse;
    ctx.strokeStyle = '#2a1208'; ctx.lineWidth = Math.max(0.9, s * 0.12);
    ctx.fillStyle = 'rgba(255, 190, 70, ' + (0.2 + pulse * 0.2).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, -u * 0.1, u * 1.45, 0, TAU); ctx.fill();
    ctx.fillStyle = '#6e3224'; ctx.fillRect(-u * 0.95, -u * 0.2, u * 1.9, u * 0.95); ctx.strokeRect(-u * 0.95, -u * 0.2, u * 1.9, u * 0.95);
    ctx.beginPath(); ctx.moveTo(-u * 0.95, -u * 0.2);
    for (let i = 0; i < 3; i++) { ctx.lineTo(-u * 0.95 + u * (0.32 + i * 0.54), -u * 0.82); ctx.lineTo(-u * 0.95 + u * (0.54 + i * 0.54), -u * 0.2); }
    ctx.closePath(); ctx.fillStyle = '#4a2018'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5a3830'; ctx.fillRect(u * 0.42, -u * 1.2, u * 0.26, u * 1.05); ctx.strokeRect(u * 0.42, -u * 1.2, u * 0.26, u * 1.05);
    ctx.fillStyle = '#ffc070'; ctx.fillRect(-u * 0.55, 0.05 * u, u * 0.22, u * 0.22); ctx.fillRect(u * 0.08, 0.05 * u, u * 0.22, u * 0.22);
    ctx.beginPath(); ctx.strokeStyle = 'rgba(255, 200, 80, 0.95)'; ctx.lineWidth = Math.max(1.3, s * 0.16);
    ctx.arc(0, -u * 0.1, u * 1.4, 0, TAU); ctx.stroke();
  } else if (k === 'enemy') {
    ctx.fillStyle = 'rgba(220,40,30,0.95)'; ctx.arc(0, 0, s * 0.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function mapArrow(ctx, x, y, dir, flip, s) {
  let a = 0;
  if (dir === 'down') a = Math.PI; else if (dir === 'up') a = 0; else a = flip ? -Math.PI / 2 : Math.PI / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#1a0e02'; ctx.lineWidth = Math.max(1.5, s * 0.18);
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, s * 0.72); ctx.lineTo(0, s * 0.28); ctx.lineTo(-s * 0.72, s * 0.72); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

function mapTileBox(cx, cy, x0, y0, scale) {
  const x = Math.round((cx * CS - x0) * scale), y = Math.round((cy * CS - y0) * scale);
  const w = Math.round(((cx + 1) * CS - x0) * scale) - x, h = Math.round(((cy + 1) * CS - y0) * scale) - y;
  return [x, y, Math.max(1, w), Math.max(1, h)];
}
function mapHatch(ctx, x, y, w, h, col) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = x - h; i < x + w + 1; i += 5) { ctx.moveTo(i, y); ctx.lineTo(i + h, y + h); }
  ctx.stroke(); ctx.restore();
}
function mapDrawTerrain(ctx, x0, y0, x1, y1, scale, fog, style) {
  ctx.imageSmoothingEnabled = false;
  const cx0 = Math.floor(x0 / CS), cy0 = Math.floor(y0 / CS), cx1 = Math.floor(x1 / CS), cy1 = Math.floor(y1 / CS);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const [dx, dy, dw, dh] = mapTileBox(cx, cy, x0, y0, scale);
    if (!mapHas(cx, cy)) continue; // unexplored is paper hatch, drawn after roads
    const th = mapThumb(cx, cy);
    if (th) ctx.drawImage(th, dx, dy, dw, dh);
  }
}
function mapDrawRoads(ctx, x0, y0, x1, y1, scale) {
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const step = Math.max(12, 20 / Math.max(scale, 0.08));
  const iA = Math.floor(x0 / RS) - 1, iB = Math.ceil(x1 / RS) + 1, jA = Math.floor(y0 / RS) - 1, jB = Math.ceil(y1 / RS) + 1;
  const wAsphalt = Math.max(2, ROAD_HW * 2 * scale), wShoulder = wAsphalt + Math.max(1.2, 8 * scale);
  const stroke = (width, color, fn) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); fn(); ctx.stroke(); };
  for (let j = jA; j <= jB; j++) {
    const run = () => {
      let pen = 0;
      for (let x = x0 - 30; x <= x1 + 30; x += step) {
        if (!hRoadAt(j, x)) { pen = 0; continue; }
        const px = (x - x0) * scale, py = (hRoadY(j, x) - y0) * scale;
        if (!pen) { ctx.moveTo(px, py); pen = 1; } else ctx.lineTo(px, py);
      }
    };
    stroke(wShoulder, '#8a6a3e', run); stroke(wAsphalt, '#5a5a5e', run); stroke(Math.max(1, 1.2 * scale), '#3a3a3e', run);
  }
  for (let i = iA; i <= iB; i++) {
    const run = () => {
      let pen = 0;
      for (let y = y0 - 30; y <= y1 + 30; y += step) {
        if (!vRoadAt(i, y)) { pen = 0; continue; }
        const px = (vRoadX(i, y) - x0) * scale, py = (y - y0) * scale;
        if (!pen) { ctx.moveTo(px, py); pen = 1; } else ctx.lineTo(px, py);
      }
    };
    stroke(wShoulder, '#8a6a3e', run); stroke(wAsphalt, '#5a5a5e', run); stroke(Math.max(1, 1.2 * scale), '#3a3a3e', run);
  }
  ctx.restore();
}
function mapDrawTrees(ctx, x0, y0, x1, y1, scale) {
  if (scale < 0.07) return;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const out = [];
  const grid = scale < 0.12 ? 90 : scale < 0.25 ? 52 : 30;
  scatter(grid, 20, x0, y0, x1, y1, (x, y, h1, h2) => {
    const b = biome(x, y), p = 0.025 + b.forest * 0.62 * (1 - b.rocky * 0.6); if (h1 > p) return; if (blocked(x, y, 4)) return;
    out.push({ kind: h2 < (b.t > 0.5 ? 0.8 : b.autumn > 0.5 ? 0.25 : 0.5) ? 'pine' : 'leaf', i: (h2 * 997 | 0) % 5, x, y });
  });
  const sPine = Math.max(2.2, 7 * scale), sLeaf = Math.max(1.8, 6 * scale);
  for (let n = 0; n < out.length; n++) {
    const t = out[n]; if (!mapHas(Math.floor(t.x / CS), Math.floor(t.y / CS))) continue;
    const x = Math.round((t.x - x0) * scale), y = Math.round((t.y - y0) * scale);
    if (t.kind === 'pine') {
      ctx.fillStyle = '#2f5a28'; ctx.beginPath(); ctx.moveTo(x, y - sPine); ctx.lineTo(x + sPine * 0.55, y + sPine * 0.35); ctx.lineTo(x - sPine * 0.55, y + sPine * 0.35); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = t.i % 5 > 2 ? '#7a9a32' : '#3d6a2c';
      ctx.beginPath(); ctx.arc(x, y - sLeaf * 0.15, sLeaf * 0.7, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}
function mapFootprint(ctx, x, y, w, h, x0, y0, scale, fill, stroke) {
  const px = (x - x0) * scale, py = (y - y0) * scale, pw = Math.max(2, w * scale), ph = Math.max(2, h * scale);
  if (!mapHas(Math.floor((x + w / 2) / CS), Math.floor((y + h / 2) / CS))) return;
  ctx.fillStyle = fill; ctx.strokeStyle = stroke; ctx.lineWidth = 1;
  ctx.fillRect(px, py, pw, ph); ctx.strokeRect(Math.round(px) + 0.5, Math.round(py) + 0.5, Math.round(pw), Math.round(ph));
}
function mapDrawPlaces(ctx, x0, y0, x1, y1, scale) {
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const iA = Math.floor(x0 / RS) - 1, iB = Math.ceil(x1 / RS) + 1, jA = Math.floor(y0 / RS) - 1, jB = Math.ceil(y1 / RS) + 1;
  for (let j = jA; j <= jB; j++) for (let i = iA; i <= iB; i++) {
    const V = village(i, j); if (!V) continue;
    for (const b of V.buildings) mapFootprint(ctx, b.x, b.y, b.w, b.h, x0, y0, scale, '#b58a4a', '#3a2410');
    if (V.farm) {
      const F = V.farm;
      mapFootprint(ctx, F.x, F.y, F.w, F.h, x0, y0, scale, '#8a9a4a', '#3a2a10');
      // garden beds on the left ~180, pen on the right
      const gx = (F.x - x0) * scale, gy = (F.y - y0) * scale, gw = 180 * scale, gh = F.h * scale;
      if (mapHas(Math.floor((F.x + 90) / CS), Math.floor((F.y + F.h / 2) / CS)) && gw > 3) {
        ctx.strokeStyle = '#6a4a20'; ctx.lineWidth = 1;
        for (let k = 1; k <= 3; k++) { const yy = gy + gh * k / 4; ctx.beginPath(); ctx.moveTo(gx + 2, yy); ctx.lineTo(gx + gw - 2, yy); ctx.stroke(); }
      }
    }
  }
  if (WG.home && WG.home.b) {
    const b = WG.home.b; mapFootprint(ctx, b.x, b.y, b.w, b.h, x0, y0, scale, '#d0a44a', '#3a2410');
    const g = WG.home.garden; if (g && G.base && G.base.up && G.base.up.garden) {
      mapFootprint(ctx, g.x, g.y, g.w, g.h, x0, y0, scale, '#8a9a4a', '#3a2a10');
    }
  }
  const cx0 = Math.floor(x0 / CS), cy0 = Math.floor(y0 / CS), cx1 = Math.floor(x1 / CS), cy1 = Math.floor(y1 / CS);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (!mapHas(cx, cy)) continue;
    const s = site(cx, cy); if (!s) continue;
    if (s.type === 'cabin' && s.b) mapFootprint(ctx, s.b.x, s.b.y, s.b.w, s.b.h, x0, y0, scale, '#b58a4a', '#3a2410');
    if (s.type === 'cave') {
      const x = (s.x - x0) * scale, y = (s.y - y0) * scale, r = Math.max(3, 10 * scale);
      ctx.fillStyle = '#4a4e52'; ctx.strokeStyle = '#1a1814'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.4); ctx.lineTo(x - r * 0.2, y - r * 0.7); ctx.lineTo(x + r * 0.35, y - r * 0.15); ctx.lineTo(x + r, y + r * 0.4); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (s.type === 'lair') {
      const x = (s.x - x0) * scale, y = (s.y - y0) * scale, r = Math.max(3, 8 * scale);
      ctx.fillStyle = 'rgba(160,40,30,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * 1.1, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d8d0c4'; ctx.strokeStyle = '#2a1008'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x, y - r * 0.15, r * 0.55, 0, TAU); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}
function mapDrawFog(ctx, x0, y0, x1, y1, scale, style) {
  const cx0 = Math.floor(x0 / CS), cy0 = Math.floor(y0 / CS), cx1 = Math.floor(x1 / CS), cy1 = Math.floor(y1 / CS);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (mapHas(cx, cy)) continue;
    const [dx, dy, dw, dh] = mapTileBox(cx, cy, x0, y0, scale);
    if (style === 'paper') { ctx.fillStyle = 'rgba(203,184,146,0.72)'; ctx.fillRect(dx, dy, dw, dh); if (dw > 7) mapHatch(ctx, dx, dy, dw, dh, 'rgba(90,70,40,0.28)'); }
    else { ctx.fillStyle = '#d2c4a0'; ctx.fillRect(dx, dy, dw, dh); if (dw > 7) mapHatch(ctx, dx, dy, dw, dh, 'rgba(90,70,40,0.3)'); }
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
  ctx.imageSmoothingEnabled = false;
  const w = css, h = css;
  ctx.clearRect(0, 0, w, h);
  const px = (G.scene === WORLD ? G.player.x : (G.worldPos ? G.worldPos.x : G.player.x));
  const py = (G.scene === WORLD ? G.player.y : (G.worldPos ? G.worldPos.y : G.player.y));
  const view = 360, scale = w / (view * 2);
  const x0 = px - view, y0 = py - view, x1 = px + view, y1 = py + view;
  ctx.save();
  ctx.beginPath(); const rr = 8; ctx.moveTo(rr, 0); ctx.arcTo(w, 0, w, h, rr); ctx.arcTo(w, h, 0, h, rr); ctx.arcTo(0, h, 0, 0, rr); ctx.arcTo(0, 0, w, 0, rr); ctx.closePath(); ctx.clip();
  if (G.scene && G.scene.kind === 'cave') { mapDrawCaveMini(ctx, w, h); ctx.restore(); return; }
  ctx.fillStyle = '#d2c4a0'; ctx.fillRect(0, 0, w, h);
  mapDrawTerrain(ctx, x0, y0, x1, y1, scale, false, 'mini');
  mapDrawRoads(ctx, x0, y0, x1, y1, scale);
  mapDrawFog(ctx, x0, y0, x1, y1, scale, 'mini');
  mapDrawTrees(ctx, x0, y0, x1, y1, scale);
  mapDrawPlaces(ctx, x0, y0, x1, y1, scale);
  const pois = mapPoi(px, py, view * 8, false);
  for (const o of pois) {
    const questy = o.k === 'quest' || o.k === 'factory';
    if (!questy && !mapHas(Math.floor(o.x / CS), Math.floor(o.y / CS))) continue;
    if (!questy && (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1)) continue;
    let sx = (o.x - x0) * scale, sy = (o.y - y0) * scale, edge = false;
    if (questy) {
      const pad = 10, c = mapClampEdge(sx, sy, w, h, pad);
      sx = c.x; sy = c.y; edge = c.edge;
    }
    mapIcon(ctx, o.k, sx, sy, o.k === 'factory' ? 7 : (o.k === 'quest' ? 6 : 5));
    if (edge) mapEdgeTip(ctx, sx, sy, Math.atan2(o.y - py, o.x - px), 6);
  }
  if (G.scene === WORLD) {
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && Math.hypot(e.x - px, e.y - py) < view) {
      mapIcon(ctx, 'enemy', (e.x - x0) * scale, (e.y - y0) * scale, 3.4);
    }
  }
  mapArrow(ctx, Math.round((px - x0) * scale), Math.round((py - y0) * scale), G.player.dir, G.player.flip, Math.max(7, w * 0.1));
  ctx.restore();
}

function mapDrawFull() {
  const cv = document.getElementById('map-cv'); if (!cv || !G.player) return;
  const box = cv.parentElement, cssW = box.clientWidth, cssH = box.clientHeight;
  if (!cssW || !cssH) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (cv.width !== Math.round(cssW * dpr) || cv.height !== Math.round(cssH * dpr)) { cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr); }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const W = cssW, H = cssH;
  ctx.fillStyle = '#cbb892'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(80,60,30,0.06)';
  for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 1);
  const z = MAP.z, x0 = MAP.x - W / 2 / z, y0 = MAP.y - H / 2 / z, x1 = MAP.x + W / 2 / z, y1 = MAP.y + H / 2 / z;
  ctx.save();
  mapDrawTerrain(ctx, x0, y0, x1, y1, z, false, 'paper');
  mapDrawRoads(ctx, x0, y0, x1, y1, z);
  mapDrawFog(ctx, x0, y0, x1, y1, z, 'paper');
  mapDrawTrees(ctx, x0, y0, x1, y1, z);
  mapDrawPlaces(ctx, x0, y0, x1, y1, z);
  const ppos = mapPlayerPos();
  const pois = mapPoi(MAP.x, MAP.y, Math.hypot(W, H) / z * 8, true);
  const markers = [];
  for (const o of pois) {
    const questy = o.k === 'quest' || o.k === 'factory';
    const sx = (o.x - x0) * z, sy = (o.y - y0) * z;
    if (questy) {
      const c = mapClampEdge(sx, sy, W, H, 26);
      markers.push({ o, x: c.x, y: c.y, edge: c.edge });
    } else {
      if (sx < -20 || sy < -20 || sx > W + 20 || sy > H + 20) continue;
      markers.push({ o, x: sx, y: sy, edge: false });
    }
  }
  for (const m of markers) {
    const s = m.o.k === 'factory' ? 16 : (m.o.k === 'quest' ? 8 : 7);
    mapIcon(ctx, m.o.k, m.x, m.y, s);
    if (m.edge) {
      const ang = Math.atan2(m.o.y - (y0 + H / 2 / z), m.o.x - (x0 + W / 2 / z));
      mapEdgeTip(ctx, m.x, m.y, ang, 8);
      const d = Math.hypot(m.o.x - ppos.x, m.o.y - ppos.y);
      mapMarkLabel(ctx, m.x, m.y, (m.o.k === 'factory' ? T('mapFactory') + ' · ' : '') + mapMetres(d), ang, W, H);
    } else if (m.o.k === 'factory') {
      mapMarkLabel(ctx, m.x, m.y, T('mapFactory'), Math.PI / 2, W, H);
    }
  }
  mapArrow(ctx, Math.round((ppos.x - x0) * z), Math.round((ppos.y - y0) * z), G.player.dir, G.player.flip, 9);
  ctx.restore();
}
function mapSafeRect(W, H) {
  let L = 16, T = 16, R = W - 16, B = H - 16;
  const cv = document.getElementById('map-cv'); if (!cv) return { L, T, R, B };
  const cvr = cv.getBoundingClientRect();
  const exclude = (el, extra) => {
    if (!el) return;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return;
    const x0 = r.left - cvr.left - extra, y0 = r.top - cvr.top - extra, x1 = r.right - cvr.left + extra, y1 = r.bottom - cvr.top + extra;
    const opts = [
      { L: Math.max(L, x1), T, R, B },
      { L, T, R: Math.min(R, x0), B },
      { L, T: Math.max(T, y1), R, B },
      { L, T, R, B: Math.min(B, y0) }
    ];
    let best = null, area = -1;
    for (const o of opts) { const a = Math.max(0, o.R - o.L) * Math.max(0, o.B - o.T); if (a > area) { area = a; best = o; } }
    if (best) { L = best.L; T = best.T; R = best.R; B = best.B; }
  };
  exclude(document.querySelector('#mapsheet .mapleg'), 10);
  exclude(document.querySelector('#mapsheet .maptools'), 8);
  if (R - L < 80 || B - T < 80) { L = 16; T = 16; R = W - 52; B = H - 16; }
  return { L, T, R, B };
}
function mapClampEdge(sx, sy, W, H, pad) {
  const s = (pad != null && pad < 20) ? { L: pad, T: pad, R: W - pad, B: H - pad } : mapSafeRect(W, H);
  if (sx >= s.L && sx <= s.R && sy >= s.T && sy <= s.B) return { x: sx, y: sy, edge: false };
  const cx = (s.L + s.R) / 2, cy = (s.T + s.B) / 2, dx = sx - cx, dy = sy - cy;
  const hw = (s.R - s.L) / 2, hh = (s.B - s.T) / 2;
  const tx = Math.abs(dx) < 1e-6 ? 1e9 : hw / Math.abs(dx), ty = Math.abs(dy) < 1e-6 ? 1e9 : hh / Math.abs(dy);
  const t = Math.min(tx, ty);
  return { x: clamp(cx + dx * t, s.L, s.R), y: clamp(cy + dy * t, s.T, s.B), edge: true };
}
function mapEdgeTip(ctx, x, y, ang, s) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang + Math.PI / 2);
  ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = '#1a0e02'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.lineTo(s * 0.7, -s * 0.2); ctx.lineTo(-s * 0.7, -s * 0.2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function mapMarkLabel(ctx, x, y, text, ang, W, H) {
  if (!text) return;
  ctx.save();
  ctx.font = '700 ' + Math.max(11, Math.min(16, (H || 400) * 0.032)) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(text).width, pad = 6, h = 18, safe = (W && H) ? mapSafeRect(W, H) : { L: 16, T: 16, R: 9999, B: 9999 };
  const cands = [
    [x, y + 22], [x, y - 22], [x + tw / 2 + 16, y], [x - tw / 2 - 16, y]
  ];
  if (ang != null) {
    const ox = Math.cos(ang), oy = Math.sin(ang);
    cands.unshift([x - ox * (tw / 2 + 14), y - oy * 16]);
  }
  let lx = cands[0][0], ly = cands[0][1], best = -1;
  for (const [cx, cy] of cands) {
    const a = cx - tw / 2 - pad, b = cy - h / 2, c = cx + tw / 2 + pad, d = cy + h / 2;
    if (a >= safe.L && c <= safe.R && b >= safe.T && d <= safe.B) {
      const sc = (cy > y ? 2 : 0) + (cx > x ? 1 : 0); if (sc > best) { best = sc; lx = cx; ly = cy; }
    }
  }
  if (best < 0) { lx = clamp(x, safe.L + tw / 2 + pad, safe.R - tw / 2 - pad); ly = clamp(y + 22, safe.T + h / 2, safe.B - h / 2); }
  ctx.fillStyle = 'rgba(20,10,4,0.82)';
  ctx.fillRect(lx - tw / 2 - pad, ly - h / 2, tw + pad * 2, h);
  ctx.fillStyle = '#ffe7b0'; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3;
  ctx.strokeText(text, lx, ly + 0.5); ctx.fillText(text, lx, ly + 0.5);
  ctx.restore();
}


function mapDrawCaveMini(ctx, w, h) {
  const S = G.scene, p = G.player; if (!S || !p) return;
  ctx.fillStyle = '#161310'; ctx.fillRect(0, 0, w, h);
  const pad = 7, sc = Math.min((w - pad * 2) / S.w, (h - pad * 2) / S.h);
  const ox = (w - S.w * sc) / 2, oy = (h - S.h * sc) / 2;
  const step = Math.max(CELL * 2, 8);
  ctx.fillStyle = '#4a433a';
  for (let y = 0; y < S.h; y += step) for (let x = 0; x < S.w; x += step) {
    if (!sceneSolidAt(S, x + step * 0.5, y + step * 0.5)) ctx.fillRect(ox + x * sc, oy + y * sc, Math.ceil(step * sc) + 0.4, Math.ceil(step * sc) + 0.4);
  }
  const ex = ox + S.exit.x * sc, ey = oy + S.exit.y * sc, pul = 0.6 + 0.4 * Math.sin((G.t || 0) * 3);
  ctx.fillStyle = `rgba(255, 210, 110, ${0.5 + pul * 0.35})`;
  ctx.beginPath(); ctx.ellipse(ex, ey, Math.max(6, 13 * sc), Math.max(5, 9 * sc), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.6, 5 * sc), 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,170,1)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(4, 7 * sc), 0, TAU); ctx.stroke();
  mapArrow(ctx, Math.round(ox + p.x * sc), Math.round(oy + p.y * sc), p.dir, p.flip, Math.max(6, w * 0.09));
}

MAP.init = function () {
  try { if (G.minimap === undefined) G.minimap = localStorage.getItem('ds_minimap') !== '0'; } catch (e) { G.minimap = true; }
  try { if (G.mapCollapsed === undefined) G.mapCollapsed = localStorage.getItem('ds_mapcol') === '1'; } catch (e) { G.mapCollapsed = false; }
  const hide = document.getElementById('b-map-hide');
  const icon = document.getElementById('b-map-icon');
  const cv = document.getElementById('mini-cv');
  const snd = () => { try { ev('click'); } catch (e) { } };   // the sound must never be able to stop the action
  if (hide) { hide.onclick = (e) => { e.stopPropagation(); setMapCollapsed(true); snd(); }; hide.onpointerdown = (e) => e.stopPropagation(); }
  if (icon) {
    icon.onclick = (e) => { e.stopPropagation(); setMapCollapsed(false); snd(); };
    icon.onpointerdown = (e) => e.stopPropagation();
  }
  const wrap = document.getElementById('minimap');
  if (wrap) wrap.onclick = () => {
    if (document.getElementById('minimap').classList.contains('collapsed')) { setMapCollapsed(false); snd(); return; }
    UI.toggle('map'); snd();
  };
  if (cv) cv.addEventListener('pointerdown', (e) => { e.stopPropagation(); UI.toggle('map'); snd(); });
  const openBtn = document.getElementById('b-map');
  if (openBtn) openBtn.onclick = () => { ev('click'); UI.toggle('map'); };
  const zIn = document.getElementById('map-zin'), zOut = document.getElementById('map-zout'), zMe = document.getElementById('map-me');
  if (zIn) zIn.onclick = (e) => { e.stopPropagation(); MAP.z = mapZ(MAP.z * 1.25); };
  if (zOut) zOut.onclick = (e) => { e.stopPropagation(); MAP.z = mapZ(MAP.z / 1.25); };
  if (zMe) zMe.onclick = (e) => { e.stopPropagation(); MAP.centerOnPlayer(); };
  const zGo = document.getElementById('map-goal');
  if (zGo) { zGo.onclick = (e) => { e.stopPropagation(); MAP.fitQuest(true); }; }
  MAP.bindFull();
  mapApplyVis();
};
MAP.centerOnPlayer = function () {
  const p = mapPlayerPos(); MAP.x = p.x; MAP.y = p.y;
};
MAP.fitQuest = function (force) {
  const p = mapPlayerPos(), q = mapQuestOf();
  const btn = document.getElementById('map-goal');
  if (btn) { btn.hidden = !q; btn.title = T('mapToGoal'); btn.setAttribute('aria-label', T('mapToGoal')); }
  if (!q) return false;
  const cv = document.getElementById('map-cv'), box = cv && cv.parentElement;
  const W = (box && box.clientWidth) || 0, H = (box && box.clientHeight) || 0;
  if (W < 40 || H < 40) return false;
  // factory quest (or a forced "to goal" tap): frame the player and the target together
  if (!force && !mapIsFactoryQ(q)) return false;
  const S = mapSafeRect(W, H), Uw = Math.max(80, S.R - S.L), Uh = Math.max(80, S.B - S.T);
  const pad = 0.78;
  const dx = Math.max(Math.abs(q.x - p.x) / pad, 80), dy = Math.max(Math.abs(q.y - p.y) / pad, 80);
  MAP.z = mapZ(Math.min(Uw / dx, Uh / dy, 0.85));
  const midX = (p.x + q.x) / 2, midY = (p.y + q.y) / 2;
  MAP.x = midX - ((S.L + S.R) / 2 - W / 2) / MAP.z;
  MAP.y = midY - ((S.T + S.B) / 2 - H / 2) / MAP.z;
  return true;
};
MAP.open = function () {
  MAP.centerOnPlayer();
  if (MAP.z < 0.25 || MAP.z > 1.6) MAP.z = 0.7;
  mapApplyVis();
  const go = () => { if (!MAP.fitQuest(false) && (MAP.z < MAP_ZMIN * 1.05 || MAP.z > MAP_ZMAX)) MAP.z = 0.7; mapDrawFull(); };
  requestAnimationFrame(() => { go(); requestAnimationFrame(go); });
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
      if (d > 4) { MAP.z = mapZ(MAP.z * (d / MAP._pinch)); MAP._pinch = d; }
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
    MAP.z = mapZ(MAP.z * (e.deltaY > 0 ? 0.9 : 1.11));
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
