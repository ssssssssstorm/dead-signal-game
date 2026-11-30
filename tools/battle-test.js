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
log('Enemies scale with ally count; 0 allies is weaker, 6 is full strength.');
log('');
const GAMES = 30;
const rows = [0, 3, 6].map(n => run(n, GAMES, 7));
for (const r of rows) {
  log(`allies=${r.nAllies}  games=${r.games}  win=${r.win}  loss=${r.loss}  stuck=${r.stuck}  winRate=${r.winRate}  avgRounds=${r.avgRounds}  avgActs=${r.avgActs}  avgHeroHP=${r.avgHeroHpLeft}  maxActs=${r.maxActs}`);
  if (r.fails.length) log('  fails: ' + JSON.stringify(r.fails.slice(0, 5)));
}
log('');
const z = rows[0], six = rows[2];
const ok0 = z.win > 0 && z.stuck === 0;
const easier6 = six.avgRounds < z.avgRounds && six.avgHeroHpLeft > z.avgHeroHpLeft;
const okStuck = rows.every(r => r.stuck === 0);
log('winnable with 0 allies: ' + (ok0 ? 'YES' : 'NO') + ` (${z.win}/${z.games})`);
log('clearly easier with 6 allies: ' + (easier6 ? 'YES' : 'NO') + ` (rounds ${z.avgRounds}→${six.avgRounds}, hero HP ${z.avgHeroHpLeft}→${six.avgHeroHpLeft})`);
log('stuck states: ' + (okStuck ? 'none' : 'FAIL'));
log('');
log('Boss card drop chances (sane, not guaranteed): boss 40%, elite/night-boss 20%. Hook: grantCollectionChance on player kill.');
log('CARD_DROP_BOSS=0.4  CARD_DROP_ELITE=0.2');

const out = process.argv[2];
if (out) {
  require('fs').writeFileSync(out, lines.join('\n') + '\n');
  log('wrote ' + out);
}
if (!ok0 || !okStuck || !easier6) process.exit(1);
