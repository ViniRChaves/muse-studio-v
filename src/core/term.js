'use strict';
// NEXUS Terminal (M2): sessoes de shell PERSISTENTES por terminal.
// Cada sessao e um processo shell vivo (cmd.exe / powershell.exe / bash por
// pipes): o diretorio de trabalho, variaveis e processos de longa duracao
// persistem entre comandos, e a saida chega em tempo real por callback.
// As sessoes por linhas usam pipes: aplicacoes TUI de tela cheia (vim, top
// interativo) nao funcionam nelas. Para isso existem as sessoes PTY reais
// (seccao propria abaixo, via @lydell/node-pty + ConPTY). Comandos de linha, REPLs, servidores de desenvolvimento e
// processos longos funcionam e sao testados. Ctrl+C: SIGINT no Unix; no
// Windows a sessao e reiniciada na mesma pasta (nao ha SIGINT por pipe).
const { spawn, execFileSync } = require('child_process');
function childPids(pid) { try { return execFileSync('pgrep', ['-P', String(pid)], { encoding: 'utf8' }).trim().split(/\n/).filter(Boolean).map(Number); } catch (e) { return []; } }
const sessions = new Map();
let seq = 0;
function shellCommand(pref) {
  if (process.platform === 'win32') {
    if (pref === 'powershell') return { cmd: 'powershell.exe', args: ['-NoLogo', '-NoExit', '-Command', '-'] };
    return { cmd: 'cmd.exe', args: [] };
  }
  return { cmd: '/bin/bash', args: ['--norc'] };
}
function createSession({ cwd, shell, onData, onExit }) {
  const id = 'term-' + (++seq) + '-' + Date.now().toString(36);
  const { cmd, args } = shellCommand(shell);
  const child = spawn(cmd, args, { cwd, windowsHide: true, env: Object.assign({}, process.env, { TERM: 'xterm-256color' }) });
  const rec = { id, cwd, shell: shell || (process.platform === 'win32' ? 'cmd' : 'bash'), child, buffer: '', closed: false };
  const push = (d) => { const s = String(d); rec.buffer += s; if (rec.buffer.length > 262144) rec.buffer = rec.buffer.slice(-262144); if (onData) onData(id, s); };
  child.stdout.on('data', push);
  child.stderr.on('data', push);
  child.on('error', (e) => push('[erro ao iniciar shell: ' + e.message + ']\n'));
  child.on('close', (code) => { rec.closed = true; if (onExit) onExit(id, code); });
  sessions.set(id, rec);
  return { id, cwd, shell: rec.shell };
}
function get(id) { const r = sessions.get(id); if (!r) throw new Error('Sessao de terminal inexistente: ' + id); return r; }
function writeLine(id, line) { const r = get(id); if (r.closed) throw new Error('Sessao terminada.'); r.child.stdin.write(String(line) + (process.platform === 'win32' ? '\r\n' : '\n')); return true; }
function writeRaw(id, data) { const r = get(id); if (r.closed) throw new Error('Sessao terminada.'); r.child.stdin.write(String(data)); return true; }
function interrupt(id, respawn) {
  const r = get(id);
  if (process.platform === 'win32') {
    const meta = { cwd: r.cwd, shell: r.shell };
    try { r.child.kill(); } catch (e) {}
    sessions.delete(id);
    if (respawn) { const s = createSession({ cwd: meta.cwd, shell: meta.shell === 'cmd' ? undefined : meta.shell, onData: respawn.onData, onExit: respawn.onExit }); if (respawn.onData) respawn.onData(s.id, '[sessao reiniciada para interromper o processo]\n'); return s; }
    return { interrupted: id, restarted: null };
  }
  const kids = childPids(r.child.pid); if (kids.length) { for (const k of kids) { try { process.kill(k, 'SIGINT'); } catch (e) {} } return { interrupted: id, restarted: null, filhos: kids }; } return { interrupted: id, restarted: null, filhos: [] };
  return { interrupted: id, restarted: null };
}
function close(id) { const r = sessions.get(id); if (r) { if (process.platform !== 'win32') for (const k of childPids(r.child.pid)) { try { process.kill(k, 'SIGTERM'); } catch (e) {} } try { r.child.kill(); } catch (e) {} sessions.delete(id); } return true; }
function list() { return Array.from(sessions.values()).map(r => ({ id: r.id, cwd: r.cwd, shell: r.shell, closed: r.closed })); }
function closeAll() { for (const id of Array.from(sessions.keys())) close(id); }
// Compat v3: comando isolado com timeout (ainda usado por chamadores antigos).
function runCommand(cwd, command, timeoutMs = 30000) {
  return new Promise((resolve) => {
    const isWin = process.platform === 'win32';
    const child = spawn(command, { cwd, shell: isWin ? 'cmd.exe' : '/bin/bash', timeout: timeoutMs });
    let out = '', err = '';
    child.stdout.on('data', d => { out += d; if (out.length > 262144) out = out.slice(-262144); });
    child.stderr.on('data', d => { err += d; if (err.length > 262144) err = err.slice(-262144); });
    child.on('error', e => resolve({ code: -1, out, err: err + e.message }));
    child.on('close', code => resolve({ code, out, err }));
  });
}
/* ---------- PTY real (FOUNDATION) ----------
   Sessoes interativas com pseudo-terminal verdadeiro via @lydell/node-pty
   (binarios N-API pre-compilados; no Windows usa o ConPTY do sistema).
   Verificado em Electron 45.5.0 / Windows 10: spawn de powershell.exe,
   avaliacao de expressao e resize funcionais. Sem o modulo, ptyAvailable()
   devolve ok:false e a UI mantem apenas o terminal por linhas. */
const ptySessions = new Map();
let ptySeq = 0;
let ptyMod = null; let ptyErr = null;
function loadPty() { if (ptyMod || ptyErr) return ptyMod; try { ptyMod = require('@lydell/node-pty'); } catch (e) { ptyErr = e; } return ptyMod; }
function ptyAvailable() { const m = loadPty(); return m ? { ok: true } : { ok: false, error: ptyErr ? ptyErr.message : 'modulo PTY nao carregado' }; }
function ptyShell(pref) { if (process.platform === 'win32') return pref === 'cmd' ? 'cmd.exe' : 'powershell.exe'; return process.env.SHELL || '/bin/bash'; }
function clampDim(v, min, max, dflt) { const n = Number(v); return Number.isFinite(n) ? Math.min(Math.max(Math.round(n), min), max) : dflt; }
function createPtySession({ cwd, shell, cols, rows, onData, onExit }) {
  const m = loadPty(); if (!m) throw new Error('PTY indisponivel: ' + (ptyErr ? ptyErr.message : 'modulo em falta'));
  const id = 'pty-' + (++ptySeq) + '-' + Date.now().toString(36);
  const file = ptyShell(shell);
  const p = m.spawn(file, process.platform === 'win32' && file === 'powershell.exe' ? ['-NoLogo'] : [], { name: 'xterm-256color', cols: clampDim(cols, 20, 500, 80), rows: clampDim(rows, 5, 200, 24), cwd, env: Object.assign({}, process.env, { TERM: 'xterm-256color' }), useConpty: process.platform === 'win32' });
  const rec = { id, cwd, shell: file, pty: p, closed: false };
  p.onData(d => { if (onData) onData(id, d); });
  p.onExit(ev => { rec.closed = true; if (onExit) onExit(id, ev && ev.exitCode); });
  ptySessions.set(id, rec);
  return { id, cwd, shell: file };
}
function ptyGet(id) { const r = ptySessions.get(id); if (!r) throw new Error('Sessao PTY inexistente: ' + id); return r; }
function ptyWrite(id, data) { const r = ptyGet(id); if (r.closed) throw new Error('Sessao PTY terminada.'); r.pty.write(String(data)); return true; }
function ptyResize(id, cols, rows) { const r = ptyGet(id); if (r.closed) return false; r.pty.resize(clampDim(cols, 20, 500, 80), clampDim(rows, 5, 200, 24)); return true; }
function ptyClose(id) { const r = ptySessions.get(id); if (!r) return false; ptySessions.delete(id); r.closed = true; try { r.pty.kill(); } catch (e) {} if (process.platform === 'win32') { const pid = r.pty && r.pty.pid; if (pid) { try { execFileSync('taskkill', ['/PID', String(pid), '/T', '/F'], { timeout: 5000, stdio: 'ignore' }); } catch (e) {} } } return true; }
function ptyCloseAll() { for (const id of Array.from(ptySessions.keys())) ptyClose(id); }
function ptyList() { return Array.from(ptySessions.values()).map(r => ({ id: r.id, cwd: r.cwd, shell: r.shell, closed: r.closed })); }
module.exports = { createSession, writeLine, writeRaw, interrupt, close, list, closeAll, runCommand, ptyAvailable, createPtySession, ptyWrite, ptyResize, ptyClose, ptyCloseAll, ptyList };
