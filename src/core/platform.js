'use strict';
/* Platform Adapter (PUBLIC READY, seccao 5).
   Unico ponto do nucleo que conhece o sistema operativo. Funcoes puras:
   a plataforma e o ambiente sao injetaveis (plat, env) para testes
   deterministicos em qualquer maquina. Nada aqui assume caminhos da
   maquina do autor; os diretorios seguem as convencoes de cada SO
   (APPDATA no Windows, Library no macOS, XDG no Linux).
   No Electron, app.getPath('userData') continua a ser a fonte dos dados
   da app; este modulo fornece as resolucoes equivalentes para contextos
   sem Electron (watcher, testes, ferramentas) e as decisoes por SO. */
const path = require('path');

function id(plat) {
  const p = plat || process.platform;
  return p === 'win32' || p === 'darwin' ? p : 'linux';
}
function isWindows(plat) { return id(plat) === 'win32'; }
function isMac(plat) { return id(plat) === 'darwin'; }
function isLinux(plat) { return id(plat) === 'linux'; }
function pathFor(plat) { return isWindows(plat) ? path.win32 : path.posix; }

function appDirs(opts) {
  const o = opts || {};
  const plat = id(o.plat);
  const env = o.env || process.env;
  const P = pathFor(plat);
  const home = o.home || env.HOME || env.USERPROFILE || '';
  const name = o.appName || 'muse-studio';
  if (plat === 'win32') {
    const roaming = env.APPDATA || P.join(home, 'AppData', 'Roaming');
    const local = env.LOCALAPPDATA || P.join(home, 'AppData', 'Local');
    return { config: P.join(roaming, name), data: P.join(roaming, name), cache: P.join(local, name, 'Cache'), home };
  }
  if (plat === 'darwin') {
    const support = P.join(home, 'Library', 'Application Support', name);
    return { config: support, data: support, cache: P.join(home, 'Library', 'Caches', name), home };
  }
  const cfg = env.XDG_CONFIG_HOME || P.join(home, '.config');
  const dat = env.XDG_DATA_HOME || P.join(home, '.local', 'share');
  const cac = env.XDG_CACHE_HOME || P.join(home, '.cache');
  return { config: P.join(cfg, name), data: P.join(dat, name), cache: P.join(cac, name), home };
}

/* Diretorio por omissao da bridge numa instalacao nova: dentro dos dados
   da app (portavel entre SOs). Instalacoes existentes resolvem antes os
   candidatos legados (ver main.js bridgeDir). */
function defaultBridgeDir(opts) {
  const o = opts || {};
  const dirs = o.dirs || appDirs(o);
  return pathFor(o.plat).join(dirs.data, 'bridge');
}

const SHELLS = {
  win32: {
    powershell: { file: 'powershell.exe', args: ['-NoLogo'] },
    cmd: { file: 'cmd.exe', args: [] }
  },
  darwin: {
    zsh: { file: '/bin/zsh', args: [] },
    bash: { file: '/bin/bash', args: [] },
    sh: { file: '/bin/sh', args: [] }
  },
  linux: {
    bash: { file: '/bin/bash', args: [] },
    zsh: { file: '/bin/zsh', args: [] },
    sh: { file: '/bin/sh', args: [] }
  }
};
/* Resolve uma preferencia de shell; devolve null quando a shell nao e
   aplicavel na plataforma (nunca finge disponibilidade). */
function shellFor(pref, plat, env) {
  const p = id(plat);
  const table = SHELLS[p];
  if (pref) {
    const hit = table[String(pref).toLowerCase()];
    return hit ? { file: hit.file, args: hit.args.slice(), id: String(pref).toLowerCase() } : null;
  }
  if (p === 'win32') return { file: 'powershell.exe', args: ['-NoLogo'], id: 'powershell' };
  const sh = (env || process.env).SHELL || '';
  if (sh && table[sh.split('/').pop()]) { const t = table[sh.split('/').pop()]; return { file: sh, args: t.args.slice(), id: sh.split('/').pop() }; }
  const first = Object.keys(table)[0];
  return { file: table[first].file, args: table[first].args.slice(), id: first };
}
function availableShells(plat) { return Object.keys(SHELLS[id(plat)]); }

function openExternal(plat, target) {
  const p = id(plat);
  if (p === 'win32') return { file: 'cmd.exe', args: ['/c', 'start', '', String(target)] };
  if (p === 'darwin') return { file: 'open', args: [String(target)] };
  return { file: 'xdg-open', args: [String(target)] };
}

/* wsl.exe -l -q emite UTF-16 com NULs; a leitura tolerante fica aqui para
   ser testavel. docker-desktop* nao e uma distro de trabalho. */
function parseWslList(text) {
  return String(text || '').replace(/\0/g, '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
}
function pickWslDistro(list, preferred) {
  const names = (list || []).filter(n => !/^docker-desktop/i.test(n));
  if (preferred && names.includes(preferred)) return preferred;
  return names[0] || null;
}

function fsCaseSensitive(plat) { return id(plat) === 'linux'; }
function lineEnding(plat) { return isWindows(plat) ? '\r\n' : '\n'; }
/* Como a integracao Muse e alcancada em cada SO, sem promessas:
   win32 = CLI oficial dentro de uma distro WSL; linux = CLI nativo;
   darwin = por verificar na documentacao oficial. */
function musegadgetMode(plat) {
  const p = id(plat);
  return p === 'win32' ? 'wsl' : p === 'linux' ? 'native' : 'unknown';
}

module.exports = { id, isWindows, isMac, isLinux, pathFor, appDirs, defaultBridgeDir, shellFor, availableShells, openExternal, parseWslList, pickWslDistro, fsCaseSensitive, lineEnding, musegadgetMode };
