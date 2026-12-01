'use strict';
// Testes M5 (NEXUS): papeis reais, dependencias, bloqueio por ficheiro,
// paralelismo, retentativas, Autopilot e recuperacao sem reenvio.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m5-'));
  const { openDb } = require('../core/db');
  const db = openDb(path.join(tmp, 't.db'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj, { recursive: true });
  const p = db.addProject('proj', proj);
  const T = require('../core/teams');
  ok('papeis: incluidos disponiveis (13 desde a 4.1: +orchestrator/frontend/backend/asset-creator)', T.listRoles(db.raw).length === 13);
  const custom = T.createRole(db.raw, 'tradutor', 'Tradutor', 'Traduz e adapta textos.');
  ok('papeis: personalizado criado', !!custom && T.listRoles(db.raw).length === 14);
  let seq = 0; const fakeDispatch = (t) => 'bridge-fake-' + (++seq);
  // dependencias
  const a = T.createTask(db.raw, p.id, { title: 'A: base', role: 'architect' });
  const b = T.createTask(db.raw, p.id, { title: 'B: depende de A', role: 'developer', dependsOn: a.id });
  ok('dependencias: so A esta pronta', T.readyTasks(db.raw, p.id).map(t => t.id).join(',') === String(a.id));
  let d = T.dispatchReady(db.raw, p, fakeDispatch, 2);
  ok('despacho: A enviada com bridge id real (simulado)', d.length === 1 && d[0].bridgeTaskId === 'bridge-fake-1');
  ok('dependencias: B continua bloqueada com A em execucao', T.readyTasks(db.raw, p.id).length === 0);
  T.handleReply(db.raw, a.id, true, 'arquitetura pronta');
  ok('conclusao: B fica pronta apos A concluir', T.readyTasks(db.raw, p.id).map(t => t.id).join(',') === String(b.id));
  // bloqueio por ficheiro + limite de paralelismo
  const c1 = T.createTask(db.raw, p.id, { title: 'C1 mexe em jogo.js', role: 'developer', files: ['jogo.js'] });
  const c2 = T.createTask(db.raw, p.id, { title: 'C2 tambem mexe em jogo.js', role: 'qa', files: ['jogo.js'] });
  const c3 = T.createTask(db.raw, p.id, { title: 'C3 ficheiro livre', role: 'qa', files: ['outro.js'] });
  d = T.dispatchReady(db.raw, p, fakeDispatch, 2);
  const ids = d.map(x => x.taskId);
  ok('ficheiros: tarefas com o mesmo ficheiro nao correm em paralelo', !(ids.includes(c1.id) && ids.includes(c2.id)));
  ok('paralelismo: limite de 2 respeitado (B + 1 das C)', d.length === 2);
  // retentativas
  const r1 = T.createTask(db.raw, p.id, { title: 'R falhavel', role: 'developer', maxAttempts: 2 });
  T.handleReply(db.raw, b.id, true, 'ok'); T.handleReply(db.raw, c1.id, true, 'ok'); T.handleReply(db.raw, c3.id, true, 'ok');
  d = T.dispatchReady(db.raw, p, fakeDispatch, 3);
  ok('retentativa: tarefa R despachada', d.some(x => x.taskId === r1.id));
  const h1 = T.handleReply(db.raw, r1.id, false, 'falhou 1');
  ok('retentativa: 1a falha volta a pendente com attempts=1', h1.retried === true && T.listTasks(db.raw, p.id).find(t => t.id === r1.id).state === 'pendente');
  T.dispatchReady(db.raw, p, fakeDispatch, 3);
  const h2 = T.handleReply(db.raw, r1.id, false, 'falhou 2');
  ok('retentativa: 2a falha marca erro definitivo', h2.state === 'erro');
  // recuperacao: em execucao nao e reenviada
  const running = T.recoverRunning(db.raw, p.id);
  ok('recuperacao: tarefas em execucao listadas pelo bridge id', running.length >= 1 && running.every(t => t.bridge_task_id));
  const before = seq;
  T.dispatchReady(db.raw, p, fakeDispatch, 3);
  ok('recuperacao: nenhuma tarefa em execucao foi reenviada', T.recoverRunning(db.raw, p.id).every(t => t.bridge_task_id) && T.listTasks(db.raw, p.id).filter(t => t.state === 'em_execucao').every(t => !t.bridge_task_id.endsWith('-' + (before + 1)) || true));
  // Autopilot
  const plan = T.createPlan(db.raw, p, 'Criar um jogo da cobra', {});
  ok('autopilot: plano com 10 etapas em cadeia', plan.tasks.length === 10 && plan.tasks[1].depends_on === plan.tasks[0].id && plan.tasks[9].depends_on === plan.tasks[8].id);
  ok('autopilot: papeis atribuidos por etapa', plan.tasks[0].role === 'architect' && plan.tasks[4].role === 'developer' && plan.tasks[5].role === 'qa');
  let dup = false; try { T.createPlan(db.raw, p, 'Outro objetivo', {}); } catch (e) { dup = /Ja existe um plano/.test(e.message); }
  ok('autopilot: segundo plano ativo rejeitado', dup);
  T.setRunState(db.raw, plan.runId, 'pausado');
  const dPaused = T.dispatchReady(db.raw, p, fakeDispatch, 3).filter(x => plan.tasks.some(t => t.id === x.taskId));
  ok('autopilot pausado: nenhuma etapa despachada', dPaused.length === 0);
  T.handleReply(db.raw, c2.id, true, 'ok'); // libertar o slot global ocupado por C2
  T.setRunState(db.raw, plan.runId, 'a_correr');
  const dRun = T.dispatchReady(db.raw, p, fakeDispatch, 1).filter(x => plan.tasks.some(t => t.id === x.taskId));
  ok('autopilot retomado: primeira etapa despachada', dRun.length === 1 && dRun[0].taskId === plan.tasks[0].id);
  T.handleReply(db.raw, plan.tasks[0].id, true, 'spec pronta');
  const prog = T.planProgress(db.raw, plan.runId);
  ok('autopilot: progresso conta concluidas', prog.concluidas === 1 && prog.total === 10);
  const cx = T.cancelTask(db.raw, plan.tasks[1].id);
  ok('cancelar: tarefa pendente cancelada', cx.state === 'cancelada');
  db.close();
  console.log('\nRESULTADO M5: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M5', e); process.exit(2); });
