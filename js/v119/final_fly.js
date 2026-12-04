// ===== v1.18.8/v1.18.9: the fly-through shown once, the first time the player walks into the factory =====
// The camera glides over the boiler house + stack, the hall roof, the warehouse + water tower, the yard and the gate, then cuts to the
// interior and ends at the leader's dais and the fire. Letterbox bars, captions in the lower-left telling the history of the "Rassvet" plant.
// Tap / Space / Enter / E / Esc skips it. State: G.finalQ.fly = 1 (saved), so it plays once per save. Input is locked (G.uiOpen = 'fqfly').
const FQF = (() => {
  'use strict';
  const CSS = `
#fqf{position:fixed;inset:0;z-index:8900;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;color:#fff1da;font-family:inherit}
#fqf .vg{position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.8) 0,rgba(0,0,0,.55) 26%,rgba(0,0,0,.18) 50%,rgba(0,0,0,0) 62%),radial-gradient(ellipse 80% 75% at 50% 50%,rgba(0,0,0,0) 55%,rgba(8,4,1,.5) 100%);opacity:0;transition:opacity 1.2s}
#fqf.on .vg{opacity:1}
#fqf .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height 1s cubic-bezier(.2,.7,.2,1);z-index:2}
#fqf .bar.t{top:0}#fqf .bar.b{bottom:0}
#fqf.on .bar{height:11vh}
#fqf .blk{position:absolute;inset:0;background:#000;opacity:0;z-index:5;pointer-events:none}
#fqf .cd{position:absolute;left:50%;bottom:calc(11vh + clamp(10px,3.4vh,40px));width:min(88vw,760px);transform:translate(-50%,10px);text-align:center;z-index:3;opacity:0;transition:opacity 1s ease,transform 1.2s ease;pointer-events:none}
#fqf .cd.on{opacity:1;transform:translate(-50%,0)}
#fqf .cd.off{opacity:0;transform:translate(-50%,-8px);transition:opacity .8s ease,transform 1s ease}
#fqf .n{font-size:clamp(10px,calc(.35vw + .8vh + 5px),16px);letter-spacing:.42em;text-transform:uppercase;color:#ffcb7e;text-shadow:0 0 12px rgba(255,150,60,.7),0 2px 3px #000}
#fqf .r{height:1px;width:0;margin:clamp(4px,.9vh,10px) auto clamp(3px,.7vh,8px);background:linear-gradient(90deg,transparent,#ffbf6a,transparent);transition:width 1.8s .3s ease}
#fqf .cd.on .r{width:min(54vw,300px)}
#fqf .h{font-size:clamp(17px,calc(1vw + 2.2vh + 4px),42px);font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#ffe9bb;text-shadow:0 0 22px rgba(255,160,60,.65),0 2px 4px #000;opacity:0;filter:blur(6px);transition:opacity 1.6s .5s ease,filter 1.6s .5s ease,letter-spacing 2.6s .3s ease}
#fqf .cd.on .h{opacity:1;filter:none;letter-spacing:.12em}
#fqf .x{margin-top:clamp(5px,1.2vh,14px);font-size:clamp(13px,calc(.62vw + 1.4vh + 5px),27px);line-height:1.42;text-shadow:0 0 10px #000,0 2px 4px #000,0 0 20px rgba(0,0,0,.85)}
#fqf .w{display:inline-block;opacity:0;filter:blur(3px);transform:translateY(.25em);transition:opacity .8s ease,filter .9s ease,transform .9s ease;white-space:pre}
#fqf .w.on{opacity:1;filter:none;transform:none}
#fqf .sk{position:absolute;right:max(3vw,14px);bottom:0;height:11vh;display:flex;align-items:center;font-size:clamp(10px,calc(.4vw + .8vh + 3px),14px);letter-spacing:.14em;color:#e6d4b0;opacity:0;transition:opacity 1s 1.2s;z-index:4;text-transform:uppercase}
#fqf.on .sk{opacity:.75}
#fqf .pips{position:absolute;left:max(3vw,14px);bottom:0;height:11vh;display:flex;align-items:center;gap:7px;z-index:4}
#fqf .pips i{width:7px;height:7px;border-radius:50%;background:rgba(255,200,130,.25);transition:background .6s,transform .6s,box-shadow .6s}
#fqf .pips i.on{background:#ffbf6a;transform:scale(1.3);box-shadow:0 0 8px rgba(255,170,70,.9)}
#fqf .pg{position:absolute;left:0;bottom:11vh;height:2px;width:0;background:linear-gradient(90deg,rgba(255,191,106,.0),#ffbf6a);z-index:4;opacity:.85}
`;
  // camera keyframes ([t, x, y], offsets from the site centre) and the interior ones (absolute interior coordinates)
  const T_ENTER = 38.4, T_END = 48.2;
  const WORLD = [[0, 50, 50], [4, 20, -110], [7.8, -20, -175], [10.5, -240, -230], [14.5, -338, -300], [17.5, -250, -20], [20, -60, 100], [23, 10, 55], [26, 200, -120], [29.7, 315, -190], [32.5, 300, 40], [35.5, 120, 120], [T_ENTER, 10, 70]];
  const INSIDE = [[T_ENTER, 480, 470], [41, 330, 400], [43.5, 360, 310], [46, 440, 255], [T_END, 478, 232]];
  const CAPS = [[0.9, 7.8], [8.3, 15.4], [15.9, 23.0], [23.5, 29.7], [30.2, 38.0], [39.6, 47.6]];
  let el = null, st = null, raf = 0, keyH = null;

  function hermite(K, t) {
    if (t <= K[0][0]) return [K[0][1], K[0][2]]; const n = K.length; if (t >= K[n - 1][0]) return [K[n - 1][1], K[n - 1][2]];
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1], h = b[0] - a[0], u = (t - a[0]) / h, u2 = u * u, u3 = u2 * u;
    const tan = (j, k) => { const p = K[Math.max(0, j - 1)], q = K[Math.min(n - 1, j + 1)], d = (q[0] - p[0]) || 1; return (j === 0 || j === n - 1) ? 0 : (q[k] - p[k]) / d; };
    const out = [];
    for (const k of [1, 2]) { const m0 = tan(i, k) * h, m1 = tan(i + 1, k) * h; out.push((2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * m1); }
    return out;
  }
  const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function zoomTo(k) {   // the game's own zoom, but not saved: the player's choice comes back at the end
    try { if (typeof SMOOTH === 'undefined' || !SMOOTH || !window.ZOOM119 || typeof RES === 'undefined' || !RES.last) return; ZOOM119.k = k; resizeRender(RES.last[0], RES.last[1], RES.last[2]); } catch (e) {}
  }
  function start(S, door, enter) {
    if (el || !G.finalQ) return false;
    if (!document.getElementById('fqf-css')) { const s = document.createElement('style'); s.id = 'fqf-css'; s.textContent = CSS; document.head.appendChild(s); }
    G.finalQ = Object.assign({}, G.finalQ, { fly: 1, fly2: 1 }); if (typeof saveSoon === 'function') saveSoon();
    el = document.createElement('div'); el.id = 'fqf';
    el.innerHTML = '<div class="vg"></div><div class="bar t"></div><div class="bar b"></div><div class="pg"></div><div class="pips">' + CAPS.map(() => '<i></i>').join('') + '</div><div class="sk"></div><div class="blk"></div>' + CAPS.map(() => '<div class="cd"><div class="n"></div><div class="r"></div><div class="h"></div><div class="x"></div></div>').join('');
    document.body.appendChild(el);
    const words = [];
    el.querySelectorAll('.cd').forEach((c, i) => { c.querySelector('.n').textContent = T('fqFlyN' + (i + 1)); c.querySelector('.h').textContent = T('fqFlyH' + (i + 1));
      const x = c.querySelector('.x'), ws = []; T('fqFlyT' + (i + 1)).split(/(\s+)/).forEach(tok => { if (!tok) return; if (/^\s+$/.test(tok)) { x.appendChild(document.createTextNode(' ')); return; } const w = document.createElement('span'); w.className = 'w'; w.textContent = tok; x.appendChild(w); ws.push(w); }); words.push(ws); });
    el.querySelector('.sk').textContent = T('fqFlySkip');
    const s = G.finalQ;
    st = { S, door, enter, cx: s.x, cy: s.y, t0: performance.now() + 500, inside: false, setup: false, done: false, endAt: null, zoom0: window.ZOOM119 ? ZOOM119.k : 1, fixed: null, caps: el.querySelectorAll('.cd'), words, pips: el.querySelectorAll('.pips i'), blk: el.querySelector('.blk'), pg: el.querySelector('.pg'), cell: '' };
    G.uiOpen = 'fqfly'; G.keys = {}; if (UI.syncChrome) try { UI.syncChrome(); } catch (e) {}
    requestAnimationFrame(() => el && el.classList.add('on'));
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); skip(); });
    keyH = (e) => { if (!el) return; if (['Space', 'Enter', 'KeyE', 'Escape', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); } else e.stopPropagation(); };
    window.addEventListener('keydown', keyH, true);
    raf = requestAnimationFrame(loop);
    return true;
  }
  const now = () => st.fixed != null ? st.fixed : (performance.now() - st.t0) / 1000;
  function enterInside() {
    if (st.inside) return; st.inside = true;
    try { st.enter(st.S, st.door); } catch (e) { console.warn('fqf enter', e); }
    G.uiOpen = 'fqfly'; G.keys = {};
  }
  function frame(t) {
    if (!st.setup && t >= 0) { st.setup = true; const lv = window.ZOOM119 ? ZOOM119.lv : [1]; zoomTo(innerHeight > innerWidth * 1.05 ? lv[0] * 0.78 : lv[0]); G.camSnap = 1; }
    let b = 0;
    if (t < 0) b = smooth((t + 0.5) / 0.5);
    else if (t < 0.9) b = 1 - smooth(t / 0.9);
    if (!st.inside && t > T_ENTER - 0.45) b = Math.max(b, smooth((t - (T_ENTER - 0.45)) / 0.45));
    if (t >= T_ENTER) { enterInside(); if (t < T_ENTER + 0.6) b = Math.max(b, 1 - smooth((t - T_ENTER) / 0.6)); }
    if (st.endAt != null) b = Math.max(b, smooth((performance.now() - st.endAt) / 450));
    st.blk.style.opacity = b.toFixed(3);
    if (t >= 0) {
      const p = t < T_ENTER ? hermite(WORLD, t) : hermite(INSIDE, t);
      const wx = t < T_ENTER ? st.cx + p[0] : p[0], wy = t < T_ENTER ? st.cy + p[1] : p[1];
      if (!st.inside || t >= T_ENTER) G.camOverride = [wx, wy];
      if (!st.inside) { const ci = Math.floor(wx / CS) + ',' + Math.floor(wy / CS); if (ci !== st.cell) { st.cell = ci; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) try { ensureChunk(Math.floor(wx / CS) + i, Math.floor(wy / CS) + j); } catch (e) {} } }
    }
    CAPS.forEach(([a, z], i) => { const c = st.caps[i], on = t >= a && t < z; c.classList.toggle('on', on); c.classList.toggle('off', t >= z); st.pips[i].classList.toggle('on', on);
      const n = on ? Math.floor((t - a - 1.1) / 0.24) + 1 : t >= z ? 99 : 0; st.words[i].forEach((w, k) => w.classList.toggle('on', k < n)); });
    st.pg.style.width = (Math.max(0, Math.min(1, t / T_END)) * 100).toFixed(2) + '%';
  }
  function loop() {
    if (!el) return; const t = now();
    if (st.endAt == null && t >= T_END) st.endAt = performance.now();
    frame(t);
    if (st.endAt != null && performance.now() - st.endAt > 520) { finish(); return; }
    raf = requestAnimationFrame(loop);
  }
  function skip() {
    if (!el || st.endAt != null || (st.fixed == null && now() < 0.6)) return;
    st.endAt = performance.now();
  }
  function finish() {
    if (!el || st.done) return; st.done = true; cancelAnimationFrame(raf);
    if (!st.inside) enterInside();
    G.camOverride = null; zoomTo(st.zoom0); G.camSnap = 1; G.camInit = undefined;
    window.removeEventListener('keydown', keyH, true);
    const e0 = el; e0.querySelector('.blk').style.transition = 'opacity .7s ease'; e0.querySelector('.blk').style.opacity = '0'; e0.classList.remove('on'); e0.querySelectorAll('.cd').forEach(c => c.classList.remove('on'));
    G.uiOpen = null; G.keys = {}; if (UI.syncChrome) try { UI.syncChrome(); } catch (e) {}
    setTimeout(() => { e0.remove(); if (el === e0) { el = null; st = null; } }, 900);
  }
  // nobody can hurt the player while the camera is away
  if (typeof hurtPlayer === 'function') { const _hp = hurtPlayer; hurtPlayer = function () { if (el) return; return _hp.apply(this, arguments); }; }
  // the door: the first time, play the fly-through instead of walking straight in (the real enterScene runs inside the fly-through)
  const _es = enterScene;
  enterScene = function (S, door) {
    if (S && S.kind === 'factory' && G.finalQ && !G.finalQ.fly2 && !el && !window.__noFly) { if (start(S, door, _es)) return; }
    return _es.apply(this, arguments);
  };
  return { start, skip, get active() { return !!el; }, hold(t) { if (st) st.fixed = t; }, get st() { return st; }, T_ENTER, T_END };
})();
