'use strict';
/* MUSE STUDIO V — marco V3: Home Welcome + lista compacta de projetos */
const fs = require('fs'); const path = require('path');
const R = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(R, 'renderer', 'index.html'), 'utf8');
const js = fs.readFileSync(path.join(R, 'renderer', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'renderer', 'style.css'), 'utf8');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
ok('Home: "Welcome to Muse Studio V" + slogan', html.includes('Welcome to Muse Studio V') && html.includes('Develop without limits.'));
ok('Home: regioes Comecar/Projetos recentes/Atividade/Recursos', ['Começar', 'Projetos recentes', 'Atividade', 'Recursos'].every(t => html.includes(t)));
ok('Home: ids funcionais preservados', ['home-search', 'home-sort', 'home-view', 'btn-open-folder', 'btn-new-proj', 'btn-import-git', 'recent-list', 'home-tasks', 'welcome-bridge', 'btn-wdiag'].every(id => html.includes('id="' + id + '"')));
ok('Home: sem grelha de cartoes .wcard/.wgrid', !html.includes('wcard') && !html.includes('wgrid'));
ok('lista compacta e o modo padrao (grid:false)', js.includes("grid: false"));
ok('template de linha compacta (proj-row) com nome/caminho/tecnologia/atividade', js.includes('proj-row') && js.includes('row-path') && js.includes('row-tech') && js.includes('row-act'));
ok('acoes destrutivas so no menu de contexto (projMenu)', js.includes('function projMenu') && js.includes('Excluir do disco…') && js.includes('Remover dos recentes…'));
ok('linha abre com clique e menu com botao/clique-direito', js.includes("querySelectorAll('.proj-row')") && js.includes('contextmenu') && js.includes('[data-menu]'));
ok('Recursos ligados (tour/atalhos/manual/centro via menus Ajuda)', js.includes('btn-w-tour') && js.includes('ajudaItem') && js.includes('btn-w-center'));
ok('CSS: linhas com divisoria e hover por tokens, cartoes sem sombra', css.includes('.proj-row') && css.includes('border-bottom: 1px solid var(--border-subtle)') && css.includes('.proj-card { background: var(--bg-widget); border: 1px solid var(--border); box-shadow: none;'));
console.log('\nRESULTADO V3: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
process.exit(fail ? 1 : 0);
