'use strict';
// NEXUS Guardian (M1/M2): validacao de fronteiras no processo principal.
// O renderer nunca escolhe a raiz: qualquer root/cwd vindo do IPC tem de
// coincidir com um projeto registrado. Extraido de main.js para ser testavel.
const path = require('path');
function makeRootValidator(getProjects) {
  const norm = (p) => { const r = path.resolve(String(p)); return process.platform === 'win32' ? r.toLowerCase() : r; };
  return function validateRoot(root) {
    const r = path.resolve(String(root));
    const okp = (getProjects() || []).some(pp => norm(pp.path) === norm(r));
    if (!okp) throw new Error('Pasta nao registrada como projeto no MUSE STUDIO: ' + r);
    return r;
  };
}
function assertHttpUrl(u) {
  const url = new URL(String(u));
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Protocolo nao permitido: ' + url.protocol);
  return url.toString();
}
module.exports = { makeRootValidator, assertHttpUrl };
