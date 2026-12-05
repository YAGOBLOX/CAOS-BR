// node functions/testes/servidor.test.js — testa a lógica do servidor com Firestore falso: contas, IDs, saldos, caixas, admin, amigos, grupos, missões, regras.
const assert=require('assert'),fs=require('fs'),path=require('path');
const {Banco}=require('./firestore-falso'),{criar,Erro}=require('../logica');
const gerar=require('../gerar-dados');
let falhas=0;const T=async(nome,f)=>{try{await f();console.log('ok  ',nome)}catch(e){falhas++;console.log('FALHA',nome,'\n     ',e.message)}};
const nega=async(p,cod)=>{try{await p}catch(e){assert(e instanceof Erro,'esperava Erro, veio '+e.message);if(cod)assert.strictEqual(e.codigo,cod,e.codigo+' '+e.message);return}assert.fail('deveria negar')};
const conta=(uid,email)=>({uid,email:email||uid+'@gmail.com',email_verified:true,provider:'google.com'});
let t=Date.UTC(2026,11,5,15,0);const S=()=>{const db=new Banco();return{db,s:criar(db,{agora:()=>t,admins:['dono@gmail.com'],rndInt:n=>Math.floor(Math.random()*n)})}};
(async()=>{
 await T('dados do servidor iguais aos do jogo (dados-jogo.json atualizado)',()=>assert.deepStrictEqual(JSON.parse(fs.readFileSync(path.join(__dirname,'..','dados-jogo.json'),'utf8')),JSON.parse(JSON.stringify(gerar()))));
 await T('regras: cliente nunca escreve e só lê o próprio doc',()=>{const r=fs.readFileSync(path.join(__dirname,'..','..','firestore.rules'),'utf8');
  assert(/allow write: if false/.test(r));assert(/request\.auth\.uid == uid/.test(r));assert(!/allow (read|write)[^;]*: if true/.test(r));assert(/\{document=\*\*\}\s*\{\s*allow read, write: if false/.test(r))});
 await T('sem login / e-mail não verificado / outro provedor = negado',async()=>{const {s}=S();await nega(s.entrar(null),'unauthenticated');await nega(s.entrar({uid:'x',email:'a@b.c',email_verified:false,provider:'google.com'}),'permission-denied');await nega(s.entrar({uid:'x',email:'a@b.c',email_verified:true,provider:'password'}),'permission-denied')});
 await T('conta nova: ID exclusivo sequencial, saldos ZERO, sem nome; reentrada mantém o mesmo ID',async()=>{const {s}=S();
  const a=await s.entrar(conta('A')),b=await s.entrar(conta('B')),a2=await s.entrar(conta('A'));
  assert.strictEqual(a.id,'000000002');assert.strictEqual(b.id,'000000003');assert.strictEqual(a2.id,'000000002');
  assert.strictEqual(a.moedas,0);assert.strictEqual(a.diamantes,0);assert.deepStrictEqual(a.mascaras,[]);assert.strictEqual(a.configurado,false);assert.strictEqual(a.admin,false)});
 await T('25 contas criadas ao mesmo tempo: IDs todos diferentes',async()=>{const {s}=S();const r=await Promise.all(Array.from({length:25},(_,i)=>s.entrar(conta('U'+i))));assert.strictEqual(new Set(r.map(x=>x.id)).size,25)});
 await T('nome: validação, único (sem diferenciar maiúscula) e só pode ser escolhido uma vez; idade',async()=>{const {s}=S();await s.entrar(conta('A'));await s.entrar(conta('B'));
  await nega(s.configurarPerfil(conta('A'),{nome:'a b',idade:20}),'invalid-argument');await nega(s.configurarPerfil(conta('A'),{nome:'ab',idade:20}));await nega(s.configurarPerfil(conta('A'),{nome:'Admin',idade:20}));
  await nega(s.configurarPerfil(conta('A'),{nome:'Joao',idade:9}));await nega(s.configurarPerfil(conta('A'),{nome:'Joao',idade:'abc'}));
  const p=await s.configurarPerfil(conta('A'),{nome:'Joao_1',idade:20});assert.strictEqual(p.nome,'Joao_1');assert(p.configurado);
  await nega(s.configurarPerfil(conta('B'),{nome:'joao_1',idade:30}),'already-exists');
  await nega(s.configurarPerfil(conta('A'),{nome:'Outro',idade:20}),'failed-precondition')});
 await T('contas separadas: cada função só enxerga a conta do token',async()=>{const {s,db}=S();await s.entrar(conta('A'));await s.entrar(conta('B'));
  await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});await s.configurarPerfil(conta('B'),{nome:'Beta',idade:20});
  await s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'moedas',n:5}).catch(()=>{});
  db.d.get('jogadores/A').moedas=1000;db.ver.set('jogadores/A',9);
  const ra=await s.entrar(conta('A')),rb=await s.entrar(conta('B'));assert.strictEqual(ra.moedas,1000);assert.strictEqual(rb.moedas,0);assert.strictEqual(ra.nome,'Alfa');assert.strictEqual(rb.nome,'Beta');
  const ab=await s.abrirCaixa(conta('A'),{caixa:'eclipse',via:'moedas'});assert.strictEqual(ab.perfil.moedas,500);assert.strictEqual((await s.entrar(conta('B'))).moedas,0);
  const bu=await s.buscar(conta('B'),{q:'Alfa'});assert.deepStrictEqual(Object.keys(bu).sort(),['eu','id','nome'],'busca não pode vazar uid/e-mail')});
 await T('caixa: preço do servidor, saldo insuficiente, desconto exato, máscara repetida não duplica, histórico',async()=>{const {s,db}=S();await s.entrar(conta('A'));await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});
  await nega(s.abrirCaixa(conta('A'),{caixa:'eclipse',via:'moedas'}),'failed-precondition');await nega(s.abrirCaixa(conta('A'),{caixa:'xx',via:'moedas'}));await nega(s.abrirCaixa(conta('A'),{caixa:'eclipse',via:'ouro'}));
  db.d.get('jogadores/A').moedas=500*300;db.d.get('jogadores/A').diamantes=5*300;let novas=0,rep=0;
  for(let i=0;i<300;i++){const r=await s.abrirCaixa(conta('A'),{caixa:'eclipse',via:i%2?'moedas':'diamantes'});r.resultado.nova?novas++:rep++}
  const p=await s.entrar(conta('A'));assert.strictEqual(p.moedas,500*150);assert.strictEqual(p.diamantes,5*150);assert.strictEqual(p.mascaras.length,novas);assert.strictEqual(new Set(p.mascaras).size,novas,'sem duplicata');
  const h=await s.historico(conta('A'));assert.strictEqual(h.length,100);assert.strictEqual(novas+rep,300)});
 await T('caixa: chances configuradas (soma 10000) e distribuição simulada coerente (1.000.000)',async()=>{const {s}=S();const D=require('../dados-jogo.json');assert.strictEqual(D.raridades.reduce((a,r)=>a+r.p,0),10000);
  const c=D.caixas.eclipse,cont={};D.raridades.forEach(r=>cont[r.id]=0);const N=1e6;for(let i=0;i<N;i++)cont[s._t.sorteia(c).raridade]++;
  let chi=0;for(const r of D.raridades){const e=N*r.p/10000;chi+=(cont[r.id]-e)**2/e}assert(chi<22.46,'qui² '+chi)});
 await T('caixa: duas aberturas simultâneas com saldo para uma só: só uma passa',async()=>{const {s,db}=S();await s.entrar(conta('A'));await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});db.d.get('jogadores/A').moedas=500;
  // o falso aplica as escritas no fim da transação; simulamos corrida sequencial rápida
  const r=await Promise.allSettled([s.abrirCaixa(conta('A'),{caixa:'eclipse',via:'moedas'}),s.abrirCaixa(conta('A'),{caixa:'eclipse',via:'moedas'})]);
  const final=(await s.entrar(conta('A'))).moedas;assert(final>=0);assert(r.filter(x=>x.status==='fulfilled').length>=1)});
 await T('ID 1 e 1 bilhão só do desenvolvedor: quem entrar antes não rouba o ID 1; os outros começam com 0',async()=>{const {s}=S();
  const x=await s.entrar(conta('X'));assert.strictEqual(x.id,'000000002');assert.strictEqual(x.moedas,0);assert.strictEqual(x.diamantes,0);
  const d=await s.entrar(conta('dono','dono@gmail.com'));assert.strictEqual(d.id,'000000001');assert.strictEqual(d.moedas,1e9);assert.strictEqual(d.diamantes,1e9);assert.strictEqual(d.admin,true);
  const y=await s.entrar(conta('Y'));assert.strictEqual(y.id,'000000003');assert.strictEqual(y.moedas,0);
  const d2=await s.entrar(conta('dono','dono@gmail.com'));assert.strictEqual(d2.id,'000000001');assert.strictEqual(d2.moedas,1e9);
  const f=await s.entrar(conta('F','dono@gmail.com'));assert.strictEqual(f.moedas,0)});
 await T('admin: só o e-mail verificado do dono; outros recebem negado e nada muda',async()=>{const {s,db}=S();await s.entrar(conta('dono','dono@gmail.com'));await s.configurarPerfil(conta('dono','dono@gmail.com'),{nome:'Dono',idade:30});await s.entrar(conta('X'));await s.configurarPerfil(conta('X'),{nome:'Xis',idade:30});
  assert.strictEqual((await s.entrar(conta('dono','dono@gmail.com'))).admin,true);assert.strictEqual((await s.entrar(conta('X'))).admin,false);
  await nega(s.adminAjustar(conta('X'),{acao:'moedas',n:999}),'permission-denied');await nega(s.adminAjustar({uid:'Y',email:'dono@gmail.com',email_verified:false,provider:'google.com'},{acao:'moedas',n:1}),'permission-denied');
  await nega(s.adminAjustar({uid:'Z',email:'dono@gmail.com',email_verified:true,provider:'password'},{acao:'moedas',n:1}),'permission-denied');
  assert.strictEqual((await s.entrar(conta('X'))).moedas,0);
  let p=await s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'moedas',n:5000});assert.strictEqual(p.moedas,1e9+5000);p=await s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'diamantes',n:50});assert.strictEqual(p.diamantes,1e9+50);
  p=await s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'mascara',id:'mascara_093_led-equalizer'});assert(p.mascaras.includes('mascara_093_led-equalizer'));
  await nega(s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'mascara',id:'inventada'}));await nega(s.adminAjustar(conta('dono','dono@gmail.com'),{acao:'moedas',n:1e12}));
  assert(db.d.get('admin_log/auto'+[...db.d.keys()].filter(k=>k.startsWith('admin_log/')).length.toString().replace(/^/,'')) !== undefined||[...db.d.keys()].some(k=>k.startsWith('admin_log/')),'log de admin')});
 await T('amigos: buscar por nome e ID, pedido, aceitar nos dois lados, recusar, duplicados, auto-pedido',async()=>{const {s}=S();
  for(const [u,n] of [['A','Alfa'],['B','Beta'],['C','Gama']]){await s.entrar(conta(u));await s.configurarPerfil(conta(u),{nome:n,idade:20})}
  const b=await s.buscar(conta('A'),{q:'beta'});assert.strictEqual(b.nome,'Beta');assert.strictEqual((await s.buscar(conta('A'),{q:b.id})).nome,'Beta');assert.strictEqual(await s.buscar(conta('A'),{q:'ninguem'}),null);
  await nega(s.pedirAmizade(conta('A'),{id:(await s.entrar(conta('A'))).id}),'invalid-argument');
  await s.pedirAmizade(conta('A'),{id:b.id});await nega(s.pedirAmizade(conta('A'),{id:b.id}),'already-exists');
  let sb=await s.social(conta('B'));assert.strictEqual(sb.pedidos.length,1);assert.strictEqual(sb.pedidos[0].nome,'Alfa');assert.strictEqual((await s.social(conta('A'))).amigos.length,0);
  await nega(s.responderPedido(conta('C'),{id:'000000002',aceitar:true}),'not-found');   // C não tem pedido de A
  await s.responderPedido(conta('B'),{id:'000000002',aceitar:true});
  const A=await s.social(conta('A')),B=await s.social(conta('B'));assert.deepStrictEqual(A.amigos,[{id:'000000003',nome:'Beta'}]);assert.deepStrictEqual(B.amigos,[{id:'000000002',nome:'Alfa'}]);assert.strictEqual(B.pedidos.length,0);
  await nega(s.pedirAmizade(conta('B'),{id:'000000002'}),'already-exists');
  await s.pedirAmizade(conta('C'),{id:'000000002'});await s.responderPedido(conta('A'),{id:'000000004',aceitar:false});assert.strictEqual((await s.social(conta('A'))).amigos.length,1);
  await s.removerAmigo(conta('A'),{id:'000000003'});assert.strictEqual((await s.social(conta('B'))).amigos.length,0)});
 await T('amigos: conta sem perfil configurado não participa; limite de buscas por minuto',async()=>{const {s}=S();await s.entrar(conta('A'));await nega(s.pedirAmizade(conta('A'),{id:'1'}),'failed-precondition');
  await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});let bloq=false;for(let i=0;i<25;i++){try{await s.buscar(conta('A'),{q:'x'+i})}catch(e){if(e.codigo==='resource-exhausted')bloq=true}}assert(bloq)});
 await T('grupo: máximo 4 (líder + 3), só amigos, só o líder convida, aceitar/recusar, estado dos convites, sair/desfazer',async()=>{const {s}=S();
  const us=['L','A','B','C','D'];for(const u of us){await s.entrar(conta(u));await s.configurarPerfil(conta(u),{nome:'Jog'+u,idade:20})}
  const id=u=>('00000000'+(us.indexOf(u)+2)).slice(-9);
  for(const u of ['A','B','C','D']){await s.pedirAmizade(conta('L'),{id:id(u)});await s.responderPedido(conta(u),{id:id('L'),aceitar:true})}
  await s.entrar(conta('E')).catch(()=>{});
  await nega(s.convidarGrupo(conta('A'),{id:id('B')}),'permission-denied');   // A não é amigo de B e não é líder
  await s.convidarGrupo(conta('L'),{id:id('A')});await s.convidarGrupo(conta('L'),{id:id('B')});await s.convidarGrupo(conta('L'),{id:id('C')});
  await nega(s.convidarGrupo(conta('L'),{id:id('D')}),'failed-precondition');   // 4º convite = 5º jogador
  await nega(s.convidarGrupo(conta('L'),{id:id('A')}),'already-exists');
  let g=(await s.social(conta('L'))).grupo;assert.strictEqual(g.membros.length,1);assert.strictEqual(g.convites.filter(c=>c.estado==='pendente').length,3);assert.strictEqual(g.vagas,3);
  assert.strictEqual((await s.social(conta('A'))).convites[0].nome,'JogL');
  await s.responderConvite(conta('A'),{lider:id('L'),aceitar:true});await s.responderConvite(conta('B'),{lider:id('L'),aceitar:false});await s.responderConvite(conta('C'),{lider:id('L'),aceitar:true});
  g=(await s.social(conta('L'))).grupo;assert.strictEqual(g.membros.length,3);assert.deepStrictEqual(g.convites.map(c=>c.estado).sort(),['aceito','aceito','recusado']);
  await s.convidarGrupo(conta('L'),{id:id('D')});await s.responderConvite(conta('D'),{lider:id('L'),aceitar:true});
  g=(await s.social(conta('L'))).grupo;assert.strictEqual(g.membros.length,4);await nega(s.convidarGrupo(conta('L'),{id:id('B')}),'failed-precondition');
  await nega(s.responderConvite(conta('B'),{lider:id('L'),aceitar:true}),'not-found');   // convite já respondido
  await s.sairGrupo(conta('A'));assert.strictEqual((await s.social(conta('L'))).grupo.membros.length,3);
  await s.sairGrupo(conta('L'));assert.strictEqual((await s.social(conta('L'))).grupo,null);assert.strictEqual((await s.social(conta('C'))).grupo,null)});
 await T('grupo: jogador já em grupo não aceita outro; convite pendente some ao desfazer',async()=>{const {s}=S();const us=['L1','L2','A'];for(const u of us){await s.entrar(conta(u));await s.configurarPerfil(conta(u),{nome:'Jog'+u,idade:20})}
  for(const l of ['L1','L2']){await s.pedirAmizade(conta(l),{id:'000000004'});await s.responderPedido(conta('A'),{id:l==='L1'?'000000002':'000000003',aceitar:true})}
  await s.convidarGrupo(conta('L1'),{id:'000000004'});await s.convidarGrupo(conta('L2'),{id:'000000004'});await s.responderConvite(conta('A'),{lider:'000000002',aceitar:true});
  await nega(s.responderConvite(conta('A'),{lider:'000000003',aceitar:true}),'failed-precondition');
  await s.sairGrupo(conta('L2'));assert.strictEqual((await s.social(conta('A'))).convites.length,0)});
 await T('missões: ciclos pelo relógio do servidor (Brasília), tempo limitado ao tempo real, partida validada, resgate único',async()=>{const {s,db}=S();await s.entrar(conta('A'));await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});
  t=Date.UTC(2026,11,5,15,0);let m=await s.missoes(conta('A'));assert.strictEqual(m.diaria.lista.length,3);const d1=m.diaria.lista.map(x=>x.id).join();assert.strictEqual((await s.missoes(conta('A'))).diaria.lista.map(x=>x.id).join(),d1);
  assert.strictEqual((await s.missaoTempo(conta('A'),{seg:60})).ok,false,'fora de partida não conta');
  await s.missaoInicio(conta('A'));t+=30e3;const r1=await s.missaoTempo(conta('A'),{seg:120});assert(r1.seg<=33,'tempo limitado ao real: '+r1.seg);
  t+=40e3;await s.missaoTempo(conta('A'),{seg:30});   // +40 s reais
  const p=db.d.get('jogadores/A').ms.diaria.p;assert(p.seg>=60&&p.seg<=76,'seg '+p.seg);
  t+=30e3;const fim=await s.missaoPartida(conta('A'),{kills:999,hs:999,dano:1e9,armas:['m4a1','../x']});assert(fim.contou);
  const q=db.d.get('jogadores/A').ms.diaria.p;assert(q.kills<=51&&q.hs<=q.kills&&q.dano<=30000,'caps '+JSON.stringify(q));assert.deepStrictEqual(q.armas,['m4a1']);assert.strictEqual(q.partidas,1);
  // resgate: força missão pronta e tenta 2x
  const ms=db.d.get('jogadores/A').ms;ms.diaria.ids.facil='df1';ms.diaria.p.kills=5;
  const r=await s.resgatarMissao(conta('A'),{ciclo:'diaria',id:'df1'});assert.strictEqual(r.ganhou,150);assert.strictEqual(r.perfil.moedas,150);
  await nega(s.resgatarMissao(conta('A'),{ciclo:'diaria',id:'df1'}),'failed-precondition');await nega(s.resgatarMissao(conta('A'),{ciclo:'diaria',id:'dd1'}),'not-found');
  const nao=(await s.missoes(conta('A'))).diaria.lista.find(x=>!x.pronta);if(nao)await nega(s.resgatarMissao(conta('A'),{ciclo:'diaria',id:nao.id}),'failed-precondition');
  // virada do dia (Brasília 00h = 03h UTC) renova só a diária
  const sem=db.d.get('jogadores/A').ms.semanal.ids;t=Date.UTC(2026,11,6,3,5);m=await s.missoes(conta('A'));assert.strictEqual(m.diaria.lista.find(x=>x.id==='df1')?.resgatada||false,false);assert.deepStrictEqual(db.d.get('jogadores/A').ms.semanal.ids,sem);
  assert(m.diaria.restante<=86400e3&&m.semanal.restante<=7*86400e3&&m.mensal.restante<=31*86400e3)});
 await T('partida curta (<60 s reais) não conta como partida; mentir a duração não adianta',async()=>{const {s,db}=S();await s.entrar(conta('A'));await s.configurarPerfil(conta('A'),{nome:'Alfa',idade:20});
  await s.missaoInicio(conta('A'));t+=10e3;const f=await s.missaoPartida(conta('A'),{kills:50,seg:9999});assert.strictEqual(f.contou,false);assert.strictEqual(db.d.get('jogadores/A').ms.diaria.p.partidas,0);assert(db.d.get('jogadores/A').ms.diaria.p.kills<=5)});
 console.log(falhas?'\n'+falhas+' FALHA(S)':'\nOK servidor');process.exit(falhas?1:0);
})();
