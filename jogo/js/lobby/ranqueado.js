/* CAOS BR FPS · MODO/MAPA RANQUEADO + DECOLAR (contagem em plaquinha) + cena da partida (só o jogador, sem outros jogadores ainda).
   FLUXO: MODOS (selecao.js) → tocar no mapa RANQUEADO (seleciona na hora e volta ao lobby) → DECOLAR: a plaquinha desce, conta 5…1 (1 s por número) e sobe;
   o mapa já começa a baixar no clique. Se ainda não terminou, aparece a tela de carregamento. Depois abre a partida (CAOS.abrirPartida).
   MAPA: modelos/mapas/ranqueado.glb (visual, em METROS, ±320) + modelos/mapas/ranqueado.bin (colisão: grade de altura 1 m e de bloqueio 0,5 m,
   gerada por ferramentas/bake_colisao.py a partir do GLB de colisão). Pontos de nascimento em SPAWNS (mapa_dados.json do dono).
   ESCALA: o boneco tem ~58,8 u de altura (73,5 × .8 do animador) = 1,8 m → K = 1,8/58,8 m por unidade. O boneco vive dentro de um grupo com escala K
   (as entidades e velocidades continuam em "unidades do boneco" como no Mundo Plano; o mundo é em metros). Para mudar a proporção: K (abaixo).
   CONTROLES: os mesmos do Mundo Plano (analógico, ATIRAR/PULAR/AGACHAR/DEITAR/RECARREGAR/SACAR/CORRER de controles.js). ⬅ LOBBY sai da partida. */
(function(){
 const SPAWNS=[{n:'vila',x:6,z:36},{n:'oeste',x:-56,z:52},{n:'leste',x:96,z:30},{n:'hangar',x:34,z:6},{n:'norte',x:10,z:-36},{n:'lago',x:62,z:40},{n:'sul',x:-30,z:96},{n:'colina',x:60,z:86},{n:'vale',x:-10,z:-30}];
 const K=1.8/58.8;
 // ---- modo e mapa na seleção ----
 const S=CAOS.selecao;
 S.modos.push({id:'ranqueado',nome:'RANQUEADO',desc:'Partida classificatória'});
 S.mapas.push({id:'ranqueado',nome:'RANQUEADO',img:'img/mapas/ranqueado.png?v='+CAOS.ver,modos:['ranqueado']});
 try{const q=JSON.parse(localStorage.getItem('selp')||'null');if(q&&S.modos.some(m=>m.id===q.modo)&&S.mapas.some(m=>m.id===q.mapa))S.sel={modo:q.modo,mapa:q.mapa}}catch(e){}
 S.aoConfirmar=r=>{try{localStorage.setItem('selp',JSON.stringify(r))}catch(e){}};   // fecha a janela e volta ao lobby (selecao.js)

 // ---- carregamento do mapa (começa no clique em DECOLAR) ----
 let carga=null;
 function carregarMapa(){
  if(carga&&!carga.erro)return carga.prom;const c=carga={p:0,ok:false,fim:false,erro:null,gltf:null,grade:null};
  c.prom=c.pronto=CAOS.loadChars().then(()=>Promise.all([
   new Promise((ok,fail)=>new THREE.GLTFLoader().load('modelos/mapas/ranqueado.glb?v='+CAOS.ver,ok,ev=>{if(ev&&ev.total)c.p=Math.min(.97,ev.loaded/ev.total)},fail)),
   fetch('modelos/mapas/ranqueado.bin?v='+CAOS.ver).then(r=>{if(!r.ok)throw new Error('ranqueado.bin '+r.status);return r.arrayBuffer()})
  ])).then(([g,b])=>{c.gltf=g;c.grade=lerGrade(b);c.ok=true;c.fim=true;c.p=1;return c}).catch(e=>{c.erro=e;c.fim=true;console.error('mapa ranqueado: falhou o carregamento',e);throw e});
  return c.pronto;
 }
 function lerGrade(buf){
  const dv=new DataView(buf),x0=dv.getFloat32(4,true),z0=dv.getFloat32(8,true),NH=dv.getUint16(12,true),NB=dv.getUint16(14,true),H=new Int16Array(buf.slice(16,16+NH*NH*2)),Bt=new Uint8Array(buf,16+NH*NH*2);
  const hh=(i,j)=>H[cl(j,0,NH-1)*NH+cl(i,0,NH-1)]/50;
  return{altura(x,z){const fx=x-x0-.5,fz=z-z0-.5,i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j;return(hh(i,j)*(1-u)+hh(i+1,j)*u)*(1-v)+(hh(i,j+1)*(1-u)+hh(i+1,j+1)*u)*v},
   bloqueado(x,z){const i=Math.floor((x-x0)*2),j=Math.floor((z-z0)*2);if(i<0||j<0||i>=NB||j>=NB)return true;const n=j*NB+i;return(Bt[n>>3]>>(7-(n&7)))&1}}
 }

 // ---- DECOLAR: plaquinha + contagem de 5 s ----
 let contando=false;
 CAOS.decolar=function(){
  if(contando)return;const s=S.sel;
  if(!s.modo||!s.mapa){open('<h2>ESCOLHA UM MAPA</h2>Toque em <b>MODOS</b>, escolha <b>RANQUEADO</b> e confirme. Depois toque em DECOLAR.');return}
  contando=true;const st=document.getElementById('stage');
  carregarMapa().catch(()=>{});   // erro: tratado em comecar()
  const esc=document.createElement('div');esc.className='pl-esc';esc.innerHTML='<div class="placa"><img src="img/ui/placa.png?v='+CAOS.ver+'" alt=""><div class="pl-n"><small>PARTIDA COMEÇANDO</small><b>&nbsp;</b></div></div>';
  st.appendChild(esc);const num=esc.querySelector('b'),T=[];const em=(f,ms)=>T.push(setTimeout(f,ms));
  requestAnimationFrame(()=>requestAnimationFrame(()=>esc.classList.add('on')));
  for(let n=5;n>=1;n--)em(()=>{num.textContent=n;num.classList.remove('pop');void num.offsetWidth;num.classList.add('pop')},900+(5-n)*1000);   // plaquinha chega em ~0,9 s; depois 1 número por segundo
  em(()=>{esc.classList.add('sobe')},900+5*1000);
  em(()=>{esc.remove();contando=false;comecar()},900+5*1000+600);
 };
 function comecar(){
  const c=carga;
  if(c&&c.ok){CAOS.abrirPartida(c);return}
  if(!c||c.erro){erroCard('Não foi possível carregar o mapa',c&&c.erro);return}
  // ainda baixando: tela de carregamento até acabar (a barra vai a 100% quando termina, com sucesso ou erro)
  CAOS.transicao({progresso:()=>c.fim?1:c.p,pronto:()=>c.fim,texto:()=>'mapa: ranqueado',minimo:1.5,maximo:120,abertura:false,pausar:false,
   fim:()=>{if(c.ok)CAOS.abrirPartida(c);else erroCard('Não foi possível carregar o mapa',c.erro)}});
 }

 // mostra o erro na tela (em vez de deixar a tela parada) e devolve o lobby
 function erroCard(titulo,err){
  const d=document.getElementById('pt');if(d)d.remove();if(CAOS.lobby)CAOS.lobby.paused=false;contando=false;
  open('<h2>'+titulo.toUpperCase()+'</h2>'+(err?'<small>'+String(err&&err.message||err).replace(/[<>&]/g,'')+'</small><br>':'')+'Toque em DECOLAR para tentar de novo.')}
 // ---- a partida ----
 CAOS.abrirPartida=function(M){try{montar(M)}catch(err){console.error('partida: falhou ao montar o mapa',err);erroCard('Erro ao entrar no mapa',err)}};
 function montar(M){
  const st=document.getElementById('stage');if(!st||document.getElementById('pt'))return;
  const R=THREE,GX=CAOS.gfx,W0=eqs[0],G=M.grade;
  const wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;
  const el=document.createElement('div');el.id='pt';el.className='pt mp';
  el.innerHTML='<div class="mp-top"><b>RANQUEADO</b><span>SÓ VOCÊ · TESTE DO MAPA</span><button class="pt-q" id="quit">⬅ LOBBY</button></div><div class="mp-jz"><div class="mp-jb"><i class="mp-jk"></i></div></div>';
  st.appendChild(el);
  let vivo=true,raf=0,r=null,ctrl=null,fogo=false,correr=false,postura=0;const Ky={};
  const cv=document.createElement('canvas');cv.className='mp-cv';el.insertBefore(cv,el.firstChild);
  const W=GX.lobW(),H=Math.round(W*9/16);
  r=new R.WebGLRenderer({canvas:cv,antialias:!!GX.aa,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,H,false);
  const CEU=0x9fcdf2,sc=new R.Scene();sc.background=new R.Color(CEU);sc.fog=new R.Fog(0xcfe6f6,160,560);
  const cam=new R.PerspectiveCamera(55,16/9,.1,900);
  sc.add(new R.HemisphereLight(0xdcecff,0x6f7a58,.8));const sol=new R.DirectionalLight(0xfff0d2,.85);sol.position.set(-60,90,40);sc.add(sol);
  // mapa (mesmos ajustes do mapa_loader.js do dono) + chunks por distância
  const raiz=M.gltf.scene,chunks=[],luzes=[];sc.add(raiz);
  raiz.traverse(o=>{if(o.isLight){luzes.push(o);return}   // (remover aqui dentro quebraria o traverse do three: a lista encolhe durante o loop)
   if(o.userData&&o.userData.tipo==='chunk')chunks.push(o);
   if(o.isMesh){o.matrixAutoUpdate=false;o.updateMatrix();const m=o.material;
    if(m&&m.name==='m_caminho'){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-2}
    if(m&&m.name==='m_agua'){m.transparent=true;m.depthWrite=false}
    if(m&&m.name==='m_grama')m.side=R.DoubleSide;o.castShadow=o.receiveShadow=false}});
  luzes.forEach(l=>l.parent&&l.parent.remove(l));
  const agua=raiz.getObjectByName('agua');
  const cull=p=>{for(const c of chunks){const u=c.userData,dx=Math.max(Math.abs(p.x-u.centro[0])-u.meio,0),dz=Math.max(Math.abs(p.z-u.centro[1])-u.meio,0),d=Math.hypot(dx,dz);c.visible=d<560;if(!c.visible)continue;
    for(const g of c.children){const q=g.userData;g.visible=!((q.distMax!==undefined&&d>q.distMax)||(q.distMin!==undefined&&d<q.distMin))}}
   if(agua){agua.position.x=Math.round(p.x/64)*64;agua.position.z=Math.round(p.z/64)*64}};
  // jogador: boneco do lobby dentro de um grupo em escala K (metros)
  const m=humanoid([W0]);m.relax=1;const wr=new R.Group();wr.scale.setScalar(K);wr.add(m.g);sc.add(wr);
  const sp=SPAWNS[0],e={x:sp.x/K,y:sp.z/K,z:0,hp:200,st:0,fl:0,w:W0,vx:0,vy:0,vel:0,correndo:0,andando:0,a:Math.atan2(46-sp.z,0-sp.x)};
  let gy=G.altura(sp.x,sp.z);e.z=gy/K;
  let yaw=Math.atan2(-Math.cos(e.a),-Math.sin(e.a)),pitch=.3,dist=4.4,camX=sp.x,camZ=sp.z;
  if(CAOS.anim)CAOS.anim.carregar().then(()=>{if(vivo)ctrl=CAOS.anim.criar(m)}).catch(()=>{});
  const agir=n=>{if(ctrl)ctrl.fazer(n)};
  // ---- entrada ----
  const toStage=(cx,cy)=>{const b=st.getBoundingClientRect(),px=cx-(b.left+b.width/2),py=cy-(b.top+b.height/2);
   if(rot){const sx=b.height/800,sy=b.width/450;return{x:py/sx+400,y:-px/sy+225}}return{x:px/(b.width/800)+400,y:py/(b.height/450)+225}};
  const JC={x:78,y:368},JR=46;let jx=0,jy=0,jid=null,cid=null,cLast=null;
  const jz=el.querySelector('.mp-jz'),jk=el.querySelector('.mp-jk');
  const jMove=ev=>{const p=toStage(ev.clientX,ev.clientY);let dx=p.x-JC.x,dy=p.y-JC.y;const d=Math.hypot(dx,dy);if(d>JR){dx*=JR/d;dy*=JR/d}jx=dx/JR;jy=-dy/JR;jk.style.transform='translate('+dx+'px,'+dy+'px)'};
  jz.addEventListener('pointerdown',ev=>{if(jid!==null)return;ev.preventDefault();ev.stopPropagation();jid=ev.pointerId;try{jz.setPointerCapture(jid)}catch(_){}jMove(ev)});
  jz.addEventListener('pointermove',ev=>{if(ev.pointerId===jid)jMove(ev)});
  const jUp=ev=>{if(ev.pointerId===jid){jid=null;jx=jy=0;jk.style.transform=''}};jz.addEventListener('pointerup',jUp);jz.addEventListener('pointercancel',jUp);
  el.addEventListener('pointerdown',ev=>{if(ev.target!==el&&!ev.target.classList.contains('mp-cv'))return;if(cid!==null)return;cid=ev.pointerId;cLast=toStage(ev.clientX,ev.clientY);try{el.setPointerCapture(cid)}catch(_){}});
  el.addEventListener('pointermove',ev=>{if(ev.pointerId!==cid)return;const p=toStage(ev.clientX,ev.clientY);yaw-=(p.x-cLast.x)*.008;pitch=cl(pitch+(p.y-cLast.y)*.005,.05,1.2);cLast=p});
  const cUp=ev=>{if(ev.pointerId===cid)cid=null};el.addEventListener('pointerup',cUp);el.addEventListener('pointercancel',cUp);
  el.addEventListener('wheel',ev=>{ev.preventDefault();dist=cl(dist*(1+Math.sign(ev.deltaY)*.08),2.2,9)},{passive:false});
  const poseBtn=s=>{if(s==='correr'){correr=!correr;if(correr)postura=0}else if(s==='agachar'){postura=postura===1?0:1;if(postura)correr=false}else{postura=postura===2?0:2;if(postura)correr=false}hud.marca(correr,postura)};
  const hud=CAOS.controles.criar(el,{teste:false,toStage,aoMirar:(dx,dy)=>{yaw-=dx*.008;pitch=cl(pitch+dy*.005,.05,1.2)},aoFogo:on=>{fogo=on},aoPostura:poseBtn,
   aoAcao:id=>{if(id==='pular'&&postura){postura=0;hud.marca(correr,0);return}agir(id)},aoMorte:()=>{}});
  const sai=()=>{if(!vivo)return;vivo=false;cancelAnimationFrame(raf);removeEventListener('keydown',tKey,true);removeEventListener('keyup',tUp,true);
   try{raiz.traverse(o=>{if(o.isMesh){o.geometry&&o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(x=>{if(x){x.map&&x.map.dispose();x.dispose()}})}});m.M.forEach(x=>x.dispose());r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(_){}
   carga=null;el.remove();if(CAOS.lobby)CAOS.lobby.paused=wasPaused};
  const tKey=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();sai();return}
   if(!Ky[ev.code]&&!ev.repeat){const AC={KeyR:'recarregar',KeyQ:'sacar'};
    if(ev.code==='KeyC')poseBtn('agachar');else if(ev.code==='KeyZ')poseBtn('deitar');else if(ev.code==='Space'){if(postura){postura=0;hud.marca(correr,0)}else agir('pular')}else if(AC[ev.code])agir(AC[ev.code])}
   Ky[ev.code]=1;if(/^(Arrow|Space)/.test(ev.code))ev.preventDefault()};
  const tUp=ev=>{Ky[ev.code]=0};addEventListener('keydown',tKey,true);addEventListener('keyup',tUp,true);
  el.querySelector('#quit').onclick=sai;el.querySelector('#quit').addEventListener('pointerdown',ev=>ev.stopPropagation());
  // ---- colisão (grade): bloqueio, água funda, inclinação ----
  const PTS=[[0,0],[.3,0],[-.3,0],[0,.3],[0,-.3]];
  const livre=(x,z,h0,d)=>{if(Math.abs(x)>318||Math.abs(z)>318)return false;for(const q of PTS)if(G.bloqueado(x+q[0],z+q[1]))return false;const h=G.altura(x,z);return h>-.8&&h-h0<=1.11*d+.06};
  const anda=(px,pz,nx,nz,h0)=>{const d=Math.hypot(nx-px,nz-pz);if(d<1e-6)return[px,pz];if(livre(nx,nz,h0,d))return[nx,nz];
   if(livre(nx,pz,h0,Math.abs(nx-px)))return[nx,pz];if(livre(px,nz,h0,Math.abs(nz-pz)))return[px,nz];return[px,pz]};
  const ANDA=75,CORRE=125,AGACHA=55,DEITA=22,ACEL=9;let lt=0,shown=false;
  setTimeout(()=>{if(vivo)el.classList.add('pronto')},80);   // nunca fica invisível por esperar o 1º quadro
  (function loop(ts){if(!vivo)return;raf=requestAnimationFrame(loop);try{quadro(ts)}catch(err){console.error('partida: erro no quadro',err);sai();erroCard('Erro na partida',err)}})(0);
  function quadro(ts){if(ts-lt<GX.iv()-2)return;const dt=Math.min(.1,(ts-lt)/1000);lt=ts;if(document.hidden)return;
   let ix=jx+((Ky.KeyD||Ky.ArrowRight)?1:0)-((Ky.KeyA||Ky.ArrowLeft)?1:0),iy=jy+((Ky.KeyW||Ky.ArrowUp)?1:0)-((Ky.KeyS||Ky.ArrowDown)?1:0);
   if(ctrl&&(Ky.KeyF||fogo))agir('atirar');
   if(ctrl&&ctrl.acao)ix=iy=0;
   const mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag}
   const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw),corre=(!postura&&(Ky.ShiftLeft||Ky.ShiftRight||correr))?1:0,vb=postura===2?DEITA:postura===1?AGACHA:corre?CORRE:ANDA;
   const k=1-Math.exp(-dt*ACEL);e.vx+=((fx*iy+rx*ix)*vb-e.vx)*k;e.vy+=((fz*iy+rz*ix)*vb-e.vy)*k;e.vel=Math.hypot(e.vx,e.vy);e.andando=e.vel>8?1:0;e.correndo=corre&&e.andando?1:0;
   let px=e.x*K,pz=e.y*K;let q=anda(px,pz,px+e.vx*dt*K,pz+e.vy*dt*K,gy);
   if(e.vel>8){const alvo=Math.atan2(e.vy,e.vx);let d=alvo-e.a;d=Math.atan2(Math.sin(d),Math.cos(d));e.a+=d*(1-Math.exp(-dt*12))}
   e.st=postura;
   if(ctrl){ctrl.guiar(e.vel,e.correndo,postura);const rm=ctrl.atualizar(dt,e,e.a);if(rm)q=anda(q[0],q[1],q[0]+rm.dx*K,q[1]+rm.dz*K,gy)}else poseN(e,m,e.a,performance.now()/1000);
   e.x=q[0]/K;e.y=q[1]/K;
   const g2=G.altura(q[0],q[1]);gy+=(g2-gy)*(1-Math.exp(-dt*(g2<gy?10:16)));e.z=gy/K;wr.position.set(0,0,0);   // o animador posiciona m.g em (x,z,y) dentro do grupo K
   camX+=(q[0]-camX)*(1-Math.exp(-dt*14));camZ+=(q[1]-camZ)*(1-Math.exp(-dt*14));
   const cp2=Math.cos(pitch),ty=gy+1.25;let cx=camX+Math.sin(yaw)*cp2*dist,cz=camZ+Math.cos(yaw)*cp2*dist,cy=ty+Math.sin(pitch)*dist;
   cy=Math.max(cy,G.altura(cx,cz)+.35);cam.position.set(cx,cy,cz);cam.lookAt(camX,ty,camZ);
   sol.position.set(camX-60,gy+90,camZ+40);cull(cam.position);r.render(sc,cam);
   if(!shown){shown=true;el.classList.add('pronto')}
  }
 }
})();
