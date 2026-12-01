'use strict';
// Testes A1 (5.0): meta de projetos (favorito/arquivado/etiquetas/ultima
// abertura), barra de menus completa e Home 2.0.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a1-'));
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', path.join(tmp, 'proj'));
  const cols = db.raw.prepare('PRAGMA table_info(projects)').all().map(c => c.name);
  ok('projetos ganham colunas favorite/archived/tags/last_opened (aditivo)', ['favorite', 'archived', 'tags', 'last_opened'].every(c => cols.includes(c)));
  const m1 = db.setProjectMeta(p.id, { favorite: true, tags: 'jogo, ativo' });
  ok('meta: favorito e etiquetas gravados', m1.favorite === 1 && m1.tags === 'jogo, ativo');
  const m2 = db.setProjectMeta(p.id, { archived: true });
  ok('meta: arquivar preserva o resto', m2.archived === 1 && m2.favorite === 1 && m2.tags === 'jogo, ativo');
  db.touchProject(p.id);
  const after = db.listProjects().find(x => x.id === p.id);
  ok('touch regista ultima abertura', typeof after.last_opened === 'string' && after.last_opened.length >= 10);
  db.close();
  const R = path.join(__dirname, '..', 'renderer');
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(R, 'app.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  ok('menubar existe no cabecalho e botao Home permanente', html.includes('id="menubar"') && html.includes('id="btn-home"'));
  ok('menus: 7 menus definidos com itens reais', ['Arquivo', 'Editar', 'Exibir', 'Projeto', 'Agentes', 'Ferramentas', 'Ajuda'].every(l => app.includes("label: '" + l + "'")) && app.includes('function menuEnabled'));
  ok('menus respeitam contexto (needs project/tab)', app.includes("needs: 'project'") && app.includes("needs: 'tab'"));
  ok('fechar projeto com protecao de nao guardados (goHome)', app.includes('async function goHome()') && app.includes('rascunho recuperável'));
  ok('Home 2.0: pesquisa, ordenacao, favoritos, arquivados, tarefas ativas', app.includes('projectsHome') && app.includes('homeState') && main.includes("studio:projects-home"));
  ok('main expoe meta/janela/sair/info da app', ['studio:project-meta', 'studio:new-window', 'studio:app-quit', 'studio:app-info'].every(h => main.includes(h)));
  console.log('\nRESULTADO A1: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO A1', e); process.exit(2); });
