'use strict';
// ===== v1.18.16: client list =====
//  0. NPCs off screen are paused (no AI, fights or sounds); followers, wave / raid / roaming attackers keep running
//  1. louder, punchier gunshots: recorded sample + a procedural layer per weapon (crack, body, thump, echo tail), distance muffling
//  2. ~25% fewer caves, 3. half the villages (old saves keep everything the player has already seen or that a quest points at)
//  4. saddle is always sold by general traders
//  5. motorcycle, 6. rare wrecks (tank, plane, boats, train), 7-8. metal cage + taming, 9. ground decals never cut at chunk edges
//  10. grenade + grenade launcher
const V1816 = { frz: { n: 0, run: 0, on: true }, leg: { v: new Set(), c: new Set() }, keepV: new Set(), VALL: 0 };
(function () {
  // ------------------------------------------------------------------ 9. ground decals across chunk edges
  // clearings made by clearGround() for a chunk that is not built yet were lost, for one that was already painted they never showed:
  // they are kept per chunk key and merged when that chunk paints; an already painted chunk is repainted once (deferred)
  const GP = new Map(); V1816.GP = GP; let repaintQ = new Set(), repaintT = 0;
  const pkey = (p) => p.k + '|' + Math.round(p.x) + '|' + Math.round(p.y) + '|' + Math.round(p.rx || 0);
  const _cg = clearGround;
  clearGround = function (x, y, rx, ry, cur) {
    const busy = clearGround._busy; const r = _cg.apply(this, arguments);
    if (busy) return r;
    try {
      rx = rx || 40; ry = ry == null ? Math.round(rx * 0.72) : ry;
      const p = { k: 'clearing', x, y, rx, ry }, pk = pkey(p);
      for (let i = Math.floor((x - rx) / CS); i <= Math.floor((x + rx) / CS); i++) for (let j = Math.floor((y - ry) / CS); j <= Math.floor((y + ry) / CS); j++) {
        const k = ckey(i, j); let L = GP.get(k); if (!L) GP.set(k, L = []);
        if (L.some(q => q._k === pk)) continue;
        L.push(Object.assign({ _k: pk }, p));
        const c = CH.map.get(k);
        if (c && c !== cur && c.ground && !(cur && cur.cx === i && cur.cy === j)) { repaintQ.add(k); if (!repaintT) repaintT = setTimeout(flushRepaint, 0); }
      }
    } catch (e) {}
    return r;
  };
  function flushRepaint() {
    repaintT = 0; const q = repaintQ; repaintQ = new Set();
    for (const k of q) { const c = CH.map.get(k); if (!c || !c._paint0) continue; try { c.paint = c._paint0.slice(); paintChunk(c); } catch (e) {} }
  }
  const _pc = paintChunk;
  paintChunk = function (c) {
    try {
      c.paint = c.paint || [];
      const L = GP.get(ckey(c.cx, c.cy));
      if (L) for (const p of L) if (!c.paint.some(q => q.k === p.k && Math.abs(q.x - p.x) < 1 && Math.abs(q.y - p.y) < 1 && Math.abs((q.rx || 0) - p.rx) < 1)) c.paint.push(p);
      c._paint0 = c.paint.slice();
    } catch (e) {}
    return _pc.apply(this, arguments);
  };
  const _rc = resetChunks;
  resetChunks = function () { GP.clear(); repaintQ.clear(); if (V1816.WR) V1816.WR.clear(); return _rc.apply(this, arguments); };

  // ------------------------------------------------------------------ 2-3. fewer caves, half the villages
  // the old layout is still computed (cache) and filtered; spawn / home / tower placement and site placement use the old layout,
  // so existing worlds keep their home, tower, caves and camps where they were. Old saves also keep every village and cave
  // near an explored chunk or named anywhere in the save (quests, traders, the dog's village...).
  const vkey = (i, j) => i + ',' + j;
  const keepVillage = (i, j) => hsh(i, j, 1816) < 0.5 || V1816.keepV.has(vkey(i, j)) || V1816.leg.v.has(vkey(i, j));
  const _vil = village;
  village = function (i, j) { const v = _vil(i, j); if (!v || V1816.VALL > 0) return v; return keepVillage(i, j) ? v : null; };
  const _site = site;
  site = function (cx, cy) {
    V1816.VALL++; let s; try { s = _site(cx, cy); } finally { V1816.VALL--; }
    if (!s || s.type !== 'cave' || V1816.VALL > 0 || s.starter) return s;
    if (hsh(cx, cy, 1817) < 0.25 && !V1816.leg.c.has(cx + ',' + cy)) return null;
    return s;
  };
  const allV = (fn) => function () { V1816.VALL++; try { return fn.apply(this, arguments); } finally { V1816.VALL--; } };
  const _ps = pickSpawn;
  pickSpawn = function (seed) {
    V1816.VALL++; let a; try { a = _ps.apply(this, arguments); } finally { V1816.VALL--; }
    // the village the spawn road leads from is always kept
    try { V1816.keepV = new Set(); V1816.VALL++; const i0 = Math.round(a[0] / RS), j0 = Math.round(a[1] / RS);
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const v = _vil(i, j); if (v && Math.hypot(v.x - a[0], v.y - a[1]) < 1000) V1816.keepV.add(vkey(i, j)); } } catch (e) {} finally { V1816.VALL--; }
    return a;
  };
  towerPos = allV(towerPos); homePos = allV(homePos); bindSpawnToHome = allV(bindSpawnToHome);
  // legacy set for a save made before v1.18.16
  function legacyFrom(s) {
    const v = new Set(), c = new Set();
    try {
      const ex = typeof unpackExplored === 'function' ? unpackExplored(s.ex) : new Set();
      for (const k of ex) { const [cx, cy] = k.split(',').map(Number); const x = (cx + 0.5) * CS, y = (cy + 0.5) * CS;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) c.add((cx + di) + ',' + (cy + dj));
        const i0 = Math.round(x / RS), j0 = Math.round(y / RS);
        for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) if (Math.abs(x - i * RS) < 1300 && Math.abs(y - j * RS) < 1300) v.add(vkey(i, j)); }
      const str = JSON.stringify(Object.assign({}, s, { ex: '' }));
      let m; const rv = /(^|[^A-Za-z0-9_])v(-?\d+)_(-?\d+)/g; while ((m = rv.exec(str))) v.add(m[2] + ',' + m[3]);
      const rc = /(^|[^A-Za-z0-9_])c(-?\d+)_(-?\d+)/g; while ((m = rc.exec(str))) c.add(m[2] + ',' + m[3]);
    } catch (e) {}
    return { v, c };
  }
  V1816.legacyFrom = legacyFrom;
  const packLeg = () => ({ v: [...V1816.leg.v], c: [...V1816.leg.c] });
  const _snap = snapshot;
  snapshot = function () {
    const s = _snap.apply(this, arguments);
    try { if (s) { s.leg1816 = packLeg(); s.wk1816 = Object.keys(G.wrecks || {}); s.cages1816 = packCages(); s.tames1816 = packTames(); } } catch (e) {}
    return s;
  };
  const _apply = applySave;
  applySave = function (s) {
    try {
      if (s && s.leg1816) V1816.leg = { v: new Set(s.leg1816.v || []), c: new Set(s.leg1816.c || []) };
      else if (s) { V1816.leg = legacyFrom(s); V1816.migrated = 1; }
      G.wrecks = {}; for (const id of (s && s.wk1816) || []) G.wrecks[id] = 1;
      G.cages = []; G.tames1816 = null;
    } catch (e) {}
    const r = _apply.apply(this, arguments);
    try { restoreCages(s && s.cages1816); restoreTames(s && s.tames1816); } catch (e) { console.warn('v1816 restore', e); }
    return r;
  };
  const _ng = newGame;
  newGame = function () {
    V1816.leg = { v: new Set(), c: new Set() }; G.wrecks = {}; G.cages = []; G.tames1816 = null;
    const r = _ng.apply(this, arguments);
    for (const e of G.ents) if (e.tame) e.dead = true;
    return r;
  };

  // ------------------------------------------------------------------ 4. saddle at general traders
  const _ts = traderState;
  traderState = function (e) {
    const s = _ts.apply(this, arguments);
    try { if (s && s.stock && e && (e.ttype || 'general') === 'general' && ITEMS.saddle && !s.stock.includes('saddle')) s.stock.push('saddle'); } catch (err) {}
    try { if (s && s.stock && e) { const tt = e.ttype || 'general';
      if (ITEMS.grenade && (tt === 'general' || tt === 'gunsmith') && !s.stock.includes('grenade')) s.stock.push('grenade');
      if (tt === 'gunsmith' && ITEMS.glauncher) { if (!s.stock.includes('ammoG')) s.stock.push('ammoG');
        // the launcher itself is rare: on about one day in four at a given gunsmith
        if (!s.stock.includes('glauncher') && hash2([...String(e.id || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) & 0xffff, G.day, 1816) < 0.25) s.stock.push('glauncher'); } } } catch (err) {}
    return s;
  };

  // ------------------------------------------------------------------ 0. off-screen pause
  const FZ = V1816.frz; let vr = null, vrF = -1;
  function awake(e) {
    if (!e || e === G.player || e.kind === 'player' || e.kind === 'drop') return true;
    if (e.dead || e.down) return true;                      // fade-out / recovery timers keep running
    if (e === G.mount || e.companion || e.tame || e.follow || e.caged) return true;
    if (e.wave || e.raid || e.roamer || e.nightBoss || e.arcEsc || (e.id && /^arcesc/.test(e.id))) return true; // attackers that come from off screen
    if (G.scene !== WORLD) return true;                     // interiors are small, caves keep their own pacing
    if (vrF !== G.frame) { vrF = G.frame; vr = viewRect(70); }
    return e.x > vr[0] && e.x < vr[2] && e.y > vr[1] - 30 && e.y < vr[3] + 40;
  }
  V1816.awake = awake;
  const _ue = updateEnt;
  updateEnt = function (e, dt, p) {
    if (FZ.on && !awake(e)) { FZ.n++; e._frz = 1; return; }
    if (e._frz) { e._frz = 0; e._tgtT = 0; }
    FZ.run++;
    return _ue.apply(this, arguments);
  };
})();

// ------------------------------------------------------------------ 1. gunshots
// every shot = recorded sample (when decoded) + a synthesized layer shaped per weapon: a sharp supersonic crack, the mid "body",
// a sub thump, then a rolling outdoor tail with two late echo slaps. Far shots lose their highs (lowpass by distance).
// All of it runs through the engine master bus, so mute / pause / ad pause still silence it.
const GUN1816 = {
  P: {
    pistol: { crack: [3200, 0.05, 0.9], body: [1100, 0.11, 0.85], thump: [170, 48, 0.16, 0.95], tail: [1300, 0.55, 0.22], echo: [0.17, 0.36, 0.1], sm: 1.25, rev: 0.32 },
    rifle:  { crack: [2600, 0.07, 1.05], body: [720, 0.18, 0.95], thump: [120, 34, 0.3, 1.15], tail: [950, 1.05, 0.32], echo: [0.22, 0.5, 0.14], sm: 1.2, rev: 0.4 },
    heavy:  { crack: [2300, 0.08, 1.1], body: [560, 0.24, 1.0], thump: [95, 28, 0.42, 1.3], tail: [800, 1.35, 0.38], echo: [0.26, 0.6, 0.16], sm: 1.15, rev: 0.45 },
    epistol:{ crack: [2900, 0.05, 0.8], body: [980, 0.12, 0.8], thump: [155, 46, 0.17, 0.85], tail: [1150, 0.6, 0.22], echo: [0.18, 0.38, 0.1], sm: 1.1, rev: 0.36 },
    erifle: { crack: [2400, 0.07, 0.95], body: [680, 0.18, 0.9], thump: [115, 34, 0.3, 1.05], tail: [900, 1.0, 0.3], echo: [0.23, 0.52, 0.13], sm: 1.05, rev: 0.42 },
    elaser: { zap: 1, sm: 1, rev: 0.3 },
    launcher: { crack: [1400, 0.05, 0.5], body: [420, 0.16, 0.9], thump: [90, 40, 0.22, 1.0], tail: [700, 0.5, 0.18], echo: [0.2, 0.42, 0.08], sm: 0, rev: 0.3 },
  },
  live: 0,
  chain(eng, w, vol, pan, lp, rev) {
    const ac = eng.ac, g = ac.createGain(); g.gain.value = vol;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 0.4;
    const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1);
    g.connect(f); f.connect(p); p.connect(eng.master);
    if (rev > 0) { const s = ac.createGain(); s.gain.value = rev; p.connect(s); s.connect(eng.rev); }
    setTimeout(() => { try { g.disconnect(); f.disconnect(); p.disconnect(); } catch (e) {} }, 2600);
    return g;
  },
  synth(eng, kind, w, pan, vol) {
    const P = this.P[kind]; if (!P || this.live > 14) return;
    this.live++; setTimeout(() => this.live--, 1600);
    const near = clamp(vol, 0, 1), lp = 1400 + 13000 * Math.pow(near, 1.6), j = 0.94 + Math.random() * 0.12;
    const b = this.chain(eng, w, 0.95 * Math.max(0.22, near), pan, lp, P.rev * (1.35 - near * 0.5));
    if (P.zap) { eng.tone('sawtooth', w, 0.16, 1800 * j, 300, b, 0.35, 0.002); eng.burst(w, 0.12, 'bandpass', 2600, 1.5, b, 0.5, 0.002); eng.tone('sine', w, 0.2, 520, 140, b, 0.4, 0.002); return; }
    eng.burst(w, P.crack[1], 'highpass', P.crack[0] * j, 0.7, b, P.crack[2], 0.0008);
    eng.burst(w + 0.002, P.body[1], 'bandpass', P.body[0] * j, 0.9, b, P.body[2], 0.0015);
    eng.tone('sine', w, P.thump[2], P.thump[0] * j, P.thump[1], b, P.thump[3], 0.0015);
    eng.tone('triangle', w, P.thump[2] * 0.6, P.thump[0] * 1.9 * j, P.thump[1] * 1.6, b, P.thump[3] * 0.35, 0.001);
    eng.burst(w + 0.012, P.tail[1], 'lowpass', P.tail[0], 0.6, b, P.tail[2], 0.03);
    // echo slaps off the tree line, darker and later the farther the shot
    const e2 = this.chain(eng, w, Math.max(0.18, near) * 0.9, -pan * 0.6, 900 + 2400 * near, 0.5);
    eng.burst(w + P.echo[0], 0.3, 'bandpass', 620, 0.7, e2, P.echo[2], 0.02);
    eng.burst(w + P.echo[1], 0.45, 'lowpass', 520, 0.6, e2, P.echo[2] * 0.6, 0.04);
  },
  kind(o) {
    if (o.w === 'glauncher') return 'launcher';
    if (o.src === 'enemy') { const k = o.ek || ''; if (k === 'military' || k === 'fqGuardA' || k === 'fqGuardB') return 'erifle'; if (k === 'robot') return 'elaser'; return 'epistol'; }
    if (o.src === 'turret') return null;
    const w = o.w; if (!w) return null;
    if (/bow$/.test(w) || w === 'staff') return null;
    const it = typeof ITEMS !== 'undefined' && ITEMS[w]; if (it && it.w && it.w.magic) return null;
    if (w === 'goldrifle') return 'heavy'; if (w === 'rifle') return 'rifle'; return 'pistol';
  }
};
(function () {
  // which enemy fired: the shooter stands exactly at the event position
  const _ev = ev;
  ev = function (name, x, y, o) {
    if (name === 'shot' && x !== undefined && !(o && (o.w || o.ek))) {
      for (const e of G.ents) if (e.kind === 'enemy' && Math.abs(e.x - x) < 0.5 && Math.abs(e.y - y) < 0.5) { o = Object.assign({}, o || {}, { ek: e.key }); break; }
    }
    return _ev(name, x, y, o);
  };
  const P = SoundEngine.prototype, _play = P.play;
  P.play = function (e, w) {
    if (e.name === 'shot' && !this.offline) {
      const o = e.o || {}, kind = GUN1816.kind(o), pan = (e.pan || 0) * 0.8, vol = e.vol === undefined ? 1 : e.vol;
      if (kind) {
        try { GUN1816.synth(this, kind, w, pan, vol); } catch (err) {}
        const sk = kind === 'launcher' ? null : kind === 'epistol' ? 'pistol' : kind === 'erifle' ? 'rifle' : kind === 'elaser' ? 'enemy' : kind;
        if (sk && typeof GUNSFX !== 'undefined') {
          GUNSFX.load(this.ac);
          const v0 = GUNSFX.vol[sk]; GUNSFX.vol[sk] = (v0 || 0.8) * (GUN1816.P[kind].sm || 1);
          let ok = false; try { ok = GUNSFX.play(this, sk, w, pan, vol); } finally { GUNSFX.vol[sk] = v0; }
          if (ok) return;
        }
        if (kind === 'launcher') return;
      }
    }
    if (e.name === 'boom1816' && !this.offline) { try { boomSfx(this, w, (e.pan || 0) * 0.8, e.vol === undefined ? 1 : e.vol); } catch (err) {} return; }
    if (e.name === 'moto1816' && !this.offline) { try { motoSfx(this, w, e.o || {}, (e.pan || 0) * 0.8); } catch (err) {} return; }
    return _play.call(this, e, w);
  };
  function boomSfx(eng, w, pan, vol) {
    const near = clamp(vol, 0, 1), b = GUN1816.chain(eng, w, 1.1 * Math.max(0.25, near), pan, 900 + 9000 * near, 0.55);
    eng.burst(w, 0.09, 'highpass', 1800, 0.6, b, 0.9, 0.001);
    eng.tone('sine', w, 0.9, 80, 22, b, 1.4, 0.004); eng.tone('sine', w, 0.5, 140, 36, b, 0.7, 0.003);
    eng.burst(w + 0.01, 1.4, 'lowpass', 700, 0.7, b, 0.9, 0.01); eng.burst(w + 0.05, 1.8, 'lowpass', 260, 0.6, b, 0.6, 0.06);
    for (let i = 0; i < 6; i++) eng.burst(w + 0.12 + Math.random() * 0.5, 0.05, 'bandpass', 2400 + Math.random() * 2000, 2, b, 0.12, 0.002); // debris ticks
  }
  // motorcycle: start = starter whirr + catch; drive = short rev blips driven from the update loop
  function motoSfx(eng, w, o, pan) {
    const b = eng.bus(w, o.k === 'start' ? 0.5 : 0.22 * (o.v || 1), pan, 0.06);
    if (o.k === 'start') { eng.tone('sawtooth', w, 0.35, 60, 90, b, 0.25, 0.01); eng.burst(w, 0.3, 'bandpass', 900, 3, b, 0.25, 0.01); eng.tone('sawtooth', w + 0.32, 0.6, 70, 140, b, 0.55, 0.01); eng.tone('square', w + 0.32, 0.5, 35, 70, b, 0.35, 0.01); eng.burst(w + 0.32, 0.5, 'lowpass', 500, 1, b, 0.3, 0.01); return; }
    if (o.k === 'stop') { eng.tone('sawtooth', w, 0.5, 90, 40, b, 0.4, 0.01); eng.burst(w, 0.3, 'lowpass', 300, 1, b, 0.2, 0.01); return; }
    const f = o.f || 70, d = o.d || 0.26;
    eng.tone('sawtooth', w, d, f, f * (o.up ? 1.12 : 0.98), b, 0.42, 0.012); eng.tone('square', w, d, f * 0.5, f * 0.52, b, 0.28, 0.012); eng.burst(w, d, 'bandpass', f * 6, 2.5, b, 0.18, 0.01);
  }
})();

// ------------------------------------------------------------------ items, recipes, strings
(function () {
  Object.assign(ITEMS, {
    cage:      { r: 1, p: 36, ru: 'Металлическая клетка', rau: 'Металлическую клетку', en: 'Metal cage', dru: 'Поставь на землю. Зверь, монстр или человек, забежавший внутрь, окажется в ловушке. Пойманного зверя или монстра можно приручить, накормив его.', den: 'Place it on the ground. An animal, monster or human that runs in is trapped. Feed a caught animal or monster to tame it.' },
    grenade:   { r: 1, p: 28, ru: 'Граната', rau: 'Гранату', en: 'Grenade', dru: 'Возьми в руку и брось во врагов: взрыв, до 70 урона всем рядом.', den: 'Hold it and throw it at enemies: a blast dealing up to 70 damage around.' },
    glauncher: { r: 3, p: 300, ru: 'Гранатомёт', rau: 'Гранатомёт', en: 'Grenade launcher', dru: 'Редкое оружие оружейника. Стреляет гранатой далеко: до 90 урона всем рядом с местом взрыва. Продаётся с 3 выстрелами.', den: 'A rare gunsmith weapon. Lobs a grenade far: up to 90 damage to everyone near the blast. Comes with 3 shells.', w: { dmg: 90, gun: 1, ammo: 'ammoG', range: 240 }, comes: ['ammoG', 3] },
    ammoG:     { r: 2, p: 16, ru: 'Выстрел к гранатомёту', rau: 'Выстрел к гранатомёту', en: 'Launcher shell', dru: 'Для гранатомёта. Цена за штуку.', den: 'For the grenade launcher. Price per shell.', stack: 99 },
  });
  for (const id of ['cage', 'grenade', 'glauncher']) if (!HELD.includes(id)) HELD.push(id);
  if (!WEAPONS.includes('glauncher')) WEAPONS.push('glauncher');
  ATKDUR.glauncher = 0.6; ATKDUR.grenade = 0.45; ATKDUR.cage = 0.4;
  RECIPES.push({ id: 'cage', n: 1, need: { scrap: 5, tape: 2 } }, { id: 'grenade', n: 2, need: { scrap: 2, matches: 1, tape: 1 } });
  // gunsmith-only extra: the trader sells ammoG and sometimes the launcher (see traderState above)
})();

// ------------------------------------------------------------------ 5. motorcycle
// A motorcycle is a ride of the 'car' class (fuel, petrol refuel, fuel chip, double running speed, no shooting while driving,
// v1.18.15 de-duplication), with its own sprite, sounds, labels and spawn spots by the roads.
(function () {
  const isMoto = (e) => !!(e && e.key === 'moto');
  function landOK(c, x, y) {
    for (const [dx, dy] of [[0, 0], [24, 0], [-24, 0], [0, 16], [0, -12]]) if (waterV(x + dx, y + dy) > -0.05) return false;
    if (siteBlock(x, y, 120) || villageBlock(x, y, 40)) return false;
    if (WG.home && inHomeArea(x, y, 140)) return false;
    if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 240) return false;
    if (typeof isSwamp === 'function' && isSwamp(x, y)) return false;
    const gx = Math.floor((x - c.x) / CELL), gy = Math.floor((y - c.y) / CELL);
    for (let j = -3; j <= 3; j++) for (let i = -5; i <= 5; i++) { const a = gx + i, b = gy + j; if (a < 0 || b < 0 || a >= CG || b >= CG) return false; if (c.solid[b * CG + a]) return false; }
    return true;
  }
  const MC = new Map(); V1816.MC = MC;
  function motoAt(c) {
    const key = c.cx + ',' + c.cy; if (MC.has(key)) return MC.get(key);
    let r = null; const h = hsh(c.cx, c.cy, 1830);
    const roadC = roadDist((c.cx + 0.5) * CS, (c.cy + 0.5) * CS) < CS * 0.45;
    if (roadC && h < 0.14 && WG.spawn && !(window.rideAt119 && rideAt119(c.cx, c.cy))) {
      for (let k = 0; k < 12 && !r; k++) {
        const x = Math.round((c.cx + 0.12 + hsh(c.cx * 5 + k, c.cy, 1831) * 0.76) * CS), y = Math.round((c.cy + 0.12 + hsh(c.cx, c.cy * 5 + k, 1832) * 0.76) * CS);
        if (Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 500) continue;
        const d = roadDist(x, y); if (!(d > ROAD_HW + 14 && d < 90)) continue;
        if (!landOK(c, x, y)) continue;
        r = { x, y, id: 'motow' + c.cx + '_' + c.cy };
      }
    }
    MC.set(key, r); return r;
  }
  const taken = (id) => (G.rides || []).some(r => r.id === id) || (G.ents || []).some(e => e.id === id) || (G.worldEnts || []).some(e => e.id === id);
  const _ps = placeStage2;
  placeStage2 = function (c) {
    const r0 = _ps.apply(this, arguments);
    try { if (c && WG.spawn) { const m = motoAt(c); if (m && !taken(m.id) && !c.spawns.some(d => d.id === m.id)) { c.spawns.push({ key: 'moto', x: m.x, y: m.y, kind: 'ride', ride: 'car', fuel: 0, persist: 1, id: m.id }); clearGround(m.x, m.y, 30, 22, c); } } } catch (e) { console.warn('moto spawn', e); }
    try { placeWrecks(c); } catch (e) { console.warn('wrecks', e); }
    return r0;
  };
  const _rr = resetChunks; resetChunks = function () { MC.clear(); return _rr.apply(this, arguments); };
  // mount / dismount with engine sounds instead of the car door
  const _mount = mountRide;
  mountRide = function (e) {
    if (!isMoto(e) || e.dead) return _mount.apply(this, arguments);
    if ((e.fuel || 0) <= 0) { UI.toast(T('noFuel'), 'red'); ev('deny'); return; }
    G.mount = e; G.player.x = e.x; G.player.y = e.y; G.player.anim = 'sit'; ev('moto1816', e.x, e.y, { k: 'start' });
    G.camSnap = 1; saveSoon(); UI.refresh();
  };
  const _dis = dismountRide;
  dismountRide = function () {
    const e = G.mount; if (!isMoto(e)) return _dis.apply(this, arguments);
    G.mount = null; const p = G.player; p.x = e.x + 16; p.y = e.y + 9;
    if (typeof boxFree === 'function' && !boxFree(p.x, p.y) && typeof nudgeToFree === 'function') nudgeToFree(p, e);
    p.anim = 'idle'; ev('moto1816', e.x, e.y, { k: 'stop' }); saveSoon(); UI.refresh();
  };
  // prompt text
  const MLAB = { enterCar: 'enterMoto', exitCar: 'exitMoto' };
  const _dp = drawPrompt;
  drawPrompt = function (ctx, x, y, label, name) {
    const it = G.prompt; if (it && it.e && isMoto(it.e) && MLAB[it.lab]) label = T(MLAB[it.lab]);
    // keep the whole prompt on screen (a fast ride can sit near the view edge on a narrow phone)
    try { const c = G.cam; if (c && c.w) { ctx.font = '7px ' + WFONT; const hw = (ctx.measureText(label).width + 15) / 2 + 3; x = clamp(x, c.x + hw, c.x + c.w - hw); } } catch (e) {}
    return _dp.call(this, ctx, x, y, label, name);
  };
  // continuous engine note while riding (WebAudio nodes on the master bus: muted / paused with everything else)
  const ENG = { on: false };
  function engTick(dt) {
    const want = !!(G.mount && isMoto(G.mount) && !G.dead && window.SND && SND.ac && !SND.offline);
    if (!want) { if (ENG.g) { try { ENG.g.gain.setTargetAtTime(0, SND.ac.currentTime, 0.08); } catch (e) {} } return; }
    const ac = SND.ac;
    if (!ENG.g) {
      try {
        ENG.g = ac.createGain(); ENG.g.gain.value = 0; ENG.f = ac.createBiquadFilter(); ENG.f.type = 'lowpass'; ENG.f.frequency.value = 700; ENG.f.Q.value = 2;
        ENG.o1 = ac.createOscillator(); ENG.o1.type = 'sawtooth'; ENG.o2 = ac.createOscillator(); ENG.o2.type = 'square'; ENG.lfo = ac.createOscillator(); ENG.lfo.frequency.value = 9; const lg = ac.createGain(); lg.gain.value = 0.25;
        const g2 = ac.createGain(); g2.gain.value = 0.5; ENG.am = ac.createGain(); ENG.am.gain.value = 0.75; ENG.lfo.connect(lg); lg.connect(ENG.am.gain);
        ENG.o1.connect(ENG.am); ENG.o2.connect(g2); g2.connect(ENG.am); ENG.am.connect(ENG.f); ENG.f.connect(ENG.g); ENG.g.connect(SND.master);
        ENG.o1.start(); ENG.o2.start(); ENG.lfo.start();
      } catch (e) { ENG.g = null; return; }
    }
    const e = G.mount, moving = e.anim === 'walk' && (e.fuel || 0) > 0, t = ac.currentTime;
    ENG.rpm = lerp(ENG.rpm || 0, moving ? 1 : 0, Math.min(1, dt * 3));
    const f0 = 34 + ENG.rpm * 52 + Math.sin(G.t * 1.7) * 1.5;
    try { ENG.o1.frequency.setTargetAtTime(f0, t, 0.05); ENG.o2.frequency.setTargetAtTime(f0 * 0.5, t, 0.05); ENG.lfo.frequency.setTargetAtTime(7 + ENG.rpm * 14, t, 0.05); ENG.f.frequency.setTargetAtTime(480 + ENG.rpm * 1100, t, 0.08);
      ENG.g.gain.setTargetAtTime((e.fuel || 0) > 0 ? 0.085 + ENG.rpm * 0.06 : 0, t, 0.06); } catch (err) {}
  }
  V1816.engTick = engTick; V1816.ENG = ENG;
})();

// ------------------------------------------------------------------ 6. wrecks
// One cell of 6x6 chunks holds at most one wreck (about 2 in 5 cells): a burnt-out tank, a crashed plane, a pair of old boats on a
// shore or a derailed train on a stretch of track. Positions are deterministic per world seed; each lootable part is searched once
// and stays searched in the save (G.wrecks).
const WK = { N: 6, R: new Map() };
V1816.WR = WK.R;
const WK_PARTS = {
  tank: () => [{ s: 'tank', dx: 0, dy: 0, w: 120, loot: 'tank' }],
  plane: () => [{ s: 'planeBody', dx: 0, dy: 0, w: 168, loot: 'plane' }, { s: 'planeWing', dx: -36, dy: 58, w: 96 }, { s: 'planeTail', dx: -150, dy: 22, w: 54 }],
  boat: () => [{ s: 'boatA', dx: 0, dy: 0, w: 76, loot: 'boat' }, { s: 'boatB', dx: 48, dy: 24, w: 76, loot: 'boat' }],
  trainA: () => [{ s: 'rails', dx: 0, dy: 8, decal: 1 }, { s: 'loco', dx: -148, dy: 0, w: 136, loot: 'loco' }, { s: 'boxcar', dx: 2, dy: 0, w: 124, loot: 'wagon' }, { s: 'hopper', dx: 146, dy: 3, w: 124, loot: 'wagon' }],
  trainB: () => [{ s: 'rails', dx: 0, dy: 8, decal: 1 }, { s: 'boxcar', dx: -74, dy: 0, w: 124, loot: 'wagon' }, { s: 'hopper', dx: 72, dy: 3, w: 124, loot: 'wagon' }],
};
const WK_CLEAR = { tank: [0, 6, 100, 64], plane: [-40, 26, 220, 100], boat: [24, 12, 76, 48], trainA: [0, 18, 330, 74], trainB: [0, 18, 330, 74] };
function wkLandOK(x, y, pad) {
  if (waterRaw(x, y) > -0.06) return false;
  if (roadDist(x, y) < ROAD_HW + (pad || 34)) return false;
  if (villageBlock(x, y, 140)) return false;
  if (siteBlock(x, y, 70)) return false;
  if (WG.home && inHomeArea(x, y, 220)) return false;
  if (WG.tower && Math.hypot(x - WG.tower.x, y - WG.tower.y) < 420) return false;
  if (typeof isSwamp === 'function' && isSwamp(x, y)) return false;
  return true;
}
function wkFits(type, x, y) {
  for (const p of WK_PARTS[type]()) {
    const px = x + p.dx, py = y + p.dy, hw = p.decal ? 300 : p.w / 2;
    for (let k = 0; k <= 4; k++) { const sx = px - hw + (hw * 2) * k / 4; for (const sy of [py - 16, py + 2]) if (!wkLandOK(sx, sy, p.decal ? 30 : 34)) return false; }
  }
  return true;
}
function wreckIn(gx, gy) {
  const key = gx + ',' + gy; if (WK.R.has(key)) return WK.R.get(key);
  let w = null;
  try {
    if (WG.spawn && hsh(gx, gy, 1840) < 0.4) {
      const t = hsh(gx, gy, 1841), type = t < 0.24 ? 'tank' : t < 0.46 ? 'plane' : t < 0.73 ? 'boat' : (hsh(gx, gy, 1842) < 0.5 ? 'trainA' : 'trainB');
      for (let k = 0; k < 24 && !w; k++) {
        let x = (gx * WK.N + 0.6 + hsh(gx * 31 + k, gy, 1843) * (WK.N - 1.2)) * CS, y = (gy * WK.N + 0.6 + hsh(gx, gy * 31 + k, 1844) * (WK.N - 1.2)) * CS;
        if (Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) < 700) continue;
        if (type === 'boat') { // walk to a shore: dry here, water within 60 units below or to a side
          let ok = false;
          for (let s = 0; s < 40 && !ok; s++) { const a = hsh(gx * 7 + k, gy * 7 + s, 1845) * TAU, d = s * 26, qx = x + Math.cos(a) * d, qy = y + Math.sin(a) * d, v = waterRaw(qx, qy);
            if (v > -0.06 && v < -0.02) for (const [dx, dy] of [[0, 46], [52, 18], [-52, 18], [0, 60]]) if (waterRaw(qx + dx, qy + dy) > 0.03) { const lx = qx, ly = qy - 8; if (waterRaw(lx, ly) < -0.03 && waterRaw(lx + 48, ly + 24) < -0.02 && roadDist(lx, ly) > ROAD_HW + 30 && !villageBlock(lx, ly, 80) && !siteBlock(lx, ly, 60) && !(WG.home && inHomeArea(lx, ly, 200))) { x = lx; y = ly; ok = true; break; } } }
          if (!ok) continue;
        } else if (!wkFits(type, x, y)) continue;
        w = { type, x: Math.round(x), y: Math.round(y), id: 'wk' + gx + '_' + gy, gx, gy };
        w.parts = WK_PARTS[type]().map((p, i) => Object.assign({}, p, { x: w.x + p.dx, y: w.y + p.dy, lid: p.loot ? w.id + 'p' + i : null, w0: w }));
      }
    }
  } catch (e) { w = null; }
  WK.R.set(key, w); return w;
}
function wrecksNear(x, y, rad) {
  const out = [], gx0 = Math.floor((x - rad) / (CS * WK.N)), gx1 = Math.floor((x + rad) / (CS * WK.N)), gy0 = Math.floor((y - rad) / (CS * WK.N)), gy1 = Math.floor((y + rad) / (CS * WK.N));
  for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) { const w = wreckIn(gx, gy); if (w && Math.abs(w.x - x) < rad + 320 && Math.abs(w.y - y) < rad + 120) out.push(w); }
  return out;
}
function placeWrecks(c) {
  if (!c || !WG.spawn) return;
  const X0 = c.x, Y0 = c.y, inC = (x, y) => x >= X0 && x < X0 + CS && y >= Y0 && y < Y0 + CS;
  const sRect = (x, y, w, h) => { const a0 = Math.max(0, Math.floor((x - X0) / CELL)), a1 = Math.min(CG, Math.ceil((x + w - X0) / CELL)), b0 = Math.max(0, Math.floor((y - Y0) / CELL)), b1 = Math.min(CG, Math.ceil((y + h - Y0) / CELL)); for (let b = b0; b < b1; b++) for (let a = a0; a < a1; a++) c.solid[b * CG + a] = 1; };
  for (const w of wrecksNear(X0 + CS / 2, Y0 + CS / 2, CS)) {
    const cl = WK_CLEAR[w.type], cx = w.x + cl[0], cy = w.y + cl[1];
    if (cx + cl[2] > X0 && cx - cl[2] < X0 + CS && cy + cl[3] > Y0 && cy - cl[3] < Y0 + CS) clearGround(cx, cy, cl[2], cl[3], c);
    for (const p of w.parts) {
      const spr = ENV.wk1816 && ENV.wk1816[p.s]; if (!spr) continue;
      if (!p.decal) sRect(p.x - p.w / 2 + 3, p.y - 15, p.w - 6, 15);
      if (inC(p.x, p.y)) { const o = { k: p.decal ? 'decal' : 'prop', spr, x: p.x, y: p.y, shadow: 0, wk: p }; c.objs.push(o); }
    }
  }
}
function wreckLoot(p) {
  if (!p || !p.lid) return;
  if (G.wrecks[p.lid]) { UI.toast(T('wreckEmpty'), ''); ev('deny'); return; }
  G.wrecks[p.lid] = 1; ev('chest', p.x, p.y); statAdd('opened');
  const R0 = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), got = [];
  const COMMON = ['can', 'tape', 'rag', 'battery', 'book', 'matches', 'water', 'food', 'clothes', 'flashlight', 'radio', 'bandage', 'bottle', 'keys', 'phone', 'toy', 'watch'].filter(k => ITEMS[k]);
  if (p.loot === 'tank') got.push({ id: 'scrap', n: R0(3, 5) }, { id: 'pistol', n: 1 });
  else if (p.loot === 'plane') got.push({ id: 'scrap', n: R0(2, 4) }, { id: COMMON[(Math.random() * COMMON.length) | 0], n: 1 });
  else if (p.loot === 'boat') got.push(Math.random() < 0.5 ? { id: 'rod', n: 1 } : rollLoot('house'));
  else if (p.loot === 'loco') got.push({ id: 'scrap', n: R0(4, 7) });
  else got.push({ id: 'scrap', n: R0(2, 4) });
  got.forEach((l, i) => setTimeout0(i * 0.32, () => {
    if (!invAdd(l.id, l.n)) dropItem(l.id, l.n, G.player.x + 10, G.player.y + 6);
    if (l.id === 'pistol' && ITEMS.pistol.comes) { const c2 = ITEMS.pistol.comes; if (!invAdd(c2[0], Math.round(c2[1] / 2))) dropItem(c2[0], Math.round(c2[1] / 2), G.player.x - 10, G.player.y + 6); }
    ev('pickup', p.x, p.y); UI.toast(T('looted') + ': ' + NM(ITEMS[l.id]) + (l.n > 1 ? ' ×' + l.n : ''), 'r' + ITEMS[l.id].r);
    G.parts.push({ k: 'icon', id: l.id, x: p.x + (i - 1) * 8, y: p.y - 26, vy: -26, life: 1.3, max: 1.3 }); UI.refresh(); }));
  gainXP(8); saveSoon(); UI.refresh();
}
// the closest lootable wreck part the player is standing next to
function wreckNear(px, py) {
  if (G.scene !== WORLD) return null; let best = null, bd = 1e9;
  for (const w of wrecksNear(px, py, 200)) for (const p of w.parts) { if (!p.lid) continue; const dx = Math.max(0, Math.abs(px - p.x) - p.w / 2), dy = py < p.y - 16 ? (p.y - 16 - py) : Math.max(0, py - p.y); const d = Math.hypot(dx, dy * 1.2); if (d < 22 && d < bd) { bd = d; best = p; } }
  return best;
}

// ------------------------------------------------------------------ 7-8. metal cage, taming
// G.cages: [{ id, x, y, occ: entity id | null, broken }]. A caught creature is pinned in the cage, does nothing and can be killed.
// Feeding a caught animal / monster tames it: it leaves the cage as a follower (kind 'pet', e.tame) that walks with the player and
// attacks whatever threatens them, like the village dog. Bandits / soldiers stay caged; robots can't be tamed; bosses smash cages.
const CAGE = { W: 14, H: 8, MAX: 4, TMAX: 2 };
const cageOf = (id) => (G.cages || []).find(c => c.id === id);
const allEnts = () => (G.scene === WORLD ? G.ents : (G.worldEnts || [])) || [];
// the cage is drawn (and catches) bigger for a big creature: a bear or a tiger fits, a human stands upright inside
const cageK = (key) => { try { return clamp(charShadow(key) * 4.4 / 40, 1.12, 2.3); } catch (e) { return 1.12; } };
const tameable = (e) => { const g = e.def && e.def.group; return g === 'animal' || g === 'monster' || g === 'alien'; };
function placeCage() {
  if (G.scene !== WORLD) { UI.toast(T('cageOut'), ''); ev('deny'); return; }
  G.cages = G.cages || []; if (G.cages.filter(c => !c.broken).length >= CAGE.MAX) { UI.toast(T('cageMax'), ''); ev('deny'); return; }
  const p = G.player, dx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, dy = p.dir === 'up' ? -1 : p.dir === 'down' ? 1 : 0, x = Math.round(p.x + dx * 30), y = Math.round(p.y + dy * 22 + (dy ? 0 : 6));
  for (const [ox, oy] of [[-14, 0], [14, 0], [0, -12], [0, 2], [-14, -12], [14, -12]]) if (solidAt(x + ox, y + oy) || (typeof waterV === 'function' && waterV(x + ox, y + oy) > -0.02)) { UI.toast(T('cageNo'), ''); ev('deny'); return; }
  invTake('cage', 1); G.cages.push({ id: 'cg' + Date.now().toString(36) + ((Math.random() * 1e3) | 0), x, y, occ: null }); ev('chest', x, y); startAction('fist'); UI.refresh(); saveSoon();
}
function cageTick(dt) {
  if (!G.cages || !G.cages.length) return;
  const L = allEnts();
  for (let i = G.cages.length - 1; i >= 0; i--) {
    const c = G.cages[i];
    if (c.broken) { c.bt = (c.bt || 0) + dt; if (c.bt > 30) G.cages.splice(i, 1); continue; }
    if (c.occ) {
      const e = L.find(o => o.id === c.occ);
      if (!e) { if (G.scene === WORLD && !c._miss) c._miss = 1; continue; }   // restored on load / while indoors the list is elsewhere
      if (e.dead || e.kind !== 'enemy') { if (e.dead) { c.occ = null; e.caged = null; } continue; }
      c.k = cageK(e.key); e.x = c.x; e.y = c.y - 3 * c.k; e.hx = e.x; e.hy = e.y;
      continue;
    }
    if (G.scene !== WORLD) continue;
    for (const e of L) {
      if (e.kind !== 'enemy' || e.dead || e.down || e.caged || e.wave) continue;
      const kk = cageK(e.key); if (Math.abs(e.x - c.x) > CAGE.W * kk || e.y < c.y - 12 * kk || e.y > c.y + 3) continue;
      if (e.def && (e.def.boss || e.mini)) { c.broken = 1; c.bt = 0; ev('slam', c.x, c.y); G.shake = Math.max(G.shake || 0, 0.25); UI.toast(NM({ ru: (CHARS[e.key].name || ['?'])[0], en: (CHARS[e.key].name || ['', '?'])[1] }) + ' ' + T('cageBoss'), 'red'); break; }
      e.caged = c.id; c.occ = e.id || (e.id = 'cge' + c.id); e.persist = 1; e.cid = undefined; e.state = 'idle'; e.aggroed = false; e.atk = 0; e.charge = 0; e._tgt = null; e.stun = 0;
      ev('slam', c.x, c.y); ev(e.def && e.def.group === 'animal' ? 'roar' : 'growl', c.x, c.y, { key: e.key });
      const nm = CHARS[e.key] && CHARS[e.key].name ? NM({ ru: CHARS[e.key].name[0], en: CHARS[e.key].name[1] }) : e.key;
      UI.toast('🔒 ' + nm + ' ' + T('cageCaught'), 'gold'); saveSoon(); break;
    }
  }
}
// caged creature: rattles the bars, never attacks or moves
function cagedUpdate(e, dt) {
  if (e.hit > 0) e.hit -= dt;
  e._rt = (e._rt || 0) - dt; if (e._rt <= 0) { e._rt = 1.2 + Math.random() * 2.2; e.flip = !e.flip; e._rat = 0.5; if (Math.random() < 0.3 && Math.hypot(e.x - G.player.x, e.y - G.player.y) < 260) ev(e.def && e.def.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key }); }
  if (e._rat > 0) { e._rat -= dt; e.anim = 'walk'; e.at += dt * 10; } else { e.anim = 'idle'; e.at += dt * 2; }
  e.dir = 'side';
}
function feedCaged(c, e) {
  if (!tameable(e)) { UI.toast(T(e.def && e.def.group === 'robot' ? 'cageRobot' : 'cageHuman'), ''); ev('deny'); return; }
  const tames = allEnts().filter(o => o.tame && !o.dead);
  if (tames.length >= CAGE.TMAX) { UI.toast(T('tameMax'), ''); ev('deny'); return; }
  const food = ['feed', 'fish', 'food', 'stew', 'mushrooms', 'berries', 'tomato'].find(id => ITEMS[id] && invHas(id)) || (G.inv.find(s => s && ITEMS[s.id] && ITEMS[s.id].food) || {}).id;
  if (!food) { UI.toast(T('cageNeedFood'), ''); ev('deny'); return; }
  invTake(food, 1); startAction(food === 'feed' ? 'feed' : 'fist');
  c.occ = null; makeTame(e);
  for (let i = 0; i < 4; i++) G.parts.push({ k: 'heart', x: e.x + (Math.random() - 0.5) * 12, y: e.y - 18 - i * 4, vy: -14, life: 1.4, max: 1.4, d: i * 0.2 });
  ev('quest'); ev(e.def.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key });
  const nm = CHARS[e.key] && CHARS[e.key].name ? NM({ ru: CHARS[e.key].name[0], en: CHARS[e.key].name[1] }) : e.key;
  UI.toast('❤ ' + nm + ' ' + T('tamed'), 'green'); gainXP(15); saveSoon(); UI.refresh();
}
function makeTame(e, hp) {
  const d0 = ENEMY[e.key] || e.def || { hp: 50, dmg: 8, sp: 40, range: 18, cd: 1 };
  e.caged = null; e.kind = 'pet'; e.tame = 1; e.persist = 1; e.cid = undefined; e.def = d0; e.wander = 0; e.state = 'idle'; e.aggroed = false; e.atk = 0; e.stance = null; e._tgt = null;
  e.maxHp = Math.round(d0.hp * 1.3); e.hp = hp != null ? Math.min(e.maxHp, hp) : e.maxHp; e.down = false; e.dead = false;
  if (!e.id || !/^tm_/.test(e.id)) e.id = 'tm_' + e.key + '_' + Date.now().toString(36) + ((Math.random() * 1e3) | 0);
  return e;
}
// follower AI: keep close to the player, fight anything hostile near them, get knocked down and recover like the dog
function tameUpdate(e, dt) {
  const p = G.player, d0 = e.def; if (e.hit > 0) e.hit -= dt;
  if (e.down) { e.downT = (e.downT || 0) + dt; e.anim = 'idle'; e.at = 0; if (e.downT > 12) { e.down = false; e.downT = 0; e.hp = Math.ceil(e.maxHp * 0.5); ev('pickup', e.x, e.y); } return; }
  if (e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + dt * 0.4);
  const dp = Math.hypot(p.x - e.x, p.y - e.y);
  if (dp > 300 && G.scene === WORLD && !G.dead) { const a = Math.random() * TAU; for (let k = 0; k < 6; k++) { const x = p.x + Math.cos(a + k) * 40, y = p.y + 14 + Math.sin(a + k) * 16; if (!solidAt(x, y)) { e.x = x; e.y = y; break; } } e._tgt = null; }
  e._scan = (e._scan || 0) - dt;
  if (e._scan <= 0) { e._scan = 0.3; let best = null, bd = 1e9;
    for (const o of G.ents) { if (o.kind !== 'enemy' || o.dead || o.down || o.caged) continue; const d = Math.hypot(o.x - e.x, o.y - e.y), dpl = Math.hypot(o.x - p.x, o.y - p.y); if ((d < 170 || dpl < 150) && d < bd) { bd = d; best = o; } }
    e._tgt = best; }
  const tgt = e._tgt && !e._tgt.dead && !e._tgt.caged ? e._tgt : null;
  const sp = Math.max(40, (d0.sp || 40) * 1.6), range = Math.min(26, d0.range || 18);
  if (e.atk > 0) { e.atk -= dt; e.atkP = 1 - e.atk / 0.5; e.anim = 'attack'; e.at = (1 - e.atk / 0.5) * 4;
    if (!e.dealt && e.atk < 0.25) { e.dealt = true; if (tgt && Math.hypot(tgt.x - e.x, tgt.y - e.y) < range + 14) { hurtEnemy(tgt, Math.round((d0.dmg || 8) * 1.1), e); ev(d0.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key }); } }
    return; }
  e.cd = (e.cd || 0) - dt;
  if (tgt) { const dx = tgt.x - e.x, dy = tgt.y - e.y, d = Math.hypot(dx, dy);
    if (d < range + 4) { faceTo(e, dx, dy); if (e.cd <= 0) { e.atk = 0.5; e.cd = Math.max(0.7, d0.cd || 1); e.dealt = false; } else { e.anim = 'idle'; e.at += dt * 3; } return; }
    steer(e, tgt.x, tgt.y, sp, dt); e.anim = 'walk'; e.run = true; e.at += dt * 12; return; }
  if (dp > 58) { steer(e, p.x - 18, p.y + 10, dp > 140 ? sp * 1.25 : sp * 0.8, dt); e.anim = 'walk'; e.run = dp > 140; e.at += dt * (dp > 140 ? 13 : 9); return; }
  e.anim = 'idle'; e.at += dt * 2.2; if (dp < 40) faceTo(e, p.x - e.x, p.y - e.y);
}
function packCages() { return (G.cages || []).filter(c => !c.broken).map(c => { const e = c.occ ? allEnts().find(o => o.id === c.occ && !o.dead) : null; return { id: c.id, x: c.x, y: c.y, occ: e ? { key: e.key, hp: Math.round(e.hp), id: e.id } : null }; }); }
function packTames() { return allEnts().filter(e => e.tame && !e.dead).map(e => ({ key: e.key, hp: Math.round(e.down ? e.maxHp * 0.5 : e.hp), id: e.id })); }
function restoreCages(list) {
  G.cages = [];
  for (const c of list || []) {
    const cg = { id: c.id, x: c.x, y: c.y, occ: null }; G.cages.push(cg);
    if (c.occ && ENEMY[c.occ.key] && CHARS[c.occ.key]) {
      const L = allEnts(); let e = L.find(o => o.id === c.occ.id);
      if (!e) { e = spawnEnt({ key: c.occ.key, x: c.x, y: c.y - 4, kind: 'enemy', wander: 0, id: c.occ.id || ('cge' + c.id), persist: 1 }); if (G.scene !== WORLD) { G.ents.splice(G.ents.indexOf(e), 1); (G.worldEnts = G.worldEnts || []).push(e); } }
      e.cid = undefined; e.persist = 1; e.caged = cg.id; e.hp = Math.max(1, Math.min(e.maxHp, c.occ.hp || e.maxHp)); cg.occ = e.id;
    }
  }
}
function restoreTames(list) {
  for (const t of list || []) {
    if (!ENEMY[t.key] || !CHARS[t.key]) continue;
    const L = allEnts(); if (L.some(o => o.id === t.id)) continue;
    const p = G.player, e = spawnEnt({ key: t.key, x: p.x - 22, y: p.y + 12, kind: 'pet', wander: 0, id: t.id, persist: 1 });
    makeTame(e, t.hp); e.id = t.id;
    if (G.scene !== WORLD) { G.ents.splice(G.ents.indexOf(e), 1); (G.worldEnts = G.worldEnts || []).push(e); }
  }
}

// ------------------------------------------------------------------ 10. grenade + launcher
const GREN = { list: [], fx: [], scorch: [] };
function throwGrenade(aimX, aimY, launcher) {
  const p = G.player;
  if (launcher) { const am = 'ammoG'; if (!invHas(am)) { UI.toast(T('noAmmo'), 'red'); ev('click'); return false; } invTake(am, 1); }
  else if (!invTake('grenade', 1)) return false;
  const maxD = launcher ? 240 : 150;
  let tx, ty;
  const tgt = (aimX === undefined || G.touchMode) ? (findTarget(maxD, true) || null) : null;
  if (tgt) { tx = tgt.x; ty = tgt.y; } else if (aimX !== undefined) { tx = aimX; ty = aimY + 12; }
  else { const fx = p.dir === 'side' ? (p.flip ? -1 : 1) : 0, fy = p.dir === 'down' ? 1 : p.dir === 'up' ? -1 : 0; tx = p.x + fx * maxD * 0.7; ty = p.y + fy * maxD * 0.6; }
  const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1; if (d > maxD) { tx = p.x + dx / d * maxD; ty = p.y + dy / d * maxD; }
  faceTo(p, dx, dy);
  const [mx, my] = launcher ? muzzlePos(p) : [p.x, p.y - 18];
  const T0 = launcher ? 0.38 + Math.min(1, d / maxD) * 0.3 : 0.55 + Math.min(1, d / maxD) * 0.35;
  GREN.list.push({ x0: mx, y0: my + (launcher ? 0 : 0), gx0: p.x, gy0: p.y, tx, ty, t: 0, T: T0, h: launcher ? 34 + d * 0.12 : 42 + d * 0.2, dmg: launcher ? 90 : 70, rad: launcher ? 62 : 56, launcher, rot: 0, bounce: launcher ? 0 : 1 });
  if (launcher) { ev('shot', p.x, p.y, { w: 'glauncher' }); G.parts.push({ k: 'muzzle', x: mx, y: my, life: 0.08, max: 0.08 }); G.shake = Math.max(G.shake || 0, 0.12); }
  else ev('swing', p.x, p.y);
  UI.refresh(); saveSoon(); return true;
}
function explode(x, y, dmg, rad) {
  ev('boom1816', x, y); G.shake = Math.max(G.shake || 0, 0.45);
  GREN.fx.push({ x, y, t: 0, rad }); GREN.scorch.push({ x, y, t: 0, r: rad * 0.55, seed: Math.random() * 100 });
  for (let i = 0; i < 18; i++) { const a = Math.random() * TAU, s = 40 + Math.random() * 110; G.parts.push({ k: 'dust', x: x + Math.cos(a) * 4, y: y - 4, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5 - 30, life: 0.7 + Math.random() * 0.5, max: 1.2 }); }
  for (const e of G.ents.slice()) {
    if (e.dead || e.down) continue;
    const d = Math.hypot(e.x - x, (e.y - y) * 1.25); if (d > rad) continue;
    const k = 1 - d / rad * 0.6;
    if (e.kind === 'enemy') { hurtEnemy(e, Math.round(dmg * k), { x, y: y + 1 }); if (!e.dead && !e.caged) e.stun = Math.max(e.stun || 0, 0.6); }
  }
  const pd = Math.hypot(G.player.x - x, (G.player.y - y) * 1.25);
  if (pd < rad * 0.75 && !G.dead && G.invuln <= 0 && typeof hurtPlayer === 'function') hurtPlayer(Math.round(dmg * 0.35 * (1 - pd / (rad * 0.75)) + 4), { x, y, key: 'grenade' });
}
function grenadeTick(dt) {
  for (let i = GREN.list.length - 1; i >= 0; i--) { const g = GREN.list[i]; g.t += dt; g.rot += dt * 14;
    if (g.t >= g.T) { if (!g.launcher && g.bounce && !g.fuse) { g.fuse = 0.35; } if (g.fuse !== undefined) { g.fuse -= dt; g.rolled = Math.min(1, (g.rolled || 0) + dt * 3); if (g.fuse > 0) continue; } GREN.list.splice(i, 1); explode(g.tx, g.ty, g.dmg, g.rad); continue; }
    // launcher shells burst early on anything solid / a creature in the way
    if (g.launcher) { const k = g.t / g.T, x = lerp(g.gx0, g.tx, k), y = lerp(g.gy0, g.ty, k); for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && Math.hypot(e.x - x, e.y - y) < 12) { g.tx = x; g.ty = y; g.t = g.T; break; } }
  }
  for (let i = GREN.fx.length - 1; i >= 0; i--) { GREN.fx[i].t += dt; if (GREN.fx[i].t > 1.4) GREN.fx.splice(i, 1); }
  for (let i = GREN.scorch.length - 1; i >= 0; i--) { GREN.scorch[i].t += dt; if (GREN.scorch[i].t > 40) GREN.scorch.splice(i, 1); }
}
function grenPos(g) { const k = Math.min(1, g.t / g.T), x = lerp(g.gx0, g.tx, k), y = lerp(g.gy0, g.ty, k), h = Math.sin(k * Math.PI) * g.h + (1 - k) * (g.gy0 - g.y0); return { x, y, h }; }

// ------------------------------------------------------------------ hooks: AI, update, input, interaction, drawing
(function () {
  if (!G.wrecks) G.wrecks = {}; if (!G.cages) G.cages = [];
  const _foe = isFoe;
  isFoe = function (a, b) { if ((a && a.caged) || (b && b.caged)) return false; return _foe.apply(this, arguments); };
  const _ue = updateEnt;
  updateEnt = function (e, dt) {
    if (e && (e.caged || e.tame) && !e.dead) {
      if (G.uiOpen && G.uiOpen !== 'menu') { e.at += dt * 2.2; if (e.anim === 'attack') e.anim = 'idle'; return; }
      if (e.caged && e.kind === 'enemy') { cagedUpdate(e, dt); return; }
      if (e.tame && e.kind === 'pet') { tameUpdate(e, dt); return; }
    }
    return _ue.apply(this, arguments);
  };
  // village helpers (dog, guards) don't see caged creatures as targets
  const _ua = updateAlly;
  updateAlly = function (e, dt, p) {
    const C = []; if (G.cages && G.cages.length) for (const o of G.ents) if (o.caged && o.kind === 'enemy') { o.kind = 'caged1816'; C.push(o); }
    try { return _ua.apply(this, arguments); } finally { for (const o of C) o.kind = 'enemy'; }
  };
  const seen = new Set(); let scanT = 0;
  const _upd = update;
  update = function (dt, inp) {
    const r = _upd.apply(this, arguments);
    try {
      const d = clamp(dt || 0, 0, 0.1);
      V1816.engTick(d); cageTick(d); grenadeTick(d);
      if (G.scene === WORLD && G.player && !G.dead && (scanT -= d) <= 0) { scanT = 0.5;
        for (const w of wrecksNear(G.player.x, G.player.y, 160)) if (!seen.has(w.id) && Math.hypot(w.x - G.player.x, w.y - G.player.y) < 230) {
          seen.add(w.id); const any = w.parts.some(p => p.lid && !G.wrecks[p.lid]);
          UI.toast('⚙ ' + T('wk_found') + ': ' + T('wk_' + (w.type.indexOf('train') === 0 ? 'train' : w.type)) + (any ? '' : ' · ' + T('wreckEmpty')), 'gold'); } }
    } catch (e) { if (!V1816._uerr) { V1816._uerr = 1; console.warn('v1816 tick', e); } }
    return r;
  };
  // held cage / grenade / launcher
  const _pa = playerAttack;
  playerAttack = function (aimX, aimY) {
    const p = G.player, id = typeof heldId === 'function' ? heldId() : null;
    if ((id === 'cage' || id === 'grenade' || id === 'glauncher') && !(G.fishing)) {
      if (G.mount && G.mount.ride === 'car') { ev('click'); return; }
      if (G.dead || p.attackT > 0 || G.dialog || G.uiOpen) return;
      if (aimX !== undefined) faceTo(p, aimX - p.x, aimY - (p.y - 12));
      if (id === 'cage') { placeCage(); return; }
      if (id === 'grenade') { if (throwGrenade(aimX, aimY, false)) startAction('grenade'); return; }
      if (throwGrenade(aimX, aimY, true)) { startAction('glauncher'); const s = G.inv[G.sel]; if (s && s.id === 'glauncher') { if (s.dur == null) s.dur = 100; s.dur = Math.max(1, s.dur - 1); } }
      return;
    }
    return _pa.apply(this, arguments);
  };
  // prompts
  const _near = nearestInteract;
  nearestInteract = function () {
    const b0 = _near.apply(this, arguments);
    if (!G.player || G.dead || G.mount || (b0 && b0.k === 'dismount')) return b0;
    let best = b0, p = G.player, bd = b0 ? Math.hypot(b0.x - p.x, (b0.y - p.y) * 1.2) : 1e9;
    if (best && best.k === 'pet' && best.e && best.e.tame) best = Object.assign({}, best, { k: 'tame1816', lab: 'tamePet' });
    if (G.scene === WORLD) {
      for (const c of G.cages || []) { if (c.broken) continue; const d = Math.hypot(c.x - p.x, (c.y - 4 - p.y) * 1.2); if (d > 34 || d >= bd) continue;
        const e = c.occ ? G.ents.find(o => o.id === c.occ && !o.dead) : null;
        if (e && !tameable(e)) continue;
        bd = d; best = e ? { k: 'cage1816', c, e, x: c.x, y: c.y - 2, lab: 'cageFeed' } : { k: 'cage1816', c, x: c.x, y: c.y - 14, lab: 'cagePick' }; }
      const wp = wreckNear(p.x, p.y);
      if (wp && !G.wrecks[wp.lid]) { const d = 14; if (d < bd) { bd = d; best = { k: 'wreck1816', p: wp, x: wp.x, y: wp.y - Math.min(40, (ENV.wk1816[wp.s].ay || 40) - 22), lab: 'searchWreck' }; } }
    }
    return best;
  };
  const _int = interact;
  interact = function () {
    if (G.dead || G.dialog || G.fishing) return _int.apply(this, arguments);
    const it = nearestInteract();
    if (it && it.k === 'wreck1816') { faceTo(G.player, it.x - G.player.x, it.y - G.player.y); startAction('fist'); wreckLoot(it.p); return; }
    if (it && it.k === 'cage1816') {
      const c = it.c;
      if (it.e) { feedCaged(c, it.e); return; }
      G.cages.splice(G.cages.indexOf(c), 1); if (!invAdd('cage', 1)) dropItem('cage', 1, c.x, c.y + 6); ev('pickup', c.x, c.y); startAction('fist'); UI.refresh(); saveSoon(); return;
    }
    if (it && it.k === 'tame1816') { const e = it.e; ev(e.def && e.def.group === 'animal' ? 'roar' : 'growl', e.x, e.y, { key: e.key });
      for (let i = 0; i < 3; i++) G.parts.push({ k: 'heart', x: e.x + (Math.random() - 0.5) * 10, y: e.y - charTop(e.key) * 0.7 - i * 4, vy: -14, life: 1.4, max: 1.4, d: i * 0.2 });
      if (e.hp < e.maxHp && invHas('feed')) { invTake('feed'); startAction('feed'); e.hp = e.maxHp; UI.toast(T('fed'), 'green'); UI.refresh(); }
      return; }
    return _int.apply(this, arguments);
  };
  // drawing: cage behind / in front of the creature, grenades in flight, the blast; scorch marks on the ground
  const cageDraw = (ctx, spr, c) => { const k = c.occ && c.k ? c.k : 1.12; ctx.save(); ctx.translate(c.x, c.y); ctx.scale(k, k); drawSpr(ctx, spr, 0, 0); ctx.restore(); };
  function drawCageB(ctx, it) { const c = it.b; cageDraw(ctx, c.broken ? ENV.cage1816Broken : ENV.cage1816Back, c); }
  function drawCageF(ctx, it) { cageDraw(ctx, ENV.cage1816Front, it.b); }
  function drawGren(ctx, it) { const g = it.b, q = grenPos(g);
    ctx.save(); ctx.translate(q.x, q.y - q.h); ctx.rotate(g.launcher ? Math.atan2(g.ty - g.gy0, g.tx - g.gx0) : g.rot * (1 - (g.rolled || 0) * 0.8)); if (g.launcher && ENV.shell1816) drawSpr(ctx, ENV.shell1816, 0, 0); else drawSpr(ctx, ENV.gren1816, 0, 5); ctx.restore();
    if (g.fuse !== undefined && Math.sin(G.t * 40) > 0) { ctx.fillStyle = 'rgba(255,200,90,0.9)'; ctx.beginPath(); ctx.arc(q.x + 1, q.y - q.h - 6, 1.3, 0, TAU); ctx.fill(); }
    if (g.launcher) for (let i = 1; i < 6; i++) { const k = Math.max(0, g.t - i * 0.02) / g.T, x = lerp(g.gx0, g.tx, k), y = lerp(g.gy0, g.ty, k), h = Math.sin(k * Math.PI) * g.h + (1 - k) * (g.gy0 - g.y0); ctx.fillStyle = `rgba(200,200,190,${0.35 - i * 0.05})`; ctx.beginPath(); ctx.arc(x, y - h, 2 + i * 0.6, 0, TAU); ctx.fill(); } }
  function drawBlast(ctx, it) { const f = it.b, t = f.t, R = f.rad;
    if (t < 0.5) { const k = t / 0.5, r = R * (0.35 + k * 0.75);
      let g = ctx.createRadialGradient(f.x, f.y - 10, 0, f.x, f.y - 10, r); g.addColorStop(0, `rgba(255,250,220,${1 - k})`); g.addColorStop(0.35, `rgba(255,190,70,${0.95 - k * 0.9})`); g.addColorStop(0.7, `rgba(210,80,30,${0.7 - k * 0.7})`); g.addColorStop(1, 'rgba(120,40,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(f.x, f.y - 10, r, r * 0.8, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = `rgba(255,240,200,${0.5 * (1 - k)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(f.x, f.y, R * (0.4 + k * 1.1), R * (0.4 + k * 1.1) * 0.38, 0, 0, TAU); ctx.stroke(); }
    // rising smoke puffs
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.x, k = clamp((t - 0.08) / 1.3, 0, 1); if (k <= 0) continue; const x = f.x + Math.cos(a) * R * 0.35 * (0.4 + k), y = f.y - 12 - k * 34 - (i % 3) * 6, r = 7 + k * 12 + (i % 2) * 3;
      ctx.fillStyle = `rgba(${70 + i * 6},${66 + i * 5},${62 + i * 4},${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } }
  const _ad = ambDepth;
  ambDepth = function (L, vis) {
    _ad.apply(this, arguments);
    if (G.scene !== WORLD) return;
    for (const c of G.cages || []) if (vis(c.x, c.y, 30)) { L.push({ y: c.y - 8, f: drawCageB, b: c }); if (!c.broken) L.push({ y: c.y + 8, f: drawCageF, b: c }); }
    for (const g of GREN.list) L.push({ y: grenPos(g).y + 2, f: drawGren, b: g });
    for (const f of GREN.fx) L.push({ y: f.y + 40, f: drawBlast, b: f });
  };
  const _ag = ambGround;
  ambGround = function (ctx, vis) {
    _ag.apply(this, arguments);
    if (G.scene !== WORLD) return;
    for (const s of GREN.scorch) { if (!vis(s.x, s.y, 50)) continue; const a = clamp(1 - (s.t - 30) / 10, 0, 1) * 0.55;
      const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r); g.addColorStop(0, `rgba(20,16,12,${a})`); g.addColorStop(0.6, `rgba(34,28,20,${a * 0.6})`); g.addColorStop(1, 'rgba(40,32,24,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.45, 0, 0, TAU); ctx.fill(); }
    // soft contact shadow under a cage
    ctx.fillStyle = 'rgba(8,10,14,0.28)'; for (const c of G.cages || []) if (vis(c.x, c.y, 30)) { ctx.beginPath(); ctx.ellipse(c.x, c.y + 1, 22 * (c.occ && c.k ? c.k : 1.12), 5, 0, 0, TAU); ctx.fill(); }
  };
  // a blast lights the scene (the lighting pass already lights 'muzzle' particles)
  const _ex = explode;
  explode = function (x, y) { const r = _ex.apply(this, arguments); for (let i = 0; i < 3; i++) G.parts.push({ k: 'muzzle', x: x + (i - 1) * 10, y: y - 10, life: 0.18 + i * 0.05, max: 0.23 }); return r; };
  // the launcher's own label in the hand / ammo counter: ammoFor knows it
  if (typeof ammoFor === 'function') { const _af = ammoFor; ammoFor = function (id) { return id === 'glauncher' ? 'ammoG' : _af.apply(this, arguments); }; }
})();
