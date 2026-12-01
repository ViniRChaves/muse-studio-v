'use strict';
/* Connection Doctor (PUBLIC READY sec. 13): agrega factos recolhidos pelo
   processo principal em verificacoes com estado e correcao sugerida.
   Funcao pura sobre factos injetados — sem fs, sem rede, testavel. */
function runChecks(f) {
  const checks = [];
  const push = (id, name, status, detail, fix) => checks.push({ id, name, status, detail, fix: fix || '' });
  if (f.platform === 'win32') push('platform', 'Plataforma', 'ok', 'Windows (' + (f.arch || 'x64') + ') — plataforma suportada.');
  else if (f.platform === 'darwin') push('platform', 'Plataforma', 'warn', 'macOS (' + (f.arch || '') + ') — experimental: suite verde na CI, app nao validada num Mac real.', 'Ver docs/PLATFORM_SUPPORT.md.');
  else if (f.platform === 'linux') push('platform', 'Plataforma', 'warn', 'Linux (' + (f.arch || '') + ') — experimental: suite verde na CI e modulos nativos verificados; GUI nao validada no ambiente de build.', 'Ver docs/PLATFORM_SUPPORT.md.');
  else push('platform', 'Plataforma', 'fail', 'Plataforma desconhecida: ' + f.platform, 'Usa Windows, macOS ou Linux.');
  if (f.dataWritable) push('data', 'Pasta de dados', 'ok', String(f.dataDir || ''));
  else push('data', 'Pasta de dados', 'fail', 'Sem permissao de escrita em ' + f.dataDir, 'Verifica as permissoes da pasta ou reinstala a aplicacao.');
  if (f.dbExists) push('db', 'Base de dados', 'ok', 'Base de dados presente.');
  else push('db', 'Base de dados', 'warn', 'Base de dados ainda nao criada — e criada na primeira utilizacao.', '');
  if (typeof f.diskFreeBytes === 'number') { const gb = f.diskFreeBytes / 1073741824;
    if (gb >= 2) push('disk', 'Espaco em disco', 'ok', gb.toFixed(1) + ' GB livres.');
    else if (gb >= 0.5) push('disk', 'Espaco em disco', 'warn', gb.toFixed(1) + ' GB livres — checkpoints e builds precisam de espaco.', 'Liberta espaco em disco.');
    else push('disk', 'Espaco em disco', 'fail', 'So ' + gb.toFixed(2) + ' GB livres.', 'Liberta espaco em disco antes de continuar.');
  }
  if (f.bridgeDirExists) push('bridgedir', 'Pasta da ponte', 'ok', String(f.bridgeDir || ''));
  else push('bridgedir', 'Pasta da ponte', 'warn', 'Pasta da ponte nao existe ainda: ' + f.bridgeDir, 'E criada quando a ponte arranca; sem ponte, a app funciona em Modo Explorar.');
  if (f.bridgeAlive) push('bridge', 'Ponte Muse', 'ok', 'Ponte ativa' + (f.bridgeVersion ? ' (watcher v' + f.bridgeVersion + ')' : '') + '.');
  else { const fix = f.musegadgetMode === 'wsl' ? 'No Windows, a ponte corre no WSL2: confirma que a distribuicao Linux esta ativa e que o cliente Muse Gadget esta pareado (Assistente de Configuracao).'
      : f.musegadgetMode === 'native' ? 'Confirma que o cliente Muse Gadget (musegadget) esta instalado e pareado neste sistema.'
      : 'A integracao Muse nao foi validada neste sistema operativo; a app continua a funcionar sem ela (Modo Explorar).';
    push('bridge', 'Ponte Muse', 'warn', 'Ponte inativa — as tarefas do agente ficam indisponiveis; editor e projetos funcionam.', fix); }
  if (f.bridgeAlive) { if (typeof f.watcherAgeSec === 'number' && f.watcherAgeSec <= 90) push('watcher', 'Watcher da ponte', 'ok', 'Heartbeat recente (' + Math.round(f.watcherAgeSec) + ' s).'); else push('watcher', 'Watcher da ponte', 'warn', 'Heartbeat antigo ou desconhecido.', 'Reinicia a ponte a partir do Diagnostico da ponte.'); }
  const counts = { ok: 0, warn: 0, fail: 0 }; for (const c of checks) counts[c.status]++;
  const verdict = counts.fail ? 'Problemas por resolver' : counts.warn ? 'Funcional com avisos' : 'Tudo operacional';
  return { checks, counts, verdict };
}
module.exports = { runChecks };
