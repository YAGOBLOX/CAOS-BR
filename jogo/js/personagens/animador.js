/* CAOS BR FPS · ANIMADOR: toca no boneco (humanoid) as animações do Mixamo (13 FBX com rifle), já convertidas para modelos/animacoes/rifle.json.
   COMO FUNCIONA
   - tools: jogo/ferramentas/fbx_para_json.py lê os FBX e grava, por quadro (30 fps), a rotação em MUNDO de 11 peças do boneco (quadril, tronco, cabeça,
     2 coxas, 2 canelas, 2 braços, 2 antebraços), já redirecionada do esqueleto Mixamo (T-pose) para o do boneco (frente +x, cima +y, esquerda -z).
     Redirecionamento = só rotações; os tamanhos do boneco são mantidos, então os ossos apontam EXATAMENTE para onde apontam no original.
   - Aqui: amostra o clipe, mistura (crossfade) com o anterior, calcula as posições das articulações, apoia o corpo no chão (o ponto mais baixo do boneco
     — pé, joelho, peito, mão... — encosta no chão; o pulo vem da altura dos pés do original) e põe a ARMA na mão: direção = da mão direita para a esquerda,
     "cima" = o da mão direita do original.
   - O poseN (animacoes.js) continua intacto: lobby e jogo seguem usando ele. O animador só assume o boneco quando alguém chama ctrl.atualizar() e devolve
     tudo ao poseN com ctrl.liberar().
   API
     CAOS.anim.carregar()  → Promise (baixa o JSON uma vez)            CAOS.anim.clipes[id] = {nome,n,dur,loop,lobby,grupo,vel,desloc,...}
     const c=CAOS.anim.criar(m)   (m = humanoid())
     c.tocar(id,{rate,fade,hold,pausa,rev,acao,libera,fim})   toca um clipe (mistura com o atual). acao:1 = o "cérebro" espera ele acabar; hold:1 = congela no fim
                      (e o cérebro continua esperando); libera:1 = congela no fim e devolve o cérebro (ex.: ficar de joelhos).
     c.guiar(vel,correndo,postura)   cérebro de movimento (parado/andar/correr + ajoelhar/deitar + mira); chame todo quadro
     c.fazer('atirar'|'recarregar'|'sacar'|'pular'|'dano'|'morrer'|'reviver')   ação do jogo → o clipe certo para a situação (tabela no README)
     c.atualizar(dt,e,a)   avança, posiciona m e devolve {dx,dz} = deslocamento de raiz (unidades do mundo) dos clipes que andam (pular, morrer...)
     c.liberar()           devolve o boneco ao poseN
   Para o LOBBY: clipes com lobby:1 (parado, baixar_arma, sacar, atirar, recarregar) andam no lugar, sem deslocamento: use c.tocar('parado') etc.
   Unidades: "boneco" = antes do .8 do m.g (poseN usa m.g.scale=.8). */
(function(){
 const A=CAOS.anim={clipes:null,dados:null,pronto:null,erro:null,FPS:30};
 const PAR=[-1,0,1,0,3,0,5,1,7,1,9];                                   // pai de cada peça (ordem: hp ts hd L1t L1k L2t L2k A1s A1el A2s A2el)
 const OFF=[[0,0,0],[0,0,0],[0,31,0],[0,0,-4.4],[0,-17,0],[0,0,4.4],[0,-17,0],[0,21,-9.2],[0,-12,0],[0,21,9.2],[0,-12,0]];   // posição de cada peça no pai (igual a humanoid())
 // pontos de contato com o chão: [peça, [x,y,z] local, raio]. O mais baixo de todos encosta no chão.
 const CT=[];const ct=(s,p,r)=>CT.push([s,p,r]);
 for(const k of[4,6]){for(const x of[10,-4.4])for(const z of[-4,4])ct(k,[x,-17.7,z],0);ct(k,[0,0,0],4.4);ct(k,[0,-8.5,0],4)}   // sola da bota, joelho, canela
 ct(3,[0,-8.5,0],4.7);ct(5,[0,-8.5,0],4.7);ct(0,[0,-1,0],6);ct(0,[0,-1,-6],5);ct(0,[0,-1,6],5);                          // coxas e pélvis
 ct(1,[0,3,0],9);ct(1,[0,12,0],9);ct(1,[0,19,0],8);ct(1,[-6.8,5,-2.5],2.6);ct(1,[-6.8,29,-2.5],2.6);ct(2,[0,0,0],5.5);   // tronco, mochila, cabeça
 for(const k of[7,9]){ct(k,[0,0,0],4.2);ct(k,[0,-6,0],3)}for(const k of[8,10]){ct(k,[0,0,0],2.5);ct(k,[0,-13.4,0],3)}      // ombros, braços, cotovelos, luvas
 // ---- matemática: quaternião [x,y,z,w], vetor [x,y,z] ----
 const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
 const qi=q=>[-q[0],-q[1],-q[2],q[3]];
 const qr=(q,v)=>{const tx=2*(q[1]*v[2]-q[2]*v[1]),ty=2*(q[2]*v[0]-q[0]*v[2]),tz=2*(q[0]*v[1]-q[1]*v[0]);
  return[v[0]+q[3]*tx+q[1]*tz-q[2]*ty,v[1]+q[3]*ty+q[2]*tx-q[0]*tz,v[2]+q[3]*tz+q[0]*ty-q[1]*tx]};
 const nl=(a,b,w)=>{let s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1;const r=[a[0]+(s*b[0]-a[0])*w,a[1]+(s*b[1]-a[1])*w,a[2]+(s*b[2]-a[2])*w,a[3]+(s*b[3]-a[3])*w],l=Math.hypot(r[0],r[1],r[2],r[3])||1;return[r[0]/l,r[1]/l,r[2]/l,r[3]/l]};
 const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],sc=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
 const nrm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const qBase=(x,y,z)=>{const m00=x[0],m10=x[1],m20=x[2],m01=y[0],m11=y[1],m21=y[2],m02=z[0],m12=z[1],m22=z[2],t=m00+m11+m22;let q;
  if(t>0){const s=Math.sqrt(t+1)*2;q=[(m21-m12)/s,(m02-m20)/s,(m10-m01)/s,.25*s]}
  else if(m00>m11&&m00>m22){const s=Math.sqrt(1+m00-m11-m22)*2;q=[.25*s,(m01+m10)/s,(m02+m20)/s,(m21-m12)/s]}
  else if(m11>m22){const s=Math.sqrt(1+m11-m00-m22)*2;q=[(m01+m10)/s,.25*s,(m12+m21)/s,(m02-m20)/s]}
  else{const s=Math.sqrt(1+m22-m00-m11)*2;q=[(m02+m20)/s,(m12+m21)/s,.25*s,(m10-m01)/s]}return q};
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 // ---- dados ----
 function b64(s){if(typeof atob==='function'){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}return new Uint8Array(Buffer.from(s,'base64'))}
 A.carregarDados=function(j){   // j = objeto do rifle.json
  A.dados=j;A.FPS=j.fps;const st=j.stride,k=j.escala,out={};
  for(const id in j.clipes){const c=j.clipes[id],u=b64(c.d),i16=new Int16Array(u.buffer,u.byteOffset,u.byteLength>>1),n=c.n,f=new Float32Array(n*st);
   for(let i=0;i<f.length;i++)f[i]=i16[i]/32767;
   const o=Object.assign({id,f,st},c);delete o.d;
   for(let i=0;i<n;i++){const b=i*st;f[b+44]*=k;f[b+45]*=k;f[b+46]*=k}   // deslocamento x,z e altura no ar voltam à unidade do boneco
   out[id]=o}
  A.clipes=out;return out};
 A.carregar=function(){
  if(A.pronto)return A.pronto;
  A.pronto=fetch('modelos/animacoes/rifle.json?v='+CAOS.ver).then(r=>{if(!r.ok)throw new Error('rifle.json '+r.status);return r.json()}).then(A.carregarDados).catch(e=>{A.erro=e;A.pronto=null;console.warn('animador: não carregou as animações; o boneco segue com o poseN',e);throw e});
  return A.pronto};
 // amostra um clipe no tempo t (s) → pose {q:[11 quats mundo], ox,oz, air, gu}
 function amostra(c,t){
  const n=c.n,f=t*A.FPS;let i0=Math.floor(f),fr=f-i0,i1;
  if(c.loop){i0=((i0%n)+n)%n;i1=(i0+1)%n}else{if(i0>=n-1){i0=i1=n-1;fr=0}else if(i0<0){i0=i1=0;fr=0}else i1=i0+1}
  const F=c.f,s=c.st,a=i0*s,b=i1*s,q=[];
  for(let p=0;p<11;p++){const o=p*4;q.push(nl([F[a+o],F[a+o+1],F[a+o+2],F[a+o+3]],[F[b+o],F[b+o+1],F[b+o+2],F[b+o+3]],fr))}
  const L=k=>F[a+k]+(F[b+k]-F[a+k])*fr;
  return{q,ox:L(44),oz:L(45),air:L(46),gu:[L(47),L(48),L(49)]};
 }
 const mistura=(p,q,w)=>({q:p.q.map((x,i)=>nl(x,q.q[i],w)),ox:p.ox+(q.ox-p.ox)*w,oz:p.oz+(q.oz-p.oz)*w,air:p.air+(q.air-p.air)*w,gu:[0,1,2].map(i=>p.gu[i]+(q.gu[i]-p.gu[i])*w)});
 // posições (espaço g, sem escala) das 11 peças + contato com o chão. ox,oz = deslocamento do quadril; devolve também a altura do quadril (hy).
 function resolve(pose,ox,oz){
  const W=pose.q,P=[[ox,0,oz]];
  for(let i=1;i<11;i++)P.push(add(P[PAR[i]],qr(W[PAR[i]],OFF[i])));
  let mn=1e9;for(const[s,p,r]of CT){const y=P[s][1]+qr(W[s],p)[1]-r;if(y<mn)mn=y}
  const hy=-mn+pose.air;for(const p of P)p[1]+=hy;
  return{P,W,hy};
 }
 A._resolve=resolve;A._amostra=amostra;
 // ---- controlador de um boneco ----
 A.criar=function(m){
  const C={m,ativo:false,cur:null,prev:null,fade:1,fadeDur:.2,acao:false,p:0,hy:0,t:0,vel:0,corre:0,morto:false,mira:false,tTiro:-9,fogoAte:-9,msg:''};
  const parts=()=>[m.hp,m.ts,m.hd,m.L1.t,m.L1.k,m.L2.t,m.L2.k,m.A1,m.A1.el,m.A2,m.A2.el];
  const novo=(id,o)=>{const c=A.clipes[id];return{id,c,t:o.rev?c.dur:(o.t0||0),rate:o.rate==null?1:o.rate,loop:o.loop==null?!!c.loop:!!o.loop,parar:false,hold:!!o.hold,pausa:!!o.pausa,fim:o.fim||null,
   raiz:o.raiz==null?!c.loop:!!o.raiz,acao:!!o.acao,libera:!!o.libera,fimOk:false,offT:null}};
  C.tocar=function(id,o){o=o||{};if(!A.clipes||!A.clipes[id])return false;
   const cu=C.cur;
   if(cu&&cu.id===id&&cu.loop&&!o.rev&&!cu.fimOk&&!o.reiniciar){if(o.rate!=null)cu.rate=o.rate;return true}   // mesmo clipe em laço: só ajusta a velocidade
   if(cu){C.prev=cu;C.fade=0;C.fadeDur=o.fade==null?.2:o.fade}
   C.cur=novo(id,o);C.acao=!!o.acao;if(o.morto)C.morto=true;
   if(C.cur.raiz){const q=amostra(C.cur.c,C.cur.t);C.cur.offT=[q.ox,q.oz]}   // ponto de partida do deslocamento de raiz (não perde o primeiro trecho)
   return true};
  // CÉREBRO DE MOVIMENTO (chame todo quadro): escolhe o clipe pela situação. postura: 0 em pé · 1 ajoelhado · 2 deitado.
  //   em pé: parado → andar → correr (a velocidade do clipe acompanha a do corpo) · ajoelhado: segura a pose · deitado: segura a pose e,
  //   enquanto se atira, repete o clipe de tiro deitado · mirando (depois de atirar, parado): segura a mira e, sem atirar por 1,8 s, baixa a arma.
  C.guiar=function(vel,corre,postura){
   C.vel=vel;C.corre=corre;
   if(!A.clipes||C.acao||C.morto)return;
   if(postura!==C.p){const ant=C.p;C.p=postura;C.mira=false;
    if(postura===1){C.tocar('agachar',{hold:1,acao:1,libera:1,fade:.15});return}
    if(postura===2){C.tocar('deitado_atirar',{pausa:1,fade:.5});return}
    if(ant===1){C.tocar('agachar',{rev:1,rate:-1,acao:1,fade:.1});return}   // levantar = "ficar de joelhos" ao contrário
   }
   if(postura===1)return;
   if(postura===2){   // deitado: não há clipe de andar; a pose fica e o tiro repete o clipe até terminar o ciclo
    if(!C.cur||C.cur.id!=='deitado_atirar')C.tocar('deitado_atirar',{pausa:1,fade:.4});
    const c=C.cur;if(C.t<C.fogoAte){c.pausa=false;c.parar=false}else if(!c.pausa)c.parar=true;return}
   const L=A.clipes,cu=C.cur;
   if(C.mira){
    if(vel>=8)C.mira=false;   // se mexeu, a mira acaba (não há clipe de mirar andando)
    else if(C.t-C.tTiro>1.8){C.mira=false;C.tocar('baixar_arma',{acao:1,fade:.15});return}
    else{if(!(cu&&cu.id==='atirar'&&(cu.pausa||cu.fimOk)))C.tocar('atirar',{pausa:1,hold:1,fade:.15});return}}
   if(vel<8)C.tocar('parado');
   else if(corre)C.tocar('correr',{rate:Math.max(.5,Math.min(1.6,vel/(L.correr.vel||97)))});
   else C.tocar('andar',{rate:Math.max(.5,Math.min(1.5,vel/(L.andar.vel||96)))});
  };
  C.parou=()=>{C.acao=false;C.p=-1;C.tocar('parado',{fade:.3})};   // volta ao cérebro (reavalia a postura no próximo guiar)
  // AÇÕES: quando o jogo faz algo, pergunte ao cérebro qual animação cabe na situação. Devolve {ok,clip} ou {ok:false,motivo}.
  //   atirar    em pé parado → tiro + mira · deitado → tiro deitado (chame enquanto o botão estiver apertado) · ajoelhado/andando: sem clipe
  //   recarregar em pé parado → recarregar · deitado → recarregar deitado · ajoelhado/andando: sem clipe
  //   sacar     em pé parado → sacar a arma            pular  em pé (parado, andando ou correndo) → pular
  //   dano      ajoelhado → cair de costas (fica caído) · demais situações: sem clipe de impacto
  //   morrer    andando/correndo → morrer correndo · ajoelhado → cair de costas · parado/deitado: sem clipe
  //   reviver   volta ao normal. Ação em curso (pular, recarregar...) não é interrompida por outra, só por dano/morrer/reviver.
  C.fazer=function(acao){
   const L=A.clipes,no=(motivo)=>({ok:false,motivo});
   if(!L)return no('animações não carregadas');
   if(acao==='reviver'){C.morto=false;C.mira=false;C.p=-1;C.acao=false;C.tocar('parado',{fade:.4});return{ok:true,clip:'parado'}}
   if(C.morto)return no('personagem caído');
   const P=C.p,mov=C.vel>=8,go=(id,o)=>{o=Object.assign({acao:1},o||{});C.tocar(id,o);return{ok:true,clip:id}};
   if(acao==='dano'||acao==='morrer'){
    if(P===1)return go('cair_ajoelhado',{hold:1,fade:.1,reiniciar:1,morto:1});
    if(acao==='morrer'&&P===0&&mov)return go('morrer_correndo',{hold:1,fade:.15,morto:1});
    return no(acao==='dano'?'sem animação de impacto nesta situação':'sem animação de morte nesta situação');
   }
   if(C.acao)return no('ocupado');
   switch(acao){
    case 'atirar':
     if(P===2){C.fogoAte=C.t+.3;return{ok:true,clip:'deitado_atirar'}}
     if(P===1)return no('sem animação de tiro ajoelhado');
     if(mov)return no('sem animação de tiro em movimento');
     C.mira=true;C.tTiro=C.t;return go('atirar',{hold:1,libera:1,fade:.08});
    case 'recarregar':
     if(P===2)return go('deitado_recarregar',{fade:.2});
     if(P===1)return no('sem animação de recarga ajoelhado');
     if(mov)return no('sem animação de recarga em movimento');
     C.mira=false;return go('recarregar',{fade:.2});
    case 'sacar':
     if(P!==0||mov)return no('sacar só em pé e parado');
     C.mira=false;return go('sacar',{fade:.2});
    case 'pular':
     if(P!==0)return no('pular só em pé');
     C.mira=false;return go('pular',{fade:.25});
   }
   return no('ação desconhecida');
  };
  function avanca(x,dt){if(x.pausa||x.fimOk&&x.hold){return}
   x.t+=dt*x.rate;const d=x.c.dur;
   if(x.loop){const nt=x.t+dt*x.rate;if(x.parar&&nt>=d){x.t=0;x.pausa=true;x.parar=false}else x.t=((nt%d)+d)%d}
   else if(x.rate>=0&&x.t>=d){x.t=d;x.fimOk=true}else if(x.rate<0&&x.t<=0){x.t=0;x.fimOk=true}}
  C.atualizar=function(dt,e,a){
   if(!A.clipes||!C.cur)return null;
   C.ativo=true;C.t+=dt;const cu=C.cur;avanca(cu,dt);
   if(C.prev){avanca(C.prev,dt);C.fade+=dt/Math.max(.001,C.fadeDur);if(C.fade>=1)C.prev=null}
   let pose=amostra(cu.c,cu.t);
   if(C.prev)pose=mistura(amostra(C.prev.c,C.prev.t),pose,ease(C.fade));
   // deslocamento de raiz: clipes que andam (pular, morrer...) movem a ENTIDADE; nos de laço o balanço do quadril fica no corpo
   let rx=0,rz=0,ox=pose.ox,oz=pose.oz;
   if(cu.raiz){const o=amostra(cu.c,cu.t);if(cu.offT){rx=o.ox-cu.offT[0];rz=o.oz-cu.offT[1]}cu.offT=[o.ox,o.oz];ox=0;oz=0}
   const R=resolve(pose,ox,oz);C.hy=R.hy;
   // aplica no boneco
   const o=parts();
   m.g.position.set(e.x,e.z,e.y);m.g.scale.setScalar(.8);m.g.rotation.set(0,-a,0);
   m.hp.position.set(R.P[0][0],R.P[0][1],R.P[0][2]);
   for(let i=0;i<11;i++){const lq=PAR[i]<0?R.W[i]:qm(qi(R.W[PAR[i]]),R.W[i]);o[i].quaternion.set(lq[0],lq[1],lq[2],lq[3])}
   // arma: sai da mão direita, aponta para a mão esquerda; "cima" = o da mão direita no original
   const hand=i=>add(R.P[i],qr(R.W[i],[0,-13.4,0])),rh=hand(10),lh=hand(8),fw=nrm(sub(lh,rh));
   let up=sub(pose.gu,sc(fw,dot(pose.gu,fw)));up=Math.hypot(up[0],up[1],up[2])<1e-4?[0,1,0]:nrm(up);
   const zz=crs(fw,up),gq=qBase(fw,up,zz),gp=sub(rh,add(add(sc(fw,1),sc(up,.4)),sc(zz,1.2)));
   if(m.gn.parent!==m.g)m.g.add(m.gn);
   m.gn.position.set(gp[0],gp[1],gp[2]);m.gn.quaternion.set(gq[0],gq[1],gq[2],gq[3]);
   const wi=e.w;m.gn.gs.forEach((x,i)=>{if(x){x.visible=i===wi;if(i===wi&&x.userData.need)x.userData.need()}});
   for(const mt of m.M)mt.emissive.setHex(e.fl>0?0xffffff:0);
   // fim de um clipe (uma vez): chama fim(); se ele bloqueava o cérebro (acao): libera (libera:1, o clipe fica congelado), segura (hold:1) ou volta ao normal
   if(cu.fimOk&&!cu.fimDisp){cu.fimDisp=true;if(cu.fim)cu.fim();if(C.cur===cu&&cu.acao){if(cu.libera)C.acao=false;else if(!cu.hold)C.parou()}}
   return{dx:.8*(rx*Math.cos(a)-rz*Math.sin(a)),dz:.8*(rx*Math.sin(a)+rz*Math.cos(a))};
  };
  C.liberar=function(){   // devolve o boneco ao poseN: zera as rotações que o poseN não redefine e recoloca a arma no tronco
   if(!C.ativo)return;C.ativo=false;const o=parts();
   for(const p of o)p.rotation.set(0,0,0);m.hp.position.set(0,34,0);
   if(m.gn.parent!==m.ts)m.ts.add(m.gn);m.gn.rotation.set(0,0,0);
   m.A1.rotation.order='YXZ';m.A2.rotation.order='YXZ';
  };
  return C;
 };
})();
