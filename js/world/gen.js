'use strict';
// ===== Procedural world: seeded fields (water, biomes), road grid, villages, sites and scatter grids.
// Everything here is a pure function of (world seed, position), so any chunk can be (re)built in any order
// and objects that straddle chunk borders are seen identically from both sides. =====
const CS = 512;            // chunk size in world units
const RS = 1536;           // road grid spacing (villages sit on road crossings)
const CELL = 4;            // collision cell size
const CG = CS / CELL;      // collision cells per chunk side
const WG = { seed: 1 };    // world seed: every new game gets a new one
const wseed = (k) => (WG.seed * 7919 + k * 104729) | 0;
const hsh = (a, b, k) => hash2(a | 0, b | 0, wseed(k));
const smoothstep = (a, b, v) => smooth(clamp((v - a) / (b - a), 0, 1));

// ---------- roads: a wobbly grid; each segment between two crossings exists or not ----------
function hRoadY(j, x) { return j * RS + (fbm(x / 1150, j * 3.17, wseed(5), 3) - 0.5) * 330; }
function vRoadX(i, y) { return i * RS + (fbm(y / 1150, i * 3.17 + 50, wseed(6), 3) - 0.5) * 330; }
const hSeg = (i, j) => hsh(i, j, 7) < 0.74, vSeg = (i, j) => hsh(i, j, 8) < 0.74;
function hRoadAt(j, x) { const i = Math.floor(x / RS), u = x - i * RS; return hSeg(i, j) || (u < 240 && hSeg(i - 1, j)) || (u > RS - 240 && hSeg(i + 1, j)); }
function vRoadAt(i, y) { const j = Math.floor(y / RS), u = y - j * RS; return vSeg(i, j) || (u < 240 && vSeg(i, j - 1)) || (u > RS - 240 && vSeg(i, j + 1)); }
const ROAD_HW = 40; // asphalt half width
function roadDist(x, y) {
  let best = 1e9; const j0 = Math.round(y / RS), i0 = Math.round(x / RS);
  for (let j = j0 - 1; j <= j0 + 1; j++) { if (Math.abs(y - j * RS) > 400) continue; if (!hRoadAt(j, x)) continue; const d = Math.abs(y - hRoadY(j, x)); if (d < best) best = d; }
  for (let i = i0 - 1; i <= i0 + 1; i++) { if (Math.abs(x - i * RS) > 400) continue; if (!vRoadAt(i, y)) continue; const d = Math.abs(x - vRoadX(i, y)); if (d < best) best = d; }
  return best;
}
function crossing(i, j) { let x = i * RS, y = j * RS; for (let k = 0; k < 4; k++) { y = hRoadY(j, x); x = vRoadX(i, y); } return [x, y]; }

// ---------- water: lakes (fbm blobs) + rivers (an fbm contour line). v > 0 water, -0.035..0 shore ----------
function waterRaw(x, y) {
  const l = fbm(x / 780, y / 780, wseed(1), 4) - 0.66;
  const r = 0.0062 - Math.abs(fbm(x / 2700, y / 2700, wseed(2), 3) - 0.5);
  return Math.max(l * 1.5, r * 5.5);
}
function waterV(x, y) {
  let v = waterRaw(x, y); if (v < -0.12) return v;
  const vb = villageBlock(x, y, 0); if (vb) v = Math.min(v, -0.05 - vb * 0.2);
  if (WG.spawn) { const d = Math.hypot(x - WG.spawn[0], y - WG.spawn[1]); if (d < 160) v = Math.min(v, -0.05); }
  if (WG.tower) { const d = Math.hypot(x - WG.tower.x, y - WG.tower.y); if (d < 260) v = Math.min(v, -0.05 - (260 - d) * 0.0004); }
  return v;
}
const isWater = (x, y) => waterV(x, y) > 0 && roadDist(x, y) > ROAD_HW + 2;

// Swamp / bog patches: a guaranteed pool near spawn plus a sparse world lattice. Walkable, but not a spawn site.
const SWCACHE = new Map();
function swampCenter(cx, cy) {
  const n = 6, gx = Math.floor(cx / n), gy = Math.floor(cy / n);
  const ax = gx * n + ((hsh(gx, gy, 44) * n) | 0), ay = gy * n + ((hsh(gx, gy, 45) * n) | 0);
  if (ax !== cx || ay !== cy) return null;
  if (hsh(gx, gy, 43) > 0.7) return null;
  const [x, y] = siteSpot(ax, ay);
  if (waterRaw(x, y) > -0.08 || roadDist(x, y) < 90) return null;
  if (villageBlock(x, y, 200)) return null;
  if (WG.home && inHomeArea(x, y, 220)) return null;
  if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 280) return null;
  if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 300) return null;
  return { x, y, rad: 52 + hsh(gx, gy, 46) * 34 };
}
function starterSwamp() {
  if (WG.starterSwamp !== undefined) return WG.starterSwamp;
  if (!WG.spawn) return (WG.starterSwamp = null);
  const [sx, sy] = WG.spawn, r = R.make(((WG.seed || 1) ^ 0x50A9) >>> 0);
  for (let k = 0; k < 80; k++) {
    const a = r() * TAU, d = r.range(480, 920), x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d;
    if (waterRaw(x, y) > -0.08 || roadDist(x, y) < 90) continue;
    if (villageBlock(x, y, 200) || (WG.home && inHomeArea(x, y, 220)) || (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 300)) continue;
    return (WG.starterSwamp = { x, y, rad: 64 });
  }
  return (WG.starterSwamp = null);
}
function swampAt(x, y) {
  const ss = starterSwamp();
  if (ss && Math.hypot(x - ss.x, (y - ss.y) * 1.12) < ss.rad) return ss;
  const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const key = i + ',' + j; let s = SWCACHE.get(key);
    if (s === undefined) { s = swampCenter(i, j) || null; SWCACHE.set(key, s); }
    if (s && Math.hypot(x - s.x, (y - s.y) * 1.12) < s.rad) return s;
  }
  return null;
}
function isSwamp(x, y) {
  if (G && G.scene && G.scene !== WORLD) return false;
  if (waterV(x, y) > 0 || roadDist(x, y) <= ROAD_HW + 8) return false;
  return !!swampAt(x, y);
}
function swampNear(x, y, pad = 16) {
  if (G && G.scene && G.scene !== WORLD) return false;
  const ss = typeof starterSwamp === 'function' ? starterSwamp() : null;
  if (ss && Math.hypot(x - ss.x, (y - ss.y) * 1.12) < ss.rad + pad) return true;
  if (typeof SWCACHE === 'undefined') return !!isSwamp(x, y);
  const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
  for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) {
    const key = i + ',' + j; let s = SWCACHE.get(key);
    if (s === undefined) { s = swampCenter(i, j) || null; SWCACHE.set(key, s); }
    if (s && Math.hypot(x - s.x, (y - s.y) * 1.12) < s.rad + pad) return true;
  }
  return false;
}

// ---------- biomes ----------
function biome(x, y) {
  const m = fbm(x / 1700, y / 1700, wseed(3), 3), t = fbm(x / 2300, y / 2300, wseed(4), 3);
  return { m, t, forest: smoothstep(0.47, 0.6, m), rocky: smoothstep(0.645, 0.72, t), autumn: smoothstep(0.43, 0.35, t), dry: smoothstep(0.42, 0.32, m) };
}
function biomeName(x, y) { if (WG.vNear && WG.vNear(x, y)) return 'village'; if (typeof isSwamp === 'function' && isSwamp(x, y)) return 'swamp'; const b = biome(x, y); if (roadDist(x, y) < 60) return 'road'; if (waterV(x, y) > -0.08) return 'lakeside'; if (b.rocky > 0.5) return 'rocky'; if (b.forest > 0.5) return 'forest'; return 'wild'; }

// ---------- building variants (baked once at boot, shared by all houses) ----------
const BVAR = [
  { w: 136, h: 100, fh: 30, windows: [30, 106], door: 68, roof: '#6a4c36', chimney: 104, seed: 4 },
  { w: 150, h: 104, fh: 30, windows: [36], door: 100, roof: '#7a5a3a', seed: 6, shutter: '#7a3a2a' },
  { w: 170, h: 120, fh: 32, windows: [40, 80], door: 120, roof: '#5a4a40', seed: 8, shutter: '#3a3a3a', moss: 8 },
  { w: 128, h: 86, fh: 34, windows: [36], door: 92, roof: '#5a3e2c', seed: 9, chimney: 104, moss: 3 },
  { w: 200, h: 150, fh: 32, windows: [42, 158], door: 100, chimney: 160, seed: 3 },
  { w: 120, h: 84, fh: 30, windows: [28], door: 80, roof: '#4e5a3a', seed: 12, moss: 6 },
];
function bakeBuildings() { for (const v of BVAR) { v.spr = buildingSprites(Object.assign({}, v)); v.lit = buildingSprites(Object.assign({}, v, { lit: true })); } }

// ---------- villages on road crossings ----------
const VCACHE = new Map();
// does a building footprint (+ margin, + the door apron in front of it) touch water/shore? waterRaw only (waterV would recurse into village()).
// Inside the village's own radius the water field is flattened by waterV(), so those points count as dry.
function bldWet(x, y, w, h, vc) {
  for (let py = y - 8; py <= y + h + 84; py += 14) for (let px = x - 26; px <= x + w + 26; px += 14) {
    if (vc && Math.hypot(px - vc.x, py - vc.y) < vc.r - 12) continue;
    if (waterRaw(px, py) > -0.06) return true;
  }
  return false;
}
function village(i, j) {
  const key = i + ',' + j; if (VCACHE.has(key)) return VCACHE.get(key);
  let v = null;
  const segs = (hSeg(i - 1, j) ? 1 : 0) + (hSeg(i, j) ? 1 : 0) + (vSeg(i, j - 1) ? 1 : 0) + (vSeg(i, j) ? 1 : 0);
  if (segs >= 2 && hsh(i, j, 9) < 0.62) v = makeVillage(i, j);
  VCACHE.set(key, v); return v;
}
function makeVillage(i, j) {
  const [cx, cy] = crossing(i, j); const r = R.make((hsh(i, j, 11) * 1e9) | 0);
  const V = { i, j, x: cx, y: cy, id: 'v' + i + '_' + j, buildings: [], props: [], pets: [], name: VNAMES[(hsh(i, j, 12) * VNAMES.length) | 0] };
  const quads = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; for (let k = 3; k > 0; k--) { const m = r.int(0, k); [quads[k], quads[m]] = [quads[m], quads[k]]; }
  const rectOK = (x, y, w, h, pad = 46) => { for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2], [x + w / 2, y + h], [x + w / 2, y]]) if (roadDist(px, py) < pad) return false; return !V.buildings.some(b => x < b.x + b.w + 30 && x + w > b.x - 30 && y < b.y + b.h + 50 && y + h > b.y - 30) && !(V.farm && x < V.farm.x + V.farm.w + 30 && x + w > V.farm.x - 30 && y < V.farm.y + V.farm.h + 40 && y + h > V.farm.y - 30) && !(V.camp && x < V.camp.x + 140 && x + w > V.camp.x - 140 && y < V.camp.y + 90 && y + h > V.camp.y - 110); };
  const placeRect = (sx, sy, w, h, d0) => { for (let k = 0; k < 9; k++) { const d = d0 + k * 28; const x = sx > 0 ? cx + d : cx - d - w, y = sy > 0 ? cy + d * 0.8 : cy - d * 0.8 - h; if (rectOK(x, y, w, h) && !bldWet(x, y, w, h, { x: cx, y: cy, r: 560 })) return [x, y]; } return null; };
  const addB = (sx, sy, d0) => { const vi = r.int(0, BVAR.length - 1), bv = BVAR[vi]; const p = placeRect(sx, sy, bv.w, bv.h, d0); if (!p) return null; const b = { id: V.id + 'b' + V.buildings.length, x: Math.round(p[0]), y: Math.round(p[1]), w: bv.w, h: bv.h, door: bv.door, vi, village: V, lit: r() < 0.6 }; V.buildings.push(b); return b; };
  // farm quadrant: fenced garden + animal pen
  { const [sx, sy] = quads[0]; const w = 300, h = 150; const p = placeRect(sx, sy, w, h, 90); if (p) { V.farm = { x: p[0], y: p[1], w, h }; } }
  // camp quadrant: campfire, logs, tent
  { const [sx, sy] = quads[1]; for (let d = 170; d < 460 && !V.camp; d += 25) { const x = cx + sx * d, y = cy + sy * d * 0.8; if (roadDist(x, y) > 140 && roadDist(x + 110, y) > 70 && roadDist(x - 100, y) > 70) V.camp = { x, y }; }
    if (!V.camp) V.camp = { x: cx + sx * 460, y: cy + sy * 370 }; addB(sx, sy, 120); }
  // houses
  for (const q of [quads[2], quads[3]]) { addB(q[0], q[1], 80); if (r() < 0.62) addB(q[0], q[1], 260); }
  if (r() < 0.32) addB(quads[1][0], quads[1][1], 380);
  if (V.buildings.length < 3) addB(quads[0][0], quads[0][1], 420);
  // roles: one trader, civilians, sometimes a bandit or zombie house
  const roles = ['trader', 'civ']; if (r() < 0.5) roles.push(r() < 0.6 ? 'bandit' : 'zombie'); roles.push('civ'); if (V.buildings.length >= 4 && r() < 0.75) roles.push('trader'); while (roles.length < V.buildings.length) roles.push(r() < 0.65 ? 'civ' : 'empty');
  const second = r() < 0.5 ? 'gunsmith' : 'medic'; let nt = 0;
  V.buildings.forEach((b, k) => { b.role = roles[k]; if (b.role === 'trader') b.ttype = nt++ ? second : 'general'; });
  // villagers outside: 1-2 people around the camp / farm who also hand out quests
  V.folk = []; const nf = 1 + (r() < 0.6 ? 1 : 0); for (let k = 0; k < nf; k++) { const base = k === 0 && V.camp ? V.camp : V.farm ? { x: V.farm.x + V.farm.w / 2, y: V.farm.y + V.farm.h + 40 } : { x: cx + 120, y: cy + 120 }; const id = V.id + 'f' + k, d = npcDesc(id, 'civ'); V.folk.push({ x: base.x + (k ? -40 : 50), y: base.y + 60, id, key: d.key, gender: d.gender, name: d.name }); } if (V.camp) { const gid = V.id + 'gamer', gd = npcDesc(gid, 'civ'); V.folk.push({ x: V.camp.x + 88, y: V.camp.y + 78, id: gid, key: gd.key, gender: gd.gender, name: gd.name, talk: 'games' }); }
  if (V.farm) { const F = V.farm; V.pets.push({ key: 'cow', x: F.x + F.w - 60, y: F.y + F.h / 2 + 10, wander: 24, pen: { x: F.x + 206, y: F.y + 10, w: F.w - 216, h: F.h - 20 } }); }
  if (V.camp) { V.pets.push({ key: 'dog', x: V.camp.x + 34, y: V.camp.y + 30, sit: 1 }); }
  const cb = V.buildings[V.buildings.length - 1]; if (cb) V.pets.push({ key: 'cat', x: cb.x + cb.door + 26, y: cb.y + cb.h + 14, sit: 1 });
  V.r = 560; return V;
}
const VNAMES = [['Заречье', 'Zarechye'], ['Сосновка', 'Sosnovka'], ['Берёзово', 'Beryozovo'], ['Глухово', 'Glukhovo'], ['Ольховка', 'Olkhovka'], ['Каменка', 'Kamenka'], ['Тихий Бор', 'Quiet Pines'], ['Ручьи', 'Ruchyi'], ['Яблоново', 'Yablonovo'], ['Луговое', 'Lugovoye'], ['Вешки', 'Veshki'], ['Красный Яр', 'Red Ravine']];
function villagesNear(x, y, rad = 700) { const out = []; const i0 = Math.round(x / RS), j0 = Math.round(y / RS); for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { if (Math.abs(x - i * RS) > rad + 400 || Math.abs(y - j * RS) > rad + 400) continue; const v = village(i, j); if (v && Math.hypot(v.x - x, v.y - y) < rad + v.r) out.push(v); } return out; }
function villageBlock(x, y, pad) { const i = Math.round(x / RS), j = Math.round(y / RS); if (Math.abs(x - i * RS) > 900 || Math.abs(y - j * RS) > 900) return 0; const v = village(i, j); if (!v) return 0; const d = Math.hypot(x - v.x, y - v.y); return d < v.r + pad ? 1 - d / (v.r + pad) * 0.6 : 0; }
WG.vNear = (x, y) => villageBlock(x, y, 0) > 0;

// ---------- sites per chunk outside villages: caves, cabins, camps, surface boss lairs ----------
const SCACHE = new Map();
function siteSpot(cx, cy) { return [(cx + 0.5) * CS + (hsh(cx, cy, 13) - 0.5) * 200, (cy + 0.5) * CS + (hsh(cx, cy, 14) - 0.5) * 200]; }
function siteLandOK(x, y) {
  if (villageBlock(x, y, 260)) return false;
  if (waterRaw(x, y) >= -0.07 || waterRaw(x, y - 80) >= -0.05) return false;
  if (roadDist(x, y) <= 130) return false;
  if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 460) return false;
  if (WG.home && inHomeArea(x, y, 260)) return false;
  if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 200) return false;
  if (typeof isSwamp === 'function' && isSwamp(x, y)) return false;
  return true;
}
function markGuardian(s) {
  const d = WG.spawn ? Math.hypot(s.x - WG.spawn[0], s.y - WG.spawn[1]) : 2500;
  if (s.starter || d < 1800) { s.mini = 1; s.boss = 0; } else { s.boss = 1; s.mini = 0; }
  return s;
}
function caveLandOK(x, y) {
  if (!siteLandOK(x, y)) return false;
  let dry = 0;
  for (const [dx, dy] of [[0, 36], [0, -36], [36, 0], [-36, 0], [26, 26], [-26, 26], [26, -26], [-26, -28]]) {
    if (waterRaw(x + dx, y + dy) < -0.05 && roadDist(x + dx, y + dy) > 40 && !(typeof isSwamp === 'function' && isSwamp(x + dx, y + dy))) dry++;
  }
  return dry >= 4;
}
function mkCave(cx, cy, x, y, extra) { return markGuardian(Object.assign({ type: 'cave', x, y, id: 'c' + cx + '_' + cy }, extra)); }
function mkLair(cx, cy, x, y, extra) { return markGuardian(Object.assign({ type: 'lair', x, y, id: 'l' + cx + '_' + cy }, extra)); }
function mkCabin(cx, cy, x, y) {
  const vi = (hsh(cx, cy, 16) * BVAR.length) | 0, bv = BVAR[vi], hr = hsh(cx, cy, 17);
  if (bldWet(Math.round(x - bv.w / 2), Math.round(y - bv.h), bv.w, bv.h)) return null; // never on water, door apron included
  return { type: 'cabin', x, y, id: 's' + cx + '_' + cy, b: { id: 's' + cx + '_' + cy, x: Math.round(x - bv.w / 2), y: Math.round(y - bv.h), w: bv.w, h: bv.h, door: bv.door, vi, role: hr < 0.3 ? 'bandit' : hr < 0.52 ? 'zombie' : hr < 0.78 ? 'civ' : hr < 0.86 ? 'trader' : 'empty', lit: hr > 0.52 } };
}
// guaranteed cave every 5 chunks (~40–50 s walk) and a lair every 8, picking the first valid cell in the block
function latticeAnchor(cx, cy, n, salt, ok) {
  const okFn = ok || siteLandOK;
  const gx = Math.floor(cx / n), gy = Math.floor(cy / n);
  let best = null;
  const off = (hsh(gx, gy, salt) * n * n) | 0;
  for (let t = 0; t < n * n; t++) {
    const idx = (t + off) % (n * n), i = idx % n, j = (idx / n) | 0;
    const ax = gx * n + i, ay = gy * n + j, [x, y] = siteSpot(ax, ay);
    if (okFn(x, y)) { best = [ax, ay, x, y]; break; }
  }
  return best && best[0] === cx && best[1] === cy ? best : null;
}
function starterLair() {
  if (WG.starterLair !== undefined) return WG.starterLair;
  if (!WG.spawn) return null;
  const [sx, sy] = WG.spawn, r = R.make(((WG.seed || G.seed || 1) ^ 0xB055) >>> 0);
  for (let k = 0; k < 90; k++) {
    const a = r() * TAU, d = r.range(720, 1400), x = sx + Math.cos(a) * d, y = sy + Math.sin(a) * d;
    if (!siteLandOK(x, y)) continue;
    const cx = Math.floor(x / CS), cy = Math.floor(y / CS);
    return (WG.starterLair = mkLair(cx, cy, x, y, { starter: 1, id: 'lair0' }));
  }
  const x = sx + 1100, y = sy + 200, cx = Math.floor(x / CS), cy = Math.floor(y / CS);
  return (WG.starterLair = mkLair(cx, cy, x, y, { starter: 1, id: 'lair0' }));
}
function site(cx, cy) {
  const key = cx + ',' + cy; if (SCACHE.has(key)) return SCACHE.get(key);
  let s = null;
  const sl = starterLair();
  if (sl && Math.floor(sl.x / CS) === cx && Math.floor(sl.y / CS) === cy) s = sl;
  else {
    const caveAt = latticeAnchor(cx, cy, 2, 23, caveLandOK);
    const lairAt = !caveAt ? latticeAnchor(cx, cy, 8, 29) : null;
    const [x, y] = siteSpot(cx, cy);
    if (caveAt) s = mkCave(cx, cy, caveAt[2], caveAt[3]);
    else if (lairAt) s = mkLair(cx, cy, lairAt[2], lairAt[3]);
    else if (siteLandOK(x, y)) {
      const h = hsh(cx, cy, 10);
      // a few extra caves on top of the denser lattice (~2.5× overall vs the old 5×5 grid + 15% extras)
      if (h < 0.18 && caveLandOK(x, y)) s = mkCave(cx, cy, x, y);
      else if (h < 0.24) s = mkCabin(cx, cy, x, y);
      else if (h < 0.29) s = { type: 'camp', x, y, id: 'k' + cx + '_' + cy };
      else if (h < 0.32) s = mkLair(cx, cy, x, y);
    }
  }
  SCACHE.set(key, s); return s;
}
function siteBlock(x, y, pad = 0) { const cx = Math.floor(x / CS), cy = Math.floor(y / CS); for (let j = cy - 1; j <= cy + 1; j++) for (let i = cx - 1; i <= cx + 1; i++) { const s = site(i, j); if (!s) continue; const r = s.type === 'cave' ? 110 : s.type === 'cabin' ? 130 : s.type === 'lair' ? 140 : 90; if (Math.hypot(x - s.x, (y - s.y) * (s.type === 'cabin' ? 1.2 : 1)) < r + pad) return true; } return false; }
function sitesNear(x, y, rad) { const out = []; const n = Math.ceil(rad / CS); const cx = Math.floor(x / CS), cy = Math.floor(y / CS); for (let j = cy - n; j <= cy + n; j++) for (let i = cx - n; i <= cx + n; i++) { const s = site(i, j); if (s && Math.hypot(s.x - x, s.y - y) < rad) out.push(s); } return out; }
function nearestHuntSite(x, y, rad = 5000) {
  const sl = starterLair();
  if (sl && Math.hypot(sl.x - x, sl.y - y) < rad) return sl;
  const list = sitesNear(x, y, rad).filter(s => s.type === 'cave' || s.type === 'lair').sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  return list[0] || sl || null;
}

// ---------- scatter grids (trees, rocks, bushes, decor) ----------
// blocked: land that must stay clear (water + shore, roads, villages, sites)
function blocked(x, y, pad = 0) { if (typeof isSwamp === 'function' && isSwamp(x, y)) return true; if (waterV(x, y) > -0.03 - pad * 0.002) return true; if (roadDist(x, y) < ROAD_HW + 10 + pad) return true; if (villageBlock(x, y, pad)) return true; if (siteBlock(x, y, pad)) return true; if (WG.spawn && Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 40) return true; if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 170 + pad) return true; if (WG.home && inHomeArea(x, y, pad)) return true; return false; }
// enumerate jittered grid points in a rect: fn(x, y, h1, h2)
function scatter(grid, k, x0, y0, x1, y1, fn) {
  for (let b = Math.floor(y0 / grid); b <= Math.floor(y1 / grid); b++) for (let a = Math.floor(x0 / grid); a <= Math.floor(x1 / grid); a++) {
    const x = (a + 0.12 + hsh(a, b, k) * 0.76) * grid, y = (b + 0.12 + hsh(a, b, k + 1) * 0.76) * grid; if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
    fn(x, y, hsh(a, b, k + 2), hsh(a, b, k + 3));
  }
}
function treesIn(x0, y0, x1, y1, out) {
  scatter(30, 20, x0, y0, x1, y1, (x, y, h1, h2) => { const b = biome(x, y); const p = 0.025 + b.forest * 0.62 * (1 - b.rocky * 0.6); if (h1 > p) return; if (blocked(x, y, 4) || (typeof swampNear === 'function' && swampNear(x, y, 22))) return;
    const pine = h2 < (b.t > 0.5 ? 0.8 : b.autumn > 0.5 ? 0.25 : 0.5); out.push({ kind: pine ? 'pine' : 'leaf', i: (h2 * 997 | 0) % 5, x, y }); });
}

// ---------- spawn point for a new game: on a road 450-850 units out of a random village ----------
function pickSpawn(seed) {
  const r = R.make(seed);
  for (let k = 0; k < 300; k++) {
    const i = r.int(-8, 8), j = r.int(-8, 8); const v = village(i, j); if (!v) continue;
    const dirs = []; if (hSeg(i, j)) dirs.push([1, 0]); if (hSeg(i - 1, j)) dirs.push([-1, 0]); if (vSeg(i, j)) dirs.push([0, 1]); if (vSeg(i, j - 1)) dirs.push([0, -1]); if (!dirs.length) continue;
    const [dx, dy] = r.pick(dirs), d = r.range(480, 860); let x, y;
    if (dx) { x = v.x + dx * d; y = hRoadY(j, x) + r.sign() * 66; } else { y = v.y + dy * d; x = vRoadX(i, y) + r.sign() * 66; }
    if (waterRaw(x, y) > -0.08 || villageBlock(x, y, 60)) continue; return [Math.round(x), Math.round(y)];
  }
  return [RS / 2, Math.round(hRoadY(0, RS / 2) + 70)];
}
