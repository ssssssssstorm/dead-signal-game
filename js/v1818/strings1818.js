'use strict';
// v1.18.18 strings (alien base + robot base quest, strike drones, night aliens, test panel)
(function () {
const STR1818_RU = {
    b18tA: 'Зачистить большую базу инопланетян', b18tR: 'Зачистить большую базу роботов с дронами',
    b18cntA: 'Пришельцев на базе', b18cntR: 'Роботов на базе', b18drones: 'дронов в запасе',
    b18locA: 'База инопланетян', b18locR: 'База роботов',
    b18title: 'Пришельцы и роботы',
    b18ask: 'Есть ещё два логова — похуже прежних.\n\nПришельцы посадили огромный корабль и обнесли его светящимся забором: купола, кристаллы, шпиль-маяк. А роботы заняли старый ангар — у них там площадки для дронов. Дрон-камикадзе летит прямо на тебя и взрывается: одним ударом снимает почти всё здоровье. Сбивай дроны выстрелом, пока не долетели, — подбитый дрон взрывается в воздухе и тебе не вредит.\n\nЗа каждую базу заплачу по {n} ¢. Что найдёшь в их сундуках — твоё. Базы отмечу на карте.',
    b18yes: 'Возьмусь', b18no: 'Не сейчас',
    b18took: 'Договорились. Обе базы на карте. Услышишь писк — ищи дрон в небе и стреляй.',
    b18wait: 'Пока ещё там: пришельцев — {a}, роботов — {r}. Возвращайся, как справишься.',
    b18payA: 'Ты выгнал пришельцев с их корабля? Невероятно! Держи {n} ¢.',
    b18payR: 'Ангар роботов больше не жужжит? Отличная работа. Твои {n} ¢.',
    b18after: 'Спасибо тебе. Теперь ни пришельцы, ни железяки к нам не сунутся.',
    b18clA: 'База инопланетян зачищена!', b18clR: 'База роботов зачищена!', b18retT: 'Вернись к заказчику за наградой',
    b18open: 'Открыть сундук', b18locked: 'Сначала разберись с охраной базы', b18empty: 'Сундук пуст', b18loot: 'Добыча с базы',
    b18droneWarn: 'Дроны-камикадзе! Сбивай их выстрелом, пока не долетели',
    b18droneHit: 'Дрон взорвался рядом!', b18droneDown: 'Дрон сбит',
    n18land: 'Пришельцы высадились у НЛО — до 3:00', n18piece: 'этой ночью можно найти кусок карты',
    n18gone: 'Пришельцы улетели до следующей ночи',
    n18taken: 'Кусок карты этой ночью уже найден — следующий завтра, с 0:00 до 3:00',
    n18rule: 'Пришельцы прилетают ночью с 0:00 до 3:00 · 1 кусок за ночь',
    n18ruleTaken: 'Этой ночью кусок уже найден · следующий — завтра с 0:00',
    t18title: 'Тест v1.18.18',
  };
const STR1818_EN = {
    b18tA: 'Clear the big alien base', b18tR: 'Clear the big robot base with drones',
    b18cntA: 'Aliens at the base', b18cntR: 'Robots at the base', b18drones: 'drones in stock',
    b18locA: 'Alien base', b18locR: 'Robot base',
    b18title: 'Aliens and robots',
    b18ask: 'There are two more dens, worse than the last ones.\n\nThe aliens landed a huge ship and fenced it with a glowing wall: domes, crystals, a beacon spire. And robots took over the old hangar: they keep drone pads there. A strike drone flies straight at you and explodes, taking almost all your health in one blow. Shoot the drones down before they reach you: a drone that is shot explodes in the air and does not hurt you.\n\nI will pay {n} ¢ for each base. Whatever you find in their chests is yours. I will mark the bases on your map.',
    b18yes: 'I will do it', b18no: 'Not now',
    b18took: 'Deal. Both bases are on your map. When you hear beeping, look for a drone in the sky and shoot.',
    b18wait: 'Still there: {a} aliens and {r} robots. Come back when you are done.',
    b18payA: 'You drove the aliens off their ship? Incredible! Here are {n} ¢.',
    b18payR: 'The robot hangar is quiet now? Great work. Your {n} ¢.',
    b18after: 'Thank you. Neither aliens nor tin cans will dare come near us now.',
    b18clA: 'Alien base cleared!', b18clR: 'Robot base cleared!', b18retT: 'Return to the quest giver for the reward',
    b18open: 'Open the chest', b18locked: 'Deal with the base guards first', b18empty: 'The chest is empty', b18loot: 'Base loot',
    b18droneWarn: 'Strike drones! Shoot them down before they reach you',
    b18droneHit: 'A drone exploded next to you!', b18droneDown: 'Drone shot down',
    n18land: 'Aliens have landed at the UFOs until 3:00', n18piece: 'a map piece can be found tonight',
    n18gone: 'The aliens have flown away until the next night',
    n18taken: 'Tonight\'s map piece is already found: the next one tomorrow, 0:00 to 3:00',
    n18rule: 'Aliens come at night, 0:00 to 3:00 · 1 piece per night',
    n18ruleTaken: 'Tonight\'s piece is found · the next one tomorrow from 0:00',
    t18title: 'Test v1.18.18',
  };
Object.assign(STR.ru, STR1818_RU); Object.assign(STR.en, STR1818_EN);
for (const k of Object.keys(STR)) if (k !== 'ru' && k !== 'en' && STR[k] && typeof STR[k] === 'object') for (const kk of Object.keys(STR1818_EN)) if (STR[k][kk] === undefined) STR[k][kk] = STR1818_EN[kk];
})();
