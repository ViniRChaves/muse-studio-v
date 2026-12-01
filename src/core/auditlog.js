'use strict';
// Registo de auditoria append-only (JSONL) para operacoes sensiveis do
// Guardian. Nunca regista conteudo de ficheiros nem segredos: apenas
// metadados da operacao (capacidade, operacao, alvo, decisao, perfil).
const fs = require('fs');
const path = require('path');
const MAX_BYTES = 1048576; // 1 MB por ficheiro, 1 geracao de rotacao
function createAuditLog(file) {
  function rotate() {
    try {
      const st = fs.statSync(file);
      if (st.size >= MAX_BYTES) fs.renameSync(file, file + '.1');
    } catch (e) {}
  }
  function record(entry) {
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      rotate();
      const line = JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n';
      fs.appendFileSync(file, line, 'utf8');
      return true;
    } catch (e) { return false; }
  }
  function recent(n) {
    try {
      const lines = fs.readFileSync(file, 'utf8').split('\n').filter(Boolean);
      return lines.slice(-(n || 50)).map(l => { try { return JSON.parse(l); } catch (e) { return null; } }).filter(Boolean);
    } catch (e) { return []; }
  }
  return { record, recent, file };
}
module.exports = { createAuditLog };
