// Milestone 3 video: home cabin (craft, upgrades, stash, sleep), garden, traps, elite enemies, tower framing + cache, achievements.
// usage: SHOTS=dir node tools/rec_m3.js out.mp4 [w h lang]
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const { spawn } = require('child_process');
(async () => {
  const OUT = process.argv[2] || '/workspace/survival-game-media/m3/dead-signal-m3.mp4', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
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
  await ev(() => { G.invuln = 0; window.__inp = { x: 0, y: 0 }; G.time = 17.5 * 60; G.story.intro = 1; G.dialog = null; document.querySelector('#dialog').classList.remove('open'); });
  // 1) home cabin: walk to the door
  await ev(() => { const b = WG.home.b; G.player.x = b.x + b.door - 120; G.player.y = b.y + b.h + 90; G.camSnap = 1; window.__goal = [b.x + b.door, b.y + b.h + 14]; });
  await frame(120, walk(4)); await shot('home_cabin');
  await ev(() => { window.__inp = { x: 0, y: 0 }; const b = WG.home.b; G.player.x = b.x + b.door; G.player.y = b.y + b.h + 12; G.player.dir = 'up'; interact(); invAdd('rag', 4); invAdd('scrap', 24); invAdd('tape', 6); invAdd('matches', 3); invAdd('battery', 1); invAdd('mushrooms', 1); G.coins = 420; }); await frame(50); await shot('home_interior');
  // 2) workbench: craft, then upgrades
  await ev(() => { const c = G.scene.inter.find(i => i.k === 'craft'); window.__goal = [c.x, c.y + 6]; }); await frame(90, walk(3));
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.x = __goal[0]; G.player.y = __goal[1]; G.player.dir = 'up'; UI.ctab = 'c'; interact(); }); await frame(50); await shot('workbench_craft');
  for (const i of [0, 1, 2, 2]) { await ev((i) => craft(i), i); await frame(28); }
  await ev(() => { UI.ctab = 'u'; UI.renderCraft(); }); await frame(40); await shot('home_upgrades');
  for (const k of ['garden', 'stash', 'bench']) { await ev((k) => upgrade(k), k); await frame(36); }
  await ev(() => { UI.ctab = 'c'; UI.renderCraft(); }); await frame(30); await ev(() => craft(6)); await frame(30); await ev(() => craft(5)); await frame(40); await shot('workbench_tier2');
  await ev(() => UI.closePanel()); await frame(10);
  // 3) stash
  await ev(() => { const c = G.scene.inter.find(i => i.k === 'stash'); window.__goal = [c.x, c.y + 4]; }); await frame(90, walk(3));
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.x = __goal[0]; G.player.y = __goal[1]; interact(); }); await frame(30);
  await ev(() => { for (const id of ['scrap', 'matches', 'tape']) { const i = G.inv.findIndex(s => s && s.id === id); if (i >= 0) stashPut(i); } }); await frame(50); await shot('stash');
  await ev(() => UI.closePanel()); await frame(10);
  // 4) sleep through the night
  await ev(() => { G.time = 21.5 * 60; const c = G.scene.inter.find(i => i.k === 'sleep'); window.__goal = [c.x, c.y + 4]; }); await frame(70, walk(4));
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.x = __goal[0]; G.player.y = __goal[1]; interact(); }); await frame(110); await shot('slept_morning');
  // 5) the garden outside
  await ev(() => { exitScene(); const F = WG.home.garden; G.player.x = F.x + 90; G.player.y = F.y + F.h + 30; G.player.dir = 'up'; G.camSnap = 1; invAdd('wateringcan'); }); await frame(30);
  await ev(() => { G.player.y = WG.home.garden.y + WG.home.garden.h + 16; interact(); }); await frame(90); await shot('home_garden');
  // 6) traps + elites on a late day
  await ev(() => { G.day = 14; const H = WG.home; const p = G.player; p.x = H.x1 + 260; p.y = H.b.y + 120; G.camSnap = 1; selectItem('trap'); p.dir = 'side'; p.flip = false; playerAttack(); });
  await frame(30); await ev(() => { const p = G.player; p.y += 30; p.dir = 'side'; p.attackT = 0; playerAttack(); }); await frame(20);
  await ev(() => { const p = G.player; for (const [k, dx, dy, el] of [['mutdog', 120, 15, 0], ['mutant', 150, 40, 1], ['zombie', 130, -10, 1]]) { const e = spawnEnt({ key: k, kind: 'enemy', x: p.x + dx, y: p.y - 15 + dy, id: 'v' + dx }); e.aggroed = true; if (el) { e.elite = 1; e.hp = e.maxHp = Math.round(e.maxHp * 1.6); } } G.godMode = 1; selectItem('spikebat') || selectItem('bat'); });
  for (let i = 0; i < 480; i++) { await frame(1, (i) => { window.__inp = { x: 0, y: 0 }; const t = G.ents.filter(e => e.kind === 'enemy' && !e.dead && !(e.stun > 0)).sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; if (t && i % 26 === 0 && Math.hypot(t.x - G.player.x, t.y - G.player.y) < 50) playerAttack(t.x, t.y - 12); }, i);
    if (await ev(() => G.ents.some(e => e.stun > 1.5)) && !globalThis.__trapShot) { globalThis.__trapShot = 1; await shot('trap_stun'); }
    if (i === 200) await shot('elite_fight'); }
  await ev(() => { G.godMode = 0; });
  // 7) tower: approach, the camera lifts to frame the mast; supply cache
  await ev(() => { G.time = 18.2 * 60; const T = WG.tower; G.player.x = T.x + 30; G.player.y = T.y + 380; G.camSnap = 1; window.__goal = [T.x + 62, T.y + 60]; for (const e of G.ents) if (e.kind === 'enemy' && Math.hypot(e.x - T.x, e.y - T.y) < 700) e.dead = true, e.alpha = 0; });
  await frame(170, walk(6)); await shot('tower_framed');
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.dir = 'up'; G.player.y = WG.tower.y + 62; interact(); }); await frame(90); await shot('tower_cache');
  // 8) achievements
  await ev(() => { UI.jtab = 'ach'; UI.openModal('journal'); }); await frame(60); await shot('achievements');
  ff.stdin.end(); await new Promise(res => ff.on('close', res));
  console.log('frames', frames, 'sec', (frames / 60).toFixed(1), OUT, await ev(() => [G.day, Object.keys(G.ach || {}).join(','), JSON.stringify(G.base.up)]));
  await b.close();
})();
