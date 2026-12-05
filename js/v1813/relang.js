'use strict';
// ===== v1.18.13: switching the language re-renders the messages that are already on screen (dialog, toasts, floating texts, mini-game overlay) =====
// Texts are built with T() at the moment they appear and not stored with their key, so on a switch every known phrase of the old language
// is looked up in the new one (longest phrase first). Numbers and names inside a sentence stay as they are.
(function () {
  let IDX = null;
  function build() {
    IDX = { ru: [], en: [], mru: new Map(), men: new Map() };
    for (const k in STR.ru) { const a = STR.ru[k], b = STR.en && STR.en[k]; if (typeof a !== 'string' || typeof b !== 'string' || a === b || !a || !b) continue;
      if (!IDX.mru.has(a)) IDX.mru.set(a, b); if (!IDX.men.has(b)) IDX.men.set(b, a);
      if (a.length >= 6 && b.length >= 6) { IDX.ru.push([a, b]); IDX.en.push([b, a]); } }
    IDX.ru.sort((x, y) => y[0].length - x[0].length); IDX.en.sort((x, y) => y[0].length - x[0].length);
  }
  function xl(text, from) {
    if (!text) return text; if (!IDX) build(); const list = IDX[from]; if (!list) return text;
    const whole = (from === 'ru' ? IDX.mru : IDX.men).get(text.trim()); if (whole) return whole;   // whole phrase (also short ones like Да / Нет): the common case
    let out = text;
    for (const [a, b] of list) { if (out.indexOf(a) >= 0) out = out.split(a).join(b); }
    return out;
  }
  UI.xlate = xl;
  const _set = UI.setLang;
  UI.setLang = function (l) {
    const old = LANG; const r = _set.apply(this, arguments);
    if (old === l) return r;
    try {
      const d = UI.$ && UI.$('#dialog');
      if (d && d.classList.contains('open')) {
        const dn = d.querySelector('.dn'), dt = d.querySelector('.dt');
        if (dn) { const t = xl(dn.textContent, old); if (t !== dn.textContent) dn.innerHTML = glyphs(t); }
        if (dt) { clearInterval(UI._tt); const src = (G.dialog && G.dialog.text) || dt.textContent; const t = xl(src, old); dt.innerHTML = glyphs(t); if (G.dialog) G.dialog.text = t; }
        d.querySelectorAll('.db button').forEach(b => { b.textContent = xl(b.textContent, old); });
      }
      const box = UI.$ && UI.$('#toasts');
      if (box) for (const t of box.children) { const raw = t._raw || t.textContent, n = xl(raw, old); if (n !== raw) { t._raw = n; t.innerHTML = glyphs(n); } }
      for (const f of (G.floats || [])) if (typeof f.txt === 'string') f.txt = xl(f.txt, old); else if (typeof f.t === 'string') f.t = xl(f.t, old);
      if (typeof MG !== 'undefined' && MG.el && MG.lang) MG.lang();
    } catch (e) { if (!UI._rlErr) { UI._rlErr = 1; console.warn('relang', e); } }
    return r;
  };
  // the dialog remembers its text so a switch in the middle of typing still shows the whole sentence
  const _dlg = UI.dialog;
  UI.dialog = function (name, text) { const r = _dlg.apply(this, arguments); if (G.dialog) G.dialog.text = text; return r; };
})();
