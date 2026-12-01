// PUBLIC READY sec.27 - contract tests: release/packaging/CI wiring.
// These guard the promises the README and website make: canonical artifact
// names, required CI without continue-on-error, package metadata.
const fs = require('fs');
const path = require('path');
let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) { pass++; } else { fail++; console.log('FAIL', msg); } }
const root = path.join(__dirname, '..', '..');
const rel = fs.readFileSync(path.join(root, '.github', 'workflows', 'release.yml'), 'utf8');
const ci = fs.readFileSync(path.join(root, '.github', 'workflows', 'ci.yml'), 'utf8');
const yml = fs.readFileSync(path.join(root, 'packaging', 'electron-builder.yml'), 'utf8');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'src', 'package.json'), 'utf8'));
const CANON = ['Muse-Studio-V-Windows-Setup.exe', 'Muse-Studio-V-Windows-Portable.zip',
  'Muse-Studio-V-macOS-arm64.dmg', 'Muse-Studio-V-macOS-x64.dmg',
  'Muse-Studio-V-Linux-x86_64.AppImage', 'Muse-Studio-V-Linux-amd64.deb', 'Muse-Studio-V-Linux-x86_64.tar.gz'];
for (const name of CANON) ok(rel.includes(name), 'release.yml produz ' + name);
ok(!/continue-on-error:\s*true/.test(ci), 'CI obrigatoria sem continue-on-error');
for (const os of ['windows-2022', 'macos-latest', 'ubuntu-latest']) ok(ci.includes(os), 'matriz CI tem ' + os);
ok(/npm ci/.test(ci) && /npm test/.test(ci), 'CI instala reproduzivel e testa');
ok(yml.includes('electronVersion: 45.5.0'), 'electron-builder fixa Electron 45.5.0');
ok(yml.includes('npmRebuild: false'), 'npmRebuild desligado (prebuilds por plataforma)');
ok(pkg.description && pkg.description.includes('independent, open-source desktop IDE'), 'package.json tem a descricao oficial');
ok(pkg.homepage && pkg.homepage.includes('vinirchaves.github.io'), 'package.json tem homepage');
ok(pkg.author && pkg.author.includes('users.noreply.github.com'), 'autor com email noreply (deb + privacidade)');
ok(fs.existsSync(path.join(root, 'docs', 'PLATFORM_SUPPORT.md')), 'docs/PLATFORM_SUPPORT.md existe');
ok(fs.existsSync(path.join(root, 'docs', 'GADGET_SDK_COMPLIANCE.md')), 'docs/GADGET_SDK_COMPLIANCE.md existe');
console.log('pr4:', pass, 'PASS,', fail, 'FAIL');
process.exit(fail ? 1 : 0);
