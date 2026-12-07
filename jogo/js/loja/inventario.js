/* CAOS BR FPS · MÁSCARAS GANHAS (v76). Máscaras só vêm das caixas: aqui fica a lista das que o jogador já ganhou (localStorage `mk` = [ids]).
   Repetida NÃO conta de novo: dar() devolve false e nada muda. O Cofre só mostra as máscaras daqui. (Carregar ANTES de cofre.js.) */
CAOS.mascaras=(function(){
 let L=[];try{const x=JSON.parse(localStorage.getItem('mk'));if(Array.isArray(x))L=x}catch(e){}
 const tem=id=>L.indexOf(id)>=0;
 function dar(id){if(tem(id))return false;L.push(id);try{localStorage.setItem('mk',JSON.stringify(L))}catch(e){}return true}
 return{tem,dar,lista:()=>L.slice()};
})();
/* v84: ROUPAS ganhas nas caixas (localStorage `ck` = [ids]) — igual às máscaras. Repetida não conta.
   Reset único (v84): todo mundo volta ao corpo base (short preto e tênis branco): apaga as roupas vestidas (a máscara equipada fica). Flag `rz`. */
try{if(localStorage.getItem('rz')!=='84'){let rp={};try{rp=JSON.parse(localStorage.getItem('rp'))||{}}catch(e){}const n={};if(rp.mascaras)n.mascaras=rp.mascaras;localStorage.setItem('rp',JSON.stringify(n));localStorage.setItem('rz','84')}}catch(e){}
CAOS.roupasGanhas=(function(){
 let L=[];try{const x=JSON.parse(localStorage.getItem('ck'));if(Array.isArray(x))L=x}catch(e){}
 const tem=id=>L.indexOf(id)>=0;
 function dar(id){if(tem(id))return false;L.push(id);try{localStorage.setItem('ck',JSON.stringify(L))}catch(e){}return true}
 return{tem,dar,lista:()=>L.slice()};
})();
