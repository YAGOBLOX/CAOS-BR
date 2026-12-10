# PIPA COMBATE — manual do jogo

> Status: **EM DESENVOLVIMENTO** (versão de testes, iniciada em 09/12/2026). Idioma de tudo: português do Brasil. Dono: Yago Emídio (YAGOBLOX).
> Este jogo é INDEPENDENTE do CAOS BR FPS (`jogos/caos-br-fps/`, finalizado, não mexer).

## O que é
Jogo de **pipa combate** em primeira pessoa: o jogador anda e corre num mapa plano, solta, recolhe e "dá puxões" na linha, e tenta **cortar a linha do robô** serrando-a com a sua, sem ter a própria cortada. O coração do jogo é o sistema de **potes de linha** (23 tipos reais, de algodão cru a fio de aço), com física de verdade de corda, contato, atrito, desgaste, calor e ruptura.

HTML/CSS/JS puro, sem build, sem npm, sem bibliotecas. Render 3D próprio em Canvas 2D (esquerdo: x direita, y cima, z frente; yaw 0 olha para +z).

## Como abrir
- Pelo site: cartão "PIPA COMBATE" → JOGAR (iframe em tela cheia; VOLTAR remove o iframe).
- Direto: `python3 -m http.server 8765` na raiz do repositório e abrir `http://localhost:8765/jogos/pipa-combate/index.html`.

## Telas
Menu · Configurar partida (pote, vento, rajada, umidade, metros, robô e pote do robô) · Potes de linha (catálogo com notas e fontes) · **Laboratório** (duelo de duas linhas visto de perto, com lupa e gráfico de integridade) · Matriz (todos contra todos) · Como jogar · Pausa.

## Controles
WASD andar · Shift correr · mouse olhar (trava o ponteiro) · Espaço/clique = **puxão** · Z/Q ou roda para cima = recolher · X/E ou roda para baixo = soltar · R relançar · Esc/P pausa.
Celular: metade esquerda = analógico, direita = olhar; botões PUXAR / RECOLHER / SOLTAR / RELANÇAR / CORRER / pausa.

## Estrutura
```
index.html, css/jogo.css, capa.png
js/nucleo/util.js        namespace PIPA, constantes, ruído, vetores, quaternions
js/dados/linhas.js       os 23 potes (cada um com nota e fonte); proibida:true = ilegal/perigosa na vida real
js/dados/pipas.js        pipa de teste (massa, painéis, cabresto, rabiola)
js/dados/matriz.js       tabela todos×todos GERADA (não editar à mão)
js/fisica/vento.js       vento (velocidade, direção, rajadas, ruído 3D)
js/fisica/linha.js       corda XPBD; distâncias resolvidas por sistema tridiagonal (Thomas); desgaste, calor, ruptura
js/fisica/pipa.js        corpo rígido com 4 painéis aerodinâmicos (Cl/Cd com estol), rabiola, cabresto
js/fisica/mundo.js       passo fixo 1/240 s, contatos linha×linha, atrito, desgaste, eventos de corte
js/fisica/combatente.js  jogador/robô: mão, carretel, puxão, telemetria
js/fisica/ensaio.js      bancada do laboratório (A parada, B prensada e serrando)
js/render/cena.js        câmera, céu, chão, cenário, linhas (marcas de desgaste/calor), faíscas, pipa
js/jogo/entrada.js       teclado, mouse (pointer lock), toque
js/jogo/partida.js       partida, robô, mão em 1ª pessoa, HUD
js/jogo/laboratorio.js   laboratório e matriz
js/ui/potes.js           catálogo e seletores de pote
js/main.js               telas, laço principal, resolução dinâmica
testes/                  scripts Node/Playwright (veja abaixo)
```

## Física — resumo do que importa
- Linha: nós a cada ~1,5 m; restrições de distância exatas (Thomas). Contato entre segmentos só vale se o cruzamento dos segmentos reais estiver dentro dos dois (tolerância 0,03), lado do contato persistente; atrito de Coulomb; força normal N = λ/dt².
- Desgaste da linha: `dInteg = KW·N·s·dt·abr·fino/(resAbr·d)`; abrasividade = base + cobertura (cerol/vidro) × direção × (1 − 0,5·umidade); revestimento gasta com N·s; calor = μ·N·s/d² (fios de Dyneema/nylon derretem; é o que faz o Dyneema perder para algodão barato, como relatado por fontes).
- Ruptura: tensão > resistência × integridade (× umidade) ou integridade < 4 %. Evento `{tipo:'corte', causa:'corte'|'tensao', ...}`.
- Pipa: estável a ~60–68° de elevação com 3–8 m/s de vento; puxar a linha a faz subir/disparar; 11 m/s já arrebenta linha. Recolhe a 3 m/s, solta a 9 m/s, rampa de 14 m/s².
- Equilíbrio (matriz): topo = aço, kevlar, chilena, tar afegão, fio coreano gardênia, cerol; fundo = algodão cru, seda, nylon lazer, Dyneema.

## Como regenerar a matriz (se mexer no equilíbrio)
`node jogos/pipa-combate/testes/gerar-matriz.js` (grava `js/dados/matriz.js`). Resumo no terminal: `node jogos/pipa-combate/testes/matriz.js`.

## Testes
- Física no Node: `testes/um.js`, `matriz.js`, `voo.js`, `controle.js`, `puxao.js`, `estab.js`…
- Navegador (Playwright; precisa do servidor na porta 8765): `node testes/navegador.js` — tira capturas em `/tmp/claude-0/shots`.
- Ao publicar: bump de `?v=` em `jogos/pipa-combate/index.html` (scripts e CSS) **e** em `GAMES.pipa.url` no `index.html` da raiz.

## Desempenho
Física ≈ 4 ms e desenho ≈ 20 ms por quadro (1280×720). Em máquinas fracas a **resolução dinâmica** (`PIPA.escalaRes`, 0,5–1) reduz os pixels sozinha. No Chromium headless sem GPU do ambiente de desenvolvimento o jogo roda a ~10 FPS: não é representativo; medir em aparelho real quando possível.

## Pendências / ideias
- Testar em celular de verdade (toque, FPS, tela cheia).
- Mais pipas (só existe a de teste), mapas, modos, som, placar, linhas "proibidas" com aviso (já sinalizadas no catálogo).
- Melhorar a IA do robô (hoje simples: aproxima a pipa e puxa).

## Fontes da pesquisa de linhas
Wikipedia (Manja; Fighter kite; Kite line), labra.com.br, Gomberg Kites (FK7), my-best-kite.com, Korea JoongAng Daily (fio gardênia), cartilha do Corpo de Bombeiros de MG sobre cerol/linha chilena, lojas indonésias de benang gelasan/ninja. Cada pote tem `nota` e `fonte` em `js/dados/linhas.js`.
