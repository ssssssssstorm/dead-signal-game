'use strict';
// ===== Enemy stats. sp: speed (units/s), aggro/leash radii, range: attack reach, ranged: shoots, coin: coins dropped,
// group: quest group (bandit | animal | monster), loot: LOOT table rolled on death with chance lootP. =====
const ENEMY = {
  bandit:  { hp: 55,  sp: 40, dmg: 7,  range: 110, ranged: 1, cd: 1.5, aggro: 170, coin: 8,  group: 'bandit',  loot: 'human', lootP: 0.6 },
  zombie:  { hp: 45,  sp: 20, dmg: 8,  range: 16,  cd: 1.2, aggro: 130, coin: 4,  group: 'monster', loot: 'human', lootP: 0.25 },
  mutant:  { hp: 95,  sp: 30, dmg: 12, range: 22,  cd: 1.1, aggro: 140, coin: 12, group: 'monster', loot: 'cave', lootP: 0.4 },
  mutdog:  { hp: 55,  sp: 62, dmg: 9,  range: 18,  cd: 0.9, aggro: 160, coin: 8,  group: 'monster' },
  boss:    { hp: 380, sp: 24, dmg: 24, range: 36,  cd: 1.6, aggro: 170, coin: 80, group: 'monster', boss: 1, loot: 'boss', lootP: 1 },
  wolf:    { hp: 38,  sp: 66, dmg: 7,  range: 18,  cd: 0.9, aggro: 160, coin: 5,  group: 'animal', pack: 1 },
  bear:    { hp: 110, sp: 46, dmg: 16, range: 24,  cd: 1.2, aggro: 120, coin: 11, group: 'animal' },
  tiger:   { hp: 80,  sp: 64, dmg: 14, range: 22,  cd: 1.0, aggro: 150, coin: 10, group: 'animal' },
  boar:    { hp: 50,  sp: 56, dmg: 10, range: 18,  cd: 1.0, aggro: 110, coin: 6,  group: 'animal', charge: 1 },
};
