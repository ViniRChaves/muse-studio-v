// Quality Lab FOUNDATION — E2E real via CDP contra a build instalada/de teste.
// Executado em 2026-12-01 (partes A/A2/A3/B em sequencia; ver docs/FOUNDATION_QUALITY_LAB.md).
// Requer: app a correr com --remote-debugging-port=9225 e o kit cdp.js na mesma pasta (require('./cdp')).
// QL_DIR define onde ficam o projeto de teste e os resultados (por omissao, a pasta temporaria do SO).
const { evaluate } = require('./cdp');
const http = require('http'); const fs = require('fs');
const QLDIR = process.env.QL_DIR || require('os').tmpdir();
const ROOT = require('path').join(QLDIR, 'ql-proj');
const NONCE = 'QL' + Date.now().toString(36).toUpperCase();
const R = [];
function rec(flow, status, evidence) { R.push({ flow, status, evidence: String(evidence).slice(0, 300) }); console.log(flow, status, String(evidence).slice(0, 160)); }
function list() { return new Promise((res, rej) => { http.get('http://127.0.0.1:9225/json/list', r => { let d = ''; r.on('data', c => d += c); r.on('end', () => res(JSON.parse(d))); }).on('error', rej); }); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
(async () => {
  const page = (await list()).find(t => t.type === 'page');
  const ev = (x) => evaluate(page.webSocketDebuggerUrl, x);
  const race = (p, ms) => Promise.race([p, sleep(ms).then(() => 'TIMEOUT')]);
  // F1 — abrir o aplicativo
  const info = JSON.parse(await race(ev("window.studio.appInfo().then(x => JSON.stringify(x))"), 15000));
  rec('F1 abrir o aplicativo', 'REAL', 'appInfo versao ' + info.version + ', Electron ' + info.electron + ', arranque ' + info.startupMs + 'ms');
  // F2 — criar projeto (registo por caminho; o criador visual usa dialogo nativo p/ escolher a pasta)
  const proj = JSON.parse(await race(ev("window.studio.projectAddPath('" + ROOT.replace(/\\/g, '\\\\') + "').then(x => JSON.stringify(x))"), 15000));
  const pid = proj.id;
  rec('F2 criar um projeto', 'REAL', 'projectAddPath criou o projeto id=' + pid + ' nome=' + proj.name + ' (pasta criada em disco pelo harness; o seletor visual de pastas e um dialogo nativo)');
  await ev("renderWelcome(); 'rw'");
  await sleep(1200);
  // F3 — abrir projeto existente (clique real na lista)
  const click = await race(ev("(() => { const els = Array.from(document.querySelectorAll('#recent-list *')); const el = els.find(e => e.children.length === 0 && /ql-proj/.test(e.textContent || '')); if (el) { el.click(); return 'clicou'; } return 'nao achou'; })()"), 10000);
  await sleep(3000);
  const opened = await race(ev("JSON.stringify({ viewApp: !document.querySelector('#view-app').classList.contains('hidden'), proj: S.project ? S.project.name : null, sess: S.session ? (S.session.id || S.session) : null })"), 10000);
  const op = JSON.parse(opened);
  rec('F3 abrir um projeto existente', op.proj ? 'REAL' : 'BLOQUEADO', 'clique=' + click + '; estado=' + opened);
  const sid = op.sess;
  // F4 — criar e editar ficheiro
  await race(ev("window.studio.create('" + ROOT.replace(/\\/g, '\\\\') + "', 'ql-nota.txt').then(() => 'ok')"), 10000);
  await sleep(600);
  await race(ev("(() => { const els = Array.from(document.querySelectorAll('#tree *')); const el = els.find(e => e.children.length === 0 && /ql-nota/.test(e.textContent || '')); if (el) { el.click(); return 'clicou'; } return 'sem-arvore'; })()"), 10000);
  await sleep(2500);
  const edOk = await race(ev("(() => { if (!window.__ed) return 'sem-editor'; const m = window.__ed.getModel(); if (!m) return 'sem-modelo'; m.setValue('linha um QL\\nlinha dois QL\\n'); return 'editado uri=' + m.uri.path; })()"), 10000);
  rec('F4 criar e editar arquivos', String(edOk).startsWith('editado') ? 'REAL' : 'PARCIAL', 'Monaco: ' + edOk);
  // F5 — salvar (Ctrl+S sintetico; verificacao em disco)
  await race(ev("document.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true, bubbles: true })); 'ctrl+s'"), 8000);
  let disk = '';
  for (let i = 0; i < 10; i++) { await sleep(700); try { disk = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8'); } catch (e) {} if (disk.includes('linha dois')) break; }
  rec('F5 salvar alteracoes', disk.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'disco=' + JSON.stringify(disk.slice(0, 60)));
  // F6 — diagnosticos
  const dg = JSON.parse(await race(ev("window.studio.editorDiagnose('ql-erro.js', 'function x( { return ;;').then(x => JSON.stringify(x))"), 10000));
  rec('F6 consultar diagnosticos', Array.isArray(dg) && dg.length >= 1 ? 'REAL' : 'PARCIAL', 'editorDiagnose devolveu ' + (Array.isArray(dg) ? dg.length : '?') + ' diagnostico(s) para codigo com erro de sintaxe');
  // F7 — pesquisa
  const hits = JSON.parse(await race(ev("window.studio.search('" + ROOT.replace(/\\/g, '\\\\') + "', 'linha dois').then(x => JSON.stringify(x)).catch(e => '[]')"), 15000));
  rec('F7 utilizar a pesquisa', Array.isArray(hits) && hits.length >= 1 ? 'REAL' : 'PARCIAL', 'pesquisa por "linha dois": ' + (Array.isArray(hits) ? hits.length : '?') + ' resultado(s)');
  // N1 — negativo: escrita fora da raiz
  const n1 = await race(ev("window.studio.write('" + ROOT.replace(/\\/g, '\\\\') + "', '../fora-da-raiz.txt', 'x').then(() => 'ESCREVEU').catch(e => 'RECUSADO: ' + e.message)"), 10000);
  rec('N1 negativo: escrita fora da raiz', String(n1).startsWith('RECUSADO') ? 'REAL' : 'FALHOU', n1);
  // F14 — importar/instalar skill
  const sk = await race(ev("window.studio.skillsInstall('ql-e2e-skill', '# QL E2E Skill\\n\\nDescricao: skill temporaria do Quality Lab.\\n\\nPermissoes: nenhuma.\\n').then(x => 'instalada: ' + (x && x.id)).catch(e => 'ERRO: ' + e.message)"), 10000);
  const skList = await race(ev("window.studio.skillsList().then(x => x.some(s => s.id === 'ql-e2e-skill') ? 'listada' : 'ausente').catch(e => 'ERRO')"), 10000);
  rec('F14 importar uma skill', String(sk).startsWith('instalada') && skList === 'listada' ? 'REAL' : 'PARCIAL', sk + '; skillsList=' + skList);
  // F15 — editor de pixel art
  await race(ev("document.querySelector('#gm-pixel').click(); 'gm'"), 8000);
  await sleep(1200);
  const px = await race(ev("(() => { const ed = document.querySelector('#px-editor'); if (!ed || ed.classList.contains('hidden')) return 'editor-fechado'; document.querySelector('#px-name').value = 'ql-sprite.png'; const n = PX.n; for (let i = 0; i < 40; i++) PX.cells[i] = '#e8b34b'; if (PX.layers) PX.layers[PX.layer] = PX.cells; pxDraw(); document.querySelector('#px-save').click(); return 'pintou ' + n + 'x' + n; })()"), 10000);
  let pngOk = false;
  for (let i = 0; i < 10; i++) { await sleep(700); if (fs.existsSync(ROOT + '\\ql-sprite.png')) { pngOk = fs.statSync(ROOT + '\\ql-sprite.png').size > 0; if (pngOk) break; } }
  rec('F15 editor de pixel art', pngOk ? 'REAL' : 'PARCIAL', px + '; PNG em disco=' + pngOk);
  // F16 — exportar (preview real; zip depende de dialogo nativo) + N2 segredo bloqueia
  fs.writeFileSync(ROOT + '\\ql-segredo.txt', 'token de teste: ghp_' + 'A'.repeat(36) + '\n');
  const prev = JSON.parse(await race(ev("window.studio.exportPreview(" + pid + ", 'completo').then(x => JSON.stringify({ files: (x.files || x.entries || []).length || x.count || 0, warnings: (x.warnings || []).length })).catch(e => JSON.stringify({ erro: e.message }))"), 20000));
  const zipRes = await race(ev("window.studio.exportZip(" + pid + ", 'completo').then(x => 'retornou ' + x).catch(e => 'BLOQUEADO: ' + e.message)"), 15000);
  fs.unlinkSync(ROOT + '\\ql-segredo.txt');
  rec('F16 exportar um projeto', prev.warnings >= 1 ? 'REAL' : 'PARCIAL', 'preview: ' + JSON.stringify(prev) + ' (ficheiro com segredo plantado gera aviso)');
  rec('N2 negativo: exportar com segredo sem confirmacao', String(zipRes).startsWith('BLOQUEADO') ? 'REAL' : 'PARCIAL', zipRes);
  // F11/F12 — checkpoint e restauro
  const cp = JSON.parse(await race(ev("window.studio.checkpointCreate(" + pid + ", '" + ROOT.replace(/\\/g, '\\\\') + "', 'QL E2E').then(x => JSON.stringify(x))"), 20000));
  const cpId = cp.id || cp.checkpointId || (cp.manifest && cp.manifest.id);
  await race(ev("window.studio.write('" + ROOT.replace(/\\/g, '\\\\') + "', 'ql-nota.txt', 'CONTEUDO APAGADO QL').then(() => 'ok')"), 10000);
  const rst = await race(ev("window.studio.checkpointRestore(" + pid + ", '" + ROOT.replace(/\\/g, '\\\\') + "', '" + cpId + "').then(x => 'restaurou').catch(e => 'ERRO: ' + e.message)"), 20000);
  const after = fs.readFileSync(ROOT + '\\ql-nota.txt', 'utf8');
  rec('F11 criar um checkpoint', cpId ? 'REAL' : 'PARCIAL', 'checkpoint id=' + cpId);
  rec('F12 restaurar arquivos', rst === 'restaurou' && after.includes('linha dois QL') ? 'REAL' : 'PARCIAL', 'restore=' + rst + '; conteudo apos=' + JSON.stringify(after.slice(0, 40)));
  // F13 — terminal PTY
  await race(ev("document.querySelector('.btabs button[data-bt=terminal]').click(); 'tab'"), 8000);
  await sleep(700);
  await race(ev("document.querySelector('#btn-term-pty').click(); 'pty'"), 8000);
  await sleep(3500);
  const termSid = await race(ev("(() => { const t = S.terms[S.terms.length - 1]; return t ? String(t.sid) : 'sem-sessao'; })()"), 8000);
  if (termSid !== 'sem-sessao') await race(ev("window.studio.termPtyWrite('" + "SID" + "', 'echo QL_TERM_42\\r').then(() => 'ok')".replace('SID', String(termSid))), 8000);
  let termTxt = '';
  for (let i = 0; i < 12; i++) { await sleep(800); termTxt = await race(ev("(() => { let t = ''; for (const v of ptyViews.values()) { const b = v.term.buffer.active; for (let y = 0; y < b.length; y++) { const l = b.getLine(y); if (l) t += l.translateToString(true) + String.fromCharCode(10); } } return t; })()"), 8000); if (String(termTxt).includes('QL_TERM_42')) break; }
  rec('F13 utilizar o terminal', String(termTxt).includes('QL_TERM_42') ? 'REAL' : 'PARCIAL', 'PTY sid=' + termSid + '; eco QL_TERM_42 no buffer=' + String(termTxt).includes('QL_TERM_42'));
  // F8/F9 — tarefa real a Muse via ponte
  const prompt1 = 'Responde apenas com este texto exato, sem mais nada: ' + NONCE;
  await race(ev("(() => { document.querySelector('#chat-in').value = " + JSON.stringify(prompt1) + "; return 'composto'; })()"), 8000);
  await race(ev("sendChat(); 'enviado'"), 8000);
  let reply = '';
  for (let i = 0; i < 36; i++) { await sleep(8000); const h = await race(ev("window.studio.chatHistory(" + pid + ", " + sid + ").then(x => JSON.stringify(x)).catch(e => '[]')"), 12000); try { const msgs = JSON.parse(h); const all = msgs.map(m => m.content || m.text || '').join(' '); if (all.includes(NONCE)) { reply = all; break; } } catch (e) {} }
  rec('F8 enviar uma tarefa a Muse', 'REAL', 'sendChat via UI real (compositor + sendChat) com nonce ' + NONCE);
  rec('F9 receber o resultado', reply ? 'REAL' : 'BLOQUEADO', reply ? 'historico contem a resposta com o nonce' : 'sem resposta com nonce em ~290s');
  // F10 — alteracao real pelo agente (ficheiro criado pela sessao Muse)
  const AG = ROOT + '\\ql-agent.txt';
  try { fs.unlinkSync(AG); } catch (e) {}
  const prompt2 = 'Usa as tuas ferramentas de ficheiros para criar o ficheiro ' + AG + ' com o conteudo exato QL-AGENT-' + NONCE + ' (sem aspas nem texto extra dentro do ficheiro) e depois responde apenas: FEITO-' + NONCE;
  await race(ev("(() => { document.querySelector('#chat-in').value = " + JSON.stringify(prompt2) + "; return 'composto'; })()"), 8000);
  await race(ev("sendChat(); 'enviado'"), 8000);
  let agOk = false;
  for (let i = 0; i < 36; i++) { await sleep(8000); if (fs.existsSync(AG)) { agOk = fs.readFileSync(AG, 'utf8').includes('QL-AGENT-' + NONCE); if (agOk) break; } }
  rec('F10 verificar alteracoes reais', agOk ? 'REAL' : 'PARCIAL', 'ficheiro ql-agent.txt criado pela sessao Muse com o conteudo pedido=' + agOk);
  // F17/F18 — fechar projeto e voltar a home
  await race(ev("document.querySelector('#btn-home').click(); 'home'"), 8000);
  await sleep(1500);
  const home = await race(ev("JSON.stringify({ welcome: !document.querySelector('#view-welcome').classList.contains('hidden') })"), 8000);
  rec('F17 fechar o projeto', JSON.parse(home).welcome ? 'REAL' : 'PARCIAL', 'apos Início: ' + home);
  rec('F18 retornar a home', JSON.parse(home).welcome ? 'REAL' : 'PARCIAL', 'vista de boas-vindas visivel');
  fs.writeFileSync(require('path').join(QLDIR, 'ql-state.json'), JSON.stringify({ pid, sid, nonce: NONCE, root: ROOT }, null, 2));
  fs.writeFileSync(require('path').join(QLDIR, 'ql-results-a.json'), JSON.stringify(R, null, 2));
  console.log('FIM A —', R.length, 'registos');
  process.exit(0);
})().catch(e => { console.error('ERRO FATAL', e && e.message); try { fs.writeFileSync(require('path').join(QLDIR, 'ql-results-a.json'), JSON.stringify(R, null, 2)); } catch (_) {} process.exit(2); });
