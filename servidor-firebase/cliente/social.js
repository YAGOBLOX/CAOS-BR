/* CAOS BR FPS · PERFIL, AMIGOS, CORREIO e GRUPO (v78). Tudo vem/vai pelo servidor (CAOS.api → functions/logica.js); aqui só desenho.
   Grupo = só convites (até 4 jogadores, contando o líder). Entrar juntos no mapa NÃO existe ainda (de propósito). */
CAOS.social=(function(){
 const S={dados:{amigos:[],pedidos:[],convites:[],grupo:null}};let ov=null,tab='amigos',tm=0,msg='';
 const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
 const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const ini=n=>esc((n||'?').trim().charAt(0).toUpperCase());
 const pid=p=>String(p).padStart(9,'0');
 async function atualiza(){try{S.dados=await CAOS.api('social');const n=S.dados.pedidos.length+S.dados.convites.length;CAOS.avisoCartas(n);return true}catch(e){return false}}
 S.iniciar=function(){atualiza();clearInterval(tm);tm=setInterval(()=>{if(!document.hidden)atualiza().then(()=>{if(ov&&ov.dataset.k!=='perfil')desenha(true)})},30000)};
 function fecha(){if(ov){ov.remove();ov=null}}
 function base(k,titulo,tabs){
  fecha();ov=E('div','ct-pn');ov.dataset.k=k;
  ov.innerHTML='<div class="ct-pc"><button class="ct-x" aria-label="Fechar">✕</button><h2>'+titulo+'</h2>'+(tabs||'')+'<div class="ct-body"></div></div>';
  ov.addEventListener('pointerdown',e=>{if(e.target===ov)fecha()});ov.querySelector('.ct-x').onclick=fecha;
  document.getElementById('stage').appendChild(ov);return ov.querySelector('.ct-body');
 }
 const linha=(n,id,extra)=>'<div class="ct-li"><i>'+ini(n)+'</i><div><b>'+esc(n)+'</b><small>ID '+pid(id)+'</small></div><span class="ct-ac">'+(extra||'')+'</span></div>';
 async function acao(nome,dados,ok){try{await CAOS.api(nome,dados);msg=ok||'';await atualiza()}catch(e){msg='⚠ '+e.message}desenha(true)}

 // ---------- PERFIL ----------
 S.perfil=function(){
  const p=CAOS.conta.perfil;if(!p)return;
  const b=base('perfil','PERFIL');
  b.innerHTML='<div class="ct-pf"><div class="ct-av">'+ini(p.nome)+'</div><div><h3>'+esc(p.nome)+'</h3><div class="ct-id" title="Toque para copiar">ID '+pid(p.id)+'</div>'+(p.admin?'<em class="ct-adm">DESENVOLVEDOR</em>':'')+'</div></div>'+
   '<div class="ct-gr"><div><small>MOEDAS</small><b>'+(p.moedas|0).toLocaleString('pt-BR')+'</b></div><div><small>DIAMANTES</small><b>'+(p.diamantes|0).toLocaleString('pt-BR')+'</b></div><div><small>IDADE</small><b>'+p.idade+'</b></div><div><small>MÁSCARAS</small><b>'+p.mascaras.length+'/100</b></div></div>'+
   '<p class="ct-nt">O nome de jogador não pode ser alterado. Seu e-mail fica guardado só no servidor e não aparece para outros jogadores.</p>'+
   (p.admin?'<div class="ct-ad"><h4>PAINEL DO DESENVOLVEDOR</h4><div class="ct-row"><select id="ad-a"><option value="moedas">Moedas</option><option value="diamantes">Diamantes</option></select><input id="ad-n" type="number" placeholder="Quantidade (ex.: 1000 ou -500)"><button class="ct-b" id="ad-ok">APLICAR</button></div><div class="ct-row"><input id="ad-m" placeholder="ID da máscara (ex.: mascara_001_nome)"><button class="ct-b" id="ad-dar">DAR</button><button class="ct-b s" id="ad-tir">TIRAR</button></div><p class="ct-nt" id="ad-r">Cada ação é validada e registrada no servidor.</p></div>':'')+
   '<div class="ct-row"><button class="ct-b s" id="ct-sair">SAIR DA CONTA</button></div>';
  b.querySelector('.ct-id').onclick=()=>{try{navigator.clipboard.writeText(pid(p.id))}catch(e){}};
  b.querySelector('#ct-sair').onclick=()=>{fecha();CAOS.conta.sair()};
  if(p.admin){const r=b.querySelector('#ad-r'),go=async d=>{try{const x=await CAOS.api('adminAjustar',d);CAOS.conta.aplica(x);r.textContent='✔ Feito.';S.perfil()}catch(e){r.textContent='⚠ '+e.message}};
   b.querySelector('#ad-ok').onclick=()=>go({acao:b.querySelector('#ad-a').value,n:Number(b.querySelector('#ad-n').value)});
   b.querySelector('#ad-dar').onclick=()=>go({acao:'mascara',id:b.querySelector('#ad-m').value.trim()});
   b.querySelector('#ad-tir').onclick=()=>go({acao:'tirarMascara',id:b.querySelector('#ad-m').value.trim()})}
 };

 // ---------- AMIGOS / CORREIO ----------
 let achado=null,achMsg='';
 function desenha(manter){
  if(!ov)return;const d=S.dados,b=ov.querySelector('.ct-body'),tabs=ov.querySelector('.ct-tabs');
  if(tabs)tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.t===tab));
  const bg=ov.querySelector('[data-t="correio"] u');if(bg){const n=d.pedidos.length+d.convites.length;bg.hidden=!n;bg.textContent=n}
  let h='';
  if(tab==='amigos'){
   h+='<div class="ct-row"><input id="ct-q" maxlength="16" placeholder="Buscar por nome ou ID" value="'+esc(ov.dataset.q||'')+'"><button class="ct-b" id="ct-bs">BUSCAR</button></div>';
   if(achMsg)h+='<p class="ct-nt">'+esc(achMsg)+'</p>';
   if(achado)h+=linha(achado.nome,achado.id,achado.eu?'<small>você</small>':'<button class="ct-b" data-ped="'+achado.id+'">ADICIONAR</button>');
   h+='<h4>SEUS AMIGOS ('+d.amigos.length+')</h4>'+(d.amigos.length?d.amigos.map(a=>linha(a.nome,a.id,'<button class="ct-b" data-cv="'+a.id+'">CONVIDAR</button><button class="ct-b s" data-rm="'+a.id+'">✕</button>')).join(''):'<p class="ct-nt">Você ainda não tem amigos. Busque pelo nome ou ID.</p>');
  }else if(tab==='correio'){
   h+='<h4>PEDIDOS DE AMIZADE ('+d.pedidos.length+')</h4>'+(d.pedidos.length?d.pedidos.map(a=>linha(a.nome,a.id,'<button class="ct-b" data-ap="'+a.id+'">ACEITAR</button><button class="ct-b s" data-re="'+a.id+'">RECUSAR</button>')).join(''):'<p class="ct-nt">Nenhum pedido.</p>');
   h+='<h4>CONVITES DE GRUPO ('+d.convites.length+')</h4>'+(d.convites.length?d.convites.map(a=>linha(a.nome,a.id,'<button class="ct-b" data-ca="'+a.id+'">ENTRAR</button><button class="ct-b s" data-cr="'+a.id+'">RECUSAR</button>')).join(''):'<p class="ct-nt">Nenhum convite.</p>');
  }else{
   const g=d.grupo;
   if(!g)h+='<p class="ct-nt">Você não está em um grupo. Convide amigos na aba AMIGOS (botão CONVIDAR): o grupo tem até 4 jogadores, contando você.</p>';
   else{h+='<h4>GRUPO ('+g.membros.length+'/4)</h4>'+g.membros.map((m,i)=>linha(m.nome,m.id,i===0?'<small>LÍDER</small>':'')).join('');
    if(g.lider&&g.convites.length)h+='<h4>CONVITES ENVIADOS</h4>'+g.convites.map(c=>linha(c.nome,c.id,'<small class="st-'+c.estado+'">'+({pendente:'AGUARDANDO',aceito:'ACEITOU',recusado:'RECUSOU',saiu:'SAIU'})[c.estado]+'</small>'+(c.estado==='pendente'?'<button class="ct-b s" data-cc="'+c.id+'">CANCELAR</button>':''))).join('');
    h+='<p class="ct-nt">Vagas livres: '+g.vagas+'. (Entrar juntos no mapa chega numa próxima etapa.)</p><div class="ct-row"><button class="ct-b s" id="ct-sg">'+(g.lider?'DESFAZER GRUPO':'SAIR DO GRUPO')+'</button></div>'}
  }
  if(msg)h='<p class="ct-ms">'+esc(msg)+'</p>'+h;
  b.innerHTML=h;
  const q=b.querySelector('#ct-q');if(q){q.oninput=()=>ov.dataset.q=q.value;q.onkeydown=e=>{if(e.key==='Enter')b.querySelector('#ct-bs').click()};
   b.querySelector('#ct-bs').onclick=async()=>{const v=q.value.trim();if(!v)return;try{achado=await CAOS.api('buscar',{q:v});achMsg=achado?'':'Nenhum jogador encontrado.';msg=''}catch(e){achado=null;achMsg='⚠ '+e.message}desenha(true)}}
  const on=(a,f)=>b.querySelectorAll('['+a+']').forEach(x=>x.onclick=()=>f(x.getAttribute(a)));
  on('data-ped',id=>{achado=null;acao('pedirAmizade',{id},'Pedido enviado.')});
  on('data-rm',id=>{if(confirm('Remover este amigo?'))acao('removerAmigo',{id},'Amigo removido.')});
  on('data-cv',id=>acao('convidarGrupo',{id},'Convite enviado.'));
  on('data-ap',id=>acao('responderPedido',{id,aceitar:true},'Amigo adicionado!'));
  on('data-re',id=>acao('responderPedido',{id,aceitar:false},'Pedido recusado.'));
  on('data-ca',lider=>acao('responderConvite',{lider,aceitar:true},'Você entrou no grupo.'));
  on('data-cr',lider=>acao('responderConvite',{lider,aceitar:false},'Convite recusado.'));
  on('data-cc',id=>acao('cancelarConvite',{id},'Convite cancelado.'));
  const sg=b.querySelector('#ct-sg');if(sg)sg.onclick=()=>acao('sairGrupo',{},'Você saiu do grupo.');
 }
 S.abrir=function(t){
  tab=t||'amigos';msg='';achado=null;achMsg='';
  base('social',tab==='correio'?'CORREIO':'AMIGOS','<div class="ct-tabs"><button data-t="amigos">AMIGOS</button><button data-t="correio">CORREIO <u hidden></u></button><button data-t="grupo">GRUPO</button></div>');
  ov.querySelectorAll('.ct-tabs button').forEach(x=>x.onclick=()=>{tab=x.dataset.t;msg='';desenha()});
  desenha();atualiza().then(()=>desenha());
 };
 return S;
})();
