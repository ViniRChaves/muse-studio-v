'use strict';
const fs = require('fs');
const path = require('path');
function openDb(dbPath) {
  const Database = require('better-sqlite3');
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('busy_timeout = 5000');
  db.pragma('synchronous = NORMAL');
  db.exec(`CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, path TEXT NOT NULL UNIQUE, created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, key TEXT NOT NULL, name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(project_id, key));
  CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, session_id INTEGER NOT NULL DEFAULT 0, role TEXT NOT NULL, content TEXT NOT NULL, task_id TEXT NOT NULL DEFAULT '', mode TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT DEFAULT 'info', title TEXT NOT NULL, body TEXT DEFAULT '', project_id INTEGER, read INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE IF NOT EXISTS long_tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, session_id INTEGER NOT NULL DEFAULT 0, project_key TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', plan TEXT NOT NULL DEFAULT '{}', state TEXT NOT NULL DEFAULT 'ativa', step_idx INTEGER NOT NULL DEFAULT 0, summary TEXT NOT NULL DEFAULT '', current_task_id TEXT NOT NULL DEFAULT '', current_since TEXT NOT NULL DEFAULT '', max_attempts INTEGER NOT NULL DEFAULT 2, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS exports_log (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL DEFAULT 0, kind TEXT NOT NULL DEFAULT '', dest TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, ok INTEGER NOT NULL DEFAULT 1, error TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT (datetime('now')));
  CREATE TABLE IF NOT EXISTS builds_log (id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL DEFAULT 0, kind TEXT NOT NULL DEFAULT '', cmd TEXT NOT NULL DEFAULT '', code INTEGER NOT NULL DEFAULT -1, artifact TEXT NOT NULL DEFAULT '', size INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
  // Migracao v1 -> v2: a base da v1 nao tem session_id/mode em messages.
  const cols = db.prepare("PRAGMA table_info(messages)").all().map(c => c.name);
  if (!cols.includes('session_id')) db.exec('ALTER TABLE messages ADD COLUMN session_id INTEGER NOT NULL DEFAULT 0');
  if (!cols.includes('mode')) db.exec("ALTER TABLE messages ADD COLUMN mode TEXT NOT NULL DEFAULT ''");
  const pcols = db.prepare("PRAGMA table_info(projects)").all().map(c => c.name);
  if (!pcols.includes('favorite')) db.exec('ALTER TABLE projects ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0');
  if (!pcols.includes('archived')) db.exec('ALTER TABLE projects ADD COLUMN archived INTEGER NOT NULL DEFAULT 0');
  if (!pcols.includes('tags')) db.exec("ALTER TABLE projects ADD COLUMN tags TEXT NOT NULL DEFAULT ''");
  if (!pcols.includes('last_opened')) db.exec("ALTER TABLE projects ADD COLUMN last_opened TEXT NOT NULL DEFAULT ''");
  const scols = db.prepare("PRAGMA table_info(sessions)").all().map(c => c.name);
  if (!scols.includes('favorite')) db.exec('ALTER TABLE sessions ADD COLUMN favorite INTEGER NOT NULL DEFAULT 0');
  if (!scols.includes('folder')) db.exec("ALTER TABLE sessions ADD COLUMN folder TEXT NOT NULL DEFAULT ''");
  return {
    raw: db,
    addProject(name, p) { db.prepare('INSERT OR IGNORE INTO projects (name, path) VALUES (?,?)').run(name, p); return db.prepare('SELECT * FROM projects WHERE path = ?').get(p); },
    listProjects() { return db.prepare('SELECT * FROM projects ORDER BY id DESC').all(); },
    setProjectMeta(id, meta) { if (meta.favorite != null) db.prepare('UPDATE projects SET favorite = ? WHERE id = ?').run(meta.favorite ? 1 : 0, id); if (meta.archived != null) db.prepare('UPDATE projects SET archived = ? WHERE id = ?').run(meta.archived ? 1 : 0, id); if (meta.tags != null) db.prepare('UPDATE projects SET tags = ? WHERE id = ?').run(String(meta.tags).slice(0, 200), id); if (meta.name) db.prepare('UPDATE projects SET name = ? WHERE id = ?').run(String(meta.name).slice(0, 120), id); return db.prepare('SELECT * FROM projects WHERE id = ?').get(id); },
    deleteSettingsByPrefix(prefix) { const r = db.prepare('DELETE FROM settings WHERE key LIKE ?').run(String(prefix) + '%'); return r.changes; },
    addNotification(kind, title, body, projectId) { const r = db.prepare('INSERT INTO notifications (kind, title, body, project_id) VALUES (?,?,?,?)').run(String(kind || 'info'), String(title || '').slice(0, 200), String(body || '').slice(0, 600), projectId || null); return r.lastInsertRowid; },
    listNotifications(limit) { return db.prepare('SELECT * FROM notifications ORDER BY id DESC LIMIT ?').all(Math.min(100, Number(limit) || 50)); },
    unreadNotifications() { return db.prepare('SELECT COUNT(*) c FROM notifications WHERE read = 0').get().c; },
    markNotificationsRead() { db.prepare('UPDATE notifications SET read = 1 WHERE read = 0').run(); },
    clearNotifications() { db.prepare('DELETE FROM notifications').run(); },
    setSessionFolder(id, folder) { db.prepare('UPDATE sessions SET folder = ? WHERE id = ?').run(String(folder || '').slice(0, 60), id); return { id, folder }; },
    createLongTask(t) { const r = db.prepare('INSERT INTO long_tasks (project_id, session_id, project_key, title, plan, max_attempts) VALUES (?,?,?,?,?,?)').run(t.project_id, t.session_id || 0, t.project_key, t.title, t.plan, t.max_attempts || 2); return db.prepare('SELECT * FROM long_tasks WHERE id = ?').get(r.lastInsertRowid); },
    listLongTasks(projectId) { return projectId ? db.prepare('SELECT * FROM long_tasks WHERE project_id = ? ORDER BY id DESC').all(projectId) : db.prepare('SELECT * FROM long_tasks ORDER BY id DESC LIMIT 100').all(); },
    getLongTask(id) { return db.prepare('SELECT * FROM long_tasks WHERE id = ?').get(id); },
    updateLongTask(id, f) { const allow = ['state', 'plan', 'step_idx', 'summary', 'current_task_id', 'current_since']; const sets = []; const vals = []; for (const k of allow) if (f[k] !== undefined) { sets.push(k + ' = ?'); vals.push(f[k]); } if (!sets.length) return; sets.push("updated_at = datetime('now')"); vals.push(id); db.prepare('UPDATE long_tasks SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals); },
    addExport(projectId, kind, dest, size, okFlag, error) { db.prepare('INSERT INTO exports_log (project_id, kind, dest, size, ok, error) VALUES (?,?,?,?,?,?)').run(projectId, kind, dest, size || 0, okFlag ? 1 : 0, error || ''); },
    listExports(limit) { return db.prepare('SELECT * FROM exports_log ORDER BY id DESC LIMIT ?').all(limit || 50); },
    addBuild(projectId, kind, cmd, code, artifact, size) { db.prepare('INSERT INTO builds_log (project_id, kind, cmd, code, artifact, size) VALUES (?,?,?,?,?,?)').run(projectId, kind, cmd, code, artifact || '', size || 0); },
    listBuilds(limit) { return db.prepare('SELECT * FROM builds_log ORDER BY id DESC LIMIT ?').all(limit || 50); },
    touchProject(id) { db.prepare("UPDATE projects SET last_opened = datetime('now') WHERE id = ?").run(id); },
    removeProject(id) { db.prepare('DELETE FROM messages WHERE project_id = ?').run(id); db.prepare('DELETE FROM sessions WHERE project_id = ?').run(id); db.prepare('DELETE FROM projects WHERE id = ?').run(id); return { removed: id }; },
    renameSession(id, name) { db.prepare('UPDATE sessions SET name = ? WHERE id = ?').run(name, id); return { renamed: id }; },
    setSessionFavorite(id, fav) { db.prepare('UPDATE sessions SET favorite = ? WHERE id = ?').run(fav ? 1 : 0, id); return { id, favorite: !!fav }; },
    clearMessages(projectId, sessionId) { const r = db.prepare('DELETE FROM messages WHERE project_id = ? AND session_id = ?').run(projectId, sessionId); return { cleared: r.changes }; },
    deleteMessage(id) { db.prepare('DELETE FROM messages WHERE id = ?').run(id); return { deleted: id }; },
    ensureSession(projectId, key, name) { db.prepare('INSERT OR IGNORE INTO sessions (project_id, key, name) VALUES (?,?,?)').run(projectId, key, name); return db.prepare('SELECT * FROM sessions WHERE project_id = ? AND key = ?').get(projectId, key); },
    listSessions(projectId) { return db.prepare('SELECT * FROM sessions WHERE project_id = ? ORDER BY id ASC').all(projectId); },
    addMessage(projectId, sessionId, role, content, taskId = '', mode = '') { const i = db.prepare('INSERT INTO messages (project_id, session_id, role, content, task_id, mode) VALUES (?,?,?,?,?,?)').run(projectId, sessionId, role, content, taskId, mode); return i.lastInsertRowid; },
    listMessages(projectId, sessionId, limit = 100, beforeId = null) { const rows = beforeId ? db.prepare('SELECT * FROM messages WHERE project_id = ? AND session_id = ? AND id < ? ORDER BY id DESC LIMIT ?').all(projectId, sessionId, beforeId, limit) : db.prepare('SELECT * FROM messages WHERE project_id = ? AND session_id = ? ORDER BY id DESC LIMIT ?').all(projectId, sessionId, limit); return rows.reverse(); },
    searchMessages(projectId, q, limit = 100) { return db.prepare('SELECT * FROM messages WHERE project_id = ? AND content LIKE ? ORDER BY id DESC LIMIT ?').all(projectId, '%' + q + '%', limit); },
    getSetting(k, fb = null) { const r = db.prepare('SELECT value FROM settings WHERE key = ?').get(k); return r ? r.value : fb; },
    setSetting(k, v) { db.prepare('INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k, String(v)); },
    close() { db.close(); }
  };
}
module.exports = { openDb };
