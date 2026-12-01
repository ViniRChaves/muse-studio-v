'use strict';
// Testes A2 (5.0): modelos de projeto reais, criacao segura, duplicacao.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const T = require('../core/templates'); const W = require('../core/workspace');
  const list = T.listTemplates();
  ok('pelo menos 10 modelos reais', list.length >= 10 && list.every(t => t.id && t.name && t.desc));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a2-'));
  const site = T.createFromTemplate(tmp, 'Meu Site', 'site-html', { description: 'teste' });
  ok('site-html cria ficheiros completos', ['index.html', 'style.css', 'app.js', 'README.md'].every(f => fs.existsSync(path.join(site.dir, f))) && fs.readFileSync(path.join(site.dir, 'index.html'), 'utf8').includes('Meu Site'));
  const api = T.createFromTemplate(tmp, 'api1', 'node-api', {});
  const srv = fs.readFileSync(path.join(api.dir, 'server.js'), 'utf8');
  ok('node-api tem servidor HTTP real com health', srv.includes("createServer") && srv.includes('/api/health'));
  const game = T.createFromTemplate(tmp, 'jogo1', 'jogo-html5', {});
  ok('jogo-html5 tem loop com requestAnimationFrame', fs.readFileSync(path.join(game.dir, 'game.js'), 'utf8').includes('requestAnimationFrame'));
  let refused = false; try { T.createFromTemplate(tmp, 'Meu Site', 'site-html', {}); } catch (e) { refused = true; }
  ok('recusa sobrescrever pasta existente', refused);
  let badName = false; try { T.sanitizeName('..'); } catch (e) { badName = true; }
  ok('nome invalido recusado', badName && T.sanitizeName('a/b:c') === 'a-b-c');
  fs.mkdirSync(path.join(site.dir, 'node_modules', 'x'), { recursive: true }); fs.writeFileSync(path.join(site.dir, 'node_modules', 'x', 'big.js'), 'x');
  const dup = W.duplicateProject(site.dir, path.join(tmp, 'copia'));
  ok('duplicacao copia ficheiros e exclui node_modules', dup.files >= 4 && !fs.existsSync(path.join(tmp, 'copia', 'node_modules')) && fs.existsSync(path.join(tmp, 'copia', 'index.html')));
  let inside = false; try { W.duplicateProject(site.dir, path.join(site.dir, 'dentro')); } catch (e) { inside = true; }
  ok('duplicacao recusa destino dentro da origem', inside);
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  ok('main expoe criador/duplicar/excluir/verificacoes/importar git', ['studio:templates-list', 'studio:project-create-template', 'studio:project-duplicate', 'studio:project-delete-disk', 'studio:project-close-checks', 'studio:project-import-git'].every(h => main.includes(h)));
  ok('exclusao fisica vai para a Lixeira com guarda de caminho', main.includes('shell.trashItem(pth)') && main.includes('Caminho recusado'));
  ok('renderer tem Creator e fluxo com a Muse', app.includes('async function openCreator()') && app.includes('projectCreateTemplate') && app.includes('Criar projeto com a Muse') === false && app.includes('withClaude'));
  console.log('\nRESULTADO A2: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO A2', e); process.exit(2); });
