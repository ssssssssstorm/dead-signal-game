'use strict';
// ===== v1.18: recorded gunshots (CC0, see LICENSES.md) with the old synth as the fallback =====
// Each 'shot' event is tagged with its source: the player's weapon, a turret or an enemy. Guns play a sample with small
// pitch/volume variation; bows get a string twang and the staff a magic zap instead of a gunshot.
const GUNSFX = {
  sets: { pistol: ['pistol_a', 'pistol_b'], rifle: ['rifle_a', 'rifle_b'], heavy: ['heavy_a', 'heavy_b'], turret: ['turret'], enemy: ['enemy_a', 'enemy_b'] },
  vol: { pistol: 0.85, rifle: 0.8, heavy: 0.95, turret: 0.55, enemy: 0.6 },
  buf: {}, state: 0, cur: null, live: 0, last: {},
  load(ac) {
    if (this.state || !ac || typeof fetch !== 'function') return; this.state = 1;
    const names = [...new Set(Object.values(this.sets).flat())];
    Promise.all(names.map(n => fetch('sfx/guns/' + n + '.ogg').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); })
      .then(ab => new Promise((ok, no) => { const p = ac.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }))
      .then(b => { this.buf[n] = b; }).catch(() => {})))
      .then(() => { this.state = 2; });
  },
  kindOf(o) {
    if (o.src === 'turret') return 'turret';
    if (o.src === 'enemy') return 'enemy';
    const w = o.w; if (!w) return null;
    if (/bow$/.test(w)) return 'bow';
    if (w === 'staff') return 'magic';
    if (w === 'goldrifle') return 'heavy';
    if (w === 'rifle') return 'rifle';
    if (w === 'pistol') return 'pistol';
    const it = typeof ITEMS !== 'undefined' && ITEMS[w]; if (it && it.w && it.w.magic) return 'magic';
    return 'pistol';
  },
  pick(kind) { const s = this.sets[kind]; if (!s) return null; const ok = s.filter(n => this.buf[n]); if (!ok.length) return null;
    let i = (Math.random() * ok.length) | 0; if (ok.length > 1 && ok[i] === this.last[kind]) i = (i + 1) % ok.length; this.last[kind] = ok[i]; return this.buf[ok[i]]; },
  play(eng, kind, w, pan, vol) {
    const b = this.pick(kind); if (!b || this.live > 10) return false;
    const ac = eng.ac, s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.93 + Math.random() * 0.14;
    const g = eng.bus(w, (this.vol[kind] || 0.8) * (0.85 + Math.random() * 0.15) * Math.max(0.3, vol), pan, kind === 'enemy' ? 0.35 : 0.22);
    s.connect(g); this.live++; s.onended = () => { this.live--; try { g.disconnect(); } catch (e) {} }; s.start(w); return true;
  },
  bow(eng, w, pan, vol) { // string twang + arrow whoosh
    const b = eng.bus(w, 0.55 * Math.max(0.35, vol), pan, 0.08);
    eng.tone('triangle', w, 0.16, 240 + Math.random() * 30, 150, b, 0.5, 0.002);
    eng.tone('sine', w, 0.09, 520, 300, b, 0.25, 0.001);
    const f = eng.burst(w + 0.01, 0.22, 'bandpass', 900, 1.4, b, 0.35, 0.02); f.frequency.exponentialRampToValueAtTime(2600, w + 0.2);
  },
  magic(eng, w, pan, vol) {
    const b = eng.bus(w, 0.5 * Math.max(0.35, vol), pan, 0.4);
    eng.tone('sawtooth', w, 0.22, 1400, 260, b, 0.18, 0.003); eng.tone('sine', w, 0.3, 880, 1760, b, 0.2, 0.01);
    const f = eng.burst(w, 0.25, 'bandpass', 3000, 2, b, 0.3, 0.005); f.frequency.exponentialRampToValueAtTime(700, w + 0.24);
  }
};
(function hookShots() {
  // tag player shots with the weapon
  const _fire = fireShot;
  fireShot = function (id, dmg, aim) { GUNSFX.cur = id; try { return _fire.apply(this, arguments); } finally { GUNSFX.cur = null; } };
  // tag every 'shot' event with its source before it reaches the sound engine
  const _ev = ev;
  ev = function (name, x, y, o) {
    if (name === 'shot' && !(o && (o.w || o.src))) {
      o = Object.assign({}, o || {});
      if (GUNSFX.cur) o.w = GUNSFX.cur;
      else if (x !== undefined) {
        const bs = (G.base && G.base.builds) || [];
        if (bs.some(b => b.k === 'turret' && Math.abs(b.x - x) < 6 && Math.abs(b.y - 16 - y) < 6)) o.src = 'turret';
        else o.src = 'enemy';
      }
    }
    return _ev(name, x, y, o);
  };
  const P = SoundEngine.prototype, _play = P.play;
  P.play = function (e, w) {
    if (e.name === 'shot' && !this.offline) {
      GUNSFX.load(this.ac);
      const o = e.o || {}, kind = GUNSFX.kindOf(o), pan = (e.pan || 0) * 0.8, vol = e.vol === undefined ? 1 : e.vol;
      if (kind === 'bow') { GUNSFX.bow(this, w, pan, vol); return; }
      if (kind === 'magic') { GUNSFX.magic(this, w, pan, vol); return; }
      if (kind && GUNSFX.play(this, kind, w, pan, vol)) return;
    }
    return _play.call(this, e, w);
  };
  // start decoding as soon as audio is unlocked, so the very first shot already uses a sample
  const _upd = update;
  update = function (dt, inp) { if (GUNSFX.state === 0 && window.SND && SND.ac) GUNSFX.load(SND.ac); return _upd.apply(this, arguments); };
})();
