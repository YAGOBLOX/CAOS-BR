/* CAOS BR FPS · lobby: perfil, botões e início do jogo.
   TELA DE CARREGAMENTO: quem a aciona é o botão verde JOGAR do SITE (ele cria o iframe deste jogo). Ao abrir, este arquivo chama
   CAOS.iniciarJogo() (partida.js): a animação aparece, acompanha o carregamento real e só some quando o jogo está pronto.
   O botão amarelo DECOLAR inicia a contagem e a partida do mapa escolhido (ranqueado.js); sem mapa escolhido, avisa para escolher em MODOS. */
const soon=nome=>open('<h2>'+nome+'</h2>Em breve. Este botão já está no lobby, mas a função dele chega numa próxima etapa.');
document.querySelectorAll('#ui [data-p]').forEach(b=>b.addEventListener('click',()=>b.dataset.p==='Configurações'?CAOS.abrirConfig():b.dataset.p==='Cofre'?CAOS.abrirCofre():b.dataset.p==='Loja'?CAOS.abrirLoja('caixas'):b.dataset.p==='Missões'?CAOS.abrirMissoes():b.dataset.p==='Perfil'?CAOS.social.perfil():b.dataset.p==='Amigos'?CAOS.social.abrir('amigos'):b.dataset.p==='Mensagens'?CAOS.social.abrir('correio'):b.dataset.p==='Diamantes'?CAOS.abrirLoja('diamantes'):b.dataset.p==='Moedas'?CAOS.abrirLoja('moedas'):soon(b.dataset.p)));
$('#bModos').onclick=()=>CAOS.abrirSelecao();   // MODOS: abre a seleção de mapas e modos (js/lobby/selecao.js)
$('#go').onclick=()=>CAOS.decolar();   // DECOLAR: plaquinha + contagem de 5 s + partida (js/partida/ranqueado.js)
// selo vermelho do botão de cartas: escondido por padrão. Quando existir sistema de mensagens, chame CAOS.avisoCartas(qtd) (0 = esconde).
CAOS.avisoCartas=n=>{const b=$('#bdgMail');n=+n||0;b.hidden=n<=0;b.textContent=n>9?'9+':n>0?n:''};
CAOS.musica.iniciar();   // a música do lobby já começa quando o jogo abre (volume e faixa em CONFIGURAÇÕES)
CAOS.iniciarJogo();
CAOS.conta.iniciar();   // v78: login Google → perfil no servidor → (conta nova) criar jogador. Tudo por cima do lobby até estar pronto (js/conta/conta.js)
