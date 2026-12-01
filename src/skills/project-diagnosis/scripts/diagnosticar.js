'use strict';
// Inventario rapido do projeto na cwd: contagens, maiores ficheiros, lacunas.
const fs = require('fs'); const path = require('path');
const SKIP = new Set(['node_modules', '.git', 'dist']);
let count = 0; const big = []; const exts = {};
(function walk(rel) { let es; try { es = fs.readdirSync(path.join(process.cwd(), rel), { withFileTypes: true }); } catch (e) { return; } for (const e of es) { if (SKIP.has(e.name)) continue; const r = path.join(rel, e.name); if (e.isDirectory()) walk(r); else if (e.isFile()) { count++; const st = fs.statSync(path.join(process.cwd(), r)); big.push({ rel: r, size: st.size }); const ext = path.extname(e.name).toLowerCase() || '(sem ext)'; exts[ext] = (exts[ext] || 0) + 1; } } })('.');
big.sort((a, b) => b.size - a.size);
console.log('ficheiros: ' + count);
console.log('por extensao: ' + Object.entries(exts).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + '=' + v).join(' '));
console.log('maiores: ' + big.slice(0, 5).map(b => b.rel + ' (' + b.size + ' B)').join('; '));
console.log('README: ' + (fs.existsSync('README.md') ? 'sim' : 'NAO'));
console.log('testes: ' + (['tests', 'test', '__tests__'].some(d => fs.existsSync(d)) ? 'pasta presente' : 'NAO detetados'));
console.log('package.json: ' + (fs.existsSync('package.json') ? 'sim' : 'nao'));
