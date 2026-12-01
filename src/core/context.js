'use strict';
// NEXUS Contexto (M2): construcao do contexto enviado a Muse, como modulo
// puro e testavel (antes vivia dentro de main.js). Sem truncamentos silenciosos.
const { MODES: NEW_MODES, modeInstructions } = require('./modes');
const MODES = {};
for (const [id, m] of Object.entries(NEW_MODES)) MODES[id] = modeInstructions(id);
MODES.chat = NEW_MODES.chat.instructions;
MODES.plano = MODES.plan; MODES.dev = MODES.code; MODES.revisao = MODES.audit;
MODES.debug = 'MODO DEPURACAO: reproduz o problema primeiro, isola a causa raiz com evidencias (logs, comandos, leitura de codigo), corrige a causa (nao so o sintoma) e verifica a correcao. Relata causa, correcao e verificacao.';
function winToWsl(p) { const m = String(p).match(/^([A-Za-z]):\\(.*)$/); if (!m) return p; return '/mnt/' + m[1].toLowerCase() + '/' + m[2].replace(/\\/g, '/'); }
function buildProjectContext({ project, sessionName, mode, customInstructions }) {
  const wsl = winToWsl(project.path);
  let ctx = 'Projeto aberto no Muse Studio V: "' + project.name + '" (sessao: ' + sessionName + '). Pasta do projeto no WSL (gadget): ' + wsl + ' (Windows: ' + project.path + '). Tens acesso a este PC pelo gadget pareado: usa as tuas ferramentas de dispositivo (system.run, file.read, file.write) para trabalhar SOMENTE dentro dessa pasta do projeto. Nunca mexas fora dela. Responde em portugues, com um resumo claro do que fizeste, dos arquivos criados/alterados e de testes que tenhas corrido.';
  if (MODES[mode]) ctx += '\n\n' + MODES[mode];
  if (customInstructions && customInstructions.trim()) ctx += '\n\nINSTRUCOES PERSONALIZADAS DO UTILIZADOR: ' + customInstructions.trim();
  return ctx;
}
module.exports = { MODES, winToWsl, buildProjectContext };
