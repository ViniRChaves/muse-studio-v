'use strict';
// selftest da skill data-analysis: cria um CSV temporario e valida csv-stats.
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const f = path.join(os.tmpdir(), 'nexus-selftest.csv');
fs.writeFileSync(f, 'a,b\n1,2\n3,4\n');
const out = execFileSync(process.execPath, [path.join(__dirname, 'csv-stats.js'), f], { encoding: 'utf8' });
if (!/linhas de dados: 2/.test(out)) { console.error('csv-stats nao contou 2 linhas'); process.exit(1); }
console.log('selftest data-analysis OK');
