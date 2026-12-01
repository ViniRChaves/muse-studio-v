'use strict';
// png-info: le o cabecalho PNG (IHDR) e reporta dimensoes, profundidade e tipo
// de cor. Uso: node png-info.js <ficheiro.png>
const fs = require('fs');
const file = process.argv[2];
if (!file) { console.error('uso: png-info.js <ficheiro.png>'); process.exit(1); }
const buf = fs.readFileSync(file);
const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
if (buf.length < 33 || !SIG.every((b, i) => buf[i] === b)) { console.error('nao e um PNG valido'); process.exit(2); }
const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), depth = buf[24], color = buf[25];
const colors = { 0: 'cinzento', 2: 'RGB', 3: 'paleta', 4: 'cinzento+alfa', 6: 'RGBA' };
console.log(JSON.stringify({ ficheiro: file, largura: w, altura: h, profundidadeBits: depth, tipoCor: colors[color] || ('desconhecido ' + color), bytes: buf.length }));
