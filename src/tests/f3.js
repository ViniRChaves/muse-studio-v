'use strict';
/* FOUNDATION F3 — Bridge 3.0 comportamental: watcher real + musegadget falso.
   Cobre conclusao, dedup (cliente e watcher), cancelamento nas duas fases,
   watchdog de timeout, rotacao de sessao e recuperacao pos-crash sem reenvio. */
const fs = require('fs'); const path = require('path'); const os = require('os'); const { spawn } = require('child_process');
const R = path.join(__dirname, '..');
const { createBridgeClient } = require(path.join(R, 'core', 'bridge.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, timeoutMs, label) { const t0 = Date.now(); while (Date.now() - t0 < timeoutMs) { const v = fn(); if (v) return v; await sleep(200); } throw new Error('timeout a espera de: ' + label); }
(async () => {
  if (process.platform === 'win32') {
    // O watcher da ponte corre no ambiente Linux/WSL do Gadget SDK (a
    // producao real) e lanca o binario musegadget por spawn direto; o
    // musegadget falso deste teste e um script de shell, que o Windows
    // nao executa por CreateProcess. No Windows o ficheiro nao conta
    // testes: a cobertura comportamental da ponte corre em Linux/WSL
    // (e ao vivo, via E2E do Quality Lab). Aviso explicito, nao um passe.
    console.log('F3 IGNORADO no Windows: watcher + musegadget falso exigem ambiente POSIX (ver docs/FOUNDATION_QUALITY_LAB.md).');
    console.log('\nRESULTADO F3: 0 PASS, 0 FAIL (ignorado nesta plataforma)');
    process.exit(0);
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'f3-'));
  const bdir = path.join(tmp, 'bridge');
  fs.mkdirSync(bdir, { recursive: true });
  fs.copyFileSync(path.join(R, '..', 'bridge', 'bridge-watcher.js'), path.join(bdir, 'bridge-watcher.js'));
  const counter = path.join(tmp, 'counter.txt'); const marker = path.join(tmp, 'marker.txt');
  const fake = path.join(tmp, 'fake-musegadget');
  fs.writeFileSync(fake, "#!/usr/bin/env node\nconst fs = require('fs');\nconst args = process.argv.slice(2); const msg = args[args.length - 1] || '';\ntry { fs.appendFileSync(process.env.FAKE_COUNTER, 'call ' + msg.slice(0, 30) + '\\n'); } catch (e) {}\nif (msg.includes('DEMORA')) { const ms = Number((msg.match(/DEMORA(\\d+)/) || [])[1] || 5000); setTimeout(() => console.log('resposta demorada'), ms); }\nelse if (msg.includes('SESSAO')) { if (!fs.existsSync(process.env.FAKE_MARKER)) { fs.writeFileSync(process.env.FAKE_MARKER, '1'); console.error('chat not found'); process.exit(1); } console.log('resposta apos rotacao'); }\nelse console.log('resposta falsa');\n");
  fs.chmodSync(fake, 0o755);
  const fakeJs = path.join(tmp, 'fake-musegadget.js');
  fs.renameSync(fake, fakeJs);
  fs.writeFileSync(fake, '#!/bin/sh\nexec "' + process.execPath + '" "' + fakeJs + '" "$@"\n');
  fs.chmodSync(fake, 0o755);
  const env = Object.assign({}, process.env, { MUSEGADGET_BIN: fake, FAKE_COUNTER: counter, FAKE_MARKER: marker, BRIDGE_TIMEOUT_GRACE_MS: '600' });
  const callsFor = (frag) => { try { return fs.readFileSync(counter, 'utf8').split('\n').filter(l => l.includes(frag)).length; } catch (e) { return 0; } };
  let watcher = spawn(process.execPath, [path.join(bdir, 'bridge-watcher.js')], { env, stdio: 'ignore' });
  const client = createBridgeClient(bdir);
  try {
    await waitFor(() => client.status().alive, 8000, 'watcher vivo');
    ok('watcher v3 ativo (heartbeat versao 3)', client.status().version === 3);
    // 1) conclusao normal
    const t1 = client.sendTask({ projectKey: 'alfa', prompt: 'ola ponte', timeoutSec: 10 });
    const r1 = await waitFor(() => client.getReply(t1.id), 10000, 'resposta t1');
    ok('tarefa simples conclui com resposta', r1.ok === true && /resposta falsa/.test(r1.reply));
    // 2) dedup no cliente (identidade completa)
    const d1 = client.sendTask({ projectKey: 'beta', prompt: 'mesma coisa', timeoutSec: 10 });
    const d2 = client.sendTask({ projectKey: 'beta', prompt: 'mesma coisa', timeoutSec: 10 });
    ok('cliente: tarefa identica deduplicada', d2.deduplicated === true && d2.id === d1.id);
    const d3 = client.sendTask({ projectKey: 'beta', prompt: 'mesma coisa', timeoutSec: 20 });
    ok('cliente: timeout diferente = identidade diferente', d3.deduplicated !== true && d3.id !== d1.id);
    await waitFor(() => client.taskStatus(d1.id) && client.taskStatus(d1.id).state === 'done', 10000, 'd1 done');
    await waitFor(() => client.taskStatus(d3.id) && client.taskStatus(d3.id).state === 'done', 10000, 'd3 done');
    // 3) dedup no watcher (ficheiros escritos a mao, ids diferentes, mesma fingerprint)
    const fpTask = JSON.parse(fs.readFileSync(path.join(bdir, 'inbox', d1.id + '.json.done'), 'utf8').toString() ? '{}' : '{}');
    const base1 = client.sendTask({ projectKey: 'gama', prompt: 'dedup watcher', timeoutSec: 10 });
    await waitFor(() => client.taskStatus(base1.id) && client.taskStatus(base1.id).state === 'done', 10000, 'base1 done');
    const dupId = 'task-dup-manual-1';
    fs.writeFileSync(path.join(bdir, 'inbox', dupId + '.json'), JSON.stringify({ id: dupId, projectKey: 'gama', prompt: 'dedup watcher', context: '', timeoutSec: 10, imageWsl: null, createdAt: new Date().toISOString(), fingerprint: base1.fingerprint }));
    const dupStatus = await waitFor(() => client.taskStatus(dupId), 8000, 'estado do duplicado');
    ok('watcher: duplicado marcado sem executar', dupStatus.state === 'deduplicated' && dupStatus.duplicateOf === base1.id && callsFor('dedup watcher') === 1);
    // 4+5) cancelamento nas duas fases
    const tA = client.sendTask({ projectKey: 's1', prompt: 'DEMORA8000', timeoutSec: 30 });
    await waitFor(() => client.taskStatus(tA.id) && client.taskStatus(tA.id).state === 'working', 8000, 'tA working');
    const tB = client.sendTask({ projectKey: 's1', prompt: 'segunda da sessao', timeoutSec: 10 });
    await sleep(1300);
    const cB = client.cancelTask(tB.id);
    ok('cancelamento em fila reporta fase queued', cB.requested === true && cB.phase === 'queued');
    const rB = await waitFor(() => client.getReply(tB.id), 8000, 'resposta tB');
    ok('cancelada em fila: nunca enviada', rB.cancelled === true && rB.cancelledAfterSend === false && /antes do envio/.test(rB.error));
    const cA = client.cancelTask(tA.id);
    ok('cancelamento em execucao reporta fase sent', cA.requested === true && cA.phase === 'sent');
    const rA = await waitFor(() => client.getReply(tA.id), 10000, 'resposta tA');
    ok('cancelada em execucao: honestidade pos-envio', rA.cancelled === true && rA.cancelledAfterSend === true && /depois do envio/.test(rA.error));
    ok('cancelar tarefa terminada nao finge', client.cancelTask(t1.id).phase === 'finished');
    // 6) watchdog de timeout
    const tT = client.sendTask({ projectKey: 's3', prompt: 'DEMORA8000', timeoutSec: 1 });
    const rT = await waitFor(() => client.getReply(tT.id), 15000, 'timeout tT');
    ok('watchdog: timeout com estado proprio', rT.timeout === true && client.taskStatus(tT.id).state === 'timeout');
    // 7) rotacao de sessao
    const tS = client.sendTask({ projectKey: 's4', prompt: 'SESSAO por favor', timeoutSec: 10 });
    const rS = await waitFor(() => client.getReply(tS.id), 12000, 'resposta tS');
    ok('rotacao de sessao recupera e responde', rS.ok === true && /rotacao/.test(rS.reply) && client.taskStatus(tS.id).attempts === 2);
    // 8) recuperacao pos-crash sem reenvio
    const tE = client.sendTask({ projectKey: 's2', prompt: 'DEMORA8000 crash', timeoutSec: 30 });
    await waitFor(() => client.taskStatus(tE.id) && client.taskStatus(tE.id).state === 'working', 8000, 'tE working');
    // OBS-001 (resolvida): o estado 'working' e escrito ANTES do spawn do
    // musegadget (bridge-watcher.js) e o filho destacado so regista a chamada
    // quando o seu Node arranca; fotografar a contagem aqui corria com esse
    // arranque e, sob carga, a chamada aterrava depois do kill sem qualquer
    // reenvio (1 !== 0) — foi a falha intermitente da CI do macOS. Esperar
    // pela primeira (e unica) entrega registada torna a comparacao exacta:
    // 1 entrega antes do crash; depois da recuperacao tem de continuar 1.
    await waitFor(() => callsFor('crash') === 1, 8000, 'fake crash iniciado');
    const callsAntes = callsFor('crash');
    watcher.kill('SIGKILL');
    await sleep(600);
    watcher = spawn(process.execPath, [path.join(bdir, 'bridge-watcher.js')], { env, stdio: 'ignore' });
    const rE = await waitFor(() => client.getReply(tE.id), 10000, 'resposta tE');
    console.log('crash calls antes/depois: ' + callsAntes + '/' + callsFor('crash'));
    ok('crash: tarefa marcada interrompida, sem reenvio', rE.interrupted === true && client.taskStatus(tE.id).state === 'interrupted' && callsFor('crash') === callsAntes);
    // 9) observabilidade
    const stats = client.stats();
    ok('stats: contagens por estado coerentes', stats.byState.done >= 3 && stats.total >= 8 && stats.bridge.version === 3);
  } finally {
    try { watcher.kill('SIGKILL'); } catch (e) {}
    await sleep(300);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log('\nRESULTADO F3: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO F3', e); process.exit(2); });
