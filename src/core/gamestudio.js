'use strict';
// NEXUS Game Studio 3.0 — nucleo testavel: tilesets, mapas e empacotamento.
const crypto = require('crypto');
function sliceTileset(width, height, rgba, tile) {
  const cols = Math.floor(width / tile), rows = Math.floor(height / tile);
  const tiles = [];
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    let nonTransparent = 0; const h = crypto.createHash('sha256');
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) { const o = ((ty * tile + y) * width + tx * tile + x) * 4; if (rgba[o + 3] > 8) nonTransparent++; h.update(rgba.slice(o, o + 4)); }
    tiles.push({ index: tiles.length, tx, ty, empty: nonTransparent === 0, nonTransparent, hash: h.digest('hex').slice(0, 12) });
  }
  return { cols, rows, count: tiles.length, tiles };
}
function packFrames(frames, maxWidth = 256) {
  // shelf packing determinista: ordena por altura desc, enche prateleiras
  const sorted = frames.map((f, i) => ({ name: f.name || 'frame-' + i, w: f.w, h: f.h, srcIndex: i })).sort((a, b) => b.h - a.h || a.srcIndex - b.srcIndex);
  let x = 0, y = 0, shelfH = 0, sheetW = 0;
  const placed = [];
  for (const f of sorted) { if (x + f.w > maxWidth && x > 0) { y += shelfH; x = 0; shelfH = 0; } placed.push({ name: f.name, x, y, w: f.w, h: f.h, srcIndex: f.srcIndex }); x += f.w; shelfH = Math.max(shelfH, f.h); sheetW = Math.max(sheetW, x); }
  return { width: sheetW, height: y + shelfH, frames: placed.sort((a, b) => a.srcIndex - b.srcIndex) };
}
function createMap(width, height, tileSize = 16) { return { version: 1, width, height, tileSize, tiles: new Array(width * height).fill(-1), collision: new Array(width * height).fill(0) }; }
function setTile(map, x, y, tile) { if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false; map.tiles[y * map.width + x] = tile; return true; }
function setCollision(map, x, y, v) { if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false; map.collision[y * map.width + x] = v ? 1 : 0; return true; }
function validateMap(map) { const problems = []; if (!map || typeof map !== 'object') return { ok: false, problems: ['mapa invalido'] }; if (!Number.isInteger(map.width) || !Number.isInteger(map.height) || map.width < 1 || map.height < 1) problems.push('dimensoes invalidas'); if (!Array.isArray(map.tiles) || map.tiles.length !== map.width * map.height) problems.push('camada de tiles com tamanho errado'); if (!Array.isArray(map.collision) || map.collision.length !== map.width * map.height) problems.push('camada de colisao com tamanho errado'); return { ok: problems.length === 0, problems }; }
function assetManifest(entries) { return { version: 1, generatedBy: 'MUSE STUDIO Game Studio', assets: entries.map(e => ({ name: e.name, type: e.type, file: e.file, width: e.width || null, height: e.height || null, frames: e.frames || null, hash: e.hash || null })) }; }
function gameHealth(root) { const fs2 = require('fs'); const path2 = require('path'); const counts = { imagens: 0, audio: 0, codigo: 0, cenas: 0, outros: 0 }; let total = 0, files = 0; const skip = new Set(['node_modules', '.git', '.nexus', 'dist']); const walk = (d, depth) => { if (depth > 6 || files > 6000) return; let ents = []; try { ents = fs2.readdirSync(d, { withFileTypes: true }); } catch (e) { return; } for (const e of ents) { const p = path2.join(d, e.name); if (e.isDirectory()) { if (!skip.has(e.name)) walk(p, depth + 1); } else { files++; try { total += fs2.statSync(p).size; } catch (err) {} const ext = (e.name.split('.').pop() || '').toLowerCase(); if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) counts.imagens++; else if (['mp3', 'wav', 'ogg'].includes(ext)) counts.audio++; else if (['js', 'ts', 'gd', 'cs', 'py'].includes(ext)) counts.codigo++; else if (['tscn', 'tres', 'json', 'tmx'].includes(ext)) counts.cenas++; else counts.outros++; } } }; walk(root, 0); const has = (f) => fs2.existsSync(path2.join(root, f)); const engine = has('project.godot') ? 'Godot' : has('index.html') ? 'HTML5' : has('package.json') ? 'Node/Electron' : 'desconhecido'; const entry = engine === 'Godot' ? has('project.godot') : engine === 'HTML5' ? has('index.html') : null; const warnings = []; if (engine === 'desconhecido') warnings.push('Motor nao detetado (sem project.godot, index.html ou package.json na raiz).'); if (entry === false) warnings.push('Arquivo de entrada em falta.'); if (!counts.imagens && !counts.cenas) warnings.push('Sem assets visuais nem cenas detetados.'); return { engine, files, bytes: total, counts, entryOk: entry, warnings }; }
module.exports = { sliceTileset, packFrames, createMap, setTile, setCollision, validateMap, assetManifest, gameHealth };
