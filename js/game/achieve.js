'use strict';
// ===== Long-session progression: lifetime stats, achievements, day-based threat, loot depth =====
// stats and achievements are lifetime (they survive "new game", like the kill counter)
function statAdd(k, n = 1) { if (!G.stats) G.stats = {}; G.stats[k] = (G.stats[k] || 0) + n; }
const ST = (k) => (G.stats && G.stats[k]) || 0;
const ACH = [
  { id: 'blood', ic: '⚔', f: () => G.killsTotal >= 1 },
  { id: 'hunter', ic: '🎯', f: () => G.killsTotal >= 50, pr: () => [G.killsTotal, 50] },
  { id: 'slayer', ic: '💀', f: () => G.killsTotal >= 250, pr: () => [G.killsTotal, 250] },
  { id: 'boss1', ic: '👹', f: () => ST('bosses') >= 1 },
  { id: 'boss5', ic: '👑', f: () => ST('bosses') >= 5, pr: () => [ST('bosses'), 5] },
  { id: 'fisher', ic: '🎣', f: () => ST('fish') >= 10, pr: () => [ST('fish'), 10] },
  { id: 'crafter', ic: '🔨', f: () => ST('crafted') >= 1 },
  { id: 'maker', ic: '⚙️', f: () => ST('crafted') >= 25, pr: () => [ST('crafted'), 25] },
  { id: 'trapper', ic: '🪤', f: () => ST('trapped') >= 10, pr: () => [ST('trapped'), 10] },
  { id: 'looter', ic: '📦', f: () => ST('opened') >= 50, pr: () => [ST('opened'), 50] },
  { id: 'rich', ic: '💰', f: () => G.coins >= 1000, pr: () => [G.coins, 1000] },
  { id: 'day7', ic: '🌙', f: () => G.day >= 7, pr: () => [G.day, 7] },
  { id: 'day30', ic: '🌕', f: () => G.day >= 30, pr: () => [G.day, 30] },
  { id: 'rank5', ic: '★', f: () => G.level >= 5, pr: () => [G.level, 5] },
  { id: 'rank10', ic: '✪', f: () => G.level >= 10, pr: () => [G.level, 10] },
  { id: 'far', ic: '🧭', f: () => ST('far') >= 5000, pr: () => [Math.round(ST('far') / 10), 500] },
  { id: 'deep', ic: '🗺️', f: () => ST('far') >= 15000, pr: () => [Math.round(ST('far') / 10), 1500] },
  { id: 'home', ic: '🏠', f: () => G.base && UPGRADES.every(u => G.base.up[u.k]), pr: () => [UPGRADES.filter(u => G.base && G.base.up[u.k]).length, UPGRADES.length] },
  { id: 'sleeper', ic: '🛏️', f: () => ST('slept') >= 5, pr: () => [ST('slept'), 5] },
  { id: 'signal', ic: '📡', f: () => G.story && G.story.step >= 5 },
  { id: 'skilled', ic: '★', f: () => skillSpent() >= 8, pr: () => [skillSpent(), 8] },
  { id: 'respec', ic: '↻', f: () => ST('respec') >= 1 },
];
function achTick() {
  if (!G.ach) G.ach = {}; if (!G.stats) G.stats = {}; const p = G.player;
  if (G.scene === WORLD && WG.spawn) { const d = Math.hypot(p.x - WG.spawn[0], p.y - WG.spawn[1]); if (d > ST('far')) G.stats.far = Math.round(d); }
  for (const a of ACH) if (!G.ach[a.id] && a.f()) { G.ach[a.id] = G.day; G.coins += 25; ev('quest'); UI.toast('🏆 ' + T('achT') + ': ' + T('a_' + a.id) + '  +25 ¢', 'gold'); UI.refresh(); saveSoon(); break; }
}
// ---------- threat grows with days ----------
const threat = () => Math.min(1, Math.max(0, (G.day - 2) / 18)); // 0 on day 1-2 -> 1 on day 20
// called when a chunk's enemies appear: sometimes an extra pack member, sometimes an elite
function threatSpawn(e, d) {
  const t = threat(); if (e.kind !== 'enemy' || e.def.boss || e.wave) return;
  const h = hash2((e.x | 0) + G.day * 7, e.y | 0, 41);
  if (G.day >= 4 && h < 0.08 + t * 0.17) { e.elite = 1; e.hp = e.maxHp = Math.round(e.maxHp * 1.6); e.dmgK *= 1.25; }
  if (d && !d.extra && !deadRecent(d.id + 'x') && !G.ents.some(o => o.id === d.id + 'x') && hash2(e.x | 0, (e.y | 0) + G.day * 13, 43) < t * 0.45) { const x = e.x + 22, y = e.y + 14; if (!solidAt(x, y)) { const e2 = spawnEnt(Object.assign({}, d, { x, y, id: d.id + 'x', extra: 1 })); threatSpawn(e2); } }
}
const roamCap = () => (4 + Math.floor(threat() * 4)) * (G.diff === 'hard' ? 2 : 1);
// ---------- loot depth: rarer things further from the start ----------
function lootDepth(x, y) { if (!WG.spawn) return 0; if (G.scene !== WORLD && G.worldPos) { x = G.worldPos.x; y = G.worldPos.y; } return clamp((Math.hypot(x - WG.spawn[0], y - WG.spawn[1]) - 1500) / 9000, 0, 1); }
