---
name: Jogos 2D HTML5
description: Jogos Canvas com loop, input, colisoes e audio
version: 1.0.0
dependencies: pixel-art, audio-webaudio
category: jogos
permissions: ler ficheiros do projeto; scripts locais apenas os declarados
---
Loop com timestep fixo e delta limitado; input por teclado+rato com mapa de teclas; colisao AABB por defeito; estados de jogo explicitos (menu/jogar/pausa/fim); audio WebAudio sintetizado; sprites reais (ficheiros de imagem ou pixel art gerada), nunca retangulos como arte final. Testar a logica fora do navegador quando possivel.
