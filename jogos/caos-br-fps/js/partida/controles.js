/* CAOS BR FPS · CONTROLES DE TIRO (HUD de jogo de tiro, estilo Free Fire): analógico de andar fica no testes.js; aqui ficam os BOTÕES.
   CAOS.controles.criar(raiz,{toStage,aoMirar,aoAcao,aoFogo,aoPostura,aoMorte}) monta os botões dentro de `raiz` (uma div que cobre o palco 800x450) e devolve
   {marca(corre,postura), morte(caido), el}.
   - ATIRAR (grande, canto direito): base fixa + bolinha que acompanha o dedo até o limite; ENQUANTO segura, atira (aoFogo(true/false)); arrastar o dedo
     gira a câmera (aoMirar(dx,dy) em unidades do palco) SEM parar de atirar. Os eventos de movimento ficam no elemento com setPointerCapture.
   - Em arco ao redor do ATIRAR: PULAR, RECARREGAR, AGACHAR, DEITAR, SACAR. CORRER fica ao lado do analógico.
   - (opção teste:false não cria o bloco de teste) RESET/MORTE fica SEPARADO, no canto superior direito (testar a animação de morte): 1º toque mata, depois vira REVIVER.
   Coordenadas dos botões = palco lógico 800x450 (o palco é esticado/girado pelo jogo; toStage() converte pelo retângulo do elemento). */
/* v65 · PERSONALIZAR CONTROLES (só layout ff da partida): cada elemento tem data-ed="id"; posição (centro, palco 800x450), tamanho (0,3–3x) e transparência
   (20–100%) ficam em localStorage 'lay2' = {id:{x,y,s,o}} (só o que mudou). CAOS.controles.aplicar(raiz) aplica; CAOS.controles.editar() abre o editor
   (Configurações > Geral > Controle). v84: tamanho 30–300%, sem limite de lugar (pode sobrepor). */
const CTL_DEF={fogo:{x:690,y:300,n:'ATIRAR'},pular:{x:756,y:212,n:'PULAR'},agachar:{x:602,y:266,n:'AGACHAR'},deitar:{x:596,y:326,n:'DEITAR'},recarregar:{x:608,y:404,n:'RECARREGAR'},
 correr:{x:190,y:298,n:'CORRER'},veiculo:{x:690,y:205,n:'EMBARCAR'},granada:{x:690,y:150,n:'GRANADA'},joy:{x:78,y:368,n:'ANDAR (ANALÓGICO)'},armas:{x:717,y:413,n:'ARMAS E MUNIÇÃO'},vida:{x:400,y:436,n:'VIDA'},cfg:{x:26,y:20,n:'CONFIGURAÇÕES'}};
CAOS.toStage=(cx,cy)=>{const b=stage.getBoundingClientRect(),px=cx-(b.left+b.width/2),py=cy-(b.top+b.height/2);
 if(rot){const sx=b.height/800,sy=b.width/450;return{x:py/sx+400,y:-px/sy+225}}return{x:px/(b.width/800)+400,y:py/(b.height/450)+225}};
CAOS.controles={
 DEF:CTL_DEF,
 salvo(){try{return JSON.parse(localStorage.getItem('lay2')||'{}')||{}}catch(e){return{}}},
 // posição/tamanho/transparência de um elemento (padrão + o que o jogador salvou), já limitados
 cfg(id,sv){const d=CTL_DEF[id]||{x:400,y:225},u0=(sv||CAOS.controles.salvo())[id]||{},u=(id==='cfg'&&u0.x>=700&&u0.y<80)?{}:u0,n=(v,a,b,f)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):f;
  return{x:n(u.x,0,800,d.x),y:n(u.y,0,450,d.y),s:n(u.s,.3,3,1),o:n(u.o,.2,1,1)}},
 aplicar(raiz,sv){sv=sv||CAOS.controles.salvo();raiz.querySelectorAll('[data-ed]').forEach(el=>{const L=CAOS.controles.cfg(el.dataset.ed,sv),st=el.style;
  st.left=L.x+'px';st.top=L.y+'px';st.right='auto';st.bottom='auto';st.margin='0';st.transform='translate(-50%,-50%) scale('+L.s+')';st.opacity=L.o})},
 vivos:new Set(),
 reaplicar(){for(const r of CAOS.controles.vivos){if(r.isConnected)CAOS.controles.aplicar(r);else CAOS.controles.vivos.delete(r)}},
 criar(raiz,o){
 const S=(d,x)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+(x||'')+'</svg>';
 const P=d=>'<svg class="sil" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';
 const IC={
  fogo:S('<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
  // v84: silhuetas de corpo (cabeça + tronco + braços e pernas grossos), não bonecos de palito
  pular:P('<circle cx="12" cy="3.8" r="2.5"/><path d="M8.4 8.2h7.2l-1.3 7.2H9.7z"/><path d="M8.6 9L5.3 4.6M15.4 9l3.3-4.4" class="l"/><path d="M10.4 15l-2.6 4.2-2.2 1.4M13.6 15l2.8 3 .6 3.2" class="l"/>'),
  agachar:P('<circle cx="9.6" cy="6.2" r="2.5"/><path d="M7 9.2l5.4-.6 2.6 6.2-6.4 1z"/><path d="M12 10.6l5 1.2" class="l"/><path d="M13.6 14.8l3.8.4-.6 5.2M9.6 15.8l4 .4v4" class="l"/><path d="M3 21h18" class="g"/>'),
  deitar:P('<circle cx="4.6" cy="14.2" r="2.5"/><path d="M7.6 12.6h9.4l.2 4.6H7.8z"/><path d="M16.8 14.2l4.6.6M16.8 16.6l4.8 1.4" class="l"/><path d="M8 13.6l-4 4.4" class="l"/><path d="M2.5 20.2h19" class="g"/>'),
  granada:S('<circle cx="12" cy="14.6" r="6.3" fill="currentColor" stroke="none"/><rect x="9.8" y="4.6" width="4.4" height="3.6" rx="1.1" fill="currentColor" stroke="none"/><path d="M14.2 6h4l1.6 2.4"/>'),
  recarregar:S('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  sacar:S('<path d="M3 10h13l2 2h3v3h-6l-1 4H9l1-4H3z"/>'),
  correr:P('<circle cx="14.4" cy="4.2" r="2.5"/><path d="M13 7.6l3.2 1.2-2.4 6.2-4.2-1.4z"/><path d="M15.6 9.4l3.4 1.8 1.4-2.8M12.4 9l-3.4 1.6-1.8 3" class="l"/><path d="M11.4 14l3.6 2.4-1 4.8M11 14.2l-3.4 3.2-3.2-.4" class="l"/>'),
  dano:S('<path d="M12 3l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.3 7 18.2l1.2-5.6L4 8.8l5.6-.6z"/>'),
  morte:S('<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>')};
 const FF=!!o.ff;   // ff = layout da PARTIDA (estilo Free Fire: tiro grande à direita, pular acima, agachar/deitar à esquerda, armas embaixo, ⚙ pequena); sem ff = Mundo Plano (inalterado)
 const B=FF?[   // id, rótulo, x, y (centro, palco 800x450), diâmetro, ícone, tipo   (v81: botões maiores, só o desenho; em arco à esquerda/acima do ATIRAR)
  ['pular','PULAR',756,212,50,'pular','a'],['agachar','AGACHAR',602,266,46,'agachar','t'],['deitar','DEITAR',596,326,46,'deitar','t'],
  ['recarregar','RECARR.',608,404,44,'recarregar','a'],['granada','GRANADA',690,150,46,'granada','a'],['correr','CORRER',190,298,48,'correr','t']]:[
  ['pular','PULAR',708,226,50,'pular','a'],['recarregar','RECARR.',640,248,50,'recarregar','a'],['agachar','AGACHAR',604,314,52,'agachar','t'],
  ['deitar','DEITAR',622,384,52,'deitar','t'],['sacar','SACAR',770,262,46,'sacar','a'],['correr','CORRER',206,318,48,'correr','t']];
 let h='<div class="cb-fire'+(FF?' cb-ff" data-ed="fogo':'')+'"><i class="cb-fk">'+IC.fogo+'</i><b>ATIRAR</b></div>';
 if(FF){
  h+='<div class="cb-mira"><i></i></div><button class="cb-gear" data-id="cfg" data-ed="cfg" aria-label="Configurações"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg></button>'+
   '<div class="cb-hp" data-ed="vida"><s class="ar"><i></i><b>0</b></s><s class="hp"><i></i><b>100</b></s></div><button class="cb cb-veic" data-id="veiculo" data-ed="veiculo" hidden><span>EMBARCAR</span></button><div class="cb-slots" data-ed="armas"><div class="cb-mun"><b>--</b><i>/--</i></div><div class="cb-row">'+
   (o.armas||[]).map((a,i)=>'<button class="cb-sl'+(a.vazio?' vz':'')+'" data-i="'+i+'">'+(a.ic?'<img src="'+a.ic+'" alt="">':(a.vazio?'<em></em>':'<em>✊</em>'))+'<span>'+a.n+'</span><b></b></button>').join('')+'</div></div>'}
 for(const[id,rot,x,y,d,ic,ty]of B)h+='<button class="cb cb-'+ty+'" data-id="'+id+'" data-t="'+ty+'"'+(FF?' data-ed="'+id+'"':'')+' style="left:'+x+'px;top:'+y+'px;width:'+d+'px;height:'+d+'px">'+IC[ic]+'<span>'+rot+'</span></button>';
 if(o.teste!==false)h+='<div class="cb-teste"><i>TESTE</i><button class="cb-dano" data-id="dano">'+IC.dano+'<span>TOMAR TIRO</span></button><button class="cb-morte" data-id="morte">'+IC.morte+'<span>RESET · MORRER</span></button></div>';
 const box=document.createElement('div');box.className='cb-hud';box.innerHTML=h;raiz.appendChild(box);
 if(CAOS.mira)CAOS.mira.aplicar(raiz);
 if(FF){CAOS.controles.aplicar(raiz);if(!o.edit)CAOS.controles.vivos.add(raiz)}   // posição/tamanho/transparência salvos em 'lay2'
 if(o.edit)return{el:box};   // modo editor: só o desenho (sem toques de jogo)
 // ---- botões comuns (ação ou liga/desliga): disparam no pointerdown, sem esperar o "click" ----
 box.addEventListener('pointerdown',ev=>{const b=ev.target.closest('button');if(!b)return;ev.preventDefault();ev.stopPropagation();
  const id=b.dataset.id;if(b.classList.contains('cb-sl')){o.aoArma&&o.aoArma(+b.dataset.i);return}
  if(id==='cfg'){o.aoConfig&&o.aoConfig();return}if(id==='veiculo'){o.aoVeiculo&&o.aoVeiculo();return}
  if(id==='morte')o.aoMorte&&o.aoMorte();else if(b.dataset.t==='t')o.aoPostura(id);else o.aoAcao(id)});
 // ---- ATIRAR analógico: a bolinha segue o dedo (até 26 px); o movimento gira a câmera; soltar = parar de atirar ----
 const fz=box.querySelector('.cb-fire'),fk=box.querySelector('.cb-fk');let pid=null,last=null,c0=null;const LIM=26;
 const move=ev=>{const p=o.toStage(ev.clientX,ev.clientY);let dx=p.x-c0.x,dy=p.y-c0.y;const d=Math.hypot(dx,dy);if(d>LIM){dx*=LIM/d;dy*=LIM/d}
  fk.style.transform='translate('+dx+'px,'+dy+'px)';if(last)o.aoMirar(p.x-last.x,p.y-last.y);last=p};
 fz.addEventListener('pointerdown',ev=>{if(pid!==null)return;ev.preventDefault();ev.stopPropagation();pid=ev.pointerId;try{fz.setPointerCapture(pid)}catch(_){}
  const b=fz.getBoundingClientRect();c0=o.toStage(b.left+b.width/2,b.top+b.height/2);last=o.toStage(ev.clientX,ev.clientY);fz.classList.add('on');o.aoFogo(true)});
 fz.addEventListener('pointermove',ev=>{if(ev.pointerId===pid)move(ev)});
 const fim=ev=>{if(ev.pointerId!==pid)return;pid=null;last=null;fk.style.transform='';fz.classList.remove('on');o.aoFogo(false)};
 fz.addEventListener('pointerup',fim);fz.addEventListener('pointercancel',fim);fz.addEventListener('lostpointercapture',fim);
 const mq=box.querySelector('.cb-morte')||document.createElement('b');if(!mq.querySelector('span'))mq.appendChild(document.createElement('span'));
 return{el:box,
  marca(corre,postura){const on={correr:corre,agachar:postura===1,deitar:postura===2};box.querySelectorAll('.cb-t').forEach(b=>{const v=!!on[b.dataset.id];b.classList.toggle('on',v);b.setAttribute('aria-pressed',v)})},
  morte(caido){mq.classList.toggle('revive',!!caido);mq.querySelector('span').textContent=caido?'REVIVER':'RESET · MORRER'},
  // ---- só no layout ff ----
  arma(i,muni){box.querySelectorAll('.cb-sl').forEach((b,k)=>{b.classList.toggle('on',k===i);b.querySelector('b').textContent=''});const mu=box.querySelector('.cb-mun');if(mu){const q=(muni||'').split('/');mu.querySelector('b').textContent=q[0]||'∞';mu.querySelector('i').textContent=q[1]?'/'+q[1]:''}},
  vida(v,max){const hp=box.querySelector('.cb-hp .hp');if(!hp)return;hp.querySelector('i').style.width=Math.max(0,Math.min(100,v/max*100))+'%';hp.querySelector('b').textContent=Math.max(0,Math.round(v))},
  colete(v){const ar=box.querySelector('.cb-hp .ar');if(!ar)return;ar.querySelector('i').style.width=Math.max(0,Math.min(100,v))+'%';ar.querySelector('b').textContent=Math.round(v);ar.classList.toggle('vazio',v<=0)},
  alvo(on){const m=box.querySelector('.cb-mira');if(m)m.classList.toggle('alvo',!!on)},
  granada(n){const b=box.querySelector('[data-id=granada]');if(!b)return;b.querySelector('span').textContent=n;b.style.opacity=n>0?'':'.45'},
  veiculo(txt){const b=box.querySelector('.cb-veic');if(!b)return;b.hidden=!txt;if(txt)b.querySelector('span').textContent=txt}}
 },
 // ---- EDITOR (Configurações > Geral > Controle): arrastar = posição · TAMANHO · TRANSPARÊNCIA · RESTAURAR · CANCELAR · SALVAR ----
 editar(){
  const st=document.getElementById('stage');if(!st||document.getElementById('ce'))return;
  const C=CAOS.controles;let tmp=JSON.parse(JSON.stringify(C.salvo()));
  const ce=document.createElement('div');ce.id='ce';ce.className='ce rq';ce.setAttribute('role','dialog');ce.setAttribute('aria-label','Personalizar controles');
  ce.innerHTML='<div class="ce-bar"><b class="ce-nome">Toque num botão e arraste</b><label>TAMANHO<input class="ce-s" type="range" min="30" max="300" step="5" value="100" disabled><output>--</output></label>'+
   '<label>TRANSPARÊNCIA<input class="ce-o" type="range" min="20" max="100" step="5" value="100" disabled><output>--</output></label>'+
   '<button type="button" class="ce-b ce-r">RESTAURAR</button><button type="button" class="ce-b ce-c">CANCELAR</button><button type="button" class="ce-b ce-ok">SALVAR</button></div><div class="ce-msg"></div>';
  st.appendChild(ce);
  C.criar(ce,{ff:true,edit:true,teste:false,armas:[{ic:'img/armas/m4a1.png',n:'M4A1'},{ic:'img/armas/ak47.png',n:'AK-47'},{ic:null,n:'PUNHO'}]});
  const jz=document.createElement('div');jz.className='mp-jz ce-jz';jz.dataset.ed='joy';jz.innerHTML='<div class="mp-jb"><i class="mp-jk"></i></div>';ce.appendChild(jz);
  ce.querySelector('.cb-veic').hidden=false;
  const els=[...ce.querySelectorAll('[data-ed]')],por={};els.forEach(e=>por[e.dataset.ed]=e);
  const BAR={l:80,t:4,r:720,b:60},bar=ce.querySelector('.ce-bar'),nome=ce.querySelector('.ce-nome'),rs=ce.querySelector('.ce-s'),ro=ce.querySelector('.ce-o'),msg=ce.querySelector('.ce-msg');
  const caixa=(id,L)=>{const e=por[id],w=e.offsetWidth*L.s,h=e.offsetHeight*L.s;return{l:L.x-w/2,t:L.y-h/2,r:L.x+w/2,b:L.y+h/2}};
  const cruza=(a,b)=>a.l<b.r&&a.r>b.l&&a.t<b.b&&a.b>b.t;
  // v84: SEM restrição de lugar (pode sobrepor outro botão ou a barra); só o CENTRO do botão fica dentro da tela. A barra do editor fica por baixo dos botões (css .ce [data-ed]).
  const valido=()=>true;
  const aplica=()=>C.aplicar(ce,tmp);
  const aviso=t=>{msg.textContent=t;msg.classList.toggle('on',!!t);clearTimeout(aviso.t);if(t)aviso.t=setTimeout(()=>{msg.classList.remove('on')},1800)};
  let sel=null;
  const escolhe=id=>{sel=id;els.forEach(e=>e.classList.toggle('sel',e.dataset.ed===id));const L=C.cfg(id,tmp);nome.textContent=C.DEF[id].n;rs.disabled=ro.disabled=false;
   rs.value=Math.round(L.s*100);ro.value=Math.round(L.o*100);rs.nextElementSibling.textContent=rs.value+'%';ro.nextElementSibling.textContent=ro.value+'%'};
  const grava=(id,v)=>{tmp[id]=Object.assign({},C.cfg(id,tmp),v);aplica()};
  // arrastar
  let drag=null;
  ce.addEventListener('pointerdown',ev=>{const e=ev.target.closest('[data-ed]');if(!e||ev.target.closest('.ce-bar'))return;ev.preventDefault();const id=e.dataset.ed;escolhe(id);
   const p=CAOS.toStage(ev.clientX,ev.clientY),L=C.cfg(id,tmp);drag={id,dx:L.x-p.x,dy:L.y-p.y,ok:{x:L.x,y:L.y},pid:ev.pointerId};try{ce.setPointerCapture(ev.pointerId)}catch(_){}});
  ce.addEventListener('pointermove',ev=>{if(!drag||ev.pointerId!==drag.pid)return;const p=CAOS.toStage(ev.clientX,ev.clientY),L=C.cfg(drag.id,tmp),n={x:Math.round(p.x+drag.dx),y:Math.round(p.y+drag.dy)};
   const c=caixa(drag.id,Object.assign({},L,n)),w=c.r-c.l,h=c.b-c.t;n.x=Math.max(0,Math.min(800,n.x));n.y=Math.max(0,Math.min(450,n.y));
   grava(drag.id,n);const ok=valido(drag.id,C.cfg(drag.id,tmp));por[drag.id].classList.toggle('bad',!ok);if(ok)drag.ok=n});
  const solta=ev=>{if(!drag||ev.pointerId!==drag.pid)return;const id=drag.id;if(!valido(id,C.cfg(id,tmp))){grava(id,drag.ok);aviso('Não pode ficar em cima de outro botão')}por[id].classList.remove('bad');drag=null};
  ce.addEventListener('pointerup',solta);ce.addEventListener('pointercancel',solta);
  // tamanho e transparência
  rs.oninput=()=>{if(!sel)return;const s=+rs.value/100,L=C.cfg(sel,tmp);if(!valido(sel,Object.assign({},L,{s}))){rs.value=Math.round(L.s*100);aviso('Sem espaço: ficaria sobre outro botão');return}grava(sel,{s});rs.nextElementSibling.textContent=rs.value+'%'};
  ro.oninput=()=>{if(!sel)return;grava(sel,{o:+ro.value/100});ro.nextElementSibling.textContent=ro.value+'%'};
  const fecha=()=>{removeEventListener('keydown',tecla,true);ce.remove()},tecla=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();fecha()}};
  addEventListener('keydown',tecla,true);
  ce.querySelector('.ce-c').onclick=fecha;
  ce.querySelector('.ce-r').onclick=()=>{tmp={};aplica();if(sel)escolhe(sel);aviso('Posições originais (toque em SALVAR para guardar)')};
  ce.querySelector('.ce-ok').onclick=()=>{const L={};for(const id in C.DEF){const c=C.cfg(id,tmp),d=C.DEF[id];if(c.x!==d.x||c.y!==d.y||c.s!==1||c.o!==1)L[id]=c}
   try{if(Object.keys(L).length)localStorage.setItem('lay2',JSON.stringify(L));else localStorage.removeItem('lay2')}catch(e){}C.reaplicar();fecha()};
  aplica();
 }
};
