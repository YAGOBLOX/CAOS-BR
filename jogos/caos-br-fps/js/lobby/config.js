/* CAOS BR FPS · painel de CONFIGURAÇÕES (v49), aberto pela engrenagem do lobby. Abas à esquerda; por enquanto só "Configurações Gerais".
   Opções: MÚSICA DO LOBBY (faixa) e VOLUME DA MÚSICA (0–100%; 0 desliga de vez). Dados e áudio em js/nucleo/musica.js.
   Nova opção = uma linha .cf-row em render(). Nova aba = um botão em .cf-tabs. Estilo: css/config.css. */
CAOS.abrirConfig=function(){
 const st=document.getElementById('stage');if(!st||document.getElementById('cfg'))return;
 const M=CAOS.musica,el=document.createElement('div');el.id='cfg';el.className='cfg';el.setAttribute('role','dialog');el.setAttribute('aria-label','Configurações');
 el.innerHTML='<div class="cf-top"><b>CONFIGURAÇÕES</b><button class="cf-x" aria-label="Fechar">✕</button></div>'+
  '<div class="cf-body"><nav class="cf-tabs"><button class="on" data-a="gerais">CONFIGURAÇÕES GERAIS</button><button data-a="controle">CONTROLE</button><button data-a="testes">TESTES</button></nav><section class="cf-pg"><h3>CONFIGURAÇÕES GERAIS</h3><div class="cf-list"></div></section></div>';
 const list=el.querySelector('.cf-list');
 // sair: o jogo roda num iframe do site; closeGame() (do site) remove o iframe e volta à seleção. Sem o site (jogo aberto direto), volta uma página.
 const sair=()=>{try{if(parent!==window&&typeof parent.closeGame==='function'){parent.closeGame();return}}catch(e){}
  try{if(history.length>1){history.back();return}}catch(e){}location.href='../../'};
 function render(){
  const v=M.volume,id=M.faixaId;
  list.innerHTML=
   '<div class="cf-row"><div class="cf-l"><b>Música do lobby</b><i>Escolha a trilha que toca no lobby.</i></div>'+
   '<div class="cf-opts">'+M.FAIXAS.map(f=>'<button class="cf-opt'+(f.id===id?' on':'')+'" data-f="'+f.id+'"><svg viewBox="0 0 16 16"><path d="M6 12.2V3.4l7-1.6v8.6"/><circle cx="4.4" cy="12.4" r="1.9"/><circle cx="11.4" cy="10.6" r="1.9"/></svg><span>'+f.nome+'</span><em></em></button>').join('')+'</div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Volume da música</b><i class="cf-st">'+(v<=0?'Desligada: o áudio fica totalmente parado.':'Ajuste de 0% a 100%.')+'</i></div>'+
   '<div class="cf-vol"><input type="range" min="0" max="100" step="1" value="'+v+'" aria-label="Volume da música" style="--p:'+v+'%"><output>'+v+'%</output></div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Controle</b><i>Posição, tamanho e transparência dos botões da partida.</i></div><button class="cf-abrir cf-ctl"><span>PERSONALIZAR</span></button></div>'+
   '<div class="cf-row cf-exit"><div class="cf-l"><b>Sair do jogo</b><i>Fecha o jogo e volta ao site.</i></div><button class="cf-sair"><svg viewBox="0 0 16 16"><path d="M6.5 2.5h-3v11h3M10 5l3 3-3 3M13 8H6"/></svg><span>VOLTAR AO SITE</span></button></div>';
  list.querySelector('.cf-sair').onclick=sair;
  list.querySelector('.cf-ctl').onclick=()=>CAOS.controles.editar();
  list.querySelectorAll('.cf-opt').forEach(b=>b.onclick=()=>{M.setFaixa(b.dataset.f);render()});
  const r=list.querySelector('input'),o=list.querySelector('output'),s=list.querySelector('.cf-st');
  r.oninput=()=>{const n=+r.value;r.style.setProperty('--p',n+'%');o.textContent=n+'%';s.textContent=n<=0?'Desligada: o áudio fica totalmente parado.':'Ajuste de 0% a 100%.';M.setVolume(n)};
 }
 // abas: GERAIS (render acima, inalterada) e TESTES (opções em CAOS.testes.opcoes, js/partida/testes.js)
 const h3=el.querySelector('h3');
 function renderTestes(){
  const T=(CAOS.testes&&CAOS.testes.opcoes)||[];
  list.innerHTML=T.length?T.map((o,i)=>'<div class="cf-row"><div class="cf-l"><b>'+o.nome+'</b><i>'+(o.desc||'')+'</i></div><button class="cf-abrir" data-i="'+i+'"><span>'+(o.rotulo||'ABRIR')+'</span></button></div>').join(''):'<div class="cf-vazio">Nenhum teste disponível.</div>';
  list.querySelectorAll('.cf-abrir').forEach(b=>b.onclick=()=>T[+b.dataset.i].abrir());
 }

 // aba CONTROLE (v87): mira, sensibilidade e ajuda de mira (js/lobby/mira-cfg.js)
 function renderControle(){
  const X=CAOS.mira,c=X.get(),sl=(k,nome,desc,fmt)=>{const L=X.LIM[k];return '<div class="cf-row"><div class="cf-l"><b>'+nome+'</b><i>'+desc+'</i></div><div class="cf-vol"><input type="range" data-k="'+k+'" min="'+L[0]+'" max="'+L[1]+'" step="'+L[2]+'" value="'+c[k]+'" aria-label="'+nome+'"><output>'+fmt(c[k])+'</output></div></div>'};
  list.innerHTML=
   '<div class="cf-row"><div class="cf-l"><b>Mira</b><i>Formato da mira.</i></div><div class="cf-opts h">'+X.ESTILOS.map(e=>'<button class="cf-opt'+(e[0]===c.estilo?' on':'')+'" data-e="'+e[0]+'"><span>'+e[1]+'</span><em></em></button>').join('')+'</div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Cor da mira</b><i>Fica vermelha quando está em cima de um inimigo.</i></div><div class="cf-cores">'+X.CORES.map(o=>'<button class="cf-cor'+(o[0]===c.cor?' on':'')+'" data-c="'+o[0]+'" title="'+o[1]+'" aria-label="'+o[1]+'" style="background:'+o[0]+'"></button>').join('')+'</div></div>'+
   sl('tam','Tamanho da mira','Do menor ao maior.',n=>n+' px')+sl('gro','Grossura da mira','Espessura do traço.',n=>n+' px')+
   '<div class="cf-row"><div class="cf-l"><b>Prévia</b><i>Como a mira fica na tela.</i></div><div class="cf-prev"><div class="cb-mira me-'+c.estilo+'" style="--mc:'+c.cor+';--ms:'+c.tam+'px;--mt:'+c.gro+'px;left:50%;top:50%"><i></i></div></div></div>'+
   sl('sx','Sensibilidade de virada','Velocidade da câmera para os lados.',n=>Math.round(n*100)+'%')+sl('sy','Sensibilidade de subida','Velocidade da câmera para cima e para baixo.',n=>Math.round(n*100)+'%')+
   '<div class="cf-row"><div class="cf-l"><b>Ajuda de mira</b><i>Só ao atirar: puxa a mira de leve para o inimigo que já está perto dela. Não age ao girar a câmera.</i></div><div class="cf-opts h"><button class="cf-opt'+(c.ajuda?' on':'')+'" data-aj="1"><span>LIGADA</span><em></em></button><button class="cf-opt'+(c.ajuda?'':' on')+'" data-aj="0"><span>DESLIGADA</span><em></em></button></div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Teste do controle</b><i>Conecte o controle e aperte um botão. Mostra o nome, os botões e os analógicos que o celular está recebendo.</i></div><div class="cf-pad">sem controle</div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Restaurar padrão</b><i>Volta mira e sensibilidade ao original.</i></div><button class="cf-abrir cf-rst"><span>RESTAURAR</span></button></div>';
  list.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{X.set('estilo',b.dataset.e);renderControle()});
  list.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{X.set('cor',b.dataset.c);renderControle()});
  list.querySelectorAll('[data-aj]').forEach(b=>b.onclick=()=>{X.set('ajuda',+b.dataset.aj);renderControle()});
  const pd=list.querySelector('.cf-pad');clearInterval(window.__pt);window.__pt=setInterval(()=>{if(!pd||!pd.isConnected){clearInterval(window.__pt);return}let g=null;try{for(const q of navigator.getGamepads?navigator.getGamepads():[])if(q&&q.connected){g=q;break}}catch(e){}
   pd.textContent=g?(g.id.slice(0,42)+' · '+(g.mapping||'sem mapa')+'\nbotões: '+(g.buttons.map((b,i)=>b.pressed?i:'').filter(x=>x!=='').join(' ')||'-')+'\neixos: '+g.axes.map(a=>a.toFixed(1)).join(' ')):'sem controle (aperte um botão do controle)'},150);
  list.querySelector('.cf-rst').onclick=()=>{X.reset();renderControle()};
  list.querySelectorAll('input[type=range]').forEach(r=>r.oninput=()=>{const k=r.dataset.k,n=+r.value;X.set(k,n);const o=r.parentNode.querySelector('output');o.textContent=k==='sx'||k==='sy'?Math.round(n*100)+'%':n+' px';
   const pv=list.querySelector('.cf-prev .cb-mira');if(pv){pv.style.setProperty('--ms',X.get().tam+'px');pv.style.setProperty('--mt',X.get().gro+'px')}});
 }
 el.querySelectorAll('.cf-tabs button').forEach(b=>b.onclick=()=>{
  el.querySelectorAll('.cf-tabs button').forEach(x=>x.classList.toggle('on',x===b));
  if(b.dataset.a==='controle'){h3.textContent='CONTROLE';renderControle()}else if(b.dataset.a==='testes'){h3.textContent='TESTES';renderTestes()}else{h3.textContent='CONFIGURAÇÕES GERAIS';render()}
 });
 render();
 const fecha=()=>{removeEventListener('keydown',tecla);el.remove()},tecla=e=>{if(e.key==='Escape')fecha()};
 el.querySelector('.cf-x').onclick=fecha;addEventListener('keydown',tecla);
 st.appendChild(el);
};
