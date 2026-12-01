'use strict';
// Textura procedural PNG (Node puro: zlib + CRC32). Uso:
// node gerar-textura.js <saida.png> [tamanho=64] [tipo=xadrez|degrade|ruido] [seed=42]
const fs = require('fs'); const zlib = require('zlib');
const out = process.argv[2] || 'textura.png'; const size = Math.max(4, Number(process.argv[3] || 64)); const type = process.argv[4] || 'xadrez'; let seed = Number(process.argv[5] || 42);
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const raw = Buffer.alloc((size * 4 + 1) * size);
for (let y = 0; y < size; y++) { const row = y * (size * 4 + 1); raw[row] = 0; for (let x = 0; x < size; x++) { const i = row + 1 + x * 4; let r, g, b; if (type === 'degrade') { r = Math.round(255 * x / size); g = Math.round(255 * y / size); b = 128; } else if (type === 'ruido') { const v = Math.floor(rnd() * 200) + 28; r = v; g = v; b = v; } else { const c = ((x >> 3) + (y >> 3)) % 2 ? 235 : 30; r = c; g = c; b = c; } raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255; } }
const crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
fs.writeFileSync(out, png);
console.log('textura gerada: ' + out + ' (' + png.length + ' bytes, ' + size + 'x' + size + ', tipo ' + type + ', seed ' + process.argv[5] + ')');
