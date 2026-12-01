'use strict';
// NEXUS 4.1 — Performance Lab (N7): medicoes locais repetiveis das operacoes
// quentes (listar diretorio, indexar, pesquisar), sem numeros inventados.
function timeIt(fn) { const t0 = process.hrtime.bigint(); const r = fn(); const ms = Number(process.hrtime.bigint() - t0) / 1e6; return { result: r, ms: Math.round(ms * 100) / 100 }; }
module.exports = { timeIt };
