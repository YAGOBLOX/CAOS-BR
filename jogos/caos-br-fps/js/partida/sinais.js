/* CAOS BR FPS · v89 · SINALIZADOR: se passar mais de 30 s sem NINGUÉM morrer, aparece um marcador pulsando sobre cada jogador vivo (losango dourado + distância;
   fora da tela vira uma seta na borda apontando para ele). Some quando alguém morre. CAOS.sinais.criar({el,cam,bots,jogador}) → {atualizar(dt,agora,vivos,ativo),dispose()} */
CAOS.sinais=(function(){
 const ESPERA=30;
 function criar(o){const R=THREE,box=document.createElement('div');box.className='sn';box.hidden=true;
  const aviso=document.createElement('div');aviso.className='sn-av';aviso.textContent='JOGADORES REVELADOS';box.appendChild(aviso);o.el.appendChild(box);
  const mk=[],v=new R.Vector3();let tUlt=null,vivosAnt=-1,on=false;
  const pega=i=>{while(mk.length<=i){const d=document.createElement('div');d.className='sn-m';d.innerHTML='<i></i><b></b>';box.appendChild(d);mk.push(d)}return mk[i]};
  return{
   get ativo(){return on},
   atualizar(dt,agora,vivos,ativo){
    if(tUlt===null)tUlt=agora;
    if(!ativo||vivos!==vivosAnt){tUlt=agora;vivosAnt=vivos}   // alguém morreu (ou ainda não começou): zera a contagem
    const q=ativo&&agora-tUlt>ESPERA;if(q!==on){on=q;box.hidden=!q;if(!q)mk.forEach(m=>m.style.display='none')}
    if(!q)return;
    const L=o.bots.lista,p=o.jogador();let n=0;const pulso=.8+.2*Math.sin(agora*5);
    for(const b of L){if(!b.vivo||b.estado!=='solo'||!b.c)continue;
     v.set(b.c.x,b.c.y+2.1,b.c.z);const dist=Math.hypot(b.c.x-p.x,b.c.z-p.z);v.project(o.cam);
     let sx=(v.x*.5+.5)*800,sy=(-v.y*.5+.5)*450,atras=v.z>1,fora=atras||sx<22||sx>778||sy<22||sy>428;
     const m=pega(n++);m.style.display='block';
     if(fora){let dx=(v.x),dy=-v.y;if(atras){dx=-dx;dy=-dy}const a=Math.atan2(dy,dx),cx=400,cy=225,k=Math.min(358/Math.max(1e-3,Math.abs(Math.cos(a))),198/Math.max(1e-3,Math.abs(Math.sin(a))));
      sx=cx+Math.cos(a)*k;sy=cy+Math.sin(a)*k;m.className='sn-m seta';m.firstChild.style.transform='rotate('+(a*57.2958)+'deg)'}
     else{m.className='sn-m';m.firstChild.style.transform='rotate(45deg)'}
     m.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) scale('+pulso.toFixed(2)+')';m.lastChild.textContent=Math.round(dist)+' m'}
    for(let i=n;i<mk.length;i++)mk[i].style.display='none'},
   dispose(){if(box.parentNode)box.parentNode.removeChild(box)}};
 }
 return{criar,ESPERA};
})();
