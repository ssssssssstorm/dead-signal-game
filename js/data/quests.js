'use strict';
// ===== 20 quests from the client. A civilian gives one random quest (1 per civilian). =====
// t: kill (any enemy of a group) | fish | water | feed | bring (hand the item to the giver) | harvest | gather | clear (a specific cave/building)
// give: item handed over when the quest is taken. n: amount needed.
const QUESTS = [
  { id: 1,  t: 'kill',  target: 'bandit',  reward: 40, ru: 'Устранить местного бандита', en: 'Eliminate the local bandit' },
  { id: 2,  t: 'fish',  target: 'fish',    reward: 25, ru: 'Поймать рыбу', en: 'Catch a fish', give: 'rod' },
  { id: 3,  t: 'water', target: 'garden',  reward: 20, ru: 'Полить огород', en: 'Water the garden', give: 'wateringcan' },
  { id: 4,  t: 'feed',  target: 'cow',     reward: 20, ru: 'Покормить корову', en: 'Feed the cow', give: 'feed' },
  { id: 5,  t: 'feed',  target: 'dog',     reward: 20, ru: 'Покормить собаку', en: 'Feed the dog', give: 'feed' },
  { id: 6,  t: 'feed',  target: 'cat',     reward: 20, ru: 'Покормить кошку', en: 'Feed the cat', give: 'feed' },
  { id: 7,  t: 'kill',  target: 'animal',  reward: 30, ru: 'Устранить дикое животное', en: 'Eliminate a wild animal' },
  { id: 8,  t: 'kill',  target: 'monster', reward: 45, ru: 'Устранить монстра', en: 'Eliminate a monster' },
  { id: 9,  t: 'bring', target: 'battery', reward: 20, ru: 'Принести батарейку', en: 'Bring a battery' },
  { id: 10, t: 'bring', target: 'book',    reward: 20, ru: 'Принести книгу', en: 'Bring a book' },
  { id: 11, t: 'harvest', target: 'tomato', n: 5, reward: 20, ru: 'Собрать помидоры с грядки', en: 'Harvest tomatoes from a garden' },
  { id: 12, t: 'bring', target: 'matches', reward: 20, ru: 'Принести спички', en: 'Bring matches' },
  { id: 13, t: 'gather', target: 'mushrooms', n: 5, reward: 20, ru: 'Собрать грибы в лесу', en: 'Gather mushrooms in the forest' },
  { id: 14, t: 'bring', target: 'water',   reward: 20, ru: 'Принести воды', en: 'Bring water' },
  { id: 15, t: 'bring', target: 'food',    reward: 20, ru: 'Принести еды', en: 'Bring food' },
  { id: 16, t: 'bring', target: 'medkit',  reward: 50, ru: 'Принести аптечку', en: 'Bring a medkit' },
  { id: 17, t: 'bring', target: 'weapon',  reward: 75, ru: 'Принести оружие', en: 'Bring a weapon' },
  { id: 18, t: 'bring', target: 'clothes', reward: 25, ru: 'Принести одежду', en: 'Bring clothes' },
  { id: 19, t: 'clear', target: 'cave',    reward: 100, ru: 'Зачистить пещеру от монстров', en: 'Clear the cave of monsters' },
  { id: 20, t: 'clear', target: 'building',reward: 90, ru: 'Зачистить здание от бандитов', en: 'Clear the building of bandits' },
];
const QBY = Object.fromEntries(QUESTS.map(q => [q.id, q]));

// Ten extra bring-quests for the village fetch NPC. Cycled without repeats until all are done.
const FETCH_QUESTS = [
  { id: 'f1',  t: 'bring', target: 'can',       reward: 25, fetch: 1, ru: 'Принести пустую банку', en: 'Bring an empty can' },
  { id: 'f2',  t: 'bring', target: 'scrap',     reward: 25, fetch: 1, ru: 'Принести металлолом', en: 'Bring scrap metal' },
  { id: 'f3',  t: 'bring', target: 'bottle',    reward: 25, fetch: 1, ru: 'Принести пустую бутылку', en: 'Bring a bottle' },
  { id: 'f4',  t: 'bring', target: 'rag',       reward: 20, fetch: 1, ru: 'Принести тряпку', en: 'Bring a rag' },
  { id: 'f5',  t: 'bring', target: 'mushrooms', reward: 30, fetch: 1, ru: 'Принести грибы', en: 'Bring mushrooms' },
  { id: 'f6',  t: 'bring', target: 'matches',   reward: 25, fetch: 1, ru: 'Принести спички', en: 'Bring matches' },
  { id: 'f7',  t: 'bring', target: 'battery',   reward: 30, fetch: 1, ru: 'Принести батарейку', en: 'Bring a battery' },
  { id: 'f8',  t: 'bring', target: 'tape',      reward: 25, fetch: 1, ru: 'Принести изоленту', en: 'Bring tape' },
  { id: 'f9',  t: 'bring', target: 'book',      reward: 30, fetch: 1, ru: 'Принести книгу', en: 'Bring a book' },
  { id: 'f10', t: 'bring', target: 'keys',      reward: 25, fetch: 1, ru: 'Принести связку ключей', en: 'Bring keys' },
];
FETCH_QUESTS.forEach(q => { QUESTS.push(q); QBY[q.id] = q; });
