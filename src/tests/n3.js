'use strict';
// Testes N3 (4.1): novos papeis, overrides de papeis incluidos, relatorio de
// contribuicoes, reatribuicao e worktrees Git REAIS (repo temporario).
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n3-'));
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const projDir = path.join(tmp, 'proj'); fs.mkdirSync(projDir, { recursive: true });
  const p = db.addProject('proj', projDir);
  const T = require('../core/teams');
  const roles = T.listRoles(db.raw);
  ok('papeis: 13 papeis (9 antigos + orchestrator/frontend/backend/asset-creator)', roles.length === 13 && ['orchestrator', 'frontend', 'backend', 'asset-creator'].every(r => roles.some(x => x.id === r)));
  T.createRole(db.raw, 'developer', 'Developer', 'INSTRUCOES PERSONALIZADAS DO UTILIZADOR');
  const dev = T.getRole(db.raw, 'developer');
  ok('papeis: override de papel incluido aplica-se sem duplicar', dev.instructions.includes('PERSONALIZADAS') && T.listRoles(db.raw).filter(r => r.id === 'developer').length === 1);
  const t1 = T.createTask(db.raw, p.id, { title: 'A', role: 'developer' });
  T.handleReply(db.raw, (T.dispatchReady(db.raw, p, t => 'bt-' + t.id, 1), T.listTasks(db.raw, p.id).find(x => x.id === t1.id).id), true, 'feito');
  const rep = T.teamReport(db.raw, p.id);
  ok('relatorio: contribuicoes por papel', rep.developer && rep.developer.concluidas === 1 && rep.developer.total === 1);
  const t2 = T.createTask(db.raw, p.id, { title: 'B', role: 'developer' });
  const re = T.reassignTask(db.raw, t2.id, 'qa');
  ok('reatribuicao: tarefa pendente muda de papel', re.role === 'qa' && re.state === 'pendente');
  let reErr = false; try { T.reassignTask(db.raw, t2.id, 'papel-fantasma'); } catch (e) { reErr = true; }
  ok('reatribuicao: papel inexistente rejeitado', reErr);
  db.close();
  // worktrees reais
  const W = require('../core/worktrees');
  const repo = path.join(tmp, 'repo'); fs.mkdirSync(repo);
  const g = (args, cwd) => execFileSync('git', args, { cwd: cwd || repo, encoding: 'utf8' });
  g(['init', '-b', 'main']); g(['config', 'user.email', 't@t']); g(['config', 'user.name', 'T']);
  fs.writeFileSync(path.join(repo, 'base.txt'), 'base'); g(['add', '.']); g(['commit', '-m', 'init']);
  ok('worktree: repo detetado', await W.isGitRepo(repo));
  const wt = await W.createWorktree(repo, 42);
  ok('worktree: criada em .nexus-worktrees/task-42', wt.ok && fs.existsSync(path.join(wt.dir, 'base.txt')));
  fs.writeFileSync(path.join(wt.dir, 'novo.txt'), 'conteudo da tarefa');
  g(['add', '.'], wt.dir); g(['commit', '-m', 'trabalho da tarefa'], wt.dir);
  const mg = await W.mergeWorktree(repo, 42);
  ok('worktree: merge integra o ficheiro na arvore principal', mg.ok && fs.existsSync(path.join(repo, 'novo.txt')));
  const rm = await W.removeWorktree(repo, 42, true);
  ok('worktree: remocao limpa', rm.ok && !fs.existsSync(wt.dir));
  const notRepo = path.join(tmp, 'plain'); fs.mkdirSync(notRepo);
  const wt2 = await W.createWorktree(notRepo, 1);
  ok('worktree: projeto sem Git devolve razao declarada (sem simular)', wt2.ok === false && /Git/.test(wt2.reason));
  console.log('\nRESULTADO N3: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N3', e); process.exit(2); });
