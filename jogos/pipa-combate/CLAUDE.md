# PIPA COMBATE — manual do jogo

> Status: **EM DESENVOLVIMENTO** (versão de testes, iniciada em 09/12/2026). Idioma de tudo: português do Brasil. Dono: Yago Emídio (YAGOBLOX).
> Este jogo é INDEPENDENTE do CAOS BR FPS (`jogos/caos-br-fps/`, finalizado, não mexer).

## O que é
Jogo de **pipa combate** em primeira pessoa, num **parque aberto** (grama com pequenos relevos, trilhas de terra, poucas árvores, bancos, postes, figurantes empinando pipa ao longe, sol e nuvens). O jogador anda e corre, solta, recolhe e "dá puxões" na linha e tenta **cortar a linha do robô** serrando-a com a sua, sem ter a própria cortada. O coração do jogo é o sistema de **potes de linha** (23 tipos reais, de algodão cru a fio de aço), com física de corda, contato, atrito, desgaste, calor e ruptura.

Decisões do dono (09–10/12/2026): **interface mínima** (JOGAR → escolher pote e pipa → jogar), **vento fixo** (5 m/s ≈ 18 km/h, rajadas 25 %, em `partida.js`), **um único mapa**, sem laboratório/matriz/catálogo na interface. As propriedades dos potes continuam valendo na física (para testar).

HTML/CSS/JS puro, sem build, sem npm, sem bibliotecas. Render 3D próprio em Canvas 2D (esquerdo: x direita, y cima, z frente; yaw 0 olha para +z).

## Como abrir
- Pelo site: cartão "PIPA COMBATE" → JOGAR (iframe em tela cheia; VOLTAR remove o iframe).
- Direto: `python3 -m http.server 8765` na raiz do repositório e abrir `http://localhost:8765/jogos/pipa-combate/index.html`.

## Telas
JOGAR entra direto no parque **sem pipa** (modo explorar: câmera livre, arrastar a tela olha em volta, analógico anda; botão EMPINAR PIPA ou tecla F) → **Pipa** (retrato realista animado de 6 pipas: curica, raia, papagaio, pipa de três varetas, patang, rokkaku; barras de agilidade/estabilidade/tração/velocidade; 6 combinações de cores) → **Linha** (pote 3D giratório em WebGL, arraste para girar; grade de 23 potes com miniaturas 3D e ponto de raridade) → Partida → Pausa.

## Controles (gestos individuais; sem botões para a pipa)
Cada gesto é UM comando (nada contínuo/automático), só dentro da região `PIPA.Entrada.zona` (frações da tela, hoje x 36–100 %, y 14–97 %; **ajustar quando o dono indicar a região**):
- arrastar de **baixo para cima** = soltar (+3 m de linha por gesto; repetir para soltar mais);
- arrastar de **cima para baixo** = puxar (uma puxada: recolhe 2,2 m, mão vai para trás devagar);
- **toques** repetidos = desbicar (uma desbicada por toque);
- desbicar logo depois de soltar linha (≤ 1,3 s) faz a pipa **girar**; puxar durante o giro/desbicada empurra a pipa no sentido do giro (lado = inclinação do arrasto ou lado do toque).
- Câmera estável: só gira devagar quando a pipa sai da área central (zona morta); sem painel de força na tela.
- **Analógico fixo** no canto inferior esquerdo (não aparece onde toca; independente dos gestos).
Teclado: WASD · Shift · Espaço desbicar · X soltar · Z puxar · roda do mouse (soltar/puxar) · R relança · C câmera · Esc/P pausa. Botões na tela: só pausa, CÂM e RELANÇAR (quando a pipa cai/é cortada).
Física dos gestos em `fisica/combatente.js` (`soltarGesto`, `puxarGesto`, `desbicarGesto`); teste: `node testes/gestos.js`. Pipa cortada: ganha peso e balanço gradualmente e cai (`node testes/queda.js`). A linha é desenhada como curva suave (Catmull-Rom) e a mão tem palma, dedos e polegar.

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
js/dados/pipas.js        6 pipas (física, malha e visual por fábrica `criar`) + 6 variantes de cor
js/render/retrato.js     retrato 2D realista da pipa no menu
js/render/texturas.js    texturas procedurais pré-desenhadas: árvores (carvalho, ipê amarelo/rosa, cipreste, palmeira), arbustos, prédios, nuvens
js/render/pote3d.js      potes 3D em WebGL puro (carretel de madeira, plástico, tubo, cone, bobina de aço; fio no shader)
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
- Pipa: estável a ~60–68° de elevação com 3–8 m/s de vento; puxar a linha a faz subir/disparar; 11 m/s já arrebenta linha. Recolhe a 5 m/s, solta a 9 m/s, rampa de 22 m/s².
- Equilíbrio (`node testes/matriz.js`): topo = aço, kevlar, chilena, tar afegão, fio coreano gardênia, cerol; fundo = algodão cru, seda, nylon lazer, Dyneema.

## Testes
- Física no Node: `testes/um.js <poteA> <poteB>` (duelo), `matriz.js` (todos contra todos, só no terminal), `voo.js`, `controle.js`, `puxao.js`, `estab.js`…
- Navegador (Playwright; precisa do servidor na porta 8765): `node testes/navegador.js` — tira capturas em `/tmp/claude-0/shots`.
- Ao publicar: bump de `?v=` em `jogos/pipa-combate/index.html` (scripts e CSS) **e** em `GAMES.pipa.url` no `index.html` da raiz.

## Desempenho
Física ≈ 4 ms por quadro; o desenho do terreno (malha polar ~2.200 quadriláteros) é o mais pesado. Em máquinas fracas a **resolução dinâmica** (`PIPA.escalaRes`, 0,5–1) reduz os pixels sozinha. No Chromium headless sem GPU do ambiente de desenvolvimento o jogo roda a ~10 FPS: não é representativo; medir em aparelho real quando possível.

## Pendências / ideias
- Testar em celular de verdade (toque, FPS, tela cheia) e ouvir o som de corte num aparelho real.
- Mais mapas, modos, placar. Lagoa, mais figurantes andando e árvores variadas ainda não foram feitos.
- IA do robô: hoje anda devagar até cruzar a sua linha e dá linha quando a tensão sobe; pode ficar mais esperta.

## Fontes da pesquisa de linhas
Wikipedia (Manja; Fighter kite; Kite line), labra.com.br, Gomberg Kites (FK7), my-best-kite.com, Korea JoongAng Daily (fio gardênia), cartilha do Corpo de Bombeiros de MG sobre cerol/linha chilena, lojas indonésias de benang gelasan/ninja. Cada pote tem `nota` e `fonte` em `js/dados/linhas.js`.

## Fontes da pesquisa de pipas e controles (10–11/12/2026)
Wikipedia (Fighter kite), canaltech (dicas de Pipa Combate: comandos dibicar/puxar/descarregar), playgama (Patang Baaz: tunka/kheench/dheel), tipos regionais de pipa (papagaio, curica, raia, pandorga, arraia...). Testes: `node testes/pipas.js` (voo de cada pipa), `testes/pote3d.html` (galeria dos potes; precisa de servidor e WebGL).

## v12 (12/12/2026)
- HUD: marcador da pipa do robô (anel/seta vermelha com distância "ROBÔ n m"); campo de visão 80° e câmera inclinada para mostrar o horizonte; câmera lenta (~1,2 s) depois de um corte.
- Robô: só empina nos primeiros 22 s e depois se aproxima.
- Mapa: grama mais densa e em duas cores (base escura, ponta clara) e skyline de cidade ao longe (`Cena.skyline`).
- Teste automático de partida: `node testes/piloto.js <segundos> <pote> <pipa> pe|cel|pc` (Playwright; capturas em /tmp/claude-0/shots/piloto_*).
- Pesquisa: Wikipedia (Fighter kite), kiteplans.org, playgama (Patang Baaz), App Store (Pipa Combate 3D), VICE Brasil, canaltech.

## v13 (12/12/2026)
- Desbicar: toques seguidos balançam a pipa para um lado e para o outro (zigue-zague, sobe), sem círculo grande; giro só logo depois de soltar linha. Teste: `node testes/desbica.js`.
- Puxar: recolhe 4,5 m (até 5 m/s) e a pipa vem na direção da mão. Soltar: +4 m e a pipa corre para longe.
- Linha mais fina (1,1–2,4 px) e fio entre as mãos mais fino; pipa desenhada 7× (antes 4,4×).
- Removidos os marcadores (anel/seta) da pipa do robô e da própria pipa.

## v14 (12/12/2026)
- Desbicar comum NÃO gira: cada toque desloca a pipa ~3 m para um lado (alternando) e ela sobe um pouco (`latAc/latT` em `combatente.js`). Só gira se desbicar logo depois de soltar linha (≤ 1,3 s).
- Pipa desenhada 12× (antes 7×).
- v15: desbicar comum ignora a direção do toque e sempre alterna esquerda/direita; o lado é horizontal e perpendicular à linha (não depende da inclinação da pipa).
- v16: durante uma sequência de desbicadas comuns a pipa mantém a postura (sem rolar/girar), mesmo com toques muito rápidos (`qRef` em combatente.js).
- v17: soltar +7 m (até 14 m/s) e puxar −6,5 m (até 9 m/s), rampa 45 m/s²; soltar destrava a pipa da desbicada (antes "taubava": ficava presa à postura guardada e não soltava nem girava); desbicadas comuns voltam ao centro quando a pipa se afasta mais de 1,2 m do ponto inicial.

## v19 (13/12/2026) — visual realista
- `render/texturas.js`: árvores/arbustos/prédios/nuvens desenhados uma vez em canvas e estampados (3 níveis de neblina); copas com milhares de folhas iluminadas pelo sol, ipês floridos, palmeira-imperial, cipreste.
- 26 prédios de bairro ao redor do parque (250–380 m, com neblina), nuvens cúmulo volumosas, faixas de corte e grão no gramado, grama mais densa com pontas claras.
- Braços/pernas com sombra, luz difusa, brilho e dobras de tecido nas mangas.

## v24 (13/12/2026) — fluxo novo + corpo realista
- Fluxo: JOGAR → parque sem pipa → EMPINAR PIPA → escolha de pipa e linha → ▶ EMPINAR → animação de lançamento (segura a pipa, joga ao vento, ela sobe guiada enquanto a linha corre; `Partida.passoLancamento`, linha imune a ruptura durante isso) → modo empinando (gestos) → GUARDAR PIPA volta a explorar. Modos: `explorar | lancando | empinando`.
- Câmera livre no modo explorar: arrastar = olhar (cima/baixo/lados), `E.livre`, `lookX/lookY`; teclas I/J/K/L também olham; F alterna empinar/guardar.
- Personagem: membros afilados com gradiente de luz, camiseta de manga curta e braços de pele, tronco em polígono com dobras e gola, cabeça oval com rosto (olhos, sobrancelhas, nariz, boca), cabelo e orelhas, tênis com sola.
- O robô só começa a se aproximar 25 s depois de a pipa subir.
