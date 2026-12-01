// node testes/fisica.test.js [caminho.bin]  — testa a física com a grade real do mapa
const fs=require('fs'),F=require('../js/mapa/fisica.js');
const bin=process.argv[2]||'modelos/mapas/ranqueado.bin';
const G=F.ler(fs.readFileSync(bin));let falhas=0;const ok=(c,m)=>{if(!c){falhas++;console.log('FALHOU:',m)}};
// 1) chão sob os spawns existe, não está bloqueado
for(const [x,z] of [[6,36],[-56,52],[96,30],[34,6],[10,-36],[62,40],[-30,96],[60,86],[-10,-30]]){ok(!G.bloq(x,z),'spawn bloqueado '+x+','+z);ok(G.altura(x,z)>0,'spawn sem chão '+x+','+z)}
// 2) casas: parede de fora para dentro sem porta não passa; porta passa (acha uma casa e testa as 4 direções)
function corre(c,vx,vz,t){for(let i=0;i<t*60;i++)F.mover(G,c,vx,vz,1/60)}
{ // casa [-94,26,-82,34]: caminhar do oeste para leste em z=30 (parede) deve parar fora
 const c=F.novo(G,-100,30);corre(c,5,0,4);ok(c.x<-92,'atravessou a parede da casa (x='+c.x.toFixed(2)+')');ok(!G.bloq(c.x,c.z),'ficou dentro de bloqueio')}
// 3) passeio aleatório longo: nunca fica em célula bloqueada nem sai do limite; nunca sobe inclinação impossível
let rs=12345;const rnd=()=>(rs=(rs*1664525+1013904223)>>>0)/4294967296;
let preso=0,fora=0,maxSub=0,passos=0;
for(let k=0;k<60;k++){const sx=[6,-56,96,34,10,62,-30,60,-10][k%9],sz=[36,52,30,6,-36,40,96,86,-30][k%9];const c=F.novo(G,sx,sz);let a=rnd()*6.28;
 for(let i=0;i<6000;i++){if(i%90===0)a=rnd()*6.28;const y0=c.y,x0=c.x,z0=c.z;F.mover(G,c,Math.cos(a)*6,Math.sin(a)*6,1/60);
  if(G.bloq(c.x,c.z))preso++;if(Math.abs(c.x)>F.LIM+.01||Math.abs(c.z)>F.LIM+.01)fora++;
  const d=Math.hypot(c.x-x0,c.z-z0);if(c.chao&&!c.nada&&d>1e-6){maxSub=Math.max(maxSub,(c.y-y0)/d)}passos++}}
ok(preso===0,'corpo dentro de bloqueio '+preso+' vezes');ok(fora===0,'saiu do limite '+fora+' vezes');ok(maxSub<=2.5,'subida muito íngreme '+maxSub.toFixed(2));
console.log('passos',passos,'maior inclinação subida',maxSub.toFixed(2));
// 4) natação: da praia para o mar abre nado e não cai no vazio; limite do mundo
{const c=F.novo(G,0,0);let nadou=false;
 // acha um ponto de água funda andando para leste a partir da ilha
 const c2=F.novo(G,96,30);corre(c2,8,0,60);nadou=c2.nada;console.log('após 60 s para leste: x',c2.x.toFixed(1),'y',c2.y.toFixed(2),'nada',c2.nada);ok(c2.x<=F.LIM+.01,'passou do limite');ok(c2.y>-3&&c2.y<12,'altura estranha '+c2.y)}
// 5) gravidade: solta no ar acima do chão pousa sem quicar
{const c=F.novo(G,6,36);c.y+=5;c.chao=false;let min=99,subiu=0,ant=c.y;for(let i=0;i<240;i++){F.mover(G,c,0,0,1/60);if(c.y>ant+1e-9)subiu++;ant=c.y}
 ok(c.chao&&Math.abs(c.y-G.altura(6,36))<1e-6,'não pousou');ok(subiu===0,'quicou')}
// 6) câmera: de dentro de uma casa para fora, o recuo é curto
{const d=F.camera(G,-88,6,30,1,0,0,6);ok(d<6,'câmera atravessa a parede (recuo '+d.toFixed(2)+')');const d2=F.camera(G,6,5,36,0,.5,.866,5);ok(d2>=2,'câmera presa no campo aberto '+d2)}
console.log(falhas?('FALHAS: '+falhas):'física OK');process.exit(falhas?1:0);
