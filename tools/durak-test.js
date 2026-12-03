// Durak rules self-test: every pair of cards x every trump suit against an independent oracle, plus full AI games
// where every defending move is re-checked. Run: node tools/durak-test.js
const B = require('../js/game/bg_logic.js'), G = B.GAMES.bg_durak;
const RANKS = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUITS = ['s', 'h', 'd', 'c'];
const cards = []; for (const r of RANKS) for (const s of SUITS) cards.push(r + s);
const val = (c) => RANKS.indexOf(c.slice(0, -1)), suit = (c) => c.slice(-1);
// oracle written straight from the rules: "def" covers "att"
function oracle(att, def, trump) {
  if (suit(def) === suit(att)) return val(def) > val(att);
  if (suit(def) === trump) return suit(att) !== trump;
  return false;
}
let bad = 0, n = 0;
for (const trump of SUITS) for (const a of cards) for (const d of cards) {
  if (a === d) continue; n++;
  if (G.beats(a, d, trump) !== oracle(a, d, trump)) { bad++; if (bad < 10) console.log('RULE MISMATCH', 'attack', a, 'defend', d, 'trump', trump); }
}
console.log('pairs checked', n, 'mismatches', bad);
// legal "beat" moves for a defender holding the whole deck against each attack card
let bad2 = 0;
for (const trump of SUITS) for (const a of cards) {
  const st = { kind: 'bg_durak', deck: ['6s'], hands: [[], cards.filter(c => c !== a)], trump, trumpCard: '6' + trump, table: [{ a, d: null }], att: 0, def: 1, turn: 1, phase: 'defend', taking: 0, moves: 0 };
  const got = G.legal(st).filter(m => m.t === 'beat').map(m => m.c).sort().join(), want = cards.filter(c => c !== a && oracle(a, c, trump)).sort().join();
  if (got !== want) { bad2++; console.log('LEGAL MISMATCH', a, trump); }
}
console.log('legal-move sets checked', SUITS.length * cards.length, 'mismatches', bad2);
// full games: AI vs random, AI vs AI; every beat verified, every table pair must be a real cover
let bad3 = 0, games = 0, unfinished = 0;
for (let seed = 1; seed <= 400; seed++) for (const styles of [['ai', 'random'], ['random', 'ai'], ['ai', 'ai'], ['random', 'random']]) {
  const st = B.start('bg_durak', seed); games++; let guard = 0;
  while (!B.status(st).over && guard++ < 1500) {
    const side = st.turn, mv = B.move(st, styles[side], seed + guard); if (!mv) break;
    if (mv.t === 'beat') { const need = st.table.find(p => !p.d); if (!need || !oracle(need.a, mv.c, st.trump)) { bad3++; console.log('ILLEGAL BEAT in game', seed, styles, need && need.a, mv.c, st.trump); } }
    B.apply(st, mv);
    for (const p of st.table) if (p.d && !oracle(p.a, p.d, st.trump)) { bad3++; console.log('BAD PAIR', p.a, p.d, st.trump); }
  }
  if (!B.status(st).over) unfinished++;
}
console.log('games', games, 'illegal', bad3, 'unfinished', unfinished);
process.exit(bad || bad2 || bad3 ? 1 : 0);
