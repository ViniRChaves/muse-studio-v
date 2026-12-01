'use strict';
// NEXUS 4.1 — Intelligence Engine (N2): analise real do projeto, contexto de
// missao (modo + analise + memoria + skills) e Autopilot 2.0 adaptativo:
// o plano e produzido pela propria Muse (tarefa de planeamento numa sessao
// real) e expandido a partir da resposta dela; sem resposta estruturada,
// usa-se o modelo de etapas como recurso DECLARADO. Niveis controlam o fluxo
// (etapas/tentativas/revisao), nao uma "inteligencia" ficticia.
const fs = require('fs');
const path = require('path');
const { detectTestCommands } = require('./quality');
const LEVELS = {
  rapido: { name: 'Rapido', maxSteps: 4, maxAttempts: 1, review: false, visual: false },
  equilibrado: { name: 'Equilibrado', maxSteps: 8, maxAttempts: 2, review: false, visual: false },
  profundo: { name: 'Profundo', maxSteps: 14, maxAttempts: 2, review: true, visual: false },
  maximo: { name: 'Maximo', maxSteps: 20, maxAttempts: 3, review: true, visual: true }
};
function analyzeProject(projectPath) {
  const exts = {}; let total = 0;
  const skip = new Set(['node_modules', '.git', 'dist']);
  (function walk(dir, depth) { if (depth > 4) return; let es; try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; } for (const e of es) { if (skip.has(e.name)) continue; const p = path.join(dir, e.name); if (e.isDirectory()) walk(p, depth + 1); else if (e.isFile()) { total++; const x = path.extname(e.name).toLowerCase() || '(sem ext)'; exts[x] = (exts[x] || 0) + 1; } } })(projectPath, 0);
  const langs = Object.entries(exts).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([x, n]) => x + ' x' + n);
  let frameworks = [];
  try { const pkg = JSON.parse(fs.readFileSync(path.join(projectPath, 'package.json'), 'utf8')); frameworks = Object.keys(Object.assign({}, pkg.dependencies, pkg.devDependencies)).slice(0, 12); } catch (e) {}
  const entries = ['index.html', 'src/index.js', 'src/main.js', 'main.js', 'app.py', 'main.py', 'project.godot', 'index.js'].filter(f => fs.existsSync(path.join(projectPath, f)));
  return { totalFiles: total, languages: langs, frameworks, entryFiles: entries, testCommands: detectTestCommands(projectPath), hasReadme: fs.existsSync(path.join(projectPath, 'README.md')), hasAgents: fs.existsSync(path.join(projectPath, 'AGENTS.md')), hasGit: fs.existsSync(path.join(projectPath, '.git')) };
}
function analysisSummary(a) { return 'Analise do projeto: ' + a.totalFiles + ' arquivos; principais tipos: ' + (a.languages.join(', ') || 'n/d') + '; frameworks/dependencias: ' + (a.frameworks.join(', ') || 'n/d') + '; entradas: ' + (a.entryFiles.join(', ') || 'n/d') + '; testes detetados: ' + (a.testCommands.map(t => t.cmd).join(' | ') || 'nenhum') + '; README: ' + (a.hasReadme ? 'sim' : 'nao') + '; AGENTS.md: ' + (a.hasAgents ? 'sim' : 'nao') + '; Git: ' + (a.hasGit ? 'sim' : 'nao') + '.'; }
const PLANNING_INSTRUCTION = 'Es um arquiteto de software. Produz um plano de execucao para o objetivo abaixo, adaptado a analise do projeto. Responde APENAS com um bloco de codigo json com esta forma: {"steps":[{"title":"...","role":"architect|developer|frontend|backend|game-dev|art-director|asset-creator|qa|security|researcher|release|designer","body":"o que fazer, em detalhe","accept":"criterio de aceitacao verificavel","files":["arquivos provaveis"]}]}. Entre 3 e MAXSTEPS etapas, em ordem de execucao, sem etapas vagas. Objetivo: ';
function parsePlan(text, maxSteps) {
  const s = String(text || '');
  const m = s.match(/```json\s*([\s\S]*?)```/) || s.match(/(\{[\s\S]*"steps"[\s\S]*\})/);
  if (m) { try { const j = JSON.parse(m[1]); if (Array.isArray(j.steps) && j.steps.length) return j.steps.slice(0, maxSteps).map(st => ({ title: String(st.title || 'Etapa'), role: String(st.role || 'developer'), body: String(st.body || ''), accept: String(st.accept || ''), files: Array.isArray(st.files) ? st.files.map(String) : [] })); } catch (e) {} }
  const lines = s.split(/\n/).map(l => l.trim()).filter(l => /^\d+[.)]\s+/.test(l));
  if (lines.length >= 2) return lines.slice(0, maxSteps).map(l => ({ title: l.replace(/^\d+[.)]\s+/, '').slice(0, 120), role: 'developer', body: '', accept: '', files: [] }));
  return null;
}
function createAdaptivePlan(db, teams, project, goal, opts = {}) {
  const level = LEVELS[opts.level] ? opts.level : 'equilibrado';
  const cfg = Object.assign({}, LEVELS[level], { level, adaptive: true, mode: opts.mode || 'build', maxDurationMin: Number(opts.maxDurationMin || 0), createdAt: new Date().toISOString() });
  const runInfo = teams.createRun(db, project.id, String(goal), cfg);
  const planTask = teams.createTask(db, project.id, { runId: runInfo.runId, kind: 'planeamento', title: 'Planear: ' + String(goal).slice(0, 90), body: PLANNING_INSTRUCTION.replace('MAXSTEPS', String(cfg.maxSteps)) + String(goal), role: 'architect', priority: 200, maxAttempts: 1 });
  return { runId: runInfo.runId, level, planningTaskId: planTask.id };
}
function expandPlan(db, teams, project, runId, planningResultText) {
  const prog = teams.planProgress(db, runId);
  const cfg = JSON.parse(prog.run.config || '{}');
  const maxSteps = cfg.maxSteps || 8;
  let steps = parsePlan(planningResultText, maxSteps);
  let source = 'claude-plan';
  if (!steps) { const T = require('./teams'); steps = T.PLAN_STAGES.slice(0, Math.min(maxSteps, T.PLAN_STAGES.length)).map(([name, role, body]) => ({ title: name, role, body, accept: '', files: [] })); source = 'modelo-reserva'; }
  let prev = db.prepare("SELECT id FROM team_tasks WHERE run_id = ? AND kind = 'planeamento'").get(runId);
  let prevId = prev ? prev.id : 0;
  const created = [];
  steps.forEach((st, i) => { const t = teams.createTask(db, project.id, { runId, kind: 'etapa', title: (i + 1) + '. ' + st.title, body: st.body + (st.accept ? '\nCriterio de aceitacao: ' + st.accept : ''), accept: st.accept, role: st.role, files: st.files, dependsOn: prevId, priority: 100 - i, maxAttempts: cfg.maxAttempts || 2 }); created.push(t); prevId = t.id; });
  if (cfg.review) { const rev = teams.createTask(db, project.id, { runId, kind: 'revisao', title: 'Revisao independente do resultado', body: 'Reve tudo o que foi produzido neste plano contra os criterios de aceitacao de cada etapa. Termina a sua resposta com exatamente uma destas palavras na ultima linha: APROVADO ou REPROVADO (com a lista de problemas se reprovado).', role: 'qa', dependsOn: prevId, priority: 1, maxAttempts: 1 }); created.push(rev); }
  const newCfg = Object.assign({}, cfg, { planSource: source, expandedAt: new Date().toISOString() });
  db.prepare('UPDATE autopilot_runs SET config = ? WHERE id = ?').run(JSON.stringify(newCfg), runId);
  return { created, source };
}
function handleReviewResult(db, teams, project, runId, reviewTask, replyText) {
  const cfg = JSON.parse((teams.planProgress(db, runId).run || {}).config || '{}');
  const reproved = /REPROVADO\s*$/.test(String(replyText || '').trim().split(/\n/).pop() || '') || /\nREPROVADO/.test(String(replyText || ''));
  if (!reproved) return { action: 'aprovado' };
  const cycles = (cfg.fixCycles || 0) + 1;
  if (cycles > (cfg.maxAttempts || 2)) { teams.setRunState(db, runId, 'pausado'); return { action: 'pausado', reason: 'limite de ciclos de correcao atingido' }; }
  const fix = teams.createTask(db, project.id, { runId, kind: 'correcao', title: 'Correcao apos revisao reprovada (ciclo ' + cycles + ')', body: 'A revisao independente reprovou o resultado com estes problemas:\n' + String(replyText).slice(0, 2500) + '\nCorrige todos os problemas e volta a correr os testes.', role: 'developer', dependsOn: reviewTask.id, priority: 50, maxAttempts: 1 });
  const rev2 = teams.createTask(db, project.id, { runId, kind: 'revisao', title: 'Re-revisao apos correcao (ciclo ' + cycles + ')', body: 'Reve novamente o resultado corrigido. Termina com APROVADO ou REPROVADO na ultima linha.', role: 'qa', dependsOn: fix.id, priority: 1, maxAttempts: 1 });
  const newCfg = Object.assign({}, cfg, { fixCycles: cycles });
  db.prepare('UPDATE autopilot_runs SET config = ? WHERE id = ?').run(JSON.stringify(newCfg), runId);
  return { action: 'correcao-criada', fixTaskId: fix.id, reviewTaskId: rev2.id, cycle: cycles };
}
module.exports = { LEVELS, analyzeProject, analysisSummary, parsePlan, PLANNING_INSTRUCTION, createAdaptivePlan, expandPlan, handleReviewResult };
