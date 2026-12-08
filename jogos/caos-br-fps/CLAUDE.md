# CAOS BR FPS — manual do jogo (pasta `jogos/caos-br-fps/`)

> **STATUS: JOGO FINALIZADO (v91, 08/12/2026). Não mexa nesta pasta a menos que o dono peça EXPLICITAMENTE para voltar ao "CAOS BR FPS".** Pedidos novos = outro jogo (veja `../../CLAUDE.md`).
> **Atenção aos caminhos:** este manual foi escrito quando a pasta se chamava `jogo/` na raiz do repositório. Em qualquer lugar abaixo, `jogo/` = ESTA pasta (`jogos/caos-br-fps/`). Os testes e ferramentas rodam de dentro dela (`cd jogos/caos-br-fps`). A capa do jogo é `capa.png` (antes `caos-br-fps.png` na raiz). `GAME_URL` agora é `jogos/caos-br-fps/index.html?v=NN` no `index.html` do SITE (raiz).
> Exceção: `git show 7aac342:jogo/modelos/mapas/ranqueado.glb` continua com o caminho antigo (é o histórico do git).

## (texto original)

> Leia este arquivo ANTES de mexer em qualquer coisa. Vale para qualquer IA ou ferramenta (Claude, ChatGPT, Codex, Cursor, Gemini etc.) e para pessoas.

## O que é o projeto
- **Site** (GitHub Pages: https://yagoblox.github.io/CAOS-BR/) com a vitrine do jogo **CAOS BR FPS**.
- **Jogo** (beta) dentro da pasta `jogo/`, em HTML/CSS/JS puro + three.js (carregado de CDN). Não usa build nem npm.
- Dono: Yago Emídio (YAGOBLOX). Idioma: **português do Brasil** (textos, comentários e commits).

## Estrutura
```
index.html        site (vitrine + tela do jogo)
scripts.html      página de scripts
caos-br-fps.png   capa do jogo
jogo/             o jogo completo (tem o próprio index.html, css/ e js/)
  README.md       estrutura interna do jogo (mapas, modos, o que carrega e quando)
  img/armas/             ícones das armas (menu ARMAS, slots e HUD)
  js/armas/armas-3d.js   malhas 3D das armas novas (GUNMESH)
  js/dados/armas-dados.js   lista de armas (WP): números, preço, ícone, modelo
  js/nucleo/utils.js   função fit(): tamanho/escala da tela do jogo (VER REGRAS ABAIXO)
```

## FLUXO DE PUBLICAÇÃO (regra do dono, v72) — leia antes de publicar
- **Padrão**: o dono pede a alteração → a IA testa, faz commit e publica em `main` (GitHub Pages) como sempre.
- **Só quando o dono disser "quero ver primeiro" / "me dá uma prévia" / "quero testar antes de publicar"** (ou algo equivalente): NÃO publicar em `main`. Fazer o trabalho num branch `previa` (`git checkout -b previa`), NÃO dar `git push origin HEAD:main`, e entregar ao dono uma versão jogável SEM publicar o site: publicar o jogo (`jogo/` inteira, com `index.html` do jogo como página e o resto em `files`) como **Artifact privado** (limites do Artifact: 16 MB por arquivo; `modelos/mapas/ranqueado.glb` tem ~15,6 MiB — conferir; se o Artifact recusar o arquivo grande ou o jogo não rodar lá, dizer ao dono com honestidade e oferecer outra forma, sem publicar em `main`).
- Se o dono **aprovar**: aplicar o branch em `main` (`git checkout main && git merge previa` ou cherry-pick), conferir cache `?v=`, `git push origin HEAD:main`. Se pedir ajustes: continuar no branch `previa` e atualizar a prévia (mesmo Artifact, mesma URL). Se reprovar: descartar o branch.
- A prévia nunca altera `main` nem o site publicado. Nunca publicar em `main` algo que o dono pediu para ver antes.
- Login/servidor: a v78 criou, mas a v79 DESLIGOU (ver seção v79).

## Como o jogo entra no site
- O botão **▶ JOGAR** (`openGame()` no `index.html`) abre uma tela cheia (`#game-screen`) e cria um `<iframe src="jogo/index.html">` dentro de `#game-play-area`.
- O botão **← VOLTAR À SELEÇÃO** (`closeGame()`) **remove o iframe** (para som, loop e libera memória). Não troque isso por "esconder" o iframe.
- O jogo só é carregado quando clica em JOGAR. Não carregue o jogo na abertura do site.
- No celular, ao abrir, o site tenta tela cheia e travar na horizontal.

## REGRAS QUE NÃO PODEM QUEBRAR
1. **O jogo é DEITADO (paisagem), palco lógico 800×450.** Em celular em pé, o próprio jogo gira o palco 90° (`rot` em `jogo/js/nucleo/utils.js`). Mantenha isso.
2. **A TELA DO JOGO É ESTICADA E PREENCHE A TELA INTEIRA, sem faixas/espaços nas laterais.**
   - `fit()` em `jogo/js/nucleo/utils.js` usa `scale(sx, sy)` com valores **diferentes** em cada eixo (largura da tela ÷ 800, altura da tela ÷ 450).
   - **NÃO** volte para escala uniforme (`Math.min(...)`), **NÃO** adicione `letterbox`/barras/`object-fit: contain` no palco.
   - Os toques usam `getBoundingClientRect()` (`jogo/js/sistemas/entrada.js`), então funcionam com a escala esticada. Se criar novo código de toque/mira, **converta coordenadas pelo retângulo do elemento**, nunca assumindo escala uniforme.
3. **O iframe do jogo ocupa 100% da área disponível** (`#game-play-area iframe`, `position:absolute; inset:0`). Sem margens, sem bordas, sem `max-width`.
4. **A barra superior com o botão VOLTAR deve ser pequena** para não atrapalhar (fonte ~10–11px, padding ~3–5px). Não aumente. Não cubra o HUD do jogo.
5. **Não use bibliotecas novas por CDN sem necessidade** e não adicione build/npm. Tudo é arquivo estático.
6. As funções chamadas entre arquivos precisam existir antes de serem usadas (a ordem dos `<script>` em `jogo/index.html` importa).

## Como atualizar o jogo
1. Substitua/edite os arquivos dentro de `jogo/` (mantenha os caminhos relativos: `js/...`, `css/...`).
2. Se vier um zip novo do jogo, **preserve** as regras acima, principalmente o `fit()` esticado em `utils.js`. Se o zip novo trouxer o `fit()` antigo (escala uniforme `Math.min`), reaplique a versão esticada.
3. Para adicionar mapa ou modo, siga `jogo/README.md` (copiar `_modelo` e registrar em `jogo/js/carregamento/manifesto.js`).
4. Se mudar o nome ou o caminho de `jogo/index.html`, atualize `GAME_URL` no script do `index.html` do site.

## Como adicionar uma ARMA
1. **Dados**: em `jogo/js/dados/armas-dados.js`, adicione uma linha no FIM da lista `WP` (antes do PUNHO não importa; nunca reordene nem apague as existentes, porque o jogador salva as armas pela posição). Campos explicados no topo do arquivo. O **preço é o campo `pr`** (é só mudar ali).
2. **Ícone**: `jogo/img/armas/<id>.png` (PNG com fundo transparente, ~256x96, arma de lado com o cano para a direita, cor clara). Campo `ic`.
3. **Modelo 3D**: em `jogo/js/armas/armas-3d.js`, adicione `<id>:{v:[...],i:[...]}` ao `GUNMESH` (v = vértices x,y,z multiplicados por 20 e arredondados; i = índices dos triângulos; eixo +x = cano, origem = mão). Campo `m` = `<id>`. Sem modelo, a arma funciona mas fica invisível na mão.
4. Pronto: ela aparece sozinha no menu ARMAS (comprar/equipar). Não precisa mexer em loja, slots ou HUD.

Como o jogo trata armas:
- No menu **ARMAS** o jogador compra e **EQUIPA uma arma só**. Na partida ele tem **2 slots: a arma equipada + PUNHO** (tocar na arma que já está na mão **recarrega**; tocar na outra puxa).
- As 6 primeiras entradas de `WP` (PISTOLA, FUZIL, SHOTGUN, SMG, SNIPER, REVÓLVER) são antigas e estão com `hide:1`: não aparecem no menu nem na partida; só ficam porque os bots usam o modelo do FUZIL e os saves usam a posição. Armas com `st:1` são as iniciais (M1911, REMINGTON 870, M4A1).
- **Todas as janelas (cards) têm botão ✕ fixo no topo**, e fecham também tocando fora ou com Esc (`open()` em `jogo/js/nucleo/overlay.js`). Na partida, o botão **⬅ LOBBY** (`#quit`) volta ao lobby. Não remova.
- O jogador **equipa até 3 armas** no menu ARMAS (`eqs` em `economia.js`, salvo em `sv.q`). Na partida: um slot por arma equipada + PUNHO. **Tocar na arma que já está na mão recarrega; tocar em outra troca.**
- Botões do jogo usam **ícones SVG** (sprite no começo do `#game` em `jogo/index.html`: boneco pulando/agachado/deitado, mira, recarga, tiro, lobby...). Não volte para emoji (ficam cinza/quebrados em alguns aparelhos). Estilo em `jogo/css/jogo.css` (bloco "BOTÕES DO JOGO"). O minimapa é desenhado em `hud.js`.
- **CACHE:** a cada atualização, mude a versão `?v=` em 3 lugares: `GAME_URL` no `index.html` da raiz, as tags `<script>/<link>` do `jogo/index.html` e `ver` em `jogo/js/carregamento/manifesto.js`. Sem isso o navegador pode mostrar arquivos velhos.
- Modelos 3D novos têm 3 cores por vértice (campo `c` em `GUNMESH`: 0 escuro, 1 madeira, 2 metal claro).
- O **PUNHO** é a entrada com `fist:1` em `WP` (sem munição, golpe de curto alcance, sem modelo 3D). Não remova.
- No modo **ESTANDE** (`allWeapons:true`) aparecem todas as armas + punho, em ícones pequenos.
- O salvamento fica em `localStorage` `sv` = `{c: moedas, o: armas compradas, q: armas equipadas}`.

## Checklist antes de enviar (testar em 3 tamanhos)
- Computador (ex.: 1280×720), celular **em pé** (ex.: 390×780) e celular **deitado** (ex.: 780×390).
- Clicar em JOGAR: o lobby do jogo preenche a tela inteira, sem espaços nas laterais, e o botão DECOLAR aparece.
- Clicar em VOLTAR: volta para o site e o iframe some (`document.querySelector('iframe')` deve ser `null`).
- Console sem erros (o jogo precisa de internet só para o three.js).
- Clicar em DECOLAR inicia a partida (testar no site publicado ou com internet).

## Dados salvos no aparelho (`localStorage`)
`nick`, `cfg`, `sv`, `lay` (nome, configurações, progresso/moedas e posição dos botões do HUD).

## Commits
Mensagens curtas em português, no imperativo (ex.: "Corrige tela esticada no celular").

## Controles do HUD (estilo Free Fire)
- Botão ATIRAR é analógico: base fixa + bolinha (`.fk`) que acompanha o dedo até um limite; arrastar o dedo gira a câmera SEM parar de atirar (eventos no `window` em `entrada.js`). Não troque por `click`/`pointerleave`.
- Analógico de andar flutua e **segue o dedo** (a base anda junto quando o dedo passa do raio). Desenho no `hud.js`.
- Os outros botões ficam em arco ao redor do ATIRAR (`applyCfg()` em `config.js`), longe do centro onde fica o boneco. `cfgv` (cfg) e `layv` (layout-hud.js) forçam o padrão novo uma vez; mude o número para resetar de novo.

## Bala e cores das armas
- Cada arma em `WP` tem `bv` (velocidade da bala), `rg` (alcance), `bn`/`bt` (comprimento/espessura do traço). A bala é um traço fino alinhado à direção (`render3d.js`) e anda em sub-passos de ~8px (`loop.js`) para não atravessar parede/inimigo.
- As cores das armas 3D são por região em `colr()` dentro de `jogo/js/armas/modelos-armas.js` (uma regra por arma, com o campo `m`). Arma nova sem regra usa as 3 cores padrão.

## Personagem 3D
- `jogo/js/personagens/modelos.js` (humanoide com quadril/joelho/ombro/cotovelo encaixados) e `animacoes.js` (pose + IK de 2 ossos: as mãos seguram a arma; punho = guarda de boxe).
- O CORPO é independente da câmera: `p.fa` (loop.js) vira suave para onde anda; ao atirar/mirar vira para a mira. A bala sempre sai pela mira (câmera), não pelo corpo.
- O lobby mostra o mesmo boneco em 3D (`jogo/js/lobby/heroi3d.js`, carrega three.js em 2º plano via `CAOS.loadChars()`); se falhar, fica o desenho 2D (`#hero`).

## Lobby e transições
- Lobby enxuto (estilo Free Fire): perfil, moedas, ⚙️, LOJA (compra/equipa armas — não existe mais botão ARMAS), NOVIDADES, modo/mapa e DECOLAR. Só deixe botão que tenha função.
- Agachar/deitar são animados: `m.cs`/`m.ps` em `animacoes.js` (corpo) e `p.hs` em `loop.js` + `SM()` em `combate.js` (câmera). Não volte para troca instantânea.
- Os bots seguram o M4A1 (`BOTW` em `modelos-armas.js`); a posição da arma na mão é em `poseN`.

## IA dos bots (loop.js, bloco dos bots)
- Miram na altura real do jogador (em pé/agachado/deitado): ~10% cabeça, ~30% peito, o resto erra por perto. `shoot(e,a,dm,o,ty,d)` em `combate.js` recebe a altura alvo.
- Esquivam (pulam/agacham, mais quando o jogador mira neles), andam com velocidade suave, se afastam uns dos outros e giram suave. Para ajustar a dificuldade: as chances em `const sd=...`/`r<.1`/`r<.4`, `q.rate` e `q.dmg` nos modos.

## Mapas e escolha de mapa
- Mapas: `ilha`, `deserto` (casas de adobe, montanhas de areia, cactos grandes, árvores secas, mesas, trilhas) e `estande`. Cada um em `jogo/js/mapas/<id>/mapa.js`, registrado em `manifesto.js` com `img` (prévia em `jogo/img/mapas/<id>.png`, 480x270) e listado em `maps:[...]` dos modos que podem usá-lo.
- O lobby abre a tela ESCOLHER MAPA (`openMaps()` em `lobby.js`) com imagem + nome de cada mapa do modo. Mapa novo: copie `_modelo`, registre no manifesto, ponha a prévia em `img/mapas/` e confira (spawns/kits fora de paredes e alcançáveis).
- Campo opcional `waterColor` no mapa troca a cor do "mar" fora da borda (deserto usa areia).
- Colisores dos objetos devem cobrir quase toda a base visual (montanhas ~.85 do raio, pedras ~.95), senão o boneco "entra" neles.
- A câmera em 3ª pessoa não atravessa parede: `camRay()` em `combate.js` encurta o recuo até antes do 1º obstáculo. Mira = bolinha (anel + ponto) em `drawCh()` no `hud.js`.

## Modelo do jogador (Xbot, glb)
- O jogador usa `jogo/modelos/xbot.glb` (esqueleto Mixamo; animações idle/walk/run). Os bots continuam com o boneco simples e leve (`humanoid(0)`). Os outros GLB de teste (soldado/michelle/readyplayer) foram REMOVIDOS na v32. Licença do Xbot: modelo de exemplo do three.js (Mixamo) — confira antes de publicar.
- `xbotBody()` (modelos.js) e `poseX()` (animacoes.js): mistura de animações por velocidade, agachar = quadril/joelhos por código, deitado = corpo girado, mãos na arma por IK de 2 ossos (`ik2`). O three r128 mede a malha errado (bind pose): a altura é fixa em 1,8 m (`XB_H/1.8`).
- Carregamento: `CAOS.loadXbot()` (carregador.js), com limite de 25 s; se falhar, usa o boneco simples. `js/lib/GLTFLoader.js` e `SkeletonUtils.js` são do three r128 (local, sem CDN extra).
- Trocar de modelo: ajuste nomes dos ossos `mixamorig*` e a altura real em `xbotBody()`.

## Roupa e poses do Xbot (v20)
- `xbClothes()` (fim de `modelos.js`): roupa estilo samurai/oni (referência do dono): jaqueta azul com lapela rosa, calça larga roxa, faixa magenta, ataduras, sandália branca, máscara oni vermelha com chifres e coque. Peças presas aos OSSOS. Cintura fina (corpo masculino). Medidas em cm.
- `poseX()`: andar/correr só em pé; agachado/deitado usam o parado + pose por código (sem tremer). Agachar: queda do quadril `88.8*(1-cos(1.05*cs))`. Cotovelos com pole para fora (mão não cruza o corpo); arma em z=4.4, foregrip limitado a 9.
- v22: cintura afinada por osso em `poseX()` (`Hips.scale.x=.8`, `Spine2` e `UpLeg` com `1/.8` para ombros/pernas ficarem normais). Roupa cobre costas inteiras (jaqueta com `ez` ~.98 e deslocada para trás) e tem mais detalhes (dobras da calça, trevo, ataduras, dentes da máscara, chifres).
- v23: a roupa do Xbot agora é uma CÓPIA INFLADA da malha do corpo (`Beta_Surface`) ligada ao mesmo esqueleto (skinning), com cor/folga por região (altura/abertura do corpo em T-pose) em `xbClothes()`. Material precisa de `skinning:true` (three r128). Só a máscara/cabelo/chifres são peças rígidas no osso Head. Para mudar a roupa, ajuste as regiões `if(y<...)` (cor `hex`, folga `f` em cm).

## Skins (v24) — conjuntos completos, só o dono adiciona
- Lista e menu em `jogo/js/sistemas/skins-dados.js` (`CAOS.SKINS`). Botão SKINS no lobby (`data-p="Skins"` → `openSkins()`). Escolha salva em `localStorage` `sk` = `{s:id, o:[ids comprados]}`. O jogador NÃO envia skins: nova skin = imagem em `jogo/img/skins/<id>.png` + 1 linha em `CAOS.SKINS`.
- `tipo:'mc'` = boneco de blocos (Minecraft) em `js/personagens/skin-mc.js` (`mcBody`/`poseM`): PNG 64x64 (ou 64x32), braço fino detectado sozinho. `tipo:'xbot'` = Xbot com roupa Samurai Oni (código em `xbClothes`). Skin que falha ao carregar cai no Xbot.
- Preço: campo `pr` (0 = grátis). Compra ainda NÃO existe (`have()` em skins-dados.js): skin com `pr>0` não comprada mostra EM BREVE. Ao criar a compra, some moedas (`coins`/`saveSv` em economia.js) e coloque o id em `o`.
- `humanoid(1)` escolhe o modelo pela skin; o boneco do lobby troca com `heroRefresh()`. Os bots não usam skins.
- Skin oficial do Steve (Mojang) NÃO está no projeto (não foi possível baixar/recriar): para usar, ponha `steve.png` em `img/skins/` e registre 1 linha.

## Fundo do lobby (v25)
- `#lbg` em `jogo/index.html` (SVG de corredor roxo em perspectiva + `.fs` formas flutuando + `#beam`/`#ped` pedestal) e CSS no fim de `css/lobby.css`. É só decoração (`pointer-events:none`); o boneco 3D fica centralizado sobre o pedestal. NÃO é interativo.
- `#rank` = espaço reservado flutuando (bloco "PATENTE") para o futuro sistema de patentes: troque `.gem` pela imagem da patente. Ainda não clicável.
- v26: lobby com `#wall` (parede de armas AK-47/MP5/SCAR, só decoração, ícones de `img/armas/`), mais detalhes no fundo (gerado por SVG em `#lbg`), pedestal com sombra e boneco que GIRA arrastando (`heroi3d.js`: `spin`). A roupa do Xbot agora também cobre a malha `Beta_Joints` (cintura/juntas), com a escala/altura tirada da `Beta_Surface`.
- v27: fundo do lobby mais colorido (janelão com cidade ao pôr do sol, caixas, holofotes, partículas, cores laranja/ciano/rosa/amarelo); boneco menor, em 3/4, com pose relaxada (`m.relax=1` em `heroi3d.js`: arma baixa em `poseX`/`poseM`) e giro invertido para seguir o dedo (`spin-=`).

## Lobby 3D de verdade (v28)
- `jogo/js/lobby/heroi3d.js` monta uma CENA three.js (hangar com paredes/piso/teto com textura e relevo feitos no código, spot do teto com SOMBRA, luzes coloridas de neon, luz laranja da janela, névoa, feixe de luz, poeira, parede de armas AK-47/MP5/SCAR, bloco flutuante da PATENTE `rank`, pedestal) e o boneco. Render em `#lbg3d` (canvas 1200x675, dentro de `#lbg`). Se o three/WebGL falhar (ou Lobby 3D = Desligado), fica só um degradê escuro (v32 removeu o fundo 2D/SVG e o boneco de papel).
- Arrastar em `#hero` (área transparente sobre o boneco) gira o boneco (`spin`). Tudo o mais é decoração, sem toque. `CAOS.lobby={sc,cam,r}` expõe a cena para depuração.
- Para mexer: luzes (`key`, `cyan`, `orange`, `sun`, `rackL`), medidas da sala (`RW`,`RH`,`ZB`), arma da parede (`drawRack`, lista de 3 ids), patente (`rank`). Unidades ~ cm; o boneco tem 61 de altura, câmera em z=238.

## Botões do lobby no estilo do pacote (v29)
- Os botões do lobby seguem o pacote do dono ("botoes-lobby-v2", estilo Free Fire): perfil (`.lprofile`, `#nick`), moedas (`.lcur`, `#coins`), engrenagem `.lgear` (`data-p="Config"`), banner NOVIDADES `.lbanner`, botões laterais `.lside` (LOJA, SKINS, com ícones SVG de linha laranja), modo/mapa `.pmode` (`#mode`/`#modeName`, `#mapSel`/`#mapName`/`#mapHint`) e DECOLAR `.pstart` (`#go`). CSS no fim de `css/lobby.css` (medidas do pacote cqw×8 px); fonte Barlow Condensed (Google Fonts no `<head>` de `jogo/index.html`, com fallback Arial Narrow/Impact).
- Os ids e `data-p` NÃO mudam (lobby.js depende deles). Do pacote NÃO foram adicionados Luck Royale, Passe, Missões e número de squad (o jogo não tem essas funções). Os estilos antigos `.top/.me/.menu/.mode/.go` ficam no CSS sem uso.

## Gráficos e painel de configurações (v31)
- `jogo/js/nucleo/graficos.js` cria `CAOS.gfx` (salvo em `localStorage` `gfx`, `gv:2`). **Padrão ao entrar = MÍNIMA** (predefinições: minima, baixa, media, alta). Campos (maior = melhor): `sh` sombras 0–3, `res` resolução 0–3, `tx` texturas 0–3, `aa` suavização, `fps` 30/45/60, `lb` lobby (0 = 2D, 1 = leve, 2 = completo), `cd` distância da câmera (0 normal, 1 longa x1.3, 2 muito longa x1.6; multiplica `dd` em `camRay()`), `fl` mostrar FPS.
- **Textura NUNCA muda de tamanho** (sem pixelar/tremer). `CAOS.texLite(canvas)` deixa a MESMA textura mais leve: `tx=2` 35% de cor média, `tx=1` 65%, `tx=0` lisa em degradê suave (senoide periódica, sem emenda). Aplicado no chão/paredes (`render3d.js`) e nos painéis do lobby (`heroi3d.js`). Resolução nunca abaixo de 1; suavização fica ligada em todas as predefinições; sombras usam PCF com `bias`/`normalBias`.
- `jogo/js/sistemas/painel-config.js`: painel de CONFIGURAÇÕES em tela cheia (estilo menu de jogo: abas à esquerda Gráficos/Controles/HUD/Conta, linhas com ◀ valor ▶). `openCfg()` (config.js) chama `openPanel()`. CSS no fim de `css/overlay.css` com prefixo `cp` (NÃO usar `.pt/.ph/.pr...`: já existem no lobby). Ao criar nova opção, adicione uma linha em `render()`.

## Armas em GLB, mapa Torre do Relógio e limpeza (v32)
- **6 armas agora são GLB** (pacote do dono): AK-47, M4A1, MP5, SCAR, REMINGTON 870 e M1911, em `jogo/modelos/armas/<id>.glb`. Código em `js/armas/armas-glb.js` (`GUNGLB` = caixa antiga + giro `ry` + `cut` de peças soltas; `CAOS.gunGlb(id)` carrega SOB DEMANDA quando a arma aparece na mão, via `g.userData.need()` chamado em `poseX`/`poseM`). O GLB é girado/escalado/centralizado para ocupar a mesma caixa do modelo antigo (+x = cano, origem = mão) e usa material Lambert (textura sem conversão de cor). As malhas antigas dessas 6 armas foram APAGADAS de `armas-3d.js` e as regras de cor de `modelos-armas.js`. As outras armas (peacemaker, espingarda, m249, awm, dragunov, rpg7) continuam em `GUNMESH`. Ícones `img/armas/<id>.png` das 6 foram refeitos a partir dos GLB novos.
- **Arma nova em GLB**: ponha `modelos/armas/<id>.glb` (frente = +Z, y = cima), adicione `<id>:{b:[xmin,xmax,ymin,ymax],ry}` em `GUNGLB` (a caixa decide tamanho/posição na mão) e a linha em `WP` com `m:'<id>'`.
- **Mapa `clocktower` (TORRE DO RELÓGIO)**: `js/mapas/clocktower/mapa.js` + `modelos/mapas/clocktower.glb` (7 MB, baixado só ao escolher o mapa: o mapa tem `preload()` que o carregador (`CAOS.load`) espera). Mapa plano: só o nível principal (anel ao redor do platô central) é andável; platô/casas/bordas = paredes INVISÍVEIS geradas do modelo (campos de mapa novos: `hideWalls`, `noFloor`, `waterY`; `size` 1416x2400). Spawns/kits foram escolhidos em áreas livres. Para andar nos outros andares seria preciso suporte a altura no motor (não existe).
- Minimapa agora limita a altura (mapas altos não cobrem a tela).
- **Resíduos removidos**: fundo 2D do lobby (SVG de 36 KB, formas, partículas, parede de armas e patente em HTML), boneco 2D de papel (`#hero` agora é só a área de arrastar), ~11 KB de CSS morto do lobby, `legado.js` e GLB não usados. O fundo é um degradê e a cena 3D entra com fade (sem "pulo" de versão antiga).

## Proporção, colisão e armas (v33)
- Clocktower agora em escala **34** por unidade do modelo (boneco ≈ 39 u/m), mundo 2006x3383. Colisão refeita do modelo com células finas de 0,5 (17 u, sem arredondar para o lado "bloqueado"): 158 retângulos, sem paredes fantasmas; spawns/kits em áreas livres e alcançáveis (testado por flood-fill com `hitW`).
- LIMITAÇÃO: o motor é plano (altura única `WALLH`, sem altura de chão). Escadas/andares do modelo seguem fora do alcance; para isso seria preciso altura de chão por região e altura por retângulo em `hitW/hitWH`.
- Armas GLB: escala geral `GUNGLB.gs` (1,3) em `armas-glb.js` (também usada em `foreOf`). Invisibilidade: se o GLB falhava ao carregar, `need()` nunca tentava de novo; agora tenta de novo após 4 s e o cache falho é descartado.

## Chão por camadas, escadas, bússola e gráficos (v34/v35)
- **Escadas/andares**: mapas com `map.lv` (só o clocktower) usam chão por camadas (`movimento.js`: `flr/gnd/grav/onGnd`, `hitW(x,y,r,z)`, `hitWH` por altura). `z` das entidades agora é ALTURA ABSOLUTA (0 = nível principal); `e.gz` = chão sob o pé. Passo máx. 18 u (`PASSO`), vão livre mín. 51 u (`VAO`), queda máx. 70 u. Dados em `modelos/mapas/clocktower.bin` (gerado do GLB por script de bake fora do projeto: células de 0,5 do modelo = 17 u; por célula: altura `lh`, vão `lc`, espessura do sólido `lt`). Mapas planos continuam com retângulos em `walls` e `z` relativo ao chão 0. Pular muros/janelas baixos funciona pelo mesmo sistema (pulo 47 u).
- Câmera/visão/balas usam `hitWH` com altura real quando há `CAOS.lv`.
- **Minimapa** virou BÚSSOLA (círculo com N, seta branca = direção, pontos vermelhos = bots próximos) em `hud.js`. Título "CAOS BR FPS" do lobby removido (`.logo`).
- **Gráficos**: `texLite` não altera mais textura nenhuma (a qualidade só mexe em sombra, resolução, FPS, distância, lobby). Padrão = MÉDIA (`gv:3`).
- Arma no lobby (`m.relax`) e deitado (`poseX`): posição por comprimento da arma (`lg` em `poseX`); deitado a arma fica à frente da cabeça, não nas costas.

## v36: escala do mapa, analógico fixo, câmera/mira, soco, boca do cano
- Clocktower: `SC=48` (`K=SC/34`); o `.bin` fica em escala 34 e é multiplicado por `K` ao carregar (`lv.cs`, `lv.k`; `lh/lc/lt` ×K). Passo/vão/queda do chão por camadas escalam com `lv.k`; o pulo escala com √K (altura ×K) para as janelas continuarem alcançáveis. Spawns/kits/size/fog já estão ×K em `mapa.js`.
- Analógico de andar: base FIXA em (105,355), a bolinha só anda até 45 (`entrada.js`, `joyUpd`); não segue mais o dedo.
- Mira em lugar alto: `camRay()` usava `z*.8` na câmera e `z*.6` no alvo (a mira descia com a altura). Agora o chão (`p.gz`) sobe igual nos dois e só o pulo é amortecido. Câmera não atravessa o chão (`flb()` = chão abaixo de um ponto) e `aimTrace` marcha o raio com `hitWH/flb` quando há `CAOS.lv`.
- Soco: `p.pn`/`p.pa` (timer e mão da vez) animam a guarda de boxe em `poseX`; a bala do punho tem `fi:1` (invisível, só causa dano).
- Tiro: a bala sai da BOCA do cano (`e.mz`, calculado em `poseX` com `GUNGLB[..].b[1]*gs`) em direção ao ponto mirado.

## v38: skin GOJO (GLB sem esqueleto) e pose de pulo
- Skin com campo `glb` em `CAOS.SKINS` (ex.: `gojo`, `modelos/skins/gojo.glb`): `CAOS.loadSkinTex()` baixa o GLB (`CAOS.skinGlb[id]`) e `xbotBody()` chama `xbGlbSkin()` (fim de `modelos.js`): a malha é escalada para a altura do Xbot, os braços (pose A) são girados até a horizontal e esticados até o braço do Xbot, e cada vértice COPIA os pesos do vértice do Xbot mais próximo → vira `SkinnedMesh` no MESMO esqueleto (anda/corre/agacha/deita/segura arma como o Xbot). Corpo do Xbot fica `visible=false`. `m.nw=1` desliga o afinamento de cintura (`poseX`). Se falhar, cai na roupa Oni.
- Para nova skin GLB sem esqueleto: pose em A com braços caídos ~56° da vertical, ombro em (x=.78,y=5.45) e altura 6,74 (constantes `PX,PY,GH,ANG` em `xbGlbSkin`; ajuste para o modelo novo). Frente = +z.
- Animações: só as do Xbot (idle/walk/run) + código. Não há download de animações (sem rede). Pulo: `m.jj` em `poseX` (joelhos dobrados); `p.vt` (loop.js) marca pulo por cima de parede/janela → pernas recolhidas e tronco inclinado.

## v40: ajustes da skin GOJO e colisão mais fina
- `xbGlbSkin`: pesos copiados só do MESMO lado (pernas não se misturam); barra do casaco usa só o osso do quadril (não abre feito saia); as pernas do Gojo são recentralizadas no eixo das pernas do Xbot (faixas de altura `NB`), senão ficavam abertas em "A".
- Colisão do clocktower refeita com células de 0,25 do modelo (`cs:8.5*K` em `mapa.js`, `.bin` de ~1 MB; passo de amostragem 0,1) e sondas de colisão menores (`.6*r`): menos espaço entre personagem e parede.
- Guarda do punho: alvos das mãos em coordenadas do corpo (`m.g.localToWorld`).

## v63: correções do mapa e da partida (leia antes de mexer no ranqueado)
- **Estado real**: a partida é `jogo/js/partida/ranqueado.js` (o motor antigo `loop.js/hud.js...` citado acima NÃO existe mais). Código do mapa em `jogo/js/mapa/` (carregado só ao apertar DECOLAR por `CAOS.loadMapa()` em `carregador.js`, lista em `manifesto.js` → `manifest.mapa`).
- `js/mapa/fisica.js`: grade **CBM2** (`modelos/mapas/ranqueado.bin`, células de 0,5 m: altura + bloqueio). Corpo = cilindro, colide por 9 sondas, degraus/rampas por inclinação (`DECL`), gravidade sem quicar, **natação** (fundo < -0,9 m), limite do mundo ±316 m, `camera()` encurta o recuo em parede/chão.
- `js/mapa/ambiente.js`: céu (domo + sol + nuvens), água com profundidade (fundo do mar tingido + piso de oceano), neve/névoa de altitude, luzes piscando + estrela da árvore de Natal (dados no nó `natal` do GLB).
- `js/veiculos/barco.js`: barco procedural nos nós `spawn_veiculo_barco`; botão EMBARCAR/SAIR; só navega em água funda.
- `js/combate/combate.js`: mira antiga (bolinha; bala sai da boca do cano para o ponto mirado), atira andando, recarga. `js/combate/pvp.js`: alcance de tiro 150 m, jogadores só desenhados até 170 m, relevo até 430 m (mude só lá).
- Morte é individual: `CAOS.partida.dano(n)`; ao morrer só quem morreu sai (card "VOLTAR AO LOBBY"). ⚙ pequena embaixo abre as configurações com o botão pequeno **VOLTAR AO LOBBY**.
- HUD estilo Free Fire = `CAOS.controles.criar(el,{ff:true,...})` (só na partida; Mundo Plano continua igual). O site esconde a barra com o nome por `postMessage({caos:'partida',on})` do iframe.
- **Ferramentas**: `ferramentas/corrigir_mapa.py entrada.glb saida.glb saida.bin` (usa `glbio.py`; corrige árvore, pedras+neve, estradas nas casas, presentes, barcos e GERA o .bin). Rode no GLB ORIGINAL do dono, não repetidamente no já corrigido (a árvore escalaria de novo). Testes: `node jogo/testes/fisica.test.js` (e `barco`, `combate`).
- Cache atual: **v63**.

## v64: round 2 (pedras, casas, árvore, câmera, HUD, animador, noite)
- `ferramentas/corrigir_mapa.py` v2: pedras com colisão real no `.bin` (amostras de qualquer triângulo, dilatadas 1 célula), casas deslocadas para fora das estradas, árvore de Natal com perfil por andares (`natal.perfil/yb/h`), nós `postes_luz` e `farol`. Rode sempre no GLB ORIGINAL (`git show 7aac342:jogo/modelos/mapas/ranqueado.glb`).
- `js/mapa/ambiente.js`: ciclo dia/noite (`CICLO=480` s; tecla N avança), céu noturno, postes acesos, luz giratória no farol, enfeites/luzes da árvore em toda a altura.
- Câmera sobre o ombro (`OMBRO=.85` em `ranqueado.js`, dist 3,4): boneco levemente deslocado, mira no centro. Nado: `NIVEL_NADO=-.3` em `fisica.js`; na água usa a pose deitada.
- `animador.js`: movimento cancela ações (exceto pular/morrer/cair), mistura hierárquica de poses (sem joelho invertido), tiro andando/ajoelhado, pulo sem flutuar. Teste: `node testes/animador.test.js`. Não apague `modelos/animacoes/rifle.json`.
- HUD: painel de armas no canto inferior direito com munição grande (`.cb-mun`, `.cb-slots`), vida embaixo ao centro, botões em arco ao redor do ATIRAR.
- Velocidade do personagem NÃO foi alterada.

## v65: personagem Yago (GLB do dono), câmera, tiro, HUD e editor de controles
- **Personagem novo** (`modelos/personagens/yago.bin/.json/_base.jpg/_normal.jpg`, gerado de `ferramentas/origem/yagoyago_leve_20k.glb` por `python3 ferramentas/preparar_personagem.py ferramentas/origem/yagoyago_leve_20k.glb modelos/personagens`). O GLB é uma malha ESTÁTICA (sem rig): o script gira/escala para o boneco (73,5 u), calcula pesos de pele (cápsulas por osso, lados separados, suavizado) para as 11 peças do animador e grava `off` (posições do rig em repouso), `bind` (pose de encaixe em A), `ct` (contatos com o chão tirados da malha) e `hl` (mão). Para outro modelo: ajuste as juntas no topo do script.
- `js/personagens/yago.js`: `humanoid()` passa a devolver o Yago (SkinnedMesh cujos OSSOS são os próprios grupos hp/ts/hd/L1/L2/A1/A2; `boneInverses` = inverso das matrizes de `bind`; `bindMatrix` = identidade). A estrutura do boneco (hp, ts, hd, gn, M...) NÃO muda, então lobby, partida, Mundo Plano e animador funcionam igual. Carregado no fim de `CAOS.loadChars()`; se falhar usa o boneco simples. Escolha em Configurações > Geral > Personagem (`localStorage` `pj` = `padrao` volta ao boneco simples).
- `animador.js` agora aceita medidas do rig por boneco (`m.off`, `m.ct`, `m.hl`, `m.perna`; sem elas usa as do boneco simples). Nenhum clipe de `rifle.json` foi alterado. `poseN` (fallback/cofre) usa `m.kl` para a altura do quadril. Teste: `node testes/yago.test.js`.
- **Câmera**: `dist=5.2` e `OMBRO=.85` (ranqueado.js) pela referência (boneco ~32% da altura da tela, um pouco à esquerda do centro, mira no centro, câmera olhando ~15° para baixo).
- **Tiro**: a bala sai da BOCA do cano de verdade (`boca()` em ranqueado.js: `m.gn` + `GUNGLB[..].b[1]*gs`) em direção ao ponto mirado pela câmera; se a boca não puder ser lida usa um ponto à frente do corpo.
- **HUD**: ⚙ no canto superior direito; painel de armas+munição (`.cb-slots`) embaixo à direita; botões em arco ao redor do ATIRAR (padrão em `CTL_DEF`, `controles.js`).
- **Controle (editor)**: Configurações > Geral > Controle abre `CAOS.controles.editar()`: arrastar = posição, TAMANHO (50–200%), TRANSPARÊNCIA (20–100%), RESTAURAR/CANCELAR/SALVAR. Salvo em `localStorage` `lay2` = `{id:{x,y,s,o}}` (centro no palco 800x450). Todo elemento editável tem `data-ed="id"`; o analógico de andar (`.mp-jz`) também (centro/raio lidos de `CAOS.controles.cfg('joy')` no toque). O editor não deixa um botão ficar sobre outro nem sob a barra. `CAOS.toStage(cx,cy)` converte toque → palco.
- Cache anterior: v65.

## v66: mapa limpo (contêineres, casa do morro, pontas de estrada) + BALÃO de transporte
- `ferramentas/corrigir_mapa.py` (rode sempre no GLB ORIGINAL `git show 7aac342:jogo/modelos/mapas/ranqueado.glb`; precisa de numpy, scipy e scikit-image): remove TODOS os contêineres (`m_cont_*`, 7 grupos; a colisão some junto porque o .bin sai da malha); tira casa metida em encosta (relevo > 2 m sob a base) para o terreno plano mais perto (a casa azul em ~(281,-66) foi para ~(288,-67); se houver 1 árvore no lugar, ela sai com a copa); afila as pontas soltas das estradas (esqueleto da máscara → bico elíptico de `L_PONTA`=7 m, cor esmaece para a do chão) e cola TODAS as estradas no relevo (+5 a +9 cm; antes flutuavam até 40 cm). Pontas que terminam numa casa não são afiladas (o corte na parede é o acabamento).
- **Balão** (`js/veiculos/balao.js`, carregado no DECOLAR junto do mapa; modelo `modelos/balao/balao-natalino.glb` com animações Ambiente_Loop/AbrirChao/FecharChao; falhar o GLB não derruba a partida: começa em terra). **Só 1 balão.** A partida começa com o jogador DENTRO do cesto; o balão voa de `CFG.a` a `CFG.b` (de uma ponta da ilha à outra, ~39 s a 12 m/s, altura 110 m).
- **Tempo de espera = `CFG.espera` (10 s) no topo de `balao.js`** (ou `localStorage.balao='{"espera":30}'` para testar). Depois dele toca AbrirChao (portas meia-lua do chão giram para baixo), aparece **SALTAR** (usa o botão de veículo `data-ed="veiculo"`, editável) e quem pisa no buraco cai; no fim da rota quem ficou é solto. Queda livre (máx. 42 m/s) → paraquedas abre sozinho a 45 m do chão ou no botão PARAQUEDAS → pouso sem dano (água = nado). Escala `CFG.escala`=.36 (cesto ~10 m, ~32 m² de piso em volta do buraco ≈ 1 m²/pessoa para 30 jogadores).
- Integração em `ranqueado.js`: estado `voo` (`'balao'|'queda'|null`) + `voar()`/`pula()`; enquanto `voo` não dá para atirar/pular/agachar; aviso `.bl-info` (CSS no fim de `partida.css`). Teste da lógica: `node testes/balao.test.js` (rode dentro de `jogo/`).
- Não verificado em WebGL real (sem rede/three aqui): aparência do balão, animação das portas e a pose do boneco em queda precisam de olho humano.
- Cache anterior: v66.

## v67: suavidade, balão sincronizado, colisões, trilhas e configurações
- **Tremidas/teleportes ao andar** (`ranqueado.js`, `quadro()`): (1) o corpo agora vai para a posição do quadro ATUAL (`e.x/e.y/e.z`) ANTES de `ctrl.atualizar` (antes ficava 1 quadro atrás da câmera); (2) a câmera é presa ao jogador (`camX=c.x`, `camY=ys`; antes seguia com atraso exponencial e "balançava" quando o tempo do quadro variava); (3) o limite de FPS só pula quadro se faltar >40% do intervalo (`GX.iv()*.6`; antes 60 Hz com limite 45 caía para 30 fps irregular). Velocidade do personagem NÃO mudou.
- **Balão sincronizado**: o jogador é preso ao CESTO de verdade: `lx/lz` ficam em unidades do modelo e a posição no mundo vem de `bl.ancora(lx,lz)` (matriz do nó `Cesto`, inclui o balanço da animação Ambiente_Loop e a rotação do balão); o analógico é girado para os eixos do cesto (`bl.paraLocal`); sem suavização de altura/câmera dentro do balão.
- **Abertura do chão**: `CFG.abrirEm`=.5 em `balao.js` (fração da rota; abre no maior entre este ponto e `CFG.espera`=10 s). Hoje abre aos ~19,6 s (metade da rota de ~39 s). `localStorage.balao='{"abrirEm":.3}'` para testar.
- **Colisões** (`corrigir_mapa.py` → `.bin`): pedra só bloqueia onde passa de 0,5 m acima do chão e SEM a folga de 1 célula (antes ~0,5 m de parede invisível em volta; de 7784 para 4225 células). O `.bin` ganhou, DEPOIS dos bits, 1 byte por célula com a ALTURA do bloqueio (passos de 5 cm; `G.topo(x,z)` em `fisica.js`): tiros (`combate.js`) e câmera passam por cima de pedras/muretas baixas em vez de bater numa coluna de 3,5 m. Leitores antigos ignoram o trecho extra. Teste: `node testes/colisao.test.js`.
- **Trilhas**: as pontas agora são calculadas DEPOIS do recorte nas casas (a ponta fica no corte real). Pontas soltas = bico + degradê; pontas que terminam numa casa (≤5 m) = só degradê de cor em 8 m (`L_CASA`), mantendo a largura.
- **Configurações**: ⚙ da partida foi para o canto SUPERIOR ESQUERDO (`CTL_DEF.cfg`; antes ficava em cima do ✕ do painel); um ⚙ salvo no canto direito em `lay2` é ignorado. A opção "Personagem" saiu do painel (o personagem vem do cofre; `CAOS.yago.usar()` agora é sempre verdadeiro).
- Não verificado em WebGL real: suavidade percebida, balão e pontas das trilhas precisam de olho humano. Se ainda houver tremida, medir o FPS real (`fl` em Gráficos) antes de mexer no animador.
- Cache anterior: v67.

## v68: revisão completa (limpeza, colisões, estrutura do mapa)
- **Limpeza**: inventário de TODOS os arquivos (HTML/JS/CSS/imagens/modelos/animações/ferramentas) por referência cruzada. Só era órfão `ferramentas/bake_colisao.py` (gerava o formato CBM1, que o jogo não lê mais; o `.bin` hoje sai de `corrigir_mapa.py`) e 2 regras CSS (`.pt-q`, `.sl-ok`): removidos. O resto está em uso (armas GLB/ícones por id, skins, mapas, `rifle.json` com os 13 clipes, ferramentas de origem). As seções antigas acima (v32–v40: `loop.js`, `hud.js`, clocktower...) descrevem o motor ANTIGO que não existe mais; vale o que está em v63+.
- **Portas**: a grade de colisão é de 0,5 m e engorda paredes: porta real de 1,4 m virava vão de 1,0 m e o corpo só passava num trecho de 0,4 m (±0,2). `centrar()` em `js/mapa/fisica.js` (ajuda de canto/porta: se o passo reto bate mas há vão livre a ≤0,45 m de lado, empurra o corpo 6 cm por subpasso para o centro). Agora passa em ~1,8 m de largura (porta da casa 1: 16/16). Não muda velocidade nem o escorregar na parede. Teste novo em `testes/colisao.test.js`.
- **Auditoria** (sem achados a corrigir): nenhuma casa flutuando/enterrada além da fundação, nenhuma casa sobre casa/árvore/pedra/estrada; interiores das 11 casas da ilha principal alcançáveis (flood-fill com a física real a 0,25 m); pedras/troncos/telhados sem bloqueio indevido.
- **Z-fighting corrigido** em `corrigir_mapa.py` (rode sempre no GLB ORIGINAL): (1) capas de neve enterradas/coladas no terreno (199 peças) são descartadas (`capa_neve(..., terreno)`); (2) pedaços de estrada que se cruzam eram coplanares: `niveis_estradas()` dá +1,2 cm por nível (coloração de grafo, 2 níveis) e a estrada ficou +0,5 cm mais alta.
- Não verificado em WebGL real (sem rede/GPU aqui).
- Cache anterior: v68.

## v69: ROUPAS no Yago (Cofre) + parede do balão
- **30 peças do dono** (10 calças, 10 tênis, 10 camisas): `modelos/roupas/<id>.bin|.jpg` + `roupas.json` (índice), miniaturas `img/roupas/<id>.jpg`, lista em `js/dados/roupas-dados.js` (`CAOS.ROUPAS` = [slot,id,nome,raridade]). Geradas por `ferramentas/preparar_roupas.py ORIGEM_YAGO.glb modelos/roupas PASTA_GLB...` (usa `pesos_pele()` de `preparar_personagem.py`; o corpo gerado continua IDÊNTICO: `yago.bin` não mudou).
- **Como encaixa** (`js/roupas/roupas.js`): cada peça é um `SkinnedMesh` com os MESMOS pesos de pele do corpo, ligado ao MESMO esqueleto (`m.yago.skeleton`): dobra com quadril/joelho/ombro/tronco, sem ficar dura. O .bin traz também os triângulos do CORPO que a peça cobre (short, pele da barriga/braços/pernas, tênis do corpo): ao vestir, o índice do corpo (cópia por boneco `m.rpGeo`, atributos compartilhados) perde esses triângulos. Sem roupa = corpo inteiro (short e tênis do corpo voltam). Slot novo (chapéu, luva...): prefixo em `SLOTS` de `preparar_roupas.py` + `TEX` + linhas em `roupas-dados.js` + categoria já existente do Cofre.
- **Bordas coladas** (z-fighting/atravessar): o script afasta 1,2 cm a barra da calça (sobre o tênis/bota) e 1 cm a barra da camisa (sobre a calça). Textura com "sangria" (padding) para não vazar branco do atlas nas bordas. Textura: calças 512², camisas/tênis 1024².
- **Escolha**: Cofre > CAMISAS / CALÇAS / CALÇADOS (botão EQUIPAR vira REMOVER; sem nada equipado fica o short e o tênis do corpo). Salvo em `localStorage` `rp` = `{calcas:id,calcados:id,camisas:id}`; `CAOS.roupa.atualizar()` reaplica em todos os bonecos vivos (lobby, cofre, partida). Falha ao baixar uma peça = boneco continua sem ela.
- **Balão — parede que empurra**: o nó `Barreira_Empurra` do GLB é um anel (r externo 12,1→9,8 u) que só era desenhado. Agora `CAOS.balao.empurra()` (`balao.js`, usada em `voar()` de `ranqueado.js`) prende o jogador DENTRO do anel enquanto ele fecha (nunca atravessa) e, com o chão aberto, empurra para o buraco (sem animação) até cair (`r < buraco-1`): ninguém fica parado na borda/centro. Constantes `MURO`/`MURO_FIM`/`MURO_FOLGA` copiadas das chaves da animação AbrirChao. Teste: `node testes/balao.test.js`.
- Testes novos: `node testes/roupas.test.js` (arquivos + lógica de vestir/remover). Não verificado em WebGL real: encaixe visual no jogo (só render de teste por software, de frente/lado/3-4), dobras ao agachar/deitar e o balão precisam de olho humano.
- Cache anterior: v69.

## v70: PRÉVIA de roupas, aba PARAQUEDAS, paraquedas GLB e pose de queda
- **Prévia no Cofre**: clicar numa roupa mostra ela no boneco do Cofre SEM gravar (`m.rpPrev={slot:id}` lido em `CAOS.roupa.aplicar`, só nesse boneco). Só **EQUIPAR** grava em `rp`. Trocar de aba, escolher outra peça ou fechar volta ao equipado (`previa()`/`limpaPrevia()` em `cofre.js`).
- **Paraquedas**: aba PARAQUEDAS no Cofre. Lista em `js/dados/paraquedas-dados.js` (`CAOS.PARAQUEDAS=[id,nome,raridade]`); modelo `modelos/paraquedas/<id>.glb` (hoje `classico`); escolha em `localStorage` `pq` (EQUIPAR). Clicar mostra o paraquedas no palco (no lugar do boneco, gira ao arrastar). Para novo modelo: GLB + 1 linha na lista (miniatura opcional em `img/paraquedas/<id>.jpg`).
- `js/paraquedas/paraquedas.js` (`CAOS.paraq`): carrega o GLB (cache), cria a instância com a mesma interface do paraquedas simples de `balao.js` (`mostrar(v,x,y,z,a,dt)`), toca `Balanco_Loop`, abre crescendo em 0,6 s. **Encaixe no boneco = `CAOS.paraq.AJ`** (`s`=.28 escala, `y`=.88 m altura da origem acima dos pés) — NÃO verificado visualmente: se estiver torto, ajuste só `AJ` (frente do modelo = +z, `rotation.y=π/2-a`). Se o GLB falhar, a partida usa o paraquedas simples.
- **Pose de queda** (por código, em `sobrepor()` de `animador.js`; `ctrl.queda` = 0 nada · 1 queda livre · 2 pendurado, ligado em `voar()` de `ranqueado.js`): queda livre = de bruços, braços/pernas abertos, cabeça erguida; paraquedas aberto = braços nas fitas e pernas balançando. A arma some durante a queda. Nenhum clipe de `rifle.json` foi mexido; velocidade não mudou.
- Teste: `node testes/paraquedas.test.js` (dentro de `jogo/`). Não verificado em WebGL real: encaixe do paraquedas, poses de queda e prévia das roupas precisam de olho humano.
- Cache anterior: v70.

## v71: ajustes da queda (mergulho, paraquedas menor, queda mais demorada, miniatura)
- **Mergulho** (`sobrepor()` em `animador.js`, `ctrl.queda=1`): em vez de abrir braços, a queda livre parte do corpo RETO (todas as peças misturadas com a rotação identidade, não com a pose de fuzil — era isso que deixava os braços tortos) e faz: braços esticados juntos acima da cabeça, pernas juntas, corpo inclinado 122° (cabeça para frente/baixo). Paraquedas aberto (`queda=2`): de pé, braços retos para cima (168°) nas fitas, pernas soltas balançando de leve.
- **Paraquedas menor**: `CAOS.paraq.AJ={s:.2,y:1.12}` (dossel ~1,5 m de raio; mochila nas costas; fitas logo acima dos ombros, mãos do boneco nelas). Continua NÃO verificado visualmente.
- **Queda mais demorada** (`CFG` em `balao.js`): `altura` 110→135 m, `quedaMax` 42→30 m/s, `paraVel` 6→4,5 m/s, `paraAlt` 45→50 m (queda livre ~3,5 s, descida com paraquedas ~11 s).
- **Miniatura** do paraquedas no Cofre: `img/paraquedas/<id>.jpg` (campo `img` já é preenchido pelo Cofre com esse caminho); a de `classico` foi gerada renderizando o GLB por software.
- Cache anterior: v71.

## v72: reorganização dos arquivos (SÓ mover, código igual) + ajustes da queda
- **Nada de código mudou na reorganização**: só arquivos de lugar e caminhos atualizados (`jogo/index.html`, `manifesto.js`, testes, comentários e docs). A ordem de carregamento é a mesma. Mapa de pastas de `jogo/js/` (onde achar cada coisa):
  - `nucleo/` utilitários, tela esticada `fit()` (`utils.js`), janelas (`overlay.js`), gráficos, economia/save, música · `carregamento/` manifesto e carregador sob demanda · `lib/` GLTFLoader (three r128)
  - `dados/` listas editáveis: `armas-dados.js` (WP), `roupas-dados.js`, `paraquedas-dados.js`
  - `lobby/` telas do lobby: `lobby.js`, `selecao.js` (modos/mapas), `config.js`, `cofre.js`, `heroi3d.js` (cena 3D), `transicao.js` + `partida.js` (tela de carregamento)
  - `partida/` a partida: `ranqueado.js` (DECOLAR + cena da partida), `controles.js` (HUD/botões de tiro), `testes.js` (aba TESTES + Mundo Plano)
  - `mapa/` `fisica.js` (grade de colisão/movimento) e `ambiente.js` (céu, água, dia/noite) · `veiculos/` `barco.js`, `balao.js` (balão + queda/paraquedas simples) · `combate/` `combate.js`, `pvp.js`
  - `personagens/` `yago.js`, `modelos.js`, `animacoes.js` (poseN), `animador.js` (clipes + poses de queda) · `armas/` `armas-3d.js`, `armas-glb.js`, `modelos-armas.js` · `roupas/roupas.js` · `paraquedas/paraquedas.js`
  - As seções antigas deste arquivo (v20–v69) citam caminhos antigos já corrigidos para os novos pelo mesmo script de substituição; se algum nome parecer não existir, procure pelo mapa acima.
- **Ajustes da queda v72**: queda livre = mergulho com os braços COLADOS ao corpo (apontam para trás); pendurado = mãos nas alças como numa mochila (braço levemente à frente, antebraço dobrado até o peito). Paraquedas menor: `CAOS.paraq.AJ={s:.15,y:1.17,z:-.08}`. Descida mais lenta: `paraVel` 3,5 m/s e abre a `paraAlt` 60 m (altura do balão NÃO mudou: 135). Miniatura do Cofre agora `img/paraquedas/<id>.png` com fundo transparente.
- Cache anterior: v72.

## v73: 100 MÁSCARAS no Cofre (aba MÁSCARAS)
- Pacote do dono (`mascaras_100_glb.zip`: GLB estático sem textura, COR POR VÉRTICE `COLOR_0`, vários primitivos com metálico/rugosidade, já no referencial do Yago). Gerado por `python3 ferramentas/preparar_mascaras.py ferramentas/origem/yagoyago_leve_20k.glb modelos/roupas PASTA_COM_OS_GLB` (reutiliza `pesos_pele` e `cobertos` de `preparar_roupas.py`; ACRESCENTA ao `modelos/roupas/roupas.json` sem apagar as roupas). Saída: `modelos/roupas/mascara_<nnn>_<nome>.bin` (mesmo formato das roupas + `cor u8[n*3]` no fim; sem `.jpg`). No índice: `cor:1`, `m` (metálico médio) e `r` (rugosidade média) → brilho do material (`js/roupas/roupas.js`, Phong com `vertexColors`).
- Funciona igual às roupas: acompanham a cabeça pelo mesmo esqueleto/pesos, esconde os triângulos do rosto que cobrem, prévia ao clicar, só EQUIPAR grava (`localStorage` `rp.mascaras`), reaplica no lobby/cofre/partida. Teste: `node testes/roupas.test.js` (130 peças).
- Lista: 100 linhas em `js/dados/roupas-dados.js` (slot `mascaras`; **5º campo = caminho da miniatura**, `img/mascaras/<id>.png`, 128x128 com FUNDO TRANSPARENTE, renderizadas do próprio modelo). Todas `raro:0` por enquanto. **Preço: ainda NÃO existe** (o dono vai deixar as máscaras pagas depois; hoje todas são grátis para equipar).
- Cofre: `.cv-grid` ganhou `grid-auto-rows:max-content` (com 100 itens as linhas encolhiam e os itens ficavam achatados; agora a grade rola).
- Não verificado em WebGL real: aparência do material (brilho dos metais) e a alça elástica atrás da cabeça atravessando o cabelo; só render de teste por software (de frente/lado/3-4).
- Cache anterior: v73.

## v74: máscaras não escondem mais o rosto
- Bug: as máscaras escondiam os triângulos do rosto que cobriam (`cobertos()`), mas elas têm vãos (olhos, bordas, detalhes) → faltava um pedaço do rosto e dava para ver o INTERIOR da cabeça. Agora `preparar_mascaras.py` NÃO esconde nada (`nh=0` em todas as máscaras; `modelos/roupas/mascara_*.bin` regerados): o rosto fica inteiro por baixo e aparece normalmente pelos vãos (testado por render de software: olhos e rosto visíveis, sem atravessar a máscara). Roupas (calça/tênis/camisa) continuam escondendo o corpo coberto como antes.
- Cache anterior: v74.

## v75: LOJA (CAIXAS · DIAMANTES · MOEDAS) + sistema de caixas com roleta
- Botões LOJA / moedas / diamantes do lobby abrem `CAOS.abrirLoja(aba)` (`js/loja/loja.js`, `css/loja.css`, prefixo `lj`, reaproveita `.cv` do Cofre). Aba nova = 1 linha em `ABRAS` + 1 função de desenho.
- **Dados** em `js/dados/caixas-dados.js`: `CAOS.RARIDADES` (`p` em dez-milésimos, soma 10000: comum 55 · incomum 25 · raro 14 · épico 5 · lendário 0,8 · mítico 0,19 · secreto 0,01 %), `CAOS.CAIXAS` (itens por raridade; hoje só "bolinhas" TEMPORÁRIAS `temp:true` — o dono vai definir os itens e a raridade de cada um), `CAOS.PACOTES` (diamantes/moedas, `preco:null` = EM BREVE; ainda não existe pagamento). Trocar/adicionar/remover itens = editar só esse arquivo.
- **Sorteio** (`js/loja/sorteio.js`, `CAOS.sorteio.abrir(caixa)`): único mecanismo, usado pelo jogo e pelo teste. `crypto.getRandomValues` + rejeição (sem viés), todas as raridades no MESMO sorteio, SEM estado: nada de pity, garantia, chance progressiva ou histórico. O resultado é sorteado ANTES da roleta; a animação só o mostra (peças de enfeite não influenciam).
- **Nada é entregue nem salvo**: `CAOS.caixas.entregar(item,raridade,caixa)` é um gancho vazio (ligar quando houver itens reais). Preço da caixa = `pr` em diamantes (0 = livre para teste; diamantes ainda são fixos no lobby).
- Teste: `node testes/sorteio.test.js` (dentro de `jogo/`): 500 aberturas + 1.000.000 (qui-quadrado), independência, viés, e confirma que nada grava em localStorage.
- Não verificado em aparelho real/WebGL (só Chromium com three simulado).
- Cache anterior: v75.

## v76: caixa ECLIPSE com as 100 MÁSCARAS (só saem de caixa)
- `CAOS.CAIXAS` agora tem 1 caixa: **CAIXA ECLIPSE** (visual 3D em CSS, `.lj-box`), itens = as 100 máscaras. Raridade de cada máscara = `CAOS.RANK_MASCARAS` em `js/dados/caixas-dados.js` (números `mascara_NNN`, ordem dentro da raridade = da menos bonita para a mais bonita; secreto 6 · mítico 8 · lendário 12 · épico 18 · raro 20 · incomum 18 · comum 18). Secretas pedidas pelo dono: LED EQUALIZER, ZÍPER PUNK, VÉU NINJA, RENDA PRETA (+ NEON CYBERPUNK e SIMBIONTE SOMBRIO, escolha minha). O dono vai revisar. Chance de cada máscara = chance da raridade ÷ nº de máscaras dela.
- **Máscaras só vêm da caixa**: `js/loja/inventario.js` (`CAOS.mascaras`, `localStorage` `mk` = ids ganhos). O Cofre mostra só as ganhas (`C.sincMascaras()` em `cofre.js`, chamada ao abrir) e tira do boneco a máscara equipada que não for do jogador. **Repetida não conta**: `CAOS.caixas.entregar` devolve `'repetida'` e nada muda (a roleta avisa).
- O teste `sorteio.test.js` simula 1.000.000 de aberturas por máscara (só em memória, nada é salvo) e grava a tabela em `/tmp/mascaras_1M.txt` (ou `SAIDA=`).
- Cache anterior: v76.

## v77: preço dos giros (moedas/diamantes) + MISSÕES
- **Carteira** (`js/loja/carteira.js`, `CAOS.carteira`): moedas e diamantes em `localStorage` `sv` (`c`, `d`; o resto do `sv` é preservado). Diamantes iniciais = 100 (o lobby já mostrava 100). `gastar(tipo,n)` só tira com saldo; `ganhar`. Atualiza `#coins` e o chip de diamantes do lobby. Todo gasto/ganho passa por aqui.
- **Giro da caixa**: preço em `CAOS.CAIXAS[i].preco = {moedas:500, diamantes:5}`. A tela da caixa (e o "abrir de novo" do resultado) mostra 2 botões com preço e saldo; sem saldo = bloqueado. Cobra ANTES de sortear (`abrir(c,via)` em `loja.js`).
- **Missões**: dados em `js/dados/missoes-dados.js` (`CAOS.MISSOES`, 3 ciclos × 3 níveis × 5 variações; recompensa `r` em moedas dentro das faixas do dono), lógica em `js/missoes/missoes.js` (`CAOS.missoes`), painel em `js/missoes/painel.js` + `css/missoes.css` (prefixo `mi`; janelinha sobre o lobby, botão MISSÕES do lobby → `CAOS.abrirMissoes()`). Salvo em `localStorage` `ms`. Ciclos independentes (diária 00h, semanal segunda 00h, mensal dia 1; hora do aparelho); a cada ciclo sorteia 1 variação por nível e guarda. Resgate 1 vez por missão (marca e grava antes de pagar). O relógio nunca anda para trás.
- **Contagem só pela partida real**: `ranqueado.js` chama `partidaIniciou()` / `tempo(dt)` (todo quadro, aba visível e jogador vivo) / `partidaFim()`; `combate.js` (`acerto()`) chama `dano(n)` (só vida realmente tirada) e `abate({cabeca,arma})` (hp chegou a 0) quando um tiro acerta um alvo. Partida só conta se durar ≥ 60 s. Métricas: kills, hs, dano, min, partidas, melhor (eliminações numa partida), m5/m3 (partidas diferentes com ≥5 / ≥3 eliminações), armas (diferentes).
- **LIMITE ATUAL**: a partida ainda não tem outros jogadores/alvos (`cb.alvos` vazio e `aoDano` não ligado): eliminações, tiros na cabeça e dano só passam a contar quando existirem alvos com `hp`. Tempo e partidas já contam. "15 eliminações em 5 partidas diferentes" foi implementada como 5 partidas com 3+ eliminações cada. "50 eliminações com diferentes armas" = 50 eliminações usando 3 armas diferentes.
- Tudo é salvo no aparelho (quem editar o armazenamento ou adiantar o relógio burla): só servidor resolve (etapa futura do login/anti-hack, NÃO fazer agora). Teste: `node testes/missoes.test.js`.
- Cache atual: **v77**.

## v78: contas, servidor, raridade no Cofre, amigos e grupos
- **Arquitetura**: o navegador NUNCA escreve dados. `firestore.rules` só deixa ler o próprio `jogadores/{uid}`. Tudo mudava por Cloud Functions (removidas na v80; `functions/index.js` → `functions/logica.js`, região `southamerica-east1`), com token Google verificado. Guia de deploy/segurança: `LEIA-ME-SEGURANCA.md` (nada foi publicado pela IA: o dono precisa fazer o deploy).
- Cliente: `jogo/js/conta/conta.js` (`CAOS.api(nome,dados)`, login Google, criar jogador = nome único UMA vez + idade), `jogo/js/conta/social.js` (Perfil com ID de 9 dígitos, Amigos, Correio, Grupo até 4), CSS `css/conta.css` (prefixo `ct`). `carteira.js`/`inventario.js` só exibem o que o servidor mandou; `missoes.js` só repassa eventos da partida; `loja.js` chama `abrirCaixa`. NÃO volte a guardar saldo/itens em `localStorage`.
- Dados do jogo usados pelo servidor (raridades, caixa, máscaras, missões) são GERADOS: após mudar `caixas-dados.js`/`roupas-dados.js`/`missoes-dados.js` rode `node functions/gerar-dados.js` (o teste confere se estão sincronizados).
- Cofre: máscara tem cor e nome da raridade próprios; lista ordenada da mais rara para a menos rara (`sincMascaras` em `cofre.js`).
- Testes: `node functions/testes/servidor.test.js` (raiz), `node testes/missoes.test.js` (dentro de `jogo/`). Entrar juntos no mapa NÃO foi implementado (pedido do dono).
- Cache atual: **v78**.

## v79: servidor Firebase DESLIGADO (dono não quis plano Blaze/cartão) — salvamento volta a ser no aparelho
- O jogo NÃO tem mais tela de login nem usa Firebase. `carteira.js`, `inventario.js`, `loja.js`, `missoes.js`, `painel.js` e `lobby.js` voltaram à versão v77 (tudo em `localStorage`: `sv`, `mk`, `ms`, `nick`). Moedas e diamantes iniciais = **0**; na 1ª abertura da v79 cada aparelho é zerado uma vez (`sv.z=79`: apaga moedas, diamantes, máscaras ganhas e missões antigas).
- Mantido da v78: cores/ordem de raridade das máscaras no Cofre (`sincMascaras` em `cofre.js`).
- LIMITE: como é tudo no aparelho, quem editar o armazenamento do Chrome consegue mudar moedas/diamantes/itens, não há ID 1, amigos nem grupos, e o ID/1 bilhão do desenvolvedor não existe. Segurança real só com servidor.
- v80: TODA a configuração/código Firebase foi REMOVIDA do repositório (functions/, regras, firebase.json, cliente de login). Continua no histórico do git (commit d847ed4) se um dia for preciso religar.
- Cache anterior: v79.
- v79b: o botão ENTRAR COM GOOGLE e todo o código Firebase foram REMOVIDOS também do `index.html` do site (nada no site ou no jogo usa login/e-mail). O Firebase só existe no console do dono e no código parado do repositório.


## v80: missões ×5 + diamantes
- Recompensas em moedas das missões multiplicadas por 5 (`r`) e novo campo `d` = DIAMANTES (diária 1/2/3 · semanal 3/5/8 · mensal 8/12/20) em `missoes-dados.js`; resgate paga os dois (`missoes.js`), painel mostra os dois (`.mi-dm`). Teste: `node testes/missoes.test.js`.
- Cache anterior: v80.


## v81: móveis nas casas, DROPS, GRANADAS e BOTS
- **Casas**: `ferramentas/limpar_casas.py` (rode de dentro de `jogo/`: `python3 ferramentas/limpar_casas.py modelos/mapas/ranqueado.glb`) tira grama/arbusto/folha de dentro das 14 pegadas (`pegadas_casas`). `js/mapa/casas.js` gera móveis (tapete, estante, sofá, TV, armário, balcão, cama...) na partida: só em chão livre, e um teste de caminho com a forma do corpo descarta móvel que feche porta/corredor; móveis sólidos entram em `G.bloq/G.topo`. Semente fixa. Teste: `node testes/casas.test.js`.
- **Drops** (`js/partida/drops.js`): ~46 pontos em terra plana (1/3 dentro de casas): ARMA (ícone girando; só armas com modelo 3D), COLETE (absorve 60% do dano até 100 pts), GRANADA. Animação: gira, flutua, anel pulsando, feixe de luz. Jogador pega andando por cima (1,6 m); arma nova troca a arma da mão (o boneco monta todas as armas dos drops: `todasW` em `ranqueado.js`); a mesma arma enche a munição. Teste: `node testes/drops.test.js`.
- **Granadas** (`js/partida/granada.js`): botão GRANADA (`data-ed="granada"`), arco com gravidade, quica, explode em 2,2 s (raio 7 m, dano até 110, parede protege; fere quem lançou também).
- **Bots** (`js/partida/bots.js` = cérebro puro + A*; `bots-3d.js` = corpo/tiro/queda; padrão 6, `CAOS.gfx.bots` muda): começam no cesto do balão, pulam em horas diferentes e caem de paraquedas num ponto de drop; pegam drops (arma melhor, colete, granada), vão para cima do jogador, entram em casas, sobem degraus pulando (aresta de pulo ≤ .8 m), desviam (strafe + pulinhos), atiram em RAJADAS andando (só ~30% das rajadas paradas), fogem com vida < 35 (procuram colete), lutam entre si se não veem o jogador, soltam arma/colete ao morrer. Dificuldade em `DIF` (topo de `bots.js`: dano .55, cadência ×1,5, erro de mira, visão). Alvos em `cb.alvos` (missões contam as eliminações). HUD: `VIVOS n`, `COLETE · GRANADAS`.
- Testes: `node testes/bots.test.js` (A* entra nas 14 casas com a física real; 6 bots chegam ao jogador). NÃO verificado em WebGL real nem com jogadores: o equilíbrio (dano/precisão/velocidade dos bots), o encaixe visual dos drops e a pose dos bots precisam de olho humano. Bots não usam mais de 1 A* por quadro (pico ~70 ms medido no node em rota longa: se engasgar, baixe `cap` em `caminho`).
- Cache anterior: v81.


## v82: desempenho, drops no chão, botões, sem arma no início, 19 bots com roupas aleatórias
- **Desempenho** (sem mudar o jogo): móveis de cada casa viram 1 malha por material (`mesclar()` em `casas.js`, ~800 malhas → ~100); drops = 2 planos cada com materiais/texturas compartilhados (nada de feixes/esferas); bots: corpo criado 1 a cada .15 s (`fila` em `bots-3d.js`, antes todos de uma vez travavam o início), só os 4 inimigos mais próximos gastam raio, A* com limite de 3200 nós e no máximo 1 cálculo a cada 4 quadros (todos os bots), bot fora da tela/>170 m não desenha nem anima, animação a cada 2 quadros se >35 m. Se ainda travar, reduza `n` dos bots (`CAOS.gfx.bots`, padrão 19) ou a densidade dos drops (`o.n`, padrão 110).
- **Drops** (`drops.js`): 110 (arma 42% · colete 26% · granada 32%), DEITADOS no chão com halo brilhante pulsando (`hm`, 3 materiais), ícone de canvas para colete e granada (`iconeColete`/`iconeGranada`), arma = ícone `img/armas/<id>.png`; a altura usa o ponto mais alto do chão sob o ícone (não atravessa).
- **Sem arma no início**: jogador e bots nascem só com PUNHO; HUD = 2 espaços `VAZIO` + PUNHO (`slotsWP=[-1,-1,punho]` em `ranqueado.js`; arma de drop entra no 1º espaço vazio e já é equipada; cheio = troca a da mão). Bots sem arma correm primeiro para a arma mais próxima (`semArma` em `pensar`) e lutam de soco (alcance 1,9 m).
- **Colete**: cada um dá +40 (máx. 100, não pega com 100); absorve 60% do dano. HUD: barra de vida (verde) + barra de colete fina azul acima, no mesmo bloco `.cb-hp` (`hud.vida`/`hud.colete`).
- **Botões**: ícones refeitos (seta p/ cima, seta p/ baixo, boneco deitado, granada, correr), maiores e só com o desenho (`.rq .cb span` escondido; GRANADA mostra a quantidade num selo); posições novas em `CTL_DEF`/`B` de `controles.js` (arco à esquerda/acima do ATIRAR). Mundo Plano mantém o visual antigo.
- **Bots**: 19 (+ jogador = 20 VIVOS). Andam pelo cesto do balão (destinos aleatórios, às vezes param) e saltam ao passar pelo buraco ou na hora sorteada. Roupas aleatórias a cada partida: camisa, calça, tênis e máscara (qualquer raridade) sorteados de filas embaralhadas, conjuntos sem repetir (`trajes` em `bots-3d.js`, aplicados por `m.rpPrev` + `CAOS.roupa.aplicar`).
- NÃO verificado em WebGL real (nem a fusão dos móveis, nem o desempenho num celular de verdade).
- Cache anterior: v82.


## v83: paraquedas dos bots
- Os bots usam o MESMO paraquedas do jogador (GLB escolhido no Cofre, `CAOS.paraq.criar(sc,M.paraq)`), criado só quando o bot começa a cair e descartado ao pousar (`pqFab` em `ranqueado.js`, `bots-3d.js`); sem GLB cai no simples de `balao.js`.
- Cache atual: **v83**.


## v84: baús de ROUPAS (3D), reset de skin, editor livre, ícones de corpo
- **Baús**: `CAOS.CAIXAS` agora tem 4: ECLIPSE (máscaras) + FESTIM (camisas, vermelho/toldo) + URBANO (calças, jeans) + TURBO (calçados, neon). Campos novos `tema` e `cores:[corpo,detalhe,brilho]`. Visual = baú 3D de CSS (`.lj3`, preserve-3d, gira sozinho; tampa articulada abre com a classe `open` ao girar a caixa; `bau()` em `loja.js`; temas `.t-<tema>` no fim de `css/loja.css`). Baú novo = 1 linha em `CAIXAS` + 1 bloco `.t-<tema>`.
- **Raridades das roupas**: mesmas 7 (`CAOS.RARIDADES`). Em cada categoria a ordem de `CAOS.ROUPAS` vai da menos para a mais rara: 3 comuns · 2 incomuns · 1 raro · 1 épico · 1 lendário · 1 mítico · 1 secreto (`CAOS.RANK_ROUPAS_QTD`, `rankRoupas()` em `caixas-dados.js`; o 4º campo antigo de `ROUPAS` não vale mais para roupas). Para mexer, reordene as linhas de `roupas-dados.js`.
- **Posse**: `CAOS.roupasGanhas` (`localStorage` `ck`, em `inventario.js`) igual às máscaras; repetida não conta. O Cofre só mostra roupa ganha (`C.sincRoupas()` em `cofre.js`, com cor/nome da raridade).
- **Reset único**: flag `rz`=84 apaga as roupas vestidas (`rp`, menos a máscara): todos voltam ao corpo base (short preto, tênis branco). Bots seguem com roupas aleatórias (`m.rpPrev`), sem sistema de skin inicial.
- **Editor de controles**: tamanho 30–300%, sem restrição de lugar (pode sobrepor; só o centro fica na tela); a barra do editor fica sob os botões. **Ícones**: pular/agachar/deitar/correr agora são silhuetas de corpo (`P()` em `controles.js`, classe `.sil`).
- Não verificado em WebGL/aparelho real (baú testado em Chromium com CSS 3D). Cache: v84.


## v85: ARSENAL (41 armas), loja de ARMAS, drops com feixe, granada piscando, entrada na partida
- **Arsenal do dono** (`arsenal-50-armas.zip`): 50 GLB; as 6 que já eram GLB (AK-47, M4A1, MP5, SCAR, 870, M1911) ficaram como estavam; **41 armas novas** + modelo novo para `awm`, `dragunov` e `m249` (mesmo id/números). Cada GLB original tinha ~180 peças + animações: `ferramentas/preparar_armas.py PASTA_ARSENAL modelos/armas ferramentas/armas_medidas.json` ASSA a pose de repouso (junta por material, ≈6 malhas por arma, cores em sRGB) → `ferramentas/gerar_arsenal.py` copia para `modelos/armas/<id>.glb` e GERA `js/dados/arsenal-dados.js` (`WP.push`, carregado logo depois de `armas-dados.js`) e `js/armas/arsenal-glb.js` (`GUNGLB` com `ry:0`: frente já é +x). Ícones: `ferramentas/icones_armas.py` (render por software). Tabela/preços: `ferramentas/arsenal_tabela.py` (re-rode os 3 scripts, de dentro de `jogo/`, para regerar tudo). Números de jogo (dano/cadência/pente/recarga) saem da CLASSE + config do pacote em `gerar_arsenal.py`.
- **Preço**: `pr` moedas + `pg` diamantes (campo novo; 0 = só moedas). Das mais baratas (Makarov 1.500) às mais caras (Barrett 40.000 + 50 ◆); iniciais grátis: M1911, 870, M4A1. Armas antigas reprecificadas em `armas-dados.js`.
- **Loja**: aba ARMAS (`armasLoja()` em `loja.js`): lista por preço, COMPRAR paga moedas e diamantes juntos (`CAOS.armas.comprar(i)`, grava em `sv.o`; `own` vem de `economia.js`). Sem sorte.
- **Drops**: só caem armas que o jogador possui (`CAOS.drops.pool(WP,tem)`; mais baratas = mais comuns). 210 drops (arma 50% · colete 23% · granada 27%). Cada drop tem halo + FEIXE de luz (2 planos cruzados, materiais compartilhados) colorido pela faixa de preço (cinza/verde/azul/roxo/dourado); feixe some a >85 m, drop a >130 m. Bots avaliam arma pelo preço (`RANK` em `bots-3d.js`).
- **Granada**: pavio 3,2 s (era 2,2) e bolinha piscando verde↔vermelho cada vez mais rápido (`granada.js`).
- **Entrada na partida**: a tela de carregamento fecha ANTES de `montar()` (pesado e síncrono) → o lobby congelava. Agora `CAOS.abrirPartida` põe a tela `#pt-entra` (giro em CSS) por cima, espera 2 quadros e só então monta. **Lag na partida**: resolução adaptativa (`adapta()` em `ranqueado.js`: desce 10% por vez até 60% se a média passar de 1,35× o alvo; sobe de volta com folga). NÃO foi possível medir o FPS real (sem three.js/GPU aqui): se ainda travar, ligue "mostrar FPS" em Gráficos e informe o número.
- Não verificado em WebGL real: aparência/posição na mão das 44 armas (caixa da mão estimada por proporção `GX` em `gerar_arsenal.py`), feixes de luz, marcador da granada.
- Cache: v85.


## v86: só modelos NOVOS do arsenal + arma em 3D na loja
- As 6 armas que eram GLB antigos (AK-47, M4A1, MP5, SCAR, 870, M1911) agora usam o modelo NOVO do pacote (mesmo id e números; `SUBST` em `ferramentas/arsenal_tabela.py`). **Armas sem equivalente no pacote saíram**: PEACEMAKER, ESPINGARDA e RPG-7 estão `hide:1` (a posição em `WP` não muda por causa dos saves), sem modelo/ícone. `GUNMESH` ficou vazio; `GUNGLB` (armas-glb.js) só tem `gs`: todas as caixas vêm de `arsenal-glb.js` (gerado por `gerar_arsenal.py`).
- Loja > ARMAS: tocar numa arma abre `detalheArma()` com o MODELO 3D girando/flutuando (three.js via `CAOS.loadChars()` + `CAOS.gunGlb`), stats e COMPRAR; sem WebGL fica o ícone.
- **Do pacote NÃO usado (ainda)**: as animações dentro dos GLB (Fire/Reload/Action: o conversor junta as peças e descarta as animações), `muzzle_velocity`, `recoil_kick_m` e os nós Muzzle/HandAttach (a boca do cano é a ponta da caixa e a mão é estimada por proporção `GX`). Usado da config: classe, cadência (`rounds_per_minute`), pente, duração do Reload, calibre (texto), comprimento.
- Cache: v86.


## v87: MIRA, SENSIBILIDADE e AJUDA DE MIRA (Configurações > CONTROLE)
- `jogo/js/lobby/mira-cfg.js` (`CAOS.mira`, `localStorage` `mira`): estilo (círculo/ponto/cruz/cruz vazada), cor, tamanho, grossura, sensibilidade de virada `sx` e de subida `sy` (×0,4–2,5), ajuda de mira (0/1). Aba CONTROLE em `js/lobby/config.js` (`renderControle()`); a mira `.cb-mira` usa variáveis CSS `--mc/--ms/--mt` e classe `me-<estilo>` (`css/partida.css`); `controles.js` aplica ao criar o HUD. Vermelha ao mirar em inimigo (`.alvo`).
- Câmera: `girou(dx,dy)` em `ranqueado.js` (dedo e botão de tiro) multiplica `.008*sx` / `.005*sy`.
- **Ajuda de mira** (`quadro()` em `ranqueado.js`, `ajAlvo`): só enquanto atira, sem girar a câmera (>.25 s desde o último giro), alvo já a <5° (yaw) / <7° (pitch) da mira e 1,5–45 m; puxa 3,2×dt da diferença para o peito; TRAVA no mesmo alvo até ele morrer ou sair do cone maior (12°), sem trocar. Não checa linha de visão. NÃO verificado em aparelho real: força/sensação precisam de teste humano (ajuste `f`, cones).
- Cache: v87.


## v88: bots sem travar, feedback de dano/kills, controle de videogame, armas coloridas
- **Bots** (`js/partida/bots.js`): em `atacar`, se há obstáculo nos primeiros 18 m rumo ao alvo (`reta()`, checado a cada .35 s), o bot segue o caminho A* (`seguir()`) em vez de correr reto na pedra/parede. Desatolar reforçado (janela de .8 s): pula → desvia de lado e recalcula → novo destino → ponto livre aleatório de 6–18 m.
- **Feedback** (`js/partida/feedback.js`, `CAOS.feedback`, CSS no fim de `partida.css`): X de acerto (amarelo = cabeça, vermelho = abate), número de dano flutuando, aviso KILL / DOUBLE / TRIPLE / QUADRA / PENTA / MULTI KILL (abates em até 6 s) e contador de eliminações. Chamado por `acerto()` (`combate.js`) e pela granada (`bots-3d.js`).
- **Controle de videogame** (`padPoll()` em `ranqueado.js`, Gamepad API, mapeamento "standard"): analógico esq. anda, dir. gira (usa a sensibilidade da v87), R2 atira, ✕/A pula, ○/B agacha, □/X recarrega, △/Y troca arma, L1 granada, R1 veículo/saltar/paraquedas, L3 corre, direcional ←/→ troca arma, Options abre o menu. NÃO testado com controle real (só sintaxe).
- **Drops/ícones**: `ferramentas/icones_armas.py modelos/armas img/armas ids` agora renderiza com as CORES REAIS do GLB (antes cinza). Brilho (halo e feixe) mais forte e maior em `drops.js`.
- Cache: v88.


## v89: pegar armas (munição / botão TROCAR) e granada com mira
- `coleta()`/laço de drops em `ranqueado.js`: a MESMA arma que o jogador já tem só enche a munição (`cb.encher()`), sem trocar; se o jogador não tem nenhuma arma, pega sozinho; arma DIFERENTE com o jogador já armado NÃO é pega: aparece o botão **TROCAR ARMA** (`.rq-troca`, `trocaBtn()`; no controle = direcional ↑). Colete e granada continuam automáticos.
- **Granada com mira**: 1º toque em GRANADA abre a trajetória (linha amarela + anel vermelho do raio da explosão onde cai, simulada com `CAOS.granadas.passo`) e o painel `.gm-pn` (− / + de 2 em 2 m, 5–34 m, ✕ cancela); 2º toque lança na distância escolhida (ângulo fixo 40°, velocidade calculada). Controle: L1 abre/lança, direcional ←/→ distância, ○ cancela. NÃO verificado em WebGL real.
- Cache: v89.


## v90: vida 200 + regeneração, 27 bots, vagalumes, sinalizador
- **Vida 200** para jogador (`VMAX` em `ranqueado.js`) e bots (`DIF.vida` em `bots.js`; bots fogem com vida < 70). Colete máx. 100 (já era). **Regeneração**: 2 s sem levar dano → +5 de vida a cada 0,5 s (jogador: `tDanoJ`/`regJ` em `quadro()`; bots: `b.tDano`/`b.rg` em `bots-3d.js`).
- **Bots**: padrão 27 (`CAOS.gfx.bots`; + jogador = 28 vivos). Se travar, baixe em `ranqueado.js` (`:27`).
- **Vagalumes** (`js/partida/vagalumes.js`): ~24 pontos (perto de casas e no mato), 7 vagalumes cada, um `THREE.Points` aditivo que pisca; mais fortes à noite (`amb.dia`), fracos de dia.
- **Sinalizador** (`js/partida/sinais.js`, CSS `.sn*`): 30 s (`ESPERA`) sem NINGUÉM morrer (compara o nº de vivos) → losango dourado pulsando com distância sobre cada bot em solo; fora da tela vira seta na borda. Zera quando alguém morre; não conta no balão/queda.
- Não verificado em WebGL real (aparência dos vagalumes e do sinalizador, desempenho com 27 bots).
- Cache: v90.


## v91: controle iPega/genérico
- Bug: `padPoll()` só aceitava controles com mapeamento "standard"; controles Bluetooth genéricos (iPega etc.) chegam sem ele e eram ignorados. Agora aceita qualquer controle (prefere o "standard"); analógico direito = eixos 2/3 (ou 2/5 se houver ≥6 eixos e não for "standard"); direcional por eixo 9 (hat) quando não vier como botões 12–15; aviso "CONTROLE CONECTADO".
- Configurações > CONTROLE > **Teste do controle**: mostra nome, mapeamento, botões apertados e eixos em tempo real (para ajustar o mapa de um controle específico). Não testado com controle real.
- Cache: v91.
