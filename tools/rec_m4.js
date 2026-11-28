// Milestone 4 video: field-kit UI (menu, HUD, screens) + living world (wind, crows, butterflies, smoke, puddles, weather, night).
// usage: SHOTS=dir node tools/rec_m4.js out.mp4 [w h lang]
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const { spawn } = require('child_process');
(async () => {
  const OUT = process.argv[2] || '/workspace/survival-game-media/m4/dead-signal-m4.mp4', W = +(process.argv[3] || 1280), H = +(process.argv[4] || 720);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('file:///workspace/dead-signal-game/index.html?record&new&seed=123&lang=' + (process.argv[5] || 'ru'));
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  // record mode freezes CSS animations for screenshots; the video wants them running
  await p.evaluate(() => document.body.classList.remove('rec'));
  const cdp = await p.context().newCDPSession(p);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT]);
  let frames = 0;
  const frame = async (n = 1, fn, base = 0) => { for (let i = 0; i < n; i++) { if (fn) await p.evaluate(fn, base + i); await p.evaluate(() => window.__stepN(1)); const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); const buf = Buffer.from(r.data, 'base64'); if (!ff.stdin.write(buf)) await new Promise(res => ff.stdin.once('drain', res)); frames++; } };
  const ev = (f, a) => p.evaluate(f, a);
  const SH = process.env.SHOTS; let shn = 0; const shot = async (name) => { if (SH) await p.screenshot({ path: `${SH}/${String(++shn).padStart(2, '0')}_${name}.png` }); };
  const walk = (d0 = 6, run = 0) => new Function('i', `const p = G.player, [gx, gy] = __goal, dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); window.__inp = d > ${d0} ? { x: dx / d, y: dy / d, run: ${run ? 'true' : 'false'} } : { x: 0, y: 0 };`);
  const stop = () => ev(() => { window.__inp = { x: 0, y: 0 }; });
  // 1) main menu: drifting world, oscilloscope locking onto the signal
  await ev(() => { G.started = false; UI.openMenu && UI.openMenu(); }); await frame(170); await shot('menu');
  await ev(() => { UI.startGame && UI.startGame(); }); await frame(4);
  await ev(() => { UI.closePanel(); G.dialog = null; document.querySelector('#dialog').classList.remove('open'); G.story.intro = 1; G.godMode = 1; G.time = 9.6 * 60; G.wxForce = 'clear'; window.__inp = { x: 0, y: 0 }; });
  // locations
  const L = await ev(() => { const sp = WG.spawn; let rp = null; for (let r = 40; r < 2400 && !rp; r += 40) for (let a = 0; a < 6.28; a += 0.1) { const x = sp[0] + Math.cos(a) * r, y = sp[1] + Math.sin(a) * r; if (roadDist(x, y) < 8 && !villageBlock(x, y, 200) && waterRaw(x, y) < -0.1) { rp = [x, y]; break; } }
    const j = Math.round(rp[1] / RS), horiz = hRoadAt(j, rp[0]) && Math.abs(hRoadY(j, rp[0]) - rp[1]) < 12, i = Math.round(rp[0] / RS);
    const along = (d) => horiz ? [rp[0] + d, hRoadY(j, rp[0] + d) + 14] : [vRoadX(i, rp[1] + d) + 14, rp[1] + d];
    let chim = null, pud = null; for (let r = 0; r < 5 && !(chim && pud); r++) for (let jj = -r; jj <= r; jj++) for (let ii = -r; ii <= r; ii++) { const ch = ensureChunk(Math.floor(sp[0] / CS) + ii, Math.floor(sp[1] / CS) + jj); if (!chim && ch.chimneys.length) chim = ch.chimneys[0]; if (!pud) { const q = ch.puddles.find(q => !q.road && q.rx > 13); if (q) pud = [q.x, q.y]; } }
    return { sp, rp, a0: along(-60), a1: along(320), chim, pud }; });
  // 2) daytime road: wind in the grass, poles and wires, crows on the shoulder take off as we run past
  await ev((L) => { G.player.x = L.a0[0]; G.player.y = L.a0[1]; G.camSnap = 1; window.__goal = L.a1; AMB.flocks.length = 0; const fx = L.a0[0] + (L.a1[0] - L.a0[0]) * 0.55, fy = L.a0[1] + (L.a1[1] - L.a0[1]) * 0.55 + 26; const birds = []; for (let k = 0; k < 6; k++) birds.push({ x: fx + Math.random() * 40 - 20, y: fy + Math.random() * 16 - 8, h: 0, st: 0, fl: Math.random() < 0.5, ph: Math.random() * 9, seed: Math.random() * 9, delay: 0, vx: 0, vy: 0, vh: 0, hop: 0, pk: 0 }); AMB.flocks.push({ x: fx, y: fy, birds, up: 0 }); }, L);
  await frame(60); for (let k = 0; k < 230; k++) { await frame(1, walk(6, k > 40)); if (k === 120) await shot('road_crows'); }
  await stop();
  // 3) a lived-in house: chimney smoke, butterflies, motes
  if (L.chim) { await ev((c) => { G.player.x = c.x - 80; G.player.y = c.y + 100; G.camSnap = 1; window.__goal = [c.x + 70, c.y + 100]; const p = G.player; for (let i = 0; i < 5; i++) AMB.bugs.push({ x: p.x + 20 + i * 18, y: p.y + 10 - i * 5, hx: p.x + 40, hy: p.y + 5, vx: 0, vy: 0, ph: i * 2, life: 30, a: 1, col: i }); }, L.chim);
    await frame(200, walk(4)); await shot('house_smoke'); await stop(); }
  // 4) puddle: wet footprints and splashes
  if (L.pud) { await ev((q) => { G.player.x = q[0] - 70; G.player.y = q[1]; G.camSnap = 1; window.__goal = [q[0] + 70, q[1] + 4]; }, L.pud); await frame(150, walk(4)); await shot('puddle_steps'); await stop(); }
  // 5) rain rolls in on the road, then a thunderstorm
  await ev((L) => { G.player.x = L.a0[0]; G.player.y = L.a0[1]; G.camSnap = 1; window.__goal = L.a1; G.wxForce = 'rain'; G.time = 13 * 60; }, L);
  await frame(240, walk(6)); await shot('rain'); await stop();
  await ev(() => { G.wxForce = 'storm'; AMB.flashT = 1.2; }); await frame(260); await shot('storm');
  // 6) morning fog
  await ev((L) => { G.wxForce = 'fog'; G.time = 7 * 60; AMB.wx.rain = 0.3; AMB.wx.storm = 0; G.player.x = L.sp[0]; G.player.y = L.sp[1]; G.camSnap = 1; window.__goal = [L.sp[0] + 200, L.sp[1] + 40]; }, L);
  await frame(220, walk(6)); await shot('fog'); await stop();
  // 7) clear night: fireflies, lit windows
  await ev((L) => { G.wxForce = 'clear'; AMB.wx.fog = 0; AMB.wx.rain = 0; G.time = 22.6 * 60; if (L.chim) { G.player.x = L.chim.x - 40; G.player.y = L.chim.y + 110; } G.camSnap = 1; window.__goal = [G.player.x + 120, G.player.y + 10]; }, L);
  await frame(200, walk(5)); await shot('night'); await stop();
  // 8) field-kit screens
  await ev(() => { G.time = 12 * 60; invAdd('pistol', 1); invAdd('bandage', 3); invAdd('ammo', 30); invAdd('medkit', 1); invAdd('rag', 3); invAdd('scrap', 8); invAdd('tape', 2); G.coins = 340; UI.openModal('inv'); }); await frame(80); await shot('inventory');
  await ev(() => { UI.closePanel(); const t = G.ents.find(e => e.ttype) || { name: ['Петрович', 'Petrovich'], ttype: 'general', key: 'trader', id: 'fk_trader' }; UI.openTrader(t); }); await frame(80); await shot('trader');
  await ev(() => { UI.closePanel(); UI.ctab = 'c'; UI.openModal('craft'); }); await frame(70);
  await ev(() => { UI.closePanel(); UI.jtab = 'ach'; UI.openModal('journal'); }); await frame(80); await shot('achievements');
  await ev(() => { UI.closePanel(); UI.dialog('Петрович', 'Слышишь? Радио снова шипит. Найди батарейки — может, поймаем сигнал.', [{ t: 'Беру', f: () => {} }, { t: 'Закрыть', f: () => {} }], 'trader'); }); await frame(120); await shot('dialog');
  await ev(() => { UI.closeDialog(); UI.toast('☀ День 3', 'gold'); UI.toast('+ Бинт ×2'); }); await frame(70);
  // 9) signal lost
  await ev(() => { G.godMode = 0; G.hp = 1; hurtPlayer(50); }); await frame(200); await shot('death');
  ff.stdin.end(); await new Promise(res => ff.on('close', res));
  console.log('frames', frames, 'sec', (frames / 60).toFixed(1), OUT);
  await b.close();
})();
