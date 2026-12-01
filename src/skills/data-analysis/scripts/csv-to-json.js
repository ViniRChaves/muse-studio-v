'use strict';
// csv-to-json: converte um CSV simples (separador virgula ou ponto-e-virgula)
// para JSON no stdout, com contagem de linhas. Uso: node csv-to-json.js <ficheiro.csv> [limite]
const fs = require('fs');
const file = process.argv[2]; const limit = Number(process.argv[3] || 1000);
if (!file) { console.error('uso: csv-to-json.js <ficheiro.csv> [limite]'); process.exit(1); }
const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
const lines = raw.split(/\r?\n/).filter(l => l.trim());
const sep = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ';' : ',';
const headers = lines[0].split(sep).map(h => h.trim());
const rows = lines.slice(1, 1 + limit).map(l => { const cells = l.split(sep); const o = {}; headers.forEach((h, i) => { const v = (cells[i] || '').trim(); o[h] = /^\d+(\.\d+)?$/.test(v) ? Number(v) : v; }); return o; });
console.log(JSON.stringify({ headers, count: rows.length, totalLines: lines.length - 1, rows }, null, 1));
