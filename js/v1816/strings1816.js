'use strict';
// v1.18.16 strings (motorcycle, wrecks, cage / taming, grenade)
(function () {
const STR1816_RU = {
    enterMoto: 'Сесть на мотоцикл', exitMoto: 'Слезть с мотоцикла', searchWreck: 'Обыскать', wreckEmpty: 'Уже обыскано',
    wk_tank: 'Подбитый танк', wk_plane: 'Разбитый самолёт', wk_boat: 'Старая лодка', wk_train: 'Разбитый поезд', wk_found: 'Ты нашёл обломки',
    cageNo: 'Здесь клетку не поставить', cageOut: 'Клетку ставят только снаружи', cageMax: 'Поставлено слишком много клеток (не больше 4)',
    cageCaught: 'попался в клетку!', cageFeed: 'Накормить', cagePick: 'Забрать клетку', cageNeedFood: 'Нужна еда, чтобы приручить', cageHuman: 'Человека не приручить. Можно только сразиться.',
    cageBoss: 'вырвался и сломал клетку!', cageRobot: 'Машину не приручить', tamed: 'приручён и пойдёт за тобой!', tameMax: 'С тобой уже два питомца', tamePet: 'Погладить',
    tameDown: 'питомец ранен', grenadeHit: 'Взрыв!',
  };
const STR1816_EN = {
    enterMoto: 'Get on the bike', exitMoto: 'Get off the bike', searchWreck: 'Search', wreckEmpty: 'Already searched',
    wk_tank: 'Burnt-out tank', wk_plane: 'Crashed plane', wk_boat: 'Old boat', wk_train: 'Wrecked train', wk_found: 'You found a wreck',
    cageNo: 'The cage won\'t fit here', cageOut: 'Cages go outdoors only', cageMax: 'Too many cages placed (4 at most)',
    cageCaught: 'is caught in the cage!', cageFeed: 'Feed', cagePick: 'Pick up the cage', cageNeedFood: 'You need food to tame it', cageHuman: 'A human can\'t be tamed. You can only fight.',
    cageBoss: 'broke out and smashed the cage!', cageRobot: 'A machine can\'t be tamed', tamed: 'is tamed and follows you!', tameMax: 'You already have two pets', tamePet: 'Pet',
    tameDown: 'your pet is hurt', grenadeHit: 'Boom!',
  };
Object.assign(STR.ru, STR1816_RU); Object.assign(STR.en, STR1816_EN);
for (const k of Object.keys(STR)) if (k !== 'ru' && k !== 'en' && STR[k] && typeof STR[k] === 'object') for (const kk of Object.keys(STR1816_EN)) if (STR[k][kk] === undefined) STR[k][kk] = STR1816_EN[kk];
})();
