'use strict';
// Automated UI overlap / viewport / tap-target check for v1.7.4 portrait layout.
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
const path = require('path');
const fs = require('fs');

const SIZES = [
  [360, 640], [360, 740], [393, 851], [412, 915], [320, 568], [360, 600], [740, 360], [800, 360], [915, 412], [1280, 720]
];
const SHOT_DIR = '/workspace/survival-game-media/m10';
const FILE = 'file:///workspace/dead-signal-game/index.html?record&new&seed=123&lang=ru&touch=1';

const inspectFn = () => {
  const vv = window.visualViewport;
  const VW = vv ? vv.width : window.innerWidth;
  const VH = vv ? vv.height : window.innerHeight;
  const ox = vv ? vv.offsetLeft : 0, oy = vv ? vv.offsetTop : 0;
  const slop = 1.5;
  const vis = (el) => {
    if (!el) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1;
  };
  const box = (el, name) => {
    const r = el.getBoundingClientRect();
    return { name, x: r.x, y: r.y, w: r.width, h: r.height, l: r.left, t: r.top, r: r.right, b: r.bottom };
  };
  const hits = (a, b) => a.l < b.r - slop && a.r > b.l + slop && a.t < b.b - slop && a.b > b.t + slop;
  const outside = (a) => a.l < ox - slop || a.t < oy - slop || a.r > ox + VW + slop || a.b > oy + VH + slop;

  const issues = [];
  const hudSel = ['#hud-left', '#clock', '#bottom', '#joy-zone', '#tbtns', '#compass', '#toasts', '#bossbar'];
  const hudVis = hudSel.filter(s => vis(document.querySelector(s)));
  const panelOpen = document.body.classList.contains('panel-open');
  if (panelOpen && hudVis.length) issues.push('HUD still visible with panel-open: ' + hudVis.join(', '));

  const tops = [];
  const panel = document.querySelector('.modal.open > .panel');
  if (vis(panel)) tops.push(box(panel, '#' + (panel.id || 'panel')));
  const dlg = document.querySelector('#dialog.open');
  if (vis(dlg)) tops.push(box(dlg, '#dialog'));
  const dbox = document.querySelector('#death.open .dbox');
  if (vis(dbox)) tops.push(box(dbox, '#death .dbox'));
  const menu = document.querySelector('#menu.open .center');
  if (vis(menu)) tops.push(box(menu, '#menu .center'));
  if (!panelOpen) {
    for (const s of hudSel) {
      const el = document.querySelector(s);
      if (vis(el)) tops.push(box(el, s));
    }
  }

  for (let i = 0; i < tops.length; i++) for (let j = i + 1; j < tops.length; j++) {
    if (hits(tops[i], tops[j])) issues.push(`overlap ${tops[i].name} × ${tops[j].name}`);
  }
  for (const a of tops) {
    if (outside(a)) issues.push(`out-of-viewport ${a.name} [${a.l.toFixed(1)},${a.t.toFixed(1)} ${a.w.toFixed(1)}×${a.h.toFixed(1)}] vs ${VW.toFixed(0)}×${VH.toFixed(0)}`);
  }

  const chrome = [];
  if (panel) {
    const ph = panel.querySelector('.ph');
    const tabs = panel.querySelector('.tabs');
    const x = panel.querySelector('.ph .x');
    if (vis(ph)) chrome.push(box(ph, '.ph'));
    if (vis(tabs)) chrome.push(box(tabs, '.tabs'));
    if (vis(x)) chrome.push(box(x, '.ph .x'));
  }
  for (const a of chrome) {
    if (outside(a)) issues.push(`chrome out-of-viewport ${a.name}`);
  }
  if (panel) {
    const title = panel.querySelector('.ph > span:first-child');
    if (title && title.scrollWidth > title.clientWidth + 2) issues.push('title clipped: ' + (title.textContent || '').trim());
  }

  const main = document.querySelector('#inv.open .inv-main, #inv.panel .inv-main');
  const det = document.querySelector('#inv .det.on, #inv .det:not(:empty)');
  const invOpen = panel && panel.id === 'inv';
  if (invOpen && vis(main) && vis(det)) {
    const A = box(main, '.inv-main'), B = box(det, '.det');
    if (hits(A, B)) issues.push('inventory grid overlaps item detail');
  }

  const taps = [];
  const root = panel || dlg || dbox || document.querySelector('#menu.open');
  if (root) {
    root.querySelectorAll('.ph .x, .tab, .btn, .ibtn, .grid .slot, .tb, .db button').forEach(el => {
      if (!vis(el)) return;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (cs.position === 'absolute' && (r.width < 8 || r.height < 8)) return;
      taps.push({ name: el.className || el.id || el.tagName, w: r.width, h: r.height });
      if (r.width + 0.5 < 40 || r.height + 0.5 < 40) issues.push(`tap ${el.tagName}.${(el.className || '').toString().trim().split(/\s+/).slice(0, 3).join('.')} ${r.width.toFixed(0)}×${r.height.toFixed(0)} < 40`);
    });
  }
  return { issues, VW, VH, panel: panel ? panel.id : (dlg ? 'dialog' : dbox ? 'death' : null), hudVis, taps: taps.length, classes: document.body.className };
};

async function boot(p) {
  await p.goto(FILE, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  await p.evaluate(() => { UI.startGame(); G.story.intro = 1; G.time = 8 * 60; UI.closeDialog(); UI.closePanel(); });
  await p.evaluate((n) => window.__stepN(n), 10);
  await p.evaluate(() => { UI.closePanel(); UI.closeDialog(); if (document.querySelector('#death.open')) UI.hideDeath(); G.dead = false; G.dialog = null; UI.syncChrome(); });
}

async function openPanel(p, name) {
  await p.evaluate((name) => {
    UI.closePanel(); UI.closeDialog(); if (document.querySelector('#death.open')) UI.hideDeath();
    G.dead = false; G.dialog = null;
    if (name === 'inv') {
      if (!invHas('spikebat')) invAdd('spikebat', 1);
      UI.sel = Math.max(0, G.inv.findIndex(s => s && s.id === 'spikebat'));
      UI.openModal('inv');
    } else if (name === 'trader') {
      UI.openTrader({ id: 'ui-check-trader', ttype: 'general', name: ['Торговец', 'Trader'] });
    } else if (name === 'death') {
      UI.deathScreen();
    } else if (name === 'dialog') {
      UI.dialog('Торговец', 'Нужна помощь, путник? Я могу кое-что предложить.', [{ t: 'Закрыть', fn() {} }], 'trader');
    } else if (name === 'bestiary') {
      UI.btab = 'chars'; UI.openModal('bestiary');
    } else if (name === 'bestiary-items') {
      UI.btab = 'items'; UI.openModal('bestiary');
    } else if (name === 'hud') {
      /* leave gameplay HUD only */
    } else {
      UI.openModal(name);
    }
  }, name);
  await p.evaluate((n) => window.__stepN(n), 2);
  await p.waitForTimeout(40);
}

const PANELS = ['hud', 'inv', 'journal', 'craft', 'stash', 'trader', 'bestiary', 'bestiary-items', 'skills', 'wheel', 'settings', 'map', 'pause', 'welcome', 'death', 'dialog'];

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const results = [];
  let fails = 0;
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  for (const [w, h] of SIZES) {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    p.on('pageerror', e => console.log('[pageerror]', w + 'x' + h, e.message));
    await boot(p);
    const sizeRes = { size: w + 'x' + h, panels: {} };
    for (const name of PANELS) {
      try {
        await openPanel(p, name);
        const r = await p.evaluate(inspectFn);
        const ok = r.issues.length === 0;
        sizeRes.panels[name] = ok ? 'ok' : r.issues;
        if (!ok) {
          fails++;
          console.log('FAIL', w + 'x' + h, name, r.issues.join(' | '), 'body=' + r.classes);
        } else {
          console.log('OK  ', w + 'x' + h, name, r.VW.toFixed(0) + 'x' + r.VH.toFixed(0));
        }
        if (w === 360 && h === 740 && (name === 'welcome' || name === 'hud' || name === 'trader' || name === 'dialog')) {
          await p.screenshot({ path: path.join(SHOT_DIR, 'overlap_' + w + 'x' + h + '_' + name + '.png') });
        }
        if ((w === 800 && h === 360) && (name === 'hud' || name === 'welcome' || name === 'inv')) {
          await p.screenshot({ path: path.join(SHOT_DIR, 'overlap_' + w + 'x' + h + '_' + name + '.png') });
        }
        if ((w === 915 && h === 412) && name === 'hud') {
          await p.screenshot({ path: path.join(SHOT_DIR, 'overlap_' + w + 'x' + h + '_' + name + '.png') });
        }
        if ((w === 1280 && h === 720) && name === 'hud') {
          await p.screenshot({ path: path.join(SHOT_DIR, 'overlap_' + w + 'x' + h + '_' + name + '.png') });
        }
      } catch (e) {
        fails++;
        sizeRes.panels[name] = ['error: ' + e.message];
        console.log('ERR ', w + 'x' + h, name, e.message);
      }
    }
    results.push(sizeRes);
    await p.close();
  }
  await b.close();
  const out = path.join(SHOT_DIR, 'overlap-report.json');
  fs.writeFileSync(out, JSON.stringify({ fails, results }, null, 2));
  console.log('DONE fails=' + fails + ' report=' + out);
  process.exit(fails ? 1 : 0);
})();
