'use strict';
// Testes M2 (NEXUS): guardian, contexto puro, terminal persistente, listDir lazy.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
const wait = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-m2-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(path.join(proj, 'sub', 'deep'), { recursive: true });
  fs.writeFileSync(path.join(proj, 'a.txt'), 'a'); fs.writeFileSync(path.join(proj, 'sub', 'b.txt'), 'b'); fs.writeFileSync(path.join(proj, 'sub', 'deep', 'c.txt'), 'c');
  // guardian
  const { makeRootValidator, assertHttpUrl } = require('../core/guardian');
  const R = makeRootValidator(() => [{ id: 1, path: proj }]);
  ok('guardian: raiz registada aceite', R(proj) === path.resolve(proj));
  let blocked = false; try { R(path.join(tmp, 'outra')); } catch (e) { blocked = /nao registrada/.test(e.message); }
  ok('guardian: raiz nao registrada bloqueada', blocked);
  ok('guardian: url https aceite', assertHttpUrl('https://exemplo.com/x') === 'https://exemplo.com/x');
  let urlBlocked = false; try { assertHttpUrl('file:///etc/passwd'); } catch (e) { urlBlocked = true; }
  ok('guardian: url file:// bloqueada', urlBlocked);
  // contexto puro
  const { buildProjectContext, winToWsl } = require('../core/context');
  const ctx = buildProjectContext({ project: { name: 'proj', path: 'C:\\Users\\x\\proj' }, sessionName: 'Principal', mode: 'dev', customInstructions: 'Usa sempre testes.' });
  ok('contexto: modo dev incluido', ctx.includes('MODO DESENVOLVIMENTO'));
  ok('contexto: instrucoes personalizadas integrais', ctx.includes('Usa sempre testes.'));
  ok('contexto: caminho WSL convertido', winToWsl('C:\\Users\\x\\proj') === '/mnt/c/Users/x/proj' && ctx.includes('/mnt/c/Users/x/proj'));
  const ctxPlan = buildProjectContext({ project: { name: 'p', path: proj }, sessionName: 'S', mode: 'plano', customInstructions: '' });
  ok('contexto: modo plano diferente de dev', ctxPlan.includes('MODO PLANEJAMENTO') && !ctxPlan.includes('MODO DESENVOLVIMENTO'));
  // listDir: um nivel de cada vez
  const F = require('../core/files');
  const root = F.listDir(proj, '.');
  ok('listDir: nivel raiz sem descendentes', root.length === 2 && root.every(e => e.depth === 0));
  const sub = F.listDir(proj, 'sub');
  ok('listDir: subnivel com depth 1 e sem deep/c.txt', sub.length === 2 && sub.every(e => e.depth === 1) && !sub.some(e => e.name === 'c.txt'));
  let jail = false; try { F.listDir(proj, '..'); } catch (e) { jail = true; }
  ok('listDir: jail mantem-se fora da raiz', jail);
  // terminal persistente (bash no Linux; cmd no Windows — mesmas assercoes,
  // sintaxe da shell da plataforma; no Windows o interrupt da app renasce a
  // sessao via respawn, como faz o handler IPC studio:term-interrupt)
  const WIN = process.platform === 'win32';
  const term = require('../core/term');
  let buf = '';
  const onDataT = (id, c) => { buf += c; };
  const sess = term.createSession({ cwd: proj, onData: onDataT, onExit: () => {} });
  let curId = sess.id;
  term.writeLine(curId, 'cd sub');
  term.writeLine(curId, WIN ? 'cd' : 'pwd');
  term.writeLine(curId, WIN ? 'echo MARCADOR-42' : 'echo MARCADOR-$((6*7))');
  const t0 = Date.now();
  while (!buf.includes('MARCADOR-42') && Date.now() - t0 < 5000) await wait(50);
  ok('terminal: sessao persistente lembra cd (pwd em sub)', buf.includes(path.join(proj, 'sub')));
  ok('terminal: saida em tempo real de comandos sequenciais', buf.includes('MARCADOR-42'));
  term.writeLine(curId, WIN ? 'ping -n 6 127.0.0.1 >nul' : 'sleep 5');
  await wait(150);
  if (WIN) { const r = term.interrupt(curId, { onData: onDataT, onExit: () => {} }); if (r && r.id) curId = r.id; } else term.interrupt(curId);
  term.writeLine(curId, 'echo DEPOIS-INTERRUPT');
  const t1 = Date.now();
  while (!buf.includes('DEPOIS-INTERRUPT') && Date.now() - t1 < 5000) await wait(50);
  ok('terminal: interrupt interrompe o comando longo e a sessao continua viva', buf.includes('DEPOIS-INTERRUPT'));
  ok('terminal: lista de sessoes', term.list().some(x => x.id === curId));
  term.close(curId);
  ok('terminal: fechar sessao', !term.list().some(x => x.id === curId));
  console.log('\nRESULTADO M2: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO M2', e); process.exit(2); });
