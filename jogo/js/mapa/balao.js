/* CAOS BR FPS · BALÃO NATALINO (transporte aéreo da partida, estilo Free Fire/Fortnite, mas com balão).
   COMO FUNCIONA
   - Existe UM balão. A partida começa com o jogador DENTRO do cesto; o balão voa em linha reta de uma ponta da ilha à outra (CFG.a → CFG.b).
   - O chão do cesto fica FECHADO até o balão chegar perto da METADE da rota (CFG.abrirEm=.5; nunca antes de CFG.espera=10 s). Aí toca a animação AbrirChao (as duas portas meia-lua do chão giram para baixo)
     e o botão SALTAR aparece. Quem pisa no buraco (ou toca SALTAR) cai; no fim da rota, quem ainda estiver dentro é solto.
   - Queda livre (rápida) → PARAQUEDAS abre sozinho a CFG.paraAlt m do chão (ou no botão) → pouso sem dano (água = nado).
   COMO MUDAR (sem refazer nada): o tempo de espera, a velocidade, a altura e a rota estão em CFG logo abaixo.
   Para testar sem editar o arquivo: localStorage 'balao' = '{"espera":30}' ou '{"abrirEm":.3}' (qualquer campo de CFG). Só números/pares de números.
   Modelo: modelos/balao/balao-natalino.glb (do dono; animações Ambiente_Loop, AbrirChao, FecharChao; unidades do modelo ×CFG.escala = metros).
   Lógica pura (sem three.js) em CAOS.balao.{cfg,fase,pos,queda}: testada no node (testes/balao.test.js). O modelo 3D é montado em criar(). */
(function(){
 const CFG={
  espera:10,                 // ← MÍNIMO de segundos antes de o chão abrir (aumente aqui quando quiser)
  abrirEm:.5,                // ← ponto da ROTA em que o chão abre (0 = saída, .5 = metade do mapa, 1 = chegada). Abre no maior entre este ponto e `espera`
  abrirDur:2.6,              // duração da animação AbrirChao (s)
  vel:12,                    // velocidade do balão (m/s)
  altura:135,                // altura da base do cesto (m)
  a:[-175,-150],b:[185,150], // começo e fim da rota (x,z), de uma ponta da ilha à outra
  escala:.36,                // modelo → metros: cesto ~10 m de diâmetro (cabem 30 pessoas), balão ~27 m de altura
  piso:2.2,                  // altura do piso do cesto no modelo (u)
  raioCesto:13.7,raioBuraco:8.6,   // medidas do modelo (u): cesto e buraco do chão
  paraAlt:50,                // o paraquedas abre sozinho a esta altura do chão (m)
  quedaMax:30,paraVel:4.5,gravQ:26 // velocidade máxima de queda livre, de descida com paraquedas (m/s) e aceleração
 };
 function cfg(){const c=Object.assign({},CFG);try{const o=JSON.parse(localStorage.getItem('balao')||'null');if(o&&typeof o==='object')for(const k in o){if(k in CFG&&(typeof o[k]==='number'||Array.isArray(o[k])))c[k]=o[k]}}catch(e){}return c}
 const clamp=(v,a,b)=>v<a?a:v>b?b:v;
 function dur(c){return Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1])/c.vel}
 function abre(c){return Math.max(c.espera,c.abrirEm*dur(c))}   // instante (s) em que o chão começa a abrir
 // fase do balão no instante t (s desde o começo da partida)
 function fase(c,t){const a=abre(c);return t<a?'espera':t<a+c.abrirDur?'abrindo':t<dur(c)?'aberto':'fim'}
 // PAREDE QUE EMPURRA (nó Barreira_Empurra do modelo, animação AbrirChao): um anel que sobe do chão e FECHA para o centro enquanto as portas abrem.
 // O modelo só mostra o anel; o EMPURRÃO é por código (v69). Pontos [s desde que começou a abrir, raio EXTERNO do anel em u do modelo = 1,68 × escala horizontal da animação].
 const MURO=[[.05,12.09],[.2,11.97],[.4,11.65],[.6,11.2],[.8,10.72],[1,10.28],[1.2,9.95],[1.4,9.83]],MURO_FIM=1.4,MURO_FOLGA=.3;
 function muro(s){if(s<MURO[0][0])return Infinity;for(let i=1;i<MURO.length;i++)if(s<MURO[i][0]){const a=MURO[i-1],b=MURO[i],f=(s-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*f}return MURO[MURO.length-1][1]}
 // Empurra o jogador (lx,lz em u do modelo, relativo ao eixo do cesto): (1) o anel o leva para dentro conforme fecha (nunca atravessa); (2) com o anel parado, o chão aberto o empurra
 // para o buraco com `vel` u/s (mais forte que andar), então ninguém fica em cima da borda. s = segundos desde que começou a abrir (<0 = chão fechado: não mexe). Devolve [lx,lz].
 function empurra(c,lx,lz,s,dt,vel){if(s<0)return[lx,lz];let d=Math.hypot(lx,lz);if(d<1e-6)return[lx,lz];
  const R=muro(s)-MURO_FOLGA;if(d>R){lx*=R/d;lz*=R/d;d=R}
  if(s>=MURO_FIM&&d>c.raioBuraco-1.5){const n=Math.max(0,d-vel*dt);lx*=n/d;lz*=n/d}
  return[lx,lz]}
 // posição e rumo (rad; 0 = +x, anti-horário visto de cima como em atan2(-dz,dx)) no instante t
 function pos(c,t){const L=Math.hypot(c.b[0]-c.a[0],c.b[1]-c.a[1]),f=clamp(t*c.vel/L,0,1),dx=(c.b[0]-c.a[0])/L,dz=(c.b[1]-c.a[1])/L;
  return{x:c.a[0]+(c.b[0]-c.a[0])*f,z:c.a[1]+(c.b[1]-c.a[1])*f,y:c.altura,dx,dz,rumo:Math.atan2(-dz,dx),f}}
 // queda: s={x,y,z,vx,vz,vy,para,t}; ix/iy = analógico já girado para o mundo (-1..1); alt(x,z)=altura do chão. Devolve 'ar'|'pousou'
 function queda(c,s,ix,iz,dt,alt,abrir){
  s.t=(s.t||0)+dt;const g=alt(s.x,s.z);
  if(!s.para&&(abrir||s.y-g<=c.paraAlt)&&s.t>.6){s.para=true}
  const vh=s.para?7:15,k=1-Math.exp(-dt*(s.para?2.5:1.2));
  s.vx+=(ix*vh-s.vx)*k;s.vz+=(iz*vh-s.vz)*k;
  if(s.para){s.vy+=(-c.paraVel-s.vy)*(1-Math.exp(-dt*3))}else{s.vy=Math.max(-c.quedaMax,s.vy-c.gravQ*dt)}
  s.x+=s.vx*dt;s.z+=s.vz*dt;s.y+=s.vy*dt;
  const g2=alt(s.x,s.z);if(s.y<=g2){s.y=g2;return'pousou'}return'ar'}
 // ---- modelo 3D ----
 function criar(o){
  const R=THREE,c=cfg(),sc=o.sc,gl=o.gltf;
  const g=new R.Group(),mod=gl.scene;mod.scale.setScalar(c.escala);g.add(mod);sc.add(g);
  mod.traverse(n=>{if(n.isMesh){n.frustumCulled=false;n.castShadow=false;n.receiveShadow=false;const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{if(m){m.side=R.DoubleSide}})}});
  const ces=(mod.getObjectByName&&mod.getObjectByName('Cesto'))||null,V=new R.Vector3();
  const mx=new R.AnimationMixer(mod),cl={};(gl.animations||[]).forEach(a=>{cl[a.name]=a});
  if(cl.Ambiente_Loop)mx.clipAction(cl.Ambiente_Loop).play();
  let ab=null;
  const B={g,c,t:0,fase:'espera',aberto:false,x:0,y:c.altura,z:0,rumo:0,vx:0,vz:0,
   // posição do chão do cesto (centro) e raio andável / do buraco, em metros
   piso(){return this.y+c.piso*c.escala},raioAndar:(c.raioCesto-1.3)*c.escala,raioBuraco:c.raioBuraco*c.escala,
   atualizar(dt){this.t+=dt;const p=pos(c,this.t);this.vx=p.dx*c.vel*(p.f<1?1:0);this.vz=p.dz*c.vel*(p.f<1?1:0);
    this.x=p.x;this.z=p.z;this.y=p.y+Math.sin(this.t*.9)*.35;
    const rumo=p.rumo,d=rumo-g.rotation.y;g.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);   // modelo gira para onde vai (suave)
    g.position.set(this.x,this.y,this.z);g.rotation.z=Math.sin(this.t*.7)*.015;
    const f=fase(c,this.t);
    if(f!==this.fase){this.fase=f;if((f==='abrindo')&&cl.AbrirChao){const a=mx.clipAction(cl.AbrirChao);a.reset();a.setLoop(R.LoopOnce,1);a.clampWhenFinished=true;a.play();ab=a}}
    this.aberto=f==='aberto'||f==='fim';mx.update(dt);g.updateMatrixWorld(true)},
   falta(){return Math.max(0,abre(c)-this.t)},
   // segundos desde que o chão começou a abrir (negativo = ainda fechado)
   desdeAbrir(){return this.t-abre(c)},
   // ponto (px,pz em unidades do MODELO, relativo ao eixo do cesto) → mundo, seguindo o cesto de verdade (inclui o balanço da animação Ambiente_Loop)
   ancora(px,pz){if(ces){V.set(px,c.piso,pz);ces.localToWorld(V);if(isFinite(V.x+V.y+V.z))return{x:V.x,y:V.y,z:V.z}}return{x:this.x+px*c.escala,y:this.y+c.piso*c.escala,z:this.z+pz*c.escala}},
   // vetor do mundo (wx,wz) → eixos do cesto (para o analógico andar "dentro" do balão que gira)
   paraLocal(wx,wz){const a=g.rotation.y,co=Math.cos(a),si=Math.sin(a);return{x:wx*co-wz*si,z:wx*si+wz*co}},
   raioU:c.raioCesto-1.3,buracoU:c.raioBuraco,
   dispose(){sc.remove(g);g.traverse(n=>{if(n.isMesh){n.geometry&&n.geometry.dispose();const ms=Array.isArray(n.material)?n.material:[n.material];ms.forEach(m=>{if(m){m.map&&m.map.dispose();m.dispose()}})}});mx.stopAllAction()}};
  B.atualizar(0);g.rotation.y=B.rumo;
  return B}
 // paraquedas (malha simples): abre/fecha em volta de um ponto
 function paraquedas(sc){
  const R=THREE,g=new R.Group(),dome=new R.Mesh(new R.SphereGeometry(2.3,16,8,0,Math.PI*2,0,Math.PI/2),new R.MeshLambertMaterial({color:0xd62828,side:R.DoubleSide}));dome.position.y=3.4;g.add(dome);
  const fx=new R.Mesh(new R.SphereGeometry(2.31,16,8,0,Math.PI*2,0,Math.PI/2),new R.MeshBasicMaterial({color:0xffffff,wireframe:true,side:R.DoubleSide}));fx.position.y=3.4;fx.scale.set(1.001,1.001,1.001);
  const ln=new R.LineSegments(new R.BufferGeometry(),new R.LineBasicMaterial({color:0xeeeeee}));const pts=[];for(let i=0;i<6;i++){const a=i/6*Math.PI*2;pts.push(Math.cos(a)*2.2,3.4,Math.sin(a)*2.2,0,1.5,0)}
  ln.geometry.setAttribute('position',new R.Float32BufferAttribute(pts,3));g.add(ln);g.visible=false;sc.add(g);
  return{g,mostrar(v,x,y,z){g.visible=v;g.position.set(x,y,z)},dispose(){sc.remove(g);g.traverse(n=>{if(n.geometry)n.geometry.dispose();if(n.material)n.material.dispose()})}}}
 const API={CFG,cfg,dur,abre,fase,pos,queda,muro,empurra,criar,paraquedas};
 if(typeof CAOS!=='undefined')CAOS.balao=API;
 if(typeof module!=='undefined')module.exports=API;
})();
