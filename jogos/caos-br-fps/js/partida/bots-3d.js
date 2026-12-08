/* CAOS BR FPS · BOTS em 3D (v81): corpo (mesmo boneco Yago do jogador, sem roupas), animação, tiro, queda do balão, drops e morte. O cérebro está em bots.js (CAOS.botsIA).
   Cada bot é também um alvo de `cb.alvos` ({x,y(pés),z,r,hp,bot}): os tiros do jogador acertam pelo combate normal (missões contam). Os tiros dos bots usam o mesmo raio. */
(function(){
 const RANKB={m1911:1,remington870:3,m4a1:5};   // v85: o resto vale pelo preço (mais cara = melhor): 1 + preço/3000
  const RANK=new Proxy({},{get:(_,id)=>{if(RANKB[id])return RANKB[id];const w=WP.find(x=>x.id===id);return w?1+Math.floor(((w.pr||0)+(w.pg||0)*800)/3000):0}});
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,F=o.F,K=o.K,WP=o.WP,cb=o.cb,IA=CAOS.botsIA,DIF=IA.DIF,N=o.n||6,lista=[],tracos=[];
  const geo=new R.BoxGeometry(1,1,1),mt=new R.MeshBasicMaterial({color:0xff8a5a}),X=new R.Vector3(1,0,0),dir=new R.Vector3(),q=new R.Quaternion();
  const ARMAS=['m4a1','ak47','mp5','scar'],idxw=id=>WP.findIndex(w=>w.id===id),M=()=>CAOS.missoes;
  const fistI=WP.findIndex(w=>w.fist),fist=WP[fistI];
  // ---- roupas aleatórias (v81): sem repetir o mesmo conjunto; as peças são sorteadas em filas embaralhadas, então só se repetem depois de usar todas ----
  const emb=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const trajes=(()=>{const L=CAOS.ROUPAS||[],por={};for(const r of L)(por[r[0]]=por[r[0]]||[]).push(r[1]);
   const fila={};const prox=(sl,chance)=>{if(!por[sl]||!por[sl].length||Math.random()>chance)return'';if(!fila[sl]||!fila[sl].length)fila[sl]=emb(por[sl]);return fila[sl].pop()};
   const usados=new Set(),out=[];
   for(let i=0;i<N;i++){let t,k=0;do{t={camisas:prox('camisas',.88),calcas:prox('calcas',.88),calcados:prox('calcados',.88),mascaras:prox('mascaras',.8)};k++}while(usados.has(JSON.stringify(t))&&k<20);usados.add(JSON.stringify(t));out.push(t)}
   return out})();
  function criarBot(i){
   const alvo={x:0,y:-9999,z:0,r:.42,hp:DIF.vida,id:'bot'+i},c=F.novo(G,0,0);
   const b={i,m:null,wr:null,ctrl:null,c,alvo,estado:'balao',vivo:true,armor:0,gran:Math.random()<.35?1:0,arma:fist,mag:999,prox:0,recarga:0,vx:0,vz:0,adt:0,
    e:{x:0,y:0,z:0,hp:100,st:0,fl:0,w:fistI,vx:0,vy:0,vel:0,correndo:0,andando:0,a:Math.random()*6.28},lx:0,lz:0,pulaEm:.5+Math.random()*(o.bl?15:0),qs:null,pq:null,tMorto:0,tW:0,alvoL:null,
    quer(d){if(d.tipo==='colete')return b.armor<70;if(d.tipo==='granada')return b.gran<3;const w=WP[idxw(d.id)];return!!w&&(b.arma.fist||(RANK[d.id]||0)>(RANK[b.arma.id]||0))}};
   alvo.bot=b;b.hp=alvo.hp;cb.alvos.push(alvo);return b}
  // o corpo (boneco + animador + roupa) é criado aos poucos, 1 por vez (criar 20 de uma vez travava o início da partida)
  function criarCorpo(b){
   const m=humanoid(o.idxArmas);m.relax=1;m.rpOff=1;const wr=new R.Group();wr.scale.setScalar(K);wr.add(m.g);sc.add(wr);b.m=m;b.wr=wr;wr.visible=false;
   if(CAOS.anim)CAOS.anim.carregar().then(()=>{if(b.vivo&&!b.ctrl)b.ctrl=CAOS.anim.criar(m)}).catch(()=>{});
   try{if(CAOS.roupa){m.rpPrev=trajes[b.i];CAOS.roupa.aplicar(m)}}catch(err){}}
  const agir=(b,n)=>{if(b.ctrl)b.ctrl.fazer(n)};
  const ang=Math.PI*2/N;
  const fila=[];
  for(let i=0;i<N;i++){const b=criarBot(i);lista.push(b);fila.push(b);
   if(o.bl){const a=i*ang*.99+.3,r=o.bl.raioU*(.25+.5*((i*7)%5)/4);b.lx=Math.cos(a)*r;b.lz=Math.sin(a)*r;b.estado='balao'}
   else{const s=o.SPAWNS[(i+3)%o.SPAWNS.length];b.c=F.novo(G,s.x+(i%5)*2.5,s.z+Math.floor(i/5)*2.5);pousou(b)}}
  let tCria=0;const fr=new R.Frustum(),mx4=new R.Matrix4(),sph=new R.Sphere();let pcool=0,pode=0,frame=0;
  function pousou(b){b.estado='solo';b.alvo.y=b.c.y;b.c.vy=0;b.c.chao=true;if(b.pq){b.pq.mostrar(false,0,0,0);b.pq.dispose&&b.pq.dispose();b.pq=null}if(b.ctrl)b.ctrl.queda=0}
  // ---- dano / morte ----
  function dano(b,n,cab,por){if(!b.vivo||b.estado!=='solo'&&b.estado!=='queda'&&b.estado!=='balao')return;
   if(b.armor>0){const a=Math.min(b.armor,n*.6);b.armor-=a;n-=a}
   b.alvo.hp=Math.max(0,b.alvo.hp-n);b.hp=b.alvo.hp;b.tDano=performance.now()/1000;b.rg=0;
   if(b.hp>0){if(Math.random()<.4)agir(b,'dano');const A=b.ia;if(A&&por&&por.x!==undefined){A.ve={x:por.x,z:por.z};A.tVis=A.tVis<0?A.tVis:A.tVis}return}
   b.vivo=false;b.estado='morto';b.alvo.hp=0;agir(b,'morrer');if(b.pq)b.pq.mostrar(false,0,0,0);
   if(b.wr)b.wr.visible=true;
   o.drops&&b.c&&!b.arma.fist&&o.drops.soltar(b.c.x+.6,b.c.z,b.c.y,'arma',b.arma.id);
   if(o.drops&&b.armor>5)o.drops.soltar(b.c.x-.6,b.c.z,b.c.y,'colete');
   o.aoMorte&&o.aoMorte(b)}
  function explosao(p,quem){const RA=CAOS.granadas.RAIO;let acertou=0;
   for(const b of lista){if(!b.vivo||b.estado!=='solo')continue;const dx=b.c.x-p.x,dy=b.c.y+1-p.y,dz=b.c.z-p.z,d=Math.hypot(dx,dy,dz);if(d>RA)continue;
    const l=Math.max(d,.01),r=CAOS.combate.raio(G,[],p.x,p.y+.4,p.z,dx/l,dy/l,dz/l,d);if(r.tipo==='mapa')continue;
    const n=120*(1-d/RA),hp0=b.alvo.hp;dano(b,n,false,p);if(quem==='jogador'&&M()){const perda=Math.max(0,hp0-b.alvo.hp);if(perda>0&&CAOS.feedback)CAOS.feedback.acerto(perda,false,b.alvo.hp<=0);if(perda>0)M().dano(perda);if(b.alvo.hp<=0)M().abate({cabeca:false,arma:'granada'})}else if(quem&&quem!=='jogador'&&quem!==b&&b.alvo.hp<=0){}
    acertou++}
   return acertou}
  // ---- tiro ----
  function disparar(b,al,agora){const w=b.arma;if(b.recarga>0||agora<b.prox)return false;
   if(w.fist){const d=Math.hypot(al.x-b.c.x,al.z-b.c.z);if(d>2.3)return false;b.prox=agora+w.cd*1.3;const dm=w.dm*DIF.dano;if(al.jog)o.danoJogador(dm,b);else if(al.ref)dano(al.ref,dm,false,b.c);agir(b,'atirar');return true}if(b.mag<=0){b.recarga=w.rl||1.5;return false}
   b.mag--;b.prox=agora+w.cd*DIF.cad;const e=b.e,ox=b.c.x+Math.cos(e.a)*.5,oy=b.c.y+1.4,oz=b.c.z+Math.sin(e.a)*.5;
   const d=Math.hypot(al.x-ox,al.z-oz),u=Math.random(),ty=al.y+(u<.12?1.65:u<.65?1.2:.6);
   let vx=al.x-ox,vy=ty-oy,vz=al.z-oz;const l=Math.hypot(vx,vy,vz)||1;vx/=l;vy/=l;vz/=l;
   const n=w.pel||1,er=DIF.erro+d*DIF.erroD+(b.vx||b.vz?.03:0)+(w.sp||0)*.5;
   const lst=[];for(const x of lista)if(x!==b&&x.vivo&&x.estado==='solo')lst.push(x.alvo);const pj=o.jogador();if(pj)lst.push(pj);
   for(let k=0;k<n;k++){let dx=vx+(Math.random()-.5)*er*2,dy=vy+(Math.random()-.5)*er*2,dz=vz+(Math.random()-.5)*er*2;const ll=Math.hypot(dx,dy,dz);dx/=ll;dy/=ll;dz/=ll;
    const r=CAOS.combate.raio(G,lst,ox,oy,oz,dx,dy,dz,CAOS.pvp.alcance(w),b.alvo);
    if(r.tipo==='alvo'){const dm=w.dm*DIF.dano*(r.cabeca?1.5:1);if(r.alvo.jog)o.danoJogador(dm,b);else if(r.alvo.bot)dano(r.alvo.bot,dm,r.cabeca,b.c)}
    const m=new R.Mesh(geo,mt);m.scale.set(Math.max(.8,(w.bn||10)*.12),.03,.03);dir.set(dx,dy,dz);q.setFromUnitVectors(X,dir);m.quaternion.copy(q);m.frustumCulled=false;sc.add(m);tracos.push({m,x:ox,y:oy,z:oz,dx,dy,dz,s:0,d:r.d})}
   agir(b,'atirar');if(b.mag<=0)b.recarga=w.rl||1.5;return true}
  function aplicar(b,d){const r=o.drops.pegar(d);if(!r)return;
   if(r.tipo==='arma'){const i=idxw(r.id);if(i>=0){b.arma=WP[i];b.e.w=i;b.mag=b.arma.mag;b.recarga=0;agir(b,'sacar')}}else if(r.tipo==='colete')b.armor=Math.min(100,b.armor+40);else b.gran=Math.min(3,b.gran+1)}
  function lancar(b,al){if(!o.granadas||b.gran<=0)return;b.gran--;const dx=al.x-b.c.x,dz=al.z-b.c.z,d=Math.hypot(dx,dz)||1,v=Math.min(17,6+d*.55);let ux=dx/d*.85,uz=dz/d*.85,uy=.5;const l=Math.hypot(ux,uy,uz);
   o.granadas.lancar(b.c.x,b.c.y+1.5,b.c.z,ux/l,uy/l,uz/l,v,b)}
  // ---- quadro ----
  function atualizar(dt,agora,camPos){
   frame++;if(pcool>0){pcool--;pode=0}else pode=1;   // no máximo 1 cálculo de caminho a cada 4 quadros (todos os bots juntos)
   if(fila.length&&agora>=tCria){criarCorpo(fila.shift());tCria=agora+.15}
   if(o.cam){o.cam.updateMatrixWorld();mx4.multiplyMatrices(o.cam.projectionMatrix,o.cam.matrixWorldInverse);fr.setFromProjectionMatrix(mx4)}
   const pj=o.jogador(),pp=o.jogadorPos();
   const ini=[];if(pj&&pp)ini.push({x:pp.x,y:pp.y,z:pp.z,jog:1});
   for(const b of lista)if(b.vivo&&b.estado==='solo')ini.push({x:b.c.x,y:b.c.y,z:b.c.z,ref:b});
   for(const b of lista){const e=b.e;
    if(b.estado==='morto'){b.tMorto+=dt;if(b.ctrl){b.ctrl.atualizar(dt,e,e.a)}if(b.tMorto>25&&b.wr)b.wr.visible=false;continue}
    if(b.recarga>0){b.recarga-=dt;if(b.recarga<=0){b.recarga=0;b.mag=b.arma.mag||999}}
    if(b.estado==='balao'){const bl=o.bl,RU=bl.raioU,BU=bl.buracoU||RU*.25,abriu=bl.aberto&&bl.desdeAbrir()>=b.pulaEm;
     // anda pelo cesto (coordenadas locais do modelo) trocando de destino; na hora de pular vai até o buraco do chão
     b.tW-=dt;if(!b.alvoL||b.tW<=0){const ang=Math.random()*6.2832,r=RU*(.2+Math.random()*.6);b.alvoL={x:Math.cos(ang)*r,z:Math.sin(ang)*r};b.tW=1.5+Math.random()*3.5;b.parou=Math.random()<.3}
     if(abriu)b.alvoL={x:0,z:0};
     const dx=b.alvoL.x-b.lx,dz=b.alvoL.z-b.lz,d=Math.hypot(dx,dz);let mov=0;
     if(d>.25&&!(b.parou&&!abriu)){const esc=bl.c&&bl.c.escala||.36,sp=DIF.anda/esc*(abriu?1.3:1);b.lx+=dx/d*sp*dt;b.lz+=dz/d*sp*dt;mov=1}
     const rr=Math.hypot(b.lx,b.lz);if(rr>RU*.82){b.lx*=RU*.82/rr;b.lz*=RU*.82/rr}
     const a=bl.ancora(b.lx,b.lz);b.c.x=a.x;b.c.z=a.z;b.c.y=a.y;
     if(mov){const a2=bl.ancora(b.lx+dx/d*.5,b.lz+dz/d*.5);let t=Math.atan2(a2.z-a.z,a2.x-a.x)-e.a;t=Math.atan2(Math.sin(t),Math.cos(t));e.a+=t*(1-Math.exp(-dt*8))}
     e.vel=mov?DIF.anda/K:0;e.andando=mov;e.correndo=0;e.st=0;
     if(bl.aberto&&(Math.hypot(b.lx,b.lz)<BU*.8)||bl.fase==='fim'){b.qs={x:a.x,y:a.y-.6,z:a.z,vx:bl.vx,vz:bl.vz,vy:0,para:false,t:0};b.estado='queda';if(!b.pq&&o.pqFab)b.pq=o.pqFab();   // paraquedas criado só na hora de cair (é o mesmo do jogador)
      const pts=o.pontos,p=pts[Math.floor(Math.random()*pts.length)];b.meta={x:p.x,z:p.z}}}
    else if(b.estado==='queda'){const qs=b.qs,mx=b.meta.x-qs.x,mz=b.meta.z-qs.z,d=Math.hypot(mx,mz)||1;
     const fim=CAOS.balao.queda(o.bl.c,qs,mx/d,mz/d,dt,(x,z)=>Math.max(G.altura(x,z),F.NIVEL_NADO),false);
     b.c.x=qs.x;b.c.z=qs.z;b.c.y=qs.y;e.vel=0;e.andando=e.correndo=0;const hv=Math.hypot(qs.vx,qs.vz);if(hv>3){let t=Math.atan2(qs.vz,qs.vx)-e.a;t=Math.atan2(Math.sin(t),Math.cos(t));e.a+=t*(1-Math.exp(-dt*6))}
     if(b.pq)b.pq.mostrar(qs.para,qs.x,qs.y,qs.z,e.a,dt);if(b.ctrl)b.ctrl.queda=qs.para?2:1;
     if(fim==='pousou'){b.c.vy=0;b.c.chao=true;F.mover(G,b.c,0,0,dt);pousou(b);b.c.queda=0}}
    else{ // solo
     const ctx={G,agora,inimigos:ini,drops:o.drops,casas:o.casas,jogador:pp&&pj?pp:null,pontos:o.pontos,
      raio:(ox,oy,oz,dx,dy,dz,alc)=>CAOS.combate.raio(G,[],ox,oy,oz,dx,dy,dz,alc),podeCaminho:()=>{if(pode>0){pode=0;pcool=4;return true}return false},alcance:w=>CAOS.pvp.alcance(w)};
     // v89: regeneração: 2 s sem levar dano → +5 de vida a cada .5 s (até o máximo)
     if(b.alvo.hp<DIF.vida&&agora-(b.tDano||-99)>2){b.rg=(b.rg||0)+dt;while(b.rg>=.5){b.rg-=.5;b.alvo.hp=Math.min(DIF.vida,b.alvo.hp+5)}}
     b.hp=b.alvo.hp;const a=IA.pensar(b,ctx,dt);
     const v=a.parado?0:(a.corre?DIF.corre:DIF.anda)*(b.c.nada?.5:1),k=1-Math.exp(-dt*9);
     b.vx+=(a.dx*v-b.vx)*k;b.vz+=(a.dz*v-b.vz)*k;
     if(a.pula&&b.c.chao&&!b.c.nada){F.pular(b.c,5.4);agir(b,'pular')}
     F.mover(G,b.c,b.vx,b.vz,dt);
     const sp=Math.hypot(b.vx,b.vz);e.vx=b.vx/K;e.vy=b.vz/K;e.vel=sp/K;e.andando=e.vel>8?1:0;e.correndo=sp>3?1:0;
     const alvoA=a.olhar!==null&&a.olhar!==undefined?a.olhar:(sp>.4?Math.atan2(b.vz,b.vx):null);
     if(alvoA!==null){let t=alvoA-e.a;t=Math.atan2(Math.sin(t),Math.cos(t));e.a+=t*(1-Math.exp(-dt*(a.olhar!==null?12:9)))}
     if(a.atira&&(()=>{let t=Math.atan2(a.atira.z-b.c.z,a.atira.x-b.c.x)-e.a;t=Math.atan2(Math.sin(t),Math.cos(t));return Math.abs(t)<.35})())disparar(b,a.atira,agora);
     if(a.granada&&b.ia.alvo)lancar(b,b.ia.alvo);
     b.alvo.x=b.c.x;b.alvo.y=b.c.y;b.alvo.z=b.c.z;e.st=b.c.nada?2:0;
     if(o.drops){const d=o.drops.perto(b.c.x,b.c.z,1.4,x=>b.quer(x));if(d)aplicar(b,d)}}
    e.x=b.c.x/K;e.y=b.c.z/K;e.z=b.c.y/K;
    if(!b.m)continue;   // o corpo ainda está na fila de criação
    const dc=Math.hypot(b.c.x-camPos.x,b.c.z-camPos.z);let vis=dc<(CAOS.pvp.VIS_JOGADOR||170);
    if(vis&&o.cam&&dc>6){sph.center.set(b.c.x,b.c.y+1,b.c.z);sph.radius=2.2;vis=fr.intersectsSphere(sph)}   // fora da tela: não desenha nem anima
    b.wr.visible=vis;b.adt+=dt;
    if(vis&&(dc<35||(frame+b.i)%2===0||b.estado==='queda')){const d2=b.adt;b.adt=0;if(b.ctrl){b.ctrl.guiar(e.vel,e.correndo,e.st);b.ctrl.atualizar(d2,e,e.a)}else if(typeof poseN!=='undefined')poseN(e,b.m,e.a,agora)}}
   for(let i=tracos.length-1;i>=0;i--){const t=tracos[i];t.s+=320*dt;if(t.s>=t.d){sc.remove(t.m);tracos.splice(i,1);continue}t.m.position.set(t.x+t.dx*t.s,t.y+t.dy*t.s,t.z+t.dz*t.s)}}
  return{lista,atualizar,dano,explosao,vivos:()=>lista.filter(b=>b.vivo).length,
   dispose(){for(const b of lista){if(b.wr)sc.remove(b.wr);if(b.pq)b.pq.dispose&&b.pq.dispose();try{b.m&&b.m.M&&b.m.M.forEach(x=>x.dispose())}catch(_){}const i=cb.alvos.indexOf(b.alvo);if(i>=0)cb.alvos.splice(i,1)}
    for(const t of tracos)sc.remove(t.m);tracos.length=0;geo.dispose();mt.dispose()}};
 }
 if(typeof CAOS!=='undefined')CAOS.bots={criar};
})();
