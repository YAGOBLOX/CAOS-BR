/* CAOS BR FPS · MODO/MAPA RANQUEADO + DECOLAR (contagem em plaquinha) + cena da partida (só o jogador, sem outros jogadores ainda).
   FLUXO: MODOS (selecao.js) → tocar no mapa RANQUEADO (seleciona na hora e volta ao lobby) → DECOLAR: a plaquinha desce, conta 5…1 (1 s por número) e sobe;
   o mapa já começa a baixar no clique. Se ainda não terminou, aparece a tela de carregamento. Depois abre a partida (CAOS.abrirPartida).
   MAPA: modelos/mapas/ranqueado.glb (visual, em METROS, ±320) + modelos/mapas/ranqueado.bin (CBM2: altura e bloqueio em células de 0,5 m, gerado do PRÓPRIO GLB
   por ferramentas/corrigir_mapa.py; lido por js/mapa/fisica.js). Código do mapa (js/mapa/*.js) só carrega ao apertar DECOLAR (CAOS.loadMapa). Pontos de nascimento em SPAWNS (mapa_dados.json do dono).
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
  if(carga&&!carga.erro)return carga.prom;const c=carga={p:0,ok:false,fim:false,erro:null,gltf:null,grade:null,balao:null};
  c.prom=c.pronto=CAOS.loadMapa().then(()=>Promise.all([
   new Promise((ok,fail)=>new THREE.GLTFLoader().load('modelos/mapas/ranqueado.glb?v='+CAOS.ver,ok,ev=>{if(ev&&ev.total)c.p=Math.min(.97,ev.loaded/ev.total)},fail)),
   fetch('modelos/mapas/ranqueado.bin?v='+CAOS.ver).then(r=>{if(!r.ok)throw new Error('ranqueado.bin '+r.status);return r.arrayBuffer()}),
   new Promise(ok=>new THREE.GLTFLoader().load('modelos/balao/balao-natalino.glb?v='+CAOS.ver,ok,undefined,err=>{console.warn('balão não carregou; a partida começa em terra',err);ok(null)})),   // o balão falhar não derruba o mapa
   CAOS.paraq?CAOS.paraq.carregar(CAOS.paraq.sel()):null   // v70: paraquedas escolhido no Cofre (null = usa o simples)
  ])).then(([g,b,bal,par])=>{c.gltf=g;c.balao=bal;c.paraq=par;c.grade=CAOS.fisica.ler(b);c.ok=true;c.fim=true;c.p=1;return c}).catch(e=>{c.erro=e;c.fim=true;console.error('mapa ranqueado: falhou o carregamento',e);throw e});
  return c.pronto;
 }
 // avisa o site (a página que contém o jogo) para esconder a barra com o nome durante a partida
 function avisaSite(on){try{if(parent!==window)parent.postMessage({caos:'partida',on:!!on},'*')}catch(e){}}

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
CAOS.abrirPartida=function(M){
  // v85: montar() é pesado e síncrono: antes ele congelava o LOBBY por alguns segundos depois da contagem. Agora uma tela "ENTRANDO NA PARTIDA" (com giro em CSS) cobre tudo,
  // é pintada ANTES do trabalho pesado e só sai 2 quadros depois da partida desenhar.
  const st0=document.getElementById('stage'),cob=document.createElement('div');cob.id='pt-entra';cob.innerHTML='<i></i><b>ENTRANDO NA PARTIDA</b><small>preparando o mapa…</small>';if(st0)st0.appendChild(cob);
  const tira=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>cob.remove()));
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(()=>{abrir0(M);tira()},30)))};
 const abrir0=function(M){try{montar(M)}catch(err){console.error('partida: falhou ao montar o mapa',err);try{const x=document.getElementById('pt');if(x)x.remove();document.getElementById('stage').classList.remove('em-partida');avisaSite(false);if(CAOS.lobby)CAOS.lobby.paused=false;delete CAOS.partida}catch(_){}erroCard('Erro ao entrar no mapa',err)}};
 const cl=(v,a,b)=>v<a?a:v>b?b:v;
 function montar(M){
  const st=document.getElementById('stage');if(!st||document.getElementById('pt'))return;
  const R=THREE,GX=CAOS.gfx,G=M.grade,F=CAOS.fisica,PV=CAOS.pvp;
  const IDXP=WP.findIndex(w=>w.fist),slotsWP=[-1,-1];if(IDXP>=0)slotsWP.push(IDXP);   // v81: nasce SEM arma (2 espaços vazios + PUNHO); as armas vêm dos drops
     // 1 slot por arma equipada + PUNHO
  const wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;
  const el=document.createElement('div');el.id='pt';el.className='pt mp rq';
  el.innerHTML='<div class="mp-sub"></div><div class="mp-jz" data-ed="joy"><div class="mp-jb"><i class="mp-jk"></i></div></div>';
  st.appendChild(el);st.classList.add('em-partida');avisaSite(true);
  let vivo=true,raf=0,r=null,ctrl=null,fogo=false,correr=false,postura=0,morto=false,vida=200,armor=0,tDanoJ=-99,regJ=0,VMAX=200,gran=0,toast='',toastT=0,ft=0,sel=slotsWP.length-1,bo=null,ultMuni='',ultVida=-1;const Ky={};
  const cv=document.createElement('canvas');cv.className='mp-cv';el.insertBefore(cv,el.firstChild);
  const W=GX.lobW(),H=Math.round(W*9/16);
  r=new R.WebGLRenderer({canvas:cv,antialias:!!GX.aa,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,H,false);
  const sc=new R.Scene();sc.background=new R.Color(0xf0c9a0);sc.fog=new R.Fog(0xf0d6b8,PV.FOG_NEAR,PV.FOG_FAR);
  const cam=new R.PerspectiveCamera(55,16/9,.4,1000)   // near .4: some o brilho/sobreposição (z-fighting) de texturas coladas;
  const hemi=new R.HemisphereLight(0xdcecff,0x6f7a58,.8);sc.add(hemi);const sol=new R.DirectionalLight(0xfff0d2,.85);sol.position.set(-60,90,40);sc.add(sol);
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
  const cull=p=>{for(const c of chunks){const u=c.userData,dx=Math.max(Math.abs(p.x-u.centro[0])-u.meio,0),dz=Math.max(Math.abs(p.z-u.centro[1])-u.meio,0),d=Math.hypot(dx,dz);c.visible=d<PV.CHUNK;if(!c.visible)continue;
    for(const g of c.children){const q=g.userData;g.visible=!((q.distMax!==undefined&&d>q.distMax)||(q.distMin!==undefined&&d<q.distMin))}}
   if(agua){agua.position.x=Math.round(p.x/64)*64;agua.position.z=Math.round(p.z/64)*64}};
  // ambiente (céu, nuvens, água por profundidade, neve de altitude, árvore de Natal), barcos e combate: cada um falha sozinho
  let amb=null,barcos=null,cb=null,casasM=null;
  try{amb=CAOS.ambiente.criar({sc,raiz,cam,hemi,sol,G})}catch(err){console.warn('ambiente falhou',err)}
  try{barcos=CAOS.barco.criar({sc,raiz,G})}catch(err){console.warn('barcos falharam',err)}
  // móveis nas casas (planejados ANTES do combate para tiros/colisão já enxergarem os móveis sólidos)
  try{const pg=raiz.getObjectByName('pegadas_casas'),rs=pg&&pg.userData&&pg.userData.casas;if(rs&&CAOS.casas)casasM=CAOS.casas.montar(R,sc,G,CAOS.casas.planejar(G,rs))}catch(err){console.warn('móveis das casas falharam',err)}
  cb=CAOS.combate.criar({sc,G,cam});
  // jogador: boneco do lobby dentro de um grupo em escala K (metros); leva as armas equipadas + punho
  const temArma=i=>typeof own!=='undefined'?own.includes(i):true;   // v85: só caem armas que o jogador já tem (iniciais + compradas na LOJA)
  const todasW=slotsWP.filter(i=>i>=0);(CAOS.drops?CAOS.drops.pool(WP,temArma):[]).forEach(id=>{const i=WP.findIndex(w=>w.id===id);if(i>=0&&todasW.indexOf(i)<0)todasW.push(i)});   // o boneco monta também as armas dos drops (trocar de arma no jogo)
  const m=humanoid(todasW);m.relax=1;const wr=new R.Group();wr.scale.setScalar(K);wr.add(m.g);sc.add(wr);
  let bl=null,pq=null,voo=null,qs=null,lx=0,lz=0,abrirP=false,txtInfo='';
  try{if(M.balao&&CAOS.balao){bl=CAOS.balao.criar({sc,gltf:M.balao});pq=(CAOS.paraq&&M.paraq&&CAOS.paraq.criar(sc,M.paraq))||CAOS.balao.paraquedas(sc);voo='balao'}}catch(err){console.warn('balão falhou; a partida começa em terra',err);bl=null;voo=null}
  const sp=SPAWNS[0],c=F.novo(G,sp.x,sp.z),e={x:sp.x/K,y:sp.z/K,z:0,hp:200,st:0,fl:0,w:slotsWP[slotsWP.length-1],vx:0,vy:0,vel:0,correndo:0,andando:0,a:Math.atan2(46-sp.z,0-sp.x)};
  if(bl){lx=bl.raioU*.85;lz=0;{const a=bl.ancora(lx,lz);c.x=a.x;c.z=a.z;c.y=a.y}c.vy=0;c.chao=true;c.queda=0}   // lx/lz = posição no cesto em unidades do modelo (o jogador fica preso ao cesto, não ao mundo)   // a partida começa DENTRO do cesto do balão
  let ys=c.y;e.z=ys/K;
  // ---- drops, granadas e bots (v81) ----
  let drops=null,gran_=null,bots=null;const pjCil={x:0,y:0,z:0,r:.4,hp:1,jog:1,id:'jog'};
  const pegaCasas=()=>{const pg=raiz.getObjectByName('pegadas_casas');return pg&&pg.userData&&pg.userData.casas||[]};
  try{if(CAOS.drops)drops=CAOS.drops.criar({sc,G,WP,tem:temArma,casas:pegaCasas()})}catch(err){console.warn('drops falharam',err)}
  try{if(CAOS.granadas)gran_=CAOS.granadas.criar({sc,G,aoExplodir:(p,quem)=>explosao(p,quem)})}catch(err){console.warn('granadas falharam',err)}
  try{if(CAOS.bots&&drops)bots=CAOS.bots.criar({sc,G,F,K,WP,cb,bl,drops,granadas:gran_,casas:pegaCasas(),pontos:drops.lista,SPAWNS,idxArmas:todasW,cam,n:CAOS.gfx&&CAOS.gfx.bots!==undefined?CAOS.gfx.bots:27,
    pqFab:()=>(CAOS.paraq&&M.paraq&&CAOS.paraq.criar(sc,M.paraq))||CAOS.balao.paraquedas(sc),
    jogador:()=>{if(morto||voo||!vivo)return null;pjCil.x=c.x;pjCil.y=c.y;pjCil.z=c.z;pjCil.hp=vida;pjCil.r=postura===2?.3:.4;return pjCil},
    jogadorPos:()=>({x:c.x,y:c.y,z:c.z}),danoJogador:n=>dano(n)})}catch(err){console.warn('bots falharam',err);bots=null}
  if(bots)cb.aoDano=(a,dm,cab)=>{if(a.bot)bots.dano(a.bot,dm,cab)};
  const explosao=(p,quem)=>{if(bots)bots.explosao(p,quem);if(morto||voo)return;const dx=c.x-p.x,dy=c.y+1-p.y,dz=c.z-p.z,d=Math.hypot(dx,dy,dz),RA=CAOS.granadas.RAIO;if(d>RA)return;
   const l=Math.max(d,.01);if(CAOS.combate.raio(G,[],p.x,p.y+.4,p.z,dx/l,dy/l,dz/l,d).tipo==='mapa')return;dano(110*(1-d/RA))};
  const avisa=t=>{toast=t;toastT=2.4};
  let yaw=Math.atan2(-Math.cos(e.a),-Math.sin(e.a)),pitch=.3,dist=5.2,camX=c.x,camZ=c.z,camY=c.y,camD=dist;
  if(CAOS.anim)CAOS.anim.carregar().then(()=>{if(vivo)ctrl=CAOS.anim.criar(m)}).catch(()=>{});
  const agir=n=>{if(ctrl)ctrl.fazer(n)};
  cb.trocar(WP[slotsWP[sel]]);
  // ---- morte individual: só quem morreu sai da partida (os outros jogadores continuam) ----
  const dano=(n)=>{if(morto||!vivo)return;tDanoJ=performance.now()/1000;regJ=0;if(armor>0){const a=Math.min(armor,n*.6);armor-=a;n-=a}vida=Math.max(0,vida-n);if(vida>0){agir('dano');return}
   morto=true;fogo=false;if(bo)desce(true);agir('morrer');
   const d=document.createElement('div');d.className='mp-morte';d.innerHTML='<b>VOCÊ FOI ELIMINADO</b><i>A partida continua para os outros jogadores</i><button type="button">VOLTAR AO LOBBY</button>';el.appendChild(d);
   d.querySelector('button').addEventListener('pointerdown',ev=>ev.stopPropagation());d.querySelector('button').onclick=sai};
  CAOS.partida={dano,get vida(){return vida},get morto(){return morto},get colete(){return armor},get granadas(){return gran},get vivos(){return 1+(bots?bots.vivos():0)}};
  if(CAOS.missoes)CAOS.missoes.partidaIniciou();   // v77: missões contam a partir daqui
  // ---- entrada ----
  const toStage=(cx,cy)=>{const b=st.getBoundingClientRect(),px=cx-(b.left+b.width/2),py=cy-(b.top+b.height/2);
   if(rot){const sx=b.height/800,sy=b.width/450;return{x:py/sx+400,y:-px/sy+225}}return{x:px/(b.width/800)+400,y:py/(b.height/450)+225}};
  let JC={x:78,y:368},JR=46,JS=1;let jx=0,jy=0,jid=null,cid=null,cLast=null;   // JC/JR/JS: centro, raio e escala do analógico (layout salvo em 'lay2')
  const jz=el.querySelector('.mp-jz'),jk=el.querySelector('.mp-jk');
  const jMove=ev=>{const p=toStage(ev.clientX,ev.clientY);let dx=p.x-JC.x,dy=p.y-JC.y;const d=Math.hypot(dx,dy);if(d>JR){dx*=JR/d;dy*=JR/d}jx=dx/JR;jy=-dy/JR;jk.style.transform='translate('+dx/JS+'px,'+dy/JS+'px)'};
  jz.addEventListener('pointerdown',ev=>{if(jid!==null)return;ev.preventDefault();ev.stopPropagation();jid=ev.pointerId;{const L=CAOS.controles.cfg('joy');JC={x:L.x,y:L.y};JR=46*L.s;JS=L.s}try{jz.setPointerCapture(jid)}catch(_){}jMove(ev)});
  jz.addEventListener('pointermove',ev=>{if(ev.pointerId===jid)jMove(ev)});
  const jUp=ev=>{if(ev.pointerId===jid){jid=null;jx=jy=0;jk.style.transform=''}};jz.addEventListener('pointerup',jUp);jz.addEventListener('pointercancel',jUp);
  el.addEventListener('pointerdown',ev=>{if(ev.target!==el&&!ev.target.classList.contains('mp-cv'))return;if(cid!==null)return;cid=ev.pointerId;cLast=toStage(ev.clientX,ev.clientY);try{el.setPointerCapture(cid)}catch(_){}});
  // v87: sensibilidade (Configurações > Controle) e marca do último giro do dedo (a ajuda de mira não age enquanto o jogador gira)
  let tGiro=-9,ajAlvo=null;const girou=(dx,dy)=>{const mc=CAOS.mira?CAOS.mira.get():{sx:1,sy:1};yaw-=dx*.008*mc.sx;pitch=cl(pitch+dy*.005*mc.sy,-.35,1.2);if(Math.abs(dx)+Math.abs(dy)>1.2)tGiro=performance.now()/1000};
  el.addEventListener('pointermove',ev=>{if(ev.pointerId!==cid)return;const p=toStage(ev.clientX,ev.clientY);girou((p.x-cLast.x),(p.y-cLast.y));cLast=p});
  const cUp=ev=>{if(ev.pointerId===cid)cid=null};el.addEventListener('pointerup',cUp);el.addEventListener('pointercancel',cUp);
  el.addEventListener('wheel',ev=>{ev.preventDefault();dist=cl(dist*(1+Math.sign(ev.deltaY)*.08),2.2,9)},{passive:false});
  const poseBtn=s=>{if(morto||bo||voo)return;if(s==='correr'){correr=!correr;if(correr)postura=0}else if(c.nada){return}else if(s==='agachar'){postura=postura===1?0:1;if(postura)correr=false}else{postura=postura===2?0:2;if(postura)correr=false}hud.marca(correr,postura)};
  // ---- armas (slots estilo Free Fire): tocar numa arma troca; tocar na que já está na mão recarrega ----
  const trocar=k=>{if(morto||k<0||k>=slotsWP.length||slotsWP[k]<0)return;if(k===sel){if(!WP[slotsWP[k]].fist&&cb.recarregar(performance.now()/1000))agir('recarregar');return}
   sel=k;e.w=slotsWP[k];cb.trocar(WP[slotsWP[k]]);agir('sacar');ultMuni=''};
  // ---- barco ----
  function sobe(b){if(bo||morto)return;bo=b;b.piloto=true;postura=1;correr=false;hud.marca(false,1);fogo=false}
  function desce(forcado){if(!bo)return;const b=bo,s=barcos.saida(b);bo=null;b.piloto=false;postura=0;hud.marca(false,0);if(!forcado||!morto){c.x=s.x;c.z=s.z;c.y=Math.max(G.altura(s.x,s.z),F.NIVEL_NADO);c.vy=0;c.chao=true;if(G.bloq(c.x,c.z)){c.x=b.x;c.z=b.z}}}
  // ---- balão: pula pelo buraco do chão → queda livre → paraquedas ----
  function pula(){if(voo!=='balao')return;const d=Math.hypot(lx,lz)||1,dentro=d<bl.buracoU-1;
   const a=bl.ancora(dentro?lx:lx/d*bl.buracoU*.5,dentro?lz:lz/d*bl.buracoU*.5);   // quem não está sobre o buraco sai por ele (da borda para o meio)
   qs={x:a.x,y:a.y-.6,z:a.z,vx:bl.vx,vz:bl.vz,vy:0,para:false,t:0};voo='queda';c.x=qs.x;c.z=qs.z;c.y=qs.y;fogo=false;postura=0;correr=false;hud.marca(false,0)}
  function voar(dt,ix,iy,fx,fz,rx,rz){
   e.vx=e.vy=0;const wx=fx*iy+rx*ix,wz=fz*iy+rz*ix;
   if(voo==='balao'){   // anda dentro do cesto (preso ao raio do piso); o cesto leva o jogador junto
    const w=bl.paraLocal(wx,wz),sp=ANDA*K/bl.c.escala;lx+=w.x*sp*dt;lz+=w.z*sp*dt;const d=Math.hypot(lx,lz);if(d>bl.raioU){lx*=bl.raioU/d;lz*=bl.raioU/d}
    if(!morto){const q=CAOS.balao.empurra(bl.c,lx,lz,bl.desdeAbrir(),dt,sp*1.6+4);lx=q[0];lz=q[1]}   // v69: a parede (anel) empurra para o centro ao abrir e ninguém fica sobre a borda do buraco
    {const a=bl.ancora(lx,lz);c.x=a.x;c.z=a.z;c.y=a.y}c.vy=0;c.chao=true;c.nada=false;c.queda=0;if(ctrl)ctrl.queda=0;e.vel=Math.hypot(wx,wz)*ANDA;e.andando=e.vel>8?1:0;e.correndo=0;
    if(e.andando&&!morto){let q=Math.atan2(wz,wx)-e.a;q=Math.atan2(Math.sin(q),Math.cos(q));e.a+=q*(1-Math.exp(-dt*12))}
    if(!morto&&bl.aberto&&(bl.fase==='fim'||Math.hypot(lx,lz)<bl.buracoU-1))pula();   // pisou no buraco aberto (ou a rota acabou): cai
   }else{
    const fim=CAOS.balao.queda(bl.c,qs,morto?0:wx,morto?0:wz,dt,(x,z)=>Math.max(G.altura(x,z),F.NIVEL_NADO),abrirP&&!morto);abrirP=false;
    c.x=qs.x;c.z=qs.z;c.y=qs.y;c.vy=qs.vy;c.chao=false;c.queda=0;e.vel=0;e.andando=e.correndo=0;
    const hv=Math.hypot(qs.vx,qs.vz);if(hv>3){let q=Math.atan2(qs.vz,qs.vx)-e.a;q=Math.atan2(Math.sin(q),Math.cos(q));e.a+=q*(1-Math.exp(-dt*6))}
    pq.mostrar(qs.para,c.x,c.y,c.z,e.a,dt);if(ctrl)ctrl.queda=qs.para?2:1;   // v70: pose de queda livre / pendurado
    if(fim==='pousou'){voo=null;qs=null;pq.mostrar(false,0,0,0);if(ctrl)ctrl.queda=0;c.vy=0;c.chao=true;c.queda=0;F.mover(G,c,0,0,dt)}   // pouso sem dano; se caiu em parede/água o motor ajusta
   }
   ys=voo==='balao'?c.y:ys+(c.y-ys)*(1-Math.exp(-dt*40));e.x=c.x/K;e.y=c.z/K;e.z=ys/K;   // posição do corpo ANTES do animador (mesmo quadro do balão e da câmera)
   if(ctrl){ctrl.guiar(e.vel,0,0);ctrl.atualizar(dt,e,e.a)}else poseN(e,m,e.a,performance.now()/1000)}
  // ---- coleta de drops e granada (v81) ----
  function coleta(d){const r=drops.pegar(d);if(!r)return;
   if(r.tipo==='colete'){armor=Math.min(100,armor+40);avisa('COLETE +40 · '+Math.round(armor)+'/100')}
   else if(r.tipo==='granada'){gran=Math.min(5,gran+1);avisa('GRANADA +1');hud.granada(gran)}
   else{const i=WP.findIndex(w=>w.id===r.id);if(i<0)return;let k=slotsWP.indexOf(i);
    if(k>=0){if(k===sel&&cb.encher)cb.encher();avisa(r.nome+' · MUNIÇÃO CHEIA');return}   // v89: mesma arma = só munição (não troca de arma)
    k=slotsWP.findIndex(x=>x<0);if(k<0)k=slotsWP[sel]>=0&&!WP[slotsWP[sel]].fist?sel:0;   // espaço vazio primeiro; cheio = troca a arma da mão
    slotsWP[k]=i;const bt=hud.el.querySelectorAll('.cb-sl')[k];if(bt){bt.classList.remove('vz');const em=bt.querySelector('em'),ic=WP[i].ic?WP[i].ic+'?v='+CAOS.ver:'';if(em&&ic)em.outerHTML='<img src="'+ic+'">';else{const im=bt.querySelector('img');if(im&&ic)im.src=ic}const sp=bt.querySelector('span');if(sp)sp.textContent=WP[i].n}
    sel=k;e.w=i;cb.trocar(WP[i]);agir('sacar');ultMuni='';avisa(r.nome+' EQUIPADA')}}
  // v89: botão TROCAR ARMA (aparece perto de uma arma diferente da que o jogador já tem)
  let dTr=null;const tb=document.createElement('button');tb.type='button';tb.className='rq-troca';tb.hidden=true;el.appendChild(tb);
  const trocaBtn=d=>{if(d===dTr)return;dTr=d;tb.hidden=!d;if(d)tb.innerHTML='<b>TROCAR ARMA</b><span>'+d.nome+'</span>'};
  tb.addEventListener('pointerdown',ev=>{ev.preventDefault();ev.stopPropagation();if(dTr&&dTr.vivo&&!morto){const d=dTr;trocaBtn(null);coleta(d)}});
  // v89: GRANADA com mira: 1º toque abre a trajetória (linha pontilhada + marcador de onde cai) e escolhe a distância (− / +); 2º toque lança; ✕ cancela
  let gm=false,gd=14;const GMIN=5,GMAX=34,GANG=.7;
  const gp=document.createElement('div');gp.className='gm-pn';gp.hidden=true;gp.innerHTML='<button type="button" data-a="-">−</button><div><b>14 m</b><span>DISTÂNCIA</span></div><button type="button" data-a="+">+</button><button type="button" data-a="x" class="gm-x">✕</button>';el.appendChild(gp);
  const gLin=new R.BufferGeometry(),gPts=new Float32Array(40*3);gLin.setAttribute('position',new R.BufferAttribute(gPts,3));
  const gL=new R.Line(gLin,new R.LineBasicMaterial({color:0xffe14a,transparent:true,opacity:.95,depthTest:false}));gL.frustumCulled=false;gL.renderOrder=20;gL.visible=false;sc.add(gL);
  const gA=new R.Mesh(new R.RingGeometry(.7,1,28),new R.MeshBasicMaterial({color:0xff4a2a,transparent:true,opacity:.85,side:R.DoubleSide,depthTest:false}));gA.rotation.x=-Math.PI/2;gA.renderOrder=21;gA.visible=false;sc.add(gA);
  const gAj=()=>{gp.querySelector('b').textContent=gd+' m'};
  const gLanc=()=>{const fx=-Math.sin(yaw),fz=-Math.cos(yaw),ca=Math.cos(GANG),v=Math.sqrt(Math.max(1,16*gd/Math.sin(2*GANG)));return{x:c.x+fx*.6,y:c.y+1.5,z:c.z+fz*.6,dx:fx*ca,dy:Math.sin(GANG),dz:fz*ca,v}};
  function gDesenha(){const L=gLanc(),g={x:L.x,y:L.y,z:L.z,vx:L.dx*L.v,vy:L.dy*L.v,vz:L.dz*L.v};let n=0,fim=null;
   for(let k=0;k<40;k++){gPts[k*3]=g.x;gPts[k*3+1]=g.y;gPts[k*3+2]=g.z;n=k+1;
    if(!fim){CAOS.granadas.passo(G,g,.06);if(k>2&&g.vy<0&&g.y<Math.max(G.altura(g.x,g.z),-.3)+.15)fim={x:g.x,y:g.y,z:g.z}}else{gPts[k*3]=fim.x;gPts[k*3+1]=fim.y;gPts[k*3+2]=fim.z}}
   gLin.attributes.position.needsUpdate=true;gLin.setDrawRange(0,n);const f=fim||g;gA.position.set(f.x,f.y+.08,f.z);const ra=CAOS.granadas.RAIO;gA.scale.set(ra,ra,1)}
  const gFecha=()=>{gm=false;gp.hidden=true;gL.visible=gA.visible=false};
  const gAdj=d=>{gd=Math.max(GMIN,Math.min(GMAX,gd+d));gAj()};
  gp.addEventListener('pointerdown',ev=>{ev.preventDefault();ev.stopPropagation();const a=ev.target.dataset&&ev.target.dataset.a;if(a==='-')gAdj(-2);else if(a==='+')gAdj(2);else if(a==='x')gFecha()});
  const lancarG=()=>{if(morto||voo||bo||gran<=0||!gran_)return;
   if(!gm){gm=true;gp.hidden=false;gL.visible=gA.visible=true;gAj();return}
   const L=gLanc();gFecha();gran--;hud.granada(gran);gran_.lancar(L.x,L.y,L.z,L.dx,L.dy,L.dz,L.v,'jogador');agir('atirar')};
  const veiculoBtn=()=>{if(voo==='balao'){if(bl.aberto&&!morto)pula();return}if(voo==='queda'){abrirP=true;return}if(!barcos||morto)return;if(bo)desce(false);else{const b=barcos.perto(c.x,c.z,4.2);if(b)sobe(b)}};
  if(CAOS.feedback)CAOS.feedback.montar(el);
  let vag=null,sin=null;
  const hud=CAOS.controles.criar(el,{ff:true,armas:slotsWP.map(i=>i<0?{ic:null,n:'VAZIO',vazio:1}:{ic:WP[i].ic?WP[i].ic+'?v='+CAOS.ver:null,n:WP[i].n}),teste:false,toStage,
   aoMirar:(dx,dy)=>girou(dx,dy),aoFogo:on=>{fogo=on&&!morto},aoPostura:poseBtn,aoArma:trocar,aoVeiculo:veiculoBtn,
   aoAcao:id=>{if(morto)return;if(id==='pular'){if(bo||voo)return;if(postura){postura=0;hud.marca(correr,0);return}agir('pular');return}
    if(id==='granada'){lancarG();return}
    if(id==='recarregar'){if(cb.recarregar(performance.now()/1000))agir('recarregar');return}agir(id)},
   aoConfig:()=>{if(!CAOS.abrirConfig)return;CAOS.abrirConfig();const cf=document.getElementById('cfg');if(cf&&!cf.querySelector('.cf-lobby')){const b=document.createElement('button');b.type='button';b.className='cf-lobby';b.textContent='VOLTAR AO LOBBY';b.onclick=()=>{cf.remove();sai()};cf.appendChild(b)}}});
  try{if(CAOS.vagalumes)vag=CAOS.vagalumes.criar({sc,G,casas:pegaCasas(),amb})}catch(err){console.warn('vagalumes falharam',err)}
  try{if(CAOS.sinais&&bots)sin=CAOS.sinais.criar({el,cam,bots,jogador:()=>c})}catch(err){console.warn('sinais falharam',err)}
  hud.vida(vida,VMAX);hud.arma(sel,cb.muni());hud.granada(0);
  // ---- v88: CONTROLE DE VIDEOGAME (Gamepad API: PS4/PS5, Xbox e genéricos no mapeamento "standard"). Analógico esquerdo anda, direito gira, R2 atira,
  //      ✕/A pula · ○/B agacha · □/X recarrega · △/Y troca de arma · L1 granada · R1 embarcar/saltar/paraquedas · L3 corre · direcional ←/→ arma · Options abre o menu
  const pad={x:0,y:0,fogo:false,bt:[],ativo:false};
  const dz=v=>Math.abs(v)<.16?0:(v-Math.sign(v)*.16)/.84;
  window.addEventListener('gamepadconnected',e=>{try{avisa('CONTROLE CONECTADO')}catch(_){}});
  function padPoll(dt){let g=null;try{const L=navigator.getGamepads?navigator.getGamepads():[];for(const q of L)if(q&&q.connected&&(!g||q.mapping==='standard'))g=q}catch(_){}   // v91: aceita QUALQUER controle (iPega e outros genéricos vêm sem o mapeamento "standard")
   if(!g){if(pad.ativo){pad.ativo=false;pad.x=pad.y=0;if(pad.fogo){pad.fogo=false;fogo=false}}return}
   const hat=g.mapping!=='standard'&&g.axes.length>9?g.axes[9]:9,hc=hat!==9&&Math.abs(hat)<=1.01?Math.round((hat+1)*3.5):-1;   // direcional como eixo (0=↑ 2=→ 4=↓ 6=←)
   const bt=i=>i===12&&hc===0||i===15&&hc===2||i===14&&hc===6||i===13&&hc===4||!!(g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.5)),bor=i=>{const n=bt(i),a=pad.bt[i];pad.bt[i]=n;return n&&!a};
   const aberto=!!document.getElementById('cfg')||!!document.getElementById('ce');
   if(bor(9)){if(aberto){const cf=document.getElementById('cfg');if(cf)cf.remove()}else hud.el.querySelector('.cb-gear').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))}
   if(aberto||morto){pad.x=pad.y=0;if(pad.fogo){pad.fogo=false;fogo=false}return}
   pad.ativo=true;
   let lx=dz(g.axes[0]||0),ly=-dz(g.axes[1]||0);const m=Math.hypot(lx,ly);if(m>1){lx/=m;ly/=m}pad.x=lx;pad.y=ly;
   const ri=g.mapping==='standard'||g.axes.length<6?[2,3]:[2,5],rx=dz(g.axes[ri[0]]||0),ry=dz(g.axes[ri[1]]||0);if(rx||ry)girou(rx*Math.abs(rx)*520*dt,ry*Math.abs(ry)*330*dt);
   const f=bt(7);if(f&&!pad.fogo){pad.fogo=true;fogo=true}else if(!f&&pad.fogo){pad.fogo=false;fogo=false}
   if(bor(0)){if(!bo&&!voo){if(postura){postura=0;hud.marca(correr,0)}else agir('pular')}}
   if(bor(1)){if(gm)gFecha();else poseBtn('agachar')}if(bor(2)){if(cb.recarregar(performance.now()/1000))agir('recarregar')}
   if(bor(3))trocar(slotsWP.findIndex((w,i)=>i!==sel&&w>=0));
   if(bor(12)&&dTr){const d=dTr;trocaBtn(null);coleta(d)}   // direcional ↑ = TROCAR ARMA do chão
   if(bor(4))lancarG();if(bor(5))veiculoBtn();if(bor(10))poseBtn('correr');
   if(gm){if(bor(14))gAdj(-2);if(bor(15))gAdj(2);}
   else if(bor(14)||bor(15)){const d=bt(15)?1:-1;let k=sel;for(let t=0;t<slotsWP.length;t++){k=(k+d+slotsWP.length)%slotsWP.length;if(slotsWP[k]>=0){trocar(k);break}}}}
  const vvEl=document.createElement('div');vvEl.className='rq-vivos';el.appendChild(vvEl);let ultAr=-1,ultVv='';
  const info=document.createElement('div');info.className='bl-info';info.hidden=true;el.appendChild(info);
  const sai=()=>{if(!vivo)return;vivo=false;cancelAnimationFrame(raf);removeEventListener('keydown',tKey,true);removeEventListener('keyup',tUp,true);
   try{const cf=document.getElementById('cfg');if(cf)cf.remove()}catch(_){}
   try{CAOS.feedback&&CAOS.feedback.desmontar();vag&&vag.dispose();sin&&sin.dispose()}catch(_){}try{cb.dispose();barcos&&barcos.dispose();amb&&amb.dispose();casasM&&casasM.dispose();drops&&drops.dispose();gran_&&gran_.dispose();bots&&bots.dispose();bl&&bl.dispose();pq&&pq.dispose()}catch(_){}
   try{raiz.traverse(o=>{if(o.isMesh){o.geometry&&o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(x=>{if(x){x.map&&x.map.dispose();x.dispose()}})}});m.M.forEach(x=>x.dispose());r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(_){}
   if(CAOS.missoes)CAOS.missoes.partidaFim();
   delete CAOS.partida;carga=null;el.remove();st.classList.remove('em-partida');avisaSite(false);if(CAOS.lobby)CAOS.lobby.paused=wasPaused};
  const tKey=ev=>{if(document.getElementById('ce'))return;   // editor de controles aberto: ele cuida das teclas
   if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();const cf=document.getElementById('cfg');if(cf){cf.remove();return}hud.el.querySelector('.cb-gear').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));return}
   if(!Ky[ev.code]&&!ev.repeat){const AC={KeyR:'recarregar'};
    if(ev.code==='KeyC')poseBtn('agachar');else if(ev.code==='KeyZ')poseBtn('deitar');else if(ev.code==='Space'){if(!morto&&!bo&&!voo){if(postura){postura=0;hud.marca(correr,0)}else{agir('pular')}}}
    else if(ev.code==='KeyE')veiculoBtn();else if(ev.code==='KeyN'&&amb)amb.avancar();else if(ev.code==='KeyR'&&!morto){if(cb.recarregar(performance.now()/1000))agir('recarregar')}
    else if(/^Digit[1-4]$/.test(ev.code))trocar(+ev.code.slice(5)-1);else if(ev.code==='KeyQ'){for(let q=1;q<=slotsWP.length;q++){const k=(sel+q)%slotsWP.length;if(slotsWP[k]>=0){trocar(k);break}}}else if(AC[ev.code])agir(AC[ev.code])}
   Ky[ev.code]=1;if(/^(Arrow|Space)/.test(ev.code))ev.preventDefault()};
  const tUp=ev=>{Ky[ev.code]=0};addEventListener('keydown',tKey,true);addEventListener('keyup',tUp,true);
  const BOCA=new R.Vector3(),CF=new R.Vector3();
  function boca(w){try{const g=w&&w.m&&typeof GUNGLB!=='undefined'&&GUNGLB[w.m],gs=typeof GUNGLB!=='undefined'?GUNGLB.gs:1.3;
   const lx=g?g.b[1]*gs:24,ly=g?(g.b[2]+g.b[3])/2*gs:0;m.gn.updateWorldMatrix(true,false);BOCA.set(lx,ly,0).applyMatrix4(m.gn.matrixWorld);
   return isFinite(BOCA.x+BOCA.y+BOCA.z)?BOCA:null}catch(_){return null}}
  const OMBRO=.85;   // câmera sobre o ombro (estilo Free Fire): o boneco fica um pouco à esquerda e a mira (centro) livre
  const ANDA=75,CORRE=125,AGACHA=55,DEITA=22,ACEL=9,NADA=1;let lt=0,shown=false;
  setTimeout(()=>{if(vivo)el.classList.add('pronto')},80);   // nunca fica invisível por esperar o 1º quadro
  // v85: RESOLUÇÃO ADAPTATIVA contra lag: se a média de quadros ficar lenta por ~2 s, a imagem 3D desce 10% (mínimo 60%); se sobrar folga por ~6 s, sobe de volta.
  const ad={n:0,t:0,f:1,bom:0};const adapta=dt=>{ad.n++;ad.t+=dt;if(ad.n<90)return;const med=ad.t/ad.n,alvo=1/Math.min(60,1000/GX.iv());ad.n=0;ad.t=0;
   if(med>alvo*1.35&&ad.f>.6){ad.f=Math.max(.6,ad.f-.1);ad.bom=0;r.setSize(Math.round(W*ad.f),Math.round(H*ad.f),false)}
   else if(med<alvo*1.08&&ad.f<1){if(++ad.bom>=3){ad.f=Math.min(1,ad.f+.1);ad.bom=0;r.setSize(Math.round(W*ad.f),Math.round(H*ad.f),false)}}else ad.bom=0};
  (function loop(ts){if(!vivo)return;raf=requestAnimationFrame(loop);try{quadro(ts)}catch(err){console.error('partida: erro no quadro',err);sai();erroCard('Erro na partida',err)}})(0);
  function quadro(ts){if(ts-lt<GX.iv()*.6)return;const dt=Math.min(.1,(ts-lt)/1000);lt=ts;if(document.hidden)return;adapta(dt);const agora=ts/1000;if(CAOS.missoes&&!morto)CAOS.missoes.tempo(dt);
   padPoll(dt);let ix=jx+pad.x+((Ky.KeyD||Ky.ArrowRight)?1:0)-((Ky.KeyA||Ky.ArrowLeft)?1:0),iy=jy+pad.y+((Ky.KeyW||Ky.ArrowUp)?1:0)-((Ky.KeyS||Ky.ArrowDown)?1:0);
   if(morto){ix=iy=0}
   const mag=Math.hypot(ix,iy);if(mag>1){ix/=mag;iy/=mag}
   if(barcos)barcos.atualizar(dt,ix,iy);
   if(bl)bl.atualizar(dt);
   const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
   if(voo){voar(dt,ix,iy,fx,fz,rx,rz)}else if(bo){   // sentado no barco: o analógico dirige; o jogador acompanha o banco
    const a=barcos.assento(bo);c.x=a.x;c.z=a.z;c.y=a.y;c.vy=0;c.chao=true;c.nada=false;e.vx=e.vy=0;e.vel=0;e.andando=e.correndo=0;e.a=-bo.rot;e.st=1;postura=1;
    ys+=(c.y-ys)*(1-Math.exp(-dt*20));e.x=c.x/K;e.y=c.z/K;e.z=ys/K;
    if(ctrl){ctrl.guiar(0,0,1);ctrl.atualizar(dt,e,e.a)}else poseN(e,m,e.a,performance.now()/1000);
   }else{
    // travas: só as ações que mexem no corpo (pular, recarregar, sacar, cair...). Atirar NÃO trava: dá para andar atirando.
    
    if(c.nada&&postura){postura=0;hud.marca(correr,0)}
    const corre=(!postura&&(Ky.ShiftLeft||Ky.ShiftRight||correr))?1:0,vb=(postura===2?DEITA:postura===1?AGACHA:corre?CORRE:ANDA)*(c.nada?NADA:1);
    const k=1-Math.exp(-dt*ACEL);e.vx+=((fx*iy+rx*ix)*vb-e.vx)*k;e.vy+=((fz*iy+rz*ix)*vb-e.vy)*k;e.vel=Math.hypot(e.vx,e.vy);e.andando=e.vel>8?1:0;e.correndo=corre&&e.andando?1:0;
    const chaoAnt=c.chao;F.mover(G,c,e.vx*K,e.vy*K,dt);
    if(c.chao&&!chaoAnt&&c.queda>11){dano((c.queda-11)*9)}if(c.chao)c.queda=0;
    // corpo: vira para onde anda; ao atirar/mirar (ft) vira para a mira (câmera), como no sistema antigo
    if(ft>0)ft-=dt;
    const alvoA=ft>0?Math.atan2(fz,fx):(e.vel>8?Math.atan2(e.vy,e.vx):null);
    if(alvoA!==null&&!morto){let d=alvoA-e.a;d=Math.atan2(Math.sin(d),Math.cos(d));e.a+=d*(1-Math.exp(-dt*(ft>0?13:12)))}
    const pv=c.nada?2:postura;e.st=pv;
    // y visual suave (degraus sem "pulinho"); em queda segue o corpo. O corpo vai para a posição do quadro ATUAL antes do animador (antes ficava 1 quadro atrás da câmera → tremida)
    ys+=(c.y-ys)*(1-Math.exp(-dt*(c.chao?22:60)));e.x=c.x/K;e.y=c.z/K;e.z=ys/K;
    if(ctrl){ctrl.guiar(e.vel,e.correndo,pv);const rm=ctrl.atualizar(dt,e,e.a);if(rm&&dt>0&&morto&&(rm.dx||rm.dz)){F.mover(G,c,rm.dx*K/dt,rm.dz*K/dt,dt);e.x=c.x/K;e.y=c.z/K}}else poseN(e,m,e.a,performance.now()/1000);
   }
   wr.position.set(0,0,0);   // o animador posiciona m.g em (x,z,y) dentro do grupo K
   // câmera 3ª pessoa: não atravessa parede nem chão; encurta na hora e volta devagar
   camX=c.x;camZ=c.z;camY=ys;   // câmera presa ao jogador (a altura já vem suavizada em ys)
   // v87: AJUDA DE MIRA leve (estilo Free Fire): só enquanto atira e sem girar a câmera; puxa devagar para UM alvo já perto da mira e não troca de alvo até ele sair/morrer
   if(CAOS.mira&&CAOS.mira.get().ajuda&&(Ky.KeyF||fogo)&&!morto&&!voo&&!bo&&cb&&cb.alvos&&performance.now()/1000-tGiro>.25){
    const ex=c.x,ey=c.y+1.4,ez=c.z,nz=a=>{a%=6.2832;return a>3.1416?a-6.2832:a<-3.1416?a+6.2832:a};
    const ang=al=>{const dx=al.x-ex,dz=al.z-ez,h=Math.hypot(dx,dz)||1e-6,dy=al.y+1.15-ey;return{dy:nz(Math.atan2(-dx,-dz)-yaw),dp:-Math.atan2(dy,h)-pitch,d:h}};
    let al=ajAlvo&&ajAlvo.hp>0?ajAlvo:null,an=al&&ang(al);
    if(an&&(Math.abs(an.dy)>.22||Math.abs(an.dp)>.3||an.d>55)){al=ajAlvo=null}
    if(!al){let best=9;for(const t of cb.alvos){if(!(t.hp>0))continue;const q=ang(t);if(q.d>45||q.d<1.5)continue;const sc2=Math.hypot(q.dy,q.dp);if(Math.abs(q.dy)<.09&&Math.abs(q.dp)<.12&&sc2<best){best=sc2;al=t;an=q}}ajAlvo=al}
    if(al&&an){const f=Math.min(1,dt*3.2);yaw+=an.dy*f;pitch=cl(pitch+an.dp*f,-.35,1.2)}
   }else if(!fogo&&!Ky.KeyF)ajAlvo=null;
   const cp2=Math.cos(pitch),sp2=Math.sin(pitch),ty=camY+(bo||voo?1.5:(postura===2||c.nada)?.6:postura===1?1.05:1.3),om=(bo||voo==='balao')?0:OMBRO,tx=camX+rx*om,tz=camZ+rz*om,ddx=Math.sin(yaw)*cp2,ddy=sp2,ddz=Math.cos(yaw)*cp2,dalvo=(bo||voo)?dist*1.6:dist;
   const dd=F.camera(G,tx,ty,tz,ddx,ddy,ddz,dalvo);camD+=(dd-camD)*(dd<camD?1:1-Math.exp(-dt*5));camD=Math.min(camD,dd);
   let cx=tx+ddx*camD,cz=tz+ddz*camD,cy=ty+ddy*camD;const gc=G.altura(cx,cz);cy=Math.max(cy,gc<F.FUNDO_NADA?-3:gc+.3);cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);
   const sub=cy<-.05&&gc<-.5;el.querySelector('.mp-sub').classList.toggle('on',sub);
   // combate: ponto mirado pela câmera → bala sai da boca da arma
   const dCam=Math.hypot(cx-tx,cy-ty,cz-tz),mr=cb.mirar(dCam,null);hud.alvo(mr.tipo==='alvo');
   if(!morto&&!voo&&(Ky.KeyF||fogo)&&!c.nada){
    // a bala sai da BOCA do cano de verdade (posição da arma na mão, vinda do animador) em direção ao ponto mirado pela câmera;
    // se a boca não puder ser lida (arma sem modelo / erro) ou estiver "atrás" da mira, usa um ponto à frente do corpo
    let mx,my,mz;const bc=boca(WP[e.w]);cam.getWorldDirection(CF);
    if(bc&&(mr.x-bc.x)*CF.x+(mr.y-bc.y)*CF.y+(mr.z-bc.z)*CF.z>.3){mx=bc.x;my=bc.y;mz=bc.z}
    else{const alt=postura===2?.35:postura===1?.95:1.35;mx=c.x+fx*.8+rx*.22;mz=c.z+fz*.8+rz*.22;my=c.y+alt}
    if(cb.atirar(mx,my,mz,mr,agora,null)){ft=.6;agir('atirar')}else if(cb.arma&&!cb.recarregando&&cb.mag<=0)agir('recarregar')}
   cb.atualizar(dt);
   if(!morto&&vida<VMAX&&agora-tDanoJ>2){regJ+=dt;while(regJ>=.5){regJ-=.5;vida=Math.min(VMAX,vida+5)}}   // v89: 2 s sem levar dano → +5 de vida a cada .5 s
   if(drops){drops.atualizar(dt,c);let dTroca=null;if(!morto&&!voo&&!bo){const d=drops.perto(c.x,c.z,1.6,x=>!(x.tipo==='colete'&&armor>=100)&&!(x.tipo==='granada'&&gran>=5));
     if(d){if(d.tipo!=='arma')coleta(d);else{const i=WP.findIndex(w=>w.id===d.id),tem=slotsWP.some(x=>x>=0&&!WP[x].fist);   // v89: arma igual ou sem nenhuma arma = pega sozinho; outra arma = botão TROCAR
       if(i>=0&&(slotsWP.indexOf(i)>=0||!tem))coleta(d);else dTroca=d}}}
    trocaBtn(dTroca)}
   if(gm){if(morto||voo||bo||gran<=0)gFecha();else gDesenha()}
   if(gran_)gran_.atualizar(dt);if(bots)bots.atualizar(dt,agora,cam.position);
   if(vag)vag.atualizar(dt);if(sin)sin.atualizar(dt,agora,1+(bots?bots.vivos():0)+(morto?100:0),!morto&&!voo);
   {if(armor!==ultAr){ultAr=armor;hud.colete(armor)}const vv='VIVOS '+(1+(bots?bots.vivos():0));if(vv!==ultVv){ultVv=vv;vvEl.textContent=vv}if(toastT>0)toastT-=dt}
   const mu=cb.muni();if(mu!==ultMuni){ultMuni=mu;hud.arma(sel,mu)}if(vida!==ultVida){ultVida=vida;hud.vida(vida,VMAX)}
   // botão de veículo: aparece perto de um barco (ou dentro dele)
   hud.veiculo(voo==='balao'?(bl.aberto&&!morto?'SALTAR':null):voo==='queda'?(qs&&!qs.para&&!morto?'PARAQUEDAS':null):bo?'SAIR':(barcos&&!morto&&barcos.perto(c.x,c.z,4.2))?'EMBARCAR':null);
   // aviso do balão (tempo até abrir o chão)
   {let t='';if(voo==='balao'){t=bl.fase==='espera'?'BALÃO EM VOO · O CHÃO ABRE EM '+Math.ceil(bl.falta())+' s':bl.fase==='abrindo'?'ABRINDO O CHÃO…':'CHÃO ABERTO · TOQUE EM SALTAR'}
    else if(voo==='queda')t=qs&&qs.para?'PARAQUEDAS ABERTO':'QUEDA LIVRE · PARAQUEDAS ABRE SOZINHO PERTO DO CHÃO';
    if(!t&&toastT>0)t=toast;if(t!==txtInfo){txtInfo=t;info.textContent=t;info.hidden=!t}}
   sol.position.set(camX-60,ys+90,camZ+40);cull(cam.position);if(casasM)casasM.atualizar(cam.position);if(amb)amb.atualizar(dt,cam.position,c.y,sub);
   r.render(sc,cam);
   if(!shown){shown=true;el.classList.add('pronto')}
  }
 }
})();
