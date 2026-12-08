# CAOS BR FPS — jogo (v46: botões do lobby ajustados)

Abra `index.html` direto no navegador para testar (precisa de internet só para o three.js).

## O que existe agora
Só o **lobby** e o **boneco principal** (o primeiro modelo simples do jogo). No lobby ficam o perfil, as moedas, o boneco 3D no centro do salão (arraste para girar) e o botão **DECOLAR**, que por enquanto só mostra o aviso "EM BREVE" (ainda não há partidas). **O DECOLAR não dispara a tela de carregamento.**

## Lobby novo (v42, corrigido na v43)
- Reproduz a imagem de referência do dono (salão de natal sci‑fi). `js/lobby/heroi3d.js` monta a cena: câmera 3D **igual à da imagem** + ~20 camadas de geometria 3D (céu, paisagem, varanda, piso, teto, paredes, pilar da bandeira, pódio, escada, presentes, tela, árvores, chapéu) com a textura `img/lobby/fundo.jpg` projetada **por pixel num shader** (*projective texture mapping*; a v42 calculava por vértice e distorcia piso/teto/guirlandas). Na posição inicial a tela fica idêntica à imagem; a câmera balança de leve e cada camada se move na sua profundidade.
- Leve: 1 textura, 1 material (shader simples, sem luz), sem sombras no cenário. Só o boneco tem luzes e uma sombra pequena no piso. Efeitos: lâmpadas piscando e neve (2 chamadas de desenho).
- Se o three.js/WebGL falhar, fica a própria imagem como fundo (CSS de `#lbg`).
- Para ajustar o boneco: `CZ` em `heroi3d.js`; área de arrastar: `#hero` em `css/lobby.css`.

## Botões do lobby (v45)
- Recriados da imagem de botões do dono. Moldura em CSS (`.gb`, fim de `css/lobby.css`; medidas em px do palco 800x450) + ícones recortados da imagem em `img/ui/*.png` (fundo transparente). Markup em `#ui` do `index.html`.
- Perfil (avatar, nome, LV), moedas e diamantes (com **+**), 4 ícones no topo (amigos, mensagens com selo, configurações, conexão), menu da esquerda (COFRE, LOJA, MISSÕES, EVENTOS, AMIGOS), chat embaixo e DECOLAR. A barra escura do topo segue o mockup.
- v46: botões menores e mais juntos (barra do topo com 40 px); **sem indicação de nível** (sem sistema de nick/nível ainda); **chat vazio** (só moldura e ícone); selo vermelho das cartas **escondido por padrão** — `CAOS.avisoCartas(qtd)` (em `lobby.js`) mostra/esconde quando existir sistema de mensagens.
- **Só visual por enquanto:** todos abrem um aviso "em breve" (`lobby.js`). Diamantes `100` é valor de exemplo do mockup. O nome vem do `localStorage` (`nick`) e as moedas de `economia.js`. Ids que o JS usa: `#nick`, `#coins`, `#go`.

## Cofre (v52–v54)
- O botão **COFRE** abre o inventário de personalização em tela cheia (`js/lobby/cofre.js`, `css/cofre.css`), com fundo próprio (sem transparência). **Esquerda:** trilho de categorias (**Especiais:** Conjuntos, Personagens, com nome · **Personalizar:** Roupas, Camisas, Calças, Calçados, Cabelo, Chapéus, Máscaras, Luvas, Acessórios, só com ícone) e a área de itens com cabeçalho, contador e rodapé EQUIPAR. **Direita (v53):** palco do personagem (`#cofrePersonagem`, com plataforma, luz e plaquinha do nick). Fecha com ✕ ou Esc; o lobby 3D fica pausado enquanto aberto.
- v54: as categorias de **Personalizar** ficam numa coluna vertical de ícones maiores na esquerda; **Conjuntos** e **Personagens** viraram abas em linha no topo da área de itens.
- v53: em **Conjuntos** existe o item **PERSONAGEM PRINCIPAL** (o boneco do lobby), marcado como **EQUIPADO** (selo no cartão, plaquinha "CONJUNTO: ..." e botão EQUIPAR desativado). O palco mostra o boneco 3D (`montaBoneco()`, arrastar gira; libera o WebGL ao fechar) e, se o 3D falhar, a silhueta de reserva.
- Para adicionar itens: `CAOS.cofre.itens.<categoria>.push({id,nome,img,raro})` e `CAOS.cofre.aoEquipar=(cat,item)=>{...}`. Nova categoria: uma linha em `CAT` e um ícone em `ICO` (cofre.js).

## Botão MODOS e seleção de mapas/modos (v51)
- Botão **MODOS** (recriado da imagem do dono; `.modos` em `css/lobby.css`, ícones em `img/ui/modos-*.png`) acima do DECOLAR. Abre a janela de **seleção de mapas e modos** (`js/lobby/selecao.js`, `css/selecao.css`): fundo semitransparente com desfoque sobre o lobby, coluna **MODOS DE JOGO** à esquerda, área **MAPAS** à direita (separadas por uma linha dourada) e rodapé com a escolha atual + CONFIRMAR. Fecha com ✕, Esc ou tocando fora. O lobby 3D fica pausado enquanto ela está aberta.
- **Só a interface por enquanto** (listas vazias). Para adicionar no futuro: `CAOS.selecao.modos.push({id,nome,desc})`, `CAOS.selecao.mapas.push({id,nome,img,modos:[ids]})` e `CAOS.selecao.aoConfirmar=({modo,mapa})=>{...}`.

## Aba TESTES e MUNDO PLANO (v55)
- Engrenagem → **CONFIGURAÇÕES** → aba **TESTES** (abaixo de "Configurações gerais"). Opções em `CAOS.testes.opcoes` (`js/partida/testes.js`; estilo em `css/testes.css`); nova opção de teste = um `push`.
- **Mundo Plano**: chão cinza liso com grade (1 quadrado ≈ 1 m, linha grossa a cada 8), sem construções nem obstáculos; o boneco do lobby anda nele (WASD/setas, SHIFT corre, arrastar gira a câmera, roda do mouse dá zoom; no celular: analógico + botões de tiro, ver Controles de tiro). ✕/Esc volta às configurações; o lobby 3D fica pausado enquanto aberto.
- **Pronto para animações** (ainda nenhuma): `CAOS.testes.mundoPlano` expõe `estado`, `boneco`, `cena`, `camera`, `pose` (troque por outra função para animar) e `ganchos` (funções chamadas a cada quadro). Detalhes no topo de `testes.js`.

### Animações do Mixamo (v57)
- 13 FBX (Rifle_Idle, Slow_Run, Rifle_Run, Jumping, Stand_To_Kneel, Aim_To_Down, Pull_Out, Firing_Rifle, Reloading, Prone_Firing/Reloading, Kneel_Hit_To_Back, Run_To_Dying) → `modelos/animacoes/rifle.json` (124 KB, 30 fps), gerado por `ferramentas/fbx_para_json.py` (precisa de numpy; uso no topo do arquivo). O FBX **não é lido no navegador**.
- A conversão já redireciona o movimento do esqueleto Mixamo para as 11 peças do `humanoid()` (quadril, tronco, cabeça, coxas, canelas, braços, antebraços): só rotações, tamanhos do boneco mantidos. Fidelidade medida: braços/pernas a ~1° do original em todos os quadros.
- `js/personagens/animador.js` (`CAOS.anim`) toca os dados: crossfade, pé/corpo apoiado no chão, pulo pela altura dos pés do original, **arma na mão** (aponta da mão direita para a esquerda), deslocamento de raiz (pular, cair, morrer movem a entidade) e um "cérebro" (parado/andar/correr + ajoelhar/deitar). Documentação da API no topo do arquivo. O `poseN` segue intacto: lobby e jogo continuam com ele; o animador só assume o boneco quando alguém chama `ctrl.atualizar()` (hoje só o Mundo Plano) e `ctrl.liberar()` devolve.
- Mundo Plano: botão **ANIMAÇÕES** (barra do topo) lista as 13; **VOLTAR AO NORMAL** retoma o cérebro. Correr/Agachar/Deitar usam os clipes (agachar = Stand_To_Kneel; levantar = ao contrário).
- LIMITES conhecidos: **os 13 FBX enviados NÃO têm** "em pé → deitado", "rastejar" (deitado andando) nem "andar agachado". Por isso: deitar = encadeado `Stand_To_Kneel` → crossfade para a pose de `Prone_Firing_Rifle` (e o inverso para levantar); **rastejar e andar agachado são CAMADAS PROCEDURAIS PROVISÓRIAS** (`sobrepor()` em `animador.js`, rotações extras sobre a pose). Quando vierem os FBX reais, adicione em `CLIPS` (`fbx_para_json.py`) os ids **`rastejar`** e **`andar_agachado`** (laços): o cérebro passa a usá-los sozinho e desliga a camada procedural. O tronco é uma peça só (a curvatura da coluna é aproximada). Pronto para o LOBBY: clipes com `lobby:1` (parado, baixar_arma, sacar, atirar, recarregar).
- **Vinculação animação → ação** (`CAOS.anim.criar(m)`: `guiar` todo quadro + `fazer(ação)` quando o jogo age; o cérebro escolhe o clipe pela situação):

  | Situação | Clipe | Observação |
  |---|---|---|
  | em pé, parado / lobby | `Rifle_Idle` (parado) | laço de 7,7 s |
  | em pé, andando | `Slow_Run` (andar) | ritmo acompanha a velocidade |
  | em pé, correndo | `Rifle_Run` (correr) | idem; corrida com a arma na mão |
  | pular (parado, andando ou correndo) | `Jumping` | o clipe original começa no ar (quadril a 217 cm): a decolagem é um crossfade de 0,25 s. Deitado/agachado: o botão PULAR primeiro levanta |
  | ajoelhar / levantar | `Rifle_Stand_To_Kneel` (e ao contrário) | fica de joelhos segurando o último quadro |
  | **andar ajoelhado/agachado** | `Slow_Run` + camada procedural (quadril/joelhos dobrados, tronco inclinado) | **provisório**; é diferente de rastejar |
  | **deitar** (em pé ou ajoelhado) | `Stand_To_Kneel` → crossfade 0,7 s → `Prone_Firing_Rifle` (quadro 0) | levantar = pose de joelhos → `Stand_To_Kneel` ao contrário |
  | **rastejar** (deitado + andando) | pose deitada + camada procedural (pernas alternadas, ondulação do tronco, braços) | **provisório**; o corpo se move na velocidade DEITA (22 u/s) |
  | atirar parado (em pé) | `Firing_Rifle` e fica mirando | após 1,8 s sem atirar: `Rifle_Aim_To_Down` → parado; mexer cancela a mira |
  | atirar deitado | `Prone_Firing_Rifle` em ciclo | repete enquanto o tiro é chamado; termina o ciclo e para na pose |
  | recarregar em pé / deitado | `Reloading` / `Prone_Reloading` | só parado; volta ao parado / à pose deitada |
  | sacar a arma | `Rifle_Pull_Out` | só em pé e parado |
  | impacto ajoelhado | `Rifle_Kneel_Hit_To_Back` | cai de costas e fica caído até `fazer('reviver')` |
  | **morrer** (botão RESET · MORRER, em qualquer situação) | andando/correndo: `Rifle_Run_To_Dying` · ajoelhado: `Rifle_Kneel_Hit_To_Back` · parado: `Stand_To_Kneel` (rápido) + `Rifle_Kneel_Hit_To_Back` · deitado: corpo relaxado (camada, provisório) | interrompe qualquer ação (pulo, recarga, transição); reviver deitado levanta |
  | sem clipe (o cérebro devolve `{ok:false,motivo}` e mantém a animação atual) | — | atirar/recarregar andando ou ajoelhado, impacto em pé ou deitado, pular deitado |

  Regras: ação em curso (pular, recarregar, sacar...) não é interrompida por outra; só `dano`/`morrer`/`reviver` interrompem. Caído, o personagem ignora tudo até reviver. Testes do cérebro: situações × clipes (87 verificações, tempo simulado).
- **Controles de tiro** (`js/partida/controles.js` + fim de `css/testes.css`, usados no Mundo Plano; reaproveitáveis em outra tela): analógico de andar à esquerda; **ATIRAR** grande à direita (base + bolinha que segue o dedo; segurar atira; arrastar gira a câmera sem parar de atirar); em arco: PULAR, RECARREGAR, AGACHAR, DEITAR, SACAR; CORRER ao lado do analógico. **RESET · MORRER** fica separado, no canto superior direito, junto de TOMAR TIRO (1º toque mata; o botão vira REVIVER). Posições em px do palco 800x450 (conversão de toque por `toStage`, que respeita o palco esticado/girado).
- **Lobby** (`heroi3d.js`): parado com o rifle; a cada 12–24 s uma espera aleatória (`sacar` ou `recarregar`) e volta sozinho ao parado. Sem os dados (ou se falharem) segue com o `poseN`.
- Novo pacote de animações: rode `fbx_para_json.py` com os FBX novos e adicione a linha em `CLIPS` (id, nome, laço, lobby, grupo).

## Modo/mapa RANQUEADO, DECOLAR e partida (v60–v61)
- **Seleção**: `js/partida/ranqueado.js` registra o modo `ranqueado` e o mapa `ranqueado` (capa `img/mapas/ranqueado.png`, brilho animado quando selecionado, CSS no fim de `selecao.css`). Tocar no mapa seleciona na hora (sem botão CONFIRMAR) e volta ao lobby; a escolha fica em `localStorage` `selp`.
- **DECOLAR** (`CAOS.decolar()`): sem escolha, avisa para usar MODOS. Com escolha: a **plaquinha** (`img/ui/placa.png`, recortada da imagem do dono; `css/partida.css`) desce, conta **5…1 (1 s por número, ~5,9 s no total)** e sobe; o mapa começa a baixar no clique e, se não terminou, aparece a tela de carregamento. Depois abre a partida.
- **Mapa**: `modelos/mapas/ranqueado.glb` (16 MB, o `mapa_visual_jogo.glb` do dono, ±320 m, chunks por distância como no `mapa_loader.js`) e `ranqueado.bin` (grade CBM2 de 0,5 m: altura + bloqueio + altura do bloqueio, gerada por `ferramentas/corrigir_mapa.py` junto com o `ranqueado.glb`; troncos/paredes/pedras bloqueiam, píeres sobre a água são chão, água funda e inclinação > 48° bloqueiam). Só baixa ao escolher/decolar; é descartado ao sair.
- **Proporção**: o boneco tem ~58,8 unidades = **1,8 m** (`K` em `ranqueado.js`). Andar 2,3 m/s, correr 3,8 m/s. Para ajustar o tamanho do boneco no mapa, mude só `K`; a câmera fica a 4,4 m (`dist`).
- **Partida** (`CAOS.abrirPartida`): só o jogador, nasce na vila (`SPAWNS[0]`, voltado para a praça), com os mesmos controles e animações do Mundo Plano; **⬅ LOBBY** (ou Esc) sai. Sem bots/outros jogadores, sem dano, sem zona.
- Limites: a colisão é por grade (sem andares dentro das casas nem escadas); sombras desligadas no mapa; as luzes do GLB foram trocadas por luzes do jogo.

## Música e configurações (v49)
- `audio/espirito-natalino.mp3` toca no lobby assim que o jogo abre (`CAOS.musica.iniciar()` em `lobby.js`), em **loop sem pausa** (`js/nucleo/musica.js`, Web Audio: o silêncio das pontas é cortado do loop e há um limitador contra estouro). Se o navegador bloquear o som, começa no 1º toque.
- Engrenagem do lobby → painel **CONFIGURAÇÕES** (`js/lobby/config.js`, `css/config.css`; abas à esquerda, aba "Configurações Gerais"): **Música do lobby** (faixa "Espírito Natalino") e **Volume da música** 0–100%. Em **0%** a música para e o áudio é liberado da memória. Salvo em `localStorage` `mus`.
- Ao fim da aba há o botão **Sair do jogo / VOLTAR AO SITE** (chama `closeGame()` do site, que remove o iframe). O botão VOLTAR antigo da barra do site foi removido.
- Segurar o dedo não abre menu do navegador/sistema: `user-select:none`, `-webkit-touch-callout:none` (`css/base.css`) e `contextmenu/selectstart/dragstart` bloqueados (`js/nucleo/utils.js`).
- Nova faixa: MP3 em `audio/` + uma linha em `FAIXAS` (musica.js).

## Tela de carregamento (v44/v45)
- **Quem aciona é o botão verde JOGAR do SITE**: ele cria o iframe do jogo; ao abrir, `lobby.js` chama `CAOS.iniciarJogo()` e a animação cobre o jogo até tudo estar pronto, depois revela o lobby. DECOLAR (amarelo, dentro do jogo) não tem relação com ela.
- `js/lobby/transicao.js`: canvas 2D 800x450 (desenhado em 1,5x) com cena em loop: dois soldados atrás de barreiras trocando tiros + dois duelistas ao fundo, skyline com paralaxe, rastros, clarão no cano, cápsulas, fumaça, faíscas, marcas de bala, brasas, título com glitch e **rachaduras de vidro** que surgem conforme o progresso. Embaixo: barra inclinada e segmentada com porcentagem, nome do recurso que carrega e dica.
- `CAOS.transicao({progresso,pronto,texto,fim,minimo,maximo,abertura,pausar})`: só sai quando tudo carregou, passou o mínimo (4,2 s) e a barra chegou a 100%. Falha de tarefa não trava. Máximo 25 s (`fim(false)`).
- `js/lobby/partida.js`: tarefas `{nome,peso,run,liberar?,p?}` (fonte, imagens do lobby, motor 3D/boneco, arma equipada, 1ª imagem da cena 3D do lobby — `heroi3d.js` chama `CAOS.lobbyOk()`). **Preparado para mapas, ainda sem implementar:** `CAOS.partida.extra()` devolverá só as tarefas do mapa escolhido e `CAOS.partida.descarregar()` chama o `liberar` do mapa anterior ao trocar.

```
index.html              lobby
css/                    base, lobby, overlay (janela de aviso)
js/
  nucleo/               utils (fit() esticado — NÃO MEXER), overlay, graficos, economia (moedas/saves), musica
  carregamento/         manifesto.js (versão + lista de arquivos) + carregador.js (carrega three.js, boneco e mapa sob demanda)
  lib/                  GLTFLoader.js (three r128)
  dados/                listas editáveis: armas-dados (WP), roupas-dados, paraquedas-dados
  lobby/                lobby, selecao (modos/mapas), config, cofre, heroi3d (cena 3D), transicao + partida (tela de carregamento)
  partida/              ranqueado (DECOLAR + partida), controles (HUD/botões de tiro), testes (aba TESTES + Mundo Plano)
  mapa/                 fisica (colisão/movimento), ambiente (céu, água, dia/noite)
  veiculos/             barco, balao (balão + queda/paraquedas simples)
  combate/              combate, pvp
  personagens/          yago, modelos (boneco simples), animacoes (poseN), animador (clipes + poses de queda)
  armas/                armas-3d, armas-glb, modelos-armas
  roupas/               roupas.js (veste o Yago)        paraquedas/   paraquedas.js (GLB do paraquedas)
modelos/armas/          armas em GLB   ·   img/armas/   ícones das armas   ·   img/lobby/fundo.jpg   textura do lobby
```

## Removido na limpeza (continua no histórico do git)
- **Skins/modelos:** Xbot, roupa Oni, Gojo, boneco de blocos (Minecraft), menu SKINS, soldado dos bots.
- **Sistemas:** configurações (painel, sensibilidade, editor de HUD, gráficos ajustáveis), loja, novidades, escolha de modo/mapa.
- **Mapas e modos:** ilha, deserto, estande, clocktower (com `.glb`/`.bin`), treino, solo 1v1, estande.
- **Bots** e todo o motor da partida (movimento, combate, loop, entrada/toque, HUD, render 3D do mapa).

Para recuperar qualquer parte, procure o commit anterior à "Limpa o jogo" no histórico do git.

## Próximas etapas
1. Lobby: refinar (UI, detalhes) a partir do lobby novo.
2. Só depois, criar os mapas (e o motor da partida volta junto com eles).

## Regras que continuam valendo
- O jogo é **deitado (800×450)** e a tela é **esticada** para preencher tudo (`fit()` em `js/nucleo/utils.js`, escala `sx` ≠ `sy`). Não volte para escala uniforme.
- Cache: ao atualizar, mude o `?v=` do `index.html` e o `ver` em `js/carregamento/manifesto.js`.

- `js/loja/` (v75): `sorteio.js` (sorteio das caixas) e `loja.js` (menu da loja + roleta); dados em `js/dados/caixas-dados.js`.
- `js/missoes/` (v77): `missoes.js` (lógica/progresso) e `painel.js` (janelinha); dados em `js/dados/missoes-dados.js`. `js/loja/carteira.js` = moedas/diamantes.
