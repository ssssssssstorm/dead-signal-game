// ===== v1.18.7: the leader's last words as a cinematic (vignette, letterbox, typed glowing text, embers, title) + short end credits =====
// FQC.play(name, onRead, onClose): onRead fires when the player taps past the text (the quest is completed and saved there),
// onClose when the credits are closed and the player is back in the game.
const FQC = (() => {
  'use strict';
  const CSS = `
#fqc{position:fixed;inset:0;z-index:9000;opacity:0;transition:opacity .9s ease;color:#fff1da;user-select:none;-webkit-user-select:none;cursor:pointer;touch-action:none;font-family:inherit;overflow:hidden}
#fqc.on{opacity:1}
#fqc .vig{position:absolute;inset:0;background:radial-gradient(ellipse 75% 70% at 50% 52%,rgba(16,8,3,.7) 0%,rgba(10,5,2,.88) 60%,rgba(0,0,0,.97) 100%)}
#fqc canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
#fqc .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height 1.2s cubic-bezier(.2,.7,.2,1);z-index:2}
#fqc .bar.t{top:0}#fqc .bar.b{bottom:0}
#fqc.on .bar{height:10vh}
#fqc .box{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,780px);text-align:center;transition:opacity .8s ease,transform .8s ease;z-index:3}
#fqc .box.out{opacity:0;transform:translate(-50%,-54%)}
#fqc .who{font-size:clamp(12px,calc(.6vw + .9vh + 5px),20px);letter-spacing:.32em;text-transform:uppercase;color:#ffcb7e;opacity:0;transition:opacity 1.2s .7s;text-shadow:0 0 14px rgba(255,160,70,.7)}
#fqc.on .who{opacity:.95}
#fqc .rule{height:1px;width:0;margin:clamp(6px,1.4vh,14px) auto clamp(8px,2vh,20px);background:linear-gradient(90deg,transparent,#ffbf6a,transparent);transition:width 1.6s .9s ease}
#fqc.on .rule{width:62%}
#fqc .txt{font-size:clamp(15px,calc(1.1vw + 1.3vh + 4px),30px);line-height:1.5;text-shadow:0 0 12px rgba(255,170,80,.55),0 2px 3px rgba(0,0,0,.95)}
#fqc .gift{margin-top:clamp(6px,1.6vh,16px);font-size:clamp(13px,calc(.9vw + 1vh + 3px),23px);font-style:italic;color:#ffd99a;line-height:1.45;text-shadow:0 0 10px rgba(255,170,80,.5),0 2px 3px rgba(0,0,0,.95)}
#fqc .w{white-space:nowrap}
#fqc .c{opacity:0;filter:blur(3px);display:inline-block;transform:translateY(.12em);transition:opacity .45s ease,filter .6s ease,transform .6s ease}
#fqc .c.on{opacity:1;filter:none;transform:none}
#fqc .ttl{margin-top:clamp(8px,2.6vh,28px);font-size:clamp(24px,calc(3vw + 3vh),64px);font-weight:800;letter-spacing:.6em;opacity:0;filter:blur(8px);transform:scale(.94);transition:opacity 2.4s ease,letter-spacing 3s ease,filter 2.4s ease,transform 3s ease;color:#ffe4ae;text-shadow:0 0 26px rgba(255,150,50,.85),0 0 6px rgba(255,230,180,.9)}
#fqc .ttl.on{opacity:1;letter-spacing:.2em;filter:none;transform:none}
#fqc .sub{font-size:clamp(11px,calc(.6vw + .8vh + 4px),18px);letter-spacing:.4em;text-transform:uppercase;opacity:0;transition:opacity 2s 1.4s ease;color:#e8c890}
#fqc .sub.on{opacity:.85}
#fqc .hint{position:absolute;left:0;right:0;bottom:0;height:10vh;display:flex;align-items:center;justify-content:center;font-size:clamp(11px,calc(.5vw + .9vh + 3px),16px);letter-spacing:.14em;color:#d8c4a0;opacity:0;transition:opacity .8s ease;z-index:4}
#fqc .hint.on{opacity:1;animation:fqcp 2.4s ease-in-out infinite}
@keyframes fqcp{0%,100%{opacity:.45}50%{opacity:1}}
#fqc .cred{position:absolute;left:0;right:0;top:10vh;bottom:10vh;overflow:hidden;z-index:3;opacity:0;transition:opacity 1s ease;-webkit-mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(transparent,#000 12%,#000 88%,transparent)}
#fqc .cred.on{opacity:1}
#fqc .roll{position:absolute;left:50%;top:0;width:min(88vw,560px);transform:translateX(-50%);text-align:center;will-change:transform}
#fqc .roll h2{margin:0 0 .2em;font-size:clamp(22px,calc(2.2vw + 2.4vh),52px);letter-spacing:.2em;color:#ffe4ae;text-shadow:0 0 22px rgba(255,150,50,.8)}
#fqc .roll h3{margin:.2em 0 1.2em;font-size:clamp(12px,calc(.7vw + 1vh + 3px),20px);letter-spacing:.34em;text-transform:uppercase;color:#ffcb7e;font-weight:600}
#fqc .row{display:flex;justify-content:space-between;gap:1em;padding:.42em .2em;border-bottom:1px solid rgba(255,200,130,.16);font-size:clamp(14px,calc(.8vw + 1.2vh + 3px),24px)}
#fqc .row span{color:#e6d2b0;text-align:left}#fqc .row b{color:#fff3dc;font-weight:700;text-align:right;text-shadow:0 0 10px rgba(255,170,80,.45)}
#fqc .end{margin-top:2em;font-size:clamp(16px,calc(1vw + 1.4vh + 4px),30px);color:#ffe4ae;text-shadow:0 0 16px rgba(255,160,60,.7);line-height:1.4}
#fqc .end small{display:block;margin-top:.6em;font-size:.62em;color:#d8c4a0;letter-spacing:.06em}
`;
  let el = null, st = null, raf = 0, keyH = null;
  const $ = (s) => el.querySelector(s);
  function chars(node, text) { // words stay whole (no break inside a word); every letter is its own fading span
    const out = []; node.innerHTML = '';
    text.split(/(\s+)/).forEach(tok => { if (!tok) return; if (/^\s+$/.test(tok)) { node.appendChild(document.createTextNode(' ')); out.push(null); return; }
      const w = document.createElement('span'); w.className = 'w'; for (const ch of tok) { const c = document.createElement('span'); c.className = 'c'; c.textContent = ch; w.appendChild(c); out.push(c); } node.appendChild(w); });
    return out;
  }
  function stats() {
    const ST2 = (k) => (G.stats && G.stats[k]) || 0, rows = [];
    const add = (k, v, show = true) => { if (show) rows.push([T(k), v]); };
    add('fqStDays', G.day || 1); add('fqStLvl', G.level || 1);
    add('fqStKills', G.kills || 0); add('fqStBoss', ST2('bosses'));
    if (typeof mapCount === 'function') { const m = mapCount(); add('fqStMaps', m + ' / ' + (typeof MAP_N !== 'undefined' ? MAP_N : 6), m > 0); }
    const far = ST2('far'); if (far > 0) { const m = Math.round(far / 10); add('fqStFar', m >= 1000 ? (m / 1000).toFixed(1) + ' ' + T('fqKm') : m + ' ' + T('mU').trim()); }
    add('fqStCraft', ST2('crafted'), ST2('crafted') > 0); add('fqStFish', ST2('fish'), ST2('fish') > 0);
    if (typeof ACH !== 'undefined') add('fqStAch', ACH.filter(a => G.ach && G.ach[a.id]).length + ' / ' + ACH.length);
    if (typeof ITEMS !== 'undefined' && ITEMS.emberlamp) add('fqStGift', NM(ITEMS.emberlamp));
    return rows;
  }
  // embers / sparks drifting up from below
  function embers(cv) {
    const X = cv.getContext('2d'); let W = 0, H = 0, dpr = 1; const P = [];
    const fit = () => { dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
    fit(); const n = Math.round(clamp(W * H / 9000, 40, 110));
    const spawn = (p, any) => { p.x = Math.random() * W; p.y = any ? Math.random() * H : H + 10; p.vy = 14 + Math.random() * 36; p.vx = (Math.random() - 0.5) * 10; p.r = 0.6 + Math.random() * 1.9; p.ph = Math.random() * 6.28; p.life = 0; p.max = 4 + Math.random() * 6; p.hot = Math.random(); return p; };
    for (let i = 0; i < n; i++) P.push(spawn({}, true));
    let last = performance.now();
    return (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (cv.clientWidth !== W || cv.clientHeight !== H) fit();
      X.setTransform(dpr, 0, 0, dpr, 0, 0); X.clearRect(0, 0, W, H); X.globalCompositeOperation = 'lighter';
      const g = X.createLinearGradient(0, H, 0, H * 0.55); g.addColorStop(0, 'rgba(255,110,30,0.16)'); g.addColorStop(1, 'rgba(255,110,30,0)'); X.fillStyle = g; X.fillRect(0, H * 0.55, W, H * 0.45);
      for (const p of P) { p.life += dt; p.y -= p.vy * dt; p.x += (p.vx + Math.sin(p.ph + p.life * 1.7) * 9) * dt;
        const a = Math.min(1, p.life / 0.8) * Math.max(0, 1 - p.life / p.max) * (0.55 + 0.45 * Math.sin(p.ph + p.life * 9)); if (p.life > p.max || p.y < -10) spawn(p);
        const col = p.hot > 0.7 ? '255,230,160' : p.hot > 0.3 ? '255,170,70' : '255,120,40';
        X.fillStyle = `rgba(${col},${(a * 0.22).toFixed(3)})`; X.beginPath(); X.arc(p.x, p.y, p.r * 4, 0, 6.283); X.fill();
        X.fillStyle = `rgba(${col},${a.toFixed(3)})`; X.beginPath(); X.arc(p.x, p.y, p.r, 0, 6.283); X.fill(); }
      X.globalCompositeOperation = 'source-over'; };
  }
  function play(name, onRead, onClose) {
    if (el) return;
    if (!document.getElementById('fqc-css')) { const s = document.createElement('style'); s.id = 'fqc-css'; s.textContent = CSS; document.head.appendChild(s); }
    el = document.createElement('div'); el.id = 'fqc';
    el.innerHTML = '<div class="vig"></div><canvas></canvas><div class="bar t"></div><div class="bar b"></div><div class="box"><div class="who"></div><div class="rule"></div><div class="txt"></div><div class="gift"></div><div class="ttl">PG WORLD</div><div class="sub"></div></div><div class="cred"><div class="roll"></div></div><div class="hint"></div>';
    document.body.appendChild(el);
    $('.who').textContent = name; $('.sub').textContent = T('fqCineSub');
    const A = chars($('.txt'), T('fqFinal')), B = chars($('.gift'), T('fqCineGift'));
    st = { phase: 'type', i: 0, t: 0, A, B, all: A.concat([null, null, null, null, null, null, null, null], B), onRead, onClose, tPhase: performance.now(), ember: embers($('canvas')) };
    G.uiOpen = 'fqcine'; G.keys = {}; G._fqcPrev = 1;
    if (UI.syncChrome) try { UI.syncChrome(); } catch (e) {}
    requestAnimationFrame(() => el && el.classList.add('on'));
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); tap(); });
    keyH = (e) => { if (!el) return; if (['Space', 'Enter', 'KeyE', 'Escape', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) tap(); } else e.stopPropagation(); };
    window.addEventListener('keydown', keyH, true);
    let last = performance.now(), startAt = last + 1500;
    const loop = (now) => { if (!el) return;
      if (G.ytPause) { raf = 0; ytWhenResumed(() => { if (!el) return; last = performance.now(); raf = requestAnimationFrame(loop); }); return; }
      const dt = Math.min(0.25, (now - last) / 1000); last = now; st.ember(now);
      if (st.phase === 'type' && now > startAt) { st.t += dt; const rate = 34; while (st.i < st.all.length && st.t > 0) { const c = st.all[st.i++]; if (c) { c.classList.add('on'); const ch = c.textContent; st.t -= /[.!?…]/.test(ch) ? 0.42 : /[,;:—–]/.test(ch) ? 0.2 : 1 / rate; } else st.t -= 1 / rate; }
        if (st.i >= st.all.length) reveal(); }
      if (st.phase === 'roll') roll(dt);
      raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  }
  function reveal() { if (st.phase !== 'type') return; st.phase = 'title'; st.all.forEach(c => c && c.classList.add('on')); st.tPhase = performance.now();
    setTimeout(() => { if (!el) return; $('.ttl').classList.add('on'); $('.sub').classList.add('on'); }, 500);
    setTimeout(() => { if (!el || st.phase !== 'title') return; st.phase = 'ready'; const h = $('.hint'); h.textContent = T('fqTap'); h.classList.add('on'); }, 2300); }
  function credits() {
    st.phase = 'roll'; st.tPhase = performance.now(); $('.box').classList.add('out'); const h = $('.hint'); h.classList.remove('on');
    try { st.onRead && st.onRead(); } catch (e) { console.warn('fqc read', e); }
    const r = $('.roll'); r.innerHTML = '<h2>PG WORLD</h2><h3>' + T('fqCrTitle') + '</h3>' + stats().map(([k, v]) => '<div class="row"><span>' + k + '</span><b>' + v + '</b></div>').join('') + '<div class="end">' + T('fqCrThanks') + '<small>' + T('fqCrBack') + '</small></div>';
    setTimeout(() => { if (!el) return; $('.cred').classList.add('on'); h.textContent = T('fqTapBack'); h.classList.add('on'); }, 700);
    const box = $('.cred'), H = box.clientHeight, RH = r.offsetHeight, endEl = r.querySelector('.end');
    st.y = H * 0.92; st.yEnd = Math.min(Math.max(0, (H - RH) / 2), H / 2 - (endEl.offsetTop + endEl.offsetHeight / 2)); st.vy = Math.max(30, (st.y - st.yEnd) / 9);
    r.style.transform = 'translate(-50%,' + st.y + 'px)';
  }
  function roll(dt) { dt = Math.min(dt, 0.25); if (performance.now() - st.tPhase < 900) return; if (st.y > st.yEnd) { st.y = Math.max(st.yEnd, st.y - st.vy * dt); $('.roll').style.transform = 'translate(-50%,' + st.y.toFixed(1) + 'px)'; } }
  function tap() {
    if (!st) return; const now = performance.now();
    if (st.phase === 'type') { if (now - st.tPhase > 400) reveal(); return; }
    if (st.phase === 'title') { st.phase = 'ready'; $('.ttl').classList.add('on'); $('.sub').classList.add('on'); const h = $('.hint'); h.textContent = T('fqTap'); h.classList.add('on'); st.tPhase = now; return; }
    if (st.phase === 'ready') { if (now - st.tPhase > 350) credits(); return; }
    if (st.phase === 'roll') { if (now - st.tPhase > 600) close(); }
  }
  function close() {
    if (!el || st.phase === 'closing') return; st.phase = 'closing'; el.classList.remove('on');
    const e0 = el, cb = st.onClose; window.removeEventListener('keydown', keyH, true);
    setTimeout(() => { cancelAnimationFrame(raf); e0.remove(); if (el === e0) { el = null; st = null; } if (G.uiOpen === 'fqcine') G.uiOpen = null; G.keys = {}; if (UI.syncChrome) try { UI.syncChrome(); } catch (e) {} try { cb && cb(); } catch (e) { console.warn('fqc close', e); } }, 950);
  }
  // Escape / the game's own "close panel" go through the same taps
  if (typeof UI !== 'undefined' && UI.closePanel) { const _cp = UI.closePanel.bind(UI); UI.closePanel = function () { if (G.uiOpen === 'fqcine') { tap(); return; } return _cp.apply(this, arguments); }; }
  return { play, tap, get phase() { return st ? st.phase : null; } };
})();
