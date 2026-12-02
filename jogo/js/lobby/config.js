/* CAOS BR FPS · painel de CONFIGURAÇÕES (v49), aberto pela engrenagem do lobby. Abas à esquerda; por enquanto só "Configurações Gerais".
   Opções: MÚSICA DO LOBBY (faixa) e VOLUME DA MÚSICA (0–100%; 0 desliga de vez). Dados e áudio em js/sistemas/musica.js.
   Nova opção = uma linha .cf-row em render(). Nova aba = um botão em .cf-tabs. Estilo: css/config.css. */
CAOS.abrirConfig=function(){
 const st=document.getElementById('stage');if(!st||document.getElementById('cfg'))return;
 const M=CAOS.musica,el=document.createElement('div');el.id='cfg';el.className='cfg';el.setAttribute('role','dialog');el.setAttribute('aria-label','Configurações');
 el.innerHTML='<div class="cf-top"><b>CONFIGURAÇÕES</b><button class="cf-x" aria-label="Fechar">✕</button></div>'+
  '<div class="cf-body"><nav class="cf-tabs"><button class="on" data-a="gerais">CONFIGURAÇÕES GERAIS</button><button data-a="testes">TESTES</button></nav><section class="cf-pg"><h3>CONFIGURAÇÕES GERAIS</h3><div class="cf-list"></div></section></div>';
 const list=el.querySelector('.cf-list');
 // sair: o jogo roda num iframe do site; closeGame() (do site) remove o iframe e volta à seleção. Sem o site (jogo aberto direto), volta uma página.
 const sair=()=>{try{if(parent!==window&&typeof parent.closeGame==='function'){parent.closeGame();return}}catch(e){}
  try{if(history.length>1){history.back();return}}catch(e){}location.href='../'};
 function render(){
  const v=M.volume,id=M.faixaId;let pj='yago';try{if(localStorage.getItem('pj')==='padrao')pj='padrao'}catch(e){}
  list.innerHTML=
   '<div class="cf-row"><div class="cf-l"><b>Música do lobby</b><i>Escolha a trilha que toca no lobby.</i></div>'+
   '<div class="cf-opts">'+M.FAIXAS.map(f=>'<button class="cf-opt'+(f.id===id?' on':'')+'" data-f="'+f.id+'"><svg viewBox="0 0 16 16"><path d="M6 12.2V3.4l7-1.6v8.6"/><circle cx="4.4" cy="12.4" r="1.9"/><circle cx="11.4" cy="10.6" r="1.9"/></svg><span>'+f.nome+'</span><em></em></button>').join('')+'</div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Volume da música</b><i class="cf-st">'+(v<=0?'Desligada: o áudio fica totalmente parado.':'Ajuste de 0% a 100%.')+'</i></div>'+
   '<div class="cf-vol"><input type="range" min="0" max="100" step="1" value="'+v+'" aria-label="Volume da música" style="--p:'+v+'%"><output>'+v+'%</output></div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Personagem</b><i>Qual boneco aparece no lobby e na partida (vale ao reabrir o jogo).</i></div>'+
   '<div class="cf-opts"><button class="cf-opt'+(pj==='yago'?' on':'')+'" data-pj="yago"><span>YAGO (NOVO)</span><em></em></button><button class="cf-opt'+(pj==='padrao'?' on':'')+'" data-pj="padrao"><span>PADRÃO</span><em></em></button></div></div>'+
   '<div class="cf-row"><div class="cf-l"><b>Controle</b><i>Posição, tamanho e transparência dos botões da partida.</i></div><button class="cf-abrir cf-ctl"><span>PERSONALIZAR</span></button></div>'+
   '<div class="cf-row cf-exit"><div class="cf-l"><b>Sair do jogo</b><i>Fecha o jogo e volta ao site.</i></div><button class="cf-sair"><svg viewBox="0 0 16 16"><path d="M6.5 2.5h-3v11h3M10 5l3 3-3 3M13 8H6"/></svg><span>VOLTAR AO SITE</span></button></div>';
  list.querySelector('.cf-sair').onclick=sair;
  list.querySelectorAll('[data-pj]').forEach(b=>b.onclick=()=>{try{localStorage.setItem('pj',b.dataset.pj)}catch(e){}render()});
  list.querySelector('.cf-ctl').onclick=()=>CAOS.controles.editar();
  list.querySelectorAll('.cf-opt').forEach(b=>b.onclick=()=>{M.setFaixa(b.dataset.f);render()});
  const r=list.querySelector('input'),o=list.querySelector('output'),s=list.querySelector('.cf-st');
  r.oninput=()=>{const n=+r.value;r.style.setProperty('--p',n+'%');o.textContent=n+'%';s.textContent=n<=0?'Desligada: o áudio fica totalmente parado.':'Ajuste de 0% a 100%.';M.setVolume(n)};
 }
 // abas: GERAIS (render acima, inalterada) e TESTES (opções em CAOS.testes.opcoes, js/lobby/testes.js)
 const h3=el.querySelector('h3');
 function renderTestes(){
  const T=(CAOS.testes&&CAOS.testes.opcoes)||[];
  list.innerHTML=T.length?T.map((o,i)=>'<div class="cf-row"><div class="cf-l"><b>'+o.nome+'</b><i>'+(o.desc||'')+'</i></div><button class="cf-abrir" data-i="'+i+'"><span>'+(o.rotulo||'ABRIR')+'</span></button></div>').join(''):'<div class="cf-vazio">Nenhum teste disponível.</div>';
  list.querySelectorAll('.cf-abrir').forEach(b=>b.onclick=()=>T[+b.dataset.i].abrir());
 }
 el.querySelectorAll('.cf-tabs button').forEach(b=>b.onclick=()=>{
  el.querySelectorAll('.cf-tabs button').forEach(x=>x.classList.toggle('on',x===b));
  if(b.dataset.a==='testes'){h3.textContent='TESTES';renderTestes()}else{h3.textContent='CONFIGURAÇÕES GERAIS';render()}
 });
 render();
 const fecha=()=>{removeEventListener('keydown',tecla);el.remove()},tecla=e=>{if(e.key==='Escape')fecha()};
 el.querySelector('.cf-x').onclick=fecha;addEventListener('keydown',tecla);
 st.appendChild(el);
};
