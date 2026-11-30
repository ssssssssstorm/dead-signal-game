'use strict';
const MGGen = require('../js/game/mg_gen.js');
const kinds = ['match3', 'arrows', 'bolts', 'paint', 'puzzle', 'snow'];
for (const k of kinds) {
  console.log('==== ' + k + ' ====');
  const rows = [];
  for (let s = 1; s <= 8; s++) {
    const t0 = Date.now();
    const st = MGGen.build(k, s * 99991 + 17);
    const rep = MGGen.report(k, st);
    rep.ms = Date.now() - t0;
    rows.push(rep);
    console.log(' seed', s, JSON.stringify(rep));
  }
  const ok = rows.filter(r => r.ok);
  const mv = ok.map(r => r.moves).filter(m => m != null && m >= 0);
  if (mv.length) console.log('  min/avg/max', Math.min(...mv), (mv.reduce((a, b) => a + b, 0) / mv.length).toFixed(1), Math.max(...mv), 'ok', ok.length + '/8');
  const free = rows.map(r => r.free0).filter(m => m != null);
  if (free.length) console.log('  free0 min/avg/max', Math.min(...free), (free.reduce((a, b) => a + b, 0) / free.length).toFixed(1), Math.max(...free));
}
