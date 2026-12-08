// v81: pontos dos drops sobre o mapa real. Rode dentro de jogo/: node testes/drops.test.js
const fs=require('fs'),assert=require('assert');const F=require('../js/mapa/fisica.js'),D=require('../js/partida/drops.js');
const G=F.ler(fs.readFileSync('modelos/mapas/ranqueado.bin'));
const b=fs.readFileSync('modelos/mapas/ranqueado.glb'),n=b.readUInt32LE(12),J=JSON.parse(b.slice(20,20+n));
const casas=J.nodes.find(x=>x.name==='pegadas_casas').extras.casas;
const pts=D.pontos(G,casas,210,81),L=D.sortear(pts,99);
assert(pts.length>=90,'poucos pontos de drop: '+pts.length);
for(const p of pts){assert(G.altura(p.x,p.z)>.25,'drop na água');assert(!G.bloq(p.x,p.z),'drop dentro de parede')}
const c={};L.forEach(d=>c[d.tipo]=(c[d.tipo]||0)+1);assert(c.arma>5&&c.colete>2&&c.granada>2,JSON.stringify(c));
const dentro=pts.filter(p=>casas.some(r=>p.x>r[0]&&p.x<r[2]&&p.z>r[1]&&p.z<r[3])).length;assert(dentro>=10,'poucos drops nas casas: '+dentro);
assert.strictEqual(JSON.stringify(D.pontos(G,casas,210,81)),JSON.stringify(pts),'deve ser determinístico');
console.log('OK drops:',pts.length,JSON.stringify(c),'em casas:',dentro);
