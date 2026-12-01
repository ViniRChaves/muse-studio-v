'use strict';
// Testes A3 (5.0): ZIP real com CRC, exportacao com exclusao de segredos e
// manifesto com hashes, conversas, deteccao e execucao de builds.
const fs = require('fs'); const os = require('os'); const path = require('path'); const crypto = require('crypto');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const Z = require('../core/zip'); const E = require('../core/exporter'); const B = require('../core/builds'); const T = require('../core/templates');
  const buf = Z.createZip([{ name: 'a.txt', data: 'ola mundo' }, { name: 'dir/b.json', data: JSON.stringify({ x: 1 }) }]);
  const files = Z.extractZip(buf);
  ok('ZIP roundtrip com CRC verificado', files['a.txt'].toString() === 'ola mundo' && JSON.parse(files['dir/b.json'].toString()).x === 1);
  const bad = Buffer.from(buf); bad[40] = bad[40] ^ 0xFF; let crcFail = false; try { Z.extractZip(bad); } catch (e) { crcFail = true; }
  ok('ZIP corrompido detetado (CRC)', crcFail);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-a3-'));
  const proj = T.createFromTemplate(tmp, 'exp1', 'site-html', {}); const root = proj.dir;
  fs.writeFileSync(path.join(root, '.env'), 'SECRET=1'); fs.mkdirSync(path.join(root, 'node_modules', 'y'), { recursive: true }); fs.writeFileSync(path.join(root, 'node_modules', 'y', 'i.js'), 'x');
  fs.writeFileSync(path.join(root, 'chave.pem'), 'KEY');
  const col = E.collect(root, 'completo');
  ok('collect exclui .env, .pem e node_modules', !col.included.some(f => f.rel.includes('.env') || f.rel.includes('node_modules') || f.rel.includes('pem')) && col.excluded.length >= 2);
  const zipPath = path.join(tmp, 'out.zip'); const res = E.exportZip(root, zipPath, 'completo', 'exp1');
  const zfiles = Z.extractZip(fs.readFileSync(zipPath)); const man = JSON.parse(zfiles['MANIFESTO-EXPORTACAO.json'].toString());
  ok('manifesto com SHA-256 confere com o conteudo', man.files.length === res.files && man.files.every(f => crypto.createHash('sha256').update(zfiles[f.path]).digest('hex') === f.sha256));
  const conv = E.conversationText([{ role: 'user', content: 'pergunta', created_at: '2026-12-01' }, { role: 'assistant', content: 'resposta', created_at: '2026-12-01' }], 'md', 'Titulo');
  ok('conversa em Markdown/JSON/HTML gera conteudo real', conv.includes('## user') && conv.includes('resposta') && E.conversationText([], 'json', 't').includes('"messages"') && E.conversationText([{ role: 'u', content: '<x>', created_at: '' }], 'html', 't').includes('&lt;x&gt;'));
  const det = B.detect(root);
  ok('builds: site estatico detetado', det.options.some(o => o.id === 'static-zip'));
  const rb = await B.runBuild(root, 'static-zip', null, { name: 'exp1' });
  ok('build static-zip produz artefacto validado', rb.code === 0 && fs.existsSync(rb.artifact) && rb.size > 100);
  const pyDir = T.createFromTemplate(tmp, 'py1', 'python', {}).dir;
  const rp = await B.runBuild(pyDir, 'py-check', (cwd, cmd, to) => require('../core/term').runCommand(cwd, cmd, to), {});
  ok('build py-check executa de verdade (exit 0)', rp.code === 0);
  const main = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');
  ok('main regista exportacoes e builds na BD', main.includes('db.addExport') && main.includes('db.addBuild') && main.includes("studio:export-zip"));
  const app = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'app.js'), 'utf8');
  ok('menu Exportar real inserido e centros acessiveis', app.includes("label: 'Exportar'") && app.includes('async function openXCenter'));
  const htmlIdx = fs.readFileSync(path.join(__dirname, '..', 'renderer', 'index.html'), 'utf8');
  ok('overlays (xcenter/creator) estao ANTES do script app.js no HTML', htmlIdx.indexOf('id="xcenter"') < htmlIdx.indexOf('app.js') && htmlIdx.indexOf('id="creator"') < htmlIdx.indexOf('app.js'));
  console.log('\nRESULTADO A3: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO A3', e); process.exit(2); });
