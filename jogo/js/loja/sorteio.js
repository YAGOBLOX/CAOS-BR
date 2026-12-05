/* CAOS BR FPS · SORTEIO DAS CAIXAS (v75). ÚNICO mecanismo de sorteio: o jogo e o teste (testes/sorteio.test.js) usam exatamente CAOS.sorteio.abrir().
   Regras (do dono): probabilidades reais das CAOS.RARIDADES (dez-milésimos); TODAS as raridades no mesmo sorteio; cada abertura independente (nenhum estado:
   sem contador, sem histórico, sem pity, sem garantia, sem chance progressiva). Nada é salvo: abrir() só DEVOLVE o resultado (quem chama decide o que fazer).
   Aleatoriedade: crypto.getRandomValues com amostragem por rejeição (sem viés de módulo). Se o aparelho não tiver crypto, cai para Math.random. */
CAOS.sorteio=(function(){
 const TOTAL=10000,cr=(typeof crypto!=='undefined'&&crypto.getRandomValues)?crypto:null;
 // inteiro uniforme em [0,n) sem viés: descarta valores do "resto" que desequilibrariam a divisão
 function inteiro(n){
  if(!(n>=1)||n>4294967296)throw new Error('sorteio.inteiro: n inválido '+n);
  if(!cr)return Math.floor(Math.random()*n);
  const lim=4294967296-(4294967296%n),b=new Uint32Array(1);
  do{cr.getRandomValues(b)}while(b[0]>=lim);
  return b[0]%n;
 }
 // confere a configuração (soma = 100%)
 function confere(){let s=0;for(const r of CAOS.RARIDADES)s+=r.p;return s===TOTAL}
 // sorteia a RARIDADE: um número em [0,10000) e a faixa acumulada em que cai
 function raridade(){
  let x=inteiro(TOTAL);
  for(const r of CAOS.RARIDADES){if(x<r.p)return r;x-=r.p}
  throw new Error('RARIDADES não somam '+TOTAL);   // só acontece se a soma estiver errada
 }
 // abre uma caixa: sorteia a raridade (distribuição completa) e depois um item entre os da raridade (todos com a mesma chance)
 function abrir(caixa){
  const r=raridade(),L=caixa.itens[r.id];
  if(!L||!L.length)throw new Error('caixa '+caixa.id+' sem itens em '+r.id);
  return{raridade:r,item:L[inteiro(L.length)]};
 }
 return{inteiro,raridade,abrir,confere,TOTAL};
})();
