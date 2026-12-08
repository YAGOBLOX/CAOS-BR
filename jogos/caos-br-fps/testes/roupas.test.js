// Teste das ROUPAS (v69): arquivos consistentes + lógica de vestir com THREE falso. Rode dentro de jogo/:  node testes/roupas.test.js
const fs=require('fs'),assert=require('assert');process.chdir(__dirname+'/..');
global.CAOS={ver:'t'};global.window=global;
const ix=JSON.parse(fs.readFileSync('modelos/roupas/roupas.json')),ids=Object.keys(ix.pecas);
const yj=JSON.parse(fs.readFileSync('modelos/personagens/yago.json'));
assert.strictEqual(ix.corpo_nt,yj.nt,'roupas.json foi gerado para outro corpo');
let tot=0;
for(const id of ids){const p=ix.pecas[id],b=fs.readFileSync('modelos/roupas/'+id+'.bin'),n=p.n;
 assert.strictEqual(b.length,n*12+n*4+n*8+n*4+n*4+p.nt*6+p.nh*2+(p.cor?n*3:0),id+': tamanho do .bin');
 let o=n*12+n*4+n*8;const si=b.subarray(o,o+n*4),sw=b.subarray(o+n*4,o+n*8),I=new Uint16Array(b.buffer.slice(b.byteOffset+o+n*8,b.byteOffset+o+n*8+p.nt*6));
 for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++){s+=sw[i*4+k];assert(si[i*4+k]<11,id+': osso inválido')}assert.strictEqual(s,255,id+': pesos não somam 255')}
 assert(I.every(v=>v<n),id+': índice fora da malha');
 const oc=new Uint16Array(b.buffer.slice(b.byteOffset+o+n*8+p.nt*6,b.byteOffset+o+n*8+p.nt*6+p.nh*2));assert(oc.every(v=>v<yj.nt),id+': triângulo do corpo inválido');
 if(p.cor){assert(fs.existsSync('img/mascaras/'+id+'.png'),id+': falta miniatura da máscara')}else assert(fs.existsSync('modelos/roupas/'+id+'.jpg')&&fs.existsSync('img/roupas/'+id+'.jpg'),id+': falta textura/miniatura');tot+=b.length}
global.THREE=undefined;eval(fs.readFileSync('js/dados/roupas-dados.js','utf8'));
assert.strictEqual(CAOS.ROUPAS.length,ids.length);for(const r of CAOS.ROUPAS)assert(ix.pecas[r[1]]&&ix.pecas[r[1]].slot===r[0],r[1]+': slot diferente entre roupas-dados.js e roupas.json');
console.log('arquivos OK:',ids.length,'peças,',Math.round(tot/1024),'KB de malhas');
// ---- lógica de vestir com THREE falso ----
class Obj{constructor(){this.children=[];this.parent=null}add(o){this.children.push(o);o.parent=this}remove(o){this.children=this.children.filter(x=>x!==o)}updateMatrixWorld(){}}
class BA{constructor(a,n,nm){this.array=a;this.itemSize=n}}
class BG{constructor(){this.attributes={};this.index=null}setAttribute(k,v){this.attributes[k]=v}setIndex(v){this.index=v}}
class Sk extends Obj{constructor(g,m){super();this.geometry=g;this.material=m}bind(s){this.skeleton=s}}
global.THREE={BufferAttribute:BA,BufferGeometry:BG,SkinnedMesh:Sk,Matrix4:class{},Color:class{setScalar(){return this}},MeshPhongMaterial:class{constructor(o){Object.assign(this,o)}dispose(){this.morto=1}},DoubleSide:2,LinearEncoding:3,
 TextureLoader:class{load(u,ok){const t={};setTimeout(()=>ok(t),0);return t}}};
global.fetch=async u=>{const f=u.split('?')[0];if(f.endsWith('.json'))return{ok:true,json:async()=>ix};const b=fs.readFileSync(f);return{ok:true,arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}};
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v}};
eval(fs.readFileSync('js/roupas/roupas.js','utf8'));
const idx=new Uint16Array(yj.nt*3).map((_,i)=>i%1000),body=new Sk(new BG(),{});body.geometry.setAttribute('position',new BA(new Float32Array(9),3));body.geometry.setIndex(new BA(idx,1));body.skeleton={};
CAOS.yago={ok:true,dados:yj,geo:body.geometry};
const m={yago:body,g:new Obj(),M:[]};
(async()=>{
 CAOS.roupa.definir('calcas','calca_01_jeans_azul');await CAOS.roupa.aplicar(m);
 assert.strictEqual(m.rpMesh.length,1,'calça vestida');assert.strictEqual(m.M.length,1);
 const n1=body.geometry.index.array.length/3;assert(n1<yj.nt-4000,'o short/pernas do corpo saem do índice: '+n1);
 CAOS.roupa.definir('camisas','camisa_01_pizza');CAOS.roupa.definir('calcados','tenis_02_street_preto');await CAOS.roupa.aplicar(m);
 assert.strictEqual(m.rpMesh.length,3);assert(body.geometry.index.array.length/3<n1,'mais peças ocultam mais corpo');
 CAOS.roupa.definir('calcas',null);await CAOS.roupa.aplicar(m);assert.strictEqual(m.rpMesh.length,2,'calça removida');
 for(const k of['calcados','camisas'])CAOS.roupa.definir(k,null);await CAOS.roupa.aplicar(m);
 assert.strictEqual(m.rpMesh.length,0);assert.strictEqual(body.geometry.index.array.length,yj.nt*3,'sem roupa = corpo inteiro (short e tênis do corpo de volta)');assert.strictEqual(m.M.length,0);
 console.log('roupas OK');
})().catch(e=>{console.error(e);process.exit(1)});
