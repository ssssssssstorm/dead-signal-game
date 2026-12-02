'use strict';
// ===== v1.18 HUD: boss bars never cover the compass; toasts never cover the boss bar; collapsible quest notebook =====
// quest notebook: tap the header to fold it to one line (default folded on short landscape screens until the player chooses)
const HUDQ = {
  pref() { try { return localStorage.getItem('pgw_obj_fold'); } catch (e) { return null; } },
  on() { const p = this.pref(); return p == null ? document.body.classList.contains('short') : p === '1'; },
  toggle() { try { localStorage.setItem('pgw_obj_fold', this.on() ? '0' : '1'); } catch (e) {} this.update(); ev && ev('click'); },
  update() {
    const o = document.getElementById('obj'); if (!o) return;
    const ph = o.querySelector('.ph'); if (!ph) return;
    if (!this.btn) {
      const b = document.createElement('button'); b.type = 'button'; b.id = 'obj-tg'; b.setAttribute('aria-label', 'toggle');
      b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(); }); ph.addEventListener('click', () => this.toggle());
      ph.appendChild(b); this.btn = b; ph.classList.add('tg');
    }
    const fold = this.on(); o.classList.toggle('fold', fold);
    const lis = [...o.querySelectorAll('ul li')]; let cur = lis.find(l => !l.classList.contains('done')) || lis[0];
    lis.forEach(l => l.classList.toggle('cur', l === cur));
    const done = lis.filter(l => l.classList.contains('done')).length;
    const tx = fold ? '+' : '–'; this.btn.title = tx; this.btn.setAttribute('aria-label', tx); if (this.btn.textContent !== tx) this.btn.textContent = tx;
  }
};
(function () {
  if (!UI || !UI.frame) return;
  const _f = UI.frame.bind(UI);
  const vis = (el) => el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none' && el.offsetWidth > 0;
  UI.frame = function () {
    _f();
    const bars = [document.getElementById('bossbar'), document.getElementById('alien-bossbar')].filter(vis);
    // narrow phones: the top corners are full (notebook, clock), so the bar drops below whichever of them it would hit
    for (const b of bars) {
      b.style.marginTop = '0px'; const r = b.getBoundingClientRect(); let low = 0;
      for (const sel of ['#hud-left', '#clock']) { const el = document.querySelector(sel); if (!vis(el)) continue; const q = el.getBoundingClientRect(); if (q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top) low = Math.max(low, q.bottom - r.top + 6); }
      const v = low ? Math.ceil(low) + 'px' : ''; if (b.style.marginTop !== v) b.style.marginTop = v;
    }
    // toasts: if they would sit on the boss bar (narrow phones), they move just below it
    const tb = document.getElementById('toasts');
    if (tb) {
      let want = null;
      if (bars.length && tb.children.length) {
        tb.style.top = ''; tb.style.bottom = ''; tb.style.flexDirection = '';
        const t = tb.getBoundingClientRect();
        for (const b of bars) { const r = b.getBoundingClientRect(); if (r.left < t.right && r.right > t.left && r.top < t.bottom + 4 && r.bottom > t.top - 4) want = Math.max(want || 0, r.bottom + 6); }
      }
      if (want != null) { tb.style.top = Math.ceil(want) + 'px'; tb.style.bottom = 'auto'; tb.style.flexDirection = 'column'; }
      else if (tb.style.top || tb.style.bottom || tb.style.flexDirection) { tb.style.top = ''; tb.style.bottom = ''; tb.style.flexDirection = ''; }
    }
    HUDQ.update();
    const cmp = document.getElementById('compass'); if (!cmp) return;
    let push = 0;
    if (bars.length && vis(cmp)) {
      cmp.style.marginTop = '0px';
      const c = cmp.getBoundingClientRect();
      for (const b of bars) { const r = b.getBoundingClientRect(); if (r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top) push = Math.max(push, r.bottom - c.top + 6); }
    }
    const v = push ? Math.ceil(push) + 'px' : '';
    if (cmp.style.marginTop !== v) cmp.style.marginTop = v;
  };
})();
