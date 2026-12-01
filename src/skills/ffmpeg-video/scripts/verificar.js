'use strict';
const { spawnSync } = require('child_process');
const r = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
if (r.error) { console.log('FFmpeg: NAO disponivel (' + r.error.code + ')'); process.exit(0); }
console.log('FFmpeg: disponivel — ' + String(r.stdout || '').split('\n')[0]);
