/* CAOS BR FPS · MÓVEIS DENTRO DAS CASAS (v80). Gera, na hora da partida, móveis simples (cama, sofá, mesa com cadeiras, estante, TV, armário, balcão, abajur, planta, tapete)
   dentro dos retângulos de `pegadas_casas` (nó do GLB do mapa: `userData.casas` = [[x0,z0,x1,z1],...] em metros).
   REGRAS: (1) cada móvel só entra onde as células estão livres no mapa de colisão (paredes, escadas...); (2) depois de colocar, um teste de caminho com a MESMA forma do corpo (9 sondas, raio .3)
   confere que tudo o que era alcançável dentro da casa continua alcançável a partir de FORA: se o móvel fecharia uma porta ou um corredor, ele é descartado; (3) móveis sólidos entram na colisão
   (G.bloq/G.topo são "embrulhados": jogador, bots e tiros respeitam) e o tapete não tem colisão. Sorteio com semente fixa por casa: sempre a mesma decoração.
   Lógica pura de colocação testável no node (testes/casas.test.js): CAOS.casas.planejar(G,retangulos). O desenho (three.js) é montar(). */
(function(){
 const RAIO=.3,SONDAS=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[.7,-.7],[-.7,.7],[-.7,-.7]];
 // catálogo: w (x local) × d (z local, frente = +z), h altura; sol = entra na colisão; peso = quanto "ocupa a parede"
 const CAT={
  tapete:{w:2.2,d:1.5,h:.02,sol:0,meio:1},
  cama:{w:1.1,d:2.1,h:.9,sol:1},sofa:{w:1.9,d:.85,h:.85,sol:1},mesa:{w:1.5,d:1.5,h:.8,sol:1,meio:1},estante:{w:1.3,d:.4,h:1.9,sol:1},
  tv:{w:1.3,d:.5,h:1.1,sol:1},armario:{w:1.1,d:.55,h:2.0,sol:1},balcao:{w:1.8,d:.65,h:.95,sol:1},abajur:{w:.4,d:.4,h:1.5,sol:1},planta:{w:.55,d:.55,h:1.1,sol:1},
  cadeira:{w:.5,d:.5,h:.9,sol:1}};
 const ORDEM=['tapete','estante','sofa','abajur','tv','planta','armario','balcao','cama','mesa','cadeira','abajur','planta','estante','planta','abajur'];
 function rng(s){let a=(s*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
 const corpoLivre=(G,x,z)=>SONDAS.every(q=>!G.bloq(x+q[0]*RAIO,z+q[1]*RAIO));
 // quantas células (passo .25) de dentro do retângulo estendido são alcançáveis a partir de fora (com a forma real do corpo)
 function alcance(G,r){
  const P=.25,x0=r[0]-2.5,z0=r[1]-2.5,x1=r[2]+2.5,z1=r[3]+2.5,nx=Math.ceil((x1-x0)/P),nz=Math.ceil((z1-z0)/P),vis=new Uint8Array(nx*nz),q=[];
  const ok=(i,j)=>i>=0&&j>=0&&i<nx&&j<nz&&corpoLivre(G,x0+(i+.5)*P,z0+(j+.5)*P);
  // sementes: células livres na borda de fora
  for(let i=0;i<nx;i++)for(const j of[0,nz-1])if(ok(i,j)){vis[j*nx+i]=1;q.push(i,j)}
  for(let j=0;j<nz;j++)for(const i of[0,nx-1])if(ok(i,j)&&!vis[j*nx+i]){vis[j*nx+i]=1;q.push(i,j)}
  for(let k=0;k<q.length;k+=2){const i=q[k],j=q[k+1];for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=nx||v>=nz||vis[v*nx+u])continue;if(ok(u,v)){vis[v*nx+u]=1;q.push(u,v)}}}
  const S=new Set();for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)if(vis[j*nx+i]){const x=x0+(i+.5)*P,z=z0+(j+.5)*P;if(x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])S.add(j*nx+i)}
  return{S,nx,x0,z0,P};
 }
 // planejamento (sem three.js): devolve [{k,x,z,rot,w,d,h,sol}] por casa. `G` precisa de bloq(x,z) e altura(x,z); móveis aceitos entram em G (embrulho) à medida que são colocados.
 function planejar(G,casas){
  const planos=[];
  casas.forEach((r,ci)=>{
   const R=rng(ci+7),lista=[],area=(r[2]-r[0]-.6)*(r[3]-r[1]-.6),n=Math.max(3,Math.min(11,Math.round(area/2.2)));
   const base=alcance(G,r);if(base.S.size<12){planos.push(lista);return}
   for(let t=0;t<n*3&&lista.length<n;t++){
    const k=ORDEM[t%ORDEM.length],c=CAT[k],cand=[];if(k==='tapete'&&lista.some(m=>m.k==='tapete'))continue;
    for(let s=0;s<140;s++){
     const rot=Math.floor(R()*4),w=rot%2?c.d:c.w,d=rot%2?c.w:c.d;
     const x=r[0]+.3+w/2+R()*Math.max(0,r[2]-r[0]-.6-w),z=r[1]+.3+d/2+R()*Math.max(0,r[3]-r[1]-.6-d);
     if(x-w/2<r[0]+.25||x+w/2>r[2]-.25||z-d/2<r[1]+.25||z+d/2>r[3]-.25)continue;
     // chão livre sob o móvel (margem .12) e nenhum outro móvel em cima
     let livre=true;for(let a=-w/2-.05;a<=w/2+.05&&livre;a+=.25)for(let b=-d/2-.05;b<=d/2+.05;b+=.25)if(G.bloq(x+a,z+b)){livre=false;break}
     if(!livre)continue;
     const h0=G.altura(x-w/2,z-d/2),h1=G.altura(x+w/2,z+d/2);if(Math.abs(h0-h1)>.12)continue;   // piso plano
     // preferência: perto da parede (menor folga) — o tapete e a mesa preferem o meio
     let folga=9;for(const dd of[[1,0],[-1,0],[0,1],[0,-1]])for(let m=.1;m<1.2;m+=.1)if(G.bloq(x+dd[0]*(w/2+m),z+dd[1]*(d/2+m))){folga=Math.min(folga,m);break}
     cand.push({sc:c.meio?-Math.abs(folga-1.2):-folga+R()*.3,x,z,rot,w,d});
    }
    cand.sort((p,q)=>q.sc-p.sc);let it=null;
    for(const melhor of cand.slice(0,8)){
     const cur={k,x:melhor.x,z:melhor.z,rot:melhor.rot,w:melhor.w,d:melhor.d,h:c.h,sol:c.sol,y:G.altura(melhor.x,melhor.z)};
     if(c.sol){
      G._dec=G._dec||new Map();const N=G.N,x0=G.x0,z0=G.z0,pos=[];
      for(let a=cur.x-cur.w/2+.01;a<cur.x+cur.w/2;a+=.25)for(let b=cur.z-cur.d/2+.01;b<cur.z+cur.d/2;b+=.25){const i=Math.floor((a-x0)*2),j=Math.floor((b-z0)*2);pos.push(j*N+i)}
      pos.push(Math.floor((cur.x+cur.w/2-.01-x0)*2)+Math.floor((cur.z+cur.d/2-.01-z0)*2)*N);
      const ant=pos.map(p=>[p,G._dec.get(p)]);
      for(const p of pos)G._dec.set(p,Math.max(G._dec.get(p)||0,c.h));
      // teste de caminho: tudo o que era alcançável continua (menos as células sob o móvel)
      const dep=alcance(G,r);let perdeu=false;for(const v of base.S)if(!dep.S.has(v)){const i=v%base.nx,j=(v-i)/base.nx,x=base.x0+(i+.5)*base.P,z=base.z0+(j+.5)*base.P;
        if(!(Math.abs(x-cur.x)<cur.w/2+.8&&Math.abs(z-cur.z)<cur.d/2+.8)){perdeu=true;break}}
      if(perdeu){for(const[p,v]of ant){if(v===undefined)G._dec.delete(p);else G._dec.set(p,v)}continue}
     }
     it=cur;break;
    }
    if(!it)continue;
    lista.push(it);
   }
   planos.push(lista);
  });
  return planos;
 }
 // embrulha G.bloq/G.topo para enxergar os móveis sólidos (uma vez só)
 function embrulhar(G){
  if(G._emb||!G._dec)return;G._emb=1;const b=G.bloq,t=G.topo,N=G.N,x0=G.x0,z0=G.z0;
  G.bloq=(x,z)=>{if(b(x,z))return true;const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);return G._dec.has(j*N+i)};
  G.topo=(x,z)=>{const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2),d=G._dec.get(j*N+i);return d?Math.max(d,t(x,z)):t(x,z)};
 }
 // planejar() usa G.bloq já com os móveis anteriores: precisa do embrulho ligado ANTES (G._dec é criado no 1º móvel sólido)
 function planejarTudo(G,casas){G._dec=new Map();embrulhar(G);return planejar(G,casas)}

 // ---------- desenho ----------
 function montar(R,sc,G,planos){
  const mt={};const M=(c)=>mt[c]||(mt[c]=new R.MeshLambertMaterial({color:c}));
  const caixa=(g,w,h,d,x,y,z,c)=>{const m=new R.Mesh(new R.BoxGeometry(w,h,d),M(c));m.position.set(x,y+h/2,z);g.add(m);return m};
  const cil=(g,r0,r1,h,x,y,z,c,seg)=>{const m=new R.Mesh(new R.CylinderGeometry(r0,r1,h,seg||10),M(c));m.position.set(x,y+h/2,z);g.add(m);return m};
  const F={
   tapete:(g,c)=>{caixa(g,c.w,.02,c.d,0,0,0,0x8a2f3a);caixa(g,c.w-.3,.022,c.d-.3,0,0,0,0xd8b46a)},
   cama:(g,c)=>{caixa(g,c.w,.35,c.d,0,.1,0,0x6b4a2a);caixa(g,c.w-.1,.18,c.d-.35,0,.45,.1,0xe9e4d6);caixa(g,c.w-.15,.07,.7,0,.63,.3,0x3b5b8c);caixa(g,.8,.14,.35,0,.63,-.75,0xffffff);caixa(g,c.w,.9,.1,0,.1,-c.d/2+.05,0x4d3420)},
   sofa:(g,c)=>{caixa(g,c.w,.4,c.d,0,0,0,0x3d4f6b);caixa(g,c.w,.5,.22,0,.4,-c.d/2+.11,0x34445c);caixa(g,.22,.28,c.d-.2,-c.w/2+.11,.4,.05,0x34445c);caixa(g,.22,.28,c.d-.2,c.w/2-.11,.4,.05,0x34445c);caixa(g,.6,.12,.55,-.45,.4,.1,0x56688a);caixa(g,.6,.12,.55,.45,.4,.1,0x56688a)},
   mesa:(g,c)=>{caixa(g,1.1,.06,.9,0,.72,0,0x8a5a32);for(const[x,z]of[[-.5,-.4],[.5,-.4],[-.5,.4],[.5,.4]])caixa(g,.07,.72,.07,x,0,z,0x5a3a22);
    for(const[x,z,r]of[[0,.72,0],[0,-.72,Math.PI]]){const s=new R.Group();s.position.set(x,0,z);s.rotation.y=r;caixa(s,.42,.05,.42,0,.45,0,0x7a4a28);caixa(s,.42,.5,.05,0,.45,-.19,0x7a4a28);for(const[a,b]of[[-.17,-.17],[.17,-.17],[-.17,.17],[.17,.17]])caixa(s,.04,.45,.04,a,0,b,0x5a3a22);g.add(s)}
    cil(g,.1,.1,.2,0,.78,0,0xe9e4d6);cil(g,.04,.04,.28,0,.98,0,0x3f8f4f,6)},
   estante:(g,c)=>{caixa(g,c.w,c.h,c.d,0,0,0,0x6b4a2a);const cs=[0xb23a3a,0x3a6bb2,0xd8b46a,0x3f8f4f,0x8a5ab2];for(let p=0;p<4;p++)for(let i=0;i<7;i++)caixa(g,.1,.28+((i*7+p)%3)*.04,.3,-c.w/2+.14+i*.17,.2+p*.45,.03,cs[(i+p)%5])},
   tv:(g,c)=>{caixa(g,c.w,.5,c.d,0,0,0,0x4a2f1c);caixa(g,1.0,.6,.06,0,.5,0,0x111114);caixa(g,.92,.52,.02,0,.54,.04,0x1b2b3b)},
   armario:(g,c)=>{caixa(g,c.w,c.h,c.d,0,0,0,0x7a5230);caixa(g,.04,c.h-.2,.02,0,.1,c.d/2,0x4a2f1c);caixa(g,.06,.2,.04,-.1,1.0,c.d/2,0xd8b46a);caixa(g,.06,.2,.04,.1,1.0,c.d/2,0xd8b46a)},
   balcao:(g,c)=>{caixa(g,c.w,.9,c.d,0,0,0,0xcfc6b2);caixa(g,c.w+.04,.05,c.d+.04,0,.9,0,0x3a3a3f);cil(g,.14,.14,.18,-.4,.95,0,0xb0b0b8);caixa(g,.5,.04,.4,.4,.95,0,0x222226)},
   abajur:(g,c)=>{cil(g,.14,.16,.05,0,0,0,0x2f2f33);cil(g,.025,.025,1.1,0,.05,0,0x2f2f33,6);const l=cil(g,.12,.2,.28,0,1.15,0,0xf2dba0);l.material=new R.MeshBasicMaterial({color:0xf5df9a})},
   planta:(g,c)=>{cil(g,.2,.15,.4,0,0,0,0x9b5b3a);cil(g,.04,.04,.3,0,.4,0,0x4a6b2a,5);const f=new R.Mesh(new R.SphereGeometry(.3,8,6),M(0x3f8f4f));f.position.set(0,.8,0);f.scale.set(1,1.1,1);g.add(f)},
   cadeira:(g,c)=>{caixa(g,.46,.05,.46,0,.45,0,0x7a4a28);caixa(g,.46,.5,.05,0,.45,-.2,0x7a4a28);for(const[a,b]of[[-.19,-.19],[.19,-.19],[-.19,.19],[.19,.19]])caixa(g,.04,.45,.04,a,0,b,0x5a3a22)}};
  // v81: junta todas as peças de uma casa em 1 malha por material (antes eram ~800 malhas soltas = muitas chamadas de desenho)
  const extras=[];
  function mesclar(gc){
   gc.updateMatrixWorld(true);const por=new Map(),ms=[];gc.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.index)ms.push(o)});
   for(const o of ms){const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,I=g.index,nm=new R.Matrix3().getNormalMatrix(o.matrixWorld);let e=por.get(o.material);if(!e){e={p:[],n:[],i:[],v:0};por.set(o.material,e)}
    const v=new R.Vector3();for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld);e.p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,k).applyMatrix3(nm).normalize();e.n.push(v.x,v.y,v.z)}
    for(let k=0;k<I.count;k++)e.i.push(I.getX(k)+e.v);e.v+=P.count;o.geometry.dispose()}
   while(gc.children.length)gc.remove(gc.children[0]);
   for(const[mat,e]of por){const g=new R.BufferGeometry();g.setAttribute('position',new R.Float32BufferAttribute(e.p,3));g.setAttribute('normal',new R.Float32BufferAttribute(e.n,3));g.setIndex(e.v>65000?new R.Uint32BufferAttribute(e.i,1):new R.Uint16BufferAttribute(e.i,1));
    const m=new R.Mesh(g,mat);m.matrixAutoUpdate=false;m.updateMatrix();gc.add(m);if(!Object.values(mt).includes(mat))extras.push(mat)}}
  const raiz=new R.Group();raiz.name='moveis_casas';const grupos=[];let n=0;
  planos.forEach((lista,ci)=>{const gc=new R.Group();let cx=0,cz=0;
   lista.forEach(it=>{const c=CAT[it.k],g=new R.Group();F[it.k](g,c);g.position.set(it.x,it.y,it.z);g.rotation.y=it.rot*Math.PI/2;gc.add(g);cx=it.x;cz=it.z;n++});
   try{mesclar(gc)}catch(err){console.warn("mesclar móveis falhou",err)}gc.userData.c=[cx,cz];raiz.add(gc);grupos.push(gc)});
  sc.add(raiz);
  return{raiz,total:n,atualizar(p){for(const g of grupos){const c=g.userData.c;g.visible=Math.hypot(p.x-c[0],p.z-c[1])<110}},
   dispose(){sc.remove(raiz);raiz.traverse(o=>{if(o.geometry)o.geometry.dispose()});Object.values(mt).forEach(m=>m.dispose());extras.forEach(m=>m.dispose())}};
 }
 const API={CAT,planejar:planejarTudo,montar,alcance};
 if(typeof CAOS!=='undefined')CAOS.casas=API;
 if(typeof module!=='undefined')module.exports=API;
})();
