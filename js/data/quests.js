'use strict';
// ===== 20 quests from the client. A civilian gives one random quest (1 per civilian). =====
// t: kill (any enemy of a group) | fish | water | feed | bring (hand the item to the giver) | harvest | gather | clear (a specific cave/building)
// give: item handed over when the quest is taken. n: amount needed.
const QUESTS = [
  { id: 1,  t: 'kill',  target: 'bandit',  reward: 30, ru: 'Устранить местного бандита', en: 'Eliminate the local bandit' },
  { id: 2,  t: 'fish',  target: 'fish',    reward: 20, ru: 'Поймать рыбу', en: 'Catch a fish', give: 'rod' },
  { id: 3,  t: 'water', target: 'garden',  reward: 15, ru: 'Полить огород', en: 'Water the garden', give: 'wateringcan' },
  { id: 4,  t: 'feed',  target: 'cow',     reward: 15, ru: 'Покормить корову', en: 'Feed the cow', give: 'feed' },
  { id: 5,  t: 'feed',  target: 'dog',     reward: 12, ru: 'Покормить собаку', en: 'Feed the dog', give: 'feed' },
  { id: 6,  t: 'feed',  target: 'cat',     reward: 12, ru: 'Покормить кошку', en: 'Feed the cat', give: 'feed' },
  { id: 7,  t: 'kill',  target: 'animal',  reward: 25, ru: 'Устранить дикое животное', en: 'Eliminate a wild animal' },
  { id: 8,  t: 'kill',  target: 'monster', reward: 35, ru: 'Устранить монстра', en: 'Eliminate a monster' },
  { id: 9,  t: 'bring', target: 'battery', reward: 18, ru: 'Принести батарейку', en: 'Bring a battery' },
  { id: 10, t: 'bring', target: 'book',    reward: 15, ru: 'Принести книгу', en: 'Bring a book' },
  { id: 11, t: 'harvest', target: 'tomato', n: 5, reward: 18, ru: 'Собрать помидоры с грядки', en: 'Harvest tomatoes from a garden' },
  { id: 12, t: 'bring', target: 'matches', reward: 15, ru: 'Принести спички', en: 'Bring matches' },
  { id: 13, t: 'gather', target: 'mushrooms', n: 5, reward: 18, ru: 'Собрать грибы в лесу', en: 'Gather mushrooms in the forest' },
  { id: 14, t: 'bring', target: 'water',   reward: 15, ru: 'Принести воды', en: 'Bring water' },
  { id: 15, t: 'bring', target: 'food',    reward: 18, ru: 'Принести еды', en: 'Bring food' },
  { id: 16, t: 'bring', target: 'medkit',  reward: 40, ru: 'Принести аптечку', en: 'Bring a medkit' },
  { id: 17, t: 'bring', target: 'weapon',  reward: 60, ru: 'Принести оружие', en: 'Bring a weapon' },
  { id: 18, t: 'bring', target: 'clothes', reward: 20, ru: 'Принести одежду', en: 'Bring clothes' },
  { id: 19, t: 'clear', target: 'cave',    reward: 80, ru: 'Зачистить пещеру от монстров', en: 'Clear the cave of monsters' },
  { id: 20, t: 'clear', target: 'building',reward: 70, ru: 'Зачистить здание от бандитов', en: 'Clear the building of bandits' },
];
const QBY = Object.fromEntries(QUESTS.map(q => [q.id, q]));
