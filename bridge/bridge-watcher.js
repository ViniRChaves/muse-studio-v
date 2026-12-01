'use strict';
// MUSE STUDIO - Ponte v3 (WSL). Workers paralelos por sessao (max global 3,
// 1 por sessao), estados por tarefa, cancelamento por sinal com fases
// honestas, watchdog de timeout, deduplicacao persistente por identidade,
// recuperacao pos-crash sem reenvio silencioso, suporte a imagens.
// Escritas de estado/resposta sao atomicas (tmp+rename). Eventos em
// events.jsonl sao apenas acoes reais desta ponte. Sem metricas de tokens:
// o SDK nao as expoe e a ponte nao as inventa.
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
const GRACE_MS = Number(process.env.BRIDGE_TIMEOUT_GRACE_MS || 30000);
const RECOVERY_MS = Number(process.env.BRIDGE_RECOVERY_MS || 180000);
const RECOVERY_MAX_RESUB = 3;
const PYBIN = process.env.MUSEGADGET_PYTHON || '/opt/musegadget/venv/bin/python3';
const UNCERTAIN_MSG = 'A conexao com a Muse foi interrompida enquanto aguardavamos a resposta. A sua solicitacao pode ter sido recebida pela Muse, mas a resposta nao foi recuperada. Evite reenviar a tarefa ate confirmar o estado dela no chat da Muse.';
const DEDUP_WINDOW_MS = 600000;
for (const d of [INBOX, OUTBOX, STATUS, CANCEL, SESSIONS]) fs.mkdirSync(d, { recursive: true });
function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }
function writeJsonAtomic(file, obj) { const tmp = file + '.tmp-' + process.pid; fs.writeFileSync(tmp, JSON.stringify(obj, null, 2)); fs.renameSync(tmp, file); }
function event(type, data) { try { fs.appendFileSync(path.join(BASE, 'events.jsonl'), JSON.stringify(Object.assign({ ts: new Date().toISOString(), type }, data || {})) + '\n'); } catch (e) {} }
function setStatus(id, state, extra) {
  const cur = readJson(path.join(STATUS, id + '.json')) || {};
  const next = Object.assign({}, cur, { taskId: id, state, updatedAt: new Date().toISOString() }, extra || {});
  writeJsonAtomic(path.join(STATUS, id + '.json'), next);
  return next;
}
function heartbeat() {
  writeJsonAtomic(path.join(BASE, 'heartbeat.json'), { ts: new Date().toISOString(), state: running.size ? 'working' : 'idle', pid: process.pid, running: Array.from(running.keys()), queued: queue.length, version: 3 });
}
function sessionFor(projectKey) {
  const f = path.join(SESSIONS, String(projectKey).replace(/[^a-zA-Z0-9_-]/g, '_') + '.json');
  const cur = readJson(f);
  if (cur && cur.sessionId) return cur.sessionId;
  const id = crypto.randomUUID();
  writeJsonAtomic(f, { sessionId: id, projectKey, createdAt: new Date().toISOString() });
  return id;
}
function rotateSession(projectKey) {
  const f = path.join(SESSIONS, String(projectKey).replace(/[^a-zA-Z0-9_-]/g, '_') + '.json');
  const prev = readJson(f);
  const id = crypto.randomUUID();
  writeJsonAtomic(f, { sessionId: id, projectKey, createdAt: new Date().toISOString(), rotatedAt: new Date().toISOString(), previousSessionId: prev ? prev.sessionId : null });
  return id;
}
// Registo de deduplicacao persistente: fingerprint -> { taskId, at, state }
const DEDUP_FILE = path.join(BASE, 'dedup.json');
let dedup = readJson(DEDUP_FILE) || {};
function dedupSave() { const now = Date.now(); for (const k of Object.keys(dedup)) if (now - dedup[k].at > 3600000) delete dedup[k]; try { writeJsonAtomic(DEDUP_FILE, dedup); } catch (e) {} }
function fingerprintOf(task) {
  if (task.fingerprint) return task.fingerprint;
  return crypto.createHash('sha256').update([task.projectKey || 'default', task.context || '', task.prompt, task.imageWsl || '', String(Math.min(Math.max(Number(task.timeoutSec) || 300, 1), 600))].join('\n')).digest('hex');
}
// Recuperacao: tarefas que estavam 'sent'/'working' quando a ponte caiu NAO sao
// reenviadas (a mensagem pode ter chegado a Muse); sao marcadas interrompidas.
function recover() {
  for (const f of fs.readdirSync(INBOX).filter(x => x.endsWith('.json'))) {
    const task = readJson(path.join(INBOX, f));
    if (!task || !task.id) continue;
    const st = readJson(path.join(STATUS, task.id + '.json'));
    if (st && (st.state === 'sent' || st.state === 'working' || st.state === 'recovering')) {
      writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId: st.sessionId || null, finishedAt: new Date().toISOString(), ok: false, reply: '', error: 'Tarefa interrompida pela queda da ponte. A mensagem pode ter sido entregue a Muse; nao foi reenviada automaticamente. Verifica o chat no app Muse antes de repetir.', interrupted: true });
      setStatus(task.id, 'interrupted');
      fs.renameSync(path.join(INBOX, f), path.join(INBOX, f + '.done'));
      event('task_interrupted_recovered', { taskId: task.id });
    }
  }
}
const queue = [];
const running = new Map();
const busySessions = new Set();
function enqueueFromInbox() {
  for (const f of fs.readdirSync(INBOX).filter(x => x.endsWith('.json')).sort()) {
    const full = path.join(INBOX, f);
    const task = readJson(full);
    if (!task || !task.id) { try { fs.renameSync(full, full + '.bad'); } catch (e) {} continue; }
    if (queue.some(q => q.id === task.id) || running.has(task.id)) continue;
    if (readJson(path.join(OUTBOX, task.id + '.json'))) { try { fs.renameSync(full, full + '.done'); } catch (e) {} continue; }
    const fp = fingerprintOf(task);
    const prior = dedup[fp];
    if (prior && prior.taskId !== task.id && (prior.state === 'queued' || prior.state === 'working' || Date.now() - prior.at < DEDUP_WINDOW_MS)) {
      setStatus(task.id, 'deduplicated', { projectKey: task.projectKey || 'default', duplicateOf: prior.taskId });
      try { fs.renameSync(full, full + '.done'); } catch (e) {}
      event('task_deduplicated', { taskId: task.id, duplicateOf: prior.taskId });
      continue;
    }
    dedup[fp] = { taskId: task.id, at: Date.now(), state: 'queued' }; dedupSave();
    queue.push(task);
    if (!readJson(path.join(STATUS, task.id + '.json'))) setStatus(task.id, 'queued', { projectKey: task.projectKey || 'default' });
    event('task_received', { taskId: task.id, projectKey: task.projectKey || 'default' });
  }
}
function checkCancels() {
  for (const f of fs.readdirSync(CANCEL).filter(x => !x.startsWith('.'))) {
    const id = f.replace(/\.json$/, '');
    const r = running.get(id);
    if (r) { r.cancelRequested = true; r.cancelPhase = 'sent'; killChild(r); event('task_cancel_requested', { taskId: id, phase: 'sent' }); }
    else {
      const qi = queue.findIndex(q => q.id === id);
      if (qi >= 0) { const [t] = queue.splice(qi, 1); finishCancelled(t, sessionFor(t.projectKey || 'default'), 'queued'); }
    }
    try { fs.unlinkSync(path.join(CANCEL, f)); } catch (e) {}
  }
}
function killChild(r) {
  try { process.kill(-r.child.pid, 'SIGTERM'); } catch (e) { try { r.child.kill('SIGTERM'); } catch (e2) {} }
  setTimeout(() => { try { process.kill(-r.child.pid, 'SIGKILL'); } catch (e) { try { r.child.kill('SIGKILL'); } catch (e2) {} } }, 3000);
}
function finishCancelled(task, sessionId, phase) {
  const afterSend = phase === 'sent';
  writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: false, reply: '', error: afterSend ? 'Cancelamento pedido depois do envio para a Muse. A execucao local foi interrompida, mas a Muse pode ja ter recebido a mensagem e pode responder no chat.' : 'Cancelada pelo utilizador antes do envio.', cancelled: true, cancelledAfterSend: afterSend });
  setStatus(task.id, 'cancelled', { cancelPhase: phase });
  const fp = fingerprintOf(task); if (dedup[fp] && dedup[fp].taskId === task.id) { dedup[fp].state = 'cancelled'; dedup[fp].at = Date.now(); dedupSave(); }
  const inboxFile = path.join(INBOX, task.id + '.json');
  if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
  event('task_cancelled', { taskId: task.id, phase });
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
  const timeoutSec = Math.min(Math.max(Number(task.timeoutSec) || 300, 1), 600);
  const args = ['send-user-msg', '--session-id', sessionId, '--wait', String(timeoutSec)];
  if (task.imageWsl && fs.existsSync(task.imageWsl)) args.push('--image', task.imageWsl);
  args.push(prefix + task.prompt);
  const prev = readJson(path.join(STATUS, task.id + '.json')) || {};
  setStatus(task.id, 'working', { sessionId, projectKey: key, startedAt: new Date().toISOString(), attempts: (prev.attempts || 0) + 1 });
  const fp = fingerprintOf(task); if (dedup[fp] && dedup[fp].taskId === task.id) { dedup[fp].state = 'working'; dedupSave(); }
  event('task_sent', { taskId: task.id, sessionId });
  const child = spawn(MUSGADGET, args, { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  const rec = { child, sessionId, cancelRequested: false, cancelPhase: null, timedOut: false, watchdog: null };
  running.set(task.id, rec);
  rec.watchdog = setTimeout(() => { if (running.has(task.id)) { rec.timedOut = true; event('task_timeout_watchdog', { taskId: task.id, timeoutSec }); killChild(rec); } }, (timeoutSec * 1000) + GRACE_MS);
  let out = '', err = '';
  child.stdout.on('data', d => { out += d; });
  child.stderr.on('data', d => { err += d; });
  child.on('close', (code) => {
    if (settled) return; settled = true;
    clearTimeout(rec.watchdog);
    const earlyReply = out.trim();
    const streamFailed = code !== 0 && !rec.cancelRequested && !rec.timedOut && !earlyReply && /reply stream failed|got no answer/i.test(err || '');
    if (streamFailed && !task.recoveryUsed) {
      task.recoveryUsed = true;
      startRecovery(task, key, sessionId, rec);
      heartbeat();
      return;
    }
    running.delete(task.id); busySessions.delete(key);
    if (rec.cancelRequested) { finishCancelled(task, sessionId, rec.cancelPhase || 'sent'); heartbeat(); return; }
    if (rec.timedOut) {
      writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: false, reply: '', error: 'Tempo limite excedido (' + timeoutSec + 's + margem de ' + Math.round(GRACE_MS / 1000) + 's). A mensagem pode ter sido entregue a Muse; a resposta nao chegou a tempo.', timeout: true });
      setStatus(task.id, 'timeout');
      const fp2 = fingerprintOf(task); if (dedup[fp2] && dedup[fp2].taskId === task.id) { dedup[fp2].state = 'timeout'; dedup[fp2].at = Date.now(); dedupSave(); }
      const inboxFile = path.join(INBOX, task.id + '.json');
      if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
      event('task_timeout', { taskId: task.id }); heartbeat(); return;
    }
    const reply = out.trim();
    const ok = code === 0 && reply.length > 0;
    if (!ok && !task.sessionRotated && /not_found|chat not found/i.test((reply || '') + ' ' + (err || ''))) {
      task.sessionRotated = true;
      const ns = rotateSession(key);
      queue.unshift(task); setStatus(task.id, 'queued');
      event('session_rotated', { taskId: task.id, projectKey: key, sessionId: ns }); heartbeat(); return;
    }
    if (!ok && !task.retried && /without a text answer/i.test(reply || err)) {
      task.retried = true; queue.unshift(task); setStatus(task.id, 'queued');
      event('task_retry_empty_answer', { taskId: task.id }); heartbeat(); return;
    }
    writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok, reply: ok ? reply : '', error: ok ? null : (reply || err || ('musegadget saiu com codigo ' + code)).slice(0, 2000) });
    setStatus(task.id, ok ? 'done' : 'error');
    const fp3 = fingerprintOf(task); if (dedup[fp3] && dedup[fp3].taskId === task.id) { dedup[fp3].state = ok ? 'done' : 'error'; dedup[fp3].at = Date.now(); dedupSave(); }
    const inboxFile = path.join(INBOX, task.id + '.json');
    if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
    event(ok ? 'reply_received' : 'task_error', { taskId: task.id, replyPreview: reply.slice(0, 120), error: ok ? undefined : (reply || err).slice(0, 160) });
    event('task_done', { taskId: task.id, ok });
    heartbeat();
  });
  let settled = false;
  child.on('error', (e) => {
    if (settled) return; settled = true;
    clearTimeout(rec.watchdog); running.delete(task.id); busySessions.delete(key);
    writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: false, reply: '', error: 'Falha ao arrancar o executavel da ponte (musegadget): ' + e.message });
    setStatus(task.id, 'error');
    const fpE = fingerprintOf(task); if (dedup[fpE] && dedup[fpE].taskId === task.id) { dedup[fpE].state = 'error'; dedup[fpE].at = Date.now(); dedupSave(); }
    const inboxFileE = path.join(INBOX, task.id + '.json');
    if (fs.existsSync(inboxFileE)) try { fs.renameSync(inboxFileE, inboxFileE + '.done'); } catch (e2) {}
    event('task_error', { taskId: task.id, error: 'spawn: ' + e.message }); heartbeat();
  });
}
// Recuperacao de respostas tardias (BUG-001): quando o stream da resposta
// falha DEPOIS do envio, a tarefa NAO e reenviada. A ponte volta a ouvir a
// mesma sessao (1 tarefa por sessao, janela limitada) atraves do helper
// recover.py, que usa a interface local oficial de subscricao do servico
// musegadget. Se a resposta chegar, a tarefa conclui como recuperada; se
// a janela expirar, o estado final e 'uncertain' (remoto desconhecido),
// com uma mensagem profissional — nunca o texto tecnico cru do SDK.
function finishRecovered(task, key, sessionId, text, via) {
  writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: true, reply: text, recovered: true, recoveredVia: via || 'message.assistant' });
  setStatus(task.id, 'done', { recovered: true });
  const fp = fingerprintOf(task); if (dedup[fp] && dedup[fp].taskId === task.id) { dedup[fp].state = 'done'; dedup[fp].at = Date.now(); dedupSave(); }
  const inboxFile = path.join(INBOX, task.id + '.json');
  if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
  event('reply_recovered_late', { taskId: task.id, via: via || 'message.assistant' });
  event('task_done', { taskId: task.id, ok: true, recovered: true });
}
function finishUncertain(task, key, sessionId) {
  writeJsonAtomic(path.join(OUTBOX, task.id + '.json'), { taskId: task.id, sessionId, finishedAt: new Date().toISOString(), ok: false, reply: '', uncertain: true, error: UNCERTAIN_MSG });
  setStatus(task.id, 'uncertain');
  const fp = fingerprintOf(task); if (dedup[fp] && dedup[fp].taskId === task.id) { dedup[fp].state = 'uncertain'; dedup[fp].at = Date.now(); dedupSave(); }
  const inboxFile = path.join(INBOX, task.id + '.json');
  if (fs.existsSync(inboxFile)) try { fs.renameSync(inboxFile, inboxFile + '.done'); } catch (e) {}
  event('task_uncertain', { taskId: task.id });
}
function startRecovery(task, key, sessionId, rec) {
  rec.recovering = true; rec.recoverySettled = false; rec.resub = 0;
  rec.recoveryEndsAt = Date.now() + RECOVERY_MS;
  setStatus(task.id, 'recovering', { sessionId, recoveryEndsAt: new Date(rec.recoveryEndsAt).toISOString() });
  event('task_recovery_started', { taskId: task.id, sessionId, windowMs: RECOVERY_MS });
  const cleanup = () => { running.delete(task.id); busySessions.delete(key); };
  const settleRecovered = (text, via) => { if (rec.recoverySettled) return; rec.recoverySettled = true; clearTimeout(rec.watchdog); cleanup(); finishRecovered(task, key, sessionId, text, via); heartbeat(); };
  const settleUncertain = () => { if (rec.recoverySettled) return; rec.recoverySettled = true; clearTimeout(rec.watchdog); cleanup(); finishUncertain(task, key, sessionId); heartbeat(); };
  const settleCancelled = () => { if (rec.recoverySettled) return; rec.recoverySettled = true; clearTimeout(rec.watchdog); cleanup(); finishCancelled(task, sessionId, 'sent'); heartbeat(); };
  const spawnListener = () => {
    if (rec.recoverySettled) return;
    if (rec.cancelRequested) { settleCancelled(); return; }
    const remaining = Math.max(1, Math.round((rec.recoveryEndsAt - Date.now()) / 1000));
    if (Date.now() >= rec.recoveryEndsAt) { settleUncertain(); return; }
    const helper = spawn(PYBIN, [path.join(BASE, 'recover.py'), '--session-id', sessionId, '--seconds', String(remaining)], { stdio: ['ignore', 'pipe', 'pipe'] });
    rec.child = helper;
    let buf = '';
    helper.stdout.on('data', d => {
      buf += d;
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx); buf = buf.slice(idx + 1);
        let msg = null; try { msg = JSON.parse(line); } catch (e) {}
        if (!msg) continue;
        if (msg.type === 'reply' && msg.text) settleRecovered(String(msg.text), msg.via);
        else if (msg.type === 'ready') event('task_recovery_listening', { taskId: task.id });
      }
    });
    helper.stderr.on('data', () => {});
    helper.on('error', () => { if (!rec.recoverySettled) { event('task_recovery_listener_error', { taskId: task.id }); settleUncertain(); } });
    helper.on('close', () => {
      if (rec.recoverySettled) return;
      if (rec.cancelRequested) { settleCancelled(); return; }
      if (Date.now() < rec.recoveryEndsAt && rec.resub < RECOVERY_MAX_RESUB) {
        rec.resub++;
        event('task_recovery_resubscribe', { taskId: task.id, attempt: rec.resub });
        setTimeout(spawnListener, 1000);
      } else settleUncertain();
    });
  };
  rec.watchdog = setTimeout(() => { if (!rec.recoverySettled) { try { rec.child.kill('SIGKILL'); } catch (e) {} settleUncertain(); } }, RECOVERY_MS + 5000);
  spawnListener();
}
const LOCK = path.join(BASE, 'watcher.lock');
try {
  const oldPid = Number(fs.readFileSync(LOCK, 'utf8').trim());
  if (oldPid && oldPid !== process.pid) { let alive = false; try { process.kill(oldPid, 0); alive = true; } catch (e) { alive = false; } if (alive) { console.log('Ponte ja ativa (pid ' + oldPid + ') - a sair.'); process.exit(0); } }
} catch (e) {}
fs.writeFileSync(LOCK, String(process.pid));
process.on('exit', () => { try { if (Number(fs.readFileSync(LOCK, 'utf8').trim()) === process.pid) fs.unlinkSync(LOCK); } catch (e) {} });
recover();
event('watcher_started', { pid: process.pid, version: 3 });
setInterval(() => { try { enqueueFromInbox(); checkCancels(); tryStart(); heartbeat(); } catch (e) { event('watcher_error', { error: e.message }); } }, POLL_MS);
heartbeat();
console.log('MUSE STUDIO ponte v3 ativa em ' + BASE);
