/* CAOS BR FPS · AMBIENTE DO MAPA (dia/noite, céu, nuvens, água com profundidade, clima de altitude, árvore de Natal, postes e farol).
   CAOS.ambiente.criar({sc,raiz,cam,hemi,sol,G}) → {atualizar(dt,pos,altChao,sub), avancar(), fase, dispose()}.
   Cada parte é isolada em try/catch: se uma falhar, o resto (e a partida) continuam.
   - DIA/NOITE: ciclo de CICLO segundos (começa à tarde). Céu (degradê + sol + lua + estrelas), luz do sol/lua, névoa e nuvens acompanham a hora. Tecla N pula 1/4 do ciclo.
   - POSTES (nó `postes_luz`): à noite o cubo m_luz acende (emissivo), ganha brilho (sprite) e poça de luz no chão; as 4 luzes de verdade (PointLight, número fixo = sem
     recompilar shader) ficam nos 4 postes mais próximos do jogador.
   - FAROL (nó `farol`, lanterna da ilha leste): feixe duplo que gira (cone aditivo) + clarão quando o feixe aponta para a câmera.
   - ÁGUA: fundo do mar tingido por profundidade + piso de oceano que acompanha o jogador. Câmera submersa = névoa azul curta.
   - ALTITUDE: de ~8 a ~38 m: neve caindo, névoa mais fria/curta, luz mais fria.
   - NATAL (nó `natal`: cx,cz,y0,h,yb,perfil): enfeites seguem o PERFIL real da árvore (de baixo até o topo): bolas metálicas, fios de luzes piscando (3 padrões), guirlandas,
     losangos, caixinhas, pingentes de gelo nas bordas dos andares e estrela dourada com raios e luz. */
(function(){
 const CICLO=480;
 function criar(o){
  const R=THREE,sc=o.sc,raiz=o.raiz,cam=o.cam,hemi=o.hemi,sol=o.sol,fog=sc.fog,G=o.G;
  const parts=[],fnA=[];const tenta=(nome,f)=>{try{f()}catch(e){console.warn('ambiente: '+nome+' falhou',e)}};
  const C=(h)=>new R.Color(h),mix=(a,b,t)=>a.clone().lerp(b,t);
  const fogBase={cor:fog.color.clone(),near:fog.near,far:fog.far},hemiBase={c:hemi.color.clone(),i:hemi.intensity},solBase=sol.intensity;
  let fase=.34,k=1,ceuMat=null,domo=null,piso=null,neve=null,nevePos=null,neveVel=null,estrelas=null,lua=null,nuvens=[],noiteFns=[];
  const sunDir=new R.Vector3(),pos0=new R.Vector3();
  const K_DIA={topo:C(0x2f6fc4),meio:C(0x8fc2ee),hor:C(0xcfe6f6)},K_POR={topo:C(0x5a4a8a),meio:C(0xe8907a),hor:C(0xff9a52)},K_NOITE={topo:C(0x040816),meio:C(0x0b1738),hor:C(0x1b2a55)};
  function glowTex(cor){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,cor+'1)');g.addColorStop(.35,cor+'.45)');g.addColorStop(1,cor+'0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new R.CanvasTexture(c)}
  // ---------- céu ----------
  tenta('céu',()=>{
   ceuMat=new R.ShaderMaterial({side:R.BackSide,depthWrite:false,fog:false,
    uniforms:{topo:{value:C(0x2f6fc4)},meio:{value:C(0x8fc2ee)},hor:{value:C(0xffd9a8)},solDir:{value:new R.Vector3(-.5,.28,.82).normalize()},solCor:{value:C(0xffe9b8)},solK:{value:1}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 topo,meio,hor,solCor,solDir;uniform float solK;varying vec3 d;void main(){float h=clamp(d.y,-.2,1.);'+
     'vec3 c=mix(hor,meio,smoothstep(0.,.22,h));c=mix(c,topo,smoothstep(.18,.85,h));'+
     'float s=max(dot(normalize(d),solDir),0.);c+=solCor*solK*(pow(s,900.)*2.2+pow(s,40.)*.35+pow(s,6.)*.12);'+
     'c=mix(c,hor*.9,smoothstep(0.,-.2,d.y)*0.8);gl_FragColor=vec4(c,1.);}'});
   domo=new R.Mesh(new R.SphereGeometry(800,24,14),ceuMat);domo.renderOrder=-20;domo.frustumCulled=false;sc.add(domo);parts.push(domo);
   const cv=document.createElement('canvas');cv.width=256;cv.height=128;const x=cv.getContext('2d');
   for(const[px,py,r,a]of[[90,70,50,.55],[140,60,56,.6],[185,74,44,.5],[120,80,60,.5],[60,82,34,.4],[205,84,30,.4]]){const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,'+a+')');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,128)}
   const tex=new R.CanvasTexture(cv);
   for(let i=0;i<26;i++){const mt=new R.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false,opacity:.55+Math.random()*.35,color:i%3?0xffffff:0xffd9c0});
    const s=new R.Sprite(mt);const a=Math.random()*6.283,rd=300+Math.random()*380,al=90+Math.random()*130;
    s.position.set(Math.cos(a)*rd,al,Math.sin(a)*rd);const w=140+Math.random()*190;s.scale.set(w,w*.42,1);s.renderOrder=-19;s.userData={a,rd,al,v:.004+Math.random()*.01,op:mt.opacity};sc.add(s);nuvens.push(s);parts.push(s)}
   // estrelas e lua
   const N=900,pa=new Float32Array(N*3);for(let i=0;i<N;i++){const u=Math.random()*2-1,a=Math.random()*6.283,r=Math.sqrt(1-u*u);pa[i*3]=Math.cos(a)*r*700;pa[i*3+1]=Math.abs(u)*700*.95+20;pa[i*3+2]=Math.sin(a)*r*700}
   const eg=new R.BufferGeometry();eg.setAttribute('position',new R.BufferAttribute(pa,3));
   estrelas=new R.Points(eg,new R.PointsMaterial({color:0xffffff,size:2.2,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));estrelas.frustumCulled=false;estrelas.renderOrder=-18;sc.add(estrelas);parts.push(estrelas);
   const mc=document.createElement('canvas');mc.width=mc.height=128;const mx=mc.getContext('2d'),mg=mx.createRadialGradient(64,64,10,64,64,64);mg.addColorStop(0,'rgba(255,255,240,1)');mg.addColorStop(.38,'rgba(235,240,255,.95)');mg.addColorStop(.42,'rgba(180,200,255,.25)');mg.addColorStop(1,'rgba(180,200,255,0)');mx.fillStyle=mg;mx.fillRect(0,0,128,128);
   lua=new R.Sprite(new R.SpriteMaterial({map:new R.CanvasTexture(mc),transparent:true,depthWrite:false,fog:false}));lua.scale.set(110,110,1);lua.renderOrder=-17;sc.add(lua);parts.push(lua);
   fnA.push((dt,p)=>{for(const s of nuvens){s.userData.a+=s.userData.v*dt;const q=s.userData;s.position.set(p.x+Math.cos(q.a)*q.rd,q.al,p.z+Math.sin(q.a)*q.rd);s.material.opacity=q.op*(.25+.75*k);s.material.color.setRGB(.25+.75*k,.27+.73*k,.4+.6*k)}
    domo.position.set(p.x,0,p.z);estrelas.position.set(p.x,0,p.z);lua.position.set(p.x-sunDir.x*600,-sunDir.y*600,p.z-sunDir.z*600)});
  });
  // ---------- água ----------
  tenta('água',()=>{
   const raso=C(0x6fd6cf),fundo=C(0x0a2a5c),tmp=new R.Color();
   raiz.traverse(m=>{if(!m.isMesh||!m.parent||!/^terreno_lod/.test(m.name))return;const g=m.geometry,pos=g.attributes.position,col=g.attributes.color;if(!col||g.userData.tingido)return;g.userData.tingido=1;
    for(let i=0;i<pos.count;i++){const y=pos.getY(i);if(y<.3){const t=Math.min(1,Math.max(0,-y/7));tmp.copy(raso).lerp(fundo,Math.pow(t,.7));const kk=Math.min(1,Math.max(0,(.3-y)/1.2));
      col.setXYZ(i,col.getX(i)+(tmp.r-col.getX(i))*kk,col.getY(i)+(tmp.g-col.getY(i))*kk,col.getZ(i)+(tmp.b-col.getZ(i))*kk)}}
    col.needsUpdate=true});
   piso=new R.Mesh(new R.PlaneGeometry(3000,3000),new R.MeshBasicMaterial({color:0x0a2a5c,fog:true}));piso.rotation.x=-Math.PI/2;piso.position.y=-9.3;piso.frustumCulled=false;sc.add(piso);parts.push(piso);
   raiz.traverse(m=>{if(m.isMesh&&m.material&&m.material.name==='m_agua'){m.material.opacity=.62;m.material.color&&m.material.color.set(0x2f9fc4);m.material.transparent=true;m.material.depthWrite=false}});
   fnA.push((dt,p)=>{piso.position.x=p.x;piso.position.z=p.z;piso.material.color.setRGB(.04*(.25+.75*k),.16*(.25+.75*k),.36*(.25+.75*k))});
  });
  // ---------- neve de altitude ----------
  tenta('neve',()=>{
   const N=900,g=new R.BufferGeometry();nevePos=new Float32Array(N*3);neveVel=new Float32Array(N*2);
   for(let i=0;i<N;i++){nevePos[i*3]=(Math.random()-.5)*60;nevePos[i*3+1]=Math.random()*30;nevePos[i*3+2]=(Math.random()-.5)*60;neveVel[i*2]=1.2+Math.random()*1.6;neveVel[i*2+1]=(Math.random()-.5)*1.5}
   g.setAttribute('position',new R.BufferAttribute(nevePos,3));
   neve=new R.Points(g,new R.PointsMaterial({color:0xffffff,size:.16,transparent:true,opacity:0,depthWrite:false,fog:false,sizeAttenuation:true}));neve.frustumCulled=false;neve.visible=false;sc.add(neve);parts.push(neve);
  });
  // ---------- postes ----------
  tenta('postes',()=>{
   const nd=raiz.getObjectByName('postes_luz');const lamp=(nd&&nd.userData&&nd.userData.pos)||[];if(!lamp.length)return;
   const mats=new Set();raiz.traverse(m=>{if(m.isMesh&&m.material&&m.material.name==='m_luz')mats.add(m.material)});
   const gt=glowTex('rgba(255,210,130,'),gl=[],pool=[];
   for(const p of lamp){const s=new R.Sprite(new R.SpriteMaterial({map:gt,transparent:true,depthWrite:false,blending:R.AdditiveBlending,fog:false,opacity:0}));s.position.set(p[0],p[1]+.15,p[2]);s.scale.set(4.5,4.5,1);sc.add(s);parts.push(s);gl.push(s);
    const gy=G?G.altura(p[0],p[2])+.06:p[1]-6;const d=new R.Mesh(new R.CircleGeometry(5.5,20),new R.MeshBasicMaterial({map:gt,transparent:true,depthWrite:false,blending:R.AdditiveBlending,opacity:0,fog:false}));d.rotation.x=-Math.PI/2;d.position.set(p[0],gy,p[2]);d.renderOrder=2;sc.add(d);parts.push(d);gl.push(d)}
   for(let i=0;i<4;i++){const l=new R.PointLight(0xffc880,0,22,2);sc.add(l);pool.push(l);parts.push(l)}
   noiteFns.push((dt,p)=>{const n=1-k;for(const m of mats){if(m.emissive){m.emissive.setRGB(1*n,.78*n,.4*n)}}
    for(const s of gl)s.material.opacity=n*(s.isSprite?.95:.55);
    const ord=lamp.map((q,i)=>[(q[0]-p.x)**2+(q[2]-p.z)**2,i]).sort((a,b)=>a[0]-b[0]);
    for(let i=0;i<4;i++){const q=lamp[ord[i]?ord[i][1]:0];pool[i].position.set(q[0],q[1]-.3,q[2]);pool[i].intensity=n*1.7}})
  });
  // ---------- farol ----------
  tenta('farol',()=>{
   const nd=raiz.getObjectByName('farol');if(!nd||!nd.userData||nd.userData.x==null)return;const u=nd.userData;
   const gr=new R.Group();gr.position.set(u.x,u.y,u.z);sc.add(gr);parts.push(gr);
   const cg=new R.ConeGeometry(7,120,16,1,true);cg.translate(0,-60,0);cg.rotateZ(Math.PI/2);   // ponta no farol, aberto para +x
   const bm=new R.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:0,depthWrite:false,blending:R.AdditiveBlending,side:R.DoubleSide,fog:false});
   const b1=new R.Mesh(cg,bm),b2=new R.Mesh(cg,bm);b2.rotation.y=Math.PI;gr.add(b1,b2);
   const fl=new R.Sprite(new R.SpriteMaterial({map:glowTex('rgba(255,240,170,'),transparent:true,depthWrite:false,blending:R.AdditiveBlending,fog:false,opacity:0}));fl.scale.set(16,16,1);gr.add(fl);
   const lz=new R.PointLight(0xfff0b0,0,60,2);gr.add(lz);parts.push(lz);
   let ang=0;const v=new R.Vector3();
   noiteFns.push((dt,p)=>{const n=1-k;ang+=dt*1.1;gr.rotation.y=ang;bm.opacity=.05+.2*n;
    // clarão quando um feixe aponta para o jogador
    const dx=p.x-u.x,dz=p.z-u.z,d=Math.hypot(dx,dz)||1,bx=Math.cos(ang),bz=-Math.sin(ang),al=Math.abs(bx*dx/d+bz*dz/d);
    fl.material.opacity=Math.min(1,.15*n+Math.pow(al,10)*n*1.4);fl.scale.setScalar(12+Math.pow(al,10)*18);lz.intensity=n*(.6+Math.pow(al,6)*2)})
  });
  // ---------- árvore de Natal ----------
  let natalFn=null;
  tenta('natal',()=>{
   const nd=raiz.getObjectByName('natal');if(!nd||!nd.userData||nd.userData.h==null)return;const u=nd.userData,yt=u.y0+u.h,yb=u.yb!=null?u.yb:u.y0+1,pf=u.perfil||[];
   const Rad=y=>{if(!pf.length)return u.r*Math.max(0,1-(y-u.y0)/u.h);const t=Math.max(0,Math.min(1,(y-yb)/(yt-yb)))*(pf.length-1),i=Math.floor(t),f=t-i;return pf[i]*(1-f)+(pf[Math.min(i+1,pf.length-1)])*f};
   const cores=[C(0xff3b3b),C(0xffd23c),C(0x3bd0ff),C(0x6dff6d),C(0xff7bd8),C(0xffffff)],dummy=new R.Object3D(),grp=new R.Group();sc.add(grp);parts.push(grp);
   const inst=(geo,mat,n,f)=>{const m=new R.InstancedMesh(geo,mat,n);m.frustumCulled=false;for(let i=0;i<n;i++){f(i,dummy);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,cores[i%cores.length])}grp.add(m);return m};
   const ang=i=>i*2.399963,yAt=(t,m0,m1)=>yb+m0+(yt-yb-m1)*t;
   // 1) bolas metálicas por toda a árvore (mais densas onde a árvore é mais estreita, para o topo não ficar vazio)
   const NB=130;inst(new R.SphereGeometry(.36,10,8),new R.MeshPhongMaterial({shininess:120,specular:0xffffff}),NB,(i,d)=>{const t=(i+.5)/NB,y=yAt(t,.4,1.2),r=Rad(y)*.97+.05;d.position.set(u.cx+Math.cos(ang(i)*1.7)*r,y,u.cz+Math.sin(ang(i)*1.7)*r);d.rotation.set(0,0,0);d.scale.setScalar(1)});
   // 2) caixinhas de presente penduradas
   const NG=28;inst(new R.BoxGeometry(.5,.5,.5),new R.MeshPhongMaterial({shininess:60}),NG,(i,d)=>{const t=(i+.3)/NG,y=yAt(t,1,1.6),r=Rad(y)*.98+.1;d.position.set(u.cx+Math.cos(ang(i)*2.3+1)*r,y,u.cz+Math.sin(ang(i)*2.3+1)*r);d.rotation.set(.3,ang(i),.2);d.scale.setScalar(1)});
   // 3) losangos brilhantes
   const ND=44;inst(new R.OctahedronGeometry(.34),new R.MeshPhongMaterial({shininess:150,specular:0xffffff,flatShading:true}),ND,(i,d)=>{const t=(i+.7)/ND,y=yAt(t,.8,1),r=Rad(y)*.99+.12;d.position.set(u.cx+Math.cos(ang(i)*3.1+2)*r,y,u.cz+Math.sin(ang(i)*3.1+2)*r);d.rotation.set(0,ang(i),0);d.scale.set(.8,1.7,.8)});
   // 4) pingentes de gelo nas bordas dos andares (onde o perfil dá um salto)
   const bordas=[];for(let i=1;i<pf.length;i++)if(pf[i]>pf[i-1]+.5)bordas.push([yb+(yt-yb)*i/(pf.length-1),pf[i]]);if(!bordas.length)bordas.push([yb,Rad(yb)]);
   const NI=bordas.length*22;inst(new R.ConeGeometry(.1,.75,5),new R.MeshPhongMaterial({color:0xdff3ff,shininess:200,specular:0xffffff,emissive:0x203040}),NI,(i,d)=>{const b=bordas[Math.floor(i/22)],a=(i%22)/22*6.2832;d.position.set(u.cx+Math.cos(a)*(b[1]*.98),b[0]-.4,u.cz+Math.sin(a)*(b[1]*.98));d.rotation.set(Math.PI,0,0);d.scale.setScalar(1)});
   // 5) fios de luzes: 3 espirais com ~70 lâmpadas cada (piscam) + fio escuro
   const NF=3,NP=72,total=NF*NP,luzes=new R.InstancedMesh(new R.SphereGeometry(.17,6,5),new R.MeshBasicMaterial({color:0xffffff}),total),ph=[];luzes.frustumCulled=false;
   const helice=(f,t)=>{const y=yAt(t,.3,.7),r=Rad(y)*1.0+.18,a=f*2.094+t*6.2832*7;return new R.Vector3(u.cx+Math.cos(a)*r,y,u.cz+Math.sin(a)*r)};
   for(let f=0;f<NF;f++){for(let i=0;i<NP;i++){const p=helice(f,i/(NP-1));dummy.position.copy(p);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();luzes.setMatrixAt(f*NP+i,dummy.matrix);luzes.setColorAt(f*NP+i,cores[(f*NP+i)%5]);ph.push((f+i)%3)}
    const pts=[];for(let i=0;i<=NP*3;i++)pts.push(helice(f,i/(NP*3)));grp.add(new R.Mesh(new R.TubeGeometry(new R.CatmullRomCurve3(pts),NP*6,.035,4,false),new R.MeshBasicMaterial({color:0x0a2410})))}
   grp.add(luzes);
   // 6) guirlandas (ouro e vermelho) em festões
   [[0xffd23c,1.05,.1,1.6],[0xd62a2a,1.07,.09,2.9]].forEach(([cor,esc,esp,fa])=>{const pts=[];for(let i=0;i<=260;i++){const t=i/260,y=yAt(t,.5,1)+Math.sin(t*6.2832*14)*.35,r=Rad(y)*esc+.12,a=fa+t*6.2832*5.5;pts.push(new R.Vector3(u.cx+Math.cos(a)*r,y,u.cz+Math.sin(a)*r))}
    grp.add(new R.Mesh(new R.TubeGeometry(new R.CatmullRomCurve3(pts),520,esp,5,false),new R.MeshPhongMaterial({color:cor,shininess:80,emissive:cor,emissiveIntensity:.25})))});
   // 7) estrela dourada com raios e luz
   const sh=new R.Shape(),ro=2.3,ri=.95;for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?ri:ro;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}sh.closePath();
   const eg=new R.ExtrudeGeometry(sh,{depth:.7,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:2});eg.translate(0,0,-.35);
   const est=new R.Mesh(eg,new R.MeshBasicMaterial({color:0xffd23c}));est.position.set(u.cx,yt+1.6,u.cz);grp.add(est);
   const brilho=new R.Sprite(new R.SpriteMaterial({map:glowTex('rgba(255,225,120,'),transparent:true,depthWrite:false,blending:R.AdditiveBlending,fog:false}));brilho.position.set(u.cx,yt+1.6,u.cz);grp.add(brilho);
   const raios=new R.Group();raios.position.set(u.cx,yt+1.6,u.cz);for(let i=0;i<8;i++){const m=new R.Mesh(new R.PlaneGeometry(.35,7),new R.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.5,depthWrite:false,blending:R.AdditiveBlending,side:R.DoubleSide,fog:false}));m.position.y=0;m.rotation.z=i*Math.PI/4;m.geometry.translate(0,3.5,0);raios.add(m)}grp.add(raios);
   const lz=new R.PointLight(0xffd890,0,45,2);lz.position.set(u.cx,yt-3,u.cz);grp.add(lz);
   let acc=0,passo=0;
   natalFn=(dt,p)=>{const dd=Math.hypot(p.x-u.cx,p.z-u.cz);grp.visible=dd<380;if(!grp.visible)return;const n=1-k;
    est.rotation.y+=dt*.9;raios.rotation.z+=dt*.25;const pul=1+Math.sin(performance.now()*.004)*.18;brilho.scale.set((9+6*n)*pul,(9+6*n)*pul,1);brilho.material.opacity=.55+.45*n;lz.intensity=.5+n*1.6+Math.sin(performance.now()*.003)*.15;
    acc+=dt;if(acc<.18)return;acc=0;passo++;
    for(let i=0;i<total;i++){const g=ph[i];let on;if(g===0)on=((passo+i)%6)<3;else if(g===1)on=((passo>>1)+i)%4!==0;else on=Math.sin(passo*.9+i*1.7)>-.2;
     luzes.setColorAt(i,on?cores[(i+(passo>>2))%5]:cores[0].clone().multiplyScalar(.06))}
    luzes.instanceColor.needsUpdate=true};
  });
  // ---------- hora do dia ----------
  function hora(dt){
   fase=(fase+dt/CICLO)%1;const phi=fase*6.2832,sy=Math.sin(phi)+.22,sx=Math.cos(phi);   // fase .25 = meio-dia
   sunDir.set(sx*.8,sy,.55).normalize();k=Math.min(1,Math.max(0,(sy+.08)/.4));const w=Math.exp(-Math.pow((sy-.05)/.2,2));   // w = pôr/nascer do sol
   const dia={topo:mix(K_DIA.topo,K_POR.topo,w*.5),meio:mix(K_DIA.meio,K_POR.meio,w*.7),hor:mix(K_DIA.hor,K_POR.hor,w)};
   const cor={topo:mix(K_NOITE.topo,dia.topo,k),meio:mix(K_NOITE.meio,dia.meio,k),hor:mix(K_NOITE.hor,dia.hor,k)};
   return{cor,w}}
  let clima=0;const cNeblina=C(0xdfe9f5),cHemi=C(0xcfe0ff),hemiNoite=C(0x2b3a78),solDia=C(0xfff0d2),solPor=C(0xffa860),solNoite=C(0x8aa8ff);
  function atualizar(dt,p,alt,sub){
   const h=hora(dt);
   if(ceuMat){const U=ceuMat.uniforms;U.topo.value.copy(h.cor.topo);U.meio.value.copy(h.cor.meio);U.hor.value.copy(h.cor.hor);
    const ud=k>.02?sunDir:sunDir.clone().multiplyScalar(-1);U.solDir.value.copy(sunDir);U.solK.value=Math.min(1,Math.max(0,(sunDir.y+.05)*8));U.solCor.value.copy(mix(C(0xffe9b8),C(0xffb070),h.w))}
   if(estrelas)estrelas.material.opacity=Math.pow(1-k,1.6);if(lua)lua.material.opacity=Math.min(1,(1-k)*1.4);
   for(const f of fnA)try{f(dt,p)}catch(_){}
   for(const f of noiteFns)try{f(dt,p)}catch(_){}
   if(natalFn)try{natalFn(dt,p)}catch(_){}
   const alvo=Math.min(1,Math.max(0,(alt-8)/30));clima+=(alvo-clima)*(1-Math.exp(-dt*1.2));
   // névoa
   if(sub){fog.color.setRGB(.1*(.2+.8*k),.43*(.2+.8*k),.6*(.2+.8*k));fog.near=1;fog.far=45}
   else{fog.color.copy(h.cor.hor).multiplyScalar(.92).lerp(cNeblina.clone().multiplyScalar(.25+.75*k),clima);fog.near=fogBase.near*(1-.45*clima);fog.far=fogBase.far*(1-.4*clima)}
   if(sc.background&&sc.background.isColor)sc.background.copy(h.cor.hor);
   // luzes: sol de dia, lua à noite
   sol.position.set(p.x+sunDir.x*100,Math.max(30,p.y+sunDir.y*100+20),p.z+sunDir.z*100);
   sol.color.copy(k>.5?mix(solPor,solDia,(k-.5)*2):mix(solNoite,solPor,k*2));sol.intensity=(.18+.67*k)*(1-.25*clima)*(solBase/.85);
   hemi.color.copy(mix(hemiNoite,hemiBase.c,k)).lerp(cHemi,clima*k);hemi.intensity=hemiBase.i*(.3+.7*k);
   if(neve){const op=Math.min(.9,clima*1.1)*(.5+.5*k);neve.visible=op>.02&&!sub;if(neve.visible){neve.material.opacity=op;neve.position.set(p.x,p.y-8,p.z);
     for(let i=0;i<nevePos.length/3;i++){let x=nevePos[i*3]+neveVel[i*2+1]*dt,y=nevePos[i*3+1]-neveVel[i*2]*dt,z=nevePos[i*3+2]+Math.sin(y*.5+i)*dt*.4;if(y<0)y+=30;if(x>30)x-=60;else if(x<-30)x+=60;if(z>30)z-=60;else if(z<-30)z+=60;nevePos[i*3]=x;nevePos[i*3+1]=y;nevePos[i*3+2]=z}
     neve.geometry.attributes.position.needsUpdate=true}}
  }
  function dispose(){for(const x of parts){try{sc.remove(x);x.traverse&&x.traverse(q=>{q.geometry&&q.geometry.dispose();const ms=Array.isArray(q.material)?q.material:[q.material];ms.forEach(m=>{if(m){m.map&&m.map.dispose();m.dispose()}})});x.geometry&&x.geometry.dispose();const ms=Array.isArray(x.material)?x.material:[x.material];ms.forEach(q=>{if(q){q.map&&q.map.dispose();q.dispose()}})}catch(_){}}
   fog.color.copy(fogBase.cor);fog.near=fogBase.near;fog.far=fogBase.far}
  return{atualizar,dispose,avancar(){fase=(fase+.25)%1},get fase(){return fase},get dia(){return k},get clima(){return clima}};
 }
 if(typeof CAOS!=='undefined')CAOS.ambiente={criar,CICLO};
})();
