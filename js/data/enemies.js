'use strict';
// ===== Enemy stats. sp: speed (units/s), aggro/leash radii, range: attack reach, ranged: shoots, coin: coins dropped,
// group: quest group (bandit | animal | monster), loot: LOOT table rolled on death with chance lootP. =====
const ENEMY = {
  bandit:  { hp: 55,  sp: 40, dmg: 7,  range: 110, ranged: 1, cd: 1.5, aggro: 170, coin: 8,  group: 'bandit',  loot: 'human', lootP: 0.6 },
  zombie:  { hp: 45,  sp: 20, dmg: 8,  range: 16,  cd: 1.2, aggro: 130, coin: 4,  group: 'monster', loot: 'human', lootP: 0.25 },
  mutant:  { hp: 95,  sp: 30, dmg: 12, range: 22,  cd: 1.1, aggro: 140, coin: 12, group: 'monster', loot: 'cave', lootP: 0.4 },
  mutdog:  { hp: 55,  sp: 62, dmg: 9,  range: 18,  cd: 0.9, aggro: 160, coin: 8,  group: 'monster' },
  boss:    { hp: 760, sp: 24, dmg: 24, range: 36,  cd: 1.6, aggro: 170, coin: 80, group: 'monster', boss: 1, loot: 'boss', lootP: 1 },
  wolf:    { hp: 38,  sp: 66, dmg: 7,  range: 18,  cd: 0.9, aggro: 160, coin: 5,  group: 'animal', pack: 1 },
  bear:    { hp: 110, sp: 46, dmg: 16, range: 24,  cd: 1.2, aggro: 120, coin: 11, group: 'animal' },
  tiger:   { hp: 80,  sp: 64, dmg: 14, range: 22,  cd: 1.0, aggro: 150, coin: 10, group: 'animal' },
  boar:    { hp: 50,  sp: 56, dmg: 10, range: 18,  cd: 1.0, aggro: 110, coin: 6,  group: 'animal', charge: 1 },
  // stage 2
  skeleton: { hp: 40, sp: 28, dmg: 9,  range: 18, cd: 1.05, aggro: 130, coin: 6,  group: 'monster', loot: 'human', lootP: 0.3 },
  gargoyle: { hp: 60, sp: 70, dmg: 11, range: 20, cd: 0.95, aggro: 170, coin: 10, group: 'monster', loot: 'cave', lootP: 0.35, fly: 1, swoop: 1 },
  ghoul:    { hp: 70, sp: 52, dmg: 13, range: 20, cd: 0.85, aggro: 160, coin: 9,  group: 'monster', loot: 'human', lootP: 0.35, lunge: 1 },
  leshy:    { hp: 120,sp: 26, dmg: 16, range: 24, cd: 1.15, aggro: 110, coin: 14, group: 'monster', loot: 'cave', lootP: 0.45, ambush: 1 },
  dino:     { hp: 160,sp: 38, dmg: 20, range: 26, cd: 1.25, aggro: 130, coin: 18, group: 'monster', loot: 'cave', lootP: 0.5, charge: 1 },
  military: { hp: 80, sp: 42, dmg: 12, range: 160, ranged: 1, cd: 1.35, aggro: 180, coin: 14, group: 'military', faction: 'all', loot: 'human', lootP: 0.55 },
  robot:    { hp: 95, sp: 34, dmg: 14, range: 150, ranged: 1, cd: 1.4, aggro: 170, coin: 16, group: 'robot', faction: 'all', loot: 'cave', lootP: 0.5 },
  alien:    { hp: 70, sp: 40, dmg: 11, range: 22, cd: 0.95, aggro: 150, coin: 12, group: 'alien', loot: 'cave', lootP: 0.4, alien: 1 },
  alien2:   { hp: 95, sp: 32, dmg: 15, range: 26, cd: 1.1, aggro: 160, coin: 16, group: 'alien', loot: 'cave', lootP: 0.5, alien: 1 },
  alien3:   { hp: 55, sp: 72, dmg: 10, range: 20, cd: 0.85, aggro: 180, coin: 14, group: 'alien', loot: 'cave', lootP: 0.4, alien: 1, fly: 1, swoop: 1 },
  alienBoss:{ hp: 1040, sp: 28, dmg: 22, range: 36, cd: 1.45, aggro: 240, coin: 120, group: 'alien', loot: 'boss', lootP: 0, alien: 1, boss: 1 },
};

