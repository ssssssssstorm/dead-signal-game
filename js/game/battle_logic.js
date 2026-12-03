'use strict';
// ===== Stage 3c: Heroes-style turn battle (pure rules + AI, browser + node) =====
const BattleLogic = (() => {
  const COLS = 11, ROWS = 7;
  const MAX_TURNS = 240;

  function rand(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function pick(r, arr) { return arr[(r() * arr.length) | 0]; }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }

  function inGrid(q, r) { return q >= 0 && r >= 0 && q < COLS && r < ROWS; }
  function oddqToCube(q, r) {
    const x = q, z = r - (q - (q & 1)) / 2, y = -x - z;
    return { x, y, z };
  }
  function hexDist(q1, r1, q2, r2) {
    const a = oddqToCube(q1, r1), b = oddqToCube(q2, r2);
    return (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.z - b.z)) / 2;
  }
  function neighbors(q, r) {
    const odd = q & 1;
    const d = odd
      ? [[1, 0], [1, 1], [-1, 0], [-1, 1], [0, -1], [0, 1]]
      : [[1, -1], [1, 0], [-1, -1], [-1, 0], [0, -1], [0, 1]];
    const out = [];
    for (const [dq, dr] of d) {
      const nq = q + dq, nr = r + dr;
      if (inGrid(nq, nr)) out.push({ q: nq, r: nr });
    }
    return out;
  }

  const ALLY = [
    { kind: 'ace',   key: 'btAlly0', hp: 28, atk: 9,  def: 1, init: 15, move: 4, range: 1 },
    { kind: 'two',   key: 'btAlly1', hp: 22, atk: 8,  def: 1, init: 12, move: 3, range: 4 },
    { kind: 'three', key: 'btAlly2', hp: 40, atk: 9,  def: 5, init: 8,  move: 2, range: 1 },
    { kind: 'jack',  key: 'btAlly3', hp: 32, atk: 12, def: 2, init: 14, move: 5, range: 1 },
    { kind: 'queen', key: 'btAlly4', hp: 20, atk: 15, def: 1, init: 13, move: 3, range: 5 },
    { kind: 'king',  key: 'btAlly5', hp: 44, atk: 13, def: 5, init: 10, move: 3, range: 1 }
  ];
  const HERO = { kind: 'hero', key: 'btHero', hp: 72, atk: 14, def: 4, init: 18, move: 4, range: 1 };
  const ENEMY = [
    { kind: 'raider',  key: 'btEn0', hp: 22, atk: 7,  def: 1, init: 11, move: 4, range: 1 },
    { kind: 'shooter', key: 'btEn1', hp: 16, atk: 6,  def: 0, init: 10, move: 3, range: 4 },
    { kind: 'brute',   key: 'btEn2', hp: 32, atk: 9,  def: 3, init: 7,  move: 2, range: 1 },
    { kind: 'mutant',  key: 'btEn3', hp: 26, atk: 8,  def: 2, init: 9,  move: 3, range: 1 },
    { kind: 'hound',   key: 'btEn4', hp: 14, atk: 6,  def: 0, init: 16, move: 5, range: 1 },
    { kind: 'sniper',  key: 'btEn5', hp: 14, atk: 9,  def: 0, init: 8,  move: 2, range: 5 },
    { kind: 'leader',  key: 'btEn6', hp: 30, atk: 10, def: 3, init: 12, move: 3, range: 1 }
  ];
  const P_SLOTS = [[0, 3], [0, 1], [0, 5], [1, 2], [1, 4], [1, 0], [1, 6]];
  const E_SLOTS = [[10, 3], [10, 1], [10, 5], [9, 2], [9, 4], [9, 0], [9, 6]];

  // fewer than MIN_ALLIES allies: the enemy host is far beyond a lone group — the fight cannot be won (motive to find the ally cards)
  const MIN_ALLIES = 4;
  function scaleOf(nAllies) {
    const a = Math.max(0, Math.min(6, nAllies | 0));
    if (a < MIN_ALLIES) return { hp: 2.4, atk: 1.8 };
    return { hp: 0.46 + a * 0.09, atk: 0.44 + a * 0.09 };
  }

  function mkUnit(id, side, def, q, r, mul) {
    const hp = Math.max(8, Math.round(def.hp * (mul && mul.hp || 1)));
    const atk = Math.max(2, Math.round(def.atk * (mul && mul.atk || 1)));
    return {
      id, side, kind: def.kind, key: def.key,
      hp, maxHp: hp, atk, def: def.def, init: def.init,
      move: def.move, range: def.range, q, r,
      dead: 0, waited: 0, defending: 0
    };
  }

  function living(st, side) {
    return st.units.filter(u => !u.dead && (side == null || u.side === side));
  }
  function at(st, q, r) { return st.units.find(u => !u.dead && u.q === q && u.r === r) || null; }
  function byId(st, id) { return st.units.find(u => u.id === id); }

  function rebuildQueue(st) {
    const units = living(st).slice().sort((a, b) => (b.init - a.init) || (a.id - b.id));
    st.queue = units.map(u => u.id);
    st.qi = 0;
    st.round = (st.round || 0) + 1;
    for (const u of st.units) u.waited = 0;
  }
  function current(st) {
    while (st.qi < st.queue.length) {
      const u = byId(st, st.queue[st.qi]);
      if (u && !u.dead) return u;
      st.qi++;
    }
    return null;
  }
  function endTurn(st) {
    st.phase = 'move';
    st.moved = 0;
    st.qi++;
    if (!current(st)) rebuildQueue(st);
    checkEnd(st);
  }
  function checkEnd(st) {
    if (st.over) return st;
    const p = living(st, 0).length, e = living(st, 1).length;
    if (!p) { st.over = 1; st.result = 'loss'; }
    else if (!e) { st.over = 1; st.result = 'win'; }
    else if ((st.acts || 0) > MAX_TURNS) { st.over = 1; st.result = 'loss'; st.stuck = 1; }
    return st;
  }

  function start(opt) {
    const o = opt || {};
    const seed = o.seed || 1;
    const allies = Array.isArray(o.allies) ? o.allies.slice() : [];
    const nAllies = allies.length;
    const sc = scaleOf(nAllies);
    const units = [];
    let id = 1;
    units.push(mkUnit(id++, 0, HERO, P_SLOTS[0][0], P_SLOTS[0][1], { hp: 1, atk: 1 }));
    allies.forEach((cid, i) => {
      const def = ALLY[cid] || ALLY[0];
      const sl = P_SLOTS[i + 1] || P_SLOTS[P_SLOTS.length - 1];
      units.push(mkUnit(id++, 0, def, sl[0], sl[1], { hp: 1, atk: 1 }));
    });
    ENEMY.forEach((def, i) => {
      const sl = E_SLOTS[i];
      units.push(mkUnit(id++, 1, def, sl[0], sl[1], sc));
    });
    const st = {
      kind: 'battle', seed, allies: allies.slice(), nAllies,
      units, queue: [], qi: 0, phase: 'move', moved: 0,
      round: 0, acts: 0, over: 0, result: null, stuck: 0
    };
    rebuildQueue(st);
    return st;
  }

  function reach(st, u) {
    const cap = st.phase === 'act' || st.moved ? 0 : u.move;
    const seen = {}, out = [];
    const q = [{ q: u.q, r: u.r, d: 0 }];
    seen[u.q + ',' + u.r] = 0;
    while (q.length) {
      const c = q.shift();
      out.push(c);
      if (c.d >= cap) continue;
      for (const n of neighbors(c.q, c.r)) {
        const k = n.q + ',' + n.r;
        if (seen[k] != null) continue;
        const occ = at(st, n.q, n.r);
        if (occ && occ.id !== u.id) continue;
        seen[k] = c.d + 1;
        q.push({ q: n.q, r: n.r, d: c.d + 1 });
      }
    }
    return out;
  }

  function canAttack(st, u, t) {
    if (!t || t.dead || t.side === u.side) return 0;
    return hexDist(u.q, u.r, t.q, t.r) <= u.range;
  }

  function targetsFrom(st, u, q, r) {
    const oq = u.q, or = u.r;
    u.q = q; u.r = r;
    const ts = living(st, 1 - u.side).filter(t => hexDist(q, r, t.q, t.r) <= u.range);
    u.q = oq; u.r = or;
    return ts;
  }

  function dmgOf(u, t, rng) {
    let def = t.def + (t.defending ? 3 : 0);
    let d = Math.max(1, u.atk - Math.floor(def * 0.5));
    if (rng) d = Math.max(1, Math.round(d * (0.9 + rng() * 0.2)));
    return d;
  }

  function legal(st) {
    if (st.over) return [];
    const u = current(st);
    if (!u) return [];
    const out = [];
    if (st.phase === 'move' && !st.moved) {
      for (const c of reach(st, u)) {
        if (c.q === u.q && c.r === u.r) continue;
        out.push({ t: 'move', id: u.id, q: c.q, r: c.r });
      }
      for (const t of living(st, 1 - u.side)) if (canAttack(st, u, t)) out.push({ t: 'attack', id: u.id, tid: t.id });
      if (!u.waited) out.push({ t: 'wait', id: u.id });
      out.push({ t: 'defend', id: u.id });
      out.push({ t: 'skip', id: u.id });
    } else {
      for (const t of living(st, 1 - u.side)) if (canAttack(st, u, t)) out.push({ t: 'attack', id: u.id, tid: t.id });
      if (!u.waited) out.push({ t: 'wait', id: u.id });
      out.push({ t: 'defend', id: u.id });
      out.push({ t: 'skip', id: u.id });
    }
    return out;
  }

  function apply(st, mv, seed) {
    if (st.over || !mv) return { evs: [] };
    const u = byId(st, mv.id);
    if (!u || u.dead || current(st) !== u) return { evs: [] };
    const evs = [];
    const rng = rand((seed || st.seed || 1) + (st.acts || 0) * 17 + (mv.tid || 0) * 3);
    st.acts = (st.acts || 0) + 1;
    if (mv.t === 'move') {
      if (st.phase !== 'move' || st.moved) return { evs: [] };
      const ok = reach(st, u).some(c => c.q === mv.q && c.r === mv.r);
      if (!ok || at(st, mv.q, mv.r)) return { evs: [] };
      evs.push({ t: 'move', id: u.id, q0: u.q, r0: u.r, q: mv.q, r: mv.r });
      u.q = mv.q; u.r = mv.r;
      st.moved = 1;
      st.phase = 'act';
      return { evs };
    }
    if (mv.t === 'attack') {
      const t = byId(st, mv.tid);
      if (!canAttack(st, u, t)) return { evs: [] };
      const d = dmgOf(u, t, rng);
      t.hp -= d;
      evs.push({ t: 'dmg', id: t.id, src: u.id, n: d, q: t.q, r: t.r });
      if (t.hp <= 0) { t.hp = 0; t.dead = 1; evs.push({ t: 'dead', id: t.id, q: t.q, r: t.r }); }
      endTurn(st);
      return { evs };
    }
    if (mv.t === 'wait') {
      if (u.waited) return { evs: [] };
      u.waited = 1;
      const rest = st.queue.slice(st.qi + 1);
      st.queue = st.queue.slice(0, st.qi).concat(rest, [u.id]);
      // stay on qi but current is now the next; we sliced qi out? 
      // queue was [.. current, ...rest]. Remove current at qi, append to end, do not increment qi (next is now at qi).
      st.queue.splice(st.qi, 1); // careful: we already rebuilt above incorrectly
      // Reset: reconstruct properly
      // Let me just do it cleanly below — the lines above are messy. We'll re-apply cleanly.
    }
    // Clean wait/defend/skip below
    return applyRest(st, mv, evs, u);
  }

  function applyRest(st, mv, evs, u) {
    // If wait was partially applied, fix queue once.
    if (mv.t === 'wait') {
      // Reconstruct queue from pre-wait if we already mutated. Safer: unique path from entry.
    }
    return { evs };
  }

  // Replace apply with a clean version (the one above is split awkwardly).
  // The IIFE will use the second apply? No, the first is already declared.
  // I'll overwrite by defining applyClean and exporting that instead.
  function applyClean(st, mv, seed) {
    if (st.over || !mv) return { evs: [] };
    const u = byId(st, mv.id);
    if (!u || u.dead) return { evs: [] };
    const cur = current(st);
    if (cur !== u) return { evs: [] };
    const evs = [];
    const rng = rand((seed || st.seed || 1) + (st.acts || 0) * 17 + (mv.tid || 0) * 3);
    if (mv.t === 'move') {
      if (st.phase !== 'move' || st.moved) return { evs: [] };
      if (!reach(st, u).some(c => c.q === mv.q && c.r === mv.r)) return { evs: [] };
      if (at(st, mv.q, mv.r) && at(st, mv.q, mv.r).id !== u.id) return { evs: [] };
      evs.push({ t: 'move', id: u.id, q0: u.q, r0: u.r, q: mv.q, r: mv.r });
      u.q = mv.q; u.r = mv.r;
      st.moved = 1;
      st.phase = 'act';
      st.acts = (st.acts || 0) + 1;
      return { evs };
    }
    st.acts = (st.acts || 0) + 1;
    if (mv.t === 'attack') {
      const t = byId(st, mv.tid);
      if (!canAttack(st, u, t)) return { evs: [] };
      const d = dmgOf(u, t, rng);
      t.hp -= d;
      evs.push({ t: 'dmg', id: t.id, src: u.id, n: d, q: t.q, r: t.r });
      if (t.hp <= 0) { t.hp = 0; t.dead = 1; evs.push({ t: 'dead', id: t.id, q: t.q, r: t.r }); }
      u.defending = 0;
      endTurn(st);
      return { evs };
    }
    if (mv.t === 'wait') {
      if (u.waited) return { evs: [] };
      u.waited = 1;
      evs.push({ t: 'wait', id: u.id });
      const id = u.id;
      st.queue.splice(st.qi, 1);
      st.queue.push(id);
      st.phase = 'move';
      st.moved = 0;
      // qi now points at the next unit (former qi+1 shifted left)
      if (!current(st)) rebuildQueue(st);
      checkEnd(st);
      return { evs };
    }
    if (mv.t === 'defend') {
      u.defending = 1;
      evs.push({ t: 'defend', id: u.id });
      endTurn(st);
      return { evs };
    }
    if (mv.t === 'skip') {
      u.defending = 0;
      evs.push({ t: 'skip', id: u.id });
      endTurn(st);
      return { evs };
    }
    return { evs: [] };
  }

  function scoreAttack(u, t) {
    let s = dmgOf(u, t) * 3;
    if (t.hp <= dmgOf(u, t)) s += 40;
    s += Math.max(0, 20 - t.hp);
    if (t.kind === 'hero') s += 8;
    if (t.kind === 'leader') s += 4;
    return s;
  }

  function ai(st, seed) {
    const u = current(st);
    if (!u || st.over) return null;
    const legalMoves = legal(st);
    if (!legalMoves.length) return { t: 'skip', id: u.id };
    const attacks = legalMoves.filter(m => m.t === 'attack');
    if (attacks.length) {
      let best = attacks[0], bs = -1e9;
      for (const m of attacks) {
        const t = byId(st, m.tid);
        const s = scoreAttack(u, t);
        if (s > bs) { bs = s; best = m; }
      }
      return best;
    }
    if (st.phase === 'move' && !st.moved) {
      const foes = living(st, 1 - u.side);
      if (!foes.length) return { t: 'skip', id: u.id };
      const moves = legalMoves.filter(m => m.t === 'move');
      // Prefer a tile from which we can attack (especially for ranged: keep distance)
      let best = null, bs = -1e9;
      const consider = [{ q: u.q, r: u.r }].concat(moves);
      for (const m of consider) {
        const q = m.q, r = m.r;
        const ts = targetsFrom(st, u, q, r);
        let s = 0;
        if (ts.length) {
          s += 80 + Math.max.apply(null, ts.map(t => scoreAttack(u, t)));
          // ranged: bonus for being exactly at range, not adjacent if range > 1
          if (u.range > 1) {
            const near = Math.min.apply(null, ts.map(t => hexDist(q, r, t.q, t.r)));
            if (near > 1) s += 12;
          }
        } else {
          const d = Math.min.apply(null, foes.map(t => hexDist(q, r, t.q, t.r)));
          const want = u.range > 1 ? u.range : 1;
          s = 40 - Math.abs(d - want) * 8 - d * 2;
        }
        // slight bias to stay put if already good
        if (q === u.q && r === u.r) s += 1;
        if (s > bs) { bs = s; best = m; }
      }
      if (best && (best.q !== u.q || best.r !== u.r) && best.t !== 'attack') return { t: 'move', id: u.id, q: best.q, r: best.r };
      if (best && best.t === 'move') return best;
    }
    // no attack possible after move
    if (u.hp <= u.maxHp * 0.35 && legalMoves.some(m => m.t === 'defend')) return { t: 'defend', id: u.id };
    return legalMoves.find(m => m.t === 'skip') || legalMoves[0];
  }

  function status(st) {
    checkEnd(st);
    return { over: !!st.over, result: st.result, stuck: !!st.stuck, round: st.round, acts: st.acts };
  }

  // Auto-play one full action for the current unit (move then attack if useful)
  function step(st, seed) {
    if (st.over) return { evs: [], done: 1 };
    const evs = [];
    // at most move + attack
    for (let k = 0; k < 2; k++) {
      if (st.over) break;
      const beforeQi = st.qi, beforeRound = st.round, uid = current(st) && current(st).id;
      const mv = ai(st, (seed || 1) + st.acts * 13 + k);
      if (!mv) break;
      const r = applyClean(st, mv, seed);
      if (r && r.evs) evs.push.apply(evs, r.evs);
      if (st.over) break;
      if (st.qi !== beforeQi || st.round !== beforeRound || !current(st) || current(st).id !== uid) break;
    }
    return { evs, done: st.over ? 1 : 0 };
  }

  function play(st, seed, maxActs) {
    const cap = maxActs || 800;
    let n = 0, evN = 0;
    while (!st.over && n < cap) {
      const r = step(st, (seed || 1) + n);
      evN += (r.evs && r.evs.length) || 0;
      n++;
      if (r.done) break;
    }
    if (!st.over) { st.over = 1; st.result = 'loss'; st.stuck = 1; }
    return { result: st.result, stuck: !!st.stuck, acts: st.acts, rounds: st.round, steps: n };
  }

  return {
    COLS, ROWS, ALLY, HERO, ENEMY, scaleOf, MIN_ALLIES,
    start, legal, apply: applyClean, status, ai, step, play,
    living, current, reach, canAttack, hexDist, neighbors, inGrid, at, byId, dmgOf, clone
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BattleLogic;
