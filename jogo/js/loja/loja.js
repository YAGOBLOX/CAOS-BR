/* CAOS BR FPS · LOJA (v75): menu em tela cheia (preto + dourado, igual ao Cofre). Abas: CAIXAS · DIAMANTES · MOEDAS (trilho rolável; nova aba = 1 linha em ABAS + 1 função de desenho).
   CAIXAS: cartões das caixas de CAOS.CAIXAS → tela da caixa (raridades com chance, itens possíveis) → ABRIR → roleta animada.
   O resultado é sorteado ANTES da animação por CAOS.sorteio.abrir() (js/loja/sorteio.js); a roleta só MOSTRA esse resultado (as peças de enfeite não influenciam nada).
   Itens são temporários (bolinhas): NADA é entregue nem salvo. Para entregar de verdade no futuro: preencha CAOS.caixas.entregar(item,raridade,caixa).
   Dados: js/dados/caixas-dados.js. Estilo: css/loja.css (prefixo lj; reaproveita .cv/.cv-top/.cv-x do cofre.css). */
// Entrega: máscara nova entra no Cofre (CAOS.mascaras.dar); repetida NÃO conta de novo. Devolve 'nova' | 'repetida' | 'temp'.
CAOS.caixas={entregar:function(item){if(item&&item.tipo==='mascara')return CAOS.mascaras.dar(item.id)?'nova':'repetida';return 'temp'}};
(function(){
 const ABRAS=[{id:'caixas',n:'CAIXAS'},{id:'diamantes',n:'DIAMANTES'},{id:'moedas',n:'MOEDAS'}];
 const RAR={};CAOS.RARIDADES.forEach(r=>RAR[r.id]=r);
 const pct=p=>(p/100).toLocaleString('pt-BR',{minimumFractionDigits:p%100?(p%10?2:1):0,maximumFractionDigits:2})+'%';
 const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
 const bola=(it,rar,cl)=>`<span class="lj-bl ${it.img?'im ':''}${cl||''}" style="--rc:${rar.cor}">${it.img?`<img src="${it.img}" alt="" draggable="false">`:''}</span>`;
 const moedas=()=>{const c=document.getElementById('coins');return c?c.textContent:'0'};
 const diams=()=>{const d=document.querySelector('[data-p="Diamantes"] b');return d?d.textContent:'0'};

 CAOS.abrirLoja=function(aba){
  if(document.getElementById('loja'))return;
  if(!CAOS.sorteio.confere())console.error('RARIDADES não somam 100%');
  const wasPaused=CAOS.lobby?CAOS.lobby.paused:false;if(CAOS.lobby)CAOS.lobby.paused=true;
  const el=E('div','cv lj');el.id='loja';
  el.innerHTML='<div class="cv-bg"></div><div class="cv-top"><div class="cv-tt"><img src="img/ui/loja.png" alt=""><div><b>LOJA</b><small>CAIXAS · DIAMANTES · MOEDAS</small></div></div>'+
   '<div class="lj-cur"><span><img src="img/ui/moeda.png" alt="">'+moedas()+'</span><span><img src="img/ui/diamante.png" alt="">'+diams()+'</span></div><button class="cv-x" aria-label="Fechar">✕</button></div>'+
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
   ({caixas:lista,diamantes:()=>pacotes('diamantes'),moedas:()=>pacotes('moedas')})[id]();
  }
  // ---- CAIXAS: cartões
  function lista(){
   const g=E('div','lj-grid');
   CAOS.CAIXAS.forEach(c=>{
    const b=E('button','lj-card');b.style.setProperty('--cc',c.cor);
    b.innerHTML='<span class="lj-box"><i></i><i></i><i></i></span><b>'+c.nome+'</b><small>'+c.desc+'</small><em>'+(c.pr?c.pr+' ◆':'ABRIR CAIXA')+'</em>';
    b.onclick=()=>detalhe(c);g.appendChild(b)});
   main.appendChild(g);
  }
  // ---- tela da caixa: raridades + itens possíveis
  function detalhe(c){
   main.scrollTop=0;main.innerHTML='';
   const d=E('div','lj-det');
   const esq=E('div','lj-dl','<button class="lj-back">‹ VOLTAR</button><span class="lj-box big" style="--cc:'+c.cor+'"><i></i><i></i><i></i></span><b>'+c.nome+'</b><small>'+c.desc+'</small>');
   const ab=E('button','lj-open',c.pr?'ABRIR · '+c.pr+' ◆':'ABRIR');esq.appendChild(ab);
   const dir=E('div','lj-dr','<h4>POSSÍVEIS RECOMPENSAS</h4>');
   CAOS.RARIDADES.forEach(r=>{
    const L=c.itens[r.id]||[],row=E('div','lj-rr');row.style.setProperty('--rc',r.cor);
    row.innerHTML='<div class="lj-rh"><b>'+r.nome+'</b><span>'+pct(r.p)+'</span></div><div class="lj-ri">'+L.map(it=>'<span class="lj-it" title="'+it.nome+'">'+bola(it,r)+'<small>'+it.nome+'</small></span>').join('')+'</div>';
    dir.appendChild(row)});
   dir.appendChild(E('p','lj-nota','As chances são fixas e iguais em toda abertura: nenhuma garantia, nenhum bônus por tentativas anteriores. Máscara repetida não conta de novo.'));
   d.append(esq,dir);main.appendChild(d);
   esq.querySelector('.lj-back').onclick=()=>vai('caixas');ab.onclick=()=>abrir(c);
  }
  // ---- roleta
  function abrir(c){
   if(roleta)return;
   const res=CAOS.sorteio.abrir(c),ov=E('div','lj-ov'),N=48,ALVO=38;       // resultado definido AQUI, antes de qualquer animação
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
    rs.innerHTML+= st==='nova'?'<small class="ok">NOVA MÁSCARA! Adicionada ao seu Cofre</small>':st==='repetida'?'<small>VOCÊ JÁ TEM ESTA MÁSCARA · não conta de novo</small>':'';
    sk.textContent='FECHAR';sk.onclick=()=>{ov.remove();roleta=null};roleta.pular=()=>{ov.remove();roleta=null};
    const b2=E('button','lj-again','ABRIR DE NOVO');b2.onclick=()=>{ov.remove();roleta=null;abrir(c)};ov.appendChild(b2);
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
