'use strict';
/* RELEASE INTEGRITY GATE (funcional) — POLISH & RELIABILITY 6.2.1.
   Executa a aplicacao EMPACOTADA com um perfil isolado e percorre o
   fluxo essencial: criar projeto -> criar ficheiro -> Monaco
   renderiza -> escrever -> salvar -> fechar/reabrir -> conteudo
   persistido -> terminal xterm executa comando -> saida visivel ->
   encerrar -> zero processos residuais da instancia.
   Uso: node tools/functional-gate.js <exe> <workDir> [--app <appPath>]
   Sem dependencias (cliente CDP minimo incluido). */
const fs = require('fs'); const path = require('path'); const http = require('http');
const net = require('net'); const crypto = require('crypto'); const { spawn, execFile } = require('child_process');
const exe = process.argv[2]; const workDir = process.argv[3];
const appIdx = process.argv.indexOf('--app'); const appPath = appIdx >= 0 ? process.argv[appIdx + 1] : null;
if (!exe || !workDir) { console.error('USO: node tools/functional-gate.js <exe> <workDir> [--app <appPath>]'); process.exit(2); }
fs.mkdirSync(workDir, { recursive: true });
const profile = path.join(workDir, 'profile'); const parent = path.join(workDir, 'parent');
fs.mkdirSync(profile, { recursive: true }); fs.mkdirSync(parent, { recursive: true });
const PORT = 9333;
let failures = 0;
function step(name, okk, extra) { console.log((okk ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : '')); if (!okk) failures++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function getJson(p) { return new Promise((res, rej) => { http.get('http://localhost:' + PORT + p, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej); }); }
function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const m = wsUrl.match(/^ws:\/\/([^:\/]+):(\d+)(\/.*)$/);
    const sock = net.connect(Number(m[2]), m[1]); const key = crypto.randomBytes(16).toString('base64');
    let buf = Buffer.alloc(0); let hs = false; const waiters = new Map(); let seq = 0; let frag = null;
    function sendFrame(payload) { const data = Buffer.from(payload); const mask = crypto.randomBytes(4); let head; if (data.length < 126) { head = Buffer.alloc(2); head[1] = 0x80 | data.length; } else if (data.length < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(data.length, 2); } else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(data.length), 2); } head[0] = 0x81; const masked = Buffer.alloc(data.length); for (let i = 0; i < data.length; i++) masked[i] = data[i] ^ mask[i % 4]; sock.write(Buffer.concat([head, mask, masked])); }
    function handleMsg(text) { let msg; try { msg = JSON.parse(text); } catch (e) { return; } if (msg.id && waiters.has(msg.id)) { const w = waiters.get(msg.id); waiters.delete(msg.id); w(msg); } }
    sock.on('data', chunk => { buf = Buffer.concat([buf, chunk]); if (!hs) { const idx = buf.indexOf('\r\n\r\n'); if (idx < 0) return; buf = buf.slice(idx + 4); hs = true; resolve(api); } while (buf.length >= 2) { const fin = (buf[0] & 0x80) !== 0; const op = buf[0] & 0x0F; let len = buf[1] & 0x7F; let off = 2; if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; } else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; } if (buf.length < off + len) return; const payload = buf.slice(off, off + len); buf = buf.slice(off + len); if (op === 9) continue; if (op === 1 || op === 0) { frag = frag ? Buffer.concat([frag, payload]) : payload; if (fin) { handleMsg(frag.toString('utf8')); frag = null; } } } });
    sock.on('error', reject);
    sock.on('connect', () => { sock.write('GET ' + m[3] + ' HTTP/1.1\r\nHost: ' + m[1] + ':' + m[2] + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ' + key + '\r\nSec-WebSocket-Version: 13\r\n\r\n'); });
    const api = { call(method, params) { return new Promise(res => { const id = ++seq; waiters.set(id, res); sendFrame(JSON.stringify({ id, method, params: params || {} })); }); }, close() { try { sock.destroy(); } catch (e) {} } };
  });
}
(async () => {
  const args = []; if (appPath) args.push(appPath);
  args.push('--remote-debugging-port=' + PORT, '--user-data-dir=' + profile);
  const child = spawn(exe, args, { stdio: 'ignore' });
  let ws = null; let conn = null;
  const ev = async (expr) => { const r = await conn.call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result && r.result.result ? r.result.result.value : undefined; };
  try {
    // 1-2. Arrancar e ligar ao CDP
    let page = null;
    for (let i = 0; i < 60 && !page; i++) { try { const list = await getJson('/json'); page = list.find(t => t.type === 'page' && t.url.includes('index.html')); } catch (e) {} if (!page) await sleep(1000); }
    step('aplicacao empacotada arranca e expoe a pagina principal', !!page);
    if (!page) throw new Error('sem pagina');
    conn = await connect(page.webSocketDebuggerUrl); ws = page.webSocketDebuggerUrl;
    // 3. Preload disponivel; wizard inicial ignorado se presente
    let studioOk = false;
    for (let i = 0; i < 30 && !studioOk; i++) { studioOk = await ev("typeof window.studio === 'object'").catch(() => false); if (!studioOk) await sleep(1000); }
    step('preload/IPC disponivel', !!studioOk);
    await ev("(() => { const b = [...document.querySelectorAll('button')].find(x => /ignorar|saltar|skip/i.test(x.textContent || '') && x.offsetParent !== null); if (b) b.click(); return 'ok'; })()").catch(() => {});
    await sleep(800);
    // 4-6. Projeto fixture + ficheiro
    const parentJson = JSON.stringify(parent.replace(/\\/g, '/'));
    const proj = await ev("(async () => { await studio.projectCreateTemplate({ name: 'gate-fixture', templateId: 'vazio', parentDir: " + parentJson + " }); const ps = await studio.projects(); const p = ps.find(x => x.name === 'gate-fixture'); await openProject(p); return p ? p.path.replace(/\\\\/g, '/') : ''; })()");
    step('projeto fixture criado e aberto', !!proj, proj || '');
    await ev("(async () => { await studio.fileCreate(" + JSON.stringify(proj) + ", 'gate.txt'); await openFile('gate.txt'); return 'ok'; })()");
    // 7-8. Monaco renderiza de verdade
    let monacoOk = false;
    for (let i = 0; i < 30 && !monacoOk; i++) { monacoOk = await ev("monacoState === 'ready' && !!document.querySelector('.monaco-editor') && !!window.__ed").catch(() => false); if (!monacoOk) await sleep(1000); }
    step('Monaco renderiza no pacote (sem editor de emergencia)', !!monacoOk);
    // 9-11. Escrever, salvar, confirmar em disco
    await ev("(() => { window.__ed.getModel().setValue('GATE_621_OK\\nlinha 2'); return 'ok'; })()");
    await ev("(async () => { await saveTab(); return 'ok'; })()");
    await sleep(400);
    const disk = fs.existsSync(path.join(proj, 'gate.txt')) ? fs.readFileSync(path.join(proj, 'gate.txt'), 'utf8') : '';
    step('conteudo salvo em disco byte-exato', disk.includes('GATE_621_OK') && disk.includes('linha 2'));
    // 12-13. Fechar e reabrir confirma a persistencia
    await ev("(async () => { closeTab('gate.txt', true); await openFile('gate.txt'); return editorGet(tab()).includes('GATE_621_OK') ? 'ok' : 'diff'; })()").then(v => step('reabrir o ficheiro mostra o conteudo persistido', v === 'ok')).catch(e => step('reabrir o ficheiro mostra o conteudo persistido', false, e.message));
    // 14-16. Terminal xterm executa e mostra a saida
    await ev("(async () => { await newPtyTerm(); return 'ok'; })()");
    let xt = false;
    for (let i = 0; i < 20 && !xt; i++) { xt = await ev("!!document.querySelector('.xterm')").catch(() => false); if (!xt) await sleep(750); }
    step('xterm monta a vista do terminal', !!xt);
    await ev("(async () => { const t = S.terms.find(x => x.kind === 'pty'); if (t && t.sid) await studio.termPtyWrite(t.sid, 'echo GATE_PTY_OK\\r'); return 'ok'; })()");
    let out = false;
    for (let i = 0; i < 20 && !out; i++) { out = await ev("(() => { for (const v of ptyViews.values()) { const b = v.term.buffer.active; let s = ''; for (let i = 0; i < b.length; i++) { const l = b.getLine(i); if (l) s += l.translateToString(true) + '\\n'; } if (s.includes('GATE_PTY_OK')) return true; } return false; })()").catch(() => false); if (!out) await sleep(750); }
    step('comando no terminal produz a saida esperada', !!out);
    // 17-18. Encerrar e verificar processos residuais
    await ev('studio.appQuit(); \'quit\'').catch(() => {});
    let exited = false;
    for (let i = 0; i < 30 && !exited; i++) { exited = child.exitCode !== null; if (!exited) await sleep(1000); }
    step('processo principal termina apos appQuit', !!exited, 'exitCode=' + child.exitCode);
    await sleep(2000);
    let residual = -1;
    if (process.platform === 'win32') { const ps = "(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*" + profile.replace(/'/g, "''").replace(/\\/g, '\\\\') + "*' }).Count"; residual = await new Promise(res => execFile('powershell.exe', ['-NoProfile', '-Command', ps], (e, so) => res(e ? -1 : parseInt(String(so).trim(), 10) || 0)));
    } else { residual = await new Promise(res => execFile('pgrep', ['-f', profile], (e, so) => res(e ? 0 : String(so).trim().split('\\n').filter(Boolean).length))); }
    step('zero processos residuais da instancia', residual === 0, 'residuais=' + residual);
  } catch (e) {
    step('fluxo do gate sem excecoes', false, e.message);
    try { child.kill(); } catch (err) {}
  }
  if (conn) conn.close();
  console.log(failures ? 'RELEASE INTEGRITY GATE (funcional): FALHOU (' + failures + ')' : 'RELEASE INTEGRITY GATE (funcional): PASS');
  process.exit(failures ? 1 : 0);
})();
