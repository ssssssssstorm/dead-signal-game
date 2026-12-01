'use strict';
// ===== Stage 2 items: rarity weapons/armor (incl. fantasy), vehicle gear, collection rewards =====
Object.assign(ITEMS, {
  rustknife:  { r: 0, p: 18, ru: 'Ржавый нож', rau: 'Ржавый нож', en: 'Rusty knife', dru: 'Урон 9. Ближний бой.', den: 'Damage 9. Melee.', w: { dmg: 9, melee: 1, range: 26 } },
  shortbow:   { r: 1, p: 90, ru: 'Короткий лук', rau: 'Короткий лук', en: 'Short bow', dru: 'Урон 13. Нужны стрелы.', den: 'Damage 13. Uses arrows.', w: { dmg: 13, gun: 1, ammo: 'arrow', range: 180 } },
  leather:    { r: 1, p: 70, ru: 'Кожаный жилет', rau: 'Кожаный жилет', en: 'Leather vest', dru: 'Защита 15%.', den: 'Defense 15%.', armor: 0.15 },
  hunterbow:  { r: 2, p: 210, ru: 'Охотничий лук', rau: 'Охотничий лук', en: 'Hunter bow', dru: 'Урон 18. Нужны стрелы.', den: 'Damage 18. Uses arrows.', w: { dmg: 18, gun: 1, ammo: 'arrow', range: 210 } },
  raiderarmor:{ r: 2, p: 200, ru: 'Броня рейдера', rau: 'Броню рейдера', en: 'Raider armor', dru: 'Защита 40%.', den: 'Defense 40%.', armor: 0.4 },
  magicsword: { r: 3, p: 640, ru: 'Меч света', rau: 'Меч света', en: 'Sword of light', dru: 'Урон 36. Волшебный клинок.', den: 'Damage 36. A magic blade.', w: { dmg: 36, melee: 1, range: 38 } },
  staff:      { r: 3, p: 680, ru: 'Посох искры', rau: 'Посох искры', en: 'Spark staff', dru: 'Урон 24. Магический выстрел, патроны не нужны.', den: 'Damage 24. A magic bolt; no ammo.', w: { dmg: 24, gun: 1, range: 210, magic: 1 } },
  magicbow:   { r: 3, p: 700, ru: 'Лук бури', rau: 'Лук бури', en: 'Storm bow', dru: 'Урон 28. Нужны стрелы.', den: 'Damage 28. Uses arrows.', w: { dmg: 28, gun: 1, ammo: 'arrow', range: 240 } },
  magecloak:  { r: 3, p: 560, ru: 'Плащ мага', rau: 'Плащ мага', en: 'Mage cloak', dru: 'Защита 50%.', den: 'Defense 50%.', armor: 0.5 },
  arrow:      { r: 1, p: 2, ru: 'Стрелы', rau: 'Стрелы', en: 'Arrows', dru: 'Для лука.', den: 'For a bow.', stack: 999 },
  petrol:     { r: 2, p: 80, ru: 'Канистра бензина', rau: 'Канистру бензина', en: 'Petrol canister', dru: 'Можно заправить найденную машину.', den: 'Refuels a found car.' },
  saddle:     { r: 2, p: 160, ru: 'Седло', rau: 'Седло', en: 'Saddle', dru: 'Нужно, чтобы оседлать лошадь.', den: 'Needed to mount a horse.' },
  hay:        { r: 1, p: 12, ru: 'Сено', rau: 'Сено', en: 'Hay', dru: 'Корм для лошади. Нужно, чтобы сесть в седло.', den: 'Horse feed. Required to mount.', food: 0, stack: 99 },
  cardblade:  { r: 3, p: 0, ru: 'Клинок колоды', rau: 'Клинок колоды', en: 'Deck blade', dru: 'Награда за полную коллекцию карт. Урон 34.', den: 'Reward for a complete card set. Damage 34.', w: { dmg: 34, melee: 1, range: 36 } },
  alienblade: { r: 3, p: 0, unique: 1, ru: 'Плазменный клинок', rau: 'Плазменный клинок', en: 'Plasma blade', dru: 'Легендарный клинок из инопланетной лаборатории. Урон 40.', den: 'A legendary blade from the alien laboratory. Damage 40.', w: { dmg: 40, melee: 1, range: 40 } },
  genpart:    { r: 2, p: 0, story: 1, ru: 'Деталь генератора', rau: 'Деталь генератора', en: 'Generator part', dru: 'Нужна, чтобы починить генератор в лагере выживших. Нужно три штуки.', den: 'Needed to repair the survivors’ generator. You need three of them.' },
  stampcloak: { r: 3, p: 0, ru: 'Плащ коллекционера', rau: 'Плащ коллекционера', en: 'Collector’s cloak', dru: 'Награда за полную коллекцию марок. Защита 55%.', den: 'Reward for a complete stamp set. Defense 55%.', armor: 0.55 }
});
WEAPONS.push('rustknife', 'shortbow', 'hunterbow', 'magicsword', 'staff', 'magicbow', 'cardblade', 'alienblade');
HELD.push('rustknife', 'shortbow', 'hunterbow', 'magicsword', 'staff', 'magicbow', 'cardblade', 'alienblade');
if (LOOT.house) LOOT.house.pool.push('rustknife', 'leather', 'arrow', 'petrol');
if (LOOT.car) LOOT.car.pool.push('petrol', 'scrap', 'arrow');
if (LOOT.cave) LOOT.cave.pool.push('shortbow', 'leather', 'arrow', 'saddle', 'hay');
if (LOOT.human) LOOT.human.pool.push('rustknife', 'arrow', 'leather');
if (LOOT.boss) LOOT.boss.pool.push('magicsword', 'staff', 'magicbow', 'magecloak', 'hunterbow', 'raiderarmor', 'saddle', 'petrol');
