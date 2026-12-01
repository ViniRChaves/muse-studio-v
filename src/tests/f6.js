'use strict';
/* FOUNDATION F6 — i18n: completude dos dicionarios (todos os rotulos dos
   menus em EN e ES), chaves reais (sem invencao), IDs persistidos intactos
   e ligacao nas Definicoes. O comportamento no DOM e provado ao vivo. */
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const R = path.join(__dirname, '..');
const appjs = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const i18nSrc = fs.readFileSync(path.join(R, 'renderer', 'i18n.js'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const sandbox = { console, document: undefined, window: {}, MutationObserver: class {}, NodeFilter: {} };
vm.runInNewContext(i18nSrc + '\n;globalThis.__I18N = I18N;', sandbox);
const I18N = sandbox.__I18N;
ok('dicionarios EN e ES carregam', !!I18N && !!I18N.en && !!I18N.es);
const start = appjs.indexOf('const MENUS'); const end = appjs.indexOf('function buildMenus');
const labels = new Set(); for (const m of appjs.slice(start, end).matchAll(/label:\s*'([^']+)'/g)) labels.add(m[1]);
labels.add('Centro de Tarefas global');
const missingEn = [...labels].filter(l => !I18N.en[l]); const missingEs = [...labels].filter(l => !I18N.es[l]);
ok('todos os rotulos de menu existem em EN (' + labels.size + ')', missingEn.length === 0);
ok('todos os rotulos de menu existem em ES', missingEs.length === 0);
if (missingEn.length) console.log('  faltam EN:', missingEn.join(' | '));
if (missingEs.length) console.log('  faltam ES:', missingEs.join(' | '));
const corpus = appjs + html;
const invented = Object.keys(I18N.en).filter(k => !corpus.includes(k));
ok('nenhuma chave inventada (todas existem na UI pt-BR)', invented.length === 0);
if (invented.length) console.log('  inventadas:', invented.slice(0, 8).join(' | '));
ok('nenhum ID persistido e chave de traducao', !('ficheiro-alterado' in I18N.en) && !('ficheiro-alterado' in I18N.es));
ok('contrato de IDs intacto na app', appjs.includes("'ficheiro-alterado'") && appjs.includes("ficheiros: 'ctrl+p'"));
ok('Definicoes: EN e ES ativos no seletor', html.includes('<option value="en">English</option>') && html.includes('<option value="es">Español</option>') && !html.includes('value="en" disabled'));
ok('i18n.js carrega antes de app.js', html.indexOf('src="i18n.js"') > 0 && html.indexOf('src="i18n.js"') < html.indexOf('src="app.js"'));
ok('SET.lang por omissao pt-BR', appjs.includes("lang: 'pt-BR'"));
ok('menus renderizam via t()', appjs.includes('t(m.label)') && appjs.includes('t(it.label)'));
ok('listener de idioma ligado', appjs.includes("$('#set-lang').addEventListener('change'"));
ok('EN e ES com o mesmo numero de chaves', Object.keys(I18N.en).length === Object.keys(I18N.es).length);
console.log('\nRESULTADO F6: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
