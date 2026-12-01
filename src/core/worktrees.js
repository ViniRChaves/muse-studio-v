'use strict';
// NEXUS 4.1 — Git worktrees (N3): isolamento REAL entre sessoes paralelas.
// Cada tarefa pode trabalhar numa worktree propria (branch nexus-task-<id>)
// dentro de .nexus-worktrees/ do projeto; no fim, a branch e integrada por
// merge --no-ff. Se o projeto nao for um repositorio Git (ou o git faltar),
// as funcoes devolvem { ok:false, reason } e o fluxo segue SEM isolamento —
// declarado, nunca simulado. Comandos via execFile (sem shell).
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');
function git(cwd, args) { return new Promise((resolve) => { execFile('git', args, { cwd, windowsHide: true, timeout: 60000 }, (err, stdout, stderr) => resolve({ ok: !err, out: String(stdout || ''), err: String(stderr || (err && err.message) || '') })); }); }
async function isGitRepo(projectPath) { const r = await git(projectPath, ['rev-parse', '--is-inside-work-tree']); return r.ok && /true/.test(r.out); }
function worktreeDir(projectPath, taskId) { return path.join(projectPath, '.nexus-worktrees', 'task-' + taskId); }
async function createWorktree(projectPath, taskId) {
  if (!(await isGitRepo(projectPath))) return { ok: false, reason: 'projeto nao e um repositorio Git' };
  const dir = worktreeDir(projectPath, taskId); const branch = 'nexus-task-' + taskId;
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  const r = await git(projectPath, ['worktree', 'add', dir, '-b', branch]);
  if (!r.ok) return { ok: false, reason: r.err.slice(0, 300) };
  return { ok: true, dir, branch };
}
async function mergeWorktree(projectPath, taskId) {
  const branch = 'nexus-task-' + taskId;
  const st = await git(projectPath, ['status', '--porcelain']);
  if (!st.ok) return { ok: false, reason: st.err.slice(0, 300) };
  const m = await git(projectPath, ['merge', '--no-ff', '-m', 'NEXUS: integrar tarefa ' + taskId + ' (' + branch + ')', branch]);
  if (!m.ok) { await git(projectPath, ['merge', '--abort']); return { ok: false, conflict: true, reason: 'conflito de merge — integracao abortada, branch preservada: ' + m.err.slice(0, 300) }; }
  return { ok: true };
}
async function removeWorktree(projectPath, taskId, deleteBranch) {
  const dir = worktreeDir(projectPath, taskId);
  const r = await git(projectPath, ['worktree', 'remove', '--force', dir]);
  if (deleteBranch) await git(projectPath, ['branch', '-d', 'nexus-task-' + taskId]);
  return { ok: r.ok, reason: r.ok ? '' : r.err.slice(0, 200) };
}
module.exports = { isGitRepo, createWorktree, mergeWorktree, removeWorktree, worktreeDir };
