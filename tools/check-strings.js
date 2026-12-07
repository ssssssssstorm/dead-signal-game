// RU/EN text check: every T('key') / lab: 'key' used in the code exists in both languages; no one-language keys.
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { location: { search: '' }, navigator: { language: 'ru' } }; vm.createContext(ctx);
// the string tables load in this order in index.html; later files add keys with Object.assign(STR.ru/en, {...})
for (const f of ['js/data/strings.js', 'js/data/strings2.js', 'js/data/strings17.js', 'js/v118/strings118.js', 'js/v118/strings_fix.js', 'js/v119/strings119.js', 'js/v119/strings_final.js', 'js/v1816/strings1816.js', 'js/v1817/strings1817.js']) vm.runInContext(fs.readFileSync(f, 'utf8').replace(/^const STR/m, 'var STR'), ctx);
const S = ctx.STR, ru = new Set(Object.keys(S.ru)), en = new Set(Object.keys(S.en));
// read the sources one by one (no shell pipe, so no ENOBUFS buffer limit however large the code grows)
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) files.push(p); } })('js');
const src = files.map(f => fs.readFileSync(f, 'utf8')).join('\n'), used = new Set();
for (const m of src.matchAll(/\bT\('([a-zA-Z0-9_]+)'\)/g)) used.add(m[1]);
for (const m of src.matchAll(/lab: '([a-zA-Z0-9_]+)'/g)) used.add(m[1]);
for (const m of src.matchAll(/data-t="([a-zA-Z0-9_]+)"/g)) used.add(m[1]);
for (const m of src.matchAll(/\{ id: '([a-z0-9]+)', ic:/g)) { used.add('a_' + m[1]); used.add('a_' + m[1] + '_d'); }
for (const m of src.matchAll(/\{ k: '([a-z]+)', cost:/g)) { used.add('up_' + m[1]); used.add('up_' + m[1] + '_d'); }
for (const k of ['radio', 'batt', 'ant', 'tower', 'defend', 'done']) used.add('st_' + k);
for (const k of ['general', 'gunsmith', 'medic']) used.add('tt_' + k);
for (const k of ['bg_checkers', 'bg_chess', 'bg_nardy', 'bg_durak', 'match3', 'arrows', 'paint']) { used.add('tut_' + k + 'H'); used.add('tut_' + k + 'P'); }
const missing = [...used].filter(k => !ru.has(k) || !en.has(k));
console.log('ru-only', [...ru].filter(k => !en.has(k)), 'en-only', [...en].filter(k => !ru.has(k)), 'missing', missing);
// ---- English must be English: no Cyrillic in any EN value, in `en:` / `den:` fields, in the second slot of [ru, en] pairs, and no Russian-only literals in code ----
const CY = /[\u0400-\u04FF]/;
const cyEn = Object.keys(S.en).filter(k => CY.test(String(S.en[k])));
const cyCode = [];
const skip = /strings[^/]*\.js$/;
const allow = [/fillText\('СССР-4192/, /fillText\('ТЭМ2-0816/, /return f \? \(cap \? 'Принесла'/, /T\('mgAgain'\) === 'Again' \? 'Draw' : 'Взять'/]; // known ru-branch literals (gendered verb, EN picks another word)
for (const f of files) {
  if (skip.test(f)) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((ln, i) => {
    const code = ln.replace(/(^|\s)\/\/.*$/, ''); if (!CY.test(code)) return;
    const where = f + ':' + (i + 1) + '  ' + code.trim().slice(0, 90);
    if (/\b(?:en|den|enA)\s*:\s*(['"`])(?:\\.|(?!\1).)*[\u0400-\u04FF]/.test(code)) { cyCode.push('EN field with Cyrillic  ' + where); return; }
    if (/\[\s*(['"])(?:\\.|(?!\1).)*[\u0400-\u04FF](?:\\.|(?!\1).)*\1\s*,\s*(['"])(?:\\.|(?!\2).)*[\u0400-\u04FF]/.test(code)) { cyCode.push('[ru, en] pair, EN has Cyrillic  ' + where); return; }
    const lits = [...code.matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map(m => m[2]).filter(t => CY.test(t)); if (!lits.length) return;
    const bil = /\b(?:en|ru|rau|dru)\s*:|LANG\s*[!=]==?\s*'(?:ru|en)'|\[\s*['"][^'"]*[\u0400-\u04FF][^'"]*['"]\s*,\s*['"][^'"\u0400-\u04FF]+['"]\s*\]/.test(code);
    if (!bil && !allow.some(a => a.test(code))) cyCode.push('Russian-only literal in code  ' + where);
  });
}
if (cyEn.length) console.log('EN values with Cyrillic:', cyEn);
if (cyCode.length) console.log('Cyrillic in code that EN players can reach:\n  ' + cyCode.join('\n  '));
process.exit(missing.length || cyEn.length || cyCode.length ? 1 : 0);
