'use strict';
// ===== Chunk builder + cache: objects, collision grid, interactables, spawns, lights and the painted ground of one 512x512 chunk =====
const CH = { map: new Map(), max: 16 };
const ckey = (cx, cy) => cx + ',' + cy;
function getChunk(cx, cy) { return CH.map.get(ckey(cx, cy)); }
function chunkAt(x, y) { return CH.map.get(ckey(Math.floor(x / CS), Math.floor(y / CS))); }
function ensureChunk(cx, cy) { const k = ckey(cx, cy); let c = CH.map.get(k); if (!c) { c = buildChunk(cx, cy); CH.map.set(k, c); } c.used = performance.now(); return c; }
function resetChunks() { CH.map.clear(); VCACHE.clear(); SCACHE.clear(); }
// world collision: unknown (not generated) chunks are solid so nothing walks off the generated area
function worldSolid(x, y) { const c = chunkAt(x, y); if (!c) return true; const gx = Math.floor((x - c.x) / CELL), gy = Math.floor((y - c.y) / CELL); return c.solid[gy * CG + gx] !== 0; }
function worldWater(x, y) { const c = chunkAt(x, y); if (!c) return false; const gx = Math.floor((x - c.x) / CELL), gy = Math.floor((y - c.y) / CELL); return c.solid[gy * CG + gx] === 2; }

function buildChunk(cx, cy) { CH.built = (CH.built || 0) + 1;
  const t0 = performance.now();
  const X0 = cx * CS, Y0 = cy * CS, M = 26;
  const c = { cx, cy, x: X0, y: Y0, objs: [], trees: [], inter: [], spawns: [], lights: [], fires: [], ripples: [], lilies: [], solid: new Uint8Array(CG * CG), blds: [], paint: [] };
  const inC = (x, y) => x >= X0 && x < X0 + CS && y >= Y0 && y < Y0 + CS;
  const r = R.make((hsh(cx, cy, 99) * 1e9) | 0);
  // ---- water field at cell corners
  const N = CG + 1, WF = new Float32Array(N * N);
  // sampled every 2 cells (8 units) and bilinearly filled: water shapes are large, this quarters the noise cost
  const WM = (CG >> 1) + 1, WC = new Float32Array(WM * WM);
  for (let gy = 0; gy < WM; gy++) for (let gx = 0; gx < WM; gx++) WC[gy * WM + gx] = waterV(X0 + gx * CELL * 2, Y0 + gy * CELL * 2);
  for (let gy = 0; gy < N; gy++) { const my = gy >> 1, oy = gy & 1; for (let gx = 0; gx < N; gx++) { const mx = gx >> 1, ox = gx & 1, i = my * WM + mx;
    WF[gy * N + gx] = !ox && !oy ? WC[i] : !oy ? (WC[i] + WC[i + 1]) * 0.5 : !ox ? (WC[i] + WC[i + WM]) * 0.5 : (WC[i] + WC[i + 1] + WC[i + WM] + WC[i + WM + 1]) * 0.25; } }
  c.WF = WF;
  const wAt = (x, y) => { const fx = clamp((x - X0) / CELL, 0, CG - 0.001), fy = clamp((y - Y0) / CELL, 0, CG - 0.001), ix = fx | 0, iy = fy | 0, u = fx - ix, v = fy - iy; const i = iy * N + ix; return lerp(lerp(WF[i], WF[i + 1], u), lerp(WF[i + N], WF[i + N + 1], u), v); };
  c.wAt = wAt;
  for (let gy = 0; gy < CG; gy++) for (let gx = 0; gx < CG; gx++) { const i = gy * N + gx, v = (WF[i] + WF[i + 1] + WF[i + N] + WF[i + N + 1]) * 0.25; if (v > 0.003 && roadDist(X0 + gx * CELL + 2, Y0 + gy * CELL + 2) > ROAD_HW + 2) c.solid[gy * CG + gx] = 2; }
  // ---- collision helpers (clipped to this chunk)
  const sRect = (x, y, w, h, v = 1) => { const a0 = Math.max(0, Math.floor((x - X0) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - X0) / CELL)), b0 = Math.max(0, Math.floor((y - Y0) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - Y0) / CELL)); for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = v; };
  const sCirc = (x, y, rad) => { const a0 = Math.max(0, Math.floor((x - rad - X0) / CELL)), a1 = Math.min(CG - 1, Math.ceil((x + rad - X0) / CELL)), b0 = Math.max(0, Math.floor((y - rad - Y0) / CELL)), b1 = Math.min(CG - 1, Math.ceil((y + rad - Y0) / CELL)); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) if (Math.hypot(X0 + a * CELL + 2 - x, (Y0 + b * CELL + 2 - y) * 1.6) < rad) c.solid[b * CG + a] = 1; };
  const prop = (spr, x, y, o = {}) => { if (o.r) sCirc(x, y - 1, o.r); if (o.rect) sRect(x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]); if (!inC(x, y)) return null; const ob = Object.assign({ k: 'prop', spr, x, y, shadow: o.shadow !== undefined ? o.shadow : spr.w * 0.38 }, o); c.objs.push(ob); return ob; };
  const inter = (o) => { if (inC(o.x, o.y)) c.inter.push(o); return o; };
  // ---- trees
  const trees = []; treesIn(X0 - M, Y0 - M, X0 + CS + M, Y0 + CS + M, trees);
  for (const t of trees) { sCirc(t.x, t.y - 2, 6); if (!inC(t.x, t.y)) continue; const spr = t.kind === 'pine' ? ENV.pines[t.i] : ENV.leafy[t.i]; c.trees.push({ k: 'tree', kind: t.kind, spr, x: t.x, y: t.y, ph: hash2(t.x | 0, t.y | 0) * TAU, leaf: t.kind !== 'pine' ? ENV.leafColors[t.i] : null }); }
  // ---- rocks, bushes, stumps (colliding)
  scatter(96, 30, X0 - M, Y0 - M, X0 + CS + M, Y0 + CS + M, (x, y, h1, h2) => { const b = biome(x, y); if (h1 > 0.05 + b.rocky * 0.42) return; if (blocked(x, y, 2)) return; const i = (h2 * 5) | 0; prop(ENV.rocks[i], x, y, { r: ENV.rocks[i].w * 0.38 }); });
  scatter(66, 40, X0 - M, Y0 - M, X0 + CS + M, Y0 + CS + M, (x, y, h1, h2) => { const b = biome(x, y); if (h1 > 0.05 + b.forest * 0.14) return; if (blocked(x, y, 2)) return; prop(ENV.bushes[(h2 * 3) | 0], x, y, { r: 6, sway: 0.4, berry: h2 > 0.33 && h2 < 0.66 }); });
  scatter(150, 50, X0 - M, Y0 - M, X0 + CS + M, Y0 + CS + M, (x, y, h1, h2) => { const b = biome(x, y); if (h1 > 0.05 + b.forest * 0.3) return; if (blocked(x, y, 6)) return; if (h2 < 0.6) prop(ENV.stump, x, y, { r: 6 }); else prop(ENV.log, x, y, { rect: [-15, -6, 30, 6] }); });
  // ---- non-colliding decor (anchor inside only)
  scatter(22, 60, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (h1 > 0.42) return; if (blocked(x, y, -8)) return; const b = biome(x, y);
    if (h2 < 0.42) prop(ENV.tufts[(h2 * 11.9) | 0 % 5], x, y, { shadow: 0, sway: 1.4, k: 'tuft' });
    else if (h2 < 0.6 && b.forest < 0.6) prop(ENV.flowers[((h2 - 0.42) * 33) | 0 % 6], x, y, { shadow: 0, sway: 0.6, k: 'tuft' });
    else if (h2 < 0.82) prop(ENV.tallGrass[((h2 - 0.6) * 13.6) | 0 % 3], x, y, { shadow: 0, sway: 1.2, k: 'tuft' });
    else prop(ENV.pebbles[((h2 - 0.82) * 16.6) | 0 % 3], x, y, { k: 'decal', shadow: 0 }); });
  // ---- mushrooms (pickable, forest)
  scatter(84, 70, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { const b = biome(x, y); if (h1 > b.forest * 0.3) return; if (blocked(x, y, 0)) return; const id = 'm' + Math.round(x) + '_' + Math.round(y); const o = prop(ENV.mush[h2 < 0.5 ? 0 : 1], x, y, { shadow: 0, mush: id }); c.inter.push({ k: 'mush', id, o, x, y, lab: 'pick' }); });
  // ---- shore: reeds, lilies, ripples
  scatter(15, 80, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { const v = wAt(x, y); if (v < -0.022 || v > 0.006 || h1 > 0.55) return; if (roadDist(x, y) < ROAD_HW + 14) return; prop(ENV.reeds[(h2 * 3) | 0], x, y + 4, { shadow: 0, sway: 1 }); });
  scatter(44, 90, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (wAt(x, y) < 0.03 || h1 > 0.35) return; c.lilies.push({ x, y, i: (h2 * 4) | 0, ph: h1 * 40 }); });
  scatter(34, 100, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1) => { if (wAt(x, y) < 0.012) return; if (roadDist(x, y) < ROAD_HW + 10) return; c.ripples.push({ x, y, ph: h1 * 6 }); });
  c.hasWater = c.ripples.length > 0 || c.solid.some(v => v === 2);
  // ---- roads: wrecked cars on the shoulder
  if (r() < 0.55) { for (let k = 0; k < 6; k++) { const x = X0 + r.range(50, CS - 50), y = Y0 + r.range(50, CS - 50); const d = roadDist(x, y); if (d > 30 || villageBlock(x, y, 100) || waterRaw(x, y) > -0.05) continue;
      const kind = r.pick(['sedan', 'pickup', 'van', 'burnt', 'hatch']); const o = prop(ENV.cars[kind], x, y, { rot: r.range(-0.25, 0.25), flip: r() < 0.5, shadow: 34, car: 1 }); sRect(x - 30, y - 22, 60, 22);
      if (o) c.inter.push({ k: 'loot', id: 'car' + Math.round(x) + '_' + Math.round(y), table: 'car', x: x + (o.flip ? -34 : 34), y: y - 4, lab: 'open', n: 2 }); break; } }
  // ---- villages
  for (const V of villagesNear(X0 + CS / 2, Y0 + CS / 2, 420)) buildVillagePart(c, V, { prop, inter, sRect, sCirc, inC, r });
  // ---- sites (this chunk + neighbours for collision)
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const s = site(i, j); if (s) buildSite(c, s, { prop, inter, sRect, sCirc, inC }); }
  const TW = WG.tower; if (TW && Math.abs(TW.x - (X0 + CS / 2)) < CS / 2 + 120 && Math.abs(TW.y - (Y0 + CS / 2)) < CS / 2 + 120) {
    c.paint.push({ k: 'clearing', x: TW.x, y: TW.y, rx: 120, ry: 80 }); prop(ENV.tower, TW.x, TW.y, { rect: [-40, -14, 80, 16], shadow: 60, tall: 260 });
    if (inC(TW.x, TW.y)) { c.lights.push({ x: TW.x, y: TW.y - 220, rad: 90, col: [255, 60, 40], k: 0.7 }); c.lights.push({ x: TW.x - 24, y: TW.y - 10, rad: 70, col: [255, 200, 120], k: 0.4 }); }
    inter({ k: 'tower', x: TW.x, y: TW.y + 14, lab: 'tower' });
    prop(ENV.crate, TW.x + 60, TW.y + 10, { rect: [-6, -6, 12, 6] }); const tch = prop(ENV.chest, TW.x + 62, TW.y + 40, { rect: [-8, -8, 16, 8], chestId: 'towercache' }); inter({ k: 'loot', id: 'towercache', table: 'cave', camp: 1, x: TW.x + 62, y: TW.y + 48, lab: 'open', n: 4, chest: tch || 1 }); prop(ENV.barrel, TW.x - 58, TW.y + 14, { r: 5 }); }
  // ---- wild spawns
  wildSpawns(c, r, inC);
  // ---- ground
  paintChunk(c);
  c.ms = Math.round(performance.now() - t0);
  return c;
}
function addBuilding(c, b, h) {
  const bv = BVAR[b.vi]; h.sRect(b.x, b.y, b.w, b.h);
  if (h.inC(b.x + b.w / 2, b.y + b.h)) { c.blds.push(b); c.objs.push({ k: 'bld', b, spr: b.lit ? bv.lit.ext : bv.spr.ext, x: b.x + b.w / 2, y: b.y + b.h, shadow: 0 }); }
  h.inter({ k: 'door', b, x: b.x + b.door, y: b.y + b.h + 8, lab: 'enter' });
  if (b.lit) for (const wx of bv.windows) { const x = b.x + wx, y = b.y + b.h - bv.fh + 13.5; if (h.inC(x, b.y + b.h)) c.lights.push({ x, y: b.y + b.h + 16, rad: 46, col: [255, 190, 110], k: 0.55, win: { x, y } }); }
  // lantern by the door of lit houses
  if (b.lit) { const lx = b.x + b.door - 24, ly = b.y + b.h + 8; const o = h.prop(ENV.lantern, lx, ly, { r: 3 }); if (o) c.lights.push({ x: lx, y: ly - 8, rad: 105, col: [255, 200, 120], k: 0.7, lamp: 1 }); }
  c.paint.push({ k: 'apron', b });
}
function buildVillagePart(c, V, h) {
  for (const b of V.buildings) if (b.x < c.x + CS + 40 && b.x + b.w > c.x - 40 && b.y < c.y + CS + 60 && b.y + b.h > c.y - 40) addBuilding(c, b, h);
  c.paint.push({ k: 'vpaths', V });
  const F = V.farm; if (F && F.x < c.x + CS + 40 && F.x + F.w > c.x - 40 && F.y < c.y + CS + 40 && F.y + F.h > c.y - 40) {
    const G1 = { x: F.x, y: F.y, w: 180, h: F.h }, P = { x: F.x + 196, y: F.y, w: F.w - 196, h: F.h };
    c.paint.push({ k: 'garden', G: G1, P });
    for (let x = G1.x; x < G1.x + G1.w; x += 30) { if (Math.abs(x - (G1.x + 90)) < 20) continue; h.prop(ENV.fenceH, x, G1.y, { shadow: 0 }); h.prop(ENV.fenceH, x, G1.y + G1.h, { shadow: 0 }); }
    for (let y = G1.y + 4; y < G1.y + G1.h - 10; y += 30) { h.prop(ENV.fenceV, G1.x, y + 26, { shadow: 0 }); h.prop(ENV.fenceV, G1.x + G1.w + 2, y + 26, { shadow: 0 }); }
    h.sRect(G1.x, G1.y - 4, 74, 5); h.sRect(G1.x + 110, G1.y - 4, G1.w - 110, 5); h.sRect(G1.x, G1.y + G1.h - 4, G1.w + 4, 5); h.sRect(G1.x - 2, G1.y, 5, G1.h); h.sRect(G1.x + G1.w, G1.y, 5, G1.h);
    const gid = V.id + 'g'; let idx = 0;
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const x = G1.x + 20 + i * 16 + (row % 2) * 4, y = G1.y + 40 + row * 32; h.prop(ENV.tomato[(i + row) % 3], x, y, { shadow: 5, sway: 1, tomato: { g: gid, i: idx++ } }); }
    h.prop(ENV.scarecrow, G1.x + 150, G1.y + 120, { r: 4, sway: 0.5 });
    h.inter({ k: 'garden', g: gid, x: G1.x + 90, y: G1.y + G1.h + 10, lab: 'waterG' });
    h.inter({ k: 'tomato', g: gid, x: G1.x + 90, y: G1.y + 70, lab: 'pick' });
    for (let x = P.x; x < P.x + P.w; x += 30) { h.prop(ENV.fenceH, x, P.y, { shadow: 0 }); h.prop(ENV.fenceH, x, P.y + P.h, { shadow: 0 }); }
    for (let y = P.y + 4; y < P.y + P.h - 10; y += 30) h.prop(ENV.fenceV, P.x + P.w + 2, y + 26, { shadow: 0 });
    h.sRect(P.x, P.y - 4, P.w + 4, 5); h.sRect(P.x, P.y + P.h - 4, P.w + 4, 5); h.sRect(P.x + P.w, P.y, 5, P.h); h.sRect(P.x - 6, P.y, 5, P.h);
    h.prop(ENV.hay, P.x + 26, P.y + 36, { rect: [-9, -8, 18, 8] }); h.prop(ENV.trough, P.x + P.w - 30, P.y + P.h - 20, { rect: [-10, -6, 20, 6] });
  }
  const K = V.camp; if (K && Math.abs(K.x - (c.x + CS / 2)) < CS / 2 + 80 && Math.abs(K.y - (c.y + CS / 2)) < CS / 2 + 80) {
    c.paint.push({ k: 'clearing', x: K.x, y: K.y, rx: 80, ry: 54, burn: 1 });
    if (h.inC(K.x, K.y)) { c.objs.push({ k: 'decal', spr: ENV.firepit, x: K.x, y: K.y + 4, shadow: 0 }); c.fires.push({ x: K.x, y: K.y, s: 1.2 }); c.lights.push({ x: K.x, y: K.y - 6, rad: 200, col: [255, 110, 30], k: 1.2, fire: 1 }); }
    h.sCirc(K.x, K.y, 12);
    const cp = (spr, x, y, o) => roadDist(x, y) > ROAD_HW + 14 ? h.prop(spr, x, y, o) : null;
    cp(ENV.log, K.x - 46, K.y - 6, { rect: [-15, -6, 30, 6] }); cp(ENV.log, K.x + 46, K.y - 6, { rect: [-15, -6, 30, 6] });
    cp(ENV.tent, K.x - 20, K.y - 54, { rect: [-18, -12, 36, 12] }); cp(ENV.woodpile, K.x + 70, K.y + 30, { rect: [-11, -8, 22, 8] });
    cp(ENV.well, K.x - 90, K.y + 40, { r: 9 }); cp(ENV.clothes, K.x + 110, K.y - 40, { shadow: 0 });
    cp(ENV.barrel, K.x + 96, K.y + 4, { r: 5 }); cp(ENV.crate, K.x + 80, K.y - 14, { rect: [-6, -6, 12, 6] });
  }
  for (const f of V.folk || []) if (h.inC(f.x, f.y) && roadDist(f.x, f.y) > ROAD_HW + 8) c.spawns.push({ key: f.key, x: f.x, y: f.y, kind: 'npc', talk: 'civ', id: f.id + 'npc', name: npcName(f.id), wander: 50, sp: 14, vid: V.id });
  for (const p of V.pets) if (h.inC(p.x, p.y)) c.spawns.push({ key: p.key, x: p.x, y: p.y, kind: 'pet', wander: p.wander || 0, sit: p.sit, id: V.id + p.key, vid: V.id });
  if (h.inC(V.x, V.y)) c.inter.push({ k: 'vsign', V, x: V.x, y: V.y, hidden: 1 });
}
function buildSite(c, s, h) {
  if (s.type === 'cave') {
    const x = s.x, y = s.y; h.prop(ENV.cave, x, y, { shadow: 0 }); h.sRect(x - 70, y - 100, 140, 92); h.sRect(x - 64, y - 50, 44, 50); h.sRect(x + 20, y - 50, 50, 50);
    h.inter({ k: 'cave', s, x, y: y + 10, lab: 'enter' }); if (h.inC(x, y)) { c.paint.push({ k: 'apronRock', x, y }); c.lights.push({ x, y: y - 14, rad: 60, col: [120, 255, 120], k: 0.25, cave: 1 }); }
    for (const [dx, dy, i] of [[-100, 0, 2], [100, 10, 0], [-120, 70, 1], [130, 80, 4], [-60, 110, 3], [70, 130, 1]]) h.prop(ENV.rocks[i], x + dx, y + dy, { r: ENV.rocks[i].w * 0.4 });
  } else if (s.type === 'cabin') { addBuilding(c, s.b, h); }
  else if (s.type === 'camp') {
    const x = s.x, y = s.y; if (h.inC(x, y)) { c.paint.push({ k: 'clearing', x, y, rx: 90, ry: 60, burn: 1 }); c.fires.push({ x, y: y - 14, s: 0.55, barrel: 1 }); c.lights.push({ x, y: y - 14, rad: 150, col: [255, 130, 50], k: 0.85, fire: 1 }); }
    h.prop(ENV.barrelFire, x, y, { r: 6 }); h.prop(ENV.tent2, x - 50, y - 40, { rect: [-18, -12, 36, 12] }); h.prop(ENV.tent, x + 56, y - 30, { rect: [-18, -12, 36, 12] });
    h.prop(ENV.crate, x + 30, y + 20, { rect: [-6, -6, 12, 6] }); h.prop(ENV.barrelRed, x - 30, y + 18, { r: 5 }); h.prop(ENV.crate2, x + 44, y + 26, { rect: [-6, -6, 12, 6] });
    h.inter({ k: 'loot', id: s.id + 'cr', table: 'human', camp: 1, x: x + 30, y: y + 26, lab: 'open', n: 3 });
    if (h.inC(x, y)) for (let k = 0; k < 3; k++) c.spawns.push({ key: 'bandit', x: x + (k - 1) * 40, y: y + 40 + (k % 2) * 16, kind: 'enemy', wander: 50, id: s.id + 'e' + k });
  }
}
function wildSpawns(c, r, inC) {
  if (villageBlock(c.x + CS / 2, c.y + CS / 2, 250)) return;
  const n = r.int(1, 3);
  for (let k = 0; k < n; k++) {
    const x = c.x + r.range(40, CS - 40), y = c.y + r.range(40, CS - 40); if (blocked(x, y, 0) && !(roadDist(x, y) < 60 && waterV(x, y) < -0.03)) continue;
    if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 360) continue;
    if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 420) continue;
    const b = biome(x, y), u = r(), nearRoad = roadDist(x, y) < 200; let pack = [];
    if (nearRoad && u < 0.35) pack = r() < 0.5 ? ['bandit', 'bandit'] : ['zombie', 'zombie', 'zombie'];
    else if (b.forest > 0.5) pack = u < 0.3 ? ['wolf', 'wolf', 'wolf'] : u < 0.48 ? ['bear'] : u < 0.62 ? ['boar'] : u < 0.8 ? ['zombie', 'zombie'] : ['tiger'];
    else if (b.rocky > 0.4) pack = u < 0.35 ? ['mutdog'] : u < 0.6 ? ['tiger'] : u < 0.8 ? ['mutant'] : ['wolf', 'wolf'];
    else pack = u < 0.3 ? ['boar'] : u < 0.55 ? ['zombie', 'zombie'] : u < 0.7 ? ['wolf', 'wolf'] : u < 0.82 ? ['bandit'] : [];
    pack.forEach((key, m) => c.spawns.push({ key, x: x + (m % 2) * 26 - 13, y: y + Math.floor(m / 2) * 22, kind: 'enemy', wander: 70, id: c.cx + '_' + c.cy + '_' + k + '_' + m }));
  }
}
