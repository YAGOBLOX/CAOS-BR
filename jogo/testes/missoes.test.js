// v78: o cliente de missões só repassa eventos ao servidor (a lógica de ciclos/pagamento é testada em functions/testes/servidor.test.js).
// Rode dentro de jogo/: node testes/missoes.test.js
const fs=require('fs'),vm=require('vm');let f=0;const ok=(c,m)=>{console.log((c?'ok   ':'FALHA ')+m);if(!c)f++};
const chamadas=[],CAOS={carteira:{atualiza(p){CAOS._p=p}}};
CAOS.api=async(n,d)=>{chamadas.push([n,d]);if(n==='missoes')return{diaria:{lista:[{id:'a',pronta:true,resgatada:false,q:[],r:10}],restante:1000},semanal:{lista:[],restante:1},mensal:{lista:[],restante:1}};
 if(n==='resgatarMissao')return{ganhou:10,perfil:{moedas:10},missoes:{diaria:{lista:[],restante:5},semanal:{lista:[],restante:1},mensal:{lista:[],restante:1}}};return{ok:true}};
vm.runInNewContext(fs.readFileSync('js/missoes/missoes.js','utf8'),{CAOS,Date,Math,Object,Promise,console});
(async()=>{const M=CAOS.missoes;
 M.tempo(10);M.abate({cabeca:true,arma:'m4a1'});ok(!chamadas.length,'sem partida iniciada, eventos são ignorados e nada é enviado');
 M.partidaIniciou();ok(chamadas[0][0]==='missaoInicio','início da partida avisa o servidor');
 for(let i=0;i<130;i++)M.tempo(.25);   // 32,5 s
 await new Promise(r=>setTimeout(r,20));ok(chamadas.some(c=>c[0]==='missaoTempo'&&c[1].seg>=30),'tempo é enviado em lotes (~30 s)');
 M.abate({cabeca:true,arma:'m4a1'});M.abate({cabeca:false,arma:'ak47'});M.dano(120.7);M.partidaFim();await new Promise(r=>setTimeout(r,30));
 const fim=chamadas.find(c=>c[0]==='missaoPartida');ok(fim&&fim[1].kills===2&&fim[1].hs===1&&fim[1].dano===120&&fim[1].armas.length===2,'fim da partida envia kills/hs/dano/armas');
 await M.carregar();ok(M.pendentes()===1,'pendentes vêm da visão do servidor');
 const g=await M.resgatar('diaria','a');ok(g===10&&CAOS._p.moedas===10,'resgate: o servidor paga e a carteira só mostra o saldo devolvido');
 ok(M.pendentes()===0,'visão atualizada depois do resgate');
 console.log(f?f+' FALHA(S)':'missões (cliente) OK');process.exit(f?1:0)})();
