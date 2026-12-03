'use strict';
// ===== Extra multi-stage story arcs (independent of Dead Signal and the alien lab) =====
// escort — walk a courier to a trader;  gen — find 3 generator parts and install them;
// nest — clear a mutant nest and smash the core;  rescue — free a captive from bandits.
const ARC_IDS = ['escort', 'gen', 'nest', 'rescue'];
const ARC_REWARD = { escort: 180, gen: 220, nest: 200, rescue: 190 };

function arcsInit() {
  if (!G.arcs) G.arcs = {};
  for (const id of ARC_IDS) {
    if (!G.arcs[id]) G.arcs[id] = { step: 0, done: 0 };
  }
}

function arcActive(id) {
  const a = G.arcs && G.arcs[id];
  return !!(a && !a.done && a.step > 0);
}

function arcDone(id) { return !!(G.arcs && G.arcs[id] && G.arcs[id].done); }

function arcTxt(key, gender) {
  if (gender === 'f' && T(key + '_f') !== key + '_f') return T(key + '_f');
  return T(key);
}
function arcLine(key, giverG) {
  const keys = [];
  if (G.gender === 'f' && giverG === 'f') keys.push(key + '_f_pf');
  if (G.gender === 'f') keys.push(key + '_pf');
  if (giverG === 'f') keys.push(key + '_f');
  keys.push(key);
  for (const k of keys) if (typeof T === 'function' && T(k) !== k) return T(k);
  return T(key);
}

function playerSaid(m, f) { return (G.gender === 'f') ? (f || m) : m; }

function arcAnchor(salt, minD, maxD) {
  const spawn = (WG && WG.spawn) ? WG.spawn : [0, 0];
  const seed = (G.seed || 1) ^ salt;
  const r = R.make(seed >>> 0);
  for (let k = 0; k < 240; k++) {
    const a = r() * TAU, d = r.range(minD, maxD + k * 4);
    const x = spawn[0] + Math.cos(a) * d, y = spawn[1] + Math.sin(a) * d;
    if (typeof waterRaw === 'function' && waterRaw(x, y) > -0.05) continue;
    if (typeof villageBlock === 'function' && villageBlock(x, y, 160)) continue;
    if (typeof isSwamp === 'function' && isSwamp(x, y)) continue;
    if (typeof roadDist === 'function' && roadDist(x, y) < 80) continue;
    return { x: Math.round(x), y: Math.round(y) };
  }
  return { x: Math.round(spawn[0] + minD), y: Math.round(spawn[1] + (salt % 200)) };
}

function arcEnsurePos() {
  arcsInit();
  const A = G.arcs;
  if (!A.pos) {
    A.pos = {
      escort: arcAnchor(0xA11E, 520, 900),
      genGiver: arcAnchor(0x6E01, 580, 980),
      gen: arcAnchor(0x6E02, 900, 1400),
      nestGiver: arcAnchor(0x7E57, 540, 920),
      nest: arcAnchor(0x7E58, 1000, 1500),
      rescueGiver: arcAnchor(0x5E5C, 560, 940),
      rescue: arcAnchor(0xCA6E, 980, 1480)
    };
  }
}

function arcNudge(p) {
  if (!p) return p;
  if (typeof boxFree === 'function' && boxFree(p.x, p.y) && !(typeof isSwamp === 'function' && isSwamp(p.x, p.y))) return p;
  for (let d = 16; d <= 220; d += 16) {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (typeof boxFree === 'function' && boxFree(x, y) && !(typeof isSwamp === 'function' && isSwamp(x, y))) return { x: Math.round(x), y: Math.round(y) };
    }
  }
  return p;
}

function arcDesc(id, genderHint) {
  if (typeof npcDesc === 'function') return npcDesc('arc_' + id, 'civ');
  const f = genderHint === 'f';
  return { key: f ? 'civilian' : 'survivorA', name: f ? ['Анна', 'Anna'] : ['Игорь', 'Igor'], gender: f ? 'f' : 'm' };
}

function arcSpawnNpc(id, pos, talkArc, extra) {
  if (!pos || G.ents.some(e => e.id === 'arcn_' + id)) return G.ents.find(e => e.id === 'arcn_' + id);
  const d = arcDesc(id, extra && extra.gender);
  const e = spawnEnt(Object.assign({
    key: d.key, x: pos.x, y: pos.y, kind: 'npc', talk: 'arc', arc: talkArc || id,
    id: 'arcn_' + id, name: d.name, gender: d.gender, wander: extra && extra.follow ? 0 : 12,
    persist: 1, hp: extra && extra.hp || 80, maxHp: extra && extra.hp || 80
  }, extra || {}));
  return e;
}

function arcPlaceMark(id, pos, lab) {
  if (!pos || G.scene !== WORLD) return;
  const c = typeof ensureChunk === 'function' ? ensureChunk(Math.floor(pos.x / CS), Math.floor(pos.y / CS)) : (typeof chunkAt === 'function' ? chunkAt(pos.x, pos.y) : null);
  if (!c) return;
  c.inter = c.inter || [];
  if (c.inter.some(i => i.id === 'arcm_' + id && !i.hidden)) return;
  if (typeof clearGround === 'function') clearGround(pos.x, pos.y, 28, 24);
  const spr = id === 'gen' ? (ENV.generator || ENV.barrelRed || ENV.barrel) : id === 'nest' ? (ENV.tent2 || ENV.tent) : (ENV.safe || ENV.crate2 || ENV.crate);
  if (spr && !(c.objs || []).some(o => o.arcMark === id)) {
    c.objs = c.objs || [];
    c.objs.push({ k: 'prop', spr, x: pos.x, y: pos.y, shadow: spr.w ? spr.w * 0.38 : 12, arcMark: id });
  }
  c.inter.push({ k: 'arcmark', id: 'arcm_' + id, arc: id, x: pos.x, y: pos.y + 6, lab: lab || id });
}

function arcHideMark(id) {
  if (!G.arcs || !G.arcs.pos) return;
  const pos = G.arcs.pos[id] || G.arcs.pos[id === 'gen' ? 'gen' : id];
  if (!pos) return;
  const c = typeof chunkAt === 'function' ? chunkAt(pos.x, pos.y) : null;
  if (!c) return;
  for (const it of c.inter || []) if (it.id === 'arcm_' + id) it.hidden = 1;
  if (c.objs) c.objs = c.objs.filter(o => o.arcMark !== id);
}

function arcPlaceGenParts() {
  const A = G.arcs; if (!A || !A.pos) return;
  if (!A.pos.gparts) {
    A.pos.gparts = [0, 1, 2].map(i => arcNudge(arcAnchor(0x6E10 + i, 360, 780)));
  }
  A.pos.gparts.forEach((pt, i) => {
    const id = 'arcgp_' + i;
    if (G.ents.some(e => e.id === id) || (G.picked && G.picked[id]) || (G.foundGear && G.foundGear[id])) return;
    if (typeof clearGround === 'function') clearGround(pt.x, pt.y, 20, 16);
    spawnEnt({ kind: 'drop', key: null, item: 'genpart', n: 1, x: pt.x, y: pt.y, id, age: 1, persist: 1, persistDrop: 1 });
  });
}

function arcEnsureWorld() {
  if (!G.player || !WG || !WG.spawn) return;
  arcEnsurePos();
  const P = G.arcs.pos;
  for (const k of Object.keys(P)) P[k] = arcNudge(P[k]);
  const putGiver = (id, posKey) => {
    if (arcDone(id)) return;
    if (G.ents.some(e => e.id === 'arcn_' + id)) return;
    arcSpawnNpc(id, P[posKey], id, { wander: 10 });
  };
  putGiver('escort', 'escort');
  putGiver('gen', 'genGiver');
  putGiver('nest', 'nestGiver');
  putGiver('rescue', 'rescueGiver');
  if (arcActive('gen') && G.arcs.gen.step === 2) arcPlaceMark('gen', P.gen, 'arcGenFix');
  if (arcActive('nest') && (G.arcs.nest.step === 1 || G.arcs.nest.step === 2)) {
    arcPlaceMark('nest', P.nest, 'arcNestCore');
    arcEnsureNestMobs();
  }
  if (arcActive('rescue') && (G.arcs.rescue.step === 1 || G.arcs.rescue.step === 2)) {
    arcPlaceMark('rescue', P.rescue, 'arcCage');
    arcEnsureRescueMobs();
  }
}

function arcEnsureNestMobs() {
  const p = G.arcs.pos.nest; if (!p) return;
  const keys = ['mutdog', 'mutant', 'zombie', 'mutdog'];
  keys.forEach((key, i) => {
    const id = 'arcnest_' + i;
    if (G.ents.some(e => e.id === id) || (G.deaths && G.deaths[id])) return;
    const a = i / keys.length * TAU;
    spawnEnt({ key, x: p.x + Math.cos(a) * 36, y: p.y + Math.sin(a) * 28, kind: 'enemy', wander: 24, id, persist: 1, nest: 1 });
  });
}

function arcEnsureRescueMobs() {
  const p = G.arcs.pos.rescue; if (!p) return;
  ['bandit', 'bandit'].forEach((key, i) => {
    const id = 'arcres_' + i;
    if (G.ents.some(e => e.id === id) || (G.deaths && G.deaths[id])) return;
    spawnEnt({ key, x: p.x + (i ? 28 : -28), y: p.y + 8, kind: 'enemy', wander: 18, id, persist: 1 });
  });
  if (!G.ents.some(e => e.id === 'arcn_captive') && !arcDone('rescue')) {
    const d = arcDesc('captive', 'f');
    spawnEnt({ key: d.key, x: p.x, y: p.y - 6, kind: 'npc', talk: 'captive', arc: 'rescue',
      id: 'arcn_captive', name: d.name, gender: d.gender, wander: 0, persist: 1, bound: 1 });
  }
}

function arcFinish(id) {
  const a = G.arcs[id]; if (!a || a.done) return;
  a.done = 1; a.step = 99;
  const rw = ARC_REWARD[id] || 150;
  G.coins += rw;
  if (typeof gainXP === 'function') gainXP(80);
  if (id === 'gen') { invTake('genpart', invCount('genpart')); if (ITEMS.flashlight) invAdd('flashlight', 1); }
  if (id === 'nest' || id === 'rescue' || id === 'escort') { if (ITEMS.bandage) invAdd('bandage', 2); if (ITEMS.medkit) invAdd('medkit', 1); }
  if (id === 'gen' || id === 'nest' || id === 'rescue') arcHideMark(id);
  ev && ev('quest');
  UI.toast('✔ ' + T('arc_' + id + '_done') + '  +' + rw + ' ¢', 'gold');
  UI.refresh(); saveSoon();
}

function arcStart(id) {
  arcsInit();
  const a = G.arcs[id];
  if (!a || a.done) return;
  a.step = 1;
  if (id === 'escort') {
    const e = G.ents.find(x => x.id === 'arcn_escort');
    if (e) { e.follow = 1; e.wander = 0; e.persist = 1; }
    const p0 = G.player;
    const v = (typeof villagesNear === 'function' && p0) ? villagesNear(p0.x, p0.y, 4200) : [];
    const far = v.filter(V => Math.hypot(V.x - p0.x, V.y - p0.y) > 280).sort((A, B) => Math.hypot(A.x - p0.x, A.y - p0.y) - Math.hypot(B.x - p0.x, B.y - p0.y));
    const dest = far[0] || v.sort((A, B) => Math.hypot(A.x - p0.x, A.y - p0.y) - Math.hypot(B.x - p0.x, B.y - p0.y))[0];
    a.dest = dest ? { x: dest.x, y: dest.y, name: dest.name } : (typeof TESTZONE !== 'undefined' && TESTZONE && WG && WG.spawn ? { x: WG.spawn[0] + 220, y: WG.spawn[1] - 40 } : (WG.home && WG.home.b ? { x: WG.home.b.x, y: WG.home.b.y } : G.arcs.pos.escort));
    a.ambush = 0; a.startX = p0.x; a.startY = p0.y;
  }
  if (id === 'gen') { a.need = 3; arcPlaceGenParts(); }
  if (id === 'nest') { arcEnsureNestMobs(); arcPlaceMark('nest', G.arcs.pos.nest, 'arcNestCore'); }
  if (id === 'rescue') { arcEnsureRescueMobs(); arcPlaceMark('rescue', G.arcs.pos.rescue, 'arcCage'); }
  ev && ev('quest');
  UI.toast('📋 ' + T('arc_' + id + '_go'), 'gold');
  UI.refresh(); saveSoon();
}

function arcTalk(e) {
  const id = e && (e.arc || (e.id && e.id.replace('arcn_', '')));
  if (!id || ARC_IDS.indexOf(id) < 0) {
    if (e && e.talk === 'captive') return arcTalkCaptive(e);
    return;
  }
  const a = G.arcs[id];
  const g = e.gender || 'm';
  if (a.done) { UI.dialog(NM({ ru: e.name[0], en: e.name[1] }), arcLine('arc_' + id + '_after', g), [{ t: T('close'), f: () => {} }], e.key); return; }
  if (a.step === 0) {
    UI.dialog(NM({ ru: e.name[0], en: e.name[1] }), arcLine('arc_' + id + '_ask', g), [
      { t: T('yes'), f: () => arcStart(id) },
      { t: T('no'), f: () => {} }
    ], e.key);
    return;
  }
  if (id === 'nest' && a.step === 3) {
    UI.dialog(NM({ ru: e.name[0], en: e.name[1] }), arcLine('arc_nest_return', g), [{ t: T('close'), f: () => arcFinish('nest') }], e.key);
    return;
  }
  UI.dialog(NM({ ru: e.name[0], en: e.name[1] }), arcLine('arc_' + id + '_wait', g), [{ t: T('close'), f: () => {} }], e.key);
}

function arcTalkCaptive(e) {
  const a = G.arcs.rescue;
  if (!a || a.done) { UI.toast(T('arc_rescue_after'), 'gold'); return; }
  if (a.step === 1) { UI.toast(T('arc_rescue_locked'), ''); ev && ev('deny'); return; }
  if (a.step === 2) {
    UI.dialog(NM({ ru: e.name[0], en: e.name[1] }), arcLine('arc_rescue_free', e.gender), [{ t: T('close'), f: () => {
      e.bound = 0; e.wander = 16;
      arcFinish('rescue');
    } }], e.key);
  }
}

function genPartChance() {
  const a = G.arcs && G.arcs.gen;
  if (!a || a.done || a.step !== 1 || invCount('genpart') >= 3) return 0;
  return 0.5;
}

function arcTick(dt) {
  if (!G.started || G.dead) return;
  arcsInit();
  if (G.scene === WORLD) arcEnsureWorld();
  const p = G.player; if (!p) return;

  // escort follow + ambush + arrival
  const es = G.arcs.escort;
  if (es && !es.done && es.step === 1) {
    const e = G.ents.find(x => x.id === 'arcn_escort' && !x.dead);
    if (!e) { es.step = 0; es.fail = (es.fail || 0) + 1; UI.toast(T('arc_escort_lost'), 'red'); UI.refresh(); return; }
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d > 36) {
      const k = Math.min(1, d / 80);
      const sp = 58 * k * dt;
      const dx = p.x - e.x, dy = p.y - e.y, len = Math.hypot(dx, dy) || 1;
      if (typeof moveEnt === 'function') moveEnt(e, dx / len * sp, dy / len * sp);
      else { e.x += dx / len * sp; e.y += dy / len * sp; }
      if (typeof faceTo === 'function') faceTo(e, dx, dy);
      e.anim = 'walk';
    } else e.anim = 'idle';
    if (d > 420) { e._away = (e._away || 0) + dt; if (e._away > 8) { UI.toast(T('arc_escort_far'), 'red'); e._away = 0; } } else e._away = 0;
    if (!es.ambush && es.dest && Math.hypot(p.x - (es.startX || p.x), p.y - (es.startY || p.y)) > 220) {
      es.ambush = 1; es.startX = es.startX || p.x; es.startY = es.startY || p.y;
      for (let i = 0; i < 2; i++) {
        const a = Math.random() * TAU, x = p.x + Math.cos(a) * 140, y = p.y + Math.sin(a) * 110;
        const m = spawnEnt({ key: 'wolf', x, y, kind: 'enemy', wander: 0, id: 'arcesc_w' + i });
        if (m) { m.aggroed = true; m.state = 'chase'; }
      }
      UI.toast(T('arc_escort_ambush'), 'red');
    }
    if (!es.startX) { es.startX = p.x; es.startY = p.y; }
    if (es.dest && Math.hypot(p.x - es.dest.x, p.y - es.dest.y) < 90 && d < 80) arcFinish('escort');
  }

  // generator parts collected
  const gn = G.arcs.gen;
  if (gn && !gn.done && gn.step === 1 && invCount('genpart') >= 3) {
    gn.step = 2;
    arcPlaceMark('gen', G.arcs.pos.gen, 'arcGenFix');
    ev && ev('quest');
    UI.toast('🔧 ' + T('arc_gen_got'), 'gold');
    UI.refresh(); saveSoon();
  }

  // nest: all mobs dead → smash core
  const ns = G.arcs.nest;
  if (ns && !ns.done && ns.step === 1) {
    const left = (G.ents || []).filter(e => e.nest && !e.dead);
    if (!left.length && (G.frame % 30 === 0)) {
      // stay on step 1 until the player is near, then allow core
      ns.cleared = 1;
      if (G.arcs.pos.nest && Math.hypot(p.x - G.arcs.pos.nest.x, p.y - G.arcs.pos.nest.y) < 200) {
        ns.step = 2;
        UI.toast(T('arc_nest_core'), 'gold');
        UI.refresh();
      }
    }
  }
}

function arcInteractMark(it) {
  const id = it && (it.arc || (it.id && String(it.id).replace('arcm_', '')));
  if (id === 'gen') {
    const a = G.arcs.gen;
    if (!a || a.done) { UI.toast(T('arc_gen_after'), 'gold'); return; }
    if (a.step !== 2) { UI.toast(T('arc_gen_need'), ''); ev && ev('deny'); return; }
    if (invCount('genpart') < 3) { UI.toast(T('arc_gen_need'), ''); return; }
    invTake('genpart', 3);
    ev && ev('quest');
    G.shake = 0.25;
    arcFinish('gen');
    return;
  }
  if (id === 'nest') {
    const a = G.arcs.nest;
    if (!a || a.done) return;
    if (a.step < 2) { UI.toast(T('arc_nest_wait'), ''); ev && ev('deny'); return; }
    ev && ev('slam', it.x, it.y);
    G.shake = 0.4;
    a.step = 3;
    arcHideMark('nest');
    UI.toast(T('arc_nest_smashed'), 'gold');
    UI.refresh(); saveSoon();
    return;
  }
  if (id === 'rescue') {
    const a = G.arcs.rescue;
    if (!a || a.done) return;
    const guards = (G.ents || []).filter(e => String(e.id || '').indexOf('arcres_') === 0 && !e.dead);
    if (guards.length) { UI.toast(T('arc_rescue_guards'), 'red'); ev && ev('deny'); return; }
    a.step = 2;
    const cap = G.ents.find(e => e.id === 'arcn_captive');
    if (cap) arcTalkCaptive(cap);
    else arcFinish('rescue');
  }
}

function arcLi() {
  arcsInit();
  let h = '';
  for (const id of ARC_IDS) {
    const a = G.arcs[id];
    if (!a || a.done || a.step <= 0) continue;
    let pr = '';
    if (id === 'gen' && a.step === 1) pr = Math.min(invCount('genpart'), 3) + '/3';
    if (id === 'nest' && a.step === 1) {
      const n = (G.ents || []).filter(e => e.nest && !e.dead).length;
      pr = n ? String(n) : '';
    }
    h += '<li class="story"><span class="cb">📋</span><span>' + T('arc_' + id + '_obj' + (a.step || 1)) + '</span><span class="pr">' + pr + '</span></li>';
  }
  return h;
}

function arcCard() {
  arcsInit();
  return ARC_IDS.map(id => {
    const a = G.arcs[id];
    const done = a && a.done, cur = a && !a.done && a.step > 0;
    const st = done ? '✔' : (cur ? '▸ ' + T('arc_' + id + '_obj' + (a.step || 1)) : T('arc_' + id + '_title'));
    return '<div class="q story"><div class="qi">📋</div><div class="qt"><b>' + T('arc_' + id + '_title') + (done ? ' ✔' : '') + '</b><small>' + st + '</small></div><div class="rw">' + (done ? T('doneq') : (ARC_REWARD[id] + ' ¢')) + '</div></div>';
  }).join('');
}

function arcTarget() {
  arcsInit();
  const p = G.player; if (!p) return null;
  const es = G.arcs.escort;
  if (es && !es.done && es.step === 1 && es.dest) return { x: es.dest.x, y: es.dest.y, story: 1 };
  const gn = G.arcs.gen;
  if (gn && !gn.done && gn.step === 1 && G.arcs.pos && G.arcs.pos.gparts) {
    const parts = (G.ents || []).filter(e => e.kind === 'drop' && e.item === 'genpart');
    let best = null, bd = 1e9;
    for (const e of parts) { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
    if (!best) for (const pt of G.arcs.pos.gparts) {
      const id = 'arcgp_' + G.arcs.pos.gparts.indexOf(pt);
      if (G.picked && G.picked[id]) continue;
      const d = Math.hypot(pt.x - p.x, pt.y - p.y); if (d < bd) { bd = d; best = pt; }
    }
    if (best) return { x: best.x, y: best.y, story: 1 };
  }
  if (gn && !gn.done && gn.step === 2 && G.arcs.pos && G.arcs.pos.gen) return { x: G.arcs.pos.gen.x, y: G.arcs.pos.gen.y, story: 1 };
  const ns = G.arcs.nest;
  if (ns && !ns.done && ns.step >= 1 && ns.step <= 2 && G.arcs.pos && G.arcs.pos.nest) return { x: G.arcs.pos.nest.x, y: G.arcs.pos.nest.y, story: 1 };
  if (ns && !ns.done && ns.step === 3) {
    const g = G.ents.find(e => e.id === 'arcn_nest');
    if (g) return { x: g.x, y: g.y, story: 1 };
    if (G.arcs.pos.nestGiver) return { x: G.arcs.pos.nestGiver.x, y: G.arcs.pos.nestGiver.y, story: 1 };
  }
  const rs = G.arcs.rescue;
  if (rs && !rs.done && rs.step >= 1 && G.arcs.pos && G.arcs.pos.rescue) return { x: G.arcs.pos.rescue.x, y: G.arcs.pos.rescue.y, story: 1 };
  // unused givers: point at the nearest not-started arc if the main story is done
  if (G.story && G.story.step >= 5) {
    let best = null, bd = 1e9;
    for (const id of ARC_IDS) {
      const a = G.arcs[id]; if (!a || a.done || a.step > 0) continue;
      const e = G.ents.find(x => x.id === 'arcn_' + id);
      const pos = e ? { x: e.x, y: e.y } : (G.arcs.pos && (G.arcs.pos[id] || G.arcs.pos[id + 'Giver']));
      if (!pos) continue;
      const d = Math.hypot(pos.x - p.x, pos.y - p.y);
      if (d < bd) { bd = d; best = { x: pos.x, y: pos.y, story: 1 }; }
    }
    return best;
  }
  return null;
}

function applyTestzoneArcs() {
  if (typeof TESTZONE === 'undefined' || !TESTZONE) return;
  arcsInit();
  const m = /[?&]arc=([a-z]+)/.exec(location.search);
  const id = m && m[1];
  const st = /[?&]arcstep=(\d+)/.exec(location.search);
  const step = st ? (+st[1] || 0) : 0;
  const p = G.player, spawn = WG && WG.spawn ? { x: WG.spawn[0], y: WG.spawn[1] } : (p ? { x: p.x, y: p.y } : null);
  if (!spawn) return;
  // place givers in a row next to the test pad / spawn
  const base = { x: spawn.x + 80, y: spawn.y + 160 };
  if (!G.arcs.pos) G.arcs.pos = {};
  G.arcs.pos.escort = { x: base.x, y: base.y };
  G.arcs.pos.genGiver = { x: base.x + 50, y: base.y };
  G.arcs.pos.nestGiver = { x: base.x + 100, y: base.y };
  G.arcs.pos.rescueGiver = { x: base.x + 150, y: base.y };
  G.arcs.pos.gen = { x: spawn.x + 260, y: spawn.y + 220 };
  G.arcs.pos.nest = { x: spawn.x + 320, y: spawn.y + 80 };
  G.arcs.pos.rescue = { x: spawn.x + 80, y: spawn.y + 260 };
  if (typeof clearGround === 'function') {
    clearGround(base.x + 80, base.y, 200, 40);
    clearGround(G.arcs.pos.gen.x, G.arcs.pos.gen.y, 40, 40);
    clearGround(G.arcs.pos.nest.x, G.arcs.pos.nest.y, 50, 50);
    clearGround(G.arcs.pos.rescue.x, G.arcs.pos.rescue.y, 50, 50);
  }
  arcEnsureWorld();
  if (id && ARC_IDS.indexOf(id) >= 0) {
    if (step <= 0) { /* givers only */ }
    else {
      G.arcs[id].step = 0; G.arcs[id].done = 0;
      arcStart(id);
      if (id === 'gen' && step >= 2) { while (invCount('genpart') < 3) invAdd('genpart', 1); G.arcs.gen.step = 2; arcPlaceMark('gen', G.arcs.pos.gen, 'arcGenFix'); }
      if (id === 'nest' && step >= 2) { (G.ents || []).filter(e => e.nest).forEach(e => { e.dead = true; e.hp = 0; }); G.arcs.nest.step = 2; }
      if (id === 'rescue' && step >= 2) { (G.ents || []).filter(e => String(e.id || '').indexOf('arcres_') === 0).forEach(e => { e.dead = true; e.hp = 0; }); G.arcs.rescue.step = 2; }
      if (p) { p.x = G.arcs.pos[id === 'gen' ? 'gen' : id === 'nest' ? 'nest' : id === 'rescue' ? 'rescue' : 'escort'].x; p.y = G.arcs.pos[id === 'gen' ? 'gen' : id === 'nest' ? 'nest' : id === 'rescue' ? 'rescue' : 'escort'].y + 30; G.camSnap = 1; }
    }
  }
}

(function wrapArcs() {
  if (typeof storyLi === 'function') {
    const _l = storyLi;
    storyLi = function () { return _l() + arcLi(); };
  }
  if (typeof storyCard === 'function') {
    const _c = storyCard;
    storyCard = function () { return _c() + arcCard(); };
  }
  if (typeof questTarget === 'function') {
    const _t = questTarget;
    questTarget = function () { return _t() || arcTarget(); };
  }
  if (typeof interact === 'function') {
    const _i = interact;
    interact = function () {
      if (G.dead) return _i();
      const it = nearestInteract && nearestInteract();
      if (it && it.k === 'arc') { arcTalk(it.e); return; }
      if (it && it.k === 'captive') { arcTalkCaptive(it.e); return; }
      if (it && it.k === 'arcmark') { arcInteractMark(it); return; }
      return _i();
    };
  }
  if (typeof nearestInteract === 'function') {
    const _n = nearestInteract;
    nearestInteract = function () {
      const it = _n();
      if (it && it.e && it.e.talk === 'arc') { it.k = 'arc'; it.lab = 'talk'; }
      if (it && it.e && it.e.talk === 'captive') { it.k = 'captive'; it.lab = it.e.bound ? 'arcCage' : 'talk'; }
      if (it && it.k === 'arcmark') {
        it.lab = it.lab || (it.arc === 'gen' ? 'arcGenFix' : it.arc === 'nest' ? 'arcNestCore' : 'arcCage');
      }
      return it;
    };
  }
  if (typeof bootStage2 === 'function') {
    const _b = bootStage2;
    bootStage2 = function () {
      _b();
      if (typeof TESTZONE !== 'undefined' && TESTZONE) applyTestzoneArcs();
      else if (typeof setTimeout0 === 'function') setTimeout0(0.25, () => { if (WG && WG.spawn) arcEnsureWorld(); });
    };
  }
  if (typeof snapshot === 'function') {
    const _s = snapshot, _a = applySave, _ng = typeof newGame === 'function' ? newGame : null;
    snapshot = function () {
      const s = _s();
      s.arcs = G.arcs ? JSON.parse(JSON.stringify(G.arcs)) : undefined;
      return s;
    };
    applySave = function (s) {
      const saved = s && s.arcs;
      _a(s);
      G.arcs = saved || G.arcs || {};
      arcsInit();
      if (saved && saved.pos) G.arcs.pos = saved.pos;
    };
    if (_ng) newGame = function (seed) {
      _ng(seed);
      G.arcs = {};
      arcsInit();
    };
  }
})();

(function hookArcBoot() {
  const boot = () => {
    arcsInit();
    if (typeof TESTZONE !== 'undefined' && TESTZONE) applyTestzoneArcs();
    else setTimeout0(0.4, () => { if (G.started || (G.player && WG && WG.spawn)) arcEnsureWorld(); });
  };
  if (typeof setTimeout0 === 'function') setTimeout0(0.2, boot);
  else setTimeout(boot, 200);
})();

(function hookArcTick() {
  if (typeof update !== 'function') return;
  const _u = update;
  update = function (dt, inp) {
    _u(dt, inp);
    if (!G.minigame && G.started && !G.paused) arcTick(dt);
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ARC_IDS, arcsInit, arcStart, arcFinish, arcTick, applyTestzoneArcs, genPartChance };
}
