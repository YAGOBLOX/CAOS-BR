/* CAOS BR FPS · MÁSCARAS GANHAS (v76). Máscaras só vêm das caixas: aqui fica a lista das que o jogador já ganhou (localStorage `mk` = [ids]).
   Repetida NÃO conta de novo: dar() devolve false e nada muda. O Cofre só mostra as máscaras daqui. (Carregar ANTES de cofre.js.) */
CAOS.mascaras=(function(){
 let L=[];try{const x=JSON.parse(localStorage.getItem('mk'));if(Array.isArray(x))L=x}catch(e){}
 const tem=id=>L.indexOf(id)>=0;
 function dar(id){if(tem(id))return false;L.push(id);try{localStorage.setItem('mk',JSON.stringify(L))}catch(e){}return true}
 return{tem,dar,lista:()=>L.slice()};
})();
