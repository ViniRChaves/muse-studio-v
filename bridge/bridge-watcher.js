'use strict';
// MUSE STUDIO - Ponte v2 (WSL). Workers paralelos por sessao (max global 3,
// 1 por sessao), estados por tarefa, cancelamento por sinal, recuperacao
// pos-crash sem reenvio silencioso, suporte a imagens (--image do SDK).
// Eventos em events.jsonl sao apenas acoes reais desta ponte.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const crypto = require('crypto');
const BASE = __dirname;
const INBOX = path.join(BASE, 'inbox');
const OUTBOX = path.join(BASE, 'outbox');
const STATUS = path.join(BASE, 'status');
const CANCEL = path.join(BASE, 'cancel');
const SESSIONS = path.join(BASE, 'sessions');
const MUSGADGET = process.env.MUSEGADGET_BIN || '/opt/musegadget/venv/bin/musegadget';
const MAX_PARALLEL = 3;
const POLL_MS = 1000;
for (const d of [INBOX, OUTBOX, STATUS, CANCEL, SESSIONS]) fs.mkdirSync(d, { recursive: true });
function event(type, data) { try { fs.appendFileSync(path.join(BASE, 'events.jsonl'), JSON.stringify(Object.assign({ ts: new Date().toISOString(), type }, data || {})) + '\n'); } catch (e) {} }
function setStatus(id, state, extra) {
  const cur = readJson(path.join(STATUS, id + '.json')) || {};
  const next = Object.assign({}, cur, { taskId: id, state, updatedAt: new Date().toISOString() }, extra || {});
  fs.writeFileSync(path.join(STATUS, id + '.json'), JSON.stringify(next, null, 2));
  return next;
}
function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }
function heartbeat() {
  fs.writeFileSync(path.join(BASE, 'heartbeat.json'), JSON.stringify({ ts: new Date().toISOString(), state: running.size ? 'working' : 'idle', pid: process.pid, running: Array.from(running.keys()), queued: queue.length, version: 2 }));
}
function sessionFor(projectKey) {
  const f = path.join(SESSIONS, String(projectKey).replace(/[^a-zA-Z0-9_-]/g, '_') + '.json');
  const cur = readJson(f);
  if (cur && cur.sessionId) return cur.sessionId;
  const id = crypto.randomUUID();
  fs.writeFileSync(f, JSON.stringify({ sessionId: id, projectKey, createdAt: new Date().toISOString() }, null, 2));
  return id;
}
function rotateSession(projectKey) {
  const f = path.join(SESSIONS, String(projectKey).replace(/[^a-zA-Z0-9_-]/g, '_') + '.json');
  const prev = readJson(f);
  const id = crypto.randomUUID();
  fs.writeFileSync(f, JSON.stringify({ sessionId: id, projectKey, createdAt: new Date().toISOString(), rotatedAt: new Date().toISOString(), previousSessionId: prev ? prev.sessionId : null }, null, 2));
  return id;
}
// Recuperacao: tarefas que estavam 'sent'/'working' quando a ponte caiu NAO sao
// reenviadas (a mensagem pode ter chegado a Muse); sao marcadas interrompidas.
function recover() {
  for (const f of fs.readdirSync(INBOX).filter(x => x.endsWith('.json'))) {
    const task = readJson(path.join(INBOX, f));
    if (!task || !task.id) continue;
    const st = readJson(path.join(STATUS, task.id + '.json'));
    if (st && (st.state === 'sent' || st.state === 'working')) {
      fs.writeFileSync(path.join(OUTBOX, task.id + '.json'), JSON.stringify({ taskId: task.id, sessionId: st.sessionId || null, finishedAt: new Date().toISOString(), ok: false, reply: '', error: 'Tarefa interrompida pela queda da ponte. A mensagem pode ter sido entregue a Muse; nao foi reenviada automaticamente. Verifica o chat no app Muse antes de repetir.', interrupted: true }, null, 2));
      setStatus(task.id, 'interrupted');
      fs.renameSync(path.join(INBOX, f), path.join(INBOX, f + '.done'));
      event('task_interrupted_recovered', { taskId: task.id });
    }
  }
}
const queue = [];        // tarefas a aguardar worker
const running = new Map(); // taskId -> { child, sessionId, cancelRequested }
const busySessions = new Set();
function enqueueFromInbox() {
  for (const f of fs.readdirSync(INBOX).filter(x => x.endsWith('.json')).sort()) {
    const full = path.join(INBOX, f);
    const task = readJson(full);
    if (!task || !task.id) { try { fs.renameSync(full, full + '.bad'); } catch (e) {} continue; }
    if (queue.some(q => q.id === task.id) || running.has(task.id)) continue;
    if (readJson(path.join(OUTBOX, task.id + '.json'))) { try { fs.renameSync(full, full + '.done'); } catch (e) {} continue; }
    queue.push(task);
    if (!readJson(path.join(STATUS, task.id + '.json'))) setStatus(task.id, 'queued', { projectKey: task.projectKey || 'default' });
    event('task_received', { taskId: task.id, projectKey: task.projectKey || 'default' });
  }
}
function checkCancels() {
  for (const f of fs.readdirSync(CANCEL).filter(x => !x.startsWith('.'))) {
    const id = f.replace(/\.json$/, '');
    const r = running.get(id);
    if (r) { r.cancelRequested = true; try { process.kill(-r.child.pid, 'SIGTERM'); } catch (e) { try { r.child.kill('SIGTERM'); } catch (e2) {} } setTimeout(() => { try { process.kill(-r.child.pid, 'SIGKILL'); } catch (e) { try { r.child.kill('SIGKILL'); } catch (e2) {} } }, 3000); event('task_cancel_requested', { taskId: id }); }
    else {
      const qi = queue.findIndex(q => q.id === id);
      if (qi >= 0) { const [t] = queue.splice(qi, 1); finishCancelled(t, sessionFor(t.projectKey || 'default')); }
    }
    try { fs.unlinkSync(path.join(CANCEL, f)); } catch (e) {}
  }
}
function finishCancelled(task, sessionId) {
  fs.writeFileSync(path.join(OUTBOX, task.id + '.json'), JSON.stringify({ taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: false, reply: '', error: 'Cancelada pelo utilizador.', cancelled: true }, null, 2));
  setStatus(task.id, 'cancelled');
  const inboxFile = path.join(INBOX, task.id + '.json');
  if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
  event('task_cancelled', { taskId: task.id });
}
function tryStart() {
  for (let i = 0; i < queue.length && running.size < MAX_PARALLEL; i++) {
    const task = queue[i];
    const key = task.projectKey || 'default';
    if (busySessions.has(key)) continue;
    queue.splice(i, 1); i--;
    startTask(task);
  }
}
function startTask(task) {
  const key = task.projectKey || 'default';
  const sessionId = sessionFor(key);
  busySessions.add(key);
  const prefix = task.context ? ('[MUSE STUDIO] ' + task.context + '\n\n') : '';
  const args = ['send-user-msg', '--session-id', sessionId, '--wait', String(task.timeoutSec || 300)];
  if (task.imageWsl && fs.existsSync(task.imageWsl)) args.push('--image', task.imageWsl);
  args.push(prefix + task.prompt);
  setStatus(task.id, 'working', { sessionId, projectKey: key, startedAt: new Date().toISOString() });
  event('task_sent', { taskId: task.id, sessionId });
  const child = spawn(MUSGADGET, args, { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const rec = { child, sessionId, cancelRequested: false };
  running.set(task.id, rec);
  let out = '', err = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { err += d; });
  child.on('close', (code) => {
    running.delete(task.id); busySessions.delete(key);
    if (rec.cancelRequested) { finishCancelled(task, sessionId); heartbeat(); return; }
    const reply = out.trim();
    const ok = code === 0 && reply.length > 0;
    // Sessao Muse desapareceu (chat apagado/expirado no lado da Muse): roda a
    // sessao para um UUID novo e tenta UMA vez. A mensagem nao foi entregue.
    if (!ok && !task.sessionRotated && /not_found|chat not found/i.test((reply || '') + ' ' + (err || ''))) {
      task.sessionRotated = true;
      const ns = rotateSession(key);
      queue.unshift(task); setStatus(task.id, 'queued');
      event('session_rotated', { taskId: task.id, projectKey: key, sessionId: ns }); heartbeat(); return;
    }
    // Resposta vazia da Muse ("finished without a text answer"): 1 retry seguro.
    if (!ok && !task.retried && /without a text answer/i.test(reply || err)) {
      task.retried = true; queue.unshift(task); setStatus(task.id, 'queued');
      event('task_retry_empty_answer', { taskId: task.id }); heartbeat(); return;
    }
    fs.writeFileSync(path.join(OUTBOX, task.id + '.json'), JSON.stringify({ taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok, reply: ok ? reply : '', error: ok ? null : (reply || err || ('musegadget saiu com codigo ' + code)).slice(0, 2000) }, null, 2));
    setStatus(task.id, ok ? 'done' : 'error');
    const inboxFile = path.join(INBOX, task.id + '.json');
    if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
    event(ok ? 'reply_received' : 'task_error', { taskId: task.id, replyPreview: reply.slice(0, 120), error: ok ? undefined : (reply || err).slice(0, 160) });
    event('task_done', { taskId: task.id, ok });
    heartbeat();
  });
  child.on('error', (e) => { event('watcher_error', { taskId: task.id, error: e.message }); });
}
// Instancia unica por LOCK com pid verificado: heartbeat fresco de um processo
// MORTO nao bloqueia o rearranque (a recuperacao corre a seguir).
const LOCK = path.join(BASE, 'watcher.lock');
try {
  const oldPid = Number(fs.readFileSync(LOCK, 'utf8').trim());
  if (oldPid && oldPid !== process.pid) { let alive = false; try { process.kill(oldPid, 0); alive = true; } catch (e) { alive = false; } if (alive) { console.log('Ponte ja ativa (pid ' + oldPid + ') - a sair.'); process.exit(0); } }
} catch (e) {}
fs.writeFileSync(LOCK, String(process.pid));
process.on('exit', () => { try { if (Number(fs.readFileSync(LOCK, 'utf8').trim()) === process.pid) fs.unlinkSync(LOCK); } catch (e) {} });
recover();
event('watcher_started', { pid: process.pid, version: 2 });
setInterval(() => { try { enqueueFromInbox(); checkCancels(); tryStart(); heartbeat(); } catch (e) { event('watcher_error', { error: e.message }); } }, POLL_MS);
heartbeat();
console.log('MUSE STUDIO ponte v2 ativa em ' + BASE);
