'use strict';
// ICO (PNG-in-ICO) a partir dos PNG gerados por make-icon.js.
const fs = require('fs'); const path = require('path');
function buildIco(pngBySize) {
  const sizes = Object.keys(pngBySize).map(Number).sort((a, b) => b - a);
  const header = Buffer.alloc(6); header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  const entries = []; let offset = 6 + sizes.length * 16;
  for (const s of sizes) { const data = pngBySize[s]; const e = Buffer.alloc(16); e[0] = s >= 256 ? 0 : s; e[1] = s >= 256 ? 0 : s; e[2] = 0; e[3] = 0; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12); entries.push(e); offset += data.length; }
  return Buffer.concat([header, ...entries, ...sizes.map(s => pngBySize[s])]);
}
if (require.main === module) { const dir = path.join(__dirname, '..', 'assets'); const map = {}; for (const s of [256, 128, 64, 32, 16]) map[s] = fs.readFileSync(path.join(dir, 'icon-' + s + '.png')); fs.writeFileSync(path.join(dir, 'nexus.ico'), buildIco(map)); console.log('nexus.ico gerado'); }
module.exports = { buildIco };
