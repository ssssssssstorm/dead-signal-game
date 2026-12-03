'use strict';
// ===== HD quest props: camp generator and the bandits' safe (story arcs "generator" and "rescue") =====
// Same kit and light as the other HD props (top-left light, dark outline, baked once). Anchor = bottom centre of the footprint.
(() => {
  const IRON = '#3c4047', IRONL = '#7a808a';
  const dial = (X, x, y, r) => { HD.oval(X, x, y, r, r, '#e8e2cf', { lw: 0.7, li: 0.4, dk: 0.3 }); for (let i = 0; i < 7; i++) { const a = Math.PI * (1.1 + i * 0.133); D.line(X, [[x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62], [x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9]], 'rgba(30,20,10,0.8)', 0.3); }
    D.line(X, [[x, y + r * 0.1], [x + r * 0.5, y - r * 0.6]], '#c0281c', 0.55); D.ell(X, x, y + r * 0.1, r * 0.2, r * 0.2, '#2a2a2e', null); };
  function generator() {
    return HD.lazy(36, 34, 18, 31, (X) => {
      HD.ao(X, 0, 0.6, 19, 0.4);
      // tubular roll-cage, back bars first
      HD.rbox(X, -14.6, -21.6, 29.2, 1.5, 0.7, IRON, { lw: 0.8, li: 0.35 });
      // skid + rubber feet
      HD.rbox(X, -15, -2.4, 30, 2.6, 0.9, '#2a2d33', { lw: 0.9, li: 0.3 });
      for (const x of [-12.6, 12.6]) HD.rbox(X, x - 1.6, -0.4, 3.2, 1.6, 0.6, '#16181c', { lw: 0.6 });
      // engine/alternator body: front face + lid in 3/4
      const body = '#d8582a', lt = '#f08a4a', dk = '#8c2f16';
      HD.rbox(X, -12.6, -15.2, 25.2, 13.2, 1.5, body, { lw: 1.1, li: 0.3, dk: 0.42 });
      HD.poly(X, [[-12.6, -15.2], [-10.4, -19.2], [10.4, -19.2], [12.6, -15.2]], lt, { lw: 0.95, li: 0.42, dk: 0.2 });
      HD.hi(X, [[-9.6, -18.3], [9.6, -18.3]], 0.55, 0.55);
      // left half: louvered cover
      HD.clipTo(X, [[-12, -14.6], [-1.2, -14.6], [-1.2, -2.6], [-12, -2.6]], () => { for (let i = 0; i < 6; i++) { const y = -13 + i * 1.95; D.rr(X, -11.2, y, 9.6, 0.95, 0.4, rgba(dk, 0.95), null); D.line(X, [[-11.2, y + 1.1], [-1.6, y + 1.1]], 'rgba(255,225,190,0.35)', 0.25); } });
      HD.rbox(X, -12.2, -14.8, 11.4, 12.4, 0.8, 'rgba(0,0,0,0)', { lw: 0.55, li: 0, dk: 0 });
      // right half: control panel
      HD.rbox(X, 0.2, -14.2, 11.4, 11.4, 1, '#2b2e34', { lw: 0.9, li: 0.3, dk: 0.4 });
      dial(X, 3.6, -10.4, 2.5);
      for (const [x, c] of [[8.6, '#47e06a'], [8.6, '#e8402e']]) { /* LEDs */ }
      D.ell(X, 7.9, -11.6, 0.95, 0.95, '#47e06a', null); D.ell(X, 7.9, -11.8, 0.4, 0.35, 'rgba(255,255,255,0.8)', null); HD.glow(X, 7.9, -11.6, 3, '#47e06a', 0.35);
      D.ell(X, 10.1, -11.6, 0.95, 0.95, '#e8402e', null); D.ell(X, 10.1, -11.8, 0.4, 0.35, 'rgba(255,255,255,0.7)', null);
      for (const x of [2.6, 6.2]) { HD.oval(X, x, -5.8, 1.5, 1.5, '#5a5e66', { lw: 0.6, li: 0.35 }); D.ell(X, x - 0.45, -5.8, 0.28, 0.5, '#0c0c10', null); D.ell(X, x + 0.45, -5.8, 0.28, 0.5, '#0c0c10', null); }
      HD.rbox(X, 8.4, -7.8, 2.6, 3.4, 0.6, '#c8281c', { lw: 0.6, li: 0.4 }); D.line(X, [[9.7, -7.2], [9.7, -6]], 'rgba(255,255,255,0.5)', 0.3); // big switch
      // fuel tank on the lid, cap, exhaust muffler
      HD.rbox(X, -10.4, -23, 12.8, 5, 2.2, '#c3321e', { lw: 1, li: 0.4, dk: 0.4 });
      HD.hi(X, [[-8.6, -22], [0.6, -22]], 0.5, 0.5); HD.oval(X, -4, -23.1, 1.7, 0.8, '#2e3036', { lw: 0.6, li: 0.35 }); D.ell(X, -4.3, -23.3, 0.5, 0.25, 'rgba(255,255,255,0.6)', null);
      HD.limb(X, [[7.4, -18.6], [7.4, -23.6]], [3.2, 3], '#555a62', { lw: 0.9, li: 0.4 }); HD.oval(X, 7.4, -24, 1.7, 0.7, '#25272c', { lw: 0.5 });
      D.rr(X, 5.9, -21.4, 3, 0.7, 0.3, 'rgba(0,0,0,0.35)', null);
      // front roll-cage posts and top bar
      for (const x of [-14.2, 14.2]) HD.limb(X, [[x, -1.2], [x, -20.8]], [1.8, 1.8], IRON, { lw: 0.8, li: 0.4 });
      HD.limb(X, [[-14.2, -20.8], [14.2, -20.8]], [1.7, 1.7], IRON, { lw: 0.8, li: 0.4 });
      HD.hi(X, [[-14.6, -20.6], [13.6, -20.6]], 0.35, 0.4);
      // warning sticker + pull-start grip
      HD.poly(X, [[-6.4, -6.2], [-3.6, -6.2], [-5, -9.4]], '#f2c836', { lw: 0.5, li: 0.3 }); D.line(X, [[-5, -8.6], [-5, -7.4]], '#2a2210', 0.4);
      D.line(X, [[-15.4, -12], [-16.4, -9], [-15, -6.4]], '#c9c0a8', 0.5); HD.rbox(X, -16.6, -6.8, 2.6, 1.8, 0.6, '#c8281c', { lw: 0.6, li: 0.4 });
      // rust and scuffs
      D.ell(X, -2.6, -4, 1.6, 0.8, 'rgba(110,50,20,0.4)', null); D.ell(X, 5, -15.6, 1.1, 0.5, 'rgba(110,50,20,0.35)', null);
    });
  }
  function safe() {
    return HD.lazy(24, 30, 12, 27, (X) => {
      HD.ao(X, 0, 0.5, 11, 0.4);
      for (const x of [-6.6, 4.2]) HD.rbox(X, x, -1.8, 2.8, 2.2, 0.6, '#23262b', { lw: 0.8, li: 0.3 });
      const steel = '#56626e';
      HD.rbox(X, -8.6, -18, 17.2, 16.6, 1.5, steel, { lw: 1.15, li: 0.34, dk: 0.45 });
      HD.poly(X, [[-8.6, -18], [-6.8, -21.2], [6.8, -21.2], [8.6, -18]], '#7d8a97', { lw: 0.95, li: 0.45, dk: 0.2 });
      HD.hi(X, [[-6.4, -20.4], [6.4, -20.4]], 0.5, 0.55);
      // door
      HD.rbox(X, -6.6, -16, 13.2, 13, 1, '#6a7885', { lw: 0.85, li: 0.4, dk: 0.35 });
      HD.hi(X, [[-6, -15.4], [5.6, -15.4]], 0.45, 0.45); HD.lo(X, [[-6, -3.4], [6, -3.4]], 0.5, 0.4);
      for (const [x, y] of [[-5.2, -14.6], [5.2, -14.6], [-5.2, -4.4], [5.2, -4.4]]) { D.ell(X, x, y, 0.55, 0.55, '#9aa6b2', 'rgba(20,24,30,0.9)', 0.25); D.ell(X, x - 0.15, y - 0.15, 0.18, 0.18, 'rgba(255,255,255,0.8)', null); }
      // hinges
      for (const y of [-13.2, -6.2]) HD.rbox(X, -9, y, 2.4, 3.2, 0.6, '#2c3036', { lw: 0.7, li: 0.35 });
      // combination dial
      HD.oval(X, -1.2, -9.6, 3.9, 3.9, '#2a2e35', { lw: 0.9, li: 0.35, dk: 0.4 });
      HD.oval(X, -1.2, -9.6, 2.8, 2.8, '#dcb44e', { lw: 0.6, li: 0.5, dk: 0.3 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; D.line(X, [[-1.2 + Math.cos(a) * 3.8, -9.6 + Math.sin(a) * 3.8], [-1.2 + Math.cos(a) * 3.3, -9.6 + Math.sin(a) * 3.3]], '#e8e2cf', 0.3); }
      D.line(X, [[-1.2, -9.6], [-1.2, -11.6]], '#2a1a0a', 0.55); D.ell(X, -1.2, -9.6, 0.7, 0.7, '#7a5a1c', null); D.ell(X, -2, -10.6, 0.7, 0.4, 'rgba(255,255,255,0.55)', null);
      // lever handle and a small status lamp
      HD.rbox(X, 3.6, -11.4, 1.8, 6.6, 0.8, '#c9ced6', { lw: 0.65, li: 0.5 }); HD.oval(X, 4.5, -11.6, 1.5, 1.5, '#e4e8ee', { lw: 0.6, li: 0.5 });
      D.ell(X, 4.6, -14.2, 0.7, 0.7, '#e8402e', null); HD.glow(X, 4.6, -14.2, 2.6, '#e8402e', 0.35);
      // paint chips and a bandit tag
      D.ell(X, 4.8, -4.8, 1.2, 0.6, 'rgba(30,20,10,0.35)', null); D.ell(X, -4.6, -16.7, 0.9, 0.4, 'rgba(255,255,255,0.18)', null);
      D.line(X, [[-5.4, -6.6], [-3.4, -4.8]], '#c0281c', 0.55); D.line(X, [[-3.4, -6.6], [-5.4, -4.8]], '#c0281c', 0.55);
    });
  }
  if (typeof bakeAllEnv === 'function') {
    const prev = bakeAllEnv;
    bakeAllEnv = function () { const r = prev.apply(this, arguments); try { ENV.generator = generator(); ENV.safe = safe(); } catch (e) { console.warn('hd quest props', e); } return r; };
  }
})();
