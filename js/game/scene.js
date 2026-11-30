'use strict';
// ===== Scenes (world / interiors), entity spawning, chunk streaming of entities =====
const WORLD = { kind: 'world', id: 'world' };
function solidAt(x, y) { return G.scene.kind === 'world' ? worldSolid(x, y) : sceneSolidAt(G.scene, x, y); }
const nowMin = () => G.day * 1440 + G.time;
function spawnEnt(d) {
  const e = Object.assign({ x: d.x, y: d.y, hx: d.x, hy: d.y, dir: d.dir || 'down', flip: hash2(d.x | 0, d.y | 0, 2) < 0.5, anim: d.sit ? 'sit' : 'idle', at: Math.random() * 4, wt: Math.random() * 2, tx: d.x, ty: d.y, alpha: 1, hit: 0, state: 'idle' }, d);
  const D0 = ENEMY[d.key];
  if (e.kind === 'enemy' && D0) { const k = 1 + Math.min(0.8, (G.day - 1) * 0.05); e.def = D0; e.hp = e.maxHp = Math.round(D0.hp * k); e.dmgK = 0.8 + Math.min(0.5, (G.day - 1) * 0.03); e.cd = Math.random(); if (d.mini) { e.mini = 1; e.hp = e.maxHp = Math.round(e.maxHp * 0.55); e.dmgK *= 0.8; } if (d.elite) { e.elite = 1; e.hp = e.maxHp = Math.round(e.maxHp * 1.65); e.dmgK *= 1.15; } }
  if (d.anim === 'sit' || d.sit) e.anim = 'sit';
  G.ents.push(e); return e;
}
function deadRecent(id) { return G.deaths[id] !== undefined && nowMin() - G.deaths[id] < 2 * 1440; }
// world: spawn the entities of the 3x3 chunks around the player, drop those of chunks that went far away
function syncWorldEnts() {
  if (G.scene !== WORLD) return; const p = G.player, pcx = Math.floor(p.x / CS), pcy = Math.floor(p.y / CS);
  for (let j = pcy - 1; j <= pcy + 1; j++) for (let i = pcx - 1; i <= pcx + 1; i++) { const c = getChunk(i, j); if (!c || c.spawned) continue; c.spawned = true;
    for (const d of c.spawns) { if (d.kind === 'enemy' && deadRecent(d.id)) continue; if (G.ents.some(e => e.id === d.id)) continue; const e = spawnEnt(Object.assign({ cid: ckey(i, j) }, d)); if (d.kind === 'enemy') threatSpawn(e, Object.assign({ cid: ckey(i, j) }, d)); } }
  for (let k = G.ents.length - 1; k >= 0; k--) { const e = G.ents[k]; if (!e.cid && !e.roamer) continue; const cx = Math.floor((e.cid ? e.hx : e.x) / CS), cy = Math.floor((e.cid ? e.hy : e.y) / CS);
    if (Math.abs(cx - pcx) > 2 || Math.abs(cy - pcy) > 2) { if (e.state === 'chase' && !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 300) continue; G.ents.splice(k, 1); const c = e.cid && CH.map.get(e.cid); if (c) c.spawned = false; } }
  for (const [k, c] of CH.map) if (c.spawned && (Math.abs(c.cx - pcx) > 2 || Math.abs(c.cy - pcy) > 2)) c.spawned = false;
}
// night roamers: zombies drift in from the dark
function nightSpawner(dt) {
  if (G.scene !== WORLD || G.dead) return; G.roamT = (G.roamT || 0) - dt; if (G.roamT > 0) return; G.roamT = 6;
  const nk = nightK(); if (nk < 0.6) return; const p = G.player; if (villageBlock(p.x, p.y, 0)) return;
  if (inHomeArea(p.x, p.y, 120)) return;
  // one night hunter (mini-boss or elite) after dusk, at most once per night — not blocked by the regular roamer cap
  if (nk >= 0.8 && G.day >= 1 && G.nightBossDay !== G.day && Math.random() < 0.22 && !G.ents.some(e => e.nightBoss && !e.dead)) {
    for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, d = 380 + Math.random() * 140, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (solidAt(x, y) || villageBlock(x, y, 140) || inHomeArea(x, y, 200)) continue;
      const mini = Math.random() < 0.55; const e = spawnEnt({ key: mini ? 'boss' : 'mutant', x, y, kind: 'enemy', wander: 0, roamer: 1, nightBoss: 1, mini: mini ? 1 : 0, elite: mini ? 0 : 1, id: 'nb' + G.day });
      e.aggroed = true; e.state = 'chase'; G.nightBossDay = G.day; ev('roar', x, y, { key: 'boss' }); UI.toast(T('bossNight'), 'red'); return; }
  }
  if (G.ents.filter(e => e.roamer && !e.dead).length >= roamCap()) return; if (Math.random() > 0.5 + threat() * 0.3) return;
  for (let k = 0; k < 8; k++) { const a = Math.random() * TAU, d = 320 + Math.random() * 120, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (solidAt(x, y) || villageBlock(x, y, 100)) continue;
    spawnEnt({ key: Math.random() < 0.85 ? 'zombie' : 'mutdog', x, y, kind: 'enemy', wander: 0, roamer: 1, id: 'r' + (G.frame) + k }).aggroed = true; return; }
}
function enterScene(S, door) {
  G.worldEnts = G.ents; G.worldPos = door; G.scene = S; G.ents = [G.player]; G.parts.length = 0; G.fishing = null;
  for (const d of S.spawns) { const e = spawnEnt(d); if (S.kind === 'cave' && e.kind === 'enemy') e.state = 'idle'; if (e.def && e.def.boss) { nudgeToFree(e, S.mid); clampWalkable(e); e.hx = e.x; e.hy = e.y; } }
  const p = G.player; p.x = S.exit.x; p.y = S.exit.y - 6; p.dir = 'up'; G.camSnap = 1; G.camInit = undefined; ev(S.kind === 'cave' ? 'cavewind' : 'open', p.x, p.y);
  if (S.kind === 'cave' && G.story && !G.story.lairSeen) { G.story.lairSeen = 1; UI.toast('☠ ' + T('st_lair_ok'), 'gold'); }
  UI.toast(S.kind === 'lab' ? T('labName') : S.b && S.b.role === 'home' ? '🏠 ' + T('homeName') : S.kind === 'cave' ? '⛰ ' + T('caveName') : '🏠 ' + (S.b && S.b.village ? NM({ ru: S.b.village.name[0], en: S.b.village.name[1] }) : T('house')), 'gold');
  if (S.b && S.b.role === 'home' && G.base && G.base.starterBat && !G.base.starterHint) { G.base.starterHint = 1; setTimeout0(0.9, () => UI.toast(T('starterChest'), 'gold')); }
  UI.refresh(); saveSoon();
}
function exitScene() {
  if (G.scene === WORLD) return; const back = G.worldPos; G.scene = WORLD; G.ents = G.worldEnts || [G.player]; if (!G.ents.includes(G.player)) G.ents.push(G.player);
  G.worldEnts = null; G.parts.length = 0; G.fishing = null; const p = G.player; p.x = back.x; p.y = back.y + 12; p.dir = 'down'; G.camSnap = 1; G.camInit = undefined; ev('open', p.x, p.y); UI.refresh(); saveSoon();
}
function checkCleared() {
  const S = G.scene; if (S === WORLD || !S.spawns.some(d => d.guard)) return; if (G.cleared[S.id] !== undefined && G.day - G.cleared[S.id] < 3) return;
  if (G.ents.some(e => e.guard === S.id && !e.dead)) return; G.cleared[S.id] = G.day; UI.toast('✔ ' + T('cleared'), 'gold'); ev('quest');
  questEvent('clear', S.kind === 'cave' ? 'cave' : 'building', S.id, S.b && S.b.role);
}
