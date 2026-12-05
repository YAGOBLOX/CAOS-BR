/* CAOS BR FPS · CARTEIRA (v78): só MOSTRA o saldo que o servidor devolve (CAOS.conta.perfil). Não existe gastar/ganhar no navegador: quem cobra e paga é o servidor
   (abrirCaixa, resgatarMissao). Alterar números aqui, ou no localStorage, não muda nada de verdade: o servidor confere tudo a cada ação.
   Carregar antes de loja.js e conta.js. */
CAOS.carteira=(function(){
 let p=null;const fmt=n=>(n|0).toLocaleString('pt-BR');
 function mostra(){
  const a=document.getElementById('coins');if(a)a.textContent=p?p.moedas|0:'--';
  const b=document.querySelector('[data-p="Diamantes"] b');if(b)b.textContent=p?p.diamantes|0:'--';
 }
 const K=t=>p?(p[t]|0):0;
 return{moedas:()=>K('moedas'),diamantes:()=>K('diamantes'),fmt,mostra,saldo:K,pode:(t,n)=>!!p&&(t==='moedas'||t==='diamantes')&&K(t)>=n&&n>=0,
  atualiza(novo){p=novo;mostra();if(CAOS.conta&&novo)CAOS.conta.perfil=novo}};
})();
