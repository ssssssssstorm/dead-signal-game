'use strict';
// ===== v1.18 HUD: boss bars never cover the compass; the lab boss bar uses the same look as the forest boss bar =====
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
