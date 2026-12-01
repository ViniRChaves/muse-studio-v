'use strict';
// NEXUS Context Engine (M3): indice FTS5 incremental do projeto + memoria
// estruturada por projeto. O contexto recuperado e INCLUIDO nas tarefas
// enviadas a Muse (ver buildTaskContext e a integracao em main.js) — nao e
// apenas decorativo. Segredos nunca sao indexados (.env, chaves, credenciais).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', '.muser']);
const SENSITIVE = /(^|\/)\.env(\..*)?$|\.(pem|key|p12|pfx)$|(^|\/)id_(rsa|ed25519)(\.pub)?$|credentials|\.secret/i;
const TEXT_EXT = /\.(js|ts|tsx|jsx|mjs|cjs|json|md|txt|html|css|scss|py|rb|go|rs|java|c|h|cpp|hpp|cs|php|sh|yml|yaml|toml|xml|svg|sql|lua|gd)$/i;
const MAX_CONTENT = 512 * 1024;
const MEMORY_KINDS = ['objetivo', 'decisao', 'convencao', 'problema', 'solucao', 'tarefa', 'diario', 'nota'];
function ensureColumnE(db, table, col, ddl) { const cols = db.prepare('PRAGMA table_info(' + table + ')').all().map(c => c.name); if (!cols.includes(col)) db.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + ddl); }
function ensureTables(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS project_memory (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, kind TEXT NOT NULL DEFAULT 'nota', title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS file_index (project_id INTEGER NOT NULL, rel TEXT NOT NULL, hash TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, mtime TEXT NOT NULL DEFAULT '', indexed_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (project_id, rel));`);
  ensureColumnE(db, 'project_memory', 'source', "source TEXT NOT NULL DEFAULT 'usuário'");
  ensureColumnE(db, 'project_memory', 'status', "status TEXT NOT NULL DEFAULT 'ativa'");
  ensureColumnE(db, 'project_memory', 'superseded_by', "superseded_by INTEGER NOT NULL DEFAULT 0");
  let fts = true;
  try { db.exec('CREATE VIRTUAL TABLE IF NOT EXISTS file_fts USING fts5(project_id UNINDEXED, rel, content)'); } catch (e) { fts = false; }
  return { fts };
}
function walkFiles(root, rel, out) {
  const abs = path.join(root, rel);
  let entries; try { entries = fs.readdirSync(abs, { withFileTypes: true }); } catch (e) { return; }
  for (const e of entries) {
    if (SKIP_DIRS.has(e.name)) continue;
    const r = path.join(rel, e.name);
    if (e.isDirectory()) walkFiles(root, r, out);
    else if (e.isFile()) out.push(r);
  }
}
function indexProject(rawDb, project, opts = {}) {
  const { fts } = ensureTables(rawDb);
  const all = []; walkFiles(project.path, '.', all);
  const seen = new Set();
  let indexed = 0, updated = 0, unchanged = 0, sensitiveSkipped = 0, skipped = 0, removed = 0;
  const prev = new Map(rawDb.prepare('SELECT rel, hash, size, mtime FROM file_index WHERE project_id = ?').all(project.id).map(r => [r.rel, r]));
  const upsertIdx = rawDb.prepare('INSERT INTO file_index (project_id, rel, hash, size, mtime, indexed_at) VALUES (?,?,?,?,?, datetime(\'now\')) ON CONFLICT(project_id, rel) DO UPDATE SET hash=excluded.hash, size=excluded.size, mtime=excluded.mtime, indexed_at=excluded.indexed_at');
  for (const rel of all) {
    const relN = rel.split(path.sep).join('/');
    seen.add(relN);
    if (SENSITIVE.test(relN)) { sensitiveSkipped++; continue; }
    if (!TEXT_EXT.test(relN)) { skipped++; continue; }
    const abs = path.join(project.path, rel);
    let st; try { st = fs.statSync(abs); } catch (e) { continue; }
    if (st.size > MAX_CONTENT) { skipped++; continue; }
    const old = prev.get(relN);
    if (old && old.size === st.size && old.mtime === st.mtime.toISOString()) { unchanged++; continue; }
    let content; try { content = fs.readFileSync(abs, 'utf8'); } catch (e) { continue; }
    if (content.includes('\0')) { skipped++; continue; }
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    if (old && old.hash === hash) { upsertIdx.run(project.id, relN, hash, st.size, st.mtime.toISOString()); unchanged++; continue; }
    upsertIdx.run(project.id, relN, hash, st.size, st.mtime.toISOString());
    if (fts) {
      rawDb.prepare('DELETE FROM file_fts WHERE project_id = ? AND rel = ?').run(String(project.id), relN);
      rawDb.prepare('INSERT INTO file_fts (project_id, rel, content) VALUES (?,?,?)').run(String(project.id), relN, content);
    }
    if (old) updated++; else indexed++;
  }
  for (const rel of prev.keys()) {
    if (!seen.has(rel)) { rawDb.prepare('DELETE FROM file_index WHERE project_id = ? AND rel = ?').run(project.id, rel); if (fts) rawDb.prepare('DELETE FROM file_fts WHERE project_id = ? AND rel = ?').run(String(project.id), rel); removed++; }
  }
  return { indexed, updated, unchanged, skipped, sensitiveSkipped, removed, total: seen.size, fts };
}
function searchFiles(rawDb, projectId, query, limit = 8) {
  ensureTables(rawDb);
  const terms = String(query || '').toLowerCase().replace(/[^\p{L}\p{N}_ ]/gu, ' ').split(/\s+/).filter(t => t.length >= 3).slice(0, 8);
  if (!terms.length) return [];
  const match = terms.map(t => '"' + t.replace(/"/g, '') + '"').join(' OR ');
  try {
    return rawDb.prepare('SELECT rel, snippet(file_fts, 2, \'[\', \']\', \' … \', 12) AS snippet FROM file_fts WHERE project_id = ? AND file_fts MATCH ? ORDER BY bm25(file_fts) LIMIT ?').all(String(projectId), match, limit);
  } catch (e) { return []; }
}
const SECRET_RX = /(sk-[A-Za-z0-9]{16,}|api[_-]?key\s*[:=]\s*\S{8,}|password\s*[:=]\s*\S{4,}|BEGIN (RSA |EC )?PRIVATE KEY)/i;
function normalizeText(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
function jaccard(a, b) { const A = new Set(normalizeText(a).split(' ').filter(Boolean)); const B = new Set(normalizeText(b).split(' ').filter(Boolean)); if (!A.size || !B.size) return 0; let inter = 0; for (const w of A) if (B.has(w)) inter++; return inter / (A.size + B.size - inter); }
function addMemory(rawDb, projectId, kind, title, body, source) {
  ensureTables(rawDb);
  const k = MEMORY_KINDS.includes(kind) ? kind : 'nota';
  const t = String(title || ''), b = String(body || '');
  if (SECRET_RX.test(b) || SECRET_RX.test(t)) throw new Error('Conteudo parece um segredo/credencial — segredos nunca sao salvos na memoria.');
  const existing = rawDb.prepare("SELECT * FROM project_memory WHERE project_id = ? AND kind = ? AND status = 'ativa'").all(projectId, k);
  for (const m of existing) { if (normalizeText(m.title) === normalizeText(t) && (normalizeText(m.body) === normalizeText(b) || jaccard(m.body, b) >= 0.85)) return Object.assign({}, m, { deduped: true }); }
  const i = rawDb.prepare('INSERT INTO project_memory (project_id, kind, title, body, source) VALUES (?,?,?,?,?)').run(projectId, k, t, b, String(source || 'usuário'));
  const created = rawDb.prepare('SELECT * FROM project_memory WHERE id = ?').get(i.lastInsertRowid);
  if (['decisao', 'convencao', 'objetivo'].includes(k)) { for (const m of existing) { if (normalizeText(m.title) === normalizeText(t) && normalizeText(m.body) !== normalizeText(b)) { rawDb.prepare("UPDATE project_memory SET status = 'obsoleta', superseded_by = ? WHERE id = ?").run(created.id, m.id); created.superseded = m.id; } } }
  return created;
}
function listMemory(rawDb, projectId, kind) {
  ensureTables(rawDb);
  return kind ? rawDb.prepare("SELECT * FROM project_memory WHERE project_id = ? AND kind = ? AND status = 'ativa' ORDER BY id DESC").all(projectId, kind) : rawDb.prepare("SELECT * FROM project_memory WHERE project_id = ? AND status = 'ativa' ORDER BY id DESC").all(projectId);
}
function updateMemory(rawDb, id, title, body) { ensureTables(rawDb); rawDb.prepare('UPDATE project_memory SET title = ?, body = ?, updated_at = datetime(\'now\') WHERE id = ?').run(String(title || ''), String(body || ''), id); return rawDb.prepare('SELECT * FROM project_memory WHERE id = ?').get(id); }
function deleteMemory(rawDb, id) { ensureTables(rawDb); rawDb.prepare('DELETE FROM project_memory WHERE id = ?').run(id); return { deleted: id }; }
function markObsolete(rawDb, id) { ensureTables(rawDb); rawDb.prepare("UPDATE project_memory SET status = 'obsoleta', updated_at = datetime('now') WHERE id = ?").run(id); return rawDb.prepare('SELECT * FROM project_memory WHERE id = ?').get(id); }
function memoryHealth(rawDb, projectId) { ensureTables(rawDb); const all = rawDb.prepare('SELECT * FROM project_memory WHERE project_id = ? OR project_id = 0').all(projectId); const byKind = {}; for (const m of all) if (m.status === 'ativa') byKind[m.kind] = (byKind[m.kind] || 0) + 1; const titles = {}; for (const m of all) { const n = normalizeText(m.title); if (n && m.status === 'ativa') titles[n] = (titles[n] || 0) + 1; } return { total: all.length, ativas: all.filter(m => m.status === 'ativa').length, obsoletas: all.filter(m => m.status === 'obsoleta').length, globais: all.filter(m => m.project_id === 0 && m.status === 'ativa').length, byKind, titulosRepetidos: Object.entries(titles).filter(([, n]) => n > 1).map(([t]) => t) }; }
const CONTEXT_BUDGET = 12000;
function buildTaskContext(rawDb, project, userPrompt) {
  ensureTables(rawDb);
  const parts = []; let omitted = 0;
  const used = () => parts.join('\n').length;
  const add = (label, text) => { const block = '\n\n### ' + label + '\n' + text; if (used() + block.length <= CONTEXT_BUDGET) parts.push(block); else omitted++; };
  // AGENTS.md do projeto (instrucoes especificas)
  try { const ag = path.join(project.path, 'AGENTS.md'); if (fs.existsSync(ag)) add('Instrucoes do projeto (AGENTS.md)', fs.readFileSync(ag, 'utf8').slice(0, 4000)); } catch (e) {}
  // Memoria estruturada (diario: so as 5 entradas mais recentes)
  const mem = listMemory(rawDb, project.id);
  const diary = mem.filter(m => m.kind === 'diario').slice(0, 5);
  const rest = mem.filter(m => m.kind !== 'diario');
  const memText = rest.concat(diary).map(m => '- [' + m.kind + '] ' + (m.title ? m.title + ': ' : '') + m.body).join('\n');
  if (memText) add('Memoria do projeto (decisoes, convencoes, objetivos registados no Studio)', memText);
  if (project.id !== 0) { const glob = listMemory(rawDb, 0); const gText = glob.map(m => '- [' + m.kind + '] ' + (m.title ? m.title + ': ' : '') + m.body).join('\n'); if (gText) add('Memoria global (todos os projetos)', gText); }
  // Arquivos relevantes para o pedido
  const hits = searchFiles(rawDb, project.id, userPrompt, 5);
  if (hits.length) add('Arquivos relevantes ja indexados (excertos)', hits.map(h => '- ' + h.rel + ': ' + String(h.snippet || '').replace(/\s+/g, ' ')).join('\n'));
  return { text: parts.length ? '\n\n=== CONTEXTO DO PROJETO (Context Engine) ===' + parts.join('') : '', stats: { memories: mem.length, files: hits.length, chars: used(), omitted } };
}
module.exports = { ensureTables, indexProject, searchFiles, addMemory, listMemory, updateMemory, deleteMemory, buildTaskContext, MEMORY_KINDS, CONTEXT_BUDGET, markObsolete, memoryHealth, normalizeText, jaccard };
