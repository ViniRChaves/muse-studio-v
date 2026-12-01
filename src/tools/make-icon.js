'use strict';
// Icone original NEXUS: texugo prateado geometrico (hexagono + marcas faciais)
// desenhado por raster proprio e codificado com core/png.js. Sem assets externos.
const fs = require('fs'); const path = require('path');
const { encodePNG } = require('../core/png');
function render(size) {
  const px = Buffer.alloc(size * size * 4);
  const S = size / 512;
  const set = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= size || y >= size) return; const i = (y * size + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3]; };
  const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
  const disc = (cx, cy, r, c) => { for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) { const d = (i - cx) * (i - cx) + (j - cy) * (j - cy); if (d <= r * r) set(i, j, c); } };
  const inHex = (x, y, cx, cy, r) => { const dx = Math.abs(x - cx), dy = Math.abs(y - cy); return dy <= r * 0.87 && dx <= r - dy * 0.58; };
  const BG = [13, 18, 25, 255], SILVER = [192, 199, 209, 255], WHITE = [238, 242, 247, 255], DARK = [10, 12, 16, 255], ACC = [109, 93, 246, 255];
  rect(0, 0, size, size, BG);
  // hexagono prateado (anel)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { if (inHex(x, y, 256 * S, 256 * S, 238 * S) && !inHex(x, y, 256 * S, 256 * S, 208 * S)) set(x, y, SILVER); if (inHex(x, y, 256 * S, 256 * S, 208 * S)) set(x, y, [17, 24, 38, 255]); }
  // cabeca: forma clara
  disc(256 * S, 268 * S, 118 * S, WHITE);
  rect(138 * S, 268 * S, 236 * S, 90 * S, WHITE);
  // orelhas escuras
  disc(168 * S, 168 * S, 34 * S, DARK); disc(344 * S, 168 * S, 34 * S, DARK);
  // marcas faciais do texugo: duas faixas escuras dos olhos ao topo
  for (let y = 150 * S; y < 300 * S; y++) { const w = 26 * S - (y - 150 * S) * 0.04; rect((196 * S) - w / 2 + (y - 150 * S) * 0.10, y, w, 1.2 * S, DARK); rect((316 * S) - w / 2 - (y - 150 * S) * 0.10, y, w, 1.2 * S, DARK); }
  // olhos com brilho de acento
  disc(196 * S, 288 * S, 15 * S, DARK); disc(316 * S, 288 * S, 15 * S, DARK);
  disc(201 * S, 283 * S, 5 * S, ACC); disc(321 * S, 283 * S, 5 * S, ACC);
  // focinho
  disc(256 * S, 348 * S, 17 * S, DARK);
  rect(250 * S, 366 * S, 12 * S, 16 * S, DARK);
  return encodePNG(size, size, px);
}
if (require.main === module) {
  const outDir = path.join(__dirname, '..', 'assets'); fs.mkdirSync(outDir, { recursive: true });
  for (const s of [512, 256, 128, 64, 32, 16]) fs.writeFileSync(path.join(outDir, 'icon-' + s + '.png'), render(s));
  fs.writeFileSync(path.join(__dirname, '..', 'renderer', 'icon.png'), render(512));
  console.log('icones gerados em assets/ e renderer/icon.png');
}
module.exports = { render };
