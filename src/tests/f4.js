'use strict';
/* FOUNDATION F4 — Privacidade: scanner de segredos + Export Center com avisos.
   Os valores falsos sao montados por concatenacao: nenhum literal de segredo
   existe neste ficheiro. */
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.join(__dirname, '..');
const scan = require(path.join(R, 'core', 'secretscan.js'));
const exporter = require(path.join(R, 'core', 'exporter.js'));
const zip = require(path.join(R, 'core', 'zip.js'));
let pass = 0, fail = 0; const fails = [];
function ok(nome, cond) { if (cond) { pass++; console.log('PASS ' + nome); } else { fail++; fails.push(nome); console.log('FAIL ' + nome); } }
const GH = 'ghp' + '_' + 'A'.repeat(24);
const MG = 'mg' + 'st_' + 'x'.repeat(16);
const SK = 'sk' + '-' + 'b'.repeat(24);
const JWT = 'eyJ' + 'a'.repeat(12) + '.' + 'b'.repeat(12) + '.' + 'c'.repeat(8);
const PK = '-----BEGIN ' + 'PRIVATE' + ' KEY-----';
const kinds = (t) => scan.scanText(t).map(f => f.kind);
ok('deteta token github', kinds('const k = "' + GH + '";').includes('token-github'));
ok('deteta token muse', kinds('x = "' + MG + '"').includes('token-muse'));
ok('deteta chave openai', kinds('x = "' + SK + '"').includes('chave-openai'));
ok('deteta jwt', kinds('h = "' + JWT + '"').includes('jwt'));
ok('deteta chave privada', kinds(PK).includes('chave-privada'));
ok('deteta atribuicao generica', kinds('api_key = "abcd1234efgh"').includes('atribuicao-suspeita'));
ok('sem falso positivo: chamada de funcao', !kinds('const token = getToken();').includes('atribuicao-suspeita'));
ok('sem falso positivo: referencia env', !kinds('const api_key = process.env.API_KEY;').includes('atribuicao-suspeita'));
ok('sem falso positivo: codigo comum', scan.scanText('function soma(a, b) { return a + b; }\nconst nome = "projeto";').length === 0);
const f1 = scan.scanText('const k = "' + GH + '";');
ok('mascara nunca expoe o valor completo', !JSON.stringify(f1).includes(GH) && f1[0].masked.startsWith('ghp_'));
ok('linha reportada corretamente', scan.scanText('linha1\nlinha2\nconst k = "' + GH + '";')[0].line === 3);
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'f4-'));
  fs.writeFileSync(path.join(tmp, 'config.js'), 'module.exports = { gh: "' + GH + '" };\n');
  fs.writeFileSync(path.join(tmp, '.env'), 'SEGREDO=1\n');
  fs.writeFileSync(path.join(tmp, 'leia.md'), '# Projeto limpo\nSem segredos.\n');
  fs.writeFileSync(path.join(tmp, 'bin.dat'), Buffer.concat([Buffer.from(GH), Buffer.from([0, 1, 2])]));
  const c = exporter.collect(tmp, 'completo');
  ok('collect: .env excluido por nome como antes', c.excluded.some(e => e.rel === '.env'));
  ok('collect: aviso para token embutido em codigo', c.warnings.length === 1 && c.warnings[0].rel === 'config.js' && c.warnings[0].findings[0].kind === 'token-github');
  ok('collect: binario com bytes suspeitos ignorado', !c.warnings.some(w => w.rel === 'bin.dat'));
  const dest = path.join(tmp, 'out.zip');
  const r = exporter.exportZip(tmp, dest, 'completo', 'teste');
  ok('exportZip devolve avisos', r.warnings.length === 1);
  const entries = zip.listZip(fs.readFileSync(dest));
  const manText = JSON.stringify(r.manifest);
  ok('manifesto regista o aviso sem o valor', entries.some(e => e.name === 'MANIFESTO-EXPORTACAO.json') && Array.isArray(r.manifest.secretWarnings) && manText.includes('token-github') && !manText.includes(GH));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('\nRESULTADO F4: ' + pass + ' PASS, ' + fail + ' FAIL'); if (fails.length) console.log('Falhas: ' + fails.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO F4', e); process.exit(2); });
