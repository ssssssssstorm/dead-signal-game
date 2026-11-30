'use strict';
const BG = require('../js/game/bg_logic.js');

function play(kind, aStyle, bStyle, seed, maxPlies) {
  maxPlies = maxPlies || 500;
  let st = BG.start(kind, seed);
  const log = { kind, seed, plies: 0, result: null, err: null };
  for (let i = 0; i < maxPlies; i++) {
    const stt = BG.status(st);
    if (stt.over) { log.result = stt.result; log.plies = i; return log; }
    const legal = BG.legal(st);
    if (!legal || !legal.length) {
      log.err = 'no-legal-but-not-over turn=' + st.turn + ' phase=' + st.phase;
      log.plies = i;
      return log;
    }
    const style = st.turn === 0 ? aStyle : bStyle;
    const mv = BG.move(st, style, seed + i * 17);
    if (!mv) { log.err = 'ai-null legal=' + legal.length; log.plies = i; return log; }
    // structural membership: JSON compare
    const ok = legal.some(x => JSON.stringify(x) === JSON.stringify(mv));
    if (!ok) {
      // some AIs return a move that is legal but key order differs — recheck loosely
      log.err = 'illegal-move ' + JSON.stringify(mv) + ' not in ' + legal.length + ' legal';
      log.plies = i;
      return log;
    }
    const beforeTurn = st.turn;
    BG.apply(st, mv, seed + i * 31);
    log.plies = i + 1;
  }
  log.err = 'timeout';
  return log;
}

const kinds = BG.kinds;
const N = 20;
const summary = {};
let failed = 0;
for (const k of kinds) {
  const rows = [];
  let wins = [0, 0, 0];
  for (let s = 1; s <= N; s++) {
    // random vs greedy, swapped on odd seeds so both sides get both styles
    const a = s % 2 ? 'random' : 'greedy';
    const b = s % 2 ? 'greedy' : 'random';
    const r = play(k, a, b, s * 99991 + 17, k === 'bg_chess' ? 400 : k === 'bg_nardy' ? 500 : 400);
    rows.push(r);
    if (r.err) failed++;
    if (r.result === 0) wins[0]++;
    else if (r.result === 1) wins[1]++;
    else if (r.result === 'draw') wins[2]++;
  }
  const errs = rows.filter(r => r.err);
  const plies = rows.filter(r => !r.err).map(r => r.plies);
  const avg = plies.length ? (plies.reduce((a, b) => a + b, 0) / plies.length).toFixed(1) : '-';
  summary[k] = { n: N, ok: N - errs.length, err: errs.length, p0: wins[0], p1: wins[1], draw: wins[2], avgPlies: avg, sampleErr: errs[0] || null };
  console.log(k, JSON.stringify(summary[k]));
  if (errs[0]) console.log('  first err:', errs[0].err, 'seed', errs[0].seed, 'plies', errs[0].plies);
}
console.log('FAILED', failed);
if (failed) process.exitCode = 1;
