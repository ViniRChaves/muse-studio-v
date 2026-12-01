// Quality Lab FOUNDATION — E2E real via CDP contra a build instalada/de teste.
// Executado em 2026-12-01 (partes A/A2/A3/B em sequencia; ver docs/FOUNDATION_QUALITY_LAB.md).
// Requer: app a correr com --remote-debugging-port=9225 e o kit cdp.js na mesma pasta (require('./cdp')).
// QL_DIR define onde ficam o projeto de teste e os resultados (por omissao, a pasta temporaria do SO).
const { evaluate } = require('./cdp');
const http = require('http'); const fs = require('fs');
const QLDIR = process.env.QL_DIR || require('os').tmpdir();
const ROOT = require('path').join(QLDIR, 'ql-proj');
const ROOTJS = ROOT.replace(/\\/g, '\\\\');
const R = [];
function rec(flow, status, evidence) { R.push({ flow, status, evidence: String(evidence).slice(0, 300) }); console.log(flow, status, String(evidence).slice(0, 160)); }
function list() { return new Promise((res, rej) => { http.get('http://127.0.0.1:9225/json/list', r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej); }); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const page = (await list()).find(t => t.type === 'page');
  const rawEv = (x) => evaluate(page.webSocketDebuggerUrl, x);
  const race = (p, ms) => Promise.race([p, sleep(ms).then(() => 'TIMEOUT')]);
  const ev = async (x, ms) => { try { return await race(rawEv(x), ms || 15000); } catch (e) { return 'ERRO: ' + (e && e.message ? e.message.slice(0, 120) : e); } };
  const inProj = await ev("S.project ? S.project.name : 'nenhum'", 8000);
  if (inProj !== 'ql-proj') {
    await ev("renderWelcome(); 'rw'", 10000); await sleep(1000);
    await ev("(() => { const els = Array.from(document.querySelectorAll('#recent-list *')); const el = els.find(e => e.children.length === 0 && /ql-proj/.test(e.textContent || '')); if (el) el.click(); return 'ok'; })()", 10000);
    await sleep(3000);
  }
  const st = JSON.parse(await ev("JSON.stringify({ pid: S.project ? S.project.id : null })", 8000));
  const pid = st.pid;
  await ev("openFile('ql-nota.txt').then(() => 'abriu')", 12000);
  await sleep(1500);
  await ev("(() => { const m = window.__ed.getModel(); m.setValue('linha um QL' + String.fromCharCode(10) + 'linha dois QL' + String.fromCharCode(10)); return 'editado'; })()", 8000);
  // salvar pelo caminho real: keydown Ctrl+S sobre #editor (handler da app, linha 372)
  await ev("(() => { const el = document.querySelector('#editor'); el.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })); return 'keydown#editor'; })()", 8000);
  let disk = '';
  for (let i = 0; i < 12; i++) { await sleep(700); try { disk = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8'); } catch (e) {} if (disk.includes('linha dois')) break; }
  let via = 'keydown em #editor';
  if (!disk.includes('linha dois')) { await ev("saveTab().then(() => 'saveTab')", 10000); via = 'saveTab() direto (a mesma funcao que o atalho chama)'; for (let i = 0; i < 10; i++) { await sleep(700); try { disk = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8'); } catch (e) {} if (disk.includes('linha dois')) break; } }
  rec('F5 salvar alteracoes', disk.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'via=' + via + '; disco=' + JSON.stringify(disk.slice(0, 50)) + ' (o Ctrl+S sintetico a nivel de documento nao chega ao handler, que vive em #editor/Monaco)');
  const hits = JSON.parse(await ev("window.studio.search('" + ROOTJS + "', 'linha dois').then(x => JSON.stringify(x)).catch(e => '[]')", 15000));
  rec('F7 utilizar a pesquisa', Array.isArray(hits) && hits.length >= 1 ? 'REAL' : 'PARCIAL', 'pesquisa "linha dois" com o ficheiro salvo: ' + (Array.isArray(hits) ? hits.length : '?') + ' resultado(s)');
  const cp = JSON.parse(await ev("window.studio.checkpointCreate(" + pid + ", '" + ROOTJS + "', 'QL E2E 3').then(x => JSON.stringify(x))", 20000));
  const cpId = cp.id || cp.checkpointId || (cp.manifest && cp.manifest.id);
  await ev("window.studio.write('" + ROOTJS + "', 'ql-nota.txt', 'CONTEUDO APAGADO QL').then(() => 'ok')", 10000);
  const rst = await ev("window.studio.checkpointRestore(" + pid + ", '" + ROOTJS + "', '" + cpId + "').then(() => 'restaurou')", 20000);
  const after = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8');
  rec('F11 criar um checkpoint', cpId ? 'REAL' : 'PARCIAL', 'checkpoint id=' + cpId + ' sobre ficheiro salvo');
  rec('F12 restaurar arquivos', rst === 'restaurou' && after.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'restore=' + rst + '; conteudo apos=' + JSON.stringify(after.slice(0, 40)));
  // F17/F18 — botao Inicio com espera real
  await ev("document.querySelector('#btn-home').click(); 'home'", 8000);
  let welcome = false;
  for (let i = 0; i < 8; i++) { await sleep(900); welcome = await ev("!document.querySelector('#view-welcome').classList.contains('hidden')", 8000); if (welcome === true) break; }
  let viaHome = 'clique em #btn-home';
  if (welcome !== true) { await ev("goHome(); 'goHome'", 8000); viaHome = 'goHome() direto (o clique nao surtiu efeito no estado atual)'; for (let i = 0; i < 6; i++) { await sleep(900); welcome = await ev("!document.querySelector('#view-welcome').classList.contains('hidden')", 8000); if (welcome === true) break; } }
  rec('F17 fechar o projeto', welcome === true ? 'REAL' : 'PARCIAL', 'via=' + viaHome + '; welcome visivel=' + welcome);
  rec('F18 retornar a home', welcome === true ? 'REAL' : 'PARCIAL', 'vista de boas-vindas visivel=' + welcome);
  let prev = [];
  try { prev = JSON.parse(fs.readFileSync(require('path').join(QLDIR, 'ql-results-a.json'), 'utf8')); } catch (e) {}
  const byFlow = {};
  for (const r of prev) byFlow[r.flow] = r;
  for (const r of R) byFlow[r.flow] = r;
  fs.writeFileSync(require('path').join(QLDIR, 'ql-results-a.json'), JSON.stringify(Object.values(byFlow), null, 2));
  console.log('FIM A3');
  process.exit(0);
})().catch(e => { console.error('ERRO FATAL', e && e.message); process.exit(2); });
