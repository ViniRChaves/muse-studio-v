'use strict';
/* QA2 (POLISH & RELIABILITY 6.2.1) — BUG-001: recuperacao de respostas
   tardias da ponte. Watcher real + musegadget falso (falha de stream) +
   servico falso no socket oficial de subscricao. Cenaios:
   A) resposta tardia chega durante a janela -> tarefa recuperada;
   B) silencio ate expirar a janela -> estado 'uncertain', sem reenvio;
   C) subscricao cai e a ponte volta a ouvir -> resposta recuperada;
   D) caminho normal nao e afetado. */
const fs = require('fs'); const path = require('path'); const os = require('os'); const net = require('net'); const { spawn } = require('child_process');
const R = path.join(__dirname, '..');
const { createBridgeClient } = require(path.join(R, 'core', 'bridge.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, timeoutMs, label) { const t0 = Date.now(); while (Date.now() - t0 < timeoutMs) { const v = fn(); if (v) return v; await sleep(200); } throw new Error('timeout a espera de: ' + label); }
(async () => {
  if (process.platform === 'win32') { console.log('QA2 IGNORADO no Windows: watcher + falsos POSIX.'); console.log('\nRESULTADO QA2: 0 PASS, 0 FAIL (ignorado nesta plataforma)'); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa2-'));
  const bdir = path.join(tmp, 'bridge');
  fs.mkdirSync(bdir, { recursive: true });
  fs.copyFileSync(path.join(R, '..', 'bridge', 'bridge-watcher.js'), path.join(bdir, 'bridge-watcher.js'));
  fs.copyFileSync(path.join(R, '..', 'bridge', 'recover.py'), path.join(bdir, 'recover.py'));
  const counter = path.join(tmp, 'counter.txt');
  const fakeJs = path.join(tmp, 'fake-musegadget.js');
  fs.writeFileSync(fakeJs, "const fs = require('fs'); const args = process.argv.slice(2); const msg = args[args.length - 1] || ''; try { fs.appendFileSync(process.env.FAKE_COUNTER, 'call ' + msg.slice(0, 40) + '\\n'); } catch (e) {} if (msg.includes('FALHA-STREAM')) { console.error('Sent to your Muse, but got no answer: the reply stream failed (ConnectionError)'); process.exit(3); } console.log('resposta falsa');\n");
  const fake = path.join(tmp, 'fake-musegadget');
  fs.writeFileSync(fake, '#!/bin/sh\nexec "' + process.execPath + '" "' + fakeJs + '" "$@"\n');
  fs.chmodSync(fake, 0o755);
  // Servico falso: aceita {"op":"subscribe_chat"} e responde conforme o modo.
  const sockPath = path.join(tmp, 'fake.sock');
  let svcMode = 'late'; let svcConns = 0;
  const server = net.createServer((conn) => {
    svcConns++;
    const myConn = svcConns;
    let buf = '';
    conn.on('data', (d) => {
      buf += d;
      if (!buf.includes('\n')) return;
      const send = (obj) => { try { conn.write(JSON.stringify(obj) + '\n'); } catch (e) {} };
      if (svcMode === 'flaky' && myConn === 1) { send({ type: 'error', error: 'Muse chat subscription ended' }); setTimeout(() => conn.end(), 100); return; }
      send({ type: 'ready' });
      if (svcMode === 'late') setTimeout(() => send({ type: 'chat_event', event: { event: 'message.assistant', payload: { text: 'resposta tardia recuperada' } } }), 600);
      if (svcMode === 'flaky') setTimeout(() => send({ type: 'chat_event', event: { event: 'message.assistant', payload: { text: 'resposta apos reconexao' } } }), 600);
    });
    conn.on('error', () => {});
  });
  await new Promise(r => server.listen(sockPath, r));
  const pybin = fs.existsSync('/opt/musegadget/venv/bin/python3') ? '/opt/musegadget/venv/bin/python3' : 'python3';
  const callsFor = (frag) => { try { return fs.readFileSync(counter, 'utf8').split('\n').filter(l => l.includes(frag)).length; } catch (e) { return 0; } };
  const eventsText = () => { try { return fs.readFileSync(path.join(bdir, 'events.jsonl'), 'utf8'); } catch (e) { return ''; } };
  let watcher = null;
  const startWatcher = (recoveryMs) => {
    const env = Object.assign({}, process.env, { MUSEGADGET_BIN: fake, FAKE_COUNTER: counter, MUSEGADGET_SOCKET: sockPath, MUSEGADGET_PYTHON: pybin, BRIDGE_RECOVERY_MS: String(recoveryMs), BRIDGE_TIMEOUT_GRACE_MS: '600' });
    watcher = spawn(process.execPath, [path.join(bdir, 'bridge-watcher.js')], { env, stdio: 'ignore' });
    return watcher;
  };
  const client = createBridgeClient(bdir);
  try {
    // A) resposta tardia recuperada
    svcMode = 'late';
    startWatcher(15000);
    await waitFor(() => client.status().alive, 8000, 'watcher vivo (A)');
    const tA = client.sendTask({ projectKey: 'qa2a', prompt: 'FALHA-STREAM tardia', timeoutSec: 30 });
    const stRec = await waitFor(() => { const s = client.taskStatus(tA.id); return s && s.state === 'recovering' ? s : null; }, 10000, 'estado recovering (A)');
    ok('A: tarefa entra em recovering apos falha de stream', !!stRec);
    const rA = await waitFor(() => client.getReply(tA.id), 15000, 'resposta A');
    ok('A: resposta tardia recuperada e entregue', rA.ok === true && rA.recovered === true && rA.reply === 'resposta tardia recuperada');
    ok('A: sem reenvio (CLI chamado 1x)', callsFor('tardia') === 1);
    ok('A: eventos de recuperacao registados', eventsText().includes('task_recovery_started') && eventsText().includes('reply_recovered_late'));
    watcher.kill('SIGKILL'); await sleep(500);
    // B) janela expira -> uncertain honesto
    svcMode = 'silent';
    startWatcher(4000);
    await waitFor(() => client.status().alive, 8000, 'watcher vivo (B)');
    const tB = client.sendTask({ projectKey: 'qa2b', prompt: 'FALHA-STREAM silencio', timeoutSec: 30 });
    const rB = await waitFor(() => client.getReply(tB.id), 20000, 'resposta B');
    ok('B: estado final uncertain com mensagem profissional', rB.ok === false && rB.uncertain === true && /Evite reenviar/.test(rB.error || '') && client.taskStatus(tB.id).state === 'uncertain');
    ok('B: sem reenvio (CLI chamado 1x)', callsFor('silencio') === 1);
    ok('B: cancelar uncertain reporta finished', client.cancelTask(tB.id).phase === 'finished');
    watcher.kill('SIGKILL'); await sleep(500);
    // C) subscricao cai -> resubscricao -> resposta
    svcMode = 'flaky'; svcConns = 0;
    startWatcher(15000);
    await waitFor(() => client.status().alive, 8000, 'watcher vivo (C)');
    const tC = client.sendTask({ projectKey: 'qa2c', prompt: 'FALHA-STREAM instavel', timeoutSec: 30 });
    const rC = await waitFor(() => client.getReply(tC.id), 20000, 'resposta C');
    ok('C: resposta recuperada apos reconexao da subscricao', rC.ok === true && rC.recovered === true && rC.reply === 'resposta apos reconexao');
    ok('C: evento de resubscricao registado', eventsText().includes('task_recovery_resubscribe'));
    // D) caminho normal intacto
    const tD = client.sendTask({ projectKey: 'qa2d', prompt: 'ola ponte qa2', timeoutSec: 10 });
    const rD = await waitFor(() => client.getReply(tD.id), 10000, 'resposta D');
    ok('D: tarefa normal conclui sem recuperacao', rD.ok === true && rD.reply === 'resposta falsa' && !rD.recovered);
    watcher.kill('SIGKILL');
  } finally {
    try { if (watcher) watcher.kill('SIGKILL'); } catch (e) {}
    try { server.close(); } catch (e) {}
  }
  console.log('\nRESULTADO QA2: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (fail) { console.log('FALHAS:', fails.join(' | ')); process.exit(1); }
})().catch(e => { console.error('QA2 ERRO', e); process.exit(1); });
