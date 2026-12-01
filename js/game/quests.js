'use strict';
// ===== Quests: each civilian offers one quest (picked from the 20 by their id); journal with manual delete =====
function npcQuest(e) { let s = G.npcs[e.id]; if (!s) s = G.npcs[e.id] = {}; if (!s.q) { const h = hash2(e.id.length * 13, [...e.id].reduce((a, ch) => a * 33 + ch.charCodeAt(0) | 0, 5), 41); s.q = QUESTS[Math.floor(h * QUESTS.length)].id; } return s; }
const bringMatch = (Q, id) => Q.target === 'weapon' ? ['bat', 'spikebat', 'pistol', 'rifle', 'goldrifle'].includes(id) : id === Q.target;
function bringItemId(Q) { return Q.target === 'weapon' ? ['bat', 'pistol', 'rifle', 'spikebat', 'goldrifle'].find(id => invHas(id)) : (invHas(Q.target) ? Q.target : null); }
function talkUfo(e) {
  ev('talk'); const nm = NM({ ru: e.name[0], en: e.name[1] });
  UI.dialog(nm, T('ufoLine'), [{ t: T('close'), f: () => {} }], e.key);
}
function nextFetchQ() {
  const ids = (typeof FETCH_QUESTS !== 'undefined' ? FETCH_QUESTS : []).map(q => q.id);
  if (!ids.length) return null;
  if (!G.fetchQ || !Array.isArray(G.fetchQ.order) || !G.fetchQ.order.length) {
    const order = ids.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    G.fetchQ = { order, i: 0 };
  }
  const id = G.fetchQ.order[G.fetchQ.i % G.fetchQ.order.length];
  return QBY[id] || null;
}
function advanceFetch() {
  if (!G.fetchQ) return;
  G.fetchQ.i = (G.fetchQ.i || 0) + 1;
  if (G.fetchQ.i >= G.fetchQ.order.length) {
    const order = G.fetchQ.order.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    G.fetchQ = { order, i: 0 };
    return 'all';
  }
  return 'more';
}
function completeFetch(q) {
  if (q.done) return; const Q = QBY[q.id]; q.done = true; G.coins += Q.reward;
  gainXP(25 + Math.round(Q.reward / 3)); ev('quest'); UI.toast('✔ ' + T('questDoneT') + ': ' + NM(Q) + '  +' + Q.reward + ' ¢', 'gold');
  G.parts.push({ k: 'coin', x: G.player.x, y: G.player.y - 30, vy: -30, life: 1.4, max: 1.4, val: Q.reward });
  const next = advanceFetch();
  if (next === 'all') { let line = T('fetchAll'); if (LANG === 'ru' && typeof broughtVerb === 'function') line = line.replace('принёс', broughtVerb(false)).replace('Принёс', broughtVerb(true)); UI.toast(line, 'gold'); }
  else if (next === 'more') UI.toast(T('fetchMore'), '');
  UI.refresh(); saveSoon();
}
function talkFetch(e) {
  ev('talk'); const nm = NM({ ru: e.name[0], en: e.name[1] });
  const act = G.quests.find(q => q.giver === e.id && !q.done);
  if (act) {
    const Q = QBY[act.id], id = bringItemId(Q);
    if (id) {
      const acc = NMAcc(ITEMS[id]), nom = NM(ITEMS[id]), accQ = LANG === 'ru' ? acc.charAt(0).toLowerCase() + acc.slice(1) : acc;
      UI.dialog(nm, LANG === 'ru' ? ('Принёс ' + accQ + '?') : ('Got the ' + nom + '?'), [
        { t: T('giveItem') + ': ' + acc, f: () => { invTake(id, 1); completeFetch(act); } },
        { t: T('later'), f: () => {} }
      ], e.key); return;
    }
    UI.dialog(nm, T('busyQ') + '\n\n' + questIcon(Q) + ' ' + NM(Q), [{ t: T('close'), f: () => {} }], e.key); return;
  }
  const Q = nextFetchQ(); if (!Q) { UI.dialog(nm, T('alreadyQ'), [{ t: T('close'), f: () => {} }], e.key); return; }
  const first = !G.fetchQ || G.fetchQ.i === 0;
  const intro = first ? T('fetchHello') : T('fetchMore');
  UI.dialog(nm, intro + '\n\n' + questIcon(Q) + ' ' + NM(Q) + '  ·  ' + T('reward') + ': ' + Q.reward + ' ¢', [{ t: T('take'), f: () => takeQuest(e, Q) }, { t: T('later'), f: () => {} }], e.key);
}
function talkCiv(e) {
  ev('talk'); const s = npcQuest(e), Q = QBY[s.q], nm = NM({ ru: e.name[0], en: e.name[1] }), g = e.gender || npcGender(e.id, e.talk), L = (LINES[LANG][g === 'f' ? 'civ_f' : 'civ_m'] || LINES[LANG].civ), line = L[(e.id.length + e.id.charCodeAt(1)) % L.length];
  const act = G.quests.find(q => q.giver === e.id && !q.done);
  if (s.done) { UI.dialog(nm, T('alreadyQ'), [{ t: T('close'), f: () => {} }], e.key); return; }
  if (act) {
    if (Q.t === 'bring') { const id = bringItemId(Q); if (id) { const acc = NMAcc(ITEMS[id]), nom = NM(ITEMS[id]), accQ = LANG === 'ru' ? acc.charAt(0).toLowerCase() + acc.slice(1) : acc; const asked = LANG === 'ru' ? ((typeof broughtVerb === 'function' ? broughtVerb(true) : 'Принёс') + ' ' + accQ + '?') : ('Got the ' + nom + '?'); UI.dialog(nm, asked, [{ t: T('giveItem') + ': ' + acc, f: () => { invTake(id, 1); completeQuest(act); } }, { t: T('later'), f: () => {} }], e.key); return; } }
    UI.dialog(nm, T('busyQ') + '\n\n' + questIcon(Q) + ' ' + NM(Q), [{ t: T('close'), f: () => {} }], e.key); return;
  }
  UI.dialog(nm, line + '\n\n' + questIcon(Q) + ' ' + NM(Q) + '  ·  ' + T('reward') + ': ' + Q.reward + ' ¢', [{ t: T('take'), f: () => takeQuest(e, Q) }, { t: T('later'), f: () => {} }], e.key);
}
function questIcon(Q) { return { kill: '🎯', fish: '🎣', water: '💧', feed: '🥣', bring: '📦', harvest: '🍅', gather: '🍄', clear: '⚔️' }[Q.t]; }
function takeQuest(e, Q) {
  const pos = G.scene === WORLD ? { x: e.x, y: e.y } : { x: G.worldPos.x, y: G.worldPos.y };
  const q = { id: Q.id, giver: e.id, gname: e.name, ggender: e.gender || npcGender(e.id, e.talk), gpos: pos, done: false, prog: 0, day: G.day };
  if (Q.t === 'clear') { const tgt = findClearTarget(Q.target, pos); if (tgt) q.target = tgt; }
  G.quests.unshift(q);
  if (Q.give) { if (Q.give === 'feed') invAdd('feed', 2); else if (!invHas(Q.give)) invAdd(Q.give, 1); UI.toast('+ ' + NM(ITEMS[Q.give]), 'r' + ITEMS[Q.give].r); }
  UI.toast(T('questTaken') + ': ' + NM(Q), 'gold'); ev('quest'); UI.refresh(); saveSoon();
}
function findClearTarget(kind, pos) {
  let best = null, bd = 1e9;
  if (kind === 'cave') { for (const s of sitesNear(pos.x, pos.y, 2600)) if (s.type === 'cave' && !(G.cleared[s.id] !== undefined && G.day - G.cleared[s.id] < 3)) { const d = Math.hypot(s.x - pos.x, s.y - pos.y); if (d < bd) { bd = d; best = { id: s.id, x: s.x, y: s.y + 10 }; } } }
  else { const cands = []; for (const s of sitesNear(pos.x, pos.y, 2600)) if (s.type === 'cabin' && s.b.role === 'bandit') cands.push(s.b); for (const v of villagesNear(pos.x, pos.y, 2400)) for (const b of v.buildings) if (b.role === 'bandit') cands.push(b);
    for (const b of cands) { if (G.cleared[b.id] !== undefined && G.day - G.cleared[b.id] < 3) continue; const x = b.x + b.door, y = b.y + b.h + 8, d = Math.hypot(x - pos.x, y - pos.y); if (d < bd) { bd = d; best = { id: b.id, x, y }; } } }
  return best;
}
// progress hooks called by gameplay
function questEvent(type, target, id, role) {
  for (const q of G.quests) { if (q.done) continue; const Q = QBY[q.id]; if (Q.t !== type) continue;
    if (type === 'kill' && Q.target !== target) continue; if (type === 'feed' && Q.target !== target) continue;
    if (type === 'clear') { if (Q.target !== target) continue; if (q.target ? q.target.id !== id : (target === 'building' && role !== 'bandit')) continue; }
    if (Q.n) { q.prog = (q.prog || 0) + 1; UI.refresh(); if (q.prog < Q.n) continue; }
    completeQuest(q); }
}
function questReward(Q) { return Math.max(1, Math.round((Q && Q.reward || 0) * 1.5)); }
function completeQuest(q) {
  if (q.done) return; const Q = QBY[q.id]; q.done = true; const reward = questReward(Q); G.coins += reward; const s = G.npcs[q.giver]; if (s) s.done = true;
  gainXP(25 + Math.round(Q.reward / 3)); ev('quest'); UI.toast('✔ ' + T('questDoneT') + ': ' + NM(Q) + '  +' + reward + ' ¢', 'gold'); G.parts.push({ k: 'coin', x: G.player.x, y: G.player.y - 30, vy: -30, life: 1.4, max: 1.4, val: reward }); UI.refresh(); saveSoon();
}
// compass target for the HUD: where to go for the first active quest that has a place
function questTarget() {
  if (G.story && !G.story.lairSeen && G.player && typeof nearestHuntSite === 'function') { const h = nearestHuntSite(G.player.x, G.player.y, 5000); if (h) return { x: h.x, y: h.y, story: 1 }; }
  const st = storyTarget(); if (st && G.story.step >= 3) return st;
  for (const q of G.quests) { if (q.done) continue; const Q = QBY[q.id];
    if (Q.t === 'clear' && q.target) return { x: q.target.x, y: q.target.y, q };
    if (Q.t === 'bring' && bringItemId(Q)) return { x: q.gpos.x, y: q.gpos.y, q, giver: 1 }; }
  return st;
}
