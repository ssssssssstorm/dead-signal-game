'use strict';
// ===== Field-kit UI textures, drawn once at boot into small tiles and handed to CSS as custom properties
// (canvas webbing, scratched gunmetal, notebook paper, masking tape, radio static, stamp grunge). Nothing here runs per frame
// except the menu oscilloscope (a 280x56 canvas, only while the main menu is open). =====
const KIT = {
  tile(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h); return c; },
  url(c) { return `url(${c.toDataURL('image/png')})`; },
  rnd: (() => { let s = 1234567; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })(),
  init() { if (KIT.done) return; KIT.done = 1; const r = KIT.rnd, st = document.documentElement.style;
    // olive canvas webbing (tileable 64x64): threads every 2px, per-pixel grain, a few darker slubs
    const canvasT = KIT.tile(64, 64, (x, w, h) => { const id = x.createImageData(w, h), d = id.data;
      for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const o = (y * w + i) * 4, wv = ((i >> 1) + (y >> 1)) & 1, n = (r() - 0.5) * 14 + (wv ? 5 : -5) + ((y & 1) ? -3 : 2) + ((i & 1) ? 2 : -2);
        d[o] = 58 + n; d[o + 1] = 61 + n; d[o + 2] = 44 + n * 0.8; d[o + 3] = 255; }
      x.putImageData(id, 0, 0); x.globalAlpha = 0.07; for (let k = 0; k < 9; k++) { x.fillStyle = r() < 0.5 ? '#000' : '#cfc69a'; x.fillRect(r() * w, r() * h, 6 + r() * 16, 1); } });
    // gunmetal scratches overlay (transparent 128x128)
    const metalT = KIT.tile(128, 128, (x, w, h) => { for (let k = 0; k < 90; k++) { const a = -0.5 + r() * 0.3 + (r() < 0.3 ? 1.4 : 0), L = 4 + r() * 26, X = r() * w, Y = r() * h; x.strokeStyle = r() < 0.7 ? `rgba(255,255,255,${0.05 + r() * 0.09})` : `rgba(0,0,0,${0.1 + r() * 0.15})`; x.lineWidth = r() < 0.8 ? 0.6 : 1.1; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * L, Y + Math.sin(a) * L); x.stroke(); }
      for (let k = 0; k < 120; k++) { x.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},${0.05 + r() * 0.08})`; x.fillRect(r() * w, r() * h, 1, 1); } });
    // notebook paper (cream, fibres, foxing)
    const paperT = KIT.tile(128, 128, (x, w, h) => { const id = x.createImageData(w, h), d = id.data;
      for (let i = 0; i < w * h; i++) { const n = (r() - 0.5) * 10; d[i * 4] = 228 + n; d[i * 4 + 1] = 218 + n; d[i * 4 + 2] = 190 + n; d[i * 4 + 3] = 255; }
      x.putImageData(id, 0, 0); for (let k = 0; k < 60; k++) { x.strokeStyle = `rgba(120,100,60,${0.05 + r() * 0.06})`; x.lineWidth = 0.5; const X = r() * w, Y = r() * h; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + r() * 8, Y + r() * 4, X + r() * 14 - 4, Y + r() * 8 - 2); x.stroke(); }
      for (let k = 0; k < 6; k++) { const X = r() * w, Y = r() * h, R = 4 + r() * 12, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, 'rgba(150,110,50,0.10)'); g.addColorStop(1, 'rgba(150,110,50,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); } });
    // masking tape
    const tapeT = KIT.tile(64, 32, (x, w, h) => { const id = x.createImageData(w, h), d = id.data;
      for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const o = (y * w + i) * 4, n = (r() - 0.5) * 12 + Math.sin(i * 0.9 + y * 0.05) * 3; d[o] = 214 + n; d[o + 1] = 196 + n; d[o + 2] = 150 + n; d[o + 3] = 242; }
      x.putImageData(id, 0, 0); for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(90,70,30,${0.05 + r() * 0.07})`; x.fillRect(r() * w, 0, 1 + r() * 2, h); } });
    // radio static (grey grain with alpha)
    const noiseT = KIT.tile(128, 128, (x, w, h) => { const id = x.createImageData(w, h), d = id.data; for (let i = 0; i < w * h; i++) { const v = r() * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 70 + r() * 120; } x.putImageData(id, 0, 0); });
    // stamp grunge mask: opaque with worn specks and scratches (used as mask-image on stamped labels)
    const grungeT = KIT.tile(128, 64, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out';
      for (let k = 0; k < 260; k++) { x.fillStyle = `rgba(0,0,0,${0.35 + r() * 0.6})`; const s = r() < 0.85 ? 0.7 + r() * 1.3 : 2 + r() * 2.5; x.beginPath(); x.arc(r() * w, r() * h, s, 0, 7); x.fill(); }
      for (let k = 0; k < 10; k++) { x.strokeStyle = 'rgba(0,0,0,0.7)'; x.lineWidth = 0.6; const X = r() * w, Y = r() * h; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + r() * 30 - 15, Y + r() * 6 - 3); x.stroke(); } });
    // wooden planks for the welcome sign
    const woodT = KIT.tile(128, 64, (x, w, h) => { x.fillStyle = '#5a3e26'; x.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { x.fillStyle = `rgba(${r() < 0.5 ? '30,18,8' : '140,100,60'},${0.06 + r() * 0.1})`; x.fillRect(0, y, w, 1); }
      for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(30,18,8,${0.15 + r() * 0.2})`; x.lineWidth = 0.6; const Y = r() * h, X = r() * w; x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo(X + 10, Y + r() * 2 - 1, X + 20, Y + r() * 2 - 1, X + 30 + r() * 20, Y + r() * 2 - 1); x.stroke(); }
      for (let k = 0; k < 3; k++) { const X = r() * w, Y = r() * h; x.fillStyle = 'rgba(40,24,10,0.5)'; x.beginPath(); x.ellipse(X, Y, 3.5, 1.6, 0, 0, 7); x.fill(); } });
    st.setProperty('--tx-canvas', KIT.url(canvasT)); st.setProperty('--tx-metal', KIT.url(metalT)); st.setProperty('--tx-paper', KIT.url(paperT));
    st.setProperty('--tx-tape', KIT.url(tapeT)); st.setProperty('--tx-noise', KIT.url(noiseT)); st.setProperty('--tx-grunge', KIT.url(grungeT)); st.setProperty('--tx-wood', KIT.url(woodT));
  },
  // ---- main menu oscilloscope: drifting static that locks onto a clean carrier every few seconds ----
  scope(cv, t) { if (!cv) return; const x = cv.getContext('2d'), W = cv.width, H = cv.height, m = H / 2;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = 'rgba(10,14,8,0.55)'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(120,255,160,0.08)'; x.lineWidth = 1; x.beginPath(); for (let i = 1; i < 8; i++) { x.moveTo(i * W / 8, 0); x.lineTo(i * W / 8, H); } x.moveTo(0, m); x.lineTo(W, m); x.stroke();
    const lock = Math.max(0, Math.sin(t * 0.55)) ** 6; // 0 = noise, 1 = carrier
    x.strokeStyle = `rgba(${150 + lock * 100 | 0},255,${120 + lock * 60 | 0},0.9)`; x.lineWidth = 1.6; x.beginPath();
    for (let i = 0; i <= W; i += 3) { const s = Math.sin(i * 0.09 + t * 7) * 0.7 + Math.sin(i * 0.031 - t * 2) * 0.3, nz = (Math.random() - 0.5) * 2;
      const y = m + (s * lock + nz * (1 - lock) * 0.9) * (H * 0.36) * (0.6 + 0.4 * Math.sin(i / W * Math.PI)); i ? x.lineTo(i, y) : x.moveTo(i, y); }
    x.stroke(); return lock; },
};
