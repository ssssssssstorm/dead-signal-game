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
