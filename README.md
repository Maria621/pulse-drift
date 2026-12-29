# Pulse Drift

[**Jogar no navegador**](https://maria621.github.io/pulse-drift/) · [Tela de corrida](docs/race1366.jpg) · [Versão para celular](docs/race390.jpg) · [Testes](https://github.com/Maria621/pulse-drift/actions)

![Pulse Drift, carro esportivo rosa diante de uma cidade neon ao pôr do sol](docs/menu1366.jpg)

Uma corrida arcade de 4,5 km em três setores. A velocidade sobe a cada trecho. Sua escolha é gastar o turbo para atravessar um bloqueio agora ou guardar energia para o trânsito mais intenso do último setor.

## Como jogar

A aceleração é automática. Você começa com três vidas e uma carga de turbo. Cada raio recarrega uma unidade, até três. O turbo protege o carro por 2,4 segundos. A corrida termina na chegada ou ao perder a última vida.

| Ação | Teclado | Tela |
| --- | --- | --- |
| Mudar de faixa | ← e → ou A e D | Setas |
| Ativar turbo | Espaço | Turbo |
| Pausar | P ou Esc | Ⅱ |
| Continuar | P | Continuar |

Cada metro vale um ponto. Ultrapasse um adversário para ganhar 100, colete um raio para ganhar 200 ou atravesse um rival com turbo para ganhar 300. O recorde fica no navegador atual.

## Como funciona

- [Simulação](src/race.mjs) · Passo fixo de 1/120 s. O gerador de tráfego reserva uma faixa livre em cada fileira. A fonte de aleatoriedade pode ser substituída nos testes.
- [Gráficos](src/art.mjs) · A perspectiva usa a distância relativa à câmera para calcular a escala de cada objeto. A cidade é desenhada em uma superfície auxiliar e reaproveitada durante o setor. Carros, letreiros luminosos e pista usam primitivas do Canvas 2D.
- [Áudio](src/audio.mjs) · A trilha combina sequência de baixo e arpejos com osciladores da Web Audio API. A reprodução começa após interação.
- [Interface](src/main.mjs) · Entrada por teclado e toque, pausa ao perder foco, placar e recorde local. O jogo continua disponível se o navegador impedir a gravação do recorde.

## Execução local

Com Python 3 instalado, rode na raiz do repositório e abra [localhost:8000](http://localhost:8000).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

O jogo usa módulos JavaScript nativos e dispensa instalação de pacotes em tempo de execução.

## Verificação

Execute a suíte de regras com Node.js 24. Os testes de interface usam Python 3.12 e Playwright com Chromium.

```sh
node --test
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tests/browser.py
```

O teste de percurso completo usa um piloto automático com tráfego reproduzível. Os testes de navegador aceleram o relógio e simulam controles em três tamanhos de janela. O GitHub Actions repete as verificações em cada push e pull request.
