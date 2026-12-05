// Simulação do sorteio das caixas (v75). Rode dentro de jogo/: node testes/sorteio.test.js
// Usa o MESMO CAOS.sorteio.abrir() do jogo. Nada é salvo nem entregue: os resultados só existem em memória e são descartados.
const fs=require('fs'),assert=require('assert');
global.CAOS={};
global.localStorage={_n:0,getItem(){return null},setItem(){this._n++},removeItem(){this._n++}};
for(const f of['js/dados/roupas-dados.js','js/dados/caixas-dados.js','js/loja/sorteio.js','js/loja/inventario.js','js/loja/loja.js'].filter(f=>!f.endsWith('loja.js')))(0,eval)(fs.readFileSync(f,'utf8'));
const R=CAOS.RARIDADES,cx=CAOS.CAIXAS[0];
assert(CAOS.sorteio.confere(),'soma das raridades != 10000');
const esperado={comum:55,incomum:25,raro:14,epico:5,lendario:.8,mitico:.19,secreto:.01};
for(const r of R)assert.strictEqual(r.p/100,esperado[r.id],'chance errada em '+r.id);
for(const r of R)assert(cx.itens[r.id].length>=1,'caixa sem item em '+r.id);

function sim(n){const c={};R.forEach(r=>c[r.id]=0);for(let i=0;i<n;i++){const o=CAOS.sorteio.abrir(cx);assert(cx.itens[o.raridade.id].includes(o.item));c[o.raridade.id]++}return c}
function tabela(n,c){
 console.log('\n'+n+' aberturas:');console.log('raridade   | qtd      | observado | esperado | esperado(qtd)');
 let tot=0,chi=0;
 for(const r of R){const e=n*r.p/10000;tot+=c[r.id];if(e>=5)chi+=(c[r.id]-e)**2/e;
  console.log(r.nome.padEnd(10)+' | '+String(c[r.id]).padEnd(8)+' | '+(100*c[r.id]/n).toFixed(3).padStart(8)+'% | '+(r.p/100).toFixed(2).padStart(6)+'% | '+e.toFixed(1))}
 console.log('TOTAL: '+tot);assert.strictEqual(tot,n);return chi}
const before=localStorage._n;
const c500=sim(500);tabela(500,c500);
const N=1e6,cM=sim(N),chi=tabela(N,cM);
// qui-quadrado com 4 faixas (as de esperado>=5 em 1e6: todas) → 6 graus de liberdade (7 faixas); limite 99,9% ≈ 22,46
console.log('qui-quadrado (6 gl): '+chi.toFixed(2)+' (limite 99,9% = 22,46)');assert(chi<22.46,'distribuição incoerente');
// independência: chance de raridade depois de um Raro+ não muda
let a=0,b=0,pa=0,pb=0,prev=null;for(let i=0;i<400000;i++){const o=CAOS.sorteio.abrir(cx).raridade.id;const alta=prev&&['raro','epico','lendario','mitico','secreto'].includes(prev);if(prev!==null){if(alta){a++;if(o==='comum')pa++}else{b++;if(o==='comum')pb++}}prev=o}
console.log('P(comum | anterior Raro+) = '+(100*pa/a).toFixed(2)+'%  vs  P(comum | outro) = '+(100*pb/b).toFixed(2)+'%  (esperado 55%)');
assert(Math.abs(pa/a-.55)<.03&&Math.abs(pb/b-.55)<.01);
// inteiro sem viés
const h=new Array(7).fill(0);for(let i=0;i<700000;i++)h[CAOS.sorteio.inteiro(7)]++;h.forEach(x=>assert(Math.abs(x/100000-1)<.03));
assert.strictEqual(localStorage._n,before,'o sorteio não pode gravar nada');
// as 100 máscaras: cada uma em exatamente 1 raridade
const todas=[];for(const r of R)cx.itens[r.id].forEach(i=>todas.push(i.id));
assert.strictEqual(todas.length,100);assert.strictEqual(new Set(todas).size,100);
// 1.000.000 de aberturas: contagem POR MÁSCARA (inventário só em memória; nada é gravado)
const nome={},rar={},cont={};for(const r of R)for(const i of cx.itens[r.id]){nome[i.id]=i.nome;rar[i.id]=r;cont[i.id]=0}
const tenho=new Set();let rep=0;
for(let i=0;i<1e6;i++){const o=CAOS.sorteio.abrir(cx);cont[o.item.id]++;if(tenho.has(o.item.id))rep++;else tenho.add(o.item.id)}
assert.strictEqual(localStorage._n,before,'simulação não pode gravar');
let out='RARIDADE | MÁSCARA | VEZES | ESPERADO\n';
for(const r of R)for(const i of cx.itens[r.id])out+=r.nome+' | '+i.nome+' | '+cont[i.id]+' | '+(1e6*r.p/10000/cx.itens[r.id].length).toFixed(1)+'\n';
require('fs').writeFileSync(process.env.SAIDA||'/tmp/mascaras_1M.txt',out);
console.log('máscaras diferentes ganhas: '+tenho.size+'/100 · repetidas (não contam): '+rep);
console.log('tabela completa em '+(process.env.SAIDA||'/tmp/mascaras_1M.txt'));
console.log('\nP(>=1 Secreto em 10.000 aberturas) = '+(100*(1-Math.pow(.9999,10000))).toFixed(1)+'% (não é garantia)');
console.log('OK sorteio');
