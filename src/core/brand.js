'use strict';
// Fonte UNICA da identidade do produto (Muse Studio V).
// Nome/slogan vivem aqui; a versao tecnica vem do package.json.
// NUNCA mudar: package.json "name" (define a pasta de dados) nem o appId.
let version = '6.0.0';
try { version = require('../package.json').version; } catch (e) {}
module.exports = {
  name: 'Muse Studio V',
  compact: 'Studio V',
  slogan: 'Develop without limits.',
  version,
  title: 'Muse Studio V',
  titleWithProject: (p) => 'Muse Studio V — ' + p
};
