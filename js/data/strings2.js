'use strict';
// ===== Strings added in milestone 2 (merged into STR) =====
Object.assign(STR.ru, {
  fishBite: 'Клюёт! Жми удар, когда метка в зелёной зоне', fishLost: 'Сорвалась...', fishBig: 'Крупная рыба! +2', fishMiss: 'Мимо — рыба ушла', bossRage: 'Босс в ярости! Уворачивайся от красных зон', tt_general: 'Лавка', tt_gunsmith: 'Оружейник', tt_medic: 'Лекарь',
});
Object.assign(STR.en, {
  fishBite: 'Bite! Strike when the marker is in the green zone', fishLost: 'It got away...', fishBig: 'Big catch! +2', fishMiss: 'Missed, the fish is gone', bossRage: 'The boss is enraged! Dodge the red zones', tt_general: 'General store', tt_gunsmith: 'Gunsmith', tt_medic: 'Medic',
});

Object.assign(STR.ru, {
  rankUp: 'Новый ранг', mU: ' м', secU: 'с', dmgW: 'урона', rank: 'Ранг', tower: 'Радиовышка', towerGo: 'Запустить сигнал',
  st_title: 'Мёртвый сигнал', st_go: 'В путь',
  st_intro: 'Эфир молчит уже год. Говорят, старая радиовышка за лесом ещё цела. Собери рацию, батарейки и детали антенны — запусти сигнал, и выжившие узнают, что мы здесь.',
  st_radio: 'Найди рацию', st_radio_ok: 'Рация есть',
  st_batt: 'Собери 2 батарейки', st_batt_ok: 'Батарейки есть',
  st_ant: 'Найди 3 детали антенны (лагеря бандитов, пещеры, боссы)', st_ant_ok: 'Антенна собрана',
  st_tower: 'Запусти сигнал на радиовышке', st_tower_ok: 'Сигнал пошёл! Твари идут на звук — держи вышку!',
  st_defend: 'Удержи радиовышку', st_wave: 'Волна', st_fled: 'Ты бросил вышку — сигнал прервался. Детали у тебя, попробуй снова.',
  st_need: 'Для запуска нужно', st_done: 'Сигнал восстановлен', st_done_t: 'Вышка работает. В эфире — голоса выживших.',
  st_win: 'Сигнал восстановлен! +400 ¢',
  st_win_title: 'Эфир ожил',
  st_win_text: '«…приём, приём! Говорит лагерь «Рассвет». Мы слышим вас!» Выжившие знают, что ты жив. Мир всё ещё опасен — но теперь ты не один. Исследуй дальше, поднимай ранг и бей боссов.',
});
Object.assign(STR.en, {
  rankUp: 'Rank up', mU: ' m', secU: 's', dmgW: 'damage', rank: 'Rank', tower: 'Radio tower', towerGo: 'Start the signal',
  st_title: 'Dead Signal', st_go: 'Let\'s go',
  st_intro: 'The airwaves have been silent for a year. They say the old radio tower past the woods still stands. Get a walkie-talkie, batteries and antenna parts — start the signal, and survivors will know we are here.',
  st_radio: 'Find a walkie-talkie', st_radio_ok: 'Walkie-talkie found',
  st_batt: 'Collect 2 batteries', st_batt_ok: 'Batteries collected',
  st_ant: 'Find 3 antenna parts (bandit camps, caves, bosses)', st_ant_ok: 'Antenna assembled',
  st_tower: 'Start the signal at the radio tower', st_tower_ok: 'Signal is on! Creatures are coming to the noise — hold the tower!',
  st_defend: 'Hold the radio tower', st_wave: 'Wave', st_fled: 'You left the tower — the signal dropped. You still have the parts, try again.',
  st_need: 'To start it you need', st_done: 'Signal restored', st_done_t: 'The tower works. Survivors\' voices on the air.',
  st_win: 'Signal restored! +400 ¢',
  st_win_title: 'The air is alive',
  st_win_text: '"…come in, come in! This is Dawn camp. We hear you!" The survivors know you are alive. The world is still dangerous — but you are not alone any more. Explore on, raise your rank and hunt the bosses.',
});
// ---- milestone 3: home base, crafting, traps, achievements ----
Object.assign(STR.ru, {
  workbench: 'Верстак', craftT: 'Крафт', upgT: 'Улучшения дома', stashT: 'Сундук', achTab: 'Достижения', craftB: 'Сделать', build: 'Построить', takeB: 'Взять', putB: 'В сундук',
  craftHint: 'Материалы берутся из рюкзака и из сундука.', needBench: 'Нужен «Верстак II»', noMats: 'Не хватает материалов', stashFull: 'Сундук полон',
  sleepDay: 'Спать можно вечером и ночью (после 19:00)', slept: 'Ты выспался, сохранено', sleepA: 'Спать', craftA: 'Верстак', stashA: 'Сундук', homeName: 'Твоя хижина',
  trapOut: 'Капкан ставится только снаружи', trapMax: 'Не больше 6 капканов', trapNo: 'Здесь не поставить', achT: 'Достижение',
  up_garden: 'Огород у хижины', up_garden_d: 'Грядка с томатами: поливай и собирай урожай каждый день.',
  up_stash: 'Большой сундук', up_stash_d: 'Сундук на 24 ячейки вместо 12.',
  up_bench: 'Верстак II', up_bench_d: 'Рецепты: патроны 5,45, бита с гвоздями, бронежилет.',
  a_blood: 'Первый бой', a_blood_d: 'Победи первого врага', a_hunter: 'Охотник', a_hunter_d: '50 убийств', a_slayer: 'Истребитель', a_slayer_d: '250 убийств',
  a_boss1: 'Колосс пал', a_boss1_d: 'Убей босса', a_boss5: 'Гроза боссов', a_boss5_d: 'Убей 5 боссов', a_fisher: 'Рыбак', a_fisher_d: 'Поймай 10 рыб',
  a_crafter: 'Мастер на все руки', a_crafter_d: 'Сделай вещь на верстаке', a_maker: 'Механик', a_maker_d: 'Сделай 25 вещей', a_trapper: 'Капканщик', a_trapper_d: '10 врагов в капканах',
  a_looter: 'Мародёр', a_looter_d: 'Открой 50 тайников', a_rich: 'Богач', a_rich_d: 'Накопи 1000 монет', a_day7: 'Неделя', a_day7_d: 'Доживи до 7-го дня', a_day30: 'Старожил', a_day30_d: 'Доживи до 30-го дня',
  a_rank5: 'Ветеран', a_rank5_d: 'Ранг 5', a_rank10: 'Легенда пустошей', a_rank10_d: 'Ранг 10', a_far: 'Путник', a_far_d: 'Уйди на 500 м от старта', a_deep: 'Первопроходец', a_deep_d: 'Уйди на 1500 м от старта',
  a_home: 'Свой угол', a_home_d: 'Построй все улучшения хижины', a_sleeper: 'Режим', a_sleeper_d: 'Поспи дома 5 ночей', a_signal: 'Голос в эфире', a_signal_d: 'Восстанови сигнал',
  st_intro: 'Эфир молчит уже год. Говорят, старая радиовышка за лесом ещё цела. Собери рацию, батарейки и детали антенны — запусти сигнал, и выжившие узнают, что мы здесь. Рядом твоя хижина: кровать, сундук и верстак.',
});
Object.assign(STR.en, {
  workbench: 'Workbench', craftT: 'Crafting', upgT: 'Home upgrades', stashT: 'Stash', achTab: 'Achievements', craftB: 'Craft', build: 'Build', takeB: 'Take', putB: 'Store',
  craftHint: 'Materials are taken from the backpack and from the stash.', needBench: 'Needs "Workbench II"', noMats: 'Not enough materials', stashFull: 'Stash is full',
  sleepDay: 'You can sleep in the evening and at night (after 19:00)', slept: 'Well rested, game saved', sleepA: 'Sleep', craftA: 'Workbench', stashA: 'Stash', homeName: 'Your cabin',
  trapOut: 'Traps can only be placed outdoors', trapMax: 'No more than 6 traps', trapNo: 'Can\'t place it here', achT: 'Achievement',
  up_garden: 'Cabin garden', up_garden_d: 'A tomato bed: water it and pick a harvest every day.',
  up_stash: 'Big stash', up_stash_d: 'Stash with 24 slots instead of 12.',
  up_bench: 'Workbench II', up_bench_d: 'Recipes: 5.45 ammo, spiked bat, body armor.',
  a_blood: 'First fight', a_blood_d: 'Defeat your first enemy', a_hunter: 'Hunter', a_hunter_d: '50 kills', a_slayer: 'Slayer', a_slayer_d: '250 kills',
  a_boss1: 'The Colossus falls', a_boss1_d: 'Kill a boss', a_boss5: 'Boss breaker', a_boss5_d: 'Kill 5 bosses', a_fisher: 'Angler', a_fisher_d: 'Catch 10 fish',
  a_crafter: 'Handyman', a_crafter_d: 'Craft an item at the workbench', a_maker: 'Mechanic', a_maker_d: 'Craft 25 items', a_trapper: 'Trapper', a_trapper_d: 'Catch 10 enemies in traps',
  a_looter: 'Scavenger', a_looter_d: 'Open 50 containers', a_rich: 'Rich', a_rich_d: 'Hold 1000 coins', a_day7: 'One week', a_day7_d: 'Survive to day 7', a_day30: 'Old-timer', a_day30_d: 'Survive to day 30',
  a_rank5: 'Veteran', a_rank5_d: 'Reach rank 5', a_rank10: 'Wasteland legend', a_rank10_d: 'Reach rank 10', a_far: 'Wanderer', a_far_d: 'Go 500 m from the start', a_deep: 'Pathfinder', a_deep_d: 'Go 1500 m from the start',
  a_home: 'Home sweet home', a_home_d: 'Build every cabin upgrade', a_sleeper: 'Routine', a_sleeper_d: 'Sleep at home 5 nights', a_signal: 'Voice on the air', a_signal_d: 'Restore the signal',
  st_intro: 'The airwaves have been silent for a year. They say the old radio tower past the woods still stands. Get a walkie-talkie, batteries and antenna parts — start the signal, and survivors will know we are here. Your cabin is nearby: bed, stash and workbench.',
});
// ===== milestone 4: field-kit UI, weather =====
Object.assign(STR.ru, { sigLost: 'Сигнал потерян', scanning: 'Поиск сигнала…', sigFound: 'Сигнал пойман', wx_rain: 'Начинается дождь', wx_fog: 'Опускается туман', wx_clear: 'Небо проясняется', wx_storm: 'Гроза!' });
Object.assign(STR.en, { sigLost: 'Signal lost', scanning: 'Scanning…', sigFound: 'Carrier locked', wx_rain: 'It starts to rain', wx_fog: 'Fog rolls in', wx_clear: 'The sky clears', wx_storm: 'Thunderstorm!' });

Object.assign(STR.ru, {
  skillTree: 'Навыки', skillPt: 'очко навыка', skillPts: 'Очки', skNeed: 'Сначала предыдущий навык', skMax: 'Максимум',
  skRespec: 'Сброс', skRespecOk: 'Навыки сброшены', skRespecInv: 'Освободи рюкзак, чтобы сбросить навыки',
  skStun: 'СТАН', skHint: 'Одно очко за каждый новый ранг. Бонус ранга (+10 HP и +5% урона) остаётся.',
  skBr_f: 'Боец', skBr_s: 'Выживальщик', skBr_t: 'Торговец',
  sk_f_dmg: 'Удар', sk_f_dmg_d: '+8% урона за уровень',
  sk_f_crit: 'Крит', sk_f_crit_d: '+6% шанс критического удара (×1.5) за уровень',
  sk_f_spd: 'Скорость атаки', sk_f_spd_d: '+10% к скорости атаки за уровень',
  sk_f_stun: 'Оглушение битой', sk_f_stun_d: '25% шанс оглушить удар битой за уровень',
  sk_f_ammo: 'Экономия патронов', sk_f_ammo_d: '15% шанс не потратить патрон за уровень',
  sk_s_hp: 'Запас сил', sk_s_hp_d: '+15 к запасу здоровья за уровень',
  sk_s_hunger: 'Стойкость', sk_s_hunger_d: 'Голод расходуется на 15% медленнее за уровень',
  sk_s_regen: 'Регенерация', sk_s_regen_d: '+50% к восстановлению здоровья за уровень',
  sk_s_forage: 'Добыча', sk_s_forage_d: 'Больше рыбы и урожая с огорода',
  sk_s_move: 'Походка', sk_s_move_d: '+8% к скорости движения за уровень',
  sk_t_price: 'Торг', sk_t_price_d: 'Покупка −8%, продажа +8% за уровень',
  sk_t_loot: 'Добыча монет', sk_t_loot_d: '+20% монет с врагов за уровень',
  sk_t_rare: 'Редкость', sk_t_rare_d: 'Выше шанс редкого лута',
  sk_t_bag: 'Рюкзак', sk_t_bag_d: '+2 ячейки инвентаря за уровень',
  a_skilled: 'Ученик пустошей', a_skilled_d: 'Вложи 8 очков навыков',
  a_respec: 'Передумал', a_respec_d: 'Сбрось дерево навыков',
  whTitle: 'Колесо призов', whSpin: 'Крутить', whWait: 'Следующий спин', whAd: 'Крутить за рекламу',
  whAdHint: 'Ещё один спин сегодня после рекламы', whReady: 'Спин готов', whPrize: 'Приз',
  whNone: 'Спин недоступен', whCd: 'через',
  whs_c25: '25¢', whs_c80: '80¢', whs_med: 'Аптечка', whs_food: 'Еда', whs_ammo: 'Патроны',
  whs_rare: 'Редкое', whs_vrare: 'Джекпот', whs_xp: '+80 XP',
  wh_c25: '25 монет', wh_c80: '80 монет', wh_med: 'Аптечка', wh_food: 'Еда и вода',
  wh_ammo: 'Патроны', wh_rare: 'Редкая вещь', wh_vrare: 'Очень редкая вещь', wh_xp: '+80 опыта'
});
Object.assign(STR.en, {
  skillTree: 'Skills', skillPt: 'skill point', skillPts: 'Points', skNeed: 'Requires the previous skill', skMax: 'Maxed',
  skRespec: 'Reset', skRespecOk: 'Skills reset', skRespecInv: 'Free some backpack slots to reset skills',
  skStun: 'STUN', skHint: 'One point per new rank. The rank bonus (+10 HP and +5% damage) stays.',
  skBr_f: 'Fighter', skBr_s: 'Survivor', skBr_t: 'Trader',
  sk_f_dmg: 'Strike', sk_f_dmg_d: '+8% damage per rank',
  sk_f_crit: 'Crit', sk_f_crit_d: '+6% critical chance (×1.5) per rank',
  sk_f_spd: 'Attack speed', sk_f_spd_d: '+10% attack speed per rank',
  sk_f_stun: 'Bat stun', sk_f_stun_d: '25% chance to stun with a bat per rank',
  sk_f_ammo: 'Ammo saver', sk_f_ammo_d: '15% chance not to spend a round per rank',
  sk_s_hp: 'Vitality', sk_s_hp_d: '+15 max HP per rank',
  sk_s_hunger: 'Endurance', sk_s_hunger_d: 'Hunger drains 15% slower per rank',
  sk_s_regen: 'Regeneration', sk_s_regen_d: '+50% HP regeneration per rank',
  sk_s_forage: 'Foraging', sk_s_forage_d: 'Better fishing and garden yield',
  sk_s_move: 'Stride', sk_s_move_d: '+8% move speed per rank',
  sk_t_price: 'Haggle', sk_t_price_d: 'Buy 8% cheaper, sell 8% higher per rank',
  sk_t_loot: 'Coin haul', sk_t_loot_d: '+20% coins from enemies per rank',
  sk_t_rare: 'Fortune', sk_t_rare_d: 'Better chance of rare loot',
  sk_t_bag: 'Pack', sk_t_bag_d: '+2 inventory slots per rank',
  a_skilled: 'Wasteland student', a_skilled_d: 'Spend 8 skill points',
  a_respec: 'Second thoughts', a_respec_d: 'Reset the skill tree',
  whTitle: 'Prize wheel', whSpin: 'Spin', whWait: 'Next spin', whAd: 'Spin for an ad',
  whAdHint: 'One extra spin today after a rewarded ad', whReady: 'Spin ready', whPrize: 'Prize',
  whNone: 'Spin unavailable', whCd: 'in',
  whs_c25: '25¢', whs_c80: '80¢', whs_med: 'Kit', whs_food: 'Food', whs_ammo: 'Ammo',
  whs_rare: 'Rare', whs_vrare: 'Jackpot', whs_xp: '+80 XP',
  wh_c25: '25 coins', wh_c80: '80 coins', wh_med: 'Medkit', wh_food: 'Food and water',
  wh_ammo: 'Ammo', wh_rare: 'Rare item', wh_vrare: 'Very rare item', wh_xp: '+80 XP'
});

Object.assign(STR.ru, {
  npcHelp: 'На помощь!', npcBark: 'Гав!', npcDefend: 'Прочь!', npcDown: 'Без сознания', npcThanks: 'Спасибо за защиту!'
});
Object.assign(STR.en, {
  npcHelp: 'Help!', npcBark: 'Woof!', npcDefend: 'Back off!', npcDown: 'Knocked out', npcThanks: 'Thanks for the rescue!'
});

Object.assign(STR.ru, {
  bossNear: 'Рядом опасный противник!', bossNight: 'Ночной охотник вышел на след!',
  st_lair: 'Найти логово рядом', st_lair_ok: 'Логово найдено',
  lairName: 'Логово', miniNear: 'Элитный страж рядом!'
});
Object.assign(STR.en, {
  bossNear: 'A dangerous foe is nearby!', bossNight: 'A night hunter is on your trail!',
  st_lair: 'Find the nearby lair', st_lair_ok: 'Lair found',
  lairName: 'Lair', miniNear: 'An elite guardian is nearby!'
});

Object.assign(STR.ru, {
  caveExit: 'ВЫХОД'
});
Object.assign(STR.en, {
  caveExit: 'EXIT'
});

Object.assign(STR.ru, {
  music: 'Музыка',
  readPaper: 'Читать',
  paperVirusT: 'Вестник выживших',
  paperVirus: 'В 2027 году появился неопознанный вирус, который убивал людей и животных и превращал их в мутантов. Учёные сообщили, что нашли фрагмент электронной карты внеземного происхождения, на которой были следы вируса. Возможно, если найти все части этой карты и соединить их, удастся узнать, откуда появился опасный вирус.',
  paperRobotT: 'Экстренный выпуск',
  paperRobot: 'Роботы сошли с ума! Их искусственный интеллект дал сбой! Роботы по всему миру стали сражаться за свои права! Будьте осторожны! Не подходите к роботам близко!',
  swampWarn: 'Топь! Уходите, пока не засосало.',
  swampSink: 'Вас затягивает топь!',
  swampOk: 'Вы выбрались из топи.',
  ufoLine: 'Давно я такого не видел. Буквально вчера в небе пролетела летающая тарелка — светилась и скрылась за лесом. Если б сам не видел, не поверил бы.',
  fetchHello: 'Помоги, если не занят. Мне нужно кое-что найти.',
  fetchMore: 'Есть для тебя ещё одно дело.',
  fetchAll: 'Ты принёс всё, о чём я просила. Если снова понадобится помощь — я придумаю новые поручения.',
  starterChest: 'В сундуке у стены лежит оружие.',
  ammoActive: 'Патроны',
  ammoRDShort: '×2 5,45',
  ammoRShort: '5,45',
  ammoPistolShort: '9 мм',
  ammoSet: 'Выбраны патроны',
  pickGender: 'Кто ты?',
  gender: 'Пол персонажа',
  genderM: 'Мужчина',
  genderF: 'Женщина',
  cardCol: 'Коллекция карт',
  stampCol: 'Коллекция марок',
  cardHave: 'Эта карта уже есть.',
  stampHave: 'Эта марка уже есть.',
  cardDone: 'Полная колода! +200 ¢ и Клинок колоды.',
  stampDone: 'Все марки собраны! +350 ¢ и Плащ коллекционера.',
  pickCard: 'Взять карту',
  pickStamp: 'Взять марку',
  enterCar: 'Сесть в машину',
  exitCar: 'Выйти из машины',
  refuel: 'Заправить',
  refueled: 'Бак заправлен.',
  noFuel: 'Нет бензина.',
  needPetrol: 'Нужна канистра бензина.',
  mountHorse: 'Сесть в седло',
  dismountHorse: 'Спешиться',
  needSaddle: 'Нужно седло.',
  needHay: 'Лошадь нужно покормить сеном.',
  fuel: 'Бензин',
  dogFollow: 'Пёс теперь идёт за тобой.',
  dogAlready: 'С тобой уже идёт друг.'
});
Object.assign(STR.en, {
  music: 'Music',
  readPaper: 'Read',
  paperVirusT: 'Survivors’ Gazette',
  paperVirus: 'In 2027 an unidentified virus appeared, killing people and animals and turning them into mutants. Scientists reported finding a fragment of an electronic map of extraterrestrial origin that bore traces of the virus. If all the pieces of this map can be found and assembled, it may be possible to learn where the deadly virus came from.',
  paperRobotT: 'Emergency edition',
  paperRobot: 'Robots have gone mad! Their artificial intelligence has malfunctioned! Robots around the world have begun fighting for their rights! Be careful! Do not go near the robots!',
  swampWarn: 'A bog! Get out before you sink.',
  swampSink: 'The bog is pulling you under!',
  swampOk: 'You climbed out of the bog.',
  ufoLine: 'It’s been a long time since I’ve seen anything like that. Just yesterday a flying saucer crossed the sky — it glowed and vanished behind the forest. If I hadn’t seen it myself, I wouldn’t have believed it.',
  fetchHello: 'Help me if you have a moment. I need something found.',
  fetchMore: 'I’ve got another job for you.',
  fetchAll: 'You’ve brought everything I asked for. If I need help again, I’ll think of new errands.',
  starterChest: 'There’s a weapon in the chest by the wall.',
  ammoActive: 'Ammo',
  ammoRDShort: '×2 5.45',
  ammoRShort: '5.45',
  ammoPistolShort: '9mm',
  ammoSet: 'Ammo selected',
  pickGender: 'Who are you?',
  gender: 'Character',
  genderM: 'Male',
  genderF: 'Female',
  cardCol: 'Card collection',
  stampCol: 'Stamp collection',
  cardHave: 'You already have this card.',
  stampHave: 'You already have this stamp.',
  cardDone: 'The full deck! +200 ¢ and the Deck blade.',
  stampDone: 'Every stamp is found! +350 ¢ and the Collector’s cloak.',
  pickCard: 'Take card',
  pickStamp: 'Take stamp',
  enterCar: 'Get in',
  exitCar: 'Get out',
  refuel: 'Refuel',
  refueled: 'The tank is full.',
  noFuel: 'No petrol.',
  needPetrol: 'You need a petrol canister.',
  mountHorse: 'Mount',
  dismountHorse: 'Dismount',
  needSaddle: 'You need a saddle.',
  needHay: 'The horse needs hay first.',
  fuel: 'Fuel',
  dogFollow: 'The dog will follow you now.',
  dogAlready: 'A friend is already following you.'
});
