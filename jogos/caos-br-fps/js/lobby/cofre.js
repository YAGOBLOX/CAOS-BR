/* CAOS BR FPS · COFRE (v52): inventário de personalização, aberto pelo botão COFRE do lobby. Tela cheia, fundo próprio (sem transparência).
   Por enquanto SÓ A ESTRUTURA: não existe nenhum item, roupa, skin ou personagem. Esquerda = palco do personagem (container #cofrePersonagem
   reservado para o boneco 3D); direita = trilho de categorias + área de itens.
   PARA ADICIONAR (futuro), sem mexer na interface:
     CAOS.cofre.itens.camisas.push({id:'x1',nome:'CAMISA TAL',img:'img/cofre/x1.png',raro:2});    // raro: 0 comum · 1 raro · 2 épico · 3 lendário
     CAOS.cofre.aoEquipar=(cat,item)=>{...}      // chamado ao tocar em EQUIPAR
   Categorias novas: uma linha em CAT (grupo 's' = especiais, 'p' = personalizar) e o ícone em ICO. O lobby 3D fica pausado enquanto aberto. */
(function(){
 const ICO={
  conjuntos:'<path d="M12 9L4.600 14.400a1.300 1.300 0 0 0 .8 2.300h13.200a1.300 1.300 0 0 0 .8-2.300L12 9zm0 0V7.500a2 2 0 1 0-2-2"/>',
  personagens:'<circle cx="12" cy="8" r="3.600"/><path d="M5 20c0-4 3.200-6.500 7-6.500s7 2.500 7 6.500z"/>',
  roupas:'<path d="M8 4l4 2 4-2 4 3-2 3-2-1v11H8V9l-2 1-2-3z"/><path d="M12 6v14"/>',
  camisas:'<path d="M8.500 4L12 6l3.500-2L21 7l-2.500 4-2-1V20h-9V10l-2 1L3 7z"/>',
  calcas:'<path d="M7 3h10l1 18h-4.500L12 10l-1.500 11H6z"/>',
  calcados:'<path d="M5 4h6v7l7 2.500c1.200.4 2 1.500 2 2.800V19H4z"/><path d="M4 16h16"/>',
  cabelo:'<path d="M6 13a6 6 0 0 1 12 0v2c0 3-2.500 5-6 5s-6-2-6-5z"/><path d="M6.500 11c3 0 7-1.500 9-5 1 2.500 1.500 4 2 5"/>',
  chapeus:'<path d="M5 15a7 7 0 0 1 14 0"/><path d="M3 15h18v2.500H3z"/><path d="M12 8V6"/>',
  mascaras:'<path d="M12 3c4.500 0 8 2.500 8 7 0 5-3 10-8 11-5-1-8-6-8-11 0-4.500 3.500-7 8-7z"/><path d="M8 10.500l2.500 1M16 10.500l-2.500 1M9 16h6"/>',
  luvas:'<path d="M7 11V6.500a1.500 1.500 0 0 1 3 0V10m0-1V5.500a1.500 1.500 0 0 1 3 0V10m0-1V6a1.500 1.500 0 0 1 3 0v6c0 4-2 7-6 7s-5-2.500-5-5l-1-3a1.500 1.500 0 0 1 2.500-1l1 1.500"/>',
  paraquedas:'<path d="M3 11a9 8 0 0 1 18 0z"/><path d="M3 11l9 9 9-9M8 11l4 9 4-9"/><circle cx="12" cy="21" r=".8"/>',
  acessorios:'<path d="M3 10h18"/><path d="M5 10v4a3 3 0 0 0 6 0v-4M13 10v4a3 3 0 0 0 6 0v-4"/>'
 };
 const CAT=[
  {id:'conjuntos',n:'CONJUNTOS',g:'s',d:'Skins completas: roupa, máscara e acessórios num só item.'},
  {id:'personagens',n:'PERSONAGENS',g:'s',d:'Escolha quem você vai ser na partida.'},
  {id:'roupas',n:'ROUPAS',g:'p',d:'Casacos, jaquetas e roupas de cima.'},
  {id:'camisas',n:'CAMISAS',g:'p',d:'Camisas e camisetas.'},
  {id:'calcas',n:'CALÇAS',g:'p',d:'Calças e bermudas.'},
  {id:'calcados',n:'CALÇADOS',g:'p',d:'Tênis, botas e sandálias.'},
  {id:'cabelo',n:'CABELO',g:'p',d:'Cortes, cores e penteados.'},
  {id:'chapeus',n:'CHAPÉUS',g:'p',d:'Bonés, gorros e capacetes.'},
  {id:'mascaras',n:'MÁSCARAS',g:'p',d:'Máscaras e proteções de rosto.'},
  {id:'luvas',n:'LUVAS',g:'p',d:'Luvas e proteções de mão.'},
  {id:'paraquedas',n:'PARAQUEDAS',g:'p',d:'Escolha o paraquedas que abre na sua queda.'},
  {id:'acessorios',n:'ACESSÓRIOS',g:'p',d:'Óculos, mochilas e detalhes extras.'}
 ];
 const C=CAOS.cofre={categorias:CAT,itens:{},sel:{cat:'conjuntos',item:null},equipados:{},aoEquipar:null};
 CAT.forEach(c=>{C.itens[c.id]=[]});
 // o ÚNICO item existente: o personagem principal que já aparece no lobby (vem equipado). A miniatura é uma foto dele tirada na hora (veja montaBoneco).
 C.itens.conjuntos.push({id:'principal',nome:'PERSONAGEM PRINCIPAL',raro:0,boneco:true});C.equipados.conjuntos='principal';
 // v69: roupas do dono (CAOS.ROUPAS, js/dados/roupas-dados.js). O que está vestido fica em localStorage `rp`; CAOS.roupa (personagens/roupas.js) aplica no boneco.
 // v84: roupas SÓ as ganhas nas caixas (CAOS.roupasGanhas); raridade de CAOS.RANK_ROUPAS (mesmas 7 raridades das máscaras). Sem nenhuma = corpo base.
 C.sincRoupas=function(){
  const RZ=CAOS.RARIDADES||[],Q=CAOS.RANK_ROUPAS||{};let rp={};try{rp=JSON.parse(localStorage.getItem('rp'))||{}}catch(e){}let mud=0;
  ['calcas','calcados','camisas'].forEach(cat=>{
   const L=(CAOS.ROUPAS||[]).filter(r=>r[0]===cat&&CAOS.roupasGanhas.tem(r[1])).map((r,j)=>{const q=Q[r[1]]||{i:0},z=RZ[q.i]||{};return{id:r[1],nome:r[2],raro:q.i,pos:j,cor:z.cor,rnome:z.nome,img:r[4]||'img/roupas/'+r[1]+'.jpg',roupa:true}});
   L.sort((a,b)=>b.raro-a.raro||b.pos-a.pos);C.itens[cat]=L;
   if(rp[cat]&&!L.some(x=>x.id===rp[cat])){delete rp[cat];mud=1}
   if(rp[cat])C.equipados[cat]=rp[cat];else delete C.equipados[cat]});
  if(mud)try{localStorage.setItem('rp',JSON.stringify(rp))}catch(e){}};
 C.sincRoupas();
 
 (CAOS.PARAQUEDAS||[]).forEach(r=>{C.itens.paraquedas.push({id:r[0],nome:r[1],raro:r[2],img:'img/paraquedas/'+r[0]+'.png',paraq:true})});if(CAOS.paraq&&CAOS.paraq.sel())C.equipados.paraquedas=CAOS.paraq.sel();
 try{const rp=JSON.parse(localStorage.getItem('rp'))||{};for(const k in rp)if(C.itens[k]&&C.itens[k].some(x=>x.id===rp[k]))C.equipados[k]=rp[k]}catch(e){}
 // v76: máscaras SÓ as ganhas nas caixas (CAOS.mascaras, js/loja/inventario.js). Sincroniza a lista e tira do boneco a que não for do jogador.
 C.sincMascaras=function(){
  // v78: cor/nome da raridade de CADA máscara (CAOS.RANK_MASCARAS + CAOS.RARIDADES) e lista ordenada da mais rara (topo) para a menos rara
  const rk={},RZ=CAOS.RARIDADES||[];if(CAOS.RANK_MASCARAS)for(const k in CAOS.RANK_MASCARAS)CAOS.RANK_MASCARAS[k].forEach((n,j)=>{rk['mascara_'+String(n).padStart(3,'0')]={i:RZ.findIndex(x=>x.id===k),j}});
  const L=(CAOS.ROUPAS||[]).filter(r=>r[0]==='mascaras'&&CAOS.mascaras.tem(r[1])).map(r=>{const q=rk[Object.keys(rk).find(id=>r[1].indexOf(id)===0)||'']||{i:0,j:0},z=RZ[q.i]||{};return{id:r[1],nome:r[2],raro:q.i,pos:q.j,cor:z.cor,rnome:z.nome,img:r[4],roupa:true}});
  L.sort((a,b)=>b.raro-a.raro||b.pos-a.pos);C.itens.mascaras=L;
  try{const rp=JSON.parse(localStorage.getItem('rp'))||{};if(rp.mascaras&&!CAOS.mascaras.tem(rp.mascaras)){delete rp.mascaras;localStorage.setItem('rp',JSON.stringify(rp))}if(rp.mascaras)C.equipados.mascaras=rp.mascaras;else delete C.equipados.mascaras}catch(e){}};
 C.sincMascaras();
 const vestir=(cat,id)=>{const ok=C.itens[cat]&&C.itens[cat].some(x=>x.roupa);if(!ok)return;let o={};try{o=JSON.parse(localStorage.getItem('rp'))||{}}catch(e){}if(id)o[cat]=id;else delete o[cat];try{localStorage.setItem('rp',JSON.stringify(o))}catch(e){}if(CAOS.roupa)CAOS.roupa.atualizar()};
 const svg=(id,cl)=>'<svg class="'+(cl||'')+'" viewBox="0 0 24 24">'+ICO[id]+'</svg>';
 const RAR=['#9aa3b0','#3fa0ff','#b45cff','#ffb81f'];
 // Mostra no palco o MESMO boneco do lobby (humanoid + poseN, com a arma equipada). Renderer próprio, só enquanto o cofre está aberto.
 // Arrastar gira o boneco. onFoto(url) recebe uma foto dele para a miniatura do item. Se o 3D não carregar, fica a silhueta tracejada.
 function montaBoneco(box,onFoto,prev){
  let vivo=true,raf=0,r=null,mm=null,sc=null,pqW=null,pqI=null,pqId=null;
  const parar=()=>{vivo=false;if(mm)mm.rpOff=1;cancelAnimationFrame(raf);if(r){try{r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(e){}r=null}};
  CAOS.loadChars().then(()=>{
   if(!vivo||!window.THREE)return;
   const R=THREE,W0=eqs[0],W=224,H=430;
   r=new R.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(1);r.setSize(W,H,false);r.setClearColor(0,0);
   const cv=r.domElement;cv.className='cv-3d';box.appendChild(cv);
   sc=new R.Scene();const cam=new R.PerspectiveCamera(32,W/H,1,600);cam.position.set(0,33,138);cam.lookAt(0,30,0);
   sc.add(new R.HemisphereLight(0xb4c2ff,0x8a6a44,.9));
   const key=new R.DirectionalLight(0xffe0b4,.95);key.position.set(-70,130,95);sc.add(key);
   const rim=new R.PointLight(0xff9a3c,.9,380,1);rim.position.set(110,55,-70);sc.add(rim);
   const cool=new R.DirectionalLight(0x7fa4ff,.5);cool.position.set(-60,70,-230);sc.add(cool);
   const m=humanoid([W0]);mm=m;sc.add(m.g);m.relax=1;m.rpPrev=prev;if(CAOS.roupa)CAOS.roupa.aplicar(m);
   if(pqId)parar.paraq(pqId);
   const e={x:0,y:0,z:0,hp:200,st:0,fl:0,w:W0};
   let spin=0,drag=null,t0=performance.now(),foto=false;
   box.addEventListener('pointerdown',ev=>{drag=ev.clientX;try{box.setPointerCapture(ev.pointerId)}catch(_){}});
   box.addEventListener('pointermove',ev=>{if(drag===null)return;spin-=(ev.clientX-drag)*.012;drag=ev.clientX});
   const up=()=>{drag=null};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
   (function loop(){raf=requestAnimationFrame(loop);if(!vivo||document.hidden)return;
    const t=(performance.now()-t0)/1000;const gi=.95+spin+(drag===null?Math.sin(t*.5)*.1:0);poseN(e,m,gi,t);m.g.position.set(0,0,0);if(pqI){pqW.rotation.y=gi;pqI.mostrar(true,0,0,0,undefined,1/60)}
    r.render(sc,cam);box.classList.add('pronto');
    if(!foto&&t>1.6){foto=true;try{onFoto&&onFoto(cv.toDataURL('image/png'))}catch(_){}}
   })();
  }).catch(()=>{});
  // v70: mostra um paraquedas (GLB) no palco no lugar do boneco; id vazio volta ao boneco
  parar.paraq=id=>{pqId=id||null;if(!sc||!mm)return;if(pqI){pqI.dispose();sc.remove(pqW);pqI=pqW=null}mm.g.visible=!id;if(!id||!CAOS.paraq)return;
   CAOS.paraq.carregar(id).then(gl=>{if(!vivo||pqId!==id||!gl)return;const i=CAOS.paraq.criar(null,gl);if(!i)return;if(pqI){pqI.dispose();sc.remove(pqW)}
    const w=new THREE.Group();w.scale.setScalar(16);w.position.y=-2;w.add(i.g);sc.add(w);pqW=w;pqI=i})};
  parar.reaplica=()=>{if(mm&&CAOS.roupa)CAOS.roupa.aplicar(mm)};
  return parar;
 }

 CAOS.abrirCofre=function(){
  C.sincMascaras();C.sincRoupas();
  const st=document.getElementById('stage');if(!st||document.getElementById('cofre'))return;
  const el=document.createElement('div');el.id='cofre';el.className='cv';el.setAttribute('role','dialog');el.setAttribute('aria-label','Cofre');
  const wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;
  let nick='JOGADOR_01';try{nick=document.getElementById('nick').textContent||nick}catch(e){}
  const grupo=g=>g==='s'?CAT.filter(c=>c.g===g).map(c=>'<button class="cv-tab sp" data-c="'+c.id+'">'+svg(c.id)+'<span>'+c.n+'</span></button>').join(''):
   CAT.filter(c=>c.g===g).map(c=>'<button class="cv-tab ic" data-c="'+c.id+'" title="'+c.n+'" aria-label="'+c.n+'">'+svg(c.id)+'</button>').join('');
  el.innerHTML=
   '<i class="cv-bg"></i>'+
   '<header class="cv-top"><div class="cv-tt"><img src="img/ui/cofre.png" alt=""><div><b>COFRE</b><small>Personalize o seu personagem</small></div></div><button class="cv-x" aria-label="Fechar">✕</button></header>'+
   '<div class="cv-body">'+
    '<section class="cv-pv"><i class="cv-cone"></i><i class="cv-brk a"></i><i class="cv-brk b"></i><i class="cv-brk c"></i><i class="cv-brk d"></i>'+
     '<div class="cv-ped"><i class="r1"></i><i class="r2"></i><i class="r3"></i></div>'+
     '<div id="cofrePersonagem" class="cv-char"><svg viewBox="0 0 100 200"><circle cx="50" cy="26" r="17"/><path d="M26 66c0-9 10-14 24-14s24 5 24 14v52H26z"/><path d="M26 70L10 112M74 70l16 42M36 118v70M64 118v70"/></svg></div>'+
     '<div class="cv-plate"><span class="av"></span><div><b>'+nick.replace(/[<>&]/g,'')+'</b><small></small></div></div></section>'+
    '<section class="cv-pn"><i class="cv-edge"></i>'+
     '<nav class="cv-rail">'+grupo('p')+'</nav>'+
     '<div class="cv-ct"><div class="cv-sps">'+grupo('s')+'</div><header class="cv-ch"><span class="cv-ci"></span><div><b class="cv-cn"></b><small class="cv-cd"></small></div><em class="cv-cc"></em></header><div class="cv-grid"></div>'+
      '<footer class="cv-ft"><span>SELECIONADO<b class="cv-sv">—</b></span><button class="cv-eq" disabled>EQUIPAR</button></footer></div></section></div>';
  const $=s=>el.querySelector(s);
  // v70: PRÉVIA. Clicar numa peça mostra ela no boneco (ou o paraquedas no palco) SEM gravar nada; só EQUIPAR grava. Trocar de aba, fechar ou escolher outra volta ao equipado.
  const prev={};let parar=null;
  function previa(cat,id){const it=(C.itens[cat]||[]).find(x=>x.id===id);if(!it)return;
   if(it.roupa){prev[cat]=id;parar&&parar.reaplica()}
   else if(it.paraq){parar&&parar.paraq(id)}}
  function limpaPrevia(){let t=0;for(const k in prev){delete prev[k];t=1}if(t&&parar)parar.reaplica();if(parar)parar.paraq(null)}
  function render(){
   const cat=CAT.find(c=>c.id===C.sel.cat)||CAT[0],L=C.itens[cat.id]||[];
   el.querySelectorAll('.cv-tab').forEach(b=>b.classList.toggle('on',b.dataset.c===cat.id));
   $('.cv-ci').innerHTML=svg(cat.id);$('.cv-cn').textContent=cat.n;$('.cv-cd').textContent=cat.d;$('.cv-cc').textContent=L.length+(L.length===1?' ITEM':' ITENS');
   const g=$('.cv-grid');g.classList.remove('in');void g.offsetWidth;g.classList.add('in');
   if(L.length){
    g.className='cv-grid in';
    g.innerHTML=L.map(it=>'<button class="cv-it'+(C.sel.item===it.id?' on':'')+(C.equipados[cat.id]===it.id?' eq':'')+'" data-id="'+it.id+'" style="--rc:'+(it.cor||RAR[it.raro|0])+'"><span class="im" style="background-image:url('+(it.img||'')+')">'+(it.img?'':svg(cat.id,'ph'))+'</span><b>'+it.nome+'</b>'+(it.rnome?'<i class="rn">'+it.rnome+'</i>':'')+(C.equipados[cat.id]===it.id?'<u>EQUIPADO</u>':'')+'</button>').join('');
    g.querySelectorAll('.cv-it').forEach(b=>b.onclick=()=>{C.sel.item=b.dataset.id;previa(cat.id,b.dataset.id);render()});
   }else{
    g.className='cv-grid vazio in';
    g.innerHTML='<div class="cv-ghost">'+'<i></i>'.repeat(10)+'</div><div class="cv-empty"><span class="ring">'+svg(cat.id)+'</span><b>Nada por aqui ainda</b><small>Os itens de '+cat.n.toLowerCase()+' aparecerão aqui.</small></div>';
   }
   const it=L.find(x=>x.id===C.sel.item);$('.cv-sv').textContent=it?it.nome:'—';
   const jaEq=!!it&&C.equipados[cat.id]===it.id,eq=$('.cv-eq'),tira=jaEq&&!!it.roupa;eq.disabled=!it||(jaEq&&!tira);eq.textContent=tira?'REMOVER':jaEq?'EQUIPADO':'EQUIPAR';eq.onclick=()=>{if(!it)return;if(tira){delete C.equipados[cat.id];vestir(cat.id,null)}else{C.equipados[cat.id]=it.id;delete prev[cat.id];vestir(cat.id,it.id);if(it.paraq&&CAOS.paraq)CAOS.paraq.definir(it.id);C.aoEquipar&&C.aoEquipar(cat.id,it)}render();placa()};
  }
  // plaquinha do palco: mostra o conjunto equipado
  function placa(){const q=C.equipados.conjuntos,it=q&&C.itens.conjuntos.find(x=>x.id===q);$('.cv-plate small').textContent=it?'CONJUNTO: '+it.nome:'NENHUM ITEM EQUIPADO'}
  el.querySelectorAll('.cv-tab').forEach(b=>b.onclick=()=>{limpaPrevia();C.sel.cat=b.dataset.c;C.sel.item=null;if(C.sel.cat==='paraquedas'&&C.equipados.paraquedas){C.sel.item=C.equipados.paraquedas;previa('paraquedas',C.sel.item)}render()});
  render();placa();
  parar=montaBoneco($('#cofrePersonagem'),(url)=>{const it=C.itens.conjuntos[0];if(it&&!it.img){it.img=url;const im=el.querySelector('.cv-it[data-id="principal"] .im');if(im){im.style.backgroundImage='url('+url+')';im.innerHTML=''}}},prev);
  const fecha=()=>{parar();removeEventListener('keydown',tecla);el.remove();if(CAOS.lobby)CAOS.lobby.paused=wasPaused},tecla=e=>{if(e.key==='Escape')fecha()};
  $('.cv-x').onclick=fecha;addEventListener('keydown',tecla);
  st.appendChild(el);
 };
})();
