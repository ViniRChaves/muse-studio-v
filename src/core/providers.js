'use strict';
/* Agent Provider Interface (PUBLIC READY sec. 26): registo modular de
   providers de agente. Apenas o Muse Gadget Adapter esta implementado;
   a interface existe para providers futuros, sem prometer nenhum. */
const platform = require('./platform');
const PROVIDERS = [
  { id: 'muse-gadget', name: 'Muse Gadget Adapter', kind: 'local-bridge', capabilities: ['chat', 'agent-tasks', 'long-tasks'], implemented: true }
];
function list() { return PROVIDERS.map(p => ({ ...p, capabilities: [...p.capabilities] })); }
function get(id) { return list().find(p => p.id === id) || null; }
function describe(id, plat, bridgeAlive) { const p = get(id); if (!p) return null; const mode = platform.musegadgetMode(plat); return { ...p, mode, status: bridgeAlive ? 'connected' : 'disconnected', validated: mode === 'wsl' ? 'windows-wsl-e2e' : 'not-validated-e2e' }; }
module.exports = { list, get, describe };
