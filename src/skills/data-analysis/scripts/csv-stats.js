'use strict';
// Estatisticas descritivas de um CSV (Node puro). Uso: node csv-stats.js <ficheiro.csv>
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('Uso: csv-stats.js <ficheiro.csv>'); process.exit(2); }
const lines = fs.readFileSync(file, 'utf8').trim().split(/\r?\n/);
const head = lines[0].split(',').map(s => s.trim());
const cols = head.map(() => []);
for (const line of lines.slice(1)) { const cells = line.split(','); cells.forEach((c, i) => { const v = Number(c); if (c.trim() !== '' && !Number.isNaN(v) && cols[i]) cols[i].push(v); }); }
console.log('linhas de dados: ' + (lines.length - 1));
head.forEach((h, i) => { const a = cols[i]; if (!a.length) { console.log(h + ': (nao numerica ou vazia)'); return; } const mean = a.reduce((x, y) => x + y, 0) / a.length; console.log(h + ': n=' + a.length + ' media=' + mean.toFixed(4) + ' min=' + Math.min(...a) + ' max=' + Math.max(...a)); });
