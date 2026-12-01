'use strict';
// Cliente da ponte v3 (lado do app): tarefas, estados, cancelamento com
// fases honestas, estatisticas observaveis. A deduplicacao usa a identidade
// completa da tarefa (projeto + contexto + prompt + imagem + timeout).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
function safeTaskId(id) { const s = String(id || ''); if (!/^[A-Za-z0-9._-]+$/.test(s) || s.includes('..')) throw new Error('ID de tarefa invalido.'); return s; }
const MAX_ACTIVE = 50;
function createBridgeClient(bridgeDir) {
  const inbox = path.join(bridgeDir, 'inbox');
  const outbox = path.join(bridgeDir, 'outbox');
  const statusDir = path.join(bridgeDir, 'status');
  const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
  const client = {
    dir: bridgeDir,
    status() {
      const hb = readJson(path.join(bridgeDir, 'heartbeat.json'));
      if (!hb) return { alive: false, ageSec: null, state: 'sem heartbeat', running: [], queued: 0, version: 0 };
      const ageSec = Math.max(0, Math.round((Date.now() - new Date(hb.ts).getTime()) / 1000));
      return { alive: ageSec < 15, ageSec, state: hb.state, running: hb.running || [], queued: hb.queued || 0, version: hb.version || 1, ts: hb.ts };
    },
    sendTask({ projectKey, prompt, context, timeoutSec, imageWsl }) {
      fs.mkdirSync(inbox, { recursive: true });
      const timeout = Math.min(Math.max(Number(timeoutSec) || 300, 1), 600);
      const fingerprint = crypto.createHash('sha256').update([projectKey || 'default', context || '', prompt, imageWsl || '', String(timeout)].join('\n')).digest('hex');
      const inboxFiles = fs.readdirSync(inbox).filter(f => f.endsWith('.json'));
      try { for (const f of inboxFiles) { const t = readJson(path.join(inbox, f)); if (t && t.fingerprint === fingerprint && Date.now() - new Date(t.createdAt).getTime() < 600000) return Object.assign({}, t, { deduplicated: true }); } } catch (e) {}
      if (inboxFiles.length >= MAX_ACTIVE) throw new Error('Fila da ponte cheia (' + MAX_ACTIVE + ' tarefas por enviar). Aguarda a conclusao de tarefas ou cancela algumas.');
      const id = 'task-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex');
      const task = { id, projectKey: projectKey || 'default', prompt, context: context || '', timeoutSec: timeout, imageWsl: imageWsl || null, createdAt: new Date().toISOString(), fingerprint };
      const tmp = path.join(inbox, '.' + id + '.tmp');
      fs.writeFileSync(tmp, JSON.stringify(task, null, 2));
      fs.renameSync(tmp, path.join(inbox, id + '.json'));
      return task;
    },
    getReply(taskId) { return readJson(path.join(outbox, safeTaskId(taskId) + '.json')); },
    taskStatus(taskId) { return readJson(path.join(statusDir, safeTaskId(taskId) + '.json')); },
    // Cancelamento honesto: a fase diz o que o cancelamento pode garantir.
    // 'queued' = ainda nao saiu; 'sent' = ja foi enviada a Muse (o pedido de
    // cancelamento pode nao impedir a resposta no chat); 'finished'/'unknown'.
    cancelTask(taskId) {
      const id = safeTaskId(taskId);
      const st = client.taskStatus(id);
      let phase;
      if (st && ['done', 'error', 'cancelled', 'interrupted', 'timeout', 'deduplicated', 'uncertain'].includes(st.state)) phase = 'finished';
      else if (st && (st.state === 'working' || st.state === 'sent' || st.state === 'recovering')) phase = 'sent';
      else if (st && st.state === 'queued') phase = 'queued';
      else if (fs.existsSync(path.join(inbox, id + '.json'))) phase = 'queued';
      else phase = 'unknown';
      if (phase === 'finished' || phase === 'unknown') return { requested: false, phase };
      const dir = path.join(bridgeDir, 'cancel');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, id + '.json'), JSON.stringify({ at: new Date().toISOString(), phase }));
      return { requested: true, phase };
    },
    activeTasks() {
      if (!fs.existsSync(statusDir)) return [];
      return fs.readdirSync(statusDir).filter(f => f.endsWith('.json')).map(f => readJson(path.join(statusDir, f))).filter(Boolean).filter(s => ['queued', 'sent', 'working', 'recovering'].includes(s.state)).sort((a, b) => String(a.updatedAt).localeCompare(String(b.updatedAt)));
    },
    tasksHistory(limit = 60) {
      if (!fs.existsSync(statusDir)) return [];
      return fs.readdirSync(statusDir).filter(f => f.endsWith('.json')).map(f => readJson(path.join(statusDir, f))).filter(Boolean).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))).slice(0, limit);
    },
    stats() {
      const all = client.tasksHistory(1000);
      const byState = {};
      for (const t of all) byState[t.state] = (byState[t.state] || 0) + 1;
      const evs = client.events(1);
      return { byState, total: all.length, active: client.activeTasks().length, bridge: client.status(), lastEventAt: evs.length ? evs[evs.length - 1].ts : null };
    },
    events(limit = 80) {
      try {
        const lines = fs.readFileSync(path.join(bridgeDir, 'events.jsonl'), 'utf8').trim().split(/\n/).filter(Boolean);
        return lines.slice(-limit).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
      } catch (e) { return []; }
    }
  };
  return client;
}
module.exports = { createBridgeClient };
