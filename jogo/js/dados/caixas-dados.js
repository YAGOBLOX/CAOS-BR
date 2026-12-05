/* CAOS BR FPS · DADOS DA LOJA (v75): raridades, caixas e pacotes. É AQUI que o dono troca/adiciona coisas — a interface (js/loja/loja.js) e o sorteio (js/loja/sorteio.js) não mudam.

 RARIDADES: `p` = chance em DEZ-MILÉSIMOS (inteiros; 10000 = 100%). A soma TEM que dar 10000 (o jogo confere ao abrir e o teste `testes/sorteio.test.js` também).
   comum 55% · incomum 25% · raro 14% · épico 5% · lendário 0,8% · mítico 0,19% · secreto 0,01%.
   Valem para TODAS as caixas. Não existe garantia, pity, bônus por histórico nem chance progressiva: cada abertura é independente.

 CAIXAS: lista de caixas. Campos:
   id, nome, desc, cor (tema da caixa, hex), preco = {moedas:500, diamantes:5} (preço de CADA giro; o jogador escolhe com qual moeda abrir),
   itens = { comum:[...], incomum:[...], raro:[...], epico:[...], lendario:[...], mitico:[...], secreto:[...] } — cada item: {id, nome, img?, tipo?, ref?, temp?}
   v76: os itens da CAIXA ECLIPSE são as 100 máscaras (CAOS.RANK_MASCARAS). Para trocar/adicionar itens, mude os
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
// v76: MÁSCARAS nas raridades (ordem dentro de cada raridade: da menos bonita para a mais bonita). Número = posição em CAOS.ROUPAS (mascara_NNN).
// Para mover uma máscara de raridade, troque o número de lista. Todas as máscaras de uma raridade têm a MESMA chance entre si (chance da raridade ÷ quantidade).
CAOS.RANK_MASCARAS={'comum':[98,99,91,97,96,95,94,92,90,88,83,82,81,80,74,73,72,70],'incomum':[89,85,84,79,77,76,75,65,63,62,61,56,55,54,49,45,29,28],'raro':[87,86,69,68,67,66,64,57,53,50,48,41,33,27,26,20,19,13,8,3],'epico':[100,60,46,44,42,34,32,30,21,18,17,15,14,12,10,9,6,4],'lendario':[52,5,59,47,58,43,25,40,39,38,37,16],'mitico':[11,1,7,2,31,22,24,23],'secreto':[35,36,51,71,78,93]};
CAOS.mascaraItens=function(){
 const por={};(CAOS.ROUPAS||[]).forEach(r=>{if(r[0]==='mascaras')por[parseInt(r[1].slice(8,11),10)]={id:r[1],nome:r[2],img:r[4],tipo:'mascara'}});
 const o={};for(const k in CAOS.RANK_MASCARAS)o[k]=CAOS.RANK_MASCARAS[k].map(n=>por[n]).filter(Boolean);return o;
};
CAOS.CAIXAS=[
 {id:'eclipse',nome:'CAIXA ECLIPSE',desc:'Máscaras exclusivas: de comuns a secretas.',cor:'#e9ae1c',preco:{moedas:500,diamantes:5},itens:CAOS.mascaraItens()}
];
CAOS.PACOTES={
 diamantes:[{id:'d1',qtd:100,preco:null},{id:'d2',qtd:500,preco:null},{id:'d3',qtd:1200,preco:null},{id:'d4',qtd:2500,preco:null},{id:'d5',qtd:6500,preco:null}],
 moedas:[{id:'m1',qtd:5000,preco:null},{id:'m2',qtd:25000,preco:null},{id:'m3',qtd:60000,preco:null},{id:'m4',qtd:150000,preco:null}]
};
