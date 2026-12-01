'use strict';
/* QA6 (POLISH & RELIABILITY 6.2.1) — RELEASE INTEGRITY GATE:
   as ferramentas existem, o verificador estrutural aprova a arvore
   completa e reprova a arvore sem vendor (o cenario da 6.2.0), e o
   workflow de release invoca os gates antes de publicar. */
const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process'); const os = require('os');
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const SRC = path.join(__dirname, '..'); const ROOT = path.join(SRC, '..');
const vp = path.join(SRC, 'tools', 'verify-package.js'); const fg = path.join(SRC, 'tools', 'functional-gate.js');
ok('GATE: verify-package.js existe', fs.existsSync(vp));
ok('GATE: functional-gate.js existe', fs.existsSync(fg));
const rel = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'release.yml'), 'utf8');
ok('GATE: release.yml invoca o gate estrutural nos builds', (rel.match(/verify-package\.js/g) || []).length >= 4);
ok('GATE: release.yml invoca o gate funcional no Windows', rel.includes('functional-gate.js'));
let posOk = false;
try { const out = execFileSync(process.execPath, [vp, SRC], { encoding: 'utf8' }); posOk = out.includes('PASS'); } catch (e) {}
ok('GATE: arvore completa aprova no verificador estrutural', posOk);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa6-'));
fs.cpSync(SRC, tmp, { recursive: true, filter: (s) => !s.includes('node_modules') });
fs.renameSync(path.join(tmp, 'renderer', 'vendor'), path.join(tmp, 'renderer', 'vendor-x'));
let negOk = false;
try { execFileSync(process.execPath, [vp, tmp], { encoding: 'utf8' }); } catch (e) { negOk = String(e.stdout || '') .includes('') && String(e.stderr || '').includes('FALHOU'); }
ok('GATE: arvore sem vendor e REPROVADA (cenario 6.2.0)', negOk);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('\nRESULTADO QA6: ' + pass + ' PASS, ' + fail + ' FAIL');
if (fail) { console.log('FALHAS:', fails.join(' | ')); process.exit(1); }
