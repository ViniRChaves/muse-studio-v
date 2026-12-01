'use strict';
// Testes N8 (4.1): redesign — Centro com interfaces dedicadas, marca 4.1,
// barra recolhivel, atalhos. Verificacoes estaticas sobre os artefactos reais.
const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
const R = path.join(__dirname, '..', 'renderer');
const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const app = fs.readFileSync(path.join(R, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(R, 'style.css'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
ok('versao do pacote e 6.2.0 (geracao Muse Studio V, release PUBLIC READY)', pkg.version === '6.2.0');
ok('marca Muse Studio V no cabecalho e no titulo (fonte unica: brand.js)', html.includes('<title>Muse Studio V</title>') && html.includes('Muse Studio V') && !html.includes('ASCENSION') && fs.existsSync(path.join(__dirname, '..', 'core', 'brand.js')));
ok('Centro existe com os 6 separadores dedicados', html.includes('id="hub"') && ['inicio', 'agentes', 'memoria', 'skills', 'automacoes', 'testes'].every(t => html.includes('data-ht="' + t + '"')));
ok('Centro renderiza cada area com dados reais (funcoes por separador)', ['agentes', 'memoria', 'skills', 'automacoes', 'testes'].every(t => app.includes("hubTab === '" + t + "'")) && app.includes('window.studio.teamsRoles') && app.includes('window.studio.memoryHealth') && app.includes('window.studio.automationList') && app.includes('window.studio.qualityRuns'));
ok('atalho Ctrl+J abre o Centro e botao dedicado existe', app.includes("scMatches(e, 'centro')") && app.includes("centro: 'ctrl+j'") && html.includes('id="btn-hub"')); // 5.0 A6: atalhos remapeaveis — Ctrl+J e agora o padrao do mapa SC
ok('barra lateral recolhivel (botao + CSS)', html.includes('id="btn-collapse"') && css.includes('body.side-collapsed #left'));
ok('skills acessiveis sem projeto aberto (correcao do ciclo visual 2)', app.includes("hubTab !== 'skills'"));
ok('contraste do texto secundario reforçado no Centro', css.includes('#hub-body .muted'));
console.log('\nRESULTADO N8: ' + pass + ' PASS, ' + fail + ' FAIL');
if (failures.length) console.log('Falhas:', failures.join(' | '));
process.exit(fail ? 1 : 0);
