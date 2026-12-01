'use strict';
// PNG minimo (Node puro): codificador RGBA + leitura de dimensoes (IHDR).
const zlib = require('zlib');
const crcTable = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crcTable[n] = c >>> 0; }
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = crcTable[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type, 'ascii'), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); }
function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) { const row = y * (width * 4 + 1); raw[row] = 0; rgba.copy(raw, row + 1, y * width * 4, (y + 1) * width * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function pngSize(buf) { if (!buf || buf.length < 24 || buf[0] !== 137 || buf[1] !== 80) return null; return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }; }
function isPNG(buf) { return !!pngSize(buf); }
function paeth(a, b, c) { const p = a + b - c; const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
function decodePNG(buf) {
  if (!isPNG(buf)) throw new Error('Nao e um PNG valido.');
  let pos = 8; let ihdr = null; const idats = []; let plte = null;
  while (pos + 8 <= buf.length) { const len = buf.readUInt32BE(pos); const type = buf.toString('ascii', pos + 4, pos + 8); const data = buf.slice(pos + 8, pos + 8 + len); if (type === 'IHDR') ihdr = data; else if (type === 'IDAT') idats.push(data); else if (type === 'PLTE') plte = data; if (type === 'IEND') break; pos += 12 + len; }
  if (!ihdr) throw new Error('PNG sem IHDR.');
  const width = ihdr.readUInt32BE(0), height = ihdr.readUInt32BE(4), bitDepth = ihdr[8], colorType = ihdr[9], interlace = ihdr[12];
  if (interlace === 1) throw new Error('PNG entrelacado (Adam7) nao suportado pelo descodificador do NEXUS.');
  if (![8, 16].includes(bitDepth)) throw new Error('Profundidade nao suportada: ' + bitDepth);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error('Tipo de cor nao suportado: ' + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idats));
  const bpp = channels * (bitDepth / 8);
  const rowBytes = Math.ceil(width * channels * bitDepth / 8);
  const out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(rowBytes);
  for (let y = 0; y < height; y++) {
    const off = y * (rowBytes + 1); const filter = raw[off]; const row = Buffer.from(raw.slice(off + 1, off + 1 + rowBytes));
    for (let i = 0; i < rowBytes; i++) { const a = i >= bpp ? row[i - bpp] : 0; const b = prev[i]; const c = i >= bpp ? prev[i - bpp] : 0; if (filter === 1) row[i] = (row[i] + a) & 255; else if (filter === 2) row[i] = (row[i] + b) & 255; else if (filter === 3) row[i] = (row[i] + ((a + b) >> 1)) & 255; else if (filter === 4) row[i] = (row[i] + paeth(a, b, c)) & 255; else if (filter !== 0) throw new Error('Filtro PNG desconhecido: ' + filter); }
    const step = bitDepth === 16 ? 2 : 1;
    for (let x = 0; x < width; x++) {
      const si = x * channels * step; const di = (y * width + x) * 4;
      if (colorType === 6) { out[di] = row[si]; out[di + 1] = row[si + step]; out[di + 2] = row[si + 2 * step]; out[di + 3] = row[si + 3 * step]; }
      else if (colorType === 2) { out[di] = row[si]; out[di + 1] = row[si + step]; out[di + 2] = row[si + 2 * step]; out[di + 3] = 255; }
      else if (colorType === 0) { const g = row[si]; out[di] = g; out[di + 1] = g; out[di + 2] = g; out[di + 3] = 255; }
      else if (colorType === 4) { const g = row[si]; out[di] = g; out[di + 1] = g; out[di + 2] = g; out[di + 3] = row[si + step]; }
      else if (colorType === 3) { const idx = row[si] * 3; if (!plte || idx + 2 >= plte.length + 0 && idx + 2 > plte.length - 1) { out[di + 3] = 255; } else { out[di] = plte[idx]; out[di + 1] = plte[idx + 1]; out[di + 2] = plte[idx + 2]; out[di + 3] = 255; } }
    }
    prev = row;
  }
  return { width, height, rgba: out };
}
module.exports = { encodePNG, pngSize, isPNG, crc32, decodePNG };
