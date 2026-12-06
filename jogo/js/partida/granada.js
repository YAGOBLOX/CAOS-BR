/* CAOS BR FPS · GRANADAS (v81). Arremesso em arco (gravidade, quica no chão e nas paredes), explode 2,2 s depois com bola de fogo + clarão.
   Quem lança (jogador ou bot) passa `quem`; ao explodir chama aoExplodir({x,y,z},quem) e o jogo aplica o dano (alcance RAIO, falloff linear, parede protege).
   Lógica pura (passo da física) em CAOS.granadas.passo(G,g,dt) para teste no node. */
(function(){
 const GRAV=16,RAIO=7,PAVIO=2.2;
 function passo(G,g,dt){
  g.vy-=GRAV*dt;const n=Math.max(1,Math.ceil(Math.hypot(g.vx,g.vz,g.vy)*dt/.25));
  for(let k=0;k<n;k++){const h=dt/n,nx=g.x+g.vx*h,nz=g.z+g.vz*h,ny=g.y+g.vy*h;
   const solo=G.altura(nx,nz),topo=G.bloq(nx,nz)?solo+((G.topo&&G.topo(nx,nz))||3.5):solo;
   if(G.bloq(nx,nz)&&ny<topo&&ny>solo-.2&&G.altura(g.x,g.z)<ny-.1&&!G.bloq(g.x,g.z)){   // bateu numa parede/móvel: reflete na horizontal
    const ax=G.bloq(nx,g.z),az=G.bloq(g.x,nz);if(ax||!az)g.vx*=-.4;if(az||!ax)g.vz*=-.4;if(!ax&&!az){g.vx*=-.4;g.vz*=-.4}g.vy*=.8;continue}
   g.x=nx;g.z=nz;g.y=ny;
   const piso=Math.max(G.altura(g.x,g.z),-.3);if(g.y<piso+.1){g.y=piso+.1;if(g.vy<0){g.vy=-g.vy*.38;g.vx*=.62;g.vz*=.62;if(Math.abs(g.vy)<1.2)g.vy=0}}}
  return g}
 function criar(o){
  const R=THREE,sc=o.sc,G=o.G,vivas=[],fx=[],gE=new R.SphereGeometry(.12,10,8),mE=new R.MeshLambertMaterial({color:0x3d5a2a}),gF=new R.SphereGeometry(1,14,10);
  return{vivas,
   lancar(x,y,z,dx,dy,dz,vel,quem){const m=new R.Mesh(gE,mE);sc.add(m);vivas.push({x,y,z,vx:dx*vel,vy:dy*vel,vz:dz*vel,t:PAVIO,m,quem})},
   atualizar(dt){
    for(let i=vivas.length-1;i>=0;i--){const g=vivas[i];passo(G,g,dt);g.m.position.set(g.x,g.y,g.z);g.m.rotation.x+=dt*9;g.t-=dt;
     if(g.t<=0){sc.remove(g.m);vivas.splice(i,1);
      const fm=new R.MeshBasicMaterial({color:0xffa030,transparent:true,opacity:.9,depthWrite:false}),f=new R.Mesh(gF,fm);f.position.set(g.x,g.y+.3,g.z);sc.add(f);
      const lz=new R.PointLight(0xffa040,2.2,28);lz.position.copy(f.position);sc.add(lz);fx.push({f,fm,lz,t:.55});
      o.aoExplodir&&o.aoExplodir({x:g.x,y:g.y,z:g.z},g.quem)}}
    for(let i=fx.length-1;i>=0;i--){const e=fx[i];e.t-=dt;if(e.t<=0){sc.remove(e.f);sc.remove(e.lz);e.fm.dispose();fx.splice(i,1);continue}
     const u=1-e.t/.55;e.f.scale.setScalar(.6+u*RAIO*.55);e.fm.opacity=.9*(1-u);e.lz.intensity=2.2*(1-u)}},
   dispose(){for(const g of vivas)sc.remove(g.m);for(const e of fx){sc.remove(e.f);sc.remove(e.lz);e.fm.dispose()}vivas.length=fx.length=0;gE.dispose();mE.dispose();gF.dispose()}};
 }
 const API={RAIO,PAVIO,GRAV,passo,criar};
 if(typeof CAOS!=='undefined')CAOS.granadas=API;
 if(typeof module!=='undefined')module.exports=API;
})();
