'use strict';
// ===== Items: 4 rarity tiers (brief: common junk / uncommon / rare usable / very rare boss drops) =====
// Fields: r rarity 0..3, p base price (traders buy at ~40%, sell at 100%), ru/en names, dru/den descriptions,
// food: hunger restored, hp: health restored, w: weapon {dmg, melee|gun, ammo, burst, range}, armor: damage reduction 0..1,
// tool: usable held item (rod, watering can, feed), stack: max per slot (default 99), q: can be asked for in "bring" quests.
const RARITY = [
  { id: 0, col: '#a7a39a', ru: 'Частый', rau: 'Частый', en: 'Common' },
  { id: 1, col: '#6cc04a', ru: 'Редкий', rau: 'Редкий', en: 'Rare' },
  { id: 2, col: '#4aa2f0', ru: 'Очень редкий', rau: 'Очень редкий', en: 'Very rare' },
  { id: 3, col: '#f2a83a', ru: 'Легендарный', rau: 'Легендарный', en: 'Legendary' },
];
const ITEMS = {
  // ---- common: junk, sells for a few coins
  can:        { r: 0, p: 3,  ru: 'Пустая банка', rau: 'Пустую банку', en: 'Empty can', dru: 'Хлам. Можно сдать торговцу.', den: 'Junk. A trader will take it.' },
  scrap:      { r: 0, p: 4,  ru: 'Металлолом', rau: 'Металлолом', en: 'Scrap metal', dru: 'Ржавые обрезки металла.', den: 'Rusty bits of metal.' },
  boot:       { r: 0, p: 2,  ru: 'Старый ботинок', rau: 'Старый ботинок', en: 'Old boot', dru: 'Без пары. Без шнурков.', den: 'No pair. No laces.' },
  phone:      { r: 0, p: 5,  ru: 'Разбитый телефон', rau: 'Разбитый телефон', en: 'Broken phone', dru: 'Сети всё равно нет.', den: 'No signal anyway.' },
  bottle:     { r: 0, p: 2,  ru: 'Пустая бутылка', rau: 'Пустую бутылку', en: 'Empty bottle', dru: 'Пригодится под воду.', den: 'Could hold water.' },
  tape:       { r: 0, p: 4,  ru: 'Изолента', rau: 'Изоленту', en: 'Duct tape', dru: 'Чинит почти всё.', den: 'Fixes almost anything.' },
  rag:        { r: 0, p: 2,  ru: 'Тряпка', rau: 'Тряпку', en: 'Rag', dru: 'Грязная, но сухая.', den: 'Dirty, but dry.' },
  keys:       { r: 0, p: 3,  ru: 'Связка ключей', rau: 'Связку ключей', en: 'Bunch of keys', dru: 'От чьей-то прошлой жизни.', den: 'From someone\'s old life.' },
  toy:        { r: 0, p: 3,  ru: 'Плюшевый мишка', rau: 'Плюшевого мишку', en: 'Teddy bear', dru: 'Потрёпанный. Кто-то его любил.', den: 'Worn out. Someone loved it.' },
  newspaper:  { r: 0, p: 2,  ru: 'Старая газета', rau: 'Старую газету', en: 'Old newspaper', dru: '«Вирус под контролем» — гласит заголовок.', den: '"Virus under control", the headline says.' },
  // ---- uncommon: worth more, food, quest items
  battery:    { r: 1, p: 9,  ru: 'Батарейка', rau: 'Батарейку', en: 'Battery', dru: 'Ещё держит заряд.', den: 'Still holds a charge.', q: 1 },
  book:       { r: 1, p: 7,  ru: 'Книга', rau: 'Книгу', en: 'Book', dru: 'Есть что почитать у костра.', den: 'Something to read by the fire.', q: 1 },
  matches:    { r: 1, p: 7,  ru: 'Спички', rau: 'Спички', en: 'Matches', dru: 'Сухие. Большая ценность.', den: 'Dry. Worth a lot.', q: 1 },
  mushrooms:  { r: 1, p: 6,  ru: 'Грибы', rau: 'Грибы', en: 'Mushrooms', dru: 'Собраны в лесу. Голод -15.', den: 'Picked in the forest. Hunger -15.', q: 1, food: 15, hp: 2 },
  berries:    { r: 1, p: 4,  ru: 'Ягоды', rau: 'Ягоды', en: 'Berries', dru: 'С лесного куста. Голод -10.', den: 'From a forest bush. Hunger -10.', food: 10, hp: 2 },
  water:      { r: 1, p: 8,  ru: 'Бутылка воды', rau: 'Бутылку воды', en: 'Water bottle', dru: 'Чистая вода. +10 HP.', den: 'Clean water. +10 HP.', q: 1, food: 5, hp: 10 },
  food:       { r: 1, p: 12, ru: 'Консервы', rau: 'Консервы', en: 'Canned food', dru: 'Тушёнка. Голод -45, +10 HP.', den: 'Stew. Hunger -45, +10 HP.', q: 1, food: 45, hp: 10 },
  tomato:     { r: 1, p: 5,  ru: 'Помидор', rau: 'Помидор', en: 'Tomato', dru: 'С огорода. Голод -12.', den: 'From the garden. Hunger -12.', q: 1, food: 12, hp: 3 },
  fish:       { r: 1, p: 11, ru: 'Рыба', rau: 'Рыбу', en: 'Fish', dru: 'Свежий улов. Голод -30.', den: 'Fresh catch. Hunger -30.', q: 1, food: 30, hp: 5 },
  clothes:    { r: 1, p: 14, ru: 'Одежда', rau: 'Одежду', en: 'Clothes', dru: 'Тёплая куртка.', den: 'A warm jacket.', q: 1 },
  feed:       { r: 1, p: 6,  ru: 'Корм для животных', rau: 'Корм для животных', en: 'Animal feed', dru: 'Выбери и подойди к животному.', den: 'Select it and walk up to an animal.', tool: 1 },
  wateringcan:{ r: 1, p: 8,  ru: 'Лейка', rau: 'Лейку', en: 'Watering can', dru: 'Выбери и полей огород.', den: 'Select it and water a garden.', tool: 1 },
  flashlight: { r: 1, p: 18, ru: 'Фонарик', rau: 'Фонарик', en: 'Flashlight', dru: 'Светит в пещерах и ночью.', den: 'Lights up caves and nights.' },
  radio:      { r: 1, p: 16, ru: 'Рация', rau: 'Рацию', en: 'Walkie-talkie', dru: 'Только шипение в эфире.', den: 'Only static on the air.' },
  watch:      { r: 1, p: 15, ru: 'Наручные часы', rau: 'Наручные часы', en: 'Wristwatch', dru: 'Всё ещё идут.', den: 'Still ticking.' },
  bandage:    { r: 1, p: 10, ru: 'Бинт', rau: 'Бинт', en: 'Bandage', dru: '+25 HP.', den: '+25 HP.', hp: 25 },
  // ---- rare: usable gear, weapons, money
  medkit:     { r: 2, p: 35, ru: 'Аптечка', rau: 'Аптечку', en: 'Medkit', dru: 'Восстанавливает 60 HP.', den: 'Restores 60 HP.', q: 1, hp: 60, tool: 1 },
  rod:        { r: 2, p: 40, ru: 'Удочка', rau: 'Удочку', en: 'Fishing rod', dru: 'Выбери и подойди к воде, чтобы рыбачить.', den: 'Select it and walk up to water to fish.', tool: 1 },
  bat:        { r: 2, p: 45, ru: 'Бейсбольная бита', rau: 'Бейсбольную биту', en: 'Baseball bat', dru: 'Урон 15. Ближний бой.', den: 'Damage 15. Melee.', q: 1, w: { dmg: 15, melee: 1, range: 34 } },
  pistol:     { r: 2, p: 110, ru: 'Пистолет', rau: 'Пистолет', en: 'Pistol', dru: 'Урон 25. Продаётся с 12 патронами.', den: 'Damage 25. Comes with 12 rounds.', q: 1, w: { dmg: 25, gun: 1, ammo: 'ammo', range: 200 }, comes: ['ammo', 12] },
  rifle:      { r: 2, p: 220, ru: 'Автомат', rau: 'Автомат', en: 'Assault rifle', dru: 'Урон 14 x3, очередь. Продаётся с 30 патронами.', den: 'Damage 14 x3 per burst. Comes with 30 rounds.', q: 1, w: { dmg: 14, gun: 1, ammo: 'ammoR', burst: 3, range: 220 }, comes: ['ammoR', 30] },
  ammo:       { r: 2, p: 2,  ru: 'Патроны 9 мм', rau: 'Патроны 9 мм', en: '9mm rounds', dru: 'Для пистолета. Цена за штуку.', den: 'For the pistol. Price per round.', stack: 999 },
  ammoR:      { r: 2, p: 3,  ru: 'Патроны 5,45', rau: 'Патроны 5,45', en: '5.45 rounds', dru: 'Для автомата. Цена за штуку.', den: 'For the rifle. Price per round.', stack: 999 },
  ammoRD:     { r: 2, p: 7,  ru: 'Патроны 5,45 «Двойной урон»', rau: 'Патроны 5,45 «Двойной урон»', en: '5.45 high-power rounds', dru: 'Для автомата. Двойной урон за выстрел.', den: 'For the rifle. Double damage per shot.', stack: 999 },
  cash:       { r: 2, p: 50, ru: 'Пачка денег', rau: 'Пачку денег', en: 'Cash bundle', dru: 'Торговец даст за неё 50 монет.', den: 'A trader gives 50 coins for it.', full: 1 },
  armor:      { r: 2, p: 150, ru: 'Бронежилет', rau: 'Бронежилет', en: 'Body armor', dru: 'Защита 30%.', den: 'Defense 30%.', armor: 0.3 },
  // ---- very rare: boss drops, double damage / upgraded armor
  goldrifle:  { r: 3, p: 600, ru: 'Автомат «Двойной урон»', rau: 'Автомат «Двойной урон»', en: 'Rifle "Double Damage"', dru: 'Урон 28 x3. Падает с босса.', den: 'Damage 28 x3. Boss drop.', w: { dmg: 28, gun: 1, ammo: 'ammoR', burst: 3, range: 230 } },
  spikebat:   { r: 3, p: 320, ru: 'Бита с гвоздями', rau: 'Биту с гвоздями', en: 'Spiked bat', dru: 'Урон 30. Ближний бой.', den: 'Damage 30. Melee.', w: { dmg: 30, melee: 1, range: 36 } },
  heavyarmor: { r: 3, p: 520, ru: 'Улучшенная броня', rau: 'Улучшенную броню', en: 'Upgraded armor', dru: 'Защита 60%.', den: 'Defense 60%.', armor: 0.6 },
  trap:       { r: 1, p: 20, ru: 'Капкан', rau: 'Капкан', en: 'Bear trap', dru: 'Поставь на землю: 45 урона и обездвиживает врага.', den: 'Place it on the ground: 45 damage and roots the enemy.', q: 1 },
  stew:       { r: 1, p: 18, ru: 'Уха с томатами', rau: 'Уху с томатами', en: 'Fish & tomato stew', dru: 'Сварено в хижине. Голод -60, +15 HP.', den: 'Cooked at the cabin. Hunger -60, +15 HP.', q: 1, food: 60, hp: 15 },
  antenna:    { r: 3, p: 0, story: 1, ru: 'Деталь антенны', rau: 'Деталь антенны', en: 'Antenna part', dru: 'Нужна для радиовышки. Три штуки — и сигнал вернётся.', den: 'Needed for the radio tower. Three of them bring the signal back.' },
  trophy:     { r: 3, p: 420, ru: 'Сердце Колосса', rau: 'Сердце Колосса', en: 'Colossus heart', dru: 'Трофей с босса. Дорого стоит.', den: 'Boss trophy. Very valuable.' },
  goldwatch:  { r: 3, p: 260, ru: 'Золотые часы', rau: 'Золотые часы', en: 'Gold watch', dru: 'Чья-то реликвия. Дорогая.', den: 'Someone\'s heirloom. Valuable.' },
};
const WEAPONS = ['fist', 'bat', 'spikebat', 'pistol', 'rifle', 'goldrifle'];
const HELD = ['trap', 'bat', 'spikebat', 'pistol', 'rifle', 'goldrifle', 'rod', 'wateringcan', 'feed', 'medkit', 'flashlight', 'torch']; // can be held in hand (quick bar)
// loot tables by place; weights per rarity tier, then a random item of that tier from the pool
const LOOT = {
  house:  { w: [55, 32, 12, 1], pool: ['can', 'scrap', 'boot', 'phone', 'bottle', 'tape', 'rag', 'keys', 'toy', 'newspaper', 'battery', 'book', 'matches', 'water', 'food', 'clothes', 'flashlight', 'radio', 'watch', 'bandage', 'medkit', 'ammo', 'cash', 'rod', 'goldwatch'] },
  car:    { w: [60, 30, 10, 0], pool: ['can', 'scrap', 'phone', 'bottle', 'tape', 'keys', 'newspaper', 'battery', 'water', 'food', 'flashlight', 'radio', 'bandage', 'ammo', 'cash'] },
  cave:   { w: [35, 35, 25, 5], pool: ['scrap', 'boot', 'can', 'battery', 'matches', 'mushrooms', 'food', 'bandage', 'medkit', 'ammo', 'ammoR', 'cash', 'goldwatch', 'spikebat'] },
  human:  { w: [40, 40, 20, 0], pool: ['can', 'scrap', 'phone', 'tape', 'keys', 'battery', 'matches', 'water', 'food', 'bandage', 'ammo', 'ammoR', 'medkit', 'cash'] },
  boss:   { w: [0, 0, 30, 70], pool: ['medkit', 'cash', 'goldrifle', 'spikebat', 'heavyarmor', 'trophy', 'goldwatch', 'ammoRD'] },
};
function rollLoot(table, rnd = Math.random, depth = 0) { const T0 = LOOT[table]; let w0 = depth > 0 ? [T0.w[0] * (1 - 0.6 * depth), T0.w[1], T0.w[2] * (1 + 1.2 * depth), T0.w[3] ? T0.w[3] * (1 + 3 * depth) : depth * 2] : T0.w.slice(); const rare = typeof sk === 'function' ? sk('t_rare') : 0; if (rare) w0 = w0.map((w, i) => i >= 2 ? w * (1 + rare * 0.55) : w * Math.max(0.35, 1 - rare * 0.12)); const T = { pool: T0.pool, w: w0 }, tot = T.w.reduce((a, b) => a + b, 0); let v = rnd() * tot, tier = 0; for (; tier < 3; tier++) { v -= T.w[tier]; if (v < 0) break; }
  const pool = T.pool.filter(id => ITEMS[id].r === tier); const list = pool.length ? pool : T.pool; const id = list[Math.floor(rnd() * list.length)];
  const n = id === 'ammo' ? 6 + Math.floor(rnd() * 8) : (id === 'ammoR' || id === 'ammoRD') ? 10 + Math.floor(rnd() * 12) : 1; return { id, n }; }
