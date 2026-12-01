'use strict';
/* FOUNDATION F5 — Terminal PTY real (core): sessao interativa via
   @lydell/node-pty. Prova o caminho Unix no WSL/Linux e o caminho Windows/ConPTY
   em Node Windows (comandos equivalentes por plataforma, mesmas assercoes);
   em Electron 45.5.0 ver docs/FOUNDATION_TERMINAL.md. */
const path = require('path'); const os = require('os');
const term = require(path.join(__dirname, '..', 'core', 'term.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, ms, label) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(150); } throw new Error('timeout: ' + label); }
(async () => {
  const av = term.ptyAvailable();
  ok('ptyAvailable ok', av.ok === true);
  let out = ''; let exitCode = null;
  const s = term.createPtySession({ cwd: os.tmpdir(), cols: 80, rows: 24, onData: (id, d) => { out += d; }, onExit: (id, code) => { exitCode = code; } });
  ok('sessao PTY criada com shell', !!s.id && !!s.shell);
  ok('ptyList inclui a sessao', term.ptyList().some(x => x.id === s.id));
  const WIN = process.platform === 'win32';
  const EOL = WIN ? '\r' : '\n';
  term.ptyWrite(s.id, 'echo PTY_$((20+22))' + EOL);
  await waitFor(() => out.includes('PTY_42'), 6000, 'eco avaliado');
  ok('PTY executa e devolve saida avaliada (PTY_42)', out.includes('PTY_42'));
  term.ptyWrite(s.id, WIN ? "[Console]::WriteLine([char]27 + '[31mVERMELHO' + [char]27 + '[0m')" + EOL : 'printf "\\033[31mVERMELHO\\033[0m\\n"\n');
  await waitFor(() => out.includes('VERMELHO'), 6000, 'ansi');
  ok('fluxo bruto com sequencias ANSI (nao e pipe de linhas)', out.includes('[31m'));
  ok('resize aceite', term.ptyResize(s.id, 120, 40) === true);
  term.ptyWrite(s.id, WIN ? 'echo SIZE=$($Host.UI.RawUI.WindowSize.Width)x$($Host.UI.RawUI.WindowSize.Height)' + EOL : 'stty size\n');
  await waitFor(() => WIN ? out.includes('SIZE=120x40') : /40 120/.test(out), 6000, 'tamanho apos resize');
  ok('resize aplicado ao terminal real (' + (WIN ? 'SIZE=120x40' : 'stty 40 120') + ')', WIN ? out.includes('SIZE=120x40') : /40 120/.test(out));
  ok('fecho da sessao', term.ptyClose(s.id) === true);
  let threw = false; try { term.ptyWrite(s.id, 'x'); } catch (e) { threw = true; }
  ok('escrever apos fecho falha honestamente', threw);
  console.log('\nRESULTADO F5: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO F5', e); process.exit(2); });
