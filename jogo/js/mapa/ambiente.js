/* CAOS BR FPS · AMBIENTE DO MAPA (céu, nuvens, água com profundidade, clima de altitude, árvore de Natal piscando).
   CAOS.ambiente.criar({sc,raiz,cam,hemi,sol}) → {atualizar(dt,pos,altChao,sub), dispose()}.
   Cada parte é isolada em try/catch: se uma falhar, o resto (e a partida) continuam.
   - CÉU: domo com degradê de pôr do sol (cores batem com a luz `sol_poente` do mapa) + disco do sol + ~26 nuvens (sprites macios, fog:false).
   - ÁGUA: o fundo do mar (malha do terreno abaixo de y=0) é tingido por profundidade (turquesa raso → azul-marinho fundo) e há um piso de oceano enorme
     que acompanha o jogador (acaba com os "buracos" onde se via o vazio); a água continua translúcida por cima. Câmera submersa = névoa azul curta.
   - ALTITUDE: de ~10 m a ~38 m de altura do chão: neve caindo (partículas em volta da câmera), névoa mais fria/curta, luz mais fria. Desce = volta ao normal (suave).
   - NATAL: luzes (InstancedMesh) em espiral que piscam em 3 padrões + estrela dourada girando com brilho; dados do nó `natal` do GLB. */
(function(){
 function criar(o){
  const R=THREE,sc=o.sc,raiz=o.raiz,cam=o.cam,hemi=o.hemi,sol=o.sol,fog=sc.fog;
  const parts=[],fnA=[];const tenta=(nome,f)=>{try{f()}catch(e){console.warn('ambiente: '+nome+' falhou',e)}};
  const C=(h)=>new R.Color(h);
  const fogBase={cor:fog.color.clone(),near:fog.near,far:fog.far},hemiBase={c:hemi.color.clone(),i:hemi.intensity},solBase=sol.intensity;
  let ceuMat=null,domo=null,piso=null,neve=null,nevePos=null,neveVel=null,fogCeu=C(0xf0c9a0);
  // ---------- céu ----------
  tenta('céu',()=>{
   ceuMat=new R.ShaderMaterial({side:R.BackSide,depthWrite:false,fog:false,
    uniforms:{topo:{value:C(0x2f6fc4)},meio:{value:C(0x8fc2ee)},hor:{value:C(0xffd9a8)},solDir:{value:new R.Vector3(-.5,.28,.82).normalize()},solCor:{value:C(0xffe9b8)}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 topo,meio,hor,solCor,solDir;varying vec3 d;void main(){float h=clamp(d.y,-.2,1.);'+
     'vec3 c=mix(hor,meio,smoothstep(0.,.22,h));c=mix(c,topo,smoothstep(.18,.85,h));'+
     'float s=max(dot(normalize(d),solDir),0.);c+=solCor*(pow(s,900.)*2.2+pow(s,40.)*.35+pow(s,6.)*.12);'+
     'c=mix(c,hor*.9,smoothstep(0.,-.2,d.y)*0.8);gl_FragColor=vec4(c,1.);}'});
   domo=new R.Mesh(new R.SphereGeometry(800,24,14),ceuMat);domo.renderOrder=-20;domo.frustumCulled=false;sc.add(domo);parts.push(domo);
   // nuvens: textura macia desenhada em canvas
   const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');
   for(const[px,py,r,a]of[[90,70,50,.55],[140,60,56,.6],[185,74,44,.5],[120,80,60,.5],[60,82,34,.4],[205,84,30,.4]]){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,128)}
   const tex=new R.CanvasTexture(cv);const nuvens=[];
   for(let i=0;i<26;i++){const mt=new R.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false,opacity:.55+Math.random()*.35,color:i%3?0xffffff:0xffd9c0});
    const s=new R.Sprite(mt);const a=Math.random()*6.283,rd=300+Math.random()*380,al=90+Math.random()*130;
    s.position.set(Math.cos(a)*rd,al,Math.sin(a)*rd);const w=140+Math.random()*190;s.scale.set(w,w*.42,1);s.renderOrder=-19;s.userData={a,rd,al,v:.004+Math.random()*.01};sc.add(s);nuvens.push(s);parts.push(s)}
   fnA.push((dt,p)=>{for(const s of nuvens){s.userData.a+=s.userData.v*dt;const q=s.userData;s.position.set(p.x+Math.cos(q.a)*q.rd,q.al,p.z+Math.sin(q.a)*q.rd)}domo.position.set(p.x,0,p.z)});
  });
  // ---------- água: fundo tingido por profundidade + piso de oceano ----------
  tenta('água',()=>{
   const raso=C(0x6fd6cf),fundo=C(0x0a2a5c),tmp=new R.Color();
   raiz.traverse(m=>{if(!m.isMesh||!m.parent||!/^terreno_lod/.test(m.name))return;const g=m.geometry,pos=g.attributes.position,col=g.attributes.color;if(!col||g.userData.tingido)return;g.userData.tingido=1;
    for(let i=0;i<pos.count;i++){const y=pos.getY(i);if(y<.3){const t=Math.min(1,Math.max(0,-y/7));tmp.copy(raso).lerp(fundo,Math.pow(t,.7));const k=Math.min(1,Math.max(0,(.3-y)/1.2));
      col.setXYZ(i,col.getX(i)+(tmp.r-col.getX(i))*k,col.getY(i)+(tmp.g-col.getY(i))*k,col.getZ(i)+(tmp.b-col.getZ(i))*k)}}
    col.needsUpdate=true});
   piso=new R.Mesh(new R.PlaneGeometry(3000,3000),new R.MeshBasicMaterial({color:0x0a2a5c,fog:true}));piso.rotation.x=-Math.PI/2;piso.position.y=-9.3;piso.frustumCulled=false;sc.add(piso);parts.push(piso);
   raiz.traverse(m=>{if(m.isMesh&&m.material&&m.material.name==='m_agua'){m.material.opacity=.62;m.material.color&&m.material.color.set(0x2f9fc4);m.material.transparent=true;m.material.depthWrite=false}});
   fnA.push((dt,p)=>{piso.position.x=p.x;piso.position.z=p.z});
  });
  // ---------- neve de altitude ----------
  tenta('neve',()=>{
   const N=900,g=new R.BufferGeometry();nevePos=new Float32Array(N*3);neveVel=new Float32Array(N*2);
   for(let i=0;i<N;i++){nevePos[i*3]=(Math.random()-.5)*60;nevePos[i*3+1]=Math.random()*30;nevePos[i*3+2]=(Math.random()-.5)*60;neveVel[i*2]=1.2+Math.random()*1.6;neveVel[i*2+1]=(Math.random()-.5)*1.5}
   g.setAttribute('position',new R.BufferAttribute(nevePos,3));
   neve=new R.Points(g,new R.PointsMaterial({color:0xffffff,size:.16,transparent:true,opacity:0,depthWrite:false,fog:false,sizeAttenuation:true}));neve.frustumCulled=false;neve.visible=false;sc.add(neve);parts.push(neve);
  });
  // ---------- árvore de Natal ----------
  let natalFn=null;
  tenta('natal',()=>{
   const nd=raiz.getObjectByName('natal');if(!nd||!nd.userData||nd.userData.h==null)return;const u=nd.userData,N=84;
   const inst=new R.InstancedMesh(new R.SphereGeometry(.2,6,4),new R.MeshBasicMaterial({color:0xffffff}),N);inst.frustumCulled=false;const d=new R.Object3D(),cores=[C(0xff3b3b),C(0xffd23c),C(0x3bd0ff),C(0x6dff6d),C(0xff7bd8)],ph=[];
   for(let i=0;i<N;i++){const t=(i+.5)/N,y=u.y0+1.3+t*(u.h-3.4),rr=u.r*(1-(y-u.y0)/u.h)*.93+.15,a=i*2.399;d.position.set(u.cx+Math.cos(a)*rr,y,u.cz+Math.sin(a)*rr);d.updateMatrix();inst.setMatrixAt(i,d.matrix);ph.push(i%3);inst.setColorAt(i,cores[i%5])}
   sc.add(inst);parts.push(inst);
   // estrela de 5 pontas (extrusão) + brilho
   const sh=new R.Shape(),ro=1.5,ri=.62;for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?ri:ro;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();
   const est=new R.Mesh(new R.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false}),new R.MeshBasicMaterial({color:0xffd23c}));est.position.set(u.cx,u.y0+u.h+.9,u.cz);sc.add(est);parts.push(est);
   const gc=document.createElement('canvas');gc.width=gc.height=64;const gx=gc.getContext('2d'),gg=gx.createRadialGradient(32,32,0,32,32,32);gg.addColorStop(0,'rgba(255,230,130,.95)');gg.addColorStop(1,'rgba(255,200,60,0)');gx.fillStyle=gg;gx.fillRect(0,0,64,64);
   const brilho=new R.Sprite(new R.SpriteMaterial({map:new R.CanvasTexture(gc),transparent:true,depthWrite:false,blending:R.AdditiveBlending,fog:false}));brilho.position.copy(est.position);brilho.position.z+=.25;sc.add(brilho);parts.push(brilho);
   let acc=0,passo=0;
   natalFn=(dt,p)=>{const dd=Math.hypot(p.x-u.cx,p.z-u.cz);inst.visible=est.visible=brilho.visible=dd<380;if(!inst.visible)return;
    est.rotation.y+=dt*.8;const pul=1+Math.sin(performance.now()*.004)*.18;brilho.scale.set(7*pul,7*pul,1);
    acc+=dt;if(acc<.18)return;acc=0;passo++;
    for(let i=0;i<N;i++){const g=ph[i];let on;if(g===0)on=((passo+i)%6)<3;else if(g===1)on=((passo>>1)+i)%4!==0;else on=Math.sin(passo*.9+i*1.7)>-.2;
     inst.setColorAt(i,on?cores[(i+(passo>>2))%5]:cores[0].clone().multiplyScalar(.08))}
    inst.instanceColor.needsUpdate=true};
  });
  // ---------- clima de altitude (neve, névoa e luz) ----------
  let clima=0;const cNeblina=C(0xdfe9f5),cHemi=C(0xcfe0ff);
  function atualizar(dt,p,alt,sub){
   for(const f of fnA)try{f(dt,p)}catch(_){}
   if(natalFn)try{natalFn(dt,p)}catch(_){}
   const alvo=Math.min(1,Math.max(0,(alt-8)/30));clima+=(alvo-clima)*(1-Math.exp(-dt*1.2));
   // névoa: cor do horizonte do pôr do sol embaixo; branco-azulado nas alturas; azul curta debaixo d'água
   if(sub){fog.color.setHex(0x1b6f9a);fog.near=1;fog.far=45}
   else{fog.color.copy(fogBase.cor).lerp(cNeblina,clima);fog.near=fogBase.near*(1-.45*clima);fog.far=fogBase.far*(1-.4*clima)}
   hemi.color.copy(hemiBase.c).lerp(cHemi,clima);sol.intensity=solBase*(1-.25*clima);
   if(ceuMat){ceuMat.uniforms.topo.value.setHex(0x2f6fc4).lerp(C(0x56708f),clima*.6)}
   if(neve){const op=Math.min(.9,clima*1.1);neve.visible=op>.02&&!sub;if(neve.visible){neve.material.opacity=op;neve.position.set(p.x,p.y-8,p.z);
     for(let i=0;i<nevePos.length/3;i++){let x=nevePos[i*3]+neveVel[i*2+1]*dt,y=nevePos[i*3+1]-neveVel[i*2]*dt,z=nevePos[i*3+2]+Math.sin(y*.5+i)*dt*.4;if(y<0)y+=30;if(x>30)x-=60;else if(x<-30)x+=60;if(z>30)z-=60;else if(z<-30)z+=60;nevePos[i*3]=x;nevePos[i*3+1]=y;nevePos[i*3+2]=z}
     neve.geometry.attributes.position.needsUpdate=true}}
  }
  function dispose(){for(const x of parts){try{sc.remove(x);x.geometry&&x.geometry.dispose();const ms=Array.isArray(x.material)?x.material:[x.material];ms.forEach(q=>{if(q){q.map&&q.map.dispose();q.dispose()}})}catch(_){}}
   fog.color.copy(fogBase.cor);fog.near=fogBase.near;fog.far=fogBase.far}
  return{atualizar,dispose,get clima(){return clima}};
 }
 if(typeof CAOS!=='undefined')CAOS.ambiente={criar};
})();
