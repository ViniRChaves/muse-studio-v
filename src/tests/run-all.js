'use strict';
/* Runner da suite completa (FOUNDATION CI): corre cada ficheiro de teste
   por ordem, para na primeira falha e propaga o codigo de saida.
   Define NEXUS_CP_MAX_FILE por omissao — o m1 depende desse limite
   explicito; sem isto, `npm test` no Windows falhava 2 testes por
   ambiente e nao por comportamento. */
const { spawnSync } = require('child_process');
const path = require('path');
if (!process.env.NEXUS_CP_MAX_FILE) process.env.NEXUS_CP_MAX_FILE = '7000000';
const FILES = [
 "run.js",
 "m1.js",
 "m2.js",
 "m3.js",
 "m4.js",
 "m5.js",
 "m6.js",
 "m7.js",
 "n1.js",
 "n2.js",
 "n3.js",
 "n4.js",
 "n5.js",
 "n6.js",
 "n7.js",
 "n8.js",
 "n9.js",
 "a1.js",
 "a2.js",
 "a3.js",
 "a4.js",
 "a5.js",
 "a6.js",
 "a7.js",
 "a8.js",
 "a9.js",
 "v2.js",
 "v3.js",
 "v4.js",
 "v5.js",
 "v6.js",
 "v7.js",
 "v8.js",
 "v10.js",
 "f1.js",
 "f2.js",
 "f3.js",
 "f4.js",
 "f5.js",
 "f6.js",
 "f7.js",
 "f8.js",
 "adv1.js",
 "adv2.js",
 "pr1.js",
 "pr2.js",
 "pr3.js", "pr4.js",
 "qa1.js", "qa2.js", "qa3.js", "qa4.js", "qa5.js", "qa6.js",
];
for (const f of FILES) {
  const r = spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit', env: process.env });
  if (r.status !== 0) { console.error('SUITE INTERROMPIDA em ' + f + ' (exit ' + r.status + ')'); process.exit(r.status || 1); }
}
console.log('SUITE COMPLETA: ' + FILES.length + ' ficheiros, todos verdes.');
