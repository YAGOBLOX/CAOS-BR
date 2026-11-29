/* CAOS BR FPS · aba TESTES das configurações + MUNDO PLANO (ambiente de testes de movimentação e animação).
   - A aba TESTES lista as opções de CAOS.testes.opcoes (config.js desenha). Nova opção de teste = um push:
       CAOS.testes.opcoes.push({id:'x',nome:'NOME',desc:'texto curto',rotulo:'ABRIR',abrir:()=>{...}});
   - MUNDO PLANO (CAOS.abrirMundoPlano): chão cinza plano com linhas de grade (1 quadrado = 1 "metro" ≈ 34 u; linha grossa a cada 8),
     SEM construções ou obstáculos, só o boneco do lobby (humanoid + poseN) andando. Fica por cima do painel de configurações; ✕/Esc volta a ele.
     Controles: WASD/setas = andar · SHIFT = correr · arrastar = girar a câmera · roda do mouse = zoom · no celular: analógico + botão CORRER.
   - PRONTO PARA ANIMAÇÕES (ainda não há nenhuma): enquanto o mundo está aberto, CAOS.testes.mundoPlano expõe
       estado  = {x,y,z,vx,vy,vel,correndo,andando,a,...}  (x,y = chão; z = altura; a = para onde o corpo olha)
       boneco  = o humanoid (m.g é o Group three.js)       cena/camera/renderer = three.js
       pose    = (e,m,a,t)=>poseN(e,m,a,t)  ← troque por outra função para animar o boneco de outro jeito
       ganchos = [(dt,t,estado,boneco)=>{}]  ← funções chamadas a cada quadro, antes de `pose`
   - Unidades: ~34 u = 1 m (o boneco tem ~49 u de altura, escala .8 do poseN). O mundo é um quadrado de 2176 u (±1088). */
CAOS.testes={opcoes:[],mundoPlano:null};
CAOS.testes.opcoes.push({id:'mundo-plano',nome:'Mundo Plano',desc:'Mapa de testes liso, com grade, para testar movimentação e animações.',rotulo:'ABRIR',abrir:()=>CAOS.abrirMundoPlano()});

CAOS.abrirMundoPlano=function(){
 const st=document.getElementById('stage');if(!st||document.getElementById('mp'))return;
 const GX=CAOS.gfx,wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;   // pausa o lobby 3D enquanto o teste está aberto
 const el=document.createElement('div');el.id='mp';el.className='mp';el.setAttribute('role','dialog');el.setAttribute('aria-label','Mundo Plano');
 el.innerHTML='<div class="mp-load"><b>MUNDO PLANO</b><i>Carregando…</i></div>'+
  '<div class="mp-top"><b>MUNDO PLANO</b><span>MODO DE TESTES</span><em class="mp-st">PARADO</em><button class="mp-anb" hidden aria-expanded="false">ANIMAÇÕES ▾</button><button class="mp-x" aria-label="Sair do Mundo Plano">✕</button></div>'+
  '<div class="mp-hint">WASD andar · SHIFT correr · C ajoelhar · Z deitar · ESPAÇO pular · F atirar · R recarregar · Q sacar · H tomar tiro · K morrer · V reviver · ESC sair</div>'+
  '<div class="mp-jz"><div class="mp-jb"><i class="mp-jk"></i></div></div>'+
  '<div class="mp-an" hidden></div>'+
  '<div class="mp-ac"><button data-a="pular">PULAR</button><button data-a="atirar">ATIRAR</button><button data-a="recarregar">RECARREGAR</button><button data-a="sacar">SACAR ARMA</button><i>TESTE</i><button data-a="dano">TOMAR TIRO</button><button data-a="morrer">MORRER</button><button data-a="reviver">REVIVER</button></div>'+
  '<div class="mp-bt"><button data-s="corre" aria-pressed="false">CORRER</button><button data-s="agacha" aria-pressed="false">AGACHAR</button><button data-s="deita" aria-pressed="false">DEITAR</button></div>';
 st.appendChild(el);
 let vivo=true,raf=0,r=null,limpa=()=>{};
 const fecha=()=>{if(!vivo)return;vivo=false;cancelAnimationFrame(raf);limpa();
  removeEventListener('pointerup',fimF);removeEventListener('pointercancel',fimF);removeEventListener('keydown',tKey,true);removeEventListener('keyup',tKeyUp,true);removeEventListener('blur',zera);
  if(r){try{r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(e){}r=null}
  CAOS.testes.mundoPlano=null;el.remove();if(CAOS.lobby)CAOS.lobby.paused=wasPaused};
 // ---- entrada: teclado ----
 const K={};let correrBtn=false,postura=0,fogoBtn=false,msgAte=0,msgTxt='',ctrl=null,agir=()=>{};   // postura: 0 em pé · 1 agachado · 2 deitado (vira e.st, que o poseN anima suavemente)
 const zera=()=>{for(const k in K)K[k]=0};
 const tKey=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();fecha();return}
  if(!K[e.code]&&!e.repeat){const AC={Space:'pular',KeyR:'recarregar',KeyQ:'sacar',KeyH:'dano',KeyK:'morrer',KeyV:'reviver'};
   if(e.code==='KeyC')poseBtn('agacha');else if(e.code==='KeyZ')poseBtn('deita');else if(AC[e.code])agir(AC[e.code])}
  K[e.code]=1;if(/^(Arrow|Space)/.test(e.code))e.preventDefault()};
 const tKeyUp=e=>{K[e.code]=0};
 addEventListener('keydown',tKey,true);addEventListener('keyup',tKeyUp,true);addEventListener('blur',zera);
 el.querySelector('.mp-x').onclick=fecha;
 // botões de teste: CORRER (liga/desliga), AGACHAR e DEITAR (tocar de novo volta em pé). Agachar/deitar cancelam a corrida.
 const fimF=()=>{fogoBtn=false};addEventListener('pointerup',fimF);addEventListener('pointercancel',fimF);
 el.querySelector('.mp-ac').addEventListener('pointerdown',ev=>{const b=ev.target.closest('button');if(!b)return;ev.stopPropagation();if(b.dataset.a==='atirar')fogoBtn=true;else agir(b.dataset.a)});
 const bts=el.querySelectorAll('.mp-bt button');
 function poseBtn(s){if(s==='corre'){correrBtn=!correrBtn;if(correrBtn)postura=0}else if(s==='agacha'){postura=postura===1?0:1;if(postura)correrBtn=false}else{postura=postura===2?0:2;if(postura)correrBtn=false}
  bts.forEach(b=>{const on=b.dataset.s==='corre'?correrBtn:b.dataset.s==='agacha'?postura===1:postura===2;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
 bts.forEach(b=>b.onclick=()=>poseBtn(b.dataset.s));
 // ---- ponteiro: converte o ponto da tela para o palco 800x450 (que é ESTICADO e pode estar girado 90°: ver fit() em utils.js) ----
 const toStage=(cx,cy)=>{const b=st.getBoundingClientRect(),px=cx-(b.left+b.width/2),py=cy-(b.top+b.height/2);
  if(rot){const sx=b.height/800,sy=b.width/450;return{x:py/sx+400,y:-px/sy+225}}
  return{x:px/(b.width/800)+400,y:py/(b.height/450)+225}};
 let yaw=0,pitch=.38,dist=150;const JC={x:78,y:368},JR=46;let jx=0,jy=0;
 const jz=el.querySelector('.mp-jz'),jk=el.querySelector('.mp-jk');
 const jOff=()=>{jx=jy=0;jk.style.transform=''};
 let jid=null,cid=null,cLast=null;
 const jMove=ev=>{const p=toStage(ev.clientX,ev.clientY);let dx=p.x-JC.x,dy=p.y-JC.y;const d=Math.hypot(dx,dy);if(d>JR){dx*=JR/d;dy*=JR/d}
  jx=dx/JR;jy=-dy/JR;jk.style.transform='translate('+dx+'px,'+dy+'px)'};
 jz.addEventListener('pointerdown',ev=>{if(jid!==null)return;ev.preventDefault();ev.stopPropagation();jid=ev.pointerId;try{jz.setPointerCapture(jid)}catch(_){}jMove(ev)});
 jz.addEventListener('pointermove',ev=>{if(ev.pointerId===jid)jMove(ev)});
 const jUp=ev=>{if(ev.pointerId===jid){jid=null;jOff()}};jz.addEventListener('pointerup',jUp);jz.addEventListener('pointercancel',jUp);
 el.addEventListener('pointerdown',ev=>{if(ev.target!==el&&!ev.target.classList.contains('mp-cv'))return;if(cid!==null)return;cid=ev.pointerId;cLast=toStage(ev.clientX,ev.clientY);try{el.setPointerCapture(cid)}catch(_){}});
 el.addEventListener('pointermove',ev=>{if(ev.pointerId!==cid)return;const p=toStage(ev.clientX,ev.clientY);yaw-=(p.x-cLast.x)*.008;pitch=cl(pitch+(p.y-cLast.y)*.005,.08,1.25);cLast=p});
 const cUp=ev=>{if(ev.pointerId===cid)cid=null};el.addEventListener('pointerup',cUp);el.addEventListener('pointercancel',cUp);
 el.addEventListener('wheel',ev=>{ev.preventDefault();dist=cl(dist*(1+Math.sign(ev.deltaY)*.08),70,360)},{passive:false});

 CAOS.loadChars().then(()=>{
  if(!vivo)return;
  const R=THREE,W=GX.lobW(),H=Math.round(W*9/16),W0=eqs[0],SH=GX.sh;
  const cv=document.createElement('canvas');cv.className='mp-cv';
  r=new R.WebGLRenderer({canvas:cv,antialias:!!GX.aa,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,H,false);
  r.shadowMap.enabled=SH>0;r.shadowMap.type=R.PCFShadowMap;
  const FUNDO=0x30343a,sc=new R.Scene();sc.background=new R.Color(FUNDO);sc.fog=new R.Fog(FUNDO,1100,2600);
  const cam=new R.PerspectiveCamera(50,16/9,2,4000);
  // ---- chão plano cinza com grade tradicional (textura de 1 tile = 8x8 quadrados; 1 quadrado = 34 u) ----
  const CEL=34,N=8,TILE=CEL*N,TILES=8,SIZE=TILE*TILES,LIM=SIZE/2-40;
  const gc=document.createElement('canvas');gc.width=gc.height=1024;const g=gc.getContext('2d'),P=1024/N;
  g.fillStyle='#8c8f94';g.fillRect(0,0,1024,1024);
  g.strokeStyle='#767a80';g.lineWidth=2;g.beginPath();for(let i=1;i<N;i++){g.moveTo(i*P,0);g.lineTo(i*P,1024);g.moveTo(0,i*P);g.lineTo(1024,i*P)}g.stroke();
  g.strokeStyle='#4d5157';g.lineWidth=5;g.strokeRect(0,0,1024,1024);
  const tex=new R.CanvasTexture(gc);tex.wrapS=tex.wrapT=R.RepeatWrapping;tex.repeat.set(TILES,TILES);tex.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
  const chao=new R.Mesh(new R.PlaneGeometry(SIZE,SIZE),new R.MeshLambertMaterial({map:tex}));chao.rotation.x=-Math.PI/2;chao.receiveShadow=true;sc.add(chao);
  // ---- luzes ----
  sc.add(new R.HemisphereLight(0xffffff,0x8a8d92,.85));
  const sol=new R.DirectionalLight(0xffffff,.75);sc.add(sol,sol.target);
  if(SH>0){sol.castShadow=true;const s=SH>=3?2048:1024;sol.shadow.mapSize.set(s,s);const c2=sol.shadow.camera;c2.left=-110;c2.right=110;c2.top=110;c2.bottom=-110;c2.near=10;c2.far=600;sol.shadow.bias=-.0015}
  // ---- personagem: o mesmo boneco do lobby ----
  const m=humanoid([W0]);sc.add(m.g);m.relax=1;
  const e={x:0,y:0,z:0,hp:200,st:0,fl:0,w:W0,vx:0,vy:0,vel:0,correndo:0,andando:0,a:-Math.PI/2};
  const MP=CAOS.testes.mundoPlano={estado:e,boneco:m,cena:sc,camera:cam,renderer:r,ganchos:[],pose:(e,m,a,t)=>poseN(e,m,a,t),limite:LIM,tamanho:SIZE};
  el.insertBefore(cv,el.firstChild);
  // ---- animações do Mixamo (js/personagens/animador.js): carregam em 2º plano; até lá (ou se falhar) o boneco usa o poseN ----
  const HOLD={morrer_correndo:1,cair_ajoelhado:1,agachar:1};   // estes ficam congelados no fim até "VOLTAR AO NORMAL"
  const anb=el.querySelector('.mp-anb'),pan=el.querySelector('.mp-an');
  const normal=()=>{postura=0;correrBtn=false;bts.forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed',false)});if(ctrl)ctrl.fazer('reviver')};
  // ação do jogo → o cérebro do animador escolhe o clipe pela situação (em pé/ajoelhado/deitado, parado/andando); sem clipe: avisa na barra do topo
  agir=n=>{if(!ctrl)return;if(n==='reviver'){normal();return}const r=ctrl.fazer(n);if(!r.ok&&r.motivo&&r.motivo!=='ocupado'){msgTxt=r.motivo.toUpperCase();msgAte=performance.now()+1800}};
  if(CAOS.anim)CAOS.anim.carregar().then(()=>{if(!vivo)return;
   ctrl=CAOS.anim.criar(m);MP.anim=ctrl;
   const G={base:'BÁSICAS',postura:'POSTURA',arma:'ARMA',deitado:'DEITADO',dano:'DANO'},L=CAOS.anim.clipes;let h='';
   for(const g in G){h+='<b>'+G[g]+'</b>';for(const id in L)if(L[id].grupo===g)h+='<button data-id="'+id+'" title="'+L[id].dur.toFixed(2)+' s'+(L[id].loop?' · laço':'')+'">'+L[id].nome+'</button>'}
   pan.innerHTML=h+'<button class="mp-nm">VOLTAR AO NORMAL</button>';
   pan.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.classList.contains('mp-nm')){normal();return}
    const id=b.dataset.id;correrBtn=false;ctrl.tocar(id,{acao:1,fade:.2,hold:HOLD[id]?1:0,reiniciar:1});};
   anb.hidden=false;anb.onclick=()=>{pan.hidden=!pan.hidden;anb.setAttribute('aria-expanded',!pan.hidden)};
  }).catch(()=>{});
  limpa=()=>{tex.dispose();chao.geometry.dispose();chao.material.dispose();m.g.traverse(o=>{if(o.isMesh){o.geometry&&o.geometry.dispose();}});m.M.forEach(x=>x.dispose())};
  const ANDA=75,CORRE=125,AGACHA=55,DEITA=22,ACEL=9;   // velocidades (u/s): agachado e deitado são bem mais lentos
  const stEl=el.querySelector('.mp-st');let stTxt='';let t0=performance.now(),lt=0,shown=false,camX=0,camZ=0;
  (function loop(ts){if(!vivo)return;raf=requestAnimationFrame(loop);
   if(ts-lt<GX.iv()-2)return;const dt=Math.min(.1,(ts-lt)/1000);lt=ts;if(document.hidden)return;
   const t=(performance.now()-t0)/1000;
   // direção desejada relativa à câmera (analógico + teclado)
   let ix=jx+((K.KeyD||K.ArrowRight)?1:0)-((K.KeyA||K.ArrowLeft)?1:0),iy=jy+((K.KeyW||K.ArrowUp)?1:0)-((K.KeyS||K.ArrowDown)?1:0);
   if(ctrl&&(K.KeyF||fogoBtn))agir('atirar');
   const travado=ctrl&&ctrl.acao;   // testando uma animação do painel: o boneco fica parado (só o deslocamento do próprio clipe move)
   if(travado)ix=iy=0;
   const mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag}
   const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);   // frente e direita da câmera no chão
   const wx=fx*iy+rx*ix,wz=fz*iy+rz*ix,corre=(!postura&&(K.ShiftLeft||K.ShiftRight||correrBtn))?1:0,vb=postura===2?DEITA:postura===1?AGACHA:corre?CORRE:ANDA;   // |(wx,wz)| = mag (0..1)
   const k=1-Math.exp(-dt*ACEL),dx=wx*vb,dz=wz*vb;
   e.vx+=(dx-e.vx)*k;e.vy+=(dz-e.vy)*k;e.vel=Math.hypot(e.vx,e.vy);e.andando=e.vel>8?1:0;e.correndo=corre&&e.andando?1:0;
   e.x=cl(e.x+e.vx*dt,-LIM,LIM);e.y=cl(e.y+e.vy*dt,-LIM,LIM);
   if(e.vel>8){const alvo=Math.atan2(e.vy,e.vx);let d=alvo-e.a;d=Math.atan2(Math.sin(d),Math.cos(d));e.a+=d*(1-Math.exp(-dt*12))}   // o corpo vira suave para onde anda
   for(const f of MP.ganchos){try{f(dt,t,e,m)}catch(err){console.warn('Mundo Plano: gancho falhou',err)}}
   e.st=postura;   // poseN anima a transição em pé ↔ agachado ↔ deitado
   if(ctrl){ctrl.guiar(e.vel,e.correndo,postura);const rm=ctrl.atualizar(dt,e,e.a);if(rm){e.x=cl(e.x+rm.dx,-LIM,LIM);e.y=cl(e.y+rm.dz,-LIM,LIM)}}
   else MP.pose(e,m,e.a,t);
   const tx=performance.now()<msgAte?msgTxt:ctrl&&ctrl.morto?'CAÍDO · V PARA REVIVER':travado&&ctrl.cur?ctrl.cur.c.nome.toUpperCase():ctrl&&ctrl.mira&&!postura?'MIRANDO':(postura===2?'DEITADO':postura===1?'AGACHADO':e.correndo?'CORRENDO':e.andando?'ANDANDO':'PARADO')+(postura&&e.andando?' · ANDANDO':'');if(tx!==stTxt){stTxt=tx;stEl.textContent=tx}
   // câmera em 3ª pessoa orbitando o boneco; a luz e a sombra seguem ele
   camX+=(e.x-camX)*(1-Math.exp(-dt*14));camZ+=(e.y-camZ)*(1-Math.exp(-dt*14));
   const cp2=Math.cos(pitch);cam.position.set(camX+Math.sin(yaw)*cp2*dist,32+Math.sin(pitch)*dist,camZ+Math.cos(yaw)*cp2*dist);cam.lookAt(camX,30,camZ);
   sol.position.set(e.x+70,190,e.y+90);sol.target.position.set(e.x,0,e.y);
   r.render(sc,cam);
   if(!shown){shown=true;el.classList.add('pronto')}
  })(0);
 }).catch(err=>{console.warn('Mundo Plano: falhou ao carregar',err);const l=el.querySelector('.mp-load i');if(l)l.textContent='Não foi possível carregar o 3D. Toque em ✕ para voltar.'});
};
