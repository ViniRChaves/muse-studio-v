'use strict';
/* PR1 — Platform Adapter (PUBLIC READY sec. 5): resolucao de diretorios,
   shells e WSL por plataforma, com plataforma/ambiente injetados. */
const P = require('../core/platform');
let pass = 0, fail = 0;
function ok(name, cond) { if (cond) { pass++; console.log('PASS ' + name); } else { fail++; console.log('FAIL ' + name); } }
function eq(name, a, b) { ok(name + ' [' + a + ']', a === b); }

// Windows: APPDATA/LOCALAPPDATA mandam; separador backslash.
const w = P.appDirs({ plat: 'win32', env: { APPDATA: 'C:\\Users\\x\\AppData\\Roaming', LOCALAPPDATA: 'C:\\Users\\x\\AppData\\Local' }, home: 'C:\\Users\\x' });
eq('win config usa APPDATA', w.config, 'C:\\Users\\x\\AppData\\Roaming\\muse-studio');
eq('win cache usa LOCALAPPDATA', w.cache, 'C:\\Users\\x\\AppData\\Local\\muse-studio\\Cache');
eq('win bridge padrao sob data', P.defaultBridgeDir({ plat: 'win32', dirs: w }), 'C:\\Users\\x\\AppData\\Roaming\\muse-studio\\bridge');
// macOS: Library/Application Support + Library/Caches.
const m = P.appDirs({ plat: 'darwin', env: {}, home: '/Users/x' });
eq('mac data em Application Support', m.data, '/Users/x/Library/Application Support/muse-studio');
eq('mac cache em Library/Caches', m.cache, '/Users/x/Library/Caches/muse-studio');
// Linux: XDG quando definido, ~/.config etc. por omissao.
const lx = P.appDirs({ plat: 'linux', env: { XDG_CONFIG_HOME: '/cfg', XDG_DATA_HOME: '/dat', XDG_CACHE_HOME: '/cac' }, home: '/home/x' });
eq('linux config XDG', lx.config, '/cfg/muse-studio');
eq('linux data XDG', lx.data, '/dat/muse-studio');
const ld = P.appDirs({ plat: 'linux', env: {}, home: '/home/x' });
eq('linux config por omissao', ld.config, '/home/x/.config/muse-studio');
eq('linux data por omissao', ld.data, '/home/x/.local/share/muse-studio');
// Shells: disponibilidade honesta por plataforma.
eq('powershell no win', P.shellFor('powershell', 'win32', {}).file, 'powershell.exe');
eq('powershell no linux = null', P.shellFor('powershell', 'linux', {}), null);
eq('cmd no mac = null', P.shellFor('cmd', 'darwin', {}), null);
eq('zsh no mac', P.shellFor('zsh', 'darwin', {}).file, '/bin/zsh');
eq('default mac respeita $SHELL', P.shellFor(null, 'darwin', { SHELL: '/bin/zsh' }).file, '/bin/zsh');
eq('default linux sem SHELL = bash', P.shellFor(null, 'linux', {}).file, '/bin/bash');
eq('default win = powershell', P.shellFor(null, 'win32', {}).id, 'powershell');
ok('shells linux incluem bash', P.availableShells('linux').includes('bash'));
// Abertura externa por SO.
eq('open win', P.openExternal('win32', 'https://x').file, 'cmd.exe');
eq('open mac', P.openExternal('darwin', 'https://x').file, 'open');
eq('open linux', P.openExternal('linux', 'https://x').file, 'xdg-open');
// WSL: parsing tolerante (NULs) e escolha sem docker-desktop.
const lst = P.parseWslList('Ubuntu-24.04\0\r\n\0docker-desktop\0\r\n\0Debian\0');
eq('wsl parse 3 nomes', lst.length, 3);
eq('wsl escolha ignora docker', P.pickWslDistro(lst), 'Ubuntu-24.04');
eq('wsl escolha respeita preferida', P.pickWslDistro(lst, 'Debian'), 'Debian');
eq('wsl lista vazia = null', P.pickWslDistro([]), null);
// Miscelanea por SO.
eq('fs case linux', P.fsCaseSensitive('linux'), true);
eq('fs case win', P.fsCaseSensitive('win32'), false);
eq('eol win', P.lineEnding('win32'), '\r\n');
eq('musegadget win = wsl', P.musegadgetMode('win32'), 'wsl');
eq('musegadget linux = native', P.musegadgetMode('linux'), 'native');
eq('musegadget mac = unknown', P.musegadgetMode('darwin'), 'unknown');
// Regressao CRLF (CI Windows): SKILL.md com \r\n tem de fazer parse.
const fs = require('fs'), os = require('os');
const SK = require('../core/skills');
const sd = fs.mkdtempSync(P.pathFor('linux').join(os.tmpdir(), 'pr1-sk-'));
fs.mkdirSync(P.pathFor('linux').join(sd, 'demo'), { recursive: true });
fs.writeFileSync(P.pathFor('linux').join(sd, 'demo', 'SKILL.md'), '---\r\nname: Demo\r\ndescription: Skill de demonstracao\r\npermissions: ler ficheiros\r\ncategory: dados\r\ndependencies: pixel-art\r\n---\r\nCorpo.\r\n');
fs.mkdirSync(P.pathFor('linux').join(sd, 'pixel-art'), { recursive: true });
fs.writeFileSync(P.pathFor('linux').join(sd, 'pixel-art', 'SKILL.md'), '---\r\nname: Pixel\r\ndescription: Arte pixel\r\npermissions: ler ficheiros\r\ncategory: arte\r\n---\r\nCorpo.\r\n');
const skl = SK.listSkills(sd);
eq('skills CRLF: 2 skills listadas', skl.length, 2);
eq('skills CRLF: categoria lida', skl[0] && skl[0].category, 'dados');
ok('skills CRLF: dependencias lidas', !!skl[0] && skl[0].dependencies.includes('pixel-art'));
eq('skills CRLF: validacao ok', SK.validateSkill(sd, 'demo').ok, true);
console.log('RESULTADO PR1: ' + pass + ' PASS, ' + fail + ' FAIL');
process.exit(fail ? 1 : 0);
