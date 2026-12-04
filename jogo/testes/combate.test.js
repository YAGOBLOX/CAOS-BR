const fs=require('fs'),F=require('../js/mapa/fisica.js'),C=require('../js/combate/combate.js'),P=require('../js/combate/pvp.js');
const G=F.ler(fs.readFileSync(process.argv[2]||'modelos/mapas/ranqueado.bin'));let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FALHOU:',m)}};
const y=G.altura(6,36);
// tiro reto em campo aberto não acerta nada em 100 m (ou bate no chão longe)
let r=C.raio(G,[],6,y+1.4,36,1,0,0,100);console.log('campo aberto:',r.tipo,r.d.toFixed(1));
// alvo a 30 m na frente
const alvo={x:36,z:36,y:G.altura(36,36),r:.45,hp:100};r=C.raio(G,[alvo],6,G.altura(36,36)+1.0,36,1,0,0,100);ok(r.tipo==='alvo'&&Math.abs(r.d-30)<.6,'não acertou o alvo a 30 m: '+r.tipo+' '+r.d);
// cabeça
const rc=C.raio(G,[alvo],6,alvo.y+1.7,36,1,0,0,100);ok(rc.tipo==='alvo'&&rc.cabeca,'cabeça não detectada');
// por cima do alvo
const rp=C.raio(G,[alvo],6,alvo.y+2.5,36,1,0,0,100);ok(rp.tipo!=='alvo','acertou por cima');
// alvo atrás de uma parede de casa: parede [-94,26,-82,34] em z=30 (porta?) tiro do oeste para leste na altura do peito fora da porta
const w=C.raio(G,[{x:-80,z:30,y:G.altura(-80,30),r:.45,hp:100}],-100,G.altura(-100,30)+1.2,30,1,0,0,100);console.log('atrás da parede:',w.tipo,w.d.toFixed(1));ok(w.tipo!=='alvo','bala atravessou a parede da casa');
// alcance PvP
ok(P.alcance({rg:600})===120&&P.alcance({rg:5000})===150,'alcance pvp');ok(!P.podeAcertar(151,{rg:5000})&&P.visivel(160)&&!P.visivel(180),'regras de distância');
// alvo a 160 m não é atingido
const lon={x:166,z:36,y:G.altura(166,36),r:.45,hp:100};const rl=C.raio(G,[lon],6,G.altura(166,36)+1,36,1,0,0,P.alcance({rg:5000}));ok(rl.tipo!=='alvo','acertou além do alcance');
console.log(f?'FALHAS '+f:'combate OK');process.exit(f?1:0);
