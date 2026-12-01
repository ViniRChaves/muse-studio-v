'use strict';
// NEXUS Agent Teams + Autopilot (M5).
// Cada papel corresponde a uma SESSAO Muse REAL e independente: o Studio ja
// cria uma sessao remota distinta por chave de sessao (proj-<id>-<chave> na
// ponte); os papeis usam a chave role-<papel>. Nao ha agentes ficticios: uma
// tarefa so esta "em execucao" quando existe um bridge_task_id real.
// Coordenacao de arquivos: tarefas declaram os arquivos que vao tocar; o
// coordenador nao despacha em paralelo tarefas com arquivos sobrepostos.
const ROLES = {
  orchestrator: { name: 'Orchestrator', instructions: 'Papel: ORQUESTRADOR. Coordenacao geral: decompoe objetivos em tarefas, atribui papeis, acompanha dependencias e bloqueios, e consolida resultados. Nao implementes diretamente o que podes delegar.' },
  frontend: { name: 'Frontend Engineer', instructions: 'Papel: ENGENHEIRO FRONTEND. Interfaces: estrutura, estilos, estados, responsividade e acessibilidade. Entrega HTML/CSS/JS concreto e testado no preview.' },
  backend: { name: 'Backend Engineer', instructions: 'Papel: ENGENHEIRO BACKEND. Servidores, APIs, bases de dados, autenticacao e persistencia, com validacao e tratamento de erros.' },
  'asset-creator': { name: 'Asset Creator', instructions: 'Papel: CRIADOR DE ASSETS. Produz assets reais (sprites, texturas, sons, icones) com as ferramentas disponiveis, organizados e com metadados, prontos a integrar.' },
  architect: { name: 'Architect', instructions: 'Papel: ARQUITETO. Planeia e decide arquitetura: estrutura, interfaces, riscos e criterios de verificacao. Nao implementes alem de esqueletos quando indispensavel.' },
  developer: { name: 'Developer', instructions: 'Papel: DESENVOLVEDOR. Implementa de forma completa e testavel, seguindo as decisoes registadas. Corre os testes disponiveis e corrige falhas.' },
  designer: { name: 'Designer', instructions: 'Papel: DESIGNER. Trata da experiencia e do visual: hierarquia, espacamento, estados, acessibilidade. Entrega CSS/HTML concreto, nao descricoes vagas.' },
  'game-dev': { name: 'Game Developer', instructions: 'Papel: DESENVOLVEDOR DE JOGOS. Mecanicas, loop, fisica simples, niveis e sensacao de jogo. Testa a logica de forma executavel.' },
  'art-director': { name: 'Art Director', instructions: 'Papel: DIRETOR DE ARTE. Define paleta, estilo e produz/organiza assets reais utilizaveis pelo codigo, com metadados.' },
  qa: { name: 'QA Engineer', instructions: 'Papel: QA. Escreve e executa testes, reproduz falhas com evidencias e so aprova o que observou. Nao corrijas alem do necessario para diagnosticar.' },
  security: { name: 'Security Engineer', instructions: 'Papel: REVISO DE SEGURANCA. Procura falhas de seguranca e privacidade por gravidade, com arquivo/linha e correcao sugerida. Nao implementes sem pedido.' },
  researcher: { name: 'Researcher', instructions: 'Papel: INVESTIGADOR. Pesquisa tecnica com fontes verificaveis, distingue facto de inferencia e regista ligacoes.' },
  release: { name: 'Release Engineer', instructions: 'Papel: RELEASE. Build, empacotamento e verificacao da entrega instalada, com relatorio honesto de limitacoes.' }
};
function ensureColumn(db, table, col, ddl) { const cols = db.prepare('PRAGMA table_info(' + table + ')').all().map(c => c.name); if (!cols.includes(col)) db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + ddl); }
function ensureTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS team_roles (id TEXT PRIMARY KEY, name TEXT NOT NULL, instructions TEXT NOT NULL DEFAULT '');
  CREATE TABLE IF NOT EXISTS team_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, run_id INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', role TEXT NOT NULL DEFAULT 'developer', files TEXT NOT NULL DEFAULT '[]', depends_on INTEGER NOT NULL DEFAULT 0, priority INTEGER NOT NULL DEFAULT 0, state TEXT NOT NULL DEFAULT 'pendente', bridge_task_id TEXT NOT NULL DEFAULT '', attempts INTEGER NOT NULL DEFAULT 0, max_attempts INTEGER NOT NULL DEFAULT 1, result TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS autopilot_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, goal TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'a_correr', config TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
  ensureColumn(db, 'team_tasks', 'accept', "accept TEXT NOT NULL DEFAULT ''");
  ensureColumn(db, 'team_tasks', 'kind', "kind TEXT NOT NULL DEFAULT 'tarefa'");
  ensureColumn(db, 'team_tasks', 'worktree', "worktree TEXT NOT NULL DEFAULT ''");
}
function listRoles(db) { ensureTables(db); const stored = db.prepare('SELECT * FROM team_roles').all(); const overrides = {}; for (const r of stored) overrides[r.id] = r; const base = Object.entries(ROLES).map(([id, r]) => overrides[id] ? { id, name: overrides[id].name, instructions: overrides[id].instructions, custom: false, overridden: true } : { id, name: r.name, instructions: r.instructions, custom: false }); const extra = stored.filter(r => !ROLES[r.id]).map(r => ({ id: r.id, name: r.name, instructions: r.instructions, custom: true })); return base.concat(extra); }
function getRole(db, id) { return listRoles(db).find(r => r.id === id) || null; }
function createRole(db, id, name, instructions) { ensureTables(db); if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(id)) throw new Error('ID de papel invalido.'); /* papeis incluidos podem receber instrucoes personalizadas (override salvo) */ db.prepare('INSERT INTO team_roles (id, name, instructions) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, instructions=excluded.instructions').run(id, String(name || id), String(instructions || '')); return getRole(db, id); }
function createTask(db, projectId, t) {
  ensureTables(db);
  const i = db.prepare('INSERT INTO team_tasks (project_id, run_id, title, body, role, files, depends_on, priority, max_attempts, accept, kind) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(projectId, t.runId || 0, String(t.title || ''), String(t.body || ''), String(t.role || 'developer'), JSON.stringify(Array.isArray(t.files) ? t.files : []), Number(t.dependsOn || 0), Number(t.priority || 0), Math.max(1, Number(t.maxAttempts || 1)), String(t.accept || ''), String(t.kind || 'tarefa'));
  return db.prepare('SELECT * FROM team_tasks WHERE id = ?').get(i.lastInsertRowid);
}
function listTasks(db, projectId, runId) { ensureTables(db); return runId ? db.prepare('SELECT * FROM team_tasks WHERE project_id = ? AND run_id = ? ORDER BY priority DESC, id ASC').all(projectId, runId) : db.prepare('SELECT * FROM team_tasks WHERE project_id = ? ORDER BY id DESC').all(projectId); }
function filesOf(task) { try { return JSON.parse(task.files || '[]'); } catch (e) { return []; } }
function readyTasks(db, projectId, runId) {
  const all = listTasks(db, projectId, runId || 0).concat(runId ? [] : []);
  const tasks = runId ? all : listTasks(db, projectId);
  const byId = new Map(tasks.map(t => [t.id, t]));
  const runningFiles = new Set();
  for (const t of tasks) if (t.state === 'em_execucao') filesOf(t).forEach(f => runningFiles.add(f));
  return tasks.filter(t => {
    if (t.state !== 'pendente') return false;
    if (t.depends_on && (!byId.get(t.depends_on) || byId.get(t.depends_on).state !== 'concluida')) return false;
    if (filesOf(t).some(f => runningFiles.has(f))) return false;
    return true;
  }).sort((a, b) => b.priority - a.priority || a.id - b.id);
}
function dispatchReady(db, project, dispatchFn, maxParallel = 2) {
  ensureTables(db);
  const running = db.prepare("SELECT COUNT(*) AS n FROM team_tasks WHERE project_id = ? AND state = 'em_execucao'").get(project.id).n;
  let slots = Math.max(0, maxParallel - running);
  const dispatched = [];
  if (!slots) return dispatched;
  for (const t of readyTasks(db, project.id)) {
    if (!slots) break;
    // reverificar bloqueio por arquivos incluindo os despachados neste ciclo
    const nowRunning = db.prepare("SELECT files FROM team_tasks WHERE project_id = ? AND state = 'em_execucao'").all(project.id);
    const busy = new Set(); nowRunning.forEach(r => filesOf(r).forEach(f => busy.add(f)));
    if (filesOf(t).some(f => busy.has(f))) continue;
    if (t.run_id) { const run = db.prepare('SELECT state FROM autopilot_runs WHERE id = ?').get(t.run_id); if (!run || run.state !== 'a_correr') continue; }
    const bridgeId = dispatchFn(t);
    db.prepare("UPDATE team_tasks SET state = 'em_execucao', bridge_task_id = ?, updated_at = datetime('now') WHERE id = ?").run(String(bridgeId), t.id);
    dispatched.push({ taskId: t.id, bridgeTaskId: String(bridgeId), role: t.role });
    slots--;
  }
  return dispatched;
}
function handleReply(db, taskId, okFlag, replyText) {
  ensureTables(db);
  const t = db.prepare('SELECT * FROM team_tasks WHERE id = ?').get(taskId);
  if (!t) throw new Error('Tarefa inexistente.');
  if (okFlag) { db.prepare("UPDATE team_tasks SET state = 'concluida', result = ?, updated_at = datetime('now') WHERE id = ?").run(String(replyText || '').slice(0, 4000), taskId); return { state: 'concluida' }; }
  const attempts = t.attempts + 1;
  if (attempts < t.max_attempts) { db.prepare("UPDATE team_tasks SET state = 'pendente', attempts = ?, bridge_task_id = '', result = ?, updated_at = datetime('now') WHERE id = ?").run(attempts, String(replyText || '').slice(0, 1000), taskId); return { state: 'pendente', attempts, retried: true }; }
  db.prepare("UPDATE team_tasks SET state = 'erro', attempts = ?, result = ?, updated_at = datetime('now') WHERE id = ?").run(attempts, String(replyText || '').slice(0, 1000), taskId);
  return { state: 'erro', attempts };
}
function cancelTask(db, taskId) { ensureTables(db); db.prepare("UPDATE team_tasks SET state = 'cancelada', updated_at = datetime('now') WHERE id = ? AND state IN ('pendente','em_execucao')").run(taskId); return db.prepare('SELECT * FROM team_tasks WHERE id = ?').get(taskId); }
const PLAN_STAGES = [
  ['Especificacao', 'architect', 'Escreve a especificacao executavel do objetivo: requisitos, fora de ambito e criterios de aceitacao verificaveis.'],
  ['Plano tecnico', 'architect', 'Plano por passos com arquivos a criar/alterar e ordem.'],
  ['Arquitetura', 'architect', 'Decide a arquitetura e regista as decisoes na memoria do projeto.'],
  ['Assets', 'art-director', 'Produz ou organiza os assets necessarios, reais e utilizaveis.'],
  ['Implementacao', 'developer', 'Implementa o objetivo por completo segundo a especificacao e o plano.'],
  ['Testes', 'qa', 'Escreve e executa testes; reproduz e regista falhas com evidencias.'],
  ['Revisao', 'security', 'Reve seguranca e qualidade do que foi construido, por gravidade.'],
  ['Correcao', 'developer', 'Corrige os problemas encontrados nos testes e na revisao.'],
  ['Refinamento', 'designer', 'Refina experiencia e acabamento sem quebrar funcionalidade.'],
  ['Empacotamento', 'release', 'Empacota e verifica a entrega final, com relatorio honesto.']
];
function createRun(db, projectId, goal, config = {}) { ensureTables(db); const run = db.prepare('INSERT INTO autopilot_runs (project_id, goal, config) VALUES (?,?,?)').run(projectId, String(goal), JSON.stringify(config || {})); return { runId: Number(run.lastInsertRowid) }; }
function createPlan(db, project, goal, config = {}) {
  ensureTables(db);
  const active = db.prepare("SELECT * FROM autopilot_runs WHERE project_id = ? AND state = 'a_correr'").get(project.id);
  if (active && !config.force) throw new Error('Ja existe um plano Autopilot a correr neste projeto (id ' + active.id + '). Pausa/cancela ou usa force.');
  const maxSteps = Math.min(PLAN_STAGES.length, Math.max(1, Number(config.maxSteps || PLAN_STAGES.length)));
  const run = db.prepare('INSERT INTO autopilot_runs (project_id, goal, config) VALUES (?,?,?)').run(project.id, String(goal), JSON.stringify(config));
  const runId = Number(run.lastInsertRowid);
  let prev = 0;
  const created = [];
  for (let i = 0; i < maxSteps; i++) {
    const [name, role, body] = PLAN_STAGES[i];
    const t = createTask(db, project.id, { runId, title: (i + 1) + '. ' + name + ' — ' + String(goal).slice(0, 80), body: body + '\nObjetivo: ' + goal, role, dependsOn: prev, priority: 100 - i, maxAttempts: Math.max(1, Number(config.maxAttempts || 2)) });
    created.push(t); prev = t.id;
  }
  return { runId, tasks: created };
}
function setRunState(db, runId, state) { ensureTables(db); if (!['a_correr', 'pausado', 'cancelado', 'concluido'].includes(state)) throw new Error('Estado invalido.'); db.prepare('UPDATE autopilot_runs SET state = ? WHERE id = ?').run(state, runId); return db.prepare('SELECT * FROM autopilot_runs WHERE id = ?').get(runId); }
function planProgress(db, runId) {
  ensureTables(db);
  const run = db.prepare('SELECT * FROM autopilot_runs WHERE id = ?').get(runId);
  const tasks = db.prepare('SELECT * FROM team_tasks WHERE run_id = ? ORDER BY id ASC').all(runId);
  const count = (st) => tasks.filter(t => t.state === st).length;
  return { run, total: tasks.length, concluidas: count('concluida'), emExecucao: count('em_execucao'), pendentes: count('pendente'), erros: count('erro'), canceladas: count('cancelada'), tasks };
}
function recoverRunning(db, projectId) { ensureTables(db); return db.prepare("SELECT * FROM team_tasks WHERE project_id = ? AND state = 'em_execucao' AND bridge_task_id != ''").all(projectId); }
function teamReport(db, projectId) { ensureTables(db); const rows = db.prepare('SELECT role, state, COUNT(*) AS n, AVG((julianday(updated_at) - julianday(created_at)) * 86400) AS avg_sec FROM team_tasks WHERE project_id = ? GROUP BY role, state').all(projectId); const byRole = {}; for (const r of rows) { byRole[r.role] = byRole[r.role] || { total: 0, concluidas: 0, erros: 0, emExecucao: 0, tempoMedioSec: null }; byRole[r.role].total += r.n; if (r.state === 'concluida') { byRole[r.role].concluidas += r.n; byRole[r.role].tempoMedioSec = r.avg_sec ? Math.round(r.avg_sec) : null; } if (r.state === 'erro') byRole[r.role].erros += r.n; if (r.state === 'em_execucao') byRole[r.role].emExecucao += r.n; } return byRole; }
function reassignTask(db, taskId, newRole) { ensureTables(db); const t = db.prepare('SELECT * FROM team_tasks WHERE id = ?').get(taskId); if (!t) throw new Error('Tarefa inexistente.'); if (!getRole(db, newRole)) throw new Error('Papel inexistente: ' + newRole); if (t.state === 'em_execucao') throw new Error('Tarefa em execucao nao pode ser reatribuida; cancela primeiro.'); db.prepare("UPDATE team_tasks SET role = ?, state = 'pendente', updated_at = datetime('now') WHERE id = ?").run(newRole, taskId); return db.prepare('SELECT * FROM team_tasks WHERE id = ?').get(taskId); }
module.exports = { ROLES, PLAN_STAGES, createRun, teamReport, reassignTask, ensureTables, listRoles, getRole, createRole, createTask, listTasks, readyTasks, dispatchReady, handleReply, cancelTask, createPlan, setRunState, planProgress, recoverRunning };
