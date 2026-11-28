// usage: node tools/shot.js "<query>" out.png [w h] [evalJS] [waitMs]
const { chromium } = require('/usr/local/lib/pnpm/5/.pnpm/playwright-core@1.59.1/node_modules/playwright-core');
(async () => {
  const [q = '?play', out = '/tmp/s.png', w = 1280, h = 720, js = '', wait = 1500] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = []; p.on('console', m => { if (m.type() === 'error' || /boot ms|platform|chunk/.test(m.text())) console.log('[console]', m.type(), m.text()); }); p.on('pageerror', e => { errs.push(e.message); console.log('[pageerror]', e.message, e.stack && e.stack.split('\n').slice(0, 3).join(' | ')); });
  await p.goto('file:///workspace/dead-signal-game/index.html' + q);
  await p.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  await p.waitForTimeout(+wait);
  if (js) { const r = await p.evaluate(js); if (r !== undefined) console.log('eval:', JSON.stringify(r)); await p.waitForTimeout(800); }
  await p.screenshot({ path: out });
  await b.close(); console.log('ok', errs.length, 'errors');
})();
