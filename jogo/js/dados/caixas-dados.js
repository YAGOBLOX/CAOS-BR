/* CAOS BR FPS · DADOS DA LOJA (v75): raridades, caixas e pacotes. É AQUI que o dono troca/adiciona coisas — a interface (js/loja/loja.js) e o sorteio (js/loja/sorteio.js) não mudam.

 RARIDADES: `p` = chance em DEZ-MILÉSIMOS (inteiros; 10000 = 100%). A soma TEM que dar 10000 (o jogo confere ao abrir e o teste `testes/sorteio.test.js` também).
   comum 55% · incomum 25% · raro 14% · épico 5% · lendário 0,8% · mítico 0,19% · secreto 0,01%.
   Valem para TODAS as caixas. Não existe garantia, pity, bônus por histórico nem chance progressiva: cada abertura é independente.

 CAIXAS: lista de caixas. Campos:
   id, nome, desc, cor (tema da caixa, hex), pr (preço em DIAMANTES; 0 = abertura livre — enquanto não houver compra de diamantes de verdade),
   itens = { comum:[...], incomum:[...], raro:[...], epico:[...], lendario:[...], mitico:[...], secreto:[...] } — cada item: {id, nome, img?, tipo?, ref?, temp?}
   TEMPORÁRIOS: hoje cada raridade tem só "bolinhas" (temp:true) para a roleta funcionar. NÃO são itens do jogo. Para colocar os itens definitivos, troque os
   arrays de `itens` (cada raridade precisa de pelo menos 1 item; todos os itens de uma raridade têm a mesma chance entre si). `img` = miniatura (ex.: 'img/roupas/x.jpg').
   Quando existir item real, ligue a entrega em CAOS.caixas.entregar(item) (js/loja/loja.js) — por enquanto NADA é entregue/salvo (itens são temporários).
 PACOTES de diamantes/moedas: placeholders de estrutura (qtd e rótulo); `preco:null` = botão EM BREVE (ainda não existe pagamento). */
CAOS.RARIDADES=[
 {id:'comum',   nome:'COMUM',    p:5500, cor:'#9aa3b0'},
 {id:'incomum', nome:'INCOMUM',  p:2500, cor:'#4cd964'},
 {id:'raro',    nome:'RARO',     p:1400, cor:'#3fa0ff'},
 {id:'epico',   nome:'ÉPICO',    p:500,  cor:'#b45cff'},
 {id:'lendario',nome:'LENDÁRIO', p:80,   cor:'#ffb81f'},
 {id:'mitico',  nome:'MÍTICO',   p:19,   cor:'#ff3d5a'},
 {id:'secreto', nome:'SECRETO',  p:1,    cor:'#2ee6d6'}
];
CAOS.bolinhas=(rar,n)=>Array.from({length:n},(_,i)=>({id:rar+'_t'+(i+1),nome:'ITEM TEMPORÁRIO '+(i+1),temp:true}));
CAOS.CAIXAS=[
 {id:'caixa1',nome:'CAIXA CAOS',desc:'Caixa de teste da roleta. Itens temporários.',cor:'#e9ae1c',pr:0,
  itens:{comum:CAOS.bolinhas('comum',3),incomum:CAOS.bolinhas('incomum',3),raro:CAOS.bolinhas('raro',3),epico:CAOS.bolinhas('epico',2),
         lendario:CAOS.bolinhas('lendario',2),mitico:CAOS.bolinhas('mitico',1),secreto:CAOS.bolinhas('secreto',1)}}
];
CAOS.PACOTES={
 diamantes:[{id:'d1',qtd:100,preco:null},{id:'d2',qtd:500,preco:null},{id:'d3',qtd:1200,preco:null},{id:'d4',qtd:2500,preco:null},{id:'d5',qtd:6500,preco:null}],
 moedas:[{id:'m1',qtd:5000,preco:null},{id:'m2',qtd:25000,preco:null},{id:'m3',qtd:60000,preco:null},{id:'m4',qtd:150000,preco:null}]
};
