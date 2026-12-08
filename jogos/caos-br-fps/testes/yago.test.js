// node testes/yago.test.js — confere os dados do personagem Yago (modelos/personagens): tamanhos, pesos de pele, rig e contatos com o chão.
const fs=require('fs'),path=require('path');const D=path.join(__dirname,'../modelos/personagens/');
const J=JSON.parse(fs.readFileSync(D+'yago.json','utf8')),B=fs.readFileSync(D+'yago.bin');let f=0;const ok=(c,m)=>{if(!c){f++;console.log('FALHOU:',m)}};
const n=J.n,nt=J.nt,ab=B.buffer.slice(B.byteOffset,B.byteOffset+B.byteLength);
ok(B.length===n*(12+12+8+4+16)+nt*6,'tamanho do .bin ('+B.length+')');
const si=new Uint8Array(ab,n*32,n*4),sw=new Float32Array(ab,n*36,n*4),ix=new Uint16Array(ab,n*52,nt*3),pos=new Float32Array(ab,0,n*3);
let mx=0,ruim=0;for(let i=0;i<n;i++){let s=0;for(let k=0;k<4;k++){s+=sw[i*4+k];if(sw[i*4+k]>0&&si[i*4+k]>10)ruim++}mx=Math.max(mx,Math.abs(s-1))}
ok(mx<1e-3,'pesos somam 1 (desvio '+mx+')');ok(ruim===0,'índice de osso fora de 0..10');
ok(ix.every(v=>v<n),'índice de triângulo fora da malha');
let ymin=1e9,ymax=-1e9;for(let i=0;i<n;i++){ymin=Math.min(ymin,pos[i*3+1]);ymax=Math.max(ymax,pos[i*3+1])}
ok(Math.abs(ymin)<.5,'pés no chão (y mín '+ymin.toFixed(2)+')');ok(Math.abs(ymax-73.5)<1,'altura 73,5 u ('+ymax.toFixed(2)+')');
ok(J.off.length===11&&J.bind.length===11&&J.bind.every(m=>m.length===16&&m.every(Number.isFinite)),'rig: off/bind');
ok(J.ct.length>40&&J.ct.every(c=>c.length===5&&c.every(Number.isFinite)&&c[0]>=0&&c[0]<=10),'pontos de contato');
ok(J.hl>8&&J.hl<16,'comprimento da mão '+J.hl);ok(Math.abs(J.perna-32)<3,'altura do quadril '+J.perna);
// o animador com o rig do Yago apoia o corpo no chão (parado) e a mesma pose em todos os clipes não gera NaN
global.CAOS={ver:'t'};const stub=()=>({position:{set(){}},scale:{setScalar(){}},rotation:{set(){},order:''},quaternion:{set(){}},visible:true,add(){},parent:null,userData:{}});
const m={g:stub(),hp:stub(),ts:stub(),hd:stub(),L1:{t:stub(),k:stub()},L2:{t:stub(),k:stub()},A1:Object.assign(stub(),{el:stub()}),A2:Object.assign(stub(),{el:stub()}),M:[],gn:Object.assign(stub(),{gs:[]}),
 off:J.off,ct:J.ct.map(c=>[c[0],[c[1],c[2],c[3]],c[4]]),hl:J.hl,perna:J.perna};m.g.add=()=>{};m.gn.parent=m.g;
require('../js/personagens/animador.js');const A=CAOS.anim;A.carregarDados(JSON.parse(fs.readFileSync(path.join(__dirname,'../modelos/animacoes/rifle.json'),'utf8')));
const e={x:0,y:0,z:0,fl:0,w:0};const c=A.criar(m);c.tocar('parado');for(let i=0;i<120;i++){c.guiar(0,0,0);c.atualizar(1/60,e,0)}
ok(c.R.P.every(p=>p.every(Number.isFinite)),'NaN no rig do Yago');ok(Math.abs(c.R.P[0][1]-J.perna)<4,'quadril parado a '+c.R.P[0][1].toFixed(1)+' (esperado ~'+J.perna+')');
console.log(f?'FALHAS '+f:'yago OK');process.exit(f?1:0);
