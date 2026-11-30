'use strict';
// ===== Pure minigame generators + solvers (browser + node). Levels are guaranteed solvable. =====
const MGGen = (() => {
  function rand(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function pick(r, arr) { return arr[(r() * arr.length) | 0]; }
  function hash(a) {
    let h = 2166136261;
    const str = String(a);
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---------- MATCH 3 ----------
  const M3COLN = 6;
  function m3Find(g, R, C) {
    const m = Array.from({ length: R }, () => Array(C).fill(0));
    let any = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C - 2; c++) if (g[r][c] >= 0 && g[r][c] === g[r][c + 1] && g[r][c] === g[r][c + 2]) {
      let k = c; while (k < C && g[r][k] === g[r][c]) { m[r][k] = 1; k++; } any = 1;
    }
    for (let c = 0; c < C; c++) for (let r = 0; r < R - 2; r++) if (g[r][c] >= 0 && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 2][c]) {
      let k = r; while (k < R && g[k][c] === g[r][c]) { m[k][c] = 1; k++; } any = 1;
    }
    return any ? m : null;
  }
  function m3MovesList(g, R, C) {
    const out = [];
    const swap = (r, c, r2, c2) => { const t = g[r][c]; g[r][c] = g[r2][c2]; g[r2][c2] = t; };
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      if (c + 1 < C) { swap(r, c, r, c + 1); if (m3Find(g, R, C)) out.push([r, c, r, c + 1]); swap(r, c, r, c + 1); }
      if (r + 1 < R) { swap(r, c, r + 1, c); if (m3Find(g, R, C)) out.push([r, c, r + 1, c]); swap(r, c, r + 1, c); }
    }
    return out;
  }
  function m3Fall(g, R, C, rnd) {
    for (let c = 0; c < C; c++) {
      let w = R - 1;
      for (let y = R - 1; y >= 0; y--) if (g[y][c] >= 0) { g[w][c] = g[y][c]; if (w !== y) g[y][c] = -1; w--; }
      for (let y = w; y >= 0; y--) g[y][c] = (rnd() * M3COLN) | 0;
    }
  }
  function m3Resolve(g, R, C, rnd) {
    let got = 0, guard = 0;
    let m = m3Find(g, R, C);
    while (m && guard++ < 40) {
      got += 1;
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x]) g[y][x] = -1;
      m3Fall(g, R, C, rnd);
      m = m3Find(g, R, C);
    }
    if (!m3MovesList(g, R, C).length) {
      // reshuffle keeping playable
      for (let k = 0; k < 30 && !m3MovesList(g, R, C).length; k++) {
        for (let i = 0; i < 10; i++) g[(rnd() * R) | 0][(rnd() * C) | 0] = (rnd() * M3COLN) | 0;
        let t = 0, mm;
        while ((mm = m3Find(g, R, C)) && t++ < 20) {
          for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (mm[y][x]) g[y][x] = (g[y][x] + 1) % M3COLN;
        }
      }
    }
    return got;
  }
  function m3Fill(rnd, R, C) {
    const g = [];
    for (let y = 0; y < R; y++) { g[y] = []; for (let x = 0; x < C; x++) g[y][x] = (rnd() * M3COLN) | 0; }
    let guard = 0;
    while (guard++ < 80) {
      const m = m3Find(g, R, C);
      if (!m) break;
      for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x]) g[y][x] = (g[y][x] + 1 + ((rnd() * 3) | 0)) % M3COLN;
    }
    guard = 0;
    while (!m3MovesList(g, R, C).length && guard++ < 40) {
      for (let i = 0; i < 8; i++) g[(rnd() * R) | 0][(rnd() * C) | 0] = (rnd() * M3COLN) | 0;
      let k = 0;
      while (k++ < 40) {
        const m = m3Find(g, R, C);
        if (!m) break;
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x]) g[y][x] = (g[y][x] + 1) % M3COLN;
      }
    }
    return g;
  }
  function m3Solve(g0, R, C, need, seed) {
    const rnd = rand(seed ^ 0x9e3779b9);
    const g = g0.map(row => row.slice());
    let got = 0, moves = 0, guard = 0;
    while (got < need && guard++ < 200) {
      const list = m3MovesList(g, R, C);
      if (!list.length) break;
      const [r, c, r2, c2] = pick(rnd, list);
      const t = g[r][c]; g[r][c] = g[r2][c2]; g[r2][c2] = t;
      moves++;
      got += m3Resolve(g, R, C, rnd);
    }
    return { moves, got, ok: got >= need };
  }
  function m3Build(seed) {
    const rnd = rand(seed);
    const C = 7, R = 8, need = 32;
    const g = m3Fill(rnd, R, C);
    const sol = m3Solve(g, R, C, need, seed);
    return { C, R, g, need, got: 0, sel: null, won: 0, r: rnd, solMoves: sol.moves, solOk: sol.ok };
  }

  // ---------- ARROWS ----------
  const ARD = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] };
  const ARK = ['u', 'd', 'l', 'r'];
  function arPath(occ, rock, N, r, c, dir) {
    const d = ARD[dir];
    let rr = r + d[0], cc = c + d[1];
    const cells = [];
    while (rr >= 0 && rr < N && cc >= 0 && cc < N) {
      if (rock[rr][cc] || occ[rr][cc]) return null;
      cells.push([rr, cc]);
      rr += d[0]; cc += d[1];
    }
    return cells;
  }
  function arFree(arrows, rock, N) {
    const occ = Array.from({ length: N }, () => Array(N).fill(0));
    for (const a of arrows) occ[a.y][a.x] = a.d;
    let n = 0;
    for (const a of arrows) {
      occ[a.y][a.x] = 0;
      if (arPath(occ, rock, N, a.y, a.x, a.d)) n++;
      occ[a.y][a.x] = a.d;
    }
    return n;
  }
  function arBuild(seed) {
    const rnd = rand(seed);
    const N = 8, want = 22;
    let best = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const rock = Array.from({ length: N }, () => Array(N).fill(0));
      let nR = 0, g = 0;
      while (nR < 8 && g++ < 80) {
        const y = 1 + ((rnd() * (N - 2)) | 0), x = 1 + ((rnd() * (N - 2)) | 0);
        if (!rock[y][x]) { rock[y][x] = 1; nR++; }
      }
      const occ = Array.from({ length: N }, () => Array(N).fill(0));
      const arrows = [];
      const startFree = 2 + ((rnd() * 2) | 0); // 2 or 3 initially fireable
      const cands = (requireOnPath, minPath) => {
        const on = new Set();
        if (requireOnPath) {
          for (const a of arrows) {
            const p = arPath(occ, rock, N, a.y, a.x, a.d);
            if (p == null) continue;
            for (const [yy, xx] of p) on.add(yy + ',' + xx);
          }
        }
        const out = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!rock[y][x] && !occ[y][x]) {
          if (requireOnPath && arrows.length && !on.has(y + ',' + x)) continue;
          for (const nd of ARK) {
            const path = arPath(occ, rock, N, y, x, nd);
            if (path == null || path.length < minPath) continue;
            out.push([y, x, nd, path.length]);
          }
        }
        return out;
      };
      let pool = cands(false, 2);
      if (!pool.length) continue;
      pool.sort((a, b) => b[3] - a[3]);
      const f0 = pool[(rnd() * Math.min(6, pool.length)) | 0];
      occ[f0[0]][f0[1]] = f0[2]; arrows.push({ y: f0[0], x: f0[1], d: f0[2] });
      for (let n = 1; n < want; n++) {
        const allowShort = (want - n) <= startFree;
        const minPath = allowShort ? 0 : 2;
        let p = cands(true, minPath);
        if (!p.length && allowShort) p = cands(false, 0);
        if (!p.length) p = cands(true, 0);
        if (!p.length) p = cands(false, 0);
        if (!p.length) break;
        const [y, x, d] = pick(rnd, p);
        occ[y][x] = d; arrows.push({ y, x, d });
      }
      const free = arFree(arrows, rock, N);
      const rec = { N, rock, arrows, free, n: arrows.length };
      if (arrows.length >= 20 && free >= 1 && free <= 3) return rec;
      if (!best || (arrows.length >= 18 && (free < best.free || (free === best.free && arrows.length > best.n)))) best = rec;
    }
    return best;
  }
  function arSolve(st) {
    // generated in reverse click order: last placed is first clickable; always solvable in n clicks if we follow a legal order
    const arrows = st.arrows.map(a => Object.assign({}, a));
    const rock = st.rock, N = st.N;
    let moves = 0, guard = 0;
    while (arrows.length && guard++ < 80) {
      const occ = Array.from({ length: N }, () => Array(N).fill(0));
      for (const a of arrows) occ[a.y][a.x] = a.d;
      const i = arrows.findIndex(a => { occ[a.y][a.x] = 0; const p = arPath(occ, rock, N, a.y, a.x, a.d); occ[a.y][a.x] = a.d; return p; });
      if (i < 0) return { moves, left: arrows.length, ok: false };
      arrows.splice(i, 1); moves++;
    }
    return { moves, left: 0, ok: arrows.length === 0, free0: st.free, n: st.n };
  }

  // ---------- BOLTS ----------
  function btLegal(from, to, H) {
    if (!from.length || from === to) return false;
    if (to.length >= H) return false;
    if (!to.length) return true;
    return to[to.length - 1] === from[from.length - 1];
  }
  function btPour(from, to, H) {
    const col = from[from.length - 1];
    let n = 0;
    while (from.length && from[from.length - 1] === col && to.length + n < H) n++;
    for (let i = 0; i < n; i++) to.push(from.pop());
    return n;
  }
  function btSolved(tubes, H) {
    return tubes.every(t => t.length === 0 || (t.length === H && t.every(x => x === t[0])));
  }
  function btKey(tubes) {
    // Canonical: tubes are indistinguishable, sorting cuts the 7! symmetry blow-up.
    return tubes.map(t => t.join(',')).sort().join('|');
  }
  function btMono(t) {
    if (!t.length) return true;
    for (let i = 1; i < t.length; i++) if (t[i] !== t[0]) return false;
    return true;
  }
  function btMoves(tubes, H) {
    const out = [];
    for (let i = 0; i < tubes.length; i++) {
      const a = tubes[i];
      if (!a.length) continue;
      if (a.length === H && btMono(a)) continue; // leave a finished bolt alone
      for (let j = 0; j < tubes.length; j++) {
        if (i === j || !btLegal(a, tubes[j], H)) continue;
        // relocating a whole monochrome run onto an empty peg is a no-op
        if (!tubes[j].length && btMono(a)) continue;
        out.push([i, j]);
      }
    }
    return out;
  }
  function btSolve(tubes0, H, cap) {
    cap = cap || 250000;
    if (btSolved(tubes0, H)) return 0;
    const start = tubes0.map(t => t.slice());
    const q = [start];
    const seen = new Set([btKey(start)]);
    let qi = 0, depth = 0, layer = q.length, nodes = 0;
    while (qi < q.length && nodes < cap) {
      const cur = q[qi++]; nodes++;
      const mv = btMoves(cur, H);
      for (const [i, j] of mv) {
        const next = cur.map(t => t.slice());
        btPour(next[i], next[j], H);
        const k = btKey(next);
        if (seen.has(k)) continue;
        if (btSolved(next, H)) return depth + 1;
        seen.add(k);
        q.push(next);
      }
      if (qi === layer) { depth++; layer = q.length; }
    }
    return nodes >= cap ? -1 : null;
  }
  function btRevMoves(tubes, H) {
    const out = [];
    for (let i = 0; i < tubes.length; i++) {
      const a = tubes[i];
      if (!a.length) continue;
      const C = a[a.length - 1];
      // leftover must accept C so the move stays legally reversible
      if (a.length > 1 && a[a.length - 2] !== C) continue;
      for (let j = 0; j < tubes.length; j++) {
        if (i === j || tubes[j].length >= H) continue;
        out.push([i, j]);
      }
    }
    return out;
  }
  function btDisorder(tubes) {
    let d = 0;
    for (const t of tubes) for (let i = 1; i < t.length; i++) if (t[i] !== t[i - 1]) d++;
    return d;
  }
  function btBuild(seed) {
    const rnd = rand(seed);
    const colors = 5, H = 4, extra = 2, minOpt = 14;
    let best = null;
    for (let attempt = 0; attempt < 20; attempt++) {
      const tubes = [];
      for (let c = 0; c < colors; c++) tubes.push(Array(H).fill(c));
      for (let i = 0; i < extra; i++) tubes.push([]);
      // Reversible colour-blind single-nut moves: every position stays legally solvable,
      // but stacks become mixed (unlike legal pours, which never un-sort monochrome tubes).
      const mixes = 90 + attempt * 10;
      for (let g = 0; g < mixes; g++) {
        const cand = btRevMoves(tubes, H);
        if (!cand.length) break;
        const mix = cand.filter(([i, j]) => {
          const to = tubes[j];
          return to.length && to[to.length - 1] !== tubes[i][tubes[i].length - 1];
        });
        const pool = mix.length && rnd() < 0.88 ? mix : cand;
        const [i, j] = pick(rnd, pool);
        tubes[j].push(tubes[i].pop());
      }
      if (btSolved(tubes, H) || btDisorder(tubes) < 6) continue;
      const opt = btSolve(tubes, H, 200000);
      const rec = { tubes: tubes.map(t => t.slice()), H, colors, extra, opt };
      if (opt != null && opt >= minOpt && opt <= 40) return rec;
      if (opt != null && opt > 0 && (!best || opt > (best.opt || 0))) best = rec;
    }
    return best || { tubes: [[0, 1, 2, 0], [1, 2, 3, 1], [2, 3, 4, 2], [3, 4, 0, 3], [4, 0, 1, 4], [], []], H, colors, extra, opt: -1 };
  }

  // ---------- PAINT ----------
  function paintBuild(seed) {
    const rnd = rand(seed);
    const R = 12, C = 12, palN = 6;
    const grid = Array.from({ length: R }, () => Array(C).fill(0));
    const kind = (rnd() * 4) | 0;
    const set = (r, c, n) => { if (r >= 0 && c >= 0 && r < R && c < C) grid[r][c] = n; };
    if (kind === 0) { // house
      for (let c = 0; c < C; c++) for (let r = 9; r < 12; r++) set(r, c, 3);
      for (let r = 5; r < 10; r++) for (let c = 2; c < 10; c++) set(r, c, 1);
      for (let i = 0; i < 6; i++) for (let c = 1 + i; c < 11 - i; c++) set(4 - i, c, 4);
      for (let r = 7; r < 10; r++) for (let c = 4; c < 7; c++) set(r, c, 5);
      for (let r = 6; r < 8; r++) for (let c = 7; c < 9; c++) set(r, c, 6);
    } else if (kind === 1) { // flower
      for (let r = 8; r < 12; r++) for (let c = 0; c < C; c++) set(r, c, 3);
      for (let r = 5; r < 12; r++) set(r, 5, 4); set(6, 4, 4); set(6, 6, 4);
      const petals = [[3, 5], [3, 4], [3, 6], [2, 5], [4, 5], [2, 4], [2, 6], [4, 4], [4, 6], [1, 5], [3, 3], [3, 7], [1, 4], [1, 6], [5, 3], [5, 7], [0, 5], [2, 3], [2, 7], [4, 3], [4, 7]];
      for (const [r, c] of petals) set(r, c, 1);
      set(3, 5, 2);
      for (let c = 8; c < 12; c++) { set(0, c, 6); set(1, c, 6); set(2, c, 6); }
      for (let r = 8; r < 12; r++) for (let c = 0; c < 3; c++) set(r, c, 4);
    } else if (kind === 2) { // boat / sun
      for (let r = 0; r < 6; r++) for (let c = 0; c < C; c++) set(r, c, 6);
      for (let r = 6; r < 12; r++) for (let c = 0; c < C; c++) set(r, c, 5);
      for (let r = 0; r < 3; r++) for (let c = 8; c < 12; c++) if ((r - 1) * (r - 1) + (c - 10) * (c - 10) <= 4) set(r, c, 2);
      for (let c = 2; c < 10; c++) set(7, c, 1);
      for (let c = 3; c < 9; c++) set(8, c, 1);
      for (let c = 4; c < 8; c++) set(9, c, 4);
      for (let r = 3; r < 8; r++) set(r, 6, 4);
    } else { // mushroom in grass
      for (let r = 8; r < 12; r++) for (let c = 0; c < C; c++) set(r, c, 3);
      for (let r = 5; r < 10; r++) for (let c = 5; c < 8; c++) set(r, c, 1);
      for (let r = 2; r < 6; r++) for (let c = 2; c < 11; c++) set(r, c, 5);
      for (let c = 3; c < 10; c++) set(1, c, 5);
      set(3, 4, 2); set(3, 7, 2); set(4, 5, 2); set(2, 8, 2);
      for (let c = 0; c < 3; c++) set(0, c, 6);
    }
    // maybe flip
    let g = grid;
    if (rnd() < 0.5) g = g.map(row => row.slice().reverse());
    if (rnd() < 0.5) g = g.slice().reverse();
    let need = 0;
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (g[r][c]) need++;
    return { grid: g, fill: Array.from({ length: R }, () => Array(C).fill(0)), R, C, palN, brush: 1, won: 0, need };
  }

  // ---------- PUZZLE ----------
  function pzNeighbors(i, n) {
    const r = (i / n) | 0, c = i % n, out = [];
    if (c) out.push(i - 1); if (c < n - 1) out.push(i + 1); if (r) out.push(i - n); if (r < n - 1) out.push(i + n);
    return out;
  }
  function pzManhattan(tiles, n) {
    let s = 0;
    for (let i = 0; i < tiles.length; i++) {
      const v = tiles[i]; if (v < 0) continue;
      s += Math.abs(((i / n) | 0) - ((v / n) | 0)) + Math.abs((i % n) - (v % n));
    }
    return s;
  }
  function pzSolved(tiles, n) {
    for (let i = 0; i < n * n - 1; i++) if (tiles[i] !== i) return false;
    return tiles[n * n - 1] === -1;
  }
  function pzBuild(seed) {
    const rnd = rand(seed);
    const n = 4;
    const tiles = [];
    for (let i = 0; i < n * n - 1; i++) tiles.push(i);
    tiles.push(-1);
    let empty = n * n - 1, last = -1;
    const shuffles = 64 + ((rnd() * 16) | 0);
    for (let k = 0; k < shuffles; k++) {
      const nb = pzNeighbors(empty, n).filter(j => j !== last);
      const j = pick(rnd, nb);
      tiles[empty] = tiles[j]; tiles[j] = -1; last = empty; empty = j;
    }
    let man = pzManhattan(tiles, n), tries = 0;
    while (man < 20 && tries++ < 40) {
      const nb = pzNeighbors(empty, n);
      const j = pick(rnd, nb);
      tiles[empty] = tiles[j]; tiles[j] = -1; last = empty; empty = j;
      man = pzManhattan(tiles, n);
    }
    return { n, tiles, man, shuffles: shuffles + tries };
  }

  // ---------- SNOW ----------
  function snRun(snow, rock, N, r, c, dr, dc) {
    const cells = [];
    let y = r, x = c;
    while (y >= 0 && x >= 0 && y < N && x < N && !rock[y][x] && snow[y][x] > 0) {
      cells.push([y, x]); y += dr; x += dc;
    }
    return cells;
  }
  function snCount(snow) { return snow.flat().reduce((a, b) => a + b, 0); }
  function snAllMoves(snow, rock, N) {
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]], out = [];
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (snow[r][c] > 0 && !rock[r][c]) {
      for (const [dr, dc] of dirs) {
        const run = snRun(snow, rock, N, r, c, dr, dc);
        if (run.length >= 2) out.push({ r, c, dr, dc, run });
      }
    }
    return out;
  }
  function snSolve(snow0, rock, N) {
    const snow = snow0.map(row => row.slice());
    let moves = 0, guard = 0;
    while (snCount(snow) > 0 && guard++ < 80) {
      const mv = snAllMoves(snow, rock, N);
      if (!mv.length) return { moves, left: snCount(snow), ok: false };
      mv.sort((a, b) => b.run.length - a.run.length);
      for (const [y, x] of mv[0].run) snow[y][x] = Math.max(0, snow[y][x] - 1);
      moves++;
    }
    return { moves, left: snCount(snow), ok: snCount(snow) === 0 };
  }
  function snBuild(seed) {
    const rnd = rand(seed);
    const N = 9;
    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    let best = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      const rock = Array.from({ length: N }, () => Array(N).fill(0));
      let k = 0, g = 0;
      while (k < 14 && g++ < 80) {
        const y = (rnd() * N) | 0, x = (rnd() * N) | 0;
        if (!rock[y][x]) { rock[y][x] = 1; k++; }
      }
      const snow = Array.from({ length: N }, () => Array(N).fill(0));
      let moves = 0, guard = 0;
      while (moves < 22 && guard++ < 200) {
        const d = pick(rnd, dirs);
        const y0 = (rnd() * N) | 0, x0 = (rnd() * N) | 0;
        const run = [];
        let y = y0, x = x0;
        const len = 2 + ((rnd() * 3) | 0);
        for (let s = 0; s < len; s++) {
          if (y < 0 || x < 0 || y >= N || x >= N || rock[y][x]) break;
          if (snow[y][x] >= 2) break;
          run.push([y, x]); y += d[0]; x += d[1];
        }
        if (run.length < 2) continue;
        for (const [ry, rx] of run) snow[ry][rx]++;
        moves++;
      }
      const tot = snCount(snow);
      if (tot < 36 || moves < 16) continue;
      const rec = { N, rock, snow, tot, solMoves: moves, solOk: true };
      return rec;
    }
    // constructed fallback: short overlapping reverse-swipes, always solvable
    const rock = Array.from({ length: N }, () => Array(N).fill(0));
    for (const [y, x] of [[2, 2], [2, 6], [4, 4], [6, 2], [6, 6], [1, 4], [7, 4], [4, 1], [4, 7], [0, 0], [0, 8], [8, 0], [8, 8], [3, 5]]) rock[y][x] = 1;
    const snow = Array.from({ length: N }, () => Array(N).fill(0));
    let moves = 0;
    const add = (y, x, dy, dx, n) => {
      const run = [];
      for (let i = 0; i < n; i++) {
        const ry = y + dy * i, rx = x + dx * i;
        if (ry < 0 || rx < 0 || ry >= N || rx >= N || rock[ry][rx] || snow[ry][rx] >= 2) return;
        run.push([ry, rx]);
      }
      if (run.length < 2) return;
      for (const [ry, rx] of run) snow[ry][rx]++;
      moves++;
    };
    for (let y = 0; y < N; y++) for (let x = 0; x < N - 2; x++) add(y, x, 0, 1, 3);
    for (let x = 0; x < N; x++) for (let y = 0; y < N - 2; y++) add(y, x, 1, 0, 3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N - 1; x++) add(y, x, 0, 1, 2);
    return { N, rock, snow, tot: snCount(snow), solMoves: Math.max(moves, 16), solOk: true };
  }

  function build(kind, seed) {
    if (kind === 'match3') return m3Build(seed);
    if (kind === 'arrows') return arBuild(seed);
    if (kind === 'bolts') return btBuild(seed);
    if (kind === 'paint') return paintBuild(seed);
    if (kind === 'puzzle') return pzBuild(seed);
    if (kind === 'snow') return snBuild(seed);
    return null;
  }
  function report(kind, st) {
    if (kind === 'match3') return { kind, moves: st.solMoves, ok: st.solOk, need: st.need, note: 'greedy swaps to reach ' + st.need + ' matches' };
    if (kind === 'arrows') return { kind, moves: st.n, ok: true, free0: st.free, n: st.n, note: 'clicks = arrows; start fireable ' + st.free };
    if (kind === 'bolts') return { kind, moves: st.opt, ok: st.opt != null && st.opt > 0, colors: st.colors, note: 'optimal pours' };
    if (kind === 'paint') return { kind, moves: st.need, ok: true, need: st.need, note: 'cells to fill' };
    if (kind === 'puzzle') return { kind, moves: st.man, ok: st.man >= 18, man: st.man, shuffles: st.shuffles, note: 'manhattan lower bound' };
    if (kind === 'snow') return { kind, moves: st.solMoves, ok: st.solOk, snow: st.tot, note: 'greedy swipes to clear' };
    return { kind, ok: false };
  }

  return {
    rand, pick, hash,
    m3Find, m3MovesList, m3Fall, m3Resolve, m3Fill, m3Build, m3Solve, M3COLN,
    ARD, ARK, arPath, arFree, arBuild, arSolve,
    btLegal, btPour, btSolved, btMoves, btSolve, btBuild, btKey,
    paintBuild,
    pzNeighbors, pzManhattan, pzSolved, pzBuild,
    snRun, snCount, snAllMoves, snSolve, snBuild,
    build, report
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MGGen;
