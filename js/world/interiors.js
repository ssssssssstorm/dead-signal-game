'use strict';
// ===== Interiors: separate scenes for houses and caves, generated from the building/cave id (same layout on every visit). =====
function mkScene(kind, id, w, h) { const gw = Math.ceil(w / CELL), gh = Math.ceil(h / CELL); return { kind, id, w, h, gw, gh, solid: new Uint8Array(gw * gh), objs: [], trees: [], inter: [], spawns: [], lights: [], fires: [], ents: [] }; }
function scSolidRect(S, x, y, w, h, v = 1) { for (let b = Math.max(0, Math.floor(y / CELL)); b < Math.min(S.gh, Math.ceil((y + h) / CELL)); b++) for (let a = Math.max(0, Math.floor(x / CELL)); a < Math.min(S.gw, Math.ceil((x + w) / CELL)); a++) S.solid[b * S.gw + a] = v; }
function sceneSolidAt(S, x, y) { if (x < 0 || y < 0 || x >= S.w || y >= S.h) return true; return S.solid[Math.floor(y / CELL) * S.gw + Math.floor(x / CELL)] !== 0; }
function scProp(S, spr, x, y, o = {}) { const ob = Object.assign({ k: 'prop', spr, x, y, shadow: o.shadow !== undefined ? o.shadow : spr.w * 0.38 }, o); if (o.rect) scSolidRect(S, x + o.rect[0], y + o.rect[1], o.rect[2], o.rect[3]); if (o.r) scSolidRect(S, x - o.r, y - o.r * 0.6, o.r * 2, o.r * 1.2); S.objs.push(ob); return ob; }

// ---------- house ----------
const HOUSE_BW = 44; // back wall height
function buildHouse(b) {
  const r = R.make((hash2(b.x | 0, b.y | 0, 31) * 1e9) | 0);
  const W = Math.max(250, Math.round(b.w * 1.55 / 10) * 10), H = Math.max(210, Math.round(b.h * 1.7 / 10) * 10);
  const S = mkScene('house', b.id, W, H); S.b = b;
  const T = 10, DG = 22; // wall thickness, half door gap
  scSolidRect(S, 0, 0, W, HOUSE_BW); scSolidRect(S, 0, 0, T, H); scSolidRect(S, W - T, 0, T, H); scSolidRect(S, 0, H - T, W / 2 - DG, T); scSolidRect(S, W / 2 + DG, H - T, W / 2 - DG, T);
  S.exit = { x: W / 2, y: H - 22 }; S.inter.push({ k: 'exit', x: W / 2, y: H - 12, lab: 'exit' });
  const role = b.role; const cleared = G.cleared[b.id] !== undefined && G.day - G.cleared[b.id] < 3;
  const theme = role === 'home' ? 'base' : role === 'trader' ? ({ general: 'shop', gunsmith: 'armory', medic: 'clinic' })[b.ttype || 'general'] : role === 'bandit' ? 'den' : role === 'zombie' ? 'ruin'
    : role === 'empty' ? r.pick(['storage', 'ruin']) : r.pick(['home', 'kitchen', 'study']);
  S.theme = theme; S.ground = paintHouse(W, H, r, b, theme); if (!SMOOTH) S.ground = pixelGround(S.ground, W, H);
  const BW = HOUSE_BW, used = [];
  // place a prop if its footprint is free (keeps the door lane and the other furniture clear)
  const put = (spr, x, y, o = {}) => { const fw = o.fw || spr.w * 0.8, fh = o.fh || 14; if (Math.abs(x - W / 2) < 26 + fw / 2 && y > H - 60) return null; if (used.some(u => Math.abs(u.x - x) < (u.w + fw) / 2 + 4 && Math.abs(u.y - y) < (u.h + fh) / 2 + 4)) return null; used.push({ x, y, w: fw, h: fh }); return scProp(S, spr, x, y, Object.assign({ rect: [-fw / 2, -fh, fw, fh] }, o)); };
  const wallProp = (spr, x, o = {}) => put(spr, x, BW + 8, Object.assign({ fh: 8 }, o));
  const decal = (spr, x, y) => scProp(S, spr, x, y, { k: 'decal', shadow: 0 });
  const lootShelf = (x, table = 'house', n = 2, spr = ENV.shelf) => { if (wallProp(spr, x)) S.inter.push({ k: 'loot', id: b.id + 'sh' + Math.round(x), table, x, y: BW + 22, lab: 'open', n }); };
  const chestAt = (x, y, table, n) => { const ch = put(ENV.chest, x, y, { fw: 16, fh: 8 }); if (!ch) return; ch.chestId = b.id + 'ch'; S.inter.push({ k: 'loot', id: b.id + 'ch', table, x, y: y + 6, lab: 'open', n, chest: ch }); };
  const stove = (x, y) => { if (put(ENV.stove, x, y, { fw: 18, fh: 10 })) S.lights.push({ x, y: y - 10, rad: 70, col: [255, 140, 60], k: 0.8, fire: 1 }); };
  const L = W - 30, M = W / 2, Y2 = H / 2 + 20;
  // stall is ~54px tall (feet-anchored); keep the canopy below the back wall (HOUSE_BW)
  const stallY = Math.min(H - 80, Math.max(HOUSE_BW + 96, Math.round(H * 0.5)));
  switch (theme) {
    case 'base': { const up = (G.base && G.base.up) || {}; decal(ENV.rugRound, M, H / 2 + 22); put(ENV.bed, 30, BW + 44, { fw: 22, fh: 32 }); S.inter.push({ k: 'sleep', x: 34, y: BW + 70, lab: 'sleepA' });
      put(ENV.workbench, W - 50, BW + 24, { fw: 42, fh: 12 }); S.inter.push({ k: 'craft', x: W - 50, y: BW + 40, lab: 'craftA' }); if (up.bench) wallProp(ENV.toolrack, 84, { fw: 30 });
      put(ENV.chest, 40, H - 40, { fw: 16, fh: 8 }); S.inter.push({ k: 'stash', x: 40, y: H - 32, lab: 'stashA' }); if (up.stash) { put(ENV.chest, 62, H - 40, { fw: 16, fh: 8 }); put(ENV.crate, 30, H - 66, { fw: 12, fh: 6 }); }
      stove(L, H - 30); put(ENV.table, M + 10, Y2 - 6, { fw: 30, fh: 14 }); put(ENV.chair, M - 14, Y2 - 4, { fw: 12, fh: 8 }); put(ENV.plant, W - 26, H / 2, { fw: 10, fh: 6 }); wallProp(ENV.shelf, M - 20);
      put(ENV.paper, M + 2, Y2 - 10, { fw: 10, fh: 6, shadow: 3 }); put(ENV.paper2 || ENV.paper, M + 16, Y2 - 8, { fw: 10, fh: 6, shadow: 3 });
      S.inter.push({ k: 'paper', paper: 'virus', x: M + 2, y: Y2 - 4, lab: 'readPaper' });
      S.inter.push({ k: 'paper', paper: 'robots', x: M + 16, y: Y2 - 2, lab: 'readPaper' }); break; }
    case 'home': decal(r.pick([ENV.rug, ENV.rugRound]), M, H / 2 + 26); put(ENV.bed, 30, BW + 44, { fw: 22, fh: 32 }); put(ENV.table, M, Y2, { fw: 30, fh: 14 }); put(ENV.chair, M - 22, Y2 + 2, { fw: 10, fh: 6 }); put(ENV.chair, M + 22, Y2 + 2, { fw: 10, fh: 6 });
      lootShelf(W - 46); wallProp(ENV.wardrobe, 70, { fw: 24 }); stove(L, H - 30); chestAt(36, H - 26, 'house', 3); put(ENV.plant, W - 26, BW + 60, { fw: 10, fh: 6 }); break;
    case 'kitchen': decal(ENV.rugLong, M + 50, H / 2 + 20); wallProp(ENV.counter, 54, { fw: 58 }); stove(116, BW + 26); lootShelf(W - 46); put(ENV.table, M - 20, Y2 + 6, { fw: 30, fh: 14 }); for (const dx of [-42, 2]) put(ENV.chair, M + dx, Y2 + 8, { fw: 10, fh: 6 });
      put(ENV.barrel, W - 30, H - 40, { r: 5, rect: undefined }); put(ENV.crate, W - 50, H - 30, { fw: 12, fh: 6 }); chestAt(36, H - 26, 'house', 2); put(ENV.plant, 26, H / 2, { fw: 10, fh: 6 }); break;
    case 'study': decal(ENV.rugRound, M, H / 2 + 10); wallProp(ENV.bookcase, 40); wallProp(ENV.bookcase, 72); lootShelf(W - 46); put(ENV.sofa, M, Y2 + 30, { fw: 40, fh: 12 }); put(ENV.table, M, Y2 - 10, { fw: 30, fh: 14 });
      put(ENV.bed, W - 30, H - 50, { fw: 22, fh: 32 }); stove(26, H - 60); chestAt(36, H - 26, 'house', 3); put(ENV.plant, W - 70, BW + 30, { fw: 10, fh: 6 }); break;
    case 'shop': decal(ENV.rug, M, H / 2 + 36); put(ENV.stall, M, stallY, { fw: 60, fh: 14 }); lootShelf(W - 46); wallProp(ENV.shelf, 46); put(ENV.crate, 30, H - 60, { fw: 12, fh: 6 }); put(ENV.crate2 || ENV.crate, 44, H - 52, { fw: 12, fh: 6 }); put(ENV.barrel, W - 30, H - 50, { fw: 10, fh: 6 }); stove(W - 28, H - 30); chestAt(36, H - 26, 'house', 2); break;
    case 'armory': decal(ENV.rugLong, M, H / 2 + 30); put(ENV.stall, M, stallY, { fw: 60, fh: 14 }); wallProp(ENV.gunrack, 44); wallProp(ENV.toolrack, W - 50); put(ENV.workbench, W - 50, H - 50, { fw: 40, fh: 10 }); put(ENV.ammoBox, 30, H - 60, { fw: 16, fh: 8 }); put(ENV.ammoBox, 48, H - 48, { fw: 16, fh: 8 }); chestAt(36, H - 26, 'human', 2); break;
    case 'clinic': decal(ENV.rugLong, M - 60, H / 2 + 30); put(ENV.stall, M, stallY, { fw: 60, fh: 14 }); wallProp(ENV.cabinet, 40); wallProp(ENV.cabinet, W - 40); put(ENV.cot, 30, H / 2 + 30, { fw: 18, fh: 30 }); put(ENV.cot, W - 28, H / 2 + 30, { fw: 18, fh: 30 }); put(ENV.plant, W - 60, H - 30, { fw: 10, fh: 6 }); chestAt(36, H - 26, 'house', 2); break;
    case 'storage': for (let k = 0; k < 9; k++) { const x = r.range(30, W - 30), y = r.range(BW + 26, H - 34); r() < 0.5 ? put(ENV.crate, x, y, { fw: 12, fh: 6 }) : r() < 0.7 ? put(ENV.barrel, x, y, { fw: 10, fh: 6 }) : put(ENV.hay, x, y, { fw: 18, fh: 8 }); } lootShelf(W - 46, 'house', 3); wallProp(ENV.toolrack, 50); chestAt(36, H - 26, 'house', 3); break;
    case 'den': decal(ENV.stain, M + 30, H / 2 + 30); put(ENV.cot, 30, BW + 44, { fw: 18, fh: 30 }); put(ENV.cot, 56, BW + 44, { fw: 18, fh: 30 }); wallProp(ENV.gunrack, W - 50); put(ENV.barrelFire, M + 40, H / 2, { fw: 10, fh: 6 }); S.lights.push({ x: M + 40, y: H / 2 - 16, rad: 90, col: [255, 120, 40], k: 0.9, fire: 1 }); S.fires.push({ x: M + 40, y: H / 2 - 14, s: 0.5, barrel: 1 });
      put(ENV.ammoBox, W - 30, H - 50, { fw: 16, fh: 8 }); put(ENV.debris, M - 50, H / 2 + 20, { fw: 26, fh: 6 }); chestAt(36, H - 26, 'human', 4); break;
    case 'ruin': default: decal(ENV.stain, M - 30, H / 2 + 10); decal(ENV.stain, W - 70, H - 50); decal(ENV.cobweb, 10, BW); put(ENV.tableBroken, M + 20, Y2, { fw: 28, fh: 10 }); put(ENV.debris, 50, H / 2, { fw: 26, fh: 6 }); put(ENV.debris, W - 50, H / 2 + 30, { fw: 26, fh: 6 }); put(ENV.bed, 30, BW + 44, { fw: 22, fh: 32 }); lootShelf(W - 46, 'house', 1); chestAt(36, H - 26, 'house', 2); break;
  }
  // every house has a working bed (the home cabin already has its own): reuse a bed/cot that the layout placed, else find a free wall/corner spot for one
  if (!S.inter.some(i => i.k === 'sleep')) {
    let bedO = S.objs.find(o => o.spr === ENV.bed) || S.objs.find(o => o.spr === ENV.cot);
    if (!bedO) for (const [bx, by] of [[30, BW + 44], [W - 30, BW + 44], [W - 30, H - 50], [30, H - 100], [W - 30, H - 100], [30, H - 64], [W - 62, BW + 44], [62, BW + 44], [W / 2 - 60, BW + 44]]) { bedO = put(ENV.bed, bx, by, { fw: 22, fh: 32 }); if (bedO) break; }
    if (bedO) S.inter.push({ k: 'sleep', x: bedO.x + 3, y: bedO.y + 14, lab: 'sleepA' });
  }
  if (theme !== 'base') for (let k = 0; k < r.int(0, 2); k++) { const x = r.range(60, W - 70), y = r.range(BW + 30, H - 40); if (sceneSolidAt(S, x, y)) continue; r() < 0.5 ? put(ENV.crate, x, y, { fw: 12, fh: 6 }) : put(ENV.barrel, x, y, { fw: 10, fh: 6 }); }
  S.lights.push({ x: W / 2, y: H / 2, rad: Math.max(W, H) * 0.75, col: theme === 'clinic' ? [235, 235, 225] : [255, 196, 120], k: theme === 'ruin' ? 0.4 : 0.75, lamp: 1 });
  S.windows = [W * 0.28, W * 0.72].map(x => ({ x, y: 18 }));
  // people
  const np = npcDesc(b.id, role === 'trader' ? 'trader' : 'civ');
  if (role === 'trader') { let ty = stallY + 22; while (ty < H - 36 && sceneSolidAt(S, W / 2, ty)) ty += 4; S.spawns.push({ key: 'trader', x: W / 2, y: ty, kind: 'npc', talk: 'trader', ttype: b.ttype || 'general', id: b.id + 'npc', name: np.name, gender: 'm', dir: 'down' }); }
  else if (role === 'civ') { S.spawns.push({ key: np.key, x: W / 2 - 50, y: H / 2 + 10, kind: 'npc', talk: 'civ', id: b.id + 'npc', name: np.name, gender: np.gender, wander: 20 });
    if (r() < 0.3) {
      const id2 = b.id + 'n2';
      let n2 = npcDesc(id2, 'civ');
      // two residents in one house must not be identical clones
      if (n2.gender === np.gender && n2.key === np.key) {
        const g2 = np.gender === 'm' ? 'f' : 'm';
        n2 = { gender: g2, name: npcName(id2, g2), key: npcSprite(id2, g2) };
      }
      S.spawns.push({ key: n2.key, x: W / 2 + 50, y: H / 2 + 30, kind: 'npc', talk: 'civ', id: id2 + 'npc', name: n2.name, gender: n2.gender, wander: 16 });
    } }
  else if ((role === 'bandit' || role === 'zombie') && !cleared) { const n = r.int(2, 3); for (let k = 0; k < n; k++) S.spawns.push({ key: role === 'bandit' ? 'bandit' : 'zombie', x: W * (0.3 + k * 0.2), y: H * 0.55 + (k % 2) * 20, kind: 'enemy', wander: 30, id: b.id + 'e' + k, guard: b.id }); }
  S.amb = () => { const n = nightK(); return [lerp(0.66, 0.34, n), lerp(0.62, 0.31, n), lerp(0.57, 0.33, n)]; };
  return S;
}
const NPC_SPRITES = { m: ['survivorA'], f: ['civilian', 'survivorB'] };
function npcGender(id, talk) {
  if (talk === 'trader') return 'm';
  const h = hash2(id.length, [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7), 5);
  return h < 0.4 ? 'f' : 'm';
}
function npcName(id, gender) {
  const g = gender || npcGender(id);
  const L = g === 'f' ? NAMES.f : NAMES.m;
  const h = hash2(id.length, [...id].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7), 5);
  return L[(h * 1000 | 0) % L.length];
}
function npcSprite(id, gender) {
  const g = gender || npcGender(id);
  const L = NPC_SPRITES[g];
  const h = hash2(id.length * 3, [...id].reduce((a, ch) => a * 17 + ch.charCodeAt(0) | 0, 11), 9);
  return L[(h * 1000 | 0) % L.length];
}
function npcDesc(id, talk) {
  const gender = npcGender(id, talk);
  return { gender, name: npcName(id, gender), key: talk === 'trader' ? 'trader' : npcSprite(id, gender) };
}
function paintHouse(W, H, r, b, theme) {
  const [g, ctx] = mkCanvas(W * GS, H * GS); ctx.scale(GS, GS);
  const base = theme === 'ruin' || theme === 'den' ? r.pick(['#5a4632', '#4e3e2e']) : r.pick(['#7a5a3c', '#6e5236', '#806040', '#5e4a36']);
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);
  for (let y = HOUSE_BW; y < H; y += 9) { const off = r() * 40; ctx.fillStyle = 'rgba(30,18,10,0.55)'; ctx.fillRect(0, y, W, 0.8); for (let x = -off; x < W; x += r.range(40, 70)) { ctx.fillRect(x, y, 0.8, 9); D.ell(ctx, x + 2.5, y + 2.2, 0.5, 0.5, 'rgba(20,14,10,0.6)', null); D.ell(ctx, x + 2.5, y + 6.8, 0.5, 0.5, 'rgba(20,14,10,0.6)', null); }
    ctx.fillStyle = `rgba(${r() < 0.5 ? '255,230,190' : '20,10,4'},${r.range(0.03, 0.08)})`; ctx.fillRect(0, y + 1, W, 8); }
  for (let i = 0; i < 14; i++) D.ell(ctx, r.range(20, W - 20), r.range(HOUSE_BW + 10, H - 20), r.range(4, 12), r.range(2, 6), 'rgba(30,20,10,0.12)', null);
  if (theme === 'clinic') { for (let y = HOUSE_BW; y < H; y += 12) for (let x = 0; x < W; x += 12) { ctx.fillStyle = ((x + y) / 12) % 2 ? '#a4a89e' : '#92968c'; ctx.fillRect(x, y, 12, 12); } ctx.fillStyle = 'rgba(60,60,60,0.25)'; for (let y = HOUSE_BW; y < H; y += 12) ctx.fillRect(0, y, W, 0.6); for (let x = 0; x < W; x += 12) ctx.fillRect(x, HOUSE_BW, 0.6, H); }
  if (theme === 'armory' || theme === 'storage') { ctx.fillStyle = '#6a6862'; ctx.fillRect(0, HOUSE_BW, W, H - HOUSE_BW); for (let i = 0; i < 60; i++) D.ell(ctx, r.range(0, W), r.range(HOUSE_BW, H), r.range(3, 14), r.range(2, 8), `rgba(${r() < 0.5 ? '30,28,26' : '140,136,128'},0.12)`, null); D.line(ctx, [[W * 0.3, HOUSE_BW], [W * 0.36, H * 0.7], [W * 0.31, H]], 'rgba(20,20,20,0.35)', 0.6); }
  if (theme === 'ruin' || theme === 'den') { for (let i = 0; i < 26; i++) D.ell(ctx, r.range(10, W - 10), r.range(HOUSE_BW + 6, H - 10), r.range(6, 20), r.range(3, 10), `rgba(${r() < 0.6 ? '40,30,20' : '90,80,60'},${r.range(0.12, 0.25)})`, null); for (let i = 0; i < 4; i++) { const x = r.range(30, W - 30), y = r.range(HOUSE_BW + 20, H - 30); D.rr(ctx, x - 9, y - 4, 18, 8, 0.5, '#1a120c', null); } }
  // back wall: logs + windows
  const logC = r.pick(['#6a4a30', '#5a4030', '#74543a']);
  for (let y = 0; y < HOUSE_BW; y += 7.3) { ctx.fillStyle = D.lgrad(ctx, 0, y, 0, y + 7.3, [[0, shade(logC, 0.18)], [0.5, logC], [1, shade(logC, -0.4)]]); ctx.fillRect(0, y, W, 7.3); }
  for (const x of [W * 0.28, W * 0.72]) { D.rr(ctx, x - 13, 8, 26, 20, 1.5, '#2a1e16', OUT, 1); ctx.fillStyle = D.lgrad(ctx, 0, 10, 0, 26, [[0, '#9ab8c8'], [1, '#4a6a80']]); ctx.fillRect(x - 11, 10, 22, 16); ctx.fillStyle = '#2a1e16'; ctx.fillRect(x - 0.7, 10, 1.4, 16); ctx.fillRect(x - 11, 17.3, 22, 1.4); D.rr(ctx, x - 15, 27, 30, 3, 0.8, '#5a3e28', OUT, 0.6); }
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, HOUSE_BW, W, 4); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(0, HOUSE_BW + 4, W, 6);
  // side + front walls (seen from above)
  ctx.fillStyle = '#2a1e16'; ctx.fillRect(0, 0, 10, H); ctx.fillRect(W - 10, 0, 10, H); ctx.fillRect(0, H - 10, W / 2 - 22, 10); ctx.fillRect(W / 2 + 22, H - 10, W / 2 - 22, 10);
  ctx.fillStyle = shade(logC, 0.1); ctx.fillRect(2, 2, 6, H - 4); ctx.fillRect(W - 8, 2, 6, H - 4); ctx.fillRect(2, H - 8, W / 2 - 26, 6); ctx.fillRect(W / 2 + 24, H - 8, W / 2 - 26, 6);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(10, HOUSE_BW, 5, H - HOUSE_BW - 10); ctx.fillRect(W - 15, HOUSE_BW, 5, H - HOUSE_BW - 10);
  D.rr(ctx, W / 2 - 16, H - 22, 32, 12, 2, '#6a3a2a', null); for (let x = W / 2 - 13; x < W / 2 + 13; x += 3) ctx.fillStyle = 'rgba(30,10,6,0.4)', ctx.fillRect(x, H - 21, 1, 10);
  return g;
}
// ---------- cave ----------
function buildCave(s) {
  const r = R.make((hash2(s.x | 0, s.y | 0, 37) * 1e9) | 0);
  const CWc = 64, CHc = 44, U = 16, W = CWc * U, H = CHc * U;
  const S = mkScene('cave', s.id, W, H); S.site = s;
  const g = new Uint8Array(CWc * CHc).fill(1), at = (x, y) => (x < 1 || y < 1 || x >= CWc - 1 || y >= CHc - 1) ? 1 : g[y * CWc + x];
  // drunkard walk from the entrance, then cellular smoothing, then drop pockets that are not connected
  const ex = CWc >> 1, ey = CHc - 3; let x = ex, y = ey, dx = 0, dy = -1;
  const carve = (cx, cy, rad) => { for (let j = -rad; j <= rad; j++) for (let i = -rad; i <= rad; i++) if (i * i + j * j <= rad * rad + 1) { const X = cx + i, Y = cy + j; if (X > 1 && Y > 1 && X < CWc - 2 && Y < CHc - 2) g[Y * CWc + X] = 0; } };
  for (let k = 0; k < 6; k++) carve(ex, ey - k, 1);
  for (let st = 0; st < 2600; st++) { if (r() < 0.22) { const d = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1], [0, -1]]); dx = d[0]; dy = d[1]; } x = clamp(x + dx, 3, CWc - 4); y = clamp(y + dy, 3, CHc - 5); carve(x, y, r() < 0.15 ? 2 : 1); }
  for (let it = 0; it < 2; it++) { const n = g.slice(); for (let yy = 1; yy < CHc - 1; yy++) for (let xx = 1; xx < CWc - 1; xx++) { let c = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (i || j) c += at(xx + i, yy + j); n[yy * CWc + xx] = c >= 5 ? 1 : c <= 2 ? 0 : g[yy * CWc + xx]; } g.set(n); }
  for (let k = 0; k < 4; k++) carve(ex, ey - k, 1); g[(CHc - 2) * CWc + ex] = 0; g[(CHc - 1) * CWc + ex] = 1;
  const seen = new Int16Array(CWc * CHc).fill(-1); const q = [[ex, ey]]; seen[ey * CWc + ex] = 0; let far = [ex, ey, 0]; const floor = [];
  while (q.length) { const [a, b] = q.shift(), d = seen[b * CWc + a]; floor.push([a, b, d]); if (d > far[2]) far = [a, b, d]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + i, Bb = b + j; if (at(A, Bb) || seen[Bb * CWc + A] >= 0) continue; seen[Bb * CWc + A] = d + 1; q.push([A, Bb]); } }
  for (let i = 0; i < g.length; i++) if (seen[i] < 0) g[i] = 1;
  // walls at 4 units/px with rounded edges: upscale the cell mask with smoothing and threshold it -> also the collision grid
  const [m1, x1] = mkCanvas(CWc, CHc); const id1 = x1.createImageData(CWc, CHc); for (let i = 0; i < g.length; i++) { id1.data[i * 4 + 3] = g[i] ? 255 : 0; } x1.putImageData(id1, 0, 0);
  const [m2, x2] = mkCanvas(S.gw, S.gh); x2.imageSmoothingEnabled = true; x2.drawImage(m1, 0, 0, S.gw, S.gh); const id2 = x2.getImageData(0, 0, S.gw, S.gh);
  // two separable box-blur passes on the alpha, then threshold: rounded organic walls instead of cell stairs
  { const w = S.gw, h = S.gh, A = new Float32Array(w * h), T = new Float32Array(w * h), R0 = 3; for (let i = 0; i < w * h; i++) A[i] = id2.data[i * 4 + 3];
    for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < h; y++) { let acc = 0; for (let x = -R0; x <= R0; x++) acc += A[y * w + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { T[y * w + x] = acc / (2 * R0 + 1); acc += A[y * w + Math.min(w - 1, x + R0 + 1)] - A[y * w + Math.max(0, x - R0)]; } }
      for (let x = 0; x < w; x++) { let acc = 0; for (let y = -R0; y <= R0; y++) acc += T[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { A[y * w + x] = acc / (2 * R0 + 1); acc += T[Math.min(h - 1, y + R0 + 1) * w + x] - T[Math.max(0, y - R0) * w + x]; } } }
    for (let i = 0; i < w * h; i++) id2.data[i * 4 + 3] = A[i];
    // drawing mask at 2x the collision resolution, thresholded from the bilinear field -> smooth wall outlines
    const W2 = w * 2, H2 = h * 2, [mc, mx] = mkCanvas(W2, H2), md = mx.createImageData(W2, H2);
    for (let y = 0; y < H2; y++) { const fy = Math.min(h - 1.001, Math.max(0, y / 2 - 0.25)), iy = fy | 0, v = fy - iy; for (let x = 0; x < W2; x++) { const fx = Math.min(w - 1.001, Math.max(0, x / 2 - 0.25)), ix = fx | 0, u = fx - ix, i = iy * w + ix;
      const a = (A[i] * (1 - u) + A[i + 1] * u) * (1 - v) + (A[i + w] * (1 - u) + A[i + w + 1] * u) * v, o = (y * W2 + x) * 4; md.data[o] = md.data[o + 1] = md.data[o + 2] = 255; md.data[o + 3] = a > 120 ? 255 : 0; } }
    mx.putImageData(md, 0, 0); S._mask2 = mc; }
  for (let i = 0; i < S.gw * S.gh; i++) { const a = id2.data[i * 4 + 3] > 120 ? 255 : 0; id2.data[i * 4 + 3] = a; id2.data[i * 4] = id2.data[i * 4 + 1] = id2.data[i * 4 + 2] = 255; S.solid[i] = a ? 1 : 0; }
  x2.putImageData(id2, 0, 0);
  S.ground = paintCave(W, H, S._mask2 || m2, r, floor, U, ex * U + U / 2, ey * U); delete S._mask2; if (!SMOOTH) S.ground = pixelGround(S.ground, W, H);
  const P = (c) => [c[0] * U + U / 2, c[1] * U + U / 2];
  let sx = 0, sy = 0; for (const c of floor) { sx += c[0]; sy += c[1]; }
  S.mid = floor.length ? { x: sx / floor.length * U + U / 2, y: sy / floor.length * U + U / 2 } : { x: W / 2, y: H / 2 };
  S.exit = { x: ex * U + U / 2, y: ey * U };
  S.inter.push({ k: 'exit', x: ex * U + U / 2, y: (CHc - 2) * U + 4, lab: 'exit' });
  S.lights.push({ x: ex * U + U / 2, y: (CHc - 1) * U, rad: 210, col: [255, 236, 200], k: 1.15, cave: 1, exit: 1 });
  S.lights.push({ x: ex * U + U / 2, y: ey * U - 18, rad: 150, col: [210, 225, 255], k: 0.55, cave: 1, exit: 1 });
  // chest at the far end
  let [fx, fy] = P(far);
  // the farthest cell often hugs the rim of the cave map: pick a deep cell with room around it and away from the map edge instead
  { const edgeOf = (x, y) => Math.min(x, y, S.w - x, S.h - y);
    for (const [minEdge, depthK, foot] of [[120, 0.55, 16], [90, 0.45, 14], [64, 0.35, 12]]) {
      let best = null;
      for (const c of floor) { if (c[2] < (far[2] || 0) * depthK) continue; const [x, y] = P(c); const e = edgeOf(x, y); if (e < minEdge || !caveFootFree(S, x, y, foot) || sceneSolidAt(S, x, y + 16)) continue;
        const sc = c[2] + Math.min(e, 220) * 0.18; if (!best || sc > best.sc) best = { x, y, sc }; }
      if (best) { fx = best.x; fy = best.y; break; }
    } }
  // keep the chest out of the top-left HUD corner of the room
  if (fx < S.w * 0.28 && fy < S.h * 0.28) {
    const mid = S.mid || { x: S.w / 2, y: S.h / 2 };
    const len = Math.hypot(mid.x - fx, mid.y - fy) || 1;
    for (let t0 = 8; t0 <= 160; t0 += 8) {
      const x = fx + (mid.x - fx) / len * t0, y = fy + (mid.y - fy) / len * t0;
      if (x >= S.w * 0.28 || y >= S.h * 0.28) { if (!sceneSolidAt(S, x, y + 6)) { fx = x; fy = y; break; } }
    }
  }
  const ch = scProp(S, ENV.chest, fx, fy + 6, { rect: [-8, -8, 16, 8] }); ch.chestId = s.id + 'ch'; S.inter.push({ k: 'loot', id: s.id + 'ch', table: s.boss ? 'boss' : 'cave', x: fx, y: fy + 12, lab: 'open', n: s.boss || s.mini ? 4 : 3, chest: ch });
  // decor: glowing mushrooms, rocks
  const fl = floor.filter(c => c[2] > 6);
  for (let k = 0; k < 16; k++) { const c = r.pick(fl), [px, py] = P(c); if (sceneSolidAt(S, px, py + 4)) continue; if (k < 9) { scProp(S, ENV.mush[k % 2], px + r.range(-4, 4), py, { shadow: 0, glow: 1 }); S.lights.push({ x: px, y: py - 3, rad: 46, col: [120, 255, 160], k: 0.55, shroom: 1 }); } else scProp(S, ENV.rocks[r.int(1, 3)], px, py, { r: 4 }); }
  // enemies
  const cleared = G.cleared[s.id] !== undefined && G.day - G.cleared[s.id] < 3;
  if (!cleared) {
    const pool = ['zombie', 'zombie', 'mutant', 'mutdog', 'wolf', 'bear', 'mutant', 'skeleton', 'ghoul', 'gargoyle'];
    const n = r.int(4, 7); for (let k = 0; k < n; k++) { const c = r.pick(fl.filter(c => c[2] > 12)) || far; const [px, py] = P(c); S.spawns.push({ key: r.pick(pool), x: px, y: py, kind: 'enemy', wander: 40, id: s.id + 'e' + k, guard: s.id }); }
    const bp = placeCaveBoss(S, floor, P, far, U, fx, fy);
    S.spawns.push({ key: s.mini && !s.boss ? 'boss' : 'boss', x: bp.x, y: bp.y, kind: 'enemy', wander: 24, id: s.id + 'boss', guard: s.id, mini: s.mini ? 1 : 0 });
  }
  S.amb = () => [0.11, 0.12, 0.15]; S.dark = 1;
  return S;
}

function caveFootFree(S, x, y, rad = 10) {
  if (x < 12 || y < 12 || x > S.w - 12 || y > S.h - 12) return false;
  if (sceneSolidAt(S, x, y)) return false;
  for (const [dx, dy] of [[-rad, 0], [rad, 0], [0, -rad * 0.6], [0, rad * 0.6], [-rad, -rad * 0.5], [rad, -rad * 0.5], [-rad, rad * 0.5], [rad, rad * 0.5]]) {
    if (sceneSolidAt(S, x + dx, y + dy)) return false;
  }
  return true;
}
function placeCaveBoss(S, floor, P, far, U, fx, fy) {
  const mid = S.mid || { x: S.w / 2, y: S.h / 2 };
  const chestMin = 36, minDepth = Math.max(8, (far[2] || 0) * 0.32);
  const scored = [];
  for (const c of floor) {
    if (c[2] < minDepth) continue;
    const [x, y] = P(c);
    if (Math.hypot(x - fx, y - fy) < chestMin) continue;
    if (!caveFootFree(S, x, y, 10)) continue;
    const edge = Math.min(x, y, S.w - x, S.h - y);
    if (edge < 80) continue; // stay off the AABB rim and the far corners
    const open = (caveFootFree(S, x, y, 16) ? 24 : 0) + (caveFootFree(S, x, y, 22) ? 16 : 0);
    const depth = Math.min(c[2], (far[2] || 0) * 0.72) * 1.4;
    const toward = -Math.hypot(x - mid.x, y - mid.y) * 0.18;
    scored.push({ x, y, s: depth + open + toward + Math.min(edge, 120) * 0.35 });
  }
  if (scored.length) { scored.sort((a, b) => b.s - a.s); return scored[0]; }
  if (caveFootFree(S, mid.x, mid.y, 8)) return { x: mid.x, y: mid.y };
  const ddx = mid.x - fx, ddy = mid.y - fy, len = Math.hypot(ddx, ddy) || 1;
  for (let t = 16; t <= 240; t += 6) {
    const x = fx + ddx / len * t, y = fy + ddy / len * t;
    if (Math.hypot(x - fx, y - fy) >= chestMin && caveFootFree(S, x, y, 8) && Math.min(x, y, S.w - x, S.h - y) >= 48) return { x, y };
  }
  for (const c of floor) { const [x, y] = P(c); if (caveFootFree(S, x, y, 8) && Math.min(x, y, S.w - x, S.h - y) >= 48) return { x, y }; }
  for (const c of floor) { const [x, y] = P(c); if (caveFootFree(S, x, y, 6)) return { x, y }; }
  return { x: mid.x, y: mid.y };
}

function paintCave(W, H, mask, r, floor, U, exitX, exitY) {
  const K = 1.5, [g, ctx] = mkCanvas(W * K, H * K); ctx.scale(K, K);
  ctx.fillStyle = '#4a4239'; ctx.fillRect(0, 0, W, H);
  const BL = blotSprites(); for (let i = 0; i < 260; i++) { const [a, b] = r.pick(floor), rad = r.range(12, 40); ctx.globalAlpha = r.range(0.1, 0.22); ctx.drawImage(BL[r() < 0.6 ? 1 : 2], a * U + 8 - rad, b * U + 8 - rad, rad * 2, rad * 2); } ctx.globalAlpha = 1;
  for (let i = 0; i < 900; i++) { const [a, b] = r.pick(floor); D.ell(ctx, a * U + r() * U, b * U + r() * U, r.range(0.6, 2.2), r.range(0.5, 1.4), r() < 0.5 ? '#6a6258' : '#3a3430', 'rgba(10,8,6,0.6)', 0.4); }
  for (let i = 0; i < 6; i++) { const [a, b] = r.pick(floor); ctx.fillStyle = 'rgba(40,60,80,0.45)'; ctx.beginPath(); ctx.ellipse(a * U + 8, b * U + 8, r.range(8, 18), r.range(4, 8), 0, 0, TAU); ctx.fill(); }
  const layer = (dy, fill) => { const [t, tx] = mkCanvas(W * K, H * K); tx.imageSmoothingEnabled = true; tx.drawImage(mask, 0, dy * K, W * K, H * K); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = fill; tx.fillRect(0, 0, W * K, H * K); return t; };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layer(6, 'rgba(0,0,0,0.55)'), 0, 0); // contact shadow on the floor
  ctx.drawImage(layer(0, '#3c332c'), 0, 0); // cliff face
  { const f = layer(0, '#000'), fx = f.getContext('2d'); fx.globalCompositeOperation = 'source-atop'; const rr = R.make(5); for (let i = 0; i < 1400; i++) { fx.fillStyle = rr() < 0.5 ? 'rgba(120,104,88,0.5)' : 'rgba(20,16,12,0.6)'; fx.fillRect(rr() * W * K, rr() * H * K, rr.range(1, 3) * K, rr.range(3, 9) * K); } ctx.globalAlpha = 0.5; ctx.drawImage(f, 0, 0); ctx.globalAlpha = 1; }
  ctx.drawImage(layer(-12, '#7a6c5e'), 0, 0); // lit lip
  const top = layer(-15, '#1b1715'); const tx = top.getContext('2d'); tx.globalCompositeOperation = 'source-atop'; const rr = R.make(9);
  for (let i = 0; i < 700; i++) { tx.fillStyle = rr() < 0.5 ? 'rgba(80,70,62,0.35)' : 'rgba(0,0,0,0.35)'; tx.beginPath(); tx.ellipse(rr() * W * K, rr() * H * K, rr.range(3, 12) * K, rr.range(2, 7) * K, rr() * 3, 0, TAU); tx.fill(); }
  ctx.drawImage(top, 0, 0); ctx.restore();
  if (exitX != null) {
    const x = exitX, y = exitY + 10;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const spill = ctx.createRadialGradient(x, y, 4, x, y, 70);
    spill.addColorStop(0, 'rgba(255,248,220,0.9)'); spill.addColorStop(0.4, 'rgba(210,225,255,0.4)'); spill.addColorStop(1, 'rgba(180,200,230,0)');
    ctx.fillStyle = spill; ctx.beginPath(); ctx.ellipse(x, y + 6, 52, 30, 0, 0, TAU); ctx.fill();
    const sky = ctx.createLinearGradient(x, y - 8, x, y + 36);
    sky.addColorStop(0, 'rgba(186,214,255,0.95)'); sky.addColorStop(0.55, 'rgba(255,236,190,0.9)'); sky.addColorStop(1, 'rgba(255,248,220,0.35)');
    ctx.fillStyle = sky; ctx.beginPath(); ctx.moveTo(x - 22, y + 28); ctx.lineTo(x - 20, y - 4); ctx.quadraticCurveTo(x, y - 28, x + 20, y - 4); ctx.lineTo(x + 22, y + 28); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  return g;
}
