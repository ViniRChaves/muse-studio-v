'use strict';
// Testes N6 (4.1): diagnosticos reais (sintaxe JS via vm, JSON com posicao) e
// formatacao determinista.
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const D = require('../core/diagnostics');
  ok('diag: JS valido sem problemas', D.diagnose('a.js', 'const x = 1;\nfunction f() { return x; }').length === 0);
  const bad = D.diagnose('a.js', 'const x = 1;\nfunction f( { return x; }');
  ok('diag: erro de sintaxe JS detetado com linha', bad.length === 1 && bad[0].line === 2 && bad[0].severity === 'erro');
  const badJson = D.diagnose('a.json', '{\n  "a": 1,\n  "b": }');
  ok('diag: JSON invalido detetado com linha >= 3', badJson.length === 1 && badJson[0].line >= 3);
  ok('diag: tipo sem diagnostico devolve vazio (declarado)', D.diagnose('a.py', 'def x(:').length === 0);
  const f1 = D.formatContent('a.json', '{"a":1,"b":[1,2]}');
  ok('format: JSON formatado com indentacao', f1.formatter === 'JSON' && f1.text.includes('\n  "a": 1'));
  const f2 = D.formatContent('a.js', 'function f() {\nif (x) {\ny();\n}\n}');
  ok('format: reindentacao por chavetas aplicada', f2.text.split('\n')[1] === '  if (x) {' && f2.text.split('\n')[2] === '    y();');
  const f3 = D.formatContent('a.txt', 'ola   \nmundo\t \n');
  ok('format: espacos finais removidos em texto', !/ +\n/.test(f3.text) && f3.text.endsWith('\n'));
  const f4 = D.formatContent('a.json', '{invalido');
  ok('format: JSON invalido devolve erro sem alterar', f4.error != null && f4.text === '{invalido');
  console.log('\nRESULTADO N6: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N6', e); process.exit(2); });
