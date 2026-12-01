'use strict';
// Testes M3 (NEXUS): Context Engine FTS5 incremental, sensiveis excluidos,
// memoria estruturada e contexto EFETIVAMENTE montado para as tarefas.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m3-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(path.join(proj, 'src'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'src', 'motor.js'), 'function calcularPontuacao(jogador) { return jogador.vidas * 100; } // regra de pontuacao');
  fs.writeFileSync(path.join(proj, 'src', 'ui.js'), 'const corPrincipal = "roxo"; function desenharMenu() {}');
  fs.writeFileSync(path.join(proj, '.env'), 'SEGREDO_TOKEN=nao-indexar-12345');
  fs.writeFileSync(path.join(proj, 'AGENTS.md'), 'Convencao do projeto: funcoes puras e testes sempre.');
  fs.writeFileSync(path.join(proj, 'notas.md'), 'A pontuacao maxima por nivel e 9000.');
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const p = db.addProject('proj', proj);
  const E = require('../core/context-engine');
  const st1 = E.indexProject(db.raw, p);
  ok('indice: ficheiros de texto indexados', st1.indexed >= 3 && st1.fts === true);
  ok('indice: .env contado como sensivel e nao indexado', st1.sensitiveSkipped >= 1);
  const hits = E.searchFiles(db.raw, p.id, 'como funciona a pontuacao do jogador');
  ok('busca FTS5: encontra motor.js por "pontuacao"', hits.some(h => h.rel === 'src/motor.js'));
  ok('busca FTS5: segredo do .env nunca aparece', !JSON.stringify(E.searchFiles(db.raw, p.id, 'nao-indexar-12345 segredo token')).includes('nao-indexar'));
  const st2 = E.indexProject(db.raw, p);
  ok('indice incremental: sem alteracoes, 0 atualizados', st2.updated === 0 && st2.indexed === 0);
  fs.writeFileSync(path.join(proj, 'src', 'ui.js'), 'const corPrincipal = "verde"; const temaEscuro = true;');
  const st3 = E.indexProject(db.raw, p);
  ok('indice incremental: 1 ficheiro alterado = 1 atualizado', st3.updated === 1);
  ok('busca apos alteracao: encontra "verde" em ui.js', E.searchFiles(db.raw, p.id, 'cor verde tema').some(h => h.rel === 'src/ui.js'));
  fs.rmSync(path.join(proj, 'notas.md'));
  const st4 = E.indexProject(db.raw, p);
  ok('indice incremental: ficheiro apagado removido do indice', st4.removed === 1 && !E.searchFiles(db.raw, p.id, 'pontuacao maxima nivel').some(h => h.rel === 'notas.md'));
  // memoria estruturada + cenario I: decisao registada e recuperada numa "nova sessao"
  const m = E.addMemory(db.raw, p.id, 'decisao', 'Motor de jogo', 'Usar Canvas 2D puro, sem bibliotecas externas, decisao de 2026.');
  ok('memoria: registar devolve id', !!m.id);
  E.addMemory(db.raw, p.id, 'convencao', '', 'Nomes de funcoes em portugues.');
  ok('memoria: listar por projeto', E.listMemory(db.raw, p.id).length === 2);
  const pack = E.buildTaskContext(db.raw, p, 'explica a pontuacao do jogador');
  ok('contexto da tarefa: inclui a decisao registada (cenario I)', pack.text.includes('Canvas 2D puro'));
  ok('contexto da tarefa: inclui AGENTS.md', pack.text.includes('funcoes puras'));
  ok('contexto da tarefa: inclui ficheiro relevante com excerto', pack.text.includes('motor.js') && pack.stats.files >= 1);
  ok('contexto da tarefa: estatisticas coerentes', pack.stats.memories === 2 && pack.stats.chars > 0 && pack.stats.chars <= E.CONTEXT_BUDGET + 60);
  const upd = E.updateMemory(db.raw, m.id, 'Motor de jogo', 'Usar Canvas 2D puro e WebAudio.');
  ok('memoria: editar atualiza o corpo', upd.body.includes('WebAudio'));
  E.deleteMemory(db.raw, m.id);
  ok('memoria: apagar remove', E.listMemory(db.raw, p.id).length === 1 && !E.buildTaskContext(db.raw, p, 'motor').text.includes('WebAudio'));
  // orcamento explicito: memoria gigante nao rebenta o contexto
  E.addMemory(db.raw, p.id, 'nota', 'Grande', 'Z'.repeat(40000));
  const pack2 = E.buildTaskContext(db.raw, p, 'pontuacao');
  ok('contexto: orcamento respeitado com omissoes contadas', pack2.stats.chars <= E.CONTEXT_BUDGET + 60 && pack2.stats.omitted >= 1);
  db.close();
  console.log('\nRESULTADO M3: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M3', e); process.exit(2); });
