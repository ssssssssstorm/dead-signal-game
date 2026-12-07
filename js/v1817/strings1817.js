'use strict';
// v1.18.17 strings (two big enemy bases quest, guards, pets, test panel)
(function () {
const STR1817_RU = {
    b17tB: 'Зачистить большую базу бандитов', b17tM: 'Зачистить большую базу военных',
    b17cntB: 'Бандитов на базе', b17cntM: 'Военных на базе', b17cleared: 'зачищена',
    b17locB: 'База бандитов', b17locM: 'Военная база', b17mapB: 'База бандитов', b17mapM: 'Военная база',
    b17title: 'Две базы', b17ret: 'Вернись к заказчику за наградой', b17giverHint: 'Заказчик ждёт в деревне',
    b17ask: 'Слушай, есть серьёзное дело. Недалеко отсюда две банды устроили себе логова.\n\nБандиты огородились досками и жестью — живут в сараях, жгут костры и по ночам грабят всех, кто идёт по дороге. А на старом армейском посту засели военные: колючая проволока, вышка, мешки с песком.\n\nЗачисти обе базы. За бандитов заплачу {b} ¢, за военных — {m} ¢. И всё, что найдёшь в их ящиках, — твоё. Я отмечу базы у тебя на карте.',
    b17yes: 'Возьмусь', b17no: 'Не сейчас',
    b17took: 'Вот и договорились. Базы отмечены на карте. Береги себя — их там много, и они при оружии.',
    b17wait: 'Пока ещё там сидят: бандитов — {b}, военных — {m}. Как разберёшься — возвращайся.',
    b17payB: 'Бандитов больше нет? Вот это дело! Держи {n} ¢, как договаривались.',
    b17payM: 'Ты выбил военных с поста? Не думал, что кто-то справится. Твои {n} ¢.',
    b17after: 'Спасибо тебе. Теперь по дорогам снова можно ходить без страха.',
    b17new: 'Новое задание', b17clB: 'База бандитов зачищена!', b17clM: 'Военная база зачищена!', b17retT: 'Вернись к заказчику за наградой',
    b17open: 'Открыть ящик', b17locked: 'Сначала разберись с охраной базы', b17empty: 'Ящик пуст', b17loot: 'Добыча с базы',
    t17title: 'Тест v1.18.17', t17bases: 'Базы', t17tp: 'Телепорт', t17giver: 'Заказчик', t17kill: 'Убить охрану',
  };
const STR1817_EN = {
    b17tB: 'Clear the big bandit base', b17tM: 'Clear the big military base',
    b17cntB: 'Bandits at the base', b17cntM: 'Soldiers at the base', b17cleared: 'cleared',
    b17locB: 'Bandit base', b17locM: 'Military base', b17mapB: 'Bandit base', b17mapM: 'Military base',
    b17title: 'Two bases', b17ret: 'Return to the quest giver for the reward', b17giverHint: 'The quest giver waits in the village',
    b17ask: 'Listen, I have a serious job. Two gangs have set up their dens not far from here.\n\nThe bandits fenced themselves in with planks and tin: they live in shacks, burn fires and rob everyone on the road at night. And soldiers have dug in at the old army post: barbed wire, a watchtower, sandbags.\n\nClear both bases. I will pay {b} ¢ for the bandits and {m} ¢ for the soldiers. Whatever you find in their crates is yours. I will mark the bases on your map.',
    b17yes: 'I will do it', b17no: 'Not now',
    b17took: 'Deal. The bases are on your map. Take care: there are many of them, and they are armed.',
    b17wait: 'Still there: {b} bandits and {m} soldiers. Come back when you are done.',
    b17payB: 'No more bandits? Now that is work! Here are your {n} ¢, as we agreed.',
    b17payM: 'You drove the soldiers out of the post? I did not think anyone could. Your {n} ¢.',
    b17after: 'Thank you. People can walk the roads without fear again.',
    b17new: 'New quest', b17clB: 'Bandit base cleared!', b17clM: 'Military base cleared!', b17retT: 'Return to the quest giver for the reward',
    b17open: 'Open the crate', b17locked: 'Deal with the base guards first', b17empty: 'The crate is empty', b17loot: 'Base loot',
    t17title: 'Test v1.18.17', t17bases: 'Bases', t17tp: 'Teleport', t17giver: 'Quest giver', t17kill: 'Kill the guards',
  };
Object.assign(STR.ru, STR1817_RU); Object.assign(STR.en, STR1817_EN);
for (const k of Object.keys(STR)) if (k !== 'ru' && k !== 'en' && STR[k] && typeof STR[k] === 'object') for (const kk of Object.keys(STR1817_EN)) if (STR[k][kk] === undefined) STR[k][kk] = STR1817_EN[kk];
})();
