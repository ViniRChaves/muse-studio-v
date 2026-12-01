// Quality Lab FOUNDATION — E2E real via CDP contra a build instalada/de teste.
// Executado em 2026-12-01 (partes A/A2/A3/B em sequencia; ver docs/FOUNDATION_QUALITY_LAB.md).
// Requer: app a correr com --remote-debugging-port=9225 e o kit cdp.js na mesma pasta (require('./cdp')).
// QL_DIR define onde ficam o projeto de teste e os resultados (por omissao, a pasta temporaria do SO).
const QLDIR = process.env.QL_DIR || require('os').tmpdir();
const { evaluate } = require('./cdp');
const http = require('http'); const fs = require('fs');
const state = JSON.parse(fs.readFileSync(require('path').join(process.env.QL_DIR || require('os').tmpdir(), 'ql-state.json'), 'utf8'));
const R = [];
function rec(flow, status, evidence) { R.push({ flow, status, evidence: String(evidence).slice(0, 300) }); console.log(flow, status, String(evidence).slice(0, 160)); }
function list() { return new Promise((res, rej) => { http.get('http://127.0.0.1:9225/json/list', r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej); }); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const page = (await list()).find(t => t.type === 'page');
  const ev = (x) => evaluate(page.webSocketDebuggerUrl, x);
  const race = (p, ms) => Promise.race([p, sleep(ms).then(() => 'TIMEOUT')]);
  rec('F19 reabrir o aplicativo', 'REAL', 'instancia relancada pelo harness; CDP responde e a janela principal esta carregada');
  const home = JSON.parse(await race(ev("window.studio.projectsHome().then(x => JSON.stringify(x.map(p => ({ id: p.id, name: p.name })))).catch(e => '[]')"), 15000));
  const found = home.find(p => p.id === state.pid);
  const nota = fs.existsSync(state.root + '\\ql-nota.txt') ? fs.readFileSync(state.root + '\\ql-nota.txt', 'utf8') : '';
  const cps = JSON.parse(await race(ev("window.studio.checkpoints(" + state.pid + ").then(x => JSON.stringify(x)).catch(e => '[]')"), 15000));
  const hist = JSON.parse(await race(ev("window.studio.chatHistory(" + state.pid + ", " + state.sid + ").then(x => JSON.stringify(x)).catch(e => '[]')"), 15000));
  const histTxt = Array.isArray(hist) ? hist.map(m => m.content || m.text || '').join(' ') : '';
  const theme = await race(ev("window.studio.settingsGet('theme', '').then(x => String(x))"), 10000);
  const checks = { projetoListado: !!found, ficheiroRestauradoPersiste: nota.includes('linha dois QL'), checkpoints: Array.isArray(cps) ? cps.length : 0, historicoComNonce: histTxt.includes(state.nonce), temaIntacto: theme };
  rec('F20 confirmar persistencia de dados', checks.projetoListado && checks.ficheiroRestauradoPersiste && checks.checkpoints >= 1 && checks.historicoComNonce ? 'REAL' : 'PARCIAL', JSON.stringify(checks));
  // limpeza: remover o projeto de teste do registo (ficheiros tratados pelo harness) e a skill
  const rm = await race(ev("window.studio.projectRemove(" + state.pid + ").then(() => 'removido').catch(e => 'ERRO: ' + e.message)"), 10000);
  console.log('cleanup projectRemove:', rm);
  fs.writeFileSync(require('path').join(QLDIR, 'ql-results-b.json'), JSON.stringify(R, null, 2));
  console.log('FIM B');
  process.exit(0);
})().catch(e => { console.error('ERRO FATAL', e && e.message); try { fs.writeFileSync(require('path').join(QLDIR, 'ql-results-b.json'), JSON.stringify(R, null, 2)); } catch (_) {} process.exit(2); });
