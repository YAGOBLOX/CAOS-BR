/* CAOS BR FPS · CARTEIRA (v77): moedas e diamantes do jogador. Salvo em localStorage `sv` = {c:moedas, d:diamantes, o:armas, q:equipadas} (mantém o resto do `sv` intacto).
   Todo gasto/ganho passa por aqui (loja, missões) e atualiza os números do lobby. gastar() só tira se tiver saldo (nunca fica negativo).
   Carregar DEPOIS de economia.js (que lê as moedas e define a variável global `coins`). */
CAOS.carteira=(function(){
 const ler=()=>{try{return JSON.parse(localStorage.getItem('sv'))||{}}catch(e){return{}}};
 const s0=ler();
 let m=Number.isFinite(s0.c)?s0.c:(typeof coins==='number'?coins:21130),d=Number.isFinite(s0.d)?s0.d:100;   // 100 diamantes iniciais (valor que o lobby já mostrava)
 const fmt=n=>n.toLocaleString('pt-BR');
 function mostra(){
  try{if(typeof coins==='number')coins=m}catch(e){}
  const a=document.getElementById('coins');if(a)a.textContent=m;
  const b=document.querySelector('[data-p="Diamantes"] b');if(b)b.textContent=d;
 }
 function grava(){const o=ler();o.c=m;o.d=d;try{localStorage.setItem('sv',JSON.stringify(o))}catch(e){}mostra()}
 const K={moedas:()=>m,diamantes:()=>d};
 return{
  moedas:()=>m,diamantes:()=>d,fmt,mostra,
  saldo:t=>K[t]?K[t]():0,
  pode:(t,n)=>K[t]&&K[t]()>=n&&n>=0,
  gastar(t,n){if(!(n>=0)||!K[t]||K[t]()<n)return false;if(t==='moedas')m-=n;else d-=n;grava();return true},
  ganhar(t,n){if(!(n>0)||!K[t])return false;if(t==='moedas')m+=n;else d+=n;grava();return true}
 };
})();
CAOS.carteira.mostra();
