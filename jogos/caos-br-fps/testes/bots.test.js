// v81: cérebro dos bots no mapa REAL (física + grade). Rode dentro de jogo/: node testes/bots.test.js
const fs=require('fs'),assert=require('assert');const F=require('../js/mapa/fisica.js'),B=require('../js/partida/bots.js'),CB=require('../js/combate/combate.js'),D=require('../js/partida/drops.js');
const G=F.ler(fs.readFileSync('modelos/mapas/ranqueado.bin'));
const bb=fs.readFileSync('modelos/mapas/ranqueado.glb'),nn=bb.readUInt32LE(12),J=JSON.parse(bb.slice(20,20+nn));
const casas=J.nodes.find(x=>x.name==='pegadas_casas').extras.casas;
const dentro=(x,z)=>casas.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]);
// 1) A*: caminhos até o centro de CADA casa a partir de 25 m de distância (portas de 1,0–1,4 m)
let ok=0,t0=Date.now();const falhas=[];
casas.forEach((r,i)=>{const cx=(r[0]+r[2])/2,cz=(r[1]+r[3])/2;let feito=false;
 for(const a of[0,1.6,3.1,4.7]){const sx=cx+Math.cos(a)*25,sz=cz+Math.sin(a)*25;if(!B.passa(G,Math.round((sx+400)/.25),Math.round((sz+400)/.25)))continue;
  const p=B.caminho(G,sx,sz,cx,cz);if(p&&p.completo){// anda de verdade pelo caminho com a física
   const c=F.novo(G,sx,sz);let k=0,t=0;while(t<40&&k<p.length){const w=p[k],d=Math.hypot(w.x-c.x,w.z-c.z);if(d<.6){k++;continue}if(w.pula&&d<1.3)F.pular(c,5.4);F.mover(G,c,(w.x-c.x)/d*3.8,(w.z-c.z)/d*3.8,1/30);t+=1/30}
   if(k>=p.length&&dentro(c.x,c.z)){feito=true;break}}}
 if(feito)ok++;else falhas.push(i)});
console.log('casas alcançadas por caminho+física:',ok+'/'+casas.length,'falhas:',falhas.join(','),(Date.now()-t0)+' ms');
assert(ok>=casas.length-3,'bots não conseguem entrar em muitas casas: '+falhas);
// 2) simulação: 6 bots + jogador parado, 120 s
const jog={x:6,y:G.altura(6,36),z:36,jog:1};const alvosJ=[{x:jog.x,y:jog.y,z:jog.z,r:.4,hp:100}];
const drops=D.criar?{perto(x,z,r,f){return null}}:null;
const bots=[];const pts=D.pontos(G,casas,46,81);
for(let i=0;i<6;i++){const a=i*1.05,x=jog.x+Math.cos(a)*70,z=jog.z+Math.sin(a)*70;const s=B.passa(G,Math.round((x+400)/.25),Math.round((z+400)/.25))?[x,z]:[pts[i].x,pts[i].z];
 bots.push({c:F.novo(G,s[0],s[1]),hp:100,armor:0,gran:0,arma:{cd:.1,dm:22,mag:30},quer:()=>false,tempoDentro:0,pertoMin:1e9,entrou:false,tiros:0,parou:0})}
let amostras=0,paradoTiro=0,tirando=0,calc=0,maxC=0;let agora=0;
for(let f=0;f<30*120;f++){const dt=1/30;agora+=dt;let pode=1;
 for(const b of bots){const ctx={G,agora,inimigos:[jog],drops,casas,jogador:jog,pontos:pts,raio:(ox,oy,oz,dx,dy,dz,alc)=>CB.raio(G,[],ox,oy,oz,dx,dy,dz,alc),podeCaminho:()=>pode-->0,alcance:()=>120};
  const t1=process.hrtime.bigint();const a=B.pensar(b,ctx,dt);const el=Number(process.hrtime.bigint()-t1)/1e6;calc+=el;maxC=Math.max(maxC,el);
  const v=a.parado?0:(a.corre?3.8:2.3);if(a.pula)F.pular(b.c,5.4);F.mover(G,b.c,a.dx*v,a.dz*v,dt);
  if(dentro(b.c.x,b.c.z))b.entrou=true;const d=Math.hypot(jog.x-b.c.x,jog.z-b.c.z);b.pertoMin=Math.min(b.pertoMin,d);
  if(a.atira){tirando++;if(a.parado)paradoTiro++}}}
bots.forEach((b,i)=>console.log('bot',i,'chegou a',b.pertoMin.toFixed(1),'m do jogador; entrou em casa:',b.entrou));
const perto=bots.filter(b=>b.pertoMin<25).length;console.log('perto do jogador:',perto+'/6','| atirando parado:',(tirando?paradoTiro/tirando*100:0).toFixed(0)+'% dos quadros de tiro','| pensar médio',(calc/(30*120*6)).toFixed(3),'ms, máx',maxC.toFixed(1),'ms');
assert(perto>=4,'poucos bots chegaram perto do jogador');assert(!tirando||paradoTiro/tirando<.5,'bots atiram parados demais');
console.log('OK bots');
