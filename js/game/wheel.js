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
// Festive Field-kit carnival colors; gold is reserved for the very-rare sector.
const WHEEL_COLORS = ['#c42828', '#e08a18', '#1a8a7a', '#3a8a22', '#6a3aa0', '#2a5ad0', '#e8b020', '#a82a6a'];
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
function wheelShort(id) {
  return ({ c25: T('whs_c25'), c80: T('whs_c80'), med: T('whs_med'), food: T('whs_food'), ammo: T('whs_ammo'), rare: T('whs_rare'), vrare: T('whs_vrare'), xp: T('whs_xp') })[id] || T('wh_' + id);
}
function wheelIconId(p, item) {
  if (item && ICON[item]) return item;
  if (p.kind === 'coins') return 'cash';
  if (p.kind === 'item') return p.item;
  if (p.kind === 'pack') return 'food';
  if (p.id === 'vrare') return 'trophy';
  if (p.id === 'rare') return 'flashlight';
  return null;
}
function wheelRarity(res) {
  if (res.item && ITEMS[res.item]) return ITEMS[res.item].r || 0;
  if (res.prize.id === 'vrare') return 3;
  if (res.prize.id === 'rare') return 2;
  if (res.prize.kind === 'coins' || res.prize.kind === 'xp') return 3;
  return 1;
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
  WHEEL.win = { i: res.i, t0: performance.now(), col: (RARITY[wheelRarity(res)] || RARITY[3]).col };
  WHEEL.burst(res.i);
  WHEEL.showPrize(res, lab);
  UI.refresh(); if (G.uiOpen === 'wheel') WHEEL.render(true); saveNow(true);
}
const WHEEL = {
  spin: null, lastTick: -1, ang: 0, confetti: [],
  start(viaAd, res) {
    const n = WHEEL_PRIZES.length, slice = TAU / n;
    // pointer at the top; integer turns only so the landing sector is exact
    const from = WHEEL.ang || 0;
    const landing = -((res.i + 0.5) * slice);
    let dest = Math.floor(from / TAU) * TAU + landing;
    while (dest < from + 5 * TAU) dest += TAU;
    WHEEL._last = res; WHEEL.spin = { t0: performance.now(), dur: 3400, from, to: dest, res, viaAd };
    WHEEL.lastTick = -1; WHEEL.win = null; WHEEL.hidePrize(); ev('wheel');
  },
  ease(t) { return 1 - Math.pow(1 - t, 3); },
  frame() {
    if (G.uiOpen === 'wheel' || WHEEL.spin || (WHEEL.confetti && WHEEL.confetti.length)) WHEEL.paint();
    WHEEL.badges();
    if (G.uiOpen === 'wheel') WHEEL.tickHud();
    const s = WHEEL.spin; if (!s) { WHEEL.stepConfetti(); return; }
    const k = Math.min(1, (performance.now() - s.t0) / s.dur), e = WHEEL.ease(k);
    WHEEL.ang = s.from + (s.to - s.from) * e;
    const n = WHEEL_PRIZES.length, slice = TAU / n;
    const sec = Math.floor(((n - (WHEEL.ang / slice) % n) % n));
    if (sec !== WHEEL.lastTick) { WHEEL.lastTick = sec; ev('tick'); }
    if (k >= 1) { WHEEL.spin = null; WHEEL.ang = s.to; wheelGrant(s.res); ev('coin'); }
    WHEEL.stepConfetti();
  },
  badges() {
    if (!UI.$) return;
    const ready = wheelFreeReady() || wheelAdReady(), pts = G.skillPts || 0;
    const set = (sel, on, txt) => { const el = UI.$(sel); if (!el) return; let b = el.querySelector('.badge'); if (!on) { if (b) b.remove(); el.classList.remove('notify'); return; } if (!b) { b = document.createElement('span'); b.className = 'badge'; el.appendChild(b); } if (txt != null && b.textContent !== String(txt)) b.textContent = txt; el.classList.add('notify'); };
    set('#b-skills', pts > 0, pts); set('#s-lvl', pts > 0, pts);
    set('#b-wheel', ready, ''); set('#mn-wheel', ready, '');
  },
  tickHud() {
    const free = wheelFreeReady(), ad = wheelAdReady(), wait = wheelWaitMs(), spinning = !!WHEEL.spin;
    const spin = UI.$('#wh-spin'), adb = UI.$('#wh-ad'), cd = UI.$('#wh-cd'), waitEl = UI.$('#wh-wait');
    const setTxt = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
    const show = (el, on) => { if (!el) return; el.classList.toggle('hidden', !on); };
    if (spinning) {
      if (spin) { spin.disabled = true; setTxt(spin, T('whSpin') + '…'); }
      if (adb) adb.disabled = true;
      setTxt(cd, T('whSpin') + '…');
      show(waitEl, false);
      return;
    }
    // countdown is a secondary label, never a primary button; ticks with Date.now()
    const cdLab = T('whWait') + ' · ' + wheelFmt(wait);
    if (free) {
      if (spin) { spin.disabled = false; spin.classList.add('pri'); setTxt(spin, T('whSpin')); }
      show(spin, true);
      if (adb) { adb.disabled = true; adb.classList.remove('pri'); WHEEL.adLabel(); }
      show(adb, true);
      setTxt(cd, T('whReady'));
      show(waitEl, false);
    } else if (ad) {
      show(spin, false);
      if (adb) { adb.disabled = false; adb.classList.add('pri'); WHEEL.adLabel(); }
      show(adb, true);
      setTxt(cd, T('whAdHint'));
      if (waitEl) setTxt(waitEl, cdLab);
      show(waitEl, true);
    } else {
      show(spin, false);
      show(adb, false);
      setTxt(cd, '');
      if (waitEl) setTxt(waitEl, cdLab);
      show(waitEl, true);
    }
  },
  adLabel() {
    const adb = UI.$('#wh-ad'); if (!adb) return;
    const want = (typeof SVG !== 'undefined' ? SVG.play2 : '') + '<span>' + T('whAd') + '</span>';
    if (adb._h !== want) { adb._h = want; adb.innerHTML = want; }
  },
  ensureTimer() {
    if (WHEEL._cdIv) return;
    WHEEL._cdIv = setInterval(() => {
      if (G.ytPause) return;
      if (G.uiOpen === 'wheel') WHEEL.tickHud();
      else { clearInterval(WHEEL._cdIv); WHEEL._cdIv = 0; }
    }, 250);
  },
  bake(size) {
    const key = size + '|' + LANG, n = WHEEL_PRIZES.length, slice = TAU / n;
    if (WHEEL._bake && WHEEL._bakeKey === key) return WHEEL._bake;
    const [c, x] = mkCanvas(size, size); const R = size / 2;
    x.translate(R, R);
    x.beginPath(); x.arc(0, 0, R * 0.86, 0, TAU); x.fillStyle = '#2a1a10'; x.fill();
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * slice, a1 = a0 + slice, mid = a0 + slice / 2;
      x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * 0.86, a0, a1); x.closePath();
      const col = WHEEL_COLORS[i];
      const grd = x.createRadialGradient(0, 0, R * 0.08, 0, 0, R * 0.86);
      grd.addColorStop(0, '#fff2c4'); grd.addColorStop(0.18, col); grd.addColorStop(1, col);
      x.fillStyle = grd; x.fill();
      x.strokeStyle = 'rgba(255,230,160,.45)'; x.lineWidth = Math.max(1.2, size * 0.007); x.stroke();
      // prize icon
      const icId = wheelIconId(WHEEL_PRIZES[i], WHEEL_PRIZES[i].item);
      const ic = icId && ICON[icId], ir = R * 0.52, isz = R * 0.28;
      x.save(); x.translate(Math.cos(mid) * ir, Math.sin(mid) * ir);
      if (ic) { x.drawImage(ic, -isz / 2, -isz / 2, isz, isz); }
      else if (WHEEL_PRIZES[i].id === 'xp') {
        x.fillStyle = '#ffe060'; x.beginPath();
        for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + k * TAU / 5, r = k % 2 ? isz * 0.22 : isz * 0.48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        x.closePath(); x.fill();
      }
      x.restore();
    }
    WHEEL._bake = c; WHEEL._bakeKey = key; return c;
  },
  // tape labels are drawn live (not baked) so the text always reads upright wherever the sector is on screen
  labels(x, R) {
    const n = WHEEL_PRIZES.length, slice = TAU / n, ang = WHEEL.ang || 0;
    const tw = R * 0.42, th = R * 0.13, rr = R * 0.74;
    x.font = '700 ' + Math.round(R * 0.075) + 'px Oswald,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const mid = -Math.PI / 2 + (i + 0.5) * slice, sa = mid + ang;
      let rot = mid + Math.PI / 2; if (Math.cos(sa + Math.PI / 2) < -0.02) rot += Math.PI; // sector in the lower half of the screen → flip the tape
      x.save(); x.translate(Math.cos(mid) * rr, Math.sin(mid) * rr); x.rotate(rot);
      x.fillStyle = i === 6 ? '#fff0a8' : '#f3e6c4'; x.fillRect(-tw / 2, -th / 2, tw, th);
      x.strokeStyle = 'rgba(40,24,8,.3)'; x.lineWidth = 1; x.strokeRect(-tw / 2 + 0.5, -th / 2 + 0.5, tw - 1, th - 1);
      x.fillStyle = '#2a1c10'; x.fillText(wheelShort(WHEEL_PRIZES[i].id), 0, 1, tw - 5);
      x.restore();
    }
  },
  paint() {
    const cv = UI.$ && UI.$('#wh-cv'); if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const css = cv.clientWidth || 280, need = Math.round(css * dpr);
    if (cv.width !== need) { cv.width = need; cv.height = need; }
    const x = cv.getContext('2d'), W = cv.width, R = W / 2, n = WHEEL_PRIZES.length, slice = TAU / n;
    const now = performance.now();
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, W);
    x.translate(R, R);
    // glossy metal / gold rim
    const rim = x.createRadialGradient(0, 0, R * 0.8, 0, 0, R);
    rim.addColorStop(0, '#8a7040'); rim.addColorStop(0.55, '#e8c050'); rim.addColorStop(0.78, '#8a5a18'); rim.addColorStop(1, '#3a2408');
    x.beginPath(); x.arc(0, 0, R - 1, 0, TAU); x.fillStyle = rim; x.fill();
    x.beginPath(); x.arc(0, 0, R * 0.9, 0, TAU); x.strokeStyle = 'rgba(255,230,150,.55)'; x.lineWidth = Math.max(2, W * 0.012); x.stroke();
    // inner well
    x.beginPath(); x.arc(0, 0, R * 0.86, 0, TAU); x.fillStyle = '#1a120c'; x.fill();
    const body = WHEEL.bake(Math.round(W * 0.92));
    const spinning = !!WHEEL.spin;
    const speed = spinning ? Math.max(0, 1 - (now - WHEEL.spin.t0) / WHEEL.spin.dur) : 0;
    // cheap motion trails while spinning (skip on low / mobile)
    if (spinning && speed > 0.15 && !LOW && typeof MOBILE !== 'undefined' && !MOBILE) {
      x.save(); x.globalAlpha = 0.18; x.rotate((WHEEL.ang || 0) - 0.12); x.drawImage(body, -body.width / 2, -body.height / 2); x.restore();
      x.save(); x.globalAlpha = 0.1; x.rotate((WHEEL.ang || 0) - 0.22); x.drawImage(body, -body.width / 2, -body.height / 2); x.restore();
    }
    x.save(); x.rotate(WHEEL.ang || 0); x.drawImage(body, -body.width / 2, -body.height / 2);
    WHEEL.labels(x, body.width / 2);
    if (spinning) {
      x.globalCompositeOperation = 'lighter';
      const glow = x.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 0.86);
      glow.addColorStop(0, 'rgba(255,220,120,' + (0.12 + speed * 0.2) + ')'); glow.addColorStop(1, 'rgba(255,180,40,0)');
      x.beginPath(); x.arc(0, 0, R * 0.86, 0, TAU); x.fillStyle = glow; x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    // winning sector pulse
    if (WHEEL.win && !spinning) {
      const age = (now - WHEEL.win.t0) / 1000, pulse = 0.5 + 0.5 * Math.sin(age * 8);
      if (age < 3.6) {
        const a0 = -Math.PI / 2 + WHEEL.win.i * slice;
        x.globalAlpha = 0.28 + pulse * 0.35;
        x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R * 0.86, a0, a0 + slice); x.closePath();
        x.fillStyle = WHEEL.win.col || '#ffe070'; x.fill();
        x.strokeStyle = '#fff4b0'; x.lineWidth = Math.max(2, W * 0.012); x.stroke();
        x.globalAlpha = 1;
      }
    }
    x.restore();
    // blinking marquee bulbs on the fixed rim
    const bulbs = 20, chase = Math.floor(now / (spinning ? 70 : 160));
    for (let i = 0; i < bulbs; i++) {
      const a = -Math.PI / 2 + i * TAU / bulbs, on = ((i + chase) % 4) !== 3;
      const br = R * 0.93, bx = Math.cos(a) * br, by = Math.sin(a) * br, rad = Math.max(2.2, R * 0.035);
      x.beginPath(); x.arc(bx, by, rad, 0, TAU);
      x.fillStyle = on ? '#fff4a0' : '#6a4a18'; x.fill();
      if (on) { x.fillStyle = 'rgba(255,240,160,.45)'; x.beginPath(); x.arc(bx, by, rad * 1.7, 0, TAU); x.fill(); }
      x.strokeStyle = '#3a2408'; x.lineWidth = 1; x.beginPath(); x.arc(bx, by, rad, 0, TAU); x.stroke();
    }
    // bright pointer
    // pointer sits on the rim and its tip points INTO the wheel, at the sector under it
    x.beginPath(); x.moveTo(-R * 0.1, -R + 2); x.lineTo(R * 0.1, -R + 2); x.lineTo(0, -R * 0.76); x.closePath();
    const ptr = x.createLinearGradient(0, -R, 0, -R * 0.76);
    ptr.addColorStop(0, '#c07810'); ptr.addColorStop(0.5, '#ffd24a'); ptr.addColorStop(1, '#fff6c0');
    x.fillStyle = ptr; x.strokeStyle = '#2a1404'; x.lineWidth = Math.max(1.5, W * 0.01); x.fill(); x.stroke();
    // hub + PG WORLD emblem
    x.beginPath(); x.arc(0, 0, R * 0.2, 0, TAU);
    const hub = x.createRadialGradient(-R * 0.05, -R * 0.05, R * 0.02, 0, 0, R * 0.2);
    hub.addColorStop(0, '#fff0c0'); hub.addColorStop(0.55, '#e0b040'); hub.addColorStop(1, '#6a4010');
    x.fillStyle = hub; x.fill(); x.strokeStyle = '#3a2408'; x.lineWidth = Math.max(1.5, W * 0.01); x.stroke();
    x.beginPath(); x.arc(0, 0, R * 0.155, 0, TAU); x.fillStyle = '#2a1a0c'; x.fill();
    x.fillStyle = '#f0d060'; x.font = '700 ' + Math.round(R * 0.095) + 'px Oswald,sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PG', 0, -R * 0.02);
    x.font = '600 ' + Math.round(R * 0.042) + 'px Oswald,sans-serif';
    x.fillStyle = '#d8b050'; x.fillText('WORLD', 0, R * 0.08);
    // confetti / sparks in screen space
    WHEEL.drawConfetti(x, R);
  },
  burst() {
    const n = (typeof MOBILE !== 'undefined' && MOBILE) || LOW ? 16 : 28;
    const cols = ['#ff4a3a', '#ffd24a', '#4ae08a', '#4aa8ff', '#e060ff', '#fff0c0', '#ff8a20'];
    WHEEL.confetti = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      WHEEL.confetti.push({ x: 0, y: 0, vx: Math.cos(a) * (40 + Math.random() * 90), vy: Math.sin(a) * (30 + Math.random() * 70) - 30, life: 0.7 + Math.random() * 0.7, max: 1.4, col: cols[i % cols.length], s: 2 + Math.random() * 3, spin: (Math.random() - 0.5) * 10 });
    }
    WHEEL._cfT = performance.now();
  },
  stepConfetti() {
    const L = WHEEL.confetti; if (!L || !L.length) return;
    const now = performance.now(), dt = Math.min(0.05, (now - (WHEEL._cfT || now)) / 1000); WHEEL._cfT = now;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.life -= dt; if (p.life <= 0) { L.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 180 * dt; p.spin += dt * 8;
    }
  },
  drawConfetti(x, R) {
    const L = WHEEL.confetti; if (!L || !L.length) return;
    for (const p of L) {
      x.save(); x.translate(p.x, p.y); x.rotate(p.spin); x.globalAlpha = Math.max(0, p.life / (p.max || 1));
      x.fillStyle = p.col; x.fillRect(-p.s, -p.s * 0.4, p.s * 2, p.s * 0.8); x.restore();
    }
    x.globalAlpha = 1;
  },
  showPrize(res, lab) {
    const el = UI.$('#wh-card'); if (!el) return;
    const r = wheelRarity(res), col = (RARITY[r] || RARITY[0]).col;
    const ic = wheelIconId(res.prize, res.item);
    const img = UI.$('#wh-card-ic');
    if (img) { if (ic && ICON_URL[ic]) { img.src = ICON_URL[ic]; img.style.display = ''; } else img.style.display = 'none'; }
    const nm = UI.$('#wh-card-nm'); if (nm) nm.textContent = lab;
    el.style.setProperty('--wh-r', col);
    el.classList.add('on');
  },
  hidePrize() { const el = UI.$('#wh-card'); if (el) el.classList.remove('on'); },
  render(keepAng) {
    const b = UI.$('#wheelp .pbody'); if (!b) return;
    if (!UI.$('#wh-cv')) {
      b.innerHTML = `<div class="wh-wrap"><div class="wh-stage"><canvas id="wh-cv" width="280" height="280"></canvas>
        <div class="wh-card" id="wh-card"><img id="wh-card-ic" alt=""><div><small data-t="whPrize">${T('whPrize')}</small><b id="wh-card-nm"></b></div></div></div>
        <div class="wh-cd" id="wh-cd"></div>
        <div class="wh-wait hidden" id="wh-wait"></div>
        <div class="wh-acts"><button class="btn pri" type="button" id="wh-spin"></button><button class="btn wh-adbtn" type="button" id="wh-ad"></button></div></div>`;
      UI.$('#wh-spin').onclick = () => { ev('click'); WHEEL.trySpin(false); };
      UI.$('#wh-ad').onclick = () => { ev('click'); WHEEL.trySpin(true); };
    }
    WHEEL.ensureTimer(); WHEEL.tickHud(); WHEEL.paint();
  },
  async trySpin(viaAd) {
    if (WHEEL.spin) return;
    if (viaAd) {
      if (!wheelAdReady()) { ev('deny'); return; }
      const ok = await adRun(() => PLATFORM.showRewarded('pgw-wheel-extra-spin'));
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
