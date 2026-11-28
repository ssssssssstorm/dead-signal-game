'use strict';
// ===== Style hooks. The game ships style B (smooth) by default; ?style=pixel gives the optional pixel-art build. =====
// STYLE_FRAME(low, ctx) runs once per frame after the world is drawn (smooth: bloom). STYLE_POST / STYLE_SHADOWS are extension points.
let STYLE_POST = null, STYLE_FRAME = null, STYLE_SHADOWS = null;
let PAINT_BAKE = false;
if (SMOOTH) {
  let SB8 = null, SX8 = null, sfn = 0;
  // Gentle bloom on lights only. Bright-pass into a 1/8-res canvas every 2nd frame (no ctx.filter), shown as a CSS layer over the game
  // canvas with mix-blend-mode:screen, so the compositor does the full-screen blend on the GPU (mobile 60 FPS budget).
  STYLE_FRAME = (low) => {
    const W = low.width, H = low.height; const bw = Math.ceil(W / 8), bh = Math.ceil(H / 8);
    if (!SB8) { SB8 = document.createElement('canvas'); SB8.id = 'bloom'; SB8.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;opacity:0.2;image-rendering:auto'; low.after(SB8); SX8 = SB8.getContext('2d'); }
    if (SB8.width !== bw || SB8.height !== bh) { SB8.width = bw; SB8.height = bh; sfn = 0; }
    if (sfn++ % 2 === 0) { SX8.setTransform(1, 0, 0, 1, 0, 0); SX8.globalCompositeOperation = 'source-over'; SX8.imageSmoothingEnabled = true; SX8.imageSmoothingQuality = 'low'; SX8.drawImage(low, 0, 0, bw, bh);
      SX8.globalCompositeOperation = 'multiply'; SX8.drawImage(SB8, 0, 0); SX8.drawImage(SB8, 0, 0); SX8.globalCompositeOperation = 'lighter'; SX8.drawImage(SB8, 0, 0); SX8.globalCompositeOperation = 'source-over'; }
  };
}
