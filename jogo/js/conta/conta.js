/* CAOS BR FPS · CONTA E SERVIDOR (v78). O jogo NÃO guarda mais dinheiro, diamantes, máscaras, ID nem missões no aparelho: tudo vem do servidor (Firebase: login Google + Cloud Functions + Firestore,
   projeto "caos-br", o mesmo do login do site). O navegador só mostra o que o servidor devolve; toda alteração é pedida por CAOS.api(nome,dados) e VALIDADA no servidor (functions/logica.js).
   Fluxo ao abrir o jogo: tela de carregamento → (sem login) ENTRAR COM GOOGLE → servidor identifica/cria o perfil → (conta nova) tela de configuração (nome + idade) → lobby.
   O login é compartilhado com o site (mesma origem): quem já entrou no site entra direto. Sem conexão/servidor: a tela explica e nada de economia funciona (não há modo local). */
CAOS.conta=(function(){
 const CFG={apiKey:"AIzaSyAHxmXx4iuqQjqAF_rZDHAHYWcTrtQX4Ns",authDomain:"caos-br.firebaseapp.com",projectId:"caos-br",storageBucket:"caos-br.firebasestorage.app",messagingSenderId:"65549377125",appId:"1:65549377125:web:d2a30a99ea2f463a0a708c"};
 const V='11.10.0',REGIAO='southamerica-east1',B='https://www.gstatic.com/firebasejs/'+V+'/';
 const C={perfil:null,usuario:null,pronto:false};let fb=null,gate=null;
 const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

 // limpa dados antigos do aparelho (economia local não vale mais): moedas/diamantes, máscaras e missões antigas
 try{const o=JSON.parse(localStorage.getItem('sv')||'{}');if(o&&typeof o==='object'){delete o.c;delete o.d;localStorage.setItem('sv',JSON.stringify(o))}['mk','ms','nick'].forEach(k=>localStorage.removeItem(k))}catch(e){}

 async function carrega(){
  if(fb)return fb;
  const [A,Au,Fn]=await Promise.all([import(B+'firebase-app.js'),import(B+'firebase-auth.js'),import(B+'firebase-functions.js')]);
  const app=A.initializeApp(CFG),auth=Au.getAuth(app),fns=Fn.getFunctions(app,REGIAO);
  fb={Au,auth,fns,Fn};return fb;
 }
 const MSG={'functions/not-found':'O servidor do jogo ainda não foi publicado (falta o deploy das Cloud Functions).','functions/unavailable':'Sem conexão com o servidor. Verifique a internet.','functions/unauthenticated':'Entre na sua conta para continuar.','functions/internal':'Erro no servidor. Tente de novo em instantes.'};
 CAOS.api=async function(nome,dados){
  const f=await carrega();let ult;
  for(let t=0;t<3;t++){
   try{const r=await f.Fn.httpsCallable(f.fns,nome)(dados||{});return r.data}
   catch(e){ult=e;if(e.code==='functions/aborted'||e.code==='functions/deadline-exceeded'){await new Promise(r=>setTimeout(r,400*(t+1)));continue}break}
  }
  const err=new Error(MSG[ult.code]||ult.message||'Falha na comunicação.');err.codigo=ult.code;throw err;
 };

 // ---------- telas (por cima do lobby) ----------
 function tela(html,cls){if(!gate){gate=E('div','ct');document.getElementById('stage').appendChild(gate)}gate.className='ct '+(cls||'');gate.innerHTML='<div class="ct-bg"></div><div class="ct-card">'+html+'</div>';return gate}
 function fecha(){if(gate){gate.remove();gate=null}}
 const logo='<div class="ct-logo">CAOS <em>BR FPS</em></div>';
 const carregando=t=>tela(logo+'<div class="ct-spin"></div><p class="ct-t">'+(t||'CONECTANDO AO SERVIDOR...')+'</p>');
 function erro(msg,retry){tela(logo+'<h3>NÃO FOI POSSÍVEL ENTRAR</h3><p class="ct-t">'+esc(msg)+'</p><button class="ct-btn" id="ct-r">TENTAR DE NOVO</button>');gate.querySelector('#ct-r').onclick=retry}
 function pedeLogin(msg){
  tela(logo+'<h3>ENTRE NA SUA CONTA</h3><p class="ct-t">Seu dinheiro, itens e progresso ficam salvos na sua conta Google, no servidor do jogo.</p>'+(msg?'<p class="ct-err">'+esc(msg)+'</p>':'')+
   '<button class="ct-btn g" id="ct-g"><span>G</span> ENTRAR COM GOOGLE</button>');
  gate.querySelector('#ct-g').onclick=async()=>{
   try{const f=await carrega();await f.Au.signInWithPopup(f.auth,new f.Au.GoogleAuthProvider())}
   catch(e){pedeLogin(({'auth/popup-closed-by-user':'A janela de login foi fechada.','auth/popup-blocked':'O navegador bloqueou a janela. Permita pop-ups e tente de novo.','auth/unauthorized-domain':'Este domínio ainda não está autorizado no Firebase Authentication.'})[e.code]||'Não foi possível entrar.')}
  };
 }
 function configuracao(msg){
  tela(logo+'<h3>CRIE SEU JOGADOR</h3><p class="ct-t">Escolha com cuidado: o <b>nome de jogador só pode ser definido uma vez</b>.</p>'+
   '<label>NOME DE JOGADOR<input id="ct-n" maxlength="16" autocomplete="off" spellcheck="false" placeholder="3 a 16: letras, números e _"></label>'+
   '<label>IDADE<input id="ct-i" type="number" inputmode="numeric" min="13" max="120" placeholder="Sua idade"></label>'+
   '<label class="ck"><input id="ct-k" type="checkbox"> Entendo que não poderei mudar meu nome depois.</label>'+(msg?'<p class="ct-err">'+esc(msg)+'</p>':'')+
   '<button class="ct-btn" id="ct-ok">CONFIRMAR E JOGAR</button>','ct-form');
  const n=gate.querySelector('#ct-n'),i=gate.querySelector('#ct-i'),k=gate.querySelector('#ct-k'),b=gate.querySelector('#ct-ok');
  b.onclick=async()=>{
   if(!k.checked){configuracao('Marque a confirmação para continuar.');return}
   b.disabled=true;b.textContent='SALVANDO...';
   try{const p=await CAOS.api('configurarPerfil',{nome:n.value.trim(),idade:Number(i.value)});aplica(p);fecha();pronto()}
   catch(e){const nv=n.value,iv=i.value;configuracao(e.message);gate.querySelector('#ct-n').value=nv;gate.querySelector('#ct-i').value=iv}
  };
 }
 function aplica(p){
  C.perfil=p;CAOS.carteira.atualiza(p);
  const n=document.getElementById('nick');if(n&&p.nome)n.textContent=p.nome;
  if(CAOS.cofre&&CAOS.cofre.sincMascaras)CAOS.cofre.sincMascaras();
  if(CAOS.roupa&&CAOS.roupa.atualizar)try{CAOS.roupa.atualizar()}catch(e){}
 }
 C.aplica=aplica;
 async function entrarNoJogo(){
  carregando('CARREGANDO SEU PERFIL...');
  try{const p=await CAOS.api('entrar');aplica(p);if(!p.configurado)configuracao();else{fecha();pronto()}}
  catch(e){erro(e.message,()=>entrarNoJogo())}
 }
 function pronto(){if(C.pronto)return;C.pronto=true;if(CAOS.social&&CAOS.social.iniciar)CAOS.social.iniciar()}
 C.iniciar=async function(){
  carregando();
  try{const f=await carrega();
   f.Au.onAuthStateChanged(f.auth,u=>{C.usuario=u?{nome:u.displayName,foto:u.photoURL}:null;
    if(!u){C.perfil=null;C.pronto=false;CAOS.carteira.atualiza(null);pedeLogin()}else entrarNoJogo()});
  }catch(e){erro('Não foi possível carregar o sistema de login (internet bloqueada?).',()=>C.iniciar())}
 };
 C.sair=async()=>{const f=await carrega();await f.Au.signOut(f.auth)};
 C.recarregarPerfil=async()=>{const p=await CAOS.api('entrar');aplica(p);return p};
 return C;
})();
