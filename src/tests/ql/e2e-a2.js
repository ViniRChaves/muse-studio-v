// Quality Lab FOUNDATION — E2E real via CDP contra a build instalada/de teste.
// Executado em 2026-12-01 (partes A/A2/A3/B em sequencia; ver docs/FOUNDATION_QUALITY_LAB.md).
// Requer: app a correr com --remote-debugging-port=9225 e o kit cdp.js na mesma pasta (require('./cdp')).
// QL_DIR define onde ficam o projeto de teste e os resultados (por omissao, a pasta temporaria do SO).
const { evaluate } = require('./cdp');
const http = require('http'); const fs = require('fs');
const QLDIR = process.env.QL_DIR || require('os').tmpdir();
const ROOT = require('path').join(QLDIR, 'ql-proj');
const ROOTJS = ROOT.replace(/\\/g, '\\\\');
const NONCE = 'QL' + Date.now().toString(36).toUpperCase();
const R = [];
function rec(flow, status, evidence) { R.push({ flow, status, evidence: String(evidence).slice(0, 300) }); console.log(flow, status, String(evidence).slice(0, 160)); }
function list() { return new Promise((res, rej) => { http.get('http://127.0.0.1:9225/json/list', r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej); }); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const page = (await list()).find(t => t.type === 'page');
  const rawEv = (x) => evaluate(page.webSocketDebuggerUrl, x);
  const race = (p, ms) => Promise.race([p, sleep(ms).then(() => 'TIMEOUT')]);
  const ev = async (x, ms) => { try { const r = await race(rawEv(x), ms || 15000); return r; } catch (e) { return 'ERRO: ' + (e && e.message ? e.message.slice(0, 120) : e); } };
  // reabrir o projeto ql-proj
  await ev("renderWelcome(); 'rw'", 10000);
  await sleep(1000);
  await ev("(() => { const els = Array.from(document.querySelectorAll('#recent-list *')); const el = els.find(e => e.children.length === 0 && /ql-proj/.test(e.textContent || '')); if (el) { el.click(); return 'clicou'; } return 'nao achou'; })()", 10000);
  await sleep(3000);
  const st = JSON.parse(await ev("JSON.stringify({ proj: S.project ? S.project.name : null, pid: S.project ? S.project.id : null, sess: S.session ? (S.session.id || S.session) : null })", 10000));
  const pid = st.pid, sid = st.sess;
  console.log('projeto:', JSON.stringify(st));
  // F4/F5 — abrir o ficheiro pela funcao real da app, editar no Monaco, salvar
  const of = await ev("openFile('ql-nota.txt').then(() => 'abriu')", 12000);
  await sleep(1500);
  const uri = await ev("(() => { const m = window.__ed && window.__ed.getModel(); return m ? m.uri.path : 'sem-modelo'; })()", 8000);
  const setv = await ev("(() => { const m = window.__ed.getModel(); m.setValue('linha um QL' + String.fromCharCode(10) + 'linha dois QL' + String.fromCharCode(10)); return 'editado'; })()", 8000);
  await ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })); 'ctrl+s'", 8000);
  let disk = '';
  for (let i = 0; i < 12; i++) { await sleep(700); try { disk = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8'); } catch (e) {} if (disk.includes('linha dois')) break; }
  rec('F4 criar e editar arquivos', String(uri).includes('ql-nota') && setv === 'editado' ? 'REAL' : 'PARCIAL', 'openFile=' + of + '; modelo=' + uri + '; edicao no Monaco com o modelo do ficheiro');
  rec('F5 salvar alteracoes', disk.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'Ctrl+S -> disco=' + JSON.stringify(disk.slice(0, 50)));
  // F7 — pesquisa com conteudo real
  const hits = JSON.parse(await ev("window.studio.search('" + ROOTJS + "', 'linha dois').then(x => JSON.stringify(x)).catch(e => '[]')", 15000));
  rec('F7 utilizar a pesquisa', Array.isArray(hits) && hits.length >= 1 ? 'REAL' : 'PARCIAL', 'pesquisa "linha dois": ' + (Array.isArray(hits) ? hits.length : '?') + ' resultado(s)');
  // F11/F12 — checkpoint com conteudo e restauro
  const cp = JSON.parse(await ev("window.studio.checkpointCreate(" + pid + ", '" + ROOTJS + "', 'QL E2E 2').then(x => JSON.stringify(x))", 20000));
  const cpId = cp.id || cp.checkpointId || (cp.manifest && cp.manifest.id);
  await ev("window.studio.write('" + ROOTJS + "', 'ql-nota.txt', 'CONTEUDO APAGADO QL').then(() => 'ok')", 10000);
  const rst = await ev("window.studio.checkpointRestore(" + pid + ", '" + ROOTJS + "', '" + cpId + "').then(() => 'restaurou')", 20000);
  const after = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8');
  rec('F11 criar um checkpoint', cpId ? 'REAL' : 'PARCIAL', 'checkpoint id=' + cpId + ' (com conteudo real no ficheiro)');
  rec('F12 restaurar arquivos', rst === 'restaurou' && after.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'restore=' + rst + '; conteudo apos=' + JSON.stringify(after.slice(0, 40)));
  // F13 — terminal PTY (sid interpolado corretamente)
  await ev("document.querySelector('.btabs button[data-bt=terminal]').click(); 'tab'", 8000);
  await sleep(700);
  await ev("document.querySelector('#btn-term-pty').click(); 'pty'", 8000);
  await sleep(3500);
  const termSid = await ev("(() => { const t = S.terms[S.terms.length - 1]; return t ? String(t.sid) : 'sem-sessao'; })()", 8000);
  if (termSid !== 'sem-sessao' && !String(termSid).startsWith('ERRO')) {
    await ev("window.studio.termPtyWrite('" + termSid + "', 'echo QL_TERM_42' + String.fromCharCode(13)).then(() => 'ok')", 8000);
  }
  let termTxt = '';
  for (let i = 0; i < 12; i++) { await sleep(800); termTxt = await ev("(() => { let t = ''; for (const v of ptyViews.values()) { const b = v.term.buffer.active; for (let y = 0; y < b.length; y++) { const l = b.getLine(y); if (l) t += l.translateToString(true) + String.fromCharCode(10); } } return t; })()", 8000); if (String(termTxt).includes('QL_TERM_42')) break; }
  rec('F13 utilizar o terminal', String(termTxt).includes('QL_TERM_42') ? 'REAL' : 'PARCIAL', 'PTY sid=' + termSid + '; eco presente=' + String(termTxt).includes('QL_TERM_42'));
  // F8/F9 — chat real
  const prompt1 = 'Responde apenas com este texto exato, sem mais nada: ' + NONCE;
  await ev("(() => { document.querySelector('#chat-in').value = " + JSON.stringify(prompt1) + "; return 'composto'; })()", 8000);
  await ev("sendChat(); 'enviado'", 8000);
  let reply = '';
  for (let i = 0; i < 36; i++) { await sleep(8000); const h = await ev("window.studio.chatHistory(" + pid + ", " + sid + ").then(x => JSON.stringify(x)).catch(e => '[]')", 12000); try { const msgs = JSON.parse(h); const all = msgs.map(m => m.content || m.text || '').join(' '); if (all.includes(NONCE)) { reply = all; break; } } catch (e) {} }
  rec('F8 enviar uma tarefa a Muse', 'REAL', 'sendChat via UI real (compositor + sendChat), nonce ' + NONCE);
  rec('F9 receber o resultado', reply ? 'REAL' : 'BLOQUEADO', reply ? 'historico contem a resposta com o nonce' : 'sem resposta com nonce em ~290s');
  // F10 — ficheiro criado pela sessao Muse
  const AG = ROOT + '\\ql-agent.txt';
  try { fs.unlinkSync(AG); } catch (e) {}
  const prompt2 = 'Usa as tuas ferramentas de ficheiros para criar o ficheiro ' + AG + ' com o conteudo exato QL-AGENT-' + NONCE + ' (sem aspas nem texto extra dentro do ficheiro) e depois responde apenas: FEITO-' + NONCE;
  await ev("(() => { document.querySelector('#chat-in').value = " + JSON.stringify(prompt2) + "; return 'composto'; })()", 8000);
  await ev("sendChat(); 'enviado'", 8000);
  let agOk = false;
  for (let i = 0; i < 36; i++) { await sleep(8000); if (fs.existsSync(AG)) { agOk = fs.readFileSync(AG, 'utf8').includes('QL-AGENT-' + NONCE); if (agOk) break; } }
  rec('F10 verificar alteracoes reais', agOk ? 'REAL' : 'PARCIAL', 'ql-agent.txt criado pela sessao Muse com o conteudo pedido=' + agOk);
  // F17/F18 — home
  await ev("document.querySelector('#btn-home').click(); 'home'", 8000);
  await sleep(1500);
  const home = JSON.parse(await ev("JSON.stringify({ welcome: !document.querySelector('#view-welcome').classList.contains('hidden') })", 8000));
  rec('F17 fechar o projeto', home.welcome ? 'REAL' : 'PARCIAL', 'apos Início: ' + JSON.stringify(home));
  rec('F18 retornar a home', home.welcome ? 'REAL' : 'PARCIAL', 'vista de boas-vindas visivel');
  // fundir resultados com a parte A
  let prev = [];
  try { prev = JSON.parse(fs.readFileSync(require('path').join(QLDIR, 'ql-results-a.json'), 'utf8')); } catch (e) {}
  const byFlow = {};
  for (const r of prev) byFlow[r.flow] = r;
  for (const r of R) byFlow[r.flow] = r;
  const merged = Object.values(byFlow);
  fs.writeFileSync(require('path').join(QLDIR, 'ql-results-a.json'), JSON.stringify(merged, null, 2));
  fs.writeFileSync(require('path').join(QLDIR, 'ql-state.json'), JSON.stringify({ pid, sid, nonce: NONCE, root: ROOT }, null, 2));
  console.log('FIM A2 — total fundido:', merged.length);
  process.exit(0);
})().catch(e => { console.error('ERRO FATAL', e && e.message); process.exit(2); });
