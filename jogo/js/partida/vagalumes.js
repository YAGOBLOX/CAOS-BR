/* CAOS BR FPS · v89 · VAGALUMES: pontinhos de luz verde-amarelada voando em volta de alguns cantos do mapa (perto de casas e em pontos de mato espalhados).
   Brilham mais à noite (amb.dia) e piscam. Só um THREE.Points (sem luzes de verdade), custo mínimo. CAOS.vagalumes.criar({sc,G,casas,amb}) → {atualizar(dt,p),dispose()} */
CAOS.vagalumes=(function(){
 const rng=s=>{let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
 function pontos(G,casas,nCasa,nMato,sem){const R=rng(sem||89),out=[],LIM=G.LIM||300,ok=(x,z)=>{const h=G.altura(x,z);return h>.4&&h<40&&!G.bloq(x,z)&&out.every(p=>Math.hypot(p[0]-x,p[1]-z)>14)};
  for(let t=0;t<nCasa*60&&out.length<nCasa&&casas&&casas.length;t++){const r=casas[Math.floor(R()*casas.length)],a=R()*6.2832,d=3+R()*4,x=(r[0]+r[2])/2+Math.cos(a)*((r[2]-r[0])/2+d),z=(r[1]+r[3])/2+Math.sin(a)*((r[3]-r[1])/2+d);if(ok(x,z))out.push([x,z])}
  const n0=out.length;for(let t=0;t<nMato*80&&out.length<n0+nMato;t++){const x=(R()*2-1)*LIM*.9,z=(R()*2-1)*LIM*.9;if(ok(x,z))out.push([x,z])}
  return out}
 function brilho(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(255,255,230,1)');g.addColorStop(.25,'rgba(210,255,120,.7)');g.addColorStop(1,'rgba(160,255,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c}
 function criar(o){const R=THREE,G=o.G,sc=o.sc,P=pontos(G,o.casas,12,18),POR=7,N=P.length*POR;
  const pos=new Float32Array(N*3),cor=new Float32Array(N*3),fl=[];
  for(let i=0;i<P.length;i++)for(let k=0;k<POR;k++){fl.push({cx:P[i][0],cz:P[i][1],cy:G.altura(P[i][0],P[i][1]),r:1.2+Math.random()*2.6,h:.5+Math.random()*2.2,a:Math.random()*6.28,b:.3+Math.random()*.6,c:.25+Math.random()*.5,f:1+Math.random()*2.5,ph:Math.random()*6.28})}
  const geo=new R.BufferGeometry();geo.setAttribute('position',new R.BufferAttribute(pos,3));geo.setAttribute('color',new R.BufferAttribute(cor,3));
  const tex=new R.CanvasTexture(brilho()),mat=new R.PointsMaterial({size:.55,map:tex,vertexColors:true,transparent:true,depthWrite:false,blending:R.AdditiveBlending,sizeAttenuation:true}),pts=new R.Points(geo,mat);pts.frustumCulled=false;sc.add(pts);
  let t=0;
  return{pontos:P,
   atualizar(dt){t+=dt;const noite=o.amb?Math.max(0,1-o.amb.dia):.5,base=.25+.75*noite;
    for(let i=0;i<N;i++){const f=fl[i];pos[i*3]=f.cx+Math.sin(t*f.b+f.a)*f.r;pos[i*3+2]=f.cz+Math.cos(t*f.c+f.ph)*f.r;pos[i*3+1]=f.cy+f.h+Math.sin(t*f.f+f.ph)*.35;
     const pisca=.35+.65*Math.max(0,Math.sin(t*f.f*1.7+f.ph)),v=base*pisca;cor[i*3]=v;cor[i*3+1]=v;cor[i*3+2]=v*.55}
    geo.attributes.position.needsUpdate=true;geo.attributes.color.needsUpdate=true},
   dispose(){sc.remove(pts);geo.dispose();mat.dispose();tex.dispose()}};
 }
 return{criar,pontos};
})();
