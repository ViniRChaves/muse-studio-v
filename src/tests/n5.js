'use strict';
// Testes N5 (4.1): descodificador PNG real, diff por pixel real, e nucleo do
// Game Studio 3.0 (tilesets, packing de frames, mapas com colisao).
const fs = require('fs'); const os = require('os'); const path = require('path'); const zlib = require('zlib');
let pass = 0, fail = 0; const failures = [];
function ok(name, cond) { if (cond) { pass++; console.log('PASS', name); } else { fail++; failures.push(name); console.log('FAIL', name); } }
(async () => {
  const PNG = require('../core/png');
  // roundtrip RGBA com filtros: encode usa filtro 0; construir tambem um PNG RGB com filtro Sub manualmente
  const w = 6, h = 4; const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { rgba[i * 4] = (i * 37) % 256; rgba[i * 4 + 1] = (i * 91) % 256; rgba[i * 4 + 2] = (i * 53) % 256; rgba[i * 4 + 3] = 255; }
  const dec = PNG.decodePNG(PNG.encodePNG(w, h, rgba));
  ok('png: decode(encode(x)) === x (RGBA)', dec.width === w && dec.height === h && dec.rgba.equals(rgba));
  // PNG RGB 2x2 com filtro Sub (1) construido a mao
  function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(PNG.crc32(td)); return Buffer.concat([len, td, crc]); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8; ihdr[9] = 2;
  // linha: filtro Sub; pixel0=(10,20,30), pixel1 bruto filtrado = (15-10, 25-20, 35-30) = (5,5,5)
  const rawRow = Buffer.from([1, 10, 20, 30, 5, 5, 5]);
  const rgbPng = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rawRow)), chunk('IEND', Buffer.alloc(0))]);
  const decRgb = PNG.decodePNG(rgbPng);
  ok('png: RGB com filtro Sub descodificado corretamente', decRgb.width === 2 && decRgb.rgba[0] === 10 && decRgb.rgba[4] === 15 && decRgb.rgba[5] === 25 && decRgb.rgba[7] === 255);
  // diff por pixel
  const V = require('../core/visual');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nexus-n5-')); const dir = path.join(tmp, 'caps'); fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'a.png'), PNG.encodePNG(w, h, rgba));
  const rgba2 = Buffer.from(rgba); rgba2[0] = (rgba2[0] + 90) % 256; rgba2[4 * 5 + 1] = (rgba2[4 * 5 + 1] + 40) % 256;
  fs.writeFileSync(path.join(dir, 'b.png'), PNG.encodePNG(w, h, rgba2));
  fs.writeFileSync(path.join(dir, 'c.png'), PNG.encodePNG(3, 3, Buffer.alloc(36, 128)));
  const d0 = V.diffPixels(dir, 'a.png', 'a.png');
  ok('diff: imagem identica = 0 pixels diferentes', d0.diffPixels === 0 && d0.pct === 0);
  const d1 = V.diffPixels(dir, 'a.png', 'b.png');
  ok('diff: 2 pixels alterados detetados com exatidao', d1.diffPixels === 2 && d1.maxDelta >= 90 && fs.existsSync(path.join(dir, d1.diffFile)));
  const d2 = V.diffPixels(dir, 'a.png', 'c.png');
  ok('diff: tamanhos diferentes declarados sem inventar diff', d2.sameSize === false && d2.diffPixels === null);
  // game studio core
  const G = require('../core/gamestudio');
  const ts = G.sliceTileset(32, 16, (() => { const b = Buffer.alloc(32 * 16 * 4); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) b[(y * 32 + x) * 4 + 3] = 255; return b; })(), 16);
  ok('tileset: 2 tiles, primeiro opaco e segundo vazio', ts.count === 2 && ts.tiles[0].empty === false && ts.tiles[1].empty === true);
  const pack = G.packFrames([{ name: 'a', w: 30, h: 10 }, { name: 'b', w: 30, h: 12 }, { name: 'c', w: 10, h: 8 }], 64);
  const overlap = pack.frames.some((f1, i) => pack.frames.some((f2, j) => i < j && f1.x < f2.x + f2.w && f2.x < f1.x + f1.w && f1.y < f2.y + f2.h && f2.y < f1.y + f1.h));
  ok('packing: frames sem sobreposicao dentro da folha', !overlap && pack.width <= 64 && pack.frames.length === 3);
  const map = G.createMap(4, 3, 16);
  ok('mapa: criar, pintar tile e colisao, validar', G.setTile(map, 1, 1, 7) && G.setCollision(map, 1, 1, true) && map.tiles[5] === 7 && map.collision[5] === 1 && G.validateMap(map).ok);
  ok('mapa: validacao deteta camada corrompida', !G.validateMap({ width: 2, height: 2, tiles: [1], collision: [0, 0, 0, 0] }).ok);
  const man = G.assetManifest([{ name: 'hero', type: 'sprite', file: 'hero.png', width: 32, height: 32, frames: 4 }]);
  ok('manifesto de assets: estrutura reutilizavel', man.version === 1 && man.assets[0].frames === 4);
  console.log('\nRESULTADO N5: ' + pass + ' PASS, ' + fail + ' FAIL');
  if (failures.length) console.log('Falhas:', failures.join(' | '));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('ERRO N5', e); process.exit(2); });
