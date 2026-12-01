/* CAOS BR FPS · BARCO. Lançamentos nos nós `spawn_veiculo_barco` do GLB (x, z, ry). O modelo é montado aqui em código (casco vermelho/branco, banco, painel, motor).
   Lógica pura em CAOS.barco.passo() (sem three.js, testável no node). O jogador chega perto (≤ 4 m), toca EMBARCAR: senta no banco, dirige com o analógico
   (cima/baixo = acelera/ré, lados = curva) e toca SAIR para descer ao lado do barco (na água, nada). Velejar entre as ilhas = só em água funda (≤ -1,4 m).
   O barco bate (e quica) em terra, em píer e no limite do mundo. */
(function(){
 const VMAX=13,RE=-4,ACEL=.9,ARRASTO=.35,PROA=2.7,POPA=-2.4,LADO=1.05,PROF=-1.4,LIM=314;
 const fwd=r=>[Math.cos(r),-Math.sin(r)];
 function ok(G,x,z,r){const f=fwd(r),l=[-f[1],f[0]];
  for(const[a,b]of[[PROA,0],[POPA,0],[0,LADO],[0,-LADO],[PROA*.6,LADO*.8],[PROA*.6,-LADO*.8],[POPA*.7,LADO*.8],[POPA*.7,-LADO*.8]]){
   const px=x+f[0]*a+l[0]*b,pz=z+f[1]*a+l[1]*b;if(Math.abs(px)>LIM||Math.abs(pz)>LIM)return false;if(G.altura(px,pz)>PROF||G.bloq(px,pz))return false}
  return true}
 // ix: curva (+direita) · iy: acelerador (+frente, − ré) · devolve o barco (b={x,z,rot,v,w})
 function passo(G,b,ix,iy,dt){
  const alvo=iy>0?VMAX*iy:iy<0?RE*-iy:0;b.v+=(alvo-b.v)*(1-Math.exp(-dt*(iy?ACEL:ARRASTO)));
  const gira=-ix*dt*(.55+Math.min(Math.abs(b.v),VMAX)*.07)*(b.v<-.3?-1:1)*Math.min(1,Math.abs(b.v)/2+.25);
  let r=b.rot+gira;if(ok(G,b.x,b.z,r))b.rot=r;
  const f=fwd(b.rot),nx=b.x+f[0]*b.v*dt,nz=b.z+f[1]*b.v*dt;
  if(ok(G,nx,nz,b.rot)){b.x=nx;b.z=nz}else{b.v*=-.35}
  b.w=(b.w||0)+(gira/Math.max(dt,1e-3)*Math.abs(b.v)*.012-(b.w||0))*(1-Math.exp(-dt*4));   // adernar nas curvas
  return b}
 function modelo(R){
  const g=new R.Group(),M=(c,e)=>new R.MeshLambertMaterial(Object.assign({color:c},e||{}));
  const casco=new R.Shape();casco.moveTo(-2.6,-1.05);casco.lineTo(1.4,-1.05);casco.quadraticCurveTo(2.8,-.6,3.05,0);casco.quadraticCurveTo(2.8,.6,1.4,1.05);casco.lineTo(-2.6,1.05);casco.closePath();
  const geo=new R.ExtrudeGeometry(casco,{depth:.95,bevelEnabled:false});geo.rotateX(-Math.PI/2);   // extrusão sobe em +y
  const h=new R.Mesh(geo,M(0xc62828));h.position.y=-.35;g.add(h);
  const faixa=new R.Mesh(new R.BoxGeometry(5.7,.18,2.12),M(0xf4f4f4));faixa.position.set(.2,.52,0);g.add(faixa);
  const fundo=new R.Mesh(new R.BoxGeometry(5.1,.5,1.9),M(0x6b1111));fundo.position.set(-.1,-.5,0);g.add(fundo);
  const deck=new R.Mesh(new R.BoxGeometry(4.6,.1,1.75),M(0xb98a52));deck.position.set(-.2,.33,0);g.add(deck);
  const banco=new R.Mesh(new R.BoxGeometry(.7,.28,1.3),M(0xf4f4f4));banco.position.set(-.6,.6,0);g.add(banco);
  const encosto=new R.Mesh(new R.BoxGeometry(.14,.55,1.3),M(0xf4f4f4));encosto.position.set(-.98,.95,0);g.add(encosto);
  const painel=new R.Mesh(new R.BoxGeometry(.5,.45,1.5),M(0x2b2f36));painel.position.set(.55,.6,0);g.add(painel);
  const vidro=new R.Mesh(new R.BoxGeometry(.08,.55,1.45),M(0x9fd8ff,{transparent:true,opacity:.45}));vidro.position.set(.85,1,0);vidro.rotation.z=-.5;g.add(vidro);
  const volante=new R.Mesh(new R.TorusGeometry(.2,.03,6,14),M(0x111111));volante.position.set(.38,.95,0);volante.rotation.y=Math.PI/2;volante.rotation.x=.5;g.add(volante);
  const motor=new R.Mesh(new R.BoxGeometry(.5,.7,.5),M(0x333a44));motor.position.set(-2.8,.25,0);g.add(motor);
  const hel=new R.Mesh(new R.BoxGeometry(.1,.1,.7),M(0x999999));hel.position.set(-3.1,-.3,0);g.add(hel);g.userData.helice=hel;
  g.userData.assento={x:-.6,y:.75,z:0};
  return g}
 // cria os barcos a partir dos nós do GLB
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,barcos=[];
  o.raiz.traverse(n=>{const u=n.userData;if(u&&u.tipo==='spawn_veiculo_barco'){const wp=new R.Vector3();n.getWorldPosition(wp);
   const m=modelo(R);m.rotation.y=u.ry||0;sc.add(m);const b={id:n.name,x:wp.x,z:wp.z,rot:u.ry||0,v:0,w:0,mesh:m,piloto:false,t:Math.random()*6};m.position.set(b.x,0,b.z);barcos.push(b)}});
  const ceu=new R.Vector3();
  function visual(b,dt){b.t+=dt;const ond=Math.sin(b.t*1.7)*.07+Math.sin(b.t*.9+b.x*.05)*.05;
   b.mesh.position.set(b.x,ond+.02,b.z);b.mesh.rotation.set(0,b.rot,0);b.mesh.rotation.x=-b.w*.5+Math.sin(b.t*1.3)*.02;b.mesh.rotation.z=-Math.min(.12,Math.abs(b.v)*.012)+Math.sin(b.t*1.1)*.015;b.mesh.userData.helice.rotation.z+=dt*Math.abs(b.v)*3}
  return{barcos,
   perto(x,z,raio){let m=null,md=raio||4;for(const b of barcos){if(b.piloto)continue;const d=Math.hypot(b.x-x,b.z-z);if(d<md){md=d;m=b}}return m},
   // assento no mundo (para posicionar o jogador sentado)
   assento(b){const a=b.mesh.userData.assento,f=fwd(b.rot),l=[-f[1],f[0]];return{x:b.x+f[0]*a.x+l[0]*a.z,y:b.mesh.position.y+a.y,z:b.z+f[1]*a.x+l[1]*a.z}},
   // ponto para o jogador descer (ao lado do barco, no lado direito)
   saida(b){const f=fwd(b.rot);return{x:b.x-f[1]*2.4,z:b.z+f[0]*2.4}},
   atualizar(dt,ix,iy){for(const b of barcos){if(b.piloto)passo(G,b,ix,iy,dt);else{b.v*=Math.exp(-dt*1.5)}visual(b,dt)}},
   dispose(){for(const b of barcos){sc.remove(b.mesh);b.mesh.traverse(q=>{if(q.isMesh){q.geometry.dispose();q.material.dispose()}})}barcos.length=0}}
 }
 const API={passo,ok,criar,fwd};
 if(typeof CAOS!=='undefined')CAOS.barco=API;
 if(typeof module!=='undefined')module.exports=API;
})();
