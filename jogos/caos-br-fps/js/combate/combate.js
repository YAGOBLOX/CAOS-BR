/* CAOS BR FPS · COMBATE DA PARTIDA (mira antiga + tiro). Lógica de raio pura em CAOS.combate.raio() (testável no node).
   MIRA (igual ao sistema antigo): a câmera olha pelo centro da tela (bolinha); o raio da câmera acha o PONTO MIRADO (parede/chão/água/alvo, até o alcance);
   a bala sai da BOCA da arma em direção a esse ponto (por isso acerta onde a bolinha está, mesmo com o corpo virado de lado). Atira ANDANDO (o corpo vira para a mira
   enquanto atira: ranqueado.js). A bolinha fica vermelha quando está sobre um alvo (`alvos`: {x,y,z,r,hp,id}; y = pés; altura 1,8 m; cabeça = últimos 30 cm, dano x1,5).
   ALCANCE: pvp.js (≤ 150 m). Dano nos alvos: aoDano(alvo,dano,cabeca,arma). Traço visual da bala viaja a ~320 m/s. */
(function(){
 const ALT=1.8,PASSO=.35;
 function raio(G,alvos,ox,oy,oz,dx,dy,dz,alc,ignorar){
  // alvos: cilindros (x,z,y pés, r)
  let melhor={d:alc,tipo:'nada'};
  for(const a of alvos||[]){if(a===ignorar||a.hp<=0)continue;const rx=a.x-ox,rz=a.z-oz,t=rx*dx+rz*dz,h=Math.hypot(dx,dz);if(h<1e-6)continue;
   const t2=t/(h*h),px=ox+dx*t2,pz=oz+dz*t2,d2=Math.hypot(a.x-px,a.z-pz);if(t2<0||t2>=melhor.d||d2>(a.r||.45))continue;const py=oy+dy*t2;if(py<a.y||py>a.y+ALT)continue;
   melhor={d:t2,tipo:'alvo',alvo:a,cabeca:py>a.y+ALT-.3}}
  for(let t=.5;t<melhor.d;t+=PASSO){const x=ox+dx*t,y=oy+dy*t,z=oz+dz*t,g=G.altura(x,z);
   if(g<-.9&&y<0){melhor={d:t,tipo:'agua'};break}
   if(y<g||(G.bloq(x,z)&&y<g+((G.topo&&G.topo(x,z))||3.5))){melhor={d:t,tipo:'mapa'};break}}
  melhor.x=ox+dx*melhor.d;melhor.y=oy+dy*melhor.d;melhor.z=oz+dz*melhor.d;return melhor}
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,P=CAOS.pvp,cam=o.cam,alvos=[],tracos=[],efeitos=[];
  let arma=null,mag=0,prox=0,recarga=0;
  const geo=new R.BoxGeometry(1,1,1),mt=new R.MeshBasicMaterial({color:0xffe08a}),mt2=new R.MeshBasicMaterial({color:0xffffff}),gx=new R.SphereGeometry(.14,6,4);
  const efc={mapa:new R.MeshBasicMaterial({color:0xd8c9a8,transparent:true}),agua:new R.MeshBasicMaterial({color:0xcfeeff,transparent:true}),alvo:new R.MeshBasicMaterial({color:0xff3b2f,transparent:true})};
  const dir=new R.Vector3(),pos=new R.Vector3(),q=new R.Quaternion(),X=new R.Vector3(1,0,0);
  const C={alvos,aoDano:null,
   get arma(){return arma},get mag(){return mag},get recarregando(){return recarga>0},
   trocar(w){arma=w;mag=w&&!w.fist?w.mag:999;recarga=0;prox=0},
   encher(){if(arma&&!arma.fist)mag=arma.mag},
   muni(){return arma&&!arma.fist?mag+'/'+arma.mag:''},
   // ponto mirado pela câmera (centro da tela). `d0` = distância câmera→jogador, para o raio não bater na parede atrás do jogador
   mirar(d0,ignorar){cam.getWorldDirection(dir);const w=arma||{},alc=P.alcance(w)+d0;const r=raio(G,alvos,cam.position.x,cam.position.y,cam.position.z,dir.x,dir.y,dir.z,alc,ignorar);return r},
   // atira da boca (mx,my,mz) para o ponto pt; `agora` em segundos. Devolve true se saiu tiro.
   atirar(mx,my,mz,pt,agora,ignorar){if(!arma||recarga>0||agora<prox)return false;
    if(arma.fist){prox=agora+arma.cd;const dx=pt.x-mx,dz=pt.z-mz,h=Math.hypot(dx,dz)||1;for(const a of alvos){if(a===ignorar||a.hp<=0)continue;if(Math.hypot(a.x-mx,a.z-mz)<1.7)acerto(a,arma.dm,false,arma)}return true}
    if(mag<=0){C.recarregar(agora);return false}
    mag--;prox=agora+arma.cd;
    let bx=pt.x-mx,by=pt.y-my,bz=pt.z-mz;const bl=Math.hypot(bx,by,bz)||1;bx/=bl;by/=bl;bz/=bl;
    const n=arma.pel||1,ang=(arma.sp||0)*.5;
    for(let i=0;i<n;i++){let dx=bx+(Math.random()-.5)*ang*2,dy=by+(Math.random()-.5)*ang*2,dz=bz+(Math.random()-.5)*ang*2;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;
     const r=raio(G,alvos,mx,my,mz,dx,dy,dz,P.alcance(arma),ignorar);
     if(r.tipo==='alvo')acerto(r.alvo,arma.dm*(r.cabeca?1.5:1),r.cabeca,arma);
     traco(mx,my,mz,dx,dy,dz,r);}
    if(mag<=0)C.recarregar(agora);return true},
   recarregar(agora){if(!arma||arma.fist||recarga>0||mag>=arma.mag)return false;recarga=arma.rl||1.2;return true},
   atualizar(dt){if(recarga>0){recarga-=dt;if(recarga<=0){recarga=0;mag=arma.mag}}
    for(let i=tracos.length-1;i>=0;i--){const t=tracos[i];t.s+=320*dt;if(t.s>=t.d){fim(t);sc.remove(t.m);tracos.splice(i,1);continue}t.m.position.set(t.x+t.dx*t.s,t.y+t.dy*t.s,t.z+t.dz*t.s)}
    for(let i=efeitos.length-1;i>=0;i--){const e=efeitos[i];e.t-=dt;if(e.t<=0){sc.remove(e.m);e.m.material.dispose();efeitos.splice(i,1);continue}e.m.material.opacity=e.t/.35;e.m.scale.setScalar(1+(.35-e.t)*3)}},
   dispose(){for(const t of tracos)sc.remove(t.m);for(const e of efeitos){sc.remove(e.m);e.m.material.dispose()}tracos.length=efeitos.length=0;geo.dispose();mt.dispose();mt2.dispose();gx.dispose();Object.values(efc).forEach(m=>m.dispose())}};
  // todo golpe em alvo passa por aqui: aplica o dano (C.aoDano) e conta para as MISSÕES só o que realmente tirou vida (dano real) e a eliminação (hp chegou a 0)
  function acerto(a,dm,cab,w){if(!C.aoDano)return;const hp0=a.hp;C.aoDano(a,dm,cab,w);const FB=typeof CAOS!=='undefined'&&CAOS.feedback;if(FB&&hp0>0){const pd=Math.max(0,hp0-Math.max(0,a.hp));if(pd>0)FB.acerto(pd,cab,a.hp<=0)}const M=typeof CAOS!=='undefined'&&CAOS.missoes;if(!M||!(hp0>0))return;
   const perda=Math.max(0,hp0-Math.max(0,a.hp));if(perda>0)M.dano(perda);if(a.hp<=0)M.abate({cabeca:!!cab,arma:w&&w.id})}
  function traco(x,y,z,dx,dy,dz,r){const len=Math.max(.8,(arma.bn||10)*.12),m=new R.Mesh(geo,mt);m.scale.set(len,.03+(arma.bt||1)*.015,.03+(arma.bt||1)*.015);
   dir.set(dx,dy,dz);q.setFromUnitVectors(X,dir);m.quaternion.copy(q);m.frustumCulled=false;sc.add(m);tracos.push({m,x,y,z,dx,dy,dz,s:0,d:r.d,r})}
  function fim(t){const r=t.r;if(r.tipo==='nada')return;const m=new R.Mesh(gx,efc[r.tipo].clone());m.position.set(r.x,r.y,r.z);sc.add(m);efeitos.push({m,t:.35})}
  return C;
 }
 const API={raio,criar};
 if(typeof CAOS!=='undefined')CAOS.combate=API;
 if(typeof module!=='undefined')module.exports=API;
})();
