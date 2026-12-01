'use strict';
// Testes A4 (5.0): Long Task Engine com ponte falsa — avanco por etapas,
// nunca reenviar etapa em execucao, resumo transportado, bloqueio apos
// tentativas, conclusao. Pastas de sessoes e UI do Centro de Tarefas.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const { openDb } = require('../core/db'); const LT = require('../core/longtasks');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a4-'));
  const db = openDb(path.join(tmp, 't.db'));
  const pr = db.addProject('p', path.join(tmp, 'p')); const sess = db.ensureSession(pr.id, 'principal', 'Principal');
  db.setSessionFolder(sess.id, 'Funcionalidades');
  ok('pasta de sessao gravada', db.listSessions(pr.id)[0].folder === 'Funcionalidades');
  let sent = 0; const states = new Map(); const replies = new Map();
  const bridge = { sendTask: (t) => { sent++; const id = 'bt-' + sent; states.set(id, 'working'); return { id }; }, taskStatus: (id) => states.has(id) ? { taskId: id, state: states.get(id) } : null, tasksHistory: () => [...states.entries()].map(([id, state]) => ({ taskId: id, state })), getReply: (id) => ({ reply: replies.get(id) || 'feito' }), cancelTask: () => true };
  const engine = LT.createEngine({ db, bridge, contextFor: () => 'CTX', onEvent: () => {} });
  const task = db.createLongTask({ project_id: pr.id, session_id: sess.id, project_key: 'proj-' + pr.id + '-principal', title: 'Grande', plan: JSON.stringify({ steps: [{ title: 'E1', prompt: 'faz 1', state: 'pendente', attempts: 0 }, { title: 'E2', prompt: 'faz 2', state: 'pendente', attempts: 0 }] }), max_attempts: 1 });
  await engine.tick();
  let cur = db.getLongTask(task.id); let plan = JSON.parse(cur.plan);
  ok('etapa 1 enviada e em curso', sent === 1 && plan.steps[0].state === 'em_curso' && !!cur.current_task_id);
  await engine.tick();
  ok('etapa em execucao NAO e reenviada', sent === 1);
  states.set(cur.current_task_id, 'done'); replies.set(cur.current_task_id, 'E1 concluida com ficheiro x.js');
  await engine.tick();
  cur = db.getLongTask(task.id); plan = JSON.parse(cur.plan);
  ok('etapa 1 feita, resumo guarda o resultado', plan.steps[0].state === 'feita' && cur.summary.includes('x.js'));
  await engine.tick();
  cur = db.getLongTask(task.id); plan = JSON.parse(cur.plan);
  ok('etapa 2 enviada no turno seguinte', sent === 2 && plan.steps[1].state === 'em_curso');
  states.set(cur.current_task_id, 'done'); replies.set(cur.current_task_id, 'E2 ok');
  await engine.tick();
  cur = db.getLongTask(task.id);
  ok('tarefa concluida apos a ultima etapa', cur.state === 'concluida' && cur.step_idx === 2);
  // Falhas: max_attempts 1 -> erro, retry, erro -> bloqueada
  const t2 = db.createLongTask({ project_id: pr.id, session_id: sess.id, project_key: 'proj-' + pr.id + '-principal', title: 'Fragil', plan: JSON.stringify({ steps: [{ title: 'F1', prompt: 'x', state: 'pendente', attempts: 0 }] }), max_attempts: 1 });
  await engine.tick(); let c2 = db.getLongTask(t2.id); states.set(c2.current_task_id, 'error');
  await engine.tick(); c2 = db.getLongTask(t2.id);
  ok('erro devolve a etapa a pendente para nova tentativa', JSON.parse(c2.plan).steps[0].state === 'pendente' && c2.state === 'ativa');
  await engine.tick(); c2 = db.getLongTask(t2.id); states.set(c2.current_task_id, 'error');
  await engine.tick(); c2 = db.getLongTask(t2.id);
  ok('segundo erro esgota tentativas e bloqueia', c2.state === 'bloqueada');
  db.updateLongTask(t2.id, { state: 'pausada' });
  const before = sent; await engine.tick();
  ok('tarefa pausada nao envia', sent === before);
  db.close();
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  ok('Centro de Tarefas + motor ligados no processo principal', main.includes('longEngine') && main.includes("studio:tasks-global") && app.includes('async function openTaskCenter'));
  ok('chat 3.0: sugestoes, comandos / e tela inteira', app.includes('function renderSuggestions') && app.includes('const SLASH') && app.includes('chat-full'));
  console.log('\nRESULTADO A4: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO A4', e); process.exit(2); });
