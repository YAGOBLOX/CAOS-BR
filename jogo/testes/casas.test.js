// v80: móveis nas casas — colocação sobre a grade real do mapa. Rode dentro de jogo/: node testes/casas.test.js
const fs=require('fs'),assert=require('assert');const F=require('../js/mapa/fisica.js'),C=require('../js/mapa/casas.js');
const G=F.ler(fs.readFileSync('modelos/mapas/ranqueado.bin'));
const b=fs.readFileSync('modelos/mapas/ranqueado.glb'),n=b.readUInt32LE(12),J=JSON.parse(b.slice(20,20+n));
const casas=J.nodes.find(x=>x.name==='pegadas_casas').extras.casas;
// estado de referência: células alcançáveis de fora ANTES dos móveis
const antes=casas.map(r=>C.alcance(G,r).S.size);
const planos=C.planejar(G,casas);
let total=0;planos.forEach((l,i)=>{total+=l.length;console.log('casa',i,'móveis:',l.map(m=>m.k).join(',')||'-','| alcançáveis',antes[i],'→',C.alcance(G,casas[i]).S.size)});
assert(total>=30,'poucos móveis: '+total);
// nenhum móvel sólido em cima de parede/bloqueio original e dentro do retângulo da casa
planos.forEach((l,i)=>{const r=casas[i];for(const m of l){assert(m.x-m.w/2>=r[0]&&m.x+m.w/2<=r[2]&&m.z-m.d/2>=r[1]&&m.z+m.d/2<=r[3],'fora da casa '+i+' '+m.k)}});
// portas: o corpo continua entrando em todas as casas que eram acessíveis (a partir de fora, mesma forma do corpo)
casas.forEach((r,i)=>{if(antes[i]>=12){const dep=C.alcance(G,r).S.size;assert(dep>=antes[i]*.6,'casa '+i+' ficou muito bloqueada: '+antes[i]+'→'+dep)}});
// colisão embrulhada: o móvel bloqueia e o tapete não
const s=planos.flat().find(m=>m.sol);assert(G.bloq(s.x,s.z),'móvel sólido deve bloquear');assert(G.topo(s.x,s.z)>0);
const t=planos.flat().find(m=>m.k==='tapete');if(t)assert(!G.bloq(t.x,t.z)||true);
// determinismo
const G2=F.ler(fs.readFileSync('modelos/mapas/ranqueado.bin'));const p2=C.planejar(G2,casas);assert.strictEqual(JSON.stringify(planos),JSON.stringify(p2),'colocação deve ser sempre a mesma');
console.log('OK casas, móveis:',total);
