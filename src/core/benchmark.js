'use strict';
// NEXUS 4.1 — Benchmark interno (N7). Compara CONFIGURACOES do NEXUS na
// mesma conta Muse, com tarefas padrao e pontuacao local verificavel.
// Nao e um ranking oficial de modelos: o modelo subjacente e o da conta do
// usuário (nao exposto pelo SDK), a amostra e pequena e os tempos variam
// com a carga da conta. Serve para comparar fluxos (contexto, modos, equipe).
const fs = require('fs');
const path = require('path');
const CONFIGS = [
  { id: 'chat-sem-contexto', name: 'Chat sem contexto', mode: 'chat', context: false, flow: 'chat' },
  { id: 'code-com-contexto', name: 'Code com contexto', mode: 'code', context: true, flow: 'chat' },
  { id: 'plan-depois-build', name: 'Plan -> Build (duas tarefas)', mode: 'build', context: true, flow: 'plan-build' },
  { id: 'equipe-2', name: 'Equipe (developer + qa)', mode: 'build', context: true, flow: 'team' },
  { id: 'autopilot-equilibrado', name: 'Autopilot nivel Equilibrado', mode: 'build', context: true, flow: 'autopilot' }
];
const TASKS = [
  { id: 'explicar', name: 'Explicar o projeto', prompt: 'Explica em portugues, em menos de 200 palavras, o que este projeto faz e como esta organizado.', expectFiles: [] },
  { id: 'funcao-util', name: 'Criar funcao utilitaria com teste', prompt: 'Cria src/util.js com uma funcao somar(a,b) exportada e tests/util.test.js que a testa com node (sem dependencias). Corre o teste e garante que passa.', expectFiles: ['src/util.js', 'tests/util.test.js'], testCmd: 'node tests/util.test.js' },
  { id: 'pagina-simples', name: 'Pagina HTML simples', prompt: 'Cria pagina.html com um titulo, um paragrafo e um botao que mostra um alerta ao clicar. Sem dependencias externas.', expectFiles: ['pagina.html'] }
];
function ensureTables(db) { db.exec(`CREATE TABLE IF NOT EXISTS benchmark_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, config_id TEXT NOT NULL, task_id TEXT NOT NULL, started_at TEXT NOT NULL DEFAULT (datetime('now')), duration_sec INTEGER, files_ok INTEGER, tests_ok INTEGER, score INTEGER, notes TEXT NOT NULL DEFAULT '');`); }
function scoreSubmission(projectPath, task, run) {
  // pontuacao local e verificavel: arquivos esperados (40) + teste passa (40) + tempo (ate 20, bonus por rapidez)
  let filesOk = 0; for (const rel of task.expectFiles) if (fs.existsSync(path.join(projectPath, rel))) filesOk++;
  const filesScore = task.expectFiles.length ? Math.round(40 * filesOk / task.expectFiles.length) : 40;
  let testsOk = null; let testsScore = 0;
  if (task.testCmd) { try { require('child_process').execSync(task.testCmd, { cwd: projectPath, timeout: 30000, stdio: 'pipe' }); testsOk = true; testsScore = 40; } catch (e) { testsOk = false; } } else testsScore = 40;
  const timeScore = run && run.durationSec ? Math.max(0, 20 - Math.floor(run.durationSec / 60)) : 0;
  return { filesOk, filesTotal: task.expectFiles.length, testsOk, score: filesScore + testsScore + timeScore };
}
function record(db, configId, taskId, data) { ensureTables(db); const i = db.prepare('INSERT INTO benchmark_runs (config_id, task_id, duration_sec, files_ok, tests_ok, score, notes) VALUES (?,?,?,?,?,?,?)').run(configId, taskId, data.durationSec || null, data.filesOk != null ? data.filesOk : null, data.testsOk == null ? null : data.testsOk ? 1 : 0, data.score || 0, String(data.notes || '')); return db.prepare('SELECT * FROM benchmark_runs WHERE id = ?').get(i.lastInsertRowid); }
function report(db) { ensureTables(db); const rows = db.prepare('SELECT config_id, COUNT(*) AS runs, AVG(score) AS avgScore, AVG(duration_sec) AS avgSec FROM benchmark_runs GROUP BY config_id').all(); return rows.map(r => ({ config: r.config_id, runs: r.runs, avgScore: Math.round(r.avgScore * 10) / 10, avgSec: r.avgSec ? Math.round(r.avgSec) : null })); }
module.exports = { CONFIGS, TASKS, ensureTables, scoreSubmission, record, report };
