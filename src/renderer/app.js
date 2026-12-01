'use strict';
/* MUSE STUDIO 3.0 - renderer. Sem dados fabricados: tudo o que aparece vem do
   disco, da base local ou da ponte. A identidade do agente e "CLAUDE" porque o
   SDK da ponte nao devolve nome nem modelo nas respostas (verificado nos
   arquivos da outbox: taskId/sessionId/ok/reply/error). */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { expanded: new Set(), project: null, session: null, sessions: [], tabs: [], active: null, attach: [], image: null, terms: [], termSeq: 0, activeTerm: null, pending: new Map(), tree: [], changed: new Set(), sel: new Set(), clipboard: null, localEvents: [], layout: 'ide', splitRel: null, gameAsset: null };
let SET = { theme: 'dark', accent: 'silver', accent_hex: '', uiscale: '100', density: 'confortavel', chatside: 'direita', uifont: '13', edfont: 'Consolas', fontsize: '13', wrap: '0', minimap: '0', autosave: '0', autocp: '1', autobridge: '1', notify: '1', termshell: 'auto', lang: 'pt-BR' };
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.remove(), 3400); }
function relOf(abs) { if (!S.project) return abs; const base = S.project.path.replace(/\\/g, '/'); const a = String(abs).replace(/\\/g, '/'); return a.startsWith(base) ? a.slice(base.length).replace(/^\//, '') : a; }
function modal({ title, text, input, okLabel }) {
  return new Promise((resolve) => {
    $('#modal-title').textContent = title || ''; $('#modal-text').textContent = text || '';
    const inp = $('#modal-input'); inp.classList.toggle('hidden', !input); if (input) { inp.value = input.value || ''; inp.placeholder = input.placeholder || ''; }
    $('#modal-ok').textContent = okLabel || 'OK'; $('#modal').classList.remove('hidden');
    if (input) setTimeout(() => inp.focus(), 30);
    const done = (v) => { $('#modal').classList.add('hidden'); $('#modal-ok').onclick = $('#modal-cancel').onclick = null; resolve(v); };
    $('#modal-ok').onclick = () => done(input ? inp.value : true);
    $('#modal-cancel').onclick = () => done(null);
  });
}
/* ---------- arranque / ponte ---------- */
function bootLine(txt, cls) { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; $('#boot-lines').appendChild(d); }
async function boot() {
  bootLine('· interface carregada');
  let st = await window.studio.status().catch(() => null);
  bootLine(st ? '· ponte: ' + (st.bridge.alive ? 'ativa' : 'a arrancar…') : '· ponte: sem resposta', st && st.bridge.alive ? 'ok' : '');
  if (!st || !st.bridge.alive) {
    await window.studio.bridgeEnsure().catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      await new Promise(r => setTimeout(r, 2000));
      st = await window.studio.status().catch(() => null);
      if (st && st.bridge.alive) break;
      if (Date.now() - t0 > 12000) $('#boot-skip').classList.remove('hidden');
    }
  }
  if (st && st.bridge.alive) bootLine('· ponte ativa (watcher v' + st.bridge.version + ')', 'ok');
  else bootLine('· ponte inativa — diagnóstico disponível no topo (✚)', 'bad');
  bootLine('· a abrir o Studio', 'ok');
  setTimeout(() => { $('#boot').style.display = 'none'; }, 500);
}
$('#boot-skip').addEventListener('click', () => { $('#boot').style.display = 'none'; });
async function showDiag() {
  const d = await window.studio.bridgeDiag().catch((e) => ({ erro: e.message }));
  const txt = 'Ponte: ' + JSON.stringify(d.status || {}) + '\nWSL (Ubuntu-24.04): ' + (d.wslOk ? 'responde' : 'NAO responde') + '\nPasta da ponte: ' + (d.bridgeDir || '—') + (d.watcherLog ? '\n\nUltimo log de arranque do watcher:\n' + d.watcherLog : '');
  await modal({ title: 'Diagnóstico da integração', text: txt, okLabel: 'Fechar' });
}
$('#btn-diag').addEventListener('click', showDiag);
$('#btn-wdiag').addEventListener('click', showDiag);
$('#fr-diag').addEventListener('click', showDiag);
$('#fr-new').addEventListener('click', () => $('#btn-new-proj').click());
$('#fr-open').addEventListener('click', () => $('#btn-open-folder').click());
$('#fr-done').addEventListener('click', async () => { await window.studio.settingsSet('firstrun_done', '1'); $('#firstrun-card').classList.add('hidden'); toast('Primeiros passos concluídos. Bom trabalho!'); });
/* ---------- configurações / temas / layout ---------- */
async function loadSettings() {
  for (const k of Object.keys(SET)) { const v = await window.studio.settingsGet(k, SET[k]); if (v != null) SET[k] = String(v); }
  applyTheme();
  $('#set-theme').value = SET.theme; $('#set-accent').value = SET.accent; $('#set-uifont').value = SET.uifont;
  $('#set-edfont').value = SET.edfont; $('#set-fontsize').value = SET.fontsize;
  $('#set-wrap').checked = SET.wrap === '1'; $('#set-minimap').checked = SET.minimap === '1'; $('#set-autosave').checked = SET.autosave === '1';
  $('#set-autocp').checked = SET.autocp === '1'; $('#set-autobridge').checked = SET.autobridge === '1'; $('#set-notify').checked = SET.notify === '1';
  const langEl = $('#set-lang'); if (langEl) langEl.value = SET.lang; setLang(SET.lang);
  loadGuardian();
  const ci = await window.studio.settingsGet('custom_instructions', ''); $('#set-custom').value = ci || '';
  await window.studio.settingsSet('auto_checkpoint', SET.autocp); await window.studio.settingsSet('auto_bridge', SET.autobridge);
}
const MONACO_THEMES = { light: 'muse-light', midnight: 'muse-midnight', oled: 'muse-oled' };
function applyTheme() {
  document.documentElement.dataset.theme = SET.theme; document.documentElement.dataset.accent = SET.accent;
  document.documentElement.style.setProperty('--uifont', SET.uifont + 'px');
  if (SET.accent_hex) { document.documentElement.style.setProperty('--accent', SET.accent_hex); document.documentElement.style.setProperty('--accent2', SET.accent_hex); document.documentElement.style.setProperty('--focus', SET.accent_hex); } else { document.documentElement.style.removeProperty('--accent'); document.documentElement.style.removeProperty('--accent2'); document.documentElement.style.removeProperty('--focus'); }
  document.body.style.zoom = String((Number(SET.uiscale) || 100) / 100);
  document.body.classList.toggle('density-compact', SET.density === 'compacta');
  document.body.classList.toggle('chat-left', SET.chatside === 'esquerda');
  if (window.__monaco) window.__monaco.editor.setTheme(MONACO_THEMES[SET.theme] || 'muse-dark');
  if (window.__ed) applyEditorOpts();
}
async function saveSetting(k, v) { SET[k] = String(v); await window.studio.settingsSet(k, SET[k]); }
$('#btn-theme').addEventListener('click', async () => { const order = ['dark', 'light', 'midnight', 'oled', 'custom']; const NOMES = { dark: 'Studio Dark', light: 'Studio Light', midnight: 'Studio Midnight', oled: 'Studio OLED', custom: 'Studio Custom' }; const nx = order[(order.indexOf(SET.theme) + 1) % order.length]; await saveSetting('theme', nx); $('#set-theme').value = nx; applyTheme(); toast('Tema: ' + NOMES[nx]); });
$('#btn-settings').addEventListener('click', async () => { $('#settings-modal').classList.remove('hidden'); const st = await window.studio.status(); if ($('#set-accent-hex') && SET.accent_hex) $('#set-accent-hex').value = SET.accent_hex; if ($('#set-uiscale')) $('#set-uiscale').value = SET.uiscale || '100'; if ($('#set-density')) $('#set-density').value = SET.density || 'confortavel'; if ($('#set-chatside')) $('#set-chatside').value = SET.chatside || 'direita'; $('#set-bridge').textContent = 'ponte: ' + (st.bridge.alive ? 'ativa · ' + st.bridge.state : 'inativa') + ' · ' + st.bridgeDir; });
$('#set-close').addEventListener('click', () => $('#settings-modal').classList.add('hidden'));
$('#set-diag').addEventListener('click', showDiag);
$('#set-theme').addEventListener('change', async (e) => { await saveSetting('theme', e.target.value); applyTheme(); });
$('#set-lang').addEventListener('change', async (e) => { await saveSetting('lang', e.target.value); setLang(SET.lang); toast(t('Idioma') + ': ' + e.target.selectedOptions[0].textContent); });
async function loadGuardian() { try { const g = await window.studio.guardianGet(); const sel = $('#set-guardian-profile'); if (!sel) return; sel.value = g.profile; const box = $('#set-guardian-custom'); if (box) { box.style.display = g.profile === 'custom' ? '' : 'none'; box.innerHTML = Object.keys(g.caps).map(c => '<label><input type="checkbox" data-gcap="' + c + '"' + (g.caps[c] ? ' checked' : '') + '> ' + c + '</label>').join(''); box.querySelectorAll('input[data-gcap]').forEach(inp => inp.addEventListener('change', async () => { const custom = {}; box.querySelectorAll('input[data-gcap]').forEach(i2 => { custom[i2.dataset.gcap] = i2.checked; }); await window.studio.guardianSet('custom', custom); toast('Guardian: perfil Personalizado atualizado'); })); } const aud = $('#set-guardian-audit'); if (aud) aud.textContent = g.recent && g.recent.length ? g.recent.slice(-6).reverse().map(e => String(e.ts).slice(0, 19).replace('T', ' ') + ' · ' + String(e.decision).toUpperCase() + ' · ' + e.cap + ' · ' + (e.op || '')).join('\n') : 'Sem registos de auditoria.'; } catch (e) {} }
$('#set-guardian-profile').addEventListener('change', async (e) => { await window.studio.guardianSet(e.target.value); toast('Guardian: perfil ' + e.target.value); loadGuardian(); });
$('#set-accent-hex').addEventListener('input', async (e) => { await saveSetting('accent_hex', e.target.value); applyTheme(); });
$('#set-accent-clear').addEventListener('click', async () => { await saveSetting('accent_hex', ''); $('#set-accent-hex').value = '#6899ED'; applyTheme(); toast('Cor personalizada removida'); });
$('#set-uiscale').addEventListener('change', async (e) => { await saveSetting('uiscale', e.target.value); applyTheme(); });
$('#set-density').addEventListener('change', async (e) => { await saveSetting('density', e.target.value); applyTheme(); });
$('#set-chatside').addEventListener('change', async (e) => { await saveSetting('chatside', e.target.value); applyTheme(); });
$$('.set-nav button').forEach(b => b.addEventListener('click', () => { $$('.set-nav button').forEach(x => x.classList.toggle('on', x === b)); const cat = b.dataset.scat; $$('#settings-modal fieldset[data-scat]').forEach(fs => { fs.style.display = (cat === 'todas' || fs.dataset.scat === cat) ? '' : 'none'; }); const si = $('#set-search'); if (si) si.value = ''; }));
$('#set-search').addEventListener('input', () => { $$('.set-nav button').forEach(x => x.classList.toggle('on', x.dataset.scat === 'todas')); });
$('#set-accent').addEventListener('change', async (e) => { await saveSetting('accent', e.target.value); applyTheme(); });
$('#set-uifont').addEventListener('change', async (e) => { await saveSetting('uifont', e.target.value); applyTheme(); });
$('#set-edfont').addEventListener('change', async (e) => { await saveSetting('edfont', e.target.value); applyEditorOpts(); });
$('#set-fontsize').addEventListener('change', async (e) => { await saveSetting('fontsize', e.target.value); applyEditorOpts(); });
$('#set-wrap').addEventListener('change', async (e) => { await saveSetting('wrap', e.target.checked ? '1' : '0'); applyEditorOpts(); });
$('#set-minimap').addEventListener('change', async (e) => { await saveSetting('minimap', e.target.checked ? '1' : '0'); applyEditorOpts(); });
$('#set-autosave').addEventListener('change', async (e) => { await saveSetting('autosave', e.target.checked ? '1' : '0'); });
$('#set-autocp').addEventListener('change', async (e) => { await saveSetting('autocp', e.target.checked ? '1' : '0'); await window.studio.settingsSet('auto_checkpoint', SET.autocp); });
$('#set-autobridge').addEventListener('change', async (e) => { await saveSetting('autobridge', e.target.checked ? '1' : '0'); await window.studio.settingsSet('auto_bridge', SET.autobridge); });
$('#set-notify').addEventListener('change', async (e) => { await saveSetting('notify', e.target.checked ? '1' : '0'); });
$('#set-custom').addEventListener('change', async (e) => { await window.studio.settingsSet('custom_instructions', e.target.value); toast('Instruções personalizadas guardadas'); });
function setLayoutMode(lm, silent) {
  S.layout = lm; $('#layout').dataset.lm = lm;
  $$('#layout-modes button').forEach(b => b.classList.toggle('on', b.dataset.lm === lm));
  if (S.project) window.studio.settingsSet('layout:' + S.project.id, lm);
  if (lm === 'preview') showCenter('preview'); else if (lm === 'game') showCenter('game'); else if (lm !== 'foco') showCenter('editor');
  if (!silent) toast('Modo de interface: ' + lm);
}
$$('#layout-modes button').forEach(b => b.addEventListener('click', () => setLayoutMode(b.dataset.lm)));
/* ---------- projetos / boas-vindas ---------- */
let homeState = { q: '', sort: 'recentes', grid: false };
function projMenu(x, anchor) {
  document.querySelectorAll('.row-menu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'row-menu';
  const item = (label, fn, danger) => { const b = document.createElement('button'); b.textContent = label; if (danger) b.className = 'danger'; b.addEventListener('click', () => { m.remove(); fn(); }); m.appendChild(b); };
  item('Abrir', () => openProject(x));
  item('Etiquetas…', async () => { const v = await modal({ title: 'Etiquetas de ' + x.name, input: { placeholder: 'ex.: cliente, jogo, ativo', value: x.tags || '' }, okLabel: 'Salvar' }); if (v != null) { await window.studio.projectMeta(x.id, { tags: v }); renderWelcome(); } });
  item('Duplicar…', async () => { toast('Duplicando ' + x.name + ' — escolha a pasta pai'); try { const r = await window.studio.projectDuplicate(x.id); if (r) { toast('Duplicado: ' + r.files + ' arquivos para ' + r.dest); renderWelcome(); } } catch (e) { toast('Duplicação falhou: ' + e.message); } });
  item(x.archived ? 'Desarquivar' : 'Arquivar', async () => { await window.studio.projectMeta(x.id, { archived: !x.archived }); renderWelcome(); renderProjTabs(); });
  item('Remover dos recentes…', async () => { const ok = await modal({ title: 'Remover dos recentes?', text: '"' + x.name + '" sai da lista. Os arquivos em ' + x.path + ' NÃO são apagados.', okLabel: 'Remover' }); if (ok) { await window.studio.projectRemove(x.id); renderWelcome(); renderProjTabs(); } });
  item('Excluir do disco…', async () => { const ok = await modal({ title: 'EXCLUIR projeto do disco?', text: 'Caminho exato: ' + x.path + '. A pasta vai para a Lixeira do Windows (recuperável lá) e o projeto sai do Studio.', okLabel: 'Excluir para a Lixeira', cancelLabel: 'Cancelar' }); if (ok) { try { const r = await window.studio.projectDeleteDisk(x.id); toast('Enviado para a Lixeira: ' + r.trashed); renderWelcome(); renderProjTabs(); } catch (e) { toast('Exclusão recusada: ' + e.message); } } }, true);
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 230) + 'px'; m.style.top = (r.bottom + 4) + 'px';
  setTimeout(() => document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h); } }), 0);
}
async function renderWelcome() {
  const projects = await window.studio.projectsHome();
  const st = await window.studio.status();
  $('#welcome-bridge').innerHTML = st.bridge.alive ? '<span style="color:var(--ok)">● ativa</span> — ' + esc(st.bridge.state) + ' · watcher v' + st.bridge.version : '<span style="color:var(--bad)">● inativa</span> — usa o diagnóstico (✚)';
  try { const frDone = await window.studio.settingsGet('firstrun_done', ''); const wzDone = await window.studio.settingsGet('wizard_done', ''); const frCard = $('#firstrun-card'); if (frCard) { frCard.classList.toggle('hidden', frDone === '1' || wzDone === '1'); if (frDone !== '1') { const fb = $('#fr-bridge'); if (fb) fb.textContent = st.bridge.alive ? 'ativa — watcher v' + st.bridge.version : 'inativa — a aplicação funciona sem ela; o diagnóstico mostra o estado e o guia de ligação.'; } } } catch (e) {}
  const act = projects.filter(x => x.activeTasks > 0);
  $('#home-tasks').innerHTML = act.length ? act.map(x => '<p>' + esc(x.name) + ': ' + x.activeTasks + ' em curso</p>').join('') : '<p class="muted">Nenhuma tarefa em curso.</p>';
  const q = homeState.q.toLowerCase();
  const match = (x) => !q || (x.name + ' ' + x.path + ' ' + (x.tags || '')).toLowerCase().includes(q);
  const sortFn = homeState.sort === 'nome' ? (a, b) => a.name.localeCompare(b.name) : homeState.sort === 'atividade' ? (a, b) => String(b.lastActivity).localeCompare(String(a.lastActivity)) : (a, b) => String(b.last_opened || b.created_at).localeCompare(String(a.last_opened || a.created_at));
  const favs = projects.filter(x => x.favorite && !x.archived && match(x)).sort(sortFn);
  const mains = projects.filter(x => !x.archived && match(x)).sort(sortFn);
  const arch = projects.filter(x => x.archived && match(x));
  const card = (x) => '<div class="proj-card" data-open="' + x.id + '">' + (x.thumbAbs ? '<img class="proj-thumb" loading="lazy" src="file:///' + esc(String(x.thumbAbs).replace(/\\/g, '/')) + '">' : '') + '<h4><span>' + esc(x.name) + '</span><button data-fav="' + x.id + '" title="Favorito">' + (x.favorite ? '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7Z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></svg>' : '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>') + '</button></h4><p class="muted">' + esc(x.path) + '</p><p>' + (x.languages && x.languages.length ? esc(x.languages.join(', ')) + (x.frameworks && x.frameworks.length ? ' · ' + esc(x.frameworks.join(', ')) : '') + (x.totalFiles != null ? ' · ' + x.totalFiles + ' arquivos' : '') : 'Tecnologia por analisar') + '</p><p class="muted">Última atividade: ' + esc(String(x.lastActivity || '—').slice(0, 16)) + ' · ' + (x.activeTasks ? x.activeTasks + ' tarefa(s) em curso' : 'sem tarefas ativas') + (x.tags ? ' · ' + esc(x.tags) : '') + '</p><div class="acts"><button data-open2="' + x.id + '">Abrir</button><button data-tags="' + x.id + '">Etiquetas</button><button data-arch="' + x.id + '">' + (x.archived ? 'Desarquivar' : 'Arquivar') + '</button><button data-remove="' + x.id + '">Remover</button><button data-dup=\"' + x.id + '\">Duplicar</button><button data-del=\"' + x.id + '\" title="Excluir do disco (vai para a Lixeira)">Excluir…</button></div></div>';
  const row = (x) => '<div class="proj-row" data-open="' + x.id + '"><button data-fav="' + x.id + '" class="row-fav' + (x.favorite ? ' on' : '') + '" title="Favorito">' + (x.favorite ? '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7Z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></svg>' : '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7Z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>') + '</button><div class="row-main"><span class="row-name">' + esc(x.name) + (x.activeTasks ? ' <span class="row-badge">' + x.activeTasks + ' em curso</span>' : '') + '</span><span class="row-path">' + esc(x.path) + '</span></div><span class="row-tech">' + (x.languages && x.languages.length ? esc(x.languages.join(', ')) + (x.frameworks && x.frameworks.length ? ' · ' + esc(x.frameworks.join(', ')) : '') : '—') + '</span><span class="row-act">' + esc(String(x.lastActivity || '—').slice(0, 16)) + '</span><button data-menu="' + x.id + '" class="row-menu-btn" title="Ações do projeto">···</button></div>';
  const wrap = (list) => homeState.grid ? '<div class="home-grid">' + list.map(card).join('') + '</div>' : list.map(row).join('');
  let html = '';
  if (favs.length) html += '<div class="home-sec">Favoritos</div>' + wrap(favs);
  html += '<div class="home-sec">Projetos</div>' + (mains.length ? wrap(mains) : '<p class="muted">Sem projetos. Abre uma pasta ou cria um projeto novo.</p>');
  if (arch.length) html += '<div class="home-sec">Arquivados</div>' + wrap(arch);
  $('#recent-list').innerHTML = html;
  const byId = (id) => projects.find(x => x.id === Number(id));
  $('#recent-list').querySelectorAll('[data-open2]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); openProject(byId(b.dataset.open2)); }));
  $('#recent-list').querySelectorAll('.proj-card').forEach(c => c.addEventListener('click', () => openProject(byId(c.dataset.open))));
  $('#recent-list').querySelectorAll('.proj-row').forEach(c => c.addEventListener('click', () => openProject(byId(c.dataset.open))));
  $('#recent-list').querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', (ev) => { ev.stopPropagation(); projMenu(byId(b.dataset.menu), b); }));
  $('#recent-list').querySelectorAll('.proj-row').forEach(c => c.addEventListener('contextmenu', (ev) => { ev.preventDefault(); projMenu(byId(c.dataset.open), c); }));
  $('#recent-list').querySelectorAll('[data-fav]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.fav); await window.studio.projectMeta(x.id, { favorite: !x.favorite }); renderWelcome(); renderProjTabs(); }));
  $('#recent-list').querySelectorAll('[data-arch]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.arch); await window.studio.projectMeta(x.id, { archived: !x.archived }); renderWelcome(); renderProjTabs(); }));
  $('#recent-list').querySelectorAll('[data-tags]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.tags); const v = await modal({ title: 'Etiquetas de ' + x.name, input: { placeholder: 'ex.: cliente, jogo, ativo', value: x.tags || '' }, okLabel: 'Salvar' }); if (v != null) { await window.studio.projectMeta(x.id, { tags: v }); renderWelcome(); } }));
  $('#recent-list').querySelectorAll('[data-dup]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.dup); toast('A duplicar ' + x.name + ' — escolha a pasta pai'); try { const r = await window.studio.projectDuplicate(x.id); if (r) { toast('Duplicado: ' + r.files + ' arquivos para ' + r.dest); renderWelcome(); } } catch (e) { toast('Duplicacao falhou: ' + e.message); } }));
  $('#recent-list').querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.del); const ok = await modal({ title: 'EXCLUIR projeto do disco?', text: 'Caminho exato: ' + x.path + '. A pasta vai para a Lixeira do Windows (recuperavel la) e o projeto sai do Studio. Diferente de remover dos recentes, que nao toca nos arquivos.', okLabel: 'Excluir para a Lixeira', cancelLabel: 'Cancelar' }); if (ok) { try { const r = await window.studio.projectDeleteDisk(x.id); toast('Enviado para a Lixeira: ' + r.trashed); renderWelcome(); renderProjTabs(); } catch (e) { toast('Exclusao recusada: ' + e.message); } } }));
  $('#recent-list').querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', async (ev) => { ev.stopPropagation(); const x = byId(b.dataset.remove); const ok = await modal({ title: 'Remover dos recentes?', text: '"' + x.name + '" sai da lista. Os arquivos em ' + x.path + ' NAO sao apagados.', okLabel: 'Remover' }); if (ok) { await window.studio.projectRemove(x.id); renderWelcome(); renderProjTabs(); } }));
  renderProjTabs(projects);
}
async function renderProjTabs(projects) {
  projects = projects || await window.studio.projects();
  const nav = $('#proj-tabs'); nav.innerHTML = '';
  for (const p of projects.slice(0, 8)) { const b = document.createElement('button'); b.className = 'ptab' + (S.project && S.project.id === p.id ? ' on' : ''); b.textContent = p.name; b.addEventListener('click', () => openProject(p)); nav.appendChild(b); }
}
$('#btn-open-folder').addEventListener('click', async () => { const p = await window.studio.projectAdd(); if (p) { renderWelcome(); openProject(p); } });
async function openProject(p) { try { window.studio.automationOpen(p.id); window.studio.projectTouch(p.id); } catch (e) {}
  disposeAllTabModels(); S.project = p; S.tabs = []; S.active = null; S.sel.clear(); S.changed.clear(); S.localEvents = []; S.terms = []; S.activeTerm = null; S.expanded = new Set();
  $('#view-welcome').classList.add('hidden'); $('#view-app').classList.remove('hidden');
  await window.studio.watch(p.path);
  await loadSessions(); renderProjTabs();
  const lm = await window.studio.settingsGet('layout:' + p.id, 'ide'); setLayoutMode(['agente', 'ide', 'preview', 'game', 'foco'].includes(lm) ? lm : 'ide', true);
  await refreshTree(); await refreshGit(); await refreshCheckpoints(); renderTimeline(); newTerm(); try { const st = JSON.parse(await window.studio.settingsGet('tabs:' + p.id, 'null')); if (st && Array.isArray(st.rels)) { for (const rel of st.rels) await openFile(rel); if (st.active && tab(st.active)) { S.active = st.active; showTabInEditor(tab()); renderTabs(); } } } catch (e) {}
  document.title = 'Muse Studio V — ' + p.name; const sbp = $('#sb-project'); if (sbp) sbp.textContent = p.name; if (typeof setActivity === 'function') setActivity('files');
}
/* ---------- sessoes ---------- */
async function loadSessions() {
  S.sessions = await window.studio.sessions(S.project.id);
  if (!S.sessions.length) { await window.studio.sessionCreate(S.project.id, 'Principal'); S.sessions = await window.studio.sessions(S.project.id); }
  if (!S.session || !S.sessions.find(s => s.id === S.session.id)) S.session = S.sessions[0];
  const sel = $('#chat-session'); sel.innerHTML = '';
  for (const s of S.sessions) { const o = document.createElement('option'); o.value = s.id; o.textContent = (s.favorite ? '★ ' : '') + s.name; sel.appendChild(o); }
  sel.value = S.session.id; $('#btn-sess-fav').classList.toggle('on', !!S.session.favorite);
  renderSessionList(); loadHistory();
}
$('#chat-session').addEventListener('change', async (e) => { S.session = S.sessions.find(s => s.id === Number(e.target.value)); $('#btn-sess-fav').classList.toggle('on', !!S.session.favorite); loadHistory(); renderSessionList(); });
$('#btn-new-session').addEventListener('click', async () => { const name = await modal({ title: 'Nova sessão Muse', text: 'Um chat independente na sua conta, em paralelo com os outros.', input: { placeholder: 'Nome da sessão', value: 'Sessão ' + (S.sessions.length + 1) }, okLabel: 'Criar' }); if (!name) return; const s = await window.studio.sessionCreate(S.project.id, name); await loadSessions(); S.session = s; $('#chat-session').value = s.id; loadHistory(); renderSessionList(); });
$('#btn-sess-fav').addEventListener('click', async () => { if (!S.session) return; const r = await window.studio.sessionFavorite(S.session.id, !S.session.favorite); S.session.favorite = r.favorite ? 1 : 0; $('#btn-sess-fav').classList.toggle('on', !!r.favorite); loadSessions(); });
$('#btn-sess-rename').addEventListener('click', async () => { if (!S.session) return; const name = await modal({ title: 'Renomear sessão', input: { value: S.session.name }, okLabel: 'Renomear' }); if (!name) return; await window.studio.sessionRename(S.session.id, name); loadSessions(); });
$('#btn-sess-clear').addEventListener('click', async () => { if (!S.session) return; const ok = await modal({ title: 'Apagar histórico local?', text: 'Apaga as mensagens guardadas DESTA sessão neste PC. O chat na sua conta Muse não é alterado pelo Studio.', okLabel: 'Apagar' }); if (!ok) return; const r = await window.studio.chatClear(S.project.id, S.session.id); toast('Histórico local apagado (' + r.cleared + ' mensagens)'); loadHistory(); });
async function renderSessionList() {
  const box = $('#session-list'); if (!S.project) { box.innerHTML = ''; return; }
  const foldersSeen = new Set();
  const active = await window.studio.chatActive().catch(() => []);
  box.innerHTML = '';
  for (const s of S.sessions) {
    const mine = active.filter(t => t.projectKey === 'proj-' + S.project.id + '-' + s.key);
    const state = mine.some(t => t.state === 'working' || t.state === 'sent') ? 'working' : (mine.length ? 'queued' : '');
    if (s.folder && !foldersSeen.has(s.folder)) { foldersSeen.add(s.folder); const h = document.createElement('div'); h.className = 'home-sec'; h.textContent = '\uD83D\uDCC1 ' + s.folder; box.appendChild(h); }
    const d = document.createElement('div'); d.className = 'sess' + (S.session && s.id === S.session.id ? ' on' : '');
    d.innerHTML = '<div class="srow"><span class="sdot ' + state + '"></span><span>' + esc(s.name) + '</span>' + (s.favorite ? '<span class="sfav"><svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3.6l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.5l-5.1 2.8L8 13.6 3.7 9.6l5.8-.7Z" fill="currentColor" stroke="currentColor" stroke-width="1.4"/></svg></span>' : '') + (mine.length ? '<span class="muted">' + mine.length + ' ativa(s)</span>' : '') + '</div>';
    d.addEventListener('click', () => { S.session = s; $('#chat-session').value = s.id; $('#btn-sess-fav').textContent = s.favorite ? '★' : '☆'; loadHistory(); renderSessionList(); });
    box.appendChild(d);
  }
}
/* ---------- arvore de arquivos + menu de contexto ---------- */
const EXT_ICON = { js: 'js', mjs: 'js', ts: 'js', html: 'html', htm: 'html', css: 'css', json: 'json', md: 'md', png: 'img', jpg: 'img', gif: 'img', webp: 'img', svg: 'svg', py: 'py', mp3: 'aud', wav: 'aud', ogg: 'aud' };
function iconFor(name) { const ext = (name.split('.').pop() || '').toLowerCase(); const cls = EXT_ICON[ext] || 'txt'; return '<span class="tic ' + cls + '">' + esc((ext || '·').slice(0, 4)) + '</span>'; }
async function refreshTree() {
  if (!S.project) return;
  const keep = Array.from(S.expanded || []);
  S.tree = await window.studio.listDir(S.project.path, '.');
  for (const rel of keep) { const it = S.tree.find(t => t.rel === rel && t.dir); if (it) await expandDir(it, true); }
  renderTree(); renderGallery();
}
async function expandDir(it, silent) {
  const kids = await window.studio.listDir(S.project.path, it.rel);
  const i = S.tree.findIndex(t => t.rel === it.rel);
  if (i < 0) return;
  S.tree.splice(i + 1, 0, ...kids);
  S.expanded.add(it.rel);
  if (!silent) renderTree();
}
async function toggleDir(it) {
  if (S.expanded.has(it.rel)) { S.expanded.delete(it.rel); S.tree = S.tree.filter(t => t.rel === it.rel || !t.rel.startsWith(it.rel + '/')); renderTree(); return; }
  await expandDir(it); 
}
function renderTree() {
  const box = $('#tree'); const filter = ($('#tree-filter').value || '').toLowerCase(); box.innerHTML = '';
  let items = S.tree.slice();
  if (!S.showHidden) items = items.filter(it => !it.name.startsWith('.'));
  if (S.treeSort === 'tipo') items.sort((a, b) => { const pa = a.rel.split('/').slice(0, -1).join('/'); const pb = b.rel.split('/').slice(0, -1).join('/'); if (pa !== pb) return 0; if (a.dir !== b.dir) return a.dir ? -1 : 1; return (a.name.split('.').pop() + a.name).localeCompare(b.name.split('.').pop() + b.name); });
  for (const it of items) {
    if (filter && !it.rel.toLowerCase().includes(filter)) continue;
    const d = document.createElement('div'); d.className = 'trow' + (it.dir ? ' dir' : '') + (S.changed.has(it.rel) ? ' changed' : '') + (S.sel.has(it.rel) ? ' sel' : '') + (S.gitMap && S.gitMap.has(it.rel) ? ' git-' + S.gitMap.get(it.rel) : '');
    d.style.paddingLeft = (4 + it.depth * 14) + 'px'; d.draggable = !it.dir;
    d.innerHTML = (it.dir ? '<span class="tic">' + (S.expanded.has(it.rel) ? '▾' : '▸') + '</span>' : iconFor(it.name)) + '<span>' + esc(it.name) + '</span>' + (S.gitMap && S.gitMap.has(it.rel) ? '<span class="gdot ' + S.gitMap.get(it.rel) + '"></span>' : '');
    d.addEventListener('click', (ev) => {
      if (ev.ctrlKey || ev.metaKey) { S.sel.has(it.rel) ? S.sel.delete(it.rel) : S.sel.add(it.rel); renderTree(); return; }
      S.sel.clear(); S.sel.add(it.rel); 
      if (!it.dir) { renderTree(); openFile(it.rel); } else { toggleDir(it); }
    });
    d.addEventListener('dblclick', () => { if (it.dir) { S.sel.clear(); } });
    d.addEventListener('contextmenu', (ev) => { ev.preventDefault(); if (!S.sel.has(it.rel)) { S.sel.clear(); S.sel.add(it.rel); renderTree(); } showCtx(ev.clientX, ev.clientY, it); });
    d.addEventListener('dragstart', (ev) => { ev.dataTransfer.setData('text/msrel', it.rel); ev.dataTransfer.setData('text/plain', it.rel); });
    if (it.dir) { d.addEventListener('dragover', (ev) => { ev.preventDefault(); d.classList.add('dragover'); }); d.addEventListener('dragleave', () => d.classList.remove('dragover')); d.addEventListener('drop', async (ev) => { ev.preventDefault(); d.classList.remove('dragover'); const rel = ev.dataTransfer.getData('text/msrel'); if (!rel || rel === it.rel) return; try { const r = await window.studio.fileMove(S.project.path, rel, it.rel); await refreshTree(); toast('Movido para ' + it.rel + ': ' + r.to); } catch (e) { toast('Mover falhou: ' + e.message); } }); }
    box.appendChild(d);
  }
}
$('#tree-filter').addEventListener('input', renderTree);
$('#tree').addEventListener('contextmenu', (ev) => { if (ev.target === $('#tree')) { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, null); } });
function hideCtx() { $('#ctx-menu').classList.add('hidden'); }
document.addEventListener('click', hideCtx);
function showCtx(x, y, it) {
  const m = $('#ctx-menu'); m.innerHTML = '';
  const item = (label, fn, opts = {}) => { const d = document.createElement('div'); d.className = 'ci' + (opts.danger ? ' danger' : ''); d.innerHTML = '<span>' + label + '</span>' + (opts.hint ? '<span class="muted">' + opts.hint + '</span>' : ''); d.addEventListener('click', async (ev) => { ev.stopPropagation(); hideCtx(); try { await fn(); } catch (e) { toast('Erro: ' + e.message); } }); m.appendChild(d); };
  const sep = () => { const d = document.createElement('div'); d.className = 'sep'; m.appendChild(d); };
  const dirOf = it ? (it.dir ? it.rel : (it.rel.includes('/') || it.rel.includes('\\') ? it.rel.replace(/[\\/][^\\/]*$/, '') : '.')) : '.';
  item('Novo arquivo aqui…', async () => { const name = await modal({ title: 'Novo arquivo', input: { placeholder: 'nome.ext' }, okLabel: 'Criar' }); if (!name) return; const rel = (dirOf === '.' ? name : dirOf + '/' + name); await window.studio.fileCreate(S.project.path, rel); await refreshTree(); openFile(rel); });
  item('Nova pasta aqui…', async () => { const name = await modal({ title: 'Nova pasta', input: { placeholder: 'nome' }, okLabel: 'Criar' }); if (!name) return; await window.studio.dirCreate(S.project.path, dirOf === '.' ? name : dirOf + '/' + name); refreshTree(); });
  if (it) {
    sep();
    if (!it.dir) item('Abrir no editor', () => openFile(it.rel));
    item('Renomear…', async () => { const name = await modal({ title: 'Renomear', input: { value: it.name }, okLabel: 'Renomear' }); if (!name || name === it.name) return; const r = await window.studio.fileRename(S.project.path, it.rel, name); closeTab(it.rel, true); await refreshTree(); toast('Renomeado para ' + r.to); });
    item('Duplicar', async () => { const r = await window.studio.fileDuplicate(S.project.path, it.rel); await refreshTree(); toast('Duplicado: ' + r.to); });
    item('Copiar', () => { S.clipboard = { mode: 'copy', rel: it.rel }; toast('Copiado: ' + it.rel); });
    item('Recortar', () => { S.clipboard = { mode: 'cut', rel: it.rel }; toast('Recortado: ' + it.rel); });
    if (S.clipboard) item('Colar aqui', async () => { const fn = S.clipboard.mode === 'cut' ? window.studio.fileMove : window.studio.fileCopy; const r = await fn(S.project.path, S.clipboard.rel, dirOf); if (S.clipboard.mode === 'cut') S.clipboard = null; await refreshTree(); toast('Colado: ' + r.to); });
    sep();
    if (!it.dir) item('Adicionar ao contexto da Muse', () => { addAttach(it.rel); });
    item('Abrir no Explorer', async () => { await window.studio.reveal(S.project.path, it.rel); });
    item('Copiar caminho', async () => { const st = await window.studio.fileStat(S.project.path, it.rel); await navigator.clipboard.writeText(st.abs); toast('Caminho copiado'); });
    item('Propriedades', async () => { const st = await window.studio.fileStat(S.project.path, it.rel); await modal({ title: it.name, text: 'Caminho: ' + st.abs + '\nTamanho: ' + st.size + ' bytes\nModificado: ' + st.mtime + '\nTipo: ' + (st.dir ? 'pasta' : 'arquivo'), okLabel: 'Fechar' }); });
    sep();
    item('Excluir para a Lixeira…', async () => {
      const targets = S.sel.size > 1 && S.sel.has(it.rel) ? Array.from(S.sel) : [it.rel];
      const st = await window.studio.fileStat(S.project.path, it.rel);
      const ok = await modal({ title: 'Excluir para a Lixeira?', text: targets.length + ' item(ns). Caminho exato: ' + st.abs + (targets.length > 1 ? ' (e outros selecionados)' : '') + '\nFica recuperavel na Lixeira do Windows.', okLabel: 'Excluir' });
      if (!ok) return;
      for (const t of targets) { await window.studio.fileTrash(S.project.path, t); closeTab(t, true); }
      S.sel.clear(); await refreshTree(); toast('Enviado para a Lixeira: ' + targets.join(', '));
    }, { danger: true });
  }
  m.classList.remove('hidden');
  m.style.left = Math.min(x, innerWidth - 240) + 'px'; m.style.top = Math.min(y, innerHeight - 430) + 'px';
}
$('#btn-new-file').addEventListener('click', async () => { const name = await modal({ title: 'Novo arquivo', input: { placeholder: 'nome.ext' }, okLabel: 'Criar' }); if (!name) return; await window.studio.fileCreate(S.project.path, name); await refreshTree(); openFile(name); });
$('#btn-new-dir').addEventListener('click', async () => { const name = await modal({ title: 'Nova pasta', input: { placeholder: 'nome' }, okLabel: 'Criar' }); if (!name) return; await window.studio.dirCreate(S.project.path, name); refreshTree(); });
$('#btn-refresh').addEventListener('click', refreshTree);
/* ---------- editor (Monaco, com alternativa) ---------- */
let monacoState = 'loading';
const LANGS = { js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', tsx: 'typescript', jsx: 'javascript', html: 'html', htm: 'html', css: 'css', json: 'json', md: 'markdown', py: 'python', svg: 'xml', xml: 'xml', txt: 'plaintext', bat: 'bat', ps1: 'powershell', sh: 'shell' };
function langOf(rel) { return LANGS[(rel.split('.').pop() || '').toLowerCase()] || 'plaintext'; }
// BUG-012: modelos Monaco identificados pelo caminho absoluto do projeto.
// URIs relativos (so o nome do arquivo) colidem entre projetos e ate na
// mesma sessao quando um modelo orfao ja existe; getModel reutiliza.
function disposeAllTabModels() { for (const t of S.tabs) { for (const k of ['model', 'splitModel']) { if (t[k]) { try { t[k].dispose(); } catch (e) {} t[k] = null; } } } const em = document.getElementById('editor-split'); if (em) em.classList.add('hidden'); S.splitRel = null; }
function modelUriFor(rel, suffix) { const base = S.project ? String(S.project.path).replace(/\\/g, '/') + '/' + rel : rel; return window.__monaco.Uri.file(base + (suffix || '')); }
function initMonaco() {
  try {
    require.config({ paths: { vs: 'vendor/monaco/vs' } });
    require(['vs/editor/editor.main'], () => { const eb = $('#ed-error'); if (eb) eb.classList.add('hidden'); $('#monaco').classList.remove('hidden'); $('#editor').classList.add('hidden');
      window.__monaco = monaco; monacoState = 'ready';
      monaco.editor.defineTheme('muse-dark', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#1F1F1F', 'editor.lineHighlightBackground': '#2A2A2A', 'editorLineNumber.foreground': '#858585', 'editorIndentGuide.background1': '#303030' } }); monaco.editor.defineTheme('muse-midnight', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#191D27', 'editor.lineHighlightBackground': '#232838', 'editorLineNumber.foreground': '#5C6376', 'editorIndentGuide.background1': '#2A2F42' } }); monaco.editor.defineTheme('muse-oled', { base: 'vs-dark', inherit: true, rules: [], colors: { 'editor.background': '#000000', 'editor.lineHighlightBackground': '#0A0A0A', 'editorLineNumber.foreground': '#5F5F5F', 'editorIndentGuide.background1': '#1F1F1F' } });
      monaco.editor.defineTheme('muse-light', { base: 'vs', inherit: true, rules: [], colors: { 'editor.background': '#FFFFFF', 'editor.lineHighlightBackground': '#F0F0F0' } });
      window.__ed = monaco.editor.create($('#monaco'), { theme: MONACO_THEMES[SET.theme] || 'muse-dark', automaticLayout: true, fontSize: Number(SET.fontsize) || 13, fontFamily: SET.edfont || 'Consolas', wordWrap: SET.wrap === '1' ? 'on' : 'off', minimap: { enabled: SET.minimap === '1' }, scrollBeyondLastLine: false });
      window.__ed.onDidChangeCursorPosition(e => { const c = $('#sb-cursor'); if (c) c.textContent = 'Ln ' + e.position.lineNumber + ', Col ' + e.position.column; }); window.__ed.onDidChangeModel(() => { const m = window.__ed.getModel(); const l = $('#sb-lang'); if (l && m) l.textContent = m.getLanguageId(); });
      window.__ed2 = monaco.editor.create($('#monaco2'), { theme: SET.theme === 'light' ? 'muse-light' : 'muse-dark', automaticLayout: true, fontSize: Number(SET.fontsize) || 13, fontFamily: SET.edfont || 'Consolas', scrollBeyondLastLine: false });
      window.__ed.onDidChangeModelContent(() => { const t = tab(); if (t) { t.dirty = window.__ed.getValue() !== t.saved; renderTabs(); scheduleAutosave(); } });
      window.__ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => saveTab());
      if (S.active) showTabInEditor(tab());
    }, (err) => { activateEmergencyEditor(err && err.message ? err.message : String(err)); });
  } catch (e) { activateEmergencyEditor(e && e.message ? e.message : String(e)); }
  setTimeout(() => { if (monacoState === 'loading') activateEmergencyEditor('tempo limite de 7s ao carregar o Monaco'); }, 7000);
}
function activateEmergencyEditor(reason) {
  monacoState = 'failed';
  try { console.error('[editor] Monaco indisponivel: ' + reason); } catch (e) {}
  $('#monaco').classList.add('hidden');
  const ta = $('#editor'); ta.classList.remove('hidden');
  const t = tab(); if (t && document.activeElement !== ta) ta.value = t.content;
  $('#sb-msg').textContent = 'Monaco indisponível — editor simples ativo';
  const bar = $('#ed-error'); if (bar) { bar.classList.remove('hidden'); const tx = $('#ed-error-text'); if (tx) tx.textContent = 'O editor avancado (Monaco) nao carregou. Estas a usar o editor simples: o conteudo esta preservado e podes editar e salvar normalmente.'; }
}
$('#ed-retry').addEventListener('click', () => { const bar = $('#ed-error'); if (bar) bar.classList.add('hidden'); $('#editor').classList.add('hidden'); $('#monaco').classList.remove('hidden'); $('#sb-msg').textContent = ''; initMonaco(); });
function applyEditorOpts() { if (window.__ed) { const o = { fontSize: Number(SET.fontsize) || 13, fontFamily: SET.edfont || 'Consolas', wordWrap: SET.wrap === '1' ? 'on' : 'off', minimap: { enabled: SET.minimap === '1' } }; window.__ed.updateOptions(o); if (window.__ed2) window.__ed2.updateOptions(o); } const ta = $('#editor'); ta.style.fontSize = (Number(SET.fontsize) || 13) + 'px'; ta.style.fontFamily = SET.edfont || 'Consolas'; }
function tab(rel) { return S.tabs.find(t => t.rel === (rel || S.active)); }
function editorGet(t) { if (monacoState === 'ready' && window.__ed && t && t.model && window.__ed.getModel() === t.model) return window.__ed.getValue(); return t ? t.content : ''; }
const VS = {};
async function loadVS(rel) { if (!S.project || VS[rel]) return; try { const raw = await window.studio.settingsGet('vs:' + S.project.id + ':' + rel, ''); if (raw) VS[rel] = JSON.parse(raw); } catch (e) {} }
function showTabInEditor(t) {
  if (!t) return;
  if (monacoState === 'ready' && window.__monaco) {
    if (!t.model) { const uri = modelUriFor(t.rel); t.model = window.__monaco.editor.getModel(uri) || window.__monaco.editor.createModel(t.content, langOf(t.rel), uri); }
    const curTab = S.tabs.find(x => x.model && window.__ed.getModel() === x.model);
    if (curTab && curTab.rel !== t.rel) { const vs = window.__ed.saveViewState(); if (vs) { VS[curTab.rel] = vs; try { window.studio.settingsSet('vs:' + S.project.id + ':' + curTab.rel, JSON.stringify(vs)); } catch (e) {} } }
    window.__ed.setModel(t.model);
    if (VS[t.rel]) { try { window.__ed.restoreViewState(VS[t.rel]); } catch (e) {} }
  } else { const ta = $('#editor'); ta.value = t.content; }
  $('#sb-file').textContent = t.rel + (t.dirty ? ' ●' : '');
}
function persistTabs() { if (!S.project) return; try { window.studio.settingsSet('tabs:' + S.project.id, JSON.stringify({ rels: S.tabs.map(t => t.rel), active: S.active })); } catch (e) {} }
function persistUnsaved(t) { if (!S.project || !t) return; try { window.studio.settingsSet('unsaved:' + S.project.id + ':' + t.rel, t.dirty ? (t.model ? t.model.getValue() : t.content) : ''); } catch (e) {} }
async function openFile(rel) {
  if (!S.project) return;
  let t = tab(rel);
  if (!t) {
    try { const f = await window.studio.read(S.project.path, rel); t = { rel, content: f.content, saved: f.content, dirty: false, mtime: f.mtime, hash: f.hash }; S.tabs.push(t); const uns = await window.studio.settingsGet('unsaved:' + S.project.id + ':' + rel, ''); if (uns && uns !== f.content) { t.content = uns; t.dirty = true; toast('Recuperado texto nao salvo de ' + rel); } }
    catch (e) { toast('Não foi possível abrir: ' + e.message); return; }
  }
  await loadVS(rel); S.active = rel; showCenter('editor'); showTabInEditor(t); renderTabs(); persistTabs();
}
function closeTab(rel, force) { if (!force && S.pinned && S.pinned.has(rel)) { toast('Aba fixada — usa o menu de contexto da aba para desafixar'); return; } if (S.project && rel) { S.closedStack = S.closedStack || []; S.closedStack.push(rel); S.closedStack = S.closedStack.slice(-12); try { window.studio.settingsSet('closed:' + S.project.id, JSON.stringify(S.closedStack)); } catch (e) {} } const i = S.tabs.findIndex(t => t.rel === rel); if (i >= 0) { const t = S.tabs[i]; if (t.model) t.model.dispose(); if (t.splitModel) t.splitModel.dispose(); S.tabs.splice(i, 1); persistTabs(); if (S.active === rel) { S.active = S.tabs.length ? S.tabs[S.tabs.length - 1].rel : null; if (S.active) showTabInEditor(tab()); } renderTabs(); } }
function renderProblems() { const box = $('#problems-list'); if (!box || !window.__monaco) return; let erros = 0, avisos = 0; const rows = [];
  for (const t of S.tabs) { if (!t.model) continue; const ms = window.__monaco.editor.getModelMarkers({ resource: t.model.uri }); for (const mk of ms) { const err = mk.severity >= 8; if (err) erros++; else avisos++; rows.push({ rel: t.rel, line: mk.startLineNumber, col: mk.startColumn, msg: mk.message, err }); } }
  const badge = $('#prob-count'); if (badge) { badge.textContent = String(erros + avisos); badge.classList.toggle('hidden', (erros + avisos) === 0); badge.classList.toggle('has-err', erros > 0); }
  const sbp = $('#sb-problems'); if (sbp) { sbp.textContent = (erros + avisos) ? erros + ' erro(s) · ' + avisos + ' aviso(s)' : ''; sbp.classList.toggle('sb-err', erros > 0); }
  box.innerHTML = rows.length ? '' : '<p class="muted pad">Sem problemas conhecidos. Os diagnósticos aparecem ao salvar arquivos.</p>';
  for (const r of rows) { const d = document.createElement('div'); d.className = 'prob-row' + (r.err ? ' err' : ''); d.innerHTML = '<span class="prob-sev">' + (r.err ? 'Erro' : 'Aviso') + '</span><span class="prob-file">' + esc(r.rel) + ':' + r.line + ':' + r.col + '</span><span class="prob-msg">' + esc(r.msg) + '</span>'; d.addEventListener('click', () => { const t = tab(r.rel); if (t) { S.active = r.rel; showTabInEditor(t); renderTabs(); if (window.__ed) { window.__ed.revealLineInCenter(r.line); window.__ed.setPosition({ lineNumber: r.line, column: r.col }); window.__ed.focus(); } } }); box.appendChild(d); }
}
function renderTabs() {
  const box = $('#file-tabs'); box.innerHTML = '';
  const orderedTabs = [...S.tabs].sort((a, b) => ((S.pinned && S.pinned.has(b.rel) ? 1 : 0) - (S.pinned && S.pinned.has(a.rel) ? 1 : 0))); for (const t of orderedTabs) { const d = document.createElement('div'); d.dataset.rel = t.rel; d.className = 'ftab' + (S.pinned && S.pinned.has(t.rel) ? ' pinned' : '') + (t.rel === S.active ? ' on' : '') + (S.changed.has(t.rel) ? ' changed' : ''); d.innerHTML = (S.pinned && S.pinned.has(t.rel) ? '<svg class="tab-pin" viewBox="0 0 24 24" width="11" height="11"><path d="M9 4h6v6l3 4H6l3-4Z" fill="currentColor"/><path d="M12 14v6" stroke="currentColor" stroke-width="1.8"/></svg>' : '') + '<span>' + esc(t.rel.split('/').pop()) + '</span>' + (t.dirty ? '<span class="dirty-dot"></span>' : ''); const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕'; x.addEventListener('click', (ev) => { ev.stopPropagation(); closeTab(t.rel); }); d.appendChild(x); d.addEventListener('click', () => { S.active = t.rel; showTabInEditor(t); renderTabs(); }); box.appendChild(d); }
}
async function runDiagMarkers(t) { if (!t || !t.model || !window.__monaco) return; try { const ds = await window.studio.editorDiagnose(t.rel, t.model.getValue()); window.__monaco.editor.setModelMarkers(t.model, 'nexus', ds.map(d => ({ startLineNumber: d.line, startColumn: d.col || 1, endLineNumber: d.line, endColumn: (d.col || 1) + 10, severity: window.__monaco.MarkerSeverity.Error, message: d.message }))); renderProblems(); } catch (e) {} }
async function saveTab(t) {
  t = t || tab(); if (!t || !S.project) return;
  const content = monacoState === 'ready' && t.model ? t.model.getValue() : ($('#editor').value);
  let wres;
  try { wres = await window.studio.write(S.project.path, t.rel, content, t.hash); runDiagMarkers(t); }
  catch (e) { if (/Conflito de edicao/.test(String(e && e.message || e))) { showConflict(t.rel); toast('Conflito: o arquivo mudou no disco. Escolha qual versao fica.', 'err'); return; } throw e; }
  t.hash = wres && wres.hash ? wres.hash : t.hash;
  t.content = content; t.saved = content; t.dirty = false;
  try { const st = await window.studio.fileStat(S.project.path, t.rel); t.mtime = st.mtime; } catch (e) {}
  persistUnsaved(t); S.changed.delete(t.rel); renderTabs(); renderTree(); $('#sb-file').textContent = t.rel; toast('Salvo: ' + t.rel);
}
let autosaveTimer = null;
function scheduleAutosave() { const tu = tab(); if (tu) { clearTimeout(window.__unsT); window.__unsT = setTimeout(() => persistUnsaved(tab()), 600); } if (SET.autosave !== '1') return; clearTimeout(autosaveTimer); autosaveTimer = setTimeout(() => { const t = tab(); if (t && t.dirty) saveTab(t); }, 1500); }
$('#editor').addEventListener('input', () => { const t = tab(); if (t) { t.content = $('#editor').value; t.dirty = t.content !== t.saved; renderTabs(); scheduleAutosave(); } });
$('#editor').addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveTab(); } });
$('#ctab-split').addEventListener('click', async () => {
  const others = S.tabs.filter(t => t.rel !== S.active);
  if (!others.length) { toast('Abre outro arquivo para dividir'); return; }
  const t = others[others.length - 1]; S.splitRel = t.rel;
  $('#editor-split').classList.remove('hidden'); $('#split-name').textContent = t.rel;
  if (monacoState === 'ready' && window.__monaco) { if (!t.splitModel) { const uri = modelUriFor(t.rel, '.split'); t.splitModel = window.__monaco.editor.getModel(uri) || window.__monaco.editor.createModel(t.content, langOf(t.rel), uri); } window.__ed2.setModel(t.splitModel); }
});
$('#split-close').addEventListener('click', () => { $('#editor-split').classList.add('hidden'); S.splitRel = null; });
$('#split-save').addEventListener('click', async () => { const t = tab(S.splitRel); if (t) { if (monacoState === 'ready' && t.splitModel) { t.content = t.splitModel.getValue(); if (t.model && t.model.getValue() !== t.content) t.model.setValue(t.content); } await saveTab(t); } });
$('#ctab-md').addEventListener('click', async () => { const t = tab(); if (!t) return; const html = await window.studio.md(editorGet(t)); $('#md-title').textContent = t.rel; $('#md-body').innerHTML = html; wireCodeCopy($('#md-body')); showCenter('md'); });
$('#md-close').addEventListener('click', () => showCenter('editor'));
function showConflict(rel) {
  const bar = $('#conflict-bar'); bar.classList.remove('hidden');
  bar.innerHTML = '<strong>Conflito:</strong><span>' + esc(rel) + ' mudou no disco (Muse ou outro programa) enquanto o editavas. O teu texto NAO foi sobrescrito.</span>';
  const b1 = document.createElement('button'); b1.textContent = 'Manter o meu (salvar por cima)'; b1.addEventListener('click', async () => { bar.classList.add('hidden'); await saveTab(tab(rel)); });
  const b2 = document.createElement('button'); b2.textContent = 'Carregar a versão do disco'; b2.addEventListener('click', async () => { bar.classList.add('hidden'); const t = tab(rel); const f = await window.studio.read(S.project.path, rel); t.content = f.content; t.saved = f.content; t.dirty = false; t.mtime = f.mtime; if (t.model) t.model.setValue(f.content); showTabInEditor(t); renderTabs(); });
  const b3 = document.createElement('button'); b3.textContent = 'Salvar o meu como cópia'; b3.addEventListener('click', async () => { bar.classList.add('hidden'); const t = tab(rel); const copyRel = rel.replace(/(\.[^.]+)?$/, (m) => ' (a minha versao)' + (m || '')); await window.studio.write(S.project.path, copyRel, editorGet(t)); await refreshTree(); toast('Cópia salva: ' + copyRel); });
  bar.append(b1, b2, b3);
}
/* ---------- busca / checkpoints / ferramentas ---------- */
let searchTimer = null;
$('#search-in').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(async () => { const q = $('#search-in').value.trim(); const box = $('#search-results'); if (!q || !S.project) { box.innerHTML = ''; return; } const rs = await window.studio.search(S.project.path, q); box.innerHTML = ''; for (const r of rs.slice(0, 60)) { const d = document.createElement('div'); d.className = 'sres'; d.innerHTML = '<div>' + esc(r.rel) + '</div><div class="sl">' + esc(r.line) + '</div>'; d.addEventListener('click', () => openFile(r.rel)); box.appendChild(d); } if (!rs.length) box.innerHTML = '<p class="muted pad">Sem resultados.</p>'; }, 350); });
async function refreshCheckpoints() {
  if (!S.project) return;
  const cps = await window.studio.checkpoints(S.project.id, S.project.path).catch(() => []);
  const box = $('#cp-list'); box.innerHTML = cps.length ? '' : '<p class="muted pad">Sem checkpoints.</p>';
  for (const c of cps) { const d = document.createElement('div'); d.className = 'cp'; d.innerHTML = '<strong>' + esc(c.label || 'checkpoint') + '</strong><br><span class="muted">' + esc(c.createdAt) + ' · ' + c.files.length + ' arquivos</span>'; const b = document.createElement('button'); b.textContent = 'Restaurar'; b.addEventListener('click', async () => { const ok = await modal({ title: 'Restaurar checkpoint?', text: 'O projeto volta exatamente a este estado: arquivos criados depois do checkpoint serao removidos. Um checkpoint de seguranca do estado atual e criado antes, por isso o restauro pode ser desfeito.', okLabel: 'Restaurar' }); if (!ok) return; const r = await window.studio.checkpointRestore(S.project.id, S.project.path, c.id); toast('Restaurado. Segurança: ' + (r.safetyCheckpoint || '—')); refreshTree(); refreshCheckpoints(); }); d.appendChild(b);
  const bv = document.createElement('button'); bv.textContent = 'Verificar'; bv.addEventListener('click', async () => { try { const v = await window.studio.checkpointVerify(S.project.id, c.id); toast(v.legacy ? 'Checkpoint legado (v1): sem hashes para verificar' : v.ok ? 'Integridade OK: ' + v.checked + ' arquivos' : 'CORROMPIDO: ' + (v.corrupt.concat(v.missing).slice(0, 3).join(', '))); } catch (e) { toast('Verificar falhou: ' + e.message); } }); d.appendChild(bv);
  const bd2 = document.createElement('button'); bd2.textContent = 'Diferenças'; bd2.addEventListener('click', async () => { try { const df = await window.studio.checkpointDiff(S.project.id, S.project.path, c.id); toast('Diff: +' + df.added.length + ' novos · ~' + df.changed.length + ' alterados · -' + df.removed.length + ' removidos · ' + df.unchanged + ' iguais'); } catch (e) { toast('Diff falhou: ' + e.message); } }); d.appendChild(bd2);
  const bx = document.createElement('button'); bx.textContent = 'Apagar'; bx.addEventListener('click', async () => { const ok = await modal({ title: 'Apagar checkpoint?', text: 'Esta ação não pode ser desfeita. Conteúdo partilhado com outros checkpoints é preservado.', okLabel: 'Apagar' }); if (!ok) return; try { await window.studio.checkpointRemove(S.project.id, c.id); toast('Checkpoint apagado'); refreshCheckpoints(); } catch (e) { toast('Apagar falhou: ' + e.message); } }); d.appendChild(bx); box.appendChild(d); }
}
$('#btn-new-cp').addEventListener('click', async () => { const c = await window.studio.checkpointCreate(S.project.id, S.project.path, 'manual'); toast('Checkpoint criado: ' + c.files.length + ' arquivos'); refreshCheckpoints(); });
async function refreshTools() {
  const tools = await window.studio.tools().catch(() => []);
  const box = $('#tool-list'); box.innerHTML = '';
  for (const t of tools) { const d = document.createElement('div'); d.className = 'tool'; d.innerHTML = '<strong>' + esc(t.name) + '</strong> ' + (t.exe ? '' : '<span class="muted">não detetado</span>') + (t.version ? '<br><span class="muted">' + esc(t.version) + '</span>' : '') + (t.exe ? '<br><span class="muted">' + esc(t.exe) + '</span>' : ''); if (t.exe) { const b = document.createElement('button'); b.textContent = 'Abrir'; b.addEventListener('click', () => window.studio.toolLaunch(t.exe)); d.appendChild(b); } box.appendChild(d); }
}
/* ---------- vistas centrais ---------- */
function showCenter(which) {
  for (const id of ['editor-wrap', 'preview-wrap', 'game-wrap', 'diff-wrap', 'md-wrap']) $('#' + id).classList.add('hidden');
  if (which === 'preview') $('#preview-wrap').classList.remove('hidden');
  else if (which === 'game') { $('#game-wrap').classList.remove('hidden'); renderGallery(); }
  else if (which === 'diff') $('#diff-wrap').classList.remove('hidden');
  else if (which === 'md') $('#md-wrap').classList.remove('hidden');
  else $('#editor-wrap').classList.remove('hidden');
}
$('#btn-diff').addEventListener('click', async () => { const t = tab(); if (!t) { toast('Abre um arquivo primeiro'); return; } const head = await window.studio.gitShow(S.project.path, t.rel); if (head == null) { toast('Sem versão no git (arquivo novo ou sem repositório)'); return; } const rows = await window.studio.diff(head, editorGet(t)); $('#diff-title').textContent = t.rel + ' — esquerda: HEAD · direita: atual'; const tb = document.createElement('table'); for (const r of rows) { const tr = document.createElement('tr'); tr.className = r.type; tr.innerHTML = '<td class="n">' + (r.a || '') + '</td><td>' + esc(r.left || '') + '</td><td class="n">' + (r.b || '') + '</td><td>' + esc(r.right || '') + '</td>'; tb.appendChild(tr); } const body = $('#diff-body'); body.innerHTML = ''; body.appendChild(tb); showCenter('diff'); });
$('#diff-close').addEventListener('click', () => showCenter('editor'));
$('#ctab-preview').addEventListener('click', () => { showCenter('preview'); if (S.project) { const url = 'file:///' + S.project.path.replace(/\\/g, '/') + '/index.html'; $('#pv-url').value = url; pvGo(); } });
$('#ctab-game').addEventListener('click', () => showCenter('game'));
/* ---------- chat ---------- */
function fmtDur(a, b) { if (!a || !b) return ''; const s = Math.max(0, Math.round((new Date(b) - new Date(a)) / 1000)); return s + 's'; }
let draftTimer = null;
$('#chat-in').addEventListener('input', () => { if (!S.project || !S.session) return; clearTimeout(draftTimer); draftTimer = setTimeout(() => { try { window.studio.settingsSet('draft:' + S.project.id + ':' + S.session.id, $('#chat-in').value); } catch (e) {} }, 400); });
async function restoreDraft() { if (!S.project || !S.session) return; try { const d = await window.studio.settingsGet('draft:' + S.project.id + ':' + S.session.id, ''); if (d && !$('#chat-in').value) $('#chat-in').value = d; } catch (e) {} }
async function loadHistory() { restoreDraft();
  const box = $('#chat'); box.innerHTML = '';
  if (!S.project || !S.session) return;
  const msgs = await window.studio.chatHistory(S.project.id, S.session.id);
  for (const m of msgs) await addMsg(m.role, m.content, { id: m.id, mode: m.mode, silent: true });
  if (!msgs.length && typeof renderSuggestions === 'function') renderSuggestions(box);
  box.scrollTop = box.scrollHeight;
}
function wireCodeCopy(root) { root.querySelectorAll('.cb-copy').forEach(b => b.addEventListener('click', () => { const pre = b.closest('.codeblock').querySelector('pre'); navigator.clipboard.writeText(pre.innerText); b.textContent = 'copiado ✓'; setTimeout(() => b.textContent = 'copiar', 1200); })); }
async function addMsg(role, content, opts = {}) {
  const box = $('#chat'); const d = document.createElement('div'); d.className = 'msg ' + role;
  const who = role === 'user' ? 'TU' : 'CLAUDE';
  const meta = [opts.mode ? opts.mode : '', opts.dur ? opts.dur : ''].filter(Boolean).join(' · ');
  let bodyHtml;
  if (role === 'assistant') { bodyHtml = await window.studio.md(content); } else { bodyHtml = '<div>' + esc(content) + '</div>'; }
  d.innerHTML = '<div class="who"><span>' + who + (meta ? ' · ' + esc(meta) : '') + '</span><span class="mact"></span></div>' + bodyHtml;
  const act = d.querySelector('.mact');
  if (role === 'user') {
    const be = document.createElement('button'); be.textContent = 'editar'; be.addEventListener('click', () => { $('#chat-in').value = content; $('#chat-in').focus(); }); act.appendChild(be);
    if (opts.id) { const bd = document.createElement('button'); bd.textContent = 'apagar'; bd.addEventListener('click', async () => { await window.studio.chatDeleteMessage(opts.id); d.remove(); }); act.appendChild(bd); }
  } else {
    const bc = document.createElement('button'); bc.textContent = 'copiar'; bc.addEventListener('click', () => navigator.clipboard.writeText(content)); act.appendChild(bc);
    // Arquivos mencionados que existem no projeto: botoes para abrir.
    const known = new Map(); for (const it of S.tree) if (!it.dir) { known.set(it.rel, it.rel); known.set(it.name, it.rel); }
    const found = new Set();
    for (const m of String(content).matchAll(/[A-Za-z0-9_ ().\/-]+\.(html|css|js|json|md|svg|png|py|txt)/g)) { const k = m[0].trim(); if (known.has(k)) found.add(known.get(k)); }
    if (found.size) { const chips = document.createElement('div'); chips.className = 'fchips'; for (const rel of found) { const c = document.createElement('button'); c.className = 'fchip'; c.textContent = '📄 ' + rel; c.addEventListener('click', () => openFile(rel)); chips.appendChild(c); } d.appendChild(chips); }
  }
  wireCodeCopy(d); box.appendChild(d); box.scrollTop = box.scrollHeight;
}
function addAttach(rel) { if (!S.attach.includes(rel)) { S.attach.push(rel); renderAttach(); } }
function renderAttach() {
  const row = $('#attach-row'); row.innerHTML = '';
  for (const rel of S.attach) { const c = document.createElement('span'); c.className = 'chip'; c.innerHTML = '@' + esc(rel) + ' <button>✕</button>'; c.querySelector('button').addEventListener('click', () => { S.attach = S.attach.filter(r => r !== rel); renderAttach(); }); row.appendChild(c); }
  if (S.image) { const c = document.createElement('span'); c.className = 'chip'; c.innerHTML = '🖼 ' + esc(S.image) + ' <button>✕</button>'; c.querySelector('button').addEventListener('click', () => { S.image = null; renderAttach(); }); row.appendChild(c); }
}
$('#btn-attach-img').addEventListener('click', () => { const imgs = S.tree.filter(t => !t.dir && /\.(png|jpg|jpeg|webp|gif)$/i.test(t.name)); if (!imgs.length) { toast('Sem imagens no projeto'); return; } S.image = imgs[0].rel; renderAttach(); toast('Imagem anexada: ' + S.image + ' (a primeira da lista — usa @ para arquivos de texto)'); });
$('#chat-in').addEventListener('input', () => {
  const v = $('#chat-in').value; const m = v.match(/@([A-Za-z0-9_./-]*)$/);
  const pop = $('#at-popup');
  if (!m) { pop.classList.add('hidden'); return; }
  const q = m[1].toLowerCase(); const cands = S.tree.filter(t => !t.dir && t.rel.toLowerCase().includes(q)).slice(0, 8);
  if (!cands.length) { pop.classList.add('hidden'); return; }
  pop.innerHTML = ''; for (const c of cands) { const d = document.createElement('div'); d.textContent = '@' + c.rel; d.addEventListener('click', () => { $('#chat-in').value = v.replace(/@[A-Za-z0-9_./-]*$/, ''); addAttach(c.rel); pop.classList.add('hidden'); $('#chat-in').focus(); }); pop.appendChild(d); }
  pop.classList.remove('hidden');
});
$('#chat-in').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); } });
$('#btn-send').addEventListener('click', sendChat);
let chatSending = false;
async function sendChat() {
  if (chatSending) return; // BUG-008: cliques/Enter repetidos nao duplicam o envio
  if (!S.project || !S.session) { toast('Abre um projeto primeiro'); return; }
  const st = await window.studio.status(); if (!st.bridge.alive) { toast('Ponte inativa — o chat não envia. Vê o diagnóstico (✚).'); return; }
  const text = $('#chat-in').value.trim(); if (!text) return;
  const pid = S.project.id, sid = S.session.id;
  const mode = $('#chat-mode').value;
  const attach = S.attach.slice(); const image = S.image;
  chatSending = true;
  try {
    const r = await window.studio.chatSend(pid, sid, text, mode, attach, image);
    // So depois do registo duravel da tarefa: limpa o compositor apenas se
    // o texto nao mudou entretanto, e o rascunho apenas se ainda for
    // exatamente a mensagem enviada (texto novo do utilizador fica intacto).
    if ($('#chat-in').value.trim() === text) $('#chat-in').value = '';
    S.attach = []; S.image = null; renderAttach();
    try { const d = await window.studio.settingsGet('draft:' + pid + ':' + sid, ''); if (d && d.trim() === text) await window.studio.settingsSet('draft:' + pid + ':' + sid, ''); } catch (e) {}
    await addMsg('user', text, { mode });
    S.pending.set(r.taskId, { t0: Date.now(), sessionId: sid }); if (r.contextUsed && (r.contextUsed.memories || r.contextUsed.files)) toast('Contexto injetado: ' + r.contextUsed.memories + ' memorias, ' + r.contextUsed.files + ' arquivos relevantes (' + r.contextUsed.chars + ' caracteres)');
    renderPending(); pollTask(r.taskId);
  } catch (e) { toast('Erro ao enviar: ' + e.message); } // compositor intacto: a mensagem nao se perde
  finally { chatSending = false; }
}
function renderPending() {
  const box = $('#pending-box'); box.innerHTML = '';
  for (const [tid, p] of S.pending) {
    const d = document.createElement('div'); d.className = 'pend';
    d.innerHTML = '<span class="spin"></span><span>Muse a trabalhar… ' + Math.round((Date.now() - p.t0) / 1000) + 's · ' + tid + '</span>';
    const b = document.createElement('button'); b.textContent = 'Cancelar'; b.addEventListener('click', async () => { await window.studio.chatCancel(tid); });
    d.appendChild(b); box.appendChild(d);
  }
  $('#queue-info').textContent = S.pending.size ? S.pending.size + ' tarefa(s) em curso' : '';
  $('#chat-state').textContent = S.pending.size ? 'a trabalhar' : 'pronto';
}
async function pollTask(tid) {
  const p = S.pending.get(tid); if (!p) return;
  try {
    const r = await window.studio.chatPoll(S.project.id, p.sessionId, tid);
    if (r.done) {
      S.pending.delete(tid); renderPending();
      if (S.session && p.sessionId === S.session.id) await addMsg('assistant', r.ok ? r.reply : (r.uncertain ? (r.error || 'sem resposta') : ('[Erro da ponte] ' + (r.error || 'sem resposta'))), { dur: fmtDur(r.startedAt, r.finishedAt) });
      if (SET.notify === '1') window.studio.notify('Muse Studio V', r.ok ? 'Tarefa concluída (' + fmtDur(r.startedAt, r.finishedAt) + ')' : 'Tarefa terminou com erro');
      refreshTree(); renderTimeline(); renderSessionList();
      return;
    }
  } catch (e) {}
  renderPending();
  setTimeout(() => pollTask(tid), 2500);
}
$('#chat-search').addEventListener('change', async () => { const q = $('#chat-search').value.trim(); if (!q) { loadHistory(); return; } const rs = await window.studio.chatSearch(S.project.id, q); const box = $('#chat'); box.innerHTML = ''; for (const m of rs) await addMsg(m.role, m.content, { id: m.id, mode: m.mode, silent: true }); if (!rs.length) box.innerHTML = '<p class="muted pad">Sem resultados no histórico.</p>'; });
/* arrastar e largar para o chat */
const composer = $('#composer');
composer.addEventListener('dragover', (e) => { e.preventDefault(); });
composer.addEventListener('drop', async (e) => {
  e.preventDefault(); if (!S.project) return;
  const rel = e.dataTransfer.getData('text/msrel');
  if (rel) { if (/\.(png|jpg|jpeg|webp|gif)$/i.test(rel)) { S.image = rel; renderAttach(); } else addAttach(rel); return; }
  for (const f of e.dataTransfer.files) {
    const abs = window.studio.getPathForFile ? window.studio.getPathForFile(f) : f.path; if (!abs) continue;
    const inside = relOf(abs); const isIn = inside !== abs.replace(/\\/g, '/');
    if (isIn) { if (/\.(png|jpg|jpeg|webp|gif)$/i.test(abs)) { S.image = inside; renderAttach(); } else addAttach(inside); }
    else { const r = await window.studio.fileCopyIn(S.project.path, abs, '.'); toast('Copiado para o projeto: ' + r.to); await refreshTree(); if (/\.(png|jpg|jpeg|webp|gif)$/i.test(abs)) { S.image = r.to; renderAttach(); } else addAttach(r.to); }
  }
});
/* ---------- terminal / git / servidor ---------- */
const stripAnsi = (x) => String(x).replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\x1b\][^\x07]*\x07/g, '');
async function newTerm() {
  if (!S.project) { toast('Abre um projeto para usar o terminal'); return; }
  const local = 't' + (++S.termSeq);
  const t = { id: local, sid: null, cwd: S.project.path, out: '' };
  S.terms.push(t); S.activeTerm = local; renderTerms();
  try { const ss = await window.studio.termOpen(S.project.path, SET.termshell && SET.termshell !== 'auto' ? SET.termshell : undefined); t.sid = ss.id; t.out += '[sessao persistente ' + ss.shell + ' em ' + ss.cwd + ' — cd e variaveis sao lembrados; duplo clique no separador fecha a sessao]\n'; renderTerms(); }
  catch (e) { t.out += 'Erro ao abrir terminal: ' + e.message + '\n'; renderTerms(); }
}
function renderTerms() {
  const box = $('#term-tabs'); box.innerHTML = '';
  for (const t of S.terms) { const d = document.createElement('span'); d.className = 'ttab' + (t.id === S.activeTerm ? ' on' : ''); d.textContent = (t.kind === 'pty' ? 'pty ' : 'terminal ') + t.id.slice(1); d.title = 'Duplo clique fecha a sessao'; d.addEventListener('click', () => { S.activeTerm = t.id; renderTerms(); }); d.addEventListener('dblclick', async () => { if (t.sid) { if (t.kind === 'pty') { await window.studio.termPtyClose(t.sid).catch(() => {}); const v = ptyViews.get(t.id); if (v) { try { v.term.dispose(); } catch (e) {} v.host.remove(); ptyViews.delete(t.id); } } else await window.studio.termClose(t.sid).catch(() => {}); } S.terms = S.terms.filter(x => x.id !== t.id); if (S.activeTerm === t.id) S.activeTerm = S.terms.length ? S.terms[S.terms.length - 1].id : null; renderTerms(); }); box.appendChild(d); }
  const cur = S.terms.find(t => t.id === S.activeTerm); $('#term-out').textContent = cur ? stripAnsi(cur.out) : '';
  const isPty = !!(cur && cur.kind === 'pty'); const wrapEl = $('#term-pty-wrap'); if (wrapEl) wrapEl.classList.toggle('hidden', !isPty); $('#term-out').classList.toggle('hidden', isPty); const lineEl = document.querySelector('.term-line'); if (lineEl) lineEl.classList.toggle('hidden', isPty); if (isPty) showPtyView(cur);
}
window.studio.onTermData(({ id, chunk }) => { const t = S.terms.find(x => x.sid === id); if (!t) return; t.out += chunk; if (t.out.length > 262144) t.out = t.out.slice(-262144); if (S.activeTerm === t.id) { const el = $('#term-out'); el.textContent = stripAnsi(t.out); el.scrollTop = el.scrollHeight; } });
window.studio.onTermExit(({ id, code }) => { const t = S.terms.find(x => x.sid === id); if (!t) return; t.out += '\n[shell terminou: codigo ' + code + ']\n'; if (S.activeTerm === t.id) renderTerms(); });
$('#btn-term-add').addEventListener('click', newTerm);
const ptyViews = new Map();
async function newPtyTerm() {
  if (!S.project) { toast('Abre um projeto para usar o terminal'); return; }
  const av = await window.studio.termPtyAvailable().catch(e => ({ ok: false, error: e.message }));
  if (!av.ok) { toast('PTY indisponivel neste sistema: ' + (av.error || '')); return; }
  if (typeof window.Terminal !== 'function' || !window.FitAddon) {
    modal({ title: 'Terminal grafico indisponivel', text: 'O componente visual do terminal (xterm) nao carregou, por isso nenhuma sessao foi iniciada e nenhum processo ficou ativo. O terminal de linha continua disponivel. Se o problema persistir, reinstala a aplicacao a partir da release oficial.', okLabel: 'Compreendi' });
    return;
  }
  const local = 't' + (++S.termSeq);
  const t = { id: local, sid: null, out: '', kind: 'pty' };
  S.terms.push(t); S.activeTerm = local; renderTerms();
  try { const ss = await window.studio.termPtyOpen(S.project.path, 100, 30); t.sid = ss.id; mountPtyView(t); renderTerms(); }
  catch (e) {
    if (t.sid) { try { await window.studio.termPtyClose(t.sid); } catch (e2) {} t.sid = null; }
    const v = ptyViews.get(t.id); if (v) { try { v.term.dispose(); } catch (e2) {} try { v.host.remove(); } catch (e2) {} ptyViews.delete(t.id); }
    S.terms = S.terms.filter(x => x.id !== t.id); if (S.activeTerm === t.id) S.activeTerm = S.terms.length ? S.terms[S.terms.length - 1].id : null; renderTerms();
    modal({ title: 'Terminal grafico falhou ao iniciar', text: 'A sessao criada foi encerrada, a aba foi removida e nenhum processo ficou ativo. Detalhe tecnico: ' + e.message, okLabel: 'Compreendi' });
  }
}
function mountPtyView(t) {
  const wrap = $('#term-pty-wrap'); if (!wrap) return;
  const host = document.createElement('div'); host.className = 'pty-host'; wrap.appendChild(host);
  let term;
  try { term = new Terminal({ fontSize: 12.5, fontFamily: 'Consolas, monospace', cursorBlink: true, scrollback: 5000 }); } catch (e) { host.remove(); throw e; }
  const fit = new FitAddon.FitAddon(); term.loadAddon(fit); term.open(host);
  term.onData(d => { if (t.sid) window.studio.termPtyWrite(t.sid, d).catch(() => {}); });
  term.onResize(({ cols, rows }) => { if (t.sid) window.studio.termPtyResize(t.sid, cols, rows).catch(() => {}); });
  ptyViews.set(t.id, { term, fit, host });
  setTimeout(() => { try { fit.fit(); term.focus(); } catch (e) {} }, 30);
}
function showPtyView(t) { for (const [id, v] of ptyViews) v.host.style.display = id === t.id ? '' : 'none'; const v = ptyViews.get(t.id); if (v) setTimeout(() => { try { v.fit.fit(); } catch (e) {} }, 10); }
window.studio.onTermPtyData(({ id, chunk }) => { const t = S.terms.find(x => x.sid === id); if (!t) return; const v = ptyViews.get(t.id); if (v) v.term.write(chunk); });
window.studio.onTermPtyExit(({ id, code }) => { const t = S.terms.find(x => x.sid === id); if (!t) return; const v = ptyViews.get(t.id); if (v) v.term.write(String.fromCharCode(13, 10) + '[processo terminou: codigo ' + code + ']' + String.fromCharCode(13, 10)); });
$('#btn-term-pty').addEventListener('click', newPtyTerm);
window.addEventListener('resize', () => { const cur = S.terms.find(t => t.id === S.activeTerm); if (cur && cur.kind === 'pty') { const v = ptyViews.get(cur.id); if (v) try { v.fit.fit(); } catch (e) {} } });
$('#term-in').addEventListener('keydown', async (e) => {
  const cur = S.terms.find(t => t.id === S.activeTerm);
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && cur && cur.sid) { e.preventDefault(); try { const r = await window.studio.termInterrupt(cur.sid); if (r && r.id) cur.sid = r.id; cur.out += '\n[interrompido]\n'; } catch (err) { cur.out += '\n[erro ao interromper: ' + err.message + ']\n'; } renderTerms(); return; }
  if (e.key !== 'Enter') return;
  const cmd = $('#term-in').value.trim(); if (!cmd) return; $('#term-in').value = '';
  if (!cur || !cur.sid) { toast('Terminal ainda a abrir…'); return; }
  cur.out += '> ' + cmd + '\n'; renderTerms();
  try { await window.studio.termLine(cur.sid, cmd); } catch (err) { cur.out += 'Erro: ' + err.message + '\n'; renderTerms(); }
});
function parseGitStatus(g) { S.gitMap = new Map(); let branch = ''; if (g && g.isRepo && g.status) { for (const line of g.status.split('\n')) { if (line.startsWith('## ')) { branch = line.slice(3).split('...')[0].trim(); continue; } if (line.length < 4) continue; const xy = line.slice(0, 2); let rel = line.slice(3).trim(); if (rel.includes(' -> ')) rel = rel.split(' -> ')[1]; if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1); const kind = xy === '??' ? 'new' : (xy.includes('D') ? 'del' : 'mod'); S.gitMap.set(rel, kind); } } return branch; }
async function refreshGitStatus() { if (!S.project) return; const g = await window.studio.gitStatus(S.project.path).catch(() => null); const branch = parseGitStatus(g); const sb = $('#sb-git'); if (sb) sb.textContent = g && g.isRepo ? 'git: ' + (branch || 'repo') + (S.gitMap.size ? ' · ' + S.gitMap.size + ' alteração(ões)' : '') : ''; if (typeof renderTree === 'function') renderTree(); }
async function refreshGit() { if (!S.project) return; await refreshGitStatus(); const d = await window.studio.gitDiff(S.project.path).catch(() => null); $('#git-out').textContent = d ? (d.out || '(sem diferenças)') : '—'; }
$('#srv-start').addEventListener('click', async () => { if (!S.project) return; const r = await window.studio.devStart(S.project.path, $('#srv-cmd').value); toast(r.already ? 'Servidor já estava ativo' : 'Servidor iniciado'); });
$('#srv-stop').addEventListener('click', async () => { if (!S.project) return; await window.studio.devStop(S.project.path); toast('Servidor parado'); });
$('#srv-open').addEventListener('click', () => { $('#pv-url').value = 'http://localhost:5173'; showCenter('preview'); pvGo(); });
/* ---------- preview ---------- */
const wv = $('#pv-web');
function pvGo() { const u = $('#pv-url').value.trim(); if (!u) return; try { wv.loadURL(u); } catch (e) { toast('URL inválido: ' + e.message); } }
$('#pv-go').addEventListener('click', pvGo);
$('#pv-reload').addEventListener('click', () => { try { wv.reload(); } catch (e) {} });
$('#pv-close').addEventListener('click', () => showCenter('editor'));
$('#pv-external').addEventListener('click', () => { const u = $('#pv-url').value.trim(); if (u.startsWith('http')) window.studio.openUrl(u); else if (S.project) window.studio.openExternal(S.project.path); });
$('#pv-size').addEventListener('change', (e) => { wv.style.width = e.target.value === '100%' ? '100%' : e.target.value + 'px'; });
wv.addEventListener('console-message', (e) => { const box = $('#pv-console-lines'); const d = document.createElement('div'); if (e.level >= 2) d.className = 'pv-err'; d.textContent = e.message; box.appendChild(d); while (box.children.length > 60) box.firstChild.remove(); });
wv.addEventListener('did-navigate', (e) => { $('#pv-url').value = e.url; });
/* ---------- Game Studio + pixel art ---------- */
const IMG_RE = /\.(png|jpg|jpeg|gif|webp|svg)$/i; const AUD_RE = /\.(mp3|wav|ogg)$/i;
function renderGallery() {
  const box = $('#gm-gallery'); if (!box) return; box.innerHTML = '';
  if (!S.project) return;
  const assets = S.tree.filter(t => !t.dir && (IMG_RE.test(t.name) || AUD_RE.test(t.name)));
  if (!assets.length) { box.innerHTML = '<p class="muted pad">Sem assets de imagem/áudio neste projeto.</p>'; return; }
  for (const a of assets) {
    const d = document.createElement('div'); d.className = 'asset';
    const fileUrl = 'file:///' + (S.project.path + '/' + a.rel).replace(/\\/g, '/');
    d.innerHTML = (IMG_RE.test(a.name) ? '<img src="' + fileUrl + '">' : '<div class="aud">♪</div>') + '<div>' + esc(a.name) + '</div>';
    d.addEventListener('click', () => showAsset(a, fileUrl));
    d.addEventListener('contextmenu', (ev) => { ev.preventDefault(); showCtx(ev.clientX, ev.clientY, a); });
    box.appendChild(d);
  }
}
let spriteTimer = null;
function showAsset(a, fileUrl) {
  if (spriteTimer) { clearInterval(spriteTimer); spriteTimer = null; }
  S.gameAsset = a; const det = $('#gm-detail'); det.innerHTML = '';
  const h = document.createElement('div'); h.innerHTML = '<strong>' + esc(a.rel) + '</strong> <span class="muted">(clique para abrir no editor)</span>'; h.style.cursor = 'pointer'; h.addEventListener('click', () => openFile(a.rel)); det.appendChild(h);
  if (AUD_RE.test(a.name)) { const au = document.createElement('audio'); au.controls = true; au.src = fileUrl; au.style.marginTop = '10px'; det.appendChild(au); return; }
  const img = new Image();
  img.onload = () => {
    const info = document.createElement('p'); info.className = 'muted'; info.textContent = 'Dimensões reais: ' + img.naturalWidth + '×' + img.naturalHeight + ' px'; det.appendChild(info);
    const prev = document.createElement('img'); prev.src = fileUrl; prev.style.maxWidth = '260px'; prev.style.border = '1px solid var(--line)'; det.appendChild(prev);
    const ctl = document.createElement('div'); ctl.style.marginTop = '12px';
    ctl.innerHTML = '<strong>Folha de sprites</strong><br>Colunas <input type="number" id="gs-cols" value="4" min="1"> Linhas <input type="number" id="gs-rows" value="1" min="1"> FPS <input type="number" id="gs-fps" value="8" min="1"> <button id="gs-play">Animar</button> <button id="gs-px">Editar pixels</button>';
    det.appendChild(ctl);
    const cv = document.createElement('canvas'); cv.width = 220; cv.height = 220; cv.style.marginTop = '10px'; det.appendChild(cv);
    ctl.querySelector('#gs-play').addEventListener('click', () => {
      if (spriteTimer) { clearInterval(spriteTimer); spriteTimer = null; return; }
      const cols = Math.max(1, Number(ctl.querySelector('#gs-cols').value) || 1); const rows = Math.max(1, Number(ctl.querySelector('#gs-rows').value) || 1); const fps = Math.max(1, Number(ctl.querySelector('#gs-fps').value) || 8);
      const fw = img.naturalWidth / cols, fh = img.naturalHeight / rows; let f = 0;
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      spriteTimer = setInterval(() => { ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(img, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, 0, 0, cv.width, cv.height); f = (f + 1) % (cols * rows); }, 1000 / fps);
    });
    ctl.querySelector('#gs-px').addEventListener('click', () => openPixelEditor(a));
  };
  img.src = fileUrl;
}
$('#gm-run').addEventListener('click', () => { if (!S.project) return; $('#pv-url').value = 'file:///' + S.project.path.replace(/\\/g, '/') + '/index.html'; showCenter('preview'); pvGo(); setLayoutMode('preview', true); });
$('#gm-close').addEventListener('click', () => showCenter('editor'));
$('#gm-import').addEventListener('click', async () => { if (!S.project) return; const src = await window.studio.pickFile(); if (!src) return; const r = await window.studio.fileCopyIn(S.project.path, src, '.'); toast('Asset importado: ' + r.to); refreshTree(); });
/* pixel art */
const PX = { n: 32, color: '#e8b34b', erase: false, fill: false, cells: null, layers: null, layer: 0, drawing: false, undo: [], redo: [], frames: [] };
function pxReset(n) { PX.n = n; PX.layers = [new Array(n * n).fill(null), new Array(n * n).fill(null)]; PX.layer = 0; PX.cells = PX.layers[0]; PX.undo = []; PX.redo = []; PX.frames = []; const sel = $('#px-layer'); if (sel) sel.value = '0'; pxDraw(); }
function pxSnapshot() { return PX.layers.map(l => l.slice()); }
function pxRestore(snap) { PX.layers = snap.map(l => l.slice()); PX.cells = PX.layers[PX.layer]; pxDraw(); }
function pxPushHistory() { PX.undo.push(pxSnapshot()); if (PX.undo.length > 60) PX.undo.shift(); PX.redo = []; }
function pxComposite() { const out = new Array(PX.n * PX.n).fill(null); for (const l of PX.layers) for (let i = 0; i < out.length; i++) if (l[i]) out[i] = l[i]; return out; }
function pxDraw() {
  const cv = $('#px-canvas'); const ctx = cv.getContext('2d'); const cell = cv.width / PX.n;
  ctx.clearRect(0, 0, cv.width, cv.height);
  const comp = pxComposite();
  for (let y = 0; y < PX.n; y++) for (let x = 0; x < PX.n; x++) { const c = comp[y * PX.n + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * cell, y * cell, cell, cell); } }
  ctx.strokeStyle = 'rgba(128,140,160,.25)'; ctx.lineWidth = 1;
  for (let i = 0; i <= PX.n; i++) { ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, cv.height); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(cv.width, i * cell); ctx.stroke(); }
}
function pxPos(ev) { const cv = $('#px-canvas'); const r = cv.getBoundingClientRect(); const x = Math.floor((ev.clientX - r.left) / r.width * PX.n); const y = Math.floor((ev.clientY - r.top) / r.height * PX.n); return { x, y }; }
function pxPaint(ev) { const { x, y } = pxPos(ev); if (x < 0 || y < 0 || x >= PX.n || y >= PX.n) return; if (PX.fill) { pxFlood(x, y, (PX.erase || ev.buttons === 2) ? null : PX.color); pxDraw(); return; } PX.cells[y * PX.n + x] = (PX.erase || ev.buttons === 2) ? null : PX.color; pxDraw(); }
function pxFlood(x, y, color) { const target = PX.cells[y * PX.n + x]; if (target === color) return; const stack = [[x, y]]; while (stack.length) { const [cx, cy] = stack.pop(); if (cx < 0 || cy < 0 || cx >= PX.n || cy >= PX.n) continue; const i = cy * PX.n + cx; if (PX.cells[i] !== target) continue; PX.cells[i] = color; stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]); } }
$('#px-canvas').addEventListener('mousedown', (e) => { pxPushHistory(); PX.drawing = true; pxPaint(e); });
$('#px-canvas').addEventListener('mousemove', (e) => { if (PX.drawing) pxPaint(e); });
addEventListener('mouseup', () => { PX.drawing = false; });
$('#px-canvas').addEventListener('contextmenu', (e) => e.preventDefault());
const PALETTE = ['#000000', '#ffffff', '#e5534b', '#e8b34b', '#3fb96f', '#2f7cf6', '#8b5cf6', '#fb7185', '#8a5a2b', '#8494ad', '#f2d38a', '#173a5e'];
function pxInitPalette() { const box = $('#px-palette'); box.innerHTML = ''; for (const c of PALETTE) { const s = document.createElement('span'); s.className = 'sw' + (c === PX.color ? ' on' : ''); s.style.background = c; s.title = c; s.addEventListener('click', () => { PX.color = c; PX.erase = false; $('#px-color').value = c; pxInitPalette(); }); box.appendChild(s); } }
$('#px-color').addEventListener('input', (e) => { PX.color = e.target.value; PX.erase = false; pxInitPalette(); });
$('#px-erase').addEventListener('click', () => { PX.erase = !PX.erase; toast(PX.erase ? 'Borracha ativa' : 'Lápis ativo'); });
$('#px-clear').addEventListener('click', () => { pxPushHistory(); PX.cells.fill(null); pxDraw(); });
$('#px-fill').addEventListener('click', () => { PX.fill = !PX.fill; toast(PX.fill ? 'Preenchimento ativo (balde)' : 'Preenchimento desligado'); });
$('#px-undo').addEventListener('click', () => { if (!PX.undo.length) return; PX.redo.push(pxSnapshot()); pxRestore(PX.undo.pop()); });
$('#px-redo').addEventListener('click', () => { if (!PX.redo.length) return; PX.undo.push(pxSnapshot()); pxRestore(PX.redo.pop()); });
$('#px-layer').addEventListener('change', (e) => { PX.layer = Number(e.target.value); PX.cells = PX.layers[PX.layer]; toast('Camada ativa: ' + (PX.layer + 1)); });
$('#px-frame-add').addEventListener('click', () => { PX.frames.push(pxComposite()); toast('Frame ' + PX.frames.length + ' salvo para a spritesheet'); });
$('#px-sheet').addEventListener('click', async () => { if (!S.project) return; const frames = PX.frames.length ? PX.frames : [pxComposite()]; const n = PX.n; const out = document.createElement('canvas'); out.width = n * frames.length; out.height = n; const ctx = out.getContext('2d'); frames.forEach((fr, fi) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = fr[y * n + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(fi * n + x, y, 1, 1); } } }); const base = ($('#px-name').value || 'sprite.png').replace(/\.png$/i, '').replace(/[\\/:*?"<>|]/g, ''); const b64 = out.toDataURL('image/png').split(',')[1]; await window.studio.fileWrite64(S.project.path, base + '-sheet.png', b64); await window.studio.write(S.project.path, base + '-sheet.json', JSON.stringify({ frameWidth: n, frameHeight: n, frames: frames.length, fps: 8, layout: 'horizontal' }, null, 2)); toast('Spritesheet exportada: ' + base + '-sheet.png (' + frames.length + ' frames) + metadados JSON'); refreshTree(); });
$('#px-size').addEventListener('change', (e) => pxReset(Number(e.target.value)));
$('#px-close').addEventListener('click', () => $('#px-editor').classList.add('hidden'));
$('#gm-pixel').addEventListener('click', () => { $('#px-editor').classList.remove('hidden'); pxInitPalette(); if (!PX.layers) pxReset(32); });
function openPixelEditor(asset) {
  $('#px-editor').classList.remove('hidden'); pxInitPalette();
  $('#px-name').value = asset.name;
  const img = new Image();
  img.onload = () => { const n = PX.n; PX.cells = new Array(n * n).fill(null); if (!PX.layers) pxReset(n); PX.cells = PX.layers[PX.layer]; const off = document.createElement('canvas'); off.width = n; off.height = n; const octx = off.getContext('2d'); octx.drawImage(img, 0, 0, n, n); const data = octx.getImageData(0, 0, n, n).data; for (let i = 0; i < n * n; i++) { const a = data[i * 4 + 3]; if (a > 12) PX.cells[i] = 'rgba(' + data[i * 4] + ',' + data[i * 4 + 1] + ',' + data[i * 4 + 2] + ',' + (a / 255) + ')'; } pxDraw(); toast('Asset carregado no editor de pixels (' + n + '×' + n + ')'); };
  img.src = 'file:///' + (S.project.path + '/' + asset.rel).replace(/\\/g, '/');
}
$('#px-open').addEventListener('click', async () => { if (!S.project) return; const src = await window.studio.pickFile(); if (!src) return; const r = await window.studio.fileCopyIn(S.project.path, src, '.'); await refreshTree(); const a = S.tree.find(t => t.rel === r.to); if (a) openPixelEditor(a); });
$('#px-save').addEventListener('click', async () => {
  if (!S.project) return;
  const out = document.createElement('canvas'); out.width = PX.n; out.height = PX.n; const ctx = out.getContext('2d');
  const compSave = pxComposite(); for (let y = 0; y < PX.n; y++) for (let x = 0; x < PX.n; x++) { const c = compSave[y * PX.n + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }
  const b64 = out.toDataURL('image/png').split(',')[1];
  const name = ($('#px-name').value || 'sprite.png').replace(/[\\/:*?"<>|]/g, '');
  await window.studio.fileWrite64(S.project.path, name, b64);
  toast('PNG salvo no projeto: ' + name); refreshTree();
});
/* ---------- paineis inferiores / tarefas / linha do tempo ---------- */
$$('.btabs button[data-bt]').forEach(b => b.addEventListener('click', () => { $$('.btabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.bt-panel').forEach(p => p.classList.toggle('on', p.id === 'bt-' + b.dataset.bt)); if (b.dataset.bt === 'timeline') renderTimeline(); if (b.dataset.bt === 'git') refreshGit(); if (b.dataset.bt === 'problems') renderProblems(); }));
$$('.ltabs button[data-lt]').forEach(b => b.addEventListener('click', () => { $$('.ltabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.lt-panel').forEach(p => p.classList.toggle('on', p.id === 'lt-' + b.dataset.lt)); if (b.dataset.lt === 'tools') refreshTools(); if (b.dataset.lt === 'cps') refreshCheckpoints(); if (b.dataset.lt === 'sessions') renderSessionList(); syncActivityBar(b.dataset.lt); }));
async function renderTasks() {
  const box = $('#task-list'); if (!S.project) { box.innerHTML = '<p class="muted">Sem projeto aberto.</p>'; return; }
  const hist = await window.studio.tasksHistory().catch(() => []);
  const mine = hist.filter(t => String(t.projectKey || '').startsWith('proj-' + S.project.id + '-'));
  box.innerHTML = mine.length ? '' : '<p class="muted">Sem tarefas registadas para este projeto.</p>';
  for (const t of mine.slice(0, 30)) {
    const d = document.createElement('div'); d.className = 'task';
    d.innerHTML = '<span class="st ' + esc(t.state) + '">' + esc(t.state) + '</span><span>' + esc(t.id) + '</span><span class="muted">' + esc(t.projectKey || '') + '</span><span class="muted">' + fmtDur(t.startedAt, t.finishedAt) + '</span>';
    if (['queued', 'sent', 'working'].includes(t.state)) { const b = document.createElement('button'); b.textContent = 'Cancelar'; b.addEventListener('click', async () => { await window.studio.chatCancel(t.id); renderTasks(); }); d.appendChild(b); }
    box.appendChild(d);
  }
}
async function renderTimeline() {
  const box = $('#timeline'); if (!box || !S.project) return;
  const rows = [];
  const evs = await window.studio.events(60).catch(() => []);
  for (const e of evs) rows.push({ ts: e.ts, src: 'PONTE', html: '<b>' + esc(e.type || 'evento') + '</b> ' + esc(e.taskId || '') });
  const hist = await window.studio.tasksHistory().catch(() => []);
  for (const t of hist.filter(t => String(t.projectKey || '').startsWith('proj-' + S.project.id + '-'))) rows.push({ ts: t.finishedAt || t.updatedAt || t.startedAt, src: 'PONTE', html: 'tarefa <b>' + esc(t.state) + '</b> ' + esc(t.id) + ' · ' + fmtDur(t.startedAt, t.finishedAt) });
  for (const le of S.localEvents) rows.push({ ts: le.ts, src: 'LOCAL', html: 'arquivo alterado: <span class="openf" data-rel="' + esc(le.rel) + '">' + esc(le.rel) + '</span>' });
  const cps = await window.studio.checkpoints(S.project.id, S.project.path).catch(() => []);
  for (const c of cps.slice(0, 8)) rows.push({ ts: c.createdAt, src: 'SISTEMA', html: 'checkpoint <b>' + esc(c.label || '') + '</b> · ' + c.files.length + ' arquivos' });
  rows.sort((a, b) => String(b.ts || '').localeCompare(String(a.ts || '')));
  box.innerHTML = rows.length ? '' : '<p class="muted">Sem eventos ainda. As tarefas da ponte, os arquivos alterados localmente e os checkpoints aparecem aqui, com a origem identificada.</p>';
  for (const r of rows.slice(0, 80)) { const d = document.createElement('div'); d.className = 'tl'; d.innerHTML = '<span class="tt">' + esc(String(r.ts || '').replace('T', ' ').slice(0, 19)) + '</span><span class="src-' + r.src.toLowerCase() + '">' + r.src + '</span><span>' + r.html + '</span>'; const of = d.querySelector('.openf'); if (of) of.addEventListener('click', () => openFile(of.dataset.rel)); box.appendChild(d); }
}
/* ---------- eventos / polling ---------- */
window.studio.onFsChanged(async ({ rel }) => {
  if (!S.project) return;
  S.changed.add(rel); S.localEvents.push({ ts: new Date().toISOString(), rel }); if (S.localEvents.length > 120) S.localEvents.shift();
  $('#sb-watch').textContent = 'monitoramento: alterado ' + rel;
  const t = tab(rel);
  if (t) {
    try { const st = await window.studio.fileStat(S.project.path, rel); if (st.mtime !== t.mtime) { if (t.dirty) { showConflict(rel); } else { const f = await window.studio.read(S.project.path, rel); t.content = f.content; t.saved = f.content; t.mtime = f.mtime; if (t.model) t.model.setValue(f.content); if (S.active === rel) showTabInEditor(t); } } } catch (e) {}
  }
  renderTree();
  if (!$('#preview-wrap').classList.contains('hidden')) { try { wv.reload(); } catch (e) {} }
});
window.studio.onPreviewConsole(({ level, message }) => { const el = $('#srv-log'); if (el) { el.textContent += '[preview ' + level + '] ' + message + '\n'; el.scrollTop = el.scrollHeight; } });
window.studio.onDevLog(({ chunk }) => { const el = $('#srv-log'); el.textContent += chunk; el.scrollTop = el.scrollHeight; });
async function pollLoop() {
  try {
    const st = await window.studio.status();
    refreshGitStatus(); $$('button[title]').forEach(b => { if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title); }); const pill = $('#conn'); pill.textContent = st.bridge.alive ? 'ponte v' + st.bridge.version + ' ativa · ' + st.bridge.state : 'ponte inativa'; pill.className = 'pill ' + (st.bridge.alive ? 'on' : 'off'); const sb = $('#sb-bridge'); if (sb) { sb.textContent = st.bridge.alive ? 'Ponte Muse: ativa (' + st.bridge.state + ')' : 'Ponte Muse: inativa'; sb.classList.toggle('sb-err', !st.bridge.alive); } const ab = $('#ab-bridge'); if (ab) ab.className = 'ab-dot ' + (st.bridge.alive ? 'on' : 'off'); try { const tg = await window.studio.tasksGlobal(); const ativas = (tg || []).filter(t => ['queued', 'sent', 'working', 'ativa', 'running'].includes(t.state)).length; const sbt = $('#sb-tasks'); if (sbt) sbt.textContent = ativas ? ativas + ' tarefa(s) ativa(s)' : ''; } catch (e) {}
    if (S.project) { renderTasks(); if (S.pending.size) renderPending(); try { const done = await window.studio.teamsPoll(S.project.id); if (done && done.length) { for (const d of done) toast('Equipe: tarefa #' + d.taskId + ' (' + d.role + ') -> ' + d.state); await window.studio.teamsDispatch(S.project.id); } } catch (e) {} }
  } catch (e) {}
  setTimeout(pollLoop, 4000);
}
/* ---------- paleta / atalhos / divisores ---------- */
const COMMANDS = [
  { label: 'Abrir pasta de projeto…', fn: () => $('#btn-open-folder').click() },
  { label: 'Novo arquivo', fn: () => $('#btn-new-file').click() },
  { label: 'Nova sessão Muse', fn: () => $('#btn-new-session').click() },
  { label: 'Criar checkpoint', fn: () => $('#btn-new-cp').click() },
  { label: 'Pré-visualizar projeto', fn: () => $('#ctab-preview').click() },
  { label: 'Game Studio', fn: () => showCenter('game') },
  { label: 'Editor de pixel art', fn: () => $('#gm-pixel').click() },
  { label: 'Diagnóstico da ponte', fn: showDiag },
  { label: 'Quality Lab: executar testes do projeto', fn: async () => { if (!S.project) return; const cmds = await window.studio.qualityDetect(S.project.id); if (!cmds.length) { toast('Nenhum comando de teste detetado neste projeto'); return; } const r = await window.studio.qualityRun(S.project.id, cmds[0].cmd); await modal({ title: 'Quality Lab — ' + cmds[0].cmd + ' (' + (r.run.ok ? 'PASSOU' : 'FALHOU') + ')', text: 'Passaram: ' + (r.run.passed === null ? '?' : r.run.passed) + ' · Falharam: ' + (r.run.failed === null ? '?' : r.run.failed) + ' · ' + Math.round(r.run.duration_ms / 100) / 10 + 's\n\n' + r.out.slice(-1800), okLabel: 'Fechar' }); } },
  { label: 'Quality Lab: histórico e regressões', fn: async () => { if (!S.project) return; const runs = await window.studio.qualityRuns(S.project.id); const txt = runs.length ? runs.map(r => '#' + r.id + ' ' + r.command + ' — ' + (r.ok ? 'ok' : 'FALHOU') + (r.regression ? ' ⚠ REGRESSAO' : '') + ' — ' + r.created_at).join('\n') : '(sem execucoes registadas)'; await modal({ title: 'Quality Lab — histórico', text: txt, okLabel: 'Fechar' }); } },
  { label: 'Visual: capturar preview', fn: async () => { if (!S.project) return; try { const r = await window.studio.visualCapture(S.project.id, 'manual'); toast('Captura salva: ' + r.rel + ' (' + r.entry.width + 'x' + r.entry.height + ')'); refreshTree(); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Visual: capturar e enviar à Muse para análise', fn: async () => { if (!S.project || !S.session) return; try { const cap = await window.studio.visualCapture(S.project.id, 'analise'); const r = await window.studio.chatSend(S.project.id, S.session.id, 'Analisa esta captura real do preview do projeto: identifica problemas visuais, de alinhamento, contraste e legibilidade, e corrige os arquivos necessarios. A captura esta em ' + cap.rel, 'dev', [], cap.rel); S.pending.set(r.taskId, { t0: Date.now(), sessionId: S.session.id }); renderPending(); pollTask(r.taskId); toast('Captura enviada a Muse para analise'); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Visual 2.0: diff por pixel entre as duas últimas capturas', fn: async () => { if (!S.project) return; const caps = await window.studio.visualList(S.project.id); if (caps.length < 2) { toast('São precisas pelo menos 2 capturas'); return; } const d = await window.studio.visualDiff(S.project.id, caps[1].file, caps[0].file, 0); await modal({ title: 'Diff por pixel', text: d.sameSize ? ('Pixels diferentes: ' + d.diffPixels + ' de ' + d.totalPixels + ' (' + d.pct + '%) · delta máximo ' + d.maxDelta + '\nImagem de diff salva: .nexus/captures/' + d.diffFile + '\n' + d.note) : d.note, okLabel: 'Fechar' }); } },
  { label: 'Visual 2.0: capturar preview em resolução (desktop/tablet/telemóvel)', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Capturar em resolução', input: { placeholder: 'largura x altura (ex.: 390x844 telemóvel, 768x1024 tablet, 1440x900 desktop)' }, okLabel: 'Capturar' }); if (!inp) return; const m = inp.match(/(\d+)\s*x\s*(\d+)/); if (!m) { toast('Formato inválido'); return; } const wv = $('#pv-web'); const holder = $('#pv-holder'); const oldW = wv.style.width, oldH = wv.style.height; wv.style.width = m[1] + 'px'; wv.style.height = m[2] + 'px'; holder.style.overflow = 'auto'; toast('A renderizar a ' + m[1] + '×' + m[2] + '…'); await new Promise(r => setTimeout(r, 1000)); try { const r = await window.studio.visualCapture(S.project.id, 'res ' + m[1] + 'x' + m[2]); toast('Captura salva: ' + r.entry.width + '×' + r.entry.height); } catch (e) { toast('Erro: ' + e.message); } wv.style.width = oldW; wv.style.height = oldH; } },
  { label: 'Automation Studio: criar automação local', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Nova automação (só corre com a app aberta)', text: 'Formato: nome | gatilho | detalhe | ação | detalhe da ação\nGatilhos: intervalo (min), arquivo (rel), abrir\nAções: checkpoint, indexar, comando (cmd), claude (prompt)', input: { placeholder: 'ex.: Vigia | arquivo | src/main.js | claude | Reve o arquivo alterado' }, okLabel: 'Criar' }); if (!inp) return; const P = inp.split('|').map(x => x.trim()); const trig = P[1] === 'intervalo' ? 'intervalo' : P[1] === 'arquivo' ? 'ficheiro-alterado' : 'ao-abrir-projeto'; const trigCfg = trig === 'intervalo' ? { minutes: Number(P[2] || 60) } : trig === 'ficheiro-alterado' ? { rel: P[2] } : {}; const act = P[3] === 'comando' ? 'comando' : P[3] === 'claude' ? 'tarefa-claude' : (P[3] || 'checkpoint'); const actCfg = act === 'comando' ? { cmd: P[4] || '' } : act === 'tarefa-claude' ? { prompt: P[4] || '', mode: 'code' } : {}; try { const a = await window.studio.automationCreate(S.project.id, { name: P[0] || 'Automação', triggerType: trig, triggerCfg: trigCfg, actionType: act, actionCfg: actCfg, maxPerDay: 10 }); toast('Automação criada: #' + a.id + ' (avaliação a cada 60s com a app aberta)'); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Automation Studio: ver automações e execuções', fn: async () => { if (!S.project) return; const list = await window.studio.automationList(S.project.id); if (!list.length) { toast('Sem automações neste projeto'); return; } const lines = []; for (const a of list) { const runs = await window.studio.automationRuns(a.id); lines.push('#' + a.id + ' [' + (a.enabled ? 'ativa' : 'inativa') + '] ' + a.name + ' — ' + a.trigger_type + ' -> ' + a.action_type + ' · execuções hoje registadas: ' + runs.length + (runs[0] ? ' · última: ' + runs[0].result : '')); } await modal({ title: 'Automações (locais, app aberta)', text: lines.join('\n'), okLabel: 'Fechar' }); } },
  { label: 'Benchmark interno: ver configurações, tarefas e resultados', fn: async () => { const info = await window.studio.benchmarkInfo(); const lines = ['Configurações: ' + info.configs.map(c => c.name).join(' · '), 'Tarefas padrão: ' + info.tasks.map(t => t.name).join(' · '), '', 'Resultados registados:']; if (info.report.length) for (const r of info.report) lines.push(r.config + ': média ' + r.avgScore + ' pts em ' + r.runs + ' execuções' + (r.avgSec ? ' · tempo médio ' + r.avgSec + 's' : '')); else lines.push('(ainda sem execuções pontuadas — corre uma configuração numa pasta descartável e usa "Benchmark: pontuar" no fim)'); lines.push('', 'Nota: benchmark interno de fluxos, não é ranking oficial de modelos; amostra pequena, tempos variam com a conta.'); await modal({ title: 'NEXUS Benchmark', text: lines.join('\n'), okLabel: 'Fechar' }); } },
  { label: 'Benchmark: pontuar tarefa padrão neste projeto', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Pontuar benchmark', input: { placeholder: 'id da tarefa padrão: explicar | funcao-util | pagina-simples' }, okLabel: 'Pontuar' }); if (!inp) return; const sc = await window.studio.benchmarkScore(S.project.id, inp.trim()); await modal({ title: 'Pontuação local verificável', text: 'Arquivos esperados: ' + sc.filesOk + '/' + sc.filesTotal + ' · Teste: ' + (sc.testsOk === null ? 'n/a' : sc.testsOk ? 'passa' : 'falha') + ' · Pontuação (sem bónus de tempo): ' + sc.score + '/80+', okLabel: 'Fechar' }); } },
  { label: 'Performance Lab: medir este projeto agora', fn: async () => { if (!S.project) return; const r = await window.studio.perfMeasure(S.project.id); await modal({ title: 'Performance Lab', text: 'Listar diretório raiz: ' + r.listDirMs + ' ms (' + r.entries + ' entradas)\nIndexar projeto: ' + r.indexMs + ' ms (' + r.indexed + ' arquivos)\nPesquisa no índice: ' + r.searchMs + ' ms (' + r.hits + ' resultados)\nArranque da app (último, medido por dentro): ' + (r.startupMs ? r.startupMs + ' ms' : 'n/d'), okLabel: 'Fechar' }); } },
  { label: 'Command Center (estado real do projeto e da ponte)', fn: async () => { if (!S.project) return; const c = await window.studio.commandCenter(S.project.id); const a = c.analysis; const lines = ['Ponte: ' + (c.bridge.alive ? 'viva' : 'SEM batimento') + ' · estado: ' + (c.bridge.state || 'n/d'), 'Tarefas Muse ativas: ' + c.tasksActive + ' · sessões: ' + c.sessions, 'Equipe: ' + (c.teamByState.map(x => x.state + ' ' + x.n).join(', ') || 'sem tarefas'), 'Memória: ' + c.memory.ativas + ' ativas, ' + c.memory.obsoletas + ' obsoletas, ' + c.memory.globais + ' globais', 'Capturas: ' + c.captures + ' · Checkpoints: ' + c.checkpoints]; if (a) lines.push('Projeto: ' + a.totalFiles + ' arquivos · ' + a.languages.join(', ') + ' · testes: ' + (a.testCommands.map(t => t.cmd).join(' | ') || 'nenhum')); await modal({ title: 'Command Center — ' + c.project.name, text: lines.join('\n'), okLabel: 'Fechar' }); } },
  { label: 'Editor: diagnosticar arquivo atual', fn: async () => { const t = tab(); if (!t) return; const ds = await window.studio.editorDiagnose(t.rel, t.model ? t.model.getValue() : t.content); await modal({ title: 'Diagnósticos — ' + t.rel, text: ds.length ? ds.map(d => 'Linha ' + d.line + ': [' + d.severity + '] ' + d.message + ' (' + d.source + ')').join('\n') : 'Sem problemas de sintaxe detetados (JS/JSON). Outros tipos nao tem diagnostico local.', okLabel: 'Fechar' }); } },
  { label: 'Editor: formatar documento', fn: async () => { const t = tab(); if (!t || !t.model) return; const r = await window.studio.editorFormat(t.rel, t.model.getValue()); if (r.error) { toast(r.error); return; } if (r.text !== t.model.getValue()) { t.model.setValue(r.text); t.dirty = true; renderTabs(); toast('Formatado (' + r.formatter + ')'); } else toast('Ja esta formatado'); } },
  { label: 'Editor: enviar seleção à Muse', fn: async () => { if (!S.session || !window.__ed) return; const sel = window.__ed.getSelection(); const t = tab(); if (!sel || !t || !t.model) return; const txt = t.model.getValueInRange(sel); if (!txt.trim()) { toast('Seleção vazia'); return; } const r = await window.studio.chatSend(S.project.id, S.session.id, 'Analisa este excerto de ' + t.rel + ' (linhas ' + sel.startLineNumber + '-' + sel.endLineNumber + ') e diz-me o que faz, problemas e melhorias:\n\n```\n' + txt.slice(0, 6000) + '\n```', 'code', []); S.pending.set(r.taskId, { t0: Date.now(), sessionId: S.session.id }); renderPending(); pollTask(r.taskId); toast('Seleção enviada à Muse'); } },
  { label: 'Prompts: salvar texto atual como prompt reutilizável', fn: async () => { const cur = $('#chat-in').value.trim(); if (!cur) { toast('O composer esta vazio'); return; } const name = await modal({ title: 'Nome do prompt', input: { placeholder: 'ex.: Revisão de segurança' }, okLabel: 'Salvar' }); if (!name) return; const lib = JSON.parse(await window.studio.settingsGet('prompt_library', '[]')); lib.push({ name, text: cur }); await window.studio.settingsSet('prompt_library', JSON.stringify(lib)); toast('Prompt salvo: ' + name); } },
  { label: 'Prompts: inserir prompt salvo', fn: async () => { const lib = JSON.parse(await window.studio.settingsGet('prompt_library', '[]')); if (!lib.length) { toast('Biblioteca vazia'); return; } const inp = await modal({ title: 'Inserir prompt', text: lib.map((p, i) => (i + 1) + '. ' + p.name).join('\n'), input: { placeholder: 'numero do prompt' }, okLabel: 'Inserir' }); if (!inp) return; const p = lib[Number(inp) - 1]; if (p) { $('#chat-in').value = p.text; $('#chat-in').focus(); } } },
  { label: 'Visual: histórico de capturas', fn: async () => { if (!S.project) return; const caps = await window.studio.visualList(S.project.id); const txt = caps.length ? caps.map(c => c.file + ' — ' + c.width + 'x' + c.height + ' — ' + c.at + (c.note ? ' — ' + c.note : '')).join('\n') : '(sem capturas)'; await modal({ title: 'Capturas do preview', text: txt, okLabel: 'Fechar' }); } },
  { label: 'Equipes: relatório de contribuições', fn: async () => { if (!S.project) return; const rep = await window.studio.teamsReport(S.project.id); const lines = Object.entries(rep).map(([role, r]) => role + ': ' + r.concluidas + '/' + r.total + ' concluidas, ' + r.erros + ' erros' + (r.tempoMedioSec ? ', tempo medio ' + r.tempoMedioSec + 's' : '')); await modal({ title: 'Contribuições por papel', text: lines.length ? lines.join('\n') : '(sem tarefas)', okLabel: 'Fechar' }); } },
  { label: 'Equipes: reatribuir tarefa a outro papel', fn: async () => { const inp = await modal({ title: 'Reatribuir tarefa', input: { placeholder: 'id da tarefa | novo papel (ex.: 12 | qa)' }, okLabel: 'Reatribuir' }); if (!inp) return; const parts = inp.split('|').map(x => x.trim()); try { const t = await window.studio.teamsReassign(Number(parts[0]), parts[1]); toast('Tarefa #' + t.id + ' reatribuida a ' + t.role); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Worktrees: integrar tarefa isolada (merge)', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Integrar worktree', input: { placeholder: 'id da tarefa com worktree' }, okLabel: 'Integrar' }); if (!inp) return; const r = await window.studio.worktreeMerge(S.project.id, Number(inp.trim())); await modal({ title: 'Integração', text: r.merged ? 'Merge concluido e worktree removida.' : ('Nao integrado. ' + (r.reason || '')), okLabel: 'Fechar' }); } },
  { label: 'Equipe: ver quadro de tarefas', fn: async () => { if (!S.project) return; const ts = await window.studio.teamsList(S.project.id); const txt = ts.length ? ts.slice(0, 40).map(t => '#' + t.id + ' [' + t.state + '] (' + t.role + ') ' + t.title + (t.bridge_task_id ? ' · ponte: ' + t.bridge_task_id : '')).join('\n') : '(sem tarefas — cria uma ou inicia o Autopilot)'; await modal({ title: 'Quadro da equipe', text: txt, okLabel: 'Fechar' }); } },
  { label: 'Equipe: criar tarefa para um papel', fn: async () => { if (!S.project) return; const roles = await window.studio.teamsRoles(); const inp = await modal({ title: 'Nova tarefa de equipe', text: 'Papeis: ' + roles.map(r => r.id).join(', '), input: { placeholder: 'papel | titulo | arquivos separados por virgula (opcional)' }, okLabel: 'Criar' }); if (!inp) return; const parts = inp.split('|').map(x => x.trim()); const t = await window.studio.teamsCreate(S.project.id, { role: parts[0] || 'developer', title: parts[1] || 'Tarefa', files: parts[2] ? parts[2].split(',').map(x => x.trim()).filter(Boolean) : [] }); toast('Tarefa criada: #' + t.id + ' (' + t.role + ')'); } },
  { label: 'Equipe: despachar tarefas prontas', fn: async () => { if (!S.project) return; const d = await window.studio.teamsDispatch(S.project.id); toast(d.length ? 'Despachadas ' + d.length + ' tarefa(s) para sessoes reais da Muse' : 'Nada pronto para despachar (dependencias, bloqueios de arquivo ou limite de paralelismo)'); } },
  { label: 'Autopilot 2.0 adaptativo: novo objetivo', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Autopilot 2.0 — objetivo e nivel', text: 'Niveis: rapido (ate 4 etapas), equilibrado (8), profundo (14 + revisao), maximo (20 + revisao). O plano e desenhado pela Muse a partir do objetivo e da analise do projeto.', input: { placeholder: 'objetivo | nivel (ex.: Criar um jogo da cobra | profundo)' }, okLabel: 'Criar e planear' }); if (!inp) return; const parts = inp.split('|').map(x => x.trim()); try { const r = await window.studio.autopilot2Create(S.project.id, parts[0], parts[1] || 'equilibrado', 'build'); S.autopilotRun = r.runId; await window.studio.teamsDispatch(S.project.id); toast('Autopilot 2.0 #' + r.runId + ' (' + r.level + '): a Muse esta a desenhar o plano'); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Projeto: análise (Project Intelligence)', fn: async () => { if (!S.project) return; const a = await window.studio.intelAnalyze(S.project.id); await modal({ title: 'Análise do projeto', text: 'Arquivos: ' + a.totalFiles + '\nTipos: ' + a.languages.join(', ') + '\nFrameworks/deps: ' + (a.frameworks.join(', ') || 'n/d') + '\nEntradas: ' + (a.entryFiles.join(', ') || 'n/d') + '\nTestes: ' + (a.testCommands.map(t => t.cmd).join(' | ') || 'nenhum detetado') + '\nREADME: ' + (a.hasReadme ? 'sim' : 'nao') + ' · AGENTS.md: ' + (a.hasAgents ? 'sim' : 'nao') + ' · Git: ' + (a.hasGit ? 'sim' : 'nao'), okLabel: 'Fechar' }); } },
  { label: 'Autopilot: iniciar plano para um objetivo', fn: async () => { if (!S.project) return; const goal = await modal({ title: 'Autopilot — objetivo', input: { placeholder: 'Ex.: Criar um jogo da cobra completo com testes' }, okLabel: 'Criar plano' }); if (!goal) return; try { const r = await window.studio.autopilotCreate(S.project.id, goal, {}); S.autopilotRun = r.runId; await window.studio.teamsDispatch(S.project.id); toast('Plano Autopilot #' + r.runId + ' criado com ' + r.tasks.length + ' etapas em cadeia'); } catch (e) { toast('Erro: ' + e.message); } } },
  { label: 'Autopilot: progresso / pausar / retomar', fn: async () => { if (!S.project) return; if (!S.autopilotRun) { toast('Nenhum plano conhecido nesta sessao da interface'); return; } const pr = await window.studio.autopilotProgress(S.autopilotRun); const txt = 'Plano #' + pr.run.id + ' [' + pr.run.state + '] ' + pr.run.goal + '\nConcluidas ' + pr.concluidas + '/' + pr.total + ' · em execucao ' + pr.emExecucao + ' · pendentes ' + pr.pendentes + ' · erros ' + pr.erros; const act = await modal({ title: 'Autopilot', text: txt, input: { placeholder: 'pausar | retomar | cancelar (vazio = fechar)' }, okLabel: 'Aplicar' }); if (!act) return; const st = act.trim().toLowerCase(); const map = { pausar: 'pausado', retomar: 'a_correr', cancelar: 'cancelado' }; if (map[st]) { await window.studio.autopilotState(S.autopilotRun, map[st]); if (st === 'retomar') await window.studio.teamsDispatch(S.project.id); toast('Plano: ' + map[st]); } } },
  { label: 'Skills: ver e ativar/desativar', fn: async () => { const list = await window.studio.skillsList(); const txt = list.map(sk => sk.id + ' — ' + sk.name + ' v' + sk.version + (sk.active ? ' [ATIVA]' : '') + (sk.scripts.length ? ' (scripts: ' + sk.scripts.join(', ') + ')' : '')).join('\n'); const id = await modal({ title: 'Skills (' + list.length + ')', text: txt, input: { placeholder: 'ID para ativar/desativar (vazio = fechar)' }, okLabel: 'Alternar' }); if (!id) return; const r = await window.studio.skillsToggle(id.trim()); toast('Skill ' + r.id + ': ' + (r.active ? 'ATIVA — instrucoes incluidas nas proximas tarefas' : 'desativada')); } },
  { label: 'Skills: executar script', fn: async () => { if (!S.project) return; const inp = await modal({ title: 'Executar script de skill', input: { placeholder: 'skillId script.js [argumentos] — ex.: data-analysis csv-stats.js dados.csv' }, okLabel: 'Executar' }); if (!inp) return; const parts = inp.trim().split(/\s+/); let r; try { r = await window.studio.skillsRun(S.project.id, parts[0], parts[1], parts.slice(2)); } catch (e) { if (!/NEXUS_SKILL_UNTRUSTED/.test(String(e.message || e))) throw e; const okT = await modal({ title: 'Skill personalizada nao confiavel', text: 'A skill "' + parts[0] + '" nao faz parte da app. Os scripts dela correm sem sandbox, com acesso ao projeto. Marcar como confiavel e executar?', okLabel: 'Confiar e executar' }); if (!okT && okT !== '') return; await window.studio.skillsTrust(parts[0]); r = await window.studio.skillsRun(S.project.id, parts[0], parts[1], parts.slice(2)); } await modal({ title: 'Resultado (' + (r.ok ? 'ok' : 'erro') + ')', text: String(r.out || '') + String(r.err || ''), okLabel: 'Fechar' }); } },
  { label: 'Memória: saúde e revisão (Memory 2.0)', fn: async () => { if (!S.project) return; const h = await window.studio.memoryHealth(S.project.id); await modal({ title: 'Saúde da memória', text: 'Ativas: ' + h.ativas + ' (globais: ' + h.globais + ') · Obsoletas: ' + h.obsoletas + '\nPor tipo: ' + Object.entries(h.byKind).map(([k, n]) => k + ' ' + n).join(', ') + (h.titulosRepetidos.length ? '\nTítulos repetidos (rever): ' + h.titulosRepetidos.join('; ') : ''), okLabel: 'Fechar' }); } },
  { label: 'Memória: marcar registro como obsoleto', fn: async () => { const inp = await modal({ title: 'Marcar obsoleto', input: { placeholder: 'id do registro de memória' }, okLabel: 'Marcar' }); if (!inp) return; const m = await window.studio.memoryObsolete(Number(inp.trim())); toast(m ? 'Registro #' + m.id + ' marcado obsoleto (deixa de entrar no contexto)' : 'Não encontrado'); } },
  { label: 'Skills: validar e testar skill', fn: async () => { const inp = await modal({ title: 'Validar/testar skill', input: { placeholder: 'id da skill (ex.: data-analysis)' }, okLabel: 'Testar' }); if (!inp) return; const r = await window.studio.skillsTest(inp.trim()); await modal({ title: 'Teste de skill', text: 'Manifesto: ' + (r.manifestOk ? 'OK' : 'problemas: ' + r.problems.join('; ')) + '\nAutoteste: ' + (r.selftest.ran ? (r.selftest.ok ? 'OK — ' : 'FALHOU — ') + r.selftest.out : r.selftest.reason), okLabel: 'Fechar' }); } },
  { label: 'Skills: sugerir para uma tarefa', fn: async () => { const inp = await modal({ title: 'Sugerir skills', input: { placeholder: 'descreve a tarefa (ex.: analisar um csv de vendas)' }, okLabel: 'Sugerir' }); if (!inp) return; const sug = await window.studio.skillsSuggest(inp); await modal({ title: 'Skills sugeridas', text: sug.length ? sug.map(x => x.id + ' (' + x.category + ') — relevância ' + x.score).join('\n') : 'Sem sugestões para essa descrição.', okLabel: 'Fechar' }); } },
  { label: 'Skills: histórico de execuções', fn: async () => { const runs = await window.studio.skillsRuns(); const txt = runs.length ? runs.map(r => '#' + r.id + ' ' + r.skill_id + '/' + r.script + ' — ' + (r.ok ? 'ok' : 'erro') + ' — ' + r.created_at).join('\n') : '(sem execucoes)'; await modal({ title: 'Execuções de skills', text: txt, okLabel: 'Fechar' }); } },
  { label: 'Context Engine: indexar projeto', fn: async () => { if (!S.project) return; const st = await window.studio.ctxIndex(S.project.id); toast('Indice atualizado: ' + st.indexed + ' novos, ' + st.updated + ' alterados, ' + st.removed + ' removidos, ' + st.sensitiveSkipped + ' sensiveis ignorados'); } },
  { label: 'Memória do projeto: registar decisão/nota', fn: async () => { if (!S.project) return; const body = await modal({ title: 'Registar na memória do projeto', input: { placeholder: 'Ex.: Usamos SQLite sem ORM; decisoes e convencoes vao aqui' }, okLabel: 'Registar' }); if (!body) return; await window.studio.memoryAdd(S.project.id, 'decisao', '', body); toast('Registado na memória do projeto — sera incluido nas proximas tarefas'); } },
  { label: 'Memória do projeto: ver registros', fn: async () => { if (!S.project) return; const ms = await window.studio.memoryList(S.project.id); const txt = ms.length ? ms.slice(0, 40).map(m => '#' + m.id + ' [' + m.kind + '] ' + (m.title ? m.title + ': ' : '') + m.body).join('\n') : '(sem registros ainda)'; await modal({ title: 'Memória do projeto (' + ms.length + ')', text: txt, okLabel: 'Fechar' }); } },
  { label: 'Memória do projeto: apagar registro por ID', fn: async () => { if (!S.project) return; const ms = await window.studio.memoryList(S.project.id); const txt = ms.length ? ms.slice(0, 40).map(m => '#' + m.id + ' [' + m.kind + '] ' + (m.title || m.body.slice(0, 60))).join('\n') : '(sem registros)'; const id = await modal({ title: 'Apagar registro da memória', text: txt, input: { placeholder: 'ID do registro' }, okLabel: 'Apagar' }); if (!id) return; await window.studio.memoryDelete(Number(id)); toast('Registro apagado: #' + id); } },
  { label: 'Configurações', fn: () => $('#btn-settings').click() },
  { label: 'Modo Agente', fn: () => setLayoutMode('agente') },
  { label: 'Modo IDE', fn: () => setLayoutMode('ide') },
  { label: 'Modo Foco', fn: () => setLayoutMode('foco') },
  { label: 'Tema escuro / claro / OLED', fn: () => $('#btn-theme').click() },
  { label: 'Formatar documento (Monaco)', fn: () => { if (window.__ed) window.__ed.getAction('editor.action.formatDocument').run(); } },
  { label: 'Procurar no editor (Monaco)', fn: () => { if (window.__ed) window.__ed.getAction('actions.find').run(); } }
];
function openPalette(filesMode) {
  $('#palette').classList.remove('hidden'); const inp = $('#pal-in'); inp.value = ''; inp.placeholder = filesMode ? 'Nome do arquivo…' : 'Escreve um comando ou nome de arquivo…'; inp.focus(); renderPalette('', filesMode);
}
function renderPalette(q, filesMode) {
  const list = $('#pal-list'); list.innerHTML = ''; q = q.toLowerCase();
  const items = [];
  if (!filesMode) for (const c of COMMANDS) if (c.label.toLowerCase().includes(q)) items.push({ label: c.label, hint: 'comando', fn: c.fn });
  for (const t of S.tree.filter(t => !t.dir)) if (t.rel.toLowerCase().includes(q)) items.push({ label: t.rel, hint: 'arquivo', fn: () => openFile(t.rel) });
  for (const it of items.slice(0, 14)) { const d = document.createElement('div'); d.className = 'pal-item'; d.innerHTML = '<span>' + esc(it.label) + '</span><span class="muted">' + it.hint + '</span>'; d.addEventListener('click', () => { $('#palette').classList.add('hidden'); it.fn(); }); list.appendChild(d); }
}
$('#pal-in').addEventListener('input', () => renderPalette($('#pal-in').value, false));
$('#pal-in').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const first = $('#pal-list .pal-item'); if (first) first.click(); } if (e.key === 'Escape') $('#palette').classList.add('hidden'); });
$('#btn-palette').addEventListener('click', () => openPalette(false));
$('#palette').addEventListener('click', (e) => { if (e.target === $('#palette')) $('#palette').classList.add('hidden'); });
addEventListener('keydown', (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (typeof scMatches === 'function' && scMatches(e, 'paleta')) { e.preventDefault(); openPalette(false); }
  else if (typeof scMatches === 'function' && scMatches(e, 'centro')) { e.preventDefault(); openHub('inicio'); }
  else if (typeof scMatches === 'function' && scMatches(e, 'ficheiros')) { e.preventDefault(); openPalette(true); }
  else if (mod && e.key === '`') { e.preventDefault(); $$('.btabs button')[0].click(); $('#term-in').focus(); }
  else if (e.key === 'F11') { e.preventDefault(); if (window.studio.toggleFullscreen) window.studio.toggleFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); }
});
function dragSplitter(el, target, horizontal) {
  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    const move = (ev) => {
      if (horizontal) { target.style.height = Math.max(90, Math.min(560, innerHeight - ev.clientY - 40)) + 'px'; }
      else if (target.id === 'left') { const rEl = $('#right'); const rW = rEl && rEl.offsetParent !== null ? rEl.offsetWidth : 0; target.style.width = Math.max(170, Math.min(720, innerWidth - rW - 348, ev.clientX)) + 'px'; }
      else { const lEl = $('#left'); const lW = lEl && lEl.offsetParent !== null && !document.body.classList.contains('side-collapsed') && !document.body.classList.contains('narrow') ? lEl.offsetWidth : 0; target.style.width = Math.max(240, Math.min(860, innerWidth - lW - 348, innerWidth - ev.clientX)) + 'px'; }
    };
    const up = () => { removeEventListener('mousemove', move); removeEventListener('mouseup', up); };
    addEventListener('mousemove', move); addEventListener('mouseup', up);
  });
}
dragSplitter($('#split-left'), $('#left'), false);
dragSplitter($('#split-right'), $('#right'), false);
dragSplitter($('#split-bottom'), $('#bottom'), true);
/* ---------- inicio ---------- */
(async () => { await loadSettings(); applyEditorOpts(); initMonaco(); renderWelcome(); refreshTools(); boot(); pollLoop(); })();
/* ---------- Game Studio 3.0: selecao, onion skin, timeline, tileset, mapas, asset pack ---------- */
PX.onion = false; PX.selectMode = false; PX.selRect = null; PX.clip = null; PX.tileset = null; PX.stamp = null;
const pxDrawOrig = pxDraw;
pxDraw = function () { pxDrawOrig(); const cv = $('#px-canvas'); const ctx = cv.getContext('2d'); const cell = cv.width / PX.n; if (PX.onion && PX.frames.length) { const prev = PX.frames[PX.frames.length - 1]; ctx.save(); ctx.globalAlpha = 0.35; for (let y = 0; y < PX.n; y++) for (let x = 0; x < PX.n; x++) { const c = prev[y * PX.n + x]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * cell, y * cell, cell, cell); } } ctx.restore(); } if (PX.selRect) { const r = PX.selRect; ctx.strokeStyle = '#2f7cf6'; ctx.lineWidth = 2; ctx.strokeRect(r.x * cell, r.y * cell, r.w * cell, r.h * cell); } };
function pxRenderTimeline() { const box = $('#px-timeline'); if (!box) return; box.innerHTML = ''; PX.frames.forEach((fr, i) => { const wrap = document.createElement('span'); wrap.className = 'fr'; const cv = document.createElement('canvas'); cv.width = PX.n; cv.height = PX.n; cv.style.width = '48px'; cv.style.height = '48px'; const cx = cv.getContext('2d'); fr.forEach((c, j) => { if (c) { cx.fillStyle = c; cx.fillRect(j % PX.n, Math.floor(j / PX.n), 1, 1); } }); cv.title = 'Frame ' + (i + 1) + ' — clique carrega no editor'; cv.addEventListener('click', () => { pxPushHistory(); PX.layers[0] = fr.slice(); PX.cells = PX.layers[PX.layer]; pxDraw(); toast('Frame ' + (i + 1) + ' carregado'); }); const del = document.createElement('button'); del.textContent = '×'; del.title = 'Apagar frame'; del.addEventListener('click', () => { PX.frames.splice(i, 1); pxRenderTimeline(); }); wrap.appendChild(cv); wrap.appendChild(del); box.appendChild(wrap); }); }
const pxFrameAddOrig = $('#px-frame-add');
$('#px-onion').addEventListener('click', () => { PX.onion = !PX.onion; toast(PX.onion ? 'Onion skin ligado (frame anterior a 35%)' : 'Onion skin desligado'); pxDraw(); });
$('#px-select').addEventListener('click', () => { PX.selectMode = !PX.selectMode; toast(PX.selectMode ? 'Modo seleção: arrasta para selecionar; Del apaga, Ctrl+C copia, Ctrl+V cola' : 'Modo seleção desligado'); });
$('#px-canvas').addEventListener('mousedown', (e) => { if (!PX.selectMode) return; const p0 = pxPos(e); PX.selStart = p0; PX.selRect = { x: p0.x, y: p0.y, w: 1, h: 1 }; pxDraw(); });
$('#px-canvas').addEventListener('mousemove', (e) => { if (!PX.selectMode || !PX.selStart) return; const p1 = pxPos(e); PX.selRect = { x: Math.min(PX.selStart.x, p1.x), y: Math.min(PX.selStart.y, p1.y), w: Math.abs(p1.x - PX.selStart.x) + 1, h: Math.abs(p1.y - PX.selStart.y) + 1 }; pxDraw(); });
addEventListener('keydown', (e) => { if ($('#px-editor').classList.contains('hidden') || !PX.selRect) return; const r = PX.selRect; if (e.key === 'Delete') { pxPushHistory(); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) PX.cells[y * PX.n + x] = null; pxDraw(); } if (e.key === 'c' && e.ctrlKey) { PX.clip = { w: r.w, h: r.h, cells: [] }; for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) PX.clip.cells.push(PX.cells[(r.y + y) * PX.n + r.x + x]); toast('Seleção copiada'); } if (e.key === 'v' && e.ctrlKey && PX.clip) { pxPushHistory(); for (let y = 0; y < PX.clip.h; y++) for (let x = 0; x < PX.clip.w; x++) { const tx = r.x + x, ty = r.y + y; if (tx < PX.n && ty < PX.n) PX.cells[ty * PX.n + tx] = PX.clip.cells[y * PX.clip.w + x]; } pxDraw(); toast('Colado'); } });
$('#px-tileset').addEventListener('click', async () => { if (!S.project) return; const src = await window.studio.pickFile(); if (!src) return; const r = await window.studio.fileCopyIn(S.project.path, src, 'assets'); const img = new Image(); img.onload = () => { const off = document.createElement('canvas'); off.width = img.naturalWidth; off.height = img.naturalHeight; off.getContext('2d').drawImage(img, 0, 0); PX.tileset = { img: off, tile: 16, cols: Math.floor(img.naturalWidth / 16), rows: Math.floor(img.naturalHeight / 16), file: r.to }; pxRenderTiles(); toast('Tileset carregado: ' + PX.tileset.cols + '×' + PX.tileset.rows + ' tiles de 16px — clique num tile e pinta com ele'); }; img.src = 'file:///' + (S.project.path + '/' + r.to).replace(/\\/g, '/'); });
function pxRenderTiles() { const box = $('#px-tiles'); box.innerHTML = ''; if (!PX.tileset) return; const T = PX.tileset; for (let ty = 0; ty < T.rows; ty++) for (let tx = 0; tx < T.cols; tx++) { const cv = document.createElement('canvas'); cv.width = T.tile; cv.height = T.tile; cv.style.width = '32px'; cv.style.height = '32px'; cv.getContext('2d').drawImage(T.img, tx * T.tile, ty * T.tile, T.tile, T.tile, 0, 0, T.tile, T.tile); cv.title = 'Tile ' + (ty * T.cols + tx); cv.addEventListener('click', () => { PX.stamp = { tx, ty }; toast('Tile ' + (ty * T.cols + tx) + ' selecionado — pinta no sprite com o lápis'); }); box.appendChild(cv); } }
const pxPaintOrig = pxPaint;
pxPaint = function (ev) { if (PX.stamp && PX.tileset && !PX.erase && ev.buttons !== 2) { const { x, y } = pxPos(ev); if (x < 0 || y < 0 || x >= PX.n || y >= PX.n) return; const T = PX.tileset; const data = T.img.getContext('2d').getImageData(PX.stamp.tx * T.tile, PX.stamp.ty * T.tile, T.tile, T.tile).data; const scale = PX.n >= T.tile ? 1 : PX.n / T.tile; const sz = Math.max(1, Math.round(T.tile * scale)); for (let j = 0; j < sz; j++) for (let i = 0; i < sz; i++) { const si = (Math.floor(j / scale) * T.tile + Math.floor(i / scale)) * 4; const a = data[si + 3]; if (a > 12) { const tx2 = x + i, ty2 = y + j; if (tx2 < PX.n && ty2 < PX.n) PX.cells[ty2 * PX.n + tx2] = 'rgba(' + data[si] + ',' + data[si + 1] + ',' + data[si + 2] + ',' + (a / 255) + ')'; } } pxDraw(); return; } pxPaintOrig(ev); };
$('#px-pack').addEventListener('click', async () => { if (!S.project) return; const base = ($('#px-name').value || 'sprite.png').replace(/\.png$/i, '').replace(/[\\/:*?"<>|]/g, ''); const manifest = { version: 1, generatedBy: 'MUSE STUDIO Game Studio', assets: [{ name: base, type: 'sprite', file: base + '.png', width: PX.n, height: PX.n, frames: Math.max(1, PX.frames.length) }] }; if (PX.tileset) manifest.assets.push({ name: 'tileset', type: 'tileset', file: PX.tileset.file, tileSize: PX.tileset.tile, cols: PX.tileset.cols, rows: PX.tileset.rows }); await window.studio.write(S.project.path, 'assets/manifest.json', JSON.stringify(manifest, null, 2)); toast('Pacote de assets: assets/manifest.json escrito (' + manifest.assets.length + ' assets)'); refreshTree(); });
/* mapa */
const MAP = { w: 16, h: 16, tile: -1, collisionMode: false, tiles: null, collision: null };
function mapReset() { MAP.tiles = new Array(MAP.w * MAP.h).fill(-1); MAP.collision = new Array(MAP.w * MAP.h).fill(0); }
mapReset();
function mapDraw() { const cv = $('#map-canvas'); const ctx = cv.getContext('2d'); const cell = cv.width / MAP.w; ctx.clearRect(0, 0, cv.width, cv.height); for (let y = 0; y < MAP.h; y++) for (let x = 0; x < MAP.w; x++) { const t = MAP.tiles[y * MAP.w + x]; if (t >= 0) { if (PX.tileset) { const T = PX.tileset; ctx.drawImage(T.img, (t % T.cols) * T.tile, Math.floor(t / T.cols) * T.tile, T.tile, T.tile, x * cell, y * cell, cell, cell); } else { ctx.fillStyle = PALETTE[t % PALETTE.length]; ctx.fillRect(x * cell, y * cell, cell, cell); } } if (MAP.collision[y * MAP.w + x]) { ctx.fillStyle = 'rgba(229,83,75,.45)'; ctx.fillRect(x * cell, y * cell, cell, cell); } ctx.strokeStyle = 'rgba(128,140,160,.25)'; ctx.strokeRect(x * cell, y * cell, cell, cell); } }
$('#px-map-open').addEventListener('click', () => { $('#map-editor').classList.remove('hidden'); mapDraw(); toast('Mapa 16×16 — escolha um tile no tileset (ou usa cores) e pinta; exporta map.json'); });
$('#map-close').addEventListener('click', () => $('#map-editor').classList.add('hidden'));
$('#map-mode').addEventListener('click', (e) => { MAP.collisionMode = !MAP.collisionMode; e.target.textContent = MAP.collisionMode ? 'Modo: colisão' : 'Modo: tiles'; });
$('#map-canvas').addEventListener('mousedown', (e) => { const cv = $('#map-canvas'); const r = cv.getBoundingClientRect(); const x = Math.floor((e.clientX - r.left) / r.width * MAP.w); const y = Math.floor((e.clientY - r.top) / r.height * MAP.h); if (x < 0 || y < 0 || x >= MAP.w || y >= MAP.h) return; if (MAP.collisionMode) MAP.collision[y * MAP.w + x] = MAP.collision[y * MAP.w + x] ? 0 : 1; else MAP.tiles[y * MAP.w + x] = PX.stamp && PX.tileset ? (PX.stamp.ty * PX.tileset.cols + PX.stamp.tx) : PALETTE.indexOf(PX.color) >= 0 ? PALETTE.indexOf(PX.color) : 0; mapDraw(); });
$('#map-export').addEventListener('click', async () => { if (!S.project) return; const map = { version: 1, width: MAP.w, height: MAP.h, tileSize: PX.tileset ? PX.tileset.tile : 16, tileset: PX.tileset ? PX.tileset.file : null, tiles: MAP.tiles, collision: MAP.collision }; await window.studio.write(S.project.path, 'assets/map.json', JSON.stringify(map, null, 2)); toast('Mapa exportado: assets/map.json (com camada de colisão)'); refreshTree(); });
/* ---------- Visual Intelligence 2.0: resolucoes e ciclo ---------- */
/* ---------- NEXUS 4.1: Centro — interfaces dedicadas (N8) ---------- */
let hubTab = 'inicio';
function openHub(tabName) { hubTab = tabName || hubTab; $('#hub').classList.remove('hidden'); $$('.hub-tabs button').forEach(b => b.classList.toggle('on', b.dataset.ht === hubTab)); renderHub(); }
function closeHub() { $('#hub').classList.add('hidden'); }
$('#btn-hub').addEventListener('click', () => openHub('inicio'));
$('#hub-close').addEventListener('click', closeHub);
$('#hub').addEventListener('click', (e) => { if (e.target === $('#hub')) closeHub(); });
$$('.hub-tabs button').forEach(b => b.addEventListener('click', () => openHub(b.dataset.ht)));
$('#btn-collapse').addEventListener('click', () => { if (document.body.classList.contains('narrow')) { document.body.classList.toggle('narrow-open'); return; } document.body.classList.toggle('side-collapsed'); fitPanesToViewport(); });
function hubCard(title, inner) { return '<div class="hub-card"><h4>' + esc(title) + '</h4>' + inner + '</div>'; }
async function renderHub() {
  const body = $('#hub-body'); if (!body) return;
  if (!S.project && hubTab !== 'inicio' && hubTab !== 'skills') { body.innerHTML = '<p class="muted">Abre um projeto para usar esta área (separador Início).</p>'; return; }
  if (hubTab === 'inicio') {
    const projects = await window.studio.projects();
    let html = '<div class="hub-row"><strong>Início inteligente</strong><span class="muted">Projetos, estado real e ações rápidas — tudo com dados da app, sem enfeites.</span></div><div class="hub-grid">';
    for (const pr of projects) { html += hubCard(pr.name, '<p class="muted">' + esc(pr.path) + '</p><div class="hub-row"><button data-open-proj="' + pr.id + '">Abrir</button></div>'); }
    html += '</div>';
    if (S.project) { const c = await window.studio.commandCenter(S.project.id); html += '<h3>Projeto atual</h3><div class="hub-grid">' + hubCard('Ponte', '<p>' + (c.bridge.alive ? 'Viva' : 'Sem batimento') + ' · tarefas ativas: ' + c.tasksActive + '</p>') + hubCard('Memória', '<p>' + c.memory.ativas + ' ativas · ' + c.memory.obsoletas + ' obsoletas · ' + c.memory.globais + ' globais</p>') + hubCard('Projeto', '<p>' + (c.analysis ? c.analysis.totalFiles + ' arquivos · ' + c.analysis.languages.join(', ') : 'n/d') + '</p>') + hubCard('Versões e capturas', '<p>' + c.checkpoints + ' checkpoints · ' + c.captures + ' capturas</p>') + '</div>'; }
    body.innerHTML = html;
    body.querySelectorAll('[data-open-proj]').forEach(b => b.addEventListener('click', async () => { const pr = (await window.studio.projects()).find(x => x.id === Number(b.dataset.openProj)); if (pr) { closeHub(); openProject(pr); } }));
    return;
  }
  if (hubTab === 'agentes') {
    const roles = await window.studio.teamsRoles(); const tasks = await window.studio.teamsList(S.project.id); const rep = await window.studio.teamsReport(S.project.id);
    let html = '<div class="hub-row"><input id="hub-goal" placeholder="Objetivo para o Autopilot 2.0…"><select id="hub-level"><option value="rapido">Rápido</option><option value="equilibrado" selected>Equilibrado</option><option value="profundo">Profundo</option><option value="maximo">Máximo</option></select><button id="hub-ap2" class="primary">Criar plano adaptativo</button><button id="hub-dispatch">Despachar prontas</button></div>';
    html += '<div class="hub-grid">' + roles.map(r => hubCard(r.name, '<p class="muted">' + esc(r.id) + (r.overridden ? ' · instruções personalizadas' : '') + '</p><p>' + esc((rep[r.id] ? rep[r.id].concluidas + '/' + rep[r.id].total + ' concluídas' : 'sem tarefas')) + '</p><button data-role-edit="' + esc(r.id) + '">Editar instrucoes</button>')).join('') + '</div>';
    html += '<div class="hub-row"><input id="hub-role-id" placeholder="id do novo papel (ex.: revisor-api)"><input id="hub-role-name" placeholder="Nome"><button id="hub-role-new">Criar papel personalizado</button></div>';
    html += '<h3>Tarefas (' + tasks.length + ')</h3>' + (tasks.slice(0, 30).map(t => '<p>#' + t.id + ' [' + esc(t.state) + '] (' + esc(t.role) + ') ' + esc(t.title) + (t.worktree ? ' · worktree' : '') + '</p>').join('') || '<p class="muted">Sem tarefas.</p>');
    body.innerHTML = html;
    $('#hub-ap2').addEventListener('click', async () => { const g = $('#hub-goal').value.trim(); if (!g) return; const r = await window.studio.autopilot2Create(S.project.id, g, $('#hub-level').value, 'build'); await window.studio.teamsDispatch(S.project.id); toast('Autopilot 2.0 #' + r.runId + ' criado e planeamento despachado'); renderHub(); });
    $('#hub-dispatch').addEventListener('click', async () => { const d = await window.studio.teamsDispatch(S.project.id); toast(d.length ? 'Despachadas ' + d.length : 'Nada pronto'); renderHub(); });
    body.querySelectorAll('[data-role-edit]').forEach(b => b.addEventListener('click', async () => { const r = roles.find(x => x.id === b.dataset.roleEdit); const v = await modal({ title: 'Instrucoes de ' + r.name, text: 'Instrucoes personalizadas deste papel (substituem as padrao nas tarefas da equipe).', input: { value: r.instructions || '', placeholder: 'ex.: revê apenas seguranca e lista riscos por gravidade' }, okLabel: 'Salvar' }); if (v == null) return; await window.studio.teamsRoleCreate(r.id, r.name, v); toast('Papel atualizado: ' + r.id); renderHub(); }));
    $('#hub-role-new').addEventListener('click', async () => { const id = $('#hub-role-id').value.trim(); const name = $('#hub-role-name').value.trim(); if (!id || !name) { toast('Preenche id e nome do papel'); return; } await window.studio.teamsRoleCreate(id, name, ''); toast('Papel criado: ' + id + ' — edita as instrucoes no cartao'); renderHub(); });
    return;
  }
  if (hubTab === 'memoria') {
    const mem = await window.studio.memoryList(S.project.id); const glob = await window.studio.memoryList(0); const h = await window.studio.memoryHealth(S.project.id);
    let html = '<div class="hub-row"><select id="hub-mem-kind"><option>objetivo</option><option>decisao</option><option>convencao</option><option>problema</option><option>solucao</option><option>tarefa</option><option>diario</option><option>nota</option></select><input id="hub-mem-title" placeholder="Título"><input id="hub-mem-body" placeholder="Conteúdo"><button id="hub-mem-add" class="primary">Adicionar</button></div>';
    html += '<p class="muted">Saúde: ' + h.ativas + ' ativas · ' + h.obsoletas + ' obsoletas · ' + h.globais + ' globais' + (h.titulosRepetidos.length ? ' · títulos repetidos: ' + esc(h.titulosRepetidos.join('; ')) : '') + '</p>';
    const row = (m, tag) => '<p>#' + m.id + ' [' + esc(m.kind) + ']' + tag + ' <strong>' + esc(m.title) + '</strong> — ' + esc(m.body) + ' <button data-obsolete="' + m.id + '">obsoleto</button></p>';
    html += '<h3>Do projeto</h3>' + (mem.map(m => row(m, '')).join('') || '<p class="muted">Vazia.</p>');
    html += '<h3>Global (todos os projetos)</h3>' + (glob.map(m => row(m, ' [global]')).join('') || '<p class="muted">Vazia.</p>');
    body.innerHTML = html;
    $('#hub-mem-add').addEventListener('click', async () => { await window.studio.memoryAdd(S.project.id, $('#hub-mem-kind').value, $('#hub-mem-title').value, $('#hub-mem-body').value); renderHub(); });
    body.querySelectorAll('[data-obsolete]').forEach(b => b.addEventListener('click', async () => { await window.studio.memoryObsolete(Number(b.dataset.obsolete)); renderHub(); }));
    return;
  }
  if (hubTab === 'skills') {
    const skills = await window.studio.skillsList();
    let html = '<div class="hub-grid">' + skills.map(sk => hubCard(sk.name, '<p class="muted">' + esc(sk.id) + ' · ' + esc(sk.category || 'geral') + ' · v' + esc(sk.version) + '</p><p>' + esc(sk.description) + '</p>' + (sk.dependencies && sk.dependencies.length ? '<p class="muted">Depende de: ' + esc(sk.dependencies.join(', ')) + '</p>' : '') + '<div class="hub-row"><button data-toggle-skill="' + esc(sk.id) + '">' + (sk.active ? 'Desativar' : 'Ativar') + '</button><button data-test-skill="' + esc(sk.id) + '">Validar/testar</button></div><p data-skill-result="' + esc(sk.id) + '"></p>')).join('') + '</div>';
    body.innerHTML = html;
    body.querySelectorAll('[data-toggle-skill]').forEach(b => b.addEventListener('click', async () => { await window.studio.skillsToggle(b.dataset.toggleSkill); renderHub(); }));
    body.querySelectorAll('[data-test-skill]').forEach(b => b.addEventListener('click', async () => { const r = await window.studio.skillsTest(b.dataset.testSkill); const el = body.querySelector('[data-skill-result="' + b.dataset.testSkill + '"]'); if (el) el.textContent = 'Manifesto: ' + (r.manifestOk ? 'OK' : r.problems.join('; ')) + ' · Autoteste: ' + (r.selftest.ran ? (r.selftest.ok ? 'OK' : 'FALHOU') : 'sem autoteste'); }));
    return;
  }
  if (hubTab === 'extensoes') {
    const exts = await window.studio.extList();
    let html = '<p class="muted">Extensoes sao pacotes de skills instalados neste PC. Instala a partir de um ZIP (.skill.zip exportado daqui ou montado a mao com um SKILL.md), exporta, remove para a Lixeira ou cria uma skill nova na Skill Factory. Ativar/desativar faz-se no separador Skills.</p>';
    html += '<div class="hub-row"><button id="ext-install-btn" class="primary">Instalar extensao (ZIP)…</button><input type="file" id="ext-install-file" accept=".zip" class="hidden"><span class="muted">A instalacao valida o manifesto e recusa IDs ja existentes.</span></div>';
    html += '<div class="hub-grid">' + exts.map(x => hubCard(x.name, '<p class="muted">' + esc(x.id) + ' · v' + esc(x.version) + ' · ' + esc(x.category) + ' · ' + esc(x.author || '') + (x.trusted ? ' · confiavel' : '') + '</p><p class="muted">' + (x.bytes / 1024).toFixed(1) + ' KB no disco</p><div class="hub-row"><button data-ext-export="' + esc(x.id) + '">Exportar ZIP</button><button data-ext-remove="' + esc(x.id) + '">Remover…</button></div><p data-ext-result="' + esc(x.id) + '"></p>')).join('') + '</div>';
    html += '<h3>Skill Factory — criar uma skill</h3><div class="form-grid"><label>Nome<input id="sf-name" placeholder="ex.: Revisor de contratos"></label><label>Categoria<input id="sf-cat" placeholder="geral"></label><label>Descricao<input id="sf-desc" placeholder="O que esta skill faz, numa frase"></label><label>Permissoes<input id="sf-perm" placeholder="nenhumas / leitura de arquivos / rede"></label></div><label style="display:block;margin-top:6px">Instrucoes da skill (Markdown)<textarea id="sf-body" rows="6" style="width:100%" placeholder="# Revisor de contratos&#10;&#10;Ao rever um contrato, verifica…"></textarea></label><div class="hub-row"><button id="sf-create" class="primary">Criar e validar skill</button><button id="sf-ask">Pedir a Muse para escrever esta skill</button></div><p data-sf-result></p>';
    body.innerHTML = html;
    $('#ext-install-btn').addEventListener('click', () => $('#ext-install-file').click());
    $('#ext-install-file').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const buf = await f.arrayBuffer(); let bin = ''; const bytes = new Uint8Array(buf); for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768)); const r = await window.studio.extInstallZip(btoa(bin)); toast('Extensao instalada: ' + r.id + ' (' + r.files + ' arquivos)'); notifyUser('sucesso', 'Extensao instalada', r.id, null); renderHub(); } catch (err) { toast('Instalacao falhou: ' + err.message); } e.target.value = ''; });
    body.querySelectorAll('[data-ext-export]').forEach(b => b.addEventListener('click', async () => { const r = await window.studio.extExport(b.dataset.extExport); const el = body.querySelector('[data-ext-result="' + b.dataset.extExport + '"]'); if (el) el.textContent = 'Exportada: ' + r.path + ' (' + (r.bytes / 1024).toFixed(1) + ' KB, ' + r.files + ' arquivos)'; }));
    body.querySelectorAll('[data-ext-remove]').forEach(b => b.addEventListener('click', async () => { const ok = await modal({ title: 'Remover extensao?', text: 'A pasta da skill "' + b.dataset.extRemove + '" vai para a Lixeira do Windows (recuperavel).', okLabel: 'Remover' }); if (!ok) return; await window.studio.extRemove(b.dataset.extRemove); toast('Extensao removida'); renderHub(); }));
    $('#sf-create').addEventListener('click', async () => { try { const r = await window.studio.extCreate({ name: $('#sf-name').value, description: $('#sf-desc').value, category: $('#sf-cat').value || 'geral', permissions: $('#sf-perm').value || 'nenhumas', body: $('#sf-body').value }); const el = body.querySelector('[data-sf-result]'); el.textContent = 'Skill criada: ' + r.id + ' · validacao: ' + (r.validation.ok ? 'OK' : (r.validation.problems || []).join('; ')); notifyUser('sucesso', 'Skill criada na Skill Factory', r.id, null); } catch (err) { toast('Skill Factory: ' + err.message); } });
    $('#sf-ask').addEventListener('click', () => { if (!S.project || !S.session) { toast('Abre um projeto e uma sessao primeiro'); return; } $('#chat-in').value = 'Escreve uma skill completa do MUSE STUDIO (arquivo SKILL.md com frontmatter name/description/version/category/permissions e instrucoes detalhadas) para: ' + ($('#sf-name').value || 'uma nova capacidade') + ' — ' + ($('#sf-desc').value || '') + '. Entrega o conteudo completo do SKILL.md para eu colar na Skill Factory (Centro > Extensoes).'; closeHub(); sendChat(); });
    return;
  }
  if (hubTab === 'automacoes') {
    const list = await window.studio.automationList(S.project.id);
    let html = '<p class="muted">Automações locais: só correm com a app aberta e a ponte ativa. Avaliação a cada 60 segundos.</p><div class="hub-row"><input id="hub-auto-name" placeholder="Nome"><select id="hub-auto-trig"><option value="intervalo">intervalo (min)</option><option value="ficheiro-alterado">arquivo alterado (rel)</option><option value="ao-abrir-projeto">ao abrir o projeto</option></select><input id="hub-auto-det" placeholder="detalhe do gatilho"><select id="hub-auto-act"><option value="checkpoint">checkpoint</option><option value="indexar">indexar</option><option value="comando">comando</option><option value="tarefa-claude">tarefa Muse</option></select><input id="hub-auto-actdet" placeholder="comando ou prompt"><button id="hub-auto-add" class="primary">Criar</button></div>';
    html += list.map(a => '<p>#' + a.id + ' [' + (a.enabled ? 'ativa' : 'inativa') + '] <strong>' + esc(a.name) + '</strong> — ' + esc(a.trigger_type) + ' → ' + esc(a.action_type) + ' <button data-auto-toggle="' + a.id + '">' + (a.enabled ? 'Desativar' : 'Ativar') + '</button> <button data-auto-del="' + a.id + '">Apagar</button></p>').join('') || '<p class="muted">Sem automações.</p>';
    body.innerHTML = html;
    $('#hub-auto-add').addEventListener('click', async () => { const trig = $('#hub-auto-trig').value; const det = $('#hub-auto-det').value; const act = $('#hub-auto-act').value; const actDet = $('#hub-auto-actdet').value; const trigCfg = trig === 'intervalo' ? { minutes: Number(det || 60) } : trig === 'ficheiro-alterado' ? { rel: det } : {}; const actCfg = act === 'comando' ? { cmd: actDet } : act === 'tarefa-claude' ? { prompt: actDet, mode: 'code' } : {}; try { await window.studio.automationCreate(S.project.id, { name: $('#hub-auto-name').value || 'Automação', triggerType: trig, triggerCfg: trigCfg, actionType: act, actionCfg: actCfg, maxPerDay: 10 }); renderHub(); } catch (e) { toast('Erro: ' + e.message); } });
    body.querySelectorAll('[data-auto-toggle]').forEach(b => b.addEventListener('click', async () => { const a = list.find(x => x.id === Number(b.dataset.autoToggle)); await window.studio.automationToggle(a.id, !a.enabled); renderHub(); }));
    body.querySelectorAll('[data-auto-del]').forEach(b => b.addEventListener('click', async () => { await window.studio.automationRemove(Number(b.dataset.autoDel)); renderHub(); }));
    return;
  }
  if (hubTab === 'testes') {
    const cmds = await window.studio.qualityDetect(S.project.id); const runs = await window.studio.qualityRuns(S.project.id); const bench = await window.studio.benchmarkInfo();
    let html = '<h3>Quality Lab</h3>' + (cmds.map(c => '<div class="hub-row"><code>' + esc(c.cmd) + '</code><button data-qrun="' + esc(c.cmd) + '">Correr</button></div>').join('') || '<p class="muted">Sem comandos de teste detetados.</p>');
    html += '<p data-qresult></p><h3>Execuções recentes</h3>' + (runs.slice(0, 8).map(r => '<p>' + (r.ok ? '✓' : '✗') + ' ' + esc(r.command) + ' — ' + (r.passed != null ? r.passed + ' passaram' : 'n/d') + (r.failed ? ', ' + r.failed + ' falharam' : '') + ' · ' + r.duration_ms + ' ms</p>').join('') || '<p class="muted">Sem execuções.</p>');
    html += '<h3>NEXUS Benchmark</h3>' + (bench.report.length ? bench.report.map(r => '<p>' + esc(r.config) + ': média ' + r.avgScore + ' pts (' + r.runs + ' execuções)</p>').join('') : '<p class="muted">Sem resultados ainda — benchmark interno de fluxos, não ranking de modelos.</p>');
    body.innerHTML = html;
    body.querySelectorAll('[data-qrun]').forEach(b => b.addEventListener('click', async () => { const el = body.querySelector('[data-qresult]'); el.textContent = 'A correr ' + b.dataset.qrun + '…'; const r = await window.studio.qualityRun(S.project.id, b.dataset.qrun); el.textContent = 'Resultado: ' + (r.run.ok ? 'OK' : 'FALHOU') + ' (exit ' + r.code + ')'; renderHub(); }));
    return;
  }
}
/* ---------- 5.0 A1: Home permanente, fechar projeto e barra de menus ---------- */
async function goHome() { if (typeof setActivity === 'function') setActivity('home');
  if (S.project) {
    let checks = null; try { checks = await window.studio.projectCloseChecks(S.project.id); } catch (e) {}
    const extra = checks ? ' Verificacoes: ' + checks.runningTasks + ' tarefa(s) Muse em curso (continuam na ponte); ' + (checks.gitDirty == null ? 'Git: nao e repositorio ou n/d' : 'Git: ' + checks.gitDirty + ' alteracao(oes) sem commit') + '; ' + checks.checkpoints + ' checkpoint(s); servidor de desenvolvimento ' + (checks.devServer ? 'ATIVO (continua a correr)' : 'inativo') + '.' : '';
    const dirty = S.tabs.filter(t => t.dirty);
    if (dirty.length) { const ok = await modal({ title: 'Fechar projeto?', text: 'Há ' + dirty.length + ' arquivo(s) com alterações não guardadas (' + dirty.map(t => t.rel).join(', ') + '). O texto fica salvo como rascunho recuperável; o arquivo em disco não muda. ' + extra + '', okLabel: 'Fechar mesmo assim', cancelLabel: 'Ficar no projeto' }); if (!ok) return; for (const t of dirty) persistUnsaved(t); }
  }
  disposeAllTabModels(); S.project = null; S.session = null; S.sessions = []; S.tabs = []; S.active = null;
  $('#view-app').classList.add('hidden'); $('#view-welcome').classList.remove('hidden');
  renderWelcome(); renderProjTabs();
}
$('#btn-home').addEventListener('click', goHome);
let homeCtlBound = false;
function bindHomeControls() { if (homeCtlBound) return; homeCtlBound = true;
  let deb = null; $('#home-search').addEventListener('input', (e) => { clearTimeout(deb); deb = setTimeout(() => { homeState.q = e.target.value; renderWelcome(); }, 250); });
  $('#home-sort').addEventListener('change', (e) => { homeState.sort = e.target.value; renderWelcome(); });
  const ajudaItem = (id) => { const m = MENUS.find(x => x.label === 'Ajuda'); const it = m && m.items.find(i => i.id === id); if (it) it.fn(); };
  $('#btn-w-tour').addEventListener('click', () => startTour());
  $('#btn-w-keys').addEventListener('click', () => ajudaItem('h-keys'));
  $('#btn-w-manual').addEventListener('click', () => ajudaItem('h-manual'));
  $('#btn-w-center').addEventListener('click', () => openHub('inicio'));
  $('#home-view').addEventListener('click', (e) => { homeState.grid = !homeState.grid; e.target.textContent = homeState.grid ? 'Grade' : 'Lista'; renderWelcome(); });
  $('#btn-new-proj').addEventListener('click', () => openCreator());
}
bindHomeControls();
async function formatCurrent() { const t = tab(); if (!t || !t.model) { toast('Sem arquivo aberto'); return; } const r = await window.studio.editorFormat(t.rel, t.model.getValue()); if (r.error) { toast('Não formatado: ' + r.error); return; } if (r.text !== t.model.getValue()) { t.model.setValue(r.text); t.dirty = true; renderTabs(); } toast('Formatado (' + r.formatter + ')'); }
const MENUS = [
  { label: 'Arquivo', items: [
    { id: 'new-proj', label: 'Novo projeto…', fn: () => openCreator() },
    { id: 'new-window', label: 'Nova janela', fn: async () => { await window.studio.newWindow(); } },
    { id: 'new-file', label: 'Novo arquivo', needs: 'project', fn: () => $('#btn-new-file').click() },
    { id: 'new-dir', label: 'Nova pasta', needs: 'project', fn: () => $('#btn-new-dir').click() },
    { sep: true },
    { id: 'open-folder', label: 'Abrir projeto/pasta…', fn: async () => { const p = await window.studio.projectAdd(); if (p) { renderWelcome(); openProject(p); } } },
    { id: 'import-git', label: 'Importar repositório Git…', fn: () => $('#btn-import-git').click() },
    { sep: true },
    { id: 'save', label: 'Salvar', sc: 'Ctrl+S', needs: 'tab', fn: () => saveTab(tab()) },
    { id: 'save-as', label: 'Salvar como…', needs: 'tab', fn: async () => { const t = tab(); if (!t) return; const v = await modal({ title: 'Salvar como', input: { value: t.rel }, okLabel: 'Salvar' }); if (!v) return; await window.studio.write(S.project.path, v, t.model.getValue()); toast('Salvo como ' + v); openFile(v); } },
    { id: 'save-all', label: 'Salvar todos', needs: 'project', fn: async () => { for (const t of S.tabs) if (t.dirty) await saveTab(t); toast('Tudo salvo'); } },
    { sep: true },
    { id: 'close-tab', label: 'Fechar arquivo', needs: 'tab', fn: () => closeTab(S.active) },
    { id: 'close-all-tabs', label: 'Fechar todos os arquivos', needs: 'project', fn: () => { [...S.tabs].forEach(t => closeTab(t.rel)); } },
    { sep: true },
    { id: 'home', label: 'Voltar à Home', fn: goHome },
    { id: 'close-proj', label: 'Fechar projeto', needs: 'project', fn: goHome },
    { sep: true },
    { id: 'settings', label: 'Configurações', fn: () => $('#btn-settings').click() },
    { id: 'quit', label: 'Sair', fn: async () => { await window.studio.appQuit(); } } ] },
  { label: 'Editar', items: [
    { id: 'undo', label: 'Desfazer', sc: 'Ctrl+Z', fn: () => { if (window.__ed) window.__ed.trigger('menu', 'undo'); } },
    { id: 'redo', label: 'Refazer', sc: 'Ctrl+Y', fn: () => { if (window.__ed) window.__ed.trigger('menu', 'redo'); } },
    { id: 'cut', label: 'Recortar', fn: () => document.execCommand('cut') },
    { id: 'copy', label: 'Copiar', fn: () => document.execCommand('copy') },
    { id: 'paste', label: 'Colar', fn: () => document.execCommand('paste') },
    { id: 'selall', label: 'Selecionar tudo', fn: () => document.execCommand('selectAll') },
    { sep: true },
    { id: 'find', label: 'Localizar', sc: 'Ctrl+F', needs: 'tab', fn: () => { if (window.__ed) window.__ed.getAction('actions.find').run(); } },
    { id: 'replace', label: 'Substituir', sc: 'Ctrl+H', needs: 'tab', fn: () => { if (window.__ed) window.__ed.getAction('editor.action.startFindReplaceAction').run(); } },
    { id: 'find-files', label: 'Localizar em arquivos', needs: 'project', fn: () => { $$('.ltabs button').find(b => b.dataset.lt === 'search').click(); $('#search-in').focus(); } },
    { id: 'format', label: 'Formatar código', needs: 'tab', fn: formatCurrent } ] },
  { label: 'Exibir', items: [
    { id: 'v-home', label: 'Home', fn: goHome },
    { id: 'v-files', label: 'Explorador', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'files').click() },
    { id: 'v-search', label: 'Pesquisa', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'search').click() },
    { id: 'v-sessions', label: 'Sessões do agente', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'sessions').click() },
    { id: 'v-cps', label: 'Versões', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'cps').click() },
    { sep: true },
    { id: 'v-editor', label: 'Editor (modo IDE)', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'ide').click() },
    { id: 'v-chat', label: 'Chat (modo Agente)', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'agente').click() },
    { id: 'v-preview', label: 'Preview', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'preview').click() },
    { id: 'v-game', label: 'Game Studio', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'game').click() },
    { id: 'v-focus', label: 'Modo foco', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'foco').click() },
    { sep: true },
    { id: 'v-tasks', label: 'Centro de tarefas', fn: () => openTaskCenter() },
    { id: 'v-palette', label: 'Paleta de comandos', sc: 'Ctrl+K', fn: () => openPalette(false) },
    { id: 'v-center', label: 'Centro de ferramentas', sc: 'Ctrl+J', fn: () => openHub('inicio') },
    { sep: true },
    { id: 'v-sidebar', label: 'Alternar barra lateral', fn: () => $('#btn-collapse').click() },
    { id: 'v-bottom', label: 'Alternar painel inferior', needs: 'project', fn: () => { const b = $('#bottom'); b.style.display = b.style.display === 'none' ? '' : 'none'; } },
    { id: 'v-layout-reset', label: 'Restaurar layout', needs: 'project', fn: () => { $$('#layout-modes button').find(b => b.dataset.lm === 'ide').click(); $('#left').style.width = '272px'; const r = $('#right'); if (r) r.style.width = '360px'; toast('Layout restaurado'); } },
    { id: 'v-full', label: 'Tela cheia', sc: 'F11', fn: () => { if (window.studio.toggleFullscreen) window.studio.toggleFullscreen(); } } ] },
  { label: 'Projeto', items: [
    { id: 'p-info', label: 'Informações e configurações do projeto', needs: 'project', fn: () => openHub('inicio') },
    { id: 'p-build', label: 'Executar e compilar (Build & Release)…', needs: 'project', fn: () => openXCenter('build') },
    { id: 'p-test', label: 'Testar (Quality Lab)', needs: 'project', fn: () => openHub('testes') },
    { sep: true },
    { id: 'p-cp', label: 'Criar checkpoint', needs: 'project', fn: async () => { const label = await modal({ title: 'Novo checkpoint', input: { placeholder: 'Motivo (ex.: antes da refatoração)' }, okLabel: 'Criar' }); if (label == null) return; const cp = await window.studio.checkpointCreate(S.project.id, S.project.path, label || 'manual'); toast('Checkpoint criado: ' + (cp.id || '')); } },
    { id: 'p-cps', label: 'Versões / restaurar checkpoint', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'cps').click() },
    { id: 'p-tm', label: 'Time Machine', needs: 'project', fn: () => openTimeMachine() },
    { sep: true },
    { id: 'p-reveal', label: 'Abrir no Explorer', needs: 'project', fn: () => window.studio.reveal(S.project.path, '.') },
    { id: 'p-term', label: 'Abrir terminal na pasta', needs: 'project', fn: () => { $$('.btabs button').find(b => b.dataset.bt === 'terminal').click(); newTerm(); } },
    { sep: true },
    { id: 'p-rename', label: 'Renomear projeto', needs: 'project', fn: async () => { const v = await modal({ title: 'Renomear projeto', input: { value: S.project.name }, okLabel: 'Renomear' }); if (v) { await window.studio.projectMeta(S.project.id, { name: v }); S.project.name = v; renderProjTabs(); toast('Projeto renomeado'); } } },
    { id: 'p-archive', label: 'Arquivar projeto', needs: 'project', fn: async () => { await window.studio.projectMeta(S.project.id, { archived: true }); toast('Projeto arquivado (arquivos intactos)'); goHome(); } },
    { id: 'p-remove', label: 'Remover dos recentes', needs: 'project', fn: async () => { const ok = await modal({ title: 'Remover dos recentes?', text: 'Os arquivos em ' + S.project.path + ' NÃO são apagados.', okLabel: 'Remover' }); if (ok) { await window.studio.projectRemove(S.project.id); goHome(); } } },
    { id: 'p-close', label: 'Fechar projeto', needs: 'project', fn: goHome } ] },
  { label: 'Agentes', items: [
    { id: 'a-new', label: 'Nova sessão Muse', needs: 'project', fn: () => $('#btn-new-session').click() },
    { id: 'a-sessions', label: 'Sessões', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'sessions').click() },
    { id: 'a-center', label: 'Equipes e Autopilot', fn: () => openHub('agentes') },
    { sep: true },
    { id: 'a-taskcenter', label: 'Centro de tarefas', fn: () => openTaskCenter() },
    { id: 'a-tasks', label: 'Tarefas no painel', needs: 'project', fn: () => $$('.btabs button').find(b => b.dataset.bt === 'tasks').click() },
    { id: 'a-timeline', label: 'Histórico de execução', needs: 'project', fn: () => $$('.btabs button').find(b => b.dataset.bt === 'timeline').click() } ] },
  { label: 'Terminal', items: [
    { id: 'term-new', label: 'Novo terminal', needs: 'project', fn: () => { $$('.btabs button').find(b => b.dataset.bt === 'terminal').click(); newTerm(); } },
    { id: 'term-focus', label: 'Executar comando…', needs: 'project', fn: () => { $$('.btabs button').find(b => b.dataset.bt === 'terminal').click(); $('#term-in').focus(); } },
    { id: 'term-clear', label: 'Limpar terminal', needs: 'project', fn: () => { const o = $('#term-out'); if (o) o.textContent = ''; } },
    { sep: true },
    { id: 'term-toggle', label: 'Alternar painel inferior', needs: 'project', fn: () => { const b = $('#bottom'); b.style.display = b.style.display === 'none' ? '' : 'none'; } } ] },
  { label: 'Ferramentas', items: [
    { id: 't-game', label: 'Game Studio', needs: 'project', fn: () => $$('#layout-modes button').find(b => b.dataset.lm === 'game').click() },
    { id: 't-skills', label: 'Skill Engine', fn: () => openHub('skills') },
    { id: 't-ext', label: 'Extensões', fn: () => openHub('extensoes') },
    { id: 't-memory', label: 'Memory Engine', fn: () => openHub('memoria') },
    { id: 't-autom', label: 'Automation Studio', fn: () => openHub('automacoes') },
    { id: 't-quality', label: 'Quality Lab e Benchmark', fn: () => openHub('testes') },
    { id: 't-tools', label: 'Central de ferramentas', needs: 'project', fn: () => $$('.ltabs button').find(b => b.dataset.lt === 'tools').click() },
    { sep: true },
    { id: 't-diag', label: 'Diagnóstico da ponte', fn: () => $('#btn-diag').click() },
    { id: 't-diagcenter', label: 'Diagnóstico do sistema', fn: () => openHub('inicio') } ] },
  { label: 'Exportar', items: [
    { id: 'x-center', label: 'Export Center…', fn: () => openXCenter('export') },
    { id: 'x-build', label: 'Build & Release Center…', fn: () => openXCenter('build') },
    { sep: true },
    { id: 'x-zip', label: 'Exportar projeto em ZIP', needs: 'project', fn: async () => { const r = await doExportZip('completo'); if (r) toast('ZIP exportado: ' + r.files + ' arquivos'); } },
    { id: 'x-code', label: 'Exportar somente código-fonte', needs: 'project', fn: async () => { const r = await doExportZip('codigo'); if (r) toast('ZIP de código exportado'); } },
    { id: 'x-assets', label: 'Exportar assets', needs: 'project', fn: async () => { const r = await window.studio.exportAssets(S.project.id); if (r) toast('Assets exportados: ' + r.files); } },
    { id: 'x-conv', label: 'Exportar conversas (Markdown)', needs: 'project', fn: async () => { const r = await window.studio.exportConversation(S.project.id, null, 'md'); if (r) toast('Conversas exportadas: ' + r.messages + ' mensagens'); } } ] },
  { label: 'Ajuda', items: [
    { id: 'h-about', label: 'Sobre o Muse Studio V', fn: async () => { const i = await window.studio.appInfo(); await modal({ title: 'Muse Studio V', text: 'Develop without limits.\n\nVersão técnica ' + i.version + ' · Electron ' + i.electron + ' · Node ' + i.node + ' · ' + i.platform + '\nArranque interno da última sessão: ' + (i.startupMs ? i.startupMs + ' ms' : 'n/d') + '\n\nToda a inferência corre na sua conta Muse, via ponte oficial (Gadget SDK). Sem APIs pagas nem modelos de terceiros. Executável não assinado digitalmente.', okLabel: 'Fechar' }); } },
    { id: 'h-tour', label: 'Guia de boas-vindas', fn: () => startTour() },
    { id: 'h-keys', label: 'Atalhos de teclado', fn: async () => { await modal({ title: 'Atalhos', text: 'Ctrl+K paleta de comandos · Ctrl+P arquivo rápido · Ctrl+J Centro · Ctrl+S salvar · Ctrl+F localizar · Ctrl+H substituir · Ctrl+` terminal · F11 tela cheia · Alt+letra abre menus\nNo editor (Monaco): Ctrl+/ comentar · Ctrl+D proxima ocorrencia · Alt+setas mover linha · Shift+Alt+setas duplicar · Ctrl+Shift+U MAIUSCULAS · Ctrl+U minusculas · Alt+J juntar linhas · Ctrl+Shift+D duplicar linha · F1 comandos do editor', okLabel: 'Fechar' }); } },
    { id: 'h-manual', label: 'Manual rápido', fn: async () => { await modal({ title: 'Manual rápido', text: '1) Abra ou crie um projeto na Home. 2) Converse com a Muse no chat (os modos mudam o comportamento). 3) Edite no Monaco; diagnósticos aparecem ao salvar. 4) Equipes e Autopilot no Centro > Agentes. 5) Exportações e builds no menu Exportar. 6) Volte à Home pelo botão Início, sem fechar o aplicativo. Manual completo no kit de instalação.', okLabel: 'Fechar' }); } },
    { id: 'h-bridge', label: 'Diagnóstico da ponte', fn: () => $('#btn-diag').click() } ] }
];

function menuEnabled(it) { if (!it.needs) return true; if (it.needs === 'project') return !!S.project; if (it.needs === 'tab') return !!(S.project && tab()); return true; }
function buildMenus() {
  const bar = $('#menubar'); if (!bar) return; bar.innerHTML = '';
  for (const m of MENUS) {
    const root = document.createElement('div'); root.className = 'menu-root';
    const btn = document.createElement('button'); btn.textContent = t(m.label); btn.setAttribute('aria-haspopup', 'true');
    const drop = document.createElement('div'); drop.className = 'menu-drop';
    for (const it of m.items) {
      if (it.sep) { const s = document.createElement('div'); s.className = 'menu-sep'; drop.appendChild(s); continue; }
      const b = document.createElement('button'); b.className = 'menu-item'; b.innerHTML = '<span>' + esc(t(it.label)) + '</span>' + (it.sc ? '<span class="sc">' + esc(it.sc) + '</span>' : '');
      b.addEventListener('click', () => { closeMenus(); if (menuEnabled(it)) it.fn(); });
      b.dataset.mid = it.id; drop.appendChild(b);
    }
    btn.addEventListener('click', () => { const was = root.classList.contains('open'); closeMenus(); if (!was) { root.classList.add('open'); drop.querySelectorAll('.menu-item').forEach(b => { const it = m.items.find(x => x.id === b.dataset.mid); if (it) b.disabled = !menuEnabled(it); }); } });
    root.appendChild(btn); root.appendChild(drop); bar.appendChild(root);
  }
}
function closeMenus() { $$('.menu-root.open').forEach(r => r.classList.remove('open')); }
document.addEventListener('click', (e) => { if (!e.target.closest('#menubar')) closeMenus(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); if (e.altKey) { const idx = ['a', 'e', 'x', 'p', 'g', 'f', 'o', 'j'].indexOf(e.key.toLowerCase()); const roots = $$('.menu-root>button'); if (idx >= 0 && roots[idx]) { e.preventDefault(); roots[idx].click(); } } });
/* ---------- V2: Activity Bar e barra de status ---------- */
function syncActivityBar(lt) { const map = { files: 'files', search: 'search', sessions: 'agent', cps: 'git' }; const key = map[lt]; if (!key) return; $$('#activitybar button[data-act]').forEach(b => b.classList.toggle('on', b.dataset.act === key)); }
function setActivity(key) { $$('#activitybar button[data-act]').forEach(b => b.classList.toggle('on', b.dataset.act === key)); }
$$('#activitybar button[data-act]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.act;
  if (k === 'home') { setActivity('home'); goHome(); return; }
  if (k === 'settings') { $('#btn-settings').click(); return; }
  if (k === 'help') { const mb = [...$$('#menubar .menu-name, #menubar button')].find(x => x.textContent.trim() === t('Ajuda')); if (mb) mb.click(); return; }
  if (!S.project) { toast('Abra um projeto primeiro'); return; }
  if (k === 'files' || k === 'search' || k === 'git' || k === 'agent') { const lt = { files: 'files', search: 'search', git: 'cps', agent: 'sessions' }[k]; const lb = $$('.ltabs button').find(x => x.dataset.lt === lt); if (lb) lb.click(); const l = $('#left'); if (l && l.style.display === 'none') $('#btn-collapse').click(); if (document.body.classList.contains('narrow')) document.body.classList.add('narrow-open'); setActivity(k); return; }
  setActivity(k);
  if (k === 'teams') openHub('agentes'); else if (k === 'skills') openHub('skills'); else if (k === 'auto') openHub('automacoes'); else if (k === 'tests') openHub('testes'); else if (k === 'game') { const gb = $$('#layout-modes button').find(x => x.dataset.lm === 'game'); if (gb) gb.click(); }
}));
buildMenus();
/* ---------- 5.0 A2: Project Creator + importar Git ---------- */
let creatorTpl = 'site-html';
async function openCreator() {
  $('#creator').classList.remove('hidden');
  const list = await window.studio.templatesList();
  const box = $('#cr-templates'); box.innerHTML = '';
  for (const t of list) { const d = document.createElement('div'); d.className = 'cr-tpl' + (t.id === creatorTpl ? ' on' : ''); d.innerHTML = '<h4>' + esc(t.name) + '</h4><p class="muted">' + esc(t.desc) + '</p>'; d.addEventListener('click', () => { creatorTpl = t.id; $('#cr-template').value = t.name; box.querySelectorAll('.cr-tpl').forEach(x => x.classList.remove('on')); d.classList.add('on'); }); if (t.id === creatorTpl) $('#cr-template').value = t.name; box.appendChild(d); }
}
function closeCreator() { $('#creator').classList.add('hidden'); }
$('#cr-close').addEventListener('click', closeCreator);
$('#cr-claude').addEventListener('change', (e) => { $('#cr-idea-wrap').classList.toggle('hidden', !e.target.checked); });
$('#cr-create').addEventListener('click', async () => {
  const name = $('#cr-name').value.trim(); if (!name) { toast('Dá um nome ao projeto'); return; }
  try {
    const r = await window.studio.projectCreateTemplate({ name, templateId: creatorTpl, description: $('#cr-desc').value, instructions: $('#cr-instructions').value, git: $('#cr-git').checked });
    if (!r) { toast('Criação cancelada'); return; }
    closeCreator(); toast('Projeto criado: ' + r.files.length + ' arquivos' + (r.git && r.git.git ? ' · Git iniciado' : '') + (r.sanitizedFrom ? ' · Nome ajustado: "' + r.sanitizedFrom + '" → "' + r.project.name + '" (caracteres invalidos substituidos)' : ''));
    const withClaude = $('#cr-claude').checked; const idea = $('#cr-idea').value.trim();
    await openProject(r.project);
    const mode = $('#cr-mode').value; const sel = $('#chat-mode'); if (sel) sel.value = mode;
    if (withClaude && idea) { $('#chat-in').value = 'Projeto novo criado a partir de um modelo. A minha ideia: ' + idea + '\n\nPlaneia e implementa a primeira versao funcional, por etapas verificaveis, usando a estrutura existente.'; setTimeout(() => sendChat(), 800); }
  } catch (e) { toast('Criação falhou: ' + e.message); }
});
$('#btn-import-git').addEventListener('click', async () => { const url = await modal({ title: 'Importar repositório Git', input: { placeholder: 'https://github.com/usuário/repo.git' }, okLabel: 'Clonar' }); if (!url) return; toast('A clonar (escolha a pasta pai)…'); try { const r = await window.studio.projectImportGit(url); if (r) { toast('Repositório importado: ' + r.project.name); renderWelcome(); openProject(r.project); } } catch (e) { toast('Importação falhou: ' + e.message); } });
/* ---------- 5.0 A3: Export Center + Build & Release ---------- */
async function openXCenter(tab) {
  if (!S.project) { toast('Abre um projeto primeiro'); return; }
  $('#xcenter').classList.remove('hidden');
  $$('#xcenter [data-xt]').forEach(b => b.classList.toggle('on', b.dataset.xt === (tab || 'export')));
  $('#xt-export').classList.toggle('hidden', (tab || 'export') !== 'export');
  $('#xt-build').classList.toggle('hidden', (tab || 'export') !== 'build');
  $('#x-proj').textContent = S.project.name;
  renderXHistory(); renderBuildPanel();
}
function closeXCenter() { $('#xcenter').classList.add('hidden'); }
$$('#xcenter [data-xt]').forEach(b => b.addEventListener('click', () => openXCenter(b.dataset.xt)));
$('#x-close').addEventListener('click', closeXCenter);
async function doExportZip(scope) {
  const p = await window.studio.exportPreview(S.project.id, scope);
  if (p.warnings && p.warnings.length) {
    const lista = p.warnings.slice(0, 8).map(w => w.rel + ' — ' + w.findings.map(f => f.kind + ' (linha ' + f.line + ')').join(', ')).join('\n');
    const okd = await modal({ title: 'Possiveis segredos na exportacao', text: 'Foram detetados possiveis segredos em ' + p.warnings.length + ' arquivo(s):\n' + lista + '\n\nExportar mesmo assim? Os valores nunca sao mostrados nem gravados.', okLabel: 'Exportar mesmo assim' });
    if (!okd) { toast('Exportacao cancelada'); return null; }
    return window.studio.exportZip(S.project.id, scope, true);
  }
  return window.studio.exportZip(S.project.id, scope, false);
}
$('#x-preview-btn').addEventListener('click', async () => { const p = await window.studio.exportPreview(S.project.id, $('#x-scope').value); $('#x-preview').innerHTML = p.files + ' arquivos · ' + (p.bytes / 1024).toFixed(1) + ' KB' + (p.excluded.length ? ' · excluidos: ' + p.excluded.slice(0, 6).map(e => esc(e.rel) + ' (' + esc(e.reason) + ')').join(', ') + (p.excluded.length > 6 ? '…' : '') : '') + (p.warnings && p.warnings.length ? ' · AVISO: possiveis segredos em ' + p.warnings.map(w => esc(w.rel)).join(', ') : ''); });
$('#x-zip').addEventListener('click', async () => { try { const r = await doExportZip($('#x-scope').value); if (r) { toast('ZIP exportado: ' + r.files + ' arquivos, ' + (r.zipBytes / 1024).toFixed(1) + ' KB'); if (typeof notifyUser === 'function') notifyUser('sucesso', 'Exportacao concluida', r.files + ' arquivos em ' + r.zip, S.project.id); renderXHistory(); } } catch (e) { toast('Exportacao falhou: ' + e.message); } });
$('#x-assets').addEventListener('click', async () => { try { const r = await window.studio.exportAssets(S.project.id); if (r) { toast('Assets exportados: ' + r.files + ' arquivos'); renderXHistory(); } } catch (e) { toast('Assets: ' + e.message); } });
$('#x-conv').addEventListener('click', async () => { try { const all = $('#x-conv-scope').value === 'all'; const r = await window.studio.exportConversation(S.project.id, all ? null : (S.session ? S.session.id : null), $('#x-conv-fmt').value); if (r) { toast('Conversa exportada: ' + r.messages + ' mensagens'); renderXHistory(); } } catch (e) { toast('Conversa: ' + e.message); } });
async function renderXHistory() { const h = await window.studio.exportsHistory(); $('#x-history').innerHTML = h.length ? '<table><tr><th>Data</th><th>Tipo</th><th>Destino</th><th>Tamanho</th><th>Estado</th><th></th></tr>' + h.slice(0, 15).map(e => '<tr><td>' + esc(String(e.created_at).slice(0, 16)) + '</td><td>' + esc(e.kind) + '</td><td>' + esc(e.dest) + '</td><td>' + (e.size ? (e.size / 1024).toFixed(1) + ' KB' : '—') + '</td><td>' + (e.ok ? 'OK' : 'ERRO: ' + esc(e.error)) + '</td><td><button data-reveal="' + esc(e.dest) + '">Abrir pasta</button></td></tr>').join('') + '</table>' : '<p class="muted">Sem exportacoes ainda.</p>'; $$('#x-history [data-reveal]').forEach(b => b.addEventListener('click', () => window.studio.exportReveal(b.dataset.reveal))); }
async function renderBuildPanel() { if (!S.project) return; const det = await window.studio.buildsDetect(S.project.id); $('#b-tech').textContent = [det.tech.pkg, det.tech.cs ? 'C#' : '', det.tech.python ? 'Python' : '', det.tech.html ? 'HTML' : '', det.tech.godot ? 'Godot' : ''].filter(Boolean).join(' · ') || 'nao detetada'; $('#b-options').innerHTML = det.options.length ? det.options.map(o => '<p><button data-build="' + o.id + '">Executar</button> ' + esc(o.label) + '</p>').join('') : '<p class="muted">Sem opcoes de build detetadas para este projeto.</p>'; $$('#b-options [data-build]').forEach(b => b.addEventListener('click', async () => { $('#b-log').textContent = 'A executar ' + b.dataset.build + '…'; try { const r = await window.studio.buildsRun(S.project.id, b.dataset.build, {}); if (typeof notifyUser === 'function') notifyUser(r.code === 0 ? 'sucesso' : 'erro', 'Build: ' + r.label, 'Codigo ' + r.code + (r.artifact ? ' · ' + r.artifact : ''), S.project.id); $('#b-log').textContent = r.label + '\nCodigo de saida: ' + r.code + ' · ' + r.ms + ' ms' + (r.artifact ? '\nArtefacto VALIDADO: ' + r.artifact + ' (' + r.size + ' bytes)' : '') + '\n' + r.out; renderBuildPanel(); } catch (e) { $('#b-log').textContent = 'Build falhou: ' + e.message; } })); const h = await window.studio.buildsHistory(); $('#b-history').innerHTML = h.length ? '<table><tr><th>Data</th><th>Build</th><th>Codigo</th><th>Artefacto</th></tr>' + h.slice(0, 10).map(x => '<tr><td>' + esc(String(x.created_at).slice(0, 16)) + '</td><td>' + esc(x.kind) + '</td><td>' + x.code + '</td><td>' + esc(x.artifact || '—') + '</td></tr>').join('') + '</table>' : '<p class="muted">Sem builds registados.</p>'; }
$$('#xt-build [data-bask]').forEach(b => b.addEventListener('click', () => { const prompts = { fix: 'Analisa os erros de compilacao/build mais recentes deste projeto e corrige-os, verificando no fim.', release: 'Prepara este projeto para uma versao de producao: verifica estrutura, configuracao e diz o que falta.', changelog: 'Gera um CHANGELOG.md a partir do historico Git e das alteracoes deste projeto.', security: 'Faz uma revisao de seguranca deste projeto: segredos expostos, dependencias e superficies de risco.', docs: 'Gera documentacao (README completo) para este projeto a partir do codigo real.' }; closeXCenter(); $('#chat-in').value = prompts[b.dataset.bask]; sendChat(); }));
COMMANDS.push({ label: 'Exportar: abrir Export Center', fn: () => openXCenter('export') }, { label: 'Exportar: abrir Build & Release Center', fn: () => openXCenter('build') }, { label: 'Exportar projeto em ZIP (completo)', fn: async () => { if (!S.project) { toast('Abre um projeto primeiro'); return; } const r = await doExportZip('completo'); if (r) toast('ZIP exportado: ' + r.files + ' arquivos'); } });
buildMenus();
/* ---------- 5.0 A4: Centro de Tarefas, tarefas longas, chat 3.0 ---------- */
let tcTimer = null;
async function openTaskCenter() { $('#taskcenter').classList.remove('hidden'); renderTaskCenter(); clearInterval(tcTimer); tcTimer = setInterval(() => { if (!$('#taskcenter').classList.contains('hidden')) renderTaskCenter(); }, 12000); }
function closeTaskCenter() { $('#taskcenter').classList.add('hidden'); clearInterval(tcTimer); }
$('#tc-close').addEventListener('click', closeTaskCenter);
$('#tc-refresh').addEventListener('click', renderTaskCenter);
$('#tc-search').addEventListener('input', renderTaskCenter);
$('#tc-filter').addEventListener('change', renderTaskCenter);
async function renderTaskCenter() {
  const longs = await window.studio.longList();
  $('#lt-list').innerHTML = longs.length ? longs.slice(0, 12).map(t => '<div class="proj-card" style="cursor:default;margin-bottom:8px"><h4><span>' + esc(t.title) + '</span><span class="muted">' + esc(t.state) + '</span></h4><p class="muted">' + esc(t.projectName) + ' · etapa ' + Math.min(t.step_idx + 1, t.total) + ' de ' + t.total + '</p><div class="lt-bar"><i style="width:' + (t.total ? Math.round(100 * t.done / t.total) : 0) + '%"></i></div><div class="acts">' + (t.state === 'ativa' ? '<button data-lt-act="pausar" data-lt-id="' + t.id + '">Pausar</button>' : '') + (t.state === 'pausada' || t.state === 'bloqueada' ? '<button data-lt-act="retomar" data-lt-id="' + t.id + '">Retomar</button>' : '') + (['ativa', 'pausada', 'bloqueada'].includes(t.state) ? '<button data-lt-act="cancelar" data-lt-id="' + t.id + '">Cancelar</button>' : '') + '<button data-lt-open="' + t.project_id + '">Abrir projeto</button></div></div>').join('') : '<p class="muted">Sem tarefas longas ainda.</p>';
  $$('#lt-list [data-lt-act]').forEach(b => b.addEventListener('click', async () => { await window.studio.longControl(Number(b.dataset.ltId), b.dataset.ltAct); renderTaskCenter(); }));
  $$('#lt-list [data-lt-open]').forEach(b => b.addEventListener('click', async () => { const ps = await window.studio.projects(); const p = ps.find(x => x.id === Number(b.dataset.ltOpen)); if (p) { closeTaskCenter(); openProject(p); } }));
  const q = ($('#tc-search').value || '').toLowerCase(); const f = $('#tc-filter').value;
  const tasks = await window.studio.tasksGlobal();
  const rows = tasks.filter(t => (!f || t.state === f || (f === 'working' && ['working', 'sent'].includes(t.state))) && (!q || (String(t.prompt || '') + t.projectName + t.state).toLowerCase().includes(q)));
  $('#tc-list').innerHTML = rows.length ? '<table style="width:100%;border-collapse:collapse;font-size:12px">' + rows.slice(0, 40).map(t => '<tr style="border-bottom:1px solid var(--line,#2a2f3a)"><td style="padding:4px 6px">' + esc(t.projectName) + '</td><td style="padding:4px 6px">' + esc(t.state) + '</td><td style="padding:4px 6px">' + esc(String(t.prompt || '').slice(0, 70)) + '</td><td style="padding:4px 6px">' + esc(String(t.updatedAt || '').slice(0, 16)) + '</td><td style="padding:4px 6px">' + (t.projectId ? '<button data-tc-open="' + t.projectId + '">Abrir</button>' : '') + '</td></tr>').join('') + '</table>' : '<p class="muted">Sem tarefas correspondentes.</p>';
  $$('#tc-list [data-tc-open]').forEach(b => b.addEventListener('click', async () => { const ps = await window.studio.projects(); const p = ps.find(x => x.id === Number(b.dataset.tcOpen)); if (p) { closeTaskCenter(); openProject(p); } }));
}
$('#lt-create').addEventListener('click', async () => { if (!S.project || !S.session) { toast('Abre um projeto e uma sessao primeiro'); return; } const steps = $('#lt-steps').value.split('\n').map(x => x.trim()).filter(Boolean).map(x => ({ title: x, prompt: x })); if (!steps.length) { toast('Escreve pelo menos uma etapa'); return; } try { const t = await window.studio.longCreate(S.project.id, S.session.id, $('#lt-title').value || 'Tarefa longa', steps, Number($('#lt-attempts').value || 2)); toast('Tarefa longa criada (' + steps.length + ' etapas) — o motor arranca em segundos'); $('#lt-steps').value = ''; renderTaskCenter(); } catch (e) { toast('Tarefa longa: ' + e.message); } });
$('#btn-sess-folder').addEventListener('click', async () => { if (!S.session) return; const v = await modal({ title: 'Pasta da sessao', text: 'Agrupa esta sessao numa pasta da lista de sessoes. Vazio = sem pasta.', input: { value: S.session.folder || '', placeholder: 'ex.: Funcionalidades' }, okLabel: 'Mover' }); if (v == null) return; await window.studio.sessionFolder(S.session.id, v); loadSessions(); });
$('#btn-chat-full').addEventListener('click', () => { document.body.classList.toggle('chat-full'); toast(document.body.classList.contains('chat-full') ? 'Chat em tela inteira (painel lateral e inferior ocultos)' : 'Vista normal'); });
function renderSuggestions(box) { const sug = ['Explica a estrutura deste projeto e os arquivos principais', 'Cria uma lista de tarefas para melhorar este projeto, por prioridade', 'Revê a segurança e aponta riscos concretos', 'Escreve testes para a parte mais critica', 'Documenta como executar e testar este projeto']; const d = document.createElement('div'); d.className = 'sugg'; d.innerHTML = '<p class="muted" style="width:100%">Nova conversa — comeca com uma sugestao ou escreve o teu pedido:</p>' + sug.map(x => '<button>' + esc(x) + '</button>').join(''); d.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('#chat-in').value = b.textContent; $('#chat-in').focus(); })); box.appendChild(d); }
const SLASH = [
  { cmd: '/checkpoint', label: 'Criar checkpoint agora', fn: async () => { const cp = await window.studio.checkpointCreate(S.project.id, S.project.path, 'via /checkpoint'); toast('Checkpoint criado'); return ''; } },
  { cmd: '/testes', label: 'Abrir Quality Lab', fn: async () => { openHub('testes'); return ''; } },
  { cmd: '/exportar', label: 'Abrir Export Center', fn: async () => { openXCenter('export'); return ''; } },
  { cmd: '/tarefas', label: 'Abrir Centro de Tarefas', fn: async () => { openTaskCenter(); return ''; } },
  { cmd: '/resumo', label: 'Pedir um resumo do estado do projeto', fn: async () => 'Faz um resumo do estado atual deste projeto: o que existe, o que funciona, o que falta e os proximos passos.' },
  { cmd: '/revisao', label: 'Pedir revisao de seguranca', fn: async () => 'Faz uma revisao de seguranca completa deste projeto e lista os problemas por gravidade, com arquivos e linhas.' }
];
$('#chat-in').addEventListener('input', (e) => { const v = e.target.value; const pop = $('#slash-popup'); if (!v.startsWith('/') || v.includes(' ')) { pop.classList.add('hidden'); return; } const items = SLASH.filter(x => x.cmd.startsWith(v)); if (!items.length) { pop.classList.add('hidden'); return; } pop.innerHTML = items.map(x => '<button data-slash="' + x.cmd + '">' + x.cmd + ' — ' + x.label + '</button>').join(''); pop.classList.remove('hidden'); pop.querySelectorAll('[data-slash]').forEach(b => b.addEventListener('click', async () => { const it = SLASH.find(x => x.cmd === b.dataset.slash); pop.classList.add('hidden'); const rep = await it.fn(); $('#chat-in').value = rep || ''; $('#chat-in').focus(); })); });
COMMANDS.push({ label: 'Tarefas: abrir Centro de Tarefas global', fn: openTaskCenter }, { label: 'Tarefas: criar tarefa longa (motor por etapas)', fn: openTaskCenter });
MENUS.find(m => m.label === 'Agentes').items.push({ id: 'a-center-global', label: 'Centro de Tarefas global', fn: openTaskCenter });
buildMenus();
/* ---------- 5.0 A5: Editor 3.0, Explorador 3.0, Layouts ---------- */
S.pinned = new Set(); S.closedStack = []; S.showHidden = false; S.treeSort = 'nome';
function updateCrumbs() { const t = tab(); const box = $('#crumbs'); if (!box) return; if (!t) { box.innerHTML = S.project ? '<span class="muted">' + esc(S.project.name) + '</span>' : ''; return; } const parts = t.rel.split('/'); box.innerHTML = '<span class="muted">' + esc(S.project.name) + '</span>' + parts.map((p, i) => '<span class="sep">/</span><button data-crumb="' + i + '">' + esc(p) + '</button>').join(''); box.querySelectorAll('[data-crumb]').forEach(b => b.addEventListener('click', () => { const idx = Number(b.dataset.crumb); if (idx === parts.length - 1) return; const dir = parts.slice(0, idx + 1).join('/'); S.expanded.add(dir); renderTree(); toast('Pasta: ' + dir); })); }
const __renderTabsOrig = renderTabs;
renderTabs = function () { __renderTabsOrig(); updateCrumbs(); };
$('#file-tabs').addEventListener('contextmenu', (ev) => { const ft = ev.target.closest('.ftab'); if (!ft) return; ev.preventDefault(); const rel = ft.dataset.rel; const m = $('#ctx-menu'); m.innerHTML = ''; const item = (label, fn) => { const d = document.createElement('div'); d.className = 'ci'; d.innerHTML = '<span>' + label + '</span>'; d.addEventListener('click', async (e2) => { e2.stopPropagation(); hideCtx(); try { await fn(); } catch (err) { toast('Erro: ' + err.message); } }); m.appendChild(d); };
  item(S.pinned.has(rel) ? 'Desafixar aba' : 'Fixar aba', () => { S.pinned.has(rel) ? S.pinned.delete(rel) : S.pinned.add(rel); try { window.studio.settingsSet('pinned:' + S.project.id, JSON.stringify([...S.pinned])); } catch (e) {} renderTabs(); });
  item('Fechar aba', () => closeTab(rel, true));
  item('Fechar outras abas', () => { [...S.tabs].forEach(t => { if (t.rel !== rel && !S.pinned.has(t.rel)) closeTab(t.rel, true); }); });
  item('Fechar todas as abas', () => { [...S.tabs].forEach(t => { if (!S.pinned.has(t.rel)) closeTab(t.rel, true); }); });
  item('Restaurar aba fechada', () => { const last = (S.closedStack || []).pop(); if (last) openFile(last); else toast('Sem abas fechadas para restaurar'); });
  item('Copiar caminho', async () => { const st = await window.studio.fileStat(S.project.path, rel); await navigator.clipboard.writeText(st.abs); toast('Caminho copiado'); });
  m.classList.remove('hidden'); m.style.left = Math.min(ev.clientX, innerWidth - 240) + 'px'; m.style.top = Math.min(ev.clientY, innerHeight - 300) + 'px';
});
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); const last = (S.closedStack || []).pop(); if (last) openFile(last); } if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) { e.preventDefault(); editorZoom(1); } if ((e.ctrlKey || e.metaKey) && e.key === '-') { e.preventDefault(); editorZoom(-1); } if ((e.ctrlKey || e.metaKey) && e.key === '0') { e.preventDefault(); editorZoom(0); } });
let editorFontPx = Number(SET.fontsize) || 13;
function editorZoom(d) { editorFontPx = d === 0 ? 13 : Math.min(24, Math.max(9, editorFontPx + d)); if (window.__ed) window.__ed.updateOptions({ fontSize: editorFontPx }); if (window.__ed2) window.__ed2.updateOptions({ fontSize: editorFontPx }); try { window.studio.settingsSet('editor_font_size', String(editorFontPx)); } catch (e) {} toast('Fonte do editor: ' + editorFontPx + 'px'); }
function outlineOf(text, rel) { const out = []; const lines = text.split('\n'); const ext = (rel.split('.').pop() || '').toLowerCase(); lines.forEach((ln, i) => { let m = null; if (ext === 'py' || ext === 'gd') m = /^\s*(?:def|func|class)\s+(\w+)/.exec(ln); else if (ext === 'cs') m = /^\s*(?:public|private|protected|internal|static|\s)*(?:class|void|int|string|bool|async)\s+(\w+)\s*(?:\(|$)/.exec(ln) || /^\s*class\s+(\w+)/.exec(ln); else m = /^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)|^\s*(?:class|interface|type)\s+(\w+)|^\s*(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s*)?(?:\(|function)/.exec(ln); if (m) out.push({ name: m[1] || m[2] || m[3], line: i + 1 }); }); return out.slice(0, 200); }
$('#ctab-outline').addEventListener('click', () => { const t = tab(); const pop = $('#outline-popup'); if (!t) { toast('Sem arquivo aberto'); return; } const items = outlineOf(t.model ? t.model.getValue() : t.content, t.rel); pop.innerHTML = items.length ? items.map(o => '<button data-line="' + o.line + '"><span>' + esc(o.name) + '</span><span class="muted">:' + o.line + '</span></button>').join('') : '<p class="muted" style="padding:8px">Sem funcoes/classes detetadas neste arquivo.</p>'; pop.classList.remove('hidden'); pop.querySelectorAll('[data-line]').forEach(b => b.addEventListener('click', () => { const ln = Number(b.dataset.line); pop.classList.add('hidden'); if (window.__ed) { window.__ed.revealLineInCenter(ln); window.__ed.setPosition({ lineNumber: ln, column: 1 }); window.__ed.focus(); } })); });
document.addEventListener('click', (e) => { if (!e.target.closest('#outline-popup') && !e.target.closest('#ctab-outline')) $('#outline-popup').classList.add('hidden'); });
$('#btn-sort').addEventListener('click', (e) => { S.treeSort = S.treeSort === 'nome' ? 'tipo' : 'nome'; e.target.textContent = 'Ordenar: ' + S.treeSort; renderTree(); });
$('#btn-hidden').addEventListener('click', (e) => { S.showHidden = !S.showHidden; e.target.textContent = 'Ocultos: ' + (S.showHidden ? 'sim' : 'nao'); renderTree(); });
$('#btn-reveal-active').addEventListener('click', () => { const t = tab(); if (!t) { toast('Sem arquivo ativo'); return; } const parts = t.rel.split('/'); for (let i = 1; i < parts.length; i++) S.expanded.add(parts.slice(0, i).join('/')); renderTree(); const row = [...$('#tree').querySelectorAll('.trow')].find(r => r.textContent.includes(parts[parts.length - 1])); if (row) row.scrollIntoView({ block: 'center' }); });
(function addMonacoActions() { const iv = setInterval(() => { if (!window.__ed || !window.__monaco) return; clearInterval(iv); const saved = Number(localStorage.getItem('nexus-font') || 0); const acts = [ ['nexus.explain', 'Muse: Explicar codigo selecionado', 'Explica este codigo, linha a linha no que importa:'], ['nexus.fix', 'Muse: Corrigir trecho selecionado', 'Corrige este trecho de codigo e explica o que estava mal:'], ['nexus.refactor', 'Muse: Refatorar trecho selecionado', 'Refatora este trecho mantendo o comportamento:'], ['nexus.tests', 'Muse: Criar testes para o trecho', 'Cria testes para este codigo:'], ['nexus.docs', 'Muse: Documentar trecho selecionado', 'Documenta este codigo (comentarios e resumo):'], ['nexus.sec', 'Muse: Rever seguranca do trecho', 'Revê a seguranca deste trecho e lista riscos concretos:'] ]; for (const [id, label, prompt] of acts) { window.__ed.addAction({ id, label, contextMenuGroupId: '1_modification', contextMenuOrder: 1.5, run: (ed) => { const sel = ed.getSelection(); const text = sel ? ed.getModel().getValueInRange(sel) : ''; if (!text.trim()) { toast('Selecione codigo primeiro'); return; } const t = tab(); $('#chat-in').value = prompt + '\n\nFicheiro: ' + (t ? t.rel : '') + '\n```\n' + text.slice(0, 6000) + '\n```'; sendChat(); } }); }   const editActs = (ed) => { if (!ed || ed.__vActs) return; ed.__vActs = true; const M = window.__monaco;
    const transform = (upper) => (e2) => { const sel = e2.getSelection(); const model = e2.getModel(); if (!sel || sel.isEmpty()) return; const txt = model.getValueInRange(sel); e2.executeEdits('v-case', [{ range: sel, text: upper ? txt.toUpperCase() : txt.toLowerCase(), forceMoveMarkers: true }]); };
    ed.addAction({ id: 'v.uppercase', label: 'Transformar em MAIUSCULAS', keybindings: [M.KeyMod.CtrlCmd | M.KeyMod.Shift | M.KeyCode.KeyU], contextMenuGroupId: '1_modification', contextMenuOrder: 2.1, run: transform(true) });
    ed.addAction({ id: 'v.lowercase', label: 'Transformar em minusculas', keybindings: [M.KeyMod.CtrlCmd | M.KeyCode.KeyU], contextMenuGroupId: '1_modification', contextMenuOrder: 2.2, run: transform(false) });
    ed.addAction({ id: 'v.joinlines', label: 'Juntar linhas', keybindings: [M.KeyMod.Alt | M.KeyCode.KeyJ], contextMenuGroupId: '1_modification', contextMenuOrder: 2.3, run: (e2) => { const pos = e2.getPosition(); const model = e2.getModel(); if (!pos || pos.lineNumber >= model.getLineCount()) return; const cur = model.getLineContent(pos.lineNumber).replace(/\s+$/, ''); const next = model.getLineContent(pos.lineNumber + 1).trim(); const range = new M.Range(pos.lineNumber, 1, pos.lineNumber + 1, model.getLineMaxColumn(pos.lineNumber + 1)); e2.executeEdits('v-join', [{ range, text: cur + ' ' + next, forceMoveMarkers: true }]); e2.setPosition({ lineNumber: pos.lineNumber, column: cur.length + 2 }); } });
    ed.addAction({ id: 'v.duplicateline', label: 'Duplicar linha', keybindings: [M.KeyMod.CtrlCmd | M.KeyMod.Shift | M.KeyCode.KeyD], contextMenuGroupId: '1_modification', contextMenuOrder: 2.4, run: (e2) => { const a = e2.getAction('editor.action.copyLinesDownAction'); if (a) a.run(); } });
    ed.addAction({ id: 'v.sortlines', label: 'Ordenar linhas da selecao', contextMenuGroupId: '1_modification', contextMenuOrder: 2.5, run: (e2) => { const sel = e2.getSelection(); const model = e2.getModel(); if (!sel || sel.isEmpty()) return; const lines = []; for (let i = sel.startLineNumber; i <= sel.endLineNumber; i++) lines.push(model.getLineContent(i)); const range = new M.Range(sel.startLineNumber, 1, sel.endLineNumber, model.getLineMaxColumn(sel.endLineNumber)); e2.executeEdits('v-sort', [{ range, text: lines.slice().sort((a, b) => a.localeCompare(b)).join('\n'), forceMoveMarkers: true }]); } });
    ed.addAction({ id: 'v.trimtrailing', label: 'Remover espacos no fim das linhas', contextMenuGroupId: '1_modification', contextMenuOrder: 2.6, run: (e2) => { const a = e2.getAction('editor.action.trimTrailingWhitespace'); if (a) a.run(); } }); };
  editActs(window.__ed); editActs(window.__ed2);
}, 800); })();
/* Layouts */
const LAYOUT_PRESETS = {
  desenvolvimento: { lm: 'ide', left: 272, right: 392, bottom: 216, collapsed: false },
  chat: { lm: 'agente', left: 272, right: 560, bottom: 160, collapsed: false },
  game: { lm: 'game', left: 300, right: 392, bottom: 216, collapsed: false },
  preview: { lm: 'preview', left: 240, right: 392, bottom: 160, collapsed: false },
  pesquisa: { lm: 'ide', left: 340, right: 392, bottom: 216, collapsed: false },
  gestao: { lm: 'ide', left: 272, right: 392, bottom: 300, collapsed: false },
  agentes: { lm: 'agente', left: 272, right: 480, bottom: 300, collapsed: false },
  foco: { lm: 'foco', left: 272, right: 392, bottom: 216, collapsed: true } };
function captureLayout() { return { lm: ($('#layout').dataset.lm || 'ide'), left: $('#left').offsetWidth, right: $('#right').offsetWidth, bottom: $('#bottom').offsetHeight, bottomHidden: $('#bottom').style.display === 'none', collapsed: document.body.classList.contains('side-collapsed') }; }
function applyLayout(l) { if (!l) return; setLayoutMode(l.lm || 'ide', true); $('#left').style.width = (l.left || 272) + 'px'; $('#right').style.width = (l.right || 392) + 'px'; $('#bottom').style.height = (l.bottom || 216) + 'px'; $('#bottom').style.display = l.bottomHidden ? 'none' : ''; document.body.classList.toggle('side-collapsed', !!l.collapsed); fitPanesToViewport(); }
async function saveProjectLayout() { if (!S.project) return; try { await window.studio.settingsSet('layout:' + S.project.id, JSON.stringify(captureLayout())); } catch (e) {} }
/* BUG-010: os paineis nunca esmagam o centro. A largura preferida do
   utilizador fica intacta no estilo; o ajuste e feito com max-width,
   por isso ao aumentar a janela o layout escolhido volta sozinho.
   Abaixo de 950px o painel esquerdo vira gaveta sobreposta, aberta
   pela barra de atividades — nenhuma funcionalidade desaparece. */
const NARROW_Q = window.matchMedia('(max-width: 950px)');
function fitPanesToViewport() {
  const layout = $('#layout'); if (!layout) return;
  const narrow = NARROW_Q.matches;
  document.body.classList.toggle('narrow', narrow);
  if (!narrow) document.body.classList.remove('narrow-open');
  const left = $('#left'), right = $('#right'); if (!left || !right) return;
  if (layout.dataset.lm === 'foco') { left.style.maxWidth = ''; right.style.maxWidth = ''; return; }
  const CENTER_MIN = 300;
  const avail = window.innerWidth - 48 - 10;
  const leftGone = narrow || document.body.classList.contains('side-collapsed');
  const lw = leftGone ? 0 : (parseInt(left.style.width, 10) || 272);
  const rwPref = parseInt(right.style.width, 10) || 392;
  const maxR = Math.max(230, avail - lw - CENTER_MIN);
  const maxL = Math.max(170, avail - Math.min(rwPref, maxR) - CENTER_MIN);
  right.style.maxWidth = maxR + 'px';
  left.style.maxWidth = leftGone ? '' : maxL + 'px';
}
let fitDeb = null;
window.addEventListener('resize', () => { clearTimeout(fitDeb); fitDeb = setTimeout(fitPanesToViewport, 100); });
$('#center').addEventListener('mousedown', () => { if (document.body.classList.contains('narrow-open')) document.body.classList.remove('narrow-open'); });
if (NARROW_Q.addEventListener) NARROW_Q.addEventListener('change', fitPanesToViewport);
fitPanesToViewport();

let layoutSaveDeb = null; document.addEventListener('pointerup', () => { clearTimeout(layoutSaveDeb); layoutSaveDeb = setTimeout(saveProjectLayout, 800); });
const __openProjectA5 = openProject;
openProject = async function (p) { await __openProjectA5(p); try { const raw = await window.studio.settingsGet('layout:' + p.id, ''); if (raw) applyLayout(JSON.parse(raw)); const pins = await window.studio.settingsGet('pinned:' + p.id, ''); S.pinned = new Set(pins ? JSON.parse(pins) : []); const closed = await window.studio.settingsGet('closed:' + p.id, ''); S.closedStack = closed ? JSON.parse(closed) : []; renderTabs(); } catch (e) {} };
const __goHomeA5 = goHome;
goHome = async function () { await saveProjectLayout(); return __goHomeA5(); };
async function applyNamedLayout(name) { const custom = await window.studio.settingsGet('layouts_custom', ''); const all = Object.assign({}, LAYOUT_PRESETS, custom ? JSON.parse(custom) : {}); if (all[name]) { applyLayout(all[name]); saveProjectLayout(); toast('Layout aplicado: ' + name); } else toast('Layout desconhecido: ' + name); }
COMMANDS.push(...Object.keys(LAYOUT_PRESETS).map(n => ({ label: 'Layout: ' + n, fn: () => applyNamedLayout(n) })), { label: 'Layout: salvar layout atual como…', fn: async () => { const name = await modal({ title: 'Salvar layout', input: { placeholder: 'Nome do layout' }, okLabel: 'Salvar' }); if (!name) return; const raw = await window.studio.settingsGet('layouts_custom', ''); const all = raw ? JSON.parse(raw) : {}; all[name] = captureLayout(); await window.studio.settingsSet('layouts_custom', JSON.stringify(all)); toast('Layout salvo: ' + name); } }, { label: 'Layout: restaurar padrao de desenvolvimento', fn: () => applyNamedLayout('desenvolvimento') });
MENUS.find(m => m.label === 'Exibir').items.push({ sep: true }, ...Object.keys(LAYOUT_PRESETS).map(n => ({ id: 'layout-' + n, label: 'Layout: ' + n, fn: () => applyNamedLayout(n) })));
buildMenus();
/* ---------- 5.0 A6: Settings 2.0, atalhos, Centro de Notificacoes ---------- */
const SC_DEFAULTS = { paleta: 'ctrl+k', centro: 'ctrl+j', ficheiros: 'ctrl+p', tarefas: 'ctrl+shift+a', exportar: 'ctrl+shift+e' };
let SC = { ...SC_DEFAULTS };
function comboOf(e) { const parts = []; if (e.ctrlKey || e.metaKey) parts.push('ctrl'); if (e.altKey) parts.push('alt'); if (e.shiftKey) parts.push('shift'); const k = e.key.toLowerCase(); if (['control', 'alt', 'shift', 'meta'].includes(k)) return ''; parts.push(k); return parts.join('+'); }
function scMatches(e, id) { return comboOf(e) === (SC[id] || SC_DEFAULTS[id]); }
function scLabel(c) { return c.split('+').map(x => x === 'ctrl' ? 'Ctrl' : x === 'shift' ? 'Shift' : x === 'alt' ? 'Alt' : x.toUpperCase()).join('+'); }
async function loadShortcuts() { try { const raw = await window.studio.settingsGet('shortcuts', ''); if (raw) SC = { ...SC_DEFAULTS, ...JSON.parse(raw) }; } catch (e) {} for (const id of Object.keys(SC_DEFAULTS)) { const el = $('#sc-' + id); if (el) el.textContent = scLabel(SC[id] || SC_DEFAULTS[id]); } }
loadShortcuts();
document.addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('#settings-modal')) return; if (scMatches(e, 'tarefas')) { e.preventDefault(); openTaskCenter(); } else if (scMatches(e, 'exportar')) { e.preventDefault(); openXCenter('export'); } });
let scCapture = null;
$$('#settings-modal [data-sc]').forEach(b => b.addEventListener('click', () => { scCapture = b.dataset.sc; b.textContent = 'Prime uma combinacao… (Esc cancela)'; }));
document.addEventListener('keydown', (e) => { if (!scCapture) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { scCapture = null; loadShortcuts(); return; } const c = comboOf(e); if (!c || !c.includes('+')) return; SC[scCapture] = c; window.studio.settingsSet('shortcuts', JSON.stringify(SC)); const btn = document.querySelector('[data-sc="' + scCapture + '"]'); if (btn) btn.textContent = 'Gravar novo…'; const el = $('#sc-' + scCapture); if (el) el.textContent = scLabel(c); toast('Atalho atualizado: ' + scLabel(c)); scCapture = null; }, true);
$('#sc-reset').addEventListener('click', async () => { SC = { ...SC_DEFAULTS }; await window.studio.settingsSet('shortcuts', JSON.stringify(SC)); loadShortcuts(); toast('Atalhos repostos'); });
async function refreshBell() { try { const r = await window.studio.notifyList(); const b = $('#bell-badge'); b.textContent = r.unread; b.classList.toggle('hidden', !r.unread); } catch (e) {} }
async function notifyUser(kind, title, body, pid) { try { await window.studio.notifyAdd(kind, title, body, pid || (S.project ? S.project.id : null)); } catch (e) {} refreshBell(); }
window.notifyUser = notifyUser;
async function renderNotifyPanel() { const r = await window.studio.notifyList(); $('#np-list').innerHTML = r.items.length ? r.items.map(n => '<div class="np-item' + (n.read ? '' : ' unread') + '"><strong>' + esc(n.title) + '</strong><div>' + esc(n.body || '') + '</div><div class="muted">' + esc(n.kind) + ' · ' + esc(String(n.created_at).slice(0, 16)) + '</div></div>').join('') : '<p class="muted">Sem notificacoes.</p>'; refreshBell(); }
$('#btn-bell').addEventListener('click', async () => { const p = $('#notify-panel'); const open = p.classList.contains('hidden'); p.classList.toggle('hidden', !open); if (open) { await renderNotifyPanel(); await window.studio.notifyRead(); setTimeout(refreshBell, 400); } });
$('#np-close').addEventListener('click', () => $('#notify-panel').classList.add('hidden'));
$('#np-clear').addEventListener('click', async () => { await window.studio.notifyClear(); renderNotifyPanel(); toast('Notificacoes limpas'); });
refreshBell(); setInterval(refreshBell, 30000);
$('#set-search').addEventListener('input', (e) => { const q = e.target.value.toLowerCase(); $$('#settings-modal fieldset').forEach(fs => { let any = false; fs.querySelectorAll('label, p, button, div').forEach(el => { const hit = !q || el.textContent.toLowerCase().includes(q); if (el.tagName === 'LABEL' || el.tagName === 'P') el.style.display = hit ? '' : 'none'; if (hit) any = true; }); fs.style.display = any || !q ? '' : 'none'; }); });
$('#set-notify-open').addEventListener('click', () => { $('#settings-modal').classList.add('hidden'); $('#btn-bell').click(); });
$('#set-notify-test').addEventListener('click', async () => { await notifyUser('info', 'Notificacao de teste', 'O Centro de Notificacoes esta a funcionar.', null); if (SET.notify === '1') window.studio.notify('MUSE STUDIO 5.0', 'Notificacao de teste'); toast('Notificacao de teste enviada'); });
$('#set-export').addEventListener('click', async () => { const data = { app: 'muse-studio-nexus', version: '5.0', exportedAt: new Date().toISOString(), settings: { ...SET }, custom_instructions: await window.studio.settingsGet('custom_instructions', ''), layouts_custom: await window.studio.settingsGet('layouts_custom', ''), shortcuts: SC }; const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'muse-studio-configurações.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Configurações exportadas'); });
$('#set-import').addEventListener('click', () => $('#set-import-file').click());
$('#set-import-file').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const data = JSON.parse(await f.text()); if (data.settings) for (const k of Object.keys(SET)) if (data.settings[k] != null) await saveSetting(k, data.settings[k]); if (data.custom_instructions != null) await window.studio.settingsSet('custom_instructions', data.custom_instructions); if (data.layouts_custom) await window.studio.settingsSet('layouts_custom', data.layouts_custom); if (data.shortcuts) { SC = { ...SC_DEFAULTS, ...data.shortcuts }; await window.studio.settingsSet('shortcuts', JSON.stringify(SC)); } await loadSettings(); loadShortcuts(); toast('Configurações importadas'); } catch (err) { toast('Importacao falhou: ' + err.message); } e.target.value = ''; });
$('#set-reset').addEventListener('click', async () => { const ok = await modal({ title: 'Restaurar configurações padrao?', text: 'Tema, editor, agente e atalhos voltam aos valores padrao. Projetos e arquivos nao sao tocados.', okLabel: 'Restaurar' }); if (!ok) return; const DEF = { theme: 'dark', accent: 'silver', uifont: '13', edfont: 'Consolas', fontsize: '13', wrap: '0', minimap: '0', autosave: '0', autocp: '1', autobridge: '1', notify: '1', termshell: 'auto' }; for (const k of Object.keys(DEF)) await saveSetting(k, DEF[k]); SC = { ...SC_DEFAULTS }; await window.studio.settingsSet('shortcuts', JSON.stringify(SC)); await loadSettings(); loadShortcuts(); toast('Configurações repostas'); });
$('#set-clean-project').addEventListener('click', async () => { if (!S.project) { toast('Sem projeto aberto'); return; } const ok = await modal({ title: 'Limpar dados do projeto?', text: 'Apaga abas guardadas, fixadas, rascunhos, layout e estado visual de "' + S.project.name + '". Os FICHEIROS do projeto nao sao tocados.', okLabel: 'Limpar' }); if (!ok) return; let n = 0; for (const pre of ['tabs:', 'pinned:', 'closed:', 'layout:', 'draft:', 'unsaved:', 'vs:']) n += await window.studio.settingsDeletePrefix(pre + S.project.id); toast('Dados do projeto limpos (' + n + ' registros)'); });
const __openSettingsInfo = $('#btn-settings');
__openSettingsInfo.addEventListener('click', () => { $('#set-project-info').textContent = S.project ? ('Projeto atual: ' + S.project.name + ' — ' + S.project.path) : 'Sem projeto aberto.'; });
/* ---------- 5.0 A7: Game Studio 4.0 (saude + exportar build) ---------- */
document.addEventListener('click', async (e) => {
  if (e.target && e.target.id === 'gm-health') { if (!S.project) return; try { const h = await window.studio.gameHealth(S.project.id); $('#gm-detail').innerHTML = '<h4>Saude do projeto de jogo</h4><p>Motor: <strong>' + esc(h.engine) + '</strong> · ' + h.files + ' arquivos · ' + (h.bytes / 1024).toFixed(1) + ' KB</p><p>Imagens: ' + h.counts.imagens + ' · Audio: ' + h.counts.audio + ' · Codigo: ' + h.counts.codigo + ' · Cenas/dados: ' + h.counts.cenas + ' · Outros: ' + h.counts.outros + '</p>' + (h.warnings.length ? '<p>⚠ ' + h.warnings.map(esc).join('<br>⚠ ') + '</p>' : '<p>Sem avisos estruturais.</p>'); } catch (err) { toast('Saude: ' + err.message); } }
  if (e.target && e.target.id === 'gm-export') { if (!S.project) return; try { const det = await window.studio.buildsDetect(S.project.id); const opt = det.options.find(o => o.id === 'static-zip') || det.options.find(o => o.id === 'godot-pack'); if (!opt) { toast('Sem opcao de build jogavel detetada para este projeto'); return; } const r = await window.studio.buildsRun(S.project.id, opt.id, {}); toast('Build jogavel: ' + (r.artifact || 'sem artefacto') + ' (codigo ' + r.code + ')'); notifyUser(r.code === 0 ? 'sucesso' : 'erro', 'Build de jogo: ' + opt.id, r.artifact || ('codigo ' + r.code), S.project.id); } catch (err) { toast('Exportar build: ' + err.message); } }
});
/* ---------- 5.0 A8: Diagnostics Center, Time Machine, onboarding ---------- */
async function openDiagCenter() { $('#diagcenter').classList.remove('hidden'); renderDiagCenter(); }
function closeDiagCenter() { $('#diagcenter').classList.add('hidden'); }
$('#dg-close').addEventListener('click', closeDiagCenter);
$('#dg-refresh').addEventListener('click', renderDiagCenter);
async function renderDiagCenter() { const d = await window.studio.diagCenter(); const kb = n => (n / 1024).toFixed(1) + ' KB'; const mb = n => (n / 1048576).toFixed(1) + ' MB'; const card = (t, inner) => '<div class="proj-card" style="cursor:default"><h4><span>' + t + '</span></h4>' + inner + '</div>';
  $('#dg-body').innerHTML = '<div class="dg-grid">'
  + card('Aplicacao', '<p>Versao ' + esc(d.version) + ' · ' + esc(d.platform) + '/' + esc(d.arch) + '</p><p class="muted">Electron ' + esc(d.electron) + ' · Node ' + esc(d.node) + '</p><p class="muted">Processo: ' + d.memMB + ' MB · ativo ha ' + Math.floor(d.uptimeSec / 60) + ' min</p>')
  + card('Ponte Muse', '<p>' + (d.bridge.alive ? 'Ativa · ' + esc(d.bridge.state || '') : 'Inativa') + '</p><p class="muted">Watcher: ' + esc(d.watcher && d.watcher.state ? d.watcher.state : 'desconhecido') + '</p><p class="muted">' + esc(d.bridgeDir) + '</p><p class="muted">Provider: ' + esc((d.providers && d.providers[0] ? d.providers[0].name : '—')) + ' · modo ' + esc(d.gadgetMode || '—') + '</p>')
  + card('Dados', '<p>Base de dados: ' + kb(d.dbBytes) + '</p><p class="muted">' + d.counts.projects + ' projetos · ' + d.counts.longTasks + ' tarefas longas · ' + d.counts.exports + ' exportacoes · ' + d.counts.builds + ' builds</p><p class="muted">Disco: ' + (d.disk ? mb(d.disk.free) + ' livres de ' + mb(d.disk.total) : 'n/d') + '</p>')
  + card('Notificacoes', '<p>' + d.counts.unread + ' nao lidas</p><p class="muted">Erros recentes da ponte: ' + d.recentErrors.length + '</p>' + d.recentErrors.map(e => '<p class="muted">' + esc(String(e.at).slice(0, 16)) + ' · ' + esc(e.projectKey || '') + '</p>').join(''))
  + '</div>'; }
$('#dg-report').addEventListener('click', async () => { const out = await window.studio.diagReport(); toast('Relatorio salvo: ' + out); notifyUser('info', 'Relatorio de diagnostico exportado', out, null); });
$('#dg-data').addEventListener('click', () => window.studio.openDataDir());
$('#dg-bridge').addEventListener('click', () => window.studio.openBridgeDir());
async function openTimeMachine() { if (!S.project) { toast('Abre um projeto primeiro'); return; } $('#timemachine').classList.remove('hidden'); renderTimeMachine(); }
function closeTimeMachine() { $('#timemachine').classList.add('hidden'); }
$('#tm-close').addEventListener('click', closeTimeMachine);
$('#tm-refresh').addEventListener('click', renderTimeMachine);
async function renderTimeMachine() { const pid = S.project.id; const [cps, log, builds, exportsLog] = await Promise.all([window.studio.checkpoints(pid, S.project.path).catch(() => []), window.studio.gitLog(pid).catch(() => ({ error: 'erro' })), window.studio.buildsHistory().catch(() => []), window.studio.exportsHistory().catch(() => [])]);
  const items = [];
  for (const c of (cps || []).slice(0, 15)) items.push({ when: c.created_at || c.at || '', kind: 'Checkpoint', html: '<strong>' + esc(c.label || c.id) + '</strong> <button data-tm-restore="' + esc(c.id) + '">Restaurar…</button>' });
  if (Array.isArray(log)) for (const g of log.slice(0, 15)) items.push({ when: g.date, kind: 'Git', html: '<code>' + esc(g.hash.slice(0, 8)) + '</code> ' + esc(g.subject) + (S.active ? ' <button data-tm-file="' + esc(g.hash) + '">Ver ' + esc(S.active.split('/').pop()) + ' nesta versao</button>' : '') });
  for (const b of (builds || []).filter(x => x.project_id === pid).slice(0, 8)) items.push({ when: String(b.created_at).slice(0, 10), kind: 'Build', html: esc(b.kind) + ' · codigo ' + b.code + (b.artifact ? ' · ' + esc(b.artifact) : '') });
  for (const x of (exportsLog || []).filter(x => x.project_id === pid).slice(0, 8)) items.push({ when: String(x.created_at).slice(0, 10), kind: 'Exportacao', html: esc(x.kind || 'zip') + ' · ' + esc(x.path || '') });
  $('#tm-body').innerHTML = items.length ? items.map(i => '<div class="tm-item"><span class="muted">' + esc(i.when) + ' · ' + esc(i.kind) + '</span><div>' + i.html + '</div></div>').join('') : '<p class="muted">Sem checkpoints, commits, builds nem exportacoes neste projeto.</p>';
  $$('#tm-body [data-tm-restore]').forEach(b => b.addEventListener('click', async () => { const ok = await modal({ title: 'Restaurar checkpoint?', text: 'O projeto volta exatamente a este estado: arquivos criados depois do checkpoint serao removidos. O estado atual fica salvo num checkpoint de seguranca automatico antes do restauro (Guardian), por isso o restauro pode ser desfeito.', okLabel: 'Restaurar' }); if (!ok) return; try { await window.studio.checkpointRestore(pid, S.project.path, b.dataset.tmRestore); await refreshTree(); toast('Checkpoint restaurado'); closeTimeMachine(); } catch (e) { toast('Restauro falhou: ' + e.message); } }));
  $$('#tm-body [data-tm-file]').forEach(b => b.addEventListener('click', async () => { if (!S.active) return; const ok = await modal({ title: 'Substituir arquivo pela versao antiga?', text: 'Um checkpoint de seguranca e criado antes; depois ' + S.active + ' passa a ter o conteudo do commit ' + b.dataset.tmFile.slice(0, 8) + '. Podes desfazer restaurando o checkpoint.', okLabel: 'Substituir' }); if (!ok) return; try { await window.studio.checkpointCreate(pid, S.project.path, 'antes de time-machine'); const content = await window.studio.gitFileAt(pid, b.dataset.tmFile, S.active); await window.studio.write(S.project.path, S.active, content); const t = tab(); if (t) { t.content = content; t.saved = content; t.dirty = false; if (t.model) t.model.setValue(content); showTabInEditor(t); renderTabs(); } toast('Arquivo restaurado da versao ' + b.dataset.tmFile.slice(0, 8)); } catch (e) { toast('Time Machine: ' + e.message); } })); }
const TOUR_STEPS = [
  { sel: null, title: 'Bem-vindo ao Muse Studio V', text: 'Um ambiente de desenvolvimento completo sobre a sua conta Muse: projetos, editor profissional, agentes, tarefas longas e jogos — sem APIs pagas nem servicos externos. Este guia mostra o essencial em menos de um minuto.' },
  { sel: '#menubar', title: 'Menus completos', text: 'Arquivo, Editar, Exibir, Projeto, Agentes, Exportar, Ferramentas e Ajuda — tudo o que a app faz esta nos menus, com atalhos. O menu Exibir muda o layout inteiro (8 presets).' },
  { sel: '#btn-home', title: 'Home 2.0', text: 'O botao Inicio volta a lista de projetos: cartoes com tecnologia e atividade, favoritos, etiquetas, pesquisa e o painel global de tarefas.' },
  { sel: '#chat-in', title: 'Fala com a Muse', text: 'Escreve o pedido e a Muse trabalha nos arquivos reais do projeto. Comandos com / (checkpoint, exportar, tarefas), sugestoes em conversas novas e o botao + para anexar contexto.' },
  { sel: '#btn-bell', title: 'Notificacoes', text: 'O sino regista conclusoes e bloqueios: tarefas longas, builds e exportacoes aparecem aqui mesmo que estejas noutro projeto.' },
  { sel: '#btn-settings', title: 'Configurações 2.0', text: 'Tema, editor, atalhos remapeaveis, exportar/importar configurações e o Centro de Diagnostico (menu Ferramentas) vivem aqui. Bom trabalho!' } ];
let tourIdx = 0;
function tourShow() { const st = TOUR_STEPS[tourIdx]; $$('.tour-hl').forEach(el => el.classList.remove('tour-hl')); $('#tour-title').textContent = st.title; $('#tour-text').textContent = st.text; $('#tour-step').textContent = (tourIdx + 1) + ' de ' + TOUR_STEPS.length; $('#tour-back').style.visibility = tourIdx === 0 ? 'hidden' : 'visible'; $('#tour-next').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Concluir' : 'Próximo'; if (st.sel) { const el = document.querySelector(st.sel); if (el) { el.classList.add('tour-hl'); el.scrollIntoView({ block: 'nearest' }); } } }
function tourEnd() { $('#tour').classList.add('hidden'); $$('.tour-hl').forEach(el => el.classList.remove('tour-hl')); try { window.studio.settingsSet('onboarded', '1'); } catch (e) {} }
function startTour() { tourIdx = 0; $('#tour').classList.remove('hidden'); tourShow(); }
$('#tour-next').addEventListener('click', () => { if (tourIdx >= TOUR_STEPS.length - 1) { tourEnd(); return; } tourIdx++; tourShow(); });
$('#tour-back').addEventListener('click', () => { if (tourIdx > 0) { tourIdx--; tourShow(); } });
$('#tour-skip').addEventListener('click', tourEnd);
(async () => { try { const v = await window.studio.settingsGet('onboarded', ''); if (v !== '1') setTimeout(() => { if ($('#tour').classList.contains('hidden')) startTour(); }, 2500); } catch (e) {} })();
COMMANDS.push({ label: 'Diagnostico: abrir Centro de Diagnostico', fn: openDiagCenter }, { label: 'Time Machine: linha do tempo do projeto', fn: openTimeMachine }, { label: 'Ajuda: rever o guia de boas-vindas', fn: startTour });
MENUS.find(m => m.label === 'Ferramentas').items.push({ id: 'f-diag', label: 'Centro de Diagnostico', fn: openDiagCenter }, { id: 'f-tm', label: 'Time Machine do projeto', needs: 'project', fn: openTimeMachine });
MENUS.find(m => m.label === 'Ajuda').items.push({ id: 'aj-guia', label: 'Guia de boas-vindas', fn: startTour });
buildMenus();

/* ---------- PUBLIC READY secs. 12-14: Review Center, Connection Doctor, Update Center ---------- */
$('#dg-doctor-btn').addEventListener('click', async () => { const box = $('#dg-doctor'); box.innerHTML = '<p class="muted">A executar verificações…</p>'; try { const r = await window.studio.doctor(); const tag = { ok: 'OK', warn: 'AVISO', fail: 'FALHA' }; box.innerHTML = '<h3>Connection Doctor — ' + esc(r.verdict) + '</h3>' + r.checks.map(c => '<div class="dg-check"><span class="dg-st ' + c.status + '">' + tag[c.status] + '</span><div><strong>' + esc(c.name) + '</strong> — ' + esc(c.detail) + (c.fix ? '<br><span class="muted">Correção: ' + esc(c.fix) + '</span>' : '') + '</div></div>').join(''); } catch (e) { box.innerHTML = '<p class="muted">Doctor falhou: ' + esc(e.message) + '</p>'; } });
$('#dg-update-btn').addEventListener('click', async () => { const box = $('#dg-update'); box.innerHTML = '<p class="muted">A consultar o GitHub…</p>'; try { const r = await window.studio.updatesCheck(); const mb = n => (n / 1048576).toFixed(1) + ' MB'; let h = '<h3>Atualizações</h3><p>Versão atual: <strong>' + esc(r.current) + '</strong> · Última release: <strong>' + esc(r.latest) + '</strong></p>'; if (r.newer) { h += '<p>Há uma versão nova. A transferência é feita a partir da página oficial da release — nada é instalado sem a tua confirmação.</p>' + r.assets.map(a => '<p><button data-upd="' + esc(a.url) + '">Transferir ' + esc(a.name) + ' (' + mb(a.size) + ')</button></p>').join('') + '<p><button data-upd="' + esc(r.release.url) + '">Abrir página da release</button></p>'; } else { h += '<p class="muted">Estás na versão mais recente conhecida.</p>'; } box.innerHTML = h; $$('#dg-update [data-upd]').forEach(b => b.addEventListener('click', () => window.studio.openUrl(b.dataset.upd))); } catch (e) { box.innerHTML = '<h3>Atualizações</h3><p class="muted">Não foi possível verificar agora (' + esc(e.message) + '). Tenta de novo mais tarde.</p>'; } });
async function openReviewCenter() { if (!S.project) { toast('Abre um projeto primeiro'); return; } $('#reviewcenter').classList.remove('hidden'); renderReviewCenter(); }
function closeReviewCenter() { $('#reviewcenter').classList.add('hidden'); }
$('#rv-close').addEventListener('click', closeReviewCenter);
$('#rv-refresh').addEventListener('click', renderReviewCenter);
async function renderReviewCenter() { const pid = S.project.id, root = S.project.path, body = $('#rv-body'); body.innerHTML = '<p class="muted">Carregando…</p>'; let cps = []; try { cps = await window.studio.checkpoints(pid, root); } catch (e) { body.innerHTML = '<p class="muted">Erro: ' + esc(e.message) + '</p>'; return; } if (!cps.length) { body.innerHTML = '<p class="muted">Sem checkpoints neste projeto. Cria um checkpoint antes de uma tarefa do agente para poderes rever e restaurar alterações aqui.</p>'; return; }
  body.innerHTML = cps.slice(0, 20).map(c => '<div class="rv-item"><strong>' + esc(c.label || c.id) + '</strong> <span class="muted">' + esc(String(c.created_at || c.at || c.id).slice(0, 19)) + ' · ' + (Array.isArray(c.files) ? c.files.length : 0) + ' arquivos</span> <button data-rv-diff="' + esc(c.id) + '">Ver diferenças</button> <button data-rv-verify="' + esc(c.id) + '">Verificar integridade</button> <button data-rv-restore="' + esc(c.id) + '">Restaurar tudo…</button><div id="rv-d-' + esc(c.id) + '"></div></div>').join('');
  $$('#rv-body [data-rv-restore]').forEach(b => b.addEventListener('click', async () => { const ok = await modal({ title: 'Restaurar checkpoint?', text: 'O projeto volta exatamente a este estado: arquivos criados depois do checkpoint serao removidos. O estado atual fica salvo num checkpoint de seguranca automatico antes do restauro (Guardian), por isso o restauro pode ser desfeito.', okLabel: 'Restaurar' }); if (!ok) return; try { await window.studio.checkpointRestore(pid, root, b.dataset.rvRestore); await refreshTree(); toast('Checkpoint restaurado'); renderReviewCenter(); } catch (e) { toast('Restauro falhou: ' + e.message); } }));
  $$('#rv-body [data-rv-verify]').forEach(b => b.addEventListener('click', async () => { const box = $('#rv-d-' + b.dataset.rvVerify); box.innerHTML = '<p class="muted">A verificar…</p>'; try { const v = await window.studio.checkpointVerify(pid, b.dataset.rvVerify); if (v.ok === null) box.innerHTML = '<p class="muted">Checkpoint em formato antigo (sem hashes) — verificação de integridade indisponível.</p>'; else box.innerHTML = '<p>' + (v.ok ? 'Integridade OK' : 'Problemas encontrados') + ' — ' + v.checked + ' arquivos verificados' + (v.corrupt && v.corrupt.length ? ' · corrompidos: ' + v.corrupt.map(esc).join(', ') : '') + (v.missing && v.missing.length ? ' · em falta: ' + v.missing.map(esc).join(', ') : '') + '</p>'; } catch (e) { box.innerHTML = '<p class="muted">Verificação falhou: ' + esc(e.message) + '</p>'; } }));
  $$('#rv-body [data-rv-diff]').forEach(b => b.addEventListener('click', async () => { const id = b.dataset.rvDiff; const box = $('#rv-d-' + id); box.innerHTML = '<p class="muted">A comparar…</p>'; try { const d = await window.studio.checkpointDiff(pid, root, id); const fileBtn = (rel, kind) => '<div>' + esc(rel) + ' <button data-rv-fdiff="' + esc(id) + '|' + esc(rel) + '">Ver diff</button> <button data-rv-frestore="' + esc(id) + '|' + esc(rel) + '">Restaurar arquivo</button></div>'; const fileBtnR = (rel) => '<div>' + esc(rel) + ' <button data-rv-frestore="' + esc(id) + '|' + esc(rel) + '">Restaurar arquivo</button></div>'; box.innerHTML = '<div class="rv-files"><p><strong>Alterados (' + d.changed.length + ')</strong></p>' + (d.changed.map(r => fileBtn(r)).join('') || '<p class="muted">Nenhum.</p>') + '<p><strong>Removidos desde o checkpoint (' + d.removed.length + ')</strong></p>' + (d.removed.map(r => fileBtnR(r)).join('') || '<p class="muted">Nenhum.</p>') + '<p><strong>Novos desde o checkpoint (' + d.added.length + ')</strong></p>' + (d.added.map(r => '<div>' + esc(r) + '</div>').join('') || '<p class="muted">Nenhum.</p>') + '<p class="muted">Sem alterações: ' + d.unchanged + ' arquivos.</p><div class="rv-diff" id="rv-fd-' + esc(id) + '"></div></div>';
    $$('#rv-body [data-rv-frestore]').forEach(fb => fb.addEventListener('click', async () => { const parts = fb.dataset.rvFrestore.split('|'); const ok = await modal({ title: 'Restaurar este arquivo?', text: 'Um checkpoint de segurança é criado antes; depois ' + parts[1] + ' volta ao conteúdo do checkpoint.', okLabel: 'Restaurar arquivo' }); if (!ok) return; try { await window.studio.checkpointRestoreFile(pid, root, parts[0], parts[1]); await refreshTree(); toast('Arquivo restaurado: ' + parts[1]); renderReviewCenter(); } catch (e) { toast('Restauro falhou: ' + e.message); } }));
    $$('#rv-body [data-rv-fdiff]').forEach(fb => fb.addEventListener('click', async () => { const parts = fb.dataset.rvFdiff.split('|'); const out = $('#rv-fd-' + parts[0]); out.textContent = 'A carregar diff…'; try { const oldC = await window.studio.checkpointFile(pid, root, parts[0], parts[1]); const curC = await window.studio.read(root, parts[1]); const rows = await window.studio.diff(oldC, curC); out.innerHTML = rows.slice(0, 400).map(r => '<div class="' + (r.type === 'add' ? 'add' : r.type === 'del' ? 'del' : '') + '">' + (r.type === 'add' ? '+ ' : r.type === 'del' ? '- ' : '  ') + esc(r.text) + '</div>').join('') + (rows.length > 400 ? '<div class="muted">… diff truncado a 400 linhas.</div>' : ''); } catch (e) { out.textContent = 'Diff indisponível: ' + e.message; } }));
  } catch (e) { box.innerHTML = '<p class="muted">Comparação falhou: ' + esc(e.message) + '</p>'; } })); }

/* ---------- PUBLIC READY secs. 10-11: Setup Wizard + Modo Explorar ---------- */
const WZ = { step: 0, info: null };
async function openWizard() { $('#wizard').classList.remove('hidden'); WZ.step = 0; try { WZ.info = await window.studio.setupInfo(); } catch (e) { WZ.info = null; } renderWizard(); }
function closeWizard() { $('#wizard').classList.add('hidden'); }
async function finishWizard() { try { await window.studio.settingsSet('wizard_done', '1'); await window.studio.settingsSet('firstrun_done', '1'); } catch (e) {} const fc = $('#firstrun-card'); if (fc) fc.classList.add('hidden'); closeWizard(); toast(t('Configuração concluída. Bom trabalho!')); }
function wzSetPref(sel, key, val) { const el = $(sel); if (el) { el.value = val; el.dispatchEvent(new Event('change')); } window.studio.settingsSet(key, val); }
function renderWizard() { const info = WZ.info || {}; const body = $('#wz-body'); const T = t; $('#wz-step-label').textContent = (WZ.step + 1) + ' / 6'; $('#wz-back').style.visibility = WZ.step === 0 ? 'hidden' : 'visible'; $('#wz-next').textContent = WZ.step === 5 ? T('Concluir') : T('Seguinte'); let h = '';
  if (WZ.step === 0) { h = '<h3>' + T('Bem-vindo ao Muse Studio V') + '</h3><p>' + T('Este assistente confirma a plataforma, a ligação à Muse e as tuas preferências em menos de um minuto. Podes saltar qualquer passo.') + '</p><p><strong>' + T('Idioma da interface') + '</strong></p>' + [['pt-BR', 'Português (Brasil)'], ['en', 'English'], ['es', 'Español']].map(l => '<button class="wz-opt" data-wz-lang="' + l[0] + '">' + l[1] + '</button>').join(''); }
  else if (WZ.step === 1) { const row = (k, v) => '<p><strong>' + T(k) + ':</strong> ' + esc(v || '—') + '</p>'; h = '<h3>' + T('A tua plataforma') + '</h3>' + row('Sistema', info.platform + ' / ' + info.arch) + row('Pasta de dados', info.dataDir) + row('Pasta da ponte', info.bridgeDir) + row('Shells disponíveis', (info.shells || []).join(', ')) + (info.platform === 'win32' ? row('Distribuições WSL', (info.wslDistros || []).join(', ') || 'nenhuma detetada') : '') + '<p class="muted">' + T('Estes caminhos são detetados automaticamente por plataforma; não precisas de configurar nada aqui.') + '</p>'; }
  else if (WZ.step === 2) { h = '<h3>' + T('Ligação à Muse') + '</h3>'; if (info.bridgeAlive) h += '<p>' + T('A ponte está ativa. As tarefas do agente estão disponíveis.') + '</p>'; else { h += '<p>' + T('A ponte não está ativa.') + '</p><p>' + (info.musegadgetMode === 'wsl' ? T('No Windows, a ponte corre dentro do WSL2, com o cliente oficial Muse Gadget pareado com a tua conta.') : info.musegadgetMode === 'native' ? T('Neste sistema, o cliente Muse Gadget (musegadget) corre nativamente; confirma que está instalado e pareado.') : T('A integração Muse ainda não foi validada neste sistema operativo.')) + '</p>'; } h += '<p><button id="wz-doctor">' + T('Executar o Connection Doctor') + '</button> <button id="wz-explore">' + T('Continuar sem conta — Modo Explorar') + '</button></p><p class="muted">' + T('Sem conta ligada, o editor, os projetos, o terminal e as ferramentas locais funcionam por completo; só as tarefas do agente ficam indisponíveis.') + '</p>'; }
  else if (WZ.step === 3) { h = '<h3>' + T('O teu espaço de trabalho') + '</h3><p>' + T('Cria o primeiro projeto ou abre uma pasta existente. Podes fazer isto depois.') + '</p><p><button id="wz-new">' + T('Novo projeto…') + '</button> <button id="wz-open">' + T('Abrir pasta…') + '</button></p>'; }
  else if (WZ.step === 4) { const opt = (id, vals) => '<select id="' + id + '">' + vals.map(v => '<option value="' + v[0] + '">' + v[1] + '</option>').join('') + '</select>'; h = '<h3>' + T('Preferências rápidas') + '</h3><p><label>' + T('Tema') + ' ' + opt('wz-theme', [['oled', 'Studio OLED'], ['dark', 'Studio Dark'], ['midnight', 'Studio Midnight'], ['light', 'Studio Light']]) + '</label></p><p><label>' + T('Cor de destaque') + ' ' + opt('wz-accent', [['violet', 'Violeta'], ['silver', 'Prata/Azul'], ['amber', 'Âmbar'], ['green', 'Verde'], ['rose', 'Rosa']]) + '</label></p><p><label>' + T('Densidade') + ' ' + opt('wz-density', [['confortavel', 'Confortável'], ['compacta', 'Compacta']]) + '</label></p><p class="muted">' + T('Podes mudar tudo isto depois em Configurações.') + '</p>'; }
  else { h = '<h3>' + T('Tudo pronto') + '</h3><p>' + T('A aplicação está pronta a usar. Se quiseres, faz agora o guia rápido de um minuto — ou fecha este assistente e começa já.') + '</p><p><button id="wz-tour">' + T('Fazer o guia rápido') + '</button></p>'; }
  body.innerHTML = h;
  $$('#wz-body [data-wz-lang]').forEach(b => b.addEventListener('click', async () => { await window.studio.settingsSet('lang', b.dataset.wzLang); if (typeof setLang === 'function') setLang(b.dataset.wzLang); renderWizard(); }));
  const dBtn = $('#wz-doctor'); if (dBtn) dBtn.addEventListener('click', () => { closeWizard(); openDiagCenter(); const db = $('#dg-doctor-btn'); if (db) db.click(); });
  const eBtn = $('#wz-explore'); if (eBtn) eBtn.addEventListener('click', async () => { await setExplore(true); toast(t('Modo Explorar ativo')); });
  const nBtn = $('#wz-new'); if (nBtn) nBtn.addEventListener('click', () => { const b = $('#btn-new-proj'); if (b) b.click(); });
  const oBtn = $('#wz-open'); if (oBtn) oBtn.addEventListener('click', () => { const b = $('#btn-open-folder'); if (b) b.click(); });
  const tBtn = $('#wz-tour'); if (tBtn) tBtn.addEventListener('click', () => { finishWizard(); startTour(); });
  const th = $('#wz-theme'); if (th) { th.value = 'oled'; th.addEventListener('change', () => wzSetPref('#set-theme', 'theme', th.value)); }
  const ac = $('#wz-accent'); if (ac) { ac.value = 'violet'; ac.addEventListener('change', () => wzSetPref('#set-accent', 'accent', ac.value)); }
  const de = $('#wz-density'); if (de) { de.value = 'confortavel'; de.addEventListener('change', () => wzSetPref('#set-density', 'density', de.value)); } }
$('#wz-close').addEventListener('click', closeWizard);
$('#wz-skip').addEventListener('click', finishWizard);
$('#wz-back').addEventListener('click', () => { if (WZ.step > 0) { WZ.step--; renderWizard(); } });
$('#wz-next').addEventListener('click', () => { if (WZ.step >= 5) { finishWizard(); return; } WZ.step++; renderWizard(); });
async function setExplore(on) { await window.studio.settingsSet('explore_mode', on ? '1' : '0'); applyExploreChip(on); }
function applyExploreChip(on) { const brand = document.querySelector('.w-brand'); if (brand && !$('#explore-chip')) { const s = document.createElement('span'); s.id = 'explore-chip'; s.className = 'explore-chip'; s.textContent = 'Modo Explorar — sem conta Muse ligada'; brand.appendChild(s); } const chip = $('#explore-chip'); if (chip) chip.style.display = on ? '' : 'none'; const ci = $('#chat-in'); if (ci && on) ci.placeholder = 'Modo Explorar: o editor e os projetos funcionam; as tarefas do agente precisam da ponte Muse ligada.'; }
COMMANDS.push({ label: 'Revisão: abrir Centro de Revisão do Agente', fn: openReviewCenter }, { label: 'Ajuda: Assistente de Configuração', fn: openWizard }, { label: 'Ajuda: ativar/desativar Modo Explorar', fn: async () => { const cur = await window.studio.settingsGet('explore_mode', '0'); await setExplore(cur !== '1'); toast(cur !== '1' ? 'Modo Explorar ativo' : 'Modo Explorar desligado'); } });
MENUS.find(m => m.label === 'Ferramentas').items.push({ id: 'f-review', label: 'Centro de Revisão do Agente', needs: 'project', fn: openReviewCenter });
MENUS.find(m => m.label === 'Ajuda').items.push({ id: 'aj-wizard', label: 'Assistente de Configuração', fn: openWizard });
buildMenus();
(async () => { try { const w = await window.studio.settingsGet('wizard_done', ''); if (w !== '1') setTimeout(() => { if ($('#wizard').classList.contains('hidden')) openWizard(); }, 1500); const ex = await window.studio.settingsGet('explore_mode', '0'); if (ex === '1') applyExploreChip(true); } catch (e) {} })();
