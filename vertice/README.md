# Pulse Drift • Vértice

[Jogar no GitHub Pages](https://maria621.github.io/pulse-drift/vertice/)

Corrida arcade com cinco pilotos controlados pelo jogo. Escolha um carro e um circuito. O menor tempo de cada pista fica salvo no navegador.

| Ação | Teclado | Toque |
|---|---|---|
| Direção | A/D ou setas | ◀ e ▶ |
| Freio | S ou ↓ | Freio |
| Nitro | Espaço | Nitro |
| Giro no ar | Q | Giro |
| Parafuso | E | Parafuso |
| Pausa | Esc ou P | Ⅱ |

## Escala e simulação

Uma unidade de cena corresponde a um metro. A simulação avança a 120 Hz. O percurso é parametrizado pela distância horizontal ao longo da linha central. A velocidade horizontal na subida leva em conta a inclinação. A saída da rampa define as componentes horizontal e vertical da velocidade. O arco usa gravidade de jogo de 16 m/s². A assistência na rampa limita a velocidade a 43–63 m/s para manter a aterrissagem no trecho reto. A altura é medida a partir do piso de destino. O indicador de distância informa quanto falta na horizontal até o pouso.

Cada vão tem 108 m. O resultado mostra o alcance do salto mais longo e a maior altura sobre o piso de destino. A câmera abre o campo de visão com a velocidade e acompanha a descida. O cenário usa o atlas local de texturas terrain.webp para asfalto e rochas.

Os rivais usam as mesmas regras de movimento, contato, nitro e voo. Avaliam espaço para ultrapassar, tráfego à frente e curvatura da pista. O ritmo varia com a distância até o jogador, sem mudar posições instantaneamente. O radar mostra a posição lateral e comprime distâncias maiores. O número indica a distância longitudinal até o rival mais próximo que ainda está na corrida. Não há multiplayer.

## Código e testes

A partir da raiz do repositório, execute `python -m http.server 8000` e abra `http://localhost:8000/vertice/`. O céu usa o panorama compartilhado em `ruptura/assets/horizons.webp`. Carros, pistas, relevo próximo e decoração são malhas geradas em execução. A câmera é perspectiva. Navegadores sem WebGL 2 usam rasterização por software em resolução reduzida, sem o mesmo nível de reflexos.

Execute `node --test vertice/tests/*.mjs`. Os testes cobrem os nove pares carro/pista, saltos, concorrentes, controles e manobras.

A distribuição local de Three.js mantém a licença MIT em vendor. Para gerar novamente o módulo a partir da pasta vertice, instale three@0.180.0 e esbuild@0.25.12 e execute `npx esbuild vendor/exports.js --bundle --format=esm --minify --outfile=vendor/three.mjs`.

## Apex

As 31 barreiras dividem-se entre Costa Azul (8), Cânion Rubro (11) e Alpes de Cristal (12). As setas no painel orientam a passagem até 115 m antes do obstáculo. Uma barreira central permite escolher o lado. A passagem pela faixa verde rende 8, 10, 12 e depois 14 de nitro. Uma colisão reduz a velocidade em 21% e consome até 7 de nitro. Os cinco adversários avaliam tanto o tráfego quanto as barreiras. Os recordes Apex ficam separados dos tempos anteriores.

O contador sob a posição usa quadros concluídos por segundo, verificados por sincronização no WebGL. O [perfil adaptativo](https://maria621.github.io/pulse-drift/vertice/?graphics=auto&v=6) usa os mesmos modelos, texturas e iluminação, desliga MSAA e ajusta a resolução interna conforme o tempo de renderização. Em baixa resolução, antecipa a troca de malhas dos rivais e encurta a distância de desenho do cenário. O painel e os controles permanecem na resolução da tela.

## Outros perfis

O [modo padrão](https://maria621.github.io/pulse-drift/vertice/) solicita WebGL 2 com suavização de bordas e densidade de até 1,6 pixel por pixel CSS. Se o contador exibir CPU, a resolução interna se adapta à taxa de quadros. Quando o navegador indica uma limitação grave de desempenho ou não fornece WebGL 2, o renderizador em JavaScript usa a mesma pista e as mesmas carrocerias, com até 360 mil pixels, reflexos por vértice e sombras simplificadas.

O [modo WebGL completo](https://maria621.github.io/pulse-drift/vertice/?graphics=full&v=6) também aceita WebGL emulado, que pode ser lento. Se WebGL 2 não estiver disponível, permanece a opção por software. Ambos os modos compartilham os recordes locais.

Os modelos usam malhas indexadas. Cada trecho da estrada, margem e encosta é testado contra o campo de visão. Detalhes pequenos da beira da pista ficam restritos aos trechos próximos. A simulação continua em passos de 1/120 s e recupera até um segundo entre quadros. Ao perder o foco, a corrida pausa.

### Renderização e testes

Os faróis e as lanternas usam a textura original `fascia.webp` em superfícies curvas. A vegetação combina troncos e planos cruzados com recorte alfa em `grove.webp`. As duas texturas foram criadas com geração de imagem. As sombras das margens e as marcas de borracha são pré-calculadas em coordenadas da pista. O asfalto, os morros e os carros continuam sendo geometria 3D.

Na versão WebGL, uma cerca de sincronização evita enfileirar quadros enquanto a GPU está ocupada. A entrada e a física seguem independentes. A carroceria distante dos rivais entra acima de 27 metros e a detalhada volta abaixo de 23 metros. A troca mantém os faróis e lanternas. O carro do jogador permanece detalhado.

Para avaliar o modo completo, use `?graphics=full` e confirme que o primeiro canvas tem `data-mode="webgl"`. Compare na mesma resolução, veículo e pista. WebGL emulado pode limitar a taxa de quadros mesmo com os gráficos completos ativos.

Com Playwright para Python e Chromium instalados, execute `python vertice/tests/benchmark.py` na raiz do repositório. O teste percorre os primeiros 20 segundos do Cânion Rubro com o Solar em uma janela de 960 × 540 e faz um giro no salto. Conta envios de quadros WebGL, registra o intervalo mediano, o percentil 95 e a resolução interna final de cada perfil. O resultado depende do dispositivo e do driver.
