'use strict';
// Testes QA1 (POLISH & RELIABILITY 6.2.1): regressao BUG-004/009/011.
//  - vendor gerado a partir de dependencias fixadas (nunca binarios manuais)
//  - guarda do terminal grafico antes de abrir a sessao PTY
//  - teardown de sessoes no encerramento (before-quit + will-quit)
//  - ptyClose encerra a arvore do shell no Windows (pid da propria sessao)
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const SRC = path.join(__dirname, '..');
  const pkg = JSON.parse(fs.readFileSync(path.join(SRC, 'package.json'), 'utf8'));
  const dev = pkg.devDependencies || {};
  ok('monaco-editor fixado com versao exata', /^\d+\.\d+\.\d+$/.test(dev['monaco-editor'] || ''));
  ok('@xterm/xterm fixado com versao exata', /^\d+\.\d+\.\d+$/.test(dev['@xterm/xterm'] || ''));
  ok('@xterm/addon-fit fixado com versao exata', /^\d+\.\d+\.\d+$/.test(dev['@xterm/addon-fit'] || ''));
  ok('postinstall gera o vendor', (pkg.scripts || {}).postinstall === 'node tools/gen-vendor.js');
  ok('tools/gen-vendor.js existe', fs.existsSync(path.join(SRC, 'tools', 'gen-vendor.js')));
  if (fs.existsSync(path.join(SRC, 'node_modules', 'monaco-editor'))) {
    const V = path.join(SRC, 'renderer', 'vendor');
    for (const rel of ['monaco/vs/loader.js', 'monaco/vs/editor/editor.main.js', 'monaco/vs/editor/editor.main.css', 'monaco/LICENSE', 'xterm/xterm.js', 'xterm/xterm.css', 'xterm/addon-fit.js', 'xterm/LICENSE']) {
      ok('vendor gerado contem ' + rel, fs.existsSync(path.join(V, rel)));
    }
  }
  const term = require('../core/term');
  ok('term exporta ptyCloseAll', typeof term.ptyCloseAll === 'function');
  ok('term exporta closeAll', typeof term.closeAll === 'function');
  const termSrc = fs.readFileSync(path.join(SRC, 'core', 'term.js'), 'utf8');
  ok('ptyClose mata a arvore do proprio shell no Windows (taskkill por pid)', /taskkill/.test(termSrc) && /r\.pty\.pid/.test(termSrc));
  const s = term.createSession({ cwd: SRC, onData: () => {}, onExit: () => {} });
  ok('sessao de linha criada e listada', term.list().some(r => r.id === s.id));
  term.closeAll();
  ok('closeAll esvazia o registo de sessoes', term.list().length === 0);
  term.ptyCloseAll();
  ok('ptyCloseAll sem sessoes nao rebenta e lista vazia', term.ptyList().length === 0);
  const main = fs.readFileSync(path.join(SRC, 'main.js'), 'utf8');
  const bq = main.indexOf("app.on('before-quit'");
  ok('main regista before-quit', bq >= 0);
  ok('before-quit encerra PTYs e sessoes', bq >= 0 && main.slice(bq, bq + 400).includes('ptyCloseAll') && main.slice(bq, bq + 400).includes('closeAll'));
  ok('will-quit mantem fecho da DB como backstop', main.includes("app.on('will-quit'") && main.includes('db.close()'));
  const app = fs.readFileSync(path.join(SRC, 'renderer', 'app.js'), 'utf8');
  const fnStart = app.indexOf('async function newPtyTerm()');
  const fnBody = app.slice(fnStart, fnStart + 2600);
  const guardIdx = fnBody.indexOf('typeof window.Terminal');
  const openIdx = fnBody.indexOf('termPtyOpen');
  ok('newPtyTerm verifica o xterm ANTES de abrir a sessao', guardIdx >= 0 && openIdx >= 0 && guardIdx < openIdx);
  ok('falha de montagem fecha a sessao criada (termPtyClose no catch)', fnBody.includes('termPtyClose(t.sid)'));
  ok('falha de montagem remove a aba orfa', fnBody.includes('S.terms = S.terms.filter'));
  // BUG-005: editor de emergencia ativa em QUALQUER caminho de falha
  ok('activateEmergencyEditor existe', app.includes('function activateEmergencyEditor('));
  ok('catch do initMonaco ativa o editor de emergencia', app.includes('catch (e) { activateEmergencyEditor('));
  ok('require AMD tem callback de erro para o editor de emergencia', app.includes("}, (err) => { activateEmergencyEditor("));
  ok('timeout de 7s ativa o editor de emergencia', app.includes("if (monacoState === 'loading') activateEmergencyEditor("));
  ok('botao de retry do Monaco ligado', app.includes("$('#ed-retry').addEventListener('click'"));
  const html = fs.readFileSync(path.join(SRC, 'renderer', 'index.html'), 'utf8');
  ok('index.html contem a barra do editor de emergencia', html.includes('id="ed-error"') && html.includes('id="ed-retry"'));
  console.log('QA1: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (fail) { console.log('FALHAS:', failures.join(' | ')); process.exit(1); }
})().catch(e => { console.error('QA1 ERRO', e); process.exit(1); });
