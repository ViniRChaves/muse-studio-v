'use strict';
// NEXUS Visual Intelligence (M6): registro de capturas reais do preview com
// metadados e comparacao honesta (hash + dimensoes; sem descodificador PNG
// completo nao fazemos diff por pixel — isso fica declarado, nao simulado).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pngSize, decodePNG, encodePNG } = require('./png');
function indexPath(dir) { return path.join(dir, 'captures.json'); }
function readIndex(dir) { try { return JSON.parse(fs.readFileSync(indexPath(dir), 'utf8')); } catch (e) { return []; } }
function addCapture(dir, fileName, meta = {}) {
  fs.mkdirSync(dir, { recursive: true });
  const abs = path.join(dir, fileName);
  const buf = fs.readFileSync(abs);
  const size = pngSize(buf);
  const entry = { file: fileName, at: new Date().toISOString(), url: meta.url || '', note: meta.note || '', bytes: buf.length, width: size ? size.width : null, height: size ? size.height : null, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  const idx = readIndex(dir); idx.push(entry); fs.writeFileSync(indexPath(dir), JSON.stringify(idx, null, 2));
  return entry;
}
function listCaptures(dir) { return readIndex(dir).slice().reverse(); }
function compare(dir, fileA, fileB) {
  const idx = readIndex(dir);
  const a = idx.find(e => e.file === fileA); const b = idx.find(e => e.file === fileB);
  if (!a || !b) throw new Error('Captura nao encontrada no indice.');
  return { identical: a.sha256 === b.sha256, sameDimensions: a.width === b.width && a.height === b.height, a: { file: a.file, width: a.width, height: a.height, bytes: a.bytes }, b: { file: b.file, width: b.width, height: b.height, bytes: b.bytes }, pixelDiff: null, pixelDiffNote: 'diff por pixel nao disponivel sem descodificador PNG; comparacao por hash e dimensoes' };
}
function diffPixels(dir, fileA, fileB, tolerance = 0) {
  const a = decodePNG(fs.readFileSync(path.join(dir, fileA)));
  const b = decodePNG(fs.readFileSync(path.join(dir, fileB)));
  if (a.width !== b.width || a.height !== b.height) return { sameSize: false, a: { width: a.width, height: a.height }, b: { width: b.width, height: b.height }, diffPixels: null, note: 'dimensoes diferentes — diff por pixel nao aplicavel' };
  let diff = 0, maxDelta = 0; const diffImg = Buffer.alloc(a.width * a.height * 4);
  for (let i = 0; i < a.width * a.height; i++) { const o = i * 4; let d = 0; for (let c = 0; c < 4; c++) d = Math.max(d, Math.abs(a.rgba[o + c] - b.rgba[o + c])); if (d > maxDelta) maxDelta = d; if (d > tolerance) { diff++; diffImg[o] = 255; diffImg[o + 1] = 40; diffImg[o + 2] = 60; diffImg[o + 3] = 255; } else { const g = Math.round((b.rgba[o] + b.rgba[o + 1] + b.rgba[o + 2]) / 6); diffImg[o] = g; diffImg[o + 1] = g; diffImg[o + 2] = g; diffImg[o + 3] = 255; } }
  const total = a.width * a.height;
  const diffFile = 'diff-' + Date.now() + '.png';
  fs.writeFileSync(path.join(dir, diffFile), encodePNG(a.width, a.height, diffImg));
  return { sameSize: true, width: a.width, height: a.height, diffPixels: diff, totalPixels: total, pct: Math.round(diff / total * 10000) / 100, maxDelta, tolerance, diffFile, note: 'diff por pixel real (descodificador PNG do NEXUS). Diff mede mudanca, nao melhoria estetica.' };
}
module.exports = { addCapture, listCaptures, compare, diffPixels };
