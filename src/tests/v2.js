'use strict';
/* MUSE STUDIO V — marco V2: workbench (titulo, menus, Activity Bar, status bar) */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
const main = fs.readFileSync(path.join(R, 'main.js'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('tokens.css ligado no index', html.includes('href="tokens.css"'));
ok('activity bar com os 12 destinos', ['home', 'files', 'search', 'git', 'agent', 'teams', 'skills', 'game', 'auto', 'tests', 'settings', 'help'].every(k => html.includes('data-act="' + k + '"')));
ok('activity bar tem indicador de ponte (ab-bridge)', html.includes('id="ab-bridge"'));
ok('barra de status com itens reais (ponte/projeto/cursor/linguagem/tarefas)', ['sb-bridge', 'sb-project', 'sb-cursor', 'sb-lang', 'sb-tasks'].every(id => html.includes('id="' + id + '"')));
ok('modos de layout vivem na barra de status', html.indexOf('id="statusbar"') < html.indexOf('id="layout-modes"'));
ok('command center com Ctrl+K no cabecalho', html.includes('class="cmd-center"') && html.includes('Ctrl+K'));
ok('boot com simbolo V e slogan, sem mascote', html.includes('Develop without limits.') && !html.includes('🦡') && !html.includes('🔔'));
const labels = [...js.matchAll(/\{ label: '([A-Za-z]+)', items:/g)].map(m => m[1]);
ok('9 menus declarados na ordem (Arquivo..Ajuda, com Terminal e Exportar)', JSON.stringify(labels) === JSON.stringify(['Arquivo', 'Editar', 'Exibir', 'Projeto', 'Agentes', 'Terminal', 'Ferramentas', 'Exportar', 'Ajuda']));
ok('sem splice de menu Exportar (declarado na matriz)', !js.includes("MENUS.splice(6, 0, { label: 'Exportar'"));
ok('menu Terminal com acoes reais (novo/limpar/foco)', js.includes("id: 'term-new'") && js.includes("id: 'term-clear'") && js.includes("id: 'term-focus'"));
ok('Salvar como implementado no menu Arquivo', js.includes("id: 'save-as'"));
ok('activity bar ligada (sync + cliques) e status via pollLoop', js.includes('function syncActivityBar') && js.includes("$('#sb-bridge')") && js.includes("$('#ab-bridge')"));
ok('cursor e linguagem do Monaco alimentam a barra de status', js.includes('onDidChangeCursorPosition') && js.includes("$('#sb-lang')"));
ok('main usa brand.js como fonte do titulo', main.includes("require('./core/brand')") && (main.match(/BRAND\.title/g) || []).length >= 2);
ok('CSS: activity bar 48px com indicador de selecao em acento', css.includes('#activitybar') && css.includes('button.on::before') && css.includes('var(--accent)'));
ok('CSS: layout desconta titulo+menus+status (91px)', css.includes('calc(100vh - 91px)'));
console.log('\nRESULTADO V2: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
