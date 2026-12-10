# PIPA COMBATE — manual do jogo

> Status: **EM DESENVOLVIMENTO** (versão de testes, iniciada em 09/12/2026). Idioma de tudo: português do Brasil. Dono: Yago Emídio (YAGOBLOX).
> Este jogo é INDEPENDENTE do CAOS BR FPS (`jogos/caos-br-fps/`, finalizado, não mexer).

## O que é
Jogo de **pipa combate** em primeira pessoa, num **parque aberto** (grama com pequenos relevos, trilhas de terra, poucas árvores, bancos, postes, figurantes empinando pipa ao longe, sol e nuvens). O jogador anda e corre, solta, recolhe e "dá puxões" na linha e tenta **cortar a linha do robô** serrando-a com a sua, sem ter a própria cortada. O coração do jogo é o sistema de **potes de linha** (23 tipos reais, de algodão cru a fio de aço), com física de corda, contato, atrito, desgaste, calor e ruptura.

Decisões do dono (09–10/12/2026): **interface mínima** (JOGAR → escolher pote e pipa → jogar), **vento fixo** (6 m/s ≈ 22 km/h, rajadas 25 %, em `partida.js`), **um único mapa**, sem laboratório/matriz/catálogo na interface. As propriedades dos potes continuam valendo na física (para testar).

HTML/CSS/JS puro, sem build, sem npm, sem bibliotecas. Render 3D próprio em Canvas 2D (esquerdo: x direita, y cima, z frente; yaw 0 olha para +z).

## Como abrir
- Pelo site: cartão "PIPA COMBATE" → JOGAR (iframe em tela cheia; VOLTAR remove o iframe).
- Direto: `python3 -m http.server 8765` na raiz do repositório e abrir `http://localhost:8765/jogos/pipa-combate/index.html`.

## Telas
Menu → Escolha (lista de potes só com nome/raridade + 4 cores de pipa) → Partida → Pausa.

## Controles
WASD andar · Shift correr · mouse olhar (trava o ponteiro) · Espaço/clique = **puxão** · Z/Q ou roda para cima = recolher · X/E ou roda para baixo = soltar · R relançar · **C troca primeira/terceira pessoa** · Esc/P pausa.
Celular: metade esquerda = analógico, direita = olhar; botões PUXAR / RECOLHER / SOLTAR / RELANÇAR / CORRER / CÂM / pausa.

## Visual e som
- **Personagem 3D** (`render/humano.js`): corpo com pernas/braços por cinemática inversa, ciclo de caminhada, cabeça que olha a pipa, pote na mão esquerda e mão direita guiando a linha, animação do puxão. Em primeira pessoa aparecem os braços e o pote; em terceira, o corpo todo. O robô e os figurantes usam o mesmo modelo.
- **Pipa** (curica de papel): quatro painéis com iluminação/translucidez, enfeite, borda de papel, varetas (espinha + arco), cabresto e rabiola de pano; sombra no chão. Desenhada ~3,2× maior que o real só para dar para ver a 80 m.
- **Linha grossa** (2–5 px, com contorno e brilho) e **faíscas pequenas** (riscos curtos e um pontinho de brilho) só onde uma linha serra a outra.
- **Corte:** letreiro grande "CORTOU!" (ou "LINHA CORTADA!"/"ARREBENTOU!"), clarão, risco de lâmina, tremor de tela e **som de faca** (WebAudio, `jogo/som.js`). Também: chiado enquanto serra, estalo do puxão e vento ambiente.
- Terreno: `render/terreno.js` (altura, trilhas, ruído). O relevo é só visual (≤ ~0,45 m); a física das linhas usa chão plano em y = 0.

## Estrutura
```
index.html, css/jogo.css, capa.png
js/nucleo/util.js        namespace PIPA, constantes, ruído, vetores, quaternions
js/dados/linhas.js       os 23 potes (cada um com nota e fonte); proibida:true = ilegal/perigosa na vida real
js/dados/pipas.js        pipa de teste (física) + variantes de cor
js/fisica/               vento, linha (corda XPBD), pipa (aerodinâmica), mundo (contatos/desgaste/cortes), combatente
js/render/terreno.js     relevo, trilhas e ruído do parque
js/render/humano.js      pessoa 3D (IK, caminhada, pote)
js/render/cena.js        câmera, céu/sol/nuvens, terreno, cenário, linhas, faíscas, pipa
js/jogo/entrada.js       teclado, mouse (pointer lock), toque
js/jogo/som.js           sons gerados com WebAudio
js/jogo/partida.js       partida, robô, câmera 1ª/3ª pessoa, HUD, letreiro de corte
js/main.js               telas, laço principal, resolução dinâmica
testes/                  scripts Node/Playwright (veja abaixo); testes/ensaio.js = bancada de duelo de linhas
```

## Física — resumo do que importa
- Linha: nós a cada ~1,5 m; restrições de distância exatas (Thomas). Contato entre segmentos só vale se o cruzamento dos segmentos reais estiver dentro dos dois (tolerância 0,03), lado do contato persistente; atrito de Coulomb; força normal N = λ/dt².
- Desgaste da linha: `dInteg = KW·N·s·dt·abr·fino/(resAbr·d)`; abrasividade = base + cobertura (cerol/vidro) × direção × (1 − 0,5·umidade); revestimento gasta com N·s; calor = μ·N·s/d² (fios de Dyneema/nylon derretem; é o que faz o Dyneema perder para algodão barato, como relatado por fontes).
- Ruptura: tensão > resistência × integridade (× umidade) ou integridade < 4 %. Evento `{tipo:'corte', causa:'corte'|'tensao', ...}`.
- Pipa: estável a ~60–68° de elevação com 3–8 m/s de vento; puxar a linha a faz subir/disparar; 11 m/s já arrebenta linha. Recolhe a 3 m/s, solta a 9 m/s, rampa de 14 m/s².
- Equilíbrio (`node testes/matriz.js`): topo = aço, kevlar, chilena, tar afegão, fio coreano gardênia, cerol; fundo = algodão cru, seda, nylon lazer, Dyneema.

## Testes
- Física no Node: `testes/um.js <poteA> <poteB>` (duelo), `matriz.js` (todos contra todos, só no terminal), `voo.js`, `controle.js`, `puxao.js`, `estab.js`…
- Navegador (Playwright; precisa do servidor na porta 8765): `node testes/navegador.js` — tira capturas em `/tmp/claude-0/shots`.
- Ao publicar: bump de `?v=` em `jogos/pipa-combate/index.html` (scripts e CSS) **e** em `GAMES.pipa.url` no `index.html` da raiz.

## Desempenho
Física ≈ 4 ms por quadro; o desenho do terreno (malha polar ~2.200 quadriláteros) é o mais pesado. Em máquinas fracas a **resolução dinâmica** (`PIPA.escalaRes`, 0,5–1) reduz os pixels sozinha. No Chromium headless sem GPU do ambiente de desenvolvimento o jogo roda a ~10 FPS: não é representativo; medir em aparelho real quando possível.

## Pendências / ideias
- Testar em celular de verdade (toque, FPS, tela cheia) e ouvir o som de corte num aparelho real.
- Mais pipas (hoje só a de teste, com 4 cores), mais mapas, modos, placar.
- IA do robô: hoje anda devagar até cruzar a sua linha e dá linha quando a tensão sobe; pode ficar mais esperta.

## Fontes da pesquisa de linhas
Wikipedia (Manja; Fighter kite; Kite line), labra.com.br, Gomberg Kites (FK7), my-best-kite.com, Korea JoongAng Daily (fio gardênia), cartilha do Corpo de Bombeiros de MG sobre cerol/linha chilena, lojas indonésias de benang gelasan/ninja. Cada pote tem `nota` e `fonte` em `js/dados/linhas.js`.
