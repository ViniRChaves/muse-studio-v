'use strict';
// Central de ferramentas: deteta programas REAIS instalados (where/which +
// caminhos conhecidos) e permite abri-los. Nada e listado sem prova.
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const CANDIDATES = [
  { id: 'powershell', name: 'PowerShell', cli: true, cmds: ['powershell'], paths: ['C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'] },
  { id: 'cmd', name: 'CMD', cli: false, cmds: [], paths: ['C:\\Windows\\System32\\cmd.exe'] },
  { id: 'wsl', name: 'WSL (Ubuntu)', cli: true, cmds: ['wsl'], paths: ['C:\\Windows\\System32\\wsl.exe'] },
  { id: 'paint', name: 'Paint', cli: false, cmds: ['mspaint'], paths: ['C:\\Windows\\System32\\mspaint.exe'] },
  { id: 'python', cli: true, name: 'Python', cmds: ['python', 'python3', 'py'] },
  { id: 'node', cli: true, name: 'Node.js', cmds: ['node'] },
  { id: 'git', cli: true, name: 'Git', cmds: ['git'] },
  { id: 'ffmpeg', cli: true, name: 'FFmpeg', cmds: ['ffmpeg'] },
  { id: 'docker', cli: true, name: 'Docker', cmds: ['docker'] },
  { id: 'code', cli: true, name: 'VS Code', cmds: ['code'] },
  { id: 'godot', cli: true, name: 'Godot', cmds: ['godot'], paths: ['C:\\Program Files\\Godot\\Godot.exe', 'C:\\Program Files (x86)\\Steam\\steamapps\\common\\Godot Engine\\godot.windows.opt.tools.64.exe'] },
  { id: 'blender', cli: true, name: 'Blender', cmds: ['blender'], paths: ['C:\\Program Files\\Blender Foundation\\Blender 4.2\\blender.exe', 'C:\\Program Files\\Blender Foundation\\Blender 4.0\\blender.exe', 'C:\\Program Files\\Blender Foundation\\Blender\\blender.exe'] },
  { id: 'chrome', name: 'Google Chrome', cli: false, cmds: [], paths: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'] },
  { id: 'edge', name: 'Microsoft Edge', cli: false, cmds: [], paths: ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'] }
];
function lookup(cmd) {
  return new Promise((resolve) => {
    const finder = process.platform === 'win32' ? 'where' : 'which';
    execFile(finder, [cmd], { timeout: 6000, windowsHide: true }, (err, stdout) => {
      if (err) return resolve(null);
      const first = String(stdout).split(/\r?\n/).map(s => s.trim()).filter(Boolean)[0];
      resolve(first || null);
    });
  });
}
function version(exe) {
  return new Promise((resolve) => {
    execFile(exe, ['--version'], { timeout: 6000, windowsHide: true }, (err, stdout, stderr) => {
      const t = String(stdout || stderr || '').split(/\r?\n/)[0].trim();
      resolve(err && !t ? '' : t.slice(0, 80));
    });
  });
}
async function detectTools() {
  const out = [];
  for (const c of CANDIDATES) {
    let exe = null;
    for (const cmd of c.cmds) { exe = await lookup(cmd); if (exe) break; }
    if (!exe && c.paths) for (const p of c.paths) if (fs.existsSync(p)) { exe = p; break; }
    if (exe) out.push({ id: c.id, name: c.name, exe, version: c.cli ? await version(exe) : '' });
    else out.push({ id: c.id, name: c.name, exe: null, version: '' });
  }
  return out;
}
function launchTool(exe, args = []) {
  const child = spawn(exe, args, { detached: true, stdio: 'ignore', shell: false, windowsHide: true });
  child.unref();
  return true;
}
module.exports = { detectTools, launchTool };
