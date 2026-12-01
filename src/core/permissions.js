'use strict';
// Guardian 2.0 (FOUNDATION): perfis de permissao granulares para as
// operacoes que passam pelas APIs da IDE (processo principal).
//
// AMBITO HONESTO: este modulo controla apenas o que a IDE executa a pedido
// do renderer (ficheiros, terminal, git de leitura, abertura externa).
// NAO controla o que a Muse faz diretamente no dispositivo pareado
// atraves do Gadget SDK — esse caminho nao passa pela IDE e nenhum perfil
// aqui o pode bloquear. Ver docs/FOUNDATION_GUARDIAN.md.
const CAPS = ['read', 'write', 'create', 'delete', 'move', 'exec', 'externalRead', 'outsideRoot', 'network'];
const PROFILES = {
  readonly: { read: true, write: false, create: false, delete: false, move: false, exec: false, externalRead: false, outsideRoot: false, network: false },
  workspace: { read: true, write: true, create: true, delete: true, move: true, exec: true, externalRead: true, outsideRoot: false, network: true },
  developer: { read: true, write: true, create: true, delete: true, move: true, exec: true, externalRead: true, outsideRoot: true, network: true },
  administrative: { read: true, write: true, create: true, delete: true, move: true, exec: true, externalRead: true, outsideRoot: true, network: true },
};
const AUDITED = new Set(['delete', 'exec', 'externalRead', 'outsideRoot']);
function resolveCaps(profileName, custom) {
  if (profileName === 'custom') {
    const out = {};
    for (const c of CAPS) out[c] = !!(custom && custom[c]);
    out.read = true; // leitura e o minimo para a IDE abrir
    return out;
  }
  return { ...(PROFILES[profileName] || PROFILES.workspace) };
}
function createGuard(opts) {
  const getProfile = (opts && opts.getProfile) || (() => 'workspace');
  const getCustom = (opts && opts.getCustom) || (() => ({}));
  const audit = (opts && opts.audit) || null;
  function caps() { return resolveCaps(getProfile(), getCustom()); }
  function allows(cap) { return !!caps()[cap]; }
  function check(cap, op, target) {
    const profile = getProfile();
    const ok = allows(cap);
    if (audit && (!ok || AUDITED.has(cap))) {
      audit.record({ profile, cap, op: String(op || ''), target: target ? String(target).slice(0, 300) : '', decision: ok ? 'allow' : 'deny' });
    }
    if (!ok) {
      const err = new Error('Guardian: operacao "' + cap + '" negada pelo perfil "' + profile + '". Altera o perfil nas Definicoes > Guardian se foi intencional.');
      err.code = 'GUARDIAN_DENIED'; err.cap = cap; err.profile = profile;
      throw err;
    }
    return true;
  }
  return { check, allows, caps, CAPS, PROFILES };
}
module.exports = { createGuard, resolveCaps, CAPS, PROFILES };
