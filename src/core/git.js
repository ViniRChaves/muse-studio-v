'use strict';
const { execFile } = require('child_process');
function git(root, args) {
  return new Promise((resolve) => {
    execFile('git', ['-C', root].concat(args), { timeout: 20000, maxBuffer: 2097152 }, (err, stdout, stderr) => {
      resolve({ code: err ? (err.code || 1) : 0, out: String(stdout || ''), err: String(stderr || '') });
    });
  });
}
async function gitStatus(root) {
  const inside = await git(root, ['rev-parse', '--is-inside-work-tree']);
  if (inside.code !== 0) return { isRepo: false };
  const st = await git(root, ['status', '--porcelain=v1', '-b']);
  const log = await git(root, ['log', '--oneline', '-15']);
  return { isRepo: true, status: st.out, log: log.out };
}
async function gitDiff(root) { const d = await git(root, ['diff', '--no-color']); return d.out || (await git(root, ['diff', '--staged', '--no-color'])).out; }
async function gitInit(root) { return git(root, ['init']); }
module.exports = { gitStatus, gitDiff, gitInit, git };
