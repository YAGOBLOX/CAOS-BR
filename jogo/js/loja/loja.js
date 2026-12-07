/* CAOS BR FPS · LOJA (v75): menu em tela cheia (preto + dourado, igual ao Cofre). Abas: CAIXAS · DIAMANTES · MOEDAS (trilho rolável; nova aba = 1 linha em ABAS + 1 função de desenho).
   CAIXAS: cartões das caixas de CAOS.CAIXAS → tela da caixa (raridades com chance, itens possíveis) → ABRIR → roleta animada.
   O resultado é sorteado ANTES da animação por CAOS.sorteio.abrir() (js/loja/sorteio.js); a roleta só MOSTRA esse resultado (as peças de enfeite não influenciam nada).
   Itens são temporários (bolinhas): NADA é entregue nem salvo. Para entregar de verdade no futuro: preencha CAOS.caixas.entregar(item,raridade,caixa).
   Dados: js/dados/caixas-dados.js. Estilo: css/loja.css (prefixo lj; reaproveita .cv/.cv-top/.cv-x do cofre.css). */
// Entrega: máscara nova entra no Cofre (CAOS.mascaras.dar); repetida NÃO conta de novo. Devolve 'nova' | 'repetida' | 'temp'.
CAOS.caixas={entregar:function(item){if(item&&item.tipo==='mascara')return CAOS.mascaras.dar(item.id)?'nova':'repetida';if(item&&item.tipo==='roupa')return CAOS.roupasGanhas.dar(item.id)?'nova':'repetida';return 'temp'}};
// v85: ARMAS compradas (não é sorte): posição em WP fica em `own` (economia.js) e é salva em sv.o. Preço = moedas (pr) E diamantes (pg).
CAOS.armas={
 tem:i=>own.includes(i),
 comprar:function(i){const w=WP[i];if(!w||w.fist||w.hide||own.includes(i))return 'ja';const pm=w.pr||0,pg=w.pg||0,C=CAOS.carteira;
  if(!C.pode('moedas',pm)||!C.pode('diamantes',pg))return 'saldo';
  if(pm&&!C.gastar('moedas',pm))return 'saldo';if(pg&&!C.gastar('diamantes',pg)){C.ganhar('moedas',pm);return 'saldo'}
  own.push(i);own.sort((a,b)=>a-b);let sv={};try{sv=JSON.parse(localStorage.getItem('sv'))||{}}catch(e){}sv.o=own.slice();try{localStorage.setItem('sv',JSON.stringify(sv))}catch(e){}return 'ok'}
};
(function(){
 const ABRAS=[{id:'caixas',n:'CAIXAS'},{id:'armas',n:'ARMAS'},{id:'diamantes',n:'DIAMANTES'},{id:'moedas',n:'MOEDAS'}];
 const RAR={};CAOS.RARIDADES.forEach(r=>RAR[r.id]=r);
 const pct=p=>(p/100).toLocaleString('pt-BR',{minimumFractionDigits:p%100?(p%10?2:1):0,maximumFractionDigits:2})+'%';
 const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
 const bola=(it,rar,cl)=>`<span class="lj-bl ${it.img?'im ':''}${cl||''}" style="--rc:${rar.cor}">${it.img?`<img src="${it.img}" alt="" draggable="false">`:''}</span>`;
 // v84: baú 3D de CSS (preserve-3d): corpo + tampa articulada atrás; gira sozinho; classe `open` abre a tampa. Tema/cores vêm de CAOS.CAIXAS (css .lj3.t-<tema>).
 const bau=(c,cl)=>{const f=n=>'<b class="'+n+'"></b>',bx=f('f fr')+f('f bk')+f('f lf')+f('f rt')+f('f bt')+'<b class="in"></b>',ld=f('f fr')+f('f bk')+f('f lf')+f('f rt')+f('f tp');
  return '<span class="lj3 t-'+c.tema+' '+(cl||'')+'" style="--c1:'+c.cores[0]+';--c2:'+c.cores[1]+';--c3:'+c.cores[2]+'"><span class="lj3-s"><span class="lj3-r">'+bx+'<span class="lj3-l">'+ld+'</span><span class="lj3-lz"></span></span></span></span>'};
 const moedas=()=>CAOS.carteira.fmt(CAOS.carteira.moedas()),diams=()=>CAOS.carteira.fmt(CAOS.carteira.diamantes());

 CAOS.abrirLoja=function(aba){
  if(document.getElementById('loja'))return;
  if(!CAOS.sorteio.confere())console.error('RARIDADES não somam 100%');
  const wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;
  const el=E('div','cv lj');el.id='loja';
  el.innerHTML='<div class="cv-bg"></div><div class="cv-top"><div class="cv-tt"><img src="img/ui/loja.png" alt=""><div><b>LOJA</b><small>CAIXAS · DIAMANTES · MOEDAS</small></div></div>'+
   '<div class="lj-cur"><span><img src="img/ui/moeda.png" alt=""><b id="lj-cm">'+moedas()+'</b></span><span><img src="img/ui/diamante.png" alt=""><b id="lj-cd">'+diams()+'</b></span></div><button class="cv-x" aria-label="Fechar">✕</button></div>'+
   '<div class="lj-body"><nav class="lj-tabs"></nav><main class="lj-main"></main></div>';
  document.getElementById('stage').appendChild(el);
  const tabs=el.querySelector('.lj-tabs'),main=el.querySelector('.lj-main');let atual=null,roleta=null;
  const fecha=()=>{if(roleta)roleta.parar();removeEventListener('keydown',tecla);el.remove();if(CAOS.lobby)CAOS.lobby.paused=wasPaused};
  const tecla=e=>{if(e.key==='Escape'){if(roleta)roleta.pular();else if(main.querySelector('.lj-det'))vai('caixas');else fecha()}};
  el.querySelector('.cv-x').onclick=fecha;addEventListener('keydown',tecla);
  ABRAS.forEach(a=>{const b=E('button','lj-tab',a.n);b.dataset.id=a.id;b.onclick=()=>vai(a.id);tabs.appendChild(b)});

  function vai(id){
   if(roleta)return;atual=id;main.scrollTop=0;main.innerHTML='';
   tabs.querySelectorAll('.lj-tab').forEach(b=>b.classList.toggle('on',b.dataset.id===id));
   ({caixas:lista,armas:armasLoja,diamantes:()=>pacotes('diamantes'),moedas:()=>pacotes('moedas')})[id]();
  }
  // ---- ARMAS: da mais barata para a mais cara; comprar = pagar moedas (e diamantes, se a arma pedir)
  function armasLoja(){
   const g=E('div','lj-grid lj-ar'),L=[];WP.forEach((w,i)=>{if(!w.fist&&!w.hide&&w.id)L.push(i)});
   L.sort((a,b)=>(WP[a].pr||0)+(WP[a].pg||0)*800-((WP[b].pr||0)+(WP[b].pg||0)*800));
   L.forEach(i=>{const w=WP[i],tem=CAOS.armas.tem(i),b=E('div','lj-card lj-arma'+(tem?' tem':''));b.style.setProperty('--cc',tem?'#4cd964':'#e9ae1c');
    const preco=tem?(w.st?'INICIAL':'COMPRADA'):(w.pr?CAOS.carteira.fmt(w.pr)+' moedas':'')+(w.pg?(w.pr?' + ':'')+w.pg+' ◆':'');
    b.innerHTML='<img class="lj-wi" src="'+w.ic+'?v='+CAOS.ver+'" alt="" draggable="false"><b>'+w.n+'</b><small>DANO '+w.dm+(w.pel>1?'×'+w.pel:'')+' · '+(1/w.cd).toFixed(1)+' tiros/s · PENTE '+w.mag+'</small><em>'+preco+'</em>';
    b.style.cursor='pointer';b.onclick=()=>detalheArma(i);   // v85b: tocar na arma abre o modelo 3D girando, com stats e COMPRAR
    if(!tem){const bt=E('button','lj-buy','VER / COMPRAR');b.appendChild(bt)}
    g.appendChild(b)});
   main.appendChild(g);
  }
  // ---- ARMA em 3D flutuando (três.js só é pedido aqui; sem WebGL fica o ícone) + stats + COMPRAR
  function detalheArma(i){
   const w=WP[i];main.scrollTop=0;main.innerHTML='';
   const d=E('div','lj-det lj-adet'),esq=E('div','lj-3d','<button class="lj-back">‹ VOLTAR</button><canvas></canvas><img class="lj-wi" alt="" draggable="false" src="'+w.ic+'?v='+CAOS.ver+'">'),dir=E('div','lj-dr');
   const tem=CAOS.armas.tem(i),L=[['DANO',w.dm+(w.pel>1?' ×'+w.pel+' balas':'')],['CADÊNCIA',(1/w.cd).toFixed(1)+' tiros/s'],['PENTE',w.mag+' balas'],['RECARGA',(w.rl||0)+' s'],['ALCANCE',Math.round((w.rg||0)/8)+' m']];
   dir.innerHTML='<h4>'+w.n+'</h4><small class="lj-ad">'+(w.d||'')+'</small>'+L.map(x=>'<div class="lj-st"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('');
   const pr=E('div','lj-apr');if(tem)pr.innerHTML='<em class="ok">'+(w.st?'INICIAL':'COMPRADA')+' · cai nos drops do mapa</em>';
   else{const bt=E('button','lj-buy lj-buy2');bt.innerHTML='COMPRAR · '+(w.pr?CAOS.carteira.fmt(w.pr)+' moedas':'')+(w.pg?(w.pr?' + ':'')+w.pg+' ◆':'');
    bt.onclick=()=>{const r=CAOS.armas.comprar(i);chips();if(r==='ok'){aviso(w.n+' comprada! Ela aparece nos drops do mapa.');detalheArma(i)}else aviso(r==='saldo'?'Saldo insuficiente':'Indisponível')};pr.appendChild(bt)}
   dir.appendChild(pr);d.append(esq,dir);main.appendChild(d);
   esq.querySelector('.lj-back').onclick=()=>vai('armas');
   const cv=esq.querySelector('canvas'),img=esq.querySelector('img');let vivo=true;
   CAOS.loadChars().then(()=>CAOS.gunGlb(w.m)).then(g=>{
    if(!g||!cv.isConnected)return;const R=THREE,W=cv.clientWidth||320,H=cv.clientHeight||190;
    const r=new R.WebGLRenderer({canvas:cv,alpha:true,antialias:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));r.setSize(W,H,false);
    const sc=new R.Scene(),cam=new R.PerspectiveCamera(30,W/H,.1,2000),pv=new R.Group();sc.add(pv);pv.add(g);
    sc.add(new R.HemisphereLight(0xffffff,0x556070,1.0));const dl=new R.DirectionalLight(0xffffff,.8);dl.position.set(40,80,60);sc.add(dl);
    const bb=new R.Box3().setFromObject(g),c=bb.getCenter(new R.Vector3()),sz=bb.getSize(new R.Vector3());g.position.sub(c);
    const ext=Math.max(sz.x/(W/H)*1.15,sz.y*1.5,sz.z),dist=ext/(2*Math.tan(15*Math.PI/180));cam.position.set(0,sz.y*.15,dist*1.1);cam.lookAt(0,0,0);
    img.style.display='none';let a=0,t0=performance.now();
    (function f(){if(!vivo||!cv.isConnected){vivo=false;try{r.dispose();r.forceContextLoss&&r.forceContextLoss()}catch(e){}return}
     const t=(performance.now()-t0)/1000;a=t*.8;pv.rotation.y=a;pv.position.y=Math.sin(t*1.8)*sz.y*.12;pv.rotation.z=Math.sin(t*1.1)*.05;r.render(sc,cam);requestAnimationFrame(f)})();
   }).catch(e=>console.warn('arma 3D da loja',e));
  }
  // ---- CAIXAS: cartões
  function lista(){
   const g=E('div','lj-grid');
   CAOS.CAIXAS.forEach(c=>{
    const b=E('button','lj-card');b.style.setProperty('--cc',c.cor);
    b.innerHTML=bau(c)+'<b>'+c.nome+'</b><small>'+c.desc+'</small><em>'+'<u>'+c.preco.moedas+' moedas</u><u>'+c.preco.diamantes+' ◆</u>'+'</em>';
    b.onclick=()=>detalhe(c);g.appendChild(b)});
   main.appendChild(g);
  }
  // ---- tela da caixa: raridades + itens possíveis
  function detalhe(c){
   main.scrollTop=0;main.innerHTML='';
   const d=E('div','lj-det');
   const esq=E('div','lj-dl','<button class="lj-back">‹ VOLTAR</button>'+bau(c,'big')+'<b>'+c.nome+'</b><small>'+c.desc+'</small>');
   esq.appendChild(precos(c,v=>abrir(c,v)));
   const dir=E('div','lj-dr','<h4>POSSÍVEIS RECOMPENSAS</h4>');
   CAOS.RARIDADES.forEach(r=>{
    const L=c.itens[r.id]||[],row=E('div','lj-rr');row.style.setProperty('--rc',r.cor);
    row.innerHTML='<div class="lj-rh"><b>'+r.nome+'</b><span>'+pct(r.p)+'</span></div><div class="lj-ri">'+L.map(it=>'<span class="lj-it" title="'+it.nome+'">'+bola(it,r)+'<small>'+it.nome+'</small></span>').join('')+'</div>';
    dir.appendChild(row)});
   dir.appendChild(E('p','lj-nota','As chances são fixas e iguais em toda abertura: nenhuma garantia, nenhum bônus por tentativas anteriores. Item repetido não conta de novo. As peças só vêm de baús.'));
   d.append(esq,dir);main.appendChild(d);
   esq.querySelector('.lj-back').onclick=()=>vai('caixas');
  }
  // ---- preços do giro: dois botões (moedas / diamantes) com preço e saldo visíveis ANTES de abrir; sem saldo = botão bloqueado
  const TIPOS=[{v:'moedas',n:'MOEDAS',img:'img/ui/moeda.png'},{v:'diamantes',n:'DIAMANTES',img:'img/ui/diamante.png'}];
  function chips(){const a=el.querySelector('#lj-cm'),b=el.querySelector('#lj-cd');if(a)a.textContent=moedas();if(b)b.textContent=diams();
   el.querySelectorAll('.lj-pb').forEach(x=>{const ok=CAOS.carteira.pode(x.dataset.v,+x.dataset.p);x.classList.toggle('off',!ok);x.querySelector('i').textContent=ok?'SALDO '+CAOS.carteira.fmt(CAOS.carteira.saldo(x.dataset.v)):'SALDO INSUFICIENTE'})}
  function precos(c,fn){
   const w=E('div','lj-pr','<small>ESCOLHA COMO ABRIR · PREÇO POR GIRO</small>');
   TIPOS.forEach(t=>{const p=c.preco[t.v],b=E('button','lj-pb '+t.v,'<img src="'+t.img+'" alt=""><b>'+CAOS.carteira.fmt(p)+'</b><span>'+t.n+'</span><i></i>');b.dataset.v=t.v;b.dataset.p=p;b.onclick=()=>fn(t.v);w.appendChild(b)});
   setTimeout(chips,0);return w}
  function aviso(t){const x=E('div','lj-toast',t);el.appendChild(x);setTimeout(()=>x.remove(),1800)}
  // ---- roleta
  function abrir(c,via){
   if(roleta)return;
   const p=c.preco[via];if(!(p>0)||!CAOS.carteira.gastar(via,p)){aviso('Saldo insuficiente');chips();return}   // cobra ANTES de sortear; sem saldo não abre
   chips();
   const res=CAOS.sorteio.abrir(c),N=48,ALVO=38,cx=main.querySelector('.lj3');
   if(cx){cx.classList.remove('open');void cx.offsetWidth;cx.classList.add('open')}
   roleta={pular:()=>{},parar:()=>clearTimeout(w0)};
   const w0=setTimeout(()=>roda(c,res,cx,N,ALVO),cx?950:0);
  }
  function roda(c,res,cx,N,ALVO){
   const ov=E('div','lj-ov');       // resultado definido AQUI, antes de qualquer animação
   const todos=[];CAOS.RARIDADES.forEach(r=>(c.itens[r.id]||[]).forEach(it=>todos.push({it,r})));
   const fita=[];for(let i=0;i<N;i++){fita.push(i===ALVO?{it:res.item,r:res.raridade}:todos[Math.floor(Math.random()*todos.length)])}   // enfeite visual (não decide nada)
   ov.innerHTML='<div class="lj-rt"><b>'+c.nome+'</b><small>ABRINDO...</small></div><div class="lj-vp"><div class="lj-fita">'+
    fita.map(f=>'<div class="lj-pc" style="--rc:'+f.r.cor+'">'+bola(f.it,f.r)+'</div>').join('')+'</div><i class="lj-mk"></i></div><div class="lj-rs"></div><button class="lj-skip">PULAR</button>';
   el.appendChild(ov);
   const fi=ov.querySelector('.lj-fita'),vp=ov.querySelector('.lj-vp'),rs=ov.querySelector('.lj-rs'),sk=ov.querySelector('.lj-skip');
   const PC=82,off=(Math.random()-.5)*44;let fim=false,t=0;
   const alvoX=()=>-(ALVO*PC+PC/2)+vp.clientWidth/2+off;
   function mostra(){
    if(fim)return;fim=true;clearTimeout(t);
    fi.style.transition='none';fi.style.transform='translateX('+alvoX()+'px)';
    ov.querySelector('.lj-rt small').textContent='RECOMPENSA';ov.classList.add('fim');
    rs.style.setProperty('--rc',res.raridade.cor);
    rs.innerHTML='<span class="lj-gl"></span>'+bola(res.item,res.raridade,'big')+'<em>'+res.raridade.nome+'</em><b>'+res.item.nome+'</b>'+'';
    const st=CAOS.caixas.entregar(res.item,res.raridade,c);
    rs.innerHTML+= st==='nova'?'<small class="ok">NOVO ITEM! Adicionado ao seu Cofre</small>':st==='repetida'?'<small>VOCÊ JÁ TEM ESTE ITEM · não conta de novo</small>':'';
    sk.textContent='FECHAR';const fv=()=>{ov.remove();roleta=null;if(cx)cx.classList.remove('open')};sk.onclick=fv;roleta.pular=fv;
    const b2=precos(c,v=>{fv();abrir(c,v)});b2.classList.add('again');ov.appendChild(b2);
   }
   roleta={pular:mostra,parar:()=>{clearTimeout(t)}};
   sk.onclick=mostra;
   fi.style.transform='translateX('+(-0)+'px)';
   requestAnimationFrame(()=>requestAnimationFrame(()=>{fi.style.transition='transform 5.4s cubic-bezier(.1,.75,.12,1)';fi.style.transform='translateX('+alvoX()+'px)';t=setTimeout(mostra,5500)}));
  }
  // ---- DIAMANTES / MOEDAS: pacotes (estrutura pronta; pagamento ainda não existe)
  function pacotes(k){
   const g=E('div','lj-grid pk');const ic=k==='diamantes'?'img/ui/diamante.png':'img/ui/moeda.png';
   CAOS.PACOTES[k].forEach(p=>{const b=E('button','lj-card pkc');b.style.setProperty('--cc',k==='diamantes'?'#3fd0ff':'#e9ae1c');
    b.innerHTML='<img src="'+ic+'" alt=""><b>'+p.qtd.toLocaleString('pt-BR')+'</b><small>'+(k==='diamantes'?'DIAMANTES':'MOEDAS')+'</small><em>'+(p.preco==null?'EM BREVE':p.preco)+'</em>';
    b.onclick=()=>{if(p.preco==null){const t=E('div','lj-toast','Compras ainda não disponíveis');el.appendChild(t);setTimeout(()=>t.remove(),1600)}};g.appendChild(b)});
   main.appendChild(g);
  }
  vai(aba&&ABRAS.some(a=>a.id===aba)?aba:'caixas');
 };
})();
