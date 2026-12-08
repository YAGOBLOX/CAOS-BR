// node testes/missoes.test.js (dentro de jogo/): dados, ciclos independentes, progresso, resgate único, anti-trapaça básica
const fs=require('fs'),assert=require('assert');
global.CAOS={};const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v)}};
global.addEventListener=()=>{};global.document={addEventListener(){}};
(0,eval)(fs.readFileSync('js/dados/missoes-dados.js','utf8'));
let moedas=0,diam=0;CAOS.carteira={ganhar:(t,n)=>{assert(t==='moedas'||t==='diamantes');if(t==='moedas')moedas+=n;else diam+=n;return true}};
(0,eval)(fs.readFileSync('js/missoes/missoes.js','utf8'));
const M=CAOS.missoes,T=M._t;
// ---- dados: 5 variações por nível e recompensas nas faixas do dono
const FX={diaria:{facil:[500,1500],media:[1500,2500],dificil:[2500,4000]},semanal:{facil:[2500,5000],media:[5000,9000],dificil:[9000,12500]},mensal:{facil:[7500,12500],media:[12500,20000],dificil:[20000,30000]}};
const ids=new Set();let somaMax={};
for(const c in FX)for(const n in FX[c]){const L=CAOS.MISSOES[c][n];assert.strictEqual(L.length,5,c+n);let mx=0;for(const m of L){assert(!ids.has(m.id));ids.add(m.id);assert(m.r>=FX[c][n][0]&&m.r<=FX[c][n][1],m.id+' fora da faixa');mx=Math.max(mx,m.r)}somaMax[c]=(somaMax[c]||0)+mx}
console.log('teto por ciclo (3 missões, se todas as mais caras): ',somaMax);
// ---- ciclos
let t=new Date(2026,11,5,10,0).getTime();T.agora=()=>t;T.reset();
assert.strictEqual(M.lista('diaria').length,3);
const d1=M.lista('diaria').map(x=>x.id).join(),s1=M.lista('semanal').map(x=>x.id).join(),m1=M.lista('mensal').map(x=>x.id).join();
assert.strictEqual(M.lista('diaria').map(x=>x.id).join(),d1,'não pode trocar de missão sem virar o ciclo');
// sem partida, nada conta
M.dano(500);M.abate({});M.tempo(10);assert(M.lista('diaria').every(x=>x.q.every(q=>q.v===0)),'fora de partida não conta');
// partida real
M.partidaIniciou();for(let i=0;i<8;i++)M.abate({cabeca:i<4,arma:i%2?'m4a1':'m1911'});M.dano(2500);for(let i=0;i<600*4;i++)M.tempo(.1);   // 240 s
M.partidaFim();
const p=JSON.parse(store.ms).diaria.p;assert.strictEqual(p.kills,8);assert.strictEqual(p.hs,4);assert.strictEqual(p.dano,2500);assert.strictEqual(Math.round(p.seg),240);assert.strictEqual(p.partidas,1);assert.strictEqual(p.melhor,8);assert.strictEqual(p.m5,1);assert.deepStrictEqual(p.armas.sort(),['m1911','m4a1']);
// partida curta (<60 s) não conta como partida
M.partidaIniciou();M.abate({});M.tempo(20);M.partidaFim();assert.strictEqual(JSON.parse(store.ms).diaria.p.partidas,1);
// persistência: "reabrir o jogo"
T.reset();assert.strictEqual(JSON.parse(store.ms).diaria.p.kills,9);assert.strictEqual(M.lista('diaria').map(x=>x.id).join(),d1);
// resgate único: força uma missão pronta
const S=JSON.parse(store.ms);const alvo=CAOS.MISSOES.diaria.facil.find(x=>x.id==='df1');S.diaria.ids.facil='df1';store.ms=JSON.stringify(S);T.reset();
let L=M.lista('diaria').find(x=>x.id==='df1');assert(L.pronta&&!L.resgatada);
assert.strictEqual(M.resgatar('diaria','df1'),750);assert.strictEqual(M.resgatar('diaria','df1'),0,'resgate duplo');assert.strictEqual(moedas,750);assert.strictEqual(diam,1,'diamante da missão');
T.reset();assert.strictEqual(M.resgatar('diaria','df1'),0,'resgate duplo após reabrir');
assert.strictEqual(M.resgatar('diaria','dd1'),0,'missão que não está no ciclo / não cumprida');
const nr=M.lista('diaria').find(x=>!x.pronta);assert.strictEqual(M.resgatar('diaria',nr.id),0,'não cumprida não resgata');
// relógio para trás não refaz nada
t-=3*86400e3;T.reset();assert.strictEqual(JSON.parse(store.ms).diaria.c.df1,true);assert.strictEqual(M.resgatar('diaria','df1'),0);
t+=3*86400e3;
// virar o dia: só a diária renova
t=new Date(2026,11,6,0,1).getTime();T.reset();
assert.strictEqual(M.lista('diaria').find(x=>x.id==='df1')?.resgatada||false,false,'diária nova');
assert.strictEqual(M.lista('semanal').map(x=>x.id).join(),s1,'semanal (sáb→dom) não muda');
assert.strictEqual(JSON.parse(store.ms).diaria.p.kills,0);assert.strictEqual(JSON.parse(store.ms).semanal.p.kills,9,'semanal acumula');
// segunda-feira: semanal renova; mensal não
t=new Date(2026,11,7,0,5).getTime();T.reset();M.lista('semanal');assert.strictEqual(JSON.parse(store.ms).semanal.p.kills,0);assert.strictEqual(JSON.parse(store.ms).mensal.p.kills,9);
// 1º do mês: mensal renova
t=new Date(2027,0,1,0,5).getTime();T.reset();M.lista('mensal');assert.strictEqual(JSON.parse(store.ms).mensal.p.kills,0);
assert(M.restante('diaria')>0&&M.restante('diaria')<=86400e3&&M.restante('semanal')<=7*86400e3&&M.restante('mensal')<=31*86400e3);
// exigência composta (mensal fácil 50 elim + 3 armas)
const S2=JSON.parse(store.ms);S2.mensal.ids.facil='mf5';S2.mensal.p.kills=60;S2.mensal.p.armas=['a','b'];store.ms=JSON.stringify(S2);T.reset();
assert(!M.lista('mensal').find(x=>x.id==='mf5').pronta,'faltam armas');
const S3=JSON.parse(store.ms);S3.mensal.p.armas=['a','b','c'];store.ms=JSON.stringify(S3);T.reset();assert(M.lista('mensal').find(x=>x.id==='mf5').pronta);
console.log('OK missoes');
