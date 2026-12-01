# NEXUS 4.1 — N5: Visual Intelligence 2.0 e Game Studio 3.0 (2026-11-30)

## Visual Intelligence 2.0
- Descodificador PNG proprio (core/png.js decodePNG): tipos de cor 0/2/3/4/6, profundidades 8/16, todos os filtros (None/Sub/Up/Average/Paeth), paletas PLTE. Limitacao declarada: PNG entrelacado (Adam7) devolve erro explicito. Verificado por roundtrip exato e por um PNG RGB com filtro Sub construido a mao.
- diffPixels (core/visual.js): comparacao pixel a pixel real com tolerancia configuravel — devolve contagem exata, percentagem, delta maximo e uma IMAGEM de diff (mudancas a vermelho sobre a nova captura atenuada). Tamanhos diferentes: declarado sem inventar diff. O relatorio lembra: diff mede mudanca, nao melhoria estetica; a avaliacao continua a ser da Muse sobre a captura (envio existente) — ciclo capturar -> diff -> enviar a Muse -> corrigir -> recapturar fica disponivel na paleta.
- Capturas em resolucao: o preview e redimensionado de verdade (390x844, 768x1024, 1440x900...) e capturado nesse tamanho, para veres o comportamento responsivo real; o tamanho volta ao normal depois.

## Game Studio 3.0
- Nucleo testavel (core/gamestudio.js): corte de tilesets com deteccao de tiles vazios e hashes, empacotamento de frames em spritesheets sem sobreposicao (shelf packing determinista), modelo de mapas com camada de colisao e validacao estrutural, manifestos de assets reutilizaveis.
- Editor de pixels: selecao retangular (apagar/copiar/colar), onion skin (frame anterior a 35%), linha do tempo de frames com miniaturas clicaveis e apagar frame.
- Tilesets: importar PNG como tileset (tiles de 16px), escolher um tile e pintar com ele no sprite (amostragem real dos pixels do tile).
- Editor de mapas 16x16: pintar tiles (do tileset ou cores), camada de colisoes em modo proprio, exportar assets/map.json reutilizavel pelo codigo do jogo.
- Asset Pipeline: "Pacote de assets" escreve assets/manifest.json com sprite(s) e tileset (ficheiro, dimensoes, frames, tileSize) — o mesmo formato que o nucleo valida.

## Testes
N5: 10/10 (inclui fixture corrigida durante o desenvolvimento — o erro estava no dado de teste, nao no codigo; verificado por inspecao). Suite total: 191/191.
