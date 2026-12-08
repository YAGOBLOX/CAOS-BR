/* CAOS BR FPS · BOTS (v81). Parte 1 (pura, testável no node): navegação A* + cérebro (pensar). Parte 2 (three.js): corpo, animação, tiro, balão/queda, drops.
   COMPORTAMENTO: caem do balão (cada um pula numa hora e mira um drop); pegam drops (arma melhor, COLETE, GRANADA); vão para cima do jogador "igual loucos"; entram nas casas e sobem em
   degraus/caixas pulando (A* com arestas de pulo ≤ .8 m); desviam (strafe + pulos) e NÃO ficam parados atirando: atiram em rajadas curtas, quase sempre andando; com pouca vida (<35) fogem
   (preferem um colete). Quando não veem o jogador lutam entre si. O nível de dificuldade está nas constantes de DIF (precisão, dano, cadência, visão). */
(function(){
 const P=.25,SONDAS=[[0,0],[1,0],[-1,0],[0,1],[0,-1]],RC=.3;
 const DIF={dano:.55,cad:1.5,visao:95,erro:.05,erroD:.0014,vida:200,anda:2.3,corre:3.8};
 // ---------- navegação ----------
 const kk=(i,j)=>i*4096+j,I=x=>Math.round((x+400)/P),X=i=>i*P-400;
 const cache=new WeakMap();
 function passa(G,i,j){let m=cache.get(G);if(!m){m=new Map();cache.set(G,m)}if(m.size>400000)m.clear();const k=kk(i,j);let v=m.get(k);if(v!==undefined)return v;
  const x=X(i),z=X(j);v=1;if(!(G.altura(x,z)>-.12))v=0;else for(const q of SONDAS)if(G.bloq(x+q[0]*RC,z+q[1]*RC)){v=0;break}m.set(k,v);return v}
 // linha reta andável (amostra a cada .25 m, sem degrau grande)
 function reta(G,ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/P));let h0=G.altura(ax,az);
  for(let k=1;k<=n;k++){const x=ax+(bx-ax)*k/n,z=az+(bz-az)*k/n;if(!passa(G,I(x),I(z)))return false;const h=G.altura(x,z);if(Math.abs(h-h0)>.4)return false;h0=h}return true}
 function caminho(G,ax,az,bx,bz,opt){
  opt=opt||{};const cap=opt.cap||3200,si=I(ax),sj=I(az);let gi=I(bx),gj=I(bz);
  // objetivo bloqueado (dentro de móvel/parede): procura a célula livre mais próxima
  if(!passa(G,gi,gj)){let ach=false;for(let r=1;r<=12&&!ach;r++)for(let a=-r;a<=r&&!ach;a++)for(const[u,v]of[[a,-r],[a,r],[-r,a],[r,a]])if(passa(G,gi+u,gj+v)){gi+=u;gj+=v;ach=true;break}if(!ach)return null}
  if(!passa(G,si,sj)){let ach=false,s2=null;for(let r=1;r<=8&&!ach;r++)for(let a=-r;a<=r&&!ach;a++)for(const[u,v]of[[a,-r],[a,r],[-r,a],[r,a]])if(passa(G,si+u,sj+v)){s2=[si+u,sj+v];ach=true;break}if(!s2)return null;return caminho(G,X(s2[0]),X(s2[1]),bx,bz,opt)}
  const heap=[],g=new Map(),pai=new Map(),fechado=new Set(),H=(i,j)=>{const dx=Math.abs(i-gi),dz=Math.abs(j-gj);return(Math.max(dx,dz)+.41*Math.min(dx,dz))*P*1.25};
  const push=(f,i,j)=>{heap.push([f,i,j]);let n=heap.length-1;while(n>0){const p=(n-1)>>1;if(heap[p][0]<=heap[n][0])break;[heap[p],heap[n]]=[heap[n],heap[p]];n=p}};
  const pop=()=>{const t=heap[0],u=heap.pop();if(heap.length){heap[0]=u;let n=0;for(;;){let l=2*n+1,r=l+1,m=n;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===n)break;[heap[m],heap[n]]=[heap[n],heap[m]];n=m}}return t};
  g.set(kk(si,sj),0);push(H(si,sj),si,sj);let melhor=[si,sj],mH=H(si,sj),exp=0;const MARG=Math.round(30/P),i0=Math.min(si,gi)-MARG,i1=Math.max(si,gi)+MARG,j0=Math.min(sj,gj)-MARG,j1=Math.max(sj,gj)+MARG;
  while(heap.length&&exp<cap){const[,i,j]=pop(),k=kk(i,j);if(fechado.has(k))continue;fechado.add(k);exp++;
   if(i===gi&&j===gj){melhor=[i,j];break}
   const h=H(i,j);if(h<mH){mH=h;melhor=[i,j]}
   const x=X(i),z=X(j),hh=G.altura(x,z),gc=g.get(k);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const u=i+a,v=j+b;if(u<i0||u>i1||v<j0||v>j1)continue;const kn=kk(u,v);if(fechado.has(kn)||!passa(G,u,v))continue;
    if(a&&b&&(!passa(G,i+a,j)||!passa(G,i,j+b)))continue;
    const dh=G.altura(X(u),X(v))-hh,ad=Math.abs(dh);if(ad>.8)continue;
    const custo=gc+Math.hypot(a,b)*P*(1+ad*1.5)+(ad>.5?2:0),antigo=g.get(kn);if(antigo!==undefined&&antigo<=custo)continue;
    g.set(kn,custo);pai.set(kn,k);push(custo+H(u,v),u,v)}}
  // reconstrói e simplifica (puxa a corda: pula pontos enquanto a reta entre eles é andável)
  const cel=[];let k=kk(melhor[0],melhor[1]);const ks=kk(si,sj);cel.push([melhor[0],melhor[1]]);
  while(k!==ks&&pai.has(k)){k=pai.get(k);cel.push([Math.floor(k/4096),k%4096])}cel.reverse();
  const pts=cel.map(c=>({x:X(c[0]),z:X(c[1])})),out=[];let a=0;
  while(a<pts.length-1){let b=Math.min(pts.length-1,a+40);while(b>a+1&&!reta(G,pts[a].x,pts[a].z,pts[b].x,pts[b].z))b--;
   const A=pts[a],B=pts[b],dh=G.altura(B.x,B.z)-G.altura(A.x,A.z);out.push({x:B.x,z:B.z,pula:dh>.5&&b===a+1});a=b}
  out.completo=(melhor[0]===gi&&melhor[1]===gj);return out}
 // ---------- cérebro ----------
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const PONTO=(b,x,z)=>({x,z});
 // b: {c(corpo físico), hp, armor, arma(WP), mag, gran, ia}. ctx: {G,agora,inimigos:[{x,y,z,jog,ref}],drops,casas,jogador,raio,alcance}
 function pensar(b,ctx,dt){
  const G=ctx.G,c=b.c,A=b.ia||(b.ia={estado:'vagar',meta:null,cam:null,ci:0,tCam:0,tSen:Math.random()*.4,tDec:Math.random()*.4,tEst:0,alvo:null,dAl:1e9,vis:null,tVis:-99,ve:null,
   str:1,tStr:0,raj:false,tRaj:rnd(.2,1),parado:false,p0:{x:c.x,z:c.z},tP:0,trav:0,lado:0,tLado:0,tPulo:0,pedirCam:true,vaga:0});
  A.tCam+=dt;A.tSen-=dt;A.tDec-=dt;A.tStr-=dt;A.tRaj-=dt;A.tP+=dt;A.tLado-=dt;A.tPulo-=dt;A.tReta=(A.tReta||0)-dt;
  // --- sentir: o inimigo visível mais próximo (o jogador tem preferência) ---
  if(A.tSen<=0){A.tSen=.4;let best=null,bd=1e9;const cand=[];
   for(const e of ctx.inimigos){if(e.ref===b)continue;const dx=e.x-c.x,dz=e.z-c.z,d=Math.hypot(dx,dz);if(d>DIF.visao||Math.abs(e.y-c.y)>40)continue;cand.push({e,d:d-(e.jog?25:0),dx,dz,dd0:d})}
   cand.sort((p,q)=>p.d-q.d);   // só os 4 mais próximos gastam raio (com 20 jogadores isso era o maior custo do cérebro)
   for(let k=0;k<Math.min(4,cand.length);k++){const{e,dx,dz,dd0}=cand[k];
    const oy=c.y+1.5,ty=e.y+1.2,dd=Math.hypot(dd0,ty-oy)||1,r=ctx.raio(c.x,oy,c.z,dx/dd,(ty-oy)/dd,dz/dd,dd-.5);if(r.tipo==='mapa'||r.tipo==='agua')continue;
    if(cand[k].d<bd){bd=cand[k].d;best=e}}
   if(best){A.alvo=best;A.dAl=Math.hypot(best.x-c.x,best.z-c.z);A.tVis=ctx.agora;A.ve={x:best.x,z:best.z}}else{A.alvo=null;A.dAl=1e9}}
  const al=A.alvo;
  // --- decidir (a cada ~.4 s; estados têm duração mínima) ---
  if(A.tDec<=0){A.tDec=.4;const antigo=A.estado,fraco=b.hp<70;let est=antigo,meta=A.meta;
   const semArma=b.arma&&b.arma.fist,armaPerto=semArma&&ctx.drops&&ctx.drops.perto(c.x,c.z,160,d=>d.tipo==='arma');
   if(armaPerto&&!(al&&A.dAl<7)){est='loot';meta=PONTO(b,armaPerto.x,armaPerto.z);meta.drop=armaPerto}
   else if(fraco&&al&&A.dAl<70){est='fugir'}
   else if(al&&A.dAl<DIF.visao&&!fraco){est='atacar'}
   else{
    const dr=ctx.drops&&ctx.drops.perto(c.x,c.z,fraco?60:80,d=>b.quer(d));
    if(dr){est='loot';meta=PONTO(b,dr.x,dr.z);meta.drop=dr}
    else if(A.ve&&ctx.agora-A.tVis<7){est='cacar';meta=A.ve}
    else if(antigo!=='vagar'||!A.meta||Math.hypot(A.meta.x-c.x,A.meta.z-c.z)<2.5||A.tEst>14){est='vagar';meta=escolhe(b,ctx);A.tEst=0}}
   if(est==='fugir'&&(antigo!=='fugir'||A.tEst>2.5)){// ponto de fuga: o lado oposto ao inimigo (ou um colete próximo)
    const col=ctx.drops&&b.armor<=0&&ctx.drops.perto(c.x,c.z,45,d=>d.tipo==='colete');
    if(col){meta=PONTO(b,col.x,col.z);meta.drop=col}else{const a0=Math.atan2(c.z-al.z,c.x-al.x);meta=null;
     for(let t=0;t<8&&!meta;t++){const a=a0+rnd(-1.1,1.1),d=rnd(25,45),x=c.x+Math.cos(a)*d,z=c.z+Math.sin(a)*d;if(Math.abs(x)<300&&Math.abs(z)<300&&passa(G,I(x),I(z)))meta=PONTO(b,x,z)}
     if(!meta)meta=PONTO(b,c.x+Math.cos(a0)*20,c.z+Math.sin(a0)*20)}A.tEst=0}
   if(est!==antigo){A.estado=est;A.tEst=0;A.pedirCam=true;A.meta=meta}else if(meta&&meta!==A.meta){A.meta=meta;A.pedirCam=true}}
  A.tEst+=dt;
  // --- movimento ---
  let dx=0,dz=0,corre=true,pula=false,olhar=null,atira=null,granada=false;
  const seguir=(m,tmax)=>{
   if(A.pedirCam||!A.cam||A.tCam>tmax||(A.cam.alvo&&Math.hypot(A.cam.alvo.x-m.x,A.cam.alvo.z-m.z)>6)){
    if(ctx.podeCaminho()){A.cam=caminho(G,c.x,c.z,m.x,m.z)||[];A.cam.alvo={x:m.x,z:m.z};A.ci=0;A.tCam=0;A.pedirCam=false}}
   if(A.cam&&A.cam.length){
    while(A.ci<A.cam.length-1&&Math.hypot(A.cam[A.ci].x-c.x,A.cam[A.ci].z-c.z)<.8)A.ci++;
    // pula pontos já à vista
    while(A.ci<A.cam.length-1&&reta(G,c.x,c.z,A.cam[A.ci+1].x,A.cam[A.ci+1].z)&&Math.hypot(A.cam[A.ci+1].x-c.x,A.cam[A.ci+1].z-c.z)<14)A.ci++;
    const w=A.cam[A.ci],ex=w.x-c.x,ez=w.z-c.z,d=Math.hypot(ex,ez);
    if(d>.3){dx=ex/d;dz=ez/d}
    if(w.pula&&d<1.3&&c.chao)pula=true;
    if(A.ci>=A.cam.length-1&&d<1.2){if(Math.hypot(m.x-c.x,m.z-c.z)<2){dx=dz=0}else A.pedirCam=true}   // chegou (ou o caminho era parcial: calcula o resto)
   }else{const ex=m.x-c.x,ez=m.z-c.z,d=Math.hypot(ex,ez)||1;if(d>1.5){dx=ex/d;dz=ez/d}}
  };
  if(A.estado==='atacar'&&al){
   const ex=al.x-c.x,ez=al.z-c.z,d=Math.hypot(ex,ez)||1,ux=ex/d,uz=ez/d;olhar=Math.atan2(ez,ex);
   if(A.tStr<=0){A.tStr=rnd(.6,1.7);A.str=Math.random()<.5?1:-1}
   const soco=b.arma&&b.arma.fist;let ap=soco?1:d>16?1:d>8?.45:d<4.5?-.6:.1;   // vêm para cima igual loucos: de longe é corrida reta
   if(A.parado){ap=0}
   const sx=-uz*A.str,sz=ux*A.str,fs=A.parado?0:(d>16?.35:.8);
   dx=ux*ap+sx*fs;dz=uz*ap+sz*fs;corre=d>11&&!A.parado;
   // v88: obstáculo entre o bot e o alvo (pedra, parede, casa): em vez de correr reto na parede, contorna pelo caminho A*
   if(A.tReta<=0){A.tReta=.35;const L=Math.min(d,18);A.retaOk=d<3||reta(G,c.x,c.z,c.x+ux*L,c.z+uz*L)}
   if(!A.retaOk&&d>=3){const dx0=dx,dz0=dz;dx=dz=0;seguir({x:al.x,z:al.z},1.5);if(!(dx||dz)){dx=dx0;dz=dz0}else{corre=true}}
   if(A.tPulo<=0&&Math.random()<dt*.5&&d<45){pula=true;A.tPulo=rnd(1.5,3)}   // pulinhos para desviar
   // rajadas curtas: atira andando; às vezes (30%) para um instante para mirar, nunca o tempo todo
   const alc=soco?1.9:(ctx.alcance?ctx.alcance(b.arma):120)*.85;
   if(A.tRaj<=0){if(A.raj){A.raj=false;A.parado=false;A.tRaj=rnd(.6,1.7)}else{A.raj=true;A.parado=Math.random()<.3;A.tRaj=A.parado?rnd(.5,.9):rnd(.7,1.5)}}
   if((A.raj||soco)&&d<alc)atira=al;
   if(b.gran>0&&d>11&&d<34&&A.tLado<=0&&Math.random()<dt*.25){granada=true;A.tLado=3}
  }else if(A.meta){
   seguir(A.meta,A.estado==='cacar'?3:4.5);
   corre=A.estado!=='vagar'||Math.random()<.7;if(al&&A.estado==='fugir'){olhar=null}
   if(A.estado==='cacar'&&Math.hypot(A.meta.x-c.x,A.meta.z-c.z)<3)A.ve=null;
  }
  // --- desatolar (v88): tentou andar e quase não saiu do lugar. 1º pulo, 2º contorna de lado e recalcula, 3º recalcula pelo A* com outro destino, 4º+ vai para um ponto livre aleatório por perto
  if(A.tP>=.8){const mov=Math.hypot(c.x-A.p0.x,c.z-A.p0.z),quer=(dx||dz)&&!A.parado;
   if(quer&&mov<.25*A.tP*(corre?DIF.corre:DIF.anda)){A.trav++;
    if(A.trav===1)pula=true;
    else if(A.trav===2){A.lado=Math.random()<.5?1:-1;A.tLado=1.1;A.pedirCam=true;pula=true}
    else if(A.trav===3){A.lado=-A.lado||1;A.tLado=1.4;A.meta=escolhe(b,ctx);A.estado='vagar';A.cam=null;A.pedirCam=true}
    else{A.trav=0;let ok=null;for(let t=0;t<12&&!ok;t++){const an=Math.random()*6.283,r=rnd(6,18),x=c.x+Math.cos(an)*r,z=c.z+Math.sin(an)*r;if(passa(G,I(x),I(z))&&reta(G,c.x,c.z,x,z))ok={x,z}}
     A.meta=ok||escolhe(b,ctx);A.estado='vagar';A.tEst=0;A.cam=null;A.pedirCam=true;A.tDec=2.5;A.lado=Math.random()<.5?1:-1;A.tLado=1.2}}
   else A.trav=0;A.p0={x:c.x,z:c.z};A.tP=0}
  if(A.tLado>0&&A.lado&&A.estado!=='atacar'){const l=Math.hypot(dx,dz)||1;const nx=-dz/l*A.lado,nz=dx/l*A.lado;dx=dx*.4+nx;dz=dz*.4+nz}
  const l=Math.hypot(dx,dz);if(l>1){dx/=l;dz/=l}
  return{dx,dz,corre,pula,olhar,atira,granada,parado:l<.05}
 }
 // meta de passeio: o jogador (vão pra cima dele), uma casa (entram nas casas) ou um ponto de drop
 function escolhe(b,ctx){const u=Math.random();
  if(u<.5&&ctx.jogador&&Math.hypot(ctx.jogador.x-b.c.x,ctx.jogador.z-b.c.z)<260)return{x:ctx.jogador.x+rnd(-6,6),z:ctx.jogador.z+rnd(-6,6)};
  if(u<.75&&ctx.casas&&ctx.casas.length){const r=ctx.casas[Math.floor(Math.random()*ctx.casas.length)];return{x:(r[0]+r[2])/2,z:(r[1]+r[3])/2}}
  if(ctx.pontos&&ctx.pontos.length){const p=ctx.pontos[Math.floor(Math.random()*ctx.pontos.length)];return{x:p.x,z:p.z}}
  return{x:b.c.x+rnd(-40,40),z:b.c.z+rnd(-40,40)}}
 const API={DIF,passa,reta,caminho,pensar,escolhe};
 if(typeof CAOS!=='undefined')CAOS.botsIA=API;
 if(typeof module!=='undefined')module.exports=API;
})();
