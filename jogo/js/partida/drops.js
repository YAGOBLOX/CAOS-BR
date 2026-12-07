/* CAOS BR FPS · DROPS espalhados pelo mapa (v81): ARMAS (ícone girando), COLETE e GRANADA. Cada drop tem animação (gira, flutua, anel pulsando e feixe de luz).
   Lógica de colocação e coleta sem three.js (testável): CAOS.drops.pontos(G,casas,n). O desenho é criar(). Quem pega (jogador ou bot) chama d.pegar(drop) e recebe {tipo,id}.
   Armas dos drops = as que têm modelo 3D (GUNMESH/GUNGLB); o jogador pode ser trocado de arma sem recarregar a partida porque o boneco já monta todas elas (ver ranqueado.js). */
(function(){
 const ARMAS=['m4a1','ak47','mp5','scar','remington870','m1911','m4a1','ak47','mp5','scar','remington870','m249','awm','dragunov','peacemaker','espingarda'];
 const COR={a0:0xc4cbd6,a1:0x4cd964,a2:0x3fa0ff,a3:0xb45cff,a4:0xffb81f,colete:0x3aa0ff,granada:0x59d96b};   // v85: armas por faixa de preço (cinza · verde · azul · roxo · dourado)
 const tier=w=>{const v=(w.pr||0)+(w.pg||0)*800;return v<4000?0:v<8000?1:v<12000?2:v<20000?3:4};
 const ckey=d=>d.tipo==='arma'?'a'+(d.t|0):d.tipo;
 // armas que podem cair: têm modelo 3D e o jogador possui (compradas na loja ou iniciais). Peso = mais barata, mais comum.
 function pool(WP,tem){const out=[];(WP||[]).forEach((w,i)=>{if(w.id&&w.m&&!w.fist&&!w.hide&&(!tem||tem(i)))out.push(w.id)});return out.length?out:ARMAS.slice()}
 const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
 const SONDAS=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
 const livre=(G,x,z)=>SONDAS.every(q=>!G.bloq(x+q[0]*.5,z+q[1]*.5));
 // sorteia pontos em terra firme e plana (n no total: ~1/3 dentro das casas). Semente fixa: a distribuição é sempre a mesma.
 function pontos(G,casas,n,sem){
  const R=rng(sem||81),out=[],LIM=G.LIM||300,tent=n*400;
  const ok=(x,z)=>{const h=G.altura(x,z);if(!(h>.25)||!livre(G,x,z))return false;
   const d=Math.max(Math.abs(G.altura(x+.8,z)-h),Math.abs(G.altura(x-.8,z)-h),Math.abs(G.altura(x,z+.8)-h),Math.abs(G.altura(x,z-.8)-h));
   if(d>.35)return false;for(const p of out)if(Math.hypot(p.x-x,p.z-z)<(p.d||9))return false;return true};
  const nC=casas&&casas.length?Math.round(n/4):0;
  for(let t=0;t<tent&&out.length<nC;t++){const r=casas[Math.floor(R()*casas.length)],x=r[0]+1+R()*(r[2]-r[0]-2),z=r[1]+1+R()*(r[3]-r[1]-2);
   if(ok(x,z)){out.push({x,z,y:G.altura(x,z),d:3})}}
  for(let t=0;t<tent&&out.length<n;t++){const x=(R()*2-1)*LIM*.9,z=(R()*2-1)*LIM*.9;if(ok(x,z))out.push({x,z,y:G.altura(x,z)})}
  return out;
 }
 // tipo de cada ponto: ~55% arma, 25% colete, 20% granada (casas têm mais armas)
 function sortear(pts,sem,lista,WP){const R=rng(sem||99),L=lista&&lista.length?lista:ARMAS,P=(WP||[]),pe=id=>{const w=P.find(x=>x.id===id);return w?1/(1+((w.pr||0)+(w.pg||0)*800)/6000):1},tot=L.reduce((a,id)=>a+pe(id),0);
  const pick=r=>{let x=r*tot;for(const id of L){x-=pe(id);if(x<=0)return id}return L[L.length-1]};
  return pts.map((p,i)=>{const u=R();const tipo=u<.5?'arma':u<.73?'colete':'granada';const id=tipo==='arma'?pick(R()):tipo,w=P.find(x=>x.id===id);return Object.assign({},p,{tipo,id,t:w?tier(w):0,vivo:true,i})})}
 // ---------- desenho: tudo DEITADO no chão (ícone chato + halo de brilho pulsando), sem flutuar nem atravessar o chão ----------
 function iconeColete(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  x.lineJoin='round';x.lineWidth=7;x.strokeStyle='#0b1626';
  const corpo=()=>{x.beginPath();x.moveTo(70,34);x.lineTo(104,26);x.quadraticCurveTo(128,62,152,26);x.lineTo(186,34);x.lineTo(222,92);x.lineTo(192,112);x.lineTo(192,222);x.quadraticCurveTo(128,242,64,222);x.lineTo(64,112);x.lineTo(34,92);x.closePath()};
  const g=x.createLinearGradient(0,20,0,240);g.addColorStop(0,'#4f86c6');g.addColorStop(1,'#1f3f6a');corpo();x.fillStyle=g;x.fill();x.stroke();
  x.fillStyle='#e0b93c';x.fillRect(64,196,128,16);x.fillStyle='#b8912a';x.fillRect(64,208,128,4);                      // cinta amarela
  const pl=(px,py,w,h)=>{x.beginPath();x.roundRect?x.roundRect(px,py,w,h,10):x.rect(px,py,w,h);const q=x.createLinearGradient(px,py,px+w,py+h);q.addColorStop(0,'#86b6ea');q.addColorStop(1,'#3b6aa6');x.fillStyle=q;x.fill();x.lineWidth=5;x.stroke()};
  pl(84,98,88,88);                                                                                                    // placa balística
  x.fillStyle='#1b3355';x.strokeStyle='#0b1626';x.lineWidth=4;for(const px of[70,160]){x.fillRect(px,150,26,36);x.strokeRect(px,150,26,36)}  // bolsos
  x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=3;x.setLineDash([7,6]);x.beginPath();x.moveTo(104,38);x.quadraticCurveTo(128,70,152,38);x.stroke();x.setLineDash([]);
  x.fillStyle='rgba(255,255,255,.9)';x.font='bold 22px Arial';x.textAlign='center';x.fillText('+',128,150);
  return c}
 function iconeGranada(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.lineJoin='round';
  x.strokeStyle='#10180a';x.lineWidth=8;
  x.beginPath();x.moveTo(150,70);x.quadraticCurveTo(222,70,216,150);x.strokeStyle='#9aa0a8';x.lineWidth=14;x.lineCap='round';x.stroke();   // alavanca
  x.strokeStyle='#10180a';x.lineWidth=8;
  const g=x.createRadialGradient(108,128,10,128,150,86);g.addColorStop(0,'#86a84a');g.addColorStop(1,'#34491b');
  x.beginPath();x.ellipse(128,152,70,82,0,0,6.2832);x.fillStyle=g;x.fill();x.stroke();
  x.save();x.clip();x.strokeStyle='rgba(15,25,8,.55)';x.lineWidth=5;for(let i=-3;i<=3;i++){x.beginPath();x.moveTo(128+i*22-40,60);x.lineTo(128+i*22+40,250);x.stroke();x.beginPath();x.moveTo(128+i*22+40,60);x.lineTo(128+i*22-40,250);x.stroke()}x.restore();
  x.strokeStyle='#10180a';x.lineWidth=7;x.fillStyle='#b9bec6';x.fillRect(102,50,52,34);x.strokeRect(102,50,52,34);
  x.beginPath();x.arc(84,66,17,0,6.2832);x.strokeStyle='#d6dade';x.lineWidth=7;x.stroke();                         // argola
  return c}
 function halo(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);
  g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.45,'rgba(255,255,255,.35)');g.addColorStop(.75,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return c}
 function feixe(){const c=document.createElement('canvas');c.width=32;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,128);
  const h=x.createLinearGradient(0,0,32,0);h.addColorStop(0,'rgba(0,0,0,1)');h.addColorStop(.5,'rgba(0,0,0,0)');h.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=h;x.fillRect(0,0,32,128);return c}
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,lista=sortear(pontos(G,o.casas,o.n||210),o.sem,pool(o.WP,o.tem),o.WP),raiz=new R.Group();raiz.name='drops';sc.add(raiz);
  const geos=[],mats=[],texs=[],tex={};
  const gm=g=>{geos.push(g);return g},mm=m=>{mats.push(m);return m},tx=c=>{const t=new R.CanvasTexture(c);texs.push(t);return t};
  const plano=gm(new R.PlaneGeometry(1,1)),hg=gm(new R.PlaneGeometry(1,1)),th=tx(halo());
  const hm={},fm={},fx=gm(new R.PlaneGeometry(1,1)),tf=tx(feixe());
  for(const k in COR){hm[k]=mm(new R.MeshBasicMaterial({map:th,color:COR[k],transparent:true,opacity:.7,depthWrite:false,blending:R.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
   fm[k]=mm(new R.MeshBasicMaterial({map:tf,color:COR[k],transparent:true,opacity:.5,depthWrite:false,side:R.DoubleSide,blending:R.AdditiveBlending}))}
  const im=(map)=>mm(new R.MeshBasicMaterial({map,transparent:true,alphaTest:.06,side:R.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));
  const mat={colete:im(tx(iconeColete())),granada:im(tx(iconeGranada()))};
  const icone=id=>{if(mat[id])return mat[id];const w=(o.WP||[]).find(x=>x.id===id),t=new R.TextureLoader().load(w&&w.ic?w.ic:'');texs.push(t);return mat[id]=im(t)};
  const TAM={arma:[1.5,.56],colete:[.95,.95],granada:[.7,.7]},HALO={arma:2.6,colete:2.3,granada:1.9};
  function fazer(d){
   const g=new R.Group(),sx=d.tipo==='arma'?1.5:1;
   // altura: o ponto mais alto do chão sob o ícone (nunca atravessa o terreno em rampa/degrau)
   let y=d.y;const T=TAM[d.tipo],r=Math.max(T[0],T[1])*.5;for(const[a,b]of[[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7]])y=Math.max(y,G.altura(d.x+a,d.z+b));d.y=y;
   g.position.set(d.x,y+.05,d.z);g.rotation.y=Math.random()*6.28;
   const ck=ckey(d),h=new R.Mesh(hg,hm[ck]);h.rotation.x=-Math.PI/2;h.position.y=.01;h.scale.set(HALO[d.tipo],HALO[d.tipo],1);g.add(h);
   d.fx=[];for(let q=0;q<2;q++){const f=new R.Mesh(fx,fm[ck]);f.scale.set(1.1,5.5,1);f.position.y=2.75;f.rotation.y=q*Math.PI/2;g.add(f);d.fx.push(f)}   // feixe de luz (2 planos cruzados, material compartilhado)
   const it=new R.Mesh(plano,icone(d.tipo==='arma'?d.id:d.tipo));it.rotation.x=-Math.PI/2;it.position.y=.04;it.scale.set(T[0],T[1],1);g.add(it);
   if(d.tipo==='arma'){const w=(o.WP||[]).find(x=>x.id===d.id);d.nome=w?w.n:d.id}else d.nome=d.tipo==='colete'?'COLETE':'GRANADA';
   d.g=g;raiz.add(g)}
  lista.forEach(fazer);
  let tv=0;
  return{lista,raiz,
   perto(x,z,r,filtro){let b=null,bd=r;for(const d of lista){if(!d.vivo)continue;if(filtro&&!filtro(d))continue;const q=Math.hypot(d.x-x,d.z-z);if(q<bd){bd=q;b=d}}return b},
   soltar(x,z,y,tipo,id){const d={x,z,y,tipo,id:tipo==='arma'?id:tipo,vivo:true,i:lista.length};fazer(d);lista.push(d);return d},
   pegar(d){if(!d||!d.vivo)return null;d.vivo=false;d.g.visible=false;return{tipo:d.tipo,id:d.id,nome:d.nome}},
   // brilho pulsando (3 materiais compartilhados) e distância (a cada .3 s, não todo quadro)
   atualizar(dt,p){const t=performance.now()/1000,pu=.6+.3*Math.sin(t*2.6);for(const k in hm){hm[k].opacity=pu;fm[k].opacity=.3+.25*Math.sin(t*2.6+1)}
    tv-=dt;if(tv>0)return;tv=.3;for(const d of lista){if(!d.vivo)continue;const q=Math.hypot(d.x-p.x,d.z-p.z);d.g.visible=q<130;if(d.fx){const v=q<85;d.fx[0].visible=d.fx[1].visible=v}}},
   dispose(){sc.remove(raiz);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());texs.forEach(t=>t.dispose())}};
 }
 const API={ARMAS,pontos,sortear,criar,pool:(WP,tem)=>pool(WP,tem)};
 if(typeof CAOS!=='undefined')CAOS.drops=API;
 if(typeof module!=='undefined')module.exports=API;
})();
