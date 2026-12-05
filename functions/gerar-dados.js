// Gera functions/dados-jogo.json a partir dos arquivos de dados do JOGO (fonte única: jogo/js/dados/*.js). Rode na raiz: node functions/gerar-dados.js
// O servidor usa esse JSON para sortear caixas e validar missões; o teste (functions/testes) confere que ele não ficou desatualizado.
const fs=require('fs'),path=require('path');
function gerar(){
 const g={CAOS:{}};const ctx=new Function('CAOS',['roupas-dados','caixas-dados','missoes-dados'].map(f=>fs.readFileSync(path.join(__dirname,'..','jogo','js','dados',f+'.js'),'utf8')).join('\n')+'\nreturn CAOS;');
 const C=ctx(g.CAOS);
 const itens={};for(const k in C.CAIXAS[0].itens)itens[k]=C.CAIXAS[0].itens[k].map(i=>i.id);
 const nomes={};C.ROUPAS.filter(r=>r[0]==='mascaras').forEach(r=>nomes[r[1]]=r[2]);
 return{raridades:C.RARIDADES.map(r=>({id:r.id,nome:r.nome,p:r.p})),
  caixas:Object.fromEntries(C.CAIXAS.map(c=>[c.id,{nome:c.nome,preco:c.preco,itens:Object.fromEntries(Object.keys(c.itens).map(k=>[k,c.itens[k].map(i=>i.id)]))}])),
  mascaras:nomes,
  missoes:{dados:C.MISSOES,niveis:C.MISSOES_NIVEIS.map(n=>n[0])}};
}
if(require.main===module){fs.writeFileSync(path.join(__dirname,'dados-jogo.json'),JSON.stringify(gerar()));console.log('dados-jogo.json gerado')}
module.exports=gerar;
