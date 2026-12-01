/* CAOS BR FPS · CONTROLES DE TIRO (HUD de jogo de tiro, estilo Free Fire): analógico de andar fica no testes.js; aqui ficam os BOTÕES.
   CAOS.controles.criar(raiz,{toStage,aoMirar,aoAcao,aoFogo,aoPostura,aoMorte}) monta os botões dentro de `raiz` (uma div que cobre o palco 800x450) e devolve
   {marca(corre,postura), morte(caido), el}.
   - ATIRAR (grande, canto direito): base fixa + bolinha que acompanha o dedo até o limite; ENQUANTO segura, atira (aoFogo(true/false)); arrastar o dedo
     gira a câmera (aoMirar(dx,dy) em unidades do palco) SEM parar de atirar. Os eventos de movimento ficam no elemento com setPointerCapture.
   - Em arco ao redor do ATIRAR: PULAR, RECARREGAR, AGACHAR, DEITAR, SACAR. CORRER fica ao lado do analógico.
   - (opção teste:false não cria o bloco de teste) RESET/MORTE fica SEPARADO, no canto superior direito (testar a animação de morte): 1º toque mata, depois vira REVIVER.
   Coordenadas dos botões = palco lógico 800x450 (o palco é esticado/girado pelo jogo; toStage() converte pelo retângulo do elemento). */
CAOS.controles={criar(raiz,o){
 const S=(d,x)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+(x||'')+'</svg>';
 const IC={
  fogo:S('<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>'),
  pular:S('<path d="M6 11l6-6 6 6M6 18l6-6 6 6"/>'),
  agachar:S('<circle cx="10" cy="5" r="2"/><path d="M10 8l-1 5 4 1 1 5M9 13l-4 5"/><path d="M15 9l3 2"/>'),
  deitar:S('<circle cx="5" cy="14" r="2"/><path d="M8 15h12M14 15l-2 3M20 15l2-3"/><path d="M2 20h20"/>'),
  recarregar:S('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  sacar:S('<path d="M3 10h13l2 2h3v3h-6l-1 4H9l1-4H3z"/>'),
  correr:S('<path d="M6 6l6 6-6 6M13 6l6 6-6 6"/>'),
  dano:S('<path d="M12 3l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 15.3 7 18.2l1.2-5.6L4 8.8l5.6-.6z"/>'),
  morte:S('<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7"/>')};
 const FF=!!o.ff;   // ff = layout da PARTIDA (estilo Free Fire: tiro grande à direita, pular acima, agachar/deitar à esquerda, armas embaixo, ⚙ pequena); sem ff = Mundo Plano (inalterado)
 const B=FF?[   // id, rótulo, x, y (centro, palco 800x450), diâmetro, ícone, tipo
  ['pular','PULAR',756,206,46,'pular','a'],['agachar','AGACHAR',592,330,44,'agachar','t'],['deitar','DEITAR',606,270,40,'deitar','t'],
  ['recarregar','RECARR.',576,402,38,'recarregar','a'],['correr','CORRER',192,300,44,'correr','t']]:[
  ['pular','PULAR',708,226,50,'pular','a'],['recarregar','RECARR.',640,248,50,'recarregar','a'],['agachar','AGACHAR',604,314,52,'agachar','t'],
  ['deitar','DEITAR',622,384,52,'deitar','t'],['sacar','SACAR',770,262,46,'sacar','a'],['correr','CORRER',206,318,48,'correr','t']];
 let h='<div class="cb-fire'+(FF?' cb-ff':'')+'"><i class="cb-fk">'+IC.fogo+'</i><b>ATIRAR</b></div>';
 if(FF){
  h+='<div class="cb-mira"><i></i></div><button class="cb-gear" data-id="cfg" aria-label="Configurações"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg></button>'+
   '<div class="cb-hp"><i></i><b>100</b></div><div class="cb-mun"><b>--</b><i>/--</i></div><button class="cb cb-veic" data-id="veiculo" hidden><span>EMBARCAR</span></button><div class="cb-slots">'+
   (o.armas||[]).map((a,i)=>'<button class="cb-sl" data-i="'+i+'">'+(a.ic?'<img src="'+a.ic+'" alt="">':'<em>✊</em>')+'<span>'+a.n+'</span><b></b></button>').join('')+'</div>'}
 for(const[id,rot,x,y,d,ic,ty]of B)h+='<button class="cb cb-'+ty+'" data-id="'+id+'" data-t="'+ty+'" style="left:'+x+'px;top:'+y+'px;width:'+d+'px;height:'+d+'px">'+IC[ic]+'<span>'+rot+'</span></button>';
 if(o.teste!==false)h+='<div class="cb-teste"><i>TESTE</i><button class="cb-dano" data-id="dano">'+IC.dano+'<span>TOMAR TIRO</span></button><button class="cb-morte" data-id="morte">'+IC.morte+'<span>RESET · MORRER</span></button></div>';
 const box=document.createElement('div');box.className='cb-hud';box.innerHTML=h;raiz.appendChild(box);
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
  vida(v,max){const hp=box.querySelector('.cb-hp');if(!hp)return;hp.querySelector('i').style.width=Math.max(0,Math.min(100,v/max*100))+'%';hp.querySelector('b').textContent=Math.max(0,Math.round(v))},
  alvo(on){const m=box.querySelector('.cb-mira');if(m)m.classList.toggle('alvo',!!on)},
  veiculo(txt){const b=box.querySelector('.cb-veic');if(!b)return;b.hidden=!txt;if(txt)b.querySelector('span').textContent=txt}}
}};
