'use strict';
/* gen-vendor.js — generates renderer/vendor/ from pinned npm dependencies.
   BUG-004 fix: Monaco and xterm are runtime assets of the renderer.
   They must NEVER be hand-copied binaries of unknown provenance:
   they are generated here from the exact versions recorded in
   package.json / package-lock.json (npm ci reproduces them on any
   machine, including a clean CI checkout). Runs on postinstall and
   on demand (npm run gen-vendor). Fails loudly if a required file
   is missing, so a broken generation can never ship silently. */
const fs = require('fs');
const path = require('path');
const SRC = __dirname.replace(/\/tools$/, '');
const NM = path.join(SRC, 'node_modules');
const OUT = path.join(SRC, 'renderer', 'vendor');
function cpDir(from, to) { fs.mkdirSync(to, { recursive: true }); for (const e of fs.readdirSync(from, { withFileTypes: true })) { const s = path.join(from, e.name), d = path.join(to, e.name); if (e.isDirectory()) cpDir(s, d); else if (e.isFile()) fs.copyFileSync(s, d); } }
function cpFile(from, to) { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); }
function countFiles(dir) { let n = 0; for (const e of fs.readdirSync(dir, { withFileTypes: true })) n += e.isDirectory() ? countFiles(path.join(dir, e.name)) : 1; return n; }
function main() {
  const monacoPkg = require(path.join(NM, 'monaco-editor', 'package.json'));
  const xtermPkg = require(path.join(NM, '@xterm', 'xterm', 'package.json'));
  const fitPkg = require(path.join(NM, '@xterm', 'addon-fit', 'package.json'));
  fs.rmSync(OUT, { recursive: true, force: true });
  cpDir(path.join(NM, 'monaco-editor', 'min', 'vs'), path.join(OUT, 'monaco', 'vs'));
  cpFile(path.join(NM, 'monaco-editor', 'LICENSE'), path.join(OUT, 'monaco', 'LICENSE'));
  if (fs.existsSync(path.join(NM, 'monaco-editor', 'ThirdPartyNotices.txt'))) cpFile(path.join(NM, 'monaco-editor', 'ThirdPartyNotices.txt'), path.join(OUT, 'monaco', 'ThirdPartyNotices.txt'));
  cpFile(path.join(NM, '@xterm', 'xterm', 'lib', 'xterm.js'), path.join(OUT, 'xterm', 'xterm.js'));
  cpFile(path.join(NM, '@xterm', 'xterm', 'css', 'xterm.css'), path.join(OUT, 'xterm', 'xterm.css'));
  cpFile(path.join(NM, '@xterm', 'xterm', 'LICENSE'), path.join(OUT, 'xterm', 'LICENSE'));
  cpFile(path.join(NM, '@xterm', 'addon-fit', 'lib', 'addon-fit.js'), path.join(OUT, 'xterm', 'addon-fit.js'));
  if (fs.existsSync(path.join(NM, '@xterm', 'addon-fit', 'LICENSE'))) cpFile(path.join(NM, '@xterm', 'addon-fit', 'LICENSE'), path.join(OUT, 'xterm', 'LICENSE-addon-fit'));
  const required = ['monaco/vs/loader.js', 'monaco/vs/editor/editor.main.js', 'monaco/vs/editor/editor.main.css', 'monaco/LICENSE', 'xterm/xterm.js', 'xterm/xterm.css', 'xterm/addon-fit.js', 'xterm/LICENSE'];
  const missing = required.filter(r => !fs.existsSync(path.join(OUT, r)));
  if (missing.length) { console.error('gen-vendor: MISSING required files: ' + missing.join(', ')); process.exit(1); }
  console.log('gen-vendor: OK — monaco-editor ' + monacoPkg.version + ', @xterm/xterm ' + xtermPkg.version + ', @xterm/addon-fit ' + fitPkg.version + ' -> renderer/vendor (' + countFiles(OUT) + ' files)');
}
main();
