'use strict';
// ===== v1.18.x fixes: strings for the Unscrew minigame, bestiary labels, house beds =====
Object.assign(STR.ru, {
  an_idle: 'ПОКОЙ', an_walk: 'ХОДЬБА', an_run: 'БЕГ', an_attack: 'АТАКА',
  bgPrize: 'выигрыш', bgWinLine: 'Выигрыш: +{w} монет (вместе с вашей ставкой {s}).', bgLoseLine: 'Ставка {s} монет потеряна.', bgDrawLine: 'Ставка {s} монет возвращена.',
  btAskRw: 'Готов принять пошаговый бой? Награда за победу — 100 монет.', btNeed: 'Нужно минимум 4 союзника (карты союзников). У тебя: {n}. Без них бой не выиграть — ищи карты по миру.', btAnyway: 'Всё равно в бой', btOk: 'Понятно',
  sleepUnsafe: 'В комнате враг — сейчас не уснуть',
  bltStat: 'Доски', bltLvl: 'Уровень', bltWin: 'Все доски освобождены!', bltBest: 'минимум',
  tut_boltsH: 'Открути все доски',
  tut_boltsP: 'Коснись болта — он приподнимется. Затем коснись свободного отверстия, и болт перейдёт туда. Доска, которую ничего не держит, падает. Болт под другой доской не достать — сначала освободи верхнюю. Освободи все доски!'
});
Object.assign(STR.en, {
  an_idle: 'IDLE', an_walk: 'WALK', an_run: 'RUN', an_attack: 'ATTACK',
  bgPrize: 'win', bgWinLine: 'You win: +{w} coins (your stake of {s} included).', bgLoseLine: 'The stake of {s} coins is lost.', bgDrawLine: 'The stake of {s} coins is returned.',
  btAskRw: 'Ready for a turn-based fight? The reward for a win is 100 coins.', btNeed: 'You need at least 4 allies (ally cards). You have: {n}. You cannot win without them — look for the cards around the world.', btAnyway: 'Fight anyway', btOk: 'Got it',
  sleepUnsafe: 'There is an enemy in the room — you cannot sleep now',
  bltStat: 'Planks', bltLvl: 'Level', bltWin: 'All planks are free!', bltBest: 'best',
  tut_boltsH: 'Unscrew every plank',
  tut_boltsP: 'Tap a bolt — it lifts. Then tap a free hole and the bolt moves there. A plank with nothing holding it falls. A bolt under another plank can’t be reached — free the top plank first. Free all the planks!'
});
function btNeedLine(n) { return T('btNeed').replace('{n}', n); }
// one wording for stake and payout in every board game: menu "Stake 10 → win 20", finish "+20"
function bgStakeLine(stake) { return T('bgStake') + ' ' + stake + ' → ' + T('bgPrize') + ' ' + stake * 2; }
function bgResultLine(res, stake) { const k = res === 'win' ? 'bgWinLine' : res === 'loss' ? 'bgLoseLine' : 'bgDrawLine'; return T(k).replace('{w}', stake * 2).replace('{s}', stake); }
