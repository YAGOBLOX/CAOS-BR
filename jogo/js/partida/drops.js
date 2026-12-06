/* CAOS BR FPS · DROPS espalhados pelo mapa (v81): ARMAS (ícone girando), COLETE e GRANADA. Cada drop tem animação (gira, flutua, anel pulsando e feixe de luz).
   Lógica de colocação e coleta sem three.js (testável): CAOS.drops.pontos(G,casas,n). O desenho é criar(). Quem pega (jogador ou bot) chama d.pegar(drop) e recebe {tipo,id}.
   Armas dos drops = as que têm modelo 3D (GUNMESH/GUNGLB); o jogador pode ser trocado de arma sem recarregar a partida porque o boneco já monta todas elas (ver ranqueado.js). */
(function(){
 const ARMAS=['m4a1','ak47','mp5','scar','remington870','m1911','m4a1','ak47','mp5','scar','remington870','m249','awm','dragunov','peacemaker','espingarda'];
 const COR={arma:0xffb020,colete:0x3aa0ff,granada:0x59d96b};
 const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
 const SONDAS=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
 const livre=(G,x,z)=>SONDAS.every(q=>!G.bloq(x+q[0]*.5,z+q[1]*.5));
 // sorteia pontos em terra firme e plana (n no total: ~1/3 dentro das casas). Semente fixa: a distribuição é sempre a mesma.
 function pontos(G,casas,n,sem){
  const R=rng(sem||81),out=[],LIM=G.LIM||300,tent=n*400;
  const ok=(x,z)=>{const h=G.altura(x,z);if(!(h>.25)||!livre(G,x,z))return false;
   const d=Math.max(Math.abs(G.altura(x+.8,z)-h),Math.abs(G.altura(x-.8,z)-h),Math.abs(G.altura(x,z+.8)-h),Math.abs(G.altura(x,z-.8)-h));
   if(d>.35)return false;for(const p of out)if(Math.hypot(p.x-x,p.z-z)<(p.d||12))return false;return true};
  const nC=casas&&casas.length?Math.round(n/3):0;
  for(let t=0;t<tent&&out.length<nC;t++){const r=casas[Math.floor(R()*casas.length)],x=r[0]+1+R()*(r[2]-r[0]-2),z=r[1]+1+R()*(r[3]-r[1]-2);
   if(ok(x,z)){out.push({x,z,y:G.altura(x,z),d:3})}}
  for(let t=0;t<tent&&out.length<n;t++){const x=(R()*2-1)*LIM*.9,z=(R()*2-1)*LIM*.9;if(ok(x,z))out.push({x,z,y:G.altura(x,z)})}
  return out;
 }
 // tipo de cada ponto: ~55% arma, 25% colete, 20% granada (casas têm mais armas)
 function sortear(pts,sem){const R=rng(sem||99),ws=[];return pts.map((p,i)=>{const u=R();const tipo=u<.5?'arma':u<.75?'colete':'granada';return Object.assign({},p,{tipo,id:tipo==='arma'?ARMAS[Math.floor(R()*ARMAS.length)]:tipo,vivo:true,i})})}
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,lista=sortear(pontos(G,o.casas,o.n||46),o.sem),raiz=new R.Group();raiz.name='drops';sc.add(raiz);
  const geos=[],mats=[],tex={},
   gm=(g)=>{geos.push(g);return g},mm=(m)=>{mats.push(m);return m},
   ring=gm(new R.RingGeometry(.5,.62,28)),beam=gm(new R.CylinderGeometry(.22,.22,6,10,1,true)),
   caixa=gm(new R.BoxGeometry(1,1,1)),esf=gm(new R.SphereGeometry(.13,10,8)),plano=gm(new R.PlaneGeometry(1.15,.43));
  const adit=c=>mm(new R.MeshBasicMaterial({color:c,transparent:true,opacity:.5,depthWrite:false,side:R.DoubleSide,blending:R.AdditiveBlending}));
  const mL=(c)=>mm(new R.MeshLambertMaterial({color:c}));
  const icone=id=>{if(tex[id])return tex[id];const w=(o.WP||[]).find(x=>x.id===id),t=new R.TextureLoader().load(w&&w.ic?w.ic:'');tex[id]=t;return t};
  function fazer(d){
   const g=new R.Group();g.position.set(d.x,d.y,d.z);
   const rg=new R.Mesh(ring,adit(COR[d.tipo]));rg.rotation.x=-Math.PI/2;rg.position.y=.05;g.add(rg);
   const bm=new R.Mesh(beam,adit(COR[d.tipo]));bm.position.y=3;bm.material.opacity=.16;g.add(bm);
   const it=new R.Group();it.position.y=.9;g.add(it);
   if(d.tipo==='arma'){const w=(o.WP||[]).find(x=>x.id===d.id);const m=mm(new R.MeshBasicMaterial({map:icone(d.id),transparent:true,side:R.DoubleSide,alphaTest:.05}));it.add(new R.Mesh(plano,m));
    const fd=new R.Mesh(plano,mm(new R.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,side:R.DoubleSide})));fd.scale.set(1.12,1.25,1);fd.position.z=-.01;it.add(fd);d.nome=w?w.n:d.id}
   else if(d.tipo==='colete'){const b=new R.Mesh(caixa,mL(0x2f6fb5));b.scale.set(.5,.6,.24);it.add(b);for(const s of[-1,1]){const o2=new R.Mesh(caixa,mL(0x2f6fb5));o2.scale.set(.14,.2,.26);o2.position.set(s*.2,.38,0);it.add(o2)}
    const f=new R.Mesh(caixa,mL(0xe2c040));f.scale.set(.52,.08,.26);f.position.y=-.1;it.add(f);const p=new R.Mesh(caixa,mL(0x1d3f6b));p.scale.set(.3,.28,.27);p.position.y=.08;it.add(p);d.nome='COLETE'}
   else{const s=new R.Mesh(esf,mL(0x3d5a2a));s.scale.setScalar(1.3);it.add(s);const c=new R.Mesh(caixa,mL(0x888890));c.scale.set(.1,.07,.1);c.position.y=.21;it.add(c);const a=new R.Mesh(caixa,mL(0x888890));a.scale.set(.2,.025,.025);a.position.set(.07,.27,0);it.add(a);d.nome='GRANADA'}
   d.g=g;d.it=it;d.rg=rg;d.bm=bm;d.fase=Math.random()*6.28;raiz.add(g)}
  lista.forEach(fazer);
  return{lista,raiz,
   // distância ao drop mais próximo (ainda no chão) dentro de r; opcionalmente só de certos tipos
   perto(x,z,r,filtro){let b=null,bd=r;for(const d of lista){if(!d.vivo)continue;if(filtro&&!filtro(d))continue;const q=Math.hypot(d.x-x,d.z-z);if(q<bd){bd=q;b=d}}return b},
   // solta um drop novo (arma/colete/granada de um bot que morreu)
   soltar(x,z,y,tipo,id){const d={x,z,y,tipo,id:tipo==='arma'?id:tipo,vivo:true,i:lista.length};fazer(d);lista.push(d);return d},
   pegar(d){if(!d||!d.vivo)return null;d.vivo=false;d.g.visible=false;return{tipo:d.tipo,id:d.id,nome:d.nome}},
   atualizar(dt,p){const t=performance.now()/1000;for(const d of lista){if(!d.vivo)continue;const q=Math.hypot(d.x-p.x,d.z-p.z),v=q<130;d.g.visible=v;if(!v)continue;
     d.it.rotation.y+=dt*1.7;d.it.position.y=.9+Math.sin(t*2.2+d.fase)*.14;const s=1+.18*Math.sin(t*3+d.fase);d.rg.scale.set(s,s,1);d.bm.material.opacity=.13+.06*Math.sin(t*4+d.fase)}},
   dispose(){sc.remove(raiz);geos.forEach(g=>g.dispose());mats.forEach(m=>{m.map&&m.map.dispose();m.dispose()})}};
 }
 const API={ARMAS,pontos,sortear,criar};
 if(typeof CAOS!=='undefined')CAOS.drops=API;
 if(typeof module!=='undefined')module.exports=API;
})();
