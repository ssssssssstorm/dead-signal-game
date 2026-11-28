// Milestone 2 video: story intro, trader types, house interiors, fishing mini-game, boss phases/telegraphs, radio tower defence.
// usage: SHOTS=dir node tools/rec_m2.js out.mp4 [w h lang]
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const { spawn } = require('child_process');
(async () => {
  const OUT = process.argv[2] || '/workspace/survival-game-media/m2/dead-signal-m2.mp4', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('file:///workspace/dead-signal-game/index.html?record&new&seed=123&lang=' + (process.argv[5] || 'ru'));
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  const cdp = await p.context().newCDPSession(p);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]);
  let frames = 0;
  const frame = async (n = 1, fn, base = 0) => { for (let i = 0; i < n; i++) { if (fn) await p.evaluate(fn, base + i); await p.evaluate(() => window.__stepN(1)); const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); const buf = Buffer.from(r.data, 'base64'); if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res)); frames++; } };
  const ev = (f, a) => p.evaluate(f, a);
  const SH = process.env.SHOTS; let shn = 0; const shot = async (name) => { if (SH) await p.screenshot({ path: `${SH}/${String(++shn).padStart(2, '0')}_${name}.png` }); };
  const walk = (d0 = 6) => new Function('i', `const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > ${d0} ? { x: dx / d, y: dy / d } : { x: 0, y: 0 };`);
  const closeDlg = () => ev(() => { const b = document.querySelector('#dialog.open button'); if (b) b.click(); });
  await ev(() => { G.invuln = 0; window.__inp = { x: 0, y: 0 }; G.time = 9 * 60; G.t = 7; });
  // 1) story intro
  await frame(40); await frame(150); await shot('story_intro'); await closeDlg(); await frame(30);
  // 2) village with two traders: gunsmith / medic interiors and their stock
  await ev(() => { const V = villagesNear(G.player.x, G.player.y, 8000).filter(v => v.buildings.filter(b => b.role === 'trader').length > 1).sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; window.__V = V;
    const t = V.buildings.find(b => b.role === 'trader' && b.ttype !== 'general') || V.buildings.find(b => b.role === 'trader'); window.__T = t; G.player.x = t.x + t.door - 160; G.player.y = t.y + t.h + 40; G.camSnap = 1; window.__goal = [t.x + t.door, t.y + t.h + 14]; });
  await frame(110, walk(4)); await shot('village');
  await ev(() => { const t = __T; G.player.x = t.x + t.door; G.player.y = t.y + t.h + 14; G.player.dir = 'up'; window.__inp = { x: 0, y: 0 }; interact(); }); await frame(60); await shot('interior_' + await ev(() => G.scene.theme || __T.ttype));
  await ev(() => { const t = G.ents.find(e => e.talk === 'trader'); window.__goal = [t.x, t.y + 46]; }); await frame(50, walk());
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.dir = 'up'; G.coins = 600; interact(); }); await frame(90); await shot('trader_' + await ev(() => __T.ttype));
  await ev(() => UI.closePanel()); await frame(10);
  // the other trader type
  await ev(() => { exitScene(); const t = __V.buildings.find(b => b.role === 'trader' && b !== __T); window.__T2 = t; G.player.x = t.x + t.door; G.player.y = t.y + t.h + 14; G.camSnap = 1; interact(); }); await frame(50);
  await ev(() => { const t = G.ents.find(e => e.talk === 'trader'); if (t) { G.player.x = t.x; G.player.y = t.y + 46; G.player.dir = 'up'; interact(); } }); await frame(80); await shot('trader_' + await ev(() => __T2.ttype));
  await ev(() => UI.closePanel()); await frame(10);
  // 3) interiors tour: civilian home, bandit den, ruin
  for (const role of ['civ', 'bandit', 'zombie', 'empty']) {
    const ok = await ev((role) => { if (G.scene !== WORLD) exitScene(); const vs = villagesNear(G.player.x, G.player.y, 9000); for (const v of vs) { const b = v.buildings.find(b => b.role === role); if (b) { enterScene(buildHouse(b), { x: b.x + b.door, y: b.y + b.h + 14 }); G.ents = G.ents.filter(e => e.kind !== 'enemy' || role !== 'bandit' || Math.random() < 0.5); return G.scene.theme || role; } } return null; }, role);
    if (ok) { await frame(80, (i) => { window.__inp = { x: Math.sin(i / 30) * 0.5, y: -0.4 }; }); await shot('interior_' + ok); }
  }
  await ev(() => { if (G.scene !== WORLD) exitScene(); window.__inp = { x: 0, y: 0 }; });
  // 4) fishing mini-game: wait for the bite, strike in the green zone
  await ev(() => { invAdd('rod'); const p = G.player; for (let r = 50; r < 5000; r += 40) for (let a = 0; a < 6.28; a += 0.2) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (waterV(x, y) > 0.03 && roadDist(x, y) > 80) { for (let k = 0; k < 200; k += 4) { if (waterV(x, y + k) < -0.04) { G.player.x = x; G.player.y = y + k; G.player.dir = 'up'; G.camSnap = 1; return; } } } } });
  await ev(() => { selectItem('rod'); G.time = 18.4 * 60; }); await frame(20);
  for (let cast = 0; cast < 2; cast++) {
    await ev(() => playerAttack()); for (let w = 0; w < 60 && !(await ev(() => !!G.fishing)); w++) await frame(1); await ev(() => { if (G.fishing) G.fishing.bite = Math.min(G.fishing.bite, G.fishing.t + 1.2); });
    let struck = false; for (let i = 0; i < 420 && !struck; i++) { await frame(1); const st = await ev(() => { const f = G.fishing; if (!f) return 'gone'; if (!f.bit) return ''; const c = f.z0 + f.zw / 2; return f.rt > 0.6 && Math.abs(f.m - c) < f.zw * 0.12 ? 'hit' : ''; });
      if (st === 'hit') { await shot('fishing_minigame'); await ev(() => fishStrike()); struck = true; } if (st === 'gone') break; }
    await frame(90);
  }
  await shot('fishing_catch');
  // 5) boss: phases and telegraphed attacks
  await ev(() => { const s = sitesNear(G.player.x, G.player.y, 6000).filter(s => s.type === 'cave').sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; enterScene(buildCave(s), { x: s.x, y: s.y });
    G.ents = G.ents.filter(e => e.kind !== 'enemy'); invAdd('rifle'); invAdd('ammoR', 120); selectItem('rifle'); G.hp = G.maxHp; G.godMode = 1; const p = G.player; window.__b = spawnEnt({ key: 'boss', kind: 'enemy', x: p.x + 10, y: p.y - 120, id: 'vb' }); __b.aggroed = true; });
  console.log('boss setup', await ev(() => [G.sel, G.inv.map(s => s && s.id).join(','), G.scene.kind, heldId()]));
  const seen = {};
  for (let i = 0; i < 1100 && !(await ev(() => __b.dead)); i++) { await frame(1, (i) => { window.__inp = { x: Math.cos(i / 70) * 0.9, y: Math.sin(i / 70) * 0.6 }; if (i === 420) __b.hp = __b.maxHp * 0.48; if (i % 40 === 0 && i > 30 && (i < 380 || i > 760)) playerAttack(__b.x, __b.y - 20); if (G.hp < 50) G.hp = 90; }, i);
    if (i % 3 === 0) { const r = await ev(() => (G.hazards || []).filter(h => h.t > 0.25).map(h => h.k).join(',')); for (const k of ['slam', 'lane', 'rain']) if (r.includes(k) && !seen[k]) { seen[k] = 1; await shot('boss_' + k); } }
    if (i === 440) await shot('boss_rage'); }
  console.log('boss hazards', seen);
  await ev(() => { G.godMode = 0; exitScene(); window.__inp = { x: 0, y: 0 }; });
  // 6) story: antenna parts from a bandit camp chest, then the radio tower and its defence
  await ev(() => { invAdd('radio'); invAdd('battery', 2); }); await frame(60);
  await ev(() => { const s = sitesNear(G.player.x, G.player.y, 8000).filter(s => s.type === 'camp')[0]; if (s) { G.ents = G.ents.filter(e => !(e.kind === 'enemy' && Math.hypot(e.x - s.x, e.y - s.y) < 300)); G.player.x = s.x + 30; G.player.y = s.y + 50; G.player.dir = 'up'; G.camSnap = 1; window.__camp = s; } });
  await frame(30); await ev(() => { delete G.looted[__camp.id + 'cr']; const it = sceneInter().find(i => i.id === __camp.id + 'cr'); if (it) { G.player.x = it.x; G.player.y = it.y + 16; } interact(); if (invCount('antenna') < 3) invAdd('antenna', 3 - invCount('antenna')); }); await frame(120); await shot('story_antenna');
  await ev(() => { G.time = 19 * 60; const p = G.player; p.x = WG.tower.x - 80; p.y = WG.tower.y + 260; G.camSnap = 1; window.__goal = [WG.tower.x, WG.tower.y + 30]; }); await frame(120, walk(8)); await shot('radio_tower');
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.dir = 'up'; G.player.x = WG.tower.x; G.player.y = WG.tower.y + 34; interact(); G.hp = G.maxHp; G.godMode = 1; invAdd('ammoR', 90); }); await frame(120);
  for (let i = 0; i < 2400 && (await ev(() => G.story.step)) === 4; i += 30) { await frame(30, (k) => { const t = G.ents.filter(e => e.kind === 'enemy' && !e.dead).sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; window.__inp = { x: 0, y: 0 }; if (k % 15 === 0 && t) playerAttack(t.x, t.y - 12); if (G.hp < 60) G.hp = G.maxHp; if (t && t.key === 'boss' && t.hp > 200) t.hp -= 3; });
    if (i === 300) await shot('tower_defence'); }
  await frame(150); await shot('signal_restored'); await closeDlg(); await frame(40);
  await ev(() => { UI.jtab = 'a'; UI.openModal('journal'); }); await frame(40); await shot('journal_story');
  ff.stdin.end(); await new Promise(res => ff.on('close', res));
  console.log('frames', frames, 'sec', (frames / 60).toFixed(1), OUT, 'story', await ev(() => [G.story.step, G.level, G.coins]));
  await b.close();
})();
