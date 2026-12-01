'use strict';
// MUSE STUDIO 3.0 - processo principal.
const path = require('path');
const fs = require('fs');
let electron = null;
try { electron = require('electron'); } catch (e) { electron = null; }
if (!electron || !electron.app) { module.exports = { coreOnly: true }; } else {
  const BRAND = require('./core/brand');
const { app, BrowserWindow, ipcMain, dialog, shell, Notification } = electron;
  const { openDb } = require('./core/db');
  const files = require('./core/files');
  const git = require('./core/git');
  const { createBridgeClient } = require('./core/bridge');
  const term = require('./core/term');
  const { runCommand } = term;
  const { makeRootValidator, assertHttpUrl } = require('./core/guardian');
  const { buildProjectContext } = require('./core/context');
  const ctxEngine = require('./core/context-engine');
  const skillsEngine = require('./core/skills');
  const teams = require('./core/teams');
  const intel = require('./core/intelligence');
  const worktrees = require('./core/worktrees');
  const diag = require('./core/diagnostics');
  const automation = require('./core/automation');
  const templates = require('./core/templates');
  const workspace = require('./core/workspace');
  const exporter = require('./core/exporter');
  const buildsCore = require('./core/builds');
  const extCore = require('./core/extensions');
  const longtasks = require('./core/longtasks');
  const gameCore = require('./core/gamestudio');
  const benchmark = require('./core/benchmark');
  const perf = require('./core/perf');
  const APP_T0 = Date.now();
  const openedProjects = new Set();
  const SESSION_TAG = 'sessao-' + Date.now();
  const analysisCache = new Map();
  function projectAnalysis(pr) { const c = analysisCache.get(pr.id); if (c && Date.now() - c.at < 60000) return c.a; const a = intel.analyzeProject(pr.path); analysisCache.set(pr.id, { at: Date.now(), a }); return a; }
  const quality = require('./core/quality');
  const visual = require('./core/visual');
  const { webContents } = require('electron');
  function skillsDir() { if (process.env.NEXUS_SKILLS_DIR) return process.env.NEXUS_SKILLS_DIR; const local = path.join(__dirname, 'skills'); if (fs.existsSync(local)) return local; return path.join(dataBase(), 'skills'); }
  const checkpoints = require('./core/checkpoints');
  const { searchInFiles } = require('./core/search');
  const { renderMarkdown } = require('./core/markdown');
  const tools = require('./core/tools');
  const platform = require('./core/platform');
  const doctor = require('./core/doctor');
  const updates = require('./core/updates');
  const providers = require('./core/providers');
  const { diffLines } = require('./core/diff');
  const { spawn } = require('child_process');
  let db, bridge, win = null;
  let watcher = null, watcherRoot = null, watcherTimer = null;
  const devServers = new Map();
  // MODES vive em core/context.js (fonte unica, testavel).
  function findDir(candidates) { for (const c of candidates) { try { if (fs.existsSync(c)) return c; } catch (e) {} } return candidates[0]; }
  function bridgeDir() {
    if (process.env.MUSE_STUDIO_BRIDGE) return process.env.MUSE_STUDIO_BRIDGE;
    try { const v = db && db.getSetting('bridge_dir', ''); if (v) return v; } catch (e) {}
    const candidates = [
      path.join(__dirname, '..', 'bridge'),
      path.join(__dirname, '..', '..', '..', '..', 'bridge'),
      path.join(app.getPath('home'), 'Desktop', 'Desktop', 'MUSE-STUDIO', 'bridge')
    ];
    for (const c of candidates) { try { if (fs.existsSync(c)) return c; } catch (e) {} }
    return platform.defaultBridgeDir({ plat: process.platform, dirs: { data: dataBase() } });
  }
  function wslDistro() { try { const v = db && db.getSetting('wsl_distro', ''); if (v) return v; } catch (e) {} return process.env.MUSE_STUDIO_WSL_DISTRO || 'Ubuntu-24.04'; }
  function studioRoot() { return path.dirname(bridgeDir()); }
  function winToWsl(p) { const m = String(p).match(/^([A-Za-z]):\\(.*)$/); if (!m) return p; return '/mnt/' + m[1].toLowerCase() + '/' + m[2].replace(/\\/g, '/'); }
  function dataBase() { return app.getPath('userData'); }
  function projectContext(project, sessionName, mode) { let ci = ''; try { ci = db && db.getSetting('custom_instructions', '') || ''; } catch (e) {} return buildProjectContext({ project, sessionName, mode: mode || 'chat', customInstructions: ci }); }
  function startWatcher(root) {
    stopWatcher();
    watcherRoot = root;
    try {
      watcher = fs.watch(root, { recursive: true }, (_evt, filename) => {
        if (!filename) return;
        const rel = String(filename).replace(/\\/g, '/');
        if (rel.startsWith('node_modules/') || rel.startsWith('.git/')) return;
        clearTimeout(watcherTimer);
        watcherTimer = setTimeout(() => { if (win && !win.isDestroyed()) win.webContents.send('fs:changed', { rel }); }, 250);
      });
      watcher.on('error', () => {});
    } catch (e) { /* watcher indisponivel: a UI degrada para refresh manual */ }
  }
  function stopWatcher() { if (watcher) { try { watcher.close(); } catch (e) {} watcher = null; } }
  // Ponte WSL: arranque automatico e supervisao. Nunca faz shutdown do WSL nem
  // toca noutros processos: so inicia o watcher se o lock dele estiver morto.
  let lastBootAt = 0; let wslOk = null;
  function ensureBridge() {
    try {
      const st = bridge.status();
      if (st.alive) return { started: false, alive: true };
      if (db && db.getSetting('auto_bridge', '1') === '0') return { started: false, alive: false, disabled: true };
      const now = Date.now();
      if (now - lastBootAt < 45000) return { started: false, alive: false, cooldown: true };
      lastBootAt = now;
      // O watcher e um servico systemd --user (muse-bridge.service): arranca com
      // a distro e sobrevive ao fim das sessoes wsl.exe. Aqui so o acordamos.
      spawn('wsl.exe', ['-d', wslDistro(), '--exec', '/bin/systemctl', '--user', 'start', 'muse-bridge.service'], { windowsHide: true, detached: false }).on('error', () => {});
      return { started: true, alive: false };
    } catch (e) { return { started: false, alive: false, error: e.message }; }
  }
  function checkWsl() {
    return new Promise((resolve) => {
      const { execFile } = require('child_process');
      execFile('wsl.exe', ['-d', wslDistro(), '--exec', '/bin/true'], { timeout: 20000, windowsHide: true }, (err) => { wslOk = !err; resolve(wslOk); });
    });
  }
  function createWindow() {
    win = new BrowserWindow({ width: 1500, height: 920, backgroundColor: '#181818', autoHideMenuBar: true, title: BRAND.title, icon: path.join(__dirname, 'renderer', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: true } });
    win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    win.on('closed', () => { win = null; stopWatcher(); });
  }
  app.whenReady().then(() => {
    db = openDb(path.join(dataBase(), 'muse-studio.db'));
    bridge = createBridgeClient(bridgeDir());
    const demo = path.join(studioRoot(), 'projeto-demo');
    if (fs.existsSync(demo)) { const p = db.addProject('projeto-demo', demo); db.ensureSession(p.id, 'principal', 'Principal'); }
    createWindow();
  // NEXUS M7: indexacao automatica em segundo plano (definicao ctx_auto_index, padrao ligada)
  const autoIndex = () => { try { if (db.getSetting('ctx_auto_index', '1') !== '1') return; for (const pr of db.listProjects().slice(0, 3)) { try { ctxEngine.indexProject(db.raw, pr); } catch (e) {} } } catch (e) {} };
  setTimeout(autoIndex, 45000); setInterval(autoIndex, 15 * 60 * 1000);
  // NEXUS 4.1 N7: arranque medido de dentro (timestamp interno, sem metodo externo)
  win.webContents.once('did-finish-load', () => { try { db.setSetting('startup_ms', String(Date.now() - APP_T0)); } catch (e) {} });
  // NEXUS 4.1 N7: tick de automacoes locais (60s) — so com a app aberta
  const runAutomationAction = async (pr, a) => { const cfg = JSON.parse(a.action_cfg || '{}'); if (a.action_type === 'checkpoint') { checkpoints.create(dataBase(), pr.id, pr.path, 'automacao: ' + a.name); return 'checkpoint criado'; } if (a.action_type === 'indexar') { const r = ctxEngine.indexProject(db.raw, pr); return 'indexados ' + r.indexed + ' arquivos'; } if (a.action_type === 'comando') { const r = await term.runCommand(pr.path, String(cfg.cmd || ''), Number(cfg.timeoutSec || 120) * 1000); return 'comando exit ' + r.code + ': ' + String(r.out || '').slice(0, 150); } if (a.action_type === 'tarefa-claude') { const sess = db.ensureSession(pr.id, 'automacao', 'Automacao'); const t = bridge.sendTask({ projectKey: 'proj-' + pr.id + '-automacao', prompt: String(cfg.prompt || ''), context: projectContext(pr, sess.name, cfg.mode || 'code'), timeoutSec: 1800 }); db.addMessage(pr.id, sess.id, 'user', '[automacao ' + a.name + '] ' + String(cfg.prompt || ''), t.id, 'automacao'); return 'tarefa Muse enviada: ' + t.id; } return 'acao desconhecida'; };
  const automationTick = async () => { try { for (const pr of db.listProjects()) { for (const a of automation.list(db.raw, pr.id)) { const ev = automation.evaluate(db.raw, a, { now: Date.now(), sessionTag: SESSION_TAG, openedProjectIds: openedProjects, fileMtime: (rel) => { try { return fs.statSync(files.resolveInside(pr.path, rel)).mtimeMs; } catch (e) { return null; } } }); if (ev.fire) { try { const res = await runAutomationAction(pr, a); automation.logRun(db.raw, a.id, 'OK: ' + res); } catch (e) { automation.logRun(db.raw, a.id, 'ERRO: ' + e.message); } } } } } catch (e) {} };
  setTimeout(automationTick, 30000); setInterval(automationTick, 60000);
    win.webContents.session.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
    const longEngine = longtasks.createEngine({ db, bridge, contextFor: (t) => { const pr = db.listProjects().find(x => x.id === t.project_id); if (!pr) return ''; const sess = db.listSessions(pr.id).find(x => x.id === t.session_id); return projectContext(pr, sess ? sess.name : 'Principal', 'build'); }, onEvent: (kind, t, step, text) => { try { if (kind === 'step-sent') db.addMessage(t.project_id, t.session_id, 'user', '[Tarefa longa - etapa ' + (t.step_idx + 1) + '] ' + (step ? step.title : ''), t.current_task_id, 'build'); if (kind === 'step-done') db.addMessage(t.project_id, t.session_id, 'assistant', String(text || '').slice(0, 4000), '', 'build'); if (kind === 'finished') { db.addNotification('sucesso', 'Tarefa longa concluida: ' + t.title, 'Todas as etapas foram executadas.', t.project_id); try { if (Notification.isSupported()) new Notification({ title: 'MUSE STUDIO 5.0', body: 'Tarefa longa concluida: ' + t.title }).show(); } catch (e) {} } if (kind === 'blocked') { db.addNotification('erro', 'Tarefa longa bloqueada: ' + t.title, 'Etapa ' + (t.step_idx + 1) + ' esgotou as tentativas.', t.project_id); try { if (Notification.isSupported()) new Notification({ title: 'MUSE STUDIO 5.0', body: 'Tarefa longa bloqueada: ' + t.title }).show(); } catch (e) {} } if (kind === 'finished') db.addMessage(t.project_id, t.session_id, 'assistant', '[Tarefa longa CONCLUIDA: todas as etapas executadas.]', '', 'build'); if (kind === 'blocked') db.addMessage(t.project_id, t.session_id, 'assistant', '[Tarefa longa BLOQUEADA na etapa ' + (t.step_idx + 1) + ' apos esgotar tentativas. Retoma no Centro de Tarefas.]', '', 'build'); } catch (e) {} } });
    setInterval(() => { longEngine.tick().catch(() => {}); }, 20000);
    ensureBridge(); setInterval(() => { ensureBridge(); }, 20000);
    let _guard = null, _audit = null;
    const auditLog = () => { if (!_audit) { const { createAuditLog } = require('./core/auditlog'); _audit = createAuditLog(path.join(dataBase(), 'guardian-audit.jsonl')); } return _audit; };
    const G = (cap, op, target) => { if (!_guard) { const { createGuard } = require('./core/permissions'); _guard = createGuard({ getProfile: () => db.getSetting('guardian_profile', 'workspace'), getCustom: () => { try { return JSON.parse(db.getSetting('guardian_custom', '{}')); } catch (e) { return {}; } }, audit: auditLog() }); } return _guard.check(cap, op, target); };
    const HANDLER_CAPS = { 'studio:tree': 'read', 'studio:list-dir': 'read', 'studio:read': 'read', 'studio:file-stat': 'read', 'studio:git-status': 'read', 'studio:git-diff': 'read', 'studio:git-show': 'read', 'studio:git-log': 'read', 'studio:git-file-at': 'read', 'studio:write': 'write', 'studio:file-write64': 'write', 'studio:create': 'create', 'studio:file-create': 'create', 'studio:dir-create': 'create', 'studio:file-trash': 'delete', 'studio:file-rename': 'move', 'studio:file-duplicate': 'move', 'studio:file-copy': 'move', 'studio:file-move': 'move', 'studio:file-copy-in': 'externalRead', 'studio:term': 'exec', 'studio:term-open': 'exec', 'studio:term-pty-open': 'exec', 'studio:devserver-start': 'exec', 'studio:open-url': 'network', 'studio:delete': 'delete', 'studio:project-delete-disk': 'delete', 'studio:builds-run': 'exec', 'studio:skills-run': 'exec', 'studio:tool-launch': 'exec', 'studio:checkpoint-restore': 'write', 'studio:checkpoint-restore-file': 'write' };
    const H = (name, fn) => ipcMain.handle(name, async (_e, ...args) => { const cap = HANDLER_CAPS[name]; if (cap) G(cap, name, typeof args[1] === 'string' ? args[1] : (typeof args[0] === 'string' ? args[0] : '')); return fn(...args); });
    // NEXUS M1 (Guardian): o renderer nunca escolhe a raiz. Qualquer caminho-raiz
    // vindo do IPC tem de coincidir com um projeto registrado na base de dados.
    const R = makeRootValidator(() => db.listProjects());
    H('studio:status', () => ({ bridge: bridge.status(), bridgeDir: bridgeDir() }));
    H('studio:projects', () => db.listProjects());
    H('studio:project-add', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] }); if (r.canceled || !r.filePaths.length) return null; const p = r.filePaths[0]; const proj = db.addProject(path.basename(p), p); db.ensureSession(proj.id, 'principal', 'Principal'); return proj; });
    H('studio:project-add-path', (p) => { if (typeof p !== 'string' || !fs.existsSync(p)) throw new Error('Pasta inexistente.'); const proj = db.addProject(path.basename(p), p); db.ensureSession(proj.id, 'principal', 'Principal'); return proj; });
    H('studio:sessions', (pid) => db.listSessions(Number(pid)));
    H('studio:session-create', (pid, name) => { const key = 's-' + Date.now().toString(36); return db.ensureSession(Number(pid), key, String(name || 'Sessao').slice(0, 40)); });
    H('studio:watch', (root) => { startWatcher(R(root)); return true; });
    H('studio:tree', (root) => files.listTree(R(root)));
    H('studio:list-dir', (root, rel) => files.listDir(R(root), String(rel || '.')));
    H('studio:ctx-index', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return ctxEngine.indexProject(db.raw, pr); });
    H('studio:ctx-search', (pid, q) => ctxEngine.searchFiles(db.raw, Number(pid), String(q || '')));
    H('studio:memory-list', (pid, kind) => ctxEngine.listMemory(db.raw, Number(pid), kind ? String(kind) : null));
    H('studio:memory-add', (pid, kind, title, body) => ctxEngine.addMemory(db.raw, Number(pid), String(kind || 'nota'), String(title || ''), String(body || '')));
    H('studio:memory-health', (pid) => ctxEngine.memoryHealth(db.raw, Number(pid)));
    H('studio:memory-obsolete', (id) => ctxEngine.markObsolete(db.raw, Number(id)));
    H('studio:skills-validate', (skillId) => skillsEngine.validateSkill(skillsDir(), String(skillId)));
    H('studio:skills-test', async (skillId) => skillsEngine.testSkill(skillsDir(), String(skillId)));
    H('studio:skills-suggest', (text) => skillsEngine.suggestSkills(skillsDir(), String(text || '')));
    H('studio:memory-update', (id, title, body) => ctxEngine.updateMemory(db.raw, Number(id), String(title || ''), String(body || '')));
    H('studio:memory-delete', (id) => ctxEngine.deleteMemory(db.raw, Number(id)));
    H('studio:ext-list', () => { let trusted = []; try { trusted = JSON.parse(db.getSetting('skills_trusted', '[]')); } catch (e) {} return skillsEngine.listSkills(skillsDir()).map(sk => ({ id: sk.id, name: sk.name, version: sk.version, category: sk.category, author: sk.author, bytes: extCore.skillSize(sk.dir), trusted: trusted.includes(sk.id) })); });
    H('studio:ext-install-zip', (b64) => extCore.installZip(skillsDir(), String(b64 || '')));
    H('studio:ext-create', (data) => extCore.createSkill(skillsDir(), data || {}));
    H('studio:ext-export', (id) => extCore.exportSkill(skillsDir(), String(id), path.join(dataBase(), 'exports')));
    H('studio:ext-remove', async (id) => { const sk = skillsEngine.listSkills(skillsDir()).find(x => x.id === String(id)); if (!sk) throw new Error('Skill nao encontrada.'); await shell.trashItem(sk.dir); return true; });
    H('studio:game-health', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return gameCore.gameHealth(pr.path); });
    H('studio:skills-list', () => { let active = []; try { active = JSON.parse(db.getSetting('skills_active', '[]')); } catch (e) {} return skillsEngine.listSkills(skillsDir()).map(sk => ({ id: sk.id, name: sk.name, description: sk.description, version: sk.version, permissions: sk.permissions, category: sk.category, dependencies: sk.dependencies, scripts: sk.scripts, active: active.includes(sk.id) })); });
    H('studio:skills-toggle', (id) => { const sid = String(id); let active = []; try { active = JSON.parse(db.getSetting('skills_active', '[]')); } catch (e) {} const on = !active.includes(sid); active = on ? active.concat([sid]) : active.filter(x => x !== sid); db.setSetting('skills_active', JSON.stringify(active)); return { id: sid, active: on }; });
    H('studio:skills-install', (id, content) => skillsEngine.installSkill(skillsDir(), String(id), String(content)));
    H('studio:skills-trust', (skillId) => { const cur = JSON.parse(db.getSetting('skills_trusted', '[]')); if (!cur.includes(String(skillId))) { cur.push(String(skillId)); db.setSetting('skills_trusted', JSON.stringify(cur)); } return cur; });
    H('studio:skills-run', async (pid, skillId, script, args) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const sk = skillsEngine.listSkills(skillsDir()).find(x => x.id === String(skillId)); if (sk) { const bundled = sk.dir.startsWith(__dirname); const trusted = JSON.parse(db.getSetting('skills_trusted', '[]')); if (!bundled && !trusted.includes(String(skillId))) throw new Error('NEXUS_SKILL_UNTRUSTED: skill personalizada ' + skillId + ' ainda nao foi marcada como confiavel.'); } const r = await skillsEngine.runSkillScript(skillsDir(), String(skillId), String(script), Array.isArray(args) ? args.map(String) : [], pr.path); skillsEngine.recordRun(db.raw, String(skillId), String(script), pr.id, r.ok, (r.out || r.err || '').slice(0, 300)); return r; });
    H('studio:skills-runs', () => skillsEngine.listRuns(db.raw));
    H('studio:teams-roles', () => teams.listRoles(db.raw));
    H('studio:teams-report', (pid) => teams.teamReport(db.raw, Number(pid)));
    H('studio:teams-reassign', (taskId, role) => teams.reassignTask(db.raw, Number(taskId), String(role))),
    H('studio:teams-role-create', (id, name, instructions) => teams.createRole(db.raw, String(id), String(name || ''), String(instructions || '')));
    H('studio:teams-list', (pid, runId) => teams.listTasks(db.raw, Number(pid), runId ? Number(runId) : 0));
    H('studio:teams-create', (pid, t) => teams.createTask(db.raw, Number(pid), t || {}));
    H('studio:teams-cancel', (tid) => teams.cancelTask(db.raw, Number(tid)));
    H('studio:teams-dispatch', async (pid, maxPar) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const useWt = db.getSetting('teams_worktrees', '0') === '1'; const wtMap = {}; if (useWt) { for (const t of teams.readyTasks(db.raw, pr.id)) { const wt = await worktrees.createWorktree(pr.path, t.id); if (wt.ok) { db.raw.prepare("UPDATE team_tasks SET worktree = ? WHERE id = ?").run(wt.dir, t.id); wtMap[t.id] = wt.dir; } } } return teams.dispatchReady(db.raw, pr, (t) => { const role = teams.getRole(db.raw, t.role) || { name: t.role, instructions: '' }; const sess = db.ensureSession(pr.id, 'role-' + t.role, role.name); const projForTask = wtMap[t.id] ? Object.assign({}, pr, { path: wtMap[t.id] }) : pr; let pack = { text: '' }; try { pack = ctxEngine.buildTaskContext(db.raw, pr, t.title + ' ' + t.body); } catch (e) {} const bt = bridge.sendTask({ projectKey: 'proj-' + pr.id + '-role-' + t.role, prompt: t.title + (t.body ? '\n\n' + t.body : ''), context: projectContext(projForTask, sess.name, 'dev') + '\n\n' + role.instructions + pack.text, timeoutSec: Math.min(7200, Math.max(60, Number(db.getSetting('task_timeout_sec', '1800')) || 1800)) }); db.addMessage(pr.id, sess.id, 'user', t.title, bt.id, 'equipe'); return bt.id; }, Math.max(1, Math.min(6, Number(maxPar || db.getSetting('teams_max_parallel', '2')) || 2))); });
    H('studio:worktree-merge', async (pid, taskId) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const m = await worktrees.mergeWorktree(pr.path, Number(taskId)); if (m.ok) { const rm = await worktrees.removeWorktree(pr.path, Number(taskId), true); return { merged: true, removed: rm.ok }; } return { merged: false, conflict: !!m.conflict, reason: m.reason }; });
    H('studio:teams-poll', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) return []; const running = teams.recoverRunning(db.raw, pr.id); const done = []; for (const t of running) { const reply = bridge.getReply(t.bridge_task_id); if (!reply) continue; const role = teams.getRole(db.raw, t.role) || { name: t.role }; const sess = db.ensureSession(pr.id, 'role-' + t.role, role.name); db.addMessage(pr.id, sess.id, 'assistant', reply.ok ? reply.reply : ('[Erro da ponte] ' + (reply.error || '')), t.bridge_task_id, 'equipe'); const res = teams.handleReply(db.raw, t.id, !!reply.ok, reply.ok ? reply.reply : (reply.error || '')); done.push({ taskId: t.id, state: res.state, role: t.role });
        if (reply.ok && t.run_id && t.kind === 'planeamento') { try { const ex = intel.expandPlan(db.raw, teams, pr, t.run_id, reply.reply); done.push({ taskId: t.id, state: 'plano-expandido:' + ex.source, role: 'architect' }); } catch (e) {} }
        if (reply.ok && t.run_id && t.kind === 'revisao') { try { const hr = intel.handleReviewResult(db.raw, teams, pr, t.run_id, t, reply.reply); done.push({ taskId: t.id, state: 'revisao:' + hr.action, role: 'qa' }); } catch (e) {} } if (t.run_id) { const prog = teams.planProgress(db.raw, t.run_id); if (prog.total && prog.concluidas === prog.total) teams.setRunState(db.raw, t.run_id, 'concluido'); } } return done; });
    H('studio:autopilot-create', (pid, goal, config) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return teams.createPlan(db.raw, pr, String(goal || ''), config || {}); });
    H('studio:intel-analyze', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); analysisCache.delete(pr.id); return projectAnalysis(pr); });
    H('studio:autopilot2-create', (pid, goal, level, mode) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); for (const run of db.raw.prepare("SELECT id, created_at, config FROM autopilot_runs WHERE project_id = ? AND state = 'a_correr'").all(pr.id)) { const cfg = JSON.parse(run.config || '{}'); if (cfg.maxDurationMin && (Date.now() - new Date(run.created_at + 'Z').getTime()) > cfg.maxDurationMin * 60000) teams.setRunState(db.raw, run.id, 'pausado'); } return intel.createAdaptivePlan(db.raw, teams, pr, String(goal || ''), { level: String(level || 'equilibrado'), mode: String(mode || 'build') }); });
    H('studio:autopilot-progress', (runId) => teams.planProgress(db.raw, Number(runId)));
    H('studio:autopilot-state', (runId, state) => teams.setRunState(db.raw, Number(runId), String(state)));
    H('studio:quality-detect', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return quality.detectTestCommands(pr.path); });
    H('studio:quality-run', async (pid, cmd) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const command = String(cmd || '').slice(0, 500); if (!command) throw new Error('Comando vazio.'); const t0 = Date.now(); const r = await runCommand(pr.path, command, 300000); const counts = quality.parseTestOutput(r.out + '\n' + r.err); const okFlag = r.code === 0 && (counts.failed === null || counts.failed === 0); const rec = quality.recordRun(db.raw, pr.id, { command, ok: okFlag, passed: counts.passed, failed: counts.failed, durationMs: Date.now() - t0, summary: (r.out || '') + (r.err || '') }); return { run: rec, code: r.code, out: String(r.out || '').slice(-4000), err: String(r.err || '').slice(-1000) }; });
    H('studio:quality-runs', (pid) => quality.listRuns(db.raw, Number(pid)));
    H('studio:visual-capture', async (pid, note) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const guest = webContents.getAllWebContents().find(c => c.getType() === 'webview'); if (!guest) throw new Error('Sem preview aberto para capturar. Abre a pre-visualizacao primeiro.'); const img = await guest.capturePage(); const pngBuf = img.toPNG(); const rel = '.nexus/captures/cap-' + Date.now() + '.png'; files.writeBase64(pr.path, rel, pngBuf.toString('base64')); const dir = path.join(pr.path, '.nexus', 'captures'); const entry = visual.addCapture(dir, path.basename(rel), { url: guest.getURL(), note: String(note || '') }); return { rel, entry }; });
    H('studio:visual-list', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return visual.listCaptures(path.join(pr.path, '.nexus', 'captures')); });
    H('studio:visual-diff', (pid, a, b, tol) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return visual.diffPixels(path.join(pr.path, '.nexus', 'captures'), String(a), String(b), Number(tol || 0)); });
    H('studio:visual-compare', (pid, a, b) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return visual.compare(path.join(pr.path, '.nexus', 'captures'), String(a), String(b)); });
    H('studio:term-open', (cwd, shellPref) => term.createSession({ cwd: R(cwd), shell: shellPref ? String(shellPref) : undefined, onData: (id, chunk) => { if (win && !win.isDestroyed()) win.webContents.send('term:data', { id, chunk }); }, onExit: (id, code) => { if (win && !win.isDestroyed()) win.webContents.send('term:exit', { id, code }); } }));
    H('studio:term-line', (id, line) => term.writeLine(String(id), String(line)));
    H('studio:term-raw', (id, data) => term.writeRaw(String(id), String(data)));
    H('studio:term-interrupt', (id) => term.interrupt(String(id), { onData: (nid, chunk) => { if (win && !win.isDestroyed()) win.webContents.send('term:data', { id: nid, chunk }); }, onExit: (nid, code) => { if (win && !win.isDestroyed()) win.webContents.send('term:exit', { id: nid, code }); } }));
    H('studio:term-close', (id) => term.close(String(id)));
    H('studio:term-list', () => term.list());
    H('studio:term-pty-available', () => term.ptyAvailable());
    H('studio:term-pty-open', (cwd, cols, rows) => term.createPtySession({ cwd: R(cwd), cols, rows, onData: (id, chunk) => { if (win && !win.isDestroyed()) win.webContents.send('term:pty-data', { id, chunk }); }, onExit: (id, code) => { if (win && !win.isDestroyed()) win.webContents.send('term:pty-exit', { id, code }); } }));
    H('studio:term-pty-write', (id, data) => term.ptyWrite(String(id), String(data)));
    H('studio:term-pty-resize', (id, cols, rows) => term.ptyResize(String(id), Number(cols), Number(rows)));
    H('studio:term-pty-close', (id) => term.ptyClose(String(id)));
    H('studio:term-pty-list', () => term.ptyList());
    H('studio:read', (root, rel) => files.readFile(R(root), String(rel)));
    H('studio:write', (root, rel, content, expectedHash) => files.writeFile(R(root), String(rel), String(content), expectedHash ? String(expectedHash) : undefined));
    H('studio:create', (root, rel) => files.writeFile(R(root), String(rel), ''));
    H('studio:delete', (root, rel) => files.deleteFile(R(root), String(rel)));
    H('studio:search', (root, q) => searchInFiles(R(root), String(q)));
    H('studio:md', (text) => renderMarkdown(String(text || '')));
    H('studio:term', (cwd, command) => runCommand(R(cwd), String(command).slice(0, 2000)));
    H('studio:git-status', (root) => git.gitStatus(R(root)));
    H('studio:git-diff', (root) => git.gitDiff(R(root)));
    H('studio:git-show', async (root, rel) => { const r = await git.git(R(root), ['show', 'HEAD:' + String(rel).replace(/\\/g, '/')]); return r.code === 0 ? r.out : null; });
    H('studio:editor-diagnose', (rel, content) => diag.diagnose(String(rel || ''), String(content || '')));
    H('studio:editor-format', (rel, content) => diag.formatContent(String(rel || ''), String(content || '')));
    H('studio:command-center', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const tasks = bridge.tasksHistory(50); const mine = tasks.filter(t => String(t.projectKey || '').startsWith('proj-' + pr.id + '-')); const teamTasks = db.raw.prepare('SELECT state, COUNT(*) AS n FROM team_tasks WHERE project_id = ? GROUP BY state').all(pr.id); const caps = visual.listCaptures(path.join(pr.path, '.nexus', 'captures')); const cps = checkpoints.list(dataBase(), pr.id); let analysis = null; try { analysis = projectAnalysis(pr); } catch (e) {} return { bridge: bridge.watcherState(), project: { name: pr.name, path: pr.path }, analysis, tasksActive: mine.filter(t => ['queued', 'sent', 'working'].includes(t.state)).length, tasksRecent: mine.slice(0, 8), teamByState: teamTasks, memory: ctxEngine.memoryHealth(db.raw, pr.id), captures: caps.length, checkpoints: cps.length, sessions: db.listSessions(pr.id).length }; });
    H('studio:automation-list', (pid) => automation.list(db.raw, Number(pid)));
    H('studio:automation-create', (pid, a) => automation.create(db.raw, Number(pid), a || {}));
    H('studio:automation-toggle', (id, on) => automation.setEnabled(db.raw, Number(id), !!on));
    H('studio:automation-remove', (id) => automation.remove(db.raw, Number(id)));
    H('studio:automation-runs', (id) => automation.listRuns(db.raw, Number(id)));
    H('studio:automation-open', (pid) => { openedProjects.add(Number(pid)); return { ok: true }; });
    H('studio:benchmark-info', () => ({ configs: benchmark.CONFIGS, tasks: benchmark.TASKS, report: benchmark.report(db.raw) }));
    H('studio:benchmark-score', (pid, taskId) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const task = benchmark.TASKS.find(t => t.id === String(taskId)); if (!task) throw new Error('Tarefa de benchmark desconhecida.'); return benchmark.scoreSubmission(pr.path, task, null); });
    H('studio:benchmark-record', (configId, taskId, data) => benchmark.record(db.raw, String(configId), String(taskId), data || {}));
    H('studio:perf-measure', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const list = perf.timeIt(() => files.listDir(pr.path, '.').length); const idx = perf.timeIt(() => ctxEngine.indexProject(db.raw, pr)); const search = perf.timeIt(() => ctxEngine.searchFiles(db.raw, pr.id, 'function', 5).length); return { listDirMs: list.ms, entries: list.result, indexMs: idx.ms, indexed: idx.result.indexed, searchMs: search.ms, hits: search.result, startupMs: Number(db.getSetting('startup_ms', '0')) || null }; });
    H('studio:projects-home', () => { const tasks = bridge.tasksHistory(100); return db.listProjects().map(pr => { let analysis = null; try { analysis = projectAnalysis(pr); } catch (e) {} const lastMsg = db.raw.prepare('SELECT MAX(created_at) AS m FROM messages WHERE project_id = ?').get(pr.id).m; const active = tasks.filter(t => String(t.projectKey || '').startsWith('proj-' + pr.id + '-') && ['queued', 'sent', 'working'].includes(t.state)).length; let thumb = null; let thumbAbs = null; try { const caps = visual.listCaptures(path.join(pr.path, '.nexus', 'captures')); if (caps.length) { thumb = caps[caps.length - 1].name; thumbAbs = path.join(pr.path, '.nexus', 'captures', thumb); } } catch (e) {} if (!thumbAbs) { try { const fsx = require('fs'); const exts = ['.png', '.jpg', '.jpeg', '.webp']; const scan = (dir, depth) => { if (depth > 2 || thumbAbs) return; for (const e of fsx.readdirSync(dir, { withFileTypes: true })) { if (thumbAbs) return; const fp = path.join(dir, e.name); if (e.isDirectory()) { if (!['node_modules', '.git', '.nexus', 'dist'].includes(e.name)) scan(fp, depth + 1); } else if (exts.includes(path.extname(e.name).toLowerCase())) { try { const sz = fsx.statSync(fp).size; if (sz >= 20480 && sz <= 3 * 1048576) thumbAbs = fp; } catch (err) {} } } }; scan(pr.path, 0); } catch (e) {} } return { id: pr.id, name: pr.name, path: pr.path, favorite: !!pr.favorite, archived: !!pr.archived, tags: pr.tags || '', created_at: pr.created_at, last_opened: pr.last_opened || '', lastActivity: lastMsg || pr.last_opened || pr.created_at, languages: analysis ? analysis.languages : [], frameworks: analysis ? analysis.frameworks : [], totalFiles: analysis ? analysis.totalFiles : null, activeTasks: active, thumb, thumbAbs }; }); });
    H('studio:project-meta', (pid, meta) => db.setProjectMeta(Number(pid), meta || {}));
    H('studio:project-touch', (pid) => { db.touchProject(Number(pid)); return { ok: true }; });
    H('studio:project-create-dir', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths.length) return null; const p = r.filePaths[0]; const proj = db.addProject(path.basename(p), p); db.ensureSession(proj.id, 'principal', 'Principal'); return proj; });
    H('studio:app-quit', () => { app.quit(); return { ok: true }; });
    H('studio:app-info', () => ({ version: require('./package.json').version, electron: process.versions.electron, node: process.versions.node, platform: process.platform, startupMs: Number(db.getSetting('startup_ms', '0')) || null }));
    H('studio:toggle-fullscreen', () => { const w = BrowserWindow.getFocusedWindow() || win; if (!w) return false; w.setFullScreen(!w.isFullScreen()); return w.isFullScreen(); });
    H('studio:is-fullscreen', () => { const w = BrowserWindow.getFocusedWindow() || win; return w ? w.isFullScreen() : false; });
    H('studio:new-window', () => { const w = new BrowserWindow({ width: 1400, height: 880, backgroundColor: '#181818', autoHideMenuBar: true, title: BRAND.title, icon: path.join(__dirname, 'renderer', 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, webviewTag: true } }); w.loadFile(path.join(__dirname, 'renderer', 'index.html')); return { ok: true }; });
    H('studio:templates-list', () => templates.listTemplates());
    H('studio:project-create-template', async (payload) => { const pl = payload || {}; let parent = pl.parentDir ? String(pl.parentDir) : null; if (!parent) { const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths.length) return null; parent = r.filePaths[0]; } const made = templates.createFromTemplate(parent, String(pl.name || ''), String(pl.templateId || 'vazio'), { description: pl.description, instructions: pl.instructions }); let git = { git: false }; if (pl.git) git = await templates.gitInit(made.dir); const proj = db.addProject(made.name, made.dir); db.ensureSession(proj.id, 'principal', 'Principal'); return { project: proj, files: made.files, git, sanitizedFrom: made.sanitizedFrom || null }; });
    H('studio:project-duplicate', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths.length) return null; const dest = path.join(r.filePaths[0], pr.name + ' copia'); const res = workspace.duplicateProject(pr.path, dest); const proj = db.addProject(path.basename(dest), dest); db.ensureSession(proj.id, 'principal', 'Principal'); return { project: proj, ...res }; });
    H('studio:project-delete-disk', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const pth = path.resolve(pr.path); if (pth.length < 12 || pth === path.resolve(app.getPath('home'))) throw new Error('Caminho recusado por seguranca: ' + pth); await shell.trashItem(pth); db.removeProject(pr.id); return { trashed: pth }; });
    H('studio:project-close-checks', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) return null; const tasks = bridge.tasksHistory(100).filter(t => String(t.projectKey || '').startsWith('proj-' + pr.id + '-') && ['queued', 'sent', 'working'].includes(t.state)); let gitDirty = null; try { const gst = await git.gitStatus(pr.path); gitDirty = gst && gst.isRepo ? String(gst.status || '').split('\n').filter(x => x.trim()).length : null; } catch (e) {} let cps = 0; try { cps = checkpoints.list(dataBase(), pr.id).length; } catch (e) {} return { runningTasks: tasks.length, gitDirty, checkpoints: cps, devServer: devServers.has(R(pr.path)) }; });
    H('studio:project-import-git', async (url) => { const u = String(url || '').trim(); if (!/^https:\/\//.test(u) && !/^git@/.test(u)) throw new Error('URL Git invalida.'); const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths.length) return null; const name = templates.sanitizeName(u.split('/').pop().replace(/\.git$/, '')); const dest = path.join(r.filePaths[0], name); if (fs.existsSync(dest)) throw new Error('Ja existe: ' + dest); const res = await term.runCommand(r.filePaths[0], 'git clone -- ' + JSON.stringify(u) + ' ' + JSON.stringify(name), 300000); if (res.code !== 0) throw new Error('git clone falhou: ' + String(res.out || '').slice(-300)); const proj = db.addProject(name, dest); db.ensureSession(proj.id, 'principal', 'Principal'); return { project: proj }; });
    H('studio:export-preview', (pid, scope) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const c = exporter.collect(pr.path, scope || 'completo'); return { files: c.included.length, bytes: c.totalBytes, excluded: c.excluded.slice(0, 40), warnings: c.warnings, sample: c.included.slice(0, 60) }; });
    H('studio:export-zip', async (pid, scope, ackSecrets) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const pre = exporter.collect(pr.path, scope || 'completo'); if (pre.warnings.length && ackSecrets !== true) throw new Error('Exportacao bloqueada: ' + pre.warnings.length + ' arquivo(s) com possiveis segredos detetados. Usa a pre-visualizacao do Export Center para reveres e confirmares.'); const r = await dialog.showSaveDialog(win, { defaultPath: pr.name.replace(/[^a-zA-Z0-9-_ ]/g, '') + '-' + (scope || 'completo') + '.zip', filters: [{ name: 'ZIP', extensions: ['zip'] }] }); if (r.canceled || !r.filePath) return null; try { const res = exporter.exportZip(pr.path, r.filePath, scope || 'completo', pr.name); db.addExport(pr.id, 'zip-' + (scope || 'completo'), res.dest, res.zipBytes, true, ''); return res; } catch (e) { db.addExport(pr.id, 'zip-' + (scope || 'completo'), r.filePath, 0, false, e.message); throw e; } });
    H('studio:export-conversation', async (pid, sessionId, format) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const fmt = ['md', 'txt', 'json', 'html'].includes(format) ? format : 'md'; const msgs = sessionId ? db.listMessages(pr.id, Number(sessionId)) : db.raw.prepare('SELECT * FROM messages WHERE project_id = ? ORDER BY id').all(pr.id); const sess = sessionId ? (db.listSessions(pr.id).find(x => x.id === Number(sessionId)) || {}) : {}; const title = pr.name + (sess.name ? ' — ' + sess.name : ' — todas as conversas'); const text = exporter.conversationText(msgs, fmt, title); const r = await dialog.showSaveDialog(win, { defaultPath: 'conversa.' + fmt }); if (r.canceled || !r.filePath) return null; fs.writeFileSync(r.filePath, text); db.addExport(pr.id, 'conversa-' + fmt, r.filePath, Buffer.byteLength(text), true, ''); return { dest: r.filePath, messages: msgs.length, bytes: Buffer.byteLength(text) }; });
    H('studio:export-assets', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] }); if (r.canceled || !r.filePaths.length) return null; const res = exporter.exportAssets(pr.path, path.join(r.filePaths[0], pr.name.replace(/[^a-zA-Z0-9-_ ]/g, '') + '-assets')); db.addExport(pr.id, 'assets', res.dest, 0, true, ''); return res; });
    H('studio:exports-history', () => db.listExports(50));
    H('studio:export-reveal', (dest) => { shell.showItemInFolder(String(dest)); return true; });
    H('studio:builds-detect', (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); return buildsCore.detect(pr.path); });
    H('studio:builds-run', async (pid, optionId, opts) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const res = await buildsCore.runBuild(pr.path, String(optionId), (cwd, cmd, timeout) => term.runCommand(cwd, cmd, timeout), opts || {}); db.addBuild(pr.id, res.option, res.label, res.code, res.artifact || '', res.size || 0); return res; });
    H('studio:builds-history', () => db.listBuilds(50));
    H('studio:diag-center', () => { const fsx = require('fs'); let dbBytes = 0; try { dbBytes = fsx.statSync(path.join(dataBase(), 'muse-studio.db')).size; } catch (e) {} let disk = null; try { const st = fsx.statfsSync(dataBase()); disk = { free: Number(st.bavail) * Number(st.bsize), total: Number(st.blocks) * Number(st.bsize) }; } catch (e) {} const counts = { projects: db.listProjects().length, longTasks: db.listLongTasks(null).length, unread: db.unreadNotifications(), exports: db.listExports ? db.listExports(1000).length : 0, builds: db.listBuilds ? db.listBuilds(1000).length : 0 }; return { version: app.getVersion(), platform: process.platform, arch: process.arch, node: process.versions.node, electron: process.versions.electron, dataDir: dataBase(), bridgeDir: bridgeDir(), dbBytes, disk, counts, bridge: bridge.status(), watcher: (() => { const st = bridge.status(); return { state: st.state, ageSec: st.ageSec, version: st.version }; })(), uptimeSec: Math.round(process.uptime()), memMB: Math.round(process.memoryUsage().rss / 1048576), providers: providers.list(), gadgetMode: platform.musegadgetMode(process.platform), recentErrors: bridge.tasksHistory(100).filter(t => t.state === 'error').slice(0, 8).map(t => ({ id: t.taskId, at: t.updatedAt, projectKey: t.projectKey })) }; });
    H('studio:diag-report', () => { const fsx = require('fs'); const dir = path.join(dataBase(), 'exports'); fsx.mkdirSync(dir, { recursive: true }); const rep = { generatedAt: new Date().toISOString(), app: app.getVersion(), platform: process.platform, bridgeAlive: (() => { try { return !!bridge.status().alive; } catch (e) { return false; } })(), projects: db.listProjects().length, note: 'Relatorio de diagnostico sem segredos: nao inclui prompts, conteudos de arquivos, chaves nem tokens.' }; const out = path.join(dir, 'relatorio-diagnostico.json'); fsx.writeFileSync(out, JSON.stringify(rep, null, 2)); return out; });
    H('studio:doctor', () => { const fsx = require('fs'); const st = (() => { try { return bridge.status(); } catch (e) { return {}; } })(); let writable = false; try { const probe = path.join(dataBase(), '.doctor-probe'); fsx.writeFileSync(probe, 'ok'); fsx.rmSync(probe, { force: true }); writable = true; } catch (e) {} let diskFree = null; try { const sx = fsx.statfsSync(dataBase()); diskFree = Number(sx.bavail) * Number(sx.bsize); } catch (e) {} let dbExists = false; try { dbExists = fsx.existsSync(path.join(dataBase(), 'muse-studio.db')); } catch (e) {} return doctor.runChecks({ platform: process.platform, arch: process.arch, dataDir: dataBase(), dataWritable: writable, dbExists, diskFreeBytes: diskFree, bridgeDir: bridgeDir(), bridgeDirExists: (() => { try { return fsx.existsSync(bridgeDir()); } catch (e) { return false; } })(), bridgeAlive: !!st.alive, bridgeVersion: st.version, watcherAgeSec: st.ageSec, musegadgetMode: platform.musegadgetMode(process.platform) }); });
    H('studio:updates-check', async () => { const https = require('https'); const json = await new Promise((resolve, reject) => { const req = https.get('https://api.github.com/repos/ViniRChaves/muse-studio-v/releases/latest', { headers: { 'User-Agent': 'Muse-Studio-V', 'Accept': 'application/vnd.github+json' }, timeout: 8000 }, (res) => { let body = ''; res.on('data', (c) => { body += c; if (body.length > 1048576) req.destroy(new Error('resposta demasiado grande')); }); res.on('end', () => { if (res.statusCode !== 200) return reject(new Error('GitHub respondeu ' + res.statusCode)); try { resolve(JSON.parse(body)); } catch (e) { reject(e); } }); }); req.on('timeout', () => req.destroy(new Error('tempo limite'))); req.on('error', reject); }); const rel = updates.parseRelease(json); if (!rel) throw new Error('Release invalida.'); const current = app.getVersion(); return { current, latest: rel.version, newer: updates.isNewer(rel.version, current), release: rel, assets: updates.pickAssets(rel.assets, process.platform, process.arch) }; });
    H('studio:setup-info', async () => { const info = { platform: process.platform, arch: process.arch, musegadgetMode: platform.musegadgetMode(process.platform), shells: platform.availableShells(process.platform), dataDir: dataBase(), bridgeDir: bridgeDir(), bridgeAlive: (() => { try { return !!bridge.status().alive; } catch (e) { return false; } })(), wslDistros: [], wslPicked: null }; if (process.platform === 'win32') { try { const { execFile } = require('child_process'); const out = await new Promise((resolve) => { execFile('wsl.exe', ['-l', '-q'], { timeout: 6000, encoding: 'buffer' }, (err, stdout) => resolve(err ? '' : stdout.toString('utf16le'))); }); info.wslDistros = platform.parseWslList(out); info.wslPicked = platform.pickWslDistro(info.wslDistros, db.getSetting('wsl_distro', '')); } catch (e) {} } return info; });
    H('studio:checkpoint-file', (pid, root, cpId, rel) => checkpoints.readFile(dataBase(), Number(pid), String(cpId), String(rel)));
    H('studio:git-log', async (pid) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); try { const r = await git.git(pr.path, ['log', '-30', '--format=%H%x09%ad%x09%s', '--date=short']); if (r.code !== 0) return { error: 'Sem historico Git neste projeto.' }; return String(r.out || '').split('\n').filter(Boolean).map(l => { const parts = l.split('	'); return { hash: parts[0], date: parts[1], subject: parts.slice(2).join('	') }; }); } catch (e) { return { error: 'Sem historico Git ou git indisponivel.' }; } });
    H('studio:git-file-at', async (pid, hash, rel) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); if (!/^[0-9a-f]{7,40}$/i.test(String(hash))) throw new Error('Hash invalido.'); const r = await git.git(pr.path, ['show', String(hash) + ':' + String(rel)]); if (r.code !== 0) throw new Error('Nao foi possivel ler essa versao: ' + String(r.err || '').slice(0, 160)); const content = String(r.out || ''); if (content.length > 2000000) throw new Error('Arquivo demasiado grande nessa versao.'); return content; });
    H('studio:open-data-dir', () => shell.openPath(dataBase()));
    H('studio:open-bridge-dir', () => shell.openPath(bridgeDir()));
    H('studio:notify-list', () => ({ items: db.listNotifications(60), unread: db.unreadNotifications() }));
    H('studio:notify-add', (kind, title, body, pid) => db.addNotification(kind, title, body, pid || null));
    H('studio:notify-read', () => { db.markNotificationsRead(); return true; });
    H('studio:notify-clear', () => { db.clearNotifications(); return true; });
    H('studio:settings-delete-prefix', (prefix) => db.deleteSettingsByPrefix(String(prefix)));
    H('studio:session-folder', (sid, folder) => db.setSessionFolder(Number(sid), folder));
    H('studio:long-create', (pid, sid, title, steps, maxAttempts) => { const pr = db.listProjects().find(x => x.id === Number(pid)); if (!pr) throw new Error('Projeto nao encontrado.'); const sess = db.listSessions(pr.id).find(x => x.id === Number(sid)) || db.ensureSession(pr.id, 'principal', 'Principal'); const clean = (Array.isArray(steps) ? steps : []).map(x => ({ title: String(x.title || x).slice(0, 140), prompt: String(x.prompt || x.title || x).slice(0, 3000), state: 'pendente', attempts: 0 })).filter(x => x.title); if (!clean.length) throw new Error('Sem etapas.'); const t = db.createLongTask({ project_id: pr.id, session_id: sess.id, project_key: 'proj-' + pr.id + '-' + sess.key, title: String(title || 'Tarefa longa').slice(0, 140), plan: JSON.stringify({ steps: clean }), max_attempts: Math.min(5, Math.max(0, Number(maxAttempts) || 2)) }); return t; });
    H('studio:long-list', () => db.listLongTasks(null).map(t => { const pr = db.listProjects().find(x => x.id === t.project_id); let total = 0, done = 0; try { const pl = JSON.parse(t.plan); total = (pl.steps || []).length; done = (pl.steps || []).filter(x => x.state === 'feita').length; } catch (e) {} return { ...t, projectName: pr ? pr.name : '?', total, done }; }));
    H('studio:long-control', (id, action) => { const t = db.getLongTask(Number(id)); if (!t) throw new Error('Tarefa longa nao encontrada.'); if (action === 'pausar') db.updateLongTask(t.id, { state: 'pausada' }); if (action === 'retomar') db.updateLongTask(t.id, { state: 'ativa' }); if (action === 'cancelar') { if (t.current_task_id) { try { bridge.cancelTask(t.current_task_id); } catch (e) {} } db.updateLongTask(t.id, { state: 'cancelada', current_task_id: '' }); } return db.getLongTask(t.id); });
    H('studio:tasks-global', () => { const names = {}; for (const pr of db.listProjects()) names[pr.id] = pr.name; return bridge.tasksHistory(100).map(t => { const m = /^proj-(\d+)-(.+)$/.exec(String(t.projectKey || '')); return { ...t, projectId: m ? Number(m[1]) : null, projectName: m ? (names[Number(m[1])] || '?') : '-', sessionKey: m ? m[2] : '' }; }); });
    H('studio:diff', (a, b) => diffLines(String(a || ''), String(b || '')));
    H('studio:checkpoints', (pid, root) => checkpoints.list(dataBase(), Number(pid)));
    H('studio:checkpoint-create', (pid, root, label) => checkpoints.create(dataBase(), Number(pid), R(root), String(label || ''), { retention: { keepLast: Number(db.getSetting('tm_keep', '30')) || 30, maxBytes: (Number(db.getSetting('tm_max_mb', '2048')) || 2048) * 1048576 } }));
    H('studio:checkpoint-restore', (pid, root, cpId) => checkpoints.restore(dataBase(), Number(pid), R(root), String(cpId)));
    H('studio:checkpoint-verify', (pid, cpId) => checkpoints.verify(dataBase(), Number(pid), String(cpId)));
    H('studio:checkpoint-diff', (pid, root, cpId) => checkpoints.diff(dataBase(), Number(pid), R(root), String(cpId)));
    H('studio:checkpoint-restore-file', (pid, root, cpId, rel) => checkpoints.restoreFile(dataBase(), Number(pid), R(root), String(cpId), String(rel)));
    H('studio:checkpoint-remove', (pid, cpId) => checkpoints.remove(dataBase(), Number(pid), String(cpId)));
    H('studio:checkpoint-prune', (pid) => checkpoints.prune(dataBase(), Number(pid), { keepLast: Number(db.getSetting('tm_keep', '30')) || 30, maxBytes: (Number(db.getSetting('tm_max_mb', '2048')) || 2048) * 1048576 }));
    H('studio:tools', () => tools.detectTools());
    H('studio:tool-launch', (exe) => tools.launchTool(String(exe)));
    H('studio:chat-history', (pid, sid, limit, beforeId) => db.listMessages(Number(pid), Number(sid), Math.min(500, Number(limit) || 100), beforeId ? Number(beforeId) : null));
    H('studio:chat-search', (pid, q) => db.searchMessages(Number(pid), String(q)));
    H('studio:chat-send', async (pid, sid, text, mode, attachRels, imageRel) => {
      const project = db.listProjects().find(p => p.id === Number(pid));
      if (!project) throw new Error('Projeto nao encontrado.');
      const session = db.listSessions(project.id).find(s => s.id === Number(sid)) || db.ensureSession(project.id, 'principal', 'Principal');
      const prompt0 = String(text || '');
      if (!prompt0.trim()) throw new Error('Mensagem vazia.');
      if (prompt0.length > 120000) throw new Error('Mensagem demasiado longa: ' + prompt0.length + ' caracteres (limite explicito de 120000). Divide a instrucao; nada foi enviado nem truncado.');
      if (db.getSetting('auto_checkpoint', '1') === '1') { try { checkpoints.create(dataBase(), project.id, project.path, 'auto antes de tarefa'); } catch (e) {} }
      let prompt = prompt0;
      if ((attachRels || []).length > 10) throw new Error('Demasiados anexos: limite explicito de 10 arquivos.');
      for (const rel of (attachRels || [])) {
        try { const f = files.readFile(project.path, String(rel)); prompt += '\n\n--- Arquivo anexado @' + rel + ' ---\n' + f.content; } catch (e) {}
      }
      let imageWsl = null;
      if (imageRel) {
        try {
          const src = files.resolveInside(project.path, String(imageRel));
          const attachDir = path.join(bridgeDir(), 'attach'); fs.mkdirSync(attachDir, { recursive: true });
          const dest = path.join(attachDir, 'img-' + Date.now() + path.extname(src));
          fs.copyFileSync(src, dest);
          imageWsl = winToWsl(dest);
        } catch (e) {}
      }
      let ctxPack = { text: '', stats: { memories: 0, files: 0, chars: 0, omitted: 0 } }; try { ctxPack = ctxEngine.buildTaskContext(db.raw, project, prompt0); } catch (e) {}
      let skillPack = { text: '', stats: { active: 0, included: 0, omitted: 0 } }; try { const act = JSON.parse(db.getSetting('skills_active', '[]')); skillPack = skillsEngine.buildSkillContext(skillsDir(), Array.isArray(act) ? act : []); } catch (e) {}
      let analysisText = ''; if (['code', 'build', 'deep', 'game', 'dev'].includes(String(mode || 'chat'))) { try { analysisText = '\n\n' + intel.analysisSummary(projectAnalysis(project)); } catch (e) {} }
      const task = bridge.sendTask({ projectKey: 'proj-' + project.id + '-' + session.key, prompt, context: projectContext(project, session.name, mode || 'chat') + ctxPack.text + skillPack.text + analysisText, timeoutSec: Math.min(7200, Math.max(60, Number(db.getSetting('task_timeout_sec', '1800')) || 1800)), imageWsl });
      db.addMessage(project.id, session.id, 'user', prompt0, task.id, mode || 'chat');
      return { taskId: task.id, sessionId: session.id, deduplicated: !!task.deduplicated, contextUsed: ctxPack.stats, skillsUsed: skillPack.stats };
    });
    H('studio:chat-poll', (pid, sid, taskId) => {
      const reply = bridge.getReply(String(taskId));
      const st = bridge.taskStatus(String(taskId));
      if (!reply) return { done: false, state: st ? st.state : 'queued' };
      const existing = db.raw.prepare('SELECT id FROM messages WHERE task_id = ? AND role = ?').get(String(taskId), 'assistant');
      if (!existing) { try { if (db.getSetting('ctx_diary_auto', '1') === '1') { const pr2 = db.listProjects().find(x => x.id === Number(pid)); const first = db.raw.prepare('SELECT content FROM messages WHERE task_id = ? AND role = ?').get(String(taskId), 'user'); if (pr2 && first) ctxEngine.addMemory(db.raw, pr2.id, 'diario', (reply.ok ? 'Tarefa concluida' : 'Tarefa com erro'), String(first.content).slice(0, 280)); } } catch (e) {}
      db.addMessage(Number(pid), Number(sid), 'assistant', reply.ok ? reply.reply : (reply.uncertain ? (reply.error || 'sem resposta') : ('[Erro da ponte] ' + (reply.error || 'sem resposta'))), String(taskId)); }
      return { done: true, ok: reply.ok, reply: reply.reply, error: reply.error, cancelled: !!reply.cancelled, interrupted: !!reply.interrupted, uncertain: !!reply.uncertain, recovered: !!reply.recovered, state: st ? st.state : 'done', startedAt: st ? st.startedAt : null, finishedAt: reply.finishedAt };
    });
    H('studio:chat-cancel', (taskId) => bridge.cancelTask(String(taskId)));
    H('studio:chat-active', () => bridge.activeTasks());
    H('studio:events', () => bridge.events(80));
    H('studio:tasks-history', () => bridge.tasksHistory(60));
    H('studio:bridge-ensure', () => ensureBridge());
    H('studio:bridge-diag', async () => ({ status: bridge.status(), bridgeDir: bridgeDir(), wslOk: wslOk === null ? await checkWsl() : wslOk, watcherLog: (() => { try { return fs.readFileSync(path.join(bridgeDir(), 'watcher-boot.log'), 'utf8').slice(-800); } catch (e) { return ''; } })() }));
    H('studio:project-remove', (pid) => db.removeProject(Number(pid)));
    H('studio:session-rename', (sid, name) => db.renameSession(Number(sid), String(name || '').slice(0, 40)));
    H('studio:session-favorite', (sid, fav) => db.setSessionFavorite(Number(sid), !!fav));
    H('studio:chat-clear', (pid, sid) => db.clearMessages(Number(pid), Number(sid)));
    H('studio:chat-delete-message', (mid) => db.deleteMessage(Number(mid)));
    H('studio:file-create', (root, rel) => files.createFile(R(root), String(rel)));
    H('studio:dir-create', (root, rel) => files.createDir(R(root), String(rel)));
    H('studio:file-rename', (root, rel, name) => files.rename(R(root), String(rel), String(name)));
    H('studio:file-duplicate', (root, rel) => files.duplicate(R(root), String(rel)));
    H('studio:file-copy', (root, rel, destDir) => files.copyInto(R(root), String(rel), String(destDir || '.')));
    H('studio:file-move', (root, rel, destDir) => files.moveInto(R(root), String(rel), String(destDir || '.')));
    H('studio:file-stat', (root, rel) => files.statOf(R(root), String(rel)));
    H('studio:file-write64', (root, rel, b64) => files.writeBase64(R(root), String(rel), String(b64)));
    H('studio:file-copy-in', (root, absSrc, destDir) => files.copyExternalIn(R(root), String(absSrc), String(destDir || '.')));
    H('studio:file-trash', async (root, rel) => { const abs = files.resolveInside(R(root), String(rel)); await shell.trashItem(abs); return { trashed: rel }; });
    H('studio:reveal', (root, rel) => { const abs = files.resolveInside(R(root), String(rel || '.')); shell.showItemInFolder(abs); return true; });
    H('studio:notify', (title, body) => { try { if (Notification.isSupported()) new Notification({ title: String(title || 'MUSE STUDIO'), body: String(body || '') }).show(); } catch (e) {} return true; });
    H('studio:pick-file', async () => { const r = await dialog.showOpenDialog(win, { properties: ['openFile'] }); return r.canceled ? null : r.filePaths[0]; });
    H('studio:settings-get', (k, fb) => db.getSetting(String(k), fb));
    H('studio:settings-set', (k, v) => { db.setSetting(String(k), String(v)); return true; });
    H('studio:guardian-get', () => { const { resolveCaps, PROFILES } = require('./core/permissions'); const profile = db.getSetting('guardian_profile', 'workspace'); let custom = {}; try { custom = JSON.parse(db.getSetting('guardian_custom', '{}')); } catch (e) {} return { profile, caps: resolveCaps(profile, custom), profiles: Object.keys(PROFILES).concat(['custom']), recent: auditLog().recent(30) }; });
    H('studio:guardian-set', (profile, custom) => { const p = String(profile || 'workspace'); if (!['readonly', 'workspace', 'developer', 'administrative', 'custom'].includes(p)) throw new Error('Perfil Guardian invalido.'); db.setSetting('guardian_profile', p); if (custom && typeof custom === 'object') db.setSetting('guardian_custom', JSON.stringify(custom)); return { profile: p }; });
    H('studio:devserver-start', (root, command) => {
      const key = R(root);
      if (devServers.has(key)) return { already: true, logs: devServers.get(key).logs.slice(-100) };
      const child = spawn(String(command || 'python -m http.server 5173'), { cwd: key, shell: process.platform === 'win32' ? 'cmd.exe' : '/bin/bash' });
      const rec = { child, logs: [] };
      const push = (d) => { rec.logs.push(String(d)); if (rec.logs.length > 300) rec.logs.shift(); if (win && !win.isDestroyed()) win.webContents.send('devserver:log', { root: key, chunk: String(d) }); };
      child.stdout.on('data', push); child.stderr.on('data', push);
      child.on('close', (code) => { devServers.delete(key); push('\n[servidor terminou: ' + code + ']\n'); });
      devServers.set(key, rec);
      return { started: true };
    });
    H('studio:devserver-stop', (root) => { const rec = devServers.get(R(root)); if (rec) { try { rec.child.kill(); } catch (e) {} devServers.delete(R(root)); return { stopped: true }; } return { stopped: false }; });
    H('studio:devserver-logs', (root) => { const rec = devServers.get(R(root)); return rec ? rec.logs.slice(-150) : []; });
    H('studio:open-external', async (p) => { const ap = path.resolve(String(p)); const okp = db.listProjects().some(pp => { const rr = path.resolve(pp.path); return ap.toLowerCase() === rr.toLowerCase() || ap.toLowerCase().startsWith(rr.toLowerCase() + path.sep.toLowerCase()); }); if (!okp) G('outsideRoot', 'open-external', ap); await shell.openPath(ap); return true; });
    H('studio:open-url', async (u) => { await shell.openExternal(assertHttpUrl(u)); return true; });
    app.on('web-contents-created', (_e, contents) => {
      if (contents.getType() === 'window') {
        contents.on('will-attach-webview', (_ev, wp) => { delete wp.preload; wp.nodeIntegration = false; wp.contextIsolation = true; wp.sandbox = true; });
      }
      if (contents.getType() === 'webview') {
        contents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
        contents.on('will-navigate', (ev, url) => { if (!/^(file:|http:\/\/localhost|http:\/\/127\.)/.test(url)) { ev.preventDefault(); shell.openExternal(url); } });
        contents.session.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
        contents.on('console-message', (_ev, level, message) => { if (win && !win.isDestroyed()) win.webContents.send('preview:console', { level, message: String(message).slice(0, 500) }); });
      }
    });
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('before-quit', () => { for (const rec of devServers.values()) { try { rec.child.kill(); } catch (e) {} } try { term.ptyCloseAll(); } catch (e) {} try { term.closeAll(); } catch (e) {} });
  app.on('will-quit', () => { for (const rec of devServers.values()) { try { rec.child.kill(); } catch (e) {} } try { term.ptyCloseAll(); } catch (e) {} try { term.closeAll(); } catch (e) {} if (db) { try { db.close(); } catch (e) {} } });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
