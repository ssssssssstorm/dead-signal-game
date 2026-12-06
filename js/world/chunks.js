'use strict';
// ===== Chunk builder + cache: objects, collision grid, interactables, spawns, lights and the painted ground of one 512x512 chunk =====
const CH = { map: new Map(), max: 16 };
const ckey = (cx, cy) => cx + ',' + cy;
function getChunk(cx, cy) { return CH.map.get(ckey(cx, cy)); }
function chunkAt(x, y) { return CH.map.get(ckey(Math.floor(x / CS), Math.floor(y / CS))); }
// how far the sprites of a chunk's objects reach past their anchor (a tall hall, a chimney, a wide yard apron): the renderer must draw the chunk as soon as ANY of that reaches the screen,
// not only when the chunk itself is near. Big sprites also get a culling margin (o.tall) that covers their whole size.
function chunkReach(c) { let r = 0;
  for (const o of c.objs) { const s = o.spr; if (!s || !s.w) continue; const e = Math.max(s.ay || 0, (s.h || 0) - (s.ay || 0), s.ax || 0, s.w - (s.ax || 0)); if (e > r) r = e; const m = o.tall || (o.k === 'bld' ? 140 : 120); if (e + 30 > m) o.tall = e + 30; const dn = (s.h || 0) - (s.ay || 0) - 20; if (dn > 0) o.dn = dn; }
  c.reach = r; if (r > (CH.reach || 0)) CH.reach = r; }
function ensureChunk(cx, cy) { const k = ckey(cx, cy); let c = CH.map.get(k); if (!c) { c = buildChunk(cx, cy); chunkReach(c); CH.map.set(k, c); } c.used = performance.now(); return c; }
function resetChunks() { CH.map.clear(); VCACHE.clear(); SCACHE.clear(); if (typeof SWCACHE !== "undefined") SWCACHE.clear(); if (WG) { WG.starterLair = undefined; WG.starterSwamp = undefined; WG.s2 = null; } if (typeof ambReset === "function") ambReset(); }
// world collision: unknown (not generated) chunks are solid so nothing walks off the generated area
function worldSolid(x, y) { const c = chunkAt(x, y); if (!c) return true; const gx = Math.floor((x - c.x) / CELL), gy = Math.floor((y - c.y) / CELL); return c.solid[gy * CG + gx] !== 0; }
function worldWater(x, y) { const c = chunkAt(x, y); if (!c) return false; const gx = Math.floor((x - c.x) / CELL), gy = Math.floor((y - c.y) / CELL); return c.solid[gy * CG + gx] === 2; }

function buildChunk(cx, cy) { CH.built = (CH.built || 0) + 1;
  const t0 = performance.now();
  const X0 = cx * CS, Y0 = cy * CS, M = 26;
  const c = { cx, cy, x: X0, y: Y0, objs: [], trees: [], inter: [], spawns: [], lights: [], fires: [], ripples: [], lilies: [], solid: new Uint8Array(CG * CG), blds: [], paint: [] };
  const inC = (x, y) => x >= X0 && x < X0 + CS && y >= Y0 && y < Y0 + CS;
  const inEdge = (x, y, mx, my) => x - mx >= X0 && x + mx <= X0 + CS && y - my >= Y0 && y + my <= Y0 + CS; // v1.18.16: ground decals never cross the chunk edge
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
  scatter(22, 60, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (h1 > 0.42) return; if (blocked(x, y, -8) || (typeof swampNear === 'function' && swampNear(x, y, 18)) || waterV(x, y) > -0.03 || roadDist(x, y) < ROAD_HW + 10) return; const b = biome(x, y);
    if (h2 < 0.42) prop(ENV.tufts[(h2 * 11.9) | 0 % 5], x, y, { shadow: 0, sway: 1.4, k: 'tuft' });
    else if (h2 < 0.6 && b.forest < 0.6) prop(ENV.flowers[((h2 - 0.42) * 33) | 0 % 6], x, y, { shadow: 0, sway: 0.6, k: 'tuft' });
    else if (h2 < 0.82) prop(ENV.tallGrass[((h2 - 0.6) * 13.6) | 0 % 3], x, y, { shadow: 0, sway: 1.2, k: 'tuft' });
    else prop(ENV.pebbles[((h2 - 0.82) * 16.6) | 0 % 3], x, y, { k: 'decal', shadow: 0 }); });
  // ---- mushrooms (pickable, forest)
  scatter(84, 70, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { const b = biome(x, y); if (h1 > b.forest * 0.3) return; if (blocked(x, y, 0)) return; const id = 'm' + Math.round(x) + '_' + Math.round(y); const o = prop(ENV.mush[h2 < 0.5 ? 0 : 1], x, y, { shadow: 0, mush: id }); c.inter.push({ k: 'mush', id, o, x, y, lab: 'pick' }); });
  // ---- shore: reeds, lilies, ripples
  // reeds stay out of bogs (the pool painter already draws a short rim); do not plant tall grass props on the edge
  scatter(15, 80, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { const v = wAt(x, y); if (v < -0.022 || v > 0.006 || h1 > 0.55) return; if (roadDist(x, y) < ROAD_HW + 14) return; prop(ENV.reeds[(h2 * 3) | 0], x, y + 4, { shadow: 0, sway: 1 }); });
  scatter(44, 90, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (wAt(x, y) < 0.03 || h1 > 0.35) return; if (roadDist(x, y) < ROAD_HW + 14) return; c.lilies.push({ x, y, i: (h2 * 4) | 0, ph: h1 * 40 }); });
  scatter(22, 100, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1) => { if (wAt(x, y) < 0.008) return; if (roadDist(x, y) < ROAD_HW - 4) return; c.ripples.push({ x, y, ph: h1 * 6 }); });
  c.shores = [];
  for (let i = 0; i < 220; i++) {
    const x = X0 + r() * CS, y = Y0 + r() * CS, v = wAt(x, y);
    if (v < 0.0 || v > 0.014) continue;
    // only keep points that actually sit on the water/land lip
    let edge = false;
    for (let a = 0; a < 6 && !edge; a++) { const nx = x + Math.cos(a / 6 * Math.PI * 2) * 6, ny = y + Math.sin(a / 6 * Math.PI * 2) * 6; if (wAt(nx, ny) < -0.002) edge = true; }
    if (edge) c.shores.push({ x, y, ph: i * 0.37 });
  }
  c.hasWater = c.ripples.length > 0 || c.shores.length > 0 || c.solid.some(v => v === 2);
  // ---- roads: wrecked cars on the shoulder
  if (r() < 0.55) { for (let k = 0; k < 6; k++) { const x = X0 + r.range(50, CS - 50), y = Y0 + r.range(50, CS - 50); const d = roadDist(x, y); if (d > 30 || villageBlock(x, y, 100) || waterRaw(x, y) > -0.05) continue;
      const kind = r.pick(['sedan', 'pickup', 'van', 'burnt', 'hatch']); const o = prop(ENV.cars[kind], x, y, { rot: r.range(-0.25, 0.25), flip: r() < 0.5, shadow: 34, car: 1 }); sRect(x - 30, y - 22, 60, 22);
      if (o) c.inter.push({ k: 'loot', id: 'car' + Math.round(x) + '_' + Math.round(y), table: 'car', x: x + (o.flip ? -34 : 34), y: y - 4, lab: 'open', n: 2 }); break; } }
  // ---- utility poles with sagging wires, road signs, kilometre posts, roadside junk (M4)
  c.wires = []; c.puddles = []; c.chimneys = [];
  { const hq = (k, j, s) => { const v = Math.sin(k * 127.1 + j * 311.7 + s * 74.7 + (WG.seed % 1000) * 0.37) * 43758.5453; return v - Math.floor(v); }, PS = 132, vClear = (x, y) => { const v = village(Math.round(x / RS), Math.round(y / RS)); if (!v || Math.hypot(x - v.x, y - v.y) > v.r + 80) return true; if (Math.hypot(x - v.x, y - v.y) < 90) return false;
      for (const b of v.buildings) if (x > b.x - 14 && x < b.x + b.w + 14 && y > b.y - 24 && y < b.y + b.h + 34) return false; const F = v.farm; if (F && x > F.x - 26 && x < F.x + F.w + 26 && y > F.y - 26 && y < F.y + F.h + 34) return false; return !(v.camp && Math.hypot(x - v.camp.x, y - v.camp.y) < 120); },
      ok = (x, y) => waterV(x, y) < -0.05 && roadDist(x, y) > ROAD_HW + 8 && vClear(x, y) && !siteBlock(x, y, 10);
    const st = (k, j, x, y, s) => (!ok(x, y) ? 1 : hq(k, j, s) < 0.05 ? 1 : hq(k, j, s) < 0.09 ? 2 : 0); // 0 standing, 1 gone, 2 leaning/broken
    const run = (horiz, j, k0, k1) => { for (let k = k0; k <= k1; k++) {
        const P = (kk) => { if (horiz) { const x = kk * PS; return hRoadAt(j, x) ? [x, hRoadY(j, x) - ROAD_HW - 16] : null; } const y = kk * PS; return vRoadAt(j, y) ? [vRoadX(j, y) + ROAD_HW + 16, y] : null; };
        const a = P(k); if (!a) continue; if (a[0] < X0 - PS - 20 || a[0] > X0 + CS + 130 || a[1] < Y0 - PS - 20 || a[1] > Y0 + CS + 100) continue; const sa = st(k, j, a[0], a[1], horiz ? 301 : 302); const b = P(k + 1), sb = b ? st(k + 1, j, b[0], b[1], horiz ? 301 : 302) : 1;
        if (sa !== 1) { const lean = sa === 2 ? (hq(k, j, 303) < 0.5 ? -1 : 1) * (0.2 + hq(k, j, 304) * 0.25) : 0; prop(ENV.poles[k & 1], a[0], a[1], { r: 3, tall: 80, rot: lean, shadow: 8 }); }
        // a sign or km post every few spans on the opposite shoulder
        const hs = hq(k, j, 310); if (hs < 0.13) { const q = horiz ? [a[0] + 50, a[1] + ROAD_HW * 2 + 40] : [a[0] - ROAD_HW * 2 - 36, a[1] + 50]; if (ok(q[0], q[1])) { const sg = hs < 0.035 ? ENV.km[(k >> 1) % 3] : ENV.roadSigns[Math.min(5, ((hs - 0.035) * 63) | 0)]; prop(sg, q[0], q[1], { r: 2, tall: 40, shadow: 6, rot: hq(k, j, 311) < 0.25 ? 0.18 : 0 }); } }
        if (!inC(a[0], a[1])) continue;
        const top = (q) => [[q[0] - 9.5, q[1] - 62.5], [q[0] + 9.5, q[1] - 62.5]], ph = hq(k, j, 305) * TAU;
        if (sa === 0 && sb === 0) { const A = top(a), B = top(b); for (let i = 0; i < 2; i++) c.wires.push({ a: A[i], b: B[i], s: 5 + hq(k, j, 306 + i) * 5, ph: ph + i }); }
        else if (sa === 0 && b && sb !== 0 && hq(k, j, 308) < 0.7) { const A = top(a)[1]; const dx = (b[0] - a[0]) * 0.32, dy = (b[1] - a[1]) * 0.32; c.wires.push({ a: A, b: [A[0] + dx + 6, a[1] + dy + 4], s: 14, ph, hang: 1 }); }
        else if (sa !== 0 && b && sb === 0 && hq(k, j, 309) < 0.7) { const B = top(b)[0]; const dx = (a[0] - b[0]) * 0.3, dy = (a[1] - b[1]) * 0.3; c.wires.push({ a: B, b: [B[0] + dx - 4, b[1] + dy + 4], s: 14, ph, hang: 1 }); }
      } };
    for (let j = Math.round((Y0 - 400) / RS); j <= Math.round((Y0 + CS + 400) / RS); j++) run(true, j, Math.floor((X0 - PS) / PS), Math.ceil((X0 + CS) / PS));
    for (let i = Math.round((X0 - 400) / RS); i <= Math.round((X0 + CS + 400) / RS); i++) run(false, i, Math.floor((Y0 - PS) / PS), Math.ceil((Y0 + CS) / PS));
    // junk on the shoulders, more of it around wrecks and near villages
    const J = ENV.junk, JK = ['tire', 'tire', 'cone', 'drum', 'planks', 'suitcase', 'bucket', 'block', 'scrap', 'tires', 'mattress', 'chair'];
    scatter(70, 320, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { const d = roadDist(x, y); if (d < ROAD_HW + 6 || d > ROAD_HW + 34 || h1 > 0.16) return; if (waterV(x, y) > -0.04 || siteBlock(x, y, 0) || villageBlock(x, y, 10)) return;
      const k = JK[(h2 * JK.length) | 0], s = J[k], big = k === 'scrap' || k === 'block' || k === 'mattress' || k === 'tires'; prop(s, x, y, big ? { r: 6, shadow: s.w * 0.4 } : { shadow: s.w * 0.3, flip: h1 < 0.08 }); });
    // puddles: potholes on the asphalt and muddy hollows in open ground
    scatter(120, 330, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (h1 > 0.3 || roadDist(x, y) > ROAD_HW - 8 || waterRaw(x, y) > -0.05) return; const prx = 5 + h2 * 9, pry = 2.6 + h2 * 4; if (!inEdge(x, y, prx + 4, pry + 4)) return; c.puddles.push({ x, y, rx: prx, ry: pry, road: 1, ph: h1 * 40 }); });
    scatter(170, 340, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (h1 > 0.12 || blocked(x, y, 4)) return; const b = biome(x, y); if (b.forest > 0.6) return; const prx = 9 + h2 * 10, pry = 4.5 + h2 * 4; if (!inEdge(x, y, prx + 6, pry + 5)) return; c.puddles.push({ x, y, rx: prx, ry: pry, ph: h1 * 40 }); });
    // extra wildflowers in meadows
    scatter(30, 350, X0, Y0, X0 + CS, Y0 + CS, (x, y, h1, h2) => { if (h1 > 0.22) return; const b = biome(x, y); if (b.forest > 0.45 || blocked(x, y, -8) || (typeof swampNear === 'function' && swampNear(x, y, 16)) || waterV(x, y) > -0.03 || roadDist(x, y) < ROAD_HW + 10) return; prop(ENV.wildflowers[(h2 * 5) | 0], x, y, { shadow: 0, sway: 0.7, k: 'tuft' }); }); }
  // ---- villages
  for (const V of villagesNear(X0 + CS / 2, Y0 + CS / 2, 760)) buildVillagePart(c, V, { prop, inter, sRect, sCirc, inC, r, c });
  // ---- sites (this chunk + neighbours for collision)
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const s = site(i, j); if (s) buildSite(c, s, { prop, inter, sRect, sCirc, inC }); }
  const HM = WG.home; if (HM) { const b = HM.b; if (HM.x0 - 60 < X0 + CS && HM.x1 + 60 > X0 && b.y - 80 < Y0 + CS && b.y + b.h + 80 > Y0) { const hh = { prop, inter, sRect, sCirc, inC, r }; addBuilding(c, b, hh); homeYard(c, HM, hh); } }
  const TW = WG.tower; if (TW && Math.abs(TW.x - (X0 + CS / 2)) < CS / 2 + 120 && Math.abs(TW.y - (Y0 + CS / 2)) < CS / 2 + 120) {
    c.paint.push({ k: 'clearing', x: TW.x, y: TW.y, rx: 120, ry: 80 }); prop(ENV.tower, TW.x, TW.y, { rect: [-40, -14, 80, 16], shadow: 60, tall: 170 });
    if (inC(TW.x, TW.y)) { c.lights.push({ x: TW.x, y: TW.y - 140, rad: 90, col: [255, 60, 40], k: 0.7 }); c.lights.push({ x: TW.x - 24, y: TW.y - 10, rad: 70, col: [255, 200, 120], k: 0.4 }); }
    inter({ k: 'tower', x: TW.x, y: TW.y + 14, lab: 'tower' });
    prop(ENV.crate, TW.x + 60, TW.y + 10, { rect: [-6, -6, 12, 6] }); const tch = prop(ENV.chest, TW.x + 62, TW.y + 40, { rect: [-8, -8, 16, 8], chestId: 'towercache' }); inter({ k: 'loot', id: 'towercache', table: 'cave', camp: 1, x: TW.x + 62, y: TW.y + 48, lab: 'open', n: 4, chest: tch || 1 }); prop(ENV.barrel, TW.x - 58, TW.y + 14, { r: 5 }); }
  // ---- wild spawns
  wildSpawns(c, r, inC);
  if (typeof placeStage2 === 'function') placeStage2(c);
  // ---- ground
  paintChunk(c);
  c.ms = Math.round(performance.now() - t0);
  return c;
}

// cream picket enclosure: corner (and gap) posts, side runs that start and end at the posts,
// collision matching every drawn opening. gaps: [{ side: 'n'|'s'|'e'|'w', at, span }]
const _FH = {}, _FV = {};
function sprFenceH(len) { len = Math.max(6, Math.round(len)); return _FH[len] || (_FH[len] = ENV.mkFenceH(len)); }
function sprFenceV(len) { len = Math.max(6, Math.round(len)); return _FV[len] || (_FV[len] = ENV.mkFenceV(len)); }
function fenceEnclosure(h, x, y, w, ht, gaps) {
  gaps = gaps || [];
  const inset = 2;
  const inGap = (side, pos, origin) => {
    for (const g of gaps) if (g.side === side && pos + 1 > origin + g.at && pos < origin + g.at + g.span) return origin + g.at + g.span;
    return null;
  };
  const nextGap = (side, pos, origin, end) => {
    let n = end;
    for (const g of gaps) if (g.side === side && origin + g.at > pos) n = Math.min(n, origin + g.at);
    return n;
  };
  const runH = (x0, x1, yy, side) => {
    let xx = x0;
    while (xx < x1 - 1) {
      const skipTo = inGap(side, xx, x);
      if (skipTo != null) { xx = Math.max(xx, skipTo); continue; }
      const next = nextGap(side, xx, x, x1);
      let len = Math.min(30, next - xx);
      if (len < 3) { xx = next; continue; }
      if (next - xx <= 34) len = next - xx; // one piece up to the post / corner, no leftover hole
      h.prop(sprFenceH(Math.max(4, Math.round(len))), xx, yy, { shadow: 0, fence: 1 });
      xx += len;
    }
  };
  const runV = (y0, y1, xx, side) => {
    let yy = y0;
    while (yy < y1 - 1) {
      const skipTo = inGap(side, yy, y);
      if (skipTo != null) { yy = Math.max(yy, skipTo); continue; }
      const next = nextGap(side, yy, y, y1);
      let len = Math.min(30, next - yy);
      if (len < 3) { yy = next; continue; }
      if (next - yy <= 34) len = next - yy;
      // place by the far end so the sprite (anchor at the bottom) covers [yy, yy+len]
      h.prop(sprFenceV(Math.max(4, Math.round(len))), xx, yy + len, { shadow: 0, fence: 1 });
      yy += len;
    }
  };
  runH(x + inset, x + w - inset, y, 'n');
  runH(x + inset, x + w - inset, y + ht, 's');
  runV(y + inset, y + ht - inset, x, 'w');
  runV(y + inset, y + ht - inset, x + w, 'e');
  const post = (px, py) => h.prop(ENV.fencePost, px, py, { shadow: 0, fence: 1 });
  post(x, y); post(x + w, y); post(x, y + ht); post(x + w, y + ht);
  for (let px = x + 30; px < x + w - 8; px += 30) { if (!inGap('n', px, x)) post(px, y); if (!inGap('s', px, x)) post(px, y + ht); }
  for (let py = y + 30; py < y + ht - 8; py += 30) { if (!inGap('w', py, y)) post(x, py); if (!inGap('e', py, y)) post(x + w, py); }
  for (const g of gaps) {
    if (g.side === 'n') { post(x + g.at, y); post(x + g.at + g.span, y); }
    if (g.side === 's') { post(x + g.at, y + ht); post(x + g.at + g.span, y + ht); }
    if (g.side === 'w') { post(x, y + g.at); post(x, y + g.at + g.span); }
    if (g.side === 'e') { post(x + w, y + g.at); post(x + w, y + g.at + g.span); }
  }
  // solid perimeter, then a wide punch at every opening so a walking player fits
  h.sRect(x - 3, y - 5, w + 6, 7);
  h.sRect(x - 3, y + ht - 4, w + 6, 7);
  h.sRect(x - 3, y, 7, ht);
  h.sRect(x + w - 4, y, 7, ht);
  for (const g of gaps) {
    const pad = 6, span = g.span + pad * 2, at = g.at - pad;
    if (g.side === 'n') h.sRect(x + at, y - 14, span, 24, 0);
    if (g.side === 's') h.sRect(x + at, y + ht - 14, span, 24, 0);
    if (g.side === 'w') h.sRect(x - 14, y + at, 24, span, 0);
    if (g.side === 'e') h.sRect(x + w - 14, y + at, 24, span, 0);
  }
  // drop trees / bushes that landed in a gate or on the fence line
  if (h.c) {
    const insideGap = (ox, oy) => {
      for (const g of gaps) {
        if (g.side === 'n' && Math.abs(oy - y) < 18 && ox > x + g.at - 8 && ox < x + g.at + g.span + 8) return true;
        if (g.side === 's' && Math.abs(oy - (y + ht)) < 18 && ox > x + g.at - 8 && ox < x + g.at + g.span + 8) return true;
        if (g.side === 'w' && Math.abs(ox - x) < 18 && oy > y + g.at - 8 && oy < y + g.at + g.span + 8) return true;
        if (g.side === 'e' && Math.abs(ox - (x + w)) < 18 && oy > y + g.at - 8 && oy < y + g.at + g.span + 8) return true;
      }
      const onFence = (ox >= x - 10 && ox <= x + w + 10 && (Math.abs(oy - y) < 8 || Math.abs(oy - y - ht) < 8))
        || (oy >= y - 10 && oy <= y + ht + 10 && (Math.abs(ox - x) < 8 || Math.abs(ox - x - w) < 8));
      return onFence;
    };
    if (h.c.trees) h.c.trees = h.c.trees.filter(tr => !insideGap(tr.x, tr.y));
    if (h.c.objs) h.c.objs = h.c.objs.filter(o => {
      if (o.fence || o.spr === ENV.fencePost) return true;
      if (o.k === 'bld') return true;
      const veg = !!(o.tomato || o.mush || o.sway || o.k === 'tuft' || o.k === 'decal' || o.k === 'tree');
      return !veg || !insideGap(o.x, o.y);
    });
  }
}
function addBuilding(c, b, h) {
  const bv = BVAR[b.vi]; h.sRect(b.x, b.y, b.w, b.h);
  if (h.inC(b.x + b.w / 2, b.y + b.h)) { c.blds.push(b); c.objs.push({ k: 'bld', b, spr: b.lit ? bv.lit.ext : bv.spr.ext, x: b.x + b.w / 2, y: b.y + b.h, shadow: 0 }); }
  h.inter({ k: 'door', b, x: b.x + b.door, y: b.y + b.h + 8, lab: 'enter' });
  if (b.lit && bv.chimney && h.inC(b.x + b.w / 2, b.y + b.h)) { const ridge = lerp(-b.h - 6 + 2, -bv.fh + 5, 0.36); c.chimneys.push({ x: b.x + bv.chimney, y: b.y + b.h + ridge - 16 }); }
  if (b.lit) for (const wx of bv.windows) { const x = b.x + wx, y = b.y + b.h - bv.fh + 13.5; if (h.inC(x, b.y + b.h)) c.lights.push({ x, y: b.y + b.h + 18, rad: 78, col: [255, 196, 110], k: 0.9, win: { x, y } }); }
  // lantern by the door of lit houses
  if (b.lit) { const lx = b.x + b.door - 24, ly = b.y + b.h + 8; const o = h.prop(ENV.lantern, lx, ly, { r: 3 }); if (o) c.lights.push({ x: lx, y: ly - 8, rad: 140, col: [255, 210, 140], k: 1.05, lamp: 1 }); }
  c.paint.push({ k: 'apron', b });
}
function buildVillagePart(c, V, h) {
  for (const b of V.buildings) if (b.x < c.x + CS + 40 && b.x + b.w > c.x - 40 && b.y < c.y + CS + 60 && b.y + b.h > c.y - 40) addBuilding(c, b, h);
  c.paint.push({ k: 'vpaths', V });
  const F = V.farm; if (F && F.x < c.x + CS + 40 && F.x + F.w > c.x - 40 && F.y < c.y + CS + 40 && F.y + F.h > c.y - 40) {
    const G1 = { x: F.x, y: F.y, w: 180, h: F.h }, P = { x: F.x + 196, y: F.y, w: F.w - 196, h: F.h };
    gardenPlot(c, h, G1, V.id + 'g', P);
    fenceEnclosure(h, P.x, P.y, P.w, P.h, [{ side: 's', at: Math.max(8, Math.round((P.w - 30) / 2)), span: 30 }]);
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
  for (const f of V.folk || []) if (h.inC(f.x, f.y) && roadDist(f.x, f.y) > ROAD_HW + 8 && !(typeof isSwamp === 'function' && isSwamp(f.x, f.y))) c.spawns.push({ key: f.key || npcSprite(f.id, f.gender), x: f.x, y: f.y, kind: 'npc', talk: f.talk || 'civ', id: f.id + 'npc', name: f.name || npcName(f.id, f.gender), gender: f.gender || npcGender(f.id), wander: 50, sp: 14, vid: V.id });
  for (const p of V.pets) if (h.inC(p.x, p.y)) c.spawns.push({ key: p.key, x: p.x, y: p.y, kind: 'pet', wander: p.wander || 0, sit: p.sit, pen: p.pen, id: V.id + p.key, vid: V.id });
  if (h.inC(V.x, V.y)) c.inter.push({ k: 'vsign', V, x: V.x, y: V.y, hidden: 1 });
}
// v1.18.16: does a ground decal box overlap chunk c (ground is painted per chunk; decals were only painted in their own chunk and got cut off)
function ovC(c, x0, y0, x1, y1) { return x1 > c.x && x0 < c.x + CS && y1 > c.y && y0 < c.y + CS; }
function buildSite(c, s, h) {
  if (s.type === 'cave') {
    const x = s.x, y = s.y; h.prop(ENV.cave, x, y, { shadow: 0 }); h.sRect(x - 70, y - 100, 140, 92); h.sRect(x - 64, y - 50, 44, 50); h.sRect(x + 20, y - 50, 50, 50);
    h.inter({ k: 'cave', s, x, y: y + 10, lab: 'enter' }); if (ovC(c, x - 140, y - 120, x + 140, y + 140)) c.paint.push({ k: 'apronRock', x, y }); if (h.inC(x, y)) { c.lights.push({ x, y: y - 14, rad: 60, col: [120, 255, 120], k: 0.25, cave: 1 }); }
    for (const [dx, dy, i] of [[-100, 0, 2], [100, 10, 0], [-120, 70, 1], [130, 80, 4], [-60, 110, 3], [70, 130, 1]]) h.prop(ENV.rocks[i], x + dx, y + dy, { r: ENV.rocks[i].w * 0.4 });
  } else if (s.type === 'cabin') { addBuilding(c, s.b, h); }
  else if (s.type === 'camp') {
    const x = s.x, y = s.y; if (ovC(c, x - 110, y - 80, x + 110, y + 80)) c.paint.push({ k: 'clearing', x, y, rx: 90, ry: 60, burn: 1 }); if (h.inC(x, y)) { c.fires.push({ x, y: y - 14, s: 0.55, barrel: 1 }); c.lights.push({ x, y: y - 14, rad: 150, col: [255, 130, 50], k: 0.85, fire: 1 }); }
    h.prop(ENV.barrelFire, x, y, { r: 6 }); h.prop(ENV.tent2, x - 50, y - 40, { rect: [-18, -12, 36, 12] }); h.prop(ENV.tent, x + 56, y - 30, { rect: [-18, -12, 36, 12] });
    h.prop(ENV.crate, x + 30, y + 20, { rect: [-6, -6, 12, 6] }); h.prop(ENV.barrelRed, x - 30, y + 18, { r: 5 }); h.prop(ENV.crate2, x + 44, y + 26, { rect: [-6, -6, 12, 6] });
    h.inter({ k: 'loot', id: s.id + 'cr', table: 'human', camp: 1, x: x + 30, y: y + 26, lab: 'open', n: 3 });
    if (h.inC(x, y)) for (let k = 0; k < 3; k++) c.spawns.push({ key: 'bandit', x: x + (k - 1) * 40, y: y + 40 + (k % 2) * 16, kind: 'enemy', wander: 50, id: s.id + 'e' + k });
  } else if (s.type === 'lair') {
    const x = s.x, y = s.y;
    if (ovC(c, x - 140, y - 106, x + 140, y + 106)) c.paint.push({ k: 'clearing', x, y, rx: 120, ry: 86, burn: 1, lair: 1 }); if (h.inC(x, y)) { c.lights.push({ x, y: y - 8, rad: 130, col: [180, 40, 30], k: 0.35 }); }
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, rx = 88 * Math.cos(a), ry = 62 * Math.sin(a); h.prop(ENV.rocks[k % 5], x + rx, y + ry, { r: ENV.rocks[k % 5].w * 0.38 }); }
    if (ENV.skull) { h.prop(ENV.skull, x - 28, y + 36, { shadow: 6 }); h.prop(ENV.skull, x + 34, y + 28, { shadow: 6 }); h.prop(ENV.skull, x + 10, y - 44, { shadow: 6 }); }
    h.prop(ENV.sign, x, y + 78, { rect: [-8, -4, 16, 6] });
    const ch = h.prop(ENV.chest, x + 48, y + 8, { rect: [-8, -8, 16, 8], chestId: s.id + 'ch' });
    h.inter({ k: 'loot', id: s.id + 'ch', table: s.boss ? 'boss' : 'cave', camp: 1, x: x + 48, y: y + 16, lab: 'open', n: 3, chest: ch || 1 });
    if (h.inC(x, y)) c.spawns.push({ key: 'boss', x, y: y - 8, kind: 'enemy', wander: 28, id: s.id + 'boss', mini: s.mini ? 1 : 0, guard: s.id });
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
    if (nearRoad && u < 0.35) pack = r() < 0.28 ? ['military', 'military'] : r() < 0.55 ? ['bandit', 'bandit'] : ['zombie', 'zombie', 'zombie'];
    else if (b.forest > 0.5) pack = u < 0.22 ? ['wolf', 'wolf', 'wolf'] : u < 0.36 ? ['bear'] : u < 0.46 ? ['boar'] : u < 0.58 ? ['leshy'] : u < 0.72 ? ['zombie', 'zombie'] : u < 0.86 ? ['skeleton', 'skeleton'] : ['tiger'];
    else if (b.rocky > 0.4) pack = u < 0.22 ? ['mutdog'] : u < 0.4 ? ['tiger'] : u < 0.55 ? ['mutant'] : u < 0.7 ? ['gargoyle'] : u < 0.82 ? ['dino'] : ['wolf', 'wolf'];
    else pack = u < 0.22 ? ['boar'] : u < 0.4 ? ['zombie', 'zombie'] : u < 0.52 ? ['ghoul'] : u < 0.64 ? ['skeleton'] : u < 0.74 ? ['wolf', 'wolf'] : u < 0.82 ? ['robot'] : u < 0.9 ? ['bandit'] : [];
    pack.forEach((key, m) => c.spawns.push({ key, x: x + (m % 2) * 26 - 13, y: y + Math.floor(m / 2) * 22, kind: 'enemy', wander: 70, id: c.cx + '_' + c.cy + '_' + k + '_' + m }));
  }
}
