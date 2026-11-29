'use strict';
// ===== Daily prize wheel: 1 free spin / 24h + 1 rewarded-ad extra on the same cycle =====
const WHEEL_DAY = 24 * 60 * 60 * 1000;
const WHEEL_PRIZES = [
  { id: 'c25',   w: 24, kind: 'coins', n: 25 },
  { id: 'c80',   w: 14, kind: 'coins', n: 80 },
  { id: 'med',   w: 14, kind: 'item',  item: 'medkit', n: 1 },
  { id: 'food',  w: 14, kind: 'pack',  items: [['food', 1], ['water', 1]] },
  { id: 'ammo',  w: 14, kind: 'item',  item: 'ammo', n: 15 },
  { id: 'rare',  w: 10, kind: 'pool',  pool: ['flashlight', 'clothes', 'pistol', 'radio', 'cash', 'spikebat'] },
  { id: 'vrare', w: 3,  kind: 'pool',  pool: ['goldwatch', 'rifle', 'heavyarmor', 'trophy'] },
  { id: 'xp',    w: 7,  kind: 'xp',    n: 80 },
];
const WHEEL_COLORS = ['#6b4a2a', '#4a3a28', '#7a5330', '#3e3428', '#8a5a32', '#524636', '#9a6a3a', '#3a3228'];
function wheelEnsure() { if (!G.wheel) G.wheel = { lastFree: 0, lastAd: 0, seen: 0 }; return G.wheel; }
function wheelNow() { const w = wheelEnsure(), now = Date.now(); if (w.seen && now > w.seen) w.seen = now; return now; }
function wheelFreeReady() {
  const w = wheelEnsure(), now = Date.now();
  if (now < w.lastFree || now < (w.seen || 0)) return false;
  return !w.lastFree || now >= w.lastFree + WHEEL_DAY;
}
function wheelAdReady() {
  const w = wheelEnsure(), now = Date.now();
  if (now < w.lastAd || now < w.lastFree || now < (w.seen || 0)) return false;
  if (wheelFreeReady()) return false;
  if (!w.lastFree || now >= w.lastFree + WHEEL_DAY) return false;
  return w.lastAd < w.lastFree;
}
function wheelWaitMs() {
  const w = wheelEnsure(), now = Date.now();
  if (now < w.lastFree) return WHEEL_DAY;
  if (!w.lastFree || now >= w.lastFree + WHEEL_DAY) return 0;
  return w.lastFree + WHEEL_DAY - now;
}
function wheelFmt(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? h + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0') : m + ':' + String(sec).padStart(2, '0');
}
function wheelPick(rnd) {
  const tot = WHEEL_PRIZES.reduce((a, p) => a + p.w, 0); let v = rnd() * tot, i = 0;
  for (; i < WHEEL_PRIZES.length - 1; i++) { v -= WHEEL_PRIZES[i].w; if (v < 0) break; }
  const p = WHEEL_PRIZES[i];
  let item = p.item || null;
  if (p.kind === 'pool') item = p.pool[Math.floor(rnd() * p.pool.length)];
  return { i, prize: p, item };
}
function wheelGrant(res) {
  const p = res.prize; let ok = true, lab = T('wh_' + p.id);
  if (p.kind === 'coins') { G.coins += p.n; ev('coin'); lab = '+' + p.n + ' ¢'; }
  else if (p.kind === 'xp') { gainXP(p.n); ev('quest'); lab = T('wh_xp'); }
  else if (p.kind === 'pack') {
    ok = true; for (const [id, n] of p.items) if (!invAdd(id, n)) ok = false;
    ev('pickup'); lab = T('wh_food');
  } else if (res.item) {
    ok = invAdd(res.item, p.n || 1); ev('pickup');
    lab = NM(ITEMS[res.item]) + (p.n > 1 ? ' ×' + p.n : '');
    if (!ok) { G.coins += 40; ev('coin'); lab += ' → +40 ¢'; }
  }
  ev('quest'); UI.toast('★ ' + T('whPrize') + ': ' + lab, 'gold');
  UI.refresh(); if (G.uiOpen === 'wheel') WHEEL.render(true); saveNow(true);
}
const WHEEL = {
  spin: null, lastTick: -1,
  start(viaAd, res) {
    const n = WHEEL_PRIZES.length, slice = TAU / n;
    // pointer at the top; sector i occupies [ -PI/2 - (i+1)*slice, -PI/2 - i*slice ) in screen space if wheel angle is added
    // Integer turns only: a fractional turns value would shift the landing sector.
    const from = WHEEL.ang || 0;
    const landing = -((res.i + 0.5) * slice);
    let dest = Math.floor(from / TAU) * TAU + landing;
    while (dest < from + 5 * TAU) dest += TAU;
    WHEEL._last = res; WHEEL.spin = { t0: performance.now(), dur: 3400, from, to: dest, res, viaAd };
    WHEEL.lastTick = -1; ev('wheel');
  },
  ang: 0,
  ease(t) { return 1 - Math.pow(1 - t, 3); },
  frame() {
    WHEEL.paint(); WHEEL.badges();
    if (G.uiOpen === 'wheel') WHEEL.tickHud();
    const s = WHEEL.spin; if (!s) return;
    const k = Math.min(1, (performance.now() - s.t0) / s.dur), e = WHEEL.ease(k);
    WHEEL.ang = s.from + (s.to - s.from) * e;
    const n = WHEEL_PRIZES.length, slice = TAU / n;
    const sec = Math.floor(((n - (WHEEL.ang / slice) % n) % n));
    if (sec !== WHEEL.lastTick) { WHEEL.lastTick = sec; ev('tick'); }
    if (k >= 1) { WHEEL.spin = null; WHEEL.ang = s.to; wheelGrant(s.res); ev('coin'); }
  },
  badges() {
    if (!UI.$) return;
    const free = wheelFreeReady(), pts = G.skillPts || 0;
    const set = (sel, on, txt) => { const el = UI.$(sel); if (!el) return; let b = el.querySelector('.badge'); if (!on) { if (b) b.remove(); el.classList.remove('notify'); return; } if (!b) { b = document.createElement('span'); b.className = 'badge'; el.appendChild(b); } if (txt != null && b.textContent !== String(txt)) b.textContent = txt; el.classList.add('notify'); };
    set('#b-skills', pts > 0, pts); set('#s-lvl', pts > 0, pts);
    set('#b-wheel', free, ''); set('#mn-wheel', free, '');
  },
  tickHud() {
    const free = wheelFreeReady(), ad = wheelAdReady(), wait = wheelWaitMs();
    const spin = UI.$('#wh-spin'), adb = UI.$('#wh-ad'), cd = UI.$('#wh-cd');
    if (spin) { spin.disabled = !free || !!WHEEL.spin; spin.textContent = WHEEL.spin ? T('whSpin') + '…' : (free ? T('whSpin') : (T('whWait') + ' · ' + wheelFmt(wait))); }
    if (adb) { adb.disabled = !ad || !!WHEEL.spin; adb.style.display = (!free || WHEEL.spin) ? '' : 'none'; adb.textContent = T('whAd'); }
    if (cd) cd.textContent = WHEEL.spin ? T('whSpin') + '…' : (free ? T('whReady') : (ad ? T('whAdHint') : (T('whCd') + ' ' + wheelFmt(wait))));
  },
  paint() {
    const cv = UI.$ && UI.$('#wh-cv'); if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = cv.clientWidth || 280, need = Math.round(css * dpr);
    if (cv.width !== need) { cv.width = need; cv.height = need; }
    const x = cv.getContext('2d'), W = cv.width, R = W / 2, n = WHEEL_PRIZES.length, slice = TAU / n;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W);
    x.translate(R, R); x.save(); x.rotate(WHEEL.ang || 0);
    // metal rim
    const grd = x.createRadialGradient(0, 0, R * 0.62, 0, 0, R);
    grd.addColorStop(0, '#6a5844'); grd.addColorStop(0.78, '#3a3028'); grd.addColorStop(1, '#1c1612');
    x.beginPath(); x.arc(0, 0, R - 1, 0, TAU); x.fillStyle = grd; x.fill();
    x.beginPath(); x.arc(0, 0, R * 0.92, 0, TAU); x.fillStyle = '#2a2218'; x.fill();
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * slice, a1 = a0 + slice;
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * 0.9, a0, a1); x.closePath();
      x.fillStyle = WHEEL_COLORS[i]; x.fill();
      x.strokeStyle = 'rgba(240,220,170,.35)'; x.lineWidth = Math.max(1, W * 0.006); x.stroke();
      // tape label: canvas angle 0 is +X, so place with cos/sin, not rotate-then-up (that was 90° off).
      const mid = a0 + slice / 2, rr = R * 0.62;
      x.save(); x.translate(Math.cos(mid) * rr, Math.sin(mid) * rr);
      let rot = mid + Math.PI / 2; if (Math.sin(rot) > 0.15) rot += Math.PI;
      x.rotate(rot);
      const tw = R * 0.50, th = R * 0.16;
      x.fillStyle = i % 2 ? '#e8d9b0' : '#efe4c4';
      x.fillRect(-tw / 2, -th / 2, tw, th);
      x.strokeStyle = 'rgba(40,24,8,.25)'; x.lineWidth = 1; x.strokeRect(-tw / 2 + 0.5, -th / 2 + 0.5, tw - 1, th - 1);
      x.fillStyle = '#2a1c10'; x.font = '700 ' + Math.round(R * 0.08) + 'px Oswald,sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      const label = T('wh_' + WHEEL_PRIZES[i].id);
      x.fillText(label, 0, 1, tw - 6);
      x.restore();
    }
    // hub
    x.beginPath(); x.arc(0, 0, R * 0.14, 0, TAU); x.fillStyle = '#c8b080'; x.fill();
    x.beginPath(); x.arc(0, 0, R * 0.08, 0, TAU); x.fillStyle = '#3a2a18'; x.fill();
    x.restore();
    // pointer
    x.beginPath(); x.moveTo(0, -R + 2); x.lineTo(-R * 0.07, -R * 0.78); x.lineTo(R * 0.07, -R * 0.78); x.closePath();
    x.fillStyle = '#e8c050'; x.strokeStyle = '#2a1a08'; x.lineWidth = Math.max(1, W * 0.008); x.fill(); x.stroke();
  },
  render(keepAng) {
    const b = UI.$('#wheelp .pbody'); if (!b) return;
    if (!UI.$('#wh-cv')) {
      b.innerHTML = `<div class="wh-wrap"><canvas id="wh-cv" width="280" height="280"></canvas>
        <div class="wh-cd" id="wh-cd"></div>
        <div class="wh-acts"><button class="btn pri" id="wh-spin"></button><button class="btn adbtn" id="wh-ad"></button></div></div>`;
      UI.$('#wh-spin').onclick = () => { ev('click'); WHEEL.trySpin(false); };
      UI.$('#wh-ad').onclick = () => { ev('click'); WHEEL.trySpin(true); };
    }
    WHEEL.tickHud(); WHEEL.paint();
  },
  async trySpin(viaAd) {
    if (WHEEL.spin) return;
    if (viaAd) {
      if (!wheelAdReady()) { ev('deny'); return; }
      const ok = await PLATFORM.showRewarded();
      if (!ok) { UI.toast(T('adFail'), 'red'); return; }
      if (!wheelAdReady()) { ev('deny'); return; }
    } else if (!wheelFreeReady()) { ev('deny'); UI.toast(T('whNone'), ''); return; }
    const now = Date.now(); const w = wheelEnsure();
    if (viaAd) w.lastAd = now; else w.lastFree = now;
    w.seen = now;
    const seed = (now ^ ((G.seed || 1) * 1000003) ^ ((G.killsTotal || 0) * 9176) ^ (viaAd ? 7 : 3)) >>> 0;
    const res = wheelPick(R.make(seed));
    WHEEL.start(viaAd, res);
    WHEEL.tickHud(); WHEEL.badges();
  },
};

window.WHEEL = WHEEL;
