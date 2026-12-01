'use strict';
// NEXUS Quality Lab (M6): deteccao de comandos de teste do projeto, execucao
// registrada com evidencia e deteccao de regressoes (mesmo comando: passava e
// agora falha). Nunca marca como aprovado o que nao foi executado.
const fs = require('fs');
const path = require('path');
function detectTestCommands(projectPath) {
  const out = [];
  try {
    const pkgPath = path.join(projectPath, 'package.json');
    if (fs.existsSync(pkgPath)) { const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8')); if (pkg.scripts && pkg.scripts.test) out.push({ id: 'npm-test', kind: 'testes', cmd: 'npm test', source: 'package.json scripts.test' }); if (pkg.scripts && pkg.scripts.build) out.push({ id: 'npm-build', kind: 'build', cmd: 'npm run build', source: 'package.json scripts.build' }); }
  } catch (e) {}
  const pyMarkers = ['pytest.ini', 'pyproject.toml', 'setup.cfg', 'tox.ini'].some(f => fs.existsSync(path.join(projectPath, f)));
  if (pyMarkers || fs.existsSync(path.join(projectPath, 'tests'))) { if (fs.existsSync(path.join(projectPath, 'tests')) || pyMarkers) out.push({ id: 'pytest', kind: 'testes', cmd: 'python -m pytest -q', source: 'marcadores Python' }); }
  if (fs.existsSync(path.join(projectPath, 'tests', 'run.js'))) out.push({ id: 'node-tests', kind: 'testes', cmd: 'node tests/run.js', source: 'tests/run.js' });
  return out;
}
function parseTestOutput(text) {
  const s = String(text || '');
  let m = s.match(/RESULTADO[^:]*:\s*(\d+) PASS,\s*(\d+) FAIL/g); if (m) { let p = 0, f = 0; for (const line of m) { const mm = line.match(/(\d+) PASS,\s*(\d+) FAIL/); p += Number(mm[1]); f += Number(mm[2]); } return { passed: p, failed: f }; }
  m = s.match(/Tests:\s*(?:(\d+) failed,\s*)?(\d+) passed/); if (m) return { passed: Number(m[2]), failed: Number(m[1] || 0) };
  m = s.match(/(\d+) passed(?:,\s*(\d+) failed)?/); if (m && /pytest|passed/.test(s)) return { passed: Number(m[1]), failed: Number(m[2] || 0) };
  m = s.match(/(\d+) passing/); if (m) { const f = s.match(/(\d+) failing/); return { passed: Number(m[1]), failed: f ? Number(f[1]) : 0 }; }
  return { passed: null, failed: null };
}
function ensureTables(db) { db.exec('CREATE TABLE IF NOT EXISTS quality_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, command TEXT NOT NULL, kind TEXT NOT NULL DEFAULT \'testes\', ok INTEGER NOT NULL DEFAULT 0, passed INTEGER, failed INTEGER, duration_ms INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT \'\', created_at TEXT NOT NULL DEFAULT (datetime(\'now\')))'); }
function recordRun(db, projectId, r) { ensureTables(db); const i = db.prepare('INSERT INTO quality_runs (project_id, command, kind, ok, passed, failed, duration_ms, summary) VALUES (?,?,?,?,?,?,?,?)').run(projectId, r.command, r.kind || 'testes', r.ok ? 1 : 0, r.passed, r.failed, r.durationMs || 0, String(r.summary || '').slice(0, 2000)); return db.prepare('SELECT * FROM quality_runs WHERE id = ?').get(i.lastInsertRowid); }
function listRuns(db, projectId, limit = 40) {
  ensureTables(db);
  const rows = db.prepare('SELECT * FROM quality_runs WHERE project_id = ? ORDER BY id DESC LIMIT ?').all(projectId, limit);
  // regressao: execucao falhada cujo comando tinha passado na execucao anterior
  return rows.map(r => { const prev = db.prepare('SELECT ok FROM quality_runs WHERE project_id = ? AND command = ? AND id < ? ORDER BY id DESC LIMIT 1').get(projectId, r.command, r.id); return Object.assign({}, r, { regression: !!(!r.ok && prev && prev.ok) }); });
}
module.exports = { detectTestCommands, parseTestOutput, recordRun, listRuns, ensureTables };
