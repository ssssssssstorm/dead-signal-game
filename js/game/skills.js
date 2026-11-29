'use strict';
// ===== Skill tree: 1 point per rank-up, three branches, ranks and prerequisites =====
const SKILL_RESPEC = 50;
const SKILL_DEF = [
  // Боец
  { id: 'f_dmg',  br: 'f', max: 3 },
  { id: 'f_crit', br: 'f', max: 2, req: { id: 'f_dmg', n: 1 } },
  { id: 'f_spd',  br: 'f', max: 2, req: { id: 'f_dmg', n: 1 } },
  { id: 'f_stun', br: 'f', max: 2, req: { id: 'f_spd', n: 1 } },
  { id: 'f_ammo', br: 'f', max: 2, req: { id: 'f_crit', n: 1 } },
  // Выживальщик
  { id: 's_hp',     br: 's', max: 3 },
  { id: 's_hunger', br: 's', max: 2, req: { id: 's_hp', n: 1 } },
  { id: 's_regen',  br: 's', max: 2, req: { id: 's_hp', n: 1 } },
  { id: 's_forage', br: 's', max: 2, req: { id: 's_hunger', n: 1 } },
  { id: 's_move',   br: 's', max: 2, req: { id: 's_hp', n: 2 } },
  // Торговец
  { id: 't_price', br: 't', max: 3 },
  { id: 't_loot',  br: 't', max: 2, req: { id: 't_price', n: 1 } },
  { id: 't_rare',  br: 't', max: 2, req: { id: 't_loot', n: 1 } },
  { id: 't_bag',   br: 't', max: 2, req: { id: 't_price', n: 1 } },
];
const SKILL_BR = ['f', 's', 't'];
function sk(id) { return (G.skills && G.skills[id]) || 0; }
function skillSpent() { let n = 0; if (G.skills) for (const k in G.skills) n += G.skills[k] || 0; return n; }
function invCap() { return INV_N + sk('t_bag') * 2; }
function skillById(id) { return SKILL_DEF.find(s => s.id === id); }
function skillUnlocked(s) { if (!s.req) return true; return sk(s.req.id) >= s.req.n; }
function skillCanBuy(id) {
  const s = skillById(id); if (!s) return false;
  if ((G.skillPts || 0) < 1) return false;
  if (sk(id) >= s.max) return false;
  return skillUnlocked(s);
}
function applyVitals() {
  G.maxHp = 100 + ((G.level || 1) - 1) * 10 + sk('s_hp') * 15;
  if (G.hp > G.maxHp) G.hp = G.maxHp;
  const cap = invCap();
  if (!Array.isArray(G.inv)) G.inv = [];
  while (G.inv.length < cap) G.inv.push(null);
}
function syncSkillPts() {
  if (!G.skills) G.skills = {};
  const spent = skillSpent();
  if (G.skillPts === undefined || G.skillPts === null) G.skillPts = Math.max(0, ((G.level || 1) - 1) - spent);
  applyVitals();
}
function buySkill(id) {
  if (!skillCanBuy(id)) { ev('deny'); return false; }
  if (!G.skills) G.skills = {};
  G.skills[id] = sk(id) + 1; G.skillPts--;
  applyVitals(); ev('quest'); UI.toast(T('sk_' + id) + '  ' + sk(id) + '/' + skillById(id).max, 'gold');
  UI.refresh(); if (G.uiOpen === 'skills') UI.renderSkills(); saveSoon(); return true;
}
function respecSkills() {
  if (!skillSpent()) { ev('deny'); return false; }
  if (G.coins < SKILL_RESPEC) { UI.toast(T('noMoney'), 'red'); ev('deny'); return false; }
  const packed = [];
  for (const s of G.inv) if (s) packed.push({ id: s.id, n: s.n });
  const need = packed.length; // after respec cap is INV_N; stacks still occupy slots
  if (need > INV_N) { UI.toast(T('skRespecInv'), 'red'); ev('deny'); return false; }
  G.coins -= SKILL_RESPEC;
  G.skills = {}; G.skillPts = Math.max(0, (G.level || 1) - 1);
  applyVitals();
  G.inv = packed.concat(new Array(invCap() - packed.length).fill(null));
  statAdd('respec'); ev('quest'); UI.toast(T('skRespecOk'), 'gold');
  UI.refresh(); if (G.uiOpen === 'skills') UI.renderSkills(); saveNow(); return true;
}

window.SKILL_DEF = SKILL_DEF;
