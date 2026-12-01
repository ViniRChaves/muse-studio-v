'use strict';
// NEXUS 4.1 — Automation Studio (N7). Automacoes LOCAIS: so correm com a app
// aberta, a ponte ativa e a sessao Muse disponivel — nunca com o PC
// desligado (declarado na interface). Gatilhos: intervalo, arquivo alterado,
// ao abrir o projeto. Acoes: tarefa Muse, comando, checkpoint, indexacao.
// Limites: maximo de execucoes por dia por automacao; tudo fica registrado.
const fs = require('fs');
const path = require('path');
function ensureTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS automations (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, name TEXT NOT NULL, trigger_type TEXT NOT NULL, trigger_cfg TEXT NOT NULL DEFAULT '{}', action_type TEXT NOT NULL, action_cfg TEXT NOT NULL DEFAULT '{}', enabled INTEGER NOT NULL DEFAULT 1, max_per_day INTEGER NOT NULL DEFAULT 10, state TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS automation_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, automation_id INTEGER NOT NULL, at TEXT NOT NULL DEFAULT (datetime('now')), result TEXT NOT NULL DEFAULT '');`);
}
function create(db, projectId, a) {
  ensureTables(db);
  if (!['intervalo', 'ficheiro-alterado', 'ao-abrir-projeto'].includes(a.triggerType)) throw new Error('Gatilho invalido: ' + a.triggerType);
  if (!['tarefa-claude', 'comando', 'checkpoint', 'indexar'].includes(a.actionType)) throw new Error('Acao invalida: ' + a.actionType);
  const i = db.prepare('INSERT INTO automations (project_id, name, trigger_type, trigger_cfg, action_type, action_cfg, max_per_day) VALUES (?,?,?,?,?,?,?)').run(projectId, String(a.name || 'Automacao'), a.triggerType, JSON.stringify(a.triggerCfg || {}), a.actionType, JSON.stringify(a.actionCfg || {}), Math.max(1, Number(a.maxPerDay || 10)));
  return db.prepare('SELECT * FROM automations WHERE id = ?').get(i.lastInsertRowid);
}
function list(db, projectId) { ensureTables(db); return db.prepare('SELECT * FROM automations WHERE project_id = ? ORDER BY id DESC').all(projectId); }
function setEnabled(db, id, on) { ensureTables(db); db.prepare('UPDATE automations SET enabled = ? WHERE id = ?').run(on ? 1 : 0, id); }
function remove(db, id) { ensureTables(db); db.prepare('DELETE FROM automations WHERE id = ?').run(id); }
function runsToday(db, id) { ensureTables(db); return db.prepare("SELECT COUNT(*) AS n FROM automation_runs WHERE automation_id = ? AND date(at) = date('now')").get(id).n; }
function logRun(db, id, result) { ensureTables(db); db.prepare('INSERT INTO automation_runs (automation_id, result) VALUES (?,?)').run(id, String(result || '').slice(0, 500)); }
function listRuns(db, id, limit = 20) { ensureTables(db); return db.prepare('SELECT * FROM automation_runs WHERE automation_id = ? ORDER BY id DESC LIMIT ?').all(id, limit); }
// decide se dispara; atualiza o estado interno. ctx: { now, fileMtime(rel)->ms|null, openedProjectIds:Set }
function evaluate(db, a, ctx) {
  ensureTables(db);
  if (!a.enabled) return { fire: false, reason: 'desativada' };
  if (runsToday(db, a.id) >= a.max_per_day) return { fire: false, reason: 'limite diario atingido (' + a.max_per_day + ')' };
  const cfg = JSON.parse(a.trigger_cfg || '{}'); const state = JSON.parse(a.state || '{}');
  const save = (ns) => db.prepare('UPDATE automations SET state = ? WHERE id = ?').run(JSON.stringify(ns), a.id);
  if (a.trigger_type === 'intervalo') { const mins = Math.max(1, Number(cfg.minutes || 60)); const last = state.lastRun ? Date.parse(state.lastRun) : 0; if (ctx.now - last >= mins * 60000) { save(Object.assign({}, state, { lastRun: new Date(ctx.now).toISOString() })); return { fire: true, reason: 'intervalo de ' + mins + ' min' }; } return { fire: false, reason: 'intervalo ainda nao decorrido' }; }
  if (a.trigger_type === 'ficheiro-alterado') { const m = ctx.fileMtime(cfg.rel || ''); if (m == null) return { fire: false, reason: 'arquivo inexistente: ' + cfg.rel }; if (state.lastMtime == null) { save(Object.assign({}, state, { lastMtime: m })); return { fire: false, reason: 'linha de base registrada' }; } if (m !== state.lastMtime) { save(Object.assign({}, state, { lastMtime: m })); return { fire: true, reason: 'arquivo alterado: ' + cfg.rel }; } return { fire: false, reason: 'sem alteracao' }; }
  if (a.trigger_type === 'ao-abrir-projeto') { if (ctx.openedProjectIds && ctx.openedProjectIds.has(a.project_id) && state.openedSession !== ctx.sessionTag) { save(Object.assign({}, state, { openedSession: ctx.sessionTag })); return { fire: true, reason: 'projeto aberto' }; } return { fire: false, reason: 'projeto nao aberto nesta sessao' }; }
  return { fire: false, reason: 'gatilho desconhecido' };
}
module.exports = { ensureTables, create, list, setEnabled, remove, runsToday, logRun, listRuns, evaluate };
