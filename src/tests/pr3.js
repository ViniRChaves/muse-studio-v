'use strict';
/* PR3 — PUBLIC READY sec. 26: Agent Provider Interface. */
const PV = require('../core/providers');
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } }
function eq(name, a, b) { ok(name + ' [' + a + ']', a === b); }
eq('providers: exatamente 1 implementado', PV.list().filter(p => p.implemented).length, 1);
eq('providers: id', PV.list()[0].id, 'muse-gadget');
ok('providers: capacidades reais', PV.list()[0].capabilities.includes('agent-tasks'));
eq('describe win modo wsl', PV.describe('muse-gadget', 'win32', true).mode, 'wsl');
eq('describe win validado e2e', PV.describe('muse-gadget', 'win32', true).validated, 'windows-wsl-e2e');
eq('describe win ligado', PV.describe('muse-gadget', 'win32', true).status, 'connected');
eq('describe linux nao validado', PV.describe('muse-gadget', 'linux', false).validated, 'not-validated-e2e');
eq('describe mac modo unknown', PV.describe('muse-gadget', 'darwin', false).mode, 'unknown');
eq('describe inexistente = null', PV.describe('outro', 'win32', true), null);
console.log('RESULTADO PR3: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
