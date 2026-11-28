// scenario runner: node tools/scn.js scenario.js  — scenario exports async (api) => {}
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
(async () => {
  const scn = require(require('path').resolve(process.argv[2]));
  const o = scn.opts || {};
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: o.w || 1280, height: o.h || 720 }, deviceScaleFactor: o.dpr || 1, hasTouch: !!o.touch, isMobile: !!o.touch });
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || /^\[s\]/.test(m.text())) console.log('[console]', m.type(), m.text()); });
  p.on('pageerror', e => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  await p.goto('file:///workspace/dead-signal-game/index.html' + (o.q || '?record&new&seed=123'));
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  const api = { p, step: (n) => p.evaluate((n) => window.__stepN(n), n), ev: (f, a) => p.evaluate(f, a), shot: (f) => p.screenshot({ path: f }), log: console.log };
  try { await scn(api); } catch (e) { console.log('SCN ERR', e.message); }
  await b.close();
})();
