const fs=require('fs'),F=require('../js/mapa/fisica.js'),B=require('../js/veiculos/barco.js');
const G=F.ler(fs.readFileSync(process.argv[2]||'modelos/mapas/ranqueado.bin'));let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FALHOU:',m)}};
// spawn do barco leste (movido p/ água funda): tem que estar em água funda e livre
const spawns=[[168.5,-52.8,0],[-54.8,154.5,-1.5708],[214.5,-62.7,3.1416],[-40.8,219.6,1.5708]];
for(const[x,z,r]of spawns){ok(B.ok(G,x,z,r),'spawn de barco inválido '+x+','+z)}
// acelera para frente por 40 s: nunca entra em terra / bloqueio, nunca passa do limite
for(const[x,z,r]of spawns){const b={x,z,rot:r,v:0,w:0};let dentro=0;for(let i=0;i<2400;i++){B.passo(G,b,i%300<60?.6:0,1,1/60);if(G.altura(b.x,b.z)>-1.2||G.bloq(b.x,b.z)||Math.abs(b.x)>314.1||Math.abs(b.z)>314.1)dentro++}
 ok(dentro===0,'barco foi para terra '+dentro+' vezes a partir de '+x+','+z);console.log('barco',x,z,'->',b.x.toFixed(0),b.z.toFixed(0),'v',b.v.toFixed(1))}
// navega entre ilhas? do leste (168,-52) até a ilha leste (~267,-50): tenta ir reto para o leste e vê se chega perto
{const b={x:168.5,z:-52.8,rot:0,v:0,w:0};for(let i=0;i<3600;i++)B.passo(G,b,0,1,1/60);console.log('rumo leste ->',b.x.toFixed(0),b.z.toFixed(0))}
console.log(f?'FALHAS '+f:'barco OK');process.exit(f?1:0);
