'use strict';
// ZIP minimo e real (store/deflate) sem dependencias: escrita com zlib do
// Node e leitura com verificacao de CRC32 — suficiente para exportar e
// reimportar projetos com integridade verificavel.
const zlib = require('zlib');
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function dosTime(d) { const t = d || new Date(); const time = ((t.getHours() << 11) | (t.getMinutes() << 5) | (t.getSeconds() >> 1)) & 0xFFFF; const date = (((Math.max(1980, t.getFullYear()) - 1980) << 9) | ((t.getMonth() + 1) << 5) | t.getDate()) & 0xFFFF; return { time, date }; }
function createZip(entries) {
  const chunks = []; const central = []; let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(String(e.name).replace(/\\/g, '/'), 'utf8');
    const data = Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data), 'utf8');
    const crc = crc32(data); const comp = zlib.deflateRawSync(data, { level: 6 });
    const { time, date } = dosTime(e.mtime);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(8, 8); lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nameBuf.length, 26); lh.writeUInt16LE(0, 28);
    chunks.push(lh, nameBuf, comp);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(8, 10); ch.writeUInt16LE(time, 12); ch.writeUInt16LE(date, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nameBuf.length, 28); ch.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([ch, nameBuf])); offset += 30 + nameBuf.length + comp.length;
  }
  const cd = Buffer.concat(central); const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, cd, end]);
}
function listZip(buf) {
  const out = []; let i = 0;
  while (i + 30 <= buf.length && buf.readUInt32LE(i) === 0x04034b50) {
    const method = buf.readUInt16LE(i + 8); const crc = buf.readUInt32LE(i + 14); const csize = buf.readUInt32LE(i + 18); const usize = buf.readUInt32LE(i + 22); const nlen = buf.readUInt16LE(i + 26); const elen = buf.readUInt16LE(i + 28);
    const name = buf.slice(i + 30, i + 30 + nlen).toString('utf8');
    out.push({ name, method, crc, csize, usize, dataStart: i + 30 + nlen + elen });
    i += 30 + nlen + elen + csize;
  }
  return out;
}
function extractZip(buf) {
  const files = {};
  for (const e of listZip(buf)) { const raw = buf.slice(e.dataStart, e.dataStart + e.csize); const data = e.method === 8 ? zlib.inflateRawSync(raw) : raw; if (crc32(data) !== e.crc) throw new Error('CRC invalido em ' + e.name); files[e.name] = data; }
  return files;
}
module.exports = { createZip, listZip, extractZip, crc32 };
