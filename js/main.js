'use strict';
// ===== Boot, main loop, input (keyboard, mouse, touch joystick), pause/mute driven by the YouTube Playables SDK, test hooks =====
const Joy = { x: 0, y: 0, run: false };
// secondary animation loops (cutscenes, pickers) park here while YouTube has the game paused and restart on resume
const YT_RESUME = []; function ytWhenResumed(fn) { YT_RESUME.push(fn); }
function keyInput() { const k = G.keys; const inp = { x: Joy.x, y: Joy.y, run: !!(k.ShiftLeft || k.ShiftRight || Joy.run) }; if (k.ArrowLeft || k.KeyA) inp.x -= 1; if (k.ArrowRight || k.KeyD) inp.x += 1; if (k.ArrowUp || k.KeyW) inp.y -= 1; if (k.ArrowDown || k.KeyS) inp.y += 1; return inp; }
function step(dt) { const inp = window.__inp || (G.started ? keyInput() : { x: 0, y: 0 }); update(dt, inp); }
// ?fps=1 : on-screen frame meter
const FPS = /[?&]fps=1/.test(location.search) ? (() => { const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);top:4px;z-index:99999;pointer-events:none;font:600 12px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#cfe;background:rgba(0,0,0,.62);padding:3px 8px;border-radius:6px;white-space:pre;text-align:center';
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(el)); if (document.body) document.body.appendChild(el);
  let n = 0, t = 0, mx = 0, work = 0;
  return { tick(dt, w) { n++; t += dt; work += w; mx = Math.max(mx, dt); if (t < 0.5) return; const fps = n / t;
    el.style.color = fps >= 55 ? '#8f8' : fps >= 40 ? '#fd6' : '#f77';
    el.textContent = `${fps.toFixed(0)} FPS  ${(t / n * 1000).toFixed(1)} ms (max ${(mx * 1000).toFixed(0)})  JS ${(work / n).toFixed(1)} ms\n${STYLE} · ${LOW.width}×${LOW.height}${SMOOTH ? ' · res ' + Math.round(RES.k * 100) + '%' : ''} · dpr ${(window.devicePixelRatio || 1).toFixed(2)} · chunks ${CH.map.size} · ents ${G.ents.length}`;
    n = 0; t = 0; mx = 0; work = 0; } }; })() : null;
function computeView() {
  const vv = window.visualViewport;
  const cssW = Math.max(1, vv ? vv.width : window.innerWidth), cssH = Math.max(1, vv ? vv.height : window.innerHeight);
  const offX = vv ? vv.offsetLeft : 0, offY = vv ? vv.offsetTop : 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2); const maxPx = 3300000; if (cssW * cssH * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (cssW * cssH));
  const pw = Math.round(cssW * dpr), ph = Math.round(cssH * dpr), short = Math.min(pw, ph), portrait = ph > pw;
  const coarse = !!(window.matchMedia && matchMedia('(pointer:coarse)').matches); // phones in landscape get the same world scale as in portrait
  let P = portrait || coarse ? Math.round(short / 230) : Math.round(short / 262); P = Math.max(1, P);
  return { cssW, cssH, pw, ph, z: P, P, offX, offY };
}
function setLoad(k) { const b = document.querySelector('#loading .ld-bar i'); if (b) b.style.width = Math.round(k * 100) + '%'; }
const nextFrame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
async function boot() {
  const t0 = performance.now(); setLoad(0.05); await nextFrame();
  PLATFORM.firstFrame(); // the loading screen is painted
  await platformInit();
  LANG = PLATFORM.lang(); // language comes only from ytgame.system.getLanguage(); it is never stored
  UI.muted = !PLATFORM.audioOn();
  if (typeof prefsAfterLoad === 'function') prefsAfterLoad();
  setLoad(0.15); await nextFrame();
  bakeAllChars(); setLoad(0.4); await nextFrame();
  bakeAllEnv(); bakeProps(); bakeAmbient(); bakeInterior(); bakeIcons(); bakeBuildings(); setLoad(0.6); await nextFrame();
  pixelizeWorld(); setLoad(0.7); await nextFrame();
  setupRender(document.getElementById('screen'));
  const v = computeView(); resizeRender(v.pw, v.ph, v.z);
  const save = /[?&]new\b/.test(location.search) ? null : await loadSave();
  const seedQ = (/[?&]seed=(\d+)/.exec(location.search) || [])[1];
  if (save && !seedQ) applySave(save); else newGame(seedQ ? +seedQ : undefined);
  setLoad(0.95); await nextFrame();
  console.log('boot ms', Math.round(performance.now() - t0), 'chunks', CH.map.size, 'seed', G.seed);
  const onView = () => { const v = computeView(); resizeRender(v.pw, v.ph, v.z); UI.resize(v); };
  window.addEventListener('resize', onView);
  if (window.visualViewport) { visualViewport.addEventListener('resize', onView); visualViewport.addEventListener('scroll', onView); }
  if (RECORD) document.body.classList.add('rec');
  UI.init(v);
  // YouTube pause: stop everything (loop, rendering, audio, input) until onResume; the save is flushed first
  PLATFORM.onPause(() => { saveNow(true); G.ytPause = true; G.keys = {}; Joy.x = Joy.y = 0; Joy.run = false; applyAudioState(); stopLoop(); });
  PLATFORM.onResume(() => { G.ytPause = false; G.keys = {}; applyAudioState(); startLoop(); YT_RESUME.splice(0).forEach(f => { try { f(); } catch (e) { console.warn(e); } }); });
  PLATFORM.onAudio((on) => { UI.muted = !on; applyAudioState(); });
  if (typeof applyGender === 'function') applyGender();
  if (/[?&]play\b/.test(location.search) || RECORD) { G.everStarted = true; UI.startGame(); UI.closePanel(); } else UI.openMenu();
  if (typeof bootStage2 === 'function') bootStage2();
  if (RECORD) { setupRecord(); window.__ready = true; return; }
  setupInput();
  let last = performance.now(), lastAmb = 0, raf = 0;
  const loop = (now) => { raf = 0; if (G.ytPause) return; const raw = (now - last) / 1000; const dt = clamp(raw, 0, 0.05); last = now; const w0 = performance.now(); if (raw < 0.25) resTick(raw);
    if (G.uiOpen === 'menu') G.camOverride = [G.player.x + Math.sin(G.t * 0.06) * 120, G.player.y - 20 + Math.sin(G.t * 0.045) * 30];
    step(dt); render(); UI.frame();
    if (FPS) FPS.tick(raw, performance.now() - w0);
    if (window.SND && G.amb && G.t - lastAmb > 0.4) { lastAmb = G.t; SND.ambience(G.amb, G.t); }
    if (window.SND && G.uiOpen === 'wheel' && typeof SND.tickWheelMusic === 'function') SND.tickWheelMusic();
    raf = requestAnimationFrame(loop); };
  stopLoop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  startLoop = () => { if (raf || G.ytPause) return; last = performance.now(); raf = requestAnimationFrame(loop); };
  if (!G.ytPause) startLoop();
  await nextFrame(); PLATFORM.ready(); // menu is up and interactive
  window.__ready = true;
}
function setupInput() {
  addEventListener('keydown', (e) => {
    if (G.ytPause) return;
    G.keys[e.code] = true; unlockAudio();
    if (e.code === 'Escape') { if (G.minigame && typeof MG !== 'undefined' && MG.askQuit) { MG.askQuit(); return; } if (G.dialog) UI.closeDialog(); else if (G.uiOpen === 'death' || G.uiOpen === 'menu') return; else if (G.uiOpen) UI.closePanel(); else if (G.started) UI.openModal('pause'); return; }
    if (!G.started || G.uiOpen === 'menu' || G.uiOpen === 'death') return;
    if (e.code === 'Tab') e.preventDefault();
    if (e.repeat) return;
    if (G.uiOpen === 'welcome') { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') UI.closePanel(); return; }
    if (e.code === 'KeyE' || e.code === 'Enter') interact();
    if (e.code === 'Space') { e.preventDefault(); if (G.dialog) UI.closeDialog(); else playerAttack(); }
    if (e.code === 'KeyI' || e.code === 'Tab') UI.toggle('inv');
    if (e.code === 'KeyJ') UI.toggle('journal'); if (e.code === 'KeyB') UI.toggle('bestiary');
    if (e.code === 'KeyM') UI.toggle('map');
    if (e.code === 'KeyK') UI.toggle('skills');
    if (e.code === 'KeyQ') selectSlot((G.sel + HOTBAR - 1) % HOTBAR);
    if (e.code === 'KeyR') { if (typeof cycleRifleAmmo === 'function') cycleRifleAmmo(); }
    if (/^Digit[1-8]$/.test(e.code)) { const i = +e.code.slice(5) - 1; if (G.sel === i && ITEMS[heldId()] && (ITEMS[heldId()].food || ITEMS[heldId()].hp)) playerAttack(); else selectSlot(i); }
  });
  addEventListener('keyup', (e) => { G.keys[e.code] = false; });
  const scr = document.getElementById('screen');
  scr.addEventListener('pointerdown', (e) => { unlockAudio(); if (!G.started || G.uiOpen || e.pointerType !== 'mouse' || e.button !== 0) return; const c = G.cam, r = scr.getBoundingClientRect(); const wx = c.x + (e.clientX - r.left) / r.width * c.w, wy = c.y + (e.clientY - r.top) / r.height * c.h; playerAttack(wx, wy); });
  scr.addEventListener('wheel', (e) => { if (!G.started || G.uiOpen) return; selectSlot((G.sel + (e.deltaY > 0 ? 1 : HOTBAR - 1)) % HOTBAR); }, { passive: true });
  const zone = document.getElementById('joy-zone'), knob = document.getElementById('joy-knob'); let jid = null, jc = null;
  const jmove = (e) => { const r = 46; let dx = e.clientX - jc[0], dy = e.clientY - jc[1]; const d = Math.hypot(dx, dy); if (d > r) { dx *= r / d; dy *= r / d; } knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`; Joy.x = dx / r; Joy.y = dy / r; Joy.run = d > r * 0.95; zone.classList.toggle('running', Joy.run); };
  zone.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); jid = e.pointerId; zone.setPointerCapture(jid); const b = zone.getBoundingClientRect(); jc = [b.left + b.width / 2, b.top + b.height / 2]; jmove(e); });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
  const jend = (e) => { if (e.pointerId !== jid) return; jid = null; Joy.x = Joy.y = 0; Joy.run = false; knob.style.transform = 'translate(-50%,-50%)'; zone.classList.remove('running'); };
  zone.addEventListener('pointerup', jend); zone.addEventListener('pointercancel', jend);
  document.getElementById('btn-act').addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); interact(); });
  const atk = document.getElementById('btn-atk'); let hold = null;
  atk.addEventListener('pointerdown', (e) => { e.preventDefault(); unlockAudio(); if (G.dialog) { UI.closeDialog(); return; } playerAttack(); clearInterval(hold); hold = setInterval(() => playerAttack(), 120); });
  const stop = () => { clearInterval(hold); hold = null; }; atk.addEventListener('pointerup', stop); atk.addEventListener('pointercancel', stop); atk.addEventListener('pointerleave', stop);
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault());
}
let stopLoop = () => {}, startLoop = () => {};
function unlockAudio() { if (RECORD) return; try { if (!window.SND) { const ac = new (window.AudioContext || window.webkitAudioContext)(); window.SND = new SoundEngine(ac, 7, false); } applyAudioState(); } catch (e) { console.warn(e); } }
function applyAudioState() { if (!window.SND) return; const off = UI.muted || G.adPause || G.ytPause; try { if (off && SND.ac.state === 'running') SND.ac.suspend(); else if (!off && SND.ac.state === 'suspended') SND.ac.resume().catch(() => {}); } catch (e) {} if (typeof SND.setMusicOn === 'function') SND.setMusicOn(!!(typeof UI !== 'undefined' && UI.musicOn !== false)); if (typeof SND.setWheelMusic === 'function') SND.setWheelMusic(!off && G.uiOpen === 'wheel'); }
// deterministic stepping for screenshot / video tools (?record)
function setupRecord() { window.__stepN = (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(dt); render(); UI.frame(); return false; }; }
addEventListener('load', boot);
