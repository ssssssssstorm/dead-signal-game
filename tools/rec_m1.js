// Milestone gameplay video: scripted segments driven frame-by-frame through window.__stepN (?record), encoded with ffmpeg.
// usage: node tools/rec_m1.js out.mp4 [w h]
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const { spawn } = require('child_process');
(async () => {
  const OUT = process.argv[2] || '/workspace/survival-game-media/dead-signal-m1.mp4', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('file:///workspace/dead-signal-game/index.html?record&new&seed=123&lang=' + (process.argv[5] || 'ru'));
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  const cdp = await p.context().newCDPSession(p);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]);
  let frames = 0;
  const frame = async (n = 1, fn) => { for (let i = 0; i < n; i++) { if (fn) await p.evaluate(fn, i); await p.evaluate(() => window.__stepN(1)); const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); const buf = Buffer.from(r.data, 'base64'); if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res)); frames++; } };
  const ev = (f, a) => p.evaluate(f, a);
  const SH = process.env.SHOTS; let shn = 0; const shot = async (name) => { if (SH) await p.screenshot({ path: `${SH}/${String(++shn).padStart(2, '0')}_${name}.png` }); };
  const still = async (n) => { await ev(() => { window.__inp = { x: 0, y: 0 }; }); await frame(n); };
  await ev(() => { G.invuln = 0; window.__inp = { x: 0, y: 0 }; G.time = 9 * 60; });
  // 1) walk into the village along the road
  await ev(() => { const V = villagesNear(G.player.x, G.player.y, 2000).find(v => v.farm); window.__V = V; const t = V.buildings.find(b => b.role === 'trader'); window.__T = t;
    const tx = t.x + t.door, ty = t.y + t.h + 16; let sx = tx - 260, sy = ty + 40; for (let k = 0; k < 40 && (solidAt(sx, sy) || solidAt(sx, sy - 4)); k++) sx += 10; G.player.x = sx; G.player.y = sy; G.camSnap = 1; window.__goal = [tx, ty]; });
  await frame(1);
  await frame(150, () => { const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > 8 ? { x: dx / d, y: dy / d, run: false } : { x: 0, y: 0 }; });
  await ev(() => { const t = __T; G.player.x = t.x + t.door; G.player.y = t.y + t.h + 14; G.player.dir = 'up'; window.__inp = { x: 0, y: 0 }; });
  await frame(20); await ev(() => interact()); await frame(50);
  // 2) trader
  await ev(() => { const t = G.ents.find(e => e.talk === 'trader'); window.__goal = [t.x, t.y + 46]; });
  await frame(60, () => { const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > 6 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; });
  await ev(() => { window.__inp = { x: 0, y: 0 }; G.player.dir = 'up'; interact(); }); await frame(80);
  await shot('trader'); await ev(() => { G.coins = 420; const t = G.ents.find(e => e.talk === 'trader'); tradeBuy(t, 'pistol'); UI.refresh(); }); await frame(70);
  await ev(() => { const t = G.ents.find(e => e.talk === 'trader'); tradeBuy(t, 'rod'); UI.refresh(); }); await frame(60);
  await ev(() => UI.closePanel()); await frame(10);
  // 3) civilian quest
  await ev(() => { exitScene(); const b = __V.buildings.find(b => b.role === 'civ'); G.player.x = b.x + b.door; G.player.y = b.y + b.h + 14; G.camSnap = 1; });
  await frame(10); await ev(() => interact()); await frame(40);
  await ev(() => { const t = G.ents.find(e => e.talk === 'civ'); window.__goal = [t.x, t.y + 22]; });
  await frame(50, () => { const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > 5 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; });
  await ev(() => { window.__inp = { x: 0, y: 0 }; const t = G.ents.find(e => e.talk === 'civ'); t.wander = 0; t.tx = t.x; t.ty = t.y; G.player.x = t.x; G.player.y = t.y + 22; G.player.dir = 'up'; }); await frame(2); console.log('civ dialog', await ev(() => { interact(); return !!G.dialog; })); await frame(110);
  await shot('quest_dialog'); await ev(() => { const b = document.querySelector('#dialog button, .dlg button'); if (b) b.click(); }); await frame(80);
  // 4) wolves at the forest edge (bat)
  await ev(() => { exitScene(); const V = __V; let x = V.x + 700, y = V.y + 40; G.player.x = x; G.player.y = y; G.camSnap = 1; selectItem('bat'); });
  await still(20);
  await ev(() => { const p = G.player; for (const [k, dx, dy] of [['wolf', 120, -20], ['wolf', 135, 30], ['wolf', 110, 60]]) spawnEnt({ key: k, kind: 'enemy', x: p.x + dx, y: p.y + dy, id: 'vw' + dx, cid: ckey(Math.floor(p.x / CS), Math.floor(p.y / CS)) }); G.hp = 100; });
  await frame(330, (i) => { if (i % 26 === 0) playerAttack(); window.__inp = { x: 0, y: 0 }; });
  await shot('wolves_bat');
  // 5) pistol vs zombies + mutant
  await ev(() => { selectItem('pistol'); const p = G.player; for (const [k, dx, dy] of [['zombie', 150, -40], ['zombie', 170, 30], ['mutant', -150, 20]]) spawnEnt({ key: k, kind: 'enemy', x: p.x + dx, y: p.y + dy, id: 'vz' + dx, cid: ckey(Math.floor(p.x / CS), Math.floor(p.y / CS)) }); G.hp = Math.max(G.hp, 70); });
  await frame(300, (i) => { if (i % 22 === 0 && i > 30) { const t = G.ents.filter(e => e.kind === 'enemy' && !e.dead).sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; if (t) playerAttack(t.x, t.y - 12); } });
  await shot('pistol_zombies');
  // 6) fishing at the lake
  await ev(() => { const p = G.player; for (let r = 50; r < 4000; r += 40) for (let a = 0; a < 6.28; a += 0.2) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (waterV(x, y) > 0.03 && roadDist(x, y) > 80) { for (let k = 0; k < 200; k += 4) { if (waterV(x, y + k) < -0.04) { G.player.x = x; G.player.y = y + k; G.player.dir = 'up'; G.camSnap = 1; return; } } } } });
  await ev(() => { selectItem('rod'); G.time = 18.6 * 60; }); await frame(20); await ev(() => playerAttack()); await frame(300);
  await shot('fishing');
  // 7) garden
  await ev(() => { const F = __V.farm; G.player.x = F.x + 90; G.player.y = F.y + F.h + 20; G.camSnap = 1; invAdd('wateringcan'); selectItem('wateringcan'); delete G.gardens[__V.id + 'g']; });
  await frame(30); await ev(() => interact()); await frame(110);
  await shot('garden');
  // 8) night cave with a boss
  await ev(() => { G.time = 23 * 60; const s = sitesNear(G.player.x, G.player.y, 4000).filter(s => s.type === 'cave').sort((a, b) => Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; window.__S = s; G.player.x = s.x; G.player.y = s.y + 70; G.camSnap = 1; window.__inp = { x: 0, y: 0 }; });
  await frame(60); await shot('night_cave_entrance');
  await ev(() => { const c = sceneInter().find(i => i.k === 'cave'); window.__goal = [c.x, c.y + 8]; });
  await frame(90, (i) => { if (i === 60) window.__shotNow = 1; const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > 4 ? { x: dx / d, y: dy / d } : { x: 0, y: 0 }; });
  await ev(() => { window.__inp = { x: 0, y: 0 }; interact(); }); await frame(50);
  await ev(() => { invAdd('rifle'); invAdd('ammoR', 60); selectItem('rifle'); G.hp = 100; for (const e of G.ents) if (e.kind === 'enemy') { e.x = G.player.x + (Math.random() - 0.5) * 300; e.y = G.player.y - 120 - Math.random() * 80; } spawnEnt({ key: 'boss', kind: 'enemy', x: G.player.x + 40, y: G.player.y - 170, id: 'vboss' }); });
  await frame(420, (i) => { window.__inp = { x: 0, y: 0 }; if (i % 34 === 0 && i > 20) { const t = G.ents.filter(e => e.kind === 'enemy' && !e.dead).sort((a, b) => (b.key === 'boss') - (a.key === 'boss') || Math.hypot(a.x - G.player.x, a.y - G.player.y) - Math.hypot(b.x - G.player.x, b.y - G.player.y))[0]; if (t) playerAttack(t.x, t.y - 12); } if (G.hp < 40) G.hp = 60; });
  await shot('cave_boss');
  ff.stdin.end(); await new Promise(res => ff.on('close', res));
  console.log('frames', frames, 'sec', (frames / 60).toFixed(1), OUT);
  await b.close();
})();
