/* CAOS BR · LÓGICA DO SERVIDOR (roda no Cloud Functions; testada no node com um Firestore falso em testes/).
   NADA aqui confia no navegador: a conta vem do token do Firebase Auth (auth.uid / auth.email), o saldo, as máscaras, o ID e as missões ficam no Firestore e só
   estas funções os alteram (as regras firestore.rules proíbem escrita direta pelo cliente). Cada função recebe `auth` (já verificado pelo Firebase) e só mexe na conta dessa `auth.uid`. */
const crypto=require('crypto');
const D=require('./dados-jogo.json');

class Erro extends Error{constructor(codigo,msg){super(msg);this.codigo=codigo}}
const NEG=(c,m)=>{throw new Erro(c,m)};
const RESERVADOS=['admin','administrador','caos','caosbr','yago','yagoblox','suporte','moderador','mod','dev','desenvolvedor','sistema','sistemas','oficial','staff'];
const MAX_GRUPO=4,MAX_AMIGOS=200,MAX_PEDIDOS=50;

function criar(db,opc){
 opc=opc||{};
 const agora=opc.agora||(()=>Date.now()),admins=(opc.admins||[]).map(s=>String(s).trim().toLowerCase()).filter(Boolean);
 const rndInt=opc.rndInt||(n=>crypto.randomInt(n));
 const J=u=>db.collection('jogadores').doc(u);
 const sub=(u,c,id)=>db.collection('jogadores/'+u+'/'+c).doc(id);
 const pad9=n=>String(n).padStart(9,'0');

 // ---------- identidade ----------
 function exigeConta(auth){
  if(!auth||!auth.uid)NEG('unauthenticated','Entre na sua conta.');
  if(!auth.email||auth.email_verified!==true)NEG('permission-denied','E-mail da conta não verificado.');
  if(auth.provider&&auth.provider!=='google.com')NEG('permission-denied','Use o login com Google.');
  return auth.uid;
 }
 const ehAdmin=auth=>!!(auth&&auth.email&&auth.email_verified===true&&(!auth.provider||auth.provider==='google.com')&&admins.includes(String(auth.email).toLowerCase()));
 const vista=(p,auth)=>({id:p.id,nome:p.nome||null,idade:p.idade||null,configurado:!!p.configurado,moedas:p.moedas|0,diamantes:p.diamantes|0,mascaras:(p.mascaras||[]).slice(),email:auth&&auth.email||null,criado:p.criado,admin:ehAdmin(auth)});

 // ---------- perfil ----------
 async function entrar(auth){
  const uid=exigeConta(auth);
  return db.runTransaction(async tx=>{
   const ref=J(uid),s=await tx.get(ref);
   if(s.exists)return vista(s.data(),auth);
   // ID 1 (000000001) é RESERVADO ao desenvolvedor: só a conta admin (e-mail Google verificado em ADMIN_EMAILS) pode pegá-lo, e ela começa com 1 bilhão de moedas e de diamantes.
   // Qualquer outra conta recebe IDs a partir de 2 e começa com 0 moedas e 0 diamantes.
   const cr=db.collection('contadores').doc('ids'),um=db.collection('ids').doc(pad9(1)),[c,u1]=await Promise.all([tx.get(cr),tx.get(um)]);
   const dono=ehAdmin(auth)&&!u1.exists;let id,n=c.exists?c.data().n:1;
   if(dono)id=pad9(1);else{n=Math.max(n,1)+1;id=pad9(n)}
   const p={id,uid,email:auth.email,nome:null,nomeLower:null,idade:null,configurado:false,moedas:dono?1e9:0,diamantes:dono?1e9:0,mascaras:[],ms:null,grupo:null,inicioPartida:null,criado:agora()};
   if(!dono)tx.set(cr,{n});else if(!c.exists)tx.set(cr,{n:1});
   tx.set(db.collection('ids').doc(id),{uid});tx.set(ref,p);
   return vista(p,auth);
  });
 }
 function validaNome(nome,auth){
  nome=String(nome||'').trim();
  if(!/^[A-Za-z0-9_]{3,16}$/.test(nome))NEG('invalid-argument','Nome: 3 a 16 caracteres, só letras, números e _ (sem espaço nem acento).');
  if(RESERVADOS.includes(nome.toLowerCase())&&!ehAdmin(auth))NEG('invalid-argument','Esse nome é reservado.');
  return nome;
 }
 async function configurarPerfil(auth,d){
  const uid=exigeConta(auth);d=d||{};const nome=validaNome(d.nome,auth),idade=Number(d.idade);
  if(!Number.isInteger(idade)||idade<13||idade>120)NEG('invalid-argument','Idade inválida (mínimo 13 anos).');
  return db.runTransaction(async tx=>{
   const ref=J(uid),s=await tx.get(ref);if(!s.exists)NEG('failed-precondition','Perfil não encontrado.');
   const p=s.data();if(p.configurado)NEG('failed-precondition','O nome já foi escolhido e não pode ser alterado.');
   const nr=db.collection('nomes').doc(nome.toLowerCase()),n=await tx.get(nr);if(n.exists)NEG('already-exists','Esse nome já está em uso.');
   tx.set(nr,{uid});tx.update(ref,{nome,nomeLower:nome.toLowerCase(),idade,configurado:true});
   return vista(Object.assign({},p,{nome,idade,configurado:true}),auth);
  });
 }
 async function meu(tx,uid){const s=await tx.get(J(uid));if(!s.exists)NEG('failed-precondition','Perfil não encontrado.');const p=s.data();if(!p.configurado)NEG('failed-precondition','Complete seu perfil primeiro.');return p}

 // ---------- caixas (sorteio no servidor) ----------
 function sorteia(caixa){
  let x=rndInt(10000),r=null;for(const q of D.raridades){if(x<q.p){r=q;break}x-=q.p}
  const L=caixa.itens[r.id];return{raridade:r.id,item:L[rndInt(L.length)]};
 }
 async function abrirCaixa(auth,d){
  const uid=exigeConta(auth);d=d||{};const cx=D.caixas[d.caixa];if(!cx)NEG('invalid-argument','Caixa inexistente.');
  const via=d.via;if(via!=='moedas'&&via!=='diamantes')NEG('invalid-argument','Forma de pagamento inválida.');
  const preco=cx.preco[via];
  return db.runTransaction(async tx=>{
   const ref=J(uid),p=await meu(tx,uid);
   if((p[via]|0)<preco)NEG('failed-precondition','Saldo insuficiente.');
   const r=sorteia(cx),tem=(p.mascaras||[]).includes(r.item),nova=!tem;
   const up={[via]:(p[via]|0)-preco};if(nova)up.mascaras=(p.mascaras||[]).concat(r.item);
   tx.update(ref,up);
   tx.set(db.collection('jogadores/'+uid+'/historico').doc(),{item:r.item,raridade:r.raridade,nova,via,preco,caixa:d.caixa,em:agora()});
   const novo=Object.assign({},p,up);
   return{resultado:{item:r.item,nome:D.mascaras[r.item],raridade:r.raridade,nova},perfil:vista(novo,auth)};
  });
 }
 async function historico(auth){
  const uid=exigeConta(auth);const s=await db.collection('jogadores/'+uid+'/historico').get();
  return s.docs.map(x=>x.data()).sort((a,b)=>b.em-a.em).slice(0,100);
 }

 // ---------- administrador (só a conta do dono; valida o token no servidor) ----------
 async function adminAjustar(auth,d){
  const uid=exigeConta(auth);if(!ehAdmin(auth))NEG('permission-denied','Sem permissão.');d=d||{};
  return db.runTransaction(async tx=>{
   const ref=J(uid),s=await tx.get(ref);if(!s.exists)NEG('failed-precondition','Perfil não encontrado.');const p=s.data(),up={};
   if(d.acao==='moedas'||d.acao==='diamantes'){const n=Number(d.n);if(!Number.isInteger(n)||Math.abs(n)>1e9)NEG('invalid-argument','Quantidade inválida.');up[d.acao]=Math.max(0,(p[d.acao]|0)+n)}
   else if(d.acao==='mascara'||d.acao==='tirarMascara'){if(!D.mascaras[d.id])NEG('invalid-argument','Máscara inexistente.');const L=(p.mascaras||[]).filter(x=>x!==d.id);up.mascaras=d.acao==='mascara'?L.concat(d.id):L}
   else NEG('invalid-argument','Ação inválida.');
   tx.update(ref,up);tx.set(db.collection('admin_log').doc(),{uid,acao:d.acao,n:d.n||null,id:d.id||null,em:agora()});
   return vista(Object.assign({},p,up),auth);
  });
 }

 // ---------- amigos ----------
 async function porIdPublico(tx,id){const s=await tx.get(db.collection('ids').doc(pad9(+id)));return s.exists?s.data().uid:null}
 const idValido=id=>/^\d{1,9}$/.test(String(id||''));
 async function limite(uid,max,janelaMs){   // limite simples de chamadas por minuto (anti-varredura)
  return db.runTransaction(async tx=>{const ref=J(uid),s=await tx.get(ref),p=s.data()||{},t=agora(),rl=p.rl&&t-p.rl.t<janelaMs?p.rl:{t,n:0};
   if(rl.n>=max)NEG('resource-exhausted','Muitas tentativas. Aguarde um minuto.');tx.update(ref,{rl:{t:rl.t,n:rl.n+1}})});
 }
 async function buscar(auth,d){
  const uid=exigeConta(auth);const q=String((d&&d.q)||'').trim();if(!q||q.length>16)NEG('invalid-argument','Digite um nome ou ID.');
  await limite(uid,20,60000);
  let alvo=null;
  if(/^\d{1,9}$/.test(q)){const s=await db.collection('ids').doc(pad9(+q)).get();alvo=s.exists?s.data().uid:null}
  else{const s=await db.collection('nomes').doc(q.toLowerCase()).get();alvo=s.exists?s.data().uid:null}
  if(!alvo)return null;const p=(await J(alvo).get()).data();if(!p||!p.configurado)return null;
  return{id:p.id,nome:p.nome,eu:alvo===uid};   // só ID público e nome: nunca uid nem e-mail
 }
 async function pedirAmizade(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.id))NEG('invalid-argument','ID inválido.');await limite(uid,20,60000);
  return db.runTransaction(async tx=>{
   const eu=await meu(tx,uid),alvo=await porIdPublico(tx,d.id);if(!alvo)NEG('not-found','Jogador não encontrado.');if(alvo===uid)NEG('invalid-argument','Você não pode adicionar a si mesmo.');
   const [ja,rev,ex,al]=await Promise.all([tx.get(sub(uid,'amigos',alvo)),tx.get(sub(uid,'pedidos',alvo)),tx.get(sub(alvo,'pedidos',uid)),tx.get(J(alvo))]);
   if(!al.exists||!al.data().configurado)NEG('not-found','Jogador não encontrado.');
   if(ja.exists)NEG('already-exists','Vocês já são amigos.');if(rev.exists)NEG('failed-precondition','Esse jogador já enviou um pedido para você: aceite no correio.');if(ex.exists)NEG('already-exists','Pedido já enviado.');
   tx.set(sub(alvo,'pedidos',uid),{id:eu.id,nome:eu.nome,em:agora()});return{ok:true};
  });
 }
 async function responderPedido(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.id))NEG('invalid-argument','ID inválido.');
  return db.runTransaction(async tx=>{
   const eu=await meu(tx,uid),de=await porIdPublico(tx,d.id);if(!de)NEG('not-found','Pedido não encontrado.');
   const [pd,quem,n1]=await Promise.all([tx.get(sub(uid,'pedidos',de)),tx.get(J(de)),db.collection('jogadores/'+uid+'/amigos').get()]);
   if(!pd.exists)NEG('not-found','Pedido não encontrado.');
   if(d.aceitar){if(n1.docs.length>=MAX_AMIGOS)NEG('failed-precondition','Lista de amigos cheia.');const o=quem.data();
    tx.set(sub(uid,'amigos',de),{id:o.id,nome:o.nome,desde:agora()});tx.set(sub(de,'amigos',uid),{id:eu.id,nome:eu.nome,desde:agora()})}
   tx.delete(sub(uid,'pedidos',de));return{ok:true};
  });
 }
 async function removerAmigo(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.id))NEG('invalid-argument','ID inválido.');
  return db.runTransaction(async tx=>{const o=await porIdPublico(tx,d.id);if(!o)NEG('not-found','Jogador não encontrado.');tx.delete(sub(uid,'amigos',o));tx.delete(sub(o,'amigos',uid));return{ok:true}});
 }

 // ---------- grupos (até 4 jogadores contando o líder; só convites, SEM entrar em mapa) ----------
 const G=u=>db.collection('grupos').doc(u);
 const pendentes=g=>Object.values(g.convites||{}).filter(c=>c.estado==='pendente').length;
 async function convidarGrupo(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.id))NEG('invalid-argument','ID inválido.');
  return db.runTransaction(async tx=>{
   const eu=await meu(tx,uid),alvo=await porIdPublico(tx,d.id);if(!alvo)NEG('not-found','Jogador não encontrado.');if(alvo===uid)NEG('invalid-argument','Você já está no grupo.');
   if(eu.grupo&&eu.grupo!==uid)NEG('permission-denied','Só o líder do grupo pode convidar.');
   const [gs,amigo,ja,al]=await Promise.all([tx.get(G(uid)),tx.get(sub(uid,'amigos',alvo)),tx.get(sub(alvo,'convites',uid)),tx.get(J(alvo))]);
   if(!amigo.exists)NEG('permission-denied','Só é possível convidar amigos.');
   const g=gs.exists?gs.data():{lider:uid,membros:[{uid,id:eu.id,nome:eu.nome}],convites:{}};
   if(g.membros.some(m=>m.uid===alvo))NEG('already-exists','Esse jogador já está no grupo.');
   if(ja.exists||(g.convites[alvo]&&g.convites[alvo].estado==='pendente'))NEG('already-exists','Convite já enviado.');
   if(g.membros.length+pendentes(g)>=MAX_GRUPO)NEG('failed-precondition','Grupo cheio: máximo de 4 jogadores (você + 3 convidados).');
   const a=al.data();g.convites[alvo]={id:a.id,nome:a.nome,estado:'pendente',em:agora()};
   tx.set(G(uid),g);if(!eu.grupo)tx.update(J(uid),{grupo:uid});
   tx.set(sub(alvo,'convites',uid),{id:eu.id,nome:eu.nome,em:agora()});return{ok:true};
  });
 }
 async function cancelarConvite(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.id))NEG('invalid-argument','ID inválido.');
  return db.runTransaction(async tx=>{const alvo=await porIdPublico(tx,d.id);if(!alvo)NEG('not-found','Jogador não encontrado.');const gs=await tx.get(G(uid));
   if(!gs.exists)NEG('not-found','Você não tem grupo.');const g=gs.data();if(!g.convites[alvo]||g.convites[alvo].estado!=='pendente')NEG('not-found','Convite não encontrado.');
   delete g.convites[alvo];tx.set(G(uid),g);tx.delete(sub(alvo,'convites',uid));return{ok:true}});
 }
 async function responderConvite(auth,d){
  const uid=exigeConta(auth);if(!idValido(d&&d.lider))NEG('invalid-argument','ID inválido.');
  return db.runTransaction(async tx=>{
   const eu=await meu(tx,uid),lid=await porIdPublico(tx,d.lider);if(!lid)NEG('not-found','Convite não encontrado.');
   const [cv,gs]=await Promise.all([tx.get(sub(uid,'convites',lid)),tx.get(G(lid))]);if(!cv.exists)NEG('not-found','Convite não encontrado.');
   const g=gs.exists?gs.data():null;
   if(d.aceitar){
    if(!g||!g.convites[uid])NEG('failed-precondition','Esse grupo não existe mais.');
    if(eu.grupo)NEG('failed-precondition','Você já está em um grupo. Saia dele antes.');
    if(g.membros.length>=MAX_GRUPO)NEG('failed-precondition','O grupo já está cheio (4 jogadores).');
    g.membros.push({uid,id:eu.id,nome:eu.nome});g.convites[uid].estado='aceito';tx.set(G(lid),g);tx.update(J(uid),{grupo:lid});
   }else if(g&&g.convites[uid]){g.convites[uid].estado='recusado';tx.set(G(lid),g)}
   tx.delete(sub(uid,'convites',lid));return{ok:true};
  });
 }
 async function sairGrupo(auth){
  const uid=exigeConta(auth);
  return db.runTransaction(async tx=>{
   const eu=await meu(tx,uid);if(!eu.grupo)return{ok:true};const lid=eu.grupo,gs=await tx.get(G(lid));
   if(!gs.exists){tx.update(J(uid),{grupo:null});return{ok:true}}
   const g=gs.data();
   if(lid===uid){   // líder sai = grupo desfeito (todos liberados e convites pendentes apagados)
    for(const m of g.membros)if(m.uid!==uid)tx.update(J(m.uid),{grupo:null});
    for(const k in g.convites)if(g.convites[k].estado==='pendente')tx.delete(sub(k,'convites',uid));
    tx.delete(G(uid));tx.update(J(uid),{grupo:null});
   }else{g.membros=g.membros.filter(m=>m.uid!==uid);if(g.convites[uid])g.convites[uid].estado='saiu';tx.set(G(lid),g);tx.update(J(uid),{grupo:null})}
   return{ok:true};
  });
 }

 // ---------- visão social (amigos, pedidos, convites, grupo): só o que o próprio jogador pode ver ----------
 async function social(auth){
  const uid=exigeConta(auth);const eu=(await J(uid).get()).data();if(!eu)NEG('failed-precondition','Perfil não encontrado.');
  const l=async c=>(await db.collection('jogadores/'+uid+'/'+c).get()).docs.map(d=>d.data());
  const [amigos,pedidos,convites]=await Promise.all([l('amigos'),l('pedidos'),l('convites')]);
  let grupo=null;if(eu.grupo){const g=await G(eu.grupo).get();if(g.exists){const x=g.data();
   grupo={lider:x.lider===uid,membros:x.membros.map(m=>({id:m.id,nome:m.nome})),convites:x.lider===uid?Object.values(x.convites).map(c=>({id:c.id,nome:c.nome,estado:c.estado})):[],vagas:MAX_GRUPO-x.membros.length}}}
  const strip=a=>a.map(x=>({id:x.id,nome:x.nome}));
  return{amigos:strip(amigos).sort((a,b)=>a.nome.localeCompare(b.nome)),pedidos:strip(pedidos),convites:strip(convites),grupo};
 }

 // ---------- missões (relógio, ciclos, progresso e resgate no servidor) ----------
 const MS=D.missoes,CICLOS=['diaria','semanal','mensal'],MIN_PARTIDA=60;
 const BR=t=>new Date(t-3*3600e3);   // horário de Brasília (UTC-3, sem horário de verão); usa getUTC*
 const pad=n=>String(n).padStart(2,'0');
 function chave(c,t){const d=BR(t);
  if(c==='diaria')return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate());
  if(c==='mensal')return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1);
  const s=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-((d.getUTCDay()+6)%7)));return'S'+s.getUTCFullYear()+'-'+pad(s.getUTCMonth()+1)+'-'+pad(s.getUTCDate())}
 function fim(c,t){const d=BR(t);let u;
  if(c==='diaria')u=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1);
  else if(c==='mensal')u=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);
  else u=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+(7-((d.getUTCDay()+6)%7)));
  return u+3*3600e3}
 const zera=()=>({kills:0,hs:0,dano:0,seg:0,partidas:0,melhor:0,m5:0,m3:0,armas:[]});
 const achar=(c,id)=>{for(const n of MS.niveis){const m=MS.dados[c][n].find(x=>x.id===id);if(m)return m}return null};
 function ciclos(ms,t){ms=ms||{};let mud=!ms.v;ms.v=1;
  for(const c of CICLOS){const k=chave(c,t),o=ms[c];if(!o||o.k!==k||!Object.values(o.ids).every(i=>achar(c,i))){const ids={};for(const n of MS.niveis){const L=MS.dados[c][n];ids[n]=L[rndInt(L.length)].id}ms[c]={k,ids,p:zera(),c:{}};mud=true}}
  return{ms,mud};}
 const valor=(p,m)=>m==='min'?Math.floor(p.seg/60):m==='armas'?p.armas.length:(p[m]||0);
 function listaCiclo(ms,c){const s=ms[c];return MS.niveis.map(n=>{const m=achar(c,s.ids[n]);const q=m.q.map(x=>({m:x.m,n:x.n,v:Math.min(x.n,valor(s.p,x.m))}));
  const pronta=q.every(x=>x.v>=x.n);return{id:m.id,nivel:n,t:m.t,r:m.r,q,pronta,resgatada:!!s.c[m.id],pct:q.reduce((a,x)=>a+x.v/x.n,0)/q.length}})}
 function visaoMissoes(ms,t){const o={};for(const c of CICLOS)o[c]={lista:listaCiclo(ms,c),restante:Math.max(0,fim(c,t)-t)};return o}
 async function missoes(auth){
  const uid=exigeConta(auth);
  return db.runTransaction(async tx=>{const s=await tx.get(J(uid));if(!s.exists)NEG('failed-precondition','Perfil não encontrado.');const t=agora(),{ms,mud}=ciclos(s.data().ms,t);if(mud)tx.update(J(uid),{ms});return visaoMissoes(ms,t)});
 }
 const cap=(v,max)=>Math.max(0,Math.min(Math.floor(Number(v)||0),max));
 async function missaoInicio(auth){
  const uid=exigeConta(auth);
  return db.runTransaction(async tx=>{const p=await meu(tx,uid),t=agora(),{ms}=ciclos(p.ms,t);ms.tm=0;tx.update(J(uid),{ms,inicioPartida:t});return{ok:true}});
 }
 async function missaoTempo(auth,d){   // tempo em partida: nunca pode passar do tempo real desde o início da partida
  const uid=exigeConta(auth);
  return db.runTransaction(async tx=>{const p=await meu(tx,uid),t=agora();if(!p.inicioPartida)return{ok:false};
   const {ms}=ciclos(p.ms,t),real=(t-p.inicioPartida)/1000+3,seg=Math.min(cap(d&&d.seg,120),Math.max(0,real-(ms.tm||0)));
   ms.tm=(ms.tm||0)+seg;for(const c of CICLOS)ms[c].p.seg+=seg;tx.update(J(uid),{ms});return{ok:true,seg}});
 }
 async function missaoPartida(auth,d){   // fim da partida: validado contra o relógio do servidor
  const uid=exigeConta(auth);d=d||{};
  return db.runTransaction(async tx=>{const p=await meu(tx,uid),t=agora();if(!p.inicioPartida)return{ok:false};
   const {ms}=ciclos(p.ms,t),dur=(t-p.inicioPartida)/1000,kills=cap(d.kills,Math.ceil(dur/2)),hs=Math.min(cap(d.hs,kills),kills),dano=cap(d.dano,Math.floor(dur*300));
   const armas=Array.isArray(d.armas)?d.armas.filter(a=>typeof a==='string'&&/^[a-z0-9_-]{1,24}$/.test(a)).slice(0,10):[];
   const valida=dur>=MIN_PARTIDA;
   for(const c of CICLOS){const q=ms[c].p;q.kills+=kills;q.hs+=hs;q.dano+=dano;for(const a of armas)if(kills>0&&!q.armas.includes(a))q.armas.push(a);
    if(valida){q.partidas++;if(kills>q.melhor)q.melhor=kills;if(kills>=5)q.m5++;if(kills>=3)q.m3++}}
   delete ms.tm;tx.update(J(uid),{ms,inicioPartida:null});return{ok:true,contou:valida}});
 }
 async function resgatarMissao(auth,d){
  const uid=exigeConta(auth);d=d||{};if(!CICLOS.includes(d.ciclo))NEG('invalid-argument','Ciclo inválido.');
  return db.runTransaction(async tx=>{const p=await meu(tx,uid),t=agora(),{ms}=ciclos(p.ms,t);
   const m=listaCiclo(ms,d.ciclo).find(x=>x.id===d.id);if(!m)NEG('not-found','Missão não está ativa.');if(m.resgatada)NEG('failed-precondition','Recompensa já resgatada.');if(!m.pronta)NEG('failed-precondition','Missão ainda não cumprida.');
   ms[d.ciclo].c[m.id]=true;const moedas=(p.moedas|0)+m.r;tx.update(J(uid),{ms,moedas});
   return{ganhou:m.r,perfil:vista(Object.assign({},p,{moedas}),auth),missoes:visaoMissoes(ms,t)}});
 }

 return{entrar,configurarPerfil,abrirCaixa,historico,adminAjustar,buscar,pedirAmizade,responderPedido,removerAmigo,convidarGrupo,cancelarConvite,responderConvite,sairGrupo,social,
  missoes,missaoInicio,missaoTempo,missaoPartida,resgatarMissao,_t:{chave,fim,ehAdmin,sorteia}};
}
module.exports={criar,Erro};
