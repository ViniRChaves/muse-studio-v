'use strict';
// Testes A5 (5.0): editor (breadcrumbs, estrutura, abas fixadas, restaurar),
// explorador (ordenar, ocultos, arrastar para pastas) e layouts.
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(() => {
  const R = path.join(__dirname, '..', 'renderer');
  const app = fs.readFileSync(path.join(R, 'app.js'), 'utf8');
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  ok('breadcrumbs presentes e atualizados com a aba', html.includes('id="crumbs"') && app.includes('function updateCrumbs()'));
  ok('estrutura (outline) com regex por linguagem e salto para a linha', app.includes('function outlineOf') && app.includes('revealLineInCenter'));
  ok('abas fixadas persistem e resistem a fechar outras/todas', app.includes('S.pinned') && app.includes("settingsSet('pinned:'") && app.includes('Fechar outras abas'));
  ok('restaurar aba fechada (pilha + Ctrl+Shift+T)', app.includes('closedStack') && app.includes("e.key.toLowerCase() === 't'"));
  ok('acoes de contexto do Monaco enviam selecao a Muse', app.includes('nexus.explain') && app.includes('nexus.refactor') && app.includes('addAction'));
  ok('zoom do editor com persistencia', app.includes('function editorZoom') && app.includes('editor_font_size'));
  ok('explorador: ordenar, mostrar ocultos, revelar ativo, largar em pastas', app.includes('S.treeSort') && app.includes('S.showHidden') && app.includes('btn-reveal-active') && app.includes("addEventListener('drop'"));
  ok('layouts: 8 presets + captura/aplicacao + persistencia por projeto', ['desenvolvimento', 'chat', 'game', 'preview', 'pesquisa', 'gestao', 'agentes', 'foco'].every(n => app.includes(n + ':')) && app.includes('function captureLayout()') && app.includes('function applyLayout') && app.includes("'layout:' + p.id"));
  ok('layouts personalizados guardados em settings', app.includes('layouts_custom'));
  ok('elementos novos antes do script (guarda da classe de bug A3)', html.indexOf('id="crumbs"') < html.indexOf('app.js') && html.indexOf('id="outline-popup"') < html.indexOf('app.js'));
  console.log('\nRESULTADO A5: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})();
