'use strict';
// Testes M6 (NEXUS): PNG, Quality Lab (deteccao/parse/historico/regressao)
// e Visual Intelligence (capturas, indice, comparacao honesta).
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m6-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(path.join(proj, 'tests'), { recursive: true });
  // PNG
  const { encodePNG, pngSize, isPNG } = require('../core/png');
  const rgba = Buffer.alloc(4 * 3 * 4); for (let i = 0; i < rgba.length; i += 4) { rgba[i] = 200; rgba[i + 3] = 255; }
  const png = encodePNG(4, 3, rgba);
  ok('png: assinatura e dimensoes lidas do IHDR', isPNG(png) && pngSize(png).width === 4 && pngSize(png).height === 3);
  // Quality: deteccao
  const Q = require('../core/quality');
  fs.writeFileSync(path.join(proj, 'tests', 'run.js'), '// suite');
  fs.writeFileSync(path.join(proj, 'package.json'), JSON.stringify({ scripts: { test: 'node tests/run.js', build: 'node build.js' } }));
  const det = Q.detectTestCommands(proj);
  ok('quality: deteta npm test e build do package.json', det.some(d => d.id === 'npm-test') && det.some(d => d.id === 'npm-build'));
  ok('quality: deteta tests/run.js', det.some(d => d.id === 'node-tests'));
  // Quality: parse de saidas reais
  ok('quality parse: formato Nexus RESULTADO', JSON.stringify(Q.parseTestOutput('RESULTADO: 26 PASS, 0 FAIL')) === JSON.stringify({ passed: 26, failed: 0 }));
  ok('quality parse: formato Jest', JSON.stringify(Q.parseTestOutput('Tests: 2 failed, 10 passed, 12 total')) === JSON.stringify({ passed: 10, failed: 2 }));
  ok('quality parse: formato pytest', JSON.stringify(Q.parseTestOutput('8 passed in 1.2s')) === JSON.stringify({ passed: 8, failed: 0 }));
  ok('quality parse: desconhecido devolve nulls (nada inventado)', Q.parseTestOutput('ola mundo').passed === null);
  // Quality: historico e regressao
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', proj);
  Q.recordRun(db.raw, p.id, { command: 'npm test', ok: true, passed: 10, failed: 0, durationMs: 100, summary: 'ok' });
  Q.recordRun(db.raw, p.id, { command: 'npm test', ok: false, passed: 8, failed: 2, durationMs: 90, summary: 'falhou' });
  const runs = Q.listRuns(db.raw, p.id);
  ok('quality: historico com 2 execucoes', runs.length === 2);
  ok('quality: regressao detetada (passava, agora falha)', runs[0].regression === true && runs[1].regression === false);
  // Visual: capturas
  const V = require('../core/visual');
  const capDir = path.join(proj, '.nexus', 'captures'); fs.mkdirSync(capDir, { recursive: true });
  fs.writeFileSync(path.join(capDir, 'cap-1.png'), png);
  const e1 = V.addCapture(capDir, 'cap-1.png', { url: 'file:///index.html', note: 'inicial' });
  ok('visual: captura registada com dimensoes e hash', e1.width === 4 && e1.height === 3 && e1.sha256.length === 64);
  fs.writeFileSync(path.join(capDir, 'cap-2.png'), png);
  V.addCapture(capDir, 'cap-2.png', {});
  const cmp1 = V.compare(capDir, 'cap-1.png', 'cap-2.png');
  ok('visual: copias iguais comparadas como identicas', cmp1.identical === true && cmp1.sameDimensions === true);
  const png2 = encodePNG(2, 2, Buffer.alloc(2 * 2 * 4));
  fs.writeFileSync(path.join(capDir, 'cap-3.png'), png2); V.addCapture(capDir, 'cap-3.png', {});
  const cmp2 = V.compare(capDir, 'cap-1.png', 'cap-3.png');
  ok('visual: capturas diferentes nao sao identicas e dimensoes diferem', cmp2.identical === false && cmp2.sameDimensions === false);
  ok('visual: diff por pixel declarado indisponivel (nao simulado)', cmp2.pixelDiff === null && /nao disponivel/.test(cmp2.pixelDiffNote));
  ok('visual: lista de capturas', V.listCaptures(capDir).length === 3);
  db.close();
  console.log('\nRESULTADO M6: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M6', e); process.exit(2); });
