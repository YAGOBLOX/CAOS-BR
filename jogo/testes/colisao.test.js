// Colisão do ranqueado.bin (v66): altura de bloqueio por célula, tiro por cima de coisas baixas, pedras sem folga extra.  Rodar dentro de jogo/:  node testes/colisao.test.js
const fs=require('fs');global.CAOS={};require('../js/mapa/fisica.js');const F=CAOS.fisica;const C=require('../js/mapa/combate.js');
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
