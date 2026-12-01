'use strict';
// Testes A9 (5.0): auditoria de seguranca (isolamento do renderer,
// exclusao de segredos), desempenho (locales aparados no build) e
// miniaturas reais da Home.
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(() => {
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const build = fs.readFileSync(path.join(__dirname, '..', 'tools', 'build-dist.js'), 'utf8');
  const exporter = fs.readFileSync(path.join(__dirname, '..', 'core', 'exporter.js'), 'utf8');
  ok('renderer isolado nas duas janelas (contextIsolation, sem nodeIntegration, sandbox)', (main.match(/contextIsolation: true/g) || []).length >= 2 && (main.match(/nodeIntegration: false/g) || []).length >= 2 && (main.match(/sandbox: true/g) || []).length >= 2);
  ok('exportacao exclui segredos conhecidos', exporter.includes('SECRET_FILE') && exporter.includes('id_(rsa') && exporter.includes('credentials') && exporter.includes('.env'));
  ok('git-file-at valida o hash antes de executar', main.includes('[0-9a-f]{7,40}'));
  ok('instalacao de extensoes protege contra path traversal', fs.readFileSync(path.join(__dirname, '..', 'core', 'extensions.js'), 'utf8').includes("rel.includes('..')"));
  ok('build apara locales para en-US e pt-BR e LEIA-ME Muse Studio V', build.includes("pt-BR.pak") && build.includes('Muse Studio V'));
  ok('miniaturas: processo principal devolve thumbAbs (captura ou imagem do projeto)', main.includes('thumbAbs') && main.includes('listCaptures'));
  ok('miniaturas: cartao da Home mostra a imagem quando existe', app.includes('proj-thumb') && app.includes('x.thumbAbs'));
  ok('polimento: foco visivel e cartoes com elevacao', fs.readFileSync(path.join(__dirname, '..', 'renderer', 'style.css'), 'utf8').includes(':focus-visible'));
  const tools = fs.readFileSync(path.join(__dirname, '..', 'core', 'tools.js'), 'utf8');
  ok('ferramentas GUI nunca sao executadas para sondar versao (bug do Paint/version.png)', tools.includes("id: 'paint', name: 'Paint', cli: false") && tools.includes('c.cli ? await version(exe)') && tools.includes('windowsHide: true'));
  ok('titulo da janela com projeto aberto diz Muse Studio V', app.includes("document.title = 'Muse Studio V"));
  console.log('\nRESULTADO A9: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})();
