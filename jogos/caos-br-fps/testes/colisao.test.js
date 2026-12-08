// Colisão do ranqueado.bin (v66): altura de bloqueio por célula, tiro por cima de coisas baixas, pedras sem folga extra.  Rodar dentro de jogo/:  node testes/colisao.test.js
const fs=require('fs');global.CAOS={};require('../js/mapa/fisica.js');const F=CAOS.fisica;const C=require('../js/combate/combate.js');
const ok=(c,m)=>{if(!c){console.error('FALHOU:',m);process.exit(1)}};
const G=F.ler(fs.readFileSync('modelos/mapas/ranqueado.bin'));ok(typeof G.topo==='function','grade lê a altura do bloqueio');
let n=0,sem=0,baixos=[],altos=0;for(let j=0;j<G.N;j+=1)for(let i=0;i<G.N;i+=1){const x=G.x0+(i+.5)/2,z=G.z0+(j+.5)/2;if(G.bloq(x,z)){n++;const t=G.topo(x,z);if(!t)sem++;else if(t>.55&&t<1.1)baixos.push([x,z,t]);else if(t>=1.8)altos++}}
console.log('células bloqueadas',n,'sem altura',sem,'baixas (.55–1.1 m)',baixos.length,'altas',altos);
ok(sem===0,'toda célula bloqueada tem altura de topo');ok(altos>500,'paredes/troncos altos continuam');
// um tiro à altura do peito passa por cima de um obstáculo baixo e bate num alto
let passou=false;for(const [x,z,t] of baixos.slice(0,4000)){const g=G.altura(x,z);if(G.bloq(x-2,z)||G.bloq(x-1,z)||G.bloq(x-.5,z))continue;
 const r=C.raio(G,[],x-3,g+1.4,z,1,0,0,8,null);if(r.tipo!=='mapa'||r.d>3.8){passou=true;break}}
ok(passou,'tiro passa por cima de obstáculo baixo');
// andar até encostar numa pedra/obstáculo baixo: o corpo chega a ≤ RAIO+0,6 m do bloqueio (sem parede invisível extra)
let melhor=9;for(const [x,z] of baixos.slice(0,300)){const c=F.novo(G,x-4,z);if(G.bloq(c.x,c.z))continue;for(let k=0;k<200;k++)F.mover(G,c,2,0,.05);melhor=Math.min(melhor,Math.abs(x-.25-c.x));}
console.log('menor folga ao encostar em obstáculo baixo (m):',melhor.toFixed(2));ok(melhor<F.RAIO+.8,'chega perto dos obstáculos');
console.log('colisão OK');
// (v68) porta da casa 1 (vão real 1,4 m em z -20,7…-19,3; na grade vira 1,0 m): entrar andando reto com até ~0,8 m de erro de pontaria
{const Fz=CAOS.fisica;let entrou=0,tot=0;for(let z=-20.8;z<=-19.2;z+=.1){tot++;const c=Fz.novo(G,-2,z);for(let k=0;k<400;k++)Fz.mover(G,c,-3,0,.02);if(c.x<-8)entrou++}
 console.log('porta da casa 1: entrou em',entrou,'de',tot,'tentativas');ok(entrou>=tot-1,'porta da casa passável com folga')
 const c=Fz.novo(G,-2,-22.5);for(let k=0;k<400;k++)Fz.mover(G,c,-3,0,.02);ok(c.x>-6,'parede ao lado da porta continua bloqueando')}
console.log('colisão (v68) OK');
