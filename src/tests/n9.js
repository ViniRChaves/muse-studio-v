'use strict';
// Testes N9 (4.1): correcao encontrada nos Desafios — o CLI musegadget rejeita
// --wait > 600; a ponte limita timeoutSec a 600 na origem e no watcher.
const fs = require('fs'); const os = require('os'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n9-'));
  const { createBridgeClient } = require('../core/bridge');
  const b = createBridgeClient(tmp);
  const t = b.sendTask({ projectKey: 'proj-1-principal', prompt: 'teste', timeoutSec: 2400 });
  ok('ponte: timeoutSec de 2400 limitado a 600 (limite real do CLI musegadget)', t.timeoutSec === 600);
  const stored = JSON.parse(fs.readFileSync(path.join(tmp, 'inbox', t.id + '.json'), 'utf8'));
  ok('ponte: ficheiro da tarefa guarda o valor limitado', stored.timeoutSec === 600);
  const t2 = b.sendTask({ projectKey: 'proj-1-principal', prompt: 'teste 2', timeoutSec: 120 });
  ok('ponte: timeouts dentro do limite passam intactos', t2.timeoutSec === 120);
  console.log('\nRESULTADO N9: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N9', e); process.exit(2); });
