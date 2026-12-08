/* CAOS BR FPS · v88 · FEEDBACK DE COMBATE: marcador de acerto (X), número de dano flutuando (amarelo = cabeça) e aviso de ELIMINAÇÃO com sequência
   (KILL, DOUBLE KILL, TRIPLE KILL, QUADRA KILL, PENTA KILL, MULTI KILL: eliminações em até 6 s uma da outra) + contador de eliminações.
   CAOS.feedback.montar(el) liga ao #pt da partida; CAOS.feedback.acerto(dano,cabeca,matou) é chamado por combate.js/bots-3d.js; desmontar() ao sair. */
CAOS.feedback=(function(){
 const NOMES=['','KILL','DOUBLE KILL','TRIPLE KILL','QUADRA KILL','PENTA KILL'],JANELA=6;
 let box=null,mk=null,ban=null,cnt=null,seq=0,tUlt=-99,total=0,tBan=0,tMk=0;
 const agora=()=>performance.now()/1000;
 function montar(el){desmontar();box=document.createElement('div');box.className='fb';
  box.innerHTML='<div class="fb-mk"><i></i><i></i><i></i><i></i></div><div class="fb-ban"><b></b><span></span></div><div class="fb-cnt"><b>0</b><span>ELIMINAÇÕES</span></div>';
  el.appendChild(box);mk=box.querySelector('.fb-mk');ban=box.querySelector('.fb-ban');cnt=box.querySelector('.fb-cnt');seq=0;tUlt=-99;total=0}
 function desmontar(){if(box&&box.parentNode)box.parentNode.removeChild(box);box=mk=ban=cnt=null;clearTimeout(tBan);clearTimeout(tMk)}
 function acerto(dano,cab,matou){if(!box)return;const n=Math.round(dano);
  mk.classList.remove('on','kill','cab');void mk.offsetWidth;mk.classList.add('on');if(cab)mk.classList.add('cab');if(matou)mk.classList.add('kill');
  clearTimeout(tMk);tMk=setTimeout(()=>mk&&mk.classList.remove('on'),matou?420:180);
  if(n>0){const d=document.createElement('div');d.className='fb-num'+(cab?' cab':'')+(matou?' kill':'');d.textContent=n;d.style.setProperty('--dx',(Math.random()*60-30)+'px');box.appendChild(d);setTimeout(()=>d.remove(),900)}
  if(matou){const t=agora();seq=(t-tUlt<=JANELA)?seq+1:1;tUlt=t;total++;cnt.querySelector('b').textContent=total;cnt.classList.remove('pulsa');void cnt.offsetWidth;cnt.classList.add('pulsa');
   ban.querySelector('b').textContent=seq>5?'MULTI KILL':NOMES[seq];ban.querySelector('span').textContent=seq>1?'x'+seq+' seguidas':(cab?'TIRO NA CABEÇA':'ELIMINADO');
   ban.className='fb-ban on s'+Math.min(seq,5);void ban.offsetWidth;clearTimeout(tBan);tBan=setTimeout(()=>ban&&ban.classList.remove('on'),2200)}}
 return{montar,desmontar,acerto,get seq(){return seq},get total(){return total}};
})();
