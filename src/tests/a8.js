'use strict';
// Testes A8 (5.0): Time Machine sobre checkpoints reais (criar/restaurar)
// e Git (log + ficheiro numa versao), Diagnostics Center e onboarding.
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const cps = require('../core/checkpoints'); const git = require('../core/git');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a8-'));
  const proj = path.join(tmp, 'proj'); fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, 'a.txt'), 'versao 1');
  const cp = cps.create(path.join(tmp, 'data'), 7, proj, 'antes');
  fs.writeFileSync(path.join(proj, 'a.txt'), 'versao 2');
  const list = cps.list(path.join(tmp, 'data'), 7);
  ok('checkpoint criado e listado', !!cp && list.length === 1);
  await cps.restore(path.join(tmp, 'data'), 7, proj, cp.id || list[0].id);
  ok('restauro do checkpoint repoe o conteudo', fs.readFileSync(path.join(proj, 'a.txt'), 'utf8') === 'versao 1');
  try { execFileSync('git', ['init', '-q', proj]); execFileSync('git', ['-C', proj, 'config', 'user.email', 't@t']); execFileSync('git', ['-C', proj, 'config', 'user.name', 'T']); execFileSync('git', ['-C', proj, 'add', '-A']); execFileSync('git', ['-C', proj, 'commit', '-qm', 'primeiro']); fs.writeFileSync(path.join(proj, 'a.txt'), 'versao 3'); execFileSync('git', ['-C', proj, 'add', '-A']); execFileSync('git', ['-C', proj, 'commit', '-qm', 'segundo']);
    const log = await git.git(proj, ['log', '-30', '--format=%H%x09%ad%x09%s', '--date=short']);
    const lines = String(log.out).split('\n').filter(Boolean);
    ok('git log legivel no formato da Time Machine', log.code === 0 && lines.length === 2 && lines[0].split('\t')[2] === 'segundo');
    const hash1 = lines[1].split('\t')[0];
    const show = await git.git(proj, ['show', hash1 + ':a.txt']);
    ok('git show recupera o ficheiro na versao antiga', show.code === 0 && show.out === 'versao 1');
  } catch (e) { ok('git disponivel para a Time Machine (' + e.message + ')', false); }
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  ok('Diagnostics Center agrega ponte, dados e erros sem segredos', main.includes("studio:diag-center") && main.includes('recentErrors') && app.includes('async function renderDiagCenter'));
  ok('relatorio de diagnostico exportavel', main.includes("studio:diag-report") && main.includes('sem segredos'));
  ok('Time Machine mistura checkpoints, git, builds e exportacoes', app.includes('async function renderTimeMachine') && app.includes('data-tm-restore') && app.includes('data-tm-file'));
  ok('onboarding com passos reais, destaque e persistencia', app.includes('TOUR_STEPS') && app.includes("settingsSet('onboarded', '1')") && app.includes('function startTour'));
  ok('overlays antes do script', html.indexOf('id="diagcenter"') < html.indexOf('app.js') && html.indexOf('id="tour"') < html.indexOf('app.js'));
  console.log('\nRESULTADO A8: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO A8', e); process.exit(2); });
