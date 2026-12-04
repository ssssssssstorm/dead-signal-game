// ===== v1.18.8: the fly-through shown once, the first time the player walks into the factory =====
// The camera glides over the boiler house + stack, the hall roof, the warehouse + water tower, the yard and the gate, then cuts to the
// interior and ends at the leader's dais and the fire. Letterbox bars, captions in the lower-left telling the history of the "Rassvet" plant.
// Tap / Space / Enter / E / Esc skips it. State: G.finalQ.fly = 1 (saved), so it plays once per save. Input is locked (G.uiOpen = 'fqfly').
const FQF = (() => {
  'use strict';
  const CSS = `
#fqf{position:fixed;inset:0;z-index:8900;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;color:#fff1da;font-family:inherit}
#fqf .vg{position:absolute;inset:0;background:linear-gradient(0deg,rgba(0,0,0,.62) 0,rgba(0,0,0,.28) 24%,rgba(0,0,0,0) 46%),radial-gradient(ellipse 80% 75% at 50% 50%,rgba(0,0,0,0) 55%,rgba(8,4,1,.5) 100%);opacity:0;transition:opacity 1.2s}
#fqf.on .vg{opacity:1}
#fqf .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height 1s cubic-bezier(.2,.7,.2,1);z-index:2}
#fqf .bar.t{top:0}#fqf .bar.b{bottom:0}
#fqf.on .bar{height:11vh}
#fqf .blk{position:absolute;inset:0;background:#000;opacity:0;z-index:5;pointer-events:none}
#fqf .cap{position:absolute;left:max(4.5vw,16px);bottom:calc(11vh + clamp(14px,3.4vh,34px));width:min(80vw,520px);z-index:3;opacity:0;transform:translateY(10px);transition:opacity .7s ease,transform .9s ease;pointer-events:none}
#fqf .cap.on{opacity:1;transform:none}
#fqf .cap.off{opacity:0;transform:translateY(-6px);transition:opacity .55s ease,transform .7s ease}
#fqf .k{font-size:clamp(11px,calc(.5vw + .9vh + 5px),18px);letter-spacing:.3em;text-transform:uppercase;color:#ffcb7e;text-shadow:0 0 12px rgba(255,150,60,.7),0 2px 3px #000}
#fqf .r{height:2px;width:0;margin:clamp(5px,1vh,10px) 0 clamp(6px,1.3vh,12px);background:linear-gradient(90deg,#ffbf6a,rgba(255,191,106,0));transition:width 1.4s .2s ease}
#fqf .cap.on .r{width:min(60vw,300px)}
#fqf .x{font-size:clamp(14px,calc(.75vw + 1.2vh + 4px),24px);line-height:1.42;text-shadow:0 0 10px rgba(0,0,0,.9),0 2px 4px #000,0 0 18px rgba(0,0,0,.8)}
#fqf .sk{position:absolute;right:max(3vw,14px);bottom:0;height:11vh;display:flex;align-items:center;font-size:clamp(10px,calc(.4vw + .8vh + 3px),14px);letter-spacing:.14em;color:#d8c4a0;opacity:0;transition:opacity 1s 1.2s;z-index:4;text-transform:uppercase}
#fqf.on .sk{opacity:.6}
#fqf .pg{position:absolute;left:0;bottom:11vh;height:2px;width:0;background:linear-gradient(90deg,rgba(255,191,106,.0),#ffbf6a);z-index:4;opacity:.85}
`;
  // camera keyframes ([t, x, y], offsets from the site centre) and the interior ones (absolute interior coordinates)
  const T_ENTER = 13.8, T_END = 17.6;
  const WORLD = [[0, -330, -110], [1.9, -338, -285], [3.6, -225, -225], [5.4, -40, -200], [7.2, 170, -170], [8.7, 310, -175], [10.6, 300, 0], [12.2, 120, 120], [T_ENTER, 10, 60]];
  const INSIDE = [[T_ENTER, 480, 440], [15.7, 450, 320], [T_END, 475, 236]];
  const CAPS = [[0.5, 3.7], [3.8, 7.0], [7.1, 10.3], [10.4, 13.5], [14.5, 17.5]];
  let el = null, st = null, raf = 0, keyH = null, hpWrapped = false;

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
    G.finalQ = Object.assign({}, G.finalQ, { fly: 1 }); if (typeof saveSoon === 'function') saveSoon();
    el = document.createElement('div'); el.id = 'fqf';
    el.innerHTML = '<div class="vg"></div><div class="bar t"></div><div class="bar b"></div><div class="pg"></div><div class="sk"></div><div class="blk"></div>' + [1, 2, 3, 4, 5].map(i => '<div class="cap"><div class="k"></div><div class="r"></div><div class="x"></div></div>').join('');
    document.body.appendChild(el);
    el.querySelectorAll('.cap').forEach((c, i) => { c.querySelector('.k').textContent = T('fqFlyK' + (i + 1)); c.querySelector('.x').textContent = T('fqFly' + (i + 1)); });
    el.querySelector('.sk').textContent = T('fqFlySkip');
    const s = G.finalQ;
    st = { S, door, enter, cx: s.x, cy: s.y, t0: performance.now() + 500, inside: false, setup: false, done: false, endAt: null, zoom0: window.ZOOM119 ? ZOOM119.k : 1, fixed: null, caps: el.querySelectorAll('.cap'), blk: el.querySelector('.blk'), pg: el.querySelector('.pg'), cell: '' };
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
    CAPS.forEach(([a, z], i) => { const c = st.caps[i]; c.classList.toggle('on', t >= a && t < z); c.classList.toggle('off', t >= z); });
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
    const e0 = el; e0.querySelector('.blk').style.transition = 'opacity .7s ease'; e0.querySelector('.blk').style.opacity = '0'; e0.classList.remove('on'); e0.querySelectorAll('.cap').forEach(c => c.classList.remove('on'));
    G.uiOpen = null; G.keys = {}; if (UI.syncChrome) try { UI.syncChrome(); } catch (e) {}
    setTimeout(() => { e0.remove(); if (el === e0) { el = null; st = null; } }, 900);
  }
  // nobody can hurt the player while the camera is away
  if (typeof hurtPlayer === 'function') { const _hp = hurtPlayer; hurtPlayer = function () { if (el) return; return _hp.apply(this, arguments); }; }
  // the door: the first time, play the fly-through instead of walking straight in (the real enterScene runs inside the fly-through)
  const _es = enterScene;
  enterScene = function (S, door) {
    if (S && S.kind === 'factory' && G.finalQ && !G.finalQ.fly && !el && !window.__noFly) { if (start(S, door, _es)) return; }
    return _es.apply(this, arguments);
  };
  return { start, skip, get active() { return !!el; }, hold(t) { if (st) st.fixed = t; }, get st() { return st; }, T_ENTER, T_END };
})();
