'use strict';
// ===== v1.18: «Характеристики» — icon cards with what each point gives, segmented bars, now → after, XP bar, HUD button with badge =====
const ST_DEF = [
  { k: 'hp', lab: 'statHp', d: 'stHpD', ico: 'heart', col: '#c84a3a', now: () => Math.round(G.maxHp || 100), step: 8, fmt: (v) => v },
  { k: 'stam', lab: 'statStam', d: 'stStamD', ico: 'bolt', col: '#d8a428', now: () => Math.round(G.stamMax || 100), step: 8, fmt: (v) => v },
  { k: 'dmg', lab: 'statDmg', d: 'stDmgD', ico: 'swords', col: '#b8643a', now: () => Math.round((typeof dmgMul === 'function' ? dmgMul() : 1) * 100), step: 4, fmt: (v) => v + '%' },
  { k: 'carry', lab: 'statCarry', d: 'stCarryD', ico: 'bag', col: '#6a8a48', now: () => (typeof invCap === 'function' ? invCap() : 0), step: 1, fmt: (v) => v }
];
UI.renderStats = function () {
  packInitRun();
  let m = document.getElementById('m-stats');
  if (!m || !m.querySelector('.st118')) {
    if (m) m.remove();
    m = document.createElement('div'); m.className = 'modal'; m.id = 'm-stats';
    m.innerHTML = `<div class="panel st118" id="statsp"><div class="ph"><span>${T('stTitle')}</span><span class="stpts" id="st-pts"></span><span class="x" data-close>${(typeof SVG !== 'undefined' && SVG.close) || '×'}</span></div><div class="pbody"></div></div>`;
    (UI.root || document.body).appendChild(m);
    m.querySelector('.x').onclick = () => { ev('click'); UI.closePanel(); };
    m.addEventListener('pointerdown', (e) => { if (e.target === m) UI.closePanel(); });
  }
  m.querySelector('.ph span').textContent = T('stTitle');
  const a = G.alloc || {}, pts = G.statPts || 0, lv = G.level || 1, need = typeof xpNeed === 'function' ? xpNeed(lv) : 100, xp = Math.round(G.xp || 0);
  const chip = m.querySelector('#st-pts'); chip.innerHTML = `<span class="lg">${T('stPts')}: </span><span class="sm">★ </span>${pts}`; chip.classList.toggle('on', pts > 0);
  const seg = (n) => { const tot = Math.max(10, Math.ceil((n + 1) / 10) * 10), row = []; for (let i = 0; i < tot; i++) row.push(`<i class="${i < n ? 'f' : ''}${i === n && pts ? ' nx' : ''}"></i>`); return `<div class="stseg" style="--n:${tot}">${row.join('')}</div>`; };
  const total = ST_DEF.reduce((s, d) => s + (a[d.k] || 0), 0);
  const cards = ST_DEF.map(d => {
    const n = a[d.k] || 0, now = d.now();
    return `<div class="stcard${pts ? ' can' : ''}" style="--c:${d.col}">
      <div class="stico">${ico(d.ico)}</div>
      <div class="stbody"><div class="sttop"><b>${T(d.lab)}</b><span class="stlv">+${n}</span></div>
        <small class="stdesc">${T(d.d)}</small>${seg(n)}
        <div class="stval"><span>${T('stNow')}: <b>${d.fmt(now)}</b></span>${pts ? `<span class="arr">→</span><span class="aft">${d.fmt(now + d.step)}</span>` : ''}<span class="stper">+${d.fmt(d.step)} ${T('stPer')}</span></div></div>
      <button type="button" class="btn ${pts ? 'pri' : ''} stbtn" data-st="${d.k}" ${pts ? '' : 'disabled'} aria-label="${T('stSpend')}">+</button></div>`;
  }).join('');
  m.querySelector('.pbody').innerHTML = `
    <div class="strank"><div class="stbadge">${ico('star')}<b>${lv}</b></div>
      <div class="stxp"><div class="stxpl"><span>${T('stRank')} ${lv}</span><span>${xp} / ${need} XP</span></div><div class="stxpb"><i style="width:${Math.min(100, Math.round(100 * xp / need))}%"></i></div><small>${need - xp} XP ${T('stNext')}</small></div></div>
    <p class="sthint ${pts ? 'on' : ''}">${pts ? T('stHint') : T('stNoPts')}</p>
    <div class="stgrid">${cards}</div>
    <div class="stfoot">${T('stTotal')}: ${total}</div>`;
  m.querySelectorAll('[data-st]').forEach(btn => btn.onclick = () => {
    const card = btn.closest('.stcard'); packSpendStat(btn.dataset.st);
    const nb = document.querySelector(`#m-stats [data-st="${btn.dataset.st}"]`); const nc = nb && nb.closest('.stcard'); if (nc) { nc.classList.add('pop'); setTimeout(() => nc.classList.remove('pop'), 400); }
    void card;
  });
};
function stHudBtn() {
  const tools = document.querySelector('#clock .tools'); const sk = document.getElementById('b-skills');
  if (tools && !document.getElementById('b-stats')) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ibtn'; b.id = 'b-stats'; b.title = T('stHud') + ' (C)'; b.innerHTML = ico('rank');
    b.onclick = () => { if (!G.started || G.dead) return; ev('click'); UI.toggle('stats'); };
    if (sk && sk.nextSibling) tools.insertBefore(b, sk.nextSibling); else tools.appendChild(b);
  }
}
(function statsHud() {
  const _init = UI.init.bind(UI); UI.init = function (v) { const r = _init(v); stHudBtn(); return r; };
  stHudBtn();
  if (typeof WHEEL !== 'undefined' && WHEEL.badges) {
    const _b = WHEEL.badges.bind(WHEEL);
    WHEEL.badges = function () {
      _b(); const el = document.getElementById('b-stats'); if (!el) return; const pts = G.statPts || 0; let bd = el.querySelector('.badge');
      if (!pts) { if (bd) bd.remove(); el.classList.remove('notify'); return; }
      if (!bd) { bd = document.createElement('span'); bd.className = 'badge'; el.appendChild(bd); } if (bd.textContent !== String(pts)) bd.textContent = pts; el.classList.add('notify');
    };
  }
  window.addEventListener('keydown', (e) => { if (e.code !== 'KeyC' || e.repeat || !G.started || G.dead || G.minigame) return; const t = e.target; if (t && /INPUT|TEXTAREA/.test(t.tagName)) return; if (G.uiOpen && G.uiOpen !== 'stats') return; UI.toggle('stats'); });
})();
