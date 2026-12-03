'use strict';
// ===== Pure board-game rules + AIs (browser + node). Player is always side 0. =====
const BGLogic = (() => {
  function rand(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function pick(r, arr) { return arr[(r() * arr.length) | 0]; }
  function clone(s) { return JSON.parse(JSON.stringify(s)); }
  function shuffle(r, a) { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; const t = x[i]; x[i] = x[j]; x[j] = t; } return x; }

  const GAMES = {};

  // =====================================================================
  // Russian draughts
  // =====================================================================
  const CD = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  function ckOn(r, c) { return r >= 0 && c >= 0 && r < 8 && c < 8; }
  function ckEnemy(v, side) { return v && ((v > 0) !== (side > 0)); }
  function ckProm(v, r) { if (v === 1 && r === 0) return 2; if (v === -1 && r === 7) return -2; return v; }
  function ckCaptFrom(b, r, c, v, ban) {
    const king = Math.abs(v) === 2, out = [];
    for (const [dr, dc] of CD) {
      if (!king) {
        const jr = r + dr, jc = c + dc, lr = r + 2 * dr, lc = c + 2 * dc;
        if (!ckOn(jr, jc) || !ckOn(lr, lc)) continue;
        if (ban[jr + ',' + jc]) continue;
        if (ckEnemy(b[jr][jc], v) && !b[lr][lc]) out.push({ r: lr, c: lc, jr, jc });
      } else {
        let rr = r + dr, cc = c + dc, seen = 0, jr, jc;
        while (ckOn(rr, cc)) {
          if (b[rr][cc]) {
            if (seen || !ckEnemy(b[rr][cc], v) || ban[rr + ',' + cc]) break;
            seen = 1; jr = rr; jc = cc;
          } else if (seen) out.push({ r: rr, c: cc, jr, jc });
          else { /* empties before the piece, keep walking */ }
          if (seen && b[rr][cc] && (rr !== jr || cc !== jc)) break;
          rr += dr; cc += dc;
        }
      }
    }
    return out;
  }
  function ckWalk(b, r, c, v, ban, path, acc) {
    const caps = ckCaptFrom(b, r, c, v, ban);
    if (!caps.length) { if (path.length) acc.push(path); return; }
    let grew = 0;
    for (const mv of caps) {
      const nb = b.map(row => row.slice());
      nb[r][c] = 0;
      const nban = Object.assign({}, ban);
      nban[mv.jr + ',' + mv.jc] = 1;
      let nv = v;
      // Turkish strike: leave the captured piece until the end, so keep it on the board but banned
      // (it still occupies the square so flying kings cannot pass through it)
      nv = ckProm(nv, mv.r);
      nb[mv.r][mv.c] = nv;
      const step = path.concat([mv]);
      const before = acc.length;
      ckWalk(nb, mv.r, mv.c, nv, nban, step, acc);
      if (acc.length === before) acc.push(step);
      grew = 1;
    }
    if (!grew && path.length) acc.push(path);
  }
  function ckAllCapt(b, side) {
    const acc = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = b[r][c];
      if (!v || (v > 0) !== (side > 0)) continue;
      const local = [];
      ckWalk(b, r, c, v, {}, [], local);
      for (const p of local) acc.push({ r, c, path: p });
    }
    return acc;
  }
  function ckQuiet(b, side) {
    const out = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = b[r][c];
      if (!v || (v > 0) !== (side > 0)) continue;
      const king = Math.abs(v) === 2;
      const dirs = king ? CD : (side > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
      for (const [dr, dc] of dirs) {
        if (!king) {
          const rr = r + dr, cc = c + dc;
          if (ckOn(rr, cc) && !b[rr][cc]) out.push({ r, c, path: [{ r: rr, c: cc }] });
        } else {
          let rr = r + dr, cc = c + dc;
          while (ckOn(rr, cc) && !b[rr][cc]) {
            out.push({ r, c, path: [{ r: rr, c: cc }] });
            rr += dr; cc += dc;
          }
        }
      }
    }
    return out;
  }
  function ckLegal(st) {
    const side = st.turn === 0 ? 1 : -1;
    const caps = ckAllCapt(st.b, side);
    return caps.length ? caps : ckQuiet(st.b, side);
  }
  function ckApply(st, mv) {
    const b = st.b.map(row => row.slice());
    const v0 = b[mv.r][mv.c];
    b[mv.r][mv.c] = 0;
    let v = v0;
    const jumped = [];
    for (const step of mv.path) {
      if (step.jr != null) jumped.push([step.jr, step.jc]);
      v = ckProm(v, step.r);
    }
    for (const [jr, jc] of jumped) b[jr][jc] = 0;
    const last = mv.path[mv.path.length - 1];
    b[last.r][last.c] = ckProm(v, last.r);
    const cap = jumped.length > 0;
    st.b = b;
    st.turn = 1 - st.turn;
    st.idle = cap ? 0 : (st.idle || 0) + 1;
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function ckCount(b, side) {
    let n = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] && (b[r][c] > 0) === (side > 0)) n++;
    return n;
  }
  function ckStatus(st) {
    if (st.idle >= 40) return { over: 1, result: 'draw' };
    const side = st.turn === 0 ? 1 : -1;
    if (!ckCount(st.b, side) || !ckLegal(st).length) return { over: 1, result: st.turn === 0 ? 1 : 0 };
    return { over: 0, result: null };
  }
  function ckMat(b) {
    let s = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const v = b[r][c];
      if (!v) continue;
      const k = Math.abs(v) === 2 ? 4 : 1;
      s += (v > 0 ? 1 : -1) * k;
    }
    return s;
  }
  function ckAi(st, rnd, greedy) {
    const moves = ckLegal(st);
    if (!moves.length) return null;
    const side = st.turn;
    let best = [], bestV = -1e9;
    for (const mv of moves) {
      const s2 = ckApply(clone(st), mv);
      let v = ckMat(s2.b);
      if (side === 1) v = -v;
      v += (rnd() - 0.5) * 0.2;
      if (mv.path.some(p => p.jr != null)) v += 0.5;
      if (v > bestV) { bestV = v; best = [mv]; }
      else if (v === bestV) best.push(mv);
    }
    if (!greedy && rnd() < 0.12 && moves.length > 1) return pick(rnd, moves);
    return pick(rnd, best);
  }
  GAMES.bg_checkers = {
    start(seed) {
      const b = Array.from({ length: 8 }, () => Array(8).fill(0));
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) {
        if (r < 3) b[r][c] = -1;
        else if (r > 4) b[r][c] = 1;
      }
      return { kind: 'bg_checkers', b, turn: 0, idle: 0, moves: 0, seed };
    },
    legal: ckLegal, apply: ckApply, status: ckStatus,
    ai: (st, seed) => ckAi(st, rand((seed || 1) + st.moves * 17), 0),
    greedy: (st, seed) => ckAi(st, rand((seed || 1) + st.moves * 17), 1),
    random: (st, seed) => { const m = ckLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 13), m) : null; }
  };

  // =====================================================================
  // Chess
  // =====================================================================
  const CHV = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000, p: -100, n: -320, b: -330, r: -500, q: -900, k: -20000 };
  function chSq(r, c) { return r >= 0 && c >= 0 && r < 8 && c < 8; }
  function chAt(b, r, c) { return chSq(r, c) ? b[r][c] : null; }
  function chWhite(p) { return p && p === p.toUpperCase(); }
  function chSideP(p, side) { return p && (chWhite(p) ? 0 : 1) === side; }
  function chFind(b, ch) {
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] === ch) return [r, c];
    return null;
  }
  function chAttacked(b, r, c, bySide) {
    const dirP = bySide === 0 ? 1 : -1; // pawn already moved from, so attacks from pawn's square toward king: white pawns attack r-1
    // white pawn at r+1,c±1 attacks (r,c)
    const pr = r + (bySide === 0 ? 1 : -1);
    for (const dc of [-1, 1]) {
      const p = chAt(b, pr, c + dc);
      if (p && chSideP(p, bySide) && p.toLowerCase() === 'p') return true;
    }
    for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
      const p = chAt(b, r + dr, c + dc);
      if (p && chSideP(p, bySide) && p.toLowerCase() === 'n') return true;
    }
    for (const [dr, dc] of CD) {
      const p = chAt(b, r + dr, c + dc);
      if (p && chSideP(p, bySide) && p.toLowerCase() === 'k') return true;
    }
    const rays = (dirs, kinds) => {
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (chSq(rr, cc)) {
          const p = b[rr][cc];
          if (p) { if (chSideP(p, bySide) && kinds.indexOf(p.toLowerCase()) >= 0) return true; break; }
          rr += dr; cc += dc;
        }
      }
      return false;
    };
    if (rays(CD, 'bq')) return true;
    if (rays([[-1, 0], [1, 0], [0, -1], [0, 1]], 'rq')) return true;
    return false;
  }
  function chInCheck(b, side) {
    const k = chFind(b, side === 0 ? 'K' : 'k');
    if (!k) return true;
    return chAttacked(b, k[0], k[1], 1 - side);
  }
  function chPush(moves, r, c, rr, cc, p, cap, flags) {
    moves.push({ r, c, r2: rr, c2: cc, p, cap: cap || null, flags: flags || 0 });
  }
  function chRaw(st) {
    const b = st.b, side = st.turn, moves = [];
    const dir = side === 0 ? -1 : 1, promoRow = side === 0 ? 0 : 7, startRow = side === 0 ? 6 : 1;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const p = b[r][c];
      if (!p || !chSideP(p, side)) continue;
      const k = p.toLowerCase();
      if (k === 'p') {
        if (chSq(r + dir, c) && !b[r + dir][c]) {
          if (r + dir === promoRow) for (const pr of (side === 0 ? 'QRBN' : 'qrbn')) chPush(moves, r, c, r + dir, c, p, null, pr);
          else chPush(moves, r, c, r + dir, c, p);
          if (r === startRow && !b[r + 2 * dir][c]) chPush(moves, r, c, r + 2 * dir, c, p, null, 'd');
        }
        for (const dc of [-1, 1]) {
          const rr = r + dir, cc = c + dc;
          if (!chSq(rr, cc)) continue;
          if (b[rr][cc] && !chSideP(b[rr][cc], side)) {
            if (rr === promoRow) for (const pr of (side === 0 ? 'QRBN' : 'qrbn')) chPush(moves, r, c, rr, cc, p, b[rr][cc], pr);
            else chPush(moves, r, c, rr, cc, p, b[rr][cc]);
          } else if (st.ep && st.ep[0] === rr && st.ep[1] === cc) chPush(moves, r, c, rr, cc, p, side === 0 ? 'p' : 'P', 'e');
        }
      } else if (k === 'n') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
          const rr = r + dr, cc = c + dc;
          if (!chSq(rr, cc)) continue;
          if (!b[rr][cc] || !chSideP(b[rr][cc], side)) chPush(moves, r, c, rr, cc, p, b[rr][cc]);
        }
      } else if (k === 'b' || k === 'r' || k === 'q') {
        const dirs = [];
        if (k !== 'r') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
        if (k !== 'b') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
        for (const [dr, dc] of dirs) {
          let rr = r + dr, cc = c + dc;
          while (chSq(rr, cc)) {
            if (!b[rr][cc]) chPush(moves, r, c, rr, cc, p);
            else { if (!chSideP(b[rr][cc], side)) chPush(moves, r, c, rr, cc, p, b[rr][cc]); break; }
            rr += dr; cc += dc;
          }
        }
      } else if (k === 'k') {
        for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) {
          const rr = r + dr, cc = c + dc;
          if (!chSq(rr, cc)) continue;
          if (!b[rr][cc] || !chSideP(b[rr][cc], side)) chPush(moves, r, c, rr, cc, p, b[rr][cc]);
        }
        // castling
        const cr = st.cr || '';
        const home = side === 0 ? 7 : 0;
        if (r === home && c === 4 && !chInCheck(b, side)) {
          const tokK = side === 0 ? 'K' : 'k', tokQ = side === 0 ? 'Q' : 'q';
          if (cr.indexOf(tokK) >= 0 && !b[home][5] && !b[home][6] && !chAttacked(b, home, 5, 1 - side) && !chAttacked(b, home, 6, 1 - side) && b[home][7] && b[home][7].toLowerCase() === 'r')
            chPush(moves, r, c, home, 6, p, null, 'O');
          if (cr.indexOf(tokQ) >= 0 && !b[home][1] && !b[home][2] && !b[home][3] && !chAttacked(b, home, 2, 1 - side) && !chAttacked(b, home, 3, 1 - side) && b[home][0] && b[home][0].toLowerCase() === 'r')
            chPush(moves, r, c, home, 2, p, null, 'o');
        }
      }
    }
    return moves;
  }
  function chApplyBoard(st, mv) {
    const b = st.b.map(row => row.slice());
    let cr = st.cr || '';
    b[mv.r][mv.c] = '';
    let piece = mv.p;
    if (typeof mv.flags === 'string' && 'QRBNqrbn'.indexOf(mv.flags) >= 0) piece = mv.flags;
    if (mv.flags === 'e') b[mv.r][mv.c2] = ''; // captured pawn behind
    if (mv.flags === 'O') { b[mv.r2][7] = ''; b[mv.r2][5] = st.turn === 0 ? 'R' : 'r'; }
    if (mv.flags === 'o') { b[mv.r2][0] = ''; b[mv.r2][3] = st.turn === 0 ? 'R' : 'r'; }
    b[mv.r2][mv.c2] = piece;
    const drop = (ch) => { cr = cr.replace(ch, ''); };
    if (mv.p === 'K') { drop('K'); drop('Q'); }
    if (mv.p === 'k') { drop('k'); drop('q'); }
    if (mv.p === 'R' && mv.r === 7 && mv.c === 0) drop('Q');
    if (mv.p === 'R' && mv.r === 7 && mv.c === 7) drop('K');
    if (mv.p === 'r' && mv.r === 0 && mv.c === 0) drop('q');
    if (mv.p === 'r' && mv.r === 0 && mv.c === 7) drop('k');
    if (mv.cap === 'R' && mv.r2 === 7 && mv.c2 === 0) drop('Q');
    if (mv.cap === 'R' && mv.r2 === 7 && mv.c2 === 7) drop('K');
    if (mv.cap === 'r' && mv.r2 === 0 && mv.c2 === 0) drop('q');
    if (mv.cap === 'r' && mv.r2 === 0 && mv.c2 === 7) drop('k');
    const ep = (mv.flags === 'd') ? [mv.r + (st.turn === 0 ? -1 : 1), mv.c] : null;
    return { b, cr, ep };
  }
  function chLegal(st) {
    const raw = chRaw(st), out = [];
    for (const mv of raw) {
      const n = chApplyBoard(st, mv);
      if (!chInCheck(n.b, st.turn)) out.push(mv);
    }
    return out;
  }
  function chApply(st, mv) {
    const n = chApplyBoard(st, mv);
    st.b = n.b; st.cr = n.cr; st.ep = n.ep;
    st.turn = 1 - st.turn;
    st.idle = (mv.p.toLowerCase() === 'p' || mv.cap) ? 0 : (st.idle || 0) + 1;
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function chMat(b) {
    let s = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c]) s += CHV[b[r][c]] || 0;
    return s;
  }
  function chInsuff(b) {
    const pcs = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] && b[r][c].toLowerCase() !== 'k') pcs.push(b[r][c]);
    if (!pcs.length) return true;
    if (pcs.length === 1 && (pcs[0].toLowerCase() === 'n' || pcs[0].toLowerCase() === 'b')) return true;
    return false;
  }
  function chStatus(st) {
    if (st.idle >= 100) return { over: 1, result: 'draw' };
    if (chInsuff(st.b)) return { over: 1, result: 'draw' };
    const ms = chLegal(st);
    if (ms.length) return { over: 0, result: null };
    if (chInCheck(st.b, st.turn)) return { over: 1, result: st.turn === 0 ? 1 : 0 };
    return { over: 1, result: 'draw' };
  }
  function chSearch(st, depth, rnd) {
    const ms = chLegal(st);
    if (!ms.length) {
      if (chInCheck(st.b, st.turn)) return { v: st.turn === 0 ? -99999 : 99999, mv: null };
      return { v: 0, mv: null };
    }
    if (depth <= 0) return { v: chMat(st.b) / 100, mv: null };
    let best = null, bestV = st.turn === 0 ? -1e9 : 1e9;
    const ranked = [];
    for (const mv of ms) {
      const s2 = chApply(clone(st), mv);
      const rec = chSearch(s2, depth - 1, rnd);
      const v = rec.v;
      ranked.push({ mv, v });
      if (st.turn === 0 ? v > bestV : v < bestV) { bestV = v; best = mv; }
    }
    ranked.sort((a, b) => st.turn === 0 ? b.v - a.v : a.v - b.v);
    if (rnd() < 0.1 && ranked.length > 1) return { v: ranked[1].v, mv: ranked[1].mv };
    return { v: bestV, mv: best };
  }
  GAMES.bg_chess = {
    start() {
      const row = (s) => s.split('');
      const b = [row('rnbqkbnr'), row('pppppppp'), row('........'), row('........'), row('........'), row('........'), row('PPPPPPPP'), row('RNBQKBNR')];
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] === '.') b[r][c] = '';
      return { kind: 'bg_chess', b, turn: 0, cr: 'KQkq', ep: null, idle: 0, moves: 0 };
    },
    legal: chLegal, apply: chApply, status: chStatus,
    ai: (st, seed) => chSearch(st, st.moves > 40 ? 3 : 2, rand((seed || 1) + st.moves * 29)).mv,
    // for the "show a move" hint: two plies of material, then a gentle positional tie-break (centre, development, castling), no randomness
    hint: (st) => {
      const ms = chLegal(st); if (!ms.length) return null;
      const rnd = () => 0.5, me = st.turn; let best = ms[0], bv = -1e9;
      for (const mv of ms) {
        const s2 = chApply(clone(st), mv);
        let v = chSearch(s2, 1, rnd).v; if (me === 1) v = -v;
        const p = String(mv.p || '').toLowerCase(), back = me === 0 ? 6 : 1, home = me === 0 ? 7 : 0;
        v += 0.05 * (3.5 - Math.abs(mv.c2 - 3.5)) + 0.04 * (3.5 - Math.abs(mv.r2 - 3.5));
        if ((p === 'n' || p === 'b') && mv.r === home) v += 0.3;
        if (p === 'p' && (mv.c === 3 || mv.c === 4) && mv.r === back) v += 0.25;
        if (p === 'p' && (mv.c === 0 || mv.c === 7)) v -= 0.12;
        if (p === 'k') v += Math.abs(mv.c2 - mv.c) === 2 ? 0.5 : -0.25;
        if (p === 'q' && st.moves < 12) v -= 0.3;
        if (p === 'r' && st.moves < 12) v -= 0.15;
        if (v > bv) { bv = v; best = mv; }
      }
      return best;
    },
    greedy: (st, seed) => {
      const ms = chLegal(st); if (!ms.length) return null;
      const rnd = rand((seed || 1) + st.moves * 5);
      let best = ms[0], bestV = -1e9;
      for (const mv of ms) {
        const s2 = chApply(clone(st), mv);
        let v = chMat(s2.b); if (st.turn === 1) v = -v;
        v += (rnd() - 0.5);
        if (v > bestV) { bestV = v; best = mv; }
      }
      return best;
    },
    random: (st, seed) => { const m = chLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 7), m) : null; }
  };

  // =====================================================================
  // Tic-tac-toe
  // =====================================================================
  function ttLines(b) {
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    for (const [a, c, d] of L) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    return null;
  }
  function ttLegal(st) { const o = []; if (ttLines(st.b) || st.b.every(Boolean)) return o; for (let i = 0; i < 9; i++) if (!st.b[i]) o.push({ i }); return o; }
  function ttApply(st, mv) { st.b[mv.i] = st.turn === 0 ? 'X' : 'O'; st.turn = 1 - st.turn; st.moves = (st.moves || 0) + 1; return st; }
  function ttStatus(st) {
    const w = ttLines(st.b);
    if (w) return { over: 1, result: w === 'X' ? 0 : 1 };
    if (st.b.every(Boolean)) return { over: 1, result: 'draw' };
    return { over: 0, result: null };
  }
  function ttMinimax(b, turn) {
    const w = ttLines(b);
    if (w) return w === 'X' ? 1 : -1;
    if (b.every(Boolean)) return 0;
    let best = turn === 0 ? -2 : 2;
    for (let i = 0; i < 9; i++) if (!b[i]) {
      b[i] = turn === 0 ? 'X' : 'O';
      const v = ttMinimax(b, 1 - turn);
      b[i] = '';
      if (turn === 0 ? v > best : v < best) best = v;
    }
    return best;
  }
  GAMES.bg_ttt = {
    start() { return { kind: 'bg_ttt', b: Array(9).fill(''), turn: 0, moves: 0 }; },
    legal: ttLegal, apply: ttApply, status: ttStatus,
    ai: (st, seed) => {
      const ms = ttLegal(st); if (!ms.length) return null;
      const rnd = rand((seed || 2) + st.moves * 11);
      if (rnd() < 0.18) return pick(rnd, ms);
      let best = [], bestV = -2;
      for (const mv of ms) {
        const b = st.b.slice(); b[mv.i] = 'O';
        const v = -ttMinimax(b, 0);
        if (v > bestV) { bestV = v; best = [mv]; }
        else if (v === bestV) best.push(mv);
      }
      return pick(rnd, best);
    },
    greedy: (st) => {
      const ms = ttLegal(st); if (!ms.length) return null;
      for (const mv of ms) { const b = st.b.slice(); b[mv.i] = st.turn === 0 ? 'X' : 'O'; if (ttLines(b)) return mv; }
      for (const mv of ms) { const b = st.b.slice(); b[mv.i] = st.turn === 0 ? 'O' : 'X'; if (ttLines(b)) return mv; }
      return ms.find(m => m.i === 4) || ms[0];
    },
    random: (st, seed) => { const m = ttLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 3), m) : null; }
  };

  // =====================================================================
  // Tsu-e-fa (RPS, first to 2)
  // =====================================================================
  const RPS = ['R', 'P', 'S'];
  function rpsBeat(a, b) { if (a === b) return 0; if ((a === 'R' && b === 'S') || (a === 'P' && b === 'R') || (a === 'S' && b === 'P')) return 1; return -1; }
  function rpsLegal() { return RPS.map(c => ({ c })); }
  function rpsApply(st, mv) {
    // mv.c is player's (side to "play" always encodes both? In tests both sides pick via mv.c for the current... 
    // We model a "move" as the current player's throw. When both have thrown this round, resolve.
    st.throws = st.throws || [null, null];
    st.throws[st.turn] = mv.c;
    if (st.throws[0] && st.throws[1]) {
      const k = rpsBeat(st.throws[0], st.throws[1]);
      if (k === 1) st.score[0]++;
      else if (k === -1) st.score[1]++;
      st.hist = (st.hist || []).concat([{ a: st.throws[0], b: st.throws[1], k }]);
      st.throws = [null, null];
    }
    st.turn = 1 - st.turn;
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function rpsStatus(st) {
    if (st.score[0] >= 2) return { over: 1, result: 0 };
    if (st.score[1] >= 2) return { over: 1, result: 1 };
    return { over: 0, result: null };
  }
  GAMES.bg_rps = {
    start() { return { kind: 'bg_rps', score: [0, 0], throws: [null, null], hist: [], turn: 0, moves: 0 }; },
    legal: () => rpsLegal(),
    apply: rpsApply, status: rpsStatus,
    ai: (st, seed) => { const rnd = rand(((seed || 1) * 1664525 + ((st.moves || 0) + 3) * 1013904223 + ((st.hist && st.hist.length) || 0) * 9973) >>> 0 || 1); return { c: pick(rnd, RPS) }; },
    greedy: (st, seed) => GAMES.bg_rps.ai(st, seed),
    random: (st, seed) => GAMES.bg_rps.ai(st, (seed || 1) + 7919)
  };


  // =====================================================================
  // Podkidnoy Durak (36 cards, 2 players)
  // =====================================================================
  const DR = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const DS = ['s', 'h', 'd', 'c'];
  function dRank(c) { return DR.indexOf(c.slice(0, -1)); }
  function dSuit(c) { return c.slice(-1); }
  function dBeats(a, def, trump) {
    const ra = dRank(a), rd = dRank(def), sa = dSuit(a), sd = dSuit(def);
    if (sa === sd) return rd > ra; // same suit: the defending card must be higher
    return sd === trump && sa !== trump; // a trump covers any plain card; a trump is covered only by a higher trump
  }
  function dDeck(rnd) {
    const d = [];
    for (const r of DR) for (const s of DS) d.push(r + s);
    return shuffle(rnd, d);
  }
  function dDraw(st) {
    const order = [st.att, 1 - st.att];
    for (const i of order) {
      while (st.hands[i].length < 6 && st.deck.length) st.hands[i].push(st.deck.pop());
    }
  }
  function dRanksOn(table) {
    const s = {};
    for (const p of table) { s[p.a.slice(0, -1)] = 1; if (p.d) s[p.d.slice(0, -1)] = 1; }
    return s;
  }
  function dUnbeaten(table) { return table.filter(p => !p.d).length; }
  function dLegal(st) {
    const side = st.turn, hand = st.hands[side], tab = st.table, out = [];
    if (st.phase === 'end') return out;
    if (st.phase === 'attack') {
      if (!tab.length) { for (const c of hand) out.push({ t: 'play', c }); }
      else {
        const ranks = dRanksOn(tab);
        const defCards = st.hands[1 - st.att].length + dUnbeaten(tab);
        const canAdd = tab.length < 6 && dUnbeaten(tab) < st.hands[st.def].length + dUnbeaten(tab);
        // attacker may add a matching rank if defender can still face it (max 6 pairs, not more than defender's remaining cards)
        const defFree = st.hands[st.def].length;
        const unbeaten = dUnbeaten(tab);
        if (tab.length < 6 && unbeaten < defFree) {
          for (const c of hand) if (ranks[c.slice(0, -1)]) out.push({ t: 'play', c });
        }
        out.push({ t: 'bito' });
      }
    } else if (st.phase === 'defend') {
      const need = tab.find(p => !p.d);
      if (need) {
        for (const c of hand) if (dBeats(need.a, c, st.trump)) out.push({ t: 'beat', c });
        out.push({ t: 'take' });
      }
    } else if (st.phase === 'throw') {
      // after take: attacker may pile more of those ranks
      const ranks = dRanksOn(tab);
      if (tab.length < 6) for (const c of hand) if (ranks[c.slice(0, -1)]) out.push({ t: 'play', c });
      out.push({ t: 'done' });
    }
    return out;
  }
  function dTakeCard(hand, c) {
    const i = hand.indexOf(c);
    if (i < 0) return false;
    hand.splice(i, 1);
    return true;
  }
  function dApply(st, mv) {
    const side = st.turn;
    if (mv.t === 'play') {
      if (!dTakeCard(st.hands[side], mv.c)) return st;
      st.table.push({ a: mv.c, d: null });
      if (st.phase === 'throw') { /* stay with attacker */ }
      else { st.phase = 'defend'; st.turn = st.def; }
    } else if (mv.t === 'beat') {
      const need = st.table.find(p => !p.d);
      if (!need || !dTakeCard(st.hands[side], mv.c)) return st;
      need.d = mv.c;
      if (st.table.some(p => !p.d)) { /* still defending */ }
      else { st.phase = 'attack'; st.turn = st.att; }
    } else if (mv.t === 'take') {
      st.phase = 'throw';
      st.turn = st.att;
      st.taking = 1;
    } else if (mv.t === 'done' || mv.t === 'bito') {
      if (st.taking) {
        for (const p of st.table) { st.hands[st.def].push(p.a); if (p.d) st.hands[st.def].push(p.d); }
        st.table = [];
        st.taking = 0;
        dDraw(st);
        // attacker stays attacker
        st.phase = 'attack';
        st.turn = st.att;
      } else {
        // bito
        st.table = [];
        dDraw(st);
        const nxt = st.def;
        st.att = nxt; st.def = 1 - nxt;
        st.phase = 'attack';
        st.turn = st.att;
      }
      if (!st.deck.length) {
        if (!st.hands[0].length && !st.hands[1].length) { st.phase = 'end'; st.result = 'draw'; }
        else if (!st.hands[0].length) { st.phase = 'end'; st.result = 0; }
        else if (!st.hands[1].length) { st.phase = 'end'; st.result = 1; }
      } else {
        if (!st.hands[0].length && st.deck.length === 0) { st.phase = 'end'; st.result = 0; }
        if (!st.hands[1].length && st.deck.length === 0) { st.phase = 'end'; st.result = 1; }
      }
    }
    if (!st.deck.length) {
      const h0 = st.hands[0].length, h1 = st.hands[1].length;
      if (!h0 && !h1) { st.phase = 'end'; st.result = 'draw'; }
      else if (!h0) { st.phase = 'end'; st.result = 0; }
      else if (!h1) { st.phase = 'end'; st.result = 1; }
    }
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function dStatus(st) {
    if (st.phase === 'end') return { over: 1, result: st.result };
    if (!st.deck.length) {
      if (!st.hands[0].length && st.turn === 0 && st.phase === 'attack' && !st.table.length) return { over: 1, result: 0 };
      if (!st.hands[1].length && st.turn === 1 && st.phase === 'attack' && !st.table.length) return { over: 1, result: 1 };
    }
    return { over: 0, result: null };
  }
  function dLow(cards, trump, preferNonTrump) {
    const s = cards.slice().sort((a, b) => {
      const at = dSuit(a) === trump, bt = dSuit(b) === trump;
      if (preferNonTrump && at !== bt) return at ? 1 : -1;
      if (at !== bt) return at ? 1 : -1;
      return dRank(a) - dRank(b);
    });
    return s[0];
  }
  function dAi(st, rnd, greedy) {
    const ms = dLegal(st);
    if (!ms.length) return null;
    const plays = ms.filter(m => m.t === 'play' || m.t === 'beat');
    if (st.phase === 'defend') {
      const beats = ms.filter(m => m.t === 'beat');
      if (beats.length) {
        beats.sort((a, b) => {
          const at = dSuit(a.c) === st.trump, bt = dSuit(b.c) === st.trump;
          if (at !== bt) return at ? 1 : -1;
          return dRank(a.c) - dRank(b.c);
        });
        return beats[0];
      }
      return { t: 'take' };
    }
    if (st.phase === 'throw') {
      const add = ms.filter(m => m.t === 'play');
      if (add.length && (greedy || rnd() < 0.7)) {
        add.sort((a, b) => dRank(a.c) - dRank(b.c));
        // prefer non-trump
        const nt = add.filter(m => dSuit(m.c) !== st.trump);
        return (nt.length ? nt : add)[0];
      }
      return { t: 'done' };
    }
    // attack
    const add = ms.filter(m => m.t === 'play');
    if (!st.table.length) {
      add.sort((a, b) => {
        const at = dSuit(a.c) === st.trump, bt = dSuit(b.c) === st.trump;
        if (at !== bt) return at ? 1 : -1;
        return dRank(a.c) - dRank(b.c);
      });
      return add[0] || ms[0];
    }
    if (add.length && (greedy || rnd() < 0.75)) {
      add.sort((a, b) => dRank(a.c) - dRank(b.c));
      const nt = add.filter(m => dSuit(m.c) !== st.trump);
      return (nt.length ? nt : add)[0];
    }
    return ms.find(m => m.t === 'bito') || ms[0];
  }
  GAMES.bg_durak = {
    start(seed) {
      const rnd = rand(seed || 1);
      const deck = dDeck(rnd);
      const hands = [[], []];
      for (let i = 0; i < 6; i++) { hands[0].push(deck.pop()); hands[1].push(deck.pop()); }
      const trumpCard = deck[0];
      const trump = dSuit(trumpCard);
      // lowest trump starts; if none, player 0
      const lowTrump = (h) => h.filter(c => dSuit(c) === trump).sort((a, b) => dRank(a) - dRank(b))[0];
      const t0 = lowTrump(hands[0]), t1 = lowTrump(hands[1]);
      let att = 0;
      if (t0 && t1) att = dRank(t0) <= dRank(t1) ? 0 : 1;
      else if (t1 && !t0) att = 1;
      return { kind: 'bg_durak', deck, hands, trump, trumpCard, table: [], att, def: 1 - att, turn: att, phase: 'attack', taking: 0, moves: 0, result: null };
    },
    legal: dLegal, apply: dApply, status: dStatus, beats: dBeats,
    ai: (st, seed) => dAi(st, rand((seed || 1) + st.moves * 41), 0),
    greedy: (st, seed) => dAi(st, rand((seed || 1) + st.moves * 41), 1),
    random: (st, seed) => { const m = dLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 9), m) : null; }
  };

  // =====================================================================
  // Long nardy (Russian, no hitting, head rule)
  // Player P point n (1 home-edge .. 24 head) -> index (P===0 ? n-1 : (n+11)%24)
  // =====================================================================
  function ndIdx(p, n) { return p === 0 ? (n - 1) : ((n + 11) % 24); }
  function ndPoint(p, idx) { // inverse, 1..24
    if (p === 0) return idx + 1;
    return (idx + 13) % 24 || 24;
  }
  function ndCount(st, p, idx) { return st.pts[idx][p]; }
  function ndOpp(p) { return 1 - p; }
  function ndCanLand(st, p, idx) { return st.pts[idx][ndOpp(p)] === 0; }
  function ndAllHome(st, p) {
    for (let n = 7; n <= 24; n++) if (st.pts[ndIdx(p, n)][p]) return false;
    return st.off[p] + (function () { let s = 0; for (let n = 1; n <= 6; n++) s += st.pts[ndIdx(p, n)][p]; return s; })() === 15;
  }
  function ndOnHead(st, p) { return st.pts[ndIdx(p, 24)][p]; }
  function ndApplyDie(st, p, fromN, die, headUsed) {
    // fromN: 1..24 or 0 meaning bearing off is not from a point via this
    const destN = fromN - die;
    if (fromN === 24) {
      if (headUsed && !(st.first[p] && (st.dice[0] === st.dice[1]) && (st.dice[0] === 3 || st.dice[0] === 4 || st.dice[0] === 6))) return null;
    }
    if (destN > 0) {
      const idx = ndIdx(p, destN);
      if (!ndCanLand(st, p, idx)) return null;
      const from = ndIdx(p, fromN);
      if (!st.pts[from][p]) return null;
      return { fromN, die, destN, off: 0 };
    }
    // bear off
    if (!ndAllHome(st, p) && destN <= 0) {
      // only if all in home; destN<=0
    }
    if (destN < 0) {
      // need no checkers on higher points than fromN
      if (!ndAllHome(st, p)) return null;
      for (let n = fromN + 1; n <= 6; n++) if (st.pts[ndIdx(p, n)][p]) return null;
    }
    if (destN <= 0) {
      if (!ndAllHome(st, p)) return null;
      if (destN < 0) {
        for (let n = fromN + 1; n <= 6; n++) if (st.pts[ndIdx(p, n)][p]) return null;
      }
      const from = ndIdx(p, fromN);
      if (!st.pts[from][p]) return null;
      return { fromN, die, destN: 0, off: 1 };
    }
    return null;
  }
  function ndPlayable(st, p, dice, headUsed) {
    const out = [];
    const seen = {};
    for (const die of dice) {
      for (let n = 1; n <= 24; n++) {
        if (!st.pts[ndIdx(p, n)][p]) continue;
        const mv = ndApplyDie(st, p, n, die, headUsed);
        if (!mv) continue;
        const k = mv.fromN + ':' + mv.die;
        if (seen[k]) continue;
        seen[k] = 1;
        out.push(mv);
      }
    }
    return out;
  }
  function ndDo(st, p, mv) {
    st.pts[ndIdx(p, mv.fromN)][p]--;
    if (mv.off) st.off[p]++;
    else st.pts[ndIdx(p, mv.destN)][p]++;
  }
  function ndUndo(st, p, mv) {
    if (mv.off) st.off[p]--;
    else st.pts[ndIdx(p, mv.destN)][p]--;
    st.pts[ndIdx(p, mv.fromN)][p]++;
  }
  function ndSeqs(st, p, dice) {
    // generate all distinct sequences that play as many dice as possible
    const acc = [];
    const walk = (left, headUsed, seq) => {
      const moves = ndPlayable(st, p, left, headUsed);
      if (!moves.length) { acc.push(seq.slice()); return; }
      let any = 0;
      for (const mv of moves) {
        ndDo(st, p, mv);
        const hu = headUsed || mv.fromN === 24;
        const rest = left.slice();
        const i = rest.indexOf(mv.die);
        if (i >= 0) rest.splice(i, 1);
        walk(rest, hu, seq.concat([mv]));
        ndUndo(st, p, mv);
        any = 1;
      }
      if (!any) acc.push(seq.slice());
    };
    walk(dice, 0, []);
    if (!acc.length) return [[]];
    const max = Math.max.apply(null, acc.map(s => s.length));
    let good = acc.filter(s => s.length === max);
    // if a single die can be played and dice are unequal, must play the higher if possible
    if (dice.length === 2 && dice[0] !== dice[1] && max === 1) {
      const hi = Math.max(dice[0], dice[1]);
      const withHi = good.filter(s => s[0] && s[0].die === hi);
      if (withHi.length) good = withHi;
    }
    // uniq
    const u = {}, out = [];
    for (const s of good) {
      const k = s.map(m => m.fromN + '/' + m.die).join(',');
      if (u[k]) continue; u[k] = 1; out.push(s);
    }
    return out;
  }
  function ndDiceOf(st) {
    const d = st.dice.slice();
    if (d.length === 2 && d[0] === d[1]) return [d[0], d[0], d[0], d[0]];
    return d;
  }
  function ndLegal(st) {
    if (st.needRoll) return [{ t: 'roll' }];
    if (st.leftDice && st.leftDice.length) {
      const seqs = ndSeqs(st, st.turn, st.leftDice);
      const out = [], u = {};
      for (const seq of seqs) if (seq[0]) {
        const m = seq[0], k = m.fromN + ':' + m.die + ':' + m.destN;
        if (u[k]) continue; u[k] = 1;
        out.push({ t: 'step', fromN: m.fromN, die: m.die, destN: m.destN, off: m.off });
      }
      if (!out.length) out.push({ t: 'pass' });
      return out;
    }
    return ndSeqs(st, st.turn, ndDiceOf(st)).map(seq => ({ t: 'play', seq }));
  }
  function ndRoll(st, rnd) {
    st.dice = [1 + ((rnd() * 6) | 0), 1 + ((rnd() * 6) | 0)];
    st.needRoll = 0;
    const seqs = ndSeqs(st, st.turn, ndDiceOf(st));
    if (seqs.length === 1 && seqs[0].length === 0) {
      // no move, pass
      st.turn = 1 - st.turn;
      st.needRoll = 1;
      st.first[st.turn] = st.first[st.turn] && !st.opened[st.turn] ? 1 : st.first[st.turn];
    }
  }
  function ndApply(st, mv, rnd) {
    if (mv.t === 'roll') {
      ndRoll(st, rnd || rand(st.moves + 3));
      if (!st.needRoll) st.leftDice = ndDiceOf(st);
      st.moves = (st.moves || 0) + 1;
      return st;
    }
    if (mv.t === 'pass') {
      st.first[st.turn] = 0;
      st.turn = 1 - st.turn;
      st.needRoll = 1; st.dice = [0, 0]; st.leftDice = null;
      st.moves = (st.moves || 0) + 1;
      return st;
    }
    if (mv.t === 'step') {
      ndDo(st, st.turn, mv);
      if (mv.fromN === 24) st.opened[st.turn] = 1;
      const left = (st.leftDice || []).slice();
      const i = left.indexOf(mv.die);
      if (i >= 0) left.splice(i, 1);
      st.leftDice = left;
      if (!left.length || !ndSeqs(st, st.turn, left).some(s => s.length)) {
        st.first[st.turn] = 0;
        st.turn = 1 - st.turn;
        st.needRoll = 1; st.dice = [0, 0]; st.leftDice = null;
      }
      st.moves = (st.moves || 0) + 1;
      return st;
    }
    for (const step of mv.seq) {
      ndDo(st, st.turn, step);
      if (step.fromN === 24) st.opened[st.turn] = 1;
    }
    st.first[st.turn] = 0;
    st.turn = 1 - st.turn;
    st.needRoll = 1;
    st.dice = [0, 0];
    st.leftDice = null;
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function ndStatus(st) {
    if (st.off[0] >= 15) return { over: 1, result: 0 };
    if (st.off[1] >= 15) return { over: 1, result: 1 };
    if ((st.moves || 0) > 400) return { over: 1, result: 'draw' };
    return { over: 0, result: null };
  }
  function ndScorePos(st, p) {
    let s = st.off[p] * 30;
    for (let n = 1; n <= 24; n++) s += st.pts[ndIdx(p, n)][p] * (25 - n);
    return s;
  }
  function ndAi(st, rnd, greedy) {
    const ms = ndLegal(st);
    if (!ms.length) return null;
    if (ms[0].t === 'roll') return ms[0];
    let best = ms[0], bestV = -1e9;
    for (const mv of ms) {
      const s2 = clone(st);
      ndApply(s2, mv, rnd);
      let v = ndScorePos(s2, st.turn) - ndScorePos(s2, 1 - st.turn);
      v += (rnd() - 0.5) * (greedy ? 0.1 : 2);
      if (v > bestV) { bestV = v; best = mv; }
    }
    return best;
  }
  GAMES.bg_nardy = {
    start() {
      const pts = Array.from({ length: 24 }, () => [0, 0]);
      pts[ndIdx(0, 24)][0] = 15;
      pts[ndIdx(1, 24)][1] = 15;
      return { kind: 'bg_nardy', pts, off: [0, 0], turn: 0, dice: [0, 0], needRoll: 1, first: [1, 1], opened: [0, 0], moves: 0, variant: 'long-nardy' };
    },
    legal: ndLegal,
    apply: (st, mv, seed) => ndApply(st, mv, rand((seed || 1) + (st.moves || 0) * 33)),
    status: ndStatus,
    ai: (st, seed) => ndAi(st, rand((seed || 1) + st.moves * 17), 0),
    greedy: (st, seed) => ndAi(st, rand((seed || 1) + st.moves * 17), 1),
    random: (st, seed) => { const m = ndLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 7), m) : null; }
  };

  // =====================================================================
  // Block domino (double-6)
  // =====================================================================
  function dmPips(t) { return t[0] + t[1]; }
  function dmLegal(st) {
    const hand = st.hands[st.turn], out = [];
    if (!st.chain.length) {
      // highest double or highest tile must start — only that tile is legal at open
      let best = hand[0], bd = -1, bp = -1;
      for (const t of hand) {
        const isD = t[0] === t[1];
        if (isD && t[0] > bd) { bd = t[0]; best = t; }
      }
      if (bd < 0) {
        for (const t of hand) if (dmPips(t) > bp) { bp = dmPips(t); best = t; }
      }
      // compare to opponent: if opponent has a better starter, this side cannot start? We set starter at start().
      for (const t of hand) out.push({ t: 'play', tile: t, end: 'L' });
      return out;
    }
    const L = st.chain[0][0], R = st.chain[st.chain.length - 1][1];
    for (const t of hand) {
      if (t[1] === L || t[0] === L) out.push({ t: 'play', tile: t, end: 'L' });
      if (t[0] === R || t[1] === R) out.push({ t: 'play', tile: t, end: 'R' });
    }
    if (!out.length) {
      if (st.bone.length) out.push({ t: 'draw' });
      else out.push({ t: 'pass' });
    }
    return out;
  }
  function dmPlace(chain, tile, end) {
    if (!chain.length) {
      chain.push([tile[0], tile[1]]);
      return true;
    }
    if (end === 'L') {
      const L = chain[0][0];
      if (tile[1] === L) chain.unshift([tile[0], tile[1]]);
      else if (tile[0] === L) chain.unshift([tile[1], tile[0]]);
      else return false;
      return true;
    }
    const R = chain[chain.length - 1][1];
    if (tile[0] === R) chain.push([tile[0], tile[1]]);
    else if (tile[1] === R) chain.push([tile[1], tile[0]]);
    else return false;
    return true;
  }
  function dmTake(hand, tile) {
    const i = hand.findIndex(t => t[0] === tile[0] && t[1] === tile[1]);
    if (i < 0) return false;
    hand.splice(i, 1);
    return true;
  }
  function dmApply(st, mv) {
    if (mv.t === 'draw') {
      if (!st.bone.length) { st.passes = (st.passes || 0) + 1; st.turn = 1 - st.turn; }
      else {
        st.hands[st.turn].push(st.bone.pop());
        // if now can play, stay; else if bone left keep... we allow one draw per apply; player/AI may draw again
        const can = dmLegal(Object.assign({}, st, { /* legal after draw, same turn */ }));
        const onlyDraw = can.length === 1 && can[0].t === 'draw';
        const onlyPass = can.length === 1 && can[0].t === 'pass';
        if (onlyPass) { st.passes = (st.passes || 0) + 1; st.turn = 1 - st.turn; }
        else if (!onlyDraw) st.passes = 0;
        // if still only draw, stay on turn so next legal is draw again
      }
    } else if (mv.t === 'pass') {
      st.passes = (st.passes || 0) + 1;
      st.turn = 1 - st.turn;
    } else if (mv.t === 'play') {
      if (!dmTake(st.hands[st.turn], mv.tile)) return st;
      if (!dmPlace(st.chain, mv.tile, mv.end)) {
        // restore
        st.hands[st.turn].push(mv.tile);
        return st;
      }
      st.passes = 0;
      st.turn = 1 - st.turn;
    }
    st.moves = (st.moves || 0) + 1;
    return st;
  }
  function dmPipsHand(h) { return h.reduce((s, t) => s + t[0] + t[1], 0); }
  function dmStatus(st) {
    if (!st.hands[0].length) return { over: 1, result: 0 };
    if (!st.hands[1].length) return { over: 1, result: 1 };
    if ((st.passes || 0) >= 2 && !st.bone.length) {
      const a = dmPipsHand(st.hands[0]), b = dmPipsHand(st.hands[1]);
      if (a < b) return { over: 1, result: 0 };
      if (b < a) return { over: 1, result: 1 };
      return { over: 1, result: 'draw' };
    }
    if ((st.moves || 0) > 400) return { over: 1, result: 'draw' };
    return { over: 0, result: null };
  }
  function dmBestStart(hands) {
    let who = 0, bestD = -1, bestP = -1, tile = null;
    for (let p = 0; p < 2; p++) for (const t of hands[p]) {
      if (t[0] === t[1] && t[0] > bestD) { bestD = t[0]; who = p; tile = t; }
    }
    if (bestD < 0) {
      for (let p = 0; p < 2; p++) for (const t of hands[p]) if (dmPips(t) > bestP) { bestP = dmPips(t); who = p; tile = t; }
    }
    return { who, tile };
  }
  function dmAi(st, rnd, greedy) {
    const ms = dmLegal(st);
    if (!ms.length) return null;
    const plays = ms.filter(m => m.t === 'play');
    if (!plays.length) return ms[0];
    plays.sort((a, b) => dmPips(b.tile) - dmPips(a.tile) || ((b.tile[0] === b.tile[1]) - (a.tile[0] === a.tile[1])));
    if (!greedy && rnd() < 0.15 && plays.length > 1) return pick(rnd, plays);
    return plays[0];
  }
  GAMES.bg_domino = {
    start(seed) {
      const rnd = rand(seed || 1);
      const all = [];
      for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b]);
      const pack = shuffle(rnd, all);
      const hands = [pack.slice(0, 7), pack.slice(7, 14)];
      const bone = pack.slice(14);
      const st = { kind: 'bg_domino', hands, bone, chain: [], turn: 0, passes: 0, moves: 0 };
      const s = dmBestStart(hands);
      st.turn = s.who;
      if (s.tile) {
        dmTake(st.hands[s.who], s.tile);
        st.chain.push([s.tile[0], s.tile[1]]);
        st.turn = 1 - s.who;
      }
      return st;
    },
    legal: dmLegal, apply: dmApply, status: dmStatus,
    ai: (st, seed) => dmAi(st, rand((seed || 1) + st.moves * 21), 0),
    greedy: (st, seed) => dmAi(st, rand((seed || 1) + st.moves * 21), 1),
    random: (st, seed) => { const m = dmLegal(st); return m.length ? pick(rand((seed || 1) + st.moves * 8), m) : null; }
  };

  function apiStart(kind, seed) { return GAMES[kind].start(seed); }
  function apiLegal(st) { return GAMES[st.kind].legal(st); }
  function apiApply(st, mv, seed) { return GAMES[st.kind].apply(st, mv, seed); }
  function apiStatus(st) { return GAMES[st.kind].status(st); }
  function apiMove(st, style, seed) {
    const g = GAMES[st.kind];
    if (style === 'greedy') return g.greedy(st, seed);
    if (style === 'random') return g.random(st, seed);
    if (style === 'hint') return g.hint ? g.hint(st, seed) : g.greedy(st, seed);
    return g.ai(st, seed);
  }


  return { GAMES, clone, rand, pick, shuffle, start: apiStart, legal: apiLegal, apply: apiApply, status: apiStatus, move: apiMove, inCheck: chInCheck, kinds: ['bg_checkers','bg_chess','bg_durak','bg_ttt','bg_rps','bg_nardy','bg_domino'] };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BGLogic;
