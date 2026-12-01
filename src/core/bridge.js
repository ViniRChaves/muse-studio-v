'use strict';
// Cliente da ponte v2 (lado do app): tarefas, estados, cancelamento, eventos.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function safeTaskId(id) { const s = String(id || ''); if (!/^[A-Za-z0-9._-]+$/.test(s) || s.includes('..')) throw new Error('ID de tarefa invalido.'); return s; }
function createBridgeClient(bridgeDir) {
  const inbox = path.join(bridgeDir, 'inbox');
  const outbox = path.join(bridgeDir, 'outbox');
  const statusDir = path.join(bridgeDir, 'status');
  const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  return {
    dir: bridgeDir,
    status() {
      const hb = readJson(path.join(bridgeDir, 'heartbeat.json'));
      if (!hb) return { alive: false, ageSec: null, state: 'sem heartbeat', running: [], queued: 0, version: 0 };
      const ageSec = Math.max(0, Math.round((Date.now() - new Date(hb.ts).getTime()) / 1000));
      return { alive: ageSec < 15, ageSec, state: hb.state, running: hb.running || [], queued: hb.queued || 0, version: hb.version || 1, ts: hb.ts };
    },
    sendTask({ projectKey, prompt, context, timeoutSec, imageWsl }) {
      fs.mkdirSync(inbox, { recursive: true });
      const id = 'task-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
      const fingerprint = crypto.createHash('sha256').update((projectKey || 'default') + '\n' + (context || '') + '\n' + prompt).digest('hex');
      try { for (const f of fs.readdirSync(inbox)) { if (!f.endsWith('.json')) continue; const t = readJson(path.join(inbox, f)); if (t && t.fingerprint === fingerprint && Date.now() - new Date(t.createdAt).getTime() < 600000) return Object.assign({}, t, { deduplicated: true }); } } catch (e) {}
      const task = { id, projectKey: projectKey || 'default', prompt, context: context || '', timeoutSec: Math.min(Math.max(Number(timeoutSec) || 300, 1), 600), imageWsl: imageWsl || null, createdAt: new Date().toISOString(), fingerprint };
      const tmp = path.join(inbox, '.' + id + '.tmp');
      fs.writeFileSync(tmp, JSON.stringify(task, null, 2));
      fs.renameSync(tmp, path.join(inbox, id + '.json'));
      return task;
    },
    getReply(taskId) { return readJson(path.join(outbox, safeTaskId(taskId) + '.json')); },
    taskStatus(taskId) { return readJson(path.join(statusDir, safeTaskId(taskId) + '.json')); },
    cancelTask(taskId) {
      const dir = path.join(bridgeDir, 'cancel');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, safeTaskId(taskId) + '.json'), JSON.stringify({ at: new Date().toISOString() }));
      return true;
    },
    activeTasks() {
      if (!fs.existsSync(statusDir)) return [];
      return fs.readdirSync(statusDir).filter(f => f.endsWith('.json')).map(f => readJson(path.join(statusDir, f))).filter(Boolean).filter(s => ['queued', 'sent', 'working'].includes(s.state)).sort((a, b) => String(a.updatedAt).localeCompare(String(b.updatedAt)));
    },
    tasksHistory(limit = 60) {
      if (!fs.existsSync(statusDir)) return [];
      return fs.readdirSync(statusDir).filter(f => f.endsWith('.json')).map(f => readJson(path.join(statusDir, f))).filter(Boolean).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))).slice(0, limit);
    },
    events(limit = 80) {
      try {
        const lines = fs.readFileSync(path.join(bridgeDir, 'events.jsonl'), 'utf8').trim().split(/\n/).filter(Boolean);
        return lines.slice(-limit).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
      } catch (e) { return []; }
    }
  };
}
module.exports = { createBridgeClient };
