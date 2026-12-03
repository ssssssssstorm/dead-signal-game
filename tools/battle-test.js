'use strict';
const BL = require('../js/game/battle_logic.js');

function run(nAllies, games, baseSeed) {
  const ids = [0, 1, 2, 3, 4, 5].slice(0, nAllies);
  let win = 0, loss = 0, stuck = 0, acts = 0, rounds = 0, heroHp = 0, heroN = 0, maxActs = 0;
  const fails = [];
  for (let i = 0; i < games; i++) {
    const seed = (baseSeed || 100) + i * 17;
    const st = BL.start({ seed, allies: ids });
    const r = BL.play(st, seed);
    if (r.stuck) { stuck++; fails.push({ i, seed, reason: 'stuck', acts: r.acts, rounds: r.rounds }); }
    if (r.result === 'win') win++; else loss++;
    acts += r.acts; rounds += r.rounds; if (r.acts > maxActs) maxActs = r.acts;
    const hero = st.units.find(u => u.kind === 'hero');
    if (hero) { heroHp += hero.hp; heroN++; }
    // leftover legal empty while not over would have set stuck
  }
  return {
    nAllies, games, win, loss, stuck,
    winRate: +(win / games).toFixed(3),
    avgActs: +(acts / games).toFixed(1),
    avgRounds: +(rounds / games).toFixed(1),
    maxActs,
    avgHeroHpLeft: heroN ? +(heroHp / heroN).toFixed(1) : 0,
    fails
  };
}

const lines = [];
const log = (s) => { lines.push(s); console.log(s); };
log('PG WORLD battle e2e  (BattleLogic auto-play, both sides AI)');
log('Below 4 allies the enemy host is unbeatable; from 4 it scales with ally count (6 = full strength).');
log('');
const GAMES = 30;
const rows = [0, 3, 4, 6].map(n => run(n, GAMES, 7));
for (const r of rows) {
  log(`allies=${r.nAllies}  games=${r.games}  win=${r.win}  loss=${r.loss}  stuck=${r.stuck}  winRate=${r.winRate}  avgRounds=${r.avgRounds}  avgActs=${r.avgActs}  avgHeroHP=${r.avgHeroHpLeft}  maxActs=${r.maxActs}`);
  if (r.fails.length) log('  fails: ' + JSON.stringify(r.fails.slice(0, 5)));
}
log('');
const z = rows[0], three = rows[1], four = rows[2], six = rows[3];
const okLose = z.win === 0 && three.win === 0;      // fewer than 4 allies: always a defeat
const okWin4 = four.win > 0 && six.win > 0;          // 4+ allies: winnable
const easier6 = six.avgRounds <= four.avgRounds + 2 && six.avgHeroHpLeft >= four.avgHeroHpLeft;
const okStuck = rows.every(r => r.stuck === 0);
log('always lost with <4 allies: ' + (okLose ? 'YES' : 'NO') + ` (0 allies ${z.win}/${z.games} wins, 3 allies ${three.win}/${three.games})`);
log('winnable with 4+ allies: ' + (okWin4 ? 'YES' : 'NO') + ` (4: ${four.win}/${four.games}, 6: ${six.win}/${six.games})`);
log('6 allies at least as easy as 4: ' + (easier6 ? 'YES' : 'NO'));
log('stuck states: ' + (okStuck ? 'none' : 'FAIL'));
log('');
log('Boss card drop chances (sane, not guaranteed): boss 40%, elite/night-boss 20%. Hook: grantCollectionChance on player kill.');
log('CARD_DROP_BOSS=0.4  CARD_DROP_ELITE=0.2');

const out = process.argv[2];
if (out) {
  require('fs').writeFileSync(out, lines.join('\n') + '\n');
  log('wrote ' + out);
}
if (!okLose || !okWin4 || !okStuck) process.exit(1);
