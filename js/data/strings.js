'use strict';
// ===== RU/EN strings. Language: Yandex SDK environment (ysdk.environment.i18n.lang) > saved choice > browser language. =====
const STR = {
  ru: {
    title: 'PG WORLD', tagline: 'Выживание в мире без связи', start: 'Начать игру', cont: 'Продолжить игру', author: 'Автор идей: Дмитрий Стародымов',
    settings: 'Настройки', sound: 'Звук', music: 'Музыка', on: 'Вкл', off: 'Выкл', reset: 'Сбросить прогресс', resetQ: 'Начать заново? Весь прогресс будет удалён.', yes: 'Да', no: 'Нет', lang: 'Язык', close: 'Закрыть', map: 'Карта', minimap: 'Миникарта', mapYou: 'Вы', mapHome: 'Дом', mapTower: 'Вышка', mapTrader: 'Торговец', mapCave: 'Пещера', mapCamp: 'Лагерь', mapQuest: 'Задание',
    welcomeTitle: 'Информация', welcome: 'Добро пожаловать в мир, где неизвестный вирус уничтожил мировую систему, где многие люди превратились в монстров. Теперь каждый сам за себя! Пришло время отправиться в путешествие, чтобы выжить! Удачи тебе!', go: 'В путь',
    objectives: 'Задания', inventory: 'Инвентарь', journal: 'Журнал заданий', active: 'Активные', allq: 'Все задания (20)', doneq: 'Выполнено', trader: 'Торговец', buy: 'Купить', sell: 'Продать', budget: 'Бюджет торговца', yourItems: 'Ваши предметы', goods: 'Товары',
    bestiary: 'Бестиарий', chars: 'Персонажи', animals: 'Животные', monsters: 'Монстры', items: 'Предметы', reward: 'Награда', del: 'Удалить', delQ: 'Удалить задание из журнала?', empty: 'Нет активных заданий. Ищи гражданских в домах — у них есть работа.',
    talk: 'Говорить', readPaper: 'Читать', open: 'Обыскать', fish: 'Рыбачить', feed: 'Покормить', waterG: 'Полить', pick: 'Собрать', enter: 'Войти', exit: 'Выйти', tradeA: 'Торговать', hp: 'Здоровье', hunger: 'Сытость', coins: 'Монеты', ammo: 'Патроны', day: 'День',
    take: 'Взять задание', later: 'Не сейчас', questTaken: 'Задание добавлено в журнал', caught: 'Поймана рыба!', looted: 'Найдено', fed: 'Животное накормлено', watered: 'Огород полит', paused: 'ПАУЗА', emptyC: 'Пусто',
    hint: 'WASD — ходить, Shift — бег, E — действие, Пробел/ЛКМ — атака, 1-9 — предметы, I — инвентарь, J — журнал', showcase: '', sold: 'Продано', bought: 'Куплено', noMoney: 'Не хватает монет', noBudget: 'У торговца нет денег', invFull: 'Инвентарь полон',
    tiers: 'Редкость', menu: 'Меню', resume: 'Продолжить', defense: 'Защита', dmg: 'Урон', price: 'Цена', cave: 'Пещера', boss: 'БОСС', house: 'Дом', village: 'Деревня', wild: 'Дикие земли', forest: 'Лес', lakeside: 'У озера', road: 'Трасса', swamp: 'Топь',
    equip: 'Экипировать', unequip: 'Снять', use: 'Использовать', eat: 'Съесть', drop: 'Выбросить', equipped: 'Надето', inHand: 'В руке',
    died: 'Вы погибли', diedSub: 'Мир не прощает ошибок.', revive: 'Возродиться с вещами', reviveAd: 'Реклама', reviveCoin: 'Возродиться за 1000 монет', reviveCoinNeed: 'Нужно 1000 монет', reviveCoinOk: 'Возродились за 1000 монет', restart: 'Начать заново', restartSub: 'Новый мир, вещи будут потеряны',
    adCoins: '+50 монет', adMed: 'Аптечка', adWatch: 'за рекламу', adFail: 'Реклама недоступна, попробуйте позже', adThanks: 'Награда получена!', adHome: 'Домой', adHomeBusy: 'Сначала отбейте волну', adHomeFight: 'Нельзя телепортироваться в бою', adHomeOk: 'Вы дома', starving: 'Вы голодаете!', hungry: 'Вы проголодались',
    giveItem: 'Отдать', returnTo: 'Вернись к', questDoneT: 'Задание выполнено', alreadyQ: 'Спасибо за помощь! Заходи ещё.', busyQ: 'Сначала разберись с моим заданием.', noQuest: 'Мне нечего тебе предложить.',
    left: 'осталось', kills: 'Убито врагов', leaderboard: 'Таблица лидеров', saved: 'Сохранено', noAmmo: 'Нет патронов', fishNoRod: 'Нужна удочка', fishHere: 'Рыбалка', needCan: 'Нужна лейка', needFeed: 'Нужен корм',
    gardenWet: 'Огород уже полит', ripe: 'Помидоры', cleared: 'Зачищено!', caveName: 'Пещера', locked: 'Заперто',
  },
  en: {
    title: 'PG WORLD', tagline: 'Survive in a world without signal', start: 'Start game', cont: 'Continue', author: 'Ideas by: Dmitry Starodymov',
    settings: 'Settings', sound: 'Sound', music: 'Music', on: 'On', off: 'Off', reset: 'Reset progress', resetQ: 'Start over? All progress will be lost.', yes: 'Yes', no: 'No', lang: 'Language', close: 'Close', map: 'Map', minimap: 'Minimap', mapYou: 'You', mapHome: 'Home', mapTower: 'Tower', mapTrader: 'Trader', mapCave: 'Cave', mapCamp: 'Camp', mapQuest: 'Quest',
    welcomeTitle: 'Info', welcome: 'Welcome to a world where an unknown virus has destroyed the world order and many people have turned into monsters. Now it is every man for himself! It is time to set out on a journey to survive! Good luck!', go: 'Let\'s go',
    objectives: 'Objectives', inventory: 'Inventory', journal: 'Quest journal', active: 'Active', allq: 'All quests (20)', doneq: 'Completed', trader: 'Trader', buy: 'Buy', sell: 'Sell', budget: 'Trader budget', yourItems: 'Your items', goods: 'Goods',
    bestiary: 'Bestiary', chars: 'Characters', animals: 'Animals', monsters: 'Monsters', items: 'Items', reward: 'Reward', del: 'Delete', delQ: 'Remove this quest from the journal?', empty: 'No active quests. Look for civilians in houses — they have work.',
    talk: 'Talk', readPaper: 'Read', open: 'Search', fish: 'Fish', feed: 'Feed', waterG: 'Water', pick: 'Pick', enter: 'Enter', exit: 'Exit', tradeA: 'Trade', hp: 'Health', hunger: 'Food', coins: 'Coins', ammo: 'Ammo', day: 'Day',
    take: 'Take quest', later: 'Not now', questTaken: 'Quest added to journal', caught: 'Caught a fish!', looted: 'Found', fed: 'Animal fed', watered: 'Garden watered', paused: 'PAUSED', emptyC: 'Empty',
    hint: 'WASD move, Shift run, E interact, Space/LMB attack, 1-9 items, I inventory, J journal', showcase: '', sold: 'Sold', bought: 'Bought', noMoney: 'Not enough coins', noBudget: 'Trader is out of money', invFull: 'Inventory full',
    tiers: 'Rarity', menu: 'Menu', resume: 'Resume', defense: 'Defense', dmg: 'Damage', price: 'Price', cave: 'Cave', boss: 'BOSS', house: 'House', village: 'Village', wild: 'Wilds', forest: 'Forest', lakeside: 'Lakeside', road: 'Highway', swamp: 'Bog',
    equip: 'Equip', unequip: 'Unequip', use: 'Use', eat: 'Eat', drop: 'Drop', equipped: 'Worn', inHand: 'In hand',
    died: 'You died', diedSub: 'The world does not forgive mistakes.', revive: 'Revive with your items', reviveAd: 'Ad', reviveCoin: 'Revive for 1000 coins', reviveCoinNeed: 'You need 1000 coins', reviveCoinOk: 'Revived for 1000 coins', restart: 'Start over', restartSub: 'A new world, items are lost',
    adCoins: '+50 coins', adMed: 'Medkit', adWatch: 'for an ad', adFail: 'Ad unavailable, try later', adThanks: 'Reward received!', adHome: 'Home', adHomeBusy: 'Finish the defence first', adHomeFight: "Can't teleport in combat", adHomeOk: 'You are home', starving: 'You are starving!', hungry: 'You are getting hungry',
    giveItem: 'Hand over', returnTo: 'Return to', questDoneT: 'Quest complete', alreadyQ: 'Thanks for the help! Come by again.', busyQ: 'Deal with my task first.', noQuest: 'I have nothing for you.',
    left: 'left', kills: 'Enemies killed', leaderboard: 'Leaderboard', saved: 'Saved', noAmmo: 'Out of ammo', fishNoRod: 'You need a fishing rod', fishHere: 'Fishing', needCan: 'You need a watering can', needFeed: 'You need animal feed',
    gardenWet: 'Already watered', ripe: 'Tomatoes', cleared: 'Cleared!', caveName: 'Cave', locked: 'Locked',
  },
};
// NPC names (RU / EN) and lines
const NAMES = {
  m: [['Семёныч', 'Semyonych'], ['Михалыч', 'Mikhalych'], ['Борис', 'Boris'], ['Олег', 'Oleg'], ['Виктор', 'Viktor'], ['Гена', 'Gena'], ['Степан', 'Stepan'], ['Пётр', 'Pyotr'], ['Игорь', 'Igor'], ['Лёха', 'Lyokha']],
  f: [['Марина', 'Marina'], ['Ольга', 'Olga'], ['Нина', 'Nina'], ['Вера', 'Vera'], ['Аня', 'Anya'], ['Люба', 'Lyuba'], ['Галина', 'Galina'], ['Света', 'Sveta']],
};
const LINES = {
  ru: { civ_m: ['Ты не из бандитов? Слава богу... Поможешь мне? Заплачу монетами.', 'Сижу тут уже неделю. Есть одно дело, если не боишься.', 'Тише! Снаружи бродят твари. Слушай, мне нужна помощь.', 'Давно не видел живых людей. Выручишь?'],
        civ_f: ['Ты не из бандитов? Слава богу... Поможешь мне? Заплачу монетами.', 'Сижу тут уже неделю. Есть одно дело, если не боишься.', 'Тише! Снаружи бродят твари. Слушай, мне нужна помощь.', 'Давно не видела живых людей. Выручишь?'],
        trader: ['Заходи, не стесняйся. Патроны, удочки, броня — всё есть. Хлам тоже беру, но недорого.', 'Монеты есть? Тогда поговорим.', 'Всё по честному: ты мне хабар, я тебе монеты.'] },
  en: { civ_m: ['You\'re not with the bandits? Thank god... Will you help me? I\'ll pay in coins.', 'Been holed up here for a week. I have a job, if you\'re not scared.', 'Quiet! Those things roam outside. Listen, I need help.', 'Haven\'t seen a living soul in ages. Can you help me out?'],
        civ_f: ['You\'re not with the bandits? Thank god... Will you help me? I\'ll pay in coins.', 'Been holed up here for a week. I have a job, if you\'re not scared.', 'Quiet! Those things roam outside. Listen, I need help.', 'Haven\'t seen a living soul in ages. Can you help me out?'],
        trader: ['Come in, don\'t be shy. Ammo, fishing rods, armor — I\'ve got it all. I take junk too, but cheap.', 'Got coins? Then let\'s talk.', 'Fair and square: you bring loot, I pay coins.'] },
};
LINES.ru.civ = LINES.ru.civ_m; LINES.en.civ = LINES.en.civ_m;
let LANG = 'ru';
const LANG_FORCED = (/[?&]lang=(ru|en)\b/.exec(location.search) || [])[1];
try { const l = localStorage.getItem('ds_lang'); if (l === 'en' || l === 'ru') LANG = l; } catch (e) {} // no saved choice and no portal language → Russian
if (LANG_FORCED) LANG = LANG_FORCED;
const T = (k) => (STR[LANG][k] !== undefined ? STR[LANG][k] : k);
const NM = (o) => LANG === 'ru' ? o.ru : o.en;
const NMAcc = (o) => LANG === 'ru' ? (o.rau || o.ru) : o.en;
