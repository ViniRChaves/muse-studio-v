---
name: Empacotamento Windows
description: Executaveis e instaladores Electron no Windows
version: 1.0.0
category: codigo
permissions: ler ficheiros do projeto; scripts locais apenas os declarados
---
Licoes verificadas: better-sqlite3 precisa de bindings e file-uri-to-path no pacote; processos de fundo via servico systemd do WSL sobrevivem, filhos de wsl.exe nao; instalador proprio testado com clique real; declarar honestamente a ausencia de assinatura digital (SmartScreen). Testar a copia instalada, nao so o dist.
