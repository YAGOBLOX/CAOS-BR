/* CAOS BR FPS · PAINEL DE MISSÕES (v78): janelinha por cima do lobby (o lobby continua visível atrás). 3 abas: DIÁRIAS · SEMANAIS · MENSAIS.
   Cada missão mostra nível, texto, progresso (ex.: 15/30) com barra, recompensa em moedas e o botão RESGATAR (só quando cumprida; uma vez por missão).
   Lógica e dados: js/missoes/missoes.js e js/dados/missoes-dados.js. Estilo: css/missoes.css (prefixo mi). Fecha no ✕, tocando fora ou com Esc. */
(function(){
 const UN={kills:'eliminações',hs:'tiros na cabeça',dano:'de dano',min:'minutos',partidas:'partidas',melhor:'elim. numa partida',m5:'partidas (5+ elim.)',m3:'partidas (3+ elim.)',armas:'armas diferentes'};
 const fmt=n=>n.toLocaleString('pt-BR');
 const tempo=ms=>{const m=Math.ceil(ms/60000),d=Math.floor(m/1440),h=Math.floor((m%1440)/60),mm=m%60;return d?d+'d '+h+'h':h?h+'h '+mm+'min':mm+' min'};
 CAOS.abrirMissoes=function(aba){
  if(document.getElementById('missoes'))return;
  if(!CAOS.conta||!CAOS.conta.perfil)return;
  const M=CAOS.missoes,st=document.getElementById('stage');if(!st)return;
  const el=document.createElement('div');el.id='missoes';el.className='mi';
  el.innerHTML='<div class="mi-card" role="dialog" aria-label="Missões"><div class="mi-top"><b>MISSÕES</b><span class="mi-saldo"><img src="img/ui/moeda.png" alt=""><i id="mi-s"></i></span><button class="mi-x" aria-label="Fechar">✕</button></div>'+
   '<div class="mi-tabs"></div><div class="mi-sub"><span>OBJETIVOS CONTAM EM PARTIDAS REAIS</span><em id="mi-t"></em></div><div class="mi-list"></div></div>';
  st.appendChild(el);
  const tabs=el.querySelector('.mi-tabs'),lst=el.querySelector('.mi-list');let cic=aba||'diaria';
  Object.keys(CAOS.MISSOES_NOMES).forEach(c=>{const b=document.createElement('button');b.dataset.c=c;b.textContent=CAOS.MISSOES_NOMES[c];b.onclick=()=>{cic=c;desenha()};tabs.appendChild(b)});
  function desenha(){
   tabs.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b.dataset.c===cic);const n=M.lista(b.dataset.c).filter(x=>x.pronta&&!x.resgatada).length;b.dataset.n=n||''});
   el.querySelector('#mi-t').textContent='RENOVA EM '+tempo(M.restante(cic));el.querySelector('#mi-s').textContent=fmt(CAOS.carteira.moedas());
   lst.innerHTML='';
   if(!M.visao()){lst.innerHTML='<p class="mi-sub" style="padding:14px">Carregando missões do servidor...</p>';return}
   M.lista(cic).forEach(m=>{
    const r=document.createElement('div');r.className='mi-it n-'+m.nivel+(m.resgatada?' ok':m.pronta?' pr':'');
    const barras=m.q.map(x=>{const pc=Math.min(100,Math.floor(100*x.v/x.n));return'<div class="mi-pg"><div style="width:'+pc+'%"></div><span>'+fmt(x.v)+'/'+fmt(x.n)+' '+UN[x.m]+'</span></div>'}).join('');
    r.innerHTML='<div class="mi-lv">'+m.nome+'</div><div class="mi-mid"><b>'+m.t+'</b>'+barras+'</div><div class="mi-rw"><span><img src="img/ui/moeda.png" alt="">'+fmt(m.r)+'</span></div>';
    const b=document.createElement('button');b.className='mi-bt';
    if(m.resgatada){b.textContent='RESGATADA ✓';b.disabled=true}
    else if(m.pronta){b.textContent='RESGATAR';b.onclick=async()=>{b.disabled=true;try{await M.resgatar(cic,m.id)}catch(e){b.textContent=e.message.slice(0,24)}desenha()}}
    else{b.textContent='EM CURSO';b.disabled=true}
    r.querySelector('.mi-rw').appendChild(b);lst.appendChild(r)});
  }
  M.carregar().then(()=>desenha()).catch(e=>{lst.innerHTML='<p class="mi-sub" style="padding:14px">'+e.message+'</p>'});
  const iv=setInterval(desenha,1000);   // progresso e contagem em tempo real
  const fecha=()=>{clearInterval(iv);removeEventListener('keydown',tecla);el.remove()},tecla=e=>{if(e.key==='Escape')fecha()};
  el.addEventListener('pointerdown',e=>{if(e.target===el)fecha()});el.querySelector('.mi-x').onclick=fecha;addEventListener('keydown',tecla);
  desenha();
 };
})();
