// v70: arquivos do paraquedas + ganchos (lista, Cofre com prévia, partida). Rode dentro de jogo/.
const fs=require('fs'),assert=require('assert');global.CAOS={ver:'t'};
eval(fs.readFileSync('js/sistemas/paraquedas-dados.js','utf8'));
assert(CAOS.PARAQUEDAS.length>=1,'lista vazia');
for(const [id,nome,raro] of CAOS.PARAQUEDAS){
 const b=fs.readFileSync('modelos/paraquedas/'+id+'.glb');assert.strictEqual(b.toString('latin1',0,4),'glTF',id+' não é GLB');
 const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 assert(j.nodes.some(n=>/Dossel/i.test(n.name||'')),id+': sem Dossel');assert(j.animations&&j.animations.length,id+': sem animação');
 assert(nome&&raro>=0&&raro<=3);console.log('ok',id,Math.round(b.length/1024)+' KB')}
const src=f=>fs.readFileSync(f,'utf8');
const co=src('js/lobby/cofre.js'),rp=src('js/personagens/roupas.js'),rq=src('js/lobby/ranqueado.js'),an=src('js/personagens/animador.js');
assert(/rpPrev/.test(rp)&&/rpPrev/.test(co),'prévia de roupa');
assert(/function previa/.test(co)&&/delete prev\[cat\.id\]/.test(co),'prévia/equipar');
assert(/id:'paraquedas'/.test(co),'aba paraquedas');
assert(/ctrl\.queda=qs\.para\?2:1/.test(rq)&&/q1/.test(an)&&/q2/.test(an),'pose de queda');
assert(/paraquedas\.js/.test(src('js/carregamento/manifesto.js')),'manifesto');
// a prévia NÃO grava: o clique chama previa() e só o botão chama vestir()
assert(!/previa\([^)]*\)\{[^}]*localStorage/.test(co),'prévia não pode gravar');
console.log('paraquedas OK');
